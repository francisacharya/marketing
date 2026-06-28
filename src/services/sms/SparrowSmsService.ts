import { randomUUID } from "crypto";
import { SmsStatus } from "@prisma/client";
import { config } from "@/lib/config";
import { prisma } from "@/lib/db";
import { ExternalApiError } from "@/lib/errors";
import {
  enqueueBulkSms,
  startSmsWorker,
  type SmsJobData,
} from "@/lib/queue";

interface SparrowSmsResponse {
  count?: number;
  response_code?: number;
  response?: string;
}

export interface BulkSmsRequest {
  recipients: string[];
  message: string;
}

export class SparrowSmsService {
  private workerStarted = false;

  private ensureWorker(): void {
    if (this.workerStarted) return;
    startSmsWorker(async (job) => {
      await this.sendSingle(job.data);
    });
    this.workerStarted = true;
  }

  async sendBulk(request: BulkSmsRequest): Promise<{
    batchId: string;
    queued: number;
    smsLogIds: string[];
  }> {
    this.ensureWorker();

    const batchId = randomUUID();
    const normalizedRecipients = request.recipients.map((r) =>
      this.normalizeNepalPhone(r),
    );

    const smsLogs = await Promise.all(
      normalizedRecipients.map((recipient) =>
        prisma.smsLog.create({
          data: {
            recipient,
            message: request.message,
            status: SmsStatus.PENDING,
            batchId,
          },
        }),
      ),
    );

    const jobs: SmsJobData[] = smsLogs.map((log) => ({
      recipient: log.recipient,
      message: log.message,
      smsLogId: log.id,
      batchId,
    }));

    await enqueueBulkSms(jobs);

    return {
      batchId,
      queued: jobs.length,
      smsLogIds: smsLogs.map((l) => l.id),
    };
  }

  private async sendSingle(data: SmsJobData): Promise<void> {
    try {
      const response = await this.callSparrowApi(data.recipient, data.message);

      await prisma.smsLog.update({
        where: { id: data.smsLogId },
        data: {
          status: SmsStatus.SENT,
          providerResponseId: String(response.response_code ?? ""),
        },
      });
    } catch (error) {
      await prisma.smsLog.update({
        where: { id: data.smsLogId },
        data: {
          status: SmsStatus.FAILED,
          errorMessage:
            error instanceof Error ? error.message : "Send failed",
        },
      });
      throw error;
    }
  }

  private async callSparrowApi(
    to: string,
    text: string,
  ): Promise<SparrowSmsResponse> {
    try {
      const response = await fetch(config.sparrowSms.apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: config.sparrowSms.token,
          from: config.sparrowSms.from,
          to,
          text,
        }),
      });

      const body = (await response.json()) as SparrowSmsResponse & {
        error?: string;
      };

      if (!response.ok || body.response_code !== 200) {
        throw new ExternalApiError(
          "Sparrow SMS",
          body.response ?? body.error ?? `HTTP ${response.status}`,
          response.status,
        );
      }

      return body;
    } catch (error) {
      if (error instanceof ExternalApiError) throw error;
      throw new ExternalApiError(
        "Sparrow SMS",
        error instanceof Error ? error.message : "Request failed",
      );
    }
  }

  normalizeNepalPhone(phone: string): string {
    const digits = phone.replace(/\D/g, "");

    if (digits.length === 10 && digits.startsWith("9")) {
      return `977${digits}`;
    }
    if (digits.length === 13 && digits.startsWith("977")) {
      return digits;
    }
    if (digits.length === 14 && digits.startsWith("9770")) {
      return digits.slice(0, 3) + digits.slice(4);
    }

    return digits;
  }

  async getBatchStatus(batchId: string) {
    return prisma.smsLog.findMany({
      where: { batchId },
      orderBy: { createdAt: "asc" },
    });
  }
}

export const sparrowSmsService = new SparrowSmsService();
