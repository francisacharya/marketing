import * as XLSX from "xlsx";
import { Platform } from "@prisma/client";
import { ValidationError } from "@/lib/errors";
import { leadRepository } from "@/repositories/lead.repository";

export interface ExcelImportOptions {
  campaignId?: string;
  sourcePlatform?: Platform;
  sheetIndex?: number;
  nameColumn?: string;
  emailColumn?: string;
  phoneColumn?: string;
}

export interface ExcelImportResult {
  totalRows: number;
  validRows: number;
  inserted: number;
  skipped: number;
  errors: Array<{ row: number; reason: string }>;
}

const NEPAL_PHONE_REGEX = /^(?:\+?977)?9\d{9}$/;

export class ExcelImportService {
  parseBuffer(buffer: Buffer): Record<string, unknown>[] {
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];

    if (!sheetName) {
      throw new ValidationError("Spreadsheet contains no sheets");
    }

    const sheet = workbook.Sheets[sheetName];
    return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: "",
    });
  }

  validateNepalPhone(phone: string): boolean {
    const normalized = phone.replace(/[\s\-()]/g, "");
    return NEPAL_PHONE_REGEX.test(normalized);
  }

  normalizeNepalPhone(phone: string): string {
    const digits = phone.replace(/\D/g, "");

    if (digits.length === 10 && digits.startsWith("9")) {
      return digits;
    }
    if (digits.length === 13 && digits.startsWith("977")) {
      return digits.slice(3);
    }
    if (digits.length === 14 && digits.startsWith("9770")) {
      return digits.slice(4);
    }

    return digits;
  }

  async importFromBuffer(
    buffer: Buffer,
    options: ExcelImportOptions = {},
  ): Promise<ExcelImportResult> {
    const rows = this.parseBuffer(buffer);
    const nameCol = options.nameColumn ?? "name";
    const emailCol = options.emailColumn ?? "email";
    const phoneCol = options.phoneColumn ?? "phone";
    const platform = options.sourcePlatform ?? Platform.LANDING_PAGE;

    const result: ExcelImportResult = {
      totalRows: rows.length,
      validRows: 0,
      inserted: 0,
      skipped: 0,
      errors: [],
    };

    const validLeads: Array<{
      name: string;
      email: string | null;
      phone: string;
      campaignId: string | null;
      sourcePlatform: Platform;
    }> = [];

    rows.forEach((row, index) => {
      const rowNum = index + 2;
      const name = String(row[nameCol] ?? row["Name"] ?? "").trim();
      const email = String(row[emailCol] ?? row["Email"] ?? "").trim();
      const rawPhone = String(row[phoneCol] ?? row["Phone"] ?? "").trim();

      if (!name) {
        result.errors.push({ row: rowNum, reason: "Missing name" });
        result.skipped++;
        return;
      }

      if (!rawPhone) {
        result.errors.push({ row: rowNum, reason: "Missing phone" });
        result.skipped++;
        return;
      }

      const phone = this.normalizeNepalPhone(rawPhone);

      if (!this.validateNepalPhone(phone)) {
        result.errors.push({
          row: rowNum,
          reason: `Invalid Nepal phone: ${rawPhone}`,
        });
        result.skipped++;
        return;
      }

      result.validRows++;
      validLeads.push({
        name,
        email: email || null,
        phone,
        campaignId: options.campaignId ?? null,
        sourcePlatform: platform,
      });
    });

    if (validLeads.length > 0) {
      const insertResult = await leadRepository.createMany(
        validLeads.map((lead) => ({
          name: lead.name,
          email: lead.email,
          phone: lead.phone,
          sourcePlatform: lead.sourcePlatform,
          ...(lead.campaignId && { campaignId: lead.campaignId }),
        })),
      );
      result.inserted = insertResult.count;
    }

    return result;
  }
}

export const excelImportService = new ExcelImportService();
