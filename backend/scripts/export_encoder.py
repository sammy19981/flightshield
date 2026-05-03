"""Export the trained model's historical-rate encoder as JSON.

These are learned model PARAMETERS (smoothed historical disruption /
cancellation rates per carrier, origin, destination, route, departure block,
fitted on the training split only). They are not data and they do not
contain any individual flights. The frontend uses them at runtime to score
live flights coming back from OpenSky.

Run:  python -m scripts.export_encoder
Writes: ../frontend/public/api/encoder.json
"""
from __future__ import annotations

import json
from pathlib import Path

# Register the legacy "src.*" aliases so joblib can unpickle the model bundle.
import src  # noqa: F401  (side-effect import)

import joblib

from ml.utils import ARTIFACTS_DIR, MODEL_FILE, PROJECT_ROOT


OUT = PROJECT_ROOT / "frontend" / "public" / "api" / "encoder.json"


def main() -> None:
    bundle = joblib.load(MODEL_FILE)
    enc = bundle["encoder"]
    metrics = bundle.get("metrics", {})

    payload = {
        "version": bundle.get("version", "1.0.0"),
        "global_rate_disrupted": float(enc.global_rate_disrupted),
        "global_rate_cancelled": float(enc.global_rate_cancelled),
        # Per-segment smoothed rates (categorical -> probability)
        "carrier_rate": {str(k): float(v) for k, v in enc.carrier_rate.items()},
        "origin_rate": {str(k): float(v) for k, v in enc.origin_rate.items()},
        "dest_rate": {str(k): float(v) for k, v in enc.dest_rate.items()},
        "route_rate": {str(k): float(v) for k, v in enc.route_rate.items()},
        "dep_block_rate": {str(k): float(v) for k, v in enc.dep_block_rate.items()},
        "carrier_cancel_rate": {
            str(k): float(v) for k, v in enc.carrier_cancel_rate.items()
        },
        "origin_cancel_rate": {
            str(k): float(v) for k, v in enc.origin_cancel_rate.items()
        },
        # Volumes are useful for the frontend's ticker / sparse-segment guards
        "origin_volume": {str(k): int(v) for k, v in enc.origin_volume.items()},
        "carrier_volume": {str(k): int(v) for k, v in enc.carrier_volume.items()},
        "training_summary": {
            "n_train": metrics.get("n_train"),
            "date_min": metrics.get("dataset_summary", {}).get("date_min"),
            "date_max": metrics.get("dataset_summary", {}).get("date_max"),
        },
    }

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload))
    size_kb = OUT.stat().st_size / 1024
    print(
        f"Wrote {OUT.relative_to(PROJECT_ROOT)} ({size_kb:,.1f} KB) "
        f"with {len(payload['carrier_rate'])} carriers, "
        f"{len(payload['origin_rate'])} origins, "
        f"{len(payload['route_rate'])} routes."
    )


if __name__ == "__main__":
    main()
