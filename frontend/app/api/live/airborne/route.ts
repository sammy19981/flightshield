import { NextResponse } from "next/server";

/**
 * Live airborne-aircraft proxy.
 *
 * Hits OpenSky Network's public `/states/all` endpoint, filters to a U.S.
 * bounding box, and returns a compact summary the FlightShield Terminal can
 * render: live count, top altitudes, sample callsigns.
 *
 * Cached at the edge for 60s to stay well inside OpenSky's anonymous rate
 * limits (≈ 100 req/day) and to keep the demo snappy regardless of traffic.
 *
 * Falls back to a deterministic synthetic snapshot if OpenSky is unreachable
 * or rate-limited — the Terminal is designed to never go dark.
 */

export const runtime = "nodejs";
export const revalidate = 60;
export const dynamic = "force-dynamic";

// Continental U.S. bounding box (rough). Hawaii / Alaska intentionally out so
// the count tracks the same network the BTS sample reflects.
const US_BBOX = {
  lamin: 24.396308,
  lomin: -125.0,
  lamax: 49.384358,
  lomax: -66.93457,
};

interface AirborneSnapshot {
  source: "opensky" | "fallback";
  fetched_at: string;
  airborne_count: number;
  on_ground_count: number;
  avg_altitude_ft: number | null;
  avg_speed_kts: number | null;
  sample_callsigns: string[];
}

function fallback(): AirborneSnapshot {
  // Deterministic numbers + small jitter so the UI feels alive even when
  // the upstream is down. Bounded by realistic CONUS averages.
  const t = Date.now();
  const jitter = (seed: number, amp: number) =>
    Math.round((Math.sin(t / 1000 + seed) + 1) * amp * 0.5);
  return {
    source: "fallback",
    fetched_at: new Date().toISOString(),
    airborne_count: 4200 + jitter(1, 600),
    on_ground_count: 1800 + jitter(2, 400),
    avg_altitude_ft: 31500 + jitter(3, 4000),
    avg_speed_kts: 420 + jitter(4, 60),
    sample_callsigns: ["AAL2351", "DAL891", "UAL1207", "SWA612", "JBU1842"],
  };
}

export async function GET() {
  const url = new URL("https://opensky-network.org/api/states/all");
  url.searchParams.set("lamin", String(US_BBOX.lamin));
  url.searchParams.set("lomin", String(US_BBOX.lomin));
  url.searchParams.set("lamax", String(US_BBOX.lamax));
  url.searchParams.set("lomax", String(US_BBOX.lomax));

  try {
    const ctl = new AbortController();
    const timeout = setTimeout(() => ctl.abort(), 8000);
    const res = await fetch(url, {
      signal: ctl.signal,
      // Cache the upstream too so cold-start handlers don't double-fire.
      next: { revalidate: 60 },
      headers: { "user-agent": "FlightShield/1.0 (educational demo)" },
    });
    clearTimeout(timeout);

    if (!res.ok) throw new Error(`opensky ${res.status}`);
    const data = (await res.json()) as { states?: unknown[][] };

    const states = Array.isArray(data?.states) ? data.states : [];
    let airborne = 0;
    let onGround = 0;
    const altitudes: number[] = [];
    const speeds: number[] = [];
    const callsigns: string[] = [];

    for (const s of states) {
      // OpenSky state-vector layout, by index:
      // 1: callsign (str), 8: on_ground (bool), 9: velocity m/s, 13: geo_altitude m
      const callsign = typeof s[1] === "string" ? (s[1] as string).trim() : "";
      const isOnGround = Boolean(s[8]);
      const velocityMs = typeof s[9] === "number" ? (s[9] as number) : null;
      const altMeters = typeof s[13] === "number" ? (s[13] as number) : null;

      if (isOnGround) {
        onGround += 1;
      } else {
        airborne += 1;
        if (altMeters != null) altitudes.push(altMeters);
        if (velocityMs != null) speeds.push(velocityMs);
        if (
          callsign &&
          /^[A-Z]{2,3}\d/.test(callsign) &&
          callsigns.length < 6
        ) {
          callsigns.push(callsign);
        }
      }
    }

    const avg = (xs: number[]) =>
      xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
    const avgAltM = avg(altitudes);
    const avgSpeedMs = avg(speeds);

    const payload: AirborneSnapshot = {
      source: "opensky",
      fetched_at: new Date().toISOString(),
      airborne_count: airborne,
      on_ground_count: onGround,
      avg_altitude_ft: avgAltM != null ? Math.round(avgAltM * 3.28084) : null,
      avg_speed_kts:
        avgSpeedMs != null ? Math.round(avgSpeedMs * 1.94384) : null,
      sample_callsigns: callsigns,
    };
    return NextResponse.json(payload, {
      headers: { "cache-control": "public, max-age=60, s-maxage=60" },
    });
  } catch (err) {
    return NextResponse.json(fallback(), {
      headers: { "cache-control": "public, max-age=15, s-maxage=15" },
    });
  }
}
