# CASE 24 — The Daily Detective

**Tagline:** *Every day, one mystery. Every clue matters. One chance to uncover the truth.*

A tactile neo-noir detective mystery game built on **Reddit Devvit Web** (**React 19 + TypeScript + Tailwind CSS 4 + Hono + Devvit Redis**), featuring **Episode #01: THE 9:17 CASE**.

---

## Features

- **4-Act Interactive Game Title Screen (`splash.html`):**
  - Embossed noir title menu, animated rain streaks, 3D cursor-tilting **Classified File** folder that hinges open as you scroll, scroll-scrubbed SVG red-string corkboard, and circular iris portal into Cleanroom Lab 4.
- **Cinematic Classified File Opening & Point-and-Click Crime Scene (`game.html`):**
  - 3D manila folder reveal into an interactive **Cleanroom Lab 4** stage with swirling cryo-mist, clickable room hotspots (`E1`–`E6`), and RPG typewriter speech bubbles above the three suspects.
- **Tactile Detective Desk & Red-String Corkboard:**
  - Raised Manila folder tabs, wax-sealed physical **Clue Envelopes (`E1`–`E6`)**, Polaroid suspect dossiers, and a wooden-framed **Red-String Corkboard** for catching lies.
- **Server-Authoritative Gameplay Engine (Hono + Devvit Redis):**
  - Zero solution or uninspected clue leaks in client bundles (`sanitizer.ts`).
  - Sequential **3-Level Progressive Hint System** (`-15` pts precision penalty per hint).
  - **1,000-Point Detective Scoring & Full Case Reveal** (`Grade S / A / B / C`) locked atomically per player.
  - **Redis ZSET Leaderboard** & spoiler-free detective results sharing.
- **Always-On Procedural Web Audio Noir Soundtrack (`Noir FM`):**
  - 100% local, zero external URLs, Devvit CSP-compliant D-minor detective underscore, rain ambience, and tactile paper/stamp UI sound effects.

---

## Tech Stack

- **Platform:** Reddit Devvit Web (`@devvit/web`, `@devvit/redis`)
- **Frontend:** React 19, TypeScript, Tailwind CSS 4, Vite 8, self-hosted `@fontsource` fonts
- **Backend:** Hono (`src/server/`)
- **Testing:** Node.js native test runner (`72` unit, SSR UI, canonical consistency, and integration tests)

---

## Commands (Windows PowerShell)

```powershell
# Install dependencies
npm.cmd install

# Run all 72 unit & integration tests
npm.cmd run test:unit

# Type-check all TypeScript project references
npm.cmd run test:types

# Lint TypeScript and React sources
npm.cmd run lint

# Build production Devvit client & server bundles (dist/client & dist/server)
npm.cmd run build

# Authenticate with Reddit Developer Platform & playtest live
npx.cmd devvit login
npx.cmd devvit playtest <your-test-subreddit>
```
