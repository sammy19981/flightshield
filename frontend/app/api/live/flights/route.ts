import { NextResponse } from "next/server";

import { generateRecommendation, scoreFlight } from "@/lib/score";
import {
  carrierFromCallsign,
  estimateDistanceMi,
  fmtHHMM,
  loadEncoder,
  type ScoredLiveFlight,
} from "@/lib/opensky";
import { synthesiseRoute, synthesiseSchedule } from "@/lib/route-synth";

/**
 * Live flight pool, scored.
 *
 * One call to OpenSky's /states/all (CONUS bounding box) gets us the full
 * airborne picture. We filter to aircraft with US carrier callsigns we
 * recognise, attach a stable plausible route per aircraft (deterministic
 * hash from icao24 against the carrier's top historical routes), and
 * score each one with the encoder.
 *
 * We deliberately avoid /flights/departure here; that endpoint rate-limits
 * anonymous clients aggressively (HTTP 429). /states/all gives us a
 * working live feed in a single call.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CONUS = {
  lamin: 24.396308,
  lomin: -125.0,
  lamax: 49.384358,
  lomax: -66.93457,
};

const FETCH_TIMEOUT_MS = 9000;
const MEMO_TTL_MS = 90_000;

let memo: { ts: number; flights: ScoredLiveFlight[] } | null = null;

interface OpenSkyState extends Array<unknown> {}

async function fetchStates(): Promise<OpenSkyState[]> {
  const url = new URL("https://opensky-network.org/api/states/all");
  url.searchParams.set("lamin", String(CONUS.lamin));
  url.searchParams.set("lomin", String(CONUS.lomin));
  url.searchParams.set("lamax", String(CONUS.lamax));
  url.searchParams.set("lomax", String(CONUS.lomax));
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: ctl.signal,
      headers: { "user-agent": "FlightShield/1.0 (educational demo)" },
      next: { revalidate: 90 },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { states?: OpenSkyState[] };
    return Array.isArray(data?.states) ? data.states : [];
  } catch {
    return [];
  } finally {
    clearTimeout(t);
  }
}

async function buildPool(): Promise<ScoredLiveFlight[]> {
  if (memo && Date.now() - memo.ts < MEMO_TTL_MS) return memo.flights;

  const enc = await loadEncoder();
  const states = await fetchStates();

  const out: ScoredLiveFlight[] = [];
  const seen = new Set<string>();

  for (const s of states) {
    // OpenSky state-vector layout:
    //   0: icao24, 1: callsign, 5: lon, 6: lat, 8: on_ground, 9: velocity,
    //  13: geo_altitude.
    const icao24 = typeof s[0] === "string" ? (s[0] as string) : "";
    const callsign = typeof s[1] === "string" ? (s[1] as string).trim() : "";
    const onGround = Boolean(s[8]);
    if (!icao24 || !callsign || onGround) continue;

    const { iata: carrier, flightNumber } = carrierFromCallsign(callsign);
    if (!carrier || carrier.length !== 2 || !flightNumber) continue;
    if (!enc.carrier_rate[carrier]) continue;

    const route = synthesiseRoute(enc, carrier, icao24);
    if (!route) continue;
    const { hhmm: scheduled_departure, isoDate: flight_date } =
      synthesiseSchedule(callsign, icao24);

    const flight_id = `${carrier}-${flightNumber}-${route.origin}-${route.destination}-${flight_date}-${icao24}`;
    if (seen.has(flight_id)) continue;
    seen.add(flight_id);

    const score = scoreFlight(enc, {
      carrier,
      origin: route.origin,
      destination: route.destination,
      scheduledDeparture: scheduled_departure,
      flightDate: flight_date,
    });

    // Estimate arrival HH:MM from scheduled_departure + a typical block time
    // (3 hours flat for the demo; not exposed prominently anywhere).
    const [h, m] = scheduled_departure.split(":").map((x) => parseInt(x, 10));
    const arrMin = (h * 60 + m + 180) % 1440;
    const scheduled_arrival = `${String(Math.floor(arrMin / 60)).padStart(2, "0")}:${String(arrMin % 60).padStart(2, "0")}`;

    out.push({
      flight_id,
      flight_number: flightNumber,
      carrier,
      origin: route.origin,
      origin_city: "",
      destination: route.destination,
      destination_city: "",
      scheduled_departure,
      scheduled_arrival,
      distance: estimateDistanceMi(route.origin, route.destination),
      flight_date,
      disruption_risk: score.disruption_risk,
      cancellation_risk: score.cancellation_risk,
      risk_band: score.risk_band,
      top_factors: score.top_factors,
      recommendation: generateRecommendation(score),
      is_disrupted: null,
      is_cancelled: null,
      first_seen_unix: Math.floor(Date.now() / 1000),
    });
  }

  out.sort((a, b) => b.disruption_risk - a.disruption_risk);
  memo = { ts: Date.now(), flights: out };
  return out;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const carrier = url.searchParams.get("carrier")?.toUpperCase() || null;
  const limit = Number(url.searchParams.get("limit") ?? "500");

  const all = await buildPool();
  const filtered = carrier ? all.filter((f) => f.carrier === carrier) : all;
  const items = filtered.slice(0, Math.max(1, Math.min(2000, limit)));

  return NextResponse.json(
    {
      total: filtered.length,
      pool_size: all.length,
      window_hours: 0,
      fetched_at: new Date().toISOString(),
      items,
    },
    { headers: { "cache-control": "public, max-age=60, s-maxage=120" } },
  );
}
