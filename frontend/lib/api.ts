import "server-only";
import fs from "node:fs/promises";
import path from "node:path";

import type {
  CarrierDirectoryEntry,
  FlightRecord,
  GovernancePayload,
  ModelPayload,
  NetworkPayload,
  OverviewPayload,
  RoutesPayload,
} from "./types";

/**
 * FlightShield loads everything from the pre-baked JSON in
 * `frontend/public/api/*`. This keeps the demo fully static while the FastAPI
 * service remains available for live interactive scoring.
 *
 * Per-carrier slices live in `public/api/by-carrier/<endpoint>.json`, keyed
 * by IATA carrier code.  If the requested carrier is missing we fall back to
 * the global view so the UI never breaks.
 */
const apiDir = path.join(process.cwd(), "public", "api");

async function readJson<T>(file: string): Promise<T> {
  const full = path.join(apiDir, file);
  const raw = await fs.readFile(full, "utf-8");
  return JSON.parse(raw) as T;
}

async function scoped<T>(
  file: string,
  bucket: string,
  carrier?: string,
): Promise<T> {
  if (!carrier) return readJson<T>(file);
  try {
    const dict = await readJson<Record<string, T>>(
      `by-carrier/${bucket}.json`,
    );
    if (dict[carrier]) return dict[carrier];
  } catch {
    /* fall through */
  }
  return readJson<T>(file);
}

export async function getOverview(carrier?: string) {
  return scoped<OverviewPayload>("overview.json", "overview", carrier);
}

export async function getNetwork(carrier?: string) {
  return scoped<NetworkPayload>("network.json", "network", carrier);
}

export async function getRoutes(carrier?: string) {
  return scoped<RoutesPayload>("routes.json", "routes", carrier);
}

export async function getFacets() {
  return readJson<{
    carriers: string[];
    origins: string[];
    destinations: string[];
    bands: string[];
  }>("facets.json");
}

export async function getModel() {
  return readJson<ModelPayload>("model.json");
}

export async function getGovernance() {
  return readJson<GovernancePayload>("governance.json");
}

export async function getFlights(carrier?: string) {
  const all = await readJson<{ total: number; items: FlightRecord[] }>(
    "flights.json",
  );
  if (!carrier) return all;
  const items = all.items.filter((f) => f.carrier === carrier);
  return { total: items.length, items };
}

export async function getFlight(flightId: string): Promise<FlightRecord | null> {
  const all = await readJson<{ total: number; items: FlightRecord[] }>(
    "flights.json",
  );
  return all.items.find((f) => f.flight_id === flightId) ?? null;
}

export async function getCarriers(): Promise<CarrierDirectoryEntry[]> {
  const data = await readJson<{ carriers: CarrierDirectoryEntry[] }>(
    "carriers.json",
  );
  return data.carriers;
}
