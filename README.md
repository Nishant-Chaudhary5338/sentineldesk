# SentinelDesk

A fraud-aware **call-center agent desktop**. Inbound calls are screened for voice-fraud (Pindrop-style) in real time; high-risk calls raise an alert into a review queue. Web-first (static SPA), later wrapped as Tauri + Electron desktop apps. Built on AWS serverless, entirely on free tiers.

> Portfolio project targeting a contact-center / voice-security frontend role. "Agent desktop" is industry jargon for the agent's browser-based cockpit — not a native app.

## Stack

- **Frontend** — Next.js 16 (App Router, static export) · React 19 · TypeScript strict · Tailwind v4 · Zustand state machine · Framer Motion · Zod
- **Backend** — AWS Lambda (Node/TS) · API Gateway (HTTP) · DynamoDB · a rules-based Pindrop-style scorer
- **Infra** — Terraform · LocalStack (local, free) · esbuild-bundled Lambdas
- **Tests** — Vitest + RTL (frontend + backend) · Playwright (E2E)

## Run the frontend (Phase 1 — no backend needed)

```bash
npm install
npm run dev            # http://localhost:3000/agent
```

Open `/agent`, click a **Simulate incoming call** preset, **Answer**, and watch the risk gauge, transcript, and recommended action. End a fraud/synthetic-voice call → it appears in **/queue**; **/analytics** tallies the session.

```bash
npm run test:run       # 24 unit tests (state machine, scorer, RiskGauge a11y)
npm run e2e            # 3 Playwright flows
npm run build         # static export → ./out
```

## Run the backend (Phase 2 — needs Docker + Terraform)

```bash
cd services && npm install && npm test   # 13 backend tests (scorer + mocked DynamoDB)
cd ..
make up                                   # start LocalStack
make deploy                               # bundle Lambdas + terraform apply → prints API URL
# then set NEXT_PUBLIC_SOURCE=api + NEXT_PUBLIC_API_URL=<printed url> in .env.local
make destroy                              # tear down
```

Endpoints: `POST /score` (stateless assessment), `POST /calls` (score + persist + raise fraud event), `GET /calls`.

## Layout

```
app/            Next routes — /agent cockpit, /queue, /analytics
components/      RiskGauge (hero), CallCard, CallControls, cockpit + shell
lib/            domain (Zod + state machine), api client
services/       Lambda handlers, Zod contracts, Pindrop-style scorer, tests
infra/          Terraform (DynamoDB, Lambda, HTTP API) — LocalStack + real-AWS toggle
docs/           BUILD_PLAN.md (9 phases) · DOGFOOD_LOG.md
```

## Status

- **Phase 1 ✅** — agent cockpit UI, state machine, 24 unit + 3 E2E, green build.
- **Phase 2 ✅ (code)** — serverless backend + IaC; deploy runs once Docker + Terraform are present.
- **Phase 3 ✅ (code)** — event-driven fraud pipeline: EventBridge → SNS → SQS + DLQ → queue-writer Lambda. 14 backend tests green.
- Next: Phase 4 (real-time WebSocket + CloudWatch observability).

Endpoints: `POST /score`, `POST /calls` (score + persist + emit `CallScored`), `GET /calls`.

See [docs/BUILD_PLAN.md](docs/BUILD_PLAN.md) for the full phase plan.
