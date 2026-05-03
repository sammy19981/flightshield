/**
 * Server-side helper: returns the live scored-flight pool by calling the
 * /api/live/flights route handler (which itself memoises the OpenSky calls).
 *
 * The page-level loaders (lib/api.ts) go through here so every page reads
 * the same pool snapshot.
 */
import "server-only";
import type { ScoredLiveFlight } from "./opensky";

export interface LiveFlightsResponse {
  total: number;
  pool_size: number;
  window_hours: number;
  fetched_at: string;
  items: ScoredLiveFlight[];
}

function origin(): string {
  // VERCEL_URL is set on Vercel; otherwise default to localhost for dev/start.
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  const port = process.env.PORT ?? "3000";
  return `http://localhost:${port}`;
}

export async function getLivePool(opts?: {
  carrier?: string;
  limit?: number;
}): Promise<LiveFlightsResponse> {
  const url = new URL("/api/live/flights", origin());
  if (opts?.carrier) url.searchParams.set("carrier", opts.carrier);
  if (opts?.limit) url.searchParams.set("limit", String(opts.limit));

  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    return {
      total: 0,
      pool_size: 0,
      window_hours: 0,
      fetched_at: new Date().toISOString(),
      items: [],
    };
  }
  return (await res.json()) as LiveFlightsResponse;
}
