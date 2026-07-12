from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import get_settings
from .routers import telephony, voicemail

settings = get_settings()

app = FastAPI(title="Vox API", version="0.1.0")
app.include_router(voicemail.router)
app.include_router(telephony.router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "services": {
            "supabase": bool(settings.supabase_url),
            "gemini": bool(settings.gemini_api_key),
            "elevenlabs": bool(settings.elevenlabs_api_key),
            "twilio": bool(
                settings.twilio_account_sid and settings.twilio_auth_token
            ),
        },
    }
