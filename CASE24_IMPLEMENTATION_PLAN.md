# CASE 24 — The Daily Detective
## Master Implementation Plan (Synchronised with Cinematic Design Specification)

> [!IMPORTANT]
> **Authoritative Project Status (As of December 4, 2026) — Documentation Synchronisation Only; No New Implementation Phase Authorised.**
> - **Phase 0 (Product, Case & Architecture Design):** **`Approved / Complete`** (`case_01_dossier.md` Rev. 3 locked & immutable).
> - **Phase 1 (Devvit Technical Foundation):** **`Partially Complete — Local Foundation Verified; Live Devvit Validation Blocked`** (Hono `/api/health`, dual 2D entrypoints `splash.html`/`game.html`, Noir visual system, slug `case24-detective` locked; live Reddit playtest blocked on `devvit login` and public test subreddit <200 members).
> - **Phase 2 (3D Feasibility Prototype):** **`Not Started`** (zero 3D packages installed; must run and pass evaluation before committing to full Hybrid 3D implementation).
> - **Phase 3 (Server Game Engine & Redis Persistence):** **`Partially Complete — Implemented & Locally Verified (Mocked Redis); Live Devvit Redis/Runtime Validation Blocked`** (`case-01-917.ts`, sanitiser, contradiction engine, 1,000-point scoring, typed `@devvit/redis@0.15.6` repository, 4 Hono `/api/case/*` routes).
> - **Phase 4 (Core 2D Investigation UI — Steps 1–5):** **`Partially Complete — Implemented & Locally Verified; Live Reddit WebView & Redis Validation Blocked`** (playable 2D Noir workspace: Briefing, Evidence Locker & Forensic Inspector, Suspect Dossiers & 9 statements, Red-String Investigation Board, Progress Bar & Timeline, and honest unavailable notice for missing Hint API).
> - **Phase 5 (Final Accusation, Case Reveal, Detective Report, Leaderboard, Sharing & Optional Hint API):** **`Not Started`**.
> - **Phase 6 (Final QA, Deployment & Release):** **`Not Started`**.
> - **Proposed Cinematic Redesign Workstream (`R1–R5`):** **`R1` Documentation Complete** (`CASE24_MASTER_CINEMATIC_DESIGN_SPEC.md`); **`R2–R5` Proposed & `Not Started`** (separate from the implemented Phase 4 2D baseline; design documentation does **not** authorise implementation).
>
> **Antigravity-Reported Local Verification (December 4, 2026 — Local / Mocked Verification ONLY; NOT Independently Verified Live Devvit Results):** `npm.cmd run test:unit` (**40/40 aggregate PASS** across 9 suites: Phase 1 `5` tests + Phase 3 `25` tests [earlier Phase 1+3 server subtotal `30/30`] + Phase 4 `10` tests), `npm.cmd run test:types` (**PASS**, 0 errors), `npm.cmd run lint` (**PASS**, 0 errors / 0 warnings), `npm.cmd run build` (**PASS**), and 24-marker `dist/client/` client-bundle secret-leak audit (**PASS**, 0 leaks).

---

## 1. Document Map & Canonical Sources

This plan synchronises the implementation roadmap with the locked canonical case dossier and the newly approved-in-principle **Master Cinematic Design Specification**:

| Document | Role | Status |
| :--- | :--- | :--- |
| [case_01_dossier.md](file:///C:/Users/Ved/.gemini/antigravity/brain/23b395bf-cff6-4edb-aa2b-fc609a4ac5d8/case_01_dossier.md) | Canonical source of truth for **THE 9:17 CASE** (story, 3 suspects, 9 statements, 18 timeline events, 6 exhibits `E1–E6`, 3 contradictions, 3 progressive hints, Sarah Vance motive, airtight clearances, and 1,000-point scoring rules) | **`Approved / Locked`** (Rev. 3 — immutable; do not alter) |
| [CASE24_IMPLEMENTATION_PLAN.md](file:///d:/AnewStart/CASE24_IMPLEMENTATION_PLAN.md) | Synchronised master architecture, Hono backend, server-authoritative security model, Phases 0–6 status, and separate Cinematic Redesign Workstream (`R1–R5`) | **`Synchronised`** (Dec 4, 2026 — documentation only; no new phase authorised) |
| [CASE24_MASTER_CINEMATIC_DESIGN_SPEC.md](file:///d:/AnewStart/CASE24_MASTER_CINEMATIC_DESIGN_SPEC.md) | Authoritative **R1** cinematic design reference: 7-beat Classified Briefing, 4-zone 3D Detective's Office, `CameraDirector`, sound design, mobile-first overlays, and 3-tier fallback split | **`Completed (Doc Only)`** (Approved in principle; does **not** authorise implementation) |
| [project_status.md](file:///C:/Users/Ved/.gemini/antigravity/brain/23b395bf-cff6-4edb-aa2b-fc609a4ac5d8/project_status.md) | Verified status ledger across Completed, Approved, Proposed, Phase Implementation Status, and Unverified live items | **`Completed`** (Dec 4, 2026) |
| [decision_risk_register.md](file:///C:/Users/Ved/.gemini/antigravity/brain/23b395bf-cff6-4edb-aa2b-fc609a4ac5d8/decision_risk_register.md) | Architectural Decision Log (`ADR-01`–`ADR-07`), open unverified technical questions, and risk register (`R-01`–`R-11`) | **`Reconciled`** (Dec 4, 2026) |
| [3d_architecture.md](file:///C:/Users/Ved/.gemini/antigravity/brain/23b395bf-cff6-4edb-aa2b-fc609a4ac5d8/3d_architecture.md) | Earlier Hybrid 3D design artifact superseded for cinematic presentation by `CASE24_MASTER_CINEMATIC_DESIGN_SPEC.md` | **`Superseded by R1 Spec`** (`Not Started` build) |

**Status Vocabulary Used Consistently Across This Plan:**
- **`Approved / Complete`**: Planning or design decisions explicitly accepted and locked.
- **`Implemented Locally (Live Validation Blocked)`**: Code and automated tests verified locally against local/mocked harnesses, while live Reddit/Devvit platform execution remains blocked.
- **`Proposed`**: Architecture, redesign workstream, or schedule proposals awaiting explicit user approval.
- **`Not Started`**: Implementation work that has not begun and is not authorised.
- **`UNVERIFIED — REQUIRES LIVE DEVVIT TESTING`**: Technical claims (live Reddit WebView rendering, live Devvit Redis, Three.js/R3F, WebGL2, audio, mobile FPS/memory) that cannot be proven locally.

**Case Integrity Audit Check:** Zero conflicts exist between this plan and [case_01_dossier.md](file:///C:/Users/Ved/.gemini/antigravity/brain/23b395bf-cff6-4edb-aa2b-fc609a4ac5d8/case_01_dossier.md). All mystery rules (`case-01-917`, 3 suspects, 6 exhibits `E1–E6`, 3 contradictions, 3 progressive hints, Sarah Vance financial/outside-buyer motive discoverable in `E5`, exact 1,000-point server-only scoring, `E4 + E2` / `E4 + E3` full credit rules, and Grade S/A/B/C thresholds) remain completely unchanged.

---

## 2. Game Concept, Locked Decisions & Single-Case MVP Scope

### 2.1 Locked Project Decisions (**`Approved`**)
- **Target Platform & Slug:** Reddit Developer Platform (**Devvit Web**); Devvit app slug `case24-detective` unchanged in `devvit.json`.
- **Backend Framework:** **Hono** (`hono@4.13.17` + `@hono/node-server@2.1.6` + `@devvit/web@0.15.6`).
- **Development Priority:** **Complete playable core game first** (single complete mystery: **THE 9:17 CASE**, server-authoritative end-to-end loop).
- **Approved Future Visual Direction:** **Hybrid 3D Cinematic Investigation** (4-zone compact noir Detective's Office + Classified Case Briefing opening + predefined `CameraDirector` transitions + readable React 2D overlays + complete 2D Noir fallback, governed by `CASE24_MASTER_CINEMATIC_DESIGN_SPEC.md` and gated behind Phase 2 / R2 feasibility testing).
- **Server-Authoritative Integrity:** Canonical solution, hidden forensic findings, contradiction rules, confrontation dialogue, and 1,000-point scoring stay strictly server-side (`src/server/`).

### 2.2 Core Gameplay Loop (Steps 1–8)

| Step | Gameplay Beat | Current Implementation Status |
| :---: | :--- | :--- |
| **1** | **Inline Feed Entry (`splash.html`) -> Case Briefing (`game.html`)** | **Implemented Locally (Phase 1 & Phase 4 2D Baseline)** — Live Reddit expansion blocked; 7-beat animated Classified Briefing proposed in R3 (`Not Started`). |
| **2** | **Examine Evidence (`E1–E6` Evidence Locker & Forensic Inspector)** | **Implemented Locally (Phase 3 & Phase 4 2D Baseline)** — Server-gated findings, fact tags & unlocked timeline events; 3D desk/alcove prop camera transitions proposed in R3–R4 (`Not Started`). |
| **3** | **Interview Suspects (Miller, Sarah, James — 9 Statements)** | **Implemented Locally (Phase 3 & Phase 4 2D Baseline)** — Verbatim dossiers, alibi comparison & server-gated confrontations; 3D interrogation chair & 4-state posture proposed in R3–R4 (`Not Started`). |
| **4** | **Identify Contradictions (Red-String Investigation Board)** | **Implemented Locally (Phase 3 & Phase 4 2D Baseline)** — Server-verified links, non-spoiler mismatch, reload restoration & SVG red-string cards; 3D Investigation Wall proposed in R3–R4 (`Not Started`). |
| **5** | **Investigation Progress, Timeline & Hint Status** | **Implemented Locally (Phase 4 2D Baseline)** — Server-derived progress bar (`X/6`, `Y/3`), chronological unlocked timeline (`6 -> 18` events), and an honest unavailable-dependency notice for hints. **Playable progressive hints do NOT exist yet:** stored hint data (`case-01-917.ts`) and Redis tracking (`recordHintReveal`) exist in Phase 3, but no HTTP hint delivery API (`POST /api/case/hint`) is implemented. |
| **6** | **Two-Step Final Accusation (Builder -> Warrant Review -> `SET NX` Lock)** | **`Not Started` (Phase 5)** — Scoring engine & atomic `SET NX` primitive exist in Phase 3; HTTP route & UI deferred to Phase 5. |
| **7** | **Case Reveal (Motive, Reconstruction, Evidence Breakdown, Clearances)** | **`Not Started` (Phase 5)** — Canonical reveal encoded server-side in `case-01-917.ts`; delivery route & UI deferred to Phase 5. |
| **8** | **Detective Report, Real Per-Case Leaderboard, Consensus & Spoiler-Free Share** | **`Not Started` (Phase 5)**. |

### 2.3 MVP Boundary & Deferred Backlog (**`Approved`**)
- **Strictly Single-Case MVP:** Ships **one** polished, complete mystery: **THE 9:17 CASE** (`case-01-917`).
- **Explicitly Deferred Until Post-MVP (Outside Single-Case MVP):** Daily player streaks, detective career ranks, cross-case all-time leaderboards, automated Devvit `scheduler` cron posts, and additional mystery cases (`Case #02+`).
- **Audio Scope Note:** Audio/sound effects are **not** part of the implemented Phase 4 2D baseline. Restrained ambient noir audio (rain, clock tick, paper rustle, pin snap — unlocked on user gesture with mute toggle) is scoped strictly inside the **Proposed Cinematic Redesign Workstream (`R3–R5`)** and remains **`UNVERIFIED — REQUIRES LIVE DEVVIT TESTING`**.
- **Zero-Placeholder Standard:** No fake leaderboard rows, no fabricated solve percentages, no stubbed "Coming Soon" tabs, no simulated client-side hints, and transparent Guest Preview Mode.

---

## 3. System Architecture (Implemented Baseline vs. Proposed Cinematic Layer)

### 3.1 Backend Architecture Standardization (**`Approved`: Hono**)
- **Framework:** **Hono** (`hono@4.13.17` + `@hono/node-server@2.1.6`) behind `@devvit/web@0.15.6` (`createServer`, `getServerPort`), matching official Devvit Web templates and Vite bundling (`dist/server/index.cjs`).
- **Local Verification Status (Antigravity-Reported Local Verification — NOT Live Devvit Verification):** December 4 aggregate **40/40 tests PASS** across 9 suites: Phase 1 `/api/health` (`5` tests) + Phase 3 server engine, mocked Devvit Redis store & `/api/case/*` routes (`25` tests; earlier Phase 1+3 server subtotal `30/30`) + Phase 4 typed `caseApi`, state reducer & rendered React UI (`10` tests).
- **Live Runtime Status:** Execution inside Reddit's Devvit serverless runtime and live Devvit Redis remain **`BLOCKED / UNVERIFIED`** until `devvit login` and live playtest run.

### 3.2 High-Level Architecture (Implemented vs. Proposed Layers)

```mermaid
flowchart TD
    subgraph Reddit["Reddit Client (Mobile WebView & Desktop Web — Live Rendering UNVERIFIED)"]
        Inline["Inline Feed Cover: splash.html<br/>(Implemented Locally · 100% 2D · Zero WebGL)"]
        subgraph Expanded["Expanded Workspace: game.html"]
            CoreUI["React 2D Investigation UI & Overlays<br/>(Steps 1–5 Implemented Locally in Phase 4 · Steps 6–8 Phase 5 Not Started)"]
            ClientLogic["Typed API Client & State (caseApi.ts, useInvestigation.ts)<br/>(Implemented Locally in Phase 4)"]
            Director["Proposed: CameraDirector & 7-Beat Classified Briefing<br/>(Redesign R2–R4 · Not Started · UNVERIFIED)"]
            Canvas3D["Proposed: Lazy-Loaded 3D Detective's Office (Three.js / R3F)<br/>(Phase 2 / R2–R4 · Not Started · UNVERIFIED)"]
            Fallback2D["Tier 3 2D Fallback: Implemented Phase 4 2D Baseline<br/>+ Proposed Cinematic 2D Enhancements (Not Started)"]
        end
        Thread["Reddit Post Comment Thread (Phase 5 · Not Started)"]
    end

    subgraph Server["Devvit Node.js Server (src/server — Hono · Implemented Locally)"]
        API["REST API: /api/health (Phase 1) + /api/case/{current,progress,inspect,contradict} (Phase 3)<br/>Deferred Phase 5: /accuse, /leaderboard, /share, optional /hint"]
        Internal["Internal Endpoints: /internal/menu/post-create, /internal/triggers/on-app-install"]
        CaseRepo["Modular Case Registry (registry.ts -> case-01-917.ts)"]
        Security["Server Engine (sanitizer.ts, contradictions.ts, scoring.ts; shareCard.ts Phase 5)"]
        Store["Typed Devvit Redis Store (redisStore.ts · Mocked Locally)"]
    end

    subgraph Platform["Devvit Platform Services (Live Behavior BLOCKED / UNVERIFIED)"]
        Redis["Devvit Redis (Subreddit-Scoped)"]
        RedditAPI["Reddit API (@devvit/web/server)"]
    end

    Inline -->|"Click: requestExpandedMode(e, 'game')"| Expanded
    Inline -->|"GET /api/health"| API
    CoreUI --> ClientLogic
    ClientLogic -->|"GET /current, /progress · POST /inspect, /contradict"| API
    CoreUI -.->|"Proposed R3–R4"| Director
    Director -.-> Canvas3D
    Director -.->|"Auto-Degrade on WebGL/Perf Failure"| Fallback2D
    API --> CaseRepo
    API --> Security
    API --> Store
    API --> RedditAPI
    Internal --> RedditAPI
    Store --> Redis
    RedditAPI --> Thread
```

*(Full 4-zone room layout, 17-preset `CameraDirector` table, 7-beat Classified Briefing storyboard, audio rules, performance budgets, and 3-tier fallback split are specified in [CASE24_MASTER_CINEMATIC_DESIGN_SPEC.md](file:///d:/AnewStart/CASE24_MASTER_CINEMATIC_DESIGN_SPEC.md).)*

### 3.3 Actual Workspace & Planned Directory Structure

```text
d:\AnewStart\                                 # Verified local state (Phases 1, 3 & 4 local; Phases 2, 5, 6 & R2–R5 Not Started)
├── CASE24_MASTER_CINEMATIC_DESIGN_SPEC.md    # [R1 - Exists] Master Cinematic Design Specification (Doc Only)
├── CASE24_IMPLEMENTATION_PLAN.md             # [Synced - Exists] This synchronised Master Implementation Plan (Doc Only)
├── devvit.json                               # [Phase 1 - Exists] Locked slug "case24-detective", dual entrypoints, permissions, menu, trigger
├── package.json                              # [Phase 1 - Exists] @devvit/web@0.15.6, hono@4.13.17, react@19.3.1, vite@8.3.7, @fontsource/* (0 3D pkgs)
├── tsconfig.json                             # [Phase 1/4 - Exists] Project references -> tools/tsconfig.*.json (incl. client-tests)
├── vite.config.ts                            # [Phase 1 - Exists] Vite + React + Tailwind + @devvit/start/vite
├── eslint.config.js                          # [Phase 1/4 - Exists] Type-aware ESLint 10 config (server, shared, client, client-tests)
├── README.md                                 # [Phase 1 - Exists] Needs future Phase 6 update (still shows Phase 1)
├── tools/
│   ├── tsconfig.{base,client,server,shared,vite}.json  # [Phase 1/4 - Exists]
│   └── tsconfig.client-tests.json            # [Phase 4 - Exists] Isolated Node-typed TS config for src/client/**/*.test.ts
└── src/
    ├── shared/types/                         # Pure TypeScript DTOs ONLY (zero logic, zero hidden solutions)
    │   ├── health.ts                         # [Phase 1/4 - Exists] HealthResponse, ApiErrorResponse (with optional code)
    │   ├── case.ts                           # [Phase 3/4 - Exists] PublicCaseData (incl. server-gated discoveredContradictions), PublicEvidenceItem, PublicSuspect, PublicTimelineEvent
    │   ├── session.ts                        # [Phase 3 - Exists] PlayerProgress, ScoreBreakdown, AccusationSubmission, Phase 3 API DTOs
    │   └── leaderboard.ts                    # [Phase 5 - Not Started] CaseLeaderboardEntry, CaseCommunityStats, ShareResponse
    ├── server/                               # Hono backend (solutions & scoring NEVER bundled into client)
    │   ├── index.ts                          # [Phase 1 - Exists] @hono/node-server + @devvit/web/server bootstrap
    │   ├── app.ts                            # [Phase 1/3 - Exists] Hono app factory mounting /api & /internal + 404/500 handlers
    │   ├── core/post.ts                      # [Phase 1 - Exists] createCasePost() helper
    │   ├── cases/
    │   │   ├── types.ts                      # [Phase 3 - Exists] Server-only PrivateCaseSolution, ServerCaseDefinition, ContradictionRule, ScoringRulesConfig
    │   │   ├── case-01-917.ts                # [Phase 3 - Exists] Canonical Rev. 3 server-only encoding of THE 9:17 CASE
    │   │   └── registry.ts                   # [Phase 3 - Exists] Modular single-case registry (DEFAULT_CASE_ID, getCaseById, getDefaultCase)
    │   ├── engine/
    │   │   ├── sanitizer.ts (+ .test.ts)     # [Phase 3/4 - Exists] Strips PrivateCaseSolution & gates uninspected findings/timeline/confrontations/discoveredContradictions (4 tests PASS)
    │   │   ├── contradictions.ts (+ .test.ts)# [Phase 3 - Exists] Contradiction evaluator with 403/409 gating & non-spoiler feedback (5 tests PASS)
    │   │   ├── scoring.ts (+ .test.ts)       # [Phase 3 - Exists] Exact 1,000-pt server-only scoring & grade evaluator + accusation validation (8 tests PASS)
    │   │   └── shareCard.ts                  # [Phase 5 - Not Started] Spoiler-free share card formatter
    │   ├── storage/
    │   │   ├── redisStore.ts (+ .test.ts)    # [Phase 3 - Exists] Typed DevvitRedisClient repository (hSetNX, hIncrBy, preserved SET NX lock; 5 mocked tests PASS)
    │   │   └── mockRedis.ts                  # [Phase 3 - Exists] Test-only InMemoryDevvitRedisMock (NOT live Devvit Redis)
    │   └── routes/
    │       ├── healthRouter.ts               # [Phase 1 - Exists] Hono GET /api/health + attachErrorHandlers()
    │       ├── caseRoutes.ts (+ .test.ts)    # [Phase 3/4 - Exists] GET /current, GET /progress, POST /inspect, POST /contradict + error codes (3 tests PASS)
    │       ├── api.ts (+ api.test.ts)        # [Phase 1/3 - Exists] Mounts healthRouter + caseRoutes & verifies Devvit redis type compatibility (5 tests PASS)
    │       ├── menu.ts                       # [Phase 1 - Exists] POST /internal/menu/post-create
    │       └── triggers.ts                   # [Phase 1 - Exists] POST /internal/triggers/on-app-install
    └── client/                               # React 19 + TypeScript 6 + Tailwind CSS 4 (Phase 4 2D Noir Baseline Implemented Locally)
        ├── splash.html & splash.tsx          # [Phase 1 - Exists] Lightweight 2D inline feed cover (ZERO WebGL) + requestExpandedMode('game')
        ├── game.html & game.tsx              # [Phase 4 - Exists] Expanded workspace mounting <CaseWorkspace />
        ├── index.css & styles/noir.css       # [Phase 1/4 - Exists] Self-hosted @fontsource fonts, charcoal/parchment/gold/crimson tokens, pinboard styles
        ├── api/
        │   └── caseApi.ts (+ .test.ts)       # [Phase 4 - Exists] Typed API client for all 4 Phase 3 routes + runtime validation (3 wired tests PASS)
        ├── state/
        │   ├── investigationState.ts (+ .test.ts) # [Phase 4 - Exists] Pure reducer, chronological timeline merge, duplicate-link guard (3 tests PASS)
        │   └── useInvestigation.ts           # [Phase 4 - Exists] Race-safe controller hook with monotonic request sequences & progress sync
        ├── components/
        │   ├── DossierSeal.tsx               # [Phase 1 - Exists] Local inline SVG dossier emblem
        │   ├── ShellNav.tsx & shellNavConfig.ts # [Phase 4 - Exists] 4 live tabs (Briefing, Evidence, Suspects, Board) with server badges & 4-col mobile bar
        │   ├── InvestigationProgressBar.tsx  # [Phase 4 - Exists] Compact persistent progress strip (Exhibits X/6, Contradictions Y/3, Sync)
        │   ├── BriefingView.tsx              # [Phase 4 - Exists] Step 1 canonical non-spoiler Case Briefing, floorplan, transit benchmarks, Guest callout
        │   ├── EvidenceLockerView.tsx        # [Phase 4 - Exists] Step 2 E1–E6 locker, filters & server-gated Forensic Inspector
        │   ├── SuspectsView.tsx              # [Phase 4 - Exists] Step 3 Miller/Sarah/James dossiers, 9 verbatim statements, Compare Alibis & confrontations
        │   ├── InvestigationBoardView.tsx    # [Phase 4 - Exists] Step 4 Red-String Contradiction Board + Step 5 Timeline & honest Hint dependency notice
        │   ├── CaseWorkspace.tsx (+ .test.ts)# [Phase 4 - Exists] Root Phase 4 2D workspace + rendered React UI & 360px tests (4 tests PASS)
        │   └── accusation/ & report/         # [Phase 5 - Not Started] Two-step Warrant Review, Case Reveal, Detective Report, Leaderboard, Share
        └── scene/ & audio/                   # [Phase 2 / Redesign R2–R5 - Proposed, Not Started] 3D feasibility prototype, Detective's Office, CameraDirector, Classified Briefing intro, audio
```

### 3.4 Redis Persistence Schema (Phase 3 Implemented Locally / Live Behavior `UNVERIFIED`)

All keys are subreddit-scoped automatically by Devvit (no `KEYS *` scans; uses only Hashes, Sorted Sets, and Strings):

| Key Pattern | Redis Type | Status | Purpose |
| :--- | :--- | :---: | :--- |
| `case:{caseId}:meta:{userId}` | Hash | **Phase 3 Implemented (Mocked)** | Session metadata (`startedAt`, `updatedAt`, atomic `hIncrBy` `wrongLinkAttempts`). |
| `case:{caseId}:inspected:{userId}` | Hash | **Phase 3 Implemented (Mocked)** | Atomic `hSetNX` map `{ [evidenceId]: isoTimestamp }` for legitimately inspected exhibits. |
| `case:{caseId}:contradictions:{userId}` | Hash | **Phase 3 Implemented (Mocked)** | Atomic `hSetNX` map `{ [contradictionId]: isoTimestamp }` for verified contradictions. |
| `case:{caseId}:hints:{userId}` | Hash | **Phase 3 Storage/Data Support Only (Mocked — No Hint API)** | Atomic `hSetNX` map `{ [hintId]: isoTimestamp }` for stored hint tracking only; **hint HTTP delivery API is NOT implemented** and playable hints do not exist yet. |
| `case:{caseId}:lock:{userId}` | String (`set(..., { nx: true })`) | **Phase 3 Primitive Preserved (Mocked)** | Atomic single-submission lock guard (`=== 'OK'`) preserved for Phase 5 final accusation. |
| `post:{postId}:caseId` | String | **Phase 5 (`Not Started`)** | Maps a post to its case ID (defaults to `case-01-917`; modular seam for future daily rotation). |
| `case:{caseId}:submission:{userId}` | Hash | **Phase 5 (`Not Started`)** | Immutable final verdict (`culpritId`, `evidenceIds`, `score`, `grade`, `isCorrect`, `submittedAt`, `sharedToThread`). |
| `case:{caseId}:lb` | Sorted Set | **Phase 5 (`Not Started`)** | Real submitted player scores (`member: userId`, `score: finalScore`; queried via verified `@devvit/redis` `zRange` `{ by: 'score', reverse: true }`). |
| `case:{caseId}:usernames` | Hash | **Phase 5 (`Not Started`)** | Maps `userId -> redditUsername` for leaderboard display. |
| `case:{caseId}:stats` | Hash | **Phase 5 (`Not Started`)** | Real community counters (`attempts`, `solved`, `accused:{suspectId}`) incremented on valid submission. |

### 3.5 Platform Compatibility & Validation Matrix

> [!WARNING]
> **Strict Validation Policy:** Local builds, unit tests, rendered SSR UI tests, localhost previews, and mocked Redis tests do **not** prove live Reddit runtime compatibility. Local verification and live Devvit runtime status are separated strictly below.

| Capability | Official Docs / Installed SDK Status | Local / Mocked Verification (Dec 4, 2026) | Live Devvit Runtime Status |
| :--- | :--- | :--- | :--- |
| **Node.js & Devvit CLI Toolchain** | Official template requires `node >= 24.0.0` | **PASS (Local)** — `Node v24.15.0`, `npm 11.12.1`, `@devvit/cli/0.15.6` | **`BLOCKED`** (`devvit login` required for playtest) |
| **`devvit.json` Dual Entrypoints & Permissions** | `post.entrypoints` (`default` + `game`), `height: "tall"`, `permissions.redis`, `permissions.reddit.scope: "user"` | **PASS (Local Schema & Build)** — Slug `case24-detective` locked; `vite build` emits `dist/client/` & `dist/server/index.cjs` | **`BLOCKED`** (`devvit login` & public test subreddit required) |
| **Hono Server (`@devvit/web/server`)** | Hono + `@hono/node-server` + `createServer` / `getServerPort` | **PASS (Antigravity-Reported Local Unit, Route & HTTP Socket)** — Earlier Phase 1+3 server subtotal `30/30` (`5` Phase 1 + `25` Phase 3), part of the **`40/40` Dec 4 aggregate** | **`BLOCKED / UNVERIFIED`** (live Devvit serverless execution untested) |
| **Phase 4 Core 2D Investigation UI (`game.html`)** | React 19 + Tailwind 4 + self-hosted `@fontsource` fonts | **PASS (Antigravity-Reported Local / Mocked)** — `10/10` Phase 4 client API, reducer & rendered UI tests (**`40/40` Dec 4 aggregate**); `tsc --build`, `eslint`, `vite build` PASS; 24-marker `dist/client/` leak scan = 0 leaks; 360px static CSS/markup checks pass | **`BLOCKED / UNVERIFIED`** (live desktop/mobile Reddit WebView rendering & touch ergonomics untested) |
| **Devvit Redis (`hSet`, `hSetNX`, `hGetAll`, `hIncrBy`, `get`, `set NX`)** | Verified in `@devvit/redis@0.15.6` `redis.d.ts` + compile-time assertion `const devvitRedisClient: DevvitRedisClient = redis` | **PASS (Mocked `InMemoryDevvitRedisMock` ONLY)** — 5 store tests + 3 server route tests + 3 client API tests pass locally | **`BLOCKED / UNVERIFIED`** (real Devvit Redis persistence untested) |
| **Client SDK (`requestExpandedMode`, `showToast`, `getWebViewMode`)** | Documented in `@devvit/web/client` | **PASS (Local Typecheck & Build)** | **`BLOCKED / UNVERIFIED`** (live Reddit iframe expansion untested) |
| **Three.js + React Three Fiber (`@react-three/fiber` v9) & WebGL2 in Reddit WebViews** | Devvit Three.js starter exists; R3F v9 targets React 19 | **`Not Started`** (zero 3D packages installed) | **`UNVERIFIED — Phase 2 / R2 (Not Started)`** |
| **Gesture-Unlocked Ambient Noir Audio in Reddit WebViews** | Proposed in `CASE24_MASTER_CINEMATIC_DESIGN_SPEC.md` | **`Not Started`** (zero audio engine or sound files implemented) | **`UNVERIFIED — Redesign R2–R3 (Not Started)`** |
| **Reddit Social APIs, Leaderboards & Clipboard (`zRange`, `submitCustomPost`, `submitComment`, `clipboard`)** | Documented in `@devvit/web/server` & `@devvit/redis` | **PASS (Typecheck only for `getCurrentUsername` / `submitCustomPost`)** | **`UNVERIFIED — Phase 1/5 (BLOCKED / Not Started)`** |

---

## 4. Security & Server-Authoritative Game Integrity Model (**`Approved` / Phases 3 & 4 Implemented Locally**)

1. **Zero Client-Side Solution Exposure (`PASS` Local / 24-Marker Bundle Audit):**
   - The canonical solution (`culpritId`, `supportingEvidenceRules`, contradiction pairs, confrontation text, hint text, scoring rules, and full Case Reveal) resides strictly inside `src/server/cases/` and `src/server/engine/`.
   - `src/shared/` holds pure TypeScript DTOs only—never scoring logic or hidden case answers.
   - Automated tests (`sanitizer.test.ts`, `CaseWorkspace.test.ts`) and a 24-marker `dist/client/` bundle scan confirm zero culprit, motive, reveal, uninspected forensic finding, hint, or hardcoded contradiction pair strings appear in emitted client bundles.
2. **Progressive Server-Gated Evidence & Narrative Delivery (`PASS` Local / Live Redis `BLOCKED`):**
   - `GET /api/case/current` delivers only catalog summaries (`code`, `title`, `category`, `location`, `teaser`) for uninspected exhibits and `discoveredContradictions: []` for fresh/guest sessions.
   - Full forensic findings, extracted fact tags, and evidence-linked timeline events unlock strictly via `POST /api/case/inspect`.
   - Confrontation responses and pinned red-string links (`discoveredContradictions`) are returned strictly for contradictions already verified and persisted in Redis.
   - **Progressive Hint Status (Storage/Data Support Only — Not Delivered):** Canonical hint strings (`hint-1..3`) exist server-side in `case-01-917.ts` and `recordHintReveal` exists in `redisStore.ts`, but **no public HTTP hint delivery API (`POST /api/case/hint`) is implemented**. Playable progressive hints do **not** exist; the Phase 4 UI's clearly labelled unavailable-dependency notice is the current behaviour.
3. **Authoritative Contradiction & Accusation Validation (Phase 3/4 Contradiction & Scoring Engine `PASS` Local; Phase 5 Accusation Route `Not Started`):**
   - `POST /api/case/contradict` enforces auth (`401`), valid IDs (`400`/`404`), inspection prerequisite (`403 EVIDENCE_NOT_INSPECTED`), and lock status (`409 CASE_LOCKED`), evaluating pairs strictly server-side with neutral non-spoiler mismatch feedback.
   - Server-only `scoring.ts` (exact 1,000-pt formula) and `redisStore.tryAcquireAccusationLock` (`SET NX`) are verified locally; wiring them into `POST /api/case/accuse`, immutable verdict storage, leaderboard/stats updates, and Case Reveal remains strictly deferred to **Phase 5**.
4. **Logged-Out / Guest Boundary (`PASS` Local):**
   - When `context.userId` is absent, `GET /api/case/current` and `GET /api/case/progress` return sanitized public previews (`200 OK`, `isAuthenticated: false`, `progress: null`); write calls (`POST /api/case/inspect`, `POST /api/case/contradict`) reject cleanly (`401`).
5. **Cinematic Layer Non-Negotiable Constraint (Future R2–R5):**
   - Future 3D props, lighting states, suspect postures, opening animations, and audio cues must **never** leak the culprit, bypass evidence inspection, bypass contradiction validation, modify canonical case facts, or embed solution strings inside client assets.

---

## 5. Schedule Status & Phase-Ordering Strategy

> [!CAUTION]
> **Schedule Warning (As of December 4, 2026):**
> - **Previously Web-Sourced Hackathon Deadline:** December 8, 2026, 6:00 PM PST (**December 9, 2026, 7:30 AM IST**). **DEADLINE STILL REQUIRES DIRECT USER CONFIRMATION** against the live Devpost portal.
> - **Actual Verified Progress:** **Phases 0, 1 (local), 3 (local/mocked), and 4 (local 2D Core UI, Steps 1–5)** plus **R1 (`CASE24_MASTER_CINEMATIC_DESIGN_SPEC.md`)** are complete locally (**40/40 tests PASS**).
> - **Remaining Unstarted Implementation:** **Phase 2 (3D Feasibility Prototype)**, **Phase 5 (Final Accusation, Reveal, Report, Leaderboard, Sharing & optional Hint API)**, **Phase 6 (QA & Deployment)**, and **Proposed Cinematic Redesign Workstreams `R2–R5`**.
> - **Remaining External Blocker:** Live Reddit playtest and live Devvit Redis validation remain **BLOCKED** pending `npx.cmd devvit login` and a public test subreddit (<200 members).

### 5.1 Immediate Next Action & Phase-Ordering Strategy
Per approved project sequencing, **Phase 3 (Server Engine & Mocked Redis)** and **Phase 4 (Core 2D Investigation UI — Steps 1–5)** have already been implemented and locally verified (**40/40** Antigravity-reported local tests) ahead of 3D work, establishing a working 2D baseline.

**Immediate Next Action (Before Deciding on Any New Implementation Work):**
- Resolve the live Devvit validation blocker (`npx.cmd devvit login` + public test subreddit <200 members) and run live validation + a full project status review **before deciding** whether to authorise **Phase 5**, **Phase 2 / Redesign `R2`**, or another scope. Do **not** automatically select or start Phase 2.

*(Once live validation is resolved and reviewed, future unapproved sequencing options include: finishing **Phase 5** first to complete the core playable single-case game [Steps 1–8], OR running time-boxed **Phase 2 / R2** to evaluate 3D feasibility before any **R3–R5** commitment.)*

### 5.2 Synchronised Progress & Planning Allocation Table

*(Reflects actual verified workspace state as of December 4, 2026; unstarted items are planning allocations only and are **not** authorised.)*

| Current Status | Phase / Workstream | Focus |
| :--- | :--- | :--- |
| **`Approved / Complete`** | **Phase 0** | Canonical `case_01_dossier.md` (Rev. 3), Hono backend, Hybrid 3D future direction, core-first MVP scope locked. |
| **`Implemented Locally (Live Gate Blocked)`** | **Phase 1** | Devvit Web Hono foundation, slug `case24-detective`, dual 2D entrypoints, self-hosted fonts; live Reddit playtest blocked on `devvit login` & test subreddit. |
| **`Implemented Locally (Live Redis Blocked)`** | **Phase 3** | Canonical `case-01-917.ts`, sanitiser, contradiction engine, 1,000-pt scoring, typed Redis repository (mocked), 4 `/api/case/*` routes. |
| **`Implemented Locally (Live WebView/Redis Blocked)`** | **Phase 4 (2D Core UI)** | Playable 2D Noir Steps 1–5 (Briefing, Evidence Locker & Forensic Inspector, Suspect Dossiers, Red-String Board, Progress/Timeline, honest Hint API notice); 40/40 local tests & 24-marker leak audit PASS. |
| **`Doc Complete (Not Implementation)`** | **Redesign `R1`** | `CASE24_MASTER_CINEMATIC_DESIGN_SPEC.md` written & revised (planning specification only; does not authorise code changes). |
| **`Not Started` (Unauthorised)** | **Phase 2 / Redesign `R2`** | Strictly time-boxed (4–6h) isolated 3D feasibility prototype in Devvit + mobile WebView telemetry + hard **Go / No-Go Gate** before committing to full Hybrid 3D. |
| **`Not Started` (Unauthorised)** | **Phase 5** | Two-Step Final Accusation Warrant Review, `POST /api/case/accuse`, Case Reveal, 1,000-pt Detective Report, real Leaderboard, Consensus, Spoiler-Free Share, optional `POST /api/case/hint`, Mod Menu wiring. |
| **`Not Started` (Unauthorised)** | **Redesign `R3–R5`** | *(Conditional on Phase 2 / R2 GO)* 7-beat Classified Briefing, 4-zone 3D Detective's Office, `CameraDirector`, 3D suspect presentation, mechanics integration, optional cinematic 2D fallback enhancements, and polish/QA. |
| **`Not Started` (Unauthorised)** | **Phase 6** | Full desktop/mobile QA matrix, live CSP & security audit, performance tuning, `devvit upload` + `devvit install`, updated `README.md`, <60s demo video, submission. |

---

## 6. Core Implementation Roadmap (Phases 0 – 6)

### Phase 0 — Product, Case & Architecture Design
- **Objective:** Lock canonical mystery logic, single-case MVP scope, server-authoritative security model, backend choice (Hono), and Hybrid 3D future direction before writing code.
- **Deliverables:** Approved immutable `case_01_dossier.md` (Rev. 3), reconciled planning documents, and risk register.
- **Status:** **`Approved / Complete`**.

---

### Phase 1 — Devvit Technical Foundation
- **Objective:** Establish a verified Devvit Web project foundation with Hono backend and dual 2D entrypoints (`splash.html` -> `game.html`).
- **Completed Locally:** Workspace `d:\AnewStart`, locked slug `case24-detective`, Hono `GET /api/health` (5/5 tests PASS including live local HTTP socket), lightweight 2D `splash.html`/`splash.tsx` with `requestExpandedMode('game')`, self-hosted latin `@fontsource` fonts, `tsc --build`, `eslint`, and `vite build`.
- **Remaining Gate:** Live `devvit playtest` inside a real public Reddit test subreddit (<200 members) verifying inline rendering, synchronous expanded-mode transition, live `/api/health`, and zero live CSP errors.
- **Status:** **`Partially Complete — Local Foundation Verified; Live Devvit Validation Blocked`**.

---

### Phase 2 — Technical Feasibility & 3D Prototype *(Aligned with Redesign `R2`)*
- **Objective:** Validate whether Three.js / React Three Fiber v9 renders reliably, performantly, and within Devvit CSP/bundle limits on desktop and mobile Reddit WebViews—or trigger a clean pivot to the 2D Noir Fallback **before** committing to full Hybrid 3D implementation (`R3–R5`).
- **Scope:** Isolated, strictly time-boxed (`4–6 hour`) feasibility prototype inside `game.html` (`splash.html` stays 100% 2D / `0 KB` WebGL): test `three` + `@react-three/fiber` v9 (with Vanilla Three.js as Plan B) under React 19 + Vite 8 + `@devvit/start/vite`; render a minimal lit low-poly test desk & room with 3 predefined `CameraDirector` transitions (`BRIEFING_FOLDER`, `OFFICE_OVERVIEW`, `INVESTIGATION_BOARD`) behind a 2D overlay; verify WebGL context-loss recovery (`webglcontextlost`/`webglcontextrestored`), gesture-gated audio behavior, bundle footprint (`<= 2.5 MB` target), and mobile FPS/memory (`>= 30 FPS` target); verify clean automatic switch to the existing Phase 4 2D workspace.
- **Dependencies:** Explicit user authorisation + live Devvit playtest access (`devvit login` + public test subreddit) for real Reddit desktop & mobile WebView validation.
- **Deliverables:** Isolated prototype telemetry report (bundle size, draw calls, mobile FPS, WebGL recovery, CSP audit) and a documented **Go / No-Go Decision** (R3F v9 vs. Vanilla Three.js vs. 2D Noir Fallback).
- **Acceptance Criteria:** Zero live CSP violations; zero mobile scroll traps; smooth transitions (`>= 30 FPS` on mobile test device or clean automatic degradation to Tier 2/Tier 3); bundle within budget; explicit user approval of Go/No-Go outcome before any `R3–R5` work begins.
- **Status:** **`Not Started`**.

---

### Phase 3 — Server Game Engine, Case Logic & Redis Persistence
- **Objective:** Implement the complete server-authoritative game engine for **THE 9:17 CASE** with anti-spoiler protection and typed Devvit Redis persistence.
- **Completed Locally (Mocked Redis):** Pure DTOs (`src/shared/types/{case,session,health}.ts`), server-only `case-01-917.ts` & `registry.ts`, `sanitizer.ts` (including server-gated `discoveredContradictions` for reload reconstruction), `contradictions.ts`, `scoring.ts` (exact 1,000-pt formula + accusation validation), `redisStore.ts` (verified against `@devvit/redis@0.15.6` types; tested with `InMemoryDevvitRedisMock` + atomic `SET NX` lock), minimal Phase 3 Hono routes (`GET /api/case/current`, `GET /api/case/progress`, `POST /api/case/inspect`, `POST /api/case/contradict` with machine-readable error codes), and 25 passing server unit/route tests.
- **Remaining Gate:** Live Devvit serverless execution and real Devvit Redis persistence verification across reloads in a live Reddit test subreddit.
- **Status:** **`Partially Complete — Implemented & Locally Verified (Mocked Redis); Live Devvit Redis/Runtime Validation Blocked`**.

---

### Phase 4 — Core 2D Investigation UI (Steps 1 – 5)
- **Objective:** Deliver the functional, readable, mobile-first **2D Noir investigation interface** covering Steps 1–5 integrated cleanly with the Phase 3 Hono server engine, serving both as the working core investigation UI and as the guaranteed zero-WebGL 2D fallback baseline.
- **Scope Implemented Locally (Steps 1–5 — 2D Baseline Only):**
  - Typed API client (`src/client/api/caseApi.ts`) and race-safe server-authoritative state controller (`investigationState.ts`, `useInvestigation.ts`) integrating `GET /api/case/current`, `GET /api/case/progress`, `POST /api/case/inspect`, and `POST /api/case/contradict`.
  - **Step 1 — Case Briefing (`BriefingView.tsx`):** Canonical non-spoiler briefing for `THE 9:17 CASE`, Aegis-7 / Vault Unit B classification, suspect/exhibit/contradiction counts, Wing B `1F/2F/3F` floorplan & transit benchmarks, `Start / Continue Investigation` CTA, and upfront Guest Preview Mode callout.
  - **Step 2 — Evidence Locker & Forensic Inspector (`EvidenceLockerView.tsx`):** All 6 exhibits (`E1–E6`), `All/Uninspected/Inspected` filters, server-triggered forensic unsealing, parchment findings, amber fact tags, linked timeline events, loading/error/locked/empty states, and sealed Guest preview.
  - **Step 3 — Suspect Dossiers & Interrogation (`SuspectsView.tsx`):** Dr. Arthur Miller, Sarah Vance, and James Mercer dossiers, all 9 verbatim canonical statements with IDs, `Compare Alibis` view, `Challenge on Board` selection, and server-gated confrontation dialogue.
  - **Step 4 — Red-String Investigation Board (`InvestigationBoardView.tsx`):** Statement + Exhibit selector, server-only contradiction verification, pinned SVG red-string & push-pin visual connections, neutral non-spoiler mismatch feedback, `403`/`409`/`401`/network handling, UI duplicate guard, and reload restoration.
  - **Step 5 — Progress, Timeline & Hint Status (`InvestigationProgressBar.tsx` + `InvestigationBoardView.tsx`):** Compact persistent progress strip (`Exhibits X/6`, `Contradictions Y/3`, progress bar, manual `Sync`), chronological server-unlocked timeline (`6 -> 18` events), and an honest **`UNAVAILABLE · API DEPENDENCY`** notice for missing `POST /api/case/hint` (zero client-side hints).
  - **Explicit Scope Separation:** All 3D Detective's Office scenes, 7-beat Classified Briefing animations, `CameraDirector`, 3D character presentation, ambient audio, and enhanced cinematic 2D fallback visuals are **not** part of this completed Phase 4 baseline and are tracked separately under **Phase 2** and **Section 7 (Redesign Workstream `R1–R5`)**.
- **Antigravity-Reported Local Verification (Dec 4, 2026 — Local / Mocked ONLY; NOT Independently Verified Live Devvit Results):** **40/40 aggregate tests PASS** (`5` Phase 1 + `25` Phase 3 + `10` Phase 4 API, reducer, rendered React component & 360px static overflow/touch-target tests), `tsc --build` **PASS**, `eslint` **PASS**, `vite build` **PASS**, and 24-marker `dist/client/` bundle security scan **PASS** (`0` leaks).
- **Remaining Gate:** Live desktop & mobile Reddit WebView visual/touch rendering, live `splash.html` -> `game.html` transition, and live Devvit Redis reload persistence.
- **Status:** **`Partially Complete — 2D Core UI Locally Implemented; Live Validation Blocked; Future 3D Integration Pending Phase 2 Feasibility & Separate Authorisation`**.

---

### Phase 5 — Final Accusation, Case Reveal & Reddit Social Integration (Steps 6 – 8 + Optional Hint API)
- **Objective:** Complete the end-to-end single-case gameplay loop with irreversible accusation review, Case Reveal, 1,000-point Detective Report, real per-case Reddit leaderboard, spoiler-free sharing, and optional progressive hint delivery.
- **Scope:**
  - Server endpoints: `POST /api/case/accuse` (wiring verified `scoring.ts` + atomic `SET NX` lock + immutable submission + leaderboard `zAdd` + community `stats`), `GET /api/case/leaderboard`, `POST /api/case/share` (optional `reddit.submitComment` + spoiler-free card), and optional `POST /api/case/hint` (wiring `redisStore.recordHintReveal()` to unlock server-stored `hint-1..3` one at a time, replacing Phase 4's honest unavailable notice).
  - Client UI: Two-Step Final Accusation (**Stage 6A** Suspect + 2 Clues builder -> **Stage 6B** Read-only Pre-Lock Warrant Review with Back/Confirm), **Step 7** Case Reveal (motive, reconstruction, key evidence breakdown, affirmative clearances), **Step 8** Detective Report (`0–1,000` ledger, Grade `S`/`A`/`B`/`C`, `CASE SOLVED`/`CASE UNSOLVED`), real per-case Leaderboard (`zRange` descending + rank + honest empty state), post-verdict Suspect Consensus, Spoiler-Free Share panel (clipboard + `<textarea>` fallback + optional thread comment), and Moderator Menu post creator (`post:{postId}:caseId`).
- **Dependencies:** Phase 3 server engine & Phase 4 2D investigation loop (both implemented locally; live Devvit playtest required before closing Phase 5's live acceptance gate) + explicit user authorisation.
- **Acceptance Criteria:** (1) Accusation locks permanently via `SET NX` and survives reload; (2) repeat accusations return locked verdict (`409`) without altering score/rank; (3) real Redis leaderboard sorts descending accurately; (4) spoiler-free share card leaks zero culprit/clue answers; (5) `submitComment` & clipboard fallback degrade gracefully; (6) Guest users encounter clean sign-in guidance with zero errors.
- **Status:** **`Not Started`**.

---

### Phase 6 — Final QA, Optimisation, Documentation & Deployment
- **Objective:** Complete end-to-end QA, security/CSP verification, mobile optimisation, production Reddit deployment, and hackathon/portfolio submission packaging.
- **Scope:** Full QA matrix (Grades `S`/`A`/`B`/`C`, `E4+E2`, `E4+E3`, `E2+E3`, blind guess, wrong suspect, 0–3 hints, Guest mode, empty leaderboard, WebGL-disabled 2D fallback); live DevTools CSP & client-bundle secret-leak audit; mobile performance tuning; production `devvit upload` + `devvit install` on public test subreddit (<200 members) + pinned playable post; updated `README.md` with architecture & screenshots; <60s demo video and Devpost submission.
- **Dependencies:** Phase 5 completed & verified live (plus R5 if Cinematic Redesign is authorised and passes Phase 2 / R2 Go gate) + explicit user authorisation.
- **Status:** **`Not Started`**.

---

## 7. Proposed Cinematic Redesign Workstream (`R1 – R5` — Separate From Completed Phase 4 2D Baseline)

> [!NOTE]
> **Strict Separation:** The workstream below covers the proposed transition from the completed Phase 4 2D Noir workspace into the full Hybrid 3D Cinematic Detective Experience defined in [CASE24_MASTER_CINEMATIC_DESIGN_SPEC.md](file:///d:/AnewStart/CASE24_MASTER_CINEMATIC_DESIGN_SPEC.md). **None of `R2–R5` are implemented or authorised.** The existing Phase 4 2D interface remains preserved intact as the working zero-WebGL baseline.

| ID | Workstream | Scope & Boundary | Status | Dependencies & Gate |
| :---: | :--- | :--- | :---: | :--- |
| **`R1`** | **Master Cinematic Design Specification** | Consolidated design blueprint (`CASE24_MASTER_CINEMATIC_DESIGN_SPEC.md`): 7-beat Classified Briefing, 4-zone 3D Detective's Office, 17-preset `CameraDirector`, sound design, mobile-first overlays, 3-tier fallback split, and explicit `UNVERIFIED` tagging. *(Doc only — does **not** authorise implementation.)* | **`Documentation Complete`** | Approved in principle; revised Dec 4, 2026. |
| **`R2`** | **Live Devvit & 3D Feasibility Validation** *(Aligned with Phase 2)* | Live Devvit baseline playtest (`devvit login` + test subreddit) + time-boxed (`4–6h`) isolated Three.js / R3F v9 prototype in `game.html` (Plan B: Vanilla Three.js; Plan C: existing Phase 4 2D fallback) testing WebGL2 stability, mobile FPS/memory, `webglcontextlost` recovery, audio autoplay, and Devvit CSP. | **`Proposed — Not Started`** | Explicit user authorisation + `devvit login` + public test subreddit (<200 members). Produces mandatory **Go / No-Go Gate**. |
| **`R3`** | **Classified Briefing & 3D Detective's Office** | Build the 4-zone compact 3D Noir room (`Detective's Desk / Evidence Table`, `Investigation Wall`, `Interrogation Area`, `Vault B Display Alcove`), 7-beat **Classified Case Briefing** opening sequence, deterministic **`CameraDirector`** state machine, stylized 3D suspect busts (4 procedural states), and gesture-unlocked local/procedural noir audio. | **`Proposed — Not Started`** | Strictly conditional on **`R2` / Phase 2 GO approval** + explicit user authorisation. |
| **`R4`** | **Gameplay Mechanics Integration & Cinematic Fallback Enhancements** | Connect existing verified Phase 3/4 `caseApi` & `useInvestigation` state (and Phase 5 if built) to 3D prop transitions (`E1–E6`), suspect interrogation framing, animated Red-String Wall, Detective Journal, 3-tier automatic degradation (`Standard 3D` -> `Reduced-Detail 3D` -> `2D Fallback`), and optional **proposed (not yet implemented)** cinematic 2D fallback enhancements (7-beat CSS intro, 4-state SVG noir portraits, styled 2D backdrops) layered cleanly on top of the Phase 4 2D baseline. | **`Proposed — Not Started`** | `R3` complete + explicit user authorisation. Zero client-side solution leakage; zero bypass of server inspection/contradiction checks. |
| **`R5`** | **Cinematic Polish, Performance & Fallback QA** | Mobile `360px` vertical-offset framing QA, draw-call (`<= 40`), triangle (`<= 30k`), asset-size (`<= 2.5 MB`), DPR (`<= 1.5` mobile), and `frameloop="demand"` optimisation, WebGL-disabled 2D fallback parity testing, and full client-bundle secret-leak re-audit in live Reddit WebViews. | **`Proposed — Not Started`** | `R4` complete + explicit user authorisation. |

---

## 8. Immediate Next Action Before Any New Implementation (No Phase Authorised)

1. **Resolve the Live Devvit Validation Blocker (Closes Live Gates for Phases 1, 3 & 4 Together):** Authenticate via `npx.cmd devvit login` in `d:\AnewStart`, supply a public test subreddit (<200 members), and run live `devvit playtest` to independently verify Hono serverless execution, real Devvit Redis persistence across reloads, `splash.html` -> `game.html` expansion, Phase 4 2D UI rendering on desktop & mobile Reddit WebViews, and zero browser CSP errors.
2. **Review Project Status & Confirm Hackathon Deadline:** Review live playtest findings and confirm the official Devpost submission deadline **before deciding** on any new implementation work.
3. **Await Explicit User Authorisation:** Do **not** automatically select or start **Phase 2 (`R2`)**, **Phase 5**, **Phase 6**, or **Redesign `R3–R5`**—all remain **`Not Started`** until explicitly authorised.
