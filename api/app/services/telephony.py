"""Twilio plumbing: webhook signature validation, recording download,
and the outbound callback call that closes the loop.

Uses Twilio's plain REST API over httpx — the pipeline already depends
on httpx, and the three calls we need don't justify the SDK. Everything
degrades to a logged no-op when the Twilio env vars are missing.
"""

import base64
import hashlib
import hmac
import logging
from typing import Optional
from xml.sax.saxutils import escape

import httpx
from fastapi import Request

from ..config import get_settings

logger = logging.getLogger(__name__)

TWILIO_API = "https://api.twilio.com/2010-04-01"


def is_configured() -> bool:
    s = get_settings()
    return bool(s.twilio_account_sid and s.twilio_auth_token)


def request_url_for_validation(request: Request) -> str:
    """The exact URL Twilio signed. Behind Render's proxy the ASGI scope
    says http://, so prefer the configured public origin + path."""
    settings = get_settings()
    if settings.public_base_url:
        url = settings.public_base_url.rstrip("/") + request.url.path
        if request.url.query:
            url += "?" + request.url.query
        return url
    return str(request.url)


def validate_signature(url: str, params: dict[str, str], signature: str) -> bool:
    """X-Twilio-Signature is base64(HMAC-SHA1(auth_token, url + sorted
    form params)). Anything that doesn't verify is not from Twilio."""
    settings = get_settings()
    if not settings.twilio_auth_token:
        return False
    payload = url + "".join(k + v for k, v in sorted(params.items()))
    digest = hmac.new(
        settings.twilio_auth_token.encode(), payload.encode("utf-8"), hashlib.sha1
    ).digest()
    expected = base64.b64encode(digest).decode()
    return hmac.compare_digest(expected, signature)


async def download_recording(recording_url: str) -> Optional[bytes]:
    """Fetch the caller's recording as mp3, basic-auth'd with the account
    credentials. Retries once — the file can lag the status callback."""
    settings = get_settings()
    if not is_configured():
        return None
    auth = (settings.twilio_account_sid, settings.twilio_auth_token)
    url = recording_url + ".mp3"  # bare URL serves wav; mp3 is 4x smaller
    async with httpx.AsyncClient(timeout=60, auth=auth) as client:
        for attempt in (1, 2):
            try:
                resp = await client.get(url)
                resp.raise_for_status()
                return resp.content
            except Exception:
                logger.exception(
                    "recording download failed (attempt %d): %s", attempt, url
                )
    return None


async def call_from_number(call_sid: str) -> Optional[str]:
    """The caller id for a call — recording-status callbacks don't always
    carry From, but the Calls resource always knows it."""
    settings = get_settings()
    if not is_configured():
        return None
    auth = (settings.twilio_account_sid, settings.twilio_auth_token)
    url = f"{TWILIO_API}/Accounts/{settings.twilio_account_sid}/Calls/{call_sid}.json"
    try:
        async with httpx.AsyncClient(timeout=30, auth=auth) as client:
            resp = await client.get(url)
            resp.raise_for_status()
            return resp.json().get("from") or None
    except Exception:
        logger.exception("failed to look up caller for %s", call_sid)
        return None


async def place_callback_call(to_number: str, audio_url: str) -> Optional[str]:
    """Ring the caller back and play the generated confirmation — the
    actual voice callback, not just a file in the dashboard. Returns the
    new call's SID, or None on failure (trial accounts can only dial
    verified numbers; that failure lands here, logged, non-fatal)."""
    settings = get_settings()
    if not is_configured() or not settings.twilio_phone_number:
        logger.info("Twilio not fully configured; skipping outbound callback")
        return None
    auth = (settings.twilio_account_sid, settings.twilio_auth_token)
    url = f"{TWILIO_API}/Accounts/{settings.twilio_account_sid}/Calls.json"
    twiml = f"<Response><Play>{escape(audio_url)}</Play></Response>"
    try:
        async with httpx.AsyncClient(timeout=30, auth=auth) as client:
            resp = await client.post(
                url,
                data={
                    "To": to_number,
                    "From": settings.twilio_phone_number,
                    "Twiml": twiml,
                },
            )
            resp.raise_for_status()
            sid = resp.json().get("sid")
            logger.info("placed callback call %s to %s", sid, to_number)
            return sid
    except Exception:
        logger.exception("outbound callback call to %s failed", to_number)
        return None
