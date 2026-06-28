import { Platform } from "@prisma/client";
import type { BaseAdsService } from "@/services/ads/BaseAdsService";
import { googleAdsService } from "@/services/ads/GoogleAdsService";
import { linkedInAdsService } from "@/services/ads/LinkedInAdsService";
import { metaAdsService } from "@/services/ads/MetaAdsService";

export function getAdsServiceForPlatform(
  platform: Platform,
): BaseAdsService | null {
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

export { metaAdsService } from "@/services/ads/MetaAdsService";
export { linkedInAdsService } from "@/services/ads/LinkedInAdsService";
export { googleAdsService } from "@/services/ads/GoogleAdsService";
export { sparrowSmsService } from "@/services/sms/SparrowSmsService";
export { excelImportService } from "@/services/import/ExcelImportService";
export { leadCaptureService } from "@/services/leads/LeadCaptureService";
export { campaignControlService } from "@/services/campaigns/CampaignControlService";
export { analyticsService } from "@/services/analytics/AnalyticsService";
export { notificationService } from "@/services/notifications/NotificationService";
