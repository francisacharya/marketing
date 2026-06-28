import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api-response";
import { campaignRepository } from "@/repositories/campaign.repository";
import { CampaignStatus, Platform } from "@prisma/client";

const createSchema = z.object({
  name: z.string().min(1),
  platform: z.nativeEnum(Platform),
  budget: z.number().min(0).default(0),
  status: z.nativeEnum(CampaignStatus).default("DRAFT"),
  utmCampaign: z.string().optional(),
  utmSource: z.string().optional(),
  utmMedium: z.string().optional(),
});

export async function GET() {
  try {
    const campaigns = await campaignRepository.findAll();
    return apiSuccess(campaigns);
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(new Error(parsed.error.issues.map((i) => i.message).join(", ")));
    }
    const campaign = await campaignRepository.create({
      ...parsed.data,
      budget: parsed.data.budget,
    });
    return apiSuccess(campaign, 201);
  } catch (error) {
    return apiError(error);
  }
}
