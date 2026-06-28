import { prisma } from "@/lib/db";

export type NotificationType =
  | "LEAD_CAPTURED"
  | "CAMPAIGN_PAUSED"
  | "CAMPAIGN_RESUMED"
  | "SMS_BATCH_COMPLETE"
  | "WEBHOOK_LEAD_RECEIVED";

export interface NotificationPayload {
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, unknown>;
}

export class NotificationService {
  async emit(payload: NotificationPayload): Promise<void> {
    await prisma.notificationEvent.create({
      data: {
        type: payload.type,
        payload: {
          title: payload.title,
          message: payload.message,
          ...payload.data,
        },
      },
    });
  }

  async emitLeadCaptured(lead: {
    id: string;
    name: string;
    email?: string | null;
    phone?: string | null;
    sourcePlatform: string;
    campaignName?: string;
  }): Promise<void> {
    await this.emit({
      type: "LEAD_CAPTURED",
      title: "New Lead Captured",
      message: `${lead.name} submitted via ${lead.sourcePlatform}${lead.campaignName ? ` (${lead.campaignName})` : ""}`,
      data: {
        leadId: lead.id,
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        sourcePlatform: lead.sourcePlatform,
      },
    });
  }

  async getRecent(limit = 20) {
    return prisma.notificationEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  }

  async markAsRead(id: string): Promise<void> {
    await prisma.notificationEvent.update({
      where: { id },
      data: { read: true },
    });
  }
}

export const notificationService = new NotificationService();
