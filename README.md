# Macro & Crypto Signal Desk

An on-demand macro, crypto, and prediction-market research desk built with Next.js (App Router, TypeScript, Tailwind CSS), live public data feeds (Coinbase, Frankfurter/ECB, Federal Reserve RSS, Polymarket Gamma), optional Google Gemini synthesis, and MongoDB Atlas with zero-config local persistence fallback.

## Features (In Progress)

- **On-Demand Research Briefing**: `Quick` and `Deep` analysis modes, key-question shortcuts, free-text queries, and private local context file upload (`.csv`, `.json`, `.txt`, `.ics`).
- **3-Column Signal Grid**: Macro & Fed, Crypto Watchlist (`BTC-USD`, `ETH-USD`, `SOL-USD` with sparklines), and Polymarket Prediction Odds.
- **Evidence & Confidence Discipline**: Strict separation of Observed Changes vs. Interpretations, baseline delta computation by exact `symbol` / `pair` / `marketId`, clickable citations, and transparent stale/unavailable flags.
- **Zero-Cost Stack**: Works out of the box on `localhost` with no paid API keys required, and seamlessly upgrades with free `GEMINI_API_KEY` and `MONGODB_URI`.

## Getting Started

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Environment Variables

See `.env.example` for optional configuration:
- `MONGODB_URI` — MongoDB Atlas connection string (optional; falls back to `.data/briefings.json`).
- `GEMINI_API_KEY` — Google Gemini API key (optional; falls back to deterministic evidence-based synthesis).

> **Disclaimer**: Not financial advice. Data is sourced from public feeds and subject to upstream availability and reference-rate timing bounds.
