import Link from "next/link";
import {
  BarChart3,
  DollarSign,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
import { CampaignTable } from "@/components/dashboard/CampaignTable";
import { LeadPipelineBoard } from "@/components/dashboard/LeadPipelineBoard";
import { LeadTrendChart } from "@/components/dashboard/LeadTrendChart";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { campaignRepository } from "@/repositories/campaign.repository";
import { leadRepository } from "@/repositories/lead.repository";
import { analyticsService } from "@/services/analytics/AnalyticsService";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [metrics, trendData, rawCampaigns, leads] = await Promise.all([
    analyticsService.getDashboardMetrics(),
    analyticsService.getLeadTrends(30),
    campaignRepository.findAll(),
    leadRepository.findAll({ limit: 50 }),
  ]);

  const campaigns = rawCampaigns.map(c => ({
    ...c,
    budget: Number(c.budget) as any,
    spend: Number(c.spend) as any,
  }));

  return (
    <>
      <main className="mx-auto max-w-7xl space-y-8 px-6 py-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            title="Total Spend"
            value={formatCurrency(metrics.totalSpend)}
            description="Across all active campaigns"
            icon={DollarSign}
          />
          <MetricCard
            title="Total Leads"
            value={metrics.totalLeads.toLocaleString()}
            description="Captured across all channels"
            icon={Users}
          />
          <MetricCard
            title="Avg. Cost Per Lead"
            value={formatCurrency(metrics.averageCpl)}
            description="Spend divided by total leads"
            icon={Target}
          />
          <MetricCard
            title="Conversion Rate"
            value={formatPercent(metrics.conversionRate)}
            description="Leads per click"
            icon={TrendingUp}
          />
        </div>

        <LeadTrendChart data={trendData} />

        <Card>
          <CardHeader>
            <CardTitle>Campaign Control Center</CardTitle>
            <CardDescription>
              Manage active campaigns and toggle pause/resume via ad platform APIs
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CampaignTable campaigns={campaigns} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Lead Pipeline</CardTitle>
            <CardDescription>
              Recent leads with pipeline status management
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LeadPipelineBoard leads={leads} />
          </CardContent>
        </Card>
      </main>
    </>
  );
}
