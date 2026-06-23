# CLAUDE.md

Guidance for Claude Code (and other AI assistants) working in this repository.

## What this is

A full-stack trading journal web app: traders log entries/exits, track P&L,
ROI, XIRR, emotions, and strategies ("playbooks"), and get AI-generated
coaching feedback on their trading patterns. It is built and managed through
**Google AI Studio** — view/edit at
https://ai.studio/apps/5e51824a-6c0e-4e56-95aa-f1d21a9ea56b — which is why the
repo contains AI-Studio-specific metadata (`metadata.json`,
`firebase-blueprint.json`, `assets/.aistudio/`) alongside a normal Vite app.

## Stack

- **Frontend**: React 19 + TypeScript, Vite 6, Tailwind CSS v4 (via
  `@tailwindcss/vite`, not the CDN build)
- **Backend**: a single Express server (`server.ts`) that runs Vite in
  middleware mode in dev and serves the static build in production
- **Auth + data**: Firebase Authentication + Firestore (real-time listeners,
  not REST polling)
- **AI**: Google Gemini (`@google/genai`), called **server-side only**
- **PDF export**: `jspdf`; icons: `lucide-react`; animation: `motion`

## Repository layout

```
server.ts                    Express app: Vite middleware (dev) / static serve (prod) + API routes
src/
  main.tsx                   React entry point
  App.tsx                    Root component: auth state, Firestore listeners, view routing
  firebase.ts                Firebase app/auth/firestore init + handleFirestoreError() helper
  types.ts                   Trade, Strategy, UserPreferences, Emotion types
  index.css                  Tailwind entry
  components/                One file per feature view (see below)
firebase.json                 Firebase Hosting + Firestore config
firestore.rules               Security rules (per-user ownership checks)
firestore.indexes.json        Composite indexes
firebase-applet-config.json   Public client-side Firebase config (project smart-fabric-2wh20)
firebase-blueprint.json       AI Studio data-model blueprint (User/Trade entity schemas)
metadata.json                 AI Studio applet metadata (name, description, capabilities)
assets/.aistudio/              AI Studio-managed asset folder — leave as-is
```

`src/components/` (each is a fairly large, self-contained view — there is no
shared component library beyond this):
- `AuthScreen.tsx` — sign-in/sign-up UI
- `Dashboard.tsx` — top-level metrics/overview
- `ActivePositions.tsx` / `ClosedPositions.tsx` — open vs. closed trade lists
- `AdvancedReports.tsx` — analytics/reporting
- `QuickTradeHubModal.tsx` — trade entry/exit modal
- `UserProfile.tsx`, `Header.tsx`, `OnboardingTutorial.tsx`

## Data model (Firestore)

Three top-level collections, all scoped by `userId`:
- `users/{userId}` — `UserPreferences` (display name, capital, trader type, theme)
- `trades/{tradeId}` — `Trade` (entry/exit price & date, quantity, emotion,
  strategyId, pnl, roi, tags, indicators, optional multi-target exits)
- `strategies/{strategyId}` — `Strategy` ("playbook" name + description)

`firestore.rules` enforces ownership (`request.auth.uid == resource.data.userId`)
on every read/write and denies everything else by default — when adding a new
collection or field, update `firestore.rules` (and `firestore.indexes.json` if
you add a new compound query) in the same change.

Client code never calls Firestore directly without going through
`handleFirestoreError(error, operationType, path)` in `src/firebase.ts` on
failure — it standardizes error logging (including the current auth state)
before rethrowing. Follow this pattern for new Firestore calls.

## Server API (`server.ts`)

- `GET /api/cmp?symbols=A,B,C` — current market price via Yahoo Finance
  (auto-appends `.NS` for bare NSE symbols)
- `GET /api/cmp-search?q=...` — Yahoo Finance symbol autocomplete, filtered to
  NSE/BSE
- `POST /api/analyze-journal` — sends the user's trades/strategies to Gemini
  (`gemini-2.0-flash`) and returns Markdown coaching feedback. Requires
  `GEMINI_API_KEY`; never exposes the key to the client.

## Environment variables

Defined in `.env.example` (copy to `.env.local` for local dev):
- `GEMINI_API_KEY` — server-side only, used in `server.ts`. In AI Studio this
  is injected automatically from the user's Secrets panel.
- `APP_URL` — base URL of the deployed app, injected automatically by AI
  Studio (Cloud Run URL) for self-referential links/OAuth callbacks.

`firebase-applet-config.json` holds the **public** Firebase web config
(API key restricted by Firebase, not a secret) and is checked into git
intentionally — do not move it to `.env`.

## Development workflow

```bash
npm install
npm run dev      # tsx server.ts — Express + Vite middleware mode, http://localhost:3000
npm run build    # vite build (client) + esbuild bundle of server.ts -> dist/server.cjs
npm start         # node dist/server.cjs — run the production build
npm run lint      # tsc --noEmit (no ESLint configured)
npm run clean     # rm -rf dist server.js
```

There is no test suite or CI workflow configured in this repo. Treat
`npm run lint` (type-check) as the minimum bar before considering a change
done.

`vite.config.ts` honors a `DISABLE_HMR` env var that AI Studio sets during
agent-driven edits to stop file-watching/HMR from causing UI flicker — don't
remove this, and don't rely on HMR being active when `DISABLE_HMR=true`.

## Conventions

- Path alias `@/*` resolves to the repo root (see `tsconfig.json` /
  `vite.config.ts`), e.g. `import x from '@/src/types'`.
- Dates are stored as ISO strings, not Firestore Timestamps, in `Trade`/`Strategy`.
- Money fields are plain numbers in INR (no currency formatting libraries).
- New view components should follow the existing pattern: one file per
  feature view under `src/components/`, owning its own local state and
  talking to Firestore directly rather than through a shared store.
