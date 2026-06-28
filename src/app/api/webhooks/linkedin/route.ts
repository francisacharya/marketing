import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { linkedInAdsService } from "@/services/ads/LinkedInAdsService";
import { leadCaptureService } from "@/services/leads/LeadCaptureService";

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();
    const leads = await linkedInAdsService.processWebhook(payload);

    const savedLeads = [];

    for (const webhookLead of leads) {
      const lead = await leadCaptureService.capture({
        name: webhookLead.name,
        email: webhookLead.email,
        phone: webhookLead.phone,
        metadata: {
          externalLeadId: webhookLead.externalLeadId,
          formId: webhookLead.formId,
          raw: webhookLead.rawData,
        },
      });
      savedLeads.push(lead);
    }

    return apiSuccess({ processed: savedLeads.length, leads: savedLeads });
  } catch (error) {
    return apiError(error);
  }
}
