import { NextResponse } from "next/server";
import { routesFromPool } from "@/lib/aggregate";
import { getLivePoolFor } from "@/lib/live-pool";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const carrier = url.searchParams.get("carrier")?.toUpperCase() || undefined;
  const topK = Number(url.searchParams.get("top_k") ?? "60");
  const { items, source, fetched_at } = await getLivePoolFor(carrier);
  return NextResponse.json(
    { ...routesFromPool(items, carrier, topK), source, fetched_at },
    { headers: { "cache-control": "public, max-age=60, s-maxage=120" } },
  );
}
