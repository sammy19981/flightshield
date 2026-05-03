import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  BadgeCheck,
  Clock,
  DollarSign,
  LineChart,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from "lucide-react";

import { getFlights, getOverview } from "@/lib/api";
import { formatNum, formatPct } from "@/lib/utils";
import { KpiCard } from "@/components/ui/kpi";
import { SectionHeader, PageContainer } from "@/components/ui/section";
import { Card, CardContent, CardHeader, CardTitle, CardSubtitle } from "@/components/ui/card";
import { Hero } from "@/components/domain/hero";
import { Badge } from "@/components/ui/badge";
import { TenantBanner } from "@/components/layout/tenant-banner";
import { Reveal } from "@/components/ui/reveal";

export default async function HomePage({
  searchParams,
}: {
  searchParams: { carrier?: string };
}) {
  const carrier = searchParams?.carrier;
  const [overview, flightsPayload] = await Promise.all([
    getOverview(carrier),
    getFlights(carrier),
  ]);
  // Top 5 highest-risk flights for the hero, real data, not placeholders.
  const watchlist = [...flightsPayload.items]
    .sort((a, b) => b.disruption_risk - a.disruption_risk)
    .slice(0, 5);
  return (
    <>
      <Hero
        highFlights={overview.band_counts.High}
        totalFlights={overview.total_flights}
        highShare={overview.high_share}
        avgRisk={overview.avg_disruption_risk}
        carrier={carrier}
        watchlist={watchlist}
      />

      <PageContainer>
        <TenantBanner carrier={carrier} />
        <SectionHeader
          eyebrow="At a glance"
          title={
            carrier
              ? `Where the ${carrier} network stands right now`
              : "Where the network stands right now"
          }
          description={
            carrier
              ? `Scoped to ${carrier} operations. January 2025 holdout, surfaced by FlightShield v1.0.`
              : "Pre-scored holdout of January 2025 operations across the AeroVista multi-carrier view, surfaced by FlightShield v1.0."
          }
        />
        <Reveal className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            label="Flights covered"
            value={formatNum(overview.total_flights)}
            icon={<LineChart className="size-4" />}
            hint={`${overview.carriers_covered} carriers · ${overview.airports_covered} airports`}
            accent="brand"
          />
          <KpiCard
            label="High-risk flights"
            value={formatNum(overview.band_counts.High)}
            delta={`${formatPct(overview.high_share)} of network`}
            icon={<AlertTriangle className="size-4 text-rose-400" />}
            hint="Ranked for proactive ops action"
            accent="danger"
          />
          <KpiCard
            label="Elevated watchlist"
            value={formatNum(overview.band_counts.Medium)}
            delta={`${formatPct(overview.medium_share)} of network`}
            icon={<Clock className="size-4 text-amber-400" />}
            hint="Keep on active monitoring queue"
            accent="warning"
          />
          <KpiCard
            label="Cancellation watch"
            value={formatNum(overview.cancel_watchlist)}
            delta="Cancel risk ≥ 20%"
            icon={<ShieldCheck className="size-4 text-aero-400" />}
            hint="Cross-checked by cancellation sub-model"
            accent="brand"
          />
        </Reveal>

        <div className="mt-16">
          <SectionHeader
            eyebrow="Business logic"
            title="Why we built FlightShield"
            description="Irregular operations are the single largest driver of passenger NPS loss at hub carriers. The cheapest minute to spend on a disruption is the minute before the aircraft pushes back."
          />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              {
                icon: <Target className="size-5 text-aero-400" />,
                title: "One-sentence business problem",
                body:
                  "AeroVista Ops controllers and station managers learn about disruption too late to shape the recovery, we need a pre-push prediction that routes attention proactively.",
              },
              {
                icon: <Users className="size-5 text-indigo-400" />,
                title: "Internal users",
                body:
                  "OCC coordinators run the queue. Station managers stage gates and ground ops. CX leads arm proactive passenger comms and rebooking pools.",
              },
              {
                icon: <Sparkles className="size-5 text-emerald-400" />,
                title: "Why AI over spreadsheets",
                body:
                  "Rule-based filters can flag known hot-spots, but the interaction between carrier, airport, route, time-of-day, and season only emerges with a model. FlightShield blends learned patterns with transparent historical rates.",
              },
            ].map((b, i) => (
              <Reveal key={i} delay={i * 0.06} className="h-full">
                <Card className="h-full">
                  <CardHeader>
                    <div className="flex size-10 items-center justify-center rounded-lg border border-white/5 bg-white/5">
                      {b.icon}
                    </div>
                    <CardTitle className="mt-3 normal-case tracking-normal text-base font-semibold text-slate-100">
                      {b.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-slate-400">
                      {b.body}
                    </p>
                  </CardContent>
                </Card>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal className="mt-16 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Primary business KPI</CardTitle>
              <CardSubtitle>
                Share of disrupted flights identified pre-push (recall on the High band),
                tracked against the operational cost of false alarms.
              </CardSubtitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-sm text-slate-300">
                <li className="flex items-start gap-3">
                  <BadgeCheck className="mt-0.5 size-4 shrink-0 text-emerald-400" aria-hidden />
                  <span>
                    <strong className="text-slate-100">Recall at the High band</strong>,
                    how many real disruptions we surface before departure.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <BadgeCheck className="mt-0.5 size-4 shrink-0 text-emerald-400" aria-hidden />
                  <span>
                    <strong className="text-slate-100">Minutes to first mitigation</strong>,
                    time between alert and controller acknowledgement.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <BadgeCheck className="mt-0.5 size-4 shrink-0 text-emerald-400" aria-hidden />
                  <span>
                    <strong className="text-slate-100">Proactive passenger comms rate</strong>,
                    percentage of flagged flights where passengers are notified before the
                    incident manifests.
                  </span>
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Cost framing</CardTitle>
              <CardSubtitle>
                Explicit costs behind every false positive and false negative.
                This framing drives the threshold we ship.
              </CardSubtitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-4">
                  <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-rose-300">
                    <DollarSign className="size-3.5" />
                    False negative
                  </div>
                  <p className="mt-2 text-sm text-slate-200">
                    A disruption we failed to flag. Cost: downstream misconnects,
                    overnight accommodations, Dept. of Transportation complaints,
                    and NPS loss. Dominant in the consolidated cost curve.
                  </p>
                </div>
                <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
                  <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-amber-300">
                    <DollarSign className="size-3.5" />
                    False positive
                  </div>
                  <p className="mt-2 text-sm text-slate-200">
                    A flagged flight that operates normally. Cost: a few minutes of
                    coordinator attention, pre-staged comms that aren't sent.
                    Lower, but accumulates if the model cries wolf.
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm text-slate-400">
                Because a miss is materially more expensive than a false alarm, we
                tune the High band toward recall, explicit in the{" "}
                <Link href="/model" className="text-aero-300 underline underline-offset-4">
                  model card
                </Link>
                .
              </p>
            </CardContent>
          </Card>
        </Reveal>

        <div className="mt-16">
          <SectionHeader
            eyebrow="How it flows"
            title="A controller's five-minute loop"
            description="FlightShield is built to drop into the existing OCC rhythm, not to replace it."
          />
          <ol className="grid grid-cols-1 gap-4 md:grid-cols-4">
            {[
              {
                step: "01",
                title: "Watchlist opens",
                body:
                  "Start-of-shift queue sorts every scheduled flight by predicted disruption risk band.",
              },
              {
                step: "02",
                title: "Drill into drivers",
                body:
                  "Per-flight view shows which historical factors pushed the score up, and a plain-English rationale.",
              },
              {
                step: "03",
                title: "Route the action",
                body:
                  "Recommendation names the team, gates, crew, customer service, and the next step.",
              },
              {
                step: "04",
                title: "Log & learn",
                body:
                  "Controller acknowledges, optionally overrides, and the response is captured for monthly model review.",
              },
            ].map((b, i) => (
              <Reveal key={b.step} delay={i * 0.05}>
                <Card>
                <CardContent className="pt-6">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-aero-400">
                    Step {b.step}
                  </div>
                  <div className="mt-2 text-base font-semibold text-white">
                    {b.title}
                  </div>
                  <p className="mt-2 text-sm text-slate-400">{b.body}</p>
                </CardContent>
                </Card>
              </Reveal>
            ))}
          </ol>
        </div>

        <div className="mt-16 flex flex-col gap-4 rounded-2xl border border-white/10 bg-gradient-to-br from-aero-500/10 via-transparent to-indigo-500/10 p-8 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2">
              <Badge variant="brand">Next step</Badge>
              <span className="text-xs text-slate-500">3 min read</span>
            </div>
            <h3 className="text-xl font-semibold text-white md:text-2xl">
              Walk the network risk dashboard
            </h3>
            <p className="mt-2 max-w-xl text-sm text-slate-400">
              Carrier, airport, route and time-of-day risk exposure, plus an
              interactive alert threshold tuned to OCC capacity.
            </p>
          </div>
          <Link href="/network">
            <button className="group inline-flex items-center gap-2 rounded-xl bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10">
              Open dashboard
              <ArrowUpRight className="size-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </Link>
        </div>
      </PageContainer>
    </>
  );
}
