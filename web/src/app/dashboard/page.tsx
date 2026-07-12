import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { DashboardShell } from "@/components/dashboard/shell";
import { TicketQueue } from "@/components/dashboard/ticket-queue";

export const metadata: Metadata = { title: "Ticket queue — Vox" };

export default function DashboardPage() {
  return (
    <>
      <DashboardShell>
        <TicketQueue />
      </DashboardShell>
      <Footer />
    </>
  );
}
