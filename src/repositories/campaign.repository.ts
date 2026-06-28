import type {
  Campaign,
  CampaignStatus,
  Lead,
  LeadStatus,
  Platform,
  Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";

export type CampaignWithLeads = Campaign & { leads: Lead[] };

export class CampaignRepository {
  async findAll(filters?: {
    status?: CampaignStatus;
    platform?: Platform;
  }): Promise<Campaign[]> {
    return prisma.campaign.findMany({
      where: {
        ...(filters?.status && { status: filters.status }),
        ...(filters?.platform && { platform: filters.platform }),
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async findById(id: string): Promise<Campaign | null> {
    return prisma.campaign.findUnique({ where: { id } });
  }

  async findByUtmCampaign(utmCampaign: string): Promise<Campaign | null> {
    return prisma.campaign.findFirst({
      where: { utmCampaign },
    });
  }

  async create(data: Prisma.CampaignCreateInput): Promise<Campaign> {
    return prisma.campaign.create({ data });
  }

  async update(
    id: string,
    data: Prisma.CampaignUpdateInput,
  ): Promise<Campaign> {
    return prisma.campaign.update({ where: { id }, data });
  }

  async updateStatus(
    id: string,
    status: CampaignStatus,
  ): Promise<Campaign> {
    const campaign = await this.findById(id);
    if (!campaign) throw new NotFoundError("Campaign");
    return prisma.campaign.update({
      where: { id },
      data: { status },
    });
  }

  async getAggregateMetrics(): Promise<{
    totalSpend: number;
    totalLeads: number;
    totalImpressions: number;
    totalClicks: number;
    totalConversions: number;
  }> {
    const [campaignAgg, leadCount] = await Promise.all([
      prisma.campaign.aggregate({
        _sum: {
          spend: true,
          impressions: true,
          clicks: true,
          conversions: true,
        },
      }),
      prisma.lead.count(),
    ]);

    return {
      totalSpend: Number(campaignAgg._sum.spend ?? 0),
      totalLeads: leadCount,
      totalImpressions: campaignAgg._sum.impressions ?? 0,
      totalClicks: campaignAgg._sum.clicks ?? 0,
      totalConversions: campaignAgg._sum.conversions ?? 0,
    };
  }
}

export const campaignRepository = new CampaignRepository();
