"use client";

import { useState } from "react";
import type { Campaign, CampaignStatus } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils";

const STATUS_VARIANT: Record<
  CampaignStatus,
  "default" | "secondary" | "success" | "warning" | "destructive" | "outline"
> = {
  DRAFT: "secondary",
  ACTIVE: "success",
  PAUSED: "warning",
  COMPLETED: "outline",
  ARCHIVED: "secondary",
};

interface CampaignTableProps {
  campaigns: Campaign[];
}

export function CampaignTable({ campaigns: initialCampaigns }: CampaignTableProps) {
  const [campaigns, setCampaigns] = useState(initialCampaigns);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  async function handleToggle(campaign: Campaign) {
    const action = campaign.status === "ACTIVE" ? "pause" : "resume";
    setLoadingId(campaign.id);

    try {
      const response = await fetch(`/api/campaigns/${campaign.id}/toggle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });

      const result = await response.json();

      if (response.ok && result.data) {
        setCampaigns((prev) =>
          prev.map((c) => (c.id === campaign.id ? result.data : c)),
        );
      }
    } catch (error) {
      console.error("Toggle failed:", error);
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="rounded-xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Campaign</TableHead>
            <TableHead>Platform</TableHead>
            <TableHead>Budget</TableHead>
            <TableHead>Spend</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Active</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {campaigns.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-muted-foreground">
                No campaigns yet. Connect an ad account to get started.
              </TableCell>
            </TableRow>
          ) : (
            campaigns.map((campaign) => (
              <TableRow key={campaign.id}>
                <TableCell className="font-medium">{campaign.name}</TableCell>
                <TableCell>
                  <Badge variant="outline">{campaign.platform}</Badge>
                </TableCell>
                <TableCell>
                  {formatCurrency(Number(campaign.budget))}
                </TableCell>
                <TableCell>
                  {formatCurrency(Number(campaign.spend))}
                </TableCell>
                <TableCell>
                  <Badge variant={STATUS_VARIANT[campaign.status]}>
                    {campaign.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Switch
                    checked={campaign.status === "ACTIVE"}
                    disabled={
                      loadingId === campaign.id ||
                      campaign.status === "COMPLETED" ||
                      campaign.status === "ARCHIVED"
                    }
                    onCheckedChange={() => handleToggle(campaign)}
                  />
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
