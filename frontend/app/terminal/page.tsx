import {
  AlertOctagon,
  Cpu,
  Gauge,
  Plane,
  Radio,
  Signal,
  Waypoints,
} from "lucide-react";

import { getFlights, getNetwork, getOverview } from "@/lib/api";
import { formatNum, formatPct } from "@/lib/utils";
import { LiveTicker } from "@/components/terminal/live-ticker";
import { LiveWatchlist } from "@/components/terminal/live-watchlist";
import { AirborneCounter } from "@/components/terminal/airborne-counter";

/**
 * /terminal, the live, continuously-refreshed FlightShield surface.
 *
 * Differences from the day-one dashboard:
 *  - Mono-leaning typography, denser spacing, scrolling ticker bar.
 *  - Real OpenSky live airborne-aircraft count (Next.js Route Handler proxy).
 *  - Auto-rotating watchlist that refreshes every 30s.
 *  - Frames the experience as an ops command surface, not a daily report.
 */

export const dynamic = "force-dynamic";

export default async function TerminalPage({
  searchParams,
}: {
  searchParams: { carrier?: string };
}) {
  const carrier = searchParams?.carrier;
  const [overview, network, flights] = await Promise.all([
    getOverview(carrier),
    getNetwork(carrier),
    getFlights(carrier),
  ]);

  const top = flights.items
    .filter((f) => f.risk_band !== "Low")
    .sort((a, b) => b.disruption_risk - a.disruption_risk);

  return (
    <div className="bg-slate-950">
      <LiveTicker />

      <div className="mx-auto w-full max-w-[1440px] px-6 py-6">
        {/* ============== Header strip ============== */}
        <header className="mb-6 flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-300">
              <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />
              FlightShield Terminal · live
            </span>
            {carrier && (
              <span className="inline-flex items-center gap-2 rounded-full border border-aero-500/30 bg-aero-500/10 px-2.5 py-1 text-aero-300">
                <Signal className="size-3" /> Tenant · {carrier}
              </span>
            )}
            <span className="font-mono text-[10px] text-slate-500">
              v1.0 · model recall-tuned · OpenSky CONUS
            </span>
          </div>
          <h1 className="text-balance font-mono text-3xl font-semibold tracking-tight text-white md:text-4xl">
            Continuous ops awareness, pre-push, in-flight, on the ground.
          </h1>
          <p className="max-w-3xl text-sm text-slate-400">
            FlightShield Terminal blends our pre-departure disruption scores
            with the live U.S. airborne picture from OpenSky. The watchlist
            below auto-refreshes; the ticker streams material state changes;
            the airborne counter is the live ground-truth for "how busy is the
            sky right now."
          </p>
        </header>

        {/* ============== Live KPI strip ============== */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <AirborneCounter />

          <KpiBlock
            label="High-risk in queue"
            value={formatNum(network.band_counts.High)}
            sub={`${formatPct(overview.high_share)} of network`}
            icon={<AlertOctagon className="size-4 text-rose-400" />}
            tone="rose"
          />
          <KpiBlock
            label="Cancellation watch"
            value={formatNum(overview.cancel_watchlist)}
            sub="cancel risk ≥ 20%"
            icon={<Plane className="size-4 text-aero-400" />}
            tone="aero"
          />
          <KpiBlock
            label="Avg disruption"
            value={formatPct(overview.avg_disruption_risk, 1)}
            sub={`${formatNum(overview.total_flights)} scored flights`}
            icon={<Gauge className="size-4 text-indigo-400" />}
            tone="indigo"
          />
        </div>

        {/* ============== Watchlist ============== */}
        <div className="mt-8">
          <SectionLabel
            icon={<Radio className="size-3 text-aero-400" />}
            label="Top of queue"
            sub="auto-rotated · 30s refresh · click any row to drill in"
          />
          <LiveWatchlist flights={top} initialLimit={14} />
        </div>

        {/* ============== Pressure points ============== */}
        <div className="mt-8 grid grid-cols-1 gap-3 lg:grid-cols-2">
          <PressurePanel
            title="Hot routes"
            icon={<Waypoints className="size-3 text-amber-400" />}
            rows={network.top_routes.slice(0, 8).map((r) => ({
              left: r.route,
              mid: `${r.flights} flt · ${r.high_count} High`,
              right: formatPct(r.avg_risk, 1),
            }))}
          />
          <PressurePanel
            title="Hot stations"
            icon={<Cpu className="size-3 text-aero-400" />}
            rows={network.top_airports.slice(0, 8).map((a) => ({
              left: a.code,
              mid: `${formatNum(a.flights)} flt · cancel ${formatPct(
                a.avg_cancellation_risk,
                1,
              )}`,
              right: formatPct(a.avg_risk, 1),
            }))}
          />
        </div>

        {/* ============== Footer caveat ============== */}
        <div className="mt-8 rounded-xl border border-white/10 bg-slate-950/60 p-4 text-[11px] text-slate-500">
          <span className="font-mono uppercase tracking-[0.14em] text-slate-400">
            Data sources:
          </span>{" "}
          OpenSky Network public API. Live airborne state from{" "}
          <span className="font-mono">/states/all</span>; pre-push watchlist
          built from <span className="font-mono">/flights/departure</span>{" "}
          across 12 major US hubs over a rolling 4 hour window. Each flight is
          scored client-side using the model parameters trained offline on the
          BTS On-Time Marketing dataset (January 2025). Decision support, not
          autopilot. Every recommendation is human-reviewed.
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Local presentational helpers
// ---------------------------------------------------------------------------

function KpiBlock({
  label,
  value,
  sub,
  icon,
  tone,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  tone: "rose" | "aero" | "indigo";
}) {
  const toneCls =
    tone === "rose"
      ? "from-rose-500/10"
      : tone === "aero"
        ? "from-aero-500/10"
        : "from-indigo-500/10";
  return (
    <div className="surface relative overflow-hidden rounded-2xl border border-white/10 p-5">
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${toneCls} via-transparent to-transparent`}
      />
      <div className="relative">
        <div className="flex items-center justify-between">
          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
            {label}
          </div>
          {icon}
        </div>
        <div className="mt-3 font-mono text-3xl font-semibold tabular-nums text-white">
          {value}
        </div>
        <div className="mt-1 text-[11px] text-slate-500">{sub}</div>
      </div>
    </div>
  );
}

function SectionLabel({
  icon,
  label,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  sub: string;
}) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
        {icon}
        {label}
      </div>
      <div className="text-[10px] font-mono text-slate-500">{sub}</div>
    </div>
  );
}

function PressurePanel({
  title,
  icon,
  rows,
}: {
  title: string;
  icon: React.ReactNode;
  rows: { left: string; mid: string; right: string }[];
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/40">
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
        {icon}
        {title}
      </div>
      <table className="w-full font-mono text-[12px]">
        <tbody>
          {rows.map((r, i) => (
            <tr
              key={i}
              className="border-b border-white/5 transition hover:bg-white/[0.03]"
            >
              <td className="px-4 py-2 font-semibold text-slate-100">{r.left}</td>
              <td className="px-4 py-2 text-slate-500">{r.mid}</td>
              <td className="px-4 py-2 text-right tabular-nums font-semibold text-rose-300">
                {r.right}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
