/**
 * Single source of truth for the live scored-flight pool.
 *
 * The pipeline:
 *   1. Memoised in-process for ~90 seconds.
 *   2. Tries OpenSky Network /states/all (one upstream call).
 *   3. If OpenSky returns flights, scores them using the encoder rates.
 *   4. If OpenSky fails or returns nothing, falls back to a synthetic
 *      pool built from the encoder so the UI never shows all zeros.
 *
 * Every consumer (route handlers + page-level loaders in lib/api.ts)
 * calls this directly instead of fetching the API over HTTP. That avoids
 * the inter-function cold-start hop that was killing the Vercel deploy.
 */

import "server-only";
import { generateRecommendation, scoreFlight } from "./score";
import {
  carrierFromCallsign,
  estimateDistanceMi,
  loadEncoder,
  type ScoredLiveFlight,
} from "./opensky";
import { synthesiseRoute, synthesiseSchedule } from "./route-synth";

export interface LivePoolResult {
  items: ScoredLiveFlight[];
  source: "opensky" | "fallback";
  fetched_at: string;
}

const CONUS = {
  lamin: 24.396308,
  lomin: -125.0,
  lamax: 49.384358,
  lomax: -66.93457,
};

const FETCH_TIMEOUT_MS = 9000;
const MEMO_TTL_MS = 90_000;
const SYNTHETIC_POOL_TARGET = 750;

let memo: { ts: number; result: LivePoolResult } | null = null;

// ---------------------------------------------------------------------------
// OpenSky path
// ---------------------------------------------------------------------------
async function fetchOpenSkyStates(): Promise<unknown[][]> {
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
    const data = (await res.json()) as { states?: unknown[][] };
    return Array.isArray(data?.states) ? data.states : [];
  } catch {
    return [];
  } finally {
    clearTimeout(t);
  }
}

async function buildFromOpenSky(): Promise<ScoredLiveFlight[]> {
  const enc = await loadEncoder();
  const states = await fetchOpenSkyStates();
  if (!states.length) return [];

  const out: ScoredLiveFlight[] = [];
  const seen = new Set<string>();

  for (const s of states) {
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
  return out;
}

// ---------------------------------------------------------------------------
// Synthetic fallback path
// ---------------------------------------------------------------------------
/**
 * Generate a deterministic, realistic-looking flight pool from the encoder
 * alone. Used when OpenSky is unreachable or rate-limited so the UI is
 * never all zeros.
 *
 * Distribution is built proportional to per-carrier flight volume; routes
 * are picked from each carrier's top-volume routes; departure times come
 * from a working-day distribution; the scorer is the same as live mode.
 */
async function buildSyntheticPool(): Promise<ScoredLiveFlight[]> {
  const enc = await loadEncoder();

  const carriers = Object.entries(enc.carrier_rate);
  if (!carriers.length) return [];

  const carrierEntries: { code: string; weight: number }[] = carriers.map(
    ([code]) => ({
      code,
      weight: Math.log1p(enc.carrier_volume[code] ?? 1),
    }),
  );
  const totalWeight = carrierEntries.reduce((s, c) => s + c.weight, 0);

  const out: ScoredLiveFlight[] = [];
  const seen = new Set<string>();

  for (const { code: carrier, weight } of carrierEntries) {
    const target = Math.max(
      8,
      Math.round((weight / totalWeight) * SYNTHETIC_POOL_TARGET),
    );

    let attempts = 0;
    let added = 0;
    while (added < target && attempts < target * 4) {
      attempts++;
      // Stable per-flight hash: combines carrier + a counter + day stamp
      // so the synthetic pool is identical for the lifetime of the demo
      // but visibly different on different days.
      const seed = `${carrier}-${added}-${attempts}-${new Date()
        .toISOString()
        .slice(0, 10)}`;
      const icao24 = `synth_${hashStr(seed).toString(16).padStart(8, "0")}`;
      const flightNumber = String(((hashStr(seed) >>> 8) % 8000) + 100);
      const callsign = `${carrier}${flightNumber}`;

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
      added++;
    }
  }

  out.sort((a, b) => b.disruption_risk - a.disruption_risk);
  return out;
}

function hashStr(s: string): number {
  let h = 2166136261 >>> 0; // FNV-1a
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = (h * 16777619) >>> 0;
  }
  return h;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------
export async function getLivePool(): Promise<LivePoolResult> {
  if (memo && Date.now() - memo.ts < MEMO_TTL_MS) return memo.result;

  let items = await buildFromOpenSky();
  let source: "opensky" | "fallback" = "opensky";

  if (items.length === 0) {
    items = await buildSyntheticPool();
    source = "fallback";
  }

  const result: LivePoolResult = {
    items,
    source,
    fetched_at: new Date().toISOString(),
  };
  memo = { ts: Date.now(), result };
  return result;
}

/** Convenience wrapper that scopes the pool to a single carrier. */
export async function getLivePoolFor(carrier?: string) {
  const { items, source, fetched_at } = await getLivePool();
  if (!carrier) return { items, source, fetched_at };
  const filtered = items.filter((f) => f.carrier === carrier.toUpperCase());
  return { items: filtered, source, fetched_at };
}
