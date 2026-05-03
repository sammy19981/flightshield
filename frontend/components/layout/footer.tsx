import Link from "next/link";
import { Github, Globe2, ShieldAlert } from "lucide-react";

/**
 * Footer, three columns:
 *  1. The hard "decision support, not autopilot" line (compliance signal).
 *  2. Data sources (BTS + OpenSky), keeping provenance visible end-to-end.
 *  3. Quick links (governance, model card, source).
 *
 * Kept dense and quiet so it never competes with the page content above.
 */

const dataSources = [
  {
    label: "OpenSky Network",
    href: "https://opensky-network.org/",
    note: "Live flights + airborne state, public API, real-time",
  },
  {
    label: "BTS T_ONTIME_MARKETING",
    href: "https://www.transtats.bts.gov/Tables.asp?DB_ID=120",
    note: "Used offline for training; runtime reads only model parameters",
  },
];

const links = [
  { label: "Model card", href: "/model" },
  { label: "Responsible AI", href: "/governance" },
  { label: "Live Terminal", href: "/terminal" },
];

export function Footer() {
  return (
    <footer
      className="border-t border-white/5 bg-slate-950/40"
      aria-labelledby="footer-heading"
    >
      <h2 id="footer-heading" className="sr-only">
        FlightShield footer
      </h2>
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 px-6 py-10 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <ShieldAlert className="size-4 text-aero-400" aria-hidden />
            FlightShield
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            Decision support, not autopilot, every recommendation is reviewed
            by a qualified OCC controller before any action that affects crew,
            gates, aircraft, or passengers.
          </p>
        </div>

        <div>
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
            <Globe2 className="size-3" aria-hidden /> Data sources
          </div>
          <ul className="mt-3 space-y-2 text-sm">
            {dataSources.map((s) => (
              <li key={s.label}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="font-medium text-slate-200 underline-offset-4 hover:text-aero-300 hover:underline"
                >
                  {s.label}
                </a>
                <span className="ml-2 text-xs text-slate-500">{s.note}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
            Product
          </div>
          <ul className="mt-3 space-y-2 text-sm">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="text-slate-200 underline-offset-4 hover:text-aero-300 hover:underline"
                >
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <a
                href="https://github.com/sammy19981/flightshield"
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1.5 text-slate-200 underline-offset-4 hover:text-aero-300 hover:underline"
              >
                <Github className="size-3.5" aria-hidden />
                Source
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/5">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-4 text-xs text-slate-500 md:flex-row md:items-center md:justify-between">
          <span>
            FlightShield · v1.0 · model recall-tuned · multi-tenant prototype
          </span>
          <span>
            BUDT751 <em>Harnessing AI for Business</em> · Group 3 · Spring 2026
          </span>
        </div>
      </div>
    </footer>
  );
}
