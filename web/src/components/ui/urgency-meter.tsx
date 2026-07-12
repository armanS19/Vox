import { cn } from "@/lib/cn";

/** Five-segment VU-style meter for ticket urgency. */
export function UrgencyMeter({
  urgency,
  className,
}: {
  urgency: number | null;
  className?: string;
}) {
  const level = urgency ?? 0;
  return (
    <div
      role="meter"
      aria-valuenow={level}
      aria-valuemin={1}
      aria-valuemax={5}
      aria-label={`Urgency ${level} of 5`}
      className={cn("flex items-end gap-0.5", className)}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className={cn(
            "w-1 rounded-sm",
            n <= 2 ? "h-2" : n <= 4 ? "h-3" : "h-4",
            n <= level
              ? level >= 4
                ? "bg-alert"
                : level === 3
                  ? "bg-signal"
                  : "bg-wire"
              : "bg-line",
          )}
        />
      ))}
    </div>
  );
}
