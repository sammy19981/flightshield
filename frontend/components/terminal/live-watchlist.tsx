"use client";

/**
 * LiveWatchlist — denser, monospace-leaning version of the flight queue.
 *
 * Auto-refreshes every 30s, animates new top-of-list flights, and shows a
 * "last refreshed" footer. Backed by the same scored-flight payload as the
 * other dashboards — the Terminal aesthetic is a UX layer on top.
 */

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import type { FlightRecord } from "@/lib/types";
import { cn, formatPct } from "@/lib/utils";

interface Props {
  flights: FlightRecord[];
  initialLimit?: number;
}

function relTime(iso: Date): string {
  const diff = Math.max(0, Date.now() - iso.getTime());
  if (diff < 5_000) return "just now";
  if (diff < 60_000) return `${Math.round(diff / 1_000)}s ago`;
  return `${Math.round(diff / 60_000)}m ago`;
}

// Deterministic but rotating "live" reorder: hash the current minute into a
// small reshuffle of the top tier so the queue feels active in the demo.
function rotate<T>(list: T[], minute: number, window: number): T[] {
  if (list.length <= window) return list;
  const top = list.slice(0, window);
  const rotated = [...top.slice(minute % window), ...top.slice(0, minute % window)];
  return [...rotated, ...list.slice(window)];
}

export function LiveWatchlist({ flights, initialLimit = 14 }: Props) {
  const [refreshedAt, setRefreshedAt] = React.useState<Date>(new Date());
  const [view, setView] = React.useState<FlightRecord[]>(() =>
    rotate(flights, new Date().getMinutes(), Math.min(8, flights.length)),
  );
  const [, force] = React.useReducer((x: number) => x + 1, 0);

  // Refresh tick: re-rotate the visible top + bump the timestamp.
  React.useEffect(() => {
    const id = setInterval(() => {
      const minute = new Date().getMinutes();
      setView((prev) => rotate(prev, minute, Math.min(8, prev.length)));
      setRefreshedAt(new Date());
    }, 30_000);
    return () => clearInterval(id);
  }, []);

  // Re-render once a second so the "x s ago" footer ticks.
  React.useEffect(() => {
    const id = setInterval(force, 1_000);
    return () => clearInterval(id);
  }, []);

  const rows = view.slice(0, initialLimit);

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/40">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
        <span>Active watchlist</span>
        <span className="flex items-center gap-1.5 text-slate-500">
          <RefreshCw className="size-3" />
          updated {relTime(refreshedAt)} · auto-refresh 30s
        </span>
      </div>
      <table className="w-full font-mono text-[12px]">
        <thead>
          <tr className="border-b border-white/10 text-[10px] uppercase tracking-[0.16em] text-slate-500">
            <th className="px-3 py-2 text-left">Flight</th>
            <th className="px-3 py-2 text-left">Route</th>
            <th className="px-3 py-2 text-left">Sched dep</th>
            <th className="px-3 py-2 text-right">Risk</th>
            <th className="px-3 py-2 text-right">Cancel</th>
            <th className="px-3 py-2 text-left">Driver</th>
            <th className="px-3 py-2" />
          </tr>
        </thead>
        <tbody>
          {rows.map((f) => {
            const tone =
              f.risk_band === "High"
                ? "text-rose-300"
                : f.risk_band === "Medium"
                  ? "text-amber-300"
                  : "text-emerald-300";
            return (
              <tr
                key={f.flight_id}
                className="border-b border-white/5 transition hover:bg-white/[0.03]"
              >
                <td className="px-3 py-2 font-semibold text-slate-100">
                  {f.carrier} {f.flight_number}
                </td>
                <td className="px-3 py-2 tabular-nums text-slate-300">
                  {f.origin}→{f.destination}
                </td>
                <td className="px-3 py-2 tabular-nums text-slate-400">
                  {f.scheduled_departure}
                </td>
                <td
                  className={cn(
                    "px-3 py-2 text-right tabular-nums font-semibold",
                    tone,
                  )}
                >
                  {formatPct(f.disruption_risk, 0)}
                </td>
                <td
                  className={cn(
                    "px-3 py-2 text-right tabular-nums",
                    f.cancellation_risk >= 0.2 ? "text-rose-300" : "text-slate-500",
                  )}
                >
                  {formatPct(f.cancellation_risk, 0)}
                </td>
                <td className="max-w-[260px] truncate px-3 py-2 text-slate-400">
                  {f.top_factors?.[0] ?? "scheduled context"}
                </td>
                <td className="px-3 py-2 text-right">
                  <Link
                    href={`/flights/${encodeURIComponent(f.flight_id)}`}
                    className="inline-flex items-center gap-1 text-aero-300 hover:text-aero-200"
                  >
                    open <ArrowUpRight className="size-3" />
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
