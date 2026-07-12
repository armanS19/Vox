"""Speech-to-text via self-hosted faster-whisper.

The model is loaded lazily on first use and cached for the process
lifetime. If loading or decoding fails (no model download, unsupported
codec), we return a canned transcript marked stubbed=True so the rest of
the pipeline stays demoable.
"""

import logging
import tempfile
from pathlib import Path
from threading import Lock

from ..config import get_settings

logger = logging.getLogger(__name__)

_model = None
_model_lock = Lock()

STUB_TRANSCRIPT = (
    "Hi, this is Dana Whitfield. My kitchen sink is flooding and I need a "
    "plumber out today if at all possible — before 3pm would be ideal. "
    "You can reach me at 555-014-2276. Thanks."
)


def _get_model():
    global _model
    with _model_lock:
        if _model is None:
            from faster_whisper import WhisperModel

            settings = get_settings()
            logger.info("loading faster-whisper model %s", settings.whisper_model)
            _model = WhisperModel(
                settings.whisper_model, device="cpu", compute_type="int8"
            )
    return _model


def transcribe(audio_bytes: bytes, filename: str = "voicemail.webm") -> dict:
    """Returns {"transcript": str, "stubbed": bool}. Blocking — call in a thread."""
    try:
        model = _get_model()
        suffix = Path(filename).suffix or ".webm"
        with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as f:
            f.write(audio_bytes)
            tmp_path = f.name
        try:
            segments, _info = model.transcribe(tmp_path, vad_filter=True)
            text = " ".join(s.text.strip() for s in segments).strip()
        finally:
            Path(tmp_path).unlink(missing_ok=True)
        if not text:
            return {"transcript": "(no speech detected)", "stubbed": False}
        return {"transcript": text, "stubbed": False}
    except Exception:
        logger.exception("transcription failed, falling back to stub")
        return {"transcript": STUB_TRANSCRIPT, "stubbed": True}
