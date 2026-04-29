import { AlertTriangle, ListChecks, PlaneTakeoff, TimerReset } from "lucide-react";

import { getFacets, getFlights, getOverview } from "@/lib/api";
import { FlightTable } from "@/components/domain/flight-table";
import {
  Card,
  CardContent,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from "@/components/ui/card";
import { KpiCard } from "@/components/ui/kpi";
import { PageContainer, SectionHeader } from "@/components/ui/section";
import { TenantBanner } from "@/components/layout/tenant-banner";
import { formatNum, formatPct } from "@/lib/utils";

export default async function FlightsPage({
  searchParams,
}: {
  searchParams: { carrier?: string };
}) {
  const carrier = searchParams?.carrier;
  const [{ items }, facets, overview] = await Promise.all([
    getFlights(carrier),
    getFacets(),
    getOverview(carrier),
  ]);

  const high = items.filter((f) => f.risk_band === "High").length;
  const medium = items.filter((f) => f.risk_band === "Medium").length;
  const cancelWatch = items.filter((f) => f.cancellation_risk >= 0.2).length;

  return (
    <PageContainer>
      <TenantBanner carrier={carrier} />
      <div className="mb-8 flex flex-col gap-2">
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">
          <PlaneTakeoff className="size-3" /> Flight monitor · OCC queue
        </span>
        <h1 className="text-3xl font-semibold tracking-tight text-white md:text-4xl">
          {carrier
            ? `${carrier}'s queue — ordered by predicted disruption risk`
            : "Today's queue — ordered by predicted disruption risk"}
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-400">
          Every row is a pre-push flight with a model score, risk band, primary
          driver, and an operational recommendation. Click into any flight for
          the full drilldown.
          {carrier
            ? ` Showing ${carrier} flights only — switch to All carriers from the nav to see the full network queue.`
            : ""}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Flights in queue"
          value={formatNum(items.length)}
          icon={<ListChecks className="size-4 text-aero-400" />}
          hint={
            carrier
              ? `Top scored ${carrier} sample`
              : "Top 3k by risk (stratified sample)"
          }
          accent="brand"
        />
        <KpiCard
          label="High-risk flights"
          value={formatNum(high)}
          delta={formatPct(high / (items.length || 1))}
          icon={<AlertTriangle className="size-4 text-rose-400" />}
          accent="danger"
        />
        <KpiCard
          label="Medium watchlist"
          value={formatNum(medium)}
          delta={formatPct(medium / (items.length || 1))}
          icon={<TimerReset className="size-4 text-amber-400" />}
          accent="warning"
        />
        <KpiCard
          label="Cancel watch"
          value={formatNum(cancelWatch)}
          delta="cancel risk ≥ 20%"
          icon={<AlertTriangle className="size-4 text-aero-400" />}
          hint={`${formatPct(overview.high_share)} of network High`}
        />
      </div>

      <div className="mt-10">
        <SectionHeader
          eyebrow="Active queue"
          title="Flagged flights"
          description={
            carrier
              ? `Filter by origin, destination, or risk band within the ${carrier} network. Click any flight to open its drilldown.`
              : "Filter by carrier, origin, destination, or risk band. Click any flight to open its drilldown."
          }
        />
        <FlightTable
          flights={items}
          carriers={facets.carriers}
          origins={facets.origins}
          destinations={facets.destinations}
          lockedCarrier={carrier}
        />
      </div>

      <Card className="mt-10">
        <CardHeader>
          <CardTitle>Controller handoff</CardTitle>
          <CardSubtitle>
            FlightShield is designed to plug into the existing OCC workflow — the
            analyst accepts, overrides, or reassigns every recommendation.
          </CardSubtitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {[
              {
                title: "Acknowledge",
                body: "Mark the alert as seen; the model score and driver are captured for monthly review.",
              },
              {
                title: "Override",
                body: "Promote or demote the risk band with a free-text rationale. Feedback signal for retraining.",
              },
              {
                title: "Dispatch",
                body: "Route to station manager, gate agent, or CX lead with the pre-staged recommendation.",
              },
            ].map((b) => (
              <div
                key={b.title}
                className="rounded-xl border border-white/5 bg-white/[0.03] p-4"
              >
                <div className="text-sm font-semibold text-white">
                  {b.title}
                </div>
                <p className="mt-1 text-xs text-slate-400">{b.body}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
