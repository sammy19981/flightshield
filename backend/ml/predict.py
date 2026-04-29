"""Inference helpers used by the Streamlit app."""
from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Optional

import joblib
import numpy as np
import pandas as pd

from .features import (
    NUMERIC_FEATURES,
    HistoricalEncoder,
    add_static_features,
    build_target,
)
from .utils import MODEL_FILE, generate_operational_note, risk_band


@lru_cache(maxsize=1)
def load_bundle(path: Optional[str] = None) -> dict:
    """Load the trained model bundle from disk (cached)."""
    p = Path(path) if path else MODEL_FILE
    if not p.exists():
        raise FileNotFoundError(
            f"No trained model at {p}. Run `python -m src.train` first."
        )
    return joblib.load(p)


def score_dataframe(
    df: pd.DataFrame,
    bundle: Optional[dict] = None,
    add_notes: bool = True,
) -> pd.DataFrame:
    """Add risk score, band, and operational note to a flights dataframe."""
    bundle = bundle or load_bundle()
    model = bundle["model"]
    cancel_model = bundle.get("cancel_model")
    encoder: HistoricalEncoder = bundle["encoder"]

    df = df.copy()
    if "is_cancelled" not in df.columns or "is_disrupted" not in df.columns:
        df = build_target(df)
    df = add_static_features(df)
    X = encoder.transform(df)[NUMERIC_FEATURES].astype(float)

    df["disruption_risk"] = model.predict_proba(X)[:, 1]
    if cancel_model is not None:
        df["cancellation_risk"] = cancel_model.predict_proba(X)[:, 1]
    else:
        df["cancellation_risk"] = np.nan

    df["risk_band"] = df["disruption_risk"].apply(risk_band)
    df["predicted_disrupted"] = (df["disruption_risk"] >= 0.5).astype(int)

    if add_notes:
        from .explain import top_factors_for_row

        notes = []
        for _, row in df.iterrows():
            factors = top_factors_for_row(row, encoder)
            notes.append(
                generate_operational_note(
                    risk_score=float(row["disruption_risk"]),
                    band=row["risk_band"],
                    top_factors=factors,
                    cancel_score=float(row["cancellation_risk"])
                    if pd.notna(row["cancellation_risk"]) else None,
                )
            )
        df["operational_note"] = notes

    return df
