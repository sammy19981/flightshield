"""Pre-bake JSON payloads the frontend can ship without running FastAPI live.

Emits:
    frontend/public/api/overview.json       (global)
    frontend/public/api/network.json        (global)
    frontend/public/api/routes.json         (global)
    frontend/public/api/flights.json        (sample)
    frontend/public/api/model.json
    frontend/public/api/facets.json
    frontend/public/api/governance.json
    frontend/public/api/carriers.json       (directory + high-level stats)
    frontend/public/api/by-carrier/overview.json   (dict keyed by carrier)
    frontend/public/api/by-carrier/network.json
    frontend/public/api/by-carrier/routes.json
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import pandas as pd

from app.routes.governance import get_governance_card
from app.services.aggregates import (
    carriers_directory,
    facets_payload,
    network_payload,
    overview_payload,
    routes_payload,
)
from app.services.inference import (
    build_flight_record,
    load_feature_importance,
    load_metrics,
    load_scored_sample,
)
from ml.utils import PROJECT_ROOT


OUT_DIR = PROJECT_ROOT / "frontend" / "public" / "api"


def _clean(v):
    if isinstance(v, (np.floating,)):
        if np.isnan(v):
            return None
        return float(v)
    if isinstance(v, (np.integer,)):
        return int(v)
    if isinstance(v, (np.bool_,)):
        return bool(v)
    return v


def _write(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, default=_clean))
    size_kb = path.stat().st_size / 1024
    print(f"  wrote {path.relative_to(PROJECT_ROOT)}  ({size_kb:,.1f} KB)")


def main() -> None:
    print("Exporting static API payloads to", OUT_DIR)

    # ---------------- Global payloads ----------------
    _write(OUT_DIR / "overview.json", overview_payload())
    _write(OUT_DIR / "network.json", network_payload())
    _write(OUT_DIR / "routes.json", routes_payload(top_k=60))
    _write(OUT_DIR / "facets.json", facets_payload())
    _write(
        OUT_DIR / "model.json",
        {"metrics": load_metrics(), "feature_importance": load_feature_importance()},
    )
    _write(OUT_DIR / "governance.json", get_governance_card())

    # ---------------- Carrier directory ----------------
    directory = carriers_directory()
    _write(OUT_DIR / "carriers.json", {"carriers": directory})

    # ---------------- Per-carrier slices ----------------
    per_carrier_overview: dict = {}
    per_carrier_network: dict = {}
    per_carrier_routes: dict = {}

    for entry in directory:
        code = entry["code"]
        per_carrier_overview[code] = overview_payload(carrier=code)
        per_carrier_network[code] = network_payload(carrier=code)
        per_carrier_routes[code] = routes_payload(top_k=40, carrier=code)

    _write(OUT_DIR / "by-carrier" / "overview.json", per_carrier_overview)
    _write(OUT_DIR / "by-carrier" / "network.json", per_carrier_network)
    _write(OUT_DIR / "by-carrier" / "routes.json", per_carrier_routes)

    # ---------------- Flight monitor sample ----------------
    df = load_scored_sample().copy()
    df = df.sort_values("disruption_risk", ascending=False)
    top = df.head(1500)
    remaining = df.iloc[1500:]
    if len(remaining) > 0:
        rs = remaining.sample(n=min(1500, len(remaining)), random_state=42)
    else:
        rs = remaining.iloc[:0]
    sampled = pd.concat([top, rs]).drop_duplicates("flight_id")
    records = [build_flight_record(row) for _, row in sampled.iterrows()]
    _write(OUT_DIR / "flights.json", {"total": len(records), "items": records})

    print("Static export complete.")


if __name__ == "__main__":
    main()
