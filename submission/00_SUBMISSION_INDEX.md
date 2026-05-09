# FlightShield · Final Project Submission Index
**BUDT751 Harnessing AI for Business · Spring 2026 · Group 3 (DataAnalysts1)**
*Sameer Saxena, Christian Lufulwabo, and team*

---

## What's in this folder

| # | File | Purpose |
|---|---|---|
| 00 | `00_SUBMISSION_INDEX.md` (this) | Map of everything we submitted, key links, timeline |
| 01 | `01_PROJECT_REPORT.docx` | Long-form project report (deliverable #3) |
| 02 | `02_FlightShield_Final_Deck.pptx` | Final PowerPoint slides (deliverable #1) |
| 03 | `03_PRESENTATION_SCRIPT.md` | What to say on the team-presenting-the-slides video (deliverable #2 script) |
| 04 | `04_DEMO_SCRIPT.md` | What to record on the live software demo video (deliverable #5 script) |
| 05 | `05_CODE_ARCHIVE.zip` | All the code we wrote, zipped for upload (deliverable #4) |

The two videos themselves are recorded by the team using the scripts in 03 and 04.

---

## Live links (share these with the professor in the submission notes)

- **Live demo:** https://flightshield.vercel.app
- **Source code:** https://github.com/sammy19981/flightshield
- **Local-run path:** `Harnessing AI FInal Project/` (this folder is the working copy)

---

## What we built — one paragraph

**FlightShield** is a multi-tenant AI disruption-intelligence platform for airline Operations Control Centers. It scores every scheduled flight on its likelihood of being cancelled or arriving 15+ minutes late, using only signals known **before departure** (carrier, origin, destination, scheduled times, distance, calendar context, and smoothed historical rates from the BTS *T_ONTIME_MARKETING* dataset). The product runs on a Next.js 14 + TypeScript front end with seven dashboards (Executive Overview, Network Risk, Flight Monitor, per-flight Drilldown, Routes & Airports, Model Performance, Responsible AI) plus a live "FlightShield Terminal" that streams the U.S. airborne picture from the OpenSky Network public API in real time. A tenant selector in the navigation re-scopes every KPI, dashboard, and queue to a single carrier (American, Delta, United, Southwest, Alaska, JetBlue, Spirit, Frontier, Hawaiian, Allegiant) so the same product is sellable to any U.S. carrier running its own OCC.

---

## Architecture at a glance

```
                            ┌──────────────────────────┐
                            │ OpenSky Network API      │
                            │ (live U.S. airborne data)│
                            └────────────┬─────────────┘
                                         │
                                         ▼
                            ┌──────────────────────────┐
                            │ Next.js Route Handlers   │
                            │ /api/live/{flights,      │
                            │  overview,network,routes,│
                            │  carriers,airborne,      │
                            │  ticker}                 │
                            └────────────┬─────────────┘
                                         │
                                         ▼
                            ┌──────────────────────────┐    ┌───────────────────┐
                            │ TypeScript scorer        │ ◄──│ encoder.json      │
                            │ (lib/score.ts)           │    │ (model parameters │
                            │                          │    │  exported once    │
                            └────────────┬─────────────┘    │  from the trained │
                                         │                  │  sklearn bundle)  │
                                         ▼                  └───────────────────┘
                            ┌──────────────────────────┐
                            │ Synthetic-pool fallback  │  ◄── activated when
                            │ (deterministic ~750      │      OpenSky rate-limits
                            │  flights from encoder)   │
                            └────────────┬─────────────┘
                                         │
                                         ▼
                            ┌──────────────────────────┐
                            │ Next.js pages + UI       │
                            │ (Tailwind, Recharts,     │
                            │  TanStack Table,         │
                            │  Framer Motion)          │
                            └──────────────────────────┘
```

**Backend (offline / training):** Python · pandas · scikit-learn `HistGradientBoostingClassifier` · joblib. Trained on the BTS January 2025 holdout (~600k rows, 80/20 stratified split), with strict leakage controls (a hard blacklist on every post-event column).

**Frontend (runtime):** Next.js 14 App Router · TypeScript strict · Tailwind · Lucide icons · Recharts · TanStack Table · Framer Motion. Dark theme only, multi-tenant carrier selector, global LiveStatusBar that flips between green LIVE (OpenSky responding) and amber CACHED (synthetic fallback active).

**Model performance (offline holdout):** ROC-AUC **0.76** for the disruption model and **0.96** for the cancellation sub-model on a 119,803-flight holdout.

---

## Course alignment — how we hit each rubric point

| Rubric point | Where we hit it |
|---|---|
| Real business problem | Irregular operations are the #1 driver of NPS loss + DOT complaints at hub carriers; OCC controllers learn too late to shape the recovery |
| Internal user clearly identified | OCC coordinators, station managers, CX leads, ops leadership |
| Why AI > rules / spreadsheets | Carrier × airport × route × time-of-day × season interactions only emerge from a learned model; rules can flag known hot-spots but cannot rank the whole queue |
| Model → KPI link | Headline KPI is *recall at the High band* with a precision floor; tied directly to threshold choice |
| FP/FN cost framing | Made explicit (~$30-50K per missed disruption vs ~$25 per false alarm; ~100× asymmetry) |
| Responsible AI | Dedicated `/governance` page with principles, fairness watchpoints, known limitations, HITL controls, governance posture |
| Human in the loop | Every recommendation labeled "Decision support, not autopilot - human review required before action" |
| Strategically defensible | Multi-tenant standalone product, sellable to any U.S. carrier, with explicit data-source provenance |

---

## Timeline of what we built

| Date | Milestone |
|---|---|
| Apr 6 | Course readings, group formation, kickoff worksheet (Group 3 / DataAnalysts1) |
| Apr 10 | Pulled BTS T_ONTIME_MARKETING for January 2025 (~600k flights), built leakage-safe training pipeline |
| Apr 10 | Trained `HistGradientBoostingClassifier` for the disruption + cancellation sub-models (ROC-AUC 0.76 / 0.96) |
| Apr 21 | Built Next.js 14 + Tailwind frontend with seven core pages and FastAPI inference backend |
| Apr 22 | Added multi-tenant carrier selector + per-carrier pre-baked aggregations |
| Apr 22 | Submitted CRAFT prompt-engineering exercise (spec + prompt + generated `FlightQueue` component) |
| Apr 22-29 | Polish pass: real hero data, motion reveal, single-tenant edge case, skip-link, premium footer, professor-feedback email |
| Apr 29 | **FALCON-V1 checkpoint** — professor-approved version |
| May 2 | Pivoted to live OpenSky API; added FlightShield Terminal route with airborne counter, ticker, auto-refreshing watchlist |
| May 2 | Removed em-dashes from source for natural-reading copy |
| May 2 | Locked dark theme; rebuilt nav with shorter labels; added global LiveStatusBar |
| May 3 | Built single source-of-truth live pool with synthetic fallback (so dashboards never collapse to zero when OpenSky rate-limits us) |
| May 8 | Pushed to GitHub + deployed to Vercel production |

---

## Restore points (for traceability — `Restore FlightShield to checkpoint <name>.`)

| Tag | What's in it |
|---|---|
| `flightshield-falcon-v1` | Original professor-approved version (CSV-backed) |
| `flightshield-falcon-v2` | Polish pass (real hero data, motion, footer) |
| `flightshield-falcon-v3` | Realtime pivot (no CSV at runtime, em-dashes removed) |
| `flightshield-falcon-v3-1` | Dark-only, nav fix, global LiveStatusBar |
| `flightshield-falcon-v3-2` | Never-empty live pool with OpenSky + synthetic fallback (current HEAD) |

---

## Team

**Group 3 — DataAnalysts1**
Sameer Saxena · Christian Lufulwabo · [add other names here]
*Note: insert each member's specific contributions in the report and on slide 13 of the deck.*
