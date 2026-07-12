"""POST /api/process-voicemail — the whole pipeline as an NDJSON stream.

Each stage emits an event the moment it finishes, so the demo page can
show transcription, classification, persistence, and callback synthesis
resolving live instead of spinning one loader:

    {"stage": "transcribe", "status": "done", "transcript": "..."}
    {"stage": "classify",   "status": "done", "classification": {...}}
    {"stage": "ticket",     "status": "done", "ticket_id": "..."}
    {"stage": "callback",   "status": "done", "script": "...", "audio_url": ...}
    {"stage": "complete",   "ticket": {...}}

Anonymous requests write to the isolated demo_tickets table. Requests
bearing a Supabase access token for a business owner write to that
business's real ticket queue.
"""

import asyncio
import base64
import json
from pathlib import Path
from typing import AsyncIterator, Optional

from fastapi import APIRouter, File, Header, UploadFile
from fastapi.responses import StreamingResponse

from ..schemas import Classification
from ..services import classify as classify_svc
from ..services import speak as speak_svc
from ..services import store as store_svc
from ..services import transcribe as transcribe_svc

router = APIRouter(prefix="/api")


def _event(stage: str, status: str = "done", **data) -> str:
    return json.dumps({"stage": stage, "status": status, **data}) + "\n"


@router.post("/process-voicemail")
async def process_voicemail(
    audio: UploadFile = File(...),
    authorization: Optional[str] = Header(None),
) -> StreamingResponse:
    audio_bytes = await audio.read()
    filename = audio.filename or "voicemail.webm"
    content_type = audio.content_type or "audio/webm"

    return StreamingResponse(
        _run_pipeline(audio_bytes, filename, content_type, authorization),
        media_type="application/x-ndjson",
    )


async def _run_pipeline(
    audio_bytes: bytes,
    filename: str,
    content_type: str,
    authorization: Optional[str],
) -> AsyncIterator[str]:
    # Tenant resolution: a valid owner token routes the ticket to their
    # business; everything else stays in the isolated demo table.
    business = None
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1]
        business = await asyncio.to_thread(store_svc.business_for_user, token)

    # 1. Transcribe (CPU-bound, run off the event loop)
    yield _event("transcribe", "start")
    t = await asyncio.to_thread(
        transcribe_svc.transcribe, audio_bytes, filename
    )
    transcript: str = t["transcript"]
    yield _event("transcribe", "done", transcript=transcript, stubbed=t["stubbed"])

    # 2. Classify
    yield _event("classify", "start")
    c = await classify_svc.classify(transcript)
    classification: Classification = c["classification"]
    yield _event(
        "classify",
        "done",
        classification=classification.model_dump(),
        stubbed=c["stubbed"],
    )

    # 3. Persist original audio + ticket row
    yield _event("ticket", "start")
    ext = Path(filename).suffix or ".webm"
    audio_url = await asyncio.to_thread(
        store_svc.upload_audio, "voicemails", audio_bytes, content_type, ext
    )
    row = {
        "transcript": transcript,
        **classification.model_dump(),
        "audio_url": audio_url,
    }
    table = "tickets" if business else "demo_tickets"
    if business:
        row["business_id"] = business["id"]
    ticket_id = await asyncio.to_thread(store_svc.insert_ticket, table, row)
    yield _event(
        "ticket",
        "done",
        ticket_id=ticket_id,
        persisted=ticket_id is not None,
        table=table,
    )

    # 4. Generate the voice callback
    yield _event("callback", "start")
    script = speak_svc.callback_script(classification)
    callback_audio = await speak_svc.speak(script)
    callback_url = None
    callback_b64 = None
    if callback_audio is not None:
        callback_url = await asyncio.to_thread(
            store_svc.upload_audio, "callbacks", callback_audio, "audio/mpeg", ".mp3"
        )
        # Inline the audio too, so the demo can play it even when Supabase
        # storage isn't configured.
        callback_b64 = base64.b64encode(callback_audio).decode()
        if ticket_id and callback_url:
            await asyncio.to_thread(
                store_svc.insert_callback_url, table, ticket_id, callback_url
            )
    yield _event(
        "callback",
        "done",
        script=script,
        audio_url=callback_url,
        audio_b64=callback_b64,
        stubbed=callback_audio is None,
    )

    yield _event(
        "complete",
        ticket={
            "id": ticket_id,
            "transcript": transcript,
            **classification.model_dump(),
            "audio_url": audio_url,
            "callback_audio_url": callback_url,
        },
    )
