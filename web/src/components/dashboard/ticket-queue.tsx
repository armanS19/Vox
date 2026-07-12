"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Badge, urgencyTone } from "@/components/ui/badge";
import { UrgencyMeter } from "@/components/ui/urgency-meter";
import { ensureBusiness, getSupabase, type TicketRow } from "@/lib/supabase";
import { StatusSelect } from "./status-select";

export function TicketQueue() {
  const [tickets, setTickets] = useState<TicketRow[] | null>(null);
  const [businessName, setBusinessName] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    ensureBusiness()
      .then((business) => {
        if (business) setBusinessName(business.name);
        return supabase
          .from("tickets")
          .select("*")
          .order("urgency", { ascending: false, nullsFirst: false })
          .order("created_at", { ascending: false });
      })
      .then(({ data, error }) => {
        if (error) setError(`Couldn’t load tickets: ${error.message}`);
        else setTickets(data as TicketRow[]);
      });
  }, []);

  useEffect(load, [load]);

  if (error) {
    return (
      <p className="rounded-md border border-alert/40 bg-slate p-4 text-sm text-bone">
        <span className="mb-1 block font-mono text-xs uppercase tracking-[0.2em] text-alert">
          error
        </span>
        {error}
      </p>
    );
  }

  if (tickets === null) {
    return <p className="font-mono text-xs text-muted">loading queue…</p>;
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-signal">
            {businessName || "Your business"}
          </p>
          <h1 className="mt-2 font-display text-3xl font-medium">
            Ticket queue
          </h1>
        </div>
        <p className="font-mono text-xs text-muted">
          {tickets.length} ticket{tickets.length === 1 ? "" : "s"} · urgent
          first
        </p>
      </div>

      {tickets.length === 0 ? (
        <div className="mt-10 rounded-lg border border-line bg-slate p-8">
          <h2 className="font-display text-lg font-medium">
            No tickets yet — good news, or a quiet phone
          </h2>
          <p className="mt-2 max-w-md text-sm text-muted">
            Process a voicemail and it lands here, ranked by urgency.
          </p>
          <Link
            href="/dashboard/new"
            className="mt-5 inline-flex h-10 items-center rounded-md bg-signal px-4 text-sm font-medium text-ink transition-colors hover:bg-signal-bright"
          >
            Process a voicemail
          </Link>
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {tickets.map((t) => (
            <TicketRowItem key={t.id} ticket={t} onChanged={load} />
          ))}
        </ul>
      )}
    </>
  );
}

function TicketRowItem({
  ticket,
  onChanged,
}: {
  ticket: TicketRow;
  onChanged: () => void;
}) {
  return (
    <li
      className={
        "rounded-lg border border-line bg-slate p-4 transition-opacity " +
        (ticket.status === "resolved" ? "opacity-55" : "")
      }
    >
      <div className="flex flex-wrap items-center gap-3">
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
        <span className="ml-auto font-mono text-xs text-muted">
          {new Date(ticket.created_at).toLocaleString()}
        </span>
      </div>
      <Link
        href={`/dashboard/tickets/${ticket.id}`}
        className="mt-3 block text-sm leading-relaxed text-bone hover:text-signal"
      >
        {ticket.summary || ticket.transcript.slice(0, 140)}
      </Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <span className="font-mono text-xs text-muted">
          {[ticket.caller_name, ticket.caller_number]
            .filter(Boolean)
            .join(" · ") || "caller unknown"}
        </span>
        <StatusSelect ticket={ticket} onChanged={onChanged} />
      </div>
    </li>
  );
}
