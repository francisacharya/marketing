import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { leadCaptureService } from "@/services/leads/LeadCaptureService";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const searchParams = request.nextUrl.searchParams;
    const utmData = {
      utmSource: body.utmSource ?? searchParams.get("utm_source") ?? undefined,
      utmMedium: body.utmMedium ?? searchParams.get("utm_medium") ?? undefined,
      utmCampaign:
        body.utmCampaign ?? searchParams.get("utm_campaign") ?? undefined,
      utmContent:
        body.utmContent ?? searchParams.get("utm_content") ?? undefined,
      utmTerm: body.utmTerm ?? searchParams.get("utm_term") ?? undefined,
    };

    const lead = await leadCaptureService.capture({
      ...body,
      ...utmData,
    });

    return apiSuccess({ leadId: lead.id, status: lead.status }, 201);
  } catch (error) {
    return apiError(error);
  }
}
