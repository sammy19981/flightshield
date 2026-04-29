import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Compass,
  FileText,
  PlaneTakeoff,
  ShieldAlert,
  Sparkles,
  Users,
} from "lucide-react";

import { getFlight, getFlights } from "@/lib/api";
import { carrierName, formatNum, formatPct } from "@/lib/utils";
import { RiskBadge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from "@/components/ui/card";
import { RiskGauge } from "@/components/domain/risk-gauge";
import { PageContainer } from "@/components/ui/section";

export async function generateStaticParams() {
  const { items } = await getFlights();
  // Limit to first 800 for build perf — additional flights still render on-demand.
  return items.slice(0, 800).map((f) => ({ id: f.flight_id }));
}

export default async function FlightPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { carrier?: string };
}) {
  const flightId = decodeURIComponent(params.id);
  const flight = await getFlight(flightId);
  if (!flight) notFound();

  const routeHistoryFactor = flight.top_factors.find((f) =>
    f.toLowerCase().includes("route"),
  );
  const scopedCarrier = searchParams?.carrier;
  const backHref = scopedCarrier
    ? `/flights?carrier=${scopedCarrier}`
    : "/flights";

  return (
    <PageContainer>
      <div className="mb-6 flex items-center justify-between">
        <Link
          href={backHref}
          className="group inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
        >
          <ArrowLeft className="size-4 transition group-hover:-translate-x-0.5" />
          Back to flight monitor
        </Link>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-medium uppercase tracking-[0.16em]">
            Flight ID · {flight.flight_id}
          </span>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="relative grid grid-cols-1 gap-6 p-6 md:grid-cols-[1.4fr_1fr]">
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-aero-500/15 via-transparent to-indigo-500/10"
            aria-hidden
          />
          <div className="relative">
            <div className="text-[10px] font-medium uppercase tracking-[0.18em] text-aero-300">
              AeroVista · {carrierName(flight.carrier)}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-semibold text-white md:text-4xl">
                {flight.carrier} {flight.flight_number}
              </h1>
              <RiskBadge band={flight.risk_band} />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-slate-300">
              <div className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5">
                <PlaneTakeoff className="size-3.5 text-aero-400" />
                <span className="font-semibold">{flight.origin}</span>
                <span className="text-slate-500">{flight.origin_city}</span>
              </div>
              <span className="text-slate-500">→</span>
              <div className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5">
                <Compass className="size-3.5 text-aero-400" />
                <span className="font-semibold">{flight.destination}</span>
                <span className="text-slate-500">{flight.destination_city}</span>
              </div>
            </div>
            <dl className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
              <Info icon={<Clock className="size-3.5" />} label="Departure" value={flight.scheduled_departure} />
              <Info icon={<Clock className="size-3.5" />} label="Arrival" value={flight.scheduled_arrival} />
              <Info label="Distance" value={`${formatNum(flight.distance)} mi`} />
              <Info label="Flight date" value={flight.flight_date} />
            </dl>
          </div>
          <div className="relative flex items-center justify-center">
            <RiskGauge value={flight.disruption_risk} />
          </div>
        </div>
      </Card>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Why this flight was flagged</CardTitle>
              <CardSubtitle>
                Contributing factors where this flight's historical rates sit
                above the network baseline. Heuristic explanation — not SHAP.
              </CardSubtitle>
            </CardHeader>
            <CardContent>
              {flight.top_factors.length === 0 ? (
                <div className="rounded-xl border border-white/5 bg-white/[0.03] p-4 text-sm text-slate-400">
                  No feature sat materially above its baseline. The score
                  reflects general scheduling context.
                </div>
              ) : (
                <ul className="space-y-3">
                  {flight.top_factors.map((f, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-3 rounded-xl border border-white/5 bg-white/[0.03] p-4"
                    >
                      <div className="flex size-8 items-center justify-center rounded-lg bg-aero-500/15 text-aero-300">
                        <Sparkles className="size-4" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-white">
                          {f}
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          This signal nudged the probability upward relative to
                          an average AeroVista flight.
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {routeHistoryFactor && (
                <p className="mt-4 text-xs text-slate-500">
                  Route ({flight.origin}→{flight.destination}) historical
                  disruption rate is elevated — check whether weather, ATC, or
                  mainline recovery pressure is likely today.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recommended action</CardTitle>
              <CardSubtitle>
                Deterministic template driven by the risk band + top drivers —
                always reviewed by a controller before dispatch.
              </CardSubtitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-xl border border-aero-500/20 bg-aero-500/5 p-5 text-sm leading-relaxed text-slate-100">
                {flight.recommendation}
              </div>
              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                {[
                  { icon: Users, label: "Station manager", tone: "text-indigo-300" },
                  { icon: ShieldAlert, label: "OCC coordinator", tone: "text-rose-300" },
                  { icon: FileText, label: "CX passenger lead", tone: "text-amber-300" },
                ].map((r) => (
                  <div
                    key={r.label}
                    className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.03] p-3 text-xs text-slate-300"
                  >
                    <div className="flex size-8 items-center justify-center rounded-lg bg-white/5">
                      <r.icon className={`size-4 ${r.tone}`} />
                    </div>
                    <div>
                      <div className="font-medium text-white">{r.label}</div>
                      <div className="text-[11px] text-slate-500">
                        Notified on acknowledgement
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Model read</CardTitle>
              <CardSubtitle>Both sub-models' outputs on this flight.</CardSubtitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Metric
                  label="Disruption risk"
                  value={formatPct(flight.disruption_risk, 1)}
                  sub="Cancelled OR arr. delay ≥ 15 min"
                  bar={flight.disruption_risk}
                />
                <Metric
                  label="Cancellation risk"
                  value={formatPct(flight.cancellation_risk, 1)}
                  sub="Probability this flight is cancelled"
                  bar={flight.cancellation_risk}
                  tone="cancel"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Human review log</CardTitle>
              <CardSubtitle>
                Captured against this flight for the monthly governance review.
              </CardSubtitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <LogEntry
                  icon={<CheckCircle2 className="size-3.5 text-emerald-400" />}
                  title="Alert surfaced"
                  body={`Score ${formatPct(flight.disruption_risk, 1)} at T-90 min`}
                  time="09:42"
                />
                <LogEntry
                  icon={<CheckCircle2 className="size-3.5 text-slate-400" />}
                  title="Pending acknowledgement"
                  body="Controller review required before dispatch."
                  time="—"
                />
              </div>
              <div className="mt-4 rounded-xl border border-white/5 bg-white/[0.03] p-4 text-xs text-slate-400">
                <div className="mb-1 font-medium uppercase tracking-[0.16em] text-slate-500">
                  Limitation disclaimer
                </div>
                FlightShield does not consume live weather, NOTAM, or ATC flow
                data. This score is based on scheduling context + learned
                historical patterns only. Controller judgement governs the
                final action.
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}

function Info({
  icon,
  label,
  value,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div>
      <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">
        {icon}
        {label}
      </div>
      <div className="mt-1 text-sm font-semibold text-white">{value}</div>
    </div>
  );
}

function Metric({
  label,
  value,
  sub,
  bar,
  tone = "risk",
}: {
  label: string;
  value: string;
  sub: string;
  bar: number;
  tone?: "risk" | "cancel";
}) {
  const color =
    tone === "cancel"
      ? "bg-gradient-to-r from-aero-500 to-indigo-400"
      : "bg-gradient-to-r from-rose-500 to-amber-400";
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <div>
          <div className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
            {label}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">{sub}</div>
        </div>
        <div className="text-xl font-semibold tabular-nums text-white">
          {value}
        </div>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/5">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${Math.min(100, bar * 100)}%` }}
        />
      </div>
    </div>
  );
}

function LogEntry({
  icon,
  title,
  body,
  time,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  time: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-white/5 bg-white/[0.03] p-3">
      <div className="mt-0.5">{icon}</div>
      <div className="flex-1">
        <div className="text-sm font-medium text-slate-100">{title}</div>
        <div className="mt-0.5 text-xs text-slate-500">{body}</div>
      </div>
      <div className="text-[11px] text-slate-500 tabular-nums">{time}</div>
    </div>
  );
}
