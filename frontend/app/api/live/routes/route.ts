import { NextResponse } from "next/server";
import { routesFromPool } from "@/lib/aggregate";
import { getLivePool } from "@/lib/live-pool";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const carrier = url.searchParams.get("carrier")?.toUpperCase() || undefined;
  const topK = Number(url.searchParams.get("top_k") ?? "60");
  const pool = await getLivePool({ carrier, limit: 2000 });
  return NextResponse.json(routesFromPool(pool.items, carrier, topK), {
    headers: { "cache-control": "public, max-age=60, s-maxage=120" },
  });
}
