import { Platform } from "@prisma/client";
import { config } from "@/lib/config";
import { ExternalApiError } from "@/lib/errors";
import {
  BaseAdsService,
  type CampaignMetrics,
  type CreateCampaignParams,
  type WebhookLeadPayload,
} from "@/services/ads/BaseAdsService";

const LINKEDIN_API = "https://api.linkedin.com/rest";
const LINKEDIN_API_VERSION = "202401";

interface LinkedInCampaignResponse {
  id: string;
}

interface LinkedInLeadFormResponse {
  elements?: Array<{
    id: string;
    submittedAt: number;
    form: string;
    leadType: string;
    owner: { sponsoredAccount: string };
    formResponse: {
      answers: Array<{
        question: string;
        answerDetails: {
          textQuestionAnswer?: { answer: string };
          multipleChoiceAnswer?: { options: string[] };
        };
      }>;
    };
  }>;
}

export class LinkedInAdsService extends BaseAdsService {
  readonly platform = Platform.LINKEDIN;

  private get accessToken(): string {
    return config.linkedin.accessToken;
  }

  private get adAccountId(): string {
    return config.linkedin.adAccountId;
  }

  private async linkedInFetch<T>(
    path: string,
    options: RequestInit = {},
  ): Promise<T> {
    const url = path.startsWith("http")
      ? path
      : `${LINKEDIN_API}${path}`;

    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          "LinkedIn-Version": LINKEDIN_API_VERSION,
          "Content-Type": "application/json",
          "X-Restli-Protocol-Version": "2.0.0",
          ...options.headers,
        },
      });

      const text = await response.text();
      const body = text ? (JSON.parse(text) as T) : ({} as T);

      if (!response.ok) {
        const errorBody = body as { message?: string };
        throw new ExternalApiError(
          "LinkedIn",
          errorBody.message ?? `HTTP ${response.status}`,
          response.status,
        );
      }

      return body;
    } catch (error) {
      if (error instanceof ExternalApiError) throw error;
      throw new ExternalApiError(
        "LinkedIn",
        error instanceof Error ? error.message : "Request failed",
      );
    }
  }

  async createCampaign(params: CreateCampaignParams): Promise<{
    externalCampaignId: string;
    raw: Record<string, unknown>;
  }> {
    const accountUrn = `urn:li:sponsoredAccount:${this.adAccountId}`;

    const body = {
      account: accountUrn,
      name: params.name,
      type: "SPONSORED_UPDATES",
      status: params.status === "ACTIVE" ? "ACTIVE" : "PAUSED",
      costType: "CPM",
      ...(params.dailyBudget && {
        dailyBudget: {
          amount: String(params.dailyBudget),
          currencyCode: "USD",
        },
      }),
    };

    const result = await this.linkedInFetch<LinkedInCampaignResponse>(
      "/adCampaigns",
      { method: "POST", body: JSON.stringify(body) },
    );

    return {
      externalCampaignId: result.id,
      raw: result as unknown as Record<string, unknown>,
    };
  }

  async pauseCampaign(externalCampaignId: string): Promise<void> {
    await this.linkedInFetch(`/adCampaigns/${externalCampaignId}`, {
      method: "POST",
      body: JSON.stringify({ patch: { $set: { status: "PAUSED" } } }),
    });
  }

  async resumeCampaign(externalCampaignId: string): Promise<void> {
    await this.linkedInFetch(`/adCampaigns/${externalCampaignId}`, {
      method: "POST",
      body: JSON.stringify({ patch: { $set: { status: "ACTIVE" } } }),
    });
  }

  async getCampaignMetrics(
    externalCampaignId: string,
  ): Promise<CampaignMetrics> {
    const result = await this.linkedInFetch<{
      elements: Array<{
        impressions: number;
        clicks: number;
        costInLocalCurrency: string;
        externalWebsiteConversions: number;
      }>;
    }>(
      `/adAnalytics?q=analytics&pivot=CAMPAIGN&campaigns=List(urn%3Ali%3AsponsoredCampaign%3A${externalCampaignId})&fields=impressions,clicks,costInLocalCurrency,externalWebsiteConversions`,
    );

    const metrics = result.elements[0];

    return {
      impressions: metrics?.impressions ?? 0,
      clicks: metrics?.clicks ?? 0,
      spend: parseFloat(metrics?.costInLocalCurrency ?? "0"),
      conversions: metrics?.externalWebsiteConversions ?? 0,
    };
  }

  async processWebhook(
    payload: unknown,
  ): Promise<WebhookLeadPayload[]> {
    const data = payload as LinkedInLeadFormResponse;
    const leads: WebhookLeadPayload[] = [];

    for (const element of data.elements ?? []) {
      const parsed = this.parseFormResponse(element);

      leads.push({
        externalLeadId: element.id,
        name: parsed.name,
        email: parsed.email,
        phone: parsed.phone,
        formId: element.form,
        rawData: element as unknown as Record<string, unknown>,
      });
    }

    return leads;
  }

  async fetchLeadFormResponses(
    formUrn: string,
    since?: number,
  ): Promise<WebhookLeadPayload[]> {
    const params = new URLSearchParams({
      q: "leadFormResponses",
      form: formUrn,
    });
    if (since) params.set("submittedAtTimeRange.start", String(since));

    const result = await this.linkedInFetch<LinkedInLeadFormResponse>(
      `/leadFormResponses?${params.toString()}`,
    );

    return this.processWebhook(result);
  }

  private parseFormResponse(element: NonNullable<
    LinkedInLeadFormResponse["elements"]
  >[number]): { name: string; email?: string; phone?: string } {
    const answers: Record<string, string> = {};

    for (const answer of element.formResponse.answers) {
      const text =
        answer.answerDetails.textQuestionAnswer?.answer ??
        answer.answerDetails.multipleChoiceAnswer?.options.join(", ");
      if (text) answers[answer.question.toLowerCase()] = text;
    }

    return {
      name:
        answers["full name"] ??
        answers.name ??
        [answers["first name"], answers["last name"]].filter(Boolean).join(" ") ??
        "Unknown",
      email: answers.email ?? answers["email address"],
      phone: answers.phone ?? answers["phone number"],
    };
  }
}

export const linkedInAdsService = new LinkedInAdsService();
