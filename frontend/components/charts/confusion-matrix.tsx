"use client";

import { cn } from "@/lib/utils";

interface Props {
  matrix: number[][]; // [[TN, FP], [FN, TP]]
}

export function ConfusionMatrix({ matrix }: Props) {
  const [[tn, fp], [fn, tp]] = matrix;
  const total = tn + fp + fn + tp;
  const cells = [
    {
      label: "True negative",
      value: tn,
      pct: tn / total,
      tone: "bg-emerald-500/20 border-emerald-500/30 text-emerald-300",
      subtitle: "predicted on-time, was on-time",
    },
    {
      label: "False positive",
      value: fp,
      pct: fp / total,
      tone: "bg-amber-500/15 border-amber-500/30 text-amber-300",
      subtitle: "predicted disrupted, was on-time",
    },
    {
      label: "False negative",
      value: fn,
      pct: fn / total,
      tone: "bg-rose-500/20 border-rose-500/30 text-rose-300",
      subtitle: "predicted on-time, was disrupted",
    },
    {
      label: "True positive",
      value: tp,
      pct: tp / total,
      tone: "bg-aero-500/20 border-aero-500/30 text-aero-300",
      subtitle: "predicted disrupted, was disrupted",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3">
      {cells.map((c) => (
        <div
          key={c.label}
          className={cn(
            "rounded-xl border p-4 text-left transition",
            c.tone,
          )}
        >
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] opacity-80">
            {c.label}
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-100">
            {c.value.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {(c.pct * 100).toFixed(1)}% of holdout — {c.subtitle}
          </p>
        </div>
      ))}
    </div>
  );
}
