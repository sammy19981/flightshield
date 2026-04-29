"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { chartColors, ChartShell, ChartTooltip } from "./chart-theme";

interface Props {
  data: { bin_lo: number; bin_hi: number; count: number }[];
}

export function RiskDistribution({ data }: Props) {
  const chartData = data.map((d) => ({
    label: `${Math.round(d.bin_lo * 100)}–${Math.round(d.bin_hi * 100)}%`,
    count: d.count,
    mid: (d.bin_lo + d.bin_hi) / 2,
  }));

  return (
    <ChartShell height={260}>
      <ResponsiveContainer>
        <AreaChart data={chartData} margin={{ top: 10, right: 14, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="riskFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={chartColors.primary} stopOpacity={0.55} />
              <stop offset="100%" stopColor={chartColors.primary} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(148,163,184,0.08)" vertical={false} />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "rgb(148,163,184)", fontSize: 11 }}
            interval={2}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: "rgb(148,163,184)", fontSize: 11 }}
            width={40}
          />
          <Tooltip
            content={
              <ChartTooltip formatter={(v) => `${Number(v).toLocaleString()} flights`} />
            }
          />
          <Area
            type="monotone"
            dataKey="count"
            stroke={chartColors.primary}
            strokeWidth={2}
            fill="url(#riskFill)"
            name="Flights"
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartShell>
  );
}
