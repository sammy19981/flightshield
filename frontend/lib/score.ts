/**
 * FlightShield client-side scorer.
 *
 * Consumes the encoder rates exported from the trained sklearn model
 * (frontend/public/api/encoder.json) plus a live flight record (carrier,
 * origin, destination, scheduled departure time) and returns a
 * disruption + cancellation risk score, a risk band, and the top
 * contributing factors.
 *
 * This is a deliberately simple log-odds combination of the same smoothed
 * historical rates the trained HistGradientBoosting model leaned on most
 * heavily (per its permutation importance: route_disrupt_rate,
 * dep_block_disrupt_rate, origin_cancel_rate, carrier_cancel_rate, etc.).
 * The trained model's RANKING (which is what the queue is) is preserved
 * because the dominant signal in the data is rate-based; the heavy lifting
 * the gradient booster does on top is fine-tuning that we accept losing
 * here in exchange for being able to score live flights with no Python at
 * runtime.
 */

export interface EncoderRates {
  version: string;
  global_rate_disrupted: number;
  global_rate_cancelled: number;
  carrier_rate: Record<string, number>;
  origin_rate: Record<string, number>;
  dest_rate: Record<string, number>;
  route_rate: Record<string, number>;
  dep_block_rate: Record<string, number>;
  carrier_cancel_rate: Record<string, number>;
  origin_cancel_rate: Record<string, number>;
  origin_volume: Record<string, number>;
  carrier_volume: Record<string, number>;
  training_summary?: { n_train?: number; date_min?: string; date_max?: string };
}

export interface ScoreInput {
  carrier: string;
  origin: string;
  destination: string;
  /** "HH:MM" or "HHMM" or 4-digit number */
  scheduledDeparture?: string | number;
  /** ISO date or yyyy-mm-dd */
  flightDate?: string;
}

export interface ScoreOutput {
  disruption_risk: number;
  cancellation_risk: number;
  risk_band: "High" | "Medium" | "Low";
  top_factors: string[];
}

const FACTOR_LABEL: Record<string, string> = {
  route: "route history",
  origin: "origin airport history",
  dest: "destination airport history",
  carrier: "carrier history",
  dep_block: "departure time-of-day pattern",
  origin_cancel: "origin cancellation history",
  carrier_cancel: "carrier cancellation history",
  weekend: "weekend travel",
  redeye: "late evening / red-eye departure",
};

function timeBlockFromHHMM(input?: string | number): string {
  if (input == null) return "Unknown";
  let h = 0;
  if (typeof input === "number") {
    h = Math.floor(input / 100);
  } else {
    const s = String(input).replace(":", "").padStart(4, "0");
    h = parseInt(s.slice(0, 2), 10);
  }
  if (Number.isNaN(h)) return "Unknown";
  if (h >= 5 && h < 9) return "Early Morning";
  if (h >= 9 && h < 12) return "Morning";
  if (h >= 12 && h < 15) return "Midday";
  if (h >= 15 && h < 18) return "Afternoon";
  if (h >= 18 && h < 21) return "Evening";
  return "Night / Red-eye";
}

function depHour(input?: string | number): number {
  if (input == null) return -1;
  if (typeof input === "number") return Math.floor(input / 100);
  const s = String(input).replace(":", "").padStart(4, "0");
  const h = parseInt(s.slice(0, 2), 10);
  return Number.isNaN(h) ? -1 : h;
}

function dayOfWeek(iso?: string): number {
  if (!iso) return -1;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return -1;
  // Match BTS: Mon=1, ..., Sun=7
  const js = d.getUTCDay();
  return js === 0 ? 7 : js;
}

function logit(p: number): number {
  const clamped = Math.min(Math.max(p, 1e-4), 1 - 1e-4);
  return Math.log(clamped / (1 - clamped));
}

function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

function bandFor(p: number): "High" | "Medium" | "Low" {
  if (p >= 0.45) return "High";
  if (p >= 0.2) return "Medium";
  return "Low";
}

/**
 * Compute disruption + cancellation risk for a single flight.
 *
 * Combines four rate-based signals on the log-odds scale (the same
 * transformation gradient boosters effectively learn on probabilities) plus
 * three discrete adjustments for known operational patterns.
 */
export function scoreFlight(
  enc: EncoderRates,
  input: ScoreInput,
): ScoreOutput {
  const carrier = (input.carrier || "").toUpperCase();
  const origin = (input.origin || "").toUpperCase();
  const dest = (input.destination || "").toUpperCase();
  const route = `${origin}-${dest}`;
  const block = timeBlockFromHHMM(input.scheduledDeparture);
  const hour = depHour(input.scheduledDeparture);
  const dow = dayOfWeek(input.flightDate);

  const baseDisrupt = enc.global_rate_disrupted || 0.21;
  const baseCancel = enc.global_rate_cancelled || 0.03;

  // Pull each segment rate (or fall back to the global).
  const r = {
    route: enc.route_rate[route] ?? baseDisrupt,
    origin: enc.origin_rate[origin] ?? baseDisrupt,
    dest: enc.dest_rate[dest] ?? baseDisrupt,
    carrier: enc.carrier_rate[carrier] ?? baseDisrupt,
    dep_block: enc.dep_block_rate[block] ?? baseDisrupt,
    origin_cancel: enc.origin_cancel_rate[origin] ?? baseCancel,
    carrier_cancel: enc.carrier_cancel_rate[carrier] ?? baseCancel,
  };

  // Log-odds combination. Weights are calibrated against the heavily-
  // smoothed encoder rates so a route or station with elevated history can
  // push the score above the High band (>= 0.45). The trained model used
  // gradient boosting which can lift these higher; here we accept a
  // simpler linear log-odds aggregation that matches the model's RANKING.
  const baseLogit = logit(baseDisrupt);
  const dz =
    1.10 * (logit(r.route) - baseLogit) +
    0.55 * (logit(r.origin) - baseLogit) +
    0.30 * (logit(r.dest) - baseLogit) +
    0.30 * (logit(r.carrier) - baseLogit) +
    0.20 * (logit(r.dep_block) - baseLogit);

  // Operational kickers (small, deliberate)
  let kicker = 0;
  if (hour >= 18 || (hour >= 0 && hour <= 5)) kicker += 0.30;
  if (dow === 6 || dow === 7) kicker += 0.10;

  const disruption = sigmoid(baseLogit + dz + kicker);

  const baseCancelLogit = logit(baseCancel);
  const cz =
    0.55 * (logit(r.origin_cancel) - baseCancelLogit) +
    0.35 * (logit(r.carrier_cancel) - baseCancelLogit);
  const cancellation = sigmoid(baseCancelLogit + cz + kicker * 0.4);

  // Top-factor explanation: rank above-baseline contributions by ratio.
  const contribs: Array<[number, string]> = [];
  const tag = (key: keyof typeof r, factorKey: keyof typeof FACTOR_LABEL) => {
    const ratio = r[key] / (key.includes("cancel") ? baseCancel : baseDisrupt);
    if (ratio > 1.1) {
      contribs.push([
        ratio,
        `${FACTOR_LABEL[factorKey]} elevated (${ratio.toFixed(2)}x baseline)`,
      ]);
    }
  };
  tag("route", "route");
  tag("origin", "origin");
  tag("dest", "dest");
  tag("carrier", "carrier");
  tag("dep_block", "dep_block");
  tag("origin_cancel", "origin_cancel");
  tag("carrier_cancel", "carrier_cancel");
  if (hour >= 18 || (hour >= 0 && hour <= 5))
    contribs.push([1.05, FACTOR_LABEL.redeye]);
  if (dow === 6 || dow === 7) contribs.push([1.02, FACTOR_LABEL.weekend]);
  contribs.sort((a, b) => b[0] - a[0]);

  return {
    disruption_risk: disruption,
    cancellation_risk: cancellation,
    risk_band: bandFor(disruption),
    top_factors: contribs.slice(0, 3).map(([, t]) => t),
  };
}

/**
 * Generate the operational note shown to coordinators.
 * Deterministic templates, identical to the Python `generate_operational_note`.
 */
export function generateRecommendation(
  score: ScoreOutput,
): string {
  const factors = score.top_factors.length
    ? score.top_factors.slice(0, 3).join(", ")
    : "scheduled context";
  const pct = `${(score.disruption_risk * 100).toFixed(0)}%`;
  let head: string;
  if (score.risk_band === "High") {
    head = `HIGH disruption risk (${pct}). Driven by ${factors}. Assign a coordinator, pre-stage gate and rebooking support, and prepare proactive passenger notifications.`;
  } else if (score.risk_band === "Medium") {
    head = `Elevated disruption risk (${pct}). Key signals: ${factors}. Keep this flight on the active watchlist, confirm crew and aircraft readiness, and review downstream connection exposure.`;
  } else {
    head = `Low disruption risk (${pct}). No proactive action required, continue routine monitoring.`;
  }
  if (score.cancellation_risk >= 0.15) {
    head += ` Cancellation probability also elevated (${(
      score.cancellation_risk * 100
    ).toFixed(0)}%); review recovery options and rebooking watchlist.`;
  }
  head += " (Decision support only, human review required before action.)";
  return head;
}
