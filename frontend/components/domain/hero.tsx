"use client";

/**
 * Hero — landing-page banner.
 *
 * The mini "watchlist" panel is fed by REAL scored flights from
 * frontend/public/api/flights.json (top 5 by predicted disruption risk,
 * scoped to the active tenant if one is selected). No more hardcoded
 * placeholder rows.
 */

import { motion } from "framer-motion";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  PlaneTakeoff,
  ShieldCheck,
  Waves,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { carrierName } from "@/lib/utils";
import type { FlightRecord } from "@/lib/types";

interface HeroProps {
  highFlights: number;
  totalFlights: number;
  highShare: number;
  avgRisk: number;
  carrier?: string;
  /** Top 5 highest-risk scored flights, pre-fetched server-side. */
  watchlist: FlightRecord[];
}

export function Hero({
  highFlights,
  totalFlights,
  highShare,
  avgRisk,
  carrier,
  watchlist,
}: HeroProps) {
  const tenantLabel = carrier
    ? `${carrier} ${carrierName(carrier)}`
    : "AeroVista · Operations Control Center";
  const networkBase = carrier ? "s network slice" : " network slice";
  return (
    <section className="relative overflow-hidden border-b border-white/5">
      <div className="absolute inset-0 hero-halo" />
      <div className="absolute inset-0 grid-lines opacity-40" />
      <div className="relative mx-auto grid max-w-7xl grid-cols-1 gap-12 px-6 pb-20 pt-16 lg:grid-cols-[1.2fr_1fr] lg:pb-24 lg:pt-24">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300">
            {carrier ? (
              <Building2 className="size-3.5 text-aero-400" />
            ) : (
              <ShieldCheck className="size-3.5 text-aero-400" />
            )}
            {carrier
              ? `FlightShield · deployed for ${tenantLabel}`
              : "Internal decision support · AeroVista tenant view"}
          </div>
          <h1 className="text-balance text-4xl font-semibold leading-tight tracking-tight text-white md:text-6xl">
            See disruption{" "}
            <span className="text-gradient">before the aircraft pushes back.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-pretty text-base leading-relaxed text-slate-400 md:text-lg">
            FlightShield scores every scheduled{" "}
            {carrier ? (
              <span className="text-slate-200">
                {carrierName(carrier)} ({carrier})
              </span>
            ) : (
              "AeroVista"
            )}{" "}
            flight on its likelihood of being cancelled or arriving 15+ minutes
            late — using only signals known before departure. Operations,
            station, and CX teams act earlier, staff smarter, and protect the
            customer experience during irregular operations.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href={carrier ? `/network?carrier=${carrier}` : "/network"}>
              <Button size="lg">
                Open network risk dashboard
                <ArrowUpRight className="size-4" />
              </Button>
            </Link>
            <Link href={carrier ? `/terminal?carrier=${carrier}` : "/terminal"}>
              <Button size="lg" variant="outline">
                Open the live Terminal
              </Button>
            </Link>
          </div>

          <div className="mt-10 grid max-w-xl grid-cols-3 gap-8 border-l border-white/10 pl-6">
            <Stat
              label="Today's watchlist"
              value={highFlights.toLocaleString()}
              sublabel="High-risk flights flagged"
            />
            <Stat
              label="Coverage"
              value={`${totalFlights.toLocaleString()} flights`}
              sublabel={
                carrier
                  ? `${carrier}'${networkBase}`
                  : "Across the AeroVista network slice"
              }
            />
            <Stat
              label="Avg. disruption risk"
              value={`${(avgRisk * 100).toFixed(1)}%`}
              sublabel={`${(highShare * 100).toFixed(1)}% ranked High`}
            />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.12 }}
          className="relative"
        >
          <div className="surface relative overflow-hidden rounded-2xl border border-white/10 p-1 shadow-glow">
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,transparent_30%,rgba(77,144,255,0.12)_50%,transparent_70%)] animate-shimmer bg-[length:200%_100%]" />
            <div className="relative rounded-[14px] bg-slate-950/70 p-5">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                  <PlaneTakeoff className="size-3.5 text-aero-400" />
                  {carrier ? `${carrier} watchlist · top 5` : "OCC watchlist · top 5"}
                </div>
                <div className="flex items-center gap-1 text-[11px] text-slate-500">
                  <span className="size-1.5 rounded-full bg-emerald-400" />
                  Model v1.0
                </div>
              </div>
              <div className="mt-3 space-y-2">
                {watchlist.length === 0 ? (
                  <div className="rounded-lg border border-white/5 bg-white/[0.02] p-4 text-center text-xs text-slate-500">
                    No scored flights for this tenant yet.
                  </div>
                ) : (
                  watchlist.slice(0, 5).map((f) => (
                    <Link
                      key={f.flight_id}
                      href={`/flights/${encodeURIComponent(f.flight_id)}${
                        carrier ? `?carrier=${carrier}` : ""
                      }`}
                      className="group flex items-center justify-between rounded-lg border border-white/5 bg-white/[0.03] px-3 py-2 text-sm transition hover:-translate-y-0.5 hover:border-aero-500/30 hover:bg-white/[0.07]"
                    >
                      <div className="leading-tight">
                        <div className="font-semibold text-white group-hover:text-aero-200">
                          {f.carrier} {f.flight_number}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {f.origin} → {f.destination} · {f.scheduled_departure}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold tabular-nums text-white">
                          {(f.disruption_risk * 100).toFixed(0)}%
                        </div>
                        <div
                          className={
                            f.risk_band === "High"
                              ? "text-[11px] text-rose-300"
                              : f.risk_band === "Medium"
                                ? "text-[11px] text-amber-300"
                                : "text-[11px] text-emerald-300"
                          }
                        >
                          {f.risk_band} risk
                        </div>
                      </div>
                    </Link>
                  ))
                )}
              </div>
              <div className="mt-4 flex items-center gap-2 border-t border-white/5 pt-3 text-[11px] text-slate-500">
                <Waves className="size-3.5 text-aero-400" />
                Live from the scored January-2025 BTS holdout. Click any row to
                drill in.
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function Stat({
  label,
  value,
  sublabel,
}: {
  label: string;
  value: string;
  sublabel: string;
}) {
  return (
    <div>
      <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">
        {label}
      </div>
      <div className="mt-1 text-xl font-semibold text-white">{value}</div>
      <div className="mt-0.5 text-[11px] text-slate-500">{sublabel}</div>
    </div>
  );
}
