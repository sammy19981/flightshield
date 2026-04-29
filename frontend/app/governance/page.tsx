import {
  AlertCircle,
  Compass,
  Flag,
  LifeBuoy,
  Lock,
  ScrollText,
  ShieldCheck,
  Users,
} from "lucide-react";

import { getGovernance } from "@/lib/api";
import {
  Card,
  CardContent,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from "@/components/ui/card";
import { PageContainer, SectionHeader } from "@/components/ui/section";
import { TenantBanner } from "@/components/layout/tenant-banner";

export default async function GovernancePage({
  searchParams,
}: {
  searchParams: { carrier?: string };
}) {
  const carrier = searchParams?.carrier;
  const g = await getGovernance();
  return (
    <PageContainer>
      <TenantBanner carrier={carrier} />
      <div className="mb-8 flex flex-col gap-2">
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">
          <LifeBuoy className="size-3" /> Responsible AI · governance card
        </span>
        <h1 className="text-3xl font-semibold tracking-tight text-white md:text-4xl">
          How FlightShield stays safe to deploy
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-400">
          This page is the governance surface for FlightShield — what the model
          does, what it doesn't do, where it can go wrong, and how AeroVista
          keeps humans in control of every decision.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {g.principles.map((p, i) => (
          <Card key={i} className="h-full">
            <CardHeader>
              <div className="flex size-10 items-center justify-center rounded-lg border border-white/5 bg-aero-500/10 text-aero-300">
                {i === 0 && <ShieldCheck className="size-5" />}
                {i === 1 && <Lock className="size-5" />}
                {i === 2 && <Compass className="size-5" />}
              </div>
              <CardTitle className="mt-3 normal-case tracking-normal text-base font-semibold text-slate-100">
                {p.title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-slate-400">
                {p.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-12">
        <SectionHeader
          eyebrow="Fairness & segment risk"
          title="Where the model could be uneven"
          description="We surface these explicitly so no segment is quietly under-served."
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {g.fairness_watchpoints.map((f, i) => (
            <Card key={i} className="h-full">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Flag className="size-4 text-amber-400" />
                  <div className="text-base font-semibold text-slate-100">
                    {f.segment}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-sm text-amber-200">
                  <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-amber-300">
                    Risk
                  </span>
                  <p className="mt-1 text-slate-200">{f.risk}</p>
                </div>
                <div className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-sm">
                  <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-emerald-300">
                    Control
                  </span>
                  <p className="mt-1 text-slate-200">{f.control}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertCircle className="size-4 text-rose-400" />
              <CardTitle className="normal-case tracking-normal text-base font-semibold text-slate-100">
                Known limitations
              </CardTitle>
            </div>
            <CardSubtitle>
              The constraints a controller should know before acting on a
              score.
            </CardSubtitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {g.known_limitations.map((l, i) => (
                <li
                  key={i}
                  className="flex items-start gap-3 rounded-lg border border-white/5 bg-white/[0.03] p-3 text-sm text-slate-300"
                >
                  <span className="mt-1 size-1.5 rounded-full bg-rose-400" />
                  {l}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Users className="size-4 text-aero-400" />
              <CardTitle className="normal-case tracking-normal text-base font-semibold text-slate-100">
                Human in the loop
              </CardTitle>
            </div>
            <CardSubtitle>
              How controllers stay the final decision-maker.
            </CardSubtitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {g.human_in_the_loop.map((l, i) => (
                <li
                  key={i}
                  className="flex items-start gap-3 rounded-lg border border-white/5 bg-white/[0.03] p-3 text-sm text-slate-300"
                >
                  <span className="mt-1 size-1.5 rounded-full bg-aero-400" />
                  {l}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-12">
        <CardHeader>
          <div className="flex items-center gap-2">
            <ScrollText className="size-4 text-indigo-400" />
            <CardTitle className="normal-case tracking-normal text-base font-semibold text-slate-100">
              Governance posture
            </CardTitle>
          </div>
          <CardSubtitle>
            The operating rhythm we hold ourselves to — independent of who is
            on duty.
          </CardSubtitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {g.governance_posture.map((p, i) => (
              <div
                key={i}
                className="flex items-start gap-3 rounded-xl border border-white/5 bg-white/[0.03] p-4 text-sm text-slate-300"
              >
                <span className="mt-1 inline-flex size-5 items-center justify-center rounded-full border border-indigo-400/30 bg-indigo-500/10 text-[10px] font-semibold text-indigo-300">
                  {i + 1}
                </span>
                <span>{p}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="mt-12 rounded-2xl border border-aero-500/30 bg-gradient-to-br from-aero-500/10 via-transparent to-indigo-500/10 p-8">
        <div className="flex items-start gap-4">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-aero-500/20 text-aero-300">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-aero-300">
              Deployment posture
            </div>
            <h3 className="mt-2 text-xl font-semibold text-white">
              Decision support, not autopilot.
            </h3>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
              Every recommendation produced by FlightShield must be reviewed by
              a qualified OCC controller before any action is taken that affects
              crew, gates, aircraft, or passengers. The model raises the signal;
              the humans raise the hand.
            </p>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
