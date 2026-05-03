import { NextResponse } from "next/server";
import { carriersFromPool, facetsFromPool } from "@/lib/aggregate";
import { getLivePool } from "@/lib/live-pool";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const pool = await getLivePool({ limit: 2000 });
  const carriers = carriersFromPool(pool.items);
  const facets = facetsFromPool(pool.items);
  return NextResponse.json(
    { carriers, facets },
    { headers: { "cache-control": "public, max-age=60, s-maxage=120" } },
  );
}
