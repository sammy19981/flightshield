import * as React from "react";
import { cn } from "@/lib/utils";

interface Row {
  label: React.ReactNode;
  sublabel?: React.ReactNode;
  value: number; // 0..1
  right: React.ReactNode;
}

interface Props {
  rows: Row[];
  className?: string;
  maxBarScale?: number; // max expected share; defaults to 1
}

export function RankedList({ rows, className, maxBarScale = 1 }: Props) {
  const max = Math.max(maxBarScale, ...rows.map((r) => r.value));
  return (
    <div className={cn("space-y-3", className)}>
      {rows.map((r, i) => {
        const width = Math.min(100, (r.value / max) * 100);
        return (
          <div
            key={i}
            className="group rounded-xl border border-white/5 bg-white/[0.02] px-4 py-3 transition hover:bg-white/[0.04]"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-slate-100">
                  {r.label}
                </div>
                {r.sublabel && (
                  <div className="mt-0.5 text-xs text-slate-500">
                    {r.sublabel}
                  </div>
                )}
              </div>
              <div className="text-right text-sm tabular-nums">{r.right}</div>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-aero-500 to-indigo-400 transition-all duration-500 group-hover:from-aero-400"
                style={{ width: `${width}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
