import { Platform } from "@prisma/client";
import { config } from "@/lib/config";
import { ExternalApiError } from "@/lib/errors";
import {
  BaseAdsService,
  type CampaignMetrics,
  type CreateCampaignParams,
  type WebhookLeadPayload,
} from "@/services/ads/BaseAdsService";

const META_GRAPH_API = "https://graph.facebook.com/v21.0";

interface MetaCampaignResponse {
  id: string;
  name?: string;
}

interface MetaWebhookEntry {
  id: string;
  time: number;
  changes?: Array<{
    field: string;
    value: {
      leadgen_id?: string;
      form_id?: string;
      ad_id?: string;
      campaign_id?: string;
      created_time?: number;
    };
  }>;
}

interface MetaWebhookPayload {
  object: string;
  entry: MetaWebhookEntry[];
}

interface MetaLeadResponse {
  id: string;
  field_data?: Array<{ name: string; values: string[] }>;
  campaign_id?: string;
}

export class MetaAdsService extends BaseAdsService {
  readonly platform = Platform.FACEBOOK;

  private get accessToken(): string {
    return config.meta.accessToken;
  }

  private get adAccountId(): string {
    return config.meta.adAccountId;
  }

  private async graphFetch<T>(
    path: string,
    options: RequestInit = {},
  ): Promise<T> {
    const url = path.startsWith("http")
      ? path
      : `${META_GRAPH_API}${path}`;

    const separator = url.includes("?") ? "&" : "?";
    const authedUrl = `${url}${separator}access_token=${this.accessToken}`;

    try {
      const response = await fetch(authedUrl, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...options.headers,
        },
      });

      const body = (await response.json()) as T & {
        error?: { message: string; code: number };
      };

      if (!response.ok || body.error) {
        throw new ExternalApiError(
          "Meta",
          body.error?.message ?? `HTTP ${response.status}`,
          response.status,
        );
      }

      return body;
    } catch (error) {
      if (error instanceof ExternalApiError) throw error;
      throw new ExternalApiError(
        "Meta",
        error instanceof Error ? error.message : "Request failed",
      );
    }
  }

  async createCampaign(params: CreateCampaignParams): Promise<{
    externalCampaignId: string;
    raw: Record<string, unknown>;
  }> {
    const body = {
      name: params.name,
      objective: params.objective ?? "OUTCOME_LEADS",
      status: params.status ?? "PAUSED",
      special_ad_categories: params.specialAdCategories ?? [],
      ...(params.dailyBudget && {
        daily_budget: Math.round(params.dailyBudget * 100),
      }),
      ...(params.lifetimeBudget && {
        lifetime_budget: Math.round(params.lifetimeBudget * 100),
      }),
    };

    const result = await this.graphFetch<MetaCampaignResponse>(
      `/act_${this.adAccountId}/campaigns`,
      { method: "POST", body: JSON.stringify(body) },
    );

    return {
      externalCampaignId: result.id,
      raw: result as unknown as Record<string, unknown>,
    };
  }

  async pauseCampaign(externalCampaignId: string): Promise<void> {
    await this.graphFetch(`/${externalCampaignId}`, {
      method: "POST",
      body: JSON.stringify({ status: "PAUSED" }),
    });
  }

  async resumeCampaign(externalCampaignId: string): Promise<void> {
    await this.graphFetch(`/${externalCampaignId}`, {
      method: "POST",
      body: JSON.stringify({ status: "ACTIVE" }),
    });
  }

  async getCampaignMetrics(
    externalCampaignId: string,
  ): Promise<CampaignMetrics> {
    const result = await this.graphFetch<{
      data: Array<{
        impressions: string;
        clicks: string;
        spend: string;
        actions?: Array<{ action_type: string; value: string }>;
      }>;
    }>(
      `/${externalCampaignId}/insights?fields=impressions,clicks,spend,actions`,
    );

    const insight = result.data[0];
    const conversions =
      insight?.actions?.find((a) => a.action_type === "lead")?.value ?? "0";

    return {
      impressions: parseInt(insight?.impressions ?? "0", 10),
      clicks: parseInt(insight?.clicks ?? "0", 10),
      spend: parseFloat(insight?.spend ?? "0"),
      conversions: parseInt(conversions, 10),
    };
  }

  verifyWebhook(
    mode: string | null,
    token: string | null,
    challenge: string | null,
  ): string | null {
    if (
      mode === "subscribe" &&
      token === config.meta.webhookVerifyToken
    ) {
      return challenge;
    }
    return null;
  }

  async processWebhook(
    payload: unknown,
  ): Promise<WebhookLeadPayload[]> {
    const data = payload as MetaWebhookPayload;

    if (data.object !== "page" || !data.entry?.length) {
      return [];
    }

    const leads: WebhookLeadPayload[] = [];

    for (const entry of data.entry) {
      for (const change of entry.changes ?? []) {
        if (change.field !== "leadgen" || !change.value.leadgen_id) {
          continue;
        }

        const leadData = await this.fetchLead(change.value.leadgen_id);
        const parsed = this.parseLeadFields(leadData);

        leads.push({
          externalLeadId: leadData.id,
          name: parsed.name,
          email: parsed.email,
          phone: parsed.phone,
          campaignExternalId:
            change.value.campaign_id ?? leadData.campaign_id,
          formId: change.value.form_id,
          rawData: leadData as unknown as Record<string, unknown>,
        });
      }
    }

    return leads;
  }

  private async fetchLead(leadgenId: string): Promise<MetaLeadResponse> {
    return this.graphFetch<MetaLeadResponse>(
      `/${leadgenId}?fields=id,field_data,campaign_id`,
    );
  }

  private parseLeadFields(lead: MetaLeadResponse): {
    name: string;
    email?: string;
    phone?: string;
  } {
    const fields: Record<string, string> = {};

    for (const field of lead.field_data ?? []) {
      fields[field.name.toLowerCase()] = field.values[0] ?? "";
    }

    const fullName =
      fields.full_name ??
      fields.name ??
      [fields.first_name, fields.last_name].filter(Boolean).join(" ") ??
      "Unknown";

    return {
      name: fullName,
      email: fields.email,
      phone: fields.phone_number ?? fields.phone,
    };
  }
}

export const metaAdsService = new MetaAdsService();
