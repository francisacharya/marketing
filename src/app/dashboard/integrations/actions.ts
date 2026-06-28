"use server";

import { PrismaClient, OAuthProvider } from "@prisma/client";
import { encrypt } from "@/lib/encryption";
import { revalidatePath } from "next/cache";

const prisma = new PrismaClient();

export async function saveIntegration(provider: OAuthProvider, formData: FormData) {
  try {
    // Determine admin user id. We assume admin@marketinghub.com exists
    const adminUser = await prisma.user.findFirst({
      where: { email: "admin@marketinghub.com" }
    });
    
    if (!adminUser) {
      throw new Error("Admin user not found. Please seed the database.");
    }

    const providerAccountId = formData.get("providerAccountId") as string;
    const accessToken = formData.get("accessToken") as string;
    const refreshToken = formData.get("refreshToken") as string | null;
    const scopesStr = formData.get("scopes") as string | null;
    const scopes = scopesStr ? scopesStr.split(",") : [];

    const clientId = formData.get("clientId") as string | null;
    const adAccountId = formData.get("adAccountId") as string | null;
    
    const metadata = {
      clientId,
      adAccountId,
    };

    await prisma.account.upsert({
      where: {
        provider_providerAccountId: {
          provider,
          providerAccountId: providerAccountId || `${provider}-default`,
        },
      },
      update: {
        encryptedAccessToken: encrypt(accessToken || ""),
        encryptedRefreshToken: refreshToken ? encrypt(refreshToken) : null,
        scopes,
        metadata,
      },
      create: {
        userId: adminUser.id,
        provider,
        providerAccountId: providerAccountId || `${provider}-default`,
        encryptedAccessToken: encrypt(accessToken || ""),
        encryptedRefreshToken: refreshToken ? encrypt(refreshToken) : null,
        scopes,
        metadata,
      },
    });

    revalidatePath("/dashboard/integrations");
    return { success: true };
  } catch (error) {
    console.error("Save integration error:", error);
    return { success: false, error: "Failed to save integration credentials" };
  }
}
