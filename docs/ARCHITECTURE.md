# SignalDesk Architecture

## Overview

SignalDesk uses a three-tier MERN architecture:

- **Client (`client/`)**: React SPA built with Vite. Communicates with the Express REST API via Axios (`src/services/api.js`).
- **Server (`server/`)**: Express REST API organized into `routes/`, `controllers/`, `services/`, `models/`, and `middleware/`.
- **Database**: MongoDB with three primary collections (`services`, `incidents`, `incidentevents`).

## Key Engineering Decisions

1. **Append-Only Investigation History**: Updating an incident's status or owner writes a new `IncidentEvent` document instead of mutating a single status string. This preserves auditability.
2. **Server-Enforced Lifecycle Transitions**: `server/services/incidentLifecycle.js` enforces `Open -> Acknowledged -> Investigating -> Resolved`. Clients cannot skip straight from `Open` to `Resolved`.
3. **Derived State Consistency**: Service health (`Operational` vs. `Degraded`) and Release Risk scores are recalculated from MongoDB records rather than stored as independent manual fields.
4. **Explainable Release Risk**: `server/services/releaseRiskService.js` applies transparent weights (`Critical: 40`, `High: 20`, `Medium: 5`, `Low: 0`, capped at `100`) and returns both the breakdown and the exact contributing incidents.
