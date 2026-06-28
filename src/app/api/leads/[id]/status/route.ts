import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { leadRepository } from "@/repositories/lead.repository";
import { LeadStatus } from "@prisma/client";
import { z } from "zod";

const updateSchema = z.object({
  status: z.nativeEnum(LeadStatus),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = updateSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        new Error(parsed.error.issues.map((i) => i.message).join(", ")),
      );
    }

    const lead = await leadRepository.updateStatus(id, parsed.data.status);
    return apiSuccess(lead);
  } catch (error) {
    return apiError(error);
  }
}
