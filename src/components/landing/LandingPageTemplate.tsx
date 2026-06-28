import type { LandingPage } from "@prisma/client";
import { Suspense } from "react";
import { DynamicLeadCaptureForm } from "@/components/landing/LeadCaptureForm";

interface LandingPageTemplateProps {
  page: LandingPage;
}

interface FormField {
  id: string;
  label: string;
  type: "text" | "email" | "tel" | "textarea" | "select" | "checkbox";
  placeholder?: string;
  required: boolean;
  options?: string[];
}

interface JsonConfig {
  heroTitle?: string;
  heroSubtitle?: string;
  features?: Array<{ title: string; description: string }>;
  ctaText?: string;
  badge?: string;
  trustBadges?: string[];
  formFields?: FormField[];
  theme?: {
    primaryColor?: string;
    gradientFrom?: string;
    gradientTo?: string;
  };
}

export function LandingPageTemplate({ page }: LandingPageTemplateProps) {
  const config = (page.jsonConfig as JsonConfig | null) ?? {};
  const features = config.features ?? [
    {
      title: "Multi-Channel Reach",
      description: "Connect with audiences across Facebook, Instagram, LinkedIn, and YouTube.",
    },
    {
      title: "Real-Time Analytics",
      description: "Track campaign performance and lead conversions in one unified dashboard.",
    },
    {
      title: "Automated Follow-Up",
      description: "Instant SMS notifications and pipeline management for every new lead.",
    },
  ];

  const gradientFrom = config.theme?.gradientFrom ?? "#1e3a5f";
  const gradientTo = config.theme?.gradientTo ?? "#0f172a";
  const badge = config.badge ?? "Limited Time Offer";
  const trustBadges = config.trustBadges ?? ["✓ Free Strategy Session", "✓ No Commitment Required"];
  const formFields = config.formFields;

  return (
    <div className="min-h-screen">
      <section
        className="relative overflow-hidden px-6 py-20 text-white"
        style={{
          background: `linear-gradient(135deg, ${gradientFrom} 0%, ${gradientTo} 100%)`,
        }}
      >
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDEyeiIvPjwvZz48L2c+PC9zdmc+')] opacity-50" />
        <div className="relative mx-auto flex max-w-6xl flex-col items-center gap-12 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-xl space-y-6 text-center lg:text-left">
            {badge && (
              <p className="text-sm font-medium uppercase tracking-widest text-blue-200">
                {badge}
              </p>
            )}
            <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-5xl lg:text-6xl">
              {config.heroTitle ?? page.title}
            </h1>
            <p className="text-lg text-blue-100 md:text-xl">
              {config.heroSubtitle ??
                page.description ??
                "Transform your marketing with data-driven campaigns and unified lead management."}
            </p>
            {trustBadges.length > 0 && (
              <div className="flex flex-wrap justify-center gap-4 lg:justify-start">
                {trustBadges.map((b, i) => (
                  <div key={i} className="rounded-lg bg-white/10 px-4 py-2 text-sm backdrop-blur">
                    {b}
                  </div>
                ))}
              </div>
            )}
          </div>

          <Suspense
            fallback={
              <div className="h-96 w-full max-w-md animate-pulse rounded-xl bg-white/10" />
            }
          >
            <DynamicLeadCaptureForm
              landingPageSlug={page.slug}
              title="Start Your Journey"
              ctaText={config.ctaText ?? "Get My Free Consultation"}
              customFields={formFields}
            />
          </Suspense>
        </div>
      </section>

      {features.length > 0 && (
        <section className="bg-background px-6 py-20">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-12 text-center text-3xl font-bold">
              Why Choose Us
            </h2>
            <div className="grid gap-8 md:grid-cols-3">
              {features.map((feature, i) => (
                <div
                  key={i}
                  className="rounded-xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <span className="text-lg font-bold">{i + 1}</span>
                  </div>
                  <h3 className="mb-2 text-lg font-semibold">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {page.htmlContent && (
        <section
          className="prose prose-slate mx-auto max-w-4xl px-6 py-12 dark:prose-invert"
          dangerouslySetInnerHTML={{ __html: page.htmlContent }}
        />
      )}

      <footer className="border-t px-6 py-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} Marketing Hub. All rights reserved.
      </footer>
    </div>
  );
}
