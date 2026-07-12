"use client";

import { useState } from "react";
import { getSupabase, type TicketRow } from "@/lib/supabase";

const STATUSES: TicketRow["status"][] = ["new", "acknowledged", "resolved"];

export function StatusSelect({
  ticket,
  onChanged,
}: {
  ticket: TicketRow;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState(false);

  const update = async (status: TicketRow["status"]) => {
    const supabase = getSupabase();
    if (!supabase || status === ticket.status) return;
    setBusy(true);
    await supabase.from("tickets").update({ status }).eq("id", ticket.id);
    setBusy(false);
    onChanged();
  };

  return (
    <label className="flex items-center gap-2 font-mono text-xs text-muted">
      status
      <select
        value={ticket.status}
        disabled={busy}
        onChange={(e) => update(e.target.value as TicketRow["status"])}
        className="rounded-md border border-line bg-ink px-2 py-1.5 font-mono text-xs text-bone focus:border-signal focus:outline-none disabled:opacity-40"
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
    </label>
  );
}
