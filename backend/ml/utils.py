"""Shared constants, paths, and small helper functions for FlightShield."""
from __future__ import annotations

from pathlib import Path
from typing import List, Optional

# ----------------------------------------------------------------------------
# Paths
# ----------------------------------------------------------------------------
# backend/ml/utils.py  →  parents[1] == backend/, parents[2] == repo root
BACKEND_ROOT = Path(__file__).resolve().parents[1]
PROJECT_ROOT = BACKEND_ROOT.parent
DATA_DIR = PROJECT_ROOT / "data"
ARTIFACTS_DIR = BACKEND_ROOT / "artifacts"
PUBLIC_API_DIR = PROJECT_ROOT / "frontend" / "public" / "api"

# Back-compat aliases — training pipeline was originally written to these names.
MODELS_DIR = ARTIFACTS_DIR
OUTPUTS_DIR = ARTIFACTS_DIR

# Default raw data filename written by the BTS On-Time Marketing dataset.
RAW_CSV_NAME = "T_ONTIME_MARKETING.csv"
RAW_ZIP_GLOB = "T_ONTIME_MARKETING*.zip"

MODEL_FILE = ARTIFACTS_DIR / "flightshield_model.joblib"
METRICS_FILE = ARTIFACTS_DIR / "metrics.json"
FEATURE_IMPORTANCE_FILE = ARTIFACTS_DIR / "feature_importance.csv"
SCORED_SAMPLE_FILE = ARTIFACTS_DIR / "scored_sample.parquet"

for _d in (DATA_DIR, ARTIFACTS_DIR):
    _d.mkdir(parents=True, exist_ok=True)


# ----------------------------------------------------------------------------
# Schema: which columns are safe to use as predictors
# ----------------------------------------------------------------------------
# Columns that are known BEFORE departure (schedule + routing context only).
# These are the only columns the production model is allowed to consume.
SAFE_RAW_COLUMNS = [
    "FL_DATE",
    "MONTH",
    "DAY_OF_MONTH",
    "DAY_OF_WEEK",
    "MKT_UNIQUE_CARRIER",
    "MKT_CARRIER_FL_NUM",
    "ORIGIN",
    "ORIGIN_CITY_NAME",
    "ORIGIN_STATE_ABR",
    "DEST",
    "DEST_CITY_NAME",
    "DEST_STATE_ABR",
    "CRS_DEP_TIME",
    "CRS_ARR_TIME",
    "DEP_TIME_BLK",
    "ARR_TIME_BLK",
    "CRS_ELAPSED_TIME",
    "DISTANCE",
    "DISTANCE_GROUP",
]

# Columns that describe the OUTCOME of the flight. These are read so we can
# build the training target, but they MUST NOT be used as features.
TARGET_RAW_COLUMNS = ["CANCELLED", "ARR_DEL15", "DEP_DEL15", "ARR_DELAY_NEW"]

# Anything that is recorded after departure / arrival – explicitly forbidden
# from being used as a model feature. Listed for documentation + safety check.
LEAKY_COLUMNS = {
    "DEP_TIME", "DEP_DELAY", "DEP_DELAY_NEW", "DEP_DEL15", "DEP_DELAY_GROUP",
    "TAXI_OUT", "WHEELS_OFF", "WHEELS_ON", "TAXI_IN",
    "ARR_TIME", "ARR_DELAY", "ARR_DELAY_NEW", "ARR_DEL15", "ARR_DELAY_GROUP",
    "ACTUAL_ELAPSED_TIME", "AIR_TIME",
    "CARRIER_DELAY", "WEATHER_DELAY", "NAS_DELAY",
    "SECURITY_DELAY", "LATE_AIRCRAFT_DELAY",
    "CANCELLATION_CODE", "DIVERTED",
    "FIRST_DEP_TIME", "TOTAL_ADD_GTIME", "LONGEST_ADD_GTIME",
}

ALL_COLUMNS_TO_LOAD = SAFE_RAW_COLUMNS + TARGET_RAW_COLUMNS


# ----------------------------------------------------------------------------
# Risk band thresholds (final probability → business label)
# ----------------------------------------------------------------------------
RISK_BAND_THRESHOLDS = {
    "Low": (0.00, 0.20),
    "Medium": (0.20, 0.45),
    "High": (0.45, 1.01),
}


def risk_band(prob: float) -> str:
    """Convert a probability into a Low / Medium / High band."""
    if prob is None:
        return "Unknown"
    for label, (lo, hi) in RISK_BAND_THRESHOLDS.items():
        if lo <= prob < hi:
            return label
    return "High"


def time_block_from_hhmm(hhmm) -> str:
    """Convert an HHMM integer (e.g. 1435) into a coarse time-of-day block."""
    try:
        h = int(float(hhmm)) // 100
    except Exception:
        return "Unknown"
    if 5 <= h < 9:
        return "Early Morning"
    if 9 <= h < 12:
        return "Morning"
    if 12 <= h < 15:
        return "Midday"
    if 15 <= h < 18:
        return "Afternoon"
    if 18 <= h < 21:
        return "Evening"
    return "Night / Red-eye"


# ----------------------------------------------------------------------------
# Operational note generation (deterministic, template-based)
# ----------------------------------------------------------------------------
def generate_operational_note(
    risk_score: float,
    band: str,
    top_factors: Optional[List[str]] = None,
    cancel_score: Optional[float] = None,
) -> str:
    """Produce a short human-readable note for ops teams.

    Deterministic & template-based so the app works fully offline. Can be
    swapped for an LLM call later via the OPENAI/ANTHROPIC env vars.
    """
    factors = top_factors or []
    factors_text = ", ".join(factors[:3]) if factors else "scheduled context"

    if band == "High":
        head = (
            f"HIGH disruption risk ({risk_score:.0%}). "
            f"Driven by {factors_text}. "
            "Assign a coordinator, pre-stage gate and rebooking support, "
            "and prepare proactive passenger notifications."
        )
    elif band == "Medium":
        head = (
            f"Elevated disruption risk ({risk_score:.0%}). "
            f"Key signals: {factors_text}. "
            "Keep this flight on the active watchlist, confirm crew/aircraft "
            "readiness, and review downstream connection exposure."
        )
    else:
        head = (
            f"Low disruption risk ({risk_score:.0%}). "
            "No proactive action required, continue routine monitoring."
        )

    if cancel_score is not None and cancel_score >= 0.15:
        head += (
            f" Cancellation probability also elevated ({cancel_score:.0%}); "
            "review recovery options and rebooking watchlist."
        )

    head += " (Decision support only — human review required before action.)"
    return head


def format_hhmm(value) -> str:
    """Format a 4-digit HHMM into HH:MM, robust to floats and NaNs."""
    try:
        v = int(float(value))
    except Exception:
        return "—"
    h, m = v // 100, v % 100
    return f"{h:02d}:{m:02d}"
