"""Leakage-safe feature engineering for FlightShield.

The contract is strict:
- Features are derived ONLY from columns known at scheduling time
  (carrier, origin, destination, scheduled times, distance, calendar).
- Any historical aggregate (carrier rate, airport rate, route rate) is
  computed on the TRAINING split only, then *applied* to validation/test
  and inference data. Never recomputed on data that overlaps the holdout.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict

import numpy as np
import pandas as pd

from .utils import LEAKY_COLUMNS, time_block_from_hhmm


# ---------------------------------------------------------------------------
# Target construction
# ---------------------------------------------------------------------------
def build_target(df: pd.DataFrame) -> pd.DataFrame:
    """Add the binary target columns used by FlightShield.

    - is_cancelled : 1 if the flight was cancelled
    - is_disrupted : 1 if cancelled OR arrived 15+ minutes late
                     (the headline business target)
    """
    out = df.copy()
    cancelled = out.get("CANCELLED", pd.Series(0, index=out.index)).fillna(0).astype(int)
    arr_del15 = out.get("ARR_DEL15", pd.Series(0, index=out.index)).fillna(0).astype(int)
    out["is_cancelled"] = cancelled
    out["is_disrupted"] = ((cancelled == 1) | (arr_del15 == 1)).astype(int)
    return out


# ---------------------------------------------------------------------------
# Static (row-level) feature engineering — no aggregates needed
# ---------------------------------------------------------------------------
def add_static_features(df: pd.DataFrame) -> pd.DataFrame:
    """Add purely row-derived features. Safe to run anywhere."""
    out = df.copy()

    out["dep_hour"] = (
        pd.to_numeric(out["CRS_DEP_TIME"], errors="coerce").fillna(0).astype(int) // 100
    )
    out["arr_hour"] = (
        pd.to_numeric(out.get("CRS_ARR_TIME", 0), errors="coerce").fillna(0).astype(int) // 100
    )
    out["dep_block"] = out["CRS_DEP_TIME"].apply(time_block_from_hhmm)
    out["arr_block"] = out["CRS_ARR_TIME"].apply(time_block_from_hhmm)

    out["distance"] = pd.to_numeric(out["DISTANCE"], errors="coerce").fillna(0.0)
    out["distance_group"] = pd.to_numeric(
        out.get("DISTANCE_GROUP", 0), errors="coerce"
    ).fillna(0).astype(int)
    out["sched_elapsed"] = pd.to_numeric(
        out.get("CRS_ELAPSED_TIME", 0), errors="coerce"
    ).fillna(0.0)

    out["day_of_week"] = pd.to_numeric(out["DAY_OF_WEEK"], errors="coerce").fillna(0).astype(int)
    out["day_of_month"] = pd.to_numeric(out["DAY_OF_MONTH"], errors="coerce").fillna(0).astype(int)
    out["month"] = pd.to_numeric(out["MONTH"], errors="coerce").fillna(0).astype(int)
    out["is_weekend"] = out["day_of_week"].isin([6, 7]).astype(int)

    out["route"] = out["ORIGIN"].astype(str) + "-" + out["DEST"].astype(str)

    return out


# ---------------------------------------------------------------------------
# Historical aggregates fitted on the training set only
# ---------------------------------------------------------------------------
@dataclass
class HistoricalEncoder:
    """Smoothed historical disruption rates per category, fit from train only."""

    smoothing: float = 50.0
    global_rate_disrupted: float = 0.0
    global_rate_cancelled: float = 0.0
    carrier_rate: Dict[str, float] = field(default_factory=dict)
    origin_rate: Dict[str, float] = field(default_factory=dict)
    dest_rate: Dict[str, float] = field(default_factory=dict)
    route_rate: Dict[str, float] = field(default_factory=dict)
    dep_block_rate: Dict[str, float] = field(default_factory=dict)
    carrier_cancel_rate: Dict[str, float] = field(default_factory=dict)
    origin_cancel_rate: Dict[str, float] = field(default_factory=dict)

    # Volume features (also useful)
    origin_volume: Dict[str, int] = field(default_factory=dict)
    dest_volume: Dict[str, int] = field(default_factory=dict)
    carrier_volume: Dict[str, int] = field(default_factory=dict)

    def _smoothed(self, train: pd.DataFrame, by: str, target_col: str, global_rate: float) -> Dict[str, float]:
        agg = train.groupby(by)[target_col].agg(["sum", "count"])
        smoothed = (agg["sum"] + self.smoothing * global_rate) / (agg["count"] + self.smoothing)
        return smoothed.to_dict()

    def fit(self, train_df: pd.DataFrame) -> "HistoricalEncoder":
        self.global_rate_disrupted = float(train_df["is_disrupted"].mean())
        self.global_rate_cancelled = float(train_df["is_cancelled"].mean())

        self.carrier_rate = self._smoothed(
            train_df, "MKT_UNIQUE_CARRIER", "is_disrupted", self.global_rate_disrupted
        )
        self.origin_rate = self._smoothed(
            train_df, "ORIGIN", "is_disrupted", self.global_rate_disrupted
        )
        self.dest_rate = self._smoothed(
            train_df, "DEST", "is_disrupted", self.global_rate_disrupted
        )
        self.route_rate = self._smoothed(
            train_df, "route", "is_disrupted", self.global_rate_disrupted
        )
        self.dep_block_rate = self._smoothed(
            train_df, "dep_block", "is_disrupted", self.global_rate_disrupted
        )

        self.carrier_cancel_rate = self._smoothed(
            train_df, "MKT_UNIQUE_CARRIER", "is_cancelled", self.global_rate_cancelled
        )
        self.origin_cancel_rate = self._smoothed(
            train_df, "ORIGIN", "is_cancelled", self.global_rate_cancelled
        )

        self.origin_volume = train_df["ORIGIN"].value_counts().to_dict()
        self.dest_volume = train_df["DEST"].value_counts().to_dict()
        self.carrier_volume = train_df["MKT_UNIQUE_CARRIER"].value_counts().to_dict()
        return self

    def transform(self, df: pd.DataFrame) -> pd.DataFrame:
        out = df.copy()
        out["carrier_disrupt_rate"] = out["MKT_UNIQUE_CARRIER"].map(
            self.carrier_rate
        ).fillna(self.global_rate_disrupted)
        out["origin_disrupt_rate"] = out["ORIGIN"].map(
            self.origin_rate
        ).fillna(self.global_rate_disrupted)
        out["dest_disrupt_rate"] = out["DEST"].map(
            self.dest_rate
        ).fillna(self.global_rate_disrupted)
        out["route_disrupt_rate"] = out["route"].map(
            self.route_rate
        ).fillna(self.global_rate_disrupted)
        out["dep_block_disrupt_rate"] = out["dep_block"].map(
            self.dep_block_rate
        ).fillna(self.global_rate_disrupted)

        out["carrier_cancel_rate"] = out["MKT_UNIQUE_CARRIER"].map(
            self.carrier_cancel_rate
        ).fillna(self.global_rate_cancelled)
        out["origin_cancel_rate"] = out["ORIGIN"].map(
            self.origin_cancel_rate
        ).fillna(self.global_rate_cancelled)

        out["origin_volume"] = out["ORIGIN"].map(self.origin_volume).fillna(0).astype(float)
        out["dest_volume"] = out["DEST"].map(self.dest_volume).fillna(0).astype(float)
        out["carrier_volume"] = out["MKT_UNIQUE_CARRIER"].map(
            self.carrier_volume
        ).fillna(0).astype(float)
        # Log-scale volumes – airports vary by orders of magnitude.
        out["origin_volume_log"] = np.log1p(out["origin_volume"])
        out["dest_volume_log"] = np.log1p(out["dest_volume"])
        out["carrier_volume_log"] = np.log1p(out["carrier_volume"])

        return out


# Final list of feature columns the model consumes.
NUMERIC_FEATURES = [
    "dep_hour",
    "arr_hour",
    "distance",
    "distance_group",
    "sched_elapsed",
    "day_of_week",
    "day_of_month",
    "month",
    "is_weekend",
    "carrier_disrupt_rate",
    "origin_disrupt_rate",
    "dest_disrupt_rate",
    "route_disrupt_rate",
    "dep_block_disrupt_rate",
    "carrier_cancel_rate",
    "origin_cancel_rate",
    "origin_volume_log",
    "dest_volume_log",
    "carrier_volume_log",
]


def assert_no_leakage(feature_cols: list[str]) -> None:
    """Hard guard – fail loudly if any leaky raw column ends up as a feature."""
    bad = [c for c in feature_cols if c in LEAKY_COLUMNS]
    if bad:
        raise ValueError(
            f"Refusing to train: leaky columns present in feature list: {bad}"
        )


def build_feature_matrix(df: pd.DataFrame, encoder: HistoricalEncoder) -> pd.DataFrame:
    """End-to-end transform: static + historical features → numeric matrix."""
    out = add_static_features(df)
    out = encoder.transform(out)
    assert_no_leakage(NUMERIC_FEATURES)
    return out[NUMERIC_FEATURES].astype(float)
