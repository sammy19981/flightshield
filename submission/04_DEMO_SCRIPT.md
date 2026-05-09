# FlightShield · Software Demo Video Script
**Target length: 4-5 minutes · screen-record over the live site**

Open https://flightshield.vercel.app full-screen in a fresh window before you start.
The script below mirrors the natural product flow.

---

## 0:00 — Open the Overview page

> "This is the FlightShield Overview at flightshield.vercel.app. The top strip is our **LiveStatusBar**: it pulses green when we're connected to OpenSky's live U.S. airborne feed and shows amber when we're on the cached synthetic pool. Right now we have ~750 flights scored, 15 in the High band, ten carriers, 47 airports."

*Action:* hover the LiveStatusBar so the auto-refresh timestamp is visible.

---

## 0:30 — Open the Live Terminal

> "Click into the Terminal. This is the Bloomberg-style ops surface. Top of the page is a scrolling **event ticker**, real flights flagged High, hot routes, hot stations, peak hours. The big number on the left is **live airborne aircraft count from OpenSky**. Right now there are about 4,500 aircraft in the air over CONUS, with sample callsigns visible at the bottom of the card."

*Action:* let the ticker scroll for ~5 seconds. Hover the airborne callsigns.

---

## 1:00 — Show the watchlist auto-refresh

> "The Active Watchlist below auto-refreshes every 30 seconds. Each row is a real airborne flight with a model score, a risk band, the primary driver behind the score, and a click-through to the drilldown."

*Action:* click the open arrow on a High-band flight.

---

## 1:25 — Drill into a flight

> "This is the per-flight drilldown. The gauge shows the disruption probability, color-coded to the band. Below that, **why this flight was flagged**: the route's historical disruption rate, the origin cancellation history, and so on, ranked by how much each signal sits above baseline. The recommendation is a deterministic template, not a free-text LLM, so it's auditable. Note the disclaimer: 'Decision support only, human review required before action.'"

*Action:* scroll to the Recommended Action card. Point at the disclaimer.

---

## 2:00 — Carrier scoping

> "FlightShield is multi-tenant. The selector in the top-right is the wedge: I'll switch from 'All carriers' to American."

*Action:* click the carrier select, choose **AA · American Airlines**.

> "Every KPI, the network charts, the route ranking, the flight queue, all of it re-scopes to American in place. The Tenant pill in the page header confirms the scope. This is how we sell the same product to any U.S. carrier without leaking another tenant's data."

*Action:* navigate Overview → Network with `?carrier=AA` preserved.

---

## 2:45 — Network risk

> "The Network page is three lenses. **Risk band composition** on the right shows the High / Medium / Low split. **Predicted disruption distribution** on the left is the histogram, the thicker right tail is where proactive ops live. Below, the highest-risk origin airports and routes ranked by average risk."

*Action:* hover one of the route bars to surface the tooltip.

---

## 3:15 — Flight monitor

> "The Flight Monitor is the OCC queue. Default sort is risk descending. Filter by carrier, origin, destination, or band. Slide the **Min disruption risk** to tighten the queue, every flight at this threshold or above stays visible."

*Action:* drag the Min disruption risk slider to 30%. Watch rows filter live.

---

## 3:50 — Model performance

> "The Model page is the audit trail. **ROC-AUC 0.76** for the disruption model, **0.96** for the cancellation sub-model on the January 2025 holdout. Confusion matrix at threshold 0.5: 91,719 true negatives, 6,075 true positives, 19,594 false negatives. Below, the cost framing in dollars: a missed disruption is roughly 100× more expensive than a false alarm, which is why we tune for recall."

*Action:* scroll to the Permutation Importance bar chart and pause.

---

## 4:15 — Responsible AI

> "Closing on the Responsible AI page. Three principles, fairness watchpoints with the specific control applied to each, known limitations explicit, human-in-the-loop controls listed, and a governance posture with monthly review cadence. **Decision support, not autopilot.** That's the line we pin to the bottom of every page."

*Action:* scroll to the deployment posture banner at the bottom.

---

## 4:45 — Wrap

> "Everything you saw is hosted at flightshield.vercel.app, source on GitHub at github.com/sammy19981/flightshield. Thanks for watching."

---

## Recording tips

- Use **Chrome at 1280×800** at minimum (1440-wide is better for the nav).
- Quit Slack / iMessage notifications before recording.
- One person screen-shares while another narrates is fine.
- If OpenSky is rate-limited at recording time, the LiveStatusBar will show amber CACHED. **That's expected.** Mention it once: "we're on the synthetic fallback right now because OpenSky throttled this IP; the system flips back to LIVE green automatically when it recovers."
- Total target length **4-5 minutes**. If you go long, cut the Network page tour first.
