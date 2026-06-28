import {
  CampaignStatus,
  LeadStatus,
  OAuthProvider,
  Platform,
} from "@prisma/client";
import { PrismaClient } from "@prisma/client";
import { encrypt } from "../src/lib/encryption";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  const user = await prisma.user.upsert({
    where: { email: "admin@marketinghub.com" },
    update: {},
    create: {
      email: "admin@marketinghub.com",
      name: "Admin User",
    },
  });

  let encryptionKey = process.env.ENCRYPTION_KEY;
  if (!encryptionKey || encryptionKey.length !== 64) {
    encryptionKey = "a".repeat(64);
    process.env.ENCRYPTION_KEY = encryptionKey;
  }

  const account = await prisma.account.upsert({
    where: {
      provider_providerAccountId: {
        provider: OAuthProvider.META,
        providerAccountId: "demo-meta-account",
      },
    },
    update: {},
    create: {
      userId: user.id,
      provider: OAuthProvider.META,
      providerAccountId: "demo-meta-account",
      encryptedAccessToken: encrypt("demo-access-token"),
      encryptedRefreshToken: encrypt("demo-refresh-token"),
      scopes: ["ads_management", "leads_retrieval"],
    },
  });

  const campaigns = await Promise.all([
    prisma.campaign.upsert({
      where: { id: "seed-campaign-fb" },
      update: {},
      create: {
        id: "seed-campaign-fb",
        accountId: account.id,
        name: "Q2 Facebook Lead Gen",
        platform: Platform.FACEBOOK,
        budget: 5000,
        status: CampaignStatus.ACTIVE,
        impressions: 125000,
        clicks: 3200,
        spend: 2450.75,
        conversions: 89,
        utmCampaign: "q2-facebook-leads",
        utmSource: "facebook",
        utmMedium: "cpc",
        externalCampaignId: "demo-fb-campaign-001",
      },
    }),
    prisma.campaign.upsert({
      where: { id: "seed-campaign-ig" },
      update: {},
      create: {
        id: "seed-campaign-ig",
        name: "Instagram Brand Awareness",
        platform: Platform.INSTAGRAM,
        budget: 3000,
        status: CampaignStatus.ACTIVE,
        impressions: 89000,
        clicks: 1800,
        spend: 1200.5,
        conversions: 42,
        utmCampaign: "ig-brand-awareness",
        utmSource: "instagram",
        utmMedium: "cpc",
      },
    }),
    prisma.campaign.upsert({
      where: { id: "seed-campaign-li" },
      update: {},
      create: {
        id: "seed-campaign-li",
        name: "LinkedIn B2B Leads",
        platform: Platform.LINKEDIN,
        budget: 8000,
        status: CampaignStatus.PAUSED,
        impressions: 45000,
        clicks: 950,
        spend: 3800.0,
        conversions: 28,
        utmCampaign: "linkedin-b2b-q2",
        utmSource: "linkedin",
        utmMedium: "cpc",
        externalCampaignId: "demo-li-campaign-001",
      },
    }),
    prisma.campaign.upsert({
      where: { id: "seed-campaign-yt" },
      update: {},
      create: {
        id: "seed-campaign-yt",
        name: "YouTube Video Ads",
        platform: Platform.YOUTUBE,
        budget: 4000,
        status: CampaignStatus.ACTIVE,
        impressions: 200000,
        clicks: 4500,
        spend: 2100.25,
        conversions: 35,
        utmCampaign: "youtube-video-q2",
        utmSource: "youtube",
        utmMedium: "cpv",
        externalCampaignId: "demo-yt-campaign-001",
      },
    }),
  ]);

  const landingPage = await prisma.landingPage.upsert({
    where: { slug: "demo-landing" },
    update: {},
    create: {
      slug: "demo-landing",
      title: "Grow Your Business with Data-Driven Marketing",
      description:
        "Join 500+ companies using our platform to scale their digital marketing.",
      campaignId: campaigns[0].id,
      jsonConfig: {
        heroTitle: "Grow Your Business with Data-Driven Marketing",
        heroSubtitle:
          "Join 500+ companies using our platform to scale their digital marketing.",
        ctaText: "Get My Free Consultation",
        theme: {
          gradientFrom: "#1e3a5f",
          gradientTo: "#0f172a",
        },
        features: [
          {
            title: "Multi-Channel Reach",
            description:
              "Connect with audiences across Facebook, Instagram, LinkedIn, and YouTube.",
          },
          {
            title: "Real-Time Analytics",
            description:
              "Track campaign performance and lead conversions in one unified dashboard.",
          },
          {
            title: "Automated Follow-Up",
            description:
              "Instant SMS notifications and pipeline management for every new lead.",
          },
        ],
      },
      views: 1247,
      submissions: 89,
      isPublished: true,
    },
  });

  const leadData = [
    {
      name: "Sita Sharma",
      email: "sita@example.com",
      phone: "9841234567",
      sourcePlatform: Platform.FACEBOOK,
      status: LeadStatus.NEW,
      campaignId: campaigns[0].id,
    },
    {
      name: "Ram Thapa",
      email: "ram@example.com",
      phone: "9851234567",
      sourcePlatform: Platform.INSTAGRAM,
      status: LeadStatus.CONTACTED,
      campaignId: campaigns[1].id,
    },
    {
      name: "Anita Gurung",
      email: "anita@example.com",
      phone: "9861234567",
      sourcePlatform: Platform.LINKEDIN,
      status: LeadStatus.QUALIFIED,
      campaignId: campaigns[2].id,
    },
    {
      name: "Bikash Rai",
      email: "bikash@example.com",
      phone: "9871234567",
      sourcePlatform: Platform.YOUTUBE,
      status: LeadStatus.WON,
      campaignId: campaigns[3].id,
    },
    {
      name: "Priya Karki",
      email: "priya@example.com",
      phone: "9881234567",
      sourcePlatform: Platform.LANDING_PAGE,
      status: LeadStatus.NEW,
      landingPageId: landingPage.id,
      campaignId: campaigns[0].id,
    },
  ];

  for (let i = 0; i < 30; i++) {
    const template = leadData[i % leadData.length];
    const daysAgo = Math.floor(Math.random() * 28);
    const createdAt = new Date();
    createdAt.setDate(createdAt.getDate() - daysAgo);

    await prisma.lead.create({
      data: {
        ...template,
        createdAt,
        utmCampaign: template.campaignId
          ? campaigns.find((c) => c.id === template.campaignId)?.utmCampaign
          : undefined,
      },
    });
  }

  console.log("Seed completed successfully.");
  console.log(`  User: ${user.email}`);
  console.log(`  Campaigns: ${campaigns.length}`);
  console.log(`  Landing page: /${landingPage.slug}`);
  console.log(`  Leads: 30`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
