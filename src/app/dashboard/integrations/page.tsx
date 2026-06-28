import { PrismaClient } from "@prisma/client";
import { IntegrationsGrid } from "@/components/dashboard/IntegrationsGrid";

const prisma = new PrismaClient();
export const dynamic = "force-dynamic";

export default async function IntegrationsPage() {
  const accounts = await prisma.account.findMany();
  
  const connectedProviders = accounts.reduce((acc, account) => {
    acc[account.provider] = true;
    return acc;
  }, {} as Record<string, boolean>);

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-6 py-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Integrations</h2>
        <p className="text-muted-foreground text-sm flex mt-1">
          Provide your API keys and access tokens for supported ad platforms. These securely link your campaigns.
        </p>
      </div>
      <IntegrationsGrid connectedProviders={connectedProviders} />
    </main>
  );
}
