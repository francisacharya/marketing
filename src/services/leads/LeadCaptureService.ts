import { Platform, type Prisma } from "@prisma/client";
import { z } from "zod";
import { ValidationError } from "@/lib/errors";
import { campaignRepository } from "@/repositories/campaign.repository";
import { landingPageRepository } from "@/repositories/landing-page.repository";
import { leadRepository } from "@/repositories/lead.repository";
import { notificationService } from "@/services/notifications/NotificationService";

export const leadCaptureSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  phone: z
    .string()
    .regex(/^9\d{9}$/, "Phone must be a 10-digit Nepal mobile number")
    .optional()
    .or(z.literal("")),
  landingPageSlug: z.string().optional(),
  utmSource: z.string().optional(),
  utmMedium: z.string().optional(),
  utmCampaign: z.string().optional(),
  utmContent: z.string().optional(),
  utmTerm: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type LeadCaptureInput = z.infer<typeof leadCaptureSchema>;

export class LeadCaptureService {
  async capture(input: LeadCaptureInput) {
    const parsed = leadCaptureSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError(
        parsed.error.issues.map((i) => i.message).join(", "),
      );
    }

    const data = parsed.data;
    let campaignId: string | undefined;
    let landingPageId: string | undefined;
    let sourcePlatform: Platform = Platform.LANDING_PAGE;

    if (data.landingPageSlug) {
      const page = await landingPageRepository.findBySlug(
        data.landingPageSlug,
      );
      if (page) {
        landingPageId = page.id;
        if (page.campaignId) campaignId = page.campaignId;
        await landingPageRepository.incrementSubmissions(page.id);
      }
    }

    if (data.utmCampaign) {
      const campaign = await campaignRepository.findByUtmCampaign(
        data.utmCampaign,
      );
      if (campaign) {
        campaignId = campaign.id;
        sourcePlatform = campaign.platform;
      }
    }

    const lead = await leadRepository.create({
      name: data.name,
      email: data.email || null,
      phone: data.phone || null,
      sourcePlatform,
      utmSource: data.utmSource,
      utmMedium: data.utmMedium,
      utmCampaign: data.utmCampaign,
      utmContent: data.utmContent,
      utmTerm: data.utmTerm,
      metadata: (data.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
      ...(campaignId && { campaign: { connect: { id: campaignId } } }),
      ...(landingPageId && {
        landingPage: { connect: { id: landingPageId } },
      }),
    });

    const campaign = campaignId
      ? await campaignRepository.findById(campaignId)
      : null;

    await notificationService.emitLeadCaptured({
      id: lead.id,
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      sourcePlatform: lead.sourcePlatform,
      campaignName: campaign?.name,
    });

    return lead;
  }
}

export const leadCaptureService = new LeadCaptureService();
