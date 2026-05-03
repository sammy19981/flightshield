"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import * as React from "react";
import {
  Activity,
  Compass,
  Gauge,
  LifeBuoy,
  PlaneTakeoff,
  Radio,
  Shield,
} from "lucide-react";

import type { CarrierDirectoryEntry } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CarrierSelect } from "@/components/layout/carrier-select";

/**
 * TopNav. Single row: brand, primary nav, tenant selector.
 *
 * Labels are kept tight so the row never wraps on a 1280-1440px ops
 * console. The "LIVE" status is no longer a per-link badge; the global
 * LiveStatusBar that sits directly below this nav makes that fact
 * unmissable on every page.
 */

const nav = [
  { href: "/", label: "Overview", icon: Gauge },
  { href: "/terminal", label: "Terminal", icon: Radio },
  { href: "/network", label: "Network", icon: Compass },
  { href: "/flights", label: "Flights", icon: PlaneTakeoff },
  { href: "/routes", label: "Routes", icon: Activity },
  { href: "/model", label: "Model", icon: Shield },
  { href: "/governance", label: "Governance", icon: LifeBuoy },
];

export function TopNav({ carriers }: { carriers: CarrierDirectoryEntry[] }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  // Preserve the active tenant when moving between pages.
  const currentCarrier = search.get("carrier") ?? "";
  const withCarrier = (href: string) => {
    if (!currentCarrier) return href;
    const sep = href.includes("?") ? "&" : "?";
    return `${href}${sep}carrier=${encodeURIComponent(currentCarrier)}`;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-slate-950/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-4 px-6">
        <Link
          href={withCarrier("/")}
          className="flex shrink-0 items-center gap-2.5"
        >
          <div className="relative flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-aero-500 to-indigo-500 text-white shadow-lg shadow-aero-500/30">
            <Shield className="size-4" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-tight text-white">
              FlightShield
            </div>
            <div className="text-[9px] font-medium uppercase tracking-[0.18em] text-slate-500">
              Multi-carrier OCC
            </div>
          </div>
        </Link>

        <nav className="ml-4 hidden flex-1 items-center gap-0.5 lg:flex">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={withCarrier(item.href)}
                className={cn(
                  "relative flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-medium transition",
                  active
                    ? "text-white"
                    : "text-slate-400 hover:text-slate-100",
                )}
              >
                {active && (
                  <span className="absolute inset-0 rounded-lg border border-white/10 bg-white/5" />
                )}
                <Icon className="relative z-10 size-3.5" />
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center">
          <CarrierSelect carriers={carriers} />
        </div>
      </div>
    </header>
  );
}
