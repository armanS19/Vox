"""Transcript -> structured ticket fields via Gemini.

Uses the REST API directly (no SDK) with a response schema so the model
must return valid JSON. Without a key — or on any API failure — a
keyword heuristic stands in, marked stubbed=True.
"""

import json
import logging

import httpx

from ..config import get_settings
from ..schemas import Classification

logger = logging.getLogger(__name__)

GEMINI_URL = (
    "https://generativelanguage.googleapis.com/v1beta/models/"
    "gemini-2.5-flash:generateContent"
)

RESPONSE_SCHEMA = {
    "type": "OBJECT",
    "properties": {
        "intent": {
            "type": "STRING",
            "enum": ["booking", "complaint", "billing", "sales_lead", "question", "other"],
        },
        "urgency": {"type": "INTEGER"},
        "caller_name": {"type": "STRING", "nullable": True},
        "caller_number": {"type": "STRING", "nullable": True},
        "summary": {"type": "STRING"},
    },
    "required": ["intent", "urgency", "summary"],
}

PROMPT = """You triage voicemails for a small business. Classify this voicemail
transcript. urgency is 1 (can wait a week) to 5 (emergency, act now).
summary is one sentence, written for the business owner, leading with what
the caller needs. Extract caller name and phone number if spoken.

Transcript:
{transcript}"""


async def classify(transcript: str) -> dict:
    """Returns {"classification": Classification, "stubbed": bool}."""
    settings = get_settings()
    if not settings.gemini_api_key:
        return {"classification": _heuristic(transcript), "stubbed": True}
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                GEMINI_URL,
                params={"key": settings.gemini_api_key},
                json={
                    "contents": [
                        {"parts": [{"text": PROMPT.format(transcript=transcript)}]}
                    ],
                    "generationConfig": {
                        "responseMimeType": "application/json",
                        "responseSchema": RESPONSE_SCHEMA,
                    },
                },
            )
            resp.raise_for_status()
            text = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
            data = json.loads(text)
            data["urgency"] = min(5, max(1, int(data.get("urgency", 3))))
            return {"classification": Classification(**data), "stubbed": False}
    except Exception:
        logger.exception("Gemini classification failed, falling back to heuristic")
        return {"classification": _heuristic(transcript), "stubbed": True}


_INTENT_KEYWORDS = {
    "booking": ("appointment", "book", "schedule", "reservation", "come out", "visit"),
    "complaint": ("complaint", "unhappy", "terrible", "wrong", "broken", "refund"),
    "billing": ("invoice", "bill", "charge", "payment", "paid"),
    "sales_lead": ("quote", "estimate", "pricing", "how much", "interested in"),
    "question": ("question", "wondering", "do you", "can you tell me"),
}

_URGENT_WORDS = ("urgent", "asap", "emergency", "today", "right away", "flooding", "leak")


def _heuristic(transcript: str) -> Classification:
    lower = transcript.lower()
    intent = "other"
    for name, words in _INTENT_KEYWORDS.items():
        if any(w in lower for w in words):
            intent = name
            break
    urgency = 2 + sum(1 for w in _URGENT_WORDS if w in lower)
    first_sentence = transcript.split(".")[0][:140]
    return Classification(
        intent=intent,  # type: ignore[arg-type]
        urgency=min(5, urgency),
        summary=first_sentence or "Voicemail received.",
    )
