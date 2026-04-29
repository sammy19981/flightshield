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
import { chartColors, ChartShell, ChartTooltip } from "./chart-theme";

const PRETTY_LABELS: Record<string, string> = {
  day_of_month: "Day of month",
  route_disrupt_rate: "Route disruption history",
  day_of_week: "Day of week",
  origin_cancel_rate: "Origin cancellation history",
  dep_hour: "Scheduled departure hour",
  dest_volume_log: "Destination traffic volume",
  origin_volume_log: "Origin traffic volume",
  carrier_cancel_rate: "Carrier cancellation history",
  origin_disrupt_rate: "Origin disruption history",
  dest_disrupt_rate: "Destination disruption history",
  arr_hour: "Scheduled arrival hour",
  carrier_disrupt_rate: "Carrier disruption history",
  carrier_volume_log: "Carrier traffic volume",
  sched_elapsed: "Scheduled flight time",
  distance: "Flight distance",
  dep_block_disrupt_rate: "Time-of-day disruption rate",
  distance_group: "Distance group",
  is_weekend: "Weekend flag",
  month: "Month",
};

interface Props {
  features: { feature: string; importance_mean: number; importance_std: number }[];
}

export function FeatureImportance({ features }: Props) {
  const data = features
    .filter((f) => f.importance_mean > 0.0005)
    .slice(0, 12)
    .map((f) => ({
      name: PRETTY_LABELS[f.feature] ?? f.feature,
      importance: Number((f.importance_mean * 100).toFixed(2)),
    }))
    .sort((a, b) => a.importance - b.importance);

  return (
    <ChartShell height={380}>
      <ResponsiveContainer>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 0, right: 20, left: 10, bottom: 0 }}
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
            dataKey="name"
            axisLine={false}
            tickLine={false}
            width={210}
            tick={{ fill: "rgb(203,213,225)", fontSize: 12 }}
          />
          <Tooltip
            content={<ChartTooltip formatter={(v) => `${v}% AUC drop when shuffled`} />}
            cursor={{ fill: "rgba(148,163,184,0.06)" }}
          />
          <Bar
            dataKey="importance"
            name="Permutation importance"
            fill={chartColors.indigo}
            radius={[0, 6, 6, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartShell>
  );
}
