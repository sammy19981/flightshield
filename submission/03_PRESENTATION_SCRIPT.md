# FlightShield · Presentation Video Script
**Target length: 8-10 minutes · 14 slides**

The deck (`02_FlightShield_Final_Deck.pptx`) is paginated to match this script.
Speaker tags are suggestions; reassign across the team as needed.

---

## Slide 1 · Title (~20 s) — *Sameer*

> Hi Professors Anand and McCoy. We're Group 3, DataAnalysts1, and what we built is **FlightShield**, an AI disruption-intelligence platform for airline Operations Control Centers. The product is live at flightshield.vercel.app, the source is on GitHub, and we'll walk you through what it does, how the model works, and the business case in the next eight minutes.

---

## Slide 2 · The business problem (~50 s) — *Sameer*

> Irregular operations are the single largest driver of NPS loss and DOT complaints at hub carriers. Cancellations and 15-plus-minute delays don't just inconvenience passengers, they cascade. A misconnect at ORD spreads to twelve flights downstream. An aircraft swap takes a crew off rotation. By the time the OCC controller sees the disruption develop, the cheap window for proactive action has already closed.
>
> The cheapest minute to spend on a disruption is the minute *before* the aircraft pushes back. FlightShield exists to give controllers that minute back.

---

## Slide 3 · Who uses it (~40 s) — *Christian*

> FlightShield is internal. Four user types:
>
> One, **OCC coordinators**, who run the queue from multi-monitor consoles before every departure bank.
> Two, **station managers** at hub airports, who stage gates, ground crews, and rebooking pools.
> Three, **CX leads**, who arm proactive passenger communications before the incident manifests.
> Four, **ops leadership**, who track network-wide disruption pressure as a quarterly KPI.
>
> None of them are coders. They expect a point-and-click interface with copy they can paste into passenger comms.

---

## Slide 4 · Product walkthrough (~70 s) — *[Team member 3]*

> The product is seven pages plus a live Terminal:
>
> - **Overview** — executive KPIs and the cost story.
> - **Terminal** — the live OpenSky-driven ops surface.
> - **Network** — band exposure, hot routes, hot stations, hourly profile.
> - **Flights** — the OCC queue, sortable and filterable.
> - **Drilldown** — per-flight gauge, drivers, and recommendation.
> - **Routes & Airports** — structural patterns, where the pressure recurs.
> - **Model** — the model card, target, leakage controls, confusion matrix.
> - **Governance** — the Responsible AI page.
>
> A tenant selector in the top nav re-scopes everything to a single carrier. The product is sold as a standalone system any U.S. carrier can stand up; AeroVista is just the demo tenant.

---

## Slide 5 · Data + methodology (~60 s) — *[Team member 3]*

> Two data layers:
>
> **Offline training** uses the U.S. DOT BTS *T_ONTIME_MARKETING* dataset for January 2025, about 600,000 flights. We split 80/20 stratified, built historical-rate features per carrier, origin, destination, route, and departure block, and trained a HistGradientBoostingClassifier for two targets: disruption (cancelled or arrived 15+ min late) and cancellation alone.
>
> **Runtime data** is live. The frontend pulls airborne aircraft from the OpenSky Network public API every 90 seconds, scores each flight client-side using exported model parameters, and shows the result. There's no CSV at runtime, only the trained model's learned probabilities.

---

## Slide 6 · Model performance (~50 s) — *Sameer*

> On the holdout: the disruption model lands at ROC-AUC 0.76 and the cancellation sub-model at 0.96. Recall at threshold 0.5 is 23.7%, precision 71.6%. We deliberately ship a precision-leaning threshold because we want the analyst to trust every flag in the queue.
>
> The top features by permutation importance are route history, day of month, day of week, origin cancellation history, and departure hour, exactly the signals an experienced controller would tell you to watch.

---

## Slide 7 · The cost asymmetry (~70 s) — *Christian*

> The most important slide.
>
> On a hub carrier flying ~5,000 flights a day:
>
> A **missed disruption** costs about $30K-$50K all-in once you add up rebooking, hotels, crew repositioning, the downstream cascade, and goodwill compensation. Catching even five extra missed disruptions a day is roughly $200K daily, or about **$73 million a year** in addressed exposure.
>
> A **false alarm** costs about $25 of coordinator attention. Even at 200 false alarms a day, that's only $5,000 daily, or about **$1.8 million a year**.
>
> The asymmetry is roughly 100×. That's why we tune the High band for recall with a precision floor, the same logic from Professor Motwani's random-forest exercise where threshold choice and feature importance are business levers, not modeling details.

---

## Slide 8 · Multi-tenant strategy (~40 s) — *[Team member 4]*

> One product, ten tenants. The carrier selector in the top right re-scopes every dashboard, every KPI, and every queue to that carrier in place. The presentation can switch from AeroVista's network view to American's view to Delta's view in two clicks. This is the commercial wedge: airlines don't want to share their data, so the product ships per-tenant with a clean separation of scope.

---

## Slide 9 · The Live Terminal (~60 s) — *[Team member 4]*

> Once the live API feed is connected, FlightShield evolves from a daily dashboard into the **FlightShield Terminal**, a continuously refreshed ops command surface, closer in spirit to a Bloomberg terminal than a static report.
>
> The Terminal page has a scrolling event ticker, a live airborne counter pulled from OpenSky's public API, an auto-rotating watchlist that refreshes every 30 seconds, and pressure panels for hot routes and hot stations. The whole product reads as one live system because the global LiveStatusBar appears on every page with a green pulse when OpenSky is responding and an amber "cached" state when we fall back to the synthetic pool.

---

## Slide 10 · Responsible AI (~60 s) — *Sameer*

> Three principles, made visible:
>
> One, **decision support, not autopilot**. Every recommendation is reviewed by a controller before any action affecting crew, gates, aircraft, or passengers.
>
> Two, **leakage-safe modeling**. Every post-event column (actual times, delay causes, taxi times, cancellation codes) is hard-blacklisted; the training pipeline raises an error if a leaky column ever ends up in the feature set.
>
> Three, **calibrated for operational review**. The High band is rare enough that a controller can review every flagged flight in a shift.
>
> The governance page also surfaces fairness watchpoints (regional carriers, secondary airports, red-eye blocks) with the explicit control we apply to each.

---

## Slide 11 · Roadmap (~40 s) — *Christian*

> What's queued for V2:
>
> - Multi-month training data and a time-based holdout.
> - Live weather (METAR/TAF) and ATC flow features.
> - SHAP-based per-flight explanations.
> - Fairness segment monitoring with drift cards.
> - A recovery-action recommender for gate swaps and rebooking pools.

---

## Slide 12 · Live demo handoff (~10 s) — *Sameer*

> Now we'll take you through the live product. The walk-through is a separate video that follows this one.

---

## Slide 13 · Team contributions (~30 s) — *Whole team*

> Quickly: who did what.
>
> [Each team member: 5-10 seconds, name + main contributions.]

---

## Slide 14 · Thanks + Q&A (~10 s) — *Sameer*

> Thank you. We're happy to take questions.

---

## Recording tips

- Record at 1080p or higher, 30 fps. Speaker camera on if your group prefers; otherwise screen-only is fine.
- Total length **8 to 10 minutes**. Run through it twice before recording.
- One person opens the deck full-screen, advances slides on cue.
- Slide 12 hands off to the **Demo video** (script in `04_DEMO_SCRIPT.md`). The two videos can be uploaded as separate files.
