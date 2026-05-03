import { NextResponse } from "next/server";
import { carriersFromPool, facetsFromPool } from "@/lib/aggregate";
import { getLivePool } from "@/lib/live-pool";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const { items, source, fetched_at } = await getLivePool();
  const carriers = carriersFromPool(items);
  const facets = facetsFromPool(items);
  return NextResponse.json(
    { carriers, facets, source, fetched_at },
    { headers: { "cache-control": "public, max-age=60, s-maxage=120" } },
  );
}
