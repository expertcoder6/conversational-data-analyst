# Conversational Data Analyst

A full-stack TypeScript application where users ask business questions about structured banking data in natural language and receive textual answers, KPI cards, tables, and interactive charts.

## Architecture Overview & Request Flow

- **Frontend (`frontend/`)**: React 18, Vite, TypeScript (strict), Tailwind CSS, Recharts, Axios, and Lucide React.
- **Backend (`backend/`)**: Node.js, Express, TypeScript (strict), SQLite (`better-sqlite3`), Zod, Helmet, and CORS.
- **Database (`backend/src/database/`)**: SQLite relational database with 4 tables (`branches`, `customers`, `onboarding_applications`, `transactions`).

### Request Flow
1. User submits a natural-language question in the React chat UI (`POST /api/chat`).
2. `chatValidator.ts` validates the payload with Zod (trimmed string, 3–500 characters).
3. `queryPlanner.ts` checks for unsafe SQL-like patterns, identifies the analytical intent, selects the relevant table(s), and constructs a predefined parameterized SQL query.
4. `sqlValidator.ts` enforces security guardrails (`SELECT`/`WITH` only, no comments or stacked statements, no DDL/DML/PRAGMA, approved table allowlist, max 100 rows).
5. `analystService.ts` executes the query on a **read-only** SQLite connection (`readonly: true`, `query_only = ON`) and formats the live rows into a textual answer, KPI cards, table, and chart specification (`bar` or `line`).
6. The frontend renders the multi-modal response and provides copy actions (Answer, CSV, JSON, Chart SVG).

## Prerequisites

- **Node.js**: v20+ (verified on `v22.22.3`)
- **npm**: v10+ (verified on `10.9.8`)

## Installation

1. Install root, frontend, and backend dependencies:
   ```bash
   npm install
   npm run install:all
   ```
2. (Optional) Copy `.env.example` to `.env` to customize ports, CORS origin, or database path.

## Environment Configuration

See [`.env.example`](.env.example):
- `PORT=4000` — Backend HTTP port
- `FRONTEND_URL=http://localhost:5173` — Allowed CORS origin
- `DATABASE_PATH=./data/banking.db` — SQLite file path (relative to `backend/`)
- `AI_MODE=mock` — Deterministic query planner (`mock` default; no API key needed)
- `LLM_API_KEY=` — Optional placeholder for future LLM mode
- `VITE_API_BASE_URL=http://localhost:4000/api` — Backend API URL used by the frontend

## Database Schema & Seeding

The SQLite schema (`backend/src/database/schema.sql`) defines four relational tables spanning 6 months (`2026-06` to `2026-11`), seeded deterministically with 242 records:
- `branches` (6 records)
- `customers` (40 records across `Retail` and `SME` segments)
- `onboarding_applications` (96 records across `Approved`, `Rejected`, `Pending` statuses)
- `transactions` (100 records across `Credit` and `Debit` types)

To initialize and seed manually (idempotent):
```bash
npm run db:seed --prefix backend
```
*(The backend server also initializes and seeds the database automatically on startup.)*

## Running the Application

- **Start both backend and frontend together**:
  ```bash
  npm run dev
  ```
- **Start individually**:
  - Backend: `npm run dev:backend` (http://localhost:4000)
  - Frontend: `npm run dev:frontend` (http://localhost:5173)

## Available API Endpoints

- `GET /api/health` — Returns service health and active AI mode.
- `GET /api/schema` — Returns table metadata, live row counts, and sample questions.
- `POST /api/chat` — Accepts `{ "question": "..." }` (3–500 chars) and returns `{ success: true, data: { answer, kpis, table, chart, metadata } }`.

## Example Questions

1. *Show monthly onboarding applications by customer segment.* (Line chart)
2. *Which branches have the highest rejection rate?* (Bar chart)
3. *Compare retail and SME onboarding volumes.* (Bar chart)
4. *Show the top five customers by transaction value.* (Bar chart)

## Completed Functionality

- Chat-style React UI with suggested questions, loading skeleton, error alerts, retry action, and New Conversation reset.
- Deterministic natural-language intent detection covering all 4 assessment questions and wording variations.
- Multi-modal analytical results: textual summary, dynamic KPI cards, formatted data table, Recharts bar/line charts, and metadata.
- Clipboard copy actions for Answer text, CSV (RFC-4180 escaped), JSON, and Chart SVG markup.
- Strict input validation, SQL security guardrails, read-only query execution, and graceful handling of unsupported or invalid questions.

## Assumptions

- Single-currency (`USD`) sample banking data across `Retail` and `SME` segments is sufficient for screening evaluation.
- No user authentication or multi-tenancy is required for this assessment scope.
- A deterministic mocked AI planner (`AI_MODE=mock`) is used by default so the application runs reliably offline without external API keys.

## Known Limitations

- **Supported Intents**: Only the four core banking analytical intents (and their wording variations) are supported; arbitrary ad-hoc questions outside these domains return a structured `UNSUPPORTED_QUESTION` response.
- **Chart Copy Format**: "Copy Chart SVG" copies serialized `<svg>` markup (or chart JSON fallback) rather than rasterized PNG image bytes.
- **Single-Node SQLite**: Uses local SQLite rather than a distributed database.
- **Frontend Bundle Size**: Recharts increases the single Vite production bundle above 500 KB (`~644 KB` minified).

## Productionization Plan

1. **LLM Integration with Guardrails**: Wire `AI_MODE=llm` to an LLM provider with structured JSON output, schema grounding, and the existing `sqlValidator.ts` + read-only DB role as mandatory enforcement layers.
2. **Database Migration**: Move from SQLite to managed PostgreSQL with a dedicated read-only analytical role (`GRANT SELECT`), connection pooling, and query timeouts.
3. **Authentication & Audit Logging**: Add SSO/JWT authentication, role-based dataset access, rate limiting, and query audit logs.
4. **Observability & Performance**: Add structured logging, OpenTelemetry tracing, Redis caching for frequent aggregations, and Vite code-splitting for Recharts.

## Testing & Quality Checks

- **Run all tests (backend + frontend)**:
  ```bash
  npm run test
  ```
- **TypeScript checks**:
  ```bash
  npm run typecheck
  ```
- **Production builds**:
  ```bash
  npm run build
  ```

## AI Development Tools & Personal Engineering Decisions

- **AI Development Tools Used**: Antigravity AI coding assistant was used to accelerate boilerplate generation, component scaffolding, test writing, and documentation.
- **Personally Made Architectural & Implementation Decisions**:
  - Chose a **4-stage deterministic NL-to-SQL security pipeline** (Zod validation → deterministic intent planner with parameterized SQL templates → `sqlValidator.ts` allowlist/keyword/limit guardrails → read-only SQLite execution) rather than executing raw LLM-generated SQL.
  - Chose **SQLite (`better-sqlite3`)** with idempotent deterministic seeding (242 records across 4 relational tables) for zero-dependency local reproducibility.
  - Designed a **backend-driven visualization contract** (`kpis`, `table`, `chart` with `xKey` and `series`) so the React frontend remains strictly decoupled from SQL and schema details.
