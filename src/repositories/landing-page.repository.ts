import type { LandingPage, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";

export class LandingPageRepository {
  async findBySlug(slug: string): Promise<LandingPage | null> {
    return prisma.landingPage.findUnique({
      where: { slug },
      include: { campaign: true },
    });
  }

  async findAll(): Promise<LandingPage[]> {
    return prisma.landingPage.findMany({
      orderBy: { createdAt: "desc" },
    });
  }

  async create(data: Prisma.LandingPageCreateInput): Promise<LandingPage> {
    return prisma.landingPage.create({ data });
  }

  async incrementViews(id: string): Promise<void> {
    await prisma.landingPage.update({
      where: { id },
      data: { views: { increment: 1 } },
    });
  }

  async incrementSubmissions(id: string): Promise<void> {
    await prisma.landingPage.update({
      where: { id },
      data: { submissions: { increment: 1 } },
    });
  }

  async getByIdOrThrow(id: string): Promise<LandingPage> {
    const page = await prisma.landingPage.findUnique({ where: { id } });
    if (!page) throw new NotFoundError("Landing page");
    return page;
  }
}

export const landingPageRepository = new LandingPageRepository();
