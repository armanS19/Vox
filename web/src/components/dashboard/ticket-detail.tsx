"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Badge, urgencyTone } from "@/components/ui/badge";
import { UrgencyMeter } from "@/components/ui/urgency-meter";
import { getSupabase, type TicketRow } from "@/lib/supabase";
import { StatusSelect } from "./status-select";

export function TicketDetail({ id }: { id: string }) {
  const [ticket, setTicket] = useState<TicketRow | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    supabase
      .from("tickets")
      .select("*")
      .eq("id", id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) {
          setError(`Couldn’t load this ticket: ${error.message}`);
        } else if (!data) {
          setError("This ticket doesn’t exist — or belongs to another business.");
        } else {
          setTicket(data as TicketRow);
        }
      });
  }, [id]);

  useEffect(load, [load]);

  if (error) {
    return (
      <div>
        <p className="rounded-md border border-alert/40 bg-slate p-4 text-sm text-bone">
          <span className="mb-1 block font-mono text-xs uppercase tracking-[0.2em] text-alert">
            error
          </span>
          {error}
        </p>
        <Link
          href="/dashboard"
          className="mt-4 inline-block text-sm text-signal hover:underline"
        >
          ← Back to the queue
        </Link>
      </div>
    );
  }

  if (!ticket) {
    return <p className="font-mono text-xs text-muted">loading ticket…</p>;
  }

  return (
    <div className="max-w-3xl">
      <Link
        href="/dashboard"
        className="font-mono text-xs text-muted hover:text-bone"
      >
        ← queue
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="font-mono text-sm text-muted">
          TKT-{ticket.id.slice(0, 8)}
        </span>
        <UrgencyMeter urgency={ticket.urgency} />
        <Badge tone={urgencyTone(ticket.urgency)}>
          urgency {ticket.urgency ?? "—"}
        </Badge>
        {ticket.intent && (
          <Badge tone="signal">{ticket.intent.replace("_", " ")}</Badge>
        )}
        <Badge tone={ticket.source === "phone" ? "wire" : "neutral"}>
          {ticket.source === "phone" ? "phone" : "demo"}
        </Badge>
        <span className="ml-auto">
          <StatusSelect ticket={ticket} onChanged={load} />
        </span>
      </div>

      <h1 className="mt-6 font-display text-2xl font-medium leading-snug">
        {ticket.summary || "Voicemail"}
      </h1>

      <dl className="mt-4 grid gap-4 sm:grid-cols-2">
        <MetaItem label="caller" value={ticket.caller_name ?? "unknown"} />
        <MetaItem label="number" value={ticket.caller_number ?? "unknown"} />
        <MetaItem
          label="received"
          value={new Date(ticket.created_at).toLocaleString()}
        />
        <MetaItem label="status" value={ticket.status} />
      </dl>

      <section className="mt-8">
        <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
          Transcript
        </h2>
        <p className="mt-3 rounded-md border border-line bg-slate p-4 font-mono text-sm leading-relaxed text-bone">
          “{ticket.transcript}”
        </p>
      </section>

      <section className="mt-6 grid gap-6 sm:grid-cols-2">
        <AudioBlock
          label={
            ticket.source === "phone"
              ? "Call recording (via Twilio)"
              : "Original voicemail"
          }
          src={ticket.audio_url}
        />
        <AudioBlock
          label="Callback confirmation"
          src={ticket.callback_audio_url}
        />
      </section>
    </div>
  );
}

function MetaItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-line bg-slate p-3">
      <dt className="font-mono text-xs text-muted">{label}</dt>
      <dd className="mt-1 text-sm text-bone">{value}</dd>
    </div>
  );
}

function AudioBlock({ label, src }: { label: string; src: string | null }) {
  return (
    <div>
      <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
        {label}
      </h2>
      {src ? (
        <audio controls src={src} className="mt-3 h-10 w-full" />
      ) : (
        <p className="mt-3 rounded-md border border-line bg-slate p-3 font-mono text-xs text-muted">
          no audio stored for this ticket
        </p>
      )}
    </div>
  );
}
