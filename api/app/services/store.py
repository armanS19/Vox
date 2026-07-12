"""Supabase persistence: audio files to Storage, tickets to Postgres.

The backend holds the service-role key, which bypasses RLS — so tenant
scoping is enforced here by only ever writing tickets to a business the
authenticated caller owns. Public demo traffic goes to demo_tickets.
Without Supabase configured, everything degrades to in-memory no-ops.
"""

import logging
import uuid
from typing import Any, Optional

from ..config import get_settings

logger = logging.getLogger(__name__)

_client = None


def get_client():
    global _client
    settings = get_settings()
    if not settings.supabase_url or not settings.supabase_service_role_key:
        return None
    if _client is None:
        from supabase import create_client

        _client = create_client(
            settings.supabase_url, settings.supabase_service_role_key
        )
    return _client


def upload_audio(bucket: str, data: bytes, content_type: str, ext: str) -> Optional[str]:
    """Upload audio to a public bucket; returns its public URL, or None."""
    client = get_client()
    if client is None:
        return None
    path = f"{uuid.uuid4()}{ext}"
    try:
        client.storage.from_(bucket).upload(
            path, data, {"content-type": content_type}
        )
        return client.storage.from_(bucket).get_public_url(path)
    except Exception:
        logger.exception("audio upload to %s failed", bucket)
        return None


def insert_ticket(table: str, row: dict[str, Any]) -> Optional[str]:
    """Insert a ticket row; returns its id, or None when unpersisted."""
    client = get_client()
    if client is None:
        return None
    try:
        result = client.table(table).insert(row).execute()
        return result.data[0]["id"]
    except Exception:
        logger.exception("ticket insert into %s failed", table)
        return None


def upsert_ticket_by_call_sid(row: dict[str, Any]) -> tuple[Optional[str], bool]:
    """Insert a phone ticket, on conflict (call_sid) do nothing.

    Returns (ticket_id, created). A Twilio webhook retry that races past
    the early duplicate check hits the unique index instead and is
    silently dropped — (None, False)."""
    client = get_client()
    if client is None:
        return None, True  # unpersisted, but not a duplicate: keep going
    try:
        result = (
            client.table("tickets")
            .upsert(row, on_conflict="call_sid", ignore_duplicates=True)
            .execute()
        )
        if result.data:
            return result.data[0]["id"], True
        return None, False
    except Exception:
        logger.exception("phone ticket upsert failed")
        return None, True


def ticket_exists_for_call(call_sid: str) -> bool:
    """Fast idempotency check before reprocessing a retried webhook."""
    client = get_client()
    if client is None:
        return False
    try:
        result = (
            client.table("tickets")
            .select("id")
            .eq("call_sid", call_sid)
            .limit(1)
            .execute()
        )
        return bool(result.data)
    except Exception:
        logger.exception("call_sid lookup failed")
        return False


def phone_business() -> Optional[dict]:
    """The business that owns the live phone line: pinned via
    VOX_PHONE_BUSINESS_ID, else the oldest business (single-tenant MVP)."""
    client = get_client()
    if client is None:
        return None
    settings = get_settings()
    try:
        query = client.table("businesses").select("id, name")
        if settings.vox_phone_business_id:
            query = query.eq("id", settings.vox_phone_business_id)
        else:
            query = query.order("created_at", desc=False)
        result = query.limit(1).execute()
        return result.data[0] if result.data else None
    except Exception:
        logger.exception("failed to resolve the phone-line business")
        return None


def insert_callback_url(table: str, ticket_id: str, url: str) -> None:
    client = get_client()
    if client is None:
        return
    try:
        client.table(table).update({"callback_audio_url": url}).eq(
            "id", ticket_id
        ).execute()
    except Exception:
        logger.exception("callback url update on %s failed", table)


def business_for_user(access_token: str) -> Optional[dict]:
    """Resolve a Supabase access token to the caller's business, if any."""
    client = get_client()
    if client is None:
        return None
    try:
        user = client.auth.get_user(access_token)
        if user is None or user.user is None:
            return None
        result = (
            client.table("businesses")
            .select("id, name")
            .eq("owner_id", user.user.id)
            .limit(1)
            .execute()
        )
        return result.data[0] if result.data else None
    except Exception:
        logger.exception("failed to resolve business for token")
        return None
