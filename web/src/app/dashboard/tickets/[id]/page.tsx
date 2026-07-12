import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { DashboardShell } from "@/components/dashboard/shell";
import { TicketDetail } from "@/components/dashboard/ticket-detail";

export const metadata: Metadata = { title: "Ticket — Vox" };

export default async function TicketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <>
      <DashboardShell>
        <TicketDetail id={id} />
      </DashboardShell>
      <Footer />
    </>
  );
}
