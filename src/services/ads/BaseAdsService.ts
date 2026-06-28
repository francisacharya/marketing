import type { Platform } from "@prisma/client";

export interface CreateCampaignParams {
  name: string;
  objective?: string;
  status?: "ACTIVE" | "PAUSED";
  dailyBudget?: number;
  lifetimeBudget?: number;
  specialAdCategories?: string[];
}

export interface CampaignMetrics {
  impressions: number;
  clicks: number;
  spend: number;
  conversions: number;
}

export interface WebhookLeadPayload {
  externalLeadId: string;
  name: string;
  email?: string;
  phone?: string;
  campaignExternalId?: string;
  formId?: string;
  rawData: Record<string, unknown>;
}

export abstract class BaseAdsService {
  abstract readonly platform: Platform;

  abstract createCampaign(params: CreateCampaignParams): Promise<{
    externalCampaignId: string;
    raw: Record<string, unknown>;
  }>;

  abstract pauseCampaign(externalCampaignId: string): Promise<void>;

  abstract resumeCampaign(externalCampaignId: string): Promise<void>;

  abstract getCampaignMetrics(
    externalCampaignId: string,
  ): Promise<CampaignMetrics>;

  abstract processWebhook(
    payload: unknown,
    headers?: Record<string, string>,
  ): Promise<WebhookLeadPayload[]>;
}
