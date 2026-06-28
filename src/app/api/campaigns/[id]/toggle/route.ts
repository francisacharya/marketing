import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api-response";
import { campaignControlService } from "@/services/campaigns/CampaignControlService";

const toggleSchema = z.object({
  action: z.enum(["pause", "resume"]),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = toggleSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        new Error(parsed.error.issues.map((i) => i.message).join(", ")),
      );
    }

    const campaign = await campaignControlService.toggleCampaign(
      id,
      parsed.data.action,
    );

    return apiSuccess(campaign);
  } catch (error) {
    return apiError(error);
  }
}
