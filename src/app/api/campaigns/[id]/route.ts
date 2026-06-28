import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api-response";
import { campaignRepository } from "@/repositories/campaign.repository";
import { CampaignStatus, Platform } from "@prisma/client";

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  platform: z.nativeEnum(Platform).optional(),
  budget: z.number().min(0).optional(),
  status: z.nativeEnum(CampaignStatus).optional(),
  utmCampaign: z.string().optional(),
  utmSource: z.string().optional(),
  utmMedium: z.string().optional(),
});

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const campaign = await campaignRepository.findById(id);
    if (!campaign) return apiError(new Error("Campaign not found"));
    return apiSuccess(campaign);
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(new Error(parsed.error.issues.map((i) => i.message).join(", ")));
    }
    const campaign = await campaignRepository.update(id, parsed.data);
    return apiSuccess(campaign);
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const { prisma } = await import("@/lib/db");
    await prisma.campaign.delete({ where: { id } });
    return apiSuccess({ deleted: true });
  } catch (error) {
    return apiError(error);
  }
}
