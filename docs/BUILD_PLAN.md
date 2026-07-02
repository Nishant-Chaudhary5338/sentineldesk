# SentinelDesk — Full Build Plan

> A fraud-aware **call-center agent desktop**. Web-first (S3/CloudFront), later wrapped as **Tauri + Electron** desktop apps. Built to showcase the exact skill set in the Miratech Frontend Engineer JD: React frontend, Pindrop-style voice-fraud integration, Amazon Connect telephony, AWS serverless, event-driven architecture, CI/CD, IaC, observability — all on **free tiers**.

---

## 0. Locked decisions

| Area | Decision |
|---|---|
| Frontend | **Next.js App Router**, `output: 'export'` (static SPA — one build serves web + desktop) |
| Language | TypeScript strict · Zod at every boundary |
| Styling | Tailwind + Radix · design tokens · `cn()` for >5-class strings |
| Data | RTK Query (server state) · Zustand or XState (live call state machine) |
| Animation | Framer Motion / GSAP (RiskGauge is the hero component) |
| Tests | Vitest + RTL (unit/integration) · Playwright (E2E) |
| Backend | AWS serverless — Lambda (Node/TS), API Gateway (REST + WebSocket), DynamoDB, Cognito, EventBridge/SNS/SQS |
| Local dev | **LocalStack** (free) emulates all AWS locally — no account needed until Phase 8 |
| IaC | **Terraform** (targets LocalStack and real AWS with one var flip) |
| CI/CD | GitHub Actions (free) |
| Telephony | Amazon Connect free tier (real phone call in Phase 6) |
| Pindrop | **Simulated** via a Lambda (no public API) — same integration pattern |
| AI (optional) | Local Claude Code / free-tier Claude API for call summary + "why risky" |
| Desktop | **Tauri** (primary, tiny) + **Electron** (secondary, for the "I know both" flex) |
| Cost | **$0** — free tiers + LocalStack; $1 billing alarm on day one |

## Dogfood mandate (applies to every phase)

Wherever a step is scaffolding, review, test-gen, a11y, or modernization work, **first try the published toolkit** via:

```bash
npx -y mcp-react-toolkit <tool>          # e.g. component-factory, component-reviewer
```

Then record the result in [`DOGFOOD_LOG.md`](./DOGFOOD_LOG.md): **what worked · shortcoming · improvement idea · verdict (used as-is / used + fixed / discarded)**. Every friction point is a candidate new tool or a fix to an existing one. Known prior findings for `generate-tests` and `legacy-analyzer` are already logged there — start from those, don't re-derive.

---

## Phase 1 — Frontend shell + design system + the hero

**Goal:** A running Next SPA with the agent-desktop layout and a working "Simulate call" flow driving a live RiskGauge. No cloud yet — all mock.

### Dev
- Scaffold Next App Router (`output: 'export'`), Tailwind + Radix, TS strict, Zod, ESLint/Prettier.
- Routes: `/agent` (cockpit), `/queue` (fraud review), `/analytics` (manager dashboard).
- Build the design system components: `RiskGauge`, `CallCard`, `CallControls`, `FraudReasonList`, `CustomerPanel`, `LiveTranscript`, `AlertToast`, `StatusBadge`.
- 4-zone agent layout (CSS Grid, container queries, responsive down to laptop).
- Mock event source: a "Simulate call" panel with **low-risk / high-risk / deepfake** presets that push fake call events into the UI.
- Model the call as a **typed state machine**: `idle → ringing → connected → on-hold → wrap-up → idle` (illegal transitions unrepresentable).

### 🐕 Dogfood
- `npx -y mcp-react-toolkit component-factory` → scaffold each UI component. Log: does it honor typed props? Tailwind token usage? a11y defaults?
- `npx -y mcp-react-toolkit storybook-generator` → stories for RiskGauge states (low/med/high/deepfake). Log coverage quality.
- `npx -y mcp-react-toolkit component-reviewer` → audit RiskGauge + CallControls for TS/a11y/coverage gaps.

### Test
- Vitest + RTL: RiskGauge renders correct color/aria-label per score band; CallControls keyboard-navigable; state machine rejects illegal transitions.
- Playwright: click "Simulate high-risk call" → red gauge + alert toast appear.

### 🐕 Dogfood (test)
- `npx -y mcp-react-toolkit generate-tests` on 2–3 components. **Expect scaffolding, not runnable tests** (per prior findings: wrong import paths, non-exported internals, JSX bug). Log whether v1.4.0+ fixed any. Hand-author the real behavior tests.

### Review
- `component-reviewer` pass on the whole `components/` dir.
- Manual: size limits (≤300 lines/component), no `any`, tokens only, keyboard a11y on every control.

### Done when
Web app runs, all three routes render, Simulate-call drives the full UI, Storybook up, unit + E2E green, RiskGauge is genuinely polished.

---

## Phase 2 — Serverless backend on LocalStack

**Goal:** Real API + persistence, running 100% locally. UI stops using mock data and calls the API.

### Dev
- LocalStack `docker-compose.yml` (Lambda, API GW, DynamoDB, Cognito, S3).
- Terraform module `infra/` provisioning: DynamoDB `Calls` + `FraudEvents` tables, REST API GW, Lambdas, Cognito user pool.
- Lambdas (Node/TS, Zod-validated events): `create-call`, `get-call`, `list-calls`, `get-customer`.
- Cognito auth: login page, JWT attached to API calls, protected routes.
- Wire RTK Query to the API GW base URL (LocalStack endpoint in dev).

### 🐕 Dogfood
- `npx -y mcp-react-toolkit code-modernizer` if any handler starts as JS → TS conversion + type gen. Log quality.
- Note the **gap**: no toolkit tool scaffolds a Lambda handler + Zod schema + DynamoDB access. → backlog `aws-serverless-scaffolder`.

### Test
- Vitest against LocalStack: each Lambda validates input, writes/reads DynamoDB correctly, rejects bad JWT.
- RTL: login flow, protected-route redirect, call list renders from API.

### Review
- Least-privilege IAM per Lambda (no `*` policies).
- Zod schema at every handler boundary; explicit return types.

### Done when
UI is driven by LocalStack-backed API with real auth; `terraform apply` against LocalStack is reproducible from scratch.

---

## Phase 3 — Fraud engine + event-driven architecture

**Goal:** The Pindrop-style scorer and the automatic high-risk alert pipeline.

### Dev
- `pindrop-score` Lambda: input = call metadata (ANI/DNIS, SIP headers, claimed identity, audio-quality flags); output = `{ score 0-100, band, reasons[], deepfakeSuspected }`. Deterministic rules + seeded variation per preset.
- Event pipeline: high-risk score → **EventBridge** rule → **SNS** "fraud alert" topic → **SQS** review queue. A `queue-writer` Lambda drains SQS → writes to `FraudEvents`.
- `/queue` route reads FraudEvents; fraud specialist can mark reviewed.
- Model SIP/telephony metadata honestly in the schema + document it (SIP trunking, ANI/DNIS) in README.

### 🐕 Dogfood
- `component-factory` for `/queue` table + review-detail components.
- Gap note: no tool for **event-schema/Zod contract generation** shared between producer/consumer Lambdas → backlog `zod-schema-generator`.

### Test
- Vitest: high score fires EventBridge → lands in SQS → written to FraudEvents (assert end-to-end on LocalStack).
- Playwright: simulate fraud call → appears in `/queue` → mark reviewed → disappears from open list.

### Review
- Idempotency on the queue consumer; DLQ configured; no PII leaked in logs.

### Done when
A high-risk simulated call flows UI → API → EventBridge → SNS/SQS → FraudEvents → `/queue`, fully on LocalStack, with tests proving each hop.

---

## Phase 4 — Real-time + observability

**Goal:** Live push updates (no polling) and the CloudWatch story.

### Dev
- **API Gateway WebSocket** (LocalStack): agent subscribes; score/transcript updates push in live.
- Frontend `useCallStream` hook consuming the socket, feeding the state machine + transcript.
- Structured JSON logging in all Lambdas; **CloudWatch** dashboard (call volume, fraud rate) + alarm (fraud-rate spike).
- `/analytics` route: charts (fraud rate over time, score distribution, flagged count) — your dataviz strength.

### 🐕 Dogfood
- Gap note: no toolkit tool generates a **WebSocket/SSE React hook** → backlog `realtime-hook-generator`.
- `component-reviewer` on the analytics charts + `useCallStream`.

### Test
- Vitest: `useCallStream` appends/auto-scrolls; reconnect logic.
- Playwright: two tabs — trigger call in one, watch `/analytics` update live in the other.

### Review
- No memory leaks on socket teardown; render perf on long transcripts (virtualize only if profiler shows need).
- Run `lighthouse` locally — record Web Vitals score.

### Done when
Live call pushes update the agent view and analytics in real time; CloudWatch dashboard + alarm exist; Lighthouse recorded.

---

## Phase 5 — AI layer (optional but high-value)

**Goal:** LLM explanation + call summary (the "AI/LLM" nice-to-have).

### Dev
- `explain-risk` Lambda → local Claude Code / free-tier Claude API → plain-English "why this call is risky" + post-call summary.
- UI: expandable AI panel under the transcript; graceful fallback when AI unavailable.

### 🐕 Dogfood
- Reference `/claude-api` skill for model IDs/params. Log if any toolkit tool helps scaffold the SDK call (likely none → note it).

### Test
- Mock the LLM at the boundary; assert panel renders summary + handles failure.

### Done when
High-risk calls show an AI explanation; feature degrades cleanly with no key.

---

## Phase 6 — Amazon Connect (real phone call)

**Goal:** The live-demo wow moment — call in from your own phone.

### Dev
- Amazon Connect instance (free tier), claim a number, minimal contact flow.
- Embed CCP or use `amazon-connect-streams`; map real call events → the same event schema the mock used (so the whole pipeline just works).
- Feature-flag: `SOURCE=mock | connect`.

### Test
- Manual: call the number → your live call appears in `/agent` with a (simulated) risk score.
- Playwright still runs against `mock` source in CI.

### Done when
A real inbound call from your phone drives SentinelDesk end-to-end.

---

## Phase 7 — Desktop wrappers (Tauri + Electron)

**Goal:** Ship the same static build as installable desktop apps.

### Dev
- **Tauri** (primary): point at the Next static export; build Win/Mac artifacts.
- **Electron** (secondary): same static output; document size/tradeoff difference vs Tauri.
- Handle desktop concerns: window chrome, deep links, (optional) headset/mic permission notes.

### 🐕 Dogfood
- Gap note: no toolkit tool scaffolds a **Tauri/Electron wrapper** around a static build → backlog `desktop-wrapper-scaffolder`.

### Test
- Smoke: both desktop apps launch, load the SPA, Simulate-call works offline against a mocked API.

### Done when
Tauri + Electron builds run on Windows and Mac and open the agent desktop.

---

## Phase 8 — Real AWS deploy + CI/CD hardening

**Goal:** It's actually live, and the pipeline proves it.

### Dev
- Flip Terraform var → provision on **real AWS free tier**; $1 billing alarm verified.
- Static SPA → S3 + CloudFront.
- **GitHub Actions**: lint → typecheck → Vitest → Playwright → `terraform plan/apply` → deploy frontend. Preview on PR.

### 🐕 Dogfood
- Gap note: no toolkit tool generates a **GitHub Actions workflow** → backlog `github-actions-generator`.
- Gap note: no **IaC scaffolder** → backlog `terraform-scaffolder`.

### Test
- CI green on a clean checkout; deployed URL loads; smoke E2E against the deployed env.

### Done when
Live CloudFront URL works; every push runs the full pipeline; teardown script leaves $0 running.

---

## Phase 9 — Polish + case-study README

**Goal:** The thing a Miratech reviewer actually reads.

### Dev
- Architecture diagram (call → UI → API → events → dashboards → observability).
- **JD-to-feature map** table (every requirement → where it lives in the repo).
- Honest "Pindrop is simulated — here's the real integration pattern" section.
- Screenshots/GIFs: RiskGauge, live call, fraud queue, analytics, real phone demo.
- Link the dogfood log as an engineering-maturity signal.

### 🐕 Dogfood
- `component-reviewer` / accessibility pass across the app one final time.
- Fold all accumulated dogfood findings into [`DOGFOOD_LOG.md`](./DOGFOOD_LOG.md) → open toolkit issues/PRs from the highest-value ones.

### Done when
README tells the story end-to-end; a stranger understands the value in 60 seconds; dogfood log has a concrete toolkit-improvement backlog.

---

## Quick phase → JD coverage

| Phase | JD bullets covered |
|---|---|
| 1 | React UI/UX, responsive, design system, testable code, perf |
| 2 | REST APIs, Lambda/API GW/DynamoDB, Cognito auth/authz/security, IAM, IaC |
| 3 | Event-driven (SNS/SQS/EventBridge), fraud/Pindrop pattern, SIP/telephony modeling |
| 4 | Real-time UI, observability (CloudWatch), perf/Lighthouse |
| 5 | AI/LLM integration |
| 6 | Amazon Connect, telephony |
| 7 | Desktop packaging (Tauri/Electron) |
| 8 | CI/CD (GitHub Actions), IaC (Terraform), S3/CloudFront, cloud deploy |
| 9 | Communication, documentation, security honesty |
