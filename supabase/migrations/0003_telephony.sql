-- Telephony: tickets can now originate from a real phone call via Twilio.
-- call_sid is the idempotency key — Twilio retries webhooks, and a retried
-- recording-status callback must never mint a second ticket.

alter table tickets
  add column call_sid text unique,
  add column source text not null default 'demo' check (source in ('demo', 'phone'));
