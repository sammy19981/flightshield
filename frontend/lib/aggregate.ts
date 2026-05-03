/**
 * Aggregations over the live scored-flight pool.
 *
 * The same shape the dashboards used to read from baked JSON, recomputed
 * over OpenSky-sourced data on every request (with a memo cache one level
 * up in the route handler). Keeping these in one place so the four routes
 * (/overview, /network, /routes, /carriers) stay consistent.
 */

import type { ScoredLiveFlight } from "./opensky";

export interface OverviewPayload {
  total_flights: number;
  band_counts: { High: number; Medium: number; Low: number };
  high_share: number;
  medium_share: number;
  avg_disruption_risk: number;
  cancel_watchlist: number;
  carriers_covered: number;
  airports_covered: number;
  scope?: string;
}

export interface AirportAggregate {
  code: string;
  flights: number;
  avg_risk: number;
  avg_cancellation_risk: number;
  high_count: number;
  distinct_routes?: number;
}

export interface RouteAggregate {
  route: string;
  origin?: string;
  destination?: string;
  flights: number;
  avg_risk: number;
  avg_cancellation_risk?: number;
  high_count: number;
}

export interface CarrierAggregate {
  carrier: string;
  flights: number;
  avg_risk: number;
  high_share: number;
}

export interface NetworkPayload {
  band_counts: { High: number; Medium: number; Low: number };
  top_airports: AirportAggregate[];
  top_routes: RouteAggregate[];
  carriers: CarrierAggregate[];
  risk_distribution: { bin_lo: number; bin_hi: number; count: number }[];
  hourly_profile: { hour: number; flights: number; avg_risk: number }[];
  scope?: string;
}

export interface RoutesPayload {
  routes: RouteAggregate[];
  airports: AirportAggregate[];
  scope?: string;
}

export interface CarrierDirectoryEntry {
  code: string;
  name: string;
  flights: number;
  avg_risk: number;
  high_share: number;
  origins: number;
  destinations: number;
}

const CARRIER_NAMES: Record<string, string> = {
  AA: "American Airlines",
  DL: "Delta Air Lines",
  UA: "United Airlines",
  WN: "Southwest Airlines",
  AS: "Alaska Airlines",
  B6: "JetBlue Airways",
  NK: "Spirit Airlines",
  F9: "Frontier Airlines",
  HA: "Hawaiian Airlines",
  G4: "Allegiant Air",
};

function bandCounts(flights: ScoredLiveFlight[]) {
  const counts = { High: 0, Medium: 0, Low: 0 };
  for (const f of flights) counts[f.risk_band] += 1;
  return counts;
}

function mean(xs: number[]): number {
  if (!xs.length) return 0;
  let s = 0;
  for (const x of xs) s += x;
  return s / xs.length;
}

export function overviewFromPool(
  pool: ScoredLiveFlight[],
  carrier?: string,
): OverviewPayload {
  const bands = bandCounts(pool);
  const total = pool.length;
  const carriers = new Set(pool.map((f) => f.carrier));
  const airports = new Set<string>();
  for (const f of pool) {
    airports.add(f.origin);
    airports.add(f.destination);
  }
  return {
    total_flights: total,
    band_counts: bands,
    high_share: total ? bands.High / total : 0,
    medium_share: total ? bands.Medium / total : 0,
    avg_disruption_risk: mean(pool.map((f) => f.disruption_risk)),
    cancel_watchlist: pool.filter((f) => f.cancellation_risk >= 0.2).length,
    carriers_covered: carriers.size,
    airports_covered: airports.size,
    scope: carrier ?? "ALL",
  };
}

export function networkFromPool(
  pool: ScoredLiveFlight[],
  carrier?: string,
): NetworkPayload {
  const bands = bandCounts(pool);
  const minVolume = carrier ? 3 : 8;
  const minRouteVolume = carrier ? 2 : 4;

  // Origins
  const byOrigin = new Map<string, ScoredLiveFlight[]>();
  for (const f of pool) {
    if (!byOrigin.has(f.origin)) byOrigin.set(f.origin, []);
    byOrigin.get(f.origin)!.push(f);
  }
  const top_airports: AirportAggregate[] = [];
  for (const [code, fs] of byOrigin) {
    if (fs.length < minVolume) continue;
    top_airports.push({
      code,
      flights: fs.length,
      avg_risk: mean(fs.map((f) => f.disruption_risk)),
      avg_cancellation_risk: mean(fs.map((f) => f.cancellation_risk)),
      high_count: fs.filter((f) => f.risk_band === "High").length,
    });
  }
  top_airports.sort((a, b) => b.avg_risk - a.avg_risk);

  // Routes
  const byRoute = new Map<string, ScoredLiveFlight[]>();
  for (const f of pool) {
    const key = `${f.origin}->${f.destination}`;
    if (!byRoute.has(key)) byRoute.set(key, []);
    byRoute.get(key)!.push(f);
  }
  const top_routes: RouteAggregate[] = [];
  for (const [route, fs] of byRoute) {
    if (fs.length < minRouteVolume) continue;
    top_routes.push({
      route: route.replace("->", "->"),
      flights: fs.length,
      avg_risk: mean(fs.map((f) => f.disruption_risk)),
      high_count: fs.filter((f) => f.risk_band === "High").length,
    });
  }
  top_routes.sort((a, b) => b.avg_risk - a.avg_risk);

  // Carriers
  const byCarrier = new Map<string, ScoredLiveFlight[]>();
  for (const f of pool) {
    if (!byCarrier.has(f.carrier)) byCarrier.set(f.carrier, []);
    byCarrier.get(f.carrier)!.push(f);
  }
  const carriers: CarrierAggregate[] = [];
  for (const [code, fs] of byCarrier) {
    carriers.push({
      carrier: code,
      flights: fs.length,
      avg_risk: mean(fs.map((f) => f.disruption_risk)),
      high_share:
        fs.filter((f) => f.risk_band === "High").length / Math.max(1, fs.length),
    });
  }
  carriers.sort((a, b) => b.flights - a.flights);

  // Risk distribution histogram (20 bins, 0..1)
  const bins = Array.from({ length: 20 }, () => 0);
  for (const f of pool) {
    const idx = Math.min(19, Math.max(0, Math.floor(f.disruption_risk * 20)));
    bins[idx] += 1;
  }
  const risk_distribution = bins.map((count, i) => ({
    bin_lo: i / 20,
    bin_hi: (i + 1) / 20,
    count,
  }));

  // Hourly profile (UTC departure hour)
  const byHour = new Map<number, ScoredLiveFlight[]>();
  for (const f of pool) {
    const h = parseInt(f.scheduled_departure.slice(0, 2) || "0", 10);
    if (Number.isNaN(h)) continue;
    if (!byHour.has(h)) byHour.set(h, []);
    byHour.get(h)!.push(f);
  }
  const hourly_profile = Array.from(byHour.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([hour, fs]) => ({
      hour,
      flights: fs.length,
      avg_risk: mean(fs.map((f) => f.disruption_risk)),
    }));

  return {
    band_counts: bands,
    top_airports: top_airports.slice(0, 12),
    top_routes: top_routes.slice(0, 15),
    carriers,
    risk_distribution,
    hourly_profile,
    scope: carrier ?? "ALL",
  };
}

export function routesFromPool(
  pool: ScoredLiveFlight[],
  carrier?: string,
  topK = 50,
): RoutesPayload {
  const minVolume = carrier ? 3 : 6;
  const minRouteVolume = carrier ? 2 : 3;

  // Routes
  const byRoute = new Map<
    string,
    {
      origin: string;
      destination: string;
      flights: ScoredLiveFlight[];
    }
  >();
  for (const f of pool) {
    const key = `${f.origin}->${f.destination}`;
    if (!byRoute.has(key)) {
      byRoute.set(key, { origin: f.origin, destination: f.destination, flights: [] });
    }
    byRoute.get(key)!.flights.push(f);
  }
  const routes: RouteAggregate[] = [];
  for (const [route, group] of byRoute) {
    if (group.flights.length < minRouteVolume) continue;
    routes.push({
      route,
      origin: group.origin,
      destination: group.destination,
      flights: group.flights.length,
      avg_risk: mean(group.flights.map((f) => f.disruption_risk)),
      avg_cancellation_risk: mean(
        group.flights.map((f) => f.cancellation_risk),
      ),
      high_count: group.flights.filter((f) => f.risk_band === "High").length,
    });
  }
  routes.sort((a, b) => b.avg_risk - a.avg_risk);

  // Airports (origins)
  const byOrigin = new Map<string, ScoredLiveFlight[]>();
  for (const f of pool) {
    if (!byOrigin.has(f.origin)) byOrigin.set(f.origin, []);
    byOrigin.get(f.origin)!.push(f);
  }
  const airports: AirportAggregate[] = [];
  for (const [code, fs] of byOrigin) {
    if (fs.length < minVolume) continue;
    const distinct = new Set(fs.map((f) => f.destination)).size;
    airports.push({
      code,
      flights: fs.length,
      avg_risk: mean(fs.map((f) => f.disruption_risk)),
      avg_cancellation_risk: mean(fs.map((f) => f.cancellation_risk)),
      high_count: fs.filter((f) => f.risk_band === "High").length,
      distinct_routes: distinct,
    });
  }
  airports.sort((a, b) => b.avg_risk - a.avg_risk);

  return {
    routes: routes.slice(0, topK),
    airports: airports.slice(0, topK),
    scope: carrier ?? "ALL",
  };
}

export function carriersFromPool(
  pool: ScoredLiveFlight[],
): CarrierDirectoryEntry[] {
  const byCarrier = new Map<string, ScoredLiveFlight[]>();
  for (const f of pool) {
    if (!byCarrier.has(f.carrier)) byCarrier.set(f.carrier, []);
    byCarrier.get(f.carrier)!.push(f);
  }
  const out: CarrierDirectoryEntry[] = [];
  for (const [code, fs] of byCarrier) {
    out.push({
      code,
      name: CARRIER_NAMES[code] ?? code,
      flights: fs.length,
      avg_risk: mean(fs.map((f) => f.disruption_risk)),
      high_share:
        fs.filter((f) => f.risk_band === "High").length / Math.max(1, fs.length),
      origins: new Set(fs.map((f) => f.origin)).size,
      destinations: new Set(fs.map((f) => f.destination)).size,
    });
  }
  out.sort((a, b) => b.flights - a.flights);
  return out;
}

export function facetsFromPool(pool: ScoredLiveFlight[]) {
  const carriers = new Set<string>();
  const origins = new Set<string>();
  const destinations = new Set<string>();
  for (const f of pool) {
    carriers.add(f.carrier);
    origins.add(f.origin);
    destinations.add(f.destination);
  }
  return {
    carriers: Array.from(carriers).sort(),
    origins: Array.from(origins).sort(),
    destinations: Array.from(destinations).sort(),
    bands: ["High", "Medium", "Low"],
  };
}
