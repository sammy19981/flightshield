"use client";

/**
 * AirborneCounter — calls /api/live/airborne and surfaces the live U.S.
 * airborne aircraft count as a Terminal-style stat block.
 */

import * as React from "react";
import { Plane, Radar } from "lucide-react";
import { LivePill } from "./live-pill";
import { cn, formatNum } from "@/lib/utils";

interface Snapshot {
  source: string;
  fetched_at: string;
  airborne_count: number;
  on_ground_count: number;
  avg_altitude_ft: number | null;
  avg_speed_kts: number | null;
  sample_callsigns: string[];
}

export function AirborneCounter({ className }: { className?: string }) {
  const [snap, setSnap] = React.useState<Snapshot | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/live/airborne", { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const data: Snapshot = await res.json();
        if (!cancelled) setSnap(data);
      } catch {
        /* ignore — keep previous snap */
      }
    }
    load();
    const id = setInterval(load, 30_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  return (
    <div
      className={cn(
        "surface relative overflow-hidden rounded-2xl border border-white/10 p-5",
        className,
      )}
    >
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-transparent to-aero-500/5" />
      <div className="relative">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
            <Radar className="size-3 text-emerald-400" />
            Airborne · CONUS
          </div>
          <LivePill source={snap?.source} fetchedAt={snap?.fetched_at} />
        </div>
        <div className="mt-4 flex items-baseline gap-2">
          <Plane className="size-5 text-emerald-400" />
          <div className="font-mono text-4xl font-semibold tabular-nums text-white">
            {snap ? formatNum(snap.airborne_count) : "—"}
          </div>
          <div className="text-xs text-slate-500">aircraft in flight, now</div>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-3 border-t border-white/5 pt-3 text-[11px]">
          <Stat
            label="On ground"
            value={snap ? formatNum(snap.on_ground_count) : "—"}
          />
          <Stat
            label="Avg altitude"
            value={
              snap?.avg_altitude_ft != null
                ? `${formatNum(snap.avg_altitude_ft)} ft`
                : "—"
            }
          />
          <Stat
            label="Avg ground spd"
            value={
              snap?.avg_speed_kts != null ? `${snap.avg_speed_kts} kts` : "—"
            }
          />
        </div>
        {snap && snap.sample_callsigns.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/5 pt-3 font-mono text-[10px] text-slate-500">
            {snap.sample_callsigns.slice(0, 6).map((c) => (
              <span
                key={c}
                className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-slate-300"
              >
                {c}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-slate-500">
        {label}
      </div>
      <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-100">
        {value}
      </div>
    </div>
  );
}
