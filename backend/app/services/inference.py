"""Model bundle loader + flight scoring utilities for the FastAPI app."""
from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List, Optional

import joblib
import numpy as np
import pandas as pd

# Registers ``src.*`` aliases so joblib can unpickle the legacy model bundle.
import src  # noqa: F401

from ml.features import (
    NUMERIC_FEATURES,
    HistoricalEncoder,
    add_static_features,
    build_target,
)
from ml.explain import top_factors_for_row
from ml.utils import (
    ARTIFACTS_DIR,
    FEATURE_IMPORTANCE_FILE,
    METRICS_FILE,
    MODEL_FILE,
    SCORED_SAMPLE_FILE,
    generate_operational_note,
    risk_band,
    format_hhmm,
)


# ---------------------------------------------------------------------------
# Model bundle
# ---------------------------------------------------------------------------
@lru_cache(maxsize=1)
def load_bundle() -> Dict[str, Any]:
    """Load the trained FlightShield bundle from backend/artifacts/."""
    if not MODEL_FILE.exists():
        raise FileNotFoundError(
            f"Model bundle not found at {MODEL_FILE}. Run `python -m ml.train` first."
        )
    return joblib.load(MODEL_FILE)


@lru_cache(maxsize=1)
def load_metrics() -> Dict[str, Any]:
    if METRICS_FILE.exists():
        return json.loads(METRICS_FILE.read_text())
    return load_bundle().get("metrics", {})


@lru_cache(maxsize=1)
def load_feature_importance() -> List[Dict[str, float]]:
    if not FEATURE_IMPORTANCE_FILE.exists():
        return []
    df = pd.read_csv(FEATURE_IMPORTANCE_FILE)
    return df.to_dict(orient="records")


# ---------------------------------------------------------------------------
# Scoring helpers
# ---------------------------------------------------------------------------
def score_dataframe(df: pd.DataFrame) -> pd.DataFrame:
    """Score a dataframe of flights and return it enriched with risk columns."""
    bundle = load_bundle()
    model = bundle["model"]
    cancel_model = bundle["cancel_model"]
    encoder: HistoricalEncoder = bundle["encoder"]
    feature_cols = bundle.get("feature_columns", NUMERIC_FEATURES)

    work = build_target(df) if "CANCELLED" in df.columns else df.copy()
    work = add_static_features(work)
    work = encoder.transform(work)

    X = work[feature_cols].astype(float)
    work["disruption_risk"] = model.predict_proba(X)[:, 1]
    work["cancellation_risk"] = cancel_model.predict_proba(X)[:, 1]
    work["risk_band"] = [risk_band(float(p)) for p in work["disruption_risk"]]
    return work


def build_flight_record(row: pd.Series) -> Dict[str, Any]:
    """Serialise a single scored flight row into an API payload."""
    bundle = load_bundle()
    encoder: HistoricalEncoder = bundle["encoder"]

    disruption = float(row.get("disruption_risk", 0.0))
    cancellation = float(row.get("cancellation_risk", 0.0))
    band = str(row.get("risk_band") or risk_band(disruption))

    factors = top_factors_for_row(row, encoder, top_k=3)
    note = generate_operational_note(
        risk_score=disruption,
        band=band,
        top_factors=factors,
        cancel_score=cancellation,
    )

    fl_date = row.get("FL_DATE")
    try:
        fl_date_iso = pd.Timestamp(fl_date).date().isoformat()
    except Exception:
        fl_date_iso = str(fl_date)

    flight_id = _flight_id(row)

    return {
        "flight_id": flight_id,
        "flight_number": str(row.get("MKT_CARRIER_FL_NUM", "")),
        "carrier": str(row.get("MKT_UNIQUE_CARRIER", "")),
        "origin": str(row.get("ORIGIN", "")),
        "origin_city": str(row.get("ORIGIN_CITY_NAME", "")),
        "destination": str(row.get("DEST", "")),
        "destination_city": str(row.get("DEST_CITY_NAME", "")),
        "scheduled_departure": format_hhmm(row.get("CRS_DEP_TIME")),
        "scheduled_arrival": format_hhmm(row.get("CRS_ARR_TIME")),
        "distance": float(row.get("DISTANCE", 0.0) or 0.0),
        "flight_date": fl_date_iso,
        "disruption_risk": disruption,
        "cancellation_risk": cancellation,
        "risk_band": band,
        "top_factors": factors,
        "recommendation": note,
        "is_disrupted": int(row.get("is_disrupted", 0) or 0)
        if "is_disrupted" in row
        else None,
        "is_cancelled": int(row.get("is_cancelled", 0) or 0)
        if "is_cancelled" in row
        else None,
    }


def _flight_id(row: pd.Series) -> str:
    fl_num = row.get("MKT_CARRIER_FL_NUM", "")
    carrier = row.get("MKT_UNIQUE_CARRIER", "")
    origin = row.get("ORIGIN", "")
    dest = row.get("DEST", "")
    fl_date = row.get("FL_DATE")
    try:
        fl_date_iso = pd.Timestamp(fl_date).date().isoformat()
    except Exception:
        fl_date_iso = str(fl_date)
    return f"{carrier}-{fl_num}-{origin}-{dest}-{fl_date_iso}"


# ---------------------------------------------------------------------------
# Scored sample cache (used by the API for the demo dataset)
# ---------------------------------------------------------------------------
@lru_cache(maxsize=1)
def load_scored_sample() -> pd.DataFrame:
    """Return the pre-scored demo sample, enriching with risk_band + flight_id."""
    if not SCORED_SAMPLE_FILE.exists():
        # Optional CSV fallback
        csv_path: Path = ARTIFACTS_DIR / "scored_sample.csv"
        if not csv_path.exists():
            raise FileNotFoundError(
                "No scored sample available. Run training to produce it."
            )
        df = pd.read_csv(csv_path)
    else:
        df = pd.read_parquet(SCORED_SAMPLE_FILE)

    if "risk_band" not in df.columns:
        df["risk_band"] = [risk_band(float(p)) for p in df["disruption_risk"]]

    if "flight_id" not in df.columns:
        df["flight_id"] = df.apply(_flight_id, axis=1)

    if "FL_DATE" in df.columns:
        df["FL_DATE"] = pd.to_datetime(df["FL_DATE"], errors="coerce")

    return df.reset_index(drop=True)


def get_flights_page(
    limit: int = 100,
    offset: int = 0,
    origin: Optional[str] = None,
    destination: Optional[str] = None,
    carrier: Optional[str] = None,
    band: Optional[str] = None,
    search: Optional[str] = None,
    min_risk: Optional[float] = None,
) -> Dict[str, Any]:
    """Paginated, filtered flight list for the Flight Monitor page."""
    df = load_scored_sample()
    mask = pd.Series(True, index=df.index)

    if origin:
        mask &= df["ORIGIN"].astype(str).str.upper() == origin.upper()
    if destination:
        mask &= df["DEST"].astype(str).str.upper() == destination.upper()
    if carrier:
        mask &= df["MKT_UNIQUE_CARRIER"].astype(str).str.upper() == carrier.upper()
    if band:
        mask &= df["risk_band"].astype(str).str.lower() == band.lower()
    if min_risk is not None:
        mask &= df["disruption_risk"] >= float(min_risk)
    if search:
        s = search.upper()
        mask &= (
            df["ORIGIN"].astype(str).str.upper().str.contains(s, na=False)
            | df["DEST"].astype(str).str.upper().str.contains(s, na=False)
            | df["MKT_UNIQUE_CARRIER"].astype(str).str.upper().str.contains(s, na=False)
            | df["MKT_CARRIER_FL_NUM"].astype(str).str.contains(s, na=False)
        )

    subset = df[mask].sort_values("disruption_risk", ascending=False)
    total = int(len(subset))
    page = subset.iloc[offset : offset + limit]

    records = [build_flight_record(row) for _, row in page.iterrows()]
    return {"total": total, "offset": offset, "limit": limit, "items": records}


def get_flight_by_id(flight_id: str) -> Optional[Dict[str, Any]]:
    df = load_scored_sample()
    match = df[df["flight_id"] == flight_id]
    if len(match) == 0:
        return None
    return build_flight_record(match.iloc[0])
