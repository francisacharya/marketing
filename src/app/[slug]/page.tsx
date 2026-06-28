import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LandingPageTemplate } from "@/components/landing/LandingPageTemplate";
import { landingPageRepository } from "@/repositories/landing-page.repository";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await landingPageRepository.findBySlug(slug);

  if (!page) {
    return { title: "Page Not Found" };
  }

  return {
    title: page.title,
    description:
      page.description ??
      "Discover how our marketing solutions can grow your business.",
    openGraph: {
      title: page.title,
      description: page.description ?? undefined,
      type: "website",
    },
  };
}

export default async function LandingPage({ params }: PageProps) {
  const { slug } = await params;
  const page = await landingPageRepository.findBySlug(slug);

  if (!page || !page.isPublished) {
    notFound();
  }

  await landingPageRepository.incrementViews(page.id);

  return <LandingPageTemplate page={page} />;
}
