import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api-response";
import { leadRepository } from "@/repositories/lead.repository";
import { LeadStatus, Platform } from "@prisma/client";

const createSchema = z.object({
  name: z.string().min(1),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  sourcePlatform: z.nativeEnum(Platform),
  status: z.nativeEnum(LeadStatus).default("NEW"),
  campaignId: z.string().optional(),
  utmSource: z.string().optional(),
  utmMedium: z.string().optional(),
  utmCampaign: z.string().optional(),
});

export async function GET() {
  try {
    const leads = await leadRepository.findAll({ limit: 200 });
    return apiSuccess(leads);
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
    const { campaignId, ...rest } = parsed.data;
    const lead = await leadRepository.create({
      ...rest,
      ...(campaignId ? { campaign: { connect: { id: campaignId } } } : {}),
    });
    return apiSuccess(lead, 201);
  } catch (error) {
    return apiError(error);
  }
}
