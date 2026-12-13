# IncidentDesk — DevOps Incident Tracker

![CI](https://github.com/<your-username>/<your-repo>/actions/workflows/ci.yml/badge.svg)
![Node](https://img.shields.io/badge/Node.js-20%20LTS-339933?logo=nodedotjs)
![React](https://img.shields.io/badge/React-18%20%2B%20Vite-61DAFB?logo=react)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas%20%2B%20Mongoose-47A248?logo=mongodb)

**IncidentDesk** is a full-stack incident management platform built for DevOps and SRE teams to log production outages, enforce strict resolution workflows, document root causes, export Markdown postmortems, maintain audit timelines, and monitor operational metrics (open incidents by severity, top affected services, and Mean Time To Resolve / MTTR).

---

## System Architecture

```mermaid
flowchart LR
    UI["React + Vite SPA\n(Lazy Routes · Debounced Search · Axios JWT)"]
    API["Express REST API\n(Helmet · CORS · Request-ID · Zod · RBAC)"]
    SM["Incident Service\n(Workflow State Machine · $facet Stats)"]
    DB[("MongoDB Atlas\n(Indexed Collections · Embedded Timeline)")]

    UI -->|HTTPS + Bearer JWT| API
    API --> SM
    SM --> DB
```

### Enforced Status Workflow (Backend State Machine)

```mermaid
stateDiagram-v2
    [*] --> open : Log Incident
    open --> investigating : Start Investigation
    investigating --> resolved : Record Root Cause (min 3 chars)
    resolved --> [*]

    note right of open
      Direct jump open -> resolved
      blocked with HTTP 400
    end note
    note right of resolved
      Terminal state: reopening
      blocked with HTTP 400
    end note
```

---

## Tech Stack & Engineering Highlights

| Layer | Technology | Key Optimizations & Production Habits |
| :--- | :--- | :--- |
| **Frontend** | React 18, Vite, React Router v6, Axios, Lucide React | Route-level `React.lazy` splitting, `300ms` search debouncing, `AbortController` race-condition cancellation, one-click demo logins, live elapsed duration badges, custom confirmation modals, and Markdown postmortem export |
| **Backend** | Node.js, Express, Helmet, Compression, Rate Limit | Layered `routes → controllers → services → models`, `X-Request-Id` correlation headers, interactive Swagger UI (`/api/docs`), `/api/health` readiness probe, graceful `SIGINT`/`SIGTERM` shutdown |
| **Database** | MongoDB Atlas + Mongoose | Compound index `{ status: 1, severity: 1, createdAt: -1 }`, single-round-trip `$facet` dashboard aggregation, `.lean()` list queries excluding `-timeline`, concurrent `Promise.all` pagination |
| **Validation & Security** | Zod, JWT, bcryptjs | Strict validation for `body`, `query`, `params`, ObjectIds, and environment variables; ReDoS-safe regex escaping; RBAC (`admin`-only `DELETE`) |
| **Testing & CI/CD** | Jest, Supertest, `mongodb-memory-server`, GitHub Actions, Docker | Isolated integration tests with coverage, multi-stage Dockerfiles + `docker-compose.yml`, and automated GitHub Actions CI |

---

## Quick Start

### Option A: One-Command Full-Stack via Docker Compose
```bash
docker compose up --build
```
- **Web App:** `http://localhost:8080`
- **API & Swagger Docs:** `http://localhost:5000/api/docs`
- **Seed sample data into Docker MongoDB:**
  ```bash
  docker compose exec server node src/seed.js
  ```

### Option B: Local Development (Node + MongoDB Atlas)

1. **Backend (`server/`)**:
   ```bash
   cd server
   cp .env.example .env
   # Add your MONGO_URI and JWT_SECRET (16+ chars) in server/.env
   npm install
   npm run seed
   npm run dev
   ```
   - Health check: `http://localhost:5000/api/health`
   - Interactive OpenAPI / Swagger UI: `http://localhost:5000/api/docs`

2. **Frontend (`client/`)**:
   ```bash
   cd client
   cp .env.example .env
   npm install
   npm run dev
   ```
   - Open `http://localhost:5173` (includes one-click **Admin Demo** and **Engineer Demo** login buttons).

3. **Run API Tests & Coverage**:
   ```bash
   cd server
   npm test
   # Or with coverage report:
   npm run test:coverage
   ```

---

## Demo Credentials (after `npm run seed`)

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@incidentdesk.dev` | `Admin@123` | Full access including deleting incidents |
| **Engineer** | `engineer@incidentdesk.dev` | `Engineer@123` | Create, edit, advance status, post timeline notes (`403` on delete) |
| **Engineer** | `sre@incidentdesk.dev` | `Engineer@123` | Same as Engineer |

---

## API Reference (Full Interactive Spec at `/api/docs`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Readiness probe + MongoDB connection status |
| `GET` | `/api/docs` | Public | Interactive Swagger / OpenAPI 3.0 UI |
| `POST` | `/api/auth/register` | Public | Register a new `admin` or `engineer` account |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT |
| `GET` | `/api/auth/me` | Auth | Get current logged-in user profile |
| `GET` | `/api/auth/users` | Auth | List team members for assignee dropdowns |
| `GET` | `/api/incidents/stats` | Auth | Dashboard `$facet` metrics (severity breakdown, MTTR, top services) |
| `GET` | `/api/incidents` | Auth | List incidents (search, filters, sort, pagination) |
| `POST` | `/api/incidents` | Auth | Create incident (starts in `open`) |
| `GET` | `/api/incidents/:id` | Auth | View single incident + full timeline |
| `PATCH` | `/api/incidents/:id` | Auth | Edit details or advance status (`open → investigating → resolved`) |
| `POST` | `/api/incidents/:id/timeline` | Auth | Append manual update note to timeline |
| `DELETE` | `/api/incidents/:id` | **Admin** | Permanently delete incident (`403` for `engineer`) |

---

## Free-Tier Deployment Guide ($0 Stack)

1. **Database (MongoDB Atlas M0 Free):** Create an M0 cluster, add a DB user, allow network access (`0.0.0.0/0`), and copy your connection string.
2. **Backend (Render Free Web Service):** Connect your GitHub repo using the included `render.yaml` blueprint (or set Root Directory to `server`). Add `MONGO_URI` and `CLIENT_URL` (your Vercel URL). *Note: Render free instances may sleep after inactivity, so the first request can take ~30–50s to warm up.*
3. **Frontend (Vercel Free):** Import the repo, set Root Directory to `client`, and configure `VITE_API_URL=https://<your-render-service>.onrender.com/api`. The included `client/vercel.json` handles SPA route rewrites automatically.

---

## Project Structure

```text
IncidentDesk/
├── .github/workflows/ci.yml    # Automated backend Jest + frontend Vite CI
├── docker-compose.yml          # One-command full-stack container setup
├── render.yaml                 # Render free-tier backend blueprint
├── CODE0_LOG_TEMPLATE.md       # Documentation log for the 5 Code0 tasks
├── client/
│   ├── Dockerfile              # Multi-stage Vite -> Nginx build
│   ├── nginx.conf              # SPA fallback + /api reverse proxy
│   ├── vercel.json             # Vercel SPA rewrites
│   └── src/
│       ├── api/                # Axios JWT interceptors + API wrappers
│       ├── components/         # UI, filters, modal, timeline, stats, confirm modal, toast
│       ├── context/            # AuthContext
│       ├── pages/              # Login, Dashboard, Incidents, IncidentDetail
│       └── utils/              # Duration formatting & Markdown postmortem export
└── server/
    ├── Dockerfile              # Non-root Node 20 Alpine production image
    ├── src/
    │   ├── config/             # Zod env config, DB connector, Swagger OpenAPI spec
    │   ├── controllers/        # Thin HTTP controllers
    │   ├── middleware/         # Request-ID, JWT auth, RBAC, Zod validation, error handler
    │   ├── models/             # Mongoose User & Incident schemas + compound indexes
    │   ├── routes/             # Express routers
    │   ├── services/           # Workflow state machine & $facet aggregations
    │   ├── utils/              # ApiError
    │   └── validators/         # Zod schemas
    └── tests/                  # Jest + Supertest + mongodb-memory-server suites
```
