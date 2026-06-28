"use client";

import { useState } from "react";
import { OAuthProvider } from "@prisma/client";
import { saveIntegration } from "@/app/dashboard/integrations/actions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, CheckCircle2, Globe, Briefcase, Video } from "lucide-react";

interface IntegrationsGridProps {
  connectedProviders: Record<string, boolean>;
}

export function IntegrationsGrid({ connectedProviders }: IntegrationsGridProps) {
  const [activeForm, setActiveForm] = useState<OAuthProvider | null>(null);
  const [loading, setLoading] = useState<OAuthProvider | null>(null);

  const platforms = [
    {
      id: OAuthProvider.META,
      name: "Meta (Facebook & Insta)",
      icon: Globe,
      description: "Connect your Meta Business suite to run Facebook and Instagram ads.",
      fields: [
        { name: "providerAccountId", label: "App ID / Account ID" },
        { name: "accessToken", label: "Access Token", type: "password" },
        { name: "adAccountId", label: "Ad Account ID" }
      ]
    },
    {
      id: OAuthProvider.LINKEDIN,
      name: "LinkedIn Ads",
      icon: Briefcase,
      description: "Connect LinkedIn Campaign Manager to track B2B campaigns.",
      fields: [
        { name: "clientId", label: "Client ID" },
        { name: "accessToken", label: "Access Token", type: "password" },
        { name: "adAccountId", label: "Ad Account ID" }
      ]
    },
    {
      id: OAuthProvider.GOOGLE_ADS,
      name: "Google Ads (YouTube)",
      icon: Video,
      description: "Connect Google Ads to launch and manage YouTube video advertising.",
      fields: [
        { name: "clientId", label: "Client ID" },
        { name: "accessToken", label: "Developer Token", type: "password" },
        { name: "refreshToken", label: "Refresh Token", type: "password" },
        { name: "adAccountId", label: "Client Customer ID" }
      ]
    }
  ];

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>, provider: OAuthProvider) {
    e.preventDefault();
    setLoading(provider);
    const formData = new FormData(e.currentTarget);
    await saveIntegration(provider, formData);
    setLoading(null);
    setActiveForm(null);
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {platforms.map(platform => {
        const Icon = platform.icon;
        const isConnected = !!connectedProviders[platform.id];
        const isExpanded = activeForm === platform.id;

        return (
          <Card key={platform.id} className={`transition-shadow duration-200 ${isExpanded ? 'ring-2 ring-primary scale-[1.02] shadow-lg' : 'hover:shadow-md'}`}>
            <CardHeader className="flex flex-row items-center gap-4 pb-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="h-6 w-6" />
              </div>
              <div className="flex-1 space-y-1">
                <CardTitle className="text-lg">{platform.name}</CardTitle>
                <div className="flex items-center gap-2 text-sm">
                  {isConnected ? (
                    <span className="flex items-center text-emerald-600 dark:text-emerald-400 font-medium">
                      <CheckCircle2 className="mr-1 h-4 w-4" /> Connected
                    </span>
                  ) : (
                    <span className="text-muted-foreground">Not Connected</span>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <CardDescription>{platform.description}</CardDescription>

              {isExpanded && (
                <form id={`form-${platform.id}`} onSubmit={(e) => handleSubmit(e, platform.id as OAuthProvider)} className="mt-6 space-y-4 animate-in slide-in-from-top-2 fade-in duration-300">
                  {platform.fields.map(field => (
                    <div key={field.name} className="space-y-1">
                      <Label htmlFor={`${platform.id}-${field.name}`}>{field.label}</Label>
                      <Input
                        id={`${platform.id}-${field.name}`}
                        name={field.name}
                        type={field.type || "text"}
                        required
                        className="bg-muted/50 transition-colors focus:bg-background"
                      />
                    </div>
                  ))}
                  <div className="flex gap-2 pt-2 text-sm font-medium">
                    <Button type="button" variant="outline" className="w-full" onClick={() => setActiveForm(null)}>
                      Cancel
                    </Button>
                    <Button type="submit" className="w-full flex items-center justify-center" disabled={loading === platform.id}>
                      {loading === platform.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Save Settings"}
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
            {!isExpanded && (
              <CardFooter>
                <Button 
                  variant={isConnected ? "outline" : "default"} 
                  className="w-full font-medium" 
                  onClick={() => setActiveForm(platform.id as OAuthProvider)}
                >
                  {isConnected ? "Configure Settings" : "Connect"}
                </Button>
              </CardFooter>
            )}
          </Card>
        );
      })}
    </div>
  );
}
