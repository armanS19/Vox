"""The voicemail pipeline as one shared async generator.

Both entry points run exactly this sequence — transcribe -> classify ->
persist -> synthesize callback — and must never diverge:

  * POST /api/process-voicemail streams every event to the demo page as
    NDJSON the moment a stage finishes.
  * The Twilio recording webhook drains the same generator in a
    background task and only looks at the ticket / callback events.

Event shape (unchanged from the original demo contract):

    {"stage": "transcribe", "status": "done", "transcript": "..."}
    {"stage": "classify",   "status": "done", "classification": {...}}
    {"stage": "ticket",     "status": "done", "ticket_id": "..."}
    {"stage": "callback",   "status": "done", "script": "...", "audio_url": ...}
    {"stage": "complete",   "ticket": {...}}
"""

import asyncio
import base64
from pathlib import Path
from typing import AsyncIterator, Optional

from ..schemas import Classification
from . import classify as classify_svc
from . import speak as speak_svc
from . import store as store_svc
from . import transcribe as transcribe_svc


async def run_pipeline(
    audio_bytes: bytes,
    filename: str,
    content_type: str,
    *,
    business_id: Optional[str] = None,
    source: str = "demo",
    call_sid: Optional[str] = None,
    caller_number: Optional[str] = None,
    inline_callback_audio: bool = False,
) -> AsyncIterator[dict]:
    """Yields one event dict per stage. Tickets for a business land in
    `tickets`; anonymous demo traffic stays in the isolated demo table.
    A call_sid makes the insert idempotent (Twilio retries webhooks)."""

    # 1. Transcribe (CPU-bound, run off the event loop)
    yield {"stage": "transcribe", "status": "start"}
    t = await asyncio.to_thread(transcribe_svc.transcribe, audio_bytes, filename)
    transcript: str = t["transcript"]
    yield {
        "stage": "transcribe",
        "status": "done",
        "transcript": transcript,
        "stubbed": t["stubbed"],
    }

    # 2. Classify
    yield {"stage": "classify", "status": "start"}
    c = await classify_svc.classify(transcript)
    classification: Classification = c["classification"]
    if caller_number:
        # The telephony path knows the real caller id — it beats whatever
        # number the model heard (or hallucinated) in the audio.
        classification.caller_number = caller_number
    yield {
        "stage": "classify",
        "status": "done",
        "classification": classification.model_dump(),
        "stubbed": c["stubbed"],
    }

    # 3. Persist original audio + ticket row
    yield {"stage": "ticket", "status": "start"}
    ext = Path(filename).suffix or ".webm"
    audio_url = await asyncio.to_thread(
        store_svc.upload_audio, "voicemails", audio_bytes, content_type, ext
    )
    row = {
        "transcript": transcript,
        **classification.model_dump(),
        "audio_url": audio_url,
    }
    table = "tickets" if business_id else "demo_tickets"
    if business_id:
        row["business_id"] = business_id
        row["source"] = source
        if call_sid:
            row["call_sid"] = call_sid
    if call_sid and business_id:
        # on conflict (call_sid) do nothing — a webhook retry that slipped
        # past the early duplicate check must not create a second ticket.
        ticket_id, created = await asyncio.to_thread(
            store_svc.upsert_ticket_by_call_sid, row
        )
        if not created:
            yield {"stage": "complete", "duplicate": True, "ticket": None}
            return
    else:
        ticket_id = await asyncio.to_thread(store_svc.insert_ticket, table, row)
    yield {
        "stage": "ticket",
        "status": "done",
        "ticket_id": ticket_id,
        "persisted": ticket_id is not None,
        "table": table,
    }

    # 4. Generate the voice callback
    yield {"stage": "callback", "status": "start"}
    script = speak_svc.callback_script(classification)
    callback_audio = await speak_svc.speak(script)
    callback_url = None
    callback_b64 = None
    if callback_audio is not None:
        callback_url = await asyncio.to_thread(
            store_svc.upload_audio, "callbacks", callback_audio, "audio/mpeg", ".mp3"
        )
        if inline_callback_audio:
            # Inline the audio too, so the demo can play it even when
            # Supabase storage isn't configured.
            callback_b64 = base64.b64encode(callback_audio).decode()
        if ticket_id and callback_url:
            await asyncio.to_thread(
                store_svc.insert_callback_url, table, ticket_id, callback_url
            )
    yield {
        "stage": "callback",
        "status": "done",
        "script": script,
        "audio_url": callback_url,
        "audio_b64": callback_b64,
        "stubbed": callback_audio is None,
    }

    yield {
        "stage": "complete",
        "ticket": {
            "id": ticket_id,
            "transcript": transcript,
            **classification.model_dump(),
            "audio_url": audio_url,
            "callback_audio_url": callback_url,
        },
    }
