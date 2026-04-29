"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CarrierAggregate } from "@/lib/types";
import { chartColors, ChartShell, ChartTooltip } from "./chart-theme";

export function CarrierChart({ data }: { data: CarrierAggregate[] }) {
  const chartData = data.map((d) => ({
    carrier: d.carrier,
    risk: Number((d.avg_risk * 100).toFixed(1)),
    flights: d.flights,
  }));

  return (
    <ChartShell height={280}>
      <ResponsiveContainer>
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 0, right: 20, left: 0, bottom: 0 }}
        >
          <CartesianGrid stroke="rgba(148,163,184,0.08)" horizontal={false} />
          <XAxis
            type="number"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "rgb(148,163,184)", fontSize: 11 }}
            tickFormatter={(v) => `${v}%`}
          />
          <YAxis
            type="category"
            dataKey="carrier"
            axisLine={false}
            tickLine={false}
            width={40}
            tick={{ fill: "rgb(148,163,184)", fontSize: 12, fontWeight: 600 }}
          />
          <Tooltip
            content={
              <ChartTooltip
                formatter={(v, name) =>
                  name === "risk" ? `${v}%` : `${Number(v).toLocaleString()}`
                }
              />
            }
            cursor={{ fill: "rgba(148,163,184,0.06)" }}
          />
          <Bar
            dataKey="risk"
            name="Avg disruption risk"
            fill={chartColors.primary}
            radius={[0, 6, 6, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartShell>
  );
}
