"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Badge } from "@/components/ui/badge";
import { UrgencyMeter } from "@/components/ui/urgency-meter";
import { cn } from "@/lib/cn";

type Phase = "listening" | "resolving" | "ticket";

const PHASE_MS: Record<Phase, number> = {
  listening: 3600,
  resolving: 1100,
  ticket: 4200,
};

const NEXT: Record<Phase, Phase> = {
  listening: "resolving",
  resolving: "ticket",
  ticket: "listening",
};

/** The signature moment: a live voicemail waveform that resolves into a
 * structured ticket — the product's whole mechanic, shown not told. */
function subscribeReducedMotion(onChange: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

export function WaveformHero() {
  const [phase, setPhase] = useState<Phase>("listening");
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const t = setTimeout(() => setPhase(NEXT[phase]), PHASE_MS[phase]);
    return () => clearTimeout(t);
  }, [phase, reduced]);

  const shown: Phase = reduced ? "ticket" : phase;

  return (
    <div className="w-full overflow-hidden rounded-lg border border-line bg-slate">
      <ConsoleHeader phase={shown} />
      <div className="console-screen relative h-64 sm:h-72">
        <WaveformCanvas
          quiet={shown !== "listening"}
          frozen={reduced}
        />
        <TicketOverlay visible={shown === "ticket"} />
      </div>
    </div>
  );
}

function ConsoleHeader({ phase }: { phase: Phase }) {
  const items: Record<Phase, { dot: string; label: string; text: string }> = {
    listening: {
      dot: "bg-alert",
      label: "REC",
      text: "incoming voicemail — 00:00:14",
    },
    resolving: {
      dot: "bg-signal",
      label: "PARSE",
      text: "speech → structure",
    },
    ticket: {
      dot: "bg-wire",
      label: "LOGGED",
      text: "ticket #0042 — callback sent",
    },
  };
  const item = items[phase];
  return (
    <div className="flex items-center gap-3 border-b border-line px-4 py-2.5 font-mono text-xs">
      <span className="flex items-center gap-2">
        <span
          className={cn(
            "h-2 w-2 rounded-full",
            item.dot,
            phase === "listening" && "animate-pulse",
          )}
        />
        <span className="tracking-[0.2em] text-bone">{item.label}</span>
      </span>
      <span className="text-muted">{item.text}</span>
    </div>
  );
}

function WaveformCanvas({ quiet, frozen }: { quiet: boolean; frozen: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Eased 0..1 amplitude, mutated inside the rAF loop so phase changes
  // glide instead of snapping.
  const ampRef = useRef(1);
  const targetRef = useRef(1);

  useEffect(() => {
    targetRef.current = quiet ? 0.06 : 1;
  }, [quiet]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    const dpr = window.devicePixelRatio || 1;

    const resize = () => {
      canvas.width = canvas.offsetWidth * dpr;
      canvas.height = canvas.offsetHeight * dpr;
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = (t: number) => {
      const { width: w, height: h } = canvas;
      ctx.clearRect(0, 0, w, h);

      ampRef.current += (targetRef.current - ampRef.current) * 0.06;
      const amp = ampRef.current;

      const barW = 3 * dpr;
      const gap = 4 * dpr;
      const n = Math.floor(w / (barW + gap));
      const mid = h / 2;

      for (let i = 0; i < n; i++) {
        // Layered sines read as speech cadence without being random noise.
        const v =
          Math.abs(
            Math.sin(i * 0.32 + t * 0.0021) * 0.55 +
              Math.sin(i * 0.9 - t * 0.0013) * 0.3 +
              Math.sin(i * 0.13 + t * 0.0034) * 0.15,
          ) *
            0.85 +
          0.06;
        const bh = Math.max(2 * dpr, v * amp * (h * 0.72));
        const x = i * (barW + gap) + gap;
        ctx.fillStyle =
          v > 0.6 ? "rgba(232,163,61,0.95)" : "rgba(232,163,61,0.45)";
        ctx.fillRect(x, mid - bh / 2, barW, bh);
      }
    };

    if (frozen) {
      ampRef.current = 0.35;
      draw(1200);
    } else {
      const loop = (t: number) => {
        draw(t);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [frozen]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 h-full w-full"
    />
  );
}

function TicketOverlay({ visible }: { visible: boolean }) {
  const rows = [
    { delay: "delay-100", node: <CallerRow key="caller" /> },
    { delay: "delay-200", node: <SummaryRow key="summary" /> },
    { delay: "delay-300", node: <CallbackRow key="callback" /> },
  ];
  return (
    <div
      className={cn(
        "absolute inset-0 flex items-center justify-center p-4 transition-opacity duration-500",
        visible ? "opacity-100" : "pointer-events-none opacity-0",
      )}
    >
      <div className="w-full max-w-md rounded-md border border-line bg-ink p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-mono text-xs text-muted">TKT-0042</span>
          <div className="flex items-center gap-2">
            <Badge tone="alert">urgency 4</Badge>
            <Badge tone="signal">booking</Badge>
          </div>
        </div>
        {rows.map(({ delay, node }, i) => (
          <div
            key={i}
            className={cn(
              "transition-all duration-500",
              delay,
              visible ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
            )}
          >
            {node}
          </div>
        ))}
      </div>
    </div>
  );
}

function CallerRow() {
  return (
    <div className="flex items-center justify-between border-b border-line pb-2">
      <div>
        <p className="text-sm text-bone">Dana Whitfield</p>
        <p className="font-mono text-xs text-muted">(555) 014-2276</p>
      </div>
      <UrgencyMeter urgency={4} />
    </div>
  );
}

function SummaryRow() {
  return (
    <p className="border-b border-line py-2 text-sm leading-relaxed text-muted">
      Kitchen sink is flooding — needs a plumber today, before 3pm if possible.
    </p>
  );
}

function CallbackRow() {
  return (
    <div className="flex items-center gap-2 pt-2 font-mono text-xs text-wire">
      <span aria-hidden="true">✓</span>
      <span>voice callback sent — “we got your message, expect a call today”</span>
    </div>
  );
}
