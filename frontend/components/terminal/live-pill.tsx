"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * LivePill — small status indicator with a pulse + last-updated timestamp.
 *
 * Used in the Terminal nav and on the Terminal page header.
 */

interface Props {
  source?: "opensky" | "fallback" | string;
  fetchedAt?: string;
  className?: string;
}

function relTime(iso?: string): string {
  if (!iso) return "—";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "—";
  const diff = Math.max(0, Date.now() - t);
  if (diff < 5_000) return "just now";
  if (diff < 60_000) return `${Math.round(diff / 1_000)}s ago`;
  if (diff < 3_600_000) return `${Math.round(diff / 60_000)}m ago`;
  return `${Math.round(diff / 3_600_000)}h ago`;
}

export function LivePill({ source, fetchedAt, className }: Props) {
  const [, force] = React.useReducer((x: number) => x + 1, 0);
  React.useEffect(() => {
    const id = setInterval(force, 5_000);
    return () => clearInterval(id);
  }, []);

  const isLive = source === "opensky";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em]",
        isLive
          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
          : "border-amber-500/30 bg-amber-500/10 text-amber-300",
        className,
      )}
      title={fetchedAt ? `Last update: ${fetchedAt}` : "Awaiting first packet"}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          isLive ? "bg-emerald-400 animate-pulse" : "bg-amber-400",
        )}
      />
      {isLive ? "Live · OpenSky" : "Live · cached"}
      <span className="font-mono text-[10px] font-normal opacity-70">
        · {relTime(fetchedAt)}
      </span>
    </span>
  );
}
