"use client";

import { useState } from "react";
import { Platform, LeadStatus } from "@prisma/client";
import { Pencil, Trash2, Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

export type LeadRow = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  sourcePlatform: Platform;
  status: LeadStatus;
  createdAt: Date | string;
  campaign?: { id: string; name: string } | null;
};

type CampaignOption = { id: string; name: string };

const STATUS_VARIANT: Record<LeadStatus, "default" | "secondary" | "success" | "warning" | "outline"> = {
  NEW: "default",
  CONTACTED: "secondary",
  QUALIFIED: "warning",
  WON: "success",
};

const PLATFORMS = Object.values(Platform);
const STATUSES = Object.values(LeadStatus);

interface FormState {
  name: string;
  email: string;
  phone: string;
  sourcePlatform: Platform;
  status: LeadStatus;
  campaignId: string;
}

const EMPTY_FORM: FormState = {
  name: "", email: "", phone: "", sourcePlatform: "FACEBOOK", status: "NEW", campaignId: "",
};

interface LeadsTableProps {
  leads: LeadRow[];
  campaigns: CampaignOption[];
}

export function LeadsTable({ leads: initialLeads, campaigns }: LeadsTableProps) {
  const [leads, setLeads] = useState(initialLeads);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [modal, setModal] = useState<{ mode: "create" | "edit"; lead?: LeadRow } | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function openCreate() {
    setForm(EMPTY_FORM);
    setError(null);
    setModal({ mode: "create" });
  }

  function openEdit(lead: LeadRow) {
    setForm({
      name: lead.name,
      email: lead.email ?? "",
      phone: lead.phone ?? "",
      sourcePlatform: lead.sourcePlatform,
      status: lead.status,
      campaignId: lead.campaign?.id ?? "",
    });
    setError(null);
    setModal({ mode: "edit", lead });
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    const body = {
      ...form,
      email: form.email || undefined,
      phone: form.phone || undefined,
      campaignId: form.campaignId || undefined,
    };
    try {
      if (modal?.mode === "create") {
        const res = await fetch("/api/leads", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
        });
        const result = await res.json();
        if (!res.ok) throw new Error(result.error?.message ?? "Failed");
        const campaign = campaigns.find(c => c.id === form.campaignId) ?? null;
        setLeads(prev => [{ ...result.data, campaign }, ...prev]);
      } else if (modal?.mode === "edit" && modal.lead) {
        const res = await fetch(`/api/leads/${modal.lead.id}`, {
          method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
        });
        const result = await res.json();
        if (!res.ok) throw new Error(result.error?.message ?? "Failed");
        const campaign = campaigns.find(c => c.id === form.campaignId) ?? null;
        setLeads(prev => prev.map(l => l.id === modal.lead!.id ? { ...l, ...result.data, campaign } : l));
      }
      setModal(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error saving lead");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this lead? This cannot be undone.")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/leads/${id}`, { method: "DELETE" });
      if (res.ok) setLeads(prev => prev.filter(l => l.id !== id));
    } finally {
      setDeletingId(null);
    }
  }

  const filtered = leads.filter(l => {
    const matchSearch = !search ||
      l.name.toLowerCase().includes(search.toLowerCase()) ||
      (l.email ?? "").toLowerCase().includes(search.toLowerCase()) ||
      (l.phone ?? "").includes(search);
    const matchStatus = filterStatus === "ALL" || l.status === filterStatus;
    return matchSearch && matchStatus;
  });

  return (
    <>
      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setModal(null)}>
          <div className="w-full max-w-lg rounded-2xl bg-background shadow-2xl p-6 space-y-5" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">{modal.mode === "create" ? "Add New Lead" : "Edit Lead"}</h2>
              <button onClick={() => setModal(null)} className="text-muted-foreground hover:text-foreground text-2xl leading-none">&times;</button>
            </div>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="l-name">Full Name *</Label>
                <Input id="l-name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="John Doe" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="l-email">Email</Label>
                  <Input id="l-email" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="john@example.com" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="l-phone">Phone</Label>
                  <Input id="l-phone" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="98XXXXXXXX" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Source Platform</Label>
                  <select className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.sourcePlatform} onChange={e => setForm(f => ({ ...f, sourcePlatform: e.target.value as Platform }))}>
                    {PLATFORMS.map(p => <option key={p} value={p}>{p.replace("_", " ")}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>Status</Label>
                  <select className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as LeadStatus }))}>
                    {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Linked Campaign</Label>
                <select className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.campaignId} onChange={e => setForm(f => ({ ...f, campaignId: e.target.value }))}>
                  <option value="">— None —</option>
                  {campaigns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="w-full" onClick={() => setModal(null)}>Cancel</Button>
              <Button className="w-full" onClick={handleSave} disabled={saving || !form.name.trim()}>
                {saving ? "Saving..." : (modal.mode === "create" ? "Add Lead" : "Save Changes")}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input className="pl-9 w-full sm:w-64" placeholder="Search leads..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="h-10 rounded-md border border-input bg-background px-3 text-sm" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="ALL">All Statuses</option>
            {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <Button onClick={openCreate} className="gap-2 shrink-0">
          <Plus className="h-4 w-4" /> Add Lead
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-xl border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead>Name</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Platform</TableHead>
              <TableHead>Campaign</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                  {search || filterStatus !== "ALL" ? "No leads match your filters." : "No leads yet. Add your first lead!"}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map(lead => (
                <TableRow key={lead.id} className="hover:bg-muted/20 transition-colors">
                  <TableCell className="font-medium">{lead.name}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    <div>{lead.email}</div>
                    <div>{lead.phone}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[10px]">{lead.sourcePlatform.replace("_", " ")}</Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground max-w-[140px] truncate">{lead.campaign?.name ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant={STATUS_VARIANT[lead.status]}>{lead.status}</Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(lead.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(lead)} className="p-1.5 rounded hover:bg-muted transition-colors text-muted-foreground hover:text-foreground" title="Edit">
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => handleDelete(lead.id)} disabled={deletingId === lead.id} className="p-1.5 rounded hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive" title="Delete">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs text-muted-foreground text-right">
        Showing {filtered.length} of {leads.length} leads
      </p>
    </>
  );
}
