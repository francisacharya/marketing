import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { excelImportService } from "@/services/import/ExcelImportService";
import { Platform } from "@prisma/client";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return apiError(new Error("No file uploaded"));
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const campaignId = formData.get("campaignId")?.toString();
    const platform = formData.get("platform")?.toString() as
      | Platform
      | undefined;

    const result = await excelImportService.importFromBuffer(buffer, {
      campaignId,
      sourcePlatform: platform,
    });

    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}
