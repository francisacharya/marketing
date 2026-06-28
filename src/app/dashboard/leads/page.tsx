import { PrismaClient } from "@prisma/client";
import { LeadsTable } from "@/components/dashboard/LeadsTable";

const prisma = new PrismaClient();
export const dynamic = "force-dynamic";

export default async function LeadsPage() {
  const [rawLeads, campaigns] = await Promise.all([
    prisma.lead.findMany({
      include: { campaign: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.campaign.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  const leads = rawLeads.map(l => ({
    ...l,
    createdAt: l.createdAt.toISOString(),
    updatedAt: l.updatedAt.toISOString(),
  }));

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-6 py-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Leads</h2>
        <p className="text-muted-foreground text-sm mt-1">
          Manage and track every lead captured across your campaigns and landing pages.
        </p>
      </div>
      <LeadsTable leads={leads} campaigns={campaigns} />
    </main>
  );
}
