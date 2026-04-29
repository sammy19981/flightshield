"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export const chartColors = {
  primary: "#4d90ff",
  primaryStrong: "#2368ff",
  indigo: "#818cf8",
  rose: "#f43f5e",
  amber: "#f59e0b",
  emerald: "#10b981",
  slate: "#94a3b8",
};

export function ChartShell({
  children,
  className,
  height = 280,
}: {
  children: React.ReactNode;
  className?: string;
  height?: number;
}) {
  return (
    <div
      className={cn("w-full", className)}
      style={{ height }}
    >
      {children}
    </div>
  );
}

export function ChartTooltip({
  active,
  payload,
  label,
  formatter,
}: {
  active?: boolean;
  payload?: any[];
  label?: string | number;
  formatter?: (v: any, name: string) => string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-slate-950/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      {label !== undefined && (
        <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
          {label}
        </div>
      )}
      <div className="space-y-1">
        {payload.map((item, i) => (
          <div key={i} className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span
                className="size-2 rounded-full"
                style={{ background: item.color }}
              />
              <span className="text-slate-400">{item.name}</span>
            </div>
            <span className="font-semibold text-slate-100">
              {formatter ? formatter(item.value, item.name) : item.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
