import { PrismaClient } from "@prisma/client";
import { CampaignsGrid } from "@/components/dashboard/CampaignsGrid";

const prisma = new PrismaClient();
export const dynamic = "force-dynamic";

export default async function CampaignsPage() {
  const raw = await prisma.campaign.findMany({
    include: { landingPages: true },
    orderBy: { createdAt: "desc" },
  });

  // Prisma Decimal is not serializable for RSC → Client boundary; convert to number
  const campaigns = raw.map((c) => ({
    ...c,
    budget: Number(c.budget),
    spend: Number(c.spend),
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
    landingPages: c.landingPages.map((lp) => ({
      ...lp,
      createdAt: lp.createdAt.toISOString(),
      updatedAt: lp.updatedAt.toISOString(),
    })),
  }));

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-6 py-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Campaign Management</h2>
        <p className="text-muted-foreground text-sm flex mt-1">
          Monitor your active campaigns and easily access their dedicated demo landing pages.
        </p>
      </div>
      <CampaignsGrid campaigns={campaigns as any} />
    </main>
  );
}
