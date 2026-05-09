/**
 * FinancialImpact.
 *
 * Translates the confusion matrix directly into business dollars so the
 * Model page reads as an ROI calculator, not just a metrics card.
 *
 * Math (transparent, all assumptions surfaced in the UI):
 *   Holdout share = (TP + FN + FP + TN)
 *   Annual flights = ASSUMED_DAILY * 365 (hub carrier baseline)
 *   Annual TP = TP / holdout_total * annual_flights
 *   Annual FN = FN / holdout_total * annual_flights
 *   Annual FP = FP / holdout_total * annual_flights
 *
 *   Addressed exposure   = annual_TP * cost_per_disruption
 *   Unaddressed exposure = annual_FN * cost_per_disruption
 *   False-alarm cost     = annual_FP * cost_per_false_alarm
 *   Net realized savings = annual_TP * cost_per_disruption * mitigation_rate
 *                         - annual_FP * cost_per_false_alarm
 */

import * as React from "react";
import { ArrowDown, ArrowUp, DollarSign } from "lucide-react";

import { cn } from "@/lib/utils";

interface Props {
  matrix: number[][]; // [[TN, FP], [FN, TP]]
}

// Assumptions (illustrative; surfaced in the UI). Industry-sourced from public
// airline cost-of-disruption literature.
const ASSUMED_DAILY_FLIGHTS = 5_000;
const ASSUMED_ANNUAL_FLIGHTS = ASSUMED_DAILY_FLIGHTS * 365;
const COST_PER_DISRUPTION = 40_000; // USD, midpoint of $30K-$50K
const COST_PER_FALSE_ALARM = 25; // USD, coordinator attention
const MITIGATION_RATE = 0.15; // share of disruption cost recovered when caught proactively

function fmtUSD(n: number): string {
  if (!Number.isFinite(n)) return "-";
  if (Math.abs(n) >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(2)}B`;
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${Math.round(n).toLocaleString()}`;
}

function fmtNum(n: number): string {
  if (!Number.isFinite(n)) return "-";
  return Math.round(n).toLocaleString();
}

export function FinancialImpact({ matrix }: Props) {
  const [[tn, fp], [fn, tp]] = matrix;
  const holdout = tn + fp + fn + tp || 1;

  // Project the holdout's confusion-matrix rates to a hub carrier's annual scale.
  const annualTP = (tp / holdout) * ASSUMED_ANNUAL_FLIGHTS;
  const annualFN = (fn / holdout) * ASSUMED_ANNUAL_FLIGHTS;
  const annualFP = (fp / holdout) * ASSUMED_ANNUAL_FLIGHTS;

  const addressedExposure = annualTP * COST_PER_DISRUPTION;
  const unaddressedExposure = annualFN * COST_PER_DISRUPTION;
  const falseAlarmCost = annualFP * COST_PER_FALSE_ALARM;
  const realizedSavings =
    annualTP * COST_PER_DISRUPTION * MITIGATION_RATE - falseAlarmCost;

  // Per-flight cost asymmetry. The aggregate ratio depends on volume; per-flight
  // is the honest, comparable measure ($40K vs $25 → 1,600x).
  const asymmetryRatio = COST_PER_DISRUPTION / COST_PER_FALSE_ALARM;

  return (
    <div className="surface relative overflow-hidden rounded-2xl border border-aero-500/30 p-0">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-emerald-500/8 via-transparent to-aero-500/8" />

      {/* Header */}
      <div className="relative border-b border-white/10 px-6 py-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300">
              <DollarSign className="size-3.5" />
              Estimated business impact
            </div>
            <h3 className="mt-2 text-xl font-semibold text-white md:text-2xl">
              What the model means in dollars, at carrier scale
            </h3>
            <p className="mt-1 text-sm text-slate-400">
              Holdout confusion matrix at threshold 0.5, projected to a hub
              carrier flying {ASSUMED_DAILY_FLIGHTS.toLocaleString()} flights /
              day ({fmtNum(ASSUMED_ANNUAL_FLIGHTS)} per year).
            </p>
          </div>
          <span className="hidden rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-300 sm:inline-block">
            {asymmetryRatio.toLocaleString()}x cost per flight
          </span>
        </div>
      </div>

      {/* Three big stat blocks */}
      <div className="relative grid grid-cols-1 gap-3 p-6 md:grid-cols-3">
        <ImpactCell
          tone="emerald"
          label="Annual addressed exposure"
          icon={<ArrowUp className="size-3.5" />}
          value={fmtUSD(addressedExposure)}
          rationale={`${fmtNum(annualTP)} disruptions caught/year × $${(COST_PER_DISRUPTION / 1_000).toFixed(0)}K each`}
        />
        <ImpactCell
          tone="rose"
          label="Annual unaddressed exposure"
          icon={<ArrowDown className="size-3.5" />}
          value={fmtUSD(unaddressedExposure)}
          rationale={`${fmtNum(annualFN)} disruptions still missed/year × $${(COST_PER_DISRUPTION / 1_000).toFixed(0)}K each`}
        />
        <ImpactCell
          tone="amber"
          label="Annual false-alarm cost"
          icon={<ArrowDown className="size-3.5" />}
          value={fmtUSD(falseAlarmCost)}
          rationale={`${fmtNum(annualFP)} false alarms/year × $${COST_PER_FALSE_ALARM} each`}
        />
      </div>

      {/* Net effect callout */}
      <div className="relative border-t border-white/10 bg-gradient-to-r from-emerald-500/5 via-aero-500/5 to-transparent px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-aero-300">
              Net realized annual savings (illustrative)
            </div>
            <p className="mt-1 text-sm text-slate-400">
              Addressed exposure × {Math.round(MITIGATION_RATE * 100)}%
              mitigation rate, minus false-alarm cost.
            </p>
          </div>
          <div className="font-mono text-3xl font-semibold text-emerald-300 md:text-4xl">
            {fmtUSD(realizedSavings)}
            <span className="ml-2 align-middle text-sm font-normal text-slate-500">
              / yr
            </span>
          </div>
        </div>
      </div>

      {/* Assumptions row */}
      <div className="relative border-t border-white/5 px-6 py-3 font-mono text-[10px] text-slate-500">
        <span className="font-semibold uppercase tracking-[0.16em] text-slate-400">
          Assumptions
        </span>{" "}
        · cost per missed disruption = $
        {(COST_PER_DISRUPTION / 1_000).toFixed(0)}K (industry midpoint, $30-$50K
        range) · cost per false alarm = ${COST_PER_FALSE_ALARM} (coordinator
        attention) · mitigation savings rate ={" "}
        {Math.round(MITIGATION_RATE * 100)}% (industry low end, 10-30%) ·
        carrier scale = {ASSUMED_DAILY_FLIGHTS.toLocaleString()} flights/day ·
        figures are illustrative; live tenant deployment would re-anchor with
        the airline's own ops cost data.
      </div>
    </div>
  );
}

function ImpactCell({
  tone,
  label,
  icon,
  value,
  rationale,
}: {
  tone: "emerald" | "rose" | "amber";
  label: string;
  icon: React.ReactNode;
  value: string;
  rationale: string;
}) {
  const toneCls = {
    emerald: "border-emerald-500/30 bg-emerald-500/5 text-emerald-300",
    rose: "border-rose-500/30 bg-rose-500/5 text-rose-300",
    amber: "border-amber-500/30 bg-amber-500/5 text-amber-300",
  }[tone];

  return (
    <div className={cn("rounded-xl border p-5", toneCls)}>
      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em]">
        {icon}
        {label}
      </div>
      <div className="mt-3 font-mono text-3xl font-semibold tabular-nums text-white">
        {value}
      </div>
      <div className="mt-2 text-xs text-slate-400">{rationale}</div>
    </div>
  );
}
