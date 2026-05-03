import "server-only";

import type {
  CarrierDirectoryEntry,
  FlightRecord,
  GovernancePayload,
  ModelPayload,
  NetworkPayload,
  OverviewPayload,
  RoutesPayload,
} from "./types";
import { GOVERNANCE_PAYLOAD, MODEL_PAYLOAD } from "./static-content";

/**
 * Realtime data layer.
 *
 * Every "data" loader hits a Next.js Route Handler that calls OpenSky and
 * scores the flights it gets back using the exported encoder rates. There
 * is no CSV at runtime, no pre-baked JSON for flight data; everything you
 * see in the dashboards is computed from a rolling 4 hour window of live
 * US departures.
 *
 * Static content (model card, governance) is a TS module, not data.
 */

function origin(): string {
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  const port = process.env.PORT ?? "3000";
  return `http://localhost:${port}`;
}

async function liveJson<T>(path: string, fallback: T): Promise<T> {
  try {
    const res = await fetch(new URL(path, origin()), { cache: "no-store" });
    if (!res.ok) return fallback;
    return (await res.json()) as T;
  } catch {
    return fallback;
  }
}

const EMPTY_OVERVIEW: OverviewPayload = {
  total_flights: 0,
  band_counts: { High: 0, Medium: 0, Low: 0 },
  high_share: 0,
  medium_share: 0,
  avg_disruption_risk: 0,
  cancel_watchlist: 0,
  carriers_covered: 0,
  airports_covered: 0,
  scope: "ALL",
};

const EMPTY_NETWORK: NetworkPayload = {
  band_counts: { High: 0, Medium: 0, Low: 0 },
  top_airports: [],
  top_routes: [],
  carriers: [],
  risk_distribution: [],
  hourly_profile: [],
};

const EMPTY_ROUTES: RoutesPayload = { routes: [], airports: [] };

function withCarrier(path: string, carrier?: string): string {
  return carrier
    ? `${path}${path.includes("?") ? "&" : "?"}carrier=${encodeURIComponent(
        carrier,
      )}`
    : path;
}

export async function getOverview(carrier?: string) {
  return liveJson<OverviewPayload>(
    withCarrier("/api/live/overview", carrier),
    EMPTY_OVERVIEW,
  );
}

export async function getNetwork(carrier?: string) {
  return liveJson<NetworkPayload>(
    withCarrier("/api/live/network", carrier),
    EMPTY_NETWORK,
  );
}

export async function getRoutes(carrier?: string) {
  return liveJson<RoutesPayload>(
    withCarrier("/api/live/routes", carrier),
    EMPTY_ROUTES,
  );
}

export async function getFacets() {
  const data = await liveJson<{
    carriers: CarrierDirectoryEntry[];
    facets: {
      carriers: string[];
      origins: string[];
      destinations: string[];
      bands: string[];
    };
  }>("/api/live/carriers", {
    carriers: [],
    facets: { carriers: [], origins: [], destinations: [], bands: [] },
  });
  return data.facets;
}

export async function getCarriers(): Promise<CarrierDirectoryEntry[]> {
  const data = await liveJson<{
    carriers: CarrierDirectoryEntry[];
  }>("/api/live/carriers", { carriers: [] });
  return data.carriers;
}

export async function getFlights(carrier?: string) {
  const data = await liveJson<{ total: number; items: FlightRecord[] }>(
    withCarrier("/api/live/flights", carrier),
    { total: 0, items: [] },
  );
  return { total: data.total, items: data.items };
}

export async function getFlight(flightId: string): Promise<FlightRecord | null> {
  // Live pool look-up by id. Falls back to null if the flight has rotated
  // out of the rolling 4-hour OpenSky window.
  const all = await getFlights();
  return all.items.find((f) => f.flight_id === flightId) ?? null;
}

export async function getModel(): Promise<ModelPayload> {
  return MODEL_PAYLOAD;
}

export async function getGovernance(): Promise<GovernancePayload> {
  return GOVERNANCE_PAYLOAD;
}
