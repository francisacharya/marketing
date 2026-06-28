import { Platform } from "@prisma/client";
import { campaignRepository } from "@/repositories/campaign.repository";
import { leadRepository } from "@/repositories/lead.repository";

export interface DashboardMetrics {
  totalSpend: number;
  totalLeads: number;
  averageCpl: number;
  conversionRate: number;
  totalImpressions: number;
  totalClicks: number;
}

export interface ChartDataPoint {
  date: string;
  [platform: string]: string | number;
}

const PLATFORM_COLORS: Record<Platform, string> = {
  FACEBOOK: "#1877F2",
  INSTAGRAM: "#E4405F",
  LINKEDIN: "#0A66C2",
  YOUTUBE: "#FF0000",
  LANDING_PAGE: "#10B981",
};

export class AnalyticsService {
  async getDashboardMetrics(): Promise<DashboardMetrics> {
    const agg = await campaignRepository.getAggregateMetrics();

    const averageCpl =
      agg.totalLeads > 0 ? agg.totalSpend / agg.totalLeads : 0;

    const conversionRate =
      agg.totalClicks > 0
        ? (agg.totalLeads / agg.totalClicks) * 100
        : 0;

    return {
      totalSpend: agg.totalSpend,
      totalLeads: agg.totalLeads,
      averageCpl,
      conversionRate,
      totalImpressions: agg.totalImpressions,
      totalClicks: agg.totalClicks,
    };
  }

  async getLeadTrends(
    days = 30,
    platformFilter?: Platform,
  ): Promise<ChartDataPoint[]> {
    const trends = await leadRepository.getTrendsByPlatform(
      days,
      platformFilter,
    );

    const dateMap = new Map<string, ChartDataPoint>();

    for (const point of trends) {
      if (!dateMap.has(point.date)) {
        dateMap.set(point.date, { date: point.date });
      }
      const entry = dateMap.get(point.date)!;
      entry[point.platform] =
        (Number(entry[point.platform]) || 0) + point.count;
    }

    return Array.from(dateMap.values()).sort((a, b) =>
      String(a.date).localeCompare(String(b.date)),
    );
  }

  getPlatformColor(platform: Platform): string {
    return PLATFORM_COLORS[platform];
  }

  getAllPlatformColors(): Record<Platform, string> {
    return PLATFORM_COLORS;
  }
}

export const analyticsService = new AnalyticsService();
