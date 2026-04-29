"""Plain-English explanations for individual flight predictions.

We avoid heavy SHAP dependencies for the MVP and instead build human-readable
"top factor" reasons by comparing each row's historical-rate features to the
training-set average. This is fast, deterministic, and easy to explain to a
business audience.
"""
from __future__ import annotations

from typing import List

import pandas as pd

from .features import HistoricalEncoder


# Mapping from internal feature name to a human-readable label.
FEATURE_LABELS = {
    "carrier_disrupt_rate": "carrier history",
    "origin_disrupt_rate": "origin airport history",
    "dest_disrupt_rate": "destination airport history",
    "route_disrupt_rate": "route history",
    "dep_block_disrupt_rate": "departure time-of-day pattern",
    "carrier_cancel_rate": "carrier cancellation history",
    "origin_cancel_rate": "origin cancellation history",
    "is_weekend": "weekend travel",
    "distance": "long-haul distance",
    "sched_elapsed": "long scheduled flight time",
    "dep_hour": "scheduled departure hour",
}

# Rate-style features compared to a global baseline.
RATE_FEATURES = [
    ("carrier_disrupt_rate", "global_rate_disrupted"),
    ("origin_disrupt_rate", "global_rate_disrupted"),
    ("dest_disrupt_rate", "global_rate_disrupted"),
    ("route_disrupt_rate", "global_rate_disrupted"),
    ("dep_block_disrupt_rate", "global_rate_disrupted"),
    ("carrier_cancel_rate", "global_rate_cancelled"),
    ("origin_cancel_rate", "global_rate_cancelled"),
]


def top_factors_for_row(
    row: pd.Series,
    encoder: HistoricalEncoder,
    top_k: int = 3,
) -> List[str]:
    """Return up to ``top_k`` plain-English contributing factors."""
    contributions = []
    for feat, baseline_attr in RATE_FEATURES:
        if feat not in row or pd.isna(row[feat]):
            continue
        baseline = float(getattr(encoder, baseline_attr, 0.0)) or 1e-6
        ratio = float(row[feat]) / baseline
        # Only flag clearly above-baseline signals.
        if ratio > 1.10:
            contributions.append(
                (ratio, f"{FEATURE_LABELS.get(feat, feat)} elevated ({ratio:.2f}x baseline)")
            )

    # A couple of useful non-rate signals.
    if row.get("is_weekend", 0) == 1:
        contributions.append((1.05, "weekend travel"))
    if float(row.get("distance", 0)) >= 1500:
        contributions.append((1.05, "long-haul distance"))
    dep_hour = int(row.get("dep_hour", 0))
    if dep_hour >= 18 or dep_hour <= 5:
        contributions.append((1.05, "late evening / red-eye departure"))

    contributions.sort(key=lambda x: x[0], reverse=True)
    return [text for _, text in contributions[:top_k]]


def explain_row_text(
    row: pd.Series,
    encoder: HistoricalEncoder,
) -> str:
    """Multi-line plain-English explanation for the drilldown view."""
    factors = top_factors_for_row(row, encoder, top_k=4)
    if not factors:
        return (
            "No features were materially above the historical baseline. "
            "The model's risk reflects general scheduling context."
        )
    lines = ["Key contributing factors (vs. historical baseline):"]
    for f in factors:
        lines.append(f"  • {f}")
    return "\n".join(lines)
