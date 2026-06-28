import type { Lead, LeadStatus, Platform, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";

export interface LeadTrendPoint {
  date: string;
  platform: Platform;
  count: number;
}

export class LeadRepository {
  async findAll(filters?: {
    status?: LeadStatus;
    platform?: Platform;
    limit?: number;
  }): Promise<Lead[]> {
    return prisma.lead.findMany({
      where: {
        ...(filters?.status && { status: filters.status }),
        ...(filters?.platform && { sourcePlatform: filters.platform }),
      },
      include: {
        campaign: { select: { id: true, name: true, platform: true } },
        landingPage: { select: { id: true, title: true, slug: true } },
      },
      orderBy: { createdAt: "desc" },
      take: filters?.limit,
    });
  }

  async findById(id: string): Promise<Lead | null> {
    return prisma.lead.findUnique({
      where: { id },
      include: { campaign: true },
    });
  }

  async create(data: Prisma.LeadCreateInput): Promise<Lead> {
    return prisma.lead.create({ data });
  }

  async createMany(
    data: Prisma.LeadCreateManyInput[],
  ): Promise<{ count: number }> {
    return prisma.lead.createMany({ data, skipDuplicates: true });
  }

  async updateStatus(id: string, status: LeadStatus): Promise<Lead> {
    const lead = await this.findById(id);
    if (!lead) throw new NotFoundError("Lead");
    return prisma.lead.update({ where: { id }, data: { status } });
  }

  async getTrendsByPlatform(
    days = 30,
    platformFilter?: Platform,
  ): Promise<LeadTrendPoint[]> {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const leads = await prisma.lead.findMany({
      where: {
        createdAt: { gte: since },
        ...(platformFilter && { sourcePlatform: platformFilter }),
      },
      select: { createdAt: true, sourcePlatform: true },
    });

    const grouped = new Map<string, number>();

    for (const lead of leads) {
      const dateKey = lead.createdAt.toISOString().split("T")[0];
      const key = `${dateKey}|${lead.sourcePlatform}`;
      grouped.set(key, (grouped.get(key) ?? 0) + 1);
    }

    return Array.from(grouped.entries()).map(([key, count]) => {
      const [date, platform] = key.split("|");
      return { date, platform: platform as Platform, count };
    });
  }
}

export const leadRepository = new LeadRepository();
