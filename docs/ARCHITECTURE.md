# SignalDesk Architecture

## System Overview

SignalDesk follows a three-tier MERN layout:

- **Client (`client/`)**: Single-page React application built with Vite and Tailwind CSS. All HTTP calls go through `client/src/services/api.js`.
- **Server (`server/`)**: Express REST API split across `routes/`, `controllers/`, `services/`, `models/`, and `middleware/`.
- **Database**: MongoDB storing three collections (`services`, `incidents`, and `incidentevents`).

## Design Decisions & Trade-offs

- **Append-Only Audit Trail (`IncidentEvent`)**: Instead of overwriting status fields in place, every creation, owner update, status transition, and note writes an immutable event document. This requires an extra query on incident detail loads (`IncidentEvent.find({ incident })`), which is indexed on `incident` and keeps investigation history intact.
- **Server-Side State Machine (`incidentLifecycle.js`)**: Allowed transitions (`Open -> Acknowledged -> Investigating -> Resolved`) are validated in the backend service layer rather than relying solely on disabled UI buttons.
- **Derived Service & Release State**: Service health (`Operational` vs. `Degraded`) and the release risk score are computed directly from unresolved incidents in MongoDB rather than stored as separate manually edited counters, avoiding drift between views.
- **Sequential Incident Codes**: `generateIncidentCode()` currently derives `INC-1001+` from `countDocuments()`. This is sufficient for single-instance demo usage where incidents are never hard-deleted, though a multi-instance production deployment would replace it with an atomic counter collection.
