import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Eyebrow — small uppercase chip used at the top of every page (and several
 * sections) for context. DRYs up a pattern that was duplicated in 6+ places.
 */

interface Props {
  icon?: React.ReactNode;
  children: React.ReactNode;
  tone?: "default" | "brand" | "live" | "scope";
  className?: string;
}

const TONE: Record<NonNullable<Props["tone"]>, string> = {
  default: "border-white/10 bg-white/5 text-slate-400",
  brand: "border-aero-500/25 bg-aero-500/10 text-aero-300",
  live: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  scope: "border-aero-500/30 bg-aero-500/10 text-aero-200",
};

export function Eyebrow({ icon, children, tone = "default", className }: Props) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em]",
        TONE[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}
