import { NextResponse } from "next/server";

import { networkFromPool } from "@/lib/aggregate";
import { getLivePool } from "@/lib/live-pool";

/**
 * Live ticker events for the FlightShield Terminal.
 *
 * Pulls the live OpenSky-sourced flight pool, derives the most operationally
 * meaningful one-liners (top-risk flights, hot routes, hot stations, peak
 * hours), and rotates the surfaced slice every 60 seconds so the bar feels
 * alive without hammering the upstream.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface TickerEvent {
  id: string;
  ts: string;
  kind: "high-flight" | "route-pressure" | "airport-pressure" | "hour-spike";
  message: string;
}

function nowHHMM(offsetMin = 0): string {
  const d = new Date(Date.now() - offsetMin * 60_000);
  return `${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes(),
  ).padStart(2, "0")}`;
}

export async function GET() {
  const { items } = await getLivePool({ limit: 2000 });
  const net = networkFromPool(items);

  const minute = new Date().getMinutes();

  const highFlights = items
    .filter((f) => f.risk_band === "High")
    .slice(minute % 5, (minute % 5) + 5);

  const events: TickerEvent[] = [];
  let offset = 1;

  highFlights.forEach((f) => {
    events.push({
      id: `flight-${f.flight_id}`,
      ts: nowHHMM(offset++),
      kind: "high-flight",
      message: `${f.carrier} ${f.flight_number} (${f.origin} to ${f.destination}) flagged High at ${(f.disruption_risk * 100).toFixed(0)}%`,
    });
  });

  net.top_routes.slice(0, 4).forEach((r) => {
    events.push({
      id: `route-${r.route}`,
      ts: nowHHMM(offset++),
      kind: "route-pressure",
      message: `Route ${r.route} avg risk ${(r.avg_risk * 100).toFixed(1)}% with ${r.high_count} High in queue`,
    });
  });

  net.top_airports.slice(0, 4).forEach((a) => {
    events.push({
      id: `apt-${a.code}`,
      ts: nowHHMM(offset++),
      kind: "airport-pressure",
      message: `${a.code} departure exposure rising, avg disruption ${(a.avg_risk * 100).toFixed(1)}%`,
    });
  });

  const peakHours = [...net.hourly_profile]
    .sort((a, b) => b.avg_risk - a.avg_risk)
    .slice(0, 3);
  peakHours.forEach((h) => {
    events.push({
      id: `hour-${h.hour}`,
      ts: nowHHMM(offset++),
      kind: "hour-spike",
      message: `${String(h.hour).padStart(2, "0")}:00 block, avg risk ${(h.avg_risk * 100).toFixed(1)}% across ${h.flights.toLocaleString()} flights`,
    });
  });

  return NextResponse.json(
    { fetched_at: new Date().toISOString(), events },
    { headers: { "cache-control": "public, max-age=60, s-maxage=60" } },
  );
}
