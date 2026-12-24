# Yasser Boulmeltout — Car Diagnostic Assistant

A free, mobile-friendly automotive diagnostic website. The visitor enters their car's
brand, model, year, engine type (and optional engine detail) and symptoms, presses
**Diagnose**, and receives a report with:

- the most likely causes, ranked, with a short explanation and a match strength;
- a clear safety verdict — **stop driving**, **get the car inspected**, or **monitor**;
- safe checks the owner can do themselves, and questions to ask a mechanic;
- a **Print report** button for a clean printed copy.

Everything runs on a built-in, rule-based database of symptoms and causes. There are no
paid APIs, no subscriptions, no accounts and no third-party services. The only runtime
dependency is Node.js itself — the project has zero npm dependencies.

## How it works

- `engine/vocab.js` — shared evidence vocabulary: engine types, primary symptoms, contexts,
  warning lights, detail tags, safety levels, label helpers.
- `engine/causes.js` — built-in cause database. Each cause lists how strongly evidence tags
  support it (`weights`), which engines it applies to, its safety level, safe checks and
  questions for a mechanic.
- `engine/questions.js` — follow-up questions (missing main symptom, qualifiers such as
  "which noise / which light / manual or automatic", and refinement questions).
- `engine/parse.js` — turns free-text descriptions ("grinding when braking", "white smoke and
  sweet smell") into vocabulary tags.
- `engine/analyze.js` — validation, evidence collection, follow-up selection, additive
  ranking, safety verdict, confidence and report assembly.
- `server/index.js` — dependency-free Node HTTP server: serves `public/` and exposes
  `GET /api/meta`, `GET /api/health`, `POST /api/diagnose`. Binds `0.0.0.0:$PORT`.
- `public/` — the frontend (`index.html`, `styles.css`, `app.js`, `favicon.svg`) in a clean
  dark-blue and white design, responsive down to 360px, with a print stylesheet.
- `scripts/build.mjs` — dependency-free build validation (syntax, database integrity,
  frontend asset wiring and element ids).

## Follow-up questions instead of guessing

If the visitor gives no main symptom, the API returns `{ status: "followup", question }`
rather than a guess. The same happens for essential qualifiers (e.g. which noise, which
warning light, manual or automatic gearbox). At most `MAX_FOLLOWUPS` (4) questions are
asked; after that, or when the visitor presses **Skip & show best guess**, a limited-information
report is returned and clearly labelled.

## Run locally

Requires Node.js 22 or newer (no `npm install` needed).

```bash
npm run build   # validate syntax, database and frontend wiring
npm test        # engine + HTTP tests (node --test test/)
npm start       # http://localhost:3000  (PORT env var respected)
```

## Deploy

The repository includes a `Dockerfile` that runs `npm run build` and starts
`node server/index.js` on port 3000. It needs no environment variables, database or secrets.
Deploying through AppJet hosting (free plan) publishes the app at a public URL.
