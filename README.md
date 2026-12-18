# Macro & Crypto Signal Desk

An on-demand macro, crypto, and prediction-market research desk built with **Next.js (App Router, TypeScript, Tailwind CSS)**, live public data feeds (**Coinbase**, **Frankfurter/ECB**, **Federal Reserve & BLS RSS**, **Polymarket Gamma**), optional **Google Gemini** synthesis, and **MongoDB Atlas** with automatic zero-config local JSON persistence fallback.

## Features

- **On-Demand Research Briefing (`Quick` vs. `Deep`)**:
  - `Quick` mode: concise headline, up to 3 observed changes, 2 interpretations, and 2–3 bullets per column.
  - `Deep` mode: expanded analysis, competing hypotheses, cross-signal agreement/conflict, and deeper uncertainty notes.
- **Key Questions, Custom Prompts & Private Local Context**:
  - One-click key questions (*"Why did BTC move relative to EUR/USD today?"* and *"Are Fed rate odds shifting on Polymarket?"*).
  - Free-text custom research question input.
  - Private local file upload (`.csv`, `.json`, `.txt`, `.ics`) parsed via `/api/context/parse` to include portfolio holdings or calendar events.
- **Top Summary Card ("What Changed & Confidence Level")**:
  - Emphasizes `BTC-USD`, strictly separates **Observed Changes** from **Interpretations**, and scores confidence (`Low` / `Medium` / `High`) strictly by evidence freshness, pillar coverage, and cross-asset agreement — never as a price forecast.
- **3-Column Signal Grid**:
  1. **Macro & Fed**: ECB daily reference FX (`EUR/USD`, `USD/JPY`, `GBP/USD`) with explicit methodology bound + Federal Reserve / CPI / CoinDesk RSS headlines.
  2. **Crypto Watchlist**: `BTC-USD`, `ETH-USD`, `SOL-USD` spot prices, 24h change, baseline delta, observation timestamps, and interactive keyboard-accessible 24h sparklines.
  3. **Prediction Odds**: Active Polymarket FOMC, CPI/inflation, and recession contracts with exact questions, Yes probabilities, and baseline deltas (`pp`).
- **Sources & History Drawers + Markdown Export**:
  - Collapsible **Sources & Citations** drawer with clickable URLs, timestamps, and `Live` / `Stale` / `Unavailable` badges.
  - **History** modal (`<dialog>`) showing the 10 most recent saved briefings with instant snapshot switching and an honest empty state.
  - Client-side **Export `.md`** download with summary, columns, baseline/source timestamps, citations, and caveats.
- **Accessibility & Motion Discipline**:
  - Respects `prefers-reduced-motion` and includes a persistent **Pause ambient motion** toggle in the top bar.

## Zero-Cost Local Setup (Works Out of the Box)

No paid API keys or external database are required to run locally:

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).
Without environment variables, the app automatically uses:
- **Deterministic evidence-based synthesizer** for briefings.
- **Local JSON persistence** in `.data/briefings.json`.

## Optional Free Cloud Upgrades

### 1. Free Google Gemini API Key (`GEMINI_API_KEY`)
1. Visit [Google AI Studio](https://aistudio.google.com/) and create a free API key.
2. Add it to `.env.local`:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-2.5-flash
   ```

### 2. Free MongoDB Atlas Tier (`MONGODB_URI`)
1. Create a free M0 cluster at [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Allow network access (e.g., your IP or `0.0.0.0/0` for serverless deployments) and create a database user.
3. Add the connection string to `.env.local`:
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
   MONGODB_DB=macro_crypto_signal_desk
   ```

## API Endpoints

- `GET /api/health` — Service health check.
- `GET /api/signals` — Live aggregated snapshot from Coinbase, Frankfurter/ECB, Fed/macro RSS, and Polymarket Gamma.
- `GET /api/briefings` — List the 10 most recent saved briefings.
- `POST /api/briefings` — Validate (with 64KB size guard) and save a briefing.
- `GET /api/briefings/[id]` — Fetch a specific saved briefing by ID.
- `POST /api/briefing/generate` — Generate a new `quick` or `deep` briefing with baseline deltas and persist it.
- `POST /api/context/parse` — Parse uploaded `.csv`, `.json`, `.txt`, or `.ics` context files.

## Verification

```bash
npx eslint .
npx tsc --noEmit
npx next build
```

> **Disclaimer**: Not financial advice. Data is sourced from public feeds and subject to upstream availability and reference-rate timing bounds.
