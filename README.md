# CASE 24 — The Daily Detective

**Tagline:** Every day, one mystery. Every clue matters. One chance to uncover the truth.

A Reddit Devvit Web detective investigation game built for **Reddit's Game of the Day Hackathon 2026**.

## Current Stage

**Phase 1 — Devvit Technical Foundation** *(Local foundation verified; live Reddit playtest pending `devvit login` & subreddit confirmation)*.

- **Dual Entrypoints:** Lightweight 2D inline cover (`src/client/splash.html` / `splash.tsx`) transitioning via `requestExpandedMode()` into the responsive mobile-first expanded workspace (`src/client/game.html` / `game.tsx`).
- **Backend Framework:** **Hono** (`hono` + `@hono/node-server` + `@devvit/web/server`) exposing `GET /api/health`, Moderator Menu post creator (`/internal/menu/post-create`), and app-install trigger (`/internal/triggers/on-app-install`).
- **Visual System:** Restrained Noir design tokens (`src/client/styles/noir.css`) with 100% self-hosted latin-subset `@fontsource` fonts (`Playfair Display`, `Inter`, `JetBrains Mono`) and zero external CDN dependencies.

## Requirements

- **Node.js `>=24.0.0`** (verified locally on `v24.15.0`)
- **Reddit Developer Account** (`npx.cmd devvit login`)
- **Public Test Subreddit (<200 members)** for live Devvit playtesting

## Local Commands (Windows PowerShell)

```powershell
# Install dependencies
npm.cmd install

# Run Hono unit tests
npm.cmd run test:unit

# Type-check all project references
npm.cmd run test:types

# Lint TypeScript and React sources
npm.cmd run lint

# Build Devvit client and server bundles (dist/client & dist/server)
npm.cmd run build

# Authenticate with Reddit Developer Platform
npx.cmd devvit login

# Start live Devvit playtest in a test subreddit (<200 members)
npx.cmd devvit playtest <your-test-subreddit>
```
