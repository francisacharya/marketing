"use client";

import { useState } from "react";
import { Prisma, Platform, CampaignStatus } from "@prisma/client";
import Link from "next/link";
import { ExternalLink, Pencil, Trash2, Plus, Layout } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { LandingPageBuilder, type LandingPageData } from "@/components/dashboard/LandingPageBuilder";

type CampaignWithLandingPages = Prisma.CampaignGetPayload<{
  include: { landingPages: true }
}>;

const STATUS_VARIANT: Record<string, "default" | "secondary" | "success" | "warning" | "destructive" | "outline"> = {
  DRAFT: "secondary", ACTIVE: "success", PAUSED: "warning", COMPLETED: "outline", ARCHIVED: "secondary",
};

const PLATFORMS = Object.values(Platform);
const STATUSES = Object.values(CampaignStatus);

interface FormState {
  name: string;
  platform: Platform;
  budget: string;
  status: CampaignStatus;
  utmCampaign: string;
  utmSource: string;
  utmMedium: string;
}

const EMPTY_FORM: FormState = {
  name: "", platform: "FACEBOOK", budget: "0", status: "DRAFT",
  utmCampaign: "", utmSource: "", utmMedium: "",
};

export function CampaignsGrid({ campaigns: initialCampaigns }: { campaigns: CampaignWithLandingPages[] }) {
  const [campaigns, setCampaigns] = useState(initialCampaigns);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [modal, setModal] = useState<{ mode: "create" | "edit"; campaign?: CampaignWithLandingPages } | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lpBuilder, setLpBuilder] = useState<{ campaign: CampaignWithLandingPages; page: LandingPageData | null } | null>(null);

  function openCreate() {
    setForm(EMPTY_FORM);
    setError(null);
    setModal({ mode: "create" });
  }

  function openEdit(c: CampaignWithLandingPages) {
    setForm({
      name: c.name,
      platform: c.platform,
      budget: String(Number(c.budget)),
      status: c.status,
      utmCampaign: c.utmCampaign ?? "",
      utmSource: c.utmSource ?? "",
      utmMedium: c.utmMedium ?? "",
    });
    setError(null);
    setModal({ mode: "edit", campaign: c });
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    const body = { ...form, budget: parseFloat(form.budget) || 0 };
    try {
      if (modal?.mode === "create") {
        const res = await fetch("/api/campaigns", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
        });
        const result = await res.json();
        if (!res.ok) throw new Error(result.error?.message ?? "Failed");
        setCampaigns(prev => [{ ...result.data, landingPages: [] }, ...prev]);
      } else if (modal?.mode === "edit" && modal.campaign) {
        const res = await fetch(`/api/campaigns/${modal.campaign.id}`, {
          method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
        });
        const result = await res.json();
        if (!res.ok) throw new Error(result.error?.message ?? "Failed");
        setCampaigns(prev => prev.map(c => c.id === modal.campaign!.id ? { ...c, ...result.data } : c));
      }
      setModal(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error saving campaign");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this campaign? This cannot be undone.")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/campaigns/${id}`, { method: "DELETE" });
      if (res.ok) setCampaigns(prev => prev.filter(c => c.id !== id));
    } finally {
      setDeletingId(null);
    }
  }

  async function handleToggle(id: string, currentStatus: string) {
    const action = currentStatus === "ACTIVE" ? "pause" : "resume";
    setLoadingId(id);
    try {
      const res = await fetch(`/api/campaigns/${id}/toggle`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }),
      });
      const result = await res.json();
      if (res.ok && result.data) {
        setCampaigns(prev => prev.map(c => c.id === id ? { ...c, status: result.data.status } : c));
      }
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <>
      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setModal(null)}>
          <div className="w-full max-w-lg rounded-2xl bg-background shadow-2xl p-6 space-y-5" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">{modal.mode === "create" ? "New Campaign" : "Edit Campaign"}</h2>
              <button onClick={() => setModal(null)} className="text-muted-foreground hover:text-foreground text-2xl leading-none">&times;</button>
            </div>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="c-name">Campaign Name *</Label>
                <Input id="c-name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Q3 Facebook Lead Gen" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Platform</Label>
                  <select className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.platform} onChange={e => setForm(f => ({ ...f, platform: e.target.value as Platform }))}>
                    {PLATFORMS.map(p => <option key={p} value={p}>{p.replace("_", " ")}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>Status</Label>
                  <select className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as CampaignStatus }))}>
                    {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="c-budget">Budget (USD)</Label>
                <Input id="c-budget" type="number" value={form.budget} onChange={e => setForm(f => ({ ...f, budget: e.target.value }))} placeholder="0" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="c-utm-c">UTM Campaign</Label>
                  <Input id="c-utm-c" value={form.utmCampaign} onChange={e => setForm(f => ({ ...f, utmCampaign: e.target.value }))} placeholder="campaign-name" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="c-utm-s">UTM Source</Label>
                  <Input id="c-utm-s" value={form.utmSource} onChange={e => setForm(f => ({ ...f, utmSource: e.target.value }))} placeholder="facebook" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="c-utm-m">UTM Medium</Label>
                  <Input id="c-utm-m" value={form.utmMedium} onChange={e => setForm(f => ({ ...f, utmMedium: e.target.value }))} placeholder="cpc" />
                </div>
              </div>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="w-full" onClick={() => setModal(null)}>Cancel</Button>
              <Button className="w-full" onClick={handleSave} disabled={saving || !form.name.trim()}>
                {saving ? "Saving..." : (modal.mode === "create" ? "Create" : "Save Changes")}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Header row with Create button */}
      <div className="flex justify-end">
        <Button onClick={openCreate} className="gap-2">
          <Plus className="h-4 w-4" /> New Campaign
        </Button>
      </div>

      {/* Grid */}
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {campaigns.length === 0 && (
          <div className="col-span-3 text-center py-16 text-muted-foreground">
            No campaigns yet. Create your first campaign!
          </div>
        )}
        {campaigns.map(c => {
          const isActive = c.status === "ACTIVE";
          const landingPage = c.landingPages[0];
          return (
            <Card key={c.id} className={`flex flex-col transition-all duration-300 hover:shadow-lg ${isActive ? "border-primary/30" : ""}`}>
              <CardHeader className="pb-4">
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0 space-y-1">
                    <CardTitle className="text-xl line-clamp-1" title={c.name}>{c.name}</CardTitle>
                    <CardDescription className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px]">{c.platform.replace("_", " ")}</Badge>
                      <span className="truncate text-xs">{c.utmCampaign}</span>
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Badge variant={STATUS_VARIANT[c.status] || "default"}>{c.status}</Badge>
                    <button onClick={() => openEdit(c)} className="p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground" title="Edit">
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => handleDelete(c.id)} disabled={deletingId === c.id} className="p-1.5 rounded-md hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive" title="Delete">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex-1 space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm rounded-lg bg-muted/40 p-4">
                  <div>
                    <span className="text-muted-foreground block text-xs uppercase tracking-wider mb-1">Budget</span>
                    <span className="font-semibold text-base">{formatCurrency(Number(c.budget))}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-xs uppercase tracking-wider mb-1">Spend</span>
                    <span className="font-semibold text-base">{formatCurrency(Number(c.spend))}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-xs uppercase tracking-wider mb-1">CTR</span>
                    <span className="font-medium">{c.impressions ? ((c.clicks / c.impressions) * 100).toFixed(2) : 0}%</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-xs uppercase tracking-wider mb-1">Leads</span>
                    <span className="font-bold text-primary">{c.conversions}</span>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-3 pt-4 border-t bg-muted/10 items-start">
                <div className="flex items-center justify-between w-full">
                  <span className="text-sm font-medium">Campaign Active</span>
                  <Switch checked={isActive} disabled={loadingId === c.id || c.status === "COMPLETED" || c.status === "ARCHIVED"} onCheckedChange={() => handleToggle(c.id, c.status)} />
                </div>
                <div className="flex w-full gap-2">
                  <Button
                    variant="outline"
                    className="flex-1 gap-2 text-sm"
                    onClick={() => {
                      const lp = landingPage ? {
                        id: landingPage.id,
                        slug: landingPage.slug,
                        title: landingPage.title,
                        description: landingPage.description ?? undefined,
                        isPublished: landingPage.isPublished,
                        views: landingPage.views,
                        submissions: landingPage.submissions,
                        jsonConfig: (landingPage.jsonConfig ?? {}) as any,
                      } : null;
                      setLpBuilder({ campaign: c, page: lp });
                    }}
                  >
                    <Layout className="h-3.5 w-3.5" />
                    {landingPage ? "Edit Landing Page" : "Create Landing Page"}
                  </Button>
                  {landingPage && (
                    <Button asChild variant={isActive ? "default" : "secondary"} size="sm" className="shrink-0">
                      <Link href={`/${landingPage.slug}`} target="_blank">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  )}
                </div>
              </CardFooter>
            </Card>
          );
        })}
      </div>

      {/* Landing Page Builder Full-Screen Drawer */}
      {lpBuilder && (
        <div className="fixed inset-0 z-50 bg-background flex flex-col animate-in slide-in-from-right-full duration-300">
          <LandingPageBuilder
            campaignId={lpBuilder.campaign.id}
            campaignName={lpBuilder.campaign.name}
            initialPage={lpBuilder.page}
            onClose={() => setLpBuilder(null)}
            onSaved={(savedPage) => {
              // Update the landing page reference in the campaigns list
              setCampaigns(prev => prev.map(c =>
                c.id === lpBuilder.campaign.id
                  ? {
                      ...c,
                      landingPages: c.landingPages.length > 0
                        ? c.landingPages.map(lp => lp.id === savedPage.id ? { ...lp, ...savedPage } as any : lp)
                        : [{ id: savedPage.id ?? "", slug: savedPage.slug, title: savedPage.title, isPublished: savedPage.isPublished, views: 0, submissions: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), campaignId: c.id, description: savedPage.description ?? null, htmlContent: null, jsonConfig: savedPage.jsonConfig } as any]
                    }
                  : c
              ));
            }}
          />
        </div>
      )}
    </>
  );
}
