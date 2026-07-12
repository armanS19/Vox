import { cn } from "@/lib/cn";

type BadgeProps = React.HTMLAttributes<HTMLSpanElement> & {
  tone?: "neutral" | "signal" | "wire" | "alert";
};

const tones = {
  neutral: "border-line text-muted",
  signal: "border-signal/40 text-signal",
  wire: "border-wire/40 text-wire",
  alert: "border-alert/40 text-alert",
};

export function Badge({ tone = "neutral", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded border px-2 py-0.5 font-mono text-xs uppercase tracking-wider",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

/** Map a 1–5 urgency to a display tone: 4+ burns, 3 warms, below hums. */
export function urgencyTone(urgency: number | null): BadgeProps["tone"] {
  if (urgency == null) return "neutral";
  if (urgency >= 4) return "alert";
  if (urgency === 3) return "signal";
  return "wire";
}
