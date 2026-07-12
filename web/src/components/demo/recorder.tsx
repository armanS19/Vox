"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

const MAX_SECONDS = 60;

function pickMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  for (const t of ["audio/webm", "audio/mp4", "audio/ogg"]) {
    if (MediaRecorder.isTypeSupported(t)) return t;
  }
  return "";
}

export function Recorder({
  onRecorded,
  disabled,
}: {
  onRecorded: (blob: Blob, filename: string) => void;
  disabled?: boolean;
}) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  useEffect(() => {
    if (!recording) return;
    const interval = setInterval(() => {
      setSeconds((s) => {
        if (s + 1 >= MAX_SECONDS) stop();
        return s + 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [recording]);

  const drawLevels = (analyser: AnalyserNode) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = canvas.offsetWidth * dpr;
    canvas.height = canvas.offsetHeight * dpr;
    const data = new Uint8Array(analyser.frequencyBinCount);

    const loop = () => {
      analyser.getByteFrequencyData(data);
      const { width: w, height: h } = canvas;
      ctx.clearRect(0, 0, w, h);
      const barW = 3 * dpr;
      const gap = 3 * dpr;
      const n = Math.floor(w / (barW + gap));
      for (let i = 0; i < n; i++) {
        const v = data[Math.floor((i / n) * data.length)] / 255;
        const bh = Math.max(2 * dpr, v * h * 0.9);
        ctx.fillStyle =
          v > 0.55 ? "rgba(232,163,61,0.95)" : "rgba(232,163,61,0.45)";
        ctx.fillRect(i * (barW + gap), (h - bh) / 2, barW, bh);
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  };

  const start = async () => {
    setError(null);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError(
        "Microphone access was denied. Allow it in your browser, or upload a file instead.",
      );
      return;
    }
    streamRef.current = stream;

    const audioCtx = new AudioContext();
    audioCtxRef.current = audioCtx;
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    audioCtx.createMediaStreamSource(stream).connect(analyser);
    drawLevels(analyser);

    const mimeType = pickMimeType();
    const recorder = new MediaRecorder(
      stream,
      mimeType ? { mimeType } : undefined,
    );
    recorderRef.current = recorder;
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = () => {
      const type = recorder.mimeType || "audio/webm";
      const ext = type.includes("mp4") ? ".mp4" : type.includes("ogg") ? ".ogg" : ".webm";
      onRecorded(new Blob(chunks, { type }), `voicemail${ext}`);
    };
    recorder.start();
    setSeconds(0);
    setRecording(true);
  };

  const stop = () => {
    recorderRef.current?.stop();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    cancelAnimationFrame(rafRef.current);
    audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
    const canvas = canvasRef.current;
    canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    setRecording(false);
  };

  return (
    <div className="w-full">
      <div
        className={cn(
          "relative h-24 overflow-hidden rounded-md border bg-ink transition-colors",
          recording ? "border-alert/60" : "border-line",
        )}
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 h-full w-full"
        />
        {!recording && (
          <p className="absolute inset-0 flex items-center justify-center font-mono text-xs text-muted">
            mic input appears here
          </p>
        )}
        {recording && (
          <span className="absolute right-3 top-2 flex items-center gap-2 font-mono text-xs text-alert">
            <span className="h-2 w-2 animate-pulse rounded-full bg-alert" />
            REC 00:{String(seconds).padStart(2, "0")}
          </span>
        )}
      </div>

      <div className="mt-3 flex items-center gap-3">
        {!recording ? (
          <button
            onClick={start}
            disabled={disabled}
            className="inline-flex h-10 items-center rounded-md bg-signal px-4 text-sm font-medium text-ink transition-colors hover:bg-signal-bright disabled:pointer-events-none disabled:opacity-40"
          >
            Record a voicemail
          </button>
        ) : (
          <button
            onClick={stop}
            className="inline-flex h-10 items-center rounded-md bg-alert px-4 text-sm font-medium text-ink transition-colors hover:bg-alert-bright"
          >
            Stop and process
          </button>
        )}
        <span className="font-mono text-xs text-muted">
          up to {MAX_SECONDS}s
        </span>
      </div>

      {error && <p className="mt-3 text-sm text-alert">{error}</p>}
    </div>
  );
}
