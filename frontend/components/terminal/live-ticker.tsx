"use client";

/**
 * LiveTicker — scrolling event bar at the top of the Terminal.
 *
 * Pulls /api/live/ticker every 60s and pushes the events through a CSS
 * marquee. Falls back to a polite "connecting" line if the fetch fails.
 */

import * as React from "react";
import { Activity, AlertTriangle, ArrowUpRight, Building2, Clock } from "lucide-react";

interface TickerEvent {
  id: string;
  ts: string;
  kind: "high-flight" | "route-pressure" | "airport-pressure" | "hour-spike";
  message: string;
}

const KIND_ICON: Record<TickerEvent["kind"], React.ReactNode> = {
  "high-flight": <AlertTriangle className="size-3 text-rose-300" />,
  "route-pressure": <ArrowUpRight className="size-3 text-amber-300" />,
  "airport-pressure": <Building2 className="size-3 text-aero-300" />,
  "hour-spike": <Clock className="size-3 text-indigo-300" />,
};

export function LiveTicker() {
  const [events, setEvents] = React.useState<TickerEvent[]>([]);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/live/ticker", { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const data: { events: TickerEvent[] } = await res.json();
        if (!cancelled) {
          setEvents(data.events);
          setError(null);
        }
      } catch (e) {
        if (!cancelled) setError("ticker offline");
      }
    }
    load();
    const id = setInterval(load, 60_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  // Duplicate the list so the marquee loops seamlessly.
  const stream = events.length > 0 ? [...events, ...events] : [];

  return (
    <div className="relative flex h-9 items-center overflow-hidden border-y border-white/10 bg-slate-950/80 font-mono text-[12px]">
      <div className="flex h-full items-center gap-2 border-r border-white/10 bg-rose-500/10 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-rose-300">
        <Activity className="size-3 animate-pulse" />
        Live feed
      </div>
      {error && events.length === 0 && (
        <div className="px-4 text-slate-500">{error} — reconnecting…</div>
      )}
      {stream.length > 0 && (
        <div
          className="flex shrink-0 items-center gap-8 whitespace-nowrap pl-6 pr-12"
          style={{
            animation: "ticker-scroll 60s linear infinite",
            minWidth: "200%",
          }}
        >
          {stream.map((ev, i) => (
            <span
              key={`${ev.id}-${i}`}
              className="inline-flex items-center gap-2 text-slate-300"
            >
              <span className="text-slate-500">{ev.ts}</span>
              {KIND_ICON[ev.kind]}
              <span>{ev.message}</span>
              <span className="text-slate-700">·</span>
            </span>
          ))}
        </div>
      )}

      <style jsx>{`
        @keyframes ticker-scroll {
          from {
            transform: translateX(0);
          }
          to {
            transform: translateX(-50%);
          }
        }
      `}</style>
    </div>
  );
}
