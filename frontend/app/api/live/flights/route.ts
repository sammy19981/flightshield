import { NextResponse } from "next/server";
import { getLivePoolFor } from "@/lib/live-pool";

/**
 * Live flight pool, scored. Returns the same data structure as before;
 * the work happens in lib/live-pool. This route handler is now a thin
 * shape over the shared source so we never make HTTP calls back to
 * ourselves.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const carrier = url.searchParams.get("carrier")?.toUpperCase() || undefined;
  const limit = Number(url.searchParams.get("limit") ?? "500");

  const { items, source, fetched_at } = await getLivePoolFor(carrier);
  const sliced = items.slice(0, Math.max(1, Math.min(2000, limit)));

  return NextResponse.json(
    {
      total: items.length,
      pool_size: items.length,
      source,
      fetched_at,
      items: sliced,
    },
    { headers: { "cache-control": "public, max-age=60, s-maxage=120" } },
  );
}
