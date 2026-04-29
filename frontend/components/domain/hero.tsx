"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowUpRight, Building2, PlaneTakeoff, ShieldCheck, Waves } from "lucide-react";
import { Button } from "@/components/ui/button";
import { carrierName } from "@/lib/utils";

interface HeroProps {
  highFlights: number;
  totalFlights: number;
  highShare: number;
  avgRisk: number;
  carrier?: string;
}

export function Hero({
  highFlights,
  totalFlights,
  highShare,
  avgRisk,
  carrier,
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
            <Link href={carrier ? `/model?carrier=${carrier}` : "/model"}>
              <Button size="lg" variant="outline">
                Review the model card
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
              sublabel={carrier ? `${carrier}'${networkBase}` : "Across the AeroVista network slice"}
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
                  {carrier ? `${carrier} watchlist · today` : "OCC watchlist · today"}
                </div>
                <div className="flex items-center gap-1 text-[11px] text-slate-500">
                  <span className="size-1.5 rounded-full bg-emerald-400" />
                  Model v1.0
                </div>
              </div>
              <div className="mt-3 space-y-2">
                {illustrativeWatchlist(carrier).map((f) => (
                  <div
                    key={f.n}
                    className="flex items-center justify-between rounded-lg border border-white/5 bg-white/[0.03] px-3 py-2 text-sm transition hover:bg-white/[0.07]"
                  >
                    <div>
                      <div className="font-semibold text-white">{f.n}</div>
                      <div className="text-[11px] text-slate-500">
                        {f.from} → {f.to}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-white">
                        {(f.risk * 100).toFixed(0)}%
                      </div>
                      <div
                        className={
                          f.band === "High"
                            ? "text-[11px] text-rose-300"
                            : "text-[11px] text-amber-300"
                        }
                      >
                        {f.band} risk
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-2 border-t border-white/5 pt-3 text-[11px] text-slate-500">
                <Waves className="size-3.5 text-aero-400" />
                Illustrative queue — bound to real model output in the live app.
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

function illustrativeWatchlist(carrier?: string) {
  // The mini watchlist in the hero is illustrative; we localise it to the
  // selected tenant so a demo to a specific carrier feels natural.
  if (!carrier) {
    return [
      { n: "AA 1423", from: "DFW", to: "EWR", risk: 0.89, band: "High" },
      { n: "UA 812", from: "ORD", to: "SFO", risk: 0.74, band: "High" },
      { n: "DL 1910", from: "ATL", to: "BOS", risk: 0.62, band: "High" },
      { n: "WN 321", from: "MDW", to: "DEN", risk: 0.46, band: "High" },
      { n: "B6 204", from: "JFK", to: "LAS", risk: 0.32, band: "Medium" },
    ];
  }
  const hubs: Record<string, string[]> = {
    AA: ["DFW", "CLT", "PHX", "MIA", "ORD"],
    DL: ["ATL", "DTW", "MSP", "SLC", "LAX"],
    UA: ["ORD", "IAH", "EWR", "DEN", "SFO"],
    WN: ["MDW", "DEN", "LAS", "BWI", "PHX"],
    AS: ["SEA", "LAX", "ANC", "PDX", "SAN"],
    B6: ["JFK", "BOS", "FLL", "MCO", "SJU"],
    NK: ["FLL", "DTW", "LAS", "MCO", "ORD"],
    F9: ["DEN", "MCO", "ATL", "LAS", "PHX"],
    HA: ["HNL", "OGG", "KOA", "LIH", "LAX"],
    G4: ["LAS", "SFB", "PIE", "MEM", "CVG"],
  };
  const stations = hubs[carrier] ?? ["DFW", "ORD", "ATL", "LAX", "JFK"];
  const pairs = [
    [stations[0], stations[2], 0.87],
    [stations[1], stations[3], 0.71],
    [stations[0], stations[4], 0.58],
    [stations[2], stations[4], 0.44],
    [stations[1], stations[2], 0.29],
  ] as [string, string, number][];
  return pairs.map(([from, to, risk], i) => ({
    n: `${carrier} ${1100 + i * 137}`,
    from,
    to,
    risk,
    band: risk >= 0.45 ? "High" : risk >= 0.2 ? "Medium" : "Low",
  }));
}
