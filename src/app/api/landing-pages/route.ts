import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api-response";
import { prisma } from "@/lib/db";

const fieldSchema = z.object({
  id: z.string(),
  label: z.string(),
  type: z.enum(["text", "email", "tel", "textarea", "select", "checkbox"]),
  placeholder: z.string().optional(),
  required: z.boolean().default(false),
  options: z.array(z.string()).optional(), // for select
});

const featureSchema = z.object({
  title: z.string(),
  description: z.string(),
});

const bodySchema = z.object({
  campaignId: z.string(),
  slug: z.string().min(1).regex(/^[a-z0-9-]+$/, "Slug must be lowercase letters, numbers and hyphens"),
  title: z.string().min(1),
  description: z.string().optional(),
  isPublished: z.boolean().default(true),
  jsonConfig: z.object({
    heroTitle: z.string().optional(),
    heroSubtitle: z.string().optional(),
    ctaText: z.string().optional(),
    badge: z.string().optional(),
    trustBadges: z.array(z.string()).optional(),
    features: z.array(featureSchema).optional(),
    formFields: z.array(fieldSchema).optional(),
    theme: z.object({
      gradientFrom: z.string().optional(),
      gradientTo: z.string().optional(),
      primaryColor: z.string().optional(),
    }).optional(),
  }),
});

// GET /api/landing-pages?campaignId=xxx
export async function GET(request: NextRequest) {
  try {
    const campaignId = request.nextUrl.searchParams.get("campaignId");
    if (!campaignId) return apiError(new Error("campaignId required"));
    const pages = await prisma.landingPage.findMany({
      where: { campaignId },
      orderBy: { createdAt: "desc" },
    });
    return apiSuccess(pages);
  } catch (error) {
    return apiError(error);
  }
}

// POST /api/landing-pages  — create or upsert
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return apiError(new Error(parsed.error.issues.map((i) => i.message).join(", ")));
    }
    const { campaignId, slug, title, description, isPublished, jsonConfig } = parsed.data;

    const page = await prisma.landingPage.upsert({
      where: { slug },
      update: { title, description, isPublished, jsonConfig, campaignId },
      create: { slug, title, description, isPublished, jsonConfig, campaignId },
    });

    return apiSuccess(page, 201);
  } catch (error) {
    return apiError(error);
  }
}
