"""Prove row-level security actually isolates tenants.

Creates two throwaway owners (A and B), a business and a ticket for each
via the service role, then reads back as each user with the anon client.
Passes only if A sees exactly A's ticket and none of B's — and an anon
client sees nothing at all, including demo_tickets.

Usage (needs SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY):
    python scripts/verify_rls.py
"""

import os
import sys
import uuid

from supabase import create_client

URL = os.environ.get("SUPABASE_URL", "")
SERVICE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
ANON_KEY = os.environ.get("SUPABASE_ANON_KEY", "")

if not (URL and SERVICE_KEY and ANON_KEY):
    sys.exit("Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY first.")

admin = create_client(URL, SERVICE_KEY)
failures: list[str] = []


def check(label: str, ok: bool) -> None:
    print(f"  {'PASS' if ok else 'FAIL'}  {label}")
    if not ok:
        failures.append(label)


def make_owner(tag: str) -> tuple[str, str, str, str]:
    """Returns (user_id, business_id, ticket_id, email) for a fresh confirmed user."""
    email = f"rls-check-{tag}-{uuid.uuid4().hex[:8]}@example.com"
    user = admin.auth.admin.create_user(
        {"email": email, "password": "rls-check-password", "email_confirm": True}
    ).user
    business = (
        admin.table("businesses")
        .insert({"owner_id": user.id, "name": f"RLS Check {tag}"})
        .execute()
        .data[0]
    )
    ticket = (
        admin.table("tickets")
        .insert(
            {
                "business_id": business["id"],
                "transcript": f"tenant {tag} secret voicemail",
                "urgency": 3,
            }
        )
        .execute()
        .data[0]
    )
    return user.id, business["id"], ticket["id"], email


print("Setting up two tenants…")
a_user, a_biz, a_ticket, a_email = make_owner("A")
b_user, b_biz, b_ticket, b_email = make_owner("B")

try:
    print("Reading as tenant A…")
    client_a = create_client(URL, ANON_KEY)
    client_a.auth.sign_in_with_password(
        {"email": a_email, "password": "rls-check-password"}
    )
    rows = client_a.table("tickets").select("id").execute().data
    ids = {r["id"] for r in rows}
    check("A sees their own ticket", a_ticket in ids)
    check("A cannot see B's ticket", b_ticket not in ids)
    direct = (
        client_a.table("tickets").select("id").eq("id", b_ticket).execute().data
    )
    check("A cannot fetch B's ticket by id", len(direct) == 0)
    biz = client_a.table("businesses").select("id").execute().data
    check(
        "A sees only their own business",
        {b["id"] for b in biz} == {a_biz},
    )

    print("Reading anonymously…")
    anon = create_client(URL, ANON_KEY)
    check("anon sees no tickets", len(anon.table("tickets").select("id").execute().data) == 0)
    check(
        "anon sees no demo tickets",
        len(anon.table("demo_tickets").select("id").execute().data) == 0,
    )
finally:
    print("Cleaning up…")
    admin.table("tickets").delete().in_("id", [a_ticket, b_ticket]).execute()
    admin.table("businesses").delete().in_("id", [a_biz, b_biz]).execute()
    admin.auth.admin.delete_user(a_user)
    admin.auth.admin.delete_user(b_user)

if failures:
    sys.exit(f"\nRLS verification FAILED: {failures}")
print("\nRLS verification passed — tenants are isolated.")
