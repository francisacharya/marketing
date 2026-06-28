import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { prisma } from "@/lib/db";
import { metaAdsService } from "@/services/ads/MetaAdsService";
import { leadCaptureService } from "@/services/leads/LeadCaptureService";

export async function GET(request: NextRequest) {
  const mode = request.nextUrl.searchParams.get("hub.mode");
  const token = request.nextUrl.searchParams.get("hub.verify_token");
  const challenge = request.nextUrl.searchParams.get("hub.challenge");

  const verified = metaAdsService.verifyWebhook(mode, token, challenge);
  if (verified) {
    return new Response(verified, { status: 200 });
  }

  return new Response("Forbidden", { status: 403 });
}

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();
    const leads = await metaAdsService.processWebhook(payload);

    const savedLeads = [];

    for (const webhookLead of leads) {
      let campaignId: string | undefined;

      if (webhookLead.campaignExternalId) {
        const campaign = await prisma.campaign.findFirst({
          where: { externalCampaignId: webhookLead.campaignExternalId },
        });
        campaignId = campaign?.id;
      }

      const lead = await leadCaptureService.capture({
        name: webhookLead.name,
        email: webhookLead.email,
        phone: webhookLead.phone,
        utmCampaign: webhookLead.campaignExternalId,
        metadata: {
          externalLeadId: webhookLead.externalLeadId,
          formId: webhookLead.formId,
          raw: webhookLead.rawData,
        },
        ...(campaignId && {}),
      });

      savedLeads.push(lead);
    }

    return apiSuccess({ processed: savedLeads.length, leads: savedLeads });
  } catch (error) {
    return apiError(error);
  }
}
