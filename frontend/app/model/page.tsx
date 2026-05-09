import { BarChart3, GitBranch, Shield, Target } from "lucide-react";

import { getModel } from "@/lib/api";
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
import { ConfusionMatrix } from "@/components/charts/confusion-matrix";
import { FeatureImportance } from "@/components/charts/feature-importance";
import { FinancialImpact } from "@/components/charts/financial-impact";
import { TenantBanner } from "@/components/layout/tenant-banner";

export default async function ModelPage({
  searchParams,
}: {
  searchParams: { carrier?: string };
}) {
  const carrier = searchParams?.carrier;
  const { metrics, feature_importance } = await getModel();
  const m = metrics.disruption_model;
  const cm =
    (m.confusion_matrix_at_0_5 as number[][] | undefined) ||
    (m["confusion_matrix_at_0.5"] as number[][] | undefined) ||
    [
      [0, 0],
      [0, 0],
    ];
  const precision =
    (m.precision_at_0_5 as number | undefined) ??
    (m["precision_at_0.5"] as number | undefined) ??
    0;
  const recall =
    (m.recall_at_0_5 as number | undefined) ??
    (m["recall_at_0.5"] as number | undefined) ??
    0;
  const f1 =
    (m.f1_at_0_5 as number | undefined) ??
    (m["f1_at_0.5"] as number | undefined) ??
    0;

  return (
    <PageContainer>
      <TenantBanner carrier={carrier} />
      <div className="mb-8 flex flex-col gap-2">
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">
          <Shield className="size-3" /> Model card · FlightShield v1.0
        </span>
        <h1 className="text-3xl font-semibold tracking-tight text-white md:text-4xl">
          How FlightShield is trained, and how we know it works
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-400">
          A compact, transparent card showing the target, the training split,
          the headline metrics, and the business cost framing behind the
          threshold we ship. The same model serves every tenant, single-carrier
          tuning is on the roadmap.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="ROC-AUC (disruption)"
          value={m.roc_auc.toFixed(3)}
          icon={<BarChart3 className="size-4 text-aero-400" />}
          hint="Ranking quality across the full probability range"
          accent="brand"
        />
        <KpiCard
          label="Average precision"
          value={m.average_precision.toFixed(3)}
          icon={<Target className="size-4 text-emerald-400" />}
          hint="Area under precision-recall curve"
          accent="success"
        />
        <KpiCard
          label="ROC-AUC (cancel)"
          value={metrics.cancellation_model.roc_auc.toFixed(3)}
          icon={<BarChart3 className="size-4 text-indigo-400" />}
          hint="Sub-model for cancellation sub-risk"
        />
        <KpiCard
          label="Training split"
          value={`${formatNum(metrics.n_train)} / ${formatNum(metrics.n_test)}`}
          icon={<GitBranch className="size-4 text-slate-400" />}
          hint="Stratified 80/20 holdout"
        />
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Target construction</CardTitle>
            <CardSubtitle>
              Why this target, why a composite, and how leakage is ruled out.
            </CardSubtitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-xl border border-aero-500/20 bg-aero-500/5 p-5 font-mono text-xs text-aero-200">
              <span className="text-slate-400">is_disrupted</span> = 1{" "}
              <span className="text-slate-400">if</span> (CANCELLED == 1){" "}
              <span className="text-slate-400">or</span> (ARR_DEL15 == 1){" "}
              <span className="text-slate-400">else</span> 0
            </div>
            <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-xl border border-white/5 bg-white/[0.03] p-4">
                <div className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                  Why a composite target
                </div>
                <p className="mt-1 text-sm text-slate-300">
                  Cancellations alone occur in ~3% of flights, too rare to
                  train a robust first-version classifier. Combining
                  cancellations with arrival delays ≥ 15 min gives a{" "}
                  {formatPct(metrics.class_balance_train.is_disrupted_rate, 1)}{" "}
                  positive rate while staying operationally meaningful, both
                  outcomes trigger the same OCC playbooks.
                </p>
              </div>
              <div className="rounded-xl border border-white/5 bg-white/[0.03] p-4">
                <div className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                  Why not just ARR_DEL15
                </div>
                <p className="mt-1 text-sm text-slate-300">
                  Cancellations short-circuit the delay field, so a pure
                  delay-only target under-represents the most disruptive
                  outcome. FlightShield treats them as one operational class.
                </p>
              </div>
              <div className="rounded-xl border border-white/5 bg-white/[0.03] p-4">
                <div className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                  Leakage handling
                </div>
                <p className="mt-1 text-sm text-slate-300">
                  A hard blacklist excludes all post-event columns (actual
                  times, delay causes, taxi times, diversion flags). The
                  training pipeline raises{" "}
                  <code className="text-xs text-aero-300">ValueError</code> if
                  any leaky column ever ends up in the feature set.
                </p>
              </div>
              <div className="rounded-xl border border-white/5 bg-white/[0.03] p-4">
                <div className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                  Historical aggregates
                </div>
                <p className="mt-1 text-sm text-slate-300">
                  Smoothed disruption and cancellation rates per carrier,
                  airport, route, and departure block are fit on the{" "}
                  <em>training split only</em>, then applied unchanged to
                  holdout and inference.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Confusion matrix @ 0.5</CardTitle>
            <CardSubtitle>
              Holdout performance at the default 0.5 decision threshold.
              Precision {formatPct(precision, 1)} · recall {formatPct(recall, 1)} ·
              F1 {f1.toFixed(3)}.
            </CardSubtitle>
          </CardHeader>
          <CardContent>
            <ConfusionMatrix matrix={cm} />
            <p className="mt-4 text-xs leading-relaxed text-slate-400">
              High precision at 0.5 means when the model says "disrupted," it is
              usually right. Recall is the lever we tune up in deployment,
              see <em>cost framing</em> below.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Estimated business impact: confusion matrix translated into $ at carrier scale */}
      <div className="mt-10">
        <FinancialImpact matrix={cm} />
      </div>

      <Card className="mt-10">
        <CardHeader>
          <CardTitle>What the model leans on</CardTitle>
          <CardSubtitle>
            Permutation importance on a 10k-row holdout sample, the AUC drop
            when each feature is shuffled. Shows how much of the signal comes
            from learned patterns vs. pure scheduling context.
          </CardSubtitle>
        </CardHeader>
        <CardContent>
          <FeatureImportance features={feature_importance} />
        </CardContent>
      </Card>

      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Business cost framing</CardTitle>
            <CardSubtitle>
              Explicit costs behind every wrong answer. Determines where we sit
              on the precision/recall curve.
            </CardSubtitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 text-sm text-slate-300">
              <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-4">
                <div className="text-xs font-medium uppercase tracking-[0.16em] text-rose-300">
                  False negative (missed disruption)
                </div>
                <p className="mt-2 text-slate-200">
                  Downstream misconnects, overnight accommodations, DOT
                  complaints, compensated rebooks, NPS damage, and in
                  hub-and-spoke networks a cascade into tomorrow's schedule.
                  Dominant cost, often{" "}
                  <strong className="text-white">5-10× a false positive</strong>{" "}
                  for a wide-body or a hub-connecting bank.
                </p>
              </div>
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
                <div className="text-xs font-medium uppercase tracking-[0.16em] text-amber-300">
                  False positive (false alarm)
                </div>
                <p className="mt-2 text-slate-200">
                  A few minutes of controller attention, pre-staged comms that
                  aren't sent. Nearly free at small scale, but erodes trust in
                  the system if the model cries wolf.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Which metric we prioritise, and why</CardTitle>
            <CardSubtitle>
              The metric we ship against, plus the guardrails that keep it
              honest.
            </CardSubtitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-slate-300">
              <strong className="text-white">Recall at the High band</strong> is
              the headline operating metric. A missed disruption is much more
              expensive than a false flag, so we tune the threshold to catch
              more real disruptions at the cost of reviewing some false alarms.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Supporting guardrails:
            </p>
            <ul className="mt-2 space-y-2 text-sm text-slate-300">
              <li className="flex items-start gap-2">
                <span className="mt-1 size-1.5 rounded-full bg-aero-400" />
                <span>
                  <strong>Precision floor</strong>, we ship a threshold that
                  keeps precision above a business-set floor so the queue stays
                  credible.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 size-1.5 rounded-full bg-aero-400" />
                <span>
                  <strong>ROC-AUC</strong>, ensures the ranking stays good
                  even if we later move the decision threshold.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 size-1.5 rounded-full bg-aero-400" />
                <span>
                  <strong>Class-stratified holdout</strong>, no data leakage
                  across the train/test boundary.
                </span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-10">
        <CardHeader>
          <CardTitle>Training methodology</CardTitle>
          <CardSubtitle>
            The actual pipeline, small enough to reason about, big enough to
            defend.
          </CardSubtitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: "Load",
                body: `${formatNum(metrics.dataset_summary.n_rows)} BTS rows from ${
                  metrics.dataset_summary.date_min ?? "-"
                } → ${metrics.dataset_summary.date_max ?? "-"} using a strict column whitelist.`,
              },
              {
                title: "Split",
                body: `Stratified 80/20 holdout (train ${formatNum(
                  metrics.n_train,
                )}, test ${formatNum(
                  metrics.n_test,
                )}). Time-based split queued for multi-month data.`,
              },
              {
                title: "Featureize",
                body: `Static schedule context + train-only smoothed historical rates per carrier, airport, route, and time-of-day (${metrics.feature_columns.length} features).`,
              },
              {
                title: "Fit",
                body: `HistGradientBoostingClassifier (disruption) + a second HGBM (cancellation). Trained in ${metrics.training_time_seconds.toFixed(
                  1,
                )}s end-to-end.`,
              },
            ].map((b, i) => (
              <div
                key={b.title}
                className="rounded-xl border border-white/5 bg-white/[0.03] p-4"
              >
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-aero-400">
                  Step {String(i + 1).padStart(2, "0")}
                </div>
                <div className="mt-2 text-sm font-semibold text-white">
                  {b.title}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  {b.body}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
