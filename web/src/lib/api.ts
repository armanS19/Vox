export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export type Classification = {
  intent: string;
  urgency: number;
  caller_name: string | null;
  caller_number: string | null;
  summary: string;
};

export type Ticket = Classification & {
  id: string | null;
  transcript: string;
  audio_url: string | null;
  callback_audio_url: string | null;
};

export type StageEvent = {
  stage: "transcribe" | "classify" | "ticket" | "callback" | "complete";
  status: "start" | "done";
  transcript?: string;
  classification?: Classification;
  ticket_id?: string | null;
  persisted?: boolean;
  table?: string;
  script?: string;
  audio_url?: string | null;
  audio_b64?: string | null;
  stubbed?: boolean;
  ticket?: Ticket;
};

/** POST audio to the pipeline and surface each NDJSON stage event as it
 * arrives — the demo page renders these live. */
export async function processVoicemail(
  blob: Blob,
  filename: string,
  onEvent: (e: StageEvent) => void,
  accessToken?: string,
): Promise<void> {
  const form = new FormData();
  form.append("audio", blob, filename);

  const res = await fetch(`${API_URL}/api/process-voicemail`, {
    method: "POST",
    body: form,
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
  });
  if (!res.ok || !res.body) {
    throw new Error(`The pipeline returned ${res.status}. Is the API running?`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let newline;
    while ((newline = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (line) onEvent(JSON.parse(line) as StageEvent);
    }
  }
}
