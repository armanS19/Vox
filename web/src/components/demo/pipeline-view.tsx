"use client";

import { Badge, urgencyTone } from "@/components/ui/badge";
import { UrgencyMeter } from "@/components/ui/urgency-meter";
import type { StageEvent, Ticket } from "@/lib/api";
import { cn } from "@/lib/cn";

export type StageKey = "transcribe" | "classify" | "ticket" | "callback";

export type StageState = {
  status: "pending" | "active" | "done";
  event?: StageEvent;
};

export type PipelineState = Record<StageKey, StageState>;

export const initialPipeline: PipelineState = {
  transcribe: { status: "pending" },
  classify: { status: "pending" },
  ticket: { status: "pending" },
  callback: { status: "pending" },
};

const LABELS: Record<StageKey, { title: string; active: string }> = {
  transcribe: { title: "Transcribe", active: "listening to the recording…" },
  classify: { title: "Classify", active: "reading intent and urgency…" },
  ticket: { title: "Log ticket", active: "writing the ticket…" },
  callback: { title: "Voice callback", active: "generating the confirmation…" },
};

export function PipelineView({ state }: { state: PipelineState }) {
  return (
    <ol className="space-y-3">
      {(Object.keys(LABELS) as StageKey[]).map((key, i) => (
        <StageRow key={key} index={i} stageKey={key} stage={state[key]} />
      ))}
    </ol>
  );
}

function StageRow({
  index,
  stageKey,
  stage,
}: {
  index: number;
  stageKey: StageKey;
  stage: StageState;
}) {
  const { title, active } = LABELS[stageKey];
  return (
    <li
      className={cn(
        "rounded-md border p-4 transition-colors",
        stage.status === "pending" && "border-line/60 opacity-50",
        stage.status === "active" && "border-signal/60",
        stage.status === "done" && "border-line",
      )}
    >
      <div className="flex items-center gap-3">
        <StageDot status={stage.status} />
        <span className="font-mono text-xs text-muted">
          0{index + 1}
        </span>
        <h3 className="font-display text-base font-medium">{title}</h3>
        {stage.status === "active" && (
          <span className="font-mono text-xs text-signal">{active}</span>
        )}
        {stage.status === "done" && stage.event?.stubbed && (
          <Badge tone="neutral">stubbed — no API key</Badge>
        )}
      </div>
      {stage.status === "done" && stage.event && (
        <StagePayload stageKey={stageKey} event={stage.event} />
      )}
    </li>
  );
}

function StageDot({ status }: { status: StageState["status"] }) {
  if (status === "done") {
    return <span className="font-mono text-sm text-wire">✓</span>;
  }
  return (
    <span
      className={cn(
        "h-2 w-2 rounded-full",
        status === "active" ? "animate-pulse bg-signal" : "bg-line",
      )}
    />
  );
}

function StagePayload({
  stageKey,
  event,
}: {
  stageKey: StageKey;
  event: StageEvent;
}) {
  switch (stageKey) {
    case "transcribe":
      return (
        <p className="mt-3 border-l-2 border-line pl-3 font-mono text-sm leading-relaxed text-bone">
          “{event.transcript}”
        </p>
      );
    case "classify": {
      const c = event.classification;
      if (!c) return null;
      return (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge tone="signal">{c.intent.replace("_", " ")}</Badge>
          <Badge tone={urgencyTone(c.urgency)}>urgency {c.urgency}</Badge>
          <UrgencyMeter urgency={c.urgency} />
          {c.caller_name && <Badge tone="neutral">{c.caller_name}</Badge>}
          {c.caller_number && <Badge tone="neutral">{c.caller_number}</Badge>}
        </div>
      );
    }
    case "ticket":
      return (
        <p className="mt-3 font-mono text-xs text-muted">
          {event.persisted
            ? `ticket ${String(event.ticket_id).slice(0, 8)} logged to ${event.table === "tickets" ? "your queue" : "the demo queue"}`
            : "demo mode — ticket built but not persisted (Supabase not configured)"}
        </p>
      );
    case "callback":
      return (
        <div className="mt-3 space-y-2">
          <p className="text-sm leading-relaxed text-muted">“{event.script}”</p>
          <CallbackAudio event={event} />
        </div>
      );
    default:
      return null;
  }
}

function CallbackAudio({ event }: { event: StageEvent }) {
  const src = event.audio_url
    ? event.audio_url
    : event.audio_b64
      ? `data:audio/mpeg;base64,${event.audio_b64}`
      : null;
  if (!src) {
    return (
      <p className="font-mono text-xs text-muted">
        no audio — add an ElevenLabs key to hear the callback spoken
      </p>
    );
  }
  return <audio controls src={src} className="h-10 w-full" />;
}

export function TicketResult({ ticket }: { ticket: Ticket }) {
  return (
    <div className="rounded-md border border-wire/40 bg-ink p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="font-mono text-xs text-muted">
          {ticket.id ? `TKT-${ticket.id.slice(0, 8)}` : "TKT-DEMO"}
        </span>
        <div className="flex items-center gap-2">
          <Badge tone={urgencyTone(ticket.urgency)}>
            urgency {ticket.urgency}
          </Badge>
          <Badge tone="signal">{ticket.intent?.replace("_", " ")}</Badge>
        </div>
      </div>
      <p className="text-sm leading-relaxed text-bone">{ticket.summary}</p>
      {(ticket.caller_name || ticket.caller_number) && (
        <p className="mt-2 font-mono text-xs text-muted">
          {[ticket.caller_name, ticket.caller_number]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
      <p className="mt-3 flex items-center gap-2 font-mono text-xs text-wire">
        <span aria-hidden="true">✓</span> processed — this is what lands in the
        dashboard queue
      </p>
    </div>
  );
}
