"""Callback confirmation audio via ElevenLabs text-to-speech.

The script is a short template — free-tier character budget goes a long
way when every callback is two sentences. Without a key the stage is
skipped and only the script text is returned.
"""

import logging
from typing import Optional

import httpx

from ..config import get_settings
from ..schemas import Classification

logger = logging.getLogger(__name__)

ELEVENLABS_URL = "https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"


def callback_script(c: Classification) -> str:
    name = f" {c.caller_name.split()[0]}" if c.caller_name else ""
    return (
        f"Hi{name}, you've reached the right place. We got your message and "
        "logged it for the team — someone will call you back today. Thanks "
        "for reaching out."
    )


async def speak(text: str) -> Optional[bytes]:
    """Returns mp3 bytes, or None when ElevenLabs is unavailable."""
    settings = get_settings()
    if not settings.elevenlabs_api_key:
        return None
    try:
        async with httpx.AsyncClient(timeout=60) as client:
            resp = await client.post(
                ELEVENLABS_URL.format(voice_id=settings.elevenlabs_voice_id),
                headers={"xi-api-key": settings.elevenlabs_api_key},
                json={
                    "text": text,
                    "model_id": "eleven_multilingual_v2",
                    "voice_settings": {"stability": 0.5, "similarity_boost": 0.7},
                },
            )
            resp.raise_for_status()
            return resp.content
    except Exception:
        logger.exception("ElevenLabs synthesis failed, skipping callback audio")
        return None
