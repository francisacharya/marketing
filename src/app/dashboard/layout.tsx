import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-semibold">Marketing Hub</h1>
                <p className="text-xs text-muted-foreground hidden sm:block">
                  Unified Analytics Dashboard
                </p>
              </div>
            </div>
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
              <Link href="/dashboard" className="hover:text-primary transition-colors">Overview</Link>
              <Link href="/dashboard/campaigns" className="hover:text-primary transition-colors">Campaigns</Link>
              <Link href="/dashboard/leads" className="hover:text-primary transition-colors">Leads</Link>
              <Link href="/dashboard/integrations" className="hover:text-primary transition-colors">Integrations</Link>
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex">
              <Link href="/demo-landing" target="_blank">Demo Landing Page</Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/">Home</Link>
            </Button>
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}
