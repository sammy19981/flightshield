import { Plane, TrendingUp, Waypoints } from "lucide-react";

import { getRoutes } from "@/lib/api";
import { formatNum, formatPct } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from "@/components/ui/card";
import { KpiCard } from "@/components/ui/kpi";
import { PageContainer } from "@/components/ui/section";
import { TenantBanner } from "@/components/layout/tenant-banner";

export default async function RoutesPage({
  searchParams,
}: {
  searchParams: { carrier?: string };
}) {
  const carrier = searchParams?.carrier;
  const data = await getRoutes(carrier);
  const { routes, airports } = data;

  const avgRouteRisk =
    routes.reduce((s, r) => s + r.avg_risk, 0) / (routes.length || 1);
  const avgAirportRisk =
    airports.reduce((s, a) => s + a.avg_risk, 0) / (airports.length || 1);
  const totalFlights = airports.reduce((s, a) => s + a.flights, 0);

  return (
    <PageContainer>
      <TenantBanner carrier={carrier} />
      <div className="mb-8 flex flex-col gap-2">
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">
          <Waypoints className="size-3" /> Routes & airports
        </span>
        <h1 className="text-3xl font-semibold tracking-tight text-white md:text-4xl">
          {carrier
            ? `Structural disruption patterns · ${carrier}`
            : "Structural disruption patterns"}
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-400">
          The same live network scored two ways: by route segment and by
          origin airport. Use these views to spot where recurring disruption
          pressure lives, beyond a single flight or day.
          {carrier ? ` Scoped to ${carrier} only.` : ""}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          label="Routes tracked"
          value={formatNum(routes.length)}
          icon={<TrendingUp className="size-4 text-aero-400" />}
          hint="Min. 10 flights each"
        />
        <KpiCard
          label="Airports tracked"
          value={formatNum(airports.length)}
          icon={<Waypoints className="size-4 text-indigo-400" />}
          hint="Min. 40 flights each"
          accent="brand"
        />
        <KpiCard
          label="Top-segment avg risk"
          value={formatPct(avgRouteRisk, 1)}
          icon={<Plane className="size-4 text-rose-400" />}
          hint={`${formatNum(totalFlights)} flights underlying`}
          accent="danger"
        />
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>High-pressure routes</CardTitle>
            <CardSubtitle>
              Ranked by average predicted disruption risk. Each bar is shaded
              by risk intensity; the width is proportional to flight volume.
            </CardSubtitle>
          </CardHeader>
          <CardContent>
            <RouteHeatmap routes={routes.slice(0, 20)} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>High-pressure origins</CardTitle>
            <CardSubtitle>
              Station-level exposure: sorted by average risk, showing how many
              High-band flights departure from each.
            </CardSubtitle>
          </CardHeader>
          <CardContent>
            <AirportHeatmap airports={airports.slice(0, 20)} />
          </CardContent>
        </Card>
      </div>

      <Card className="mt-10">
        <CardHeader>
          <CardTitle>Full route leaderboard</CardTitle>
          <CardSubtitle>
            Top 40 routes sorted by predicted disruption risk. Operational
            readers can spot recurring hotspots and flag them for structural
            mitigations (schedule buffer, gate planning).
          </CardSubtitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-hidden rounded-xl border border-white/5">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5 bg-white/[0.03]">
                  {[
                    "#",
                    "Route",
                    "Flights",
                    "High-risk",
                    "Avg disruption risk",
                    "Avg cancel risk",
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {routes.slice(0, 40).map((r, i) => (
                  <tr
                    key={r.route}
                    className="border-b border-white/5 hover:bg-white/[0.03]"
                  >
                    <td className="px-4 py-2.5 text-xs text-slate-500 tabular-nums">
                      {String(i + 1).padStart(2, "0")}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="font-semibold text-slate-100">
                        {r.route}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-300 tabular-nums">
                      {formatNum(r.flights)}
                    </td>
                    <td className="px-4 py-2.5 text-rose-300 tabular-nums">
                      {formatNum(r.high_count)}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/5">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-400"
                            style={{
                              width: `${Math.min(100, r.avg_risk * 200)}%`,
                            }}
                          />
                        </div>
                        <span className="tabular-nums font-semibold text-slate-100">
                          {formatPct(r.avg_risk, 1)}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-slate-400 tabular-nums">
                      {r.avg_cancellation_risk != null
                        ? formatPct(r.avg_cancellation_risk, 1)
                        : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  );
}

function tone(risk: number) {
  // 0 (emerald) → 0.2 (amber) → 0.5 (rose)
  if (risk >= 0.35) return "bg-rose-500";
  if (risk >= 0.22) return "bg-amber-500";
  if (risk >= 0.12) return "bg-aero-500";
  return "bg-emerald-500";
}

function RouteHeatmap({
  routes,
}: {
  routes: { route: string; flights: number; avg_risk: number; high_count: number }[];
}) {
  const maxRisk = Math.max(...routes.map((r) => r.avg_risk), 0.4);
  return (
    <div className="space-y-2">
      {routes.map((r) => (
        <div
          key={r.route}
          className="flex items-center gap-3 rounded-lg border border-white/5 bg-white/[0.03] px-3 py-2 transition hover:bg-white/[0.06]"
        >
          <div className="w-24 font-semibold text-slate-100 tabular-nums">
            {r.route}
          </div>
          <div className="flex-1">
            <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
              <div
                className={`h-full rounded-full ${tone(r.avg_risk)}`}
                style={{ width: `${Math.min(100, (r.avg_risk / maxRisk) * 100)}%` }}
              />
            </div>
          </div>
          <div className="w-14 text-right text-xs tabular-nums text-slate-300">
            {formatPct(r.avg_risk, 1)}
          </div>
          <div className="w-12 text-right text-[11px] tabular-nums text-slate-500">
            {r.flights}✈
          </div>
        </div>
      ))}
    </div>
  );
}

function AirportHeatmap({
  airports,
}: {
  airports: {
    code: string;
    flights: number;
    avg_risk: number;
    avg_cancellation_risk: number;
    high_count: number;
  }[];
}) {
  const maxRisk = Math.max(...airports.map((a) => a.avg_risk), 0.4);
  return (
    <div className="space-y-2">
      {airports.map((a) => (
        <div
          key={a.code}
          className="flex items-center gap-3 rounded-lg border border-white/5 bg-white/[0.03] px-3 py-2 transition hover:bg-white/[0.06]"
        >
          <div className="w-14 font-semibold text-slate-100">{a.code}</div>
          <div className="flex-1">
            <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
              <div
                className={`h-full rounded-full ${tone(a.avg_risk)}`}
                style={{ width: `${Math.min(100, (a.avg_risk / maxRisk) * 100)}%` }}
              />
            </div>
          </div>
          <div className="w-14 text-right text-xs tabular-nums text-slate-300">
            {formatPct(a.avg_risk, 1)}
          </div>
          <div className="w-14 text-right text-[11px] tabular-nums text-slate-500">
            {a.high_count}H
          </div>
          <div className="w-14 text-right text-[11px] tabular-nums text-slate-500">
            {a.flights}✈
          </div>
        </div>
      ))}
    </div>
  );
}
