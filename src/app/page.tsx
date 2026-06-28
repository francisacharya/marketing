import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Globe,
  MessageSquare,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-950 dark:to-slate-900">
      <header className="border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2 font-semibold">
            <BarChart3 className="h-6 w-6 text-primary" />
            Marketing Hub
          </div>
          <Button asChild>
            <Link href="/dashboard">
              Open Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-20">
        <section className="mb-20 text-center">
          <h1 className="mb-6 text-4xl font-bold tracking-tight md:text-6xl">
            Centralized Digital Marketing
            <br />
            <span className="text-primary">& Lead Management Hub</span>
          </h1>
          <p className="mx-auto mb-8 max-w-2xl text-lg text-muted-foreground">
            Unify campaigns across Facebook, Instagram, LinkedIn, and YouTube.
            Capture leads from landing pages, process bulk SMS, and track
            everything in one analytics dashboard.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Button size="lg" asChild>
              <Link href="/dashboard">View Analytics Dashboard</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/demo-landing">See Demo Landing Page</Link>
            </Button>
          </div>
        </section>

        <section className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Globe,
              title: "Multi-Platform Ads",
              description:
                "Meta, LinkedIn, and Google Ads integrations with campaign control.",
            },
            {
              icon: Users,
              title: "Unified Leads",
              description:
                "Single pipeline for leads from ads, landing pages, and imports.",
            },
            {
              icon: BarChart3,
              title: "Real-Time Analytics",
              description:
                "Spend, CPL, conversion rates, and trend charts by platform.",
            },
            {
              icon: MessageSquare,
              title: "Bulk SMS",
              description:
                "Async Sparrow SMS processing via Redis BullMQ queue.",
            },
          ].map((feature) => (
            <Card key={feature.title}>
              <CardHeader>
                <feature.icon className="mb-2 h-8 w-8 text-primary" />
                <CardTitle className="text-lg">{feature.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>{feature.description}</CardDescription>
              </CardContent>
            </Card>
          ))}
        </section>
      </main>
    </div>
  );
}
