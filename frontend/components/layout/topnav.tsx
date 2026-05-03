"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import * as React from "react";
import { useTheme } from "next-themes";
import {
  Activity,
  Compass,
  Gauge,
  LifeBuoy,
  Moon,
  PlaneTakeoff,
  Radio,
  Shield,
  Sun,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CarrierSelect } from "@/components/layout/carrier-select";
import type { CarrierDirectoryEntry } from "@/lib/types";

const nav = [
  { href: "/", label: "Overview", icon: Gauge },
  { href: "/terminal", label: "Terminal", icon: Radio, live: true },
  { href: "/network", label: "Network risk", icon: Compass },
  { href: "/flights", label: "Flight monitor", icon: PlaneTakeoff },
  { href: "/routes", label: "Routes & airports", icon: Activity },
  { href: "/model", label: "Model performance", icon: Shield },
  { href: "/governance", label: "Responsible AI", icon: LifeBuoy },
];

export function TopNav({ carriers }: { carriers: CarrierDirectoryEntry[] }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const { theme, setTheme } = useTheme();
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  // Preserve the carrier scope when moving between pages
  const currentCarrier = search.get("carrier") ?? "";
  const withCarrier = (href: string) => {
    if (!currentCarrier) return href;
    const sep = href.includes("?") ? "&" : "?";
    return `${href}${sep}carrier=${encodeURIComponent(currentCarrier)}`;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-slate-950/80 backdrop-blur">
      <div className="mx-auto flex max-w-[1440px] items-center gap-6 px-6 py-3">
        <Link href={withCarrier("/")} className="flex items-center gap-2.5">
          <div className="relative flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-aero-500 to-indigo-500 text-white shadow-lg shadow-aero-500/30">
            <Shield className="size-4.5" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-tight text-white">
              FlightShield
            </div>
            <div className="text-[10px] font-medium uppercase tracking-[0.18em] text-slate-500">
              Multi-carrier · OCC intelligence
            </div>
          </div>
        </Link>

        <nav className="ml-6 hidden items-center gap-1 lg:flex">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            const live = "live" in item && item.live;
            return (
              <Link
                key={item.href}
                href={withCarrier(item.href)}
                className={cn(
                  "relative flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition",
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
                {live && (
                  <span className="relative z-10 inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-emerald-300">
                    <span className="size-1 animate-pulse rounded-full bg-emerald-400" />
                    Live
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <CarrierSelect carriers={carriers} />
          <div className="hidden items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-400 md:flex">
            <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>Model v1.0 · live</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle theme"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            <Sun className="size-4 scale-100 rotate-0 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute size-4 scale-0 rotate-90 transition-all dark:rotate-0 dark:scale-100" />
          </Button>
        </div>
      </div>
    </header>
  );
}
