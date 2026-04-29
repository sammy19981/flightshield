"""Aggregations for the FlightShield dashboards."""
from __future__ import annotations

from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd

from ml.utils import risk_band
from .inference import load_scored_sample


MIN_VOLUME = 40  # suppress sparse segments so small-sample noise doesn't rank


def _scoped(df: pd.DataFrame, carrier: Optional[str]) -> pd.DataFrame:
    if not carrier:
        return df
    return df[df["MKT_UNIQUE_CARRIER"].astype(str).str.upper() == carrier.upper()]


def _band_counts(df: pd.DataFrame) -> Dict[str, int]:
    counts = df["risk_band"].value_counts().to_dict()
    return {
        "High": int(counts.get("High", 0)),
        "Medium": int(counts.get("Medium", 0)),
        "Low": int(counts.get("Low", 0)),
    }


def overview_payload(carrier: Optional[str] = None) -> Dict[str, Any]:
    df = _scoped(load_scored_sample(), carrier)
    band_counts = _band_counts(df)

    total = int(len(df))
    high_pct = band_counts["High"] / total if total else 0
    med_pct = band_counts["Medium"] / total if total else 0
    avg_risk = float(df["disruption_risk"].mean()) if total else 0.0
    cancel_watch = int((df["cancellation_risk"] >= 0.20).sum()) if total else 0

    carriers = df["MKT_UNIQUE_CARRIER"].nunique()
    airports = pd.concat([df["ORIGIN"], df["DEST"]]).nunique()

    return {
        "total_flights": total,
        "band_counts": band_counts,
        "high_share": high_pct,
        "medium_share": med_pct,
        "avg_disruption_risk": avg_risk,
        "cancel_watchlist": cancel_watch,
        "carriers_covered": int(carriers),
        "airports_covered": int(airports),
        "scope": carrier or "ALL",
    }


def network_payload(carrier: Optional[str] = None) -> Dict[str, Any]:
    df = _scoped(load_scored_sample(), carrier)
    band_counts = _band_counts(df)

    # Airport-level aggregates — use a lower volume floor for single-carrier
    # slices so small networks still surface useful signal.
    min_volume = MIN_VOLUME if carrier is None else max(10, MIN_VOLUME // 4)

    origin_stats = (
        df.groupby("ORIGIN")
        .agg(
            flights=("disruption_risk", "size"),
            avg_risk=("disruption_risk", "mean"),
            avg_cancel=("cancellation_risk", "mean"),
            high_count=("risk_band", lambda s: (s == "High").sum()),
        )
        .reset_index()
    )
    origin_stats = origin_stats[origin_stats["flights"] >= min_volume]
    origin_stats = origin_stats.sort_values("avg_risk", ascending=False).head(12)
    top_airports = [
        {
            "code": str(row["ORIGIN"]),
            "flights": int(row["flights"]),
            "avg_risk": float(row["avg_risk"]),
            "avg_cancellation_risk": float(row["avg_cancel"]),
            "high_count": int(row["high_count"]),
        }
        for _, row in origin_stats.iterrows()
    ]

    route_stats = (
        df.assign(route=df["ORIGIN"].astype(str) + "→" + df["DEST"].astype(str))
        .groupby("route")
        .agg(
            flights=("disruption_risk", "size"),
            avg_risk=("disruption_risk", "mean"),
            high_count=("risk_band", lambda s: (s == "High").sum()),
        )
        .reset_index()
    )
    route_min = max(5, min_volume // 2)
    route_stats = route_stats[route_stats["flights"] >= route_min]
    route_stats = route_stats.sort_values("avg_risk", ascending=False).head(15)
    top_routes = [
        {
            "route": str(row["route"]),
            "flights": int(row["flights"]),
            "avg_risk": float(row["avg_risk"]),
            "high_count": int(row["high_count"]),
        }
        for _, row in route_stats.iterrows()
    ]

    carrier_stats = (
        df.groupby("MKT_UNIQUE_CARRIER")
        .agg(
            flights=("disruption_risk", "size"),
            avg_risk=("disruption_risk", "mean"),
            high_share=("risk_band", lambda s: (s == "High").mean()),
        )
        .reset_index()
        .sort_values("flights", ascending=False)
    )
    carriers = [
        {
            "carrier": str(row["MKT_UNIQUE_CARRIER"]),
            "flights": int(row["flights"]),
            "avg_risk": float(row["avg_risk"]),
            "high_share": float(row["high_share"]),
        }
        for _, row in carrier_stats.iterrows()
    ]

    if len(df):
        bins = np.linspace(0, 1, 21)
        hist, edges = np.histogram(df["disruption_risk"], bins=bins)
        distribution = [
            {"bin_lo": float(edges[i]), "bin_hi": float(edges[i + 1]), "count": int(hist[i])}
            for i in range(len(hist))
        ]
    else:
        distribution = []

    if len(df):
        hour_stats = (
            df.assign(dep_hour=(df["CRS_DEP_TIME"] // 100).astype(int))
            .groupby("dep_hour")
            .agg(
                flights=("disruption_risk", "size"),
                avg_risk=("disruption_risk", "mean"),
            )
            .reset_index()
            .sort_values("dep_hour")
        )
        hours = [
            {
                "hour": int(row["dep_hour"]),
                "flights": int(row["flights"]),
                "avg_risk": float(row["avg_risk"]),
            }
            for _, row in hour_stats.iterrows()
        ]
    else:
        hours = []

    return {
        "band_counts": band_counts,
        "top_airports": top_airports,
        "top_routes": top_routes,
        "carriers": carriers,
        "risk_distribution": distribution,
        "hourly_profile": hours,
        "scope": carrier or "ALL",
    }


def routes_payload(top_k: int = 50, carrier: Optional[str] = None) -> Dict[str, Any]:
    df = _scoped(load_scored_sample(), carrier)
    min_volume = MIN_VOLUME if carrier is None else max(10, MIN_VOLUME // 4)

    routes = (
        df.assign(route=df["ORIGIN"].astype(str) + "→" + df["DEST"].astype(str))
        .groupby(["route", "ORIGIN", "DEST"])
        .agg(
            flights=("disruption_risk", "size"),
            avg_risk=("disruption_risk", "mean"),
            avg_cancel=("cancellation_risk", "mean"),
            high_count=("risk_band", lambda s: (s == "High").sum()),
        )
        .reset_index()
    )
    routes = routes[routes["flights"] >= max(5, min_volume // 4)]
    top = routes.sort_values("avg_risk", ascending=False).head(top_k)
    records = [
        {
            "route": str(row["route"]),
            "origin": str(row["ORIGIN"]),
            "destination": str(row["DEST"]),
            "flights": int(row["flights"]),
            "avg_risk": float(row["avg_risk"]),
            "avg_cancellation_risk": float(row["avg_cancel"]),
            "high_count": int(row["high_count"]),
        }
        for _, row in top.iterrows()
    ]

    origins = (
        df.groupby("ORIGIN")
        .agg(
            flights=("disruption_risk", "size"),
            avg_risk=("disruption_risk", "mean"),
            avg_cancel=("cancellation_risk", "mean"),
            high_count=("risk_band", lambda s: (s == "High").sum()),
            distinct_routes=("DEST", "nunique"),
        )
        .reset_index()
    )
    origins = origins[origins["flights"] >= min_volume]
    airports_top = origins.sort_values("avg_risk", ascending=False).head(top_k)
    airport_records = [
        {
            "code": str(row["ORIGIN"]),
            "flights": int(row["flights"]),
            "avg_risk": float(row["avg_risk"]),
            "avg_cancellation_risk": float(row["avg_cancel"]),
            "high_count": int(row["high_count"]),
            "distinct_routes": int(row["distinct_routes"]),
        }
        for _, row in airports_top.iterrows()
    ]

    return {"routes": records, "airports": airport_records, "scope": carrier or "ALL"}


def carriers_directory() -> List[Dict[str, Any]]:
    """List of carriers with display metadata and high-level stats.

    Drives the carrier switcher in the nav.
    """
    df = load_scored_sample()
    agg = (
        df.groupby("MKT_UNIQUE_CARRIER")
        .agg(
            flights=("disruption_risk", "size"),
            avg_risk=("disruption_risk", "mean"),
            high_share=("risk_band", lambda s: (s == "High").mean()),
            origins=("ORIGIN", "nunique"),
            destinations=("DEST", "nunique"),
        )
        .reset_index()
        .sort_values("flights", ascending=False)
    )
    display_names = {
        "AA": "American Airlines",
        "DL": "Delta Air Lines",
        "UA": "United Airlines",
        "WN": "Southwest Airlines",
        "AS": "Alaska Airlines",
        "B6": "JetBlue Airways",
        "NK": "Spirit Airlines",
        "F9": "Frontier Airlines",
        "HA": "Hawaiian Airlines",
        "G4": "Allegiant Air",
    }
    return [
        {
            "code": str(row["MKT_UNIQUE_CARRIER"]),
            "name": display_names.get(str(row["MKT_UNIQUE_CARRIER"]), str(row["MKT_UNIQUE_CARRIER"])),
            "flights": int(row["flights"]),
            "avg_risk": float(row["avg_risk"]),
            "high_share": float(row["high_share"]),
            "origins": int(row["origins"]),
            "destinations": int(row["destinations"]),
        }
        for _, row in agg.iterrows()
    ]


def facets_payload() -> Dict[str, Any]:
    df = load_scored_sample()
    return {
        "carriers": sorted(df["MKT_UNIQUE_CARRIER"].dropna().unique().tolist()),
        "origins": sorted(df["ORIGIN"].dropna().unique().tolist()),
        "destinations": sorted(df["DEST"].dropna().unique().tolist()),
        "bands": ["High", "Medium", "Low"],
    }
