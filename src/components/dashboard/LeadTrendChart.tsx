"use client";

import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Platform } from "@prisma/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ChartDataPoint } from "@/services/analytics/AnalyticsService";

const PLATFORM_COLORS: Record<string, string> = {
  FACEBOOK: "#1877F2",
  INSTAGRAM: "#E4405F",
  LINKEDIN: "#0A66C2",
  YOUTUBE: "#FF0000",
  LANDING_PAGE: "#10B981",
};

const PLATFORM_LABELS: Record<string, string> = {
  FACEBOOK: "Facebook",
  INSTAGRAM: "Instagram",
  LINKEDIN: "LinkedIn",
  YOUTUBE: "YouTube",
  LANDING_PAGE: "Landing Page",
};

interface LeadTrendChartProps {
  data: ChartDataPoint[];
}

export function LeadTrendChart({ data }: LeadTrendChartProps) {
  const [platformFilter, setPlatformFilter] = useState<string>("ALL");

  const platforms = useMemo(() => {
    const set = new Set<string>();
    for (const point of data) {
      for (const key of Object.keys(point)) {
        if (key !== "date") set.add(key);
      }
    }
    return Array.from(set);
  }, [data]);

  const filteredData = useMemo(() => {
    if (platformFilter === "ALL") return data;
    return data.map((point) => ({
      date: point.date,
      [platformFilter]: point[platformFilter] ?? 0,
    }));
  }, [data, platformFilter]);

  const activePlatforms =
    platformFilter === "ALL" ? platforms : [platformFilter];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Lead Volume Trends</CardTitle>
        <Select value={platformFilter} onValueChange={setPlatformFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter platform" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Platforms</SelectItem>
            {Object.values(Platform).map((p) => (
              <SelectItem key={p} value={p}>
                {PLATFORM_LABELS[p]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent>
        <div className="h-[350px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={filteredData}>
              <defs>
                {activePlatforms.map((platform) => (
                  <linearGradient
                    key={platform}
                    id={`gradient-${platform}`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor={PLATFORM_COLORS[platform] ?? "#888"}
                      stopOpacity={0.3}
                    />
                    <stop
                      offset="95%"
                      stopColor={PLATFORM_COLORS[platform] ?? "#888"}
                      stopOpacity={0}
                    />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12 }}
                tickFormatter={(v: string) => {
                  const d = new Date(v);
                  return `${d.getMonth() + 1}/${d.getDate()}`;
                }}
              />
              <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  borderRadius: "8px",
                  border: "1px solid hsl(var(--border))",
                  background: "hsl(var(--card))",
                }}
              />
              <Legend
                formatter={(value: string) =>
                  PLATFORM_LABELS[value] ?? value
                }
              />
              {activePlatforms.map((platform) => (
                <Area
                  key={platform}
                  type="monotone"
                  dataKey={platform}
                  name={platform}
                  stroke={PLATFORM_COLORS[platform] ?? "#888"}
                  fill={`url(#gradient-${platform})`}
                  strokeWidth={2}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
