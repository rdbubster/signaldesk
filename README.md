# SignalDesk

Incident management and release-readiness workspace built on the MERN stack.

SignalDesk gives engineering teams a single place to log service failures, track investigation updates as an append-only timeline, inspect service dependencies, and evaluate whether active incidents make an upcoming release risky.

## Core Modules

1. **Operations Command Center (`/`)**: Displays active, critical, and resolved incident counts, severity distribution, service health, and the current release risk score derived from MongoDB.
2. **Incident Management (`/incidents`)**: Supports creating, searching, filtering, and assigning incidents with server-enforced lifecycle steps (`Open -> Acknowledged -> Investigating -> Resolved`).
3. **Investigation Timeline (`/incidents/:id`)**: Stores every creation, ownership change, status transition, and investigation note as a separate `IncidentEvent` document so past context is never overwritten.
4. **Service Registry & Impact Map (`/services`)**: Tracks registered services, derives service status (`Operational` or `Degraded`) from active incidents, and maps upstream dependencies.
5. **Release Risk Intelligence (`/release-risk`)**: Calculates a 0-100 risk score from unresolved incidents (`Critical +40`, `High +20`, `Medium +5`, `Low +0`, capped at `100`) with an itemized breakdown.
6. **Postmortem Records**: Captures root cause, resolution summary, preventive actions, and lessons learned once an incident reaches `Resolved`.

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Axios, Recharts, Lucide React
- **Backend:** Node.js, Express, Mongoose
- **Database:** MongoDB

## Local Setup

### 1. Backend

    cd server
    npm install
    cp .env.example .env

Set `MONGO_URI` in `server/.env` (local MongoDB or MongoDB Atlas), seed the sample dataset, and run tests or start the server:

    npm run seed
    npm test
    npm run dev

### 2. Frontend

    cd client
    npm install
    npm run dev

Open `http://localhost:5173`.

## API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check |
| `GET` | `/api/dashboard` | Aggregated dashboard metrics |
| `GET` | `/api/incidents` | List and filter incidents |
| `POST` | `/api/incidents` | Create incident and initial timeline event |
| `GET` | `/api/incidents/:id` | Fetch incident details, timeline, and valid next statuses |
| `PATCH` | `/api/incidents/:id` | Update incident fields or owner |
| `PATCH` | `/api/incidents/:id/status` | Transition status along enforced lifecycle |
| `POST` | `/api/incidents/:id/events` | Append an investigation note |
| `POST` | `/api/incidents/:id/postmortem` | Save postmortem (Resolved incidents only) |
| `GET` | `/api/services` | List services with active incident counts |
| `POST` | `/api/services` | Register a new service |
| `GET` | `/api/services/:id` | Fetch service details and related incidents |
| `GET` | `/api/release-risk` | Compute release risk score and contributing incidents |

## Verification & Test Cases

- **Lifecycle Enforcement:** `PATCH /api/incidents/:id/status` blocks skipped transitions (such as `Open -> Resolved`) with HTTP `400` and enforces `Open -> Acknowledged -> Investigating -> Resolved`.
- **Append-Only Timeline:** Status changes and notes insert new `IncidentEvent` records rather than mutating a single status field.
- **Service Health Sync:** Opening a `Critical` or `High` incident sets the target service to `Degraded`; resolving all blocking incidents restores it to `Operational`.
- **Release Risk Calculation:** Unresolved incidents sum to a capped 0-100 score and recalculate automatically when incidents are created or resolved.
- **Postmortem Guard:** `POST /api/incidents/:id/postmortem` returns HTTP `400` if the incident is not yet `Resolved`.

## Screenshots

- `screenshots/01-command-center.png` - Operations Command Center KPIs, release risk card, and severity chart
- `screenshots/02-incident-timeline.png` - Incident detail view with lifecycle controls and event timeline
- `screenshots/03-release-risk.png` - Release risk score breakdown and contributing incidents
- `screenshots/04-postmortem.png` - Postmortem record saved after incident resolution
- `screenshots/05-service-registry.png` - Service health cards and upstream dependency map

## Demo Data Disclaimer

The dataset inserted by `npm run seed` contains simulated fintech services and incidents for demonstration purposes. SignalDesk does not connect to live production telemetry agents.
