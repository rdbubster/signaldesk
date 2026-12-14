# SignalDesk

**From incident detection to resolution — one engineering workspace.**

SignalDesk is a MERN-stack incident management and release-readiness platform built for engineering teams to track service failures, preserve an append-only investigation timeline, monitor service dependencies, and calculate deterministic release risk from unresolved incidents.

## Core Modules

1. **Operations Command Center (`/`)** — Aggregated incident metrics, severity distribution chart, service health overview, and live release risk posture derived from MongoDB.
2. **Incident Management (`/incidents`)** — Create, search, filter, and assign incidents with server-enforced lifecycle transitions (`Open -> Acknowledged -> Investigating -> Resolved`).
3. **Investigation Timeline (`/incidents/:id`)** — Append-only event history stored in `IncidentEvent` documents so status changes and notes never overwrite past context.
4. **Service Registry & Impact Map (`/services`)** — Register backend services, view status synced from active incidents, and inspect declared upstream dependencies.
5. **Release Risk Intelligence (`/release-risk`)** — Deterministic risk scoring (`Critical +40`, `High +20`, `Medium +5`, `Low +0`, capped at `100`) with an explainable breakdown and go/no-go recommendation.
6. **Postmortem Records** — Capture root cause, resolution summary, preventive actions, and lessons learned once an incident is resolved.

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Axios, Recharts, Lucide React
- **Backend:** Node.js, Express, Mongoose
- **Database:** MongoDB Atlas

## Local Setup

### 1. Backend

```bash
cd server
npm install
cp .env.example .env
```

Update `server/.env` with your MongoDB Atlas connection string:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>/signaldesk?retryWrites=true&w=majority
```

Seed sample demo data and start the API:

```bash
npm run seed
npm run dev
```

### 2. Frontend

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check |
| `GET` | `/api/dashboard` | Aggregated dashboard metrics |
| `GET` | `/api/incidents` | List/filter incidents |
| `POST` | `/api/incidents` | Create incident + initial timeline event |
| `GET` | `/api/incidents/:id` | Incident details, timeline, allowed next statuses |
| `PATCH` | `/api/incidents/:id` | Update incident details / owner |
| `PATCH` | `/api/incidents/:id/status` | Enforced lifecycle status transition |
| `POST` | `/api/incidents/:id/events` | Append investigation note |
| `POST` | `/api/incidents/:id/postmortem` | Save postmortem (Resolved incidents only) |
| `GET` | `/api/services` | List services with active incident counts |
| `POST` | `/api/services` | Register new service |
| `GET` | `/api/services/:id` | Service details + related incidents |
| `GET` | `/api/release-risk` | Calculate explainable release risk report |

## Note on Demo Data

Seeded records (`npm run seed`) represent realistic illustrative fintech services and incidents for demonstration purposes. SignalDesk does not connect to live production monitoring agents.
