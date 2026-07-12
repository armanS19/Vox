from typing import Literal, Optional

from pydantic import BaseModel, Field

Intent = Literal["booking", "complaint", "billing", "sales_lead", "question", "other"]


class Classification(BaseModel):
    intent: Intent = "other"
    urgency: int = Field(default=3, ge=1, le=5)
    caller_name: Optional[str] = None
    caller_number: Optional[str] = None
    summary: str = ""


class Ticket(BaseModel):
    id: Optional[str] = None
    transcript: str
    intent: Optional[str] = None
    urgency: Optional[int] = None
    caller_name: Optional[str] = None
    caller_number: Optional[str] = None
    summary: Optional[str] = None
    audio_url: Optional[str] = None
    callback_audio_url: Optional[str] = None
