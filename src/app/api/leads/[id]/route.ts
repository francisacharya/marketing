import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api-response";
import { LeadStatus, Platform } from "@prisma/client";
import { prisma } from "@/lib/db";

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  sourcePlatform: z.nativeEnum(Platform).optional(),
  status: z.nativeEnum(LeadStatus).optional(),
  campaignId: z.string().optional(),
});

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const lead = await prisma.lead.findUnique({
      where: { id },
      include: { campaign: { select: { id: true, name: true } } },
    });
    if (!lead) return apiError(new Error("Lead not found"));
    return apiSuccess(lead);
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
    const { campaignId, ...rest } = parsed.data;
    const lead = await prisma.lead.update({
      where: { id },
      data: {
        ...rest,
        ...(campaignId !== undefined
          ? campaignId
            ? { campaign: { connect: { id: campaignId } } }
            : { campaign: { disconnect: true } }
          : {}),
      },
    });
    return apiSuccess(lead);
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
    await prisma.lead.delete({ where: { id } });
    return apiSuccess({ deleted: true });
  } catch (error) {
    return apiError(error);
  }
}
