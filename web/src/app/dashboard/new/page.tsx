import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { DashboardShell } from "@/components/dashboard/shell";
import { DemoConsole } from "@/components/demo/demo-console";

export const metadata: Metadata = { title: "Process a voicemail — Vox" };

export default function NewTicketPage() {
  return (
    <>
      <DashboardShell>
        <h1 className="font-display text-3xl font-medium">
          Process a voicemail
        </h1>
        <p className="mt-2 max-w-xl text-sm text-muted">
          Runs the same pipeline as the public demo, but the ticket lands in
          your real queue.
        </p>
        <div className="mt-8">
          <DemoConsole authenticated />
        </div>
      </DashboardShell>
      <Footer />
    </>
  );
}
