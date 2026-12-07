# CASE 24 — THE DAILY DETECTIVE
## Master Cinematic Design Specification

> [!IMPORTANT]
> **Document Status:** **Design Specification Only — No Implementation Phase Authorized.**
> - This specification consolidates the existing project documentation and the approved **Cinematic Redesign Blueprint** into a single authoritative design reference.
> - **Preserved Implementation Baseline:** Existing local Phase 1 (Devvit Web Hono foundation), Phase 3 (server game engine & mocked Redis persistence), and Phase 4 (2D Noir Core Investigation UI, Steps 1–5) remain intact and separate from this proposed cinematic redesign.
> - **Canonical Mystery Source of Truth:** `case_01_dossier.md` (Revision 3 — Approved & Locked) remains immutable and completely unchanged.

---

## Document Control & Consolidated Sources

| Attribute | Locked Value |
| :--- | :--- |
| **Project** | **CASE 24 — The Daily Detective** |
| **First Playable Case** | **Case #01: THE 9:17 CASE** (`case-01-917`) |
| **Target Platform** | Reddit Developer Platform (**Devvit Web**) |
| **Devvit App Slug** | `case24-detective` (locked in `devvit.json`) |
| **Backend Framework** | **Hono** (`hono` + `@hono/node-server` + `@devvit/web/server`) |
| **Visual Direction** | **Cinematic Detective Experience** (Hybrid 3D Noir Environment + Accessible 2D Overlays + 2D Noir Fallback — Phase 4 2D workspace implemented locally; proposed cinematic 2D fallback enhancements not yet implemented) |
| **Design Priority** | **Immersion First** (grounded on the verified server-authoritative single-case MVP) |
| **Opening Sequence** | **The Classified Case Briefing** (7-beat cinematic intro into the Detective's Office) |

### Source Documents Consolidated
1. `case_01_dossier.md` (Rev. 3) — Immutable canonical mystery truth for **THE 9:17 CASE** (3 suspects, 9 statements, 6 exhibits `E1–E6`, 18 timeline events, 3 contradictions, 3 progressive hints, Sarah Vance financial/outside-buyer motive, airtight innocent clearances, and exact 1,000-point scoring rules).
2. `3d_architecture.md` — Existing Hybrid 3D compact room layout, `CameraDirector` preset table, character presentation, Three.js / R3F feasibility analysis, performance budgets, and three-tier 2D fallback model.
3. `implementation_plan.md` — Approved Hono backend standardization, server-authoritative security model, Redis persistence schema, and Phases 0–6 roadmap.
4. `project_status.md` — Latest verified implementation ledger (December 4, 2026: Phases 1, 3, and 4 local 2D Core UI verified with 40/40 automated tests; live Reddit playtest and live Devvit Redis blocked pending `devvit login` and public test subreddit).
5. `decision_risk_register.md` — Architectural Decision Log (`ADR-01`–`ADR-07`), open unverified technical questions, and risk register (`R-01`–`R-10`).

---

## A. Game Vision and Experience

### A.1 Core Player Fantasy
**CASE 24 — The Daily Detective** must feel like stepping into a dimly lit, late-night detective's office moments after a high-stakes containment breach—not like navigating a multi-tab web dashboard. Every interaction should reinforce spatial presence, investigative tension, and tactile discovery while preserving instantaneous reading clarity on both mobile phones and desktop monitors.

The core experience fuses four pillars:
1. **Atmosphere & Physical Presence:** A compact, moody 3D nocturnal detective's office lit by warm tungsten desk lamps against cold blue window shadows, subtle rain/room tone, and tangible physical anchors for every suspect and exhibit.
2. **Directed Cinematography:** Smooth, deterministic camera transitions (`CameraDirector`) guide the player's eye from a classified case folder to a UV forensic tray, an interrogated suspect's expression, or the red-string investigation wall—without disorienting free-camera navigation.
3. **Tactile Deduction:** Examining exhibits unseals real forensic documents on muted parchment surfaces; exposing lies snaps taut red strings across the wall-mounted Investigation Board.
4. **Effortless Readability & Universal Playability:** Every word of testimony, every timestamp, and every control lives inside crisp, accessible React 2D overlays—backed by the already-implemented Phase 4 2D Noir workspace as the verified local baseline, plus optional **proposed (not yet implemented)** cinematic 2D fallback enhancements, so zero players are ever locked out by WebGL or device constraints.

### A.2 Current 2D Dashboard Workspace vs. Proposed Cinematic Experience

| Dimension | Current Phase 4 2D Workspace (Already Implemented Locally) | Proposed Cinematic Detective Experience (`Proposed — Not Yet Implemented`) |
| :--- | :--- | :--- |
| **Entry Experience (`game.html`)** | Opens directly onto a tabbed `Briefing` page with metadata cards and navigation tabs. | Opens into a dramatic 7-beat **Classified Case Briefing** (dark screen, desk lamp fade-in, animated classified folder reveal, `OPEN CASE FILE` camera transition into the Detective's Office). |
| **Primary Navigation Paradigm** | Flat top/bottom page tabs (`Briefing`, `Evidence`, `Suspects`, `Board`) swapping full-screen panels. | Spatial **Detective's Office** hub with four physical interaction zones (`Detective's Desk / Evidence Table`, `Investigation Wall`, `Interrogation Area`, `Vault B Display Alcove`) navigated via sleek zone controls and smooth predefined camera transitions. |
| **Evidence Examination (`E1–E6`)** | 2D card grid opening a full-width forensic report screen. | Predefined camera transition to the physical prop on the forensic desk or Vault B alcove (e.g., 365nm UV lamp illuminating Sarah's portfolio for `E4`, illuminated IT terminal for `E5`, Vault B cutaway for `E3`) while the crisp parchment forensic sheet opens cleanly beside/below it. |
| **Suspect Interrogation** | Tabbed suspect profile cards + testimony list. | Predefined camera transition framing the seated suspect across the lamp-lit interrogation desk with subtle breathing/posture shifts and lighting tension that intensifies only when the server confirms contradictions; 2D dialogue overlays keep all nine statements effortless to compare. |
| **Red-String Investigation Board** | Stacked 2D selection cards and SVG connectors on a dotted pinboard surface. | Predefined camera transition square to the wall-mounted slate/cork **Investigation Wall**; verified links animate taut crimson twine between pinned testimony notes and exhibit cards, preserving full reload persistence. |
| **Sensory Atmosphere** | Silent static 2D Noir CSS surfaces. | Subtle film grain, warm amber vs. cold blue noir lighting, restrained ambient soundscape (rain, clock tick, paper rustle, pin snap — unlocked on user gesture with mute control; audio in Reddit WebViews **`UNVERIFIED — REQUIRES LIVE DEVVIT TESTING`**). |
| **2D Fallback Baseline vs. Proposed Enhancements** | **Implemented Today:** Playable 2D Noir interface (`BriefingView`, `EvidenceLockerView`, `SuspectsView`, `InvestigationBoardView`, `InvestigationProgressBar`, `CaseWorkspace`, `caseApi`, `useInvestigation`). | **Preserved + Proposed Upgrade (`Not Yet Implemented`):** Existing Phase 4 2D UI acts immediately as the functional Tier 3 zero-WebGL baseline. Proposed cinematic 2D fallback enhancements (7-beat CSS Classified Briefing transitions, 4-state SVG Noir suspect portraits, styled 2D room backdrops, ambient audio) are **not yet implemented** and require separate authorization. |

### A.3 Dual-Entry Reddit Contract (`splash.html` vs. `game.html`)
- **Inline Feed Cover (`splash.html`):** Remains **100% lightweight 2D HTML/CSS/React** with **zero Three.js and zero WebGL context creation**. Users scrolling Reddit encounter a classified dossier cover (`CASE 24 · THE 9:17 CASE · FILE #01`) with upfront Guest Preview notice and a synchronous `requestExpandedMode(event.nativeEvent, 'game')` CTA. *(Live Reddit feed rendering and `requestExpandedMode` behavior remain **`UNVERIFIED — REQUIRES LIVE DEVVIT TESTING`**.)*
- **Expanded Investigation Workspace (`game.html`):** Proposed home for the **Classified Case Briefing** opening sequence, lazy-loaded 3D Detective's Office, automatic 3-tier degradation to 2D Noir Fallback, and all interactive 2D overlays. *(Three.js, React Three Fiber, WebGL2 stability, audio, and mobile WebView performance remain **`UNVERIFIED — REQUIRES LIVE DEVVIT TESTING`**.)*

---

## B. Opening Cinematic — The Classified Briefing

The opening sequence launches when the player enters `game.html` for a new investigation. It establishes immediate noir immersion without disclosing Sarah Vance as the culprit, her motive, or any uninspected forensic findings.

### B.1 Complete 7-Beat Opening Sequence

| Beat | Stage Name | Visual & Camera Presentation | Audio & Atmosphere | Player UI / Interaction |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **Dark Screen & Atmospheric Intro** | Screen begins almost completely dark (`#080A0E`) with subtle procedural film grain and a cool blue nocturnal edge vignette. A warm overhead desk lamp slowly fades up (`~800ms`), carving a tight amber pool onto dark walnut grain. Camera preset: `BRIEFING_DARK` -> `BRIEFING_FOLDER`. | Subtle ambient rain & distant room tone queued for unlock on first user interaction (visual sound-toggle badge shown cleanly). | Subtle `Skip Intro` button (`>= 44px`) in top corner for returning players or accessibility; reduced-motion users skip slow fades immediately. |
| **2** | **Classified Folder Appears** | Centered under the warm lamp sits a physical dark manila/charcoal classified dossier folder embossed with a red confidentiality stamp and brass clasp. | Soft paper slide accent (once audio unlocked). | Folder cover displays crisp high-contrast typography:<br>**`CASE 24`**<br>**`CASE #01`**<br>**`CLASSIFIED INVESTIGATION`** |
| **3** | **Case File Reveal (`THE 9:17 CASE`)** | Folder cover opens smoothly (`~600ms` hinge animation; instant reveal under `prefers-reduced-motion`), exposing a muted parchment case sheet beneath the warm tungsten light. Camera preset shifts slightly tighter: `BRIEFING_REVEAL`. | Subtle folder creak / paper turn. | Display serif title appears cleanly:<br>**`THE 9:17 CASE`**<br>Subtitle: `Meridian Research Institute · Wing B · 9:17:04 PM` |
| **4** | **Incident Briefing Presented** | Warm parchment dossier overlay displays the canonical public summary sourced from `GET /api/case/current` (`caseData.incidentSummary` & `metadata`) while the physical folder remains framed softly beneath/behind. | Quiet clock tick + ambient room tone. | Canonical non-spoiler briefing text:<br>- *At 9:17:04 PM, the Aegis-7 Micro-Cell vanished from Vault Unit B inside Cleanroom Lab 4.*<br>- *Three people were inside Wing B: Dr. Arthur Miller, Sarah Vance, and James Mercer.*<br>- *All three have provided alibis. One of them is lying.*<br>- Displays `3 Suspects`, `6 Exhibits`, `3 Contradictions`, and clear **Guest Preview Mode** notice if `!isAuthenticated`. |
| **5** | **Detective Assignment** | Confidentiality stamp settles; briefing text highlights the player's directive with clean typographic focus. | Subtle low tonal swell. | Displays:<br>**`YOUR INVESTIGATION BEGINS NOW.`** |
| **6** | **`OPEN CASE FILE` Interaction** | Primary antique-gold action button illuminates cleanly in the lower safe zone (`>= 44px` tall, full-width on `360px` mobile). | First user click/tap cleanly unlocks Web Audio context (if not muted) and plays a crisp dossier clasp/page sound. | Player taps **`OPEN CASE FILE`** (or **`PREVIEW CASE FILE`** in Guest Mode). |
| **7** | **Cinematic Transition into Detective's Office** | `CameraDirector` executes a smooth damped sweep (`~850ms`) pulling back and rising from the briefing desk (`BRIEFING_REVEAL` -> `OFFICE_OVERVIEW`), revealing the full nocturnal Detective's Office: central investigation desk & forensic props, illuminated Investigation Wall, Interrogation Area across the table, Vault B Display Alcove, and the Detective's Journal control. | Ambient nocturnal office rain & clock soundscape settles into low unobtrusive background volume. | Main office zone HUD & compact persistent progress bar fade in cleanly; player now has full control over all four investigation zones. |

### B.2 Opening Flow State Machine & Returning-Player Handling

```mermaid
stateDiagram-v2
    [*] --> FetchSession: "game.html mounts (GET /api/case/current)"
    FetchSession --> LoadError: "Network / API Error"
    LoadError --> FetchSession: "Retry Connection"
    FetchSession --> OfficeHub: "Returning player (inspected > 0 or contradictions > 0)"
    FetchSession --> Beat1_DarkIntro: "New session or Replay Briefing"
    Beat1_DarkIntro --> Beat2_FolderAppears: "Lamp fade-in (~800ms) / Instant if reduced-motion"
    Beat2_FolderAppears --> Beat3_CaseReveal: "Folder opens (~600ms)"
    Beat3_CaseReveal --> Beat4_Briefing: "Title & canonical summary presented"
    Beat4_Briefing --> Beat5_Assignment: "Assignment & Guest notice shown"
    Beat5_Assignment --> Beat6_AwaitCTA: "Show OPEN CASE FILE"
    Beat6_AwaitCTA --> Beat7_CameraSweep: "Click OPEN CASE FILE (unlocks audio)"
    Beat1_DarkIntro --> OfficeHub: "Click Skip Intro"
    Beat4_Briefing --> OfficeHub: "Click Skip Intro"
    Beat7_CameraSweep --> OfficeHub: "Camera reaches OFFICE_OVERVIEW (~850ms)"
```

- **Returning Player Rule:** If server progress indicates `inspectedCount > 0` or `discoveredCount > 0`, land cleanly in `OFFICE_OVERVIEW` (with a subtle **"Replay Briefing"** action inside the Case Journal/Desk so players can re-read the briefing or rewatch the opening at any time without friction).
- **2D Fallback Status (`Implemented Baseline` vs. `Proposed Enhancement`):**
  - **Already Implemented (Phase 4 Local 2D Baseline):** Opens directly onto the static 2D Noir `BriefingView` with zero WebGL and zero opening animation.
  - **Proposed Cinematic 2D Fallback Enhancement (`Not Yet Implemented`):** In a future authorized cinematic fallback pass, Beats 1–7 would play via CSS opacity/transform transitions over a styled 2D dark walnut/lamp backdrop with gesture-unlocked audio and zero WebGL required.
- **Runtime Verification Note:** 3D folder/lamp animation performance and gesture-unlocked audio playback inside Reddit desktop and mobile WebViews are **`UNVERIFIED — REQUIRES LIVE DEVVIT TESTING`**.

---

## C. Detective Office Environment

Rather than a sprawling multi-floor 3D building that creates navigation friction and mobile memory risk, **THE 9:17 CASE** unfolds inside **one compact, atmospheric 3D nocturnal Detective's Office** organized around a central camera pivot with **four distinct, tightly framed interaction zones**.

### C.1 Top-Down Spatial Room Layout

```mermaid
flowchart TD
    subgraph Office["Compact 3D Noir Detective's Office (Single Scene · Central Camera Pivot)"]
        direction TB
        Wall["NORTH WALL — Zone 2: Investigation Wall<br/>Slate/Cork Pinboard · Pinned Statements & Exhibit Cards · Animated Red Strings · Track Spotlight"]
        Center["CENTER — Camera Pivot & Warm Overhead Lamp Pool<br/>Venetian-Blind Shadow Streaks · Cool Blue Window Rim (West)"]
        Desk["WEST / FOREGROUND — Zone 1: Detective's Desk & Evidence Examination Table<br/>Classified Case File · Detective Journal · Forensic Props (E1, E4 UV Lamp & Portfolio, E5 IT Terminal, E6 Dispatch Reel)"]
        Interrogation["EAST — Zone 3: Interrogation Area<br/>Suspect Chair Across Lamp-Lit Table · Single Mounted Suspect (Miller / Sarah / James) · Dramatic Rim Light"]
        Alcove["SOUTH-EAST ALCOVE — Zone 4: Crime-Scene / Vault B Display Alcove<br/>Illuminated Tabletop Wing B 3-Floor Cutaway (East Service Stairwell E2) & Stylized Vault Unit B Model (E3)"]

        Wall --- Center
        Desk --- Center
        Center --- Interrogation
        Center --- Alcove
    end
```

```text
             [ NORTH: ZONE 2 — INVESTIGATION WALL ]
           +-----------------------------------------+
           |  [Pinned Notes]  ~~~RED~~~  [Exhibits]  |
           |  [Timeline Rail]  STRINGS   [Evidence]  |
           +-----------------------------------------+
  [WEST]                                               [EAST]
  Rainy     +-------------------+    +-------------------+
  Noir      | ZONE 1: DETECTIVE |    | ZONE 3:           |
  Window    | DESK & FORENSIC   | () | INTERROGATION     |
  (Cold     | EXAMINATION TABLE | <- | AREA              |
  Blue Rim) | - Case File &     |Cam | - Single Active   |
            |   Journal         |Piv |   Suspect Chair   |
            | - E1 Folder       |    | - Warm Key + Rim  |
            | - E4 UV Lamp &    |    +-------------------+
            |   Zipped Portfolio|
            | - E5 IT Terminal  |    +-------------------+
            | - E6 Dispatch Reel|    | ZONE 4: VAULT B   |
            +-------------------+    | DISPLAY ALCOVE    |
                                     | - Wing B 3-Floor  |
                                     |   Stairwell (E2)  |
                                     | - Vault Unit B &  |
                                     |   SOP-14 (E3)     |
                                     +-------------------+
```

### C.2 Detailed Specification of the Four Interaction Zones

| Zone | Visual Composition & Props | Functional Role & Canonical Case Links |
| :--- | :--- | :--- |
| **Zone 1: Detective's Desk / Evidence Examination Table** | Heavy dark walnut desk integrated with a brushed-steel forensic side tray under a brass banker's/overhead cone lamp (`#C9A45C`). Holds the physical **Classified Case Folder**, leather-bound **Detective's Journal**, and distinct low-poly exhibit props: `E1` Corridor Cam & badge folder, `E4` 365nm UV forensic lamp over Sarah's zipped black insulated portfolio & watch-clasp swab tray (violet glow intensifies **only** after server inspection!), `E5` glowing amber-green IT audit workstation terminal, and `E6` Central Dispatch magnetic reel/intercom log unit. | Hub for the **Classified Briefing**, **Detective's Journal**, **Evidence Locker (`E1–E6`)**, and tactile forensic inspection of `E1`, `E4`, `E5`, and `E6`. |
| **Zone 2: Investigation Wall** | Wall-mounted dark slate/cork crime board lit from above by a narrow gallery track spotlight. Displays clean pinned note silhouettes for statements, exhibit index cards, and timeline markers, with glowing muted-crimson red string lines (`#C93B3B`) and push-pins rendered dynamically upon server-verified contradictions. | Physical anchor for the **Red-String Contradiction Engine** (`c-alibi`, `c-method`, `c-forensic`) and the server-unlocked **Chronological Incident Timeline**. |
| **Zone 3: Interrogation Area** | Opposite side of the lamp-lit table facing a single wooden/leather interrogation chair framed against deep charcoal walls crossed by subtle Venetian-blind shadow streaks. Only the actively interviewed suspect is mounted in the chair, paired with moody key/rim lighting. | Dedicated interrogation space for **Dr. Arthur Miller**, **Sarah Vance**, and **James Mercer** (all 9 canonical statements + server-gated confrontation responses), plus wide-angle staging reserved for **Phase 5 Final Accusation & Case Reveal**. |
| **Zone 4: Crime-Scene / Vault B Display Alcove** | Illuminated recessed tabletop architectural display case adjacent to the desk, housing two clean stylized miniatures: (1) a 3-floor cutaway schematic of **Wing B's East Service Stairwell** clearly illustrating the `1F Sealed Utility Door`, `2F Library Rear Service Door`, and `3F Equipment Airlock` (`E2`), and (2) a stylized scale model of **Vault Unit B** with its weight-sensor plinth, cryogenic chamber, and **SOP-14** binder (`E3`). | Spatial reasoning anchor for `E2` (closed stairwell door-contact route) and `E3` (Equipment Airlock PIN & Cryo-Purge Maintenance Mode bypass) without requiring a navigable multi-floor 3D building. |

---

## D. CameraDirector

**Strict Constraint:** **Zero unrestricted free-camera movement, zero FPS controls, and zero manual orbit dragging.** Free cameras break mobile touch scrolling, disorient casual Reddit players, and obscure 2D overlays. Every camera movement is driven exclusively by a deterministic **`CameraDirector`** state machine.

### D.1 Complete Predefined Camera Preset Table

| Player Context / Action | Camera Preset ID | Camera Framing & Cinematic Behavior |
| :--- | :--- | :--- |
| Opening Beat 1 (Dark Screen) | `BRIEFING_DARK` | Tight low-angle frame on dark desk surface; lamp intensity animates from near-zero up to warm key light. |
| Opening Beat 2 (Classified Folder) | `BRIEFING_FOLDER` | Crisp elevated top-angled medium close-up centered on the closed classified folder and red stamp. |
| Opening Beats 3–6 (Case File Reveal & CTA) | `BRIEFING_REVEAL` | Slightly tighter downward framing as the folder opens to reveal `THE 9:17 CASE` parchment briefing. |
| Opening Beat 7 / Office Hub Overview | `OFFICE_OVERVIEW` | Establishing three-quarter noir angle showcasing the desk lamp, Investigation Wall, Interrogation Area, and Vault B Display Alcove in balanced shadow. |
| Open Detective's Desk / Evidence Locker / Journal | `DETECTIVE_DESK` | Warm over-the-desk shot framing the classified folder, case journal, and spread of physical exhibit props (`E1–E6`). |
| Inspect **`E1`** (`ev-corridor-log`) | `EVIDENCE_CORRIDOR` | Tight downward angle onto the security badge folder and Corridor Cam 3A log monitor on the desk. |
| Inspect **`E2`** (`ev-door-log`) | `EVIDENCE_DOOR_ACCESS` | Focused pan onto Zone 4's illuminated **3-floor Wing B East Stairwell architectural schematic** and Facilities door-contact log roll. |
| Inspect **`E3`** (`ev-vault-sop`) | `EVIDENCE_VAULT_DISPLAY` | Close-up on Zone 4's stylized **Vault Unit B cryogenic cutaway model** and Lab 4 SOP-14 manual. |
| Inspect **`E4`** (`ev-forensics`) | `EVIDENCE_FORENSIC_TABLE` | Smooth glide onto the brushed-steel forensic tray beneath the 365nm UV lamp highlighting the zipped black portfolio and watch-clasp swab tray (violet UV light engages only once `inspected === true`). |
| Inspect **`E5`** (`ev-it-telemetry`) | `EVIDENCE_IT_TERMINAL` | Angled close-up on the glowing IT audit workstation terminal on the forensic desk. |
| Inspect **`E6`** (`ev-dispatch-audit`) | `EVIDENCE_DISPATCH` | Focused angle on the external Central Dispatch audio-log console and CCTV hash-verification folder. |
| Interview **Dr. Arthur Miller** (`suspect-miller`) | `SUSPECT_MILLER` | Medium close-up across the interrogation table with cool analytical slate-blue rim lighting. |
| Interview **Sarah Vance** (`suspect-sarah`) | `SUSPECT_SARAH` | Medium close-up across the interrogation table with neutral warm lamp lighting initially; subtle crimson rim-light intensity scales **only** as contradictions (`1 -> 3`) are verified by the server. |
| Interview **James Mercer** (`suspect-james`) | `SUSPECT_JAMES` | Medium close-up angled toward the security-side seat under steady warm desk-lamp light. |
| Open Investigation Wall / Link Contradictions | `INVESTIGATION_BOARD` | Clean, low-distortion straight-on framing of Zone 2's wall-mounted slate/cork Investigation Wall so red-string links read crisply behind 2D board controls. |
| *(Future Phase 5)* Open Final Accusation (Stage 6A & 6B) | `FINAL_ACCUSATION` | Pulls back to a dramatic wide interrogation-room frame encompassing the desk, overhead lamp, and suspect chair behind the 2D Two-Step Warrant Review overlay. |
| *(Future Phase 5)* Case Reveal & Detective Report | `CASE_REVEAL` | Dramatic spotlight shot centering on the culprit's seat and key proving exhibits behind the Case Reveal & Detective Report overlay. |

### D.2 Camera Transition, Interruption, Mobile Framing & Accessibility Rules
*(All 3D WebGL transition frame rates, `frameloop="demand"` GPU behavior, and mobile WebView viewport framing offsets below are design targets and remain **`UNVERIFIED — REQUIRES LIVE DEVVIT TESTING`**.)*
1. **Damped Transition Physics:** Smooth critically damped / cubic ease-out interpolation (`650–850 ms`) across camera `position`, `lookAt` target, and subtle `fov` adjustments.
2. **Immediate Interruptibility:** Rapidly clicking between zones, suspects, or exhibits immediately retargets the active interpolation curve from the camera's current live coordinates—zero queued animation lag and zero input lockouts.
3. **Demand-Driven Frame Invalidation (`UNVERIFIED` in Reddit WebViews):** Under target `frameloop="demand"`, camera lerps request frames continuously while distance-to-target exceeds an epsilon threshold (`< 0.002`), then settle to `0` idle GPU renders while the player reads transcripts or forensic reports.
4. **Responsive Viewport Safe-Zone Offsets (`UNVERIFIED` on Live Mobile Reddit WebViews):**
   - **Mobile Portrait (`360px–767px`):** `CameraDirector` applies an upward vertical framing offset so the 3D focal subject (suspect bust, UV tray, Vault B model, or Investigation Wall) stays cleanly centered inside the **upper 38–44%** of the viewport while the scrollable 2D overlay sheet occupies the **lower 56–62%** without hiding the subject.
   - **Desktop (`>= 768px`):** `CameraDirector` applies a subtle leftward horizontal framing offset so the docked right-hand 2D inspection/transcript drawer leaves the 3D subject unobstructed on the left/center stage.
5. **Reduced Motion Compliance (`prefers-reduced-motion: reduce` & Low-Power Mode):** Disables gliding camera sweeps and ambient camera sway; transitions cut cleanly (`0 ms` snap or brief `120 ms` cross-fade) to prevent vestibular discomfort.

---

## E. Gameplay Interactions (Canonical Player Journey)

Every gameplay step strictly binds to the existing server-authoritative API (`src/client/api/caseApi.ts` -> Hono `/api/case/*`) and canonical `case_01_dossier.md` (Rev. 3).

### E.1 Evidence Examination (`E1–E6`)
1. Player selects the **Detective's Desk / Evidence Locker** zone (or clicks a prop label in the 2D evidence selector).
2. All six canonical exhibits render strictly from server `caseData.evidence`:
   - `E1` (`ev-corridor-log`) — 3F Corridor Cam 3A & Main Badge Log
   - `E2` (`ev-door-log`) — Facilities Magnetic Door-Contact Log (East Service Stairwell)
   - `E3` (`ev-vault-sop`) — Lab 4 SOP-14 Manual & Vault Unit B Diagnostic Dump
   - `E4` (`ev-forensics`) — 365nm UV Forensic Swab & Thermal Calibration Report
   - `E5` (`ev-it-telemetry`) — IT Network, Communications & Workplace Audit
   - `E6` (`ev-dispatch-audit`) — CCTV Cryptographic Audit & External Dispatch Log
3. Selecting an exhibit glides `CameraDirector` to its physical prop (`EVIDENCE_CORRIDOR` .. `EVIDENCE_DISPATCH`).
4. If uninspected and authenticated, the client invokes `POST /api/case/inspect` (with an explicit loading state). **Only after a `200 OK` server response**:
   - The physical prop's visual accent activates (e.g., `E4` UV lamp illuminates softly; `E5` terminal lights up).
   - Full parchment **Forensic Findings**, amber **Extracted Fact Tags**, and newly unlocked **Timeline Events** display in the 2D forensic drawer and automatically record into the Detective's Journal.
   - Authoritative progress refreshes via `GET /api/case/progress`.
5. **Guest Preview Mode:** Unauthenticated players can trigger a predefined camera transition to the exhibit prop and read its public catalog `title`, `category`, `location`, and `teaser`, with a clear **Sealed in Guest Preview Mode — Sign in to Reddit** notice and zero uninspected findings exposed.

### E.2 Suspect Interrogation (`Dr. Arthur Miller`, `Sarah Vance`, `James Mercer`)
1. Selecting the **Interrogation Area** glides `CameraDirector` into Zone 3 (`SUSPECT_MILLER`, `SUSPECT_SARAH`, or `SUSPECT_JAMES`), mounting only that suspect in the chair.
2. The 2D interrogation sheet displays the suspect's role, relationship to Aegis-7, initial investigator note, stated alibi, and their exact three verbatim canonical statements (`miller-s1..3`, `sarah-s1..3`, `james-s1..3`).
3. Players can toggle a clean **Compare Alibis** 2D comparison drawer to view all three suspects' stated alibis side by side.
4. Selecting **"Challenge on Board"** loads that `statementId` into Side 1 of the Red-String Contradiction Engine and transitions `CameraDirector` smoothly to `INVESTIGATION_BOARD`.
5. **Server-Gated Confrontations:** Confrontation dialogue never exists in initial client state; it unlocks and displays in crimson-accented dossier styling **only** when `stmt.contradicted === true` and `stmt.confrontationResponse` is returned by the server.

### E.3 Red-String Contradiction Engine
1. Entering Zone 2 frames the wall-mounted **Investigation Wall** (`INVESTIGATION_BOARD`).
2. Players see all nine suspect statements as pinned testimony notes and all six exhibits as evidence cards (clearly distinguishing `Inspected` vs. `Uninspected`).
3. Selecting 1 statement + 1 evidence item previews a dashed red-string target thread; submitting invokes `POST /api/case/contradict`.
4. **Server-Authoritative Outcomes:**
   - **Verified Match (`matched: true`):** Animates a taut glowing crimson red string snapping between the pinned note and exhibit card on the 3D/2D board, reveals the server's `deductionSummary` and unlocked `confrontationResponse`, and increments `discoveredCount / 3` (`c-alibi`, `c-method`, `c-forensic`).
   - **Invalid Pair (`matched: false`):** Displays a calm, neutral non-spoiler message strictly from `response.feedback` (`"No direct contradiction established..."`) and increments server `wrongAttempts` without hinting at the right answer.
   - **Prerequisite & Lock Errors:** Gracefully surfaces `403 EVIDENCE_NOT_INSPECTED` (with one-tap shortcut to inspect that exhibit), `409 CASE_LOCKED`, `401` Guest write block, and network retry states.
5. **Duplicate Protection & Reload Restoration:** Pairs already present in server-returned `caseData.discoveredContradictions` disable duplicate UI submission (`"Already Verified on Board"`) while keeping server-side `hSetNX` idempotency intact, and restore every pinned red string cleanly across full page reloads via `GET /api/case/current`.

### E.4 Timeline & Crime Reconstruction
- The **Crime Reconstruction Timeline** displays chronological events strictly from `caseData.timeline`: **6 baseline incident timestamps** initially (`8:45 PM` through `9:18:20 PM`), expanding dynamically up to **18 verified records** as exhibits `E1–E6` are inspected.
- Each unlocked entry displays its source exhibit badge (`E1`–`E6`), timestamp, actor, and verified summary, cross-referenceable against the public **Wing B Floorplan** and **Minimum Transit Benchmarks** (`1F -> 3F: 50–65s`, `2F -> 3F: 25–35s`) and Zone 4's cutaway schematic.

### E.5 Detective Journal, Progress & Progressive Hints
- **Persistent Progress HUD:** Compact non-intrusive bar pinned at the top showing server-derived `Exhibits X/6`, `Contradictions Y/3`, unlocked timeline count, progress bar, `3D / 2D` toggle, Audio mute toggle, and manual `Sync` (`GET /api/case/progress`).
- **Detective's Journal:** Collapsible reference drawer consolidating the Incident Briefing, Wing B Floorplan/Transit Benchmarks, all inspected forensic fact tags, and all pinned contradiction deductions without leaving the active 3D view.
- **Progressive Hints Status (Explicit Dependency):** While `case_01_dossier.md` defines 3 progressive hints (`hint-1..3`, `-15` pts each) and `redisStore.ts` supports `recordHintReveal()`, the current Phase 3 HTTP router (`src/server/routes/caseRoutes.ts`) does **not** expose `POST /api/case/hint`. Until an authorized hint endpoint is added (e.g., in Phase 5), the Journal displays a clearly labeled **Unavailable — Pending Server Hint API** notice with zero client-side hint text or simulated hints.

---

## F. Visual and Audio Identity

### F.1 Lighting, Atmosphere & Color System
- **Noir Lighting Rig (Proposed Target: Max 3 Active Lights in 3D — `UNVERIFIED — REQUIRES LIVE DEVVIT TESTING`):**
  1. **Ambient / Hemisphere Fill:** Deep nocturnal cold slate-blue (`#141923` / `#1B2840`, low intensity) simulating rainy midnight outside Wing B.
  2. **Warm Key Spotlight:** Restrained antique-tungsten desk/overhead cone lamp (`#C9A45C` -> `#E8C47A`) pooling softly onto the active focal zone (folder, forensic tray, or suspect face).
  3. **Contextual Accent / Rim Light:** Shifts smoothly per camera preset—cool analytical rim for Miller, subtle 365nm violet UV accent strictly at `E4` once inspected, muted crimson rim (`#C93B3B`) scaling solely with server-verified contradictions.
- **Color Palette (Harmonized with Existing `noir.css`):**
  - **Void / Shadows:** `#0D0F14` (near-black charcoal), `#141923` (primary surface), `#1B2230` (elevated slate), `#263043` (hairline borders).
  - **Parchment Reading Surfaces:** `#E7DFD0` (muted low-glare ivory/parchment), `#C4B79E` (aged paper edge), `#191D26` (deep ink — WCAG AAA readability), `#4B473E` (secondary metadata).
  - **Accents:** `#C9A45C` / `#E0C385` (antique gold evidence highlights), `#C93B3B` / `#F3A1A1` (muted crimson seals & red strings).
- **Materials & Film Texture:** Matte dark walnut desk, satin brushed steel forensic tray, rough slate/cork pinboard, paper-matte dossier sheets, and an ultra-subtle CSS procedural film-grain layer (`pointer-events: none`, disabled in Low-Power mode; mobile WebView compositing cost **`UNVERIFIED — REQUIRES LIVE DEVVIT TESTING`**).

### F.2 Typography (100% Self-Hosted Local Fonts)
Preserves the verified self-hosted latin-subset `@fontsource` fonts already bundled in `dist/client/` (zero external font requests):
- **Headings & Case Titles:** `Playfair Display` (600/700) — classical investigative dossier authority.
- **Body, Briefings & Testimony:** `Inter` (400/500/600) — high legibility down to `360px` mobile screens.
- **Timestamps, Exhibit Codes, Statement IDs & Telemetry:** `JetBrains Mono` (400/500) — forensic precision.

### F.3 Character Presentation (Stylized, Restrained, Zero Uncanny Rigs — `Proposed / Not Yet Implemented`)
- **Geometry (`UNVERIFIED — REQUIRES LIVE DEVVIT TESTING`):** Stylized low-poly noir upper-body seated figures/busts (clean sculptural shading lit dramatically by key & rim lights; single active suspect mounted in Zone 3 to keep target draw calls low).
- **4-State Procedural Posture & Lighting (No Heavy Mocap/Blendshapes):**
  1. `composed` — default calm seated posture.
  2. `attentive` — subtle lean-in when a testimony statement is selected.
  3. `pressured` — slight posture shift + warmer tension rim when 1–2 contradictions are confirmed by the server.
  4. `cornered` — tense posture + muted crimson rim accent only when all 3 contradictions are verified by the server.
- **Anti-Spoiler Rule:** All three suspects start strictly `composed` with neutral lighting; character posture/lighting NEVER hints at guilt before the player proves contradictions through the server.
- **2D Fallback Parity (`Proposed Enhancement — Not Yet Implemented`):** Local monochrome/gold/crimson 4-state SVG Noir Portraits are proposed for the future cinematic 2D fallback upgrade; the currently implemented Phase 4 2D workspace renders text-based suspect dossiers without SVG portraits.

### F.4 Sound Design & Mobile Autoplay Strategy (`Proposed — UNVERIFIED IN DEVVIT WEBVIEWS`)
*(Updates prior post-MVP audio deferral per the new Immersion-First Cinematic Blueprint. No audio engine or sound files are currently implemented; Web Audio and local audio playback inside Reddit desktop/mobile WebViews remain **`UNVERIFIED — REQUIRES LIVE DEVVIT TESTING`**.)*
- **Soundscape Elements:**
  - Soft distant rain against office glass (continuous subtle bed).
  - Quiet muffled mechanical clock tick (low-volume tension cue).
  - Crisp tactile UI Foley: classified folder open, parchment page rustle, forensic unseal chime, taut red-string snap & pin press on verified contradiction, dull muted thud on invalid pair.
- **Technical & UX Rules:**
  - **Strict Autoplay-After-Gesture Compliance (`UNVERIFIED` in Reddit WebViews):** Audio context initializes/resumes **only** after an explicit user interaction (`OPEN CASE FILE` tap or sound toggle), designed to respect browser/WebView autoplay policies (must be validated on live iOS WKWebView & Android WebView).
  - **Zero External Audio URLs (Devvit CSP):** All audio must be either lightweight procedural **Web Audio API synthesis** (0 KB asset overhead) or tiny locally bundled `.ogg`/`.mp3` files (`<= 250 KB` target budget) inside `dist/client/`.
  - **Persistent Mute/Unmute Toggle:** Always reachable (`>= 44px`) in the top HUD; respects silent start preference gracefully.

---

## G. Mobile-First UX (`360px` Minimum Width)

> [!NOTE]
> **Verification Split:** Static CSS/markup overflow and `44px` tap-target checks passed locally for the implemented Phase 4 2D workspace. Live mobile Reddit WebView touch scrolling, `100dvh` viewport sizing, WebGL + 2D overlay compositing, and real device frame rates remain **`UNVERIFIED — REQUIRES LIVE DEVVIT TESTING`**.

1. **Zero 3D Raycast Dependency:** Players may optionally tap highlighted 3D props on desktop/tablet, but **100% of navigation and actions** remain accessible via crisp, semantic 2D buttons (`>= 44px × 44px` minimum tap targets).
2. **Responsive Overlay Layout:**
   - **Mobile (`360px–767px`):** Compact top progress/status bar + unobstructed upper 3D viewport (~38–44% height) + scrollable dark/parchment bottom overlay sheet (~56–62% height) + sticky 4-zone bottom navigation bar (`Desk`, `Evidence`, `Suspects`, `Board`, each `>= 44px` tall).
   - **Desktop (`>= 768px`):** Top bar + zone switcher + full 3D office framed slightly left + docked right-hand dossier/transcript/board drawer (`max-w-lg`) or centered modal for Investigation Wall full-board pairing.
3. **Scroll Ergonomics & Pointer Isolation:**
   - Root `.noir-shell` uses `height: 100dvh`, `overflow: hidden`, and `overflow-x: hidden` (never rigid `100vh` that clips under Reddit mobile chrome; never `touch-action: none` on the root wrapper).
   - Overlay containers use `pointer-events: none` on transparent backdrop regions and `pointer-events: auto` strictly on interactive cards/scroll containers.
   - Avoid expensive CSS `backdrop-filter: blur()` stacked over live WebGL canvases on mobile WebViews; use solid translucent `#141923F0` surfaces instead.
4. **Accessibility:**
   - Semantic landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`), `aria-current`, `aria-pressed`, `role="status"` / `role="alert"`, high-contrast `:focus-visible` amber rings, full keyboard navigation, `prefers-reduced-motion` support, and a one-tap **`3D / 2D Lite`** mode switcher preserving all server-side progress.

---

## H. Technical Architecture

### H.1 Verified Local Facts vs. Unverified Technical Assumptions

> [!WARNING]
> **Strict Validation Boundary:** Local unit tests, builds, and localhost previews do **not** verify live Reddit Devvit WebView runtime behavior. Verified facts and unverified assumptions are separated explicitly below.

| Capability / Component | Verification Status | Evidence / Required Validation Gate |
| :--- | :---: | :--- |
| **Node `v24.15.0`, Vite 8, React 19, Tailwind 4, Hono 4, `@devvit/web@0.15.6`** | **VERIFIED (Local)** | `npm.cmd run test:types`, `lint`, `build`, and `test:unit` (40/40 PASS) verified Dec 4, 2026. |
| **Phase 3 Server Engine, Sanitiser, Contradictions & 1,000-Pt Scoring** | **VERIFIED (Local / Mocked Redis)** | 25 server unit/route tests + 24-marker `dist/client/` zero-leak scan PASS. |
| **Phase 4 2D Noir Core UI (`caseApi`, `useInvestigation`, Steps 1–5)** | **VERIFIED (Local / Mocked Redis)** | 10 client API, reducer, and rendered React UI tests PASS; serves locally on `localhost`. |
| **Self-Hosted `@fontsource` Fonts & Strict Local Asset Bundling** | **VERIFIED (Local Build)** | 14 latin font files emit cleanly into `dist/client/`; zero external URLs in built client. |
| **Live Devvit Serverless Runtime & Real Devvit Redis Persistence** | **`UNVERIFIED — BLOCKED`** | Blocked on `npx.cmd devvit login` and public test subreddit (<200 members). |
| **Live `splash.html` -> `game.html` `requestExpandedMode` & CSP Audit** | **`UNVERIFIED — BLOCKED`** | Requires live `devvit playtest` inside Reddit desktop & mobile clients. |
| **Three.js (`three`) + `@react-three/fiber` v9 inside Vite 8 + React 19 + Reddit WebViews** | **`UNVERIFIED — NOT STARTED`** | Zero 3D packages installed; must be tested in an isolated time-boxed Feasibility Prototype (Step R2) before full office build. |
| **Mobile iOS WKWebView & Android WebView WebGL2 Stability, FPS & Memory** | **`UNVERIFIED — NOT STARTED`** | Must measure real mobile FPS (`>= 30 FPS`), memory headroom, and `webglcontextlost` recovery in live playtest. |
| **Web Audio / Bundled Audio Autoplay & Volume Behavior in Reddit WebViews** | **`UNVERIFIED — NOT STARTED`** | Must verify gesture-gated audio unlock inside iOS & Android Reddit WebView iframes. |

### H.2 Three.js / React Three Fiber Strategy & Plan B (`All 3D Options UNVERIFIED in Devvit`)
- **Primary Candidate (`UNVERIFIED — NOT INSTALLED`):** `three` + `@react-three/fiber` v9 (the React 19-compatible major version), keeping `@react-three/drei` omitted unless a single tiny tree-shakeable helper proves strictly necessary. Bundling under Vite 8 + `@devvit/start/vite`, React 19 StrictMode WebGL lifecycle behavior, and Reddit WebView stability remain **`UNVERIFIED — REQUIRES LIVE DEVVIT TESTING`**.
- **Immediate Plan B — Imperative Vanilla Three.js (`UNVERIFIED — NOT INSTALLED`):** If `@react-three/fiber` v9 causes React 19 StrictMode double-context friction, Vite 8 bundling conflicts, or unacceptable bundle overhead during the feasibility prototype, drop R3F immediately and wrap a thin imperative **Vanilla Three.js `<canvas>` controller** inside one clean React component—retaining the visual design with zero reconciler overhead (still subject to live Devvit WebView WebGL2 testing).
- **Immediate Plan C — Complete 2D Noir Fallback (`Phase 4 Baseline Implemented Locally; Cinematic 2D Enhancements Proposed Only`):** If Reddit mobile WebViews exhibit WebGL crashes or severe memory/FPS issues, rely on the **already-implemented Phase 4 2D Noir workspace** (`Briefing`, `Evidence`, `Suspects`, `Board`) as a working zero-WebGL fallback, and optionally layer on **proposed (not yet implemented)** cinematic 2D fallback enhancements (7-beat CSS Classified Briefing transitions, 4-state SVG Noir portraits, styled 2D backdrops, and gesture-unlocked audio) only if explicitly authorized.

### H.3 Lazy-Loading, CSP Asset Bundling & WebGL Context Recovery (`All 3D/WebGL Runtime Mechanisms UNVERIFIED in Devvit`)
1. **Strict Entrypoint Isolation:** `splash.html` must import **zero** Three.js or 3D modules (`0 KB` WebGL payload in feed).
2. **Deferred 3D Chunk Loading (`UNVERIFIED` timing in live Reddit WebViews):** `game.html` targets mounting the lightweight 2D Noir shell & Classified Briefing frame in `< 1.0 s`, then dynamically lazy-loading the 3D scene chunk (`React.lazy` / `import()`) behind a 2D atmospheric backdrop while the 3D bundle initializes.
3. **100% Local Asset Bundling (`UNVERIFIED` live CSP audit for 3D/audio assets):** Zero remote CDN scripts, remote `.glb` URLs, external HDRIs, or remote Draco WASM decoders (blocked by Devvit's strict CSP). Favor procedural low-poly Three.js geometry + tiny locally bundled un-Draco'd `.glb` models and `<= 512×512` textures inside `dist/client/`.
4. **WebGL Context Loss & Cleanup (`UNVERIFIED` on iOS WKWebView / Android WebView):** Attach `webglcontextlost` (calling `event.preventDefault()` and showing a clean non-disruptive fallback backdrop) and `webglcontextrestored` listeners on the `<canvas>`. Explicitly `.dispose()` all geometries, materials, and textures on unmount; if context fails to recover within `2s`, automatically fall back to Tier 3 (2D Noir Mode).

### H.4 Mobile-First Performance Budgets *(Unverified Targets — Must Be Measured in Live Devvit Environment)*

| Metric | Proposed Target Budget | Enforcement Strategy | Verification Status |
| :--- | :--- | :--- | :---: |
| **Inline `splash.html` 3D Payload** | **`0 KB`** | Strictly 2D cover; zero 3D imports. | **Verified Locally** (0 3D pkgs); live feed **`UNVERIFIED`** |
| **2D Shell First Paint (`game.html`)** | **`< 1.0 s`** | Mount 2D Briefing / HUD before dynamic 3D chunk import. | **`UNVERIFIED — REQUIRES LIVE DEVVIT TESTING`** |
| **Total 3D Assets + Textures + Audio** | **`<= 2.5 MB` compressed** *(ideal `< 1.2 MB`)* | Procedural noir room + compact low-poly props + `<= 512×512` textures + procedural Web Audio / tiny clips. | **`UNVERIFIED — REQUIRES LIVE DEVVIT TESTING`** |
| **Geometry & Draw Calls** | **`<= 30,000` triangles**, **`<= 40` draw calls** | Merged static room meshes, instanced pins/files, single active suspect bust. | **`UNVERIFIED — REQUIRES LIVE DEVVIT TESTING`** |
| **Lighting & Shadows** | **Max 3 lights**; **no real-time soft PCF shadows on mobile** | Baked/gradient floor shadows on mobile; optional single low-res shadow map on desktop Tier 1 only. | **`UNVERIFIED — REQUIRES LIVE DEVVIT TESTING`** |
| **Device Pixel Ratio (DPR)** | Mobile: `min(dpr, 1.5)`; Desktop: `min(dpr, 2.0)` | Prevents 3× Retina mobile fragment fill-rate bottlenecks. | **`UNVERIFIED — REQUIRES LIVE DEVVIT TESTING`** |
| **Render Loop & Mobile Frame Rate** | **`frameloop="demand"`**, **`>= 30 FPS`** active transitions | Render only during camera transitions or verified-link animations; `0` idle GPU frames while reading. | **`UNVERIFIED — REQUIRES LIVE DEVVIT TESTING`** |

### H.5 Three-Tier Automatic Degradation & 2D Fallback Flow (`Tier Detection & 3D Modes UNVERIFIED in Devvit`)

```mermaid
flowchart TD
    Mount["game.html Mounts (2D Shell Immediate)"] --> UserPref{"User Chose 2D Mode OR<br/>prefers-reduced-motion?"}
    UserPref -->|"User Chose 2D"| Tier3["Tier 3: 2D Noir Fallback<br/>(Zero WebGL · Implemented Phase 4 Baseline + Proposed Cinematic 2D Enhancements)"]
    UserPref -->|"No"| CheckGL{"WebGL2 / WebGL Context Available?<br/>(UNVERIFIED in Reddit WebViews)"}
    CheckGL -->|"No / Init Error"| Tier3
    CheckGL -->|"Yes"| DetectTier{"Device Capability & Live Frame Budget<br/>(UNVERIFIED — Measure in Devvit)"}
    DetectTier -->|"Desktop / Strong Mobile"| Tier1["Tier 1: Standard Hybrid 3D (Proposed)<br/>(Damped Camera, 3-Light Noir Rig, DPR <= 1.5/2.0, demand loop)"]
    DetectTier -->|"Low-End Mobile / Slow Frame Time"| Tier2["Tier 2: Reduced-Detail 3D (Proposed)<br/>(DPR = 1.0, No Shadows, Static Lighting, Fast Snap Camera)"]
    Tier1 -.->|"Unrecovered webglcontextlost or Sustained <15 FPS"| Tier3
    Tier2 -.->|"Unrecovered webglcontextlost or Sustained <15 FPS"| Tier3
```

#### Explicit 2D Fallback Implementation Status Split

| 2D Layer Component | Actual Status |
| :--- | :--- |
| **Phase 4 Core 2D Noir Interface** (`BriefingView`, `EvidenceLockerView`, `SuspectsView`, `InvestigationBoardView`, `InvestigationProgressBar`, `CaseWorkspace`, `caseApi`, `useInvestigation`, 40/40 local tests) | **Already Implemented (Local/Mocked Verified)** — Functional today without WebGL; live Reddit WebView rendering still blocked on `devvit login`. |
| **Proposed Cinematic 2D Fallback Enhancements** (7-beat CSS Classified Briefing intro animation, 4-state SVG Noir suspect portraits, styled 2D noir office backdrops, gesture-unlocked ambient soundscape, `3D / 2D Lite` toggle) | **`Proposed — Not Yet Implemented`** — Design targets only; require explicit authorization before any code is written. |

---

## I. Backend and Game Integrity

The cinematic redesign is strictly a **presentation and immersion layer** over the locked Phase 3 server-authoritative engine. All existing backend boundaries remain non-negotiable:

1. **Preserved Hono Backend & Endpoints (`src/server/`):**
   - `GET /api/health` (Phase 1 health & auth check)
   - `GET /api/case/current` (sanitized `PublicCaseData` + `discoveredContradictions` + `PlayerProgress` or Guest preview)
   - `GET /api/case/progress` (authoritative server session progress sync)
   - `POST /api/case/inspect` (authenticated server-gated evidence unsealing + unlocked timeline events)
   - `POST /api/case/contradict` (server-only contradiction evaluation, `403 EVIDENCE_NOT_INSPECTED`, `409 CASE_LOCKED`)
   - Preserved Redis key schema (`case:{caseId}:meta:{userId}`, `inspected`, `contradictions`, `hints`, `lock`) and preserved Phase 5 atomic `SET NX` lock primitive.
2. **Five Non-Negotiable Security & Case-Integrity Invariants:**
   - **Never reveal the solution prematurely:** Opening animations, 3D room lighting, suspect expressions, and camera focus must treat Dr. Miller, Sarah Vance, and James Mercer neutrally until contradictions are verified by the server.
   - **Never bypass evidence inspection:** Physical 3D exhibits (including `E4`'s UV glow or `E5`'s audit screen) must reveal only sealed catalog exteriors until `POST /api/case/inspect` returns `200 OK` and `item.inspected === true`.
   - **Never bypass contradiction validation:** No canonical `(statementId, evidenceId)` pairs may exist in 3D scene scripts, shaders, or client UI; the Investigation Wall animates a red string **only** on server confirmation (`matched: true`) or server-reloaded `caseData.discoveredContradictions`.
   - **Never alter canonical case facts:** Every name, timestamp, physical measurement (`8.0°C ± 0.5°C`, `9:17:04 PM`, `50–65s` / `25–35s` transit), motive (`$140,000` foreclosure / `Kestrel Acquisition` `$250,000` sale), and 1,000-point scoring rule stays locked inside `src/server/cases/case-01-917.ts` and `src/server/engine/scoring.ts`.
   - **Zero solution data in client assets or bundles:** 3D model node names, material names, texture filenames, audio filenames, and JS chunks in `dist/client/` must never contain spoiler strings (enforced continuously by the automated 24+ marker client-bundle secret audit).

---

## J. Proposed Implementation Roadmap (Proposal Only — No Phase Authorized)

> [!CAUTION]
> **Authorization Boundary:** No implementation step below is authorized by this specification. Work begins **only** after explicit user approval of a specific phase or workstream.

### J.1 Clear Separation of Current vs. Proposed vs. Future Work

| Workstream Category | Scope & Items | Current Status | Dependencies |
| :--- | :--- | :---: | :--- |
| **1. Already Implemented (Local/Mocked Verified)** | - **Phase 0:** Immutable `case_01_dossier.md` (Rev. 3) & core architecture decisions.<br>- **Phase 1 (Local):** Devvit Web Hono foundation (`case24-detective`), dual 2D entrypoints (`splash.html`, `game.html`), self-hosted `@fontsource` fonts.<br>- **Phase 3 (Local/Mocked):** Canonical `case-01-917.ts`, sanitiser, contradiction engine, 1,000-pt scoring engine, typed `@devvit/redis@0.15.6` repository, 4 Hono `/api/case/*` routes.<br>- **Phase 4 (Local 2D Core UI):** Playable 2D Noir workspace (Steps 1–5), typed `caseApi`, race-safe `useInvestigation`, Red-String Board, Timeline, honest Hint dependency notice, 40/40 automated tests, zero client-bundle leaks. | **Implemented Locally** *(Live Devvit playtest & live Redis remain `BLOCKED`)* | `npx.cmd devvit login` + public test subreddit (<200 members) to close live runtime validation gate. |
| **2. Technical Feasibility & Live Validation Gates (Prerequisite)** | - **Gate V1 (Live Devvit Baseline):** Run `devvit login` + `devvit playtest` to validate existing Phase 1/3/4 Hono runtime, real Devvit Redis persistence across reloads, `splash -> game` expansion, and zero CSP errors.<br>- **Gate V2 (Time-Boxed 3D Feasibility Test — 4–6h):** Isolated Three.js / R3F v9 prototype of the Classified Briefing desk + 3 camera presets (`BRIEFING_FOLDER`, `OFFICE_OVERVIEW`, `INVESTIGATION_BOARD`) tested on desktop & mobile Reddit WebViews with measured bundle size, FPS, memory, WebGL context-loss recovery, and **Hard Go / No-Go Decision** (Hybrid 3D vs. Vanilla Three.js vs. 2D Fallback). | **Proposed / `Not Started`** | Explicit user authorization + live Devvit playtest credentials for real WebView verification. |
| **3. Proposed Cinematic Redesign Workstreams (Post-Gate V2 GO)** | - **Step R1 (Complete):** Master Cinematic Design Specification (`CASE24_MASTER_CINEMATIC_DESIGN_SPEC.md`).<br>- **Step R2:** Time-boxed 3D Devvit feasibility prototype (Gate V2 above — validates Three.js/R3F, WebGL2, audio, and mobile WebView performance in live Devvit).<br>- **Step R3:** Build the 4-zone **3D Detective's Office**, **Classified Case Briefing** 7-beat opening sequence, **`CameraDirector`** state machine, and procedural/bundled noir audio.<br>- **Step R4:** Integrate existing `useInvestigation` & Phase 3/4 mechanics (Evidence `E1–E6` prop transitions, Suspect interrogation chair & 4-state posture, animated Red-String Wall, Detective Journal, 3-tier automatic degradation + proposed cinematic 2D fallback enhancements on top of the existing Phase 4 2D workspace).<br>- **Step R5:** Cinematic polish, mobile `360px` framing QA, DPR/draw-call/bundle optimization, and automated client-bundle leak re-audit. | **Proposed / `Not Started`** *(Only R1 doc created)* | Gate V2 = **GO** (or preserve existing Phase 4 2D workspace + optional proposed cinematic 2D fallback enhancements if **NO-GO**). |
| **4. Remaining Single-Case MVP Gameplay (Phase 5 & Phase 6)** | - **Phase 5 (Steps 6–8):** Two-Step Final Accusation Warrant Review, `POST /api/case/accuse` with atomic `SET NX` lock, Case Reveal, 1,000-pt Detective Report (`S`/`A`/`B`/`C`), real per-case Reddit leaderboard (`zRange` descending), post-verdict consensus, spoiler-free sharing (clipboard + fallback + optional `reddit.submitComment`), optional `POST /api/case/hint` endpoint, and Mod Menu wiring.<br>- **Phase 6:** Full end-to-end desktop/mobile QA matrix, CSP & secret-leak audit, `devvit upload` + `devvit install` on public test subreddit, portfolio `README.md`, <60s demo video, and hackathon submission. | **`Not Started`** | Explicit user authorization; Phase 5 can run either before R3 (guaranteeing full playable Steps 1–8 loop earliest) or immediately after R4. |
| **5. Post-MVP Future Features (Strictly Outside MVP)** | Daily player streaks, detective career ranks, cross-case all-time leaderboards, automated Devvit `scheduler` cron posts, and additional mystery cases (`Case #02+`). | **Deferred (Post-MVP)** | Stable launched single-case MVP (`THE 9:17 CASE`). |

### J.2 Recommended Sequencing Note for User Decision
Because the full single-case gameplay loop still requires **Phase 5 (Final Accusation, Case Reveal, 1,000-Point Detective Report, Leaderboard & Sharing)** before hackathon submission, two clean paths are available when you choose to authorize implementation:
- **Path A (Immersion-First Validation):** Unblock `devvit login` -> run **Step R2 / Gate V2 (4–6h Time-Boxed 3D Feasibility Test in Devvit)** -> confirm 3D GO/NO-GO -> build **Step R3/R4 (Classified Briefing + Detective's Office)** -> complete **Phase 5 & Phase 6**.
- **Path B (Zero-Risk Playable Loop First):** Complete **Phase 5** on the verified server + 2D workspace so Steps 1–8 are 100% playable end-to-end -> then layer **Step R2–R5 (3D Classified Briefing & Detective's Office)** cleanly over the complete game.
