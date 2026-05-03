import {
  AlertOctagon,
  ArrowUpRight,
  Clock,
  Gauge,
  Plane,
  Radar,
  Waypoints,
} from "lucide-react";
import Link from "next/link";

import { getNetwork, getOverview } from "@/lib/api";
import { formatNum, formatPct, carrierName } from "@/lib/utils";
import { KpiCard } from "@/components/ui/kpi";
import { SectionHeader, PageContainer } from "@/components/ui/section";
import { TenantBanner } from "@/components/layout/tenant-banner";
import { Reveal } from "@/components/ui/reveal";
import {
  Card,
  CardContent,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from "@/components/ui/card";
import { RiskDistribution } from "@/components/charts/risk-distribution";
import { HourlyProfile } from "@/components/charts/hourly-profile";
import { CarrierChart } from "@/components/charts/carrier-chart";
import { BandSummary } from "@/components/domain/band-summary";
import { RankedList } from "@/components/domain/ranked-list";

export default async function NetworkPage({
  searchParams,
}: {
  searchParams: { carrier?: string };
}) {
  const carrier = searchParams?.carrier;
  const [net, overview] = await Promise.all([
    getNetwork(carrier),
    getOverview(carrier),
  ]);

  return (
    <PageContainer>
      <TenantBanner carrier={carrier} />
      <div className="mb-8 flex flex-col gap-2">
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">
          <Radar className="size-3" /> Network risk dashboard
        </span>
        <h1 className="text-3xl font-semibold tracking-tight text-white md:text-4xl">
          {carrier
            ? `Where disruption pressure is building in ${carrier}'s network`
            : "Where disruption pressure is building in the network"}
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-400">
          One page, three lenses: band exposure, where it clusters (airports,
          routes, carriers), and when it spikes (time-of-day).
          {carrier
            ? ` Scoped to ${carrier} operations only.`
            : ""}{" "}
          Numbers below are FlightShield predictions on the holdout — not
          realised outcomes.
        </p>
      </div>

      <Reveal className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Flights scored"
          value={formatNum(overview.total_flights)}
          icon={<Plane className="size-4" />}
          hint={`${overview.carriers_covered} carriers · ${overview.airports_covered} airports`}
        />
        <KpiCard
          label="High-risk flights"
          value={formatNum(net.band_counts.High)}
          delta={`${formatPct(overview.high_share)} of network`}
          icon={<AlertOctagon className="size-4 text-rose-400" />}
          accent="danger"
        />
        <KpiCard
          label="High-risk airports"
          value={String(net.top_airports.length)}
          icon={<Waypoints className="size-4 text-aero-400" />}
          hint="Volume floor 40+ flights applied"
          accent="brand"
        />
        <KpiCard
          label="Avg disruption risk"
          value={formatPct(overview.avg_disruption_risk, 1)}
          icon={<Gauge className="size-4 text-indigo-400" />}
          hint="Mean of model probabilities"
        />
      </Reveal>

      <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Predicted disruption distribution</CardTitle>
            <CardSubtitle>
              Shape of the probability distribution across the scored flight
              sample. The thicker right tail is where proactive ops live.
            </CardSubtitle>
          </CardHeader>
          <CardContent>
            <RiskDistribution data={net.risk_distribution} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Risk band composition</CardTitle>
            <CardSubtitle>
              Current thresholds: High ≥ 45%, Medium 20–45%, Low {"<"} 20%.
            </CardSubtitle>
          </CardHeader>
          <CardContent>
            <BandSummary
              counts={net.band_counts}
              total={
                net.band_counts.High + net.band_counts.Medium + net.band_counts.Low
              }
            />
            <div className="mt-6 rounded-xl border border-white/5 bg-white/[0.03] p-4 text-sm text-slate-300">
              <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-aero-300">
                <Clock className="size-3.5" /> Tuning note
              </div>
              Thresholds are set so the High band is rare enough that a
              controller can review every flagged flight during a shift. We
              tune for recall — missed disruptions are the expensive outcome.
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Highest-risk origin airports</CardTitle>
            <CardSubtitle>
              Top 10 origins ranked by average disruption probability (min. 40
              flights).
            </CardSubtitle>
          </CardHeader>
          <CardContent>
            <RankedList
              maxBarScale={0.45}
              rows={net.top_airports.slice(0, 10).map((a) => ({
                label: a.code,
                sublabel: `${formatNum(a.flights)} flights · ${a.high_count} High-risk`,
                value: a.avg_risk,
                right: (
                  <div className="flex flex-col items-end">
                    <span className="text-sm font-semibold text-white">
                      {formatPct(a.avg_risk, 1)}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Cancel: {formatPct(a.avg_cancellation_risk, 1)}
                    </span>
                  </div>
                ),
              }))}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Highest-risk routes</CardTitle>
            <CardSubtitle>
              Routes flying ≥ 10 times in the sample, sorted by predicted
              disruption risk.
            </CardSubtitle>
          </CardHeader>
          <CardContent>
            <RankedList
              maxBarScale={0.5}
              rows={net.top_routes.slice(0, 10).map((r) => ({
                label: r.route,
                sublabel: `${formatNum(r.flights)} flights · ${r.high_count} High-risk`,
                value: r.avg_risk,
                right: (
                  <span className="text-sm font-semibold text-white">
                    {formatPct(r.avg_risk, 1)}
                  </span>
                ),
              }))}
            />
          </CardContent>
        </Card>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {net.carriers.length > 1 ? (
          <Card>
            <CardHeader>
              <CardTitle>Carrier risk posture</CardTitle>
              <CardSubtitle>
                Average predicted disruption risk by marketing carrier.
              </CardSubtitle>
            </CardHeader>
            <CardContent>
              <CarrierChart data={net.carriers} />
              <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-400">
                {net.carriers.slice(0, 6).map((c) => (
                  <div
                    key={c.carrier}
                    className="flex items-center justify-between rounded-lg border border-white/5 bg-white/[0.03] px-3 py-1.5"
                  >
                    <span className="font-semibold text-slate-200">
                      {c.carrier}
                    </span>
                    <span className="text-slate-500">
                      {carrierName(c.carrier)}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>{carrier ?? net.carriers[0]?.carrier} posture</CardTitle>
              <CardSubtitle>
                {carrier
                  ? `Single-tenant view — switch to "All carriers" in the nav for the cross-carrier comparison.`
                  : "Carrier breakdown not available for the current scope."}
              </CardSubtitle>
            </CardHeader>
            <CardContent>
              {net.carriers.length === 1 && (
                <div className="grid grid-cols-3 gap-3 text-sm">
                  <SingleStat
                    label="Flights"
                    value={formatNum(net.carriers[0].flights)}
                  />
                  <SingleStat
                    label="Avg risk"
                    value={formatPct(net.carriers[0].avg_risk, 1)}
                  />
                  <SingleStat
                    label="High share"
                    value={formatPct(net.carriers[0].high_share, 1)}
                  />
                </div>
              )}
              <div className="mt-5 rounded-xl border border-white/5 bg-white/[0.03] p-4 text-xs text-slate-400">
                <span className="font-semibold text-slate-200">
                  {carrierName(carrier ?? net.carriers[0]?.carrier ?? "")}
                </span>{" "}
                — when scoped to a single tenant, the Risk distribution and
                Hourly profile cards above are the most informative views.
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Time-of-day disruption profile</CardTitle>
            <CardSubtitle>
              Scheduled volume vs. average predicted disruption risk by
              departure hour.
            </CardSubtitle>
          </CardHeader>
          <CardContent>
            <HourlyProfile data={net.hourly_profile} />
          </CardContent>
        </Card>
      </div>

      <div className="mt-10">
        <Link
          href={carrier ? `/flights?carrier=${carrier}` : "/flights"}
          className="group flex flex-col gap-3 rounded-2xl border border-white/10 bg-gradient-to-br from-indigo-500/10 via-transparent to-aero-500/10 p-6 transition hover:border-aero-400/30 md:flex-row md:items-center md:justify-between"
        >
          <div>
            <div className="text-xs font-medium uppercase tracking-[0.18em] text-aero-300">
              Next: Flight monitor
            </div>
            <div className="mt-2 text-lg font-semibold text-white">
              Review the OCC watchlist — individual flights sorted by risk
            </div>
          </div>
          <ArrowUpRight className="size-5 text-slate-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
        </Link>
      </div>
    </PageContainer>
  );
}

function SingleStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/5 bg-white/[0.03] p-4">
      <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">
        {label}
      </div>
      <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-white">
        {value}
      </div>
    </div>
  );
}
