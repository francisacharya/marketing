import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { prisma } from "@/lib/db";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    await prisma.landingPage.delete({ where: { id } });
    return apiSuccess({ deleted: true });
  } catch (error) {
    return apiError(error);
  }
}
