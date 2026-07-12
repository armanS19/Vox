"""POST /api/process-voicemail — the whole pipeline as an NDJSON stream.

Each stage emits an event the moment it finishes, so the demo page can
show transcription, classification, persistence, and callback synthesis
resolving live instead of spinning one loader. The pipeline itself lives
in services/pipeline.py and is shared with the Twilio phone path.

Anonymous requests write to the isolated demo_tickets table. Requests
bearing a Supabase access token for a business owner write to that
business's real ticket queue.
"""

import asyncio
import json
from typing import AsyncIterator, Optional

from fastapi import APIRouter, File, Header, UploadFile
from fastapi.responses import StreamingResponse

from ..services import store as store_svc
from ..services.pipeline import run_pipeline

router = APIRouter(prefix="/api")


@router.post("/process-voicemail")
async def process_voicemail(
    audio: UploadFile = File(...),
    authorization: Optional[str] = Header(None),
) -> StreamingResponse:
    audio_bytes = await audio.read()
    filename = audio.filename or "voicemail.webm"
    content_type = audio.content_type or "audio/webm"

    return StreamingResponse(
        _stream(audio_bytes, filename, content_type, authorization),
        media_type="application/x-ndjson",
    )


async def _stream(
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

    events = run_pipeline(
        audio_bytes,
        filename,
        content_type,
        business_id=business["id"] if business else None,
        inline_callback_audio=True,
    )
    async for event in events:
        yield json.dumps(event) + "\n"
