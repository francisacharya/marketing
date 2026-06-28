import { Platform } from "@prisma/client";
import { config } from "@/lib/config";
import { ExternalApiError } from "@/lib/errors";
import {
  BaseAdsService,
  type CampaignMetrics,
  type CreateCampaignParams,
  type WebhookLeadPayload,
} from "@/services/ads/BaseAdsService";

const GOOGLE_OAUTH_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_ADS_API = "https://googleads.googleapis.com/v17";

interface GoogleAdsSearchResponse {
  results?: Array<{
    campaign?: {
      resourceName: string;
      id: string;
      name: string;
      status: string;
    };
    metrics?: {
      impressions: string;
      clicks: string;
      costMicros: string;
      conversions: number;
    };
  }>;
}

export class GoogleAdsService extends BaseAdsService {
  readonly platform = Platform.YOUTUBE;

  private cachedAccessToken: string | null = null;
  private tokenExpiresAt = 0;

  private async getAccessToken(): Promise<string> {
    if (this.cachedAccessToken && Date.now() < this.tokenExpiresAt) {
      return this.cachedAccessToken;
    }

    try {
      const response = await fetch(GOOGLE_OAUTH_TOKEN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: config.googleAds.clientId,
          client_secret: config.googleAds.clientSecret,
          refresh_token: config.googleAds.refreshToken,
          grant_type: "refresh_token",
        }),
      });

      const data = (await response.json()) as {
        access_token?: string;
        expires_in?: number;
        error?: string;
        error_description?: string;
      };

      if (!response.ok || !data.access_token) {
        throw new ExternalApiError(
          "Google Ads",
          data.error_description ?? data.error ?? `HTTP ${response.status}`,
          response.status,
        );
      }

      this.cachedAccessToken = data.access_token;
      this.tokenExpiresAt =
        Date.now() + (data.expires_in ?? 3600) * 1000 - 60_000;

      return data.access_token;
    } catch (error) {
      if (error instanceof ExternalApiError) throw error;
      throw new ExternalApiError(
        "Google Ads",
        error instanceof Error ? error.message : "Token refresh failed",
      );
    }
  }

  private async googleAdsFetch<T>(
    path: string,
    options: RequestInit = {},
  ): Promise<T> {
    const accessToken = await this.getAccessToken();

    try {
      const response = await fetch(`${GOOGLE_ADS_API}${path}`, {
        ...options,
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "developer-token": config.googleAds.developerToken,
          "Content-Type": "application/json",
          ...options.headers,
        },
      });

      const body = (await response.json()) as T & {
        error?: { message: string; code: number };
      };

      if (!response.ok || body.error) {
        throw new ExternalApiError(
          "Google Ads",
          body.error?.message ?? `HTTP ${response.status}`,
          response.status,
        );
      }

      return body;
    } catch (error) {
      if (error instanceof ExternalApiError) throw error;
      throw new ExternalApiError(
        "Google Ads",
        error instanceof Error ? error.message : "Request failed",
      );
    }
  }

  async createCampaign(params: CreateCampaignParams): Promise<{
    externalCampaignId: string;
    raw: Record<string, unknown>;
  }> {
    const customerId = config.googleAds.customerId;

    const operation = {
      create: {
        name: params.name,
        status: params.status === "ACTIVE" ? "ENABLED" : "PAUSED",
        advertisingChannelType: "VIDEO",
        campaignBudget: `customers/${customerId}/campaignBudgets/-1`,
      },
    };

    const result = await this.googleAdsFetch<{
      results: Array<{ resourceName: string }>;
    }>(`/customers/${customerId}/campaigns:mutate`, {
      method: "POST",
      body: JSON.stringify({ operations: [operation] }),
    });

    const resourceName = result.results[0]?.resourceName ?? "";
    const externalCampaignId = resourceName.split("/").pop() ?? "";

    return {
      externalCampaignId,
      raw: result as unknown as Record<string, unknown>,
    };
  }

  async pauseCampaign(externalCampaignId: string): Promise<void> {
    await this.mutateCampaignStatus(externalCampaignId, "PAUSED");
  }

  async resumeCampaign(externalCampaignId: string): Promise<void> {
    await this.mutateCampaignStatus(externalCampaignId, "ENABLED");
  }

  private async mutateCampaignStatus(
    externalCampaignId: string,
    status: "ENABLED" | "PAUSED",
  ): Promise<void> {
    const customerId = config.googleAds.customerId;

    await this.googleAdsFetch(`/customers/${customerId}/campaigns:mutate`, {
      method: "POST",
      body: JSON.stringify({
        operations: [
          {
            update: {
              resourceName: `customers/${customerId}/campaigns/${externalCampaignId}`,
              status,
            },
            updateMask: "status",
          },
        ],
      }),
    });
  }

  async getCampaignMetrics(
    externalCampaignId: string,
  ): Promise<CampaignMetrics> {
    const customerId = config.googleAds.customerId;

    const query = `
      SELECT
        campaign.id,
        metrics.impressions,
        metrics.clicks,
        metrics.cost_micros,
        metrics.conversions
      FROM campaign
      WHERE campaign.id = ${externalCampaignId}
    `;

    const result = await this.googleAdsFetch<GoogleAdsSearchResponse>(
      `/customers/${customerId}/googleAds:searchStream`,
      {
        method: "POST",
        body: JSON.stringify({ query }),
      },
    );

    const row = result.results?.[0];
    const metrics = row?.metrics;

    return {
      impressions: parseInt(metrics?.impressions ?? "0", 10),
      clicks: parseInt(metrics?.clicks ?? "0", 10),
      spend: parseInt(metrics?.costMicros ?? "0", 10) / 1_000_000,
      conversions: metrics?.conversions ?? 0,
    };
  }

  async processWebhook(): Promise<WebhookLeadPayload[]> {
    return [];
  }

  async getYouTubeVideoAdPerformance(
    campaignId: string,
    dateRange?: { start: string; end: string },
  ): Promise<CampaignMetrics & { videoViews: number }> {
    const customerId = config.googleAds.customerId;
    const dateFilter = dateRange
      ? `AND segments.date BETWEEN '${dateRange.start}' AND '${dateRange.end}'`
      : "";

    const query = `
      SELECT
        campaign.id,
        metrics.impressions,
        metrics.clicks,
        metrics.cost_micros,
        metrics.conversions,
        metrics.video_views
      FROM campaign
      WHERE campaign.id = ${campaignId}
        AND campaign.advertising_channel_type = 'VIDEO'
        ${dateFilter}
    `;

    const result = await this.googleAdsFetch<{
      results?: Array<{
        metrics?: {
          impressions: string;
          clicks: string;
          costMicros: string;
          conversions: number;
          videoViews: string;
        };
      }>;
    }>(`/customers/${customerId}/googleAds:searchStream`, {
      method: "POST",
      body: JSON.stringify({ query }),
    });

    const metrics = result.results?.[0]?.metrics;

    return {
      impressions: parseInt(metrics?.impressions ?? "0", 10),
      clicks: parseInt(metrics?.clicks ?? "0", 10),
      spend: parseInt(metrics?.costMicros ?? "0", 10) / 1_000_000,
      conversions: metrics?.conversions ?? 0,
      videoViews: parseInt(metrics?.videoViews ?? "0", 10),
    };
  }
}

export const googleAdsService = new GoogleAdsService();
