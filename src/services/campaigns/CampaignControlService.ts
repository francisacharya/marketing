import { CampaignStatus, Platform } from "@prisma/client";
import { NotFoundError } from "@/lib/errors";
import { campaignRepository } from "@/repositories/campaign.repository";
import { googleAdsService } from "@/services/ads/GoogleAdsService";
import { linkedInAdsService } from "@/services/ads/LinkedInAdsService";
import { metaAdsService } from "@/services/ads/MetaAdsService";
import type { BaseAdsService } from "@/services/ads/BaseAdsService";
import { notificationService } from "@/services/notifications/NotificationService";

export class CampaignControlService {
  private getAdsService(platform: Platform): BaseAdsService | null {
    switch (platform) {
      case Platform.FACEBOOK:
      case Platform.INSTAGRAM:
        return metaAdsService;
      case Platform.LINKEDIN:
        return linkedInAdsService;
      case Platform.YOUTUBE:
        return googleAdsService;
      default:
        return null;
    }
  }

  async toggleCampaign(
    campaignId: string,
    action: "pause" | "resume",
  ) {
    const campaign = await campaignRepository.findById(campaignId);
    if (!campaign) throw new NotFoundError("Campaign");

    const adsService = this.getAdsService(campaign.platform);

    if (campaign.externalCampaignId && adsService) {
      if (action === "pause") {
        await adsService.pauseCampaign(campaign.externalCampaignId);
      } else {
        await adsService.resumeCampaign(campaign.externalCampaignId);
      }
    }

    const newStatus =
      action === "pause" ? CampaignStatus.PAUSED : CampaignStatus.ACTIVE;

    const updated = await campaignRepository.updateStatus(
      campaignId,
      newStatus,
    );

    await notificationService.emit({
      type: action === "pause" ? "CAMPAIGN_PAUSED" : "CAMPAIGN_RESUMED",
      title: `Campaign ${action === "pause" ? "Paused" : "Resumed"}`,
      message: `${campaign.name} has been ${action === "pause" ? "paused" : "resumed"}`,
      data: { campaignId, platform: campaign.platform },
    });

    return updated;
  }

  async syncMetrics(campaignId: string) {
    const campaign = await campaignRepository.findById(campaignId);
    if (!campaign) throw new NotFoundError("Campaign");
    if (!campaign.externalCampaignId) return campaign;

    const adsService = this.getAdsService(campaign.platform);
    if (!adsService) return campaign;

    const metrics = await adsService.getCampaignMetrics(
      campaign.externalCampaignId,
    );

    return campaignRepository.update(campaignId, {
      impressions: metrics.impressions,
      clicks: metrics.clicks,
      spend: metrics.spend,
      conversions: metrics.conversions,
    });
  }
}

export const campaignControlService = new CampaignControlService();
