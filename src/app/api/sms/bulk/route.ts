import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api-response";
import { sparrowSmsService } from "@/services/sms/SparrowSmsService";

const bulkSmsSchema = z.object({
  recipients: z.array(z.string()).min(1),
  message: z.string().min(1).max(160),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = bulkSmsSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        new Error(parsed.error.issues.map((i) => i.message).join(", ")),
      );
    }

    const result = await sparrowSmsService.sendBulk(parsed.data);
    return apiSuccess(result, 202);
  } catch (error) {
    return apiError(error);
  }
}
