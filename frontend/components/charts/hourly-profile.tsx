"use client";

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { chartColors, ChartShell, ChartTooltip } from "./chart-theme";

interface Props {
  data: { hour: number; flights: number; avg_risk: number }[];
}

export function HourlyProfile({ data }: Props) {
  const chartData = data.map((d) => ({
    hour: `${String(d.hour).padStart(2, "0")}h`,
    flights: d.flights,
    risk: Number((d.avg_risk * 100).toFixed(1)),
  }));

  return (
    <ChartShell height={260}>
      <ResponsiveContainer>
        <ComposedChart data={chartData} margin={{ top: 10, right: 14, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="rgba(148,163,184,0.08)" vertical={false} />
          <XAxis
            dataKey="hour"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "rgb(148,163,184)", fontSize: 11 }}
            interval={1}
          />
          <YAxis
            yAxisId="left"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "rgb(148,163,184)", fontSize: 11 }}
            width={40}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "rgb(148,163,184)", fontSize: 11 }}
            width={40}
            tickFormatter={(v) => `${v}%`}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(148,163,184,0.06)" }} />
          <Bar
            yAxisId="left"
            dataKey="flights"
            name="Flights scheduled"
            fill="rgba(77,144,255,0.28)"
            radius={[6, 6, 0, 0]}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="risk"
            name="Avg disruption risk"
            stroke={chartColors.rose}
            strokeWidth={2.5}
            dot={{ r: 2, fill: chartColors.rose }}
            activeDot={{ r: 4 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartShell>
  );
}
