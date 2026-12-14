# Code0 Usage Log

This document records four engineering sessions run with the Code0 (CodeZero) VS Code extension while building and verifying SignalDesk.

## Session 1: Request & State Synchronization Trace
- **Prompt used:** `Trace POST /api/incidents and PATCH /api/incidents/:id/status in server/controllers/incidentController.js. How do Incident, IncidentEvent, and Service.status stay consistent?`
- **What CodeZero identified:** Confirmed that `Incident` acts as the single source of truth, `IncidentEvent` writes an append-only audit trail (`CREATED`, `STATUS_CHANGED` with `from`/`to` metadata), and `syncServiceStatus()` recomputes `Service.status` (`Degraded` when any active `Critical` or `High` incident exists, otherwise `Operational`). Noted that database writes execute sequentially rather than inside a multi-document transaction.
- **Accepted / Rejected:** Kept the sequential `await` writes and rejected adding multi-document transactions because local standalone MongoDB instances do not support replica-set transactions, and recomputing `Service.status` from active incidents keeps service health self-healing.
- **How it was verified:** Created and transitioned `INC-1006` in the browser and confirmed in MongoDB Compass (`signaldesk` database) that `incidents`, `incidentevents`, and `services` updated across all three collections.

## Session 2: Lifecycle & Release Risk Edge Cases
- **Prompt used:** `Review server/services/incidentLifecycle.js and server/services/releaseRiskService.js for edge cases when an invalid status transition is requested or the raw risk score exceeds 100.`
- **What CodeZero identified:** Flagged a prototype-lookup edge case in `server/services/incidentLifecycle.js`: because `ALLOWED_TRANSITIONS` was accessed directly on a plain object, passing prototype keys (`toString`, `constructor`, `__proto__`) as `currentStatus` resolved to inherited functions without `.includes()`, throwing a `TypeError` (HTTP `500`) instead of returning `false`. Confirmed that `releaseRiskService.js` caps `score` at `100` via `Math.min(rawScore, 100)` while preserving `rawScore` and `capped: true`.
- **Accepted / Rejected:** Accepted the own-property check suggestion and updated `isValidTransition` and `getNextAllowedStatuses` in `server/services/incidentLifecycle.js` to guard lookups with `Object.hasOwn(ALLOWED_TRANSITIONS, currentStatus)`.
- **How it was verified:** Added a regression test in `server/tests/core.test.js` for prototype keys (`toString`, `constructor`, `__proto__`), ran `npm test` in `server/` (`3/3` passing), and verified the `100 / 100` capped score on `/release-risk` with two active Critical incidents.

## Session 3: Frontend Transition Controls & Error Handling
- **Prompt used:** `Inspect client/src/pages/IncidentDetailPage.jsx and explain how allowedNextStatuses controls the transition buttons and how backend validation errors are displayed.`
- **What CodeZero identified:** Traced how `fetchIncidentDetail()` stores `allowedNextStatuses` from `GET /api/incidents/:id` into `allowedNext` to render only valid next `"Move to ..."` buttons (or a resolved banner when empty), and how mutation handlers catch `err.response?.data?.message` into `feedback` while initial load errors render a full-page red banner.
- **Accepted / Rejected:** Kept the backend-driven transition UI as-is so lifecycle validation remains centralized on the server without duplicating transition rules in React.
- **How it was verified:** Stepped `INC-1006` sequentially through `Open -> Acknowledged -> Investigating -> Resolved` in the browser and verified that only the single permitted next transition button appeared at each step.

## Session 4: Database-Derived Dashboard Metrics
- **Prompt used:** `Check getDashboardData in server/controllers/dashboardController.js to confirm all dashboard KPIs and release risk values are computed from MongoDB rather than hardcoded.`
- **What CodeZero identified:** Confirmed that `getDashboardData` computes incident totals and severity distributions from `Incident.find()`, service totals and degraded counts from `Service.find()`, and release risk scores from unresolved MongoDB incidents via `calculateReleaseRisk()`. Only static scoring weights, thresholds, and recommendation strings are constants.
- **Accepted / Rejected:** Kept the existing `Promise.all` aggregation flow.
- **How it was verified:** Resolved `INC-1006` with a postmortem and confirmed on the Command Center (`/`) that active incidents dropped from `4` to `3`, `Order Service` returned to `Operational`, and Release Risk recalculated from `100` back to `65`.
