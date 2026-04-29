# FlightShield · AeroVista Airlines

**Internal AI disruption intelligence for airline operations.**

FlightShield is a premium internal prototype that scores every scheduled
flight on its likelihood of being *cancelled* or *arriving 15+ minutes late*
— using only information known **before departure**. It plugs into the
rhythm of the Operations Control Center so coordinators, station managers,
and customer-experience leads act earlier on the flights that matter.

> ⚠️ **Decision support, not autopilot.** Every recommendation produced by
> FlightShield is reviewed by a qualified OCC controller before any action
> is taken that affects crew, gates, aircraft, or passengers.

This repository is the final-project submission for BUDT751 *Harnessing AI
for Business* (Spring 2026, Anand & McCoy).

---

## Product at a glance

| | |
|---|---|
| **Who it's for** | AeroVista OCC coordinators · station managers · CX leads |
| **Primary user task** | Early same-day pre-departure review of the flight queue |
| **Prediction target** | `is_disrupted = CANCELLED == 1 OR ARR_DEL15 == 1` |
| **Secondary target** | `is_cancelled` sub-model for the cancel watchlist |
| **Model** | Stratified 80/20 holdout, HistGradientBoostingClassifier (sklearn) |
| **Headline metric** | ROC-AUC 0.76 (disruption), 0.96 (cancellation) on holdout |
| **Stack** | Next.js 14 App Router + Tailwind · FastAPI · scikit-learn |

---

## Multi-tenant by design

FlightShield is built as a **standalone product that any airline can stand up
for its own Operations Control Center**. The nav has a tenant selector: the
default "AeroVista" view aggregates every carrier in the dataset, and
selecting a specific carrier (American, Delta, United, Southwest, Alaska,
JetBlue, Spirit, Frontier, Hawaiian, Allegiant) re-scopes every KPI,
dashboard, route ranking, and flight queue to that airline in place. The
carrier travels as a `?carrier=` query string so bookmarks and deep links
survive navigation.

Per-carrier aggregates are pre-computed in `backend/scripts/export_static_api.py`
and shipped as static JSON under `frontend/public/api/by-carrier/`, so the
client-facing demo loads instantly with no live backend required.

---

## What's in the product

1. **Executive Overview** — problem framing, user personas, business KPIs,
   false-positive vs false-negative cost framing.
2. **Network Risk Dashboard** — band distribution, risk histogram, highest-risk
   airports/routes/carriers, time-of-day risk profile.
3. **Flight Monitor** — 3k-flight OCC queue with TanStack Table, multi-facet
   filtering, search, and an alert-threshold slider.
4. **Single Flight Drilldown** — per-flight gauge, heuristic "why flagged"
   drivers, recommended action panel, human-review log.
5. **Routes & Airports** — structural risk heatmaps + full route leaderboard.
6. **Model Performance** — target construction, leakage handling, confusion
   matrix, permutation importance, cost framing, methodology card.
7. **Responsible AI** — principles, fairness watchpoints, known limitations,
   human-in-the-loop controls, governance posture.

---

## Repository layout

```
Harnessing AI FInal Project/
├── backend/                   # Python — training + FastAPI inference
│   ├── app/                   # FastAPI app
│   │   ├── main.py            # entrypoint
│   │   ├── routes/            # overview, network, flights, model, governance
│   │   └── services/          # inference + aggregates
│   ├── ml/                    # training pipeline (data loader, features,
│   │                          #   train.py, explain, utils)
│   ├── scripts/
│   │   └── export_static_api.py   # writes frontend/public/api/*.json
│   ├── artifacts/             # trained model + metrics + feature importance
│   └── requirements.txt
├── data/                      # raw BTS CSV (symlinked from sibling project)
├── frontend/                  # Next.js 14 App Router (TypeScript + Tailwind)
│   ├── app/                   # landing, /network, /flights (+[id]), /routes,
│   │                          #   /model, /governance
│   ├── components/            # ui/, charts/, layout/, domain/
│   ├── lib/                   # api.ts, types.ts, utils.ts
│   └── public/api/            # pre-baked JSON payloads (auto-generated)
└── README.md
```

---

## Dataset and assumptions

- **Source** — US DOT BTS `T_ONTIME_MARKETING` on-time performance file,
  January 2025 (≈ 600k flights). Lives at
  `data/T_ONTIME_MARKETING.csv` (symlink).
- **MVP training window** — single month, stratified 80/20 holdout. Time-based
  split is queued for when multi-month data is available.
- **Prediction moment** — *early same-day pre-departure review*. Only
  scheduling-time features are allowed.
- **Leakage** — all post-event columns (actual times, delay causes, taxi
  times, cancellation codes, diversions) are hard-blacklisted. The training
  pipeline raises if any leaky column ends up in the feature set.
- **Historical aggregates** — smoothed disruption / cancellation rates per
  carrier, origin, destination, route, and departure block are fit on the
  *training split only* and applied unchanged to holdout + inference.

---

## Business logic (the course side of the house)

- **One-sentence business problem** — AeroVista Ops controllers and station
  managers learn about disruption too late to shape the recovery; we need a
  pre-push prediction that routes attention proactively.
- **Internal user** — OCC coordinators run the queue; station managers stage
  gates and ground ops; CX leads arm passenger comms and rebooking pools.
- **Why AI > rules / spreadsheets** — the interaction between carrier,
  airport, route, time-of-day, and season is learned, not prescribed. Rules
  can flag known hot-spots; FlightShield ranks the whole queue.
- **Primary business KPI** — recall at the High band (share of real
  disruptions flagged pre-push) with a precision floor so the queue stays
  credible.
- **False negative cost** — missed disruption → misconnects, overnight
  accommodations, DOT complaints, cascading schedule damage. Dominant.
- **False positive cost** — a few minutes of controller attention, pre-staged
  comms that aren't dispatched. Low but not free.
- **Metric we ship against** — recall at the High band with a precision
  floor, backed by ROC-AUC (ranking) and average precision (PR-curve).

---

## Setup

### 1) Backend (Python) — model + FastAPI + static export

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

**(Optional) retrain the model.** Artifacts are checked in, so you only
need to train if you want to reproduce them. Training on the full 600k-row
BTS file takes ~10–15s on a laptop.

```bash
# from the backend/ directory, with the venv active:
python -m ml.train
# optional flags:
python -m ml.train --sample 0.3          # 30% random sample (faster)
python -m ml.train --nrows 200000        # cap rows read from CSV
```

**Re-generate the frontend's static JSON payloads** (only needed if you
retrained or changed the aggregations):

```bash
python -m scripts.export_static_api
```

**Run the FastAPI service** (optional for the demo — the frontend works
without it thanks to the pre-baked payloads):

```bash
uvicorn app.main:app --reload --port 8000
# then open http://localhost:8000/docs
```

### 2) Frontend (Next.js)

```bash
cd ../frontend
npm install
npm run dev
# open http://localhost:3000
```

For a production build:

```bash
npm run build
npm run start
```

---

## Demo flow

1. **Open `/`** — hero + executive KPIs, business problem framing.
2. **`/network`** — show network exposure: bands, distribution, top airports,
   top routes, carrier bars, time-of-day profile.
3. **`/flights`** — open the OCC queue, filter by carrier/band, sort, use the
   risk slider to tighten the threshold.
4. **Click a flight row** → **`/flights/[id]`** — gauge, contributing drivers,
   recommended action, human-review log, limitation disclaimer.
5. **`/routes`** — structural patterns across routes and airports.
6. **`/model`** — the model card: target, leakage handling, confusion matrix,
   permutation importance, business cost framing.
7. **`/governance`** — principles, fairness watchpoints, known limitations,
   human-in-the-loop controls, governance posture.

---

## Headline results (holdout, January 2025)

| Metric | Disruption model | Cancellation model |
|---|---:|---:|
| ROC-AUC | **0.760** | **0.958** |
| Average precision | 0.534 | 0.652 |
| Precision @ 0.5 | 0.716 | — |
| Recall @ 0.5 | 0.237 | — |
| F1 @ 0.5 | 0.356 | — |
| Train / holdout rows | 479,210 / 119,803 | same |

Top features (permutation importance, AUC drop when shuffled):
`day_of_month` (17%) · `route_disrupt_rate` (5.3%) · `day_of_week` (3.3%) ·
`origin_cancel_rate` (1.7%) · `dep_hour` (1.3%).

---

## Roadmap (what's explicitly out of Version 1)

- Overbooking / denied boarding modelling (future module, mentioned only).
- Live weather (METAR / TAF), NOTAMs, ATC flow, and crew / aircraft signals.
- Multi-month + multi-year training data + time-based holdout.
- Calibrated probability outputs + per-flight SHAP explanations.
- Recovery-action recommender (gate swaps, rebooking pools).
- Pricing / revenue optimisation (not in scope).
- Passenger-facing flows (not in scope).

---

## Credit

Built by the FlightShield team for BUDT751 *Harnessing AI for Business*,
Spring 2026. Training logic ported from the earlier `Harnessing AI Project/`
prototype; frontend + FastAPI service built fresh for the final submission.
