"use client";

import * as React from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Check, ChevronDown, Building2, Globe2 } from "lucide-react";

import type { CarrierDirectoryEntry } from "@/lib/types";
import { cn, formatNum, formatPct } from "@/lib/utils";

export function CarrierSelect({
  carriers,
}: {
  carriers: CarrierDirectoryEntry[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const current = search.get("carrier") ?? "";
  const [open, setOpen] = React.useState(false);
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const popoverRef = React.useRef<HTMLDivElement>(null);

  // Close on outside click / Esc
  React.useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (
        popoverRef.current?.contains(e.target as Node) ||
        buttonRef.current?.contains(e.target as Node)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const apply = (code: string) => {
    const params = new URLSearchParams(Array.from(search.entries()));
    if (code) params.set("carrier", code);
    else params.delete("carrier");
    const q = params.toString();
    router.push(`${pathname}${q ? `?${q}` : ""}`);
    setOpen(false);
  };

  const selected = carriers.find((c) => c.code === current);

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "group inline-flex h-9 max-w-[260px] items-center gap-2 whitespace-nowrap rounded-xl border border-white/10 bg-white/5 px-3 text-sm font-medium text-slate-100 transition",
          "hover:border-aero-500/40 hover:bg-white/10",
          open && "border-aero-500/50 bg-white/10",
        )}
      >
        {selected ? (
          <>
            <Building2 className="size-3.5 shrink-0 text-aero-400" />
            <span className="flex min-w-0 items-baseline gap-1.5">
              <span className="font-semibold">{selected.code}</span>
              <span className="hidden max-w-[140px] truncate text-[11px] font-normal text-slate-400 sm:inline">
                {selected.name}
              </span>
            </span>
          </>
        ) : (
          <>
            <Globe2 className="size-3.5 shrink-0 text-emerald-400" />
            <span>All carriers</span>
          </>
        )}
        <ChevronDown
          className={cn(
            "size-3.5 shrink-0 text-slate-400 transition",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div
          ref={popoverRef}
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-[340px] overflow-hidden rounded-2xl border border-white/10 bg-slate-950/95 shadow-xl shadow-slate-950/60 backdrop-blur-xl"
        >
          <div className="border-b border-white/5 px-4 py-3">
            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              Tenant selector
            </div>
            <div className="mt-1 text-xs text-slate-400">
              FlightShield scopes every dashboard to the carrier you pick.
              Switching updates KPIs, routes, airports, and the flight queue in
              place.
            </div>
          </div>

          <button
            onClick={() => apply("")}
            className="flex w-full items-center gap-3 border-b border-white/5 px-4 py-3 text-left transition hover:bg-white/[0.04]"
          >
            <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-300">
              <Globe2 className="size-4" />
            </div>
            <div className="flex-1">
              <div className="text-sm font-semibold text-slate-100">
                All carriers · AeroVista view
              </div>
              <div className="text-[11px] text-slate-500">
                Full multi-carrier network snapshot
              </div>
            </div>
            {!current && <Check className="size-4 text-aero-400" />}
          </button>

          <div className="max-h-[360px] overflow-y-auto py-1">
            {carriers.map((c) => {
              const isActive = c.code === current;
              return (
                <button
                  key={c.code}
                  onClick={() => apply(c.code)}
                  className={cn(
                    "flex w-full items-center gap-3 px-4 py-2.5 text-left transition",
                    "hover:bg-white/[0.04]",
                    isActive && "bg-aero-500/10",
                  )}
                >
                  <div className="flex size-8 flex-col items-center justify-center rounded-lg border border-white/5 bg-white/5 text-[10px] font-bold tracking-wider text-slate-100">
                    {c.code}
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium text-slate-100">
                      {c.name}
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-slate-500">
                      <span>{formatNum(c.flights)} flights</span>
                      <span className="text-slate-700">·</span>
                      <span>avg risk {formatPct(c.avg_risk, 1)}</span>
                    </div>
                  </div>
                  {isActive && <Check className="size-4 text-aero-400" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
