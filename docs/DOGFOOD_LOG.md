# SentinelDesk × mcp-react-toolkit — Dogfood Log

> Living record of using the **published npm package** `mcp-react-toolkit` (run as real users do) while building SentinelDesk. Every applicable step tries the toolkit first, then logs: **what worked · shortcoming · improvement · verdict**. Frictions become toolkit issues/PRs or new-tool proposals.

**Invocation (always the public package, never local source):**

```bash
npx -y mcp-react-toolkit <tool>        # via MCP stdio client, e.g. component-factory, component-reviewer,
                                       # generate-tests, storybook-generator, legacy-analyzer, code-modernizer
```

Repo (for filing fixes): https://github.com/Nishant-Chaudhary5338/mcp-toolkit · published as `mcp-react-toolkit` (current ≥ v1.4.0).

---

## How to log an entry

```
### <tool> — <phase> — <date>
- Ran: <exact command + target files>
- ✅ Good: <what genuinely worked>
- ⚠️ Shortcoming: <what was wrong/missing, concrete>
- 💡 Improvement: <specific fix or feature>
- Verdict: used as-is | used + hand-fixed | discarded (hand-authored instead)
```

---

## Carried-over findings (from prior dogfood — DO NOT re-derive; verify if fixed in current version)

### generate-tests — prior (v1.4.0, vs local-ai-kit)
Output is smoke **scaffolding, not runnable behavior tests**. Confirmed bugs to re-check on SentinelDesk components:
1. **Wrong import path** — imports from `./<symbolName>` instead of the source basename. Breaks every generated test. *(highest priority)*
2. Generates tests for **non-exported internals** — must respect `export`.
3. **JSX syntax bug** — emitted `</MessageView)` (missing `>`); file won't parse.
4. **Ignores typed props** — assumes `children/className/data-testid/aria-label`; should read the props type (RiskGauge takes `score`, not `children`).
5. **Type-violating calls** — `fn(undefined)`/`(null)` on typed signatures.
6. **False-positive class detection** — over-matches.
7. Placeholder assertions + brittle `toMatchSnapshot()`.
→ Verdict last time: **discarded, hand-authored**. On SentinelDesk, re-run to check if any fixed; this is the roadmap for `generate-tests` v2.

### legacy-analyzer — prior (v1.4.0, vs local-ai-kit) — genuinely useful
healthScore + ui:// resource + real a11y bug detection worked well. Remaining bugs to watch on SentinelDesk:
1. **jsxMaxDepth always 0** — nesting-depth analyzer is dead.
2. **Hooks miscounted as components** — `use*.ts` shows in largeComponents.
3. **Tailwind v4 not detected** — reports "CSS" only (no `tailwind.config` in v4).
4. **Monorepo/@repo assumption** — suggests "extract to @repo/ui" in a standalone repo (SentinelDesk IS standalone → expect this false hint).
5. **Ignores existing feature structure** — recommends restructure despite feature folders.

---

## Live entries

### component-factory — Phase 1 — 2026-07-02
- Ran: `npx -y mcp-react-toolkit component-factory` (server **v2.0.0**), `generate_component` for `Badge`, `Card`, `Button` → `components/ui/`, via MCP stdio client.
- ✅ Good:
  - Boots cleanly from the published npm package; 7 tools; 41 real shadcn/ui templates.
  - Emits **authentic shadcn source** (real CVA variants, `@radix-ui/react-slot` `asChild`, `forwardRef` + `displayName`) — not a stub.
  - Co-locates `Name.tsx · Name.test.tsx · Name.stories.tsx · Name.types.ts · index.ts` per convention; `includeDocs:false` respected.
  - Returns a polished `ui://` HTML report resource (dual light/dark) — nice MCP-UI touch.
- ⚠️ Shortcomings (all block compile in a fresh Next+Tailwind-v4 project):
  1. **Broken cn import path** — emits `from "../../lib/utils"`, but from the *nested* `components/ui/Badge/` folder it created, that resolves to `components/lib/utils` (off by one), and the project's util is `@/lib/cn`. Every file fails TS until fixed. (Same class of bug as the generate-tests import finding.)
  2. **Undeclared peer deps** — requires `class-variance-authority` + `@radix-ui/react-slot`; not installed, not warned. Report should list deps to `npm install`.
  3. **Assumes shadcn tokens** — `bg-primary`, `border-input`, `ring-ring`, `text-*-foreground` render as unstyled unless `shadcn init` has been run. No note that a token layer is required.
- 💡 Improvements:
  - Detect the target project's `cn` location (search for `tailwind-merge`/`clsx` export) and emit a correct import; fall back to `@/lib/cn`.
  - Emit a `deps: []` field + a one-line install hint in the result; optionally auto-add to package.json.
  - Offer a `--tokens shadcn|css-vars|none` option, or emit a compat token block, so output works in non-shadcn projects.
- Verdict: **used + hand-fixed** — kept as base primitives; installed the 2 deps, rewrote imports to `@/lib/cn`, added a shadcn→SentinelDesk token bridge in `globals.css`. Net: genuinely useful once integrated; the 3 gaps are a clean, high-value fix list for `component-factory` v2.1.

### review_component — Phase 1 — 2026-07-02
- Ran: `component-factory` → `review_component` `{ path: "components/ui/Badge" }`.
- ✅ Good: returns a structured grade/score + a11y checklist; fast; sensible generic suggestions (ARIA, focus-visible, displayName).
- ⚠️ Shortcomings:
  1. **False-positive `"No tsconfig.json found"`** → graded Badge **D / 40** on a project that *has* a root `tsconfig.json`. The check only looks inside the component directory, not up the tree. (Same path-resolution class as the legacy-analyzer CRA/api false-positives.) This tanks the score on any monorepo/standard layout.
  2. **a11y checks are generic string hints**, not AST-driven — it can't tell that Badge legitimately needs no ARIA, so "Consider adding ARIA attributes" fires on everything.
  3. `path` must be a **directory** matching `Name/Name.tsx`; a single-file component (`RiskGauge.tsx`) isn't reviewable. Should accept a file path too.
- 💡 Improvements: walk up parent dirs for `tsconfig.json` before erroring; make a11y checks AST-aware (role/interactivity heuristics); accept file paths.
- Verdict: **signal-only** — useful as a checklist, but the tsconfig false-positive makes the letter grade untrustworthy in a real project. Clear fix list for a `review_component` patch.

### generate-tests — Phase 1 test — 2026-07-02 (RE-VERIFY of prior findings)
- Ran: `generate-tests` (server **v1.0.0**) → `generate_tests` on a copy of `lib/domain/types.ts`.
- Result: prior bugs **still present in the published package**. Generated:
  ```ts
  import { bandForScore } from './bandForScore'   // G1: wrong path — source is ./types
  it('returns a value for valid input', () => { const result = bandForScore(undefined) }) // G4/G5: type-violating
  it('is defined and is a function', () => { expect(typeof bandForScore).toBe('function') }) // G7: placeholder
  ```
- ⚠️ Confirmed unfixed: **G1** (import from `./<symbolName>` not source basename), **G2** (only picked 1 of several exports — ignored the Zod schemas + `BAND_LABEL`), **G4/G5** (`bandForScore(undefined|null)` on a `(number)=>` signature), **G7** (placeholder assertions).
- Verdict: **discarded** — hand-authored `types.test.ts` / `callStore.test.ts` / `RiskGauge.test.tsx` instead (24 tests, all green). Findings file G-rows marked re-verified.

---

## Phase 1 dogfood summary

Ran the **published `mcp-react-toolkit`** (`component-factory` v2.0.0) end-to-end via npx over MCP stdio. It produced real, well-structured shadcn primitives and a structured review — genuinely useful — but every touchpoint had a **path/environment-assumption bug** (import path off-by-one, assumes shadcn init, tsconfig-not-found false positive). Consistent theme across all toolkit dogfooding so far: **the generators are good; their project-context detection is the weak spot.** Highest-value cross-cutting fix → a shared "resolve project context" util (find `cn`, find `tsconfig`, detect token system, detect monorepo) reused by component-factory, review_component, legacy-analyzer, and generate-tests. Strong candidate to build as `mcp-tool-improviser`'s first job.

---

### Phase 3 (event-driven) — 2026-07-02 — toolkit N/A
- EventBridge → SNS → SQS → queue-writer Lambda, all hand-authored (`services/` + `infra/messaging.tf`). No React-toolkit tool applies. Reinforces `aws-serverless-scaffolder` (SQS-triggered handler + event source mapping + DLQ boilerplate is very repetitive) and a new candidate: **`event-pipeline-scaffolder`** (EventBridge rule + SNS topic + SQS+DLQ + subscriptions + IAM in one shot).

### Phase 2 (backend) — 2026-07-02 — toolkit N/A (the gap itself is the finding)
- No `mcp-react-toolkit` tool applies to Phase 2 (Lambda handlers, Zod contracts, DynamoDB, Terraform, esbuild bundling) — the toolkit is **React-only**. Everything was hand-authored: `services/` (3 handlers + scorer + 13 tests, green) + `infra/` Terraform.
- 💡 This concretely justifies the top backlog items: **`aws-serverless-scaffolder`** (Lambda + Zod event + DynamoDB + IAM + test stub), **`zod-schema-generator`** (the `services/schemas.ts` ↔ `lib/domain/types.ts` ↔ `lib/api/client.ts` contract is hand-duplicated 3×), and **`terraform-scaffolder`**. Building these would let the toolkit cover a full-stack project, not just the UI.

## New MCP tools this project reveals (toolkit growth backlog)

SentinelDesk is AWS/serverless/telephony/real-time/desktop — the toolkit is React-only, so the gaps are sharp and high-value. Ranked by how often the build actually hits them.

| Proposed tool | Category | Triggered in | What it does |
|---|---|---|---|
| `aws-serverless-scaffolder` | Cloud | Phase 2/3 | Scaffold a Lambda handler + Zod-validated event + DynamoDB access + unit test stub + IAM least-priv policy |
| `zod-schema-generator` | Code Quality | Phase 2/3 | Generate Zod schemas from TS types (and vice-versa); share one contract across producer/consumer Lambdas + frontend |
| `realtime-hook-generator` | Component Dev | Phase 4 | Generate a typed WebSocket/SSE React hook (subscribe, reconnect, teardown, state-machine feed) |
| `terraform-scaffolder` | Cloud | Phase 2/8 | Scaffold Terraform modules for a serverless stack (Lambda/API GW/DynamoDB/Cognito) with LocalStack + real-AWS var toggle |
| `github-actions-generator` | Utilities | Phase 8 | Generate a CI/CD workflow (lint→typecheck→vitest→playwright→terraform→deploy) from repo shape |
| `e2e-test-generator` | Testing | Phase 1+ | Playwright specs from routes/user flows — complements the unit-only `generate-tests` |
| `a11y-fixer` | Code Quality | Phase 1/9 | `accessibility-checker` finds; this **auto-fixes** (aria-labels, roles, focus order) |
| `state-machine-generator` | Component Dev | Phase 1 | Generate a typed XState/reducer machine from a states+transitions spec (call lifecycle) |
| `desktop-wrapper-scaffolder` | Utilities | Phase 7 | Scaffold Tauri + Electron config around an existing static build |
| `generate-tests` **v2** | Testing | Phase 1+ | Fix the 7 findings above → props-driven, export-only, correct import paths, no placeholder/type-violating assertions |

### Already-planned toolkit tools this project would exercise
(from the toolkit's own backlog — SentinelDesk is a natural proving ground)
- `component-improver` — add variants/stories/edge tests to RiskGauge etc.
- `fix-failing-tests` — repair suites when refactors break them.
- `enforce-design-tokens` — catch hardcoded colors/spacing in the design system.
- `docs` — generate the package/README + API reference.
- `config-manager` — validate tsconfig/eslint/package.json consistency.
- `mcp-tool-improviser` — meta-tool to apply these very findings back into the toolkit.

### Suggested toolkit work order (from this project's signal)
1. `generate-tests` v2 (biggest proven pain, blocks real test value).
2. `aws-serverless-scaffolder` + `zod-schema-generator` (unblock Phases 2–3, widen toolkit beyond React).
3. `a11y-fixer` (checker already exists — turn findings into fixes).
4. `realtime-hook-generator`, `github-actions-generator`, `desktop-wrapper-scaffolder` (fill the remaining phase gaps).
