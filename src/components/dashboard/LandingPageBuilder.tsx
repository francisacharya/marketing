"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import {
  Plus, Trash2, GripVertical, ExternalLink, Settings2,
  ChevronDown, ChevronUp, Eye, Save, X, Palette, FileText, Layout
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";

// ── Types ──────────────────────────────────────────────────────────────────
type FieldType = "text" | "email" | "tel" | "textarea" | "select" | "checkbox";

export interface FormField {
  id: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  required: boolean;
  options?: string[]; // for select
}

export interface Feature {
  title: string;
  description: string;
}

export interface LandingPageConfig {
  heroTitle?: string;
  heroSubtitle?: string;
  ctaText?: string;
  badge?: string;
  trustBadges?: string[];
  features?: Feature[];
  formFields?: FormField[];
  theme?: {
    gradientFrom?: string;
    gradientTo?: string;
    primaryColor?: string;
  };
}

export interface LandingPageData {
  id?: string;
  slug: string;
  title: string;
  description?: string;
  isPublished: boolean;
  views?: number;
  submissions?: number;
  jsonConfig: LandingPageConfig;
}

interface LandingPageBuilderProps {
  campaignId: string;
  campaignName: string;
  initialPage?: LandingPageData | null;
  onSaved?: (page: LandingPageData) => void;
  onClose?: () => void;
}

// ── Field type options ─────────────────────────────────────────────────────
const FIELD_TYPES: { value: FieldType; label: string }[] = [
  { value: "text", label: "Short Text" },
  { value: "email", label: "Email" },
  { value: "tel", label: "Phone" },
  { value: "textarea", label: "Long Text" },
  { value: "select", label: "Dropdown" },
  { value: "checkbox", label: "Checkbox" },
];

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// ── Sub-components ─────────────────────────────────────────────────────────

function SectionHeader({ title, icon: Icon, open, onToggle }: {
  title: string;
  icon: React.ElementType;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      onClick={onToggle}
      className="w-full flex items-center justify-between p-4 rounded-xl hover:bg-muted/50 transition-colors group"
    >
      <div className="flex items-center gap-3 font-semibold text-sm">
        <Icon className="h-4 w-4 text-primary" />
        {title}
      </div>
      {open ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
    </button>
  );
}

// ── Main Builder ──────────────────────────────────────────────────────────
export function LandingPageBuilder({
  campaignId,
  campaignName,
  initialPage,
  onSaved,
  onClose,
}: LandingPageBuilderProps) {
  const defaultSlug = slugify(campaignName);

  const [slug, setSlug] = useState(initialPage?.slug ?? defaultSlug);
  const [title, setTitle] = useState(initialPage?.title ?? campaignName);
  const [description, setDescription] = useState(initialPage?.description ?? "");
  const [isPublished, setIsPublished] = useState(initialPage?.isPublished ?? true);

  const cfg = initialPage?.jsonConfig ?? {};
  const [heroTitle, setHeroTitle] = useState(cfg.heroTitle ?? campaignName);
  const [heroSubtitle, setHeroSubtitle] = useState(cfg.heroSubtitle ?? "");
  const [ctaText, setCtaText] = useState(cfg.ctaText ?? "Get Started Today");
  const [badge, setBadge] = useState(cfg.badge ?? "");
  const [trustBadges, setTrustBadges] = useState<string[]>(cfg.trustBadges ?? ["✓ Free Consultation", "✓ No Commitment"]);
  const [features, setFeatures] = useState<Feature[]>(cfg.features ?? []);
  const [formFields, setFormFields] = useState<FormField[]>(
    cfg.formFields ?? [
      { id: uid(), label: "Full Name", type: "text", placeholder: "Your name", required: true },
      { id: uid(), label: "Email", type: "email", placeholder: "you@example.com", required: false },
      { id: uid(), label: "Phone", type: "tel", placeholder: "98XXXXXXXX", required: false },
    ]
  );
  const [gradientFrom, setGradientFrom] = useState(cfg.theme?.gradientFrom ?? "#1e3a5f");
  const [gradientTo, setGradientTo] = useState(cfg.theme?.gradientTo ?? "#0f172a");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // Section toggles
  const [openSection, setOpenSection] = useState<string>("hero");
  function toggle(s: string) { setOpenSection(p => p === s ? "" : s); }

  // ── Feature helpers ─────────────────────────────────────────────────────
  function addFeature() {
    setFeatures(f => [...f, { title: "New Feature", description: "Describe this feature." }]);
  }
  function updateFeature(i: number, field: keyof Feature, val: string) {
    setFeatures(f => f.map((item, idx) => idx === i ? { ...item, [field]: val } : item));
  }
  function removeFeature(i: number) {
    setFeatures(f => f.filter((_, idx) => idx !== i));
  }
  function moveFeature(i: number, dir: -1 | 1) {
    setFeatures(f => {
      const next = [...f];
      const j = i + dir;
      if (j < 0 || j >= next.length) return f;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  // ── Trust badge helpers ─────────────────────────────────────────────────
  function addTrustBadge() { setTrustBadges(b => [...b, "✓ New Badge"]); }
  function updateTrustBadge(i: number, val: string) {
    setTrustBadges(b => b.map((v, idx) => idx === i ? val : v));
  }
  function removeTrustBadge(i: number) { setTrustBadges(b => b.filter((_, idx) => idx !== i)); }

  // ── Form field helpers ──────────────────────────────────────────────────
  function addField() {
    setFormFields(f => [...f, { id: uid(), label: "New Field", type: "text", placeholder: "", required: false }]);
  }
  function updateField(id: string, patch: Partial<FormField>) {
    setFormFields(f => f.map(field => field.id === id ? { ...field, ...patch } : field));
  }
  function removeField(id: string) {
    setFormFields(f => f.filter(field => field.id !== id));
  }
  function moveField(id: string, dir: -1 | 1) {
    setFormFields(f => {
      const idx = f.findIndex(x => x.id === id);
      const next = [...f];
      const j = idx + dir;
      if (j < 0 || j >= next.length) return f;
      [next[idx], next[j]] = [next[j], next[idx]];
      return next;
    });
  }

  // ── Save ───────────────────────────────────────────────────────────────
  const handleSave = useCallback(async () => {
    setSaving(true);
    setError(null);
    const payload = {
      campaignId,
      slug,
      title,
      description: description || undefined,
      isPublished,
      jsonConfig: {
        heroTitle,
        heroSubtitle,
        ctaText,
        badge,
        trustBadges,
        features,
        formFields,
        theme: { gradientFrom, gradientTo },
      },
    };
    try {
      const res = await fetch("/api/landing-pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error?.message ?? "Failed to save");
      setSaved(true);
      onSaved?.({ ...result.data, jsonConfig: payload.jsonConfig });
      setTimeout(() => setSaved(false), 3000);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setSaving(false);
    }
  }, [campaignId, slug, title, description, isPublished, heroTitle, heroSubtitle, ctaText, badge, trustBadges, features, formFields, gradientFrom, gradientTo, onSaved]);

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full">
      {/* Top bar */}
      <div className="flex items-center justify-between border-b px-6 py-4 shrink-0">
        <div>
          <h2 className="font-bold text-lg">Landing Page Builder</h2>
          <p className="text-xs text-muted-foreground">Campaign: {campaignName}</p>
        </div>
        <div className="flex items-center gap-2">
          {initialPage?.slug && (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/${initialPage.slug}`} target="_blank" className="gap-1.5">
                <Eye className="h-3.5 w-3.5" /> Preview
              </Link>
            </Button>
          )}
          <Button onClick={handleSave} disabled={saving} size="sm" className="gap-1.5">
            <Save className="h-3.5 w-3.5" />
            {saving ? "Saving..." : saved ? "Saved ✓" : "Save Page"}
          </Button>
          {onClose && (
            <Button variant="ghost" size="sm" onClick={onClose}><X className="h-4 w-4" /></Button>
          )}
        </div>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto p-6 space-y-4">
          {error && (
            <div className="rounded-lg bg-destructive/10 text-destructive text-sm px-4 py-3">{error}</div>
          )}

          {/* Page meta */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Page Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="lp-title">Page Title *</Label>
                  <Input id="lp-title" value={title} onChange={e => setTitle(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="lp-slug">URL Slug *</Label>
                  <div className="flex items-center">
                    <span className="h-10 flex items-center px-3 rounded-l-md border border-r-0 border-input bg-muted text-sm text-muted-foreground">/</span>
                    <Input
                      id="lp-slug"
                      className="rounded-l-none"
                      value={slug}
                      onChange={e => setSlug(slugify(e.target.value) || e.target.value)}
                    />
                  </div>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lp-desc">Meta Description</Label>
                <Input id="lp-desc" value={description} onChange={e => setDescription(e.target.value)} placeholder="Shown in search results..." />
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="lp-published"
                  checked={isPublished}
                  onChange={e => setIsPublished(e.target.checked)}
                  className="h-4 w-4 rounded border border-input accent-primary"
                />
                <Label htmlFor="lp-published">Published (page accessible at /{slug})</Label>
              </div>
            </CardContent>
          </Card>

          {/* Section: Hero */}
          <Card className="overflow-hidden">
            <SectionHeader title="Hero Section" icon={Layout} open={openSection === "hero"} onToggle={() => toggle("hero")} />
            {openSection === "hero" && (
              <CardContent className="space-y-4 pt-0">
                <div className="space-y-1.5">
                  <Label>Badge Text (top label)</Label>
                  <Input value={badge} onChange={e => setBadge(e.target.value)} placeholder="e.g. Limited Time Offer" />
                </div>
                <div className="space-y-1.5">
                  <Label>Hero Headline *</Label>
                  <Input value={heroTitle} onChange={e => setHeroTitle(e.target.value)} placeholder="Your big headline..." />
                </div>
                <div className="space-y-1.5">
                  <Label>Hero Subtitle</Label>
                  <textarea
                    className="w-full min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-y"
                    value={heroSubtitle}
                    onChange={e => setHeroSubtitle(e.target.value)}
                    placeholder="Supporting text under the headline..."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Form CTA Button Text</Label>
                  <Input value={ctaText} onChange={e => setCtaText(e.target.value)} placeholder="Get My Free Consultation" />
                </div>

                {/* Trust badges */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Trust Badges</Label>
                    <Button type="button" size="sm" variant="outline" onClick={addTrustBadge} className="h-7 text-xs gap-1">
                      <Plus className="h-3 w-3" /> Add
                    </Button>
                  </div>
                  {trustBadges.map((badge, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Input value={badge} onChange={e => updateTrustBadge(i, e.target.value)} className="flex-1" />
                      <button onClick={() => removeTrustBadge(i)} className="p-1.5 rounded hover:bg-destructive/10 hover:text-destructive text-muted-foreground transition-colors">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </CardContent>
            )}
          </Card>

          {/* Section: Features */}
          <Card className="overflow-hidden">
            <SectionHeader title="Features / Benefits Section" icon={FileText} open={openSection === "features"} onToggle={() => toggle("features")} />
            {openSection === "features" && (
              <CardContent className="space-y-4 pt-0">
                {features.map((feat, i) => (
                  <div key={i} className="rounded-lg border bg-muted/20 p-4 space-y-3 relative">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        <button onClick={() => moveFeature(i, -1)} disabled={i === 0} className="p-1 rounded hover:bg-muted disabled:opacity-30">
                          <ChevronUp className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => moveFeature(i, 1)} disabled={i === features.length - 1} className="p-1 rounded hover:bg-muted disabled:opacity-30">
                          <ChevronDown className="h-3.5 w-3.5" />
                        </button>
                        <GripVertical className="h-4 w-4 text-muted-foreground ml-1" />
                      </div>
                      <button onClick={() => removeFeature(i)} className="p-1.5 rounded hover:bg-destructive/10 hover:text-destructive text-muted-foreground transition-colors">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Title</Label>
                      <Input value={feat.title} onChange={e => updateFeature(i, "title", e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Description</Label>
                      <textarea
                        className="w-full min-h-[60px] rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-y"
                        value={feat.description}
                        onChange={e => updateFeature(i, "description", e.target.value)}
                      />
                    </div>
                  </div>
                ))}
                <Button type="button" variant="outline" onClick={addFeature} className="w-full gap-2">
                  <Plus className="h-4 w-4" /> Add Feature
                </Button>
              </CardContent>
            )}
          </Card>

          {/* Section: Form Fields */}
          <Card className="overflow-hidden">
            <SectionHeader title="Contact Form Fields" icon={Settings2} open={openSection === "form"} onToggle={() => toggle("form")} />
            {openSection === "form" && (
              <CardContent className="space-y-4 pt-0">
                <p className="text-xs text-muted-foreground">These fields will appear on the landing page's contact form. Submissions are automatically captured as leads.</p>
                {formFields.map((field, i) => (
                  <div key={field.id} className="rounded-lg border bg-muted/20 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <button onClick={() => moveField(field.id, -1)} disabled={i === 0} className="p-1 rounded hover:bg-muted disabled:opacity-30">
                          <ChevronUp className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => moveField(field.id, 1)} disabled={i === formFields.length - 1} className="p-1 rounded hover:bg-muted disabled:opacity-30">
                          <ChevronDown className="h-3.5 w-3.5" />
                        </button>
                        <GripVertical className="h-4 w-4 text-muted-foreground ml-1" />
                      </div>
                      <button onClick={() => removeField(field.id)} className="p-1.5 rounded hover:bg-destructive/10 hover:text-destructive text-muted-foreground transition-colors">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label>Field Label *</Label>
                        <Input value={field.label} onChange={e => updateField(field.id, { label: e.target.value })} placeholder="e.g. Company Name" />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Field Type</Label>
                        <select
                          className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                          value={field.type}
                          onChange={e => updateField(field.id, { type: e.target.value as FieldType, options: undefined })}
                        >
                          {FIELD_TYPES.map(ft => <option key={ft.value} value={ft.value}>{ft.label}</option>)}
                        </select>
                      </div>
                    </div>
                    {field.type !== "checkbox" && (
                      <div className="space-y-1.5">
                        <Label>Placeholder</Label>
                        <Input value={field.placeholder ?? ""} onChange={e => updateField(field.id, { placeholder: e.target.value })} />
                      </div>
                    )}
                    {field.type === "select" && (
                      <div className="space-y-1.5">
                        <Label>Options (one per line)</Label>
                        <textarea
                          className="w-full min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-y"
                          value={(field.options ?? []).join("\n")}
                          onChange={e => updateField(field.id, { options: e.target.value.split("\n").map(s => s.trim()).filter(Boolean) })}
                          placeholder={"Option 1\nOption 2\nOption 3"}
                        />
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id={`req-${field.id}`}
                        checked={field.required}
                        onChange={e => updateField(field.id, { required: e.target.checked })}
                        className="h-4 w-4 rounded border border-input accent-primary"
                      />
                      <Label htmlFor={`req-${field.id}`} className="text-sm font-normal cursor-pointer">Required field</Label>
                    </div>
                  </div>
                ))}
                <Button type="button" variant="outline" onClick={addField} className="w-full gap-2">
                  <Plus className="h-4 w-4" /> Add Form Field
                </Button>
              </CardContent>
            )}
          </Card>

          {/* Section: Theme */}
          <Card className="overflow-hidden">
            <SectionHeader title="Theme & Colors" icon={Palette} open={openSection === "theme"} onToggle={() => toggle("theme")} />
            {openSection === "theme" && (
              <CardContent className="space-y-4 pt-0">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="grad-from">Gradient Start Color</Label>
                    <div className="flex gap-2 items-center">
                      <input type="color" id="grad-from" value={gradientFrom} onChange={e => setGradientFrom(e.target.value)} className="h-10 w-14 rounded-md border border-input cursor-pointer p-1" />
                      <Input value={gradientFrom} onChange={e => setGradientFrom(e.target.value)} className="font-mono" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="grad-to">Gradient End Color</Label>
                    <div className="flex gap-2 items-center">
                      <input type="color" id="grad-to" value={gradientTo} onChange={e => setGradientTo(e.target.value)} className="h-10 w-14 rounded-md border border-input cursor-pointer p-1" />
                      <Input value={gradientTo} onChange={e => setGradientTo(e.target.value)} className="font-mono" />
                    </div>
                  </div>
                </div>
                {/* Live preview swatch */}
                <div
                  className="h-16 rounded-xl flex items-center justify-center text-white text-sm font-medium shadow-inner"
                  style={{ background: `linear-gradient(135deg, ${gradientFrom} 0%, ${gradientTo} 100%)` }}
                >
                  Hero Background Preview
                </div>
              </CardContent>
            )}
          </Card>

          {/* Bottom save */}
          <div className="flex gap-3 pb-6">
            {onClose && <Button variant="outline" onClick={onClose} className="w-full">Cancel</Button>}
            <Button onClick={handleSave} disabled={saving} className="w-full gap-2">
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : saved ? "Saved! ✓" : "Save Landing Page"}
            </Button>
            {slug && (
              <Button asChild variant="secondary" className="gap-2 shrink-0">
                <Link href={`/${slug}`} target="_blank">
                  <ExternalLink className="h-4 w-4" /> View Live
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
