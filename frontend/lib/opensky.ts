/**
 * OpenSky helpers for the FlightShield realtime backend.
 *
 * The Terminal pulls live flight records from OpenSky's public REST endpoints
 * and scores them client-side with the exported encoder rates. This module
 * isolates the upstream wire format and the small set of mappings we need
 * (ICAO callsign prefix to IATA carrier code, ICAO airport to IATA, etc.).
 */

import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import type { EncoderRates } from "./score";

export interface OpenSkyFlight {
  /** Lowercase aircraft icao24 identifier. */
  icao24: string;
  /** Trimmed callsign, e.g. "AAL2351". */
  callsign: string;
  /** Estimated departure airport ICAO (e.g. "KORD"). May be null. */
  estDepartureAirport: string | null;
  estArrivalAirport: string | null;
  firstSeen: number; // unix
  lastSeen: number;
}

export interface ScoredLiveFlight {
  flight_id: string;
  flight_number: string;
  carrier: string;
  origin: string;
  origin_city: string;
  destination: string;
  destination_city: string;
  scheduled_departure: string; // HH:MM (derived from firstSeen)
  scheduled_arrival: string;
  distance: number; // miles, derived from airport pair (best-effort)
  flight_date: string;
  disruption_risk: number;
  cancellation_risk: number;
  risk_band: "High" | "Medium" | "Low";
  top_factors: string[];
  recommendation: string;
  is_disrupted: number | null;
  is_cancelled: number | null;
  /** Raw OpenSky firstSeen for downstream temporal logic. */
  first_seen_unix: number;
}

// ICAO callsign prefix to IATA marketing carrier code. Major US airlines +
// the regionals that show up most in OpenSky departure feeds.
export const CALLSIGN_TO_IATA: Record<string, string> = {
  AAL: "AA",
  UAL: "UA",
  DAL: "DL",
  SWA: "WN",
  ASA: "AS",
  JBU: "B6",
  NKS: "NK",
  FFT: "F9",
  HAL: "HA",
  AAY: "G4",
  // Common regional partners are mapped to their mainline marketing carrier
  // because the BTS marketing-carrier dataset rolls them up the same way.
  ENY: "AA",
  RPA: "AA",
  EJA: "AA",
  PDT: "AA",
  EDV: "DL",
  GJS: "DL",
  SKW: "DL",
  ASH: "UA",
  CPZ: "UA",
  GTI: "UA",
  TCF: "WN",
};

// ICAO airport to IATA + city. Limited to airports we surface from
// /flights/departure plus their realistic destinations. Unknown airports
// fall back to stripping the leading "K" and showing "(unknown)".
export const ICAO_TO_AIRPORT: Record<string, { iata: string; city: string }> = {
  KATL: { iata: "ATL", city: "Atlanta, GA" },
  KORD: { iata: "ORD", city: "Chicago, IL" },
  KDFW: { iata: "DFW", city: "Dallas/Fort Worth, TX" },
  KDEN: { iata: "DEN", city: "Denver, CO" },
  KLAX: { iata: "LAX", city: "Los Angeles, CA" },
  KJFK: { iata: "JFK", city: "New York, NY" },
  KSFO: { iata: "SFO", city: "San Francisco, CA" },
  KCLT: { iata: "CLT", city: "Charlotte, NC" },
  KIAH: { iata: "IAH", city: "Houston, TX" },
  KMSP: { iata: "MSP", city: "Minneapolis, MN" },
  KLAS: { iata: "LAS", city: "Las Vegas, NV" },
  KMIA: { iata: "MIA", city: "Miami, FL" },
  KBOS: { iata: "BOS", city: "Boston, MA" },
  KEWR: { iata: "EWR", city: "Newark, NJ" },
  KSEA: { iata: "SEA", city: "Seattle, WA" },
  KMCO: { iata: "MCO", city: "Orlando, FL" },
  KPHX: { iata: "PHX", city: "Phoenix, AZ" },
  KPHL: { iata: "PHL", city: "Philadelphia, PA" },
  KLGA: { iata: "LGA", city: "New York, NY" },
  KFLL: { iata: "FLL", city: "Fort Lauderdale, FL" },
  KBWI: { iata: "BWI", city: "Baltimore, MD" },
  KDCA: { iata: "DCA", city: "Washington, DC" },
  KIAD: { iata: "IAD", city: "Washington, DC" },
  KSLC: { iata: "SLC", city: "Salt Lake City, UT" },
  KDTW: { iata: "DTW", city: "Detroit, MI" },
  KMDW: { iata: "MDW", city: "Chicago, IL" },
  KSAN: { iata: "SAN", city: "San Diego, CA" },
  KTPA: { iata: "TPA", city: "Tampa, FL" },
  KAUS: { iata: "AUS", city: "Austin, TX" },
  KPDX: { iata: "PDX", city: "Portland, OR" },
  KSTL: { iata: "STL", city: "St. Louis, MO" },
  KBNA: { iata: "BNA", city: "Nashville, TN" },
  KHOU: { iata: "HOU", city: "Houston, TX" },
  KSAT: { iata: "SAT", city: "San Antonio, TX" },
  KSJC: { iata: "SJC", city: "San Jose, CA" },
  KCVG: { iata: "CVG", city: "Cincinnati, OH" },
  KIND: { iata: "IND", city: "Indianapolis, IN" },
  KCMH: { iata: "CMH", city: "Columbus, OH" },
  KCLE: { iata: "CLE", city: "Cleveland, OH" },
  KMSY: { iata: "MSY", city: "New Orleans, LA" },
  KMEM: { iata: "MEM", city: "Memphis, TN" },
  KRDU: { iata: "RDU", city: "Raleigh, NC" },
  KPIT: { iata: "PIT", city: "Pittsburgh, PA" },
  KMKE: { iata: "MKE", city: "Milwaukee, WI" },
  KOAK: { iata: "OAK", city: "Oakland, CA" },
  KSMF: { iata: "SMF", city: "Sacramento, CA" },
  KRSW: { iata: "RSW", city: "Fort Myers, FL" },
  KPVD: { iata: "PVD", city: "Providence, RI" },
  KHNL: { iata: "HNL", city: "Honolulu, HI" },
  KOGG: { iata: "OGG", city: "Kahului, HI" },
  KKOA: { iata: "KOA", city: "Kona, HI" },
  KLIH: { iata: "LIH", city: "Lihue, HI" },
  KANC: { iata: "ANC", city: "Anchorage, AK" },
};

export function icaoToIata(icao: string | null | undefined): {
  iata: string;
  city: string;
} {
  if (!icao) return { iata: "", city: "" };
  const known = ICAO_TO_AIRPORT[icao.toUpperCase()];
  if (known) return known;
  // Best-effort fallback: drop leading "K" for U.S. airports.
  const fallback = icao.toUpperCase().startsWith("K")
    ? icao.toUpperCase().slice(1)
    : icao.toUpperCase();
  return { iata: fallback, city: "" };
}

export function carrierFromCallsign(cs: string): {
  iata: string;
  flightNumber: string;
} {
  const trimmed = (cs || "").toUpperCase().trim();
  const m = trimmed.match(/^([A-Z]{2,3})(\d+)/);
  if (!m) return { iata: "", flightNumber: trimmed };
  const prefix = m[1];
  const num = m[2];
  return { iata: CALLSIGN_TO_IATA[prefix] ?? prefix.slice(0, 2), flightNumber: num };
}

/** Hubs we poll for live departures. Kept tight to stay inside OpenSky's
 *  anonymous rate-limit budget while covering the majority of US flying. */
export const HUB_AIRPORTS_ICAO = [
  "KATL",
  "KORD",
  "KDFW",
  "KDEN",
  "KLAX",
  "KJFK",
  "KSFO",
  "KCLT",
  "KIAH",
  "KMSP",
  "KLAS",
  "KMIA",
];

/** Load the encoder once per process and memoise. Read directly from the
 *  filesystem (the file is bundled with the deploy). */
let cachedEncoder: EncoderRates | null = null;
export async function loadEncoder(): Promise<EncoderRates> {
  if (cachedEncoder) return cachedEncoder;
  const file = path.join(process.cwd(), "public", "api", "encoder.json");
  const raw = await fs.readFile(file, "utf-8");
  cachedEncoder = JSON.parse(raw) as EncoderRates;
  return cachedEncoder;
}

/** Format a unix timestamp as HH:MM in UTC (close enough for a global ops
 *  surface; the Terminal labels times as UTC explicitly). */
export function fmtHHMM(unix: number): string {
  if (!unix) return "";
  const d = new Date(unix * 1000);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(
    d.getUTCMinutes(),
  ).padStart(2, "0")}`;
}

export function fmtDate(unix: number): string {
  if (!unix) return "";
  const d = new Date(unix * 1000);
  return d.toISOString().slice(0, 10);
}

/** Crude great-circle distance estimate from approximate airport coordinates.
 *  For the demo we read off a small lookup; unknown pairs return 0 (cell
 *  renders "," in the UI). */
const AIRPORT_LATLNG: Record<string, [number, number]> = {
  ATL: [33.6407, -84.4277],
  ORD: [41.9742, -87.9073],
  DFW: [32.8998, -97.0403],
  DEN: [39.8561, -104.6737],
  LAX: [33.9416, -118.4085],
  JFK: [40.6413, -73.7781],
  SFO: [37.6213, -122.379],
  CLT: [35.214, -80.9431],
  IAH: [29.9902, -95.3368],
  MSP: [44.882, -93.2218],
  LAS: [36.084, -115.1537],
  MIA: [25.7959, -80.287],
  BOS: [42.3656, -71.0096],
  EWR: [40.6925, -74.1687],
  SEA: [47.4502, -122.3088],
  MCO: [28.4312, -81.3081],
  PHX: [33.4342, -112.0116],
  PHL: [39.8744, -75.2424],
  LGA: [40.7769, -73.874],
  FLL: [26.0726, -80.1527],
  BWI: [39.1754, -76.6683],
  DCA: [38.8512, -77.0402],
  IAD: [38.9531, -77.4565],
  SLC: [40.7899, -111.9791],
  DTW: [42.2162, -83.3554],
  MDW: [41.7868, -87.7522],
  SAN: [32.7338, -117.1933],
  HNL: [21.3187, -157.9224],
  OGG: [20.8986, -156.4305],
  ANC: [61.1744, -149.9962],
  AUS: [30.1945, -97.6699],
  PDX: [45.5887, -122.5975],
  STL: [38.7487, -90.37],
  BNA: [36.1245, -86.6782],
  HOU: [29.6454, -95.2789],
  TPA: [27.9755, -82.5332],
  RDU: [35.8776, -78.7875],
  CVG: [39.0533, -84.6630],
};

export function estimateDistanceMi(originIata: string, destIata: string): number {
  const a = AIRPORT_LATLNG[originIata];
  const b = AIRPORT_LATLNG[destIata];
  if (!a || !b) return 0;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const [lat1, lng1] = a;
  const [lat2, lng2] = b;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
  // Earth radius in miles
  return Math.round(3958.8 * c);
}
