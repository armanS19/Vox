"""Twilio webhooks — the phone path into the same pipeline the demo uses.

POST /api/twilio/voice            answers the call: greeting + <Record>
POST /api/twilio/recording-status fires when the recording is ready;
                                  we ack immediately (Twilio times out
                                  and retries slow webhooks) and process
                                  in a background task.
"""

import asyncio
import logging
from typing import Optional

from fastapi import APIRouter, BackgroundTasks, HTTPException, Request, Response

from ..services import store as store_svc
from ..services import telephony as telephony_svc
from ..services.pipeline import run_pipeline

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/twilio")

VOICE_TWIML = """<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say>Thanks for calling. Leave your message after the tone.</Say>
  <Record maxLength="120" playBeep="true" recordingStatusCallback="/api/twilio/recording-status" />
</Response>"""


@router.post("/voice")
async def voice() -> Response:
    """TwiML served the moment someone calls the Twilio number."""
    return Response(content=VOICE_TWIML, media_type="application/xml")


@router.post("/recording-status")
async def recording_status(
    request: Request, background_tasks: BackgroundTasks
) -> dict:
    form = await request.form()
    params = {k: str(v) for k, v in form.items()}

    signature = request.headers.get("X-Twilio-Signature", "")
    url = telephony_svc.request_url_for_validation(request)
    if not telephony_svc.validate_signature(url, params, signature):
        logger.warning("rejected recording-status with bad Twilio signature")
        raise HTTPException(status_code=403, detail="invalid Twilio signature")

    call_sid = params.get("CallSid")
    recording_url = params.get("RecordingUrl")
    if params.get("RecordingStatus", "completed") != "completed":
        return {"ok": True, "ignored": params.get("RecordingStatus")}
    if not call_sid or not recording_url:
        raise HTTPException(status_code=400, detail="missing CallSid/RecordingUrl")

    # Ack now, work later: Twilio retries anything slower than ~15s.
    background_tasks.add_task(
        _process_recording, call_sid, recording_url, params.get("From")
    )
    return {"ok": True}


async def _process_recording(
    call_sid: str, recording_url: str, from_number: Optional[str]
) -> None:
    """Download the recording and push it through the shared pipeline,
    then ring the caller back with the generated confirmation."""
    try:
        if await asyncio.to_thread(store_svc.ticket_exists_for_call, call_sid):
            logger.info("call %s already ticketed; webhook retry ignored", call_sid)
            return

        if not from_number:
            from_number = await telephony_svc.call_from_number(call_sid)

        audio = await telephony_svc.download_recording(recording_url)
        if audio is None:
            logger.error("no audio for call %s; giving up", call_sid)
            return

        business = await asyncio.to_thread(store_svc.phone_business)
        if business is None:
            logger.warning(
                "no business owns the phone line; call %s goes to the demo queue",
                call_sid,
            )

        callback_url = None
        events = run_pipeline(
            audio,
            f"{call_sid}.mp3",
            "audio/mpeg",
            business_id=business["id"] if business else None,
            source="phone",
            call_sid=call_sid,
            caller_number=from_number,
        )
        async for event in events:
            if event.get("duplicate"):
                logger.info("call %s raced a retry; nothing more to do", call_sid)
                return
            if event["stage"] == "callback" and event.get("status") == "done":
                callback_url = event.get("audio_url")

        if callback_url and from_number:
            await telephony_svc.place_callback_call(from_number, callback_url)
        else:
            logger.info(
                "call %s processed without voice callback (audio_url=%s, from=%s)",
                call_sid,
                callback_url,
                from_number,
            )
    except Exception:
        logger.exception("processing recording for call %s failed", call_sid)
