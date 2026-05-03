"use client";

/**
 * LiveStatusBar.
 *
 * Slim strip directly below the top nav, on every page. Reinforces that
 * the entire product is a continuously refreshed live system, not just
 * the Terminal page. Polls the live overview every 30 seconds and ticks
 * the "updated x ago" label every second.
 *
 * The status pill flips between two honest states:
 *   - LIVE (green)   : OpenSky is responding, the pool is fresh
 *   - CACHED (amber) : OpenSky is rate-limited or down; the synthetic
 *                      fallback pool is serving the dashboards
 *
 * Hidden on /terminal because that page already runs its own (denser)
 * Ticker bar.
 */

import * as React from "react";
import { usePathname } from "next/navigation";
import { Activity, Plane, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

interface OverviewSnap {
  total_flights: number;
  band_counts: { High: number; Medium: number; Low: number };
  high_share: number;
  cancel_watchlist: number;
  source?: "opensky" | "fallback";
  fetched_at?: string;
}

function relTime(iso: Date): string {
  const diff = Math.max(0, Date.now() - iso.getTime());
  if (diff < 5_000) return "just now";
  if (diff < 60_000) return `${Math.round(diff / 1_000)}s ago`;
  if (diff < 3_600_000) return `${Math.round(diff / 60_000)}m ago`;
  return `${Math.round(diff / 3_600_000)}h ago`;
}

export function LiveStatusBar() {
  const pathname = usePathname();
  const [snap, setSnap] = React.useState<OverviewSnap | null>(null);
  const [refreshedAt, setRefreshedAt] = React.useState<Date | null>(null);
  const [, force] = React.useReducer((x: number) => x + 1, 0);

  const hidden = pathname?.startsWith("/terminal") ?? false;

  React.useEffect(() => {
    if (hidden) return;
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/live/overview", { cache: "no-store" });
        if (!res.ok) return;
        const data: OverviewSnap = await res.json();
        if (!cancelled) {
          setSnap(data);
          setRefreshedAt(new Date());
        }
      } catch {
        /* keep last snap */
      }
    }
    load();
    const id = setInterval(load, 30_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [hidden]);

  React.useEffect(() => {
    if (hidden) return;
    const id = setInterval(force, 1_000);
    return () => clearInterval(id);
  }, [hidden]);

  if (hidden) return null;

  const handleRefresh = () => {
    if (typeof window !== "undefined") window.location.reload();
  };

  const isLive = snap?.source === "opensky";
  const sourceLabel = isLive ? "Live · OpenSky" : "Cached · synthetic pool";

  return (
    <div className="border-b border-white/5 bg-slate-950/60 backdrop-blur">
      <div className="mx-auto flex h-8 max-w-[1440px] items-center gap-3 px-6 font-mono text-[11px] text-slate-400">
        <span
          className={cn(
            "inline-flex items-center gap-1.5",
            isLive ? "text-emerald-300" : "text-amber-300",
          )}
        >
          <span className="relative flex size-2">
            {isLive && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            )}
            <span
              className={cn(
                "relative inline-flex size-2 rounded-full",
                isLive ? "bg-emerald-400" : "bg-amber-400",
              )}
            />
          </span>
          <span className="font-semibold uppercase tracking-[0.16em]">
            {isLive ? "Live" : "Cached"}
          </span>
        </span>
        <span className="text-slate-700">·</span>
        <span className="hidden sm:inline">{sourceLabel}</span>
        <span className="hidden text-slate-700 sm:inline">·</span>
        <span className="inline-flex items-center gap-1">
          <Plane className="size-3 text-slate-500" />
          <span className="font-semibold text-slate-200 tabular-nums">
            {snap ? snap.total_flights.toLocaleString() : "..."}
          </span>{" "}
          scored
        </span>
        <span className="hidden text-slate-700 md:inline">·</span>
        <span className="hidden md:inline">
          <span
            className={cn(
              "font-semibold tabular-nums",
              snap && snap.band_counts.High > 0
                ? "text-rose-300"
                : "text-slate-500",
            )}
          >
            {snap ? snap.band_counts.High.toLocaleString() : "..."}
          </span>{" "}
          High
        </span>

        <span className="ml-auto flex items-center gap-3">
          <span className="hidden items-center gap-1.5 text-slate-500 md:inline-flex">
            <Activity className="size-3" />
            updated {refreshedAt ? relTime(refreshedAt) : "..."} · auto 30s
          </span>
          <button
            type="button"
            onClick={handleRefresh}
            aria-label="Refresh live data"
            className="inline-flex size-6 items-center justify-center rounded-md border border-white/5 bg-white/5 text-slate-400 transition hover:border-white/10 hover:bg-white/10 hover:text-slate-100"
          >
            <RefreshCw className="size-3" />
          </button>
        </span>
      </div>
    </div>
  );
}
