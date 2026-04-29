import * as React from "react";
import { cn } from "@/lib/utils";

interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  delta?: React.ReactNode;
  hint?: React.ReactNode;
  icon?: React.ReactNode;
  accent?: "default" | "brand" | "danger" | "warning" | "success";
  className?: string;
}

const accentMap = {
  default: "",
  brand: "from-aero-500/15 via-aero-500/5",
  danger: "from-rose-500/15 via-rose-500/5",
  warning: "from-amber-500/15 via-amber-500/5",
  success: "from-emerald-500/15 via-emerald-500/5",
} as const;

export function KpiCard({
  label,
  value,
  delta,
  hint,
  icon,
  accent = "default",
  className,
}: KpiCardProps) {
  return (
    <div
      className={cn(
        "surface relative overflow-hidden rounded-2xl border border-white/5 p-5 shadow-card",
        className,
      )}
    >
      {accent !== "default" && (
        <div
          className={cn(
            "pointer-events-none absolute inset-0 bg-gradient-to-br to-transparent",
            accentMap[accent],
          )}
        />
      )}
      <div className="relative z-10 flex items-start justify-between">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
          {label}
        </p>
        {icon && (
          <div className="flex size-8 items-center justify-center rounded-lg border border-white/5 bg-white/40 text-slate-500 dark:bg-white/5 dark:text-slate-300">
            {icon}
          </div>
        )}
      </div>
      <div className="relative z-10 mt-3 flex items-baseline gap-2">
        <div className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          {value}
        </div>
        {delta && (
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {delta}
          </div>
        )}
      </div>
      {hint && (
        <div className="relative z-10 mt-2 text-xs text-slate-500 dark:text-slate-400">
          {hint}
        </div>
      )}
    </div>
  );
}
