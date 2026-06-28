"use client";

import { useState } from "react";
import type { Lead, LeadStatus } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDistanceToNow } from "date-fns";

type LeadWithRelations = Lead & {
  campaign?: { id: string; name: string; platform: string } | null;
  landingPage?: { id: string; title: string; slug: string } | null;
};

const STATUS_OPTIONS: LeadStatus[] = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "WON",
];

const STATUS_VARIANT: Record<
  LeadStatus,
  "default" | "secondary" | "success" | "warning"
> = {
  NEW: "default",
  CONTACTED: "secondary",
  QUALIFIED: "warning",
  WON: "success",
};

interface LeadPipelineBoardProps {
  leads: LeadWithRelations[];
}

export function LeadPipelineBoard({
  leads: initialLeads,
}: LeadPipelineBoardProps) {
  const [leads, setLeads] = useState(initialLeads);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  async function handleStatusChange(leadId: string, status: LeadStatus) {
    setUpdatingId(leadId);

    try {
      const response = await fetch(`/api/leads/${leadId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      const result = await response.json();

      if (response.ok && result.data) {
        setLeads((prev) =>
          prev.map((l) => (l.id === leadId ? { ...l, status } : l)),
        );
      }
    } catch (error) {
      console.error("Status update failed:", error);
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="rounded-xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Lead</TableHead>
            <TableHead>Contact</TableHead>
            <TableHead>Source</TableHead>
            <TableHead>Campaign</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Created</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {leads.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-muted-foreground">
                No leads captured yet.
              </TableCell>
            </TableRow>
          ) : (
            leads.map((lead) => (
              <TableRow key={lead.id}>
                <TableCell className="font-medium">{lead.name}</TableCell>
                <TableCell>
                  <div className="text-sm">
                    {lead.email && <div>{lead.email}</div>}
                    {lead.phone && (
                      <div className="text-muted-foreground">{lead.phone}</div>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{lead.sourcePlatform}</Badge>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {lead.campaign?.name ?? lead.landingPage?.title ?? "—"}
                </TableCell>
                <TableCell>
                  <Select
                    value={lead.status}
                    disabled={updatingId === lead.id}
                    onValueChange={(value) =>
                      handleStatusChange(lead.id, value as LeadStatus)
                    }
                  >
                    <SelectTrigger className="w-[130px]">
                      <SelectValue>
                        <Badge variant={STATUS_VARIANT[lead.status]}>
                          {lead.status}
                        </Badge>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map((status) => (
                        <SelectItem key={status} value={status}>
                          {status}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {formatDistanceToNow(new Date(lead.createdAt), {
                    addSuffix: true,
                  })}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
