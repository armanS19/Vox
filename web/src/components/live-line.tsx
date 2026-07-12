import { cn } from "@/lib/cn";

const number = process.env.NEXT_PUBLIC_VOX_PHONE_NUMBER;

/** The real Twilio number, when configured — call it and the voicemail
 * lands in the pipeline like any demo recording. Renders nothing until
 * NEXT_PUBLIC_VOX_PHONE_NUMBER is set. */
export function LiveLine({ className }: { className?: string }) {
  if (!number) return null;
  return (
    <p className={cn("font-mono text-xs text-muted", className)}>
      <span className="uppercase tracking-[0.2em]">Or call the live line</span>{" "}
      <a
        href={`tel:${number.replace(/[^+\d]/g, "")}`}
        className="text-signal hover:underline"
      >
        {number}
      </a>
    </p>
  );
}
