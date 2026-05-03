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
import {
  carriersFromPool,
  facetsFromPool,
  networkFromPool,
  overviewFromPool,
  routesFromPool,
} from "./aggregate";
import { getLivePool, getLivePoolFor } from "./live-pool";

/**
 * Page-level data loaders.
 *
 * These run on the server during page rendering. They call the in-process
 * live-pool source directly, no HTTP-to-self. The pool itself memoises
 * upstream OpenSky calls and falls back to a synthetic pool when OpenSky
 * is rate-limited, so the UI is never empty.
 */

export async function getOverview(carrier?: string): Promise<OverviewPayload> {
  const { items } = await getLivePoolFor(carrier);
  return overviewFromPool(items, carrier);
}

export async function getNetwork(carrier?: string): Promise<NetworkPayload> {
  const { items } = await getLivePoolFor(carrier);
  return networkFromPool(items, carrier);
}

export async function getRoutes(carrier?: string): Promise<RoutesPayload> {
  const { items } = await getLivePoolFor(carrier);
  return routesFromPool(items, carrier);
}

export async function getFacets() {
  const { items } = await getLivePool();
  return facetsFromPool(items);
}

export async function getCarriers(): Promise<CarrierDirectoryEntry[]> {
  const { items } = await getLivePool();
  return carriersFromPool(items);
}

export async function getFlights(carrier?: string) {
  const { items } = await getLivePoolFor(carrier);
  return { total: items.length, items };
}

export async function getFlight(flightId: string): Promise<FlightRecord | null> {
  const { items } = await getLivePool();
  return items.find((f) => f.flight_id === flightId) ?? null;
}

export async function getModel(): Promise<ModelPayload> {
  return MODEL_PAYLOAD;
}

export async function getGovernance(): Promise<GovernancePayload> {
  return GOVERNANCE_PAYLOAD;
}
