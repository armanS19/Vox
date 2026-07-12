from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """All external-service keys are optional: a missing key downgrades that
    pipeline stage to a stub so the app runs end to end with zero accounts."""

    supabase_url: str = ""
    supabase_service_role_key: str = ""
    gemini_api_key: str = ""
    elevenlabs_api_key: str = ""
    elevenlabs_voice_id: str = "21m00Tcm4TlvDq8ikWAM"
    whisper_model: str = "base"
    cors_origins: str = "http://localhost:3000,http://localhost:3001"

    # Twilio telephony — all optional; without them the phone path is off
    # and the browser demo keeps working exactly as before.
    twilio_account_sid: str = ""
    twilio_auth_token: str = ""
    twilio_phone_number: str = ""
    # Public https origin of this API (e.g. https://vox-api.onrender.com).
    # Twilio signs webhooks against the URL *it* called; behind Render's
    # proxy the request URL says http, so validation needs the real origin.
    public_base_url: str = ""
    # Pin phone tickets to one business; unset falls back to the oldest row.
    vox_phone_business_id: str = ""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
