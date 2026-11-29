# Saans — Urban Air Quality Assistant

> **Hack2skill PromptWars — Challenge 6.** A GenAI assistant that helps families and communities navigate urban air pollution with personalised low-emission routines, indoor air-quality hacks and sustainable alternatives.

**Saans** (Hindi: साँस, "breath") turns live AQI forecasts into a concrete, household-specific action plan. It combines Open-Meteo (CAMS) air-quality data with an AI planner (Groq, OpenAI-compatible API) and a deterministic, evidence-informed rule engine that is always available as a fallback.

---

## Problem statement → implementation

| Requirement                        | Where it lives                                                                                                                  |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Location-aware, real-time air data | `LocationSearch` (search, quick-pick cities, device location) → `/api/air` → Open-Meteo current AQI, PM2.5/PM10 and sub-indices |
| Forecast and timing guidance       | 48-hour chart + data table (`HourlyChart`), upcoming best/worst outdoor windows from _now_ (`AqiCard`, `findBestWindow`)        |
| Personalisation for families       | Household profile: children, seniors, sensitive members, commute, home, cooking fuel, heating, purifier, budget, language       |
| Communities                        | "Community / RWA" mode adds community actions (carpools, no-burning agreements, clean-air rooms)                                |
| Low-emission daily routines        | Morning → commute → daytime → evening → night actions with impact, cost and effort                                              |
| Indoor air-quality hacks           | Sorted free → low → medium cost; owned purifiers are treated as free to use                                                     |
| Sustainable alternatives           | Cleaner cooking/heating, public transport, cycling, no waste burning — only when relevant to the household                      |
| GenAI with safe fallback           | `llm.ts` (JSON mode + schema validation) → falls back to `rules.ts` on any failure; Hindi plans supported by the AI path        |
| Show the impact of choices         | `ImpactSimulator` (PM2.5 dose what-if) and `CommuteCalculator` (CO₂e saved), with assumptions disclosed                         |
| Act on it                          | Tick off actions (saved on device), copy or share the plan (WhatsApp / native share)                                            |

## Architecture

```
Browser (Next.js App Router, React 19)
  page.tsx ── useLatestRequest (abort stale requests)
  ├─ LocationSearch ──► GET  /api/geocode ──► Open-Meteo Geocoding
  ├─ AqiCard, HourlyChart ◄─ GET /api/air ──► Open-Meteo Air Quality (CAMS)
  ├─ ProfileForm (localStorage)
  └─ PlanView ◄────────── POST /api/plan
                            ├─ re-fetches AQI server-side (never trusts the client)
                            ├─ AI path:  Groq chat-completions, JSON mode → planSchema
                            └─ fallback: rules.ts + actionLibrary.ts (deterministic)
  ImpactSimulator ─ lib/exposure.ts   CommuteCalculator ─ lib/emissions.ts   (pure functions)
```

### Folder structure

```
saans/
├─ src/
│  ├─ app/                    Routes: page, layout, error, not-found, api/{air,geocode,plan}
│  ├─ components/
│  │  ├─ dashboard/           AqiCard, AqiWindows, HourlyChart, HourlyTable
│  │  ├─ impact/              ImpactSimulator, CommuteCalculator
│  │  ├─ layout/              SiteHeader, SiteFooter, Hero
│  │  ├─ location/            LocationSearch (ARIA combobox), QuickCityChips
│  │  ├─ plan/                PlanView, ActionList, ActionCard, ShareButton
│  │  ├─ profile/             ProfileForm, FormFields
│  │  └─ ui/                  Card/StepCard, Spinner, ErrorAlert, Disclosure, …
│  ├─ hooks/                  useLatestRequest, useLocationSuggestions, useDebouncedCallback,
│  │                          useCheckedActions, useTransientFlag, useCanShare
│  └─ lib/                    Pure, typed, unit-tested modules
│     ├─ constants.ts         Every tunable number and enum, documented
│     ├─ schemas.ts           Zod schemas for all inputs, upstream data and AI output
│     ├─ aqi.ts, chart.ts, exposure.ts, emissions.ts, rules.ts, actionLibrary.ts, share.ts
│     ├─ llm.ts, prompts.ts, planService.ts, openmeteo.ts       (server)
│     ├─ http.ts, rateLimit.ts, sanitize.ts, securityHeaders.ts  (server hardening)
│     └─ apiClient.ts, storage.ts, geolocation.ts, errors.ts     (browser)
└─ tests/                     Vitest + Testing Library + axe-core (mirrors src/)
```

## Setup

### Prerequisites

- Node.js **22.12+** (required by Vitest 5; Next.js itself needs 20.9+)
- npm 10+

### Run locally

```bash
cd saans
npm ci
cp .env.example .env.local   # optional: add GROQ_API_KEY for AI plans
npm run dev                  # http://localhost:3000
```

The app works fully without an API key — plans then come from the rule engine.

### Environment variables

| Variable       | Required | Description                                                                      |
| -------------- | -------- | -------------------------------------------------------------------------------- |
| `GROQ_API_KEY` | Optional | Enables AI-personalised plans. Read only on the server (`src/lib/llm.ts`).       |
| `GROQ_MODEL`   | Optional | Overrides the default Groq model (`GROQ_CONFIG.defaultModel` in `constants.ts`). |

Never prefix these with `NEXT_PUBLIC_`, and never commit `.env.local` (it is git-ignored).

### Deploy to Vercel

1. Import the repository and set the **Root Directory** to `saans`.
2. Add `GROQ_API_KEY` under **Settings → Environment Variables**.
3. Deploy — Next.js is detected automatically.

## Usage

1. **Choose a location** — tap a city chip, search any city (↑ ↓ Enter Esc work), or use your device location.
2. **Read the dashboard** — current AQI and category, advisory, PM2.5/PM10, dominant pollutant, the next best and worst outdoor windows, and the 48-hour forecast (chart or table).
3. **Describe your household** — all fields optional; saved on your device.
4. **Generate the plan** — tick actions as you complete them, copy or share it.
5. **Explore impact** — toggle N95 / purifier / timing to see your estimated exposure drop, and compare commute modes for CO₂e savings.

## Scripts

```bash
npm run dev            # development server
npm run build          # production build
npm run start          # serve the production build
npm run lint           # ESLint (Next core-web-vitals + TypeScript + a11y rules)
npm run typecheck      # tsc --noEmit (strict)
npm run format         # Prettier
npm run test           # all tests
npm run test:coverage  # tests + coverage (thresholds: 100%)
npm run validate       # lint + typecheck + format check + coverage
```

## Testing

- **304 tests** across 38 files: unit tests for every `lib` module, hook tests, component tests, API route tests and a full page integration test (location → dashboard → plan → impact tools).
- **100 % statement, branch, function and line coverage**, enforced by thresholds in `vitest.config.ts`.
- Error paths are tested explicitly: invalid/missing input, oversized bodies, wrong content type, cross-site requests, rate limiting, upstream outages, AI timeouts, invalid AI JSON, schema mismatches, corrupted localStorage, denied geolocation, clipboard/share failures and stale-response races.
- **Accessibility tests**: `tests/helpers/axe.ts` runs axe-core on every major component and on the integrated page.

CI (`.github/workflows/ci.yml`) runs lint, typecheck, format check, coverage, `npm audit` and a production build on every push.

## Security

- **Secrets** stay server-side in environment variables; `.env*` files are git-ignored (except `.env.example`).
- **Validation everywhere**: Zod validates query strings, request bodies, Open-Meteo responses and AI output (with length caps). Missing coordinates are rejected rather than coerced to `0`.
- **Prompt-injection resistance**: the prompt contains only enums, numbers, booleans, upstream AQI data and a sanitised, single-line, quoted place name explicitly marked as data. AI output is schema-validated and rendered as React text (no `dangerouslySetInnerHTML`).
- **API hardening**: per-IP sliding-window rate limits (10/min for plans, 60/min otherwise) with a bounded in-memory store; `POST /api/plan` requires `application/json`, a same-origin `Origin`, and a body under 4 KB; errors never include stack traces or upstream details; plans are `Cache-Control: no-store`.
- **Headers** (`src/lib/securityHeaders.ts`): CSP with `connect-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'` (no `unsafe-eval` in production), HSTS, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP/CORP; `X-Powered-By` disabled.
- **CORS**: the API sends no `Access-Control-Allow-Origin`, so other sites cannot read responses.
- **Dependencies**: `npm audit` reports 0 vulnerabilities; Dependabot keeps them current.
- **Privacy**: coordinates rounded to ≈1.1 km; the profile stays in `localStorage` and is only sent when generating a plan; no cookies or analytics.

## Accessibility (WCAG 2.2 AA)

- Semantic landmarks, a single `h1`, logical heading order, skip link, labelled regions.
- ARIA 1.2 combobox with `aria-activedescendant`, keyboard navigation and live result counts.
- Form fields grouped in `fieldset`/`legend`; hints linked with `aria-describedby`.
- Live regions for AQI results, loading, errors, copy confirmation and the exposure estimate; focus moves to the plan headline when it appears.
- Every text/background pair (including AQI badges) meets 4.5:1 in light and dark mode; control borders and focus rings meet 3:1. Meaning never relies on colour alone (distinct AQI icons, text labels).
- Decorative emoji are hidden from screen readers; AI-generated Hindi text is marked `lang="hi"`.
- Chart has a text summary and an equivalent data table; 44 px touch targets; `prefers-reduced-motion` and `prefers-color-scheme` respected.
- Verified with axe-core (WCAG 2.2 AA + best practices, including colour contrast) in Chrome in both colour schemes: 0 violations.

## Efficiency

- Server-side caching of Open-Meteo responses (`revalidate: 600`) plus CDN `s-maxage`; coordinates are rounded so nearby users share cache entries.
- Debounced, abortable search; superseded AQI/plan requests are aborted so stale responses never overwrite newer ones.
- Below-the-fold views (`PlanView`, `ImpactSimulator`, `CommuteCalculator`) are code-split with `React.lazy`.
- Completed-action state is read from storage once per plan (not once per card) and `ActionCard` is memoised.
- No chart or UI libraries: the forecast chart is hand-built SVG; one self-hosted font via `next/font`.

## Impact models — assumptions

### Exposure (`src/lib/exposure.ts`)

| Microenvironment             | Factor | Assumption                                         |
| ---------------------------- | ------ | -------------------------------------------------- |
| Outdoors                     | 1.0    | Full outdoor PM2.5                                 |
| Indoors, natural ventilation | 0.6    | Typical South Asian winter home; some infiltration |
| Indoors with HEPA purifier   | 0.25   | Adequately sized purifier running continuously     |
| Outdoors with fitted N95     | 0.3    | ~70 % effective filtration including fit           |

Default day: 8 h sleep + 12 h other indoor time + 2 h commute + 2 h outdoors. Dose = Σ hours × PM2.5 × factor.

### Emissions (`src/lib/emissions.ts`)

| Mode                | kg CO₂e per passenger-km |
| ------------------- | ------------------------ |
| Car (petrol/diesel) | 0.17                     |
| Bus                 | 0.08                     |
| Two-wheeler         | 0.06                     |
| Metro / rail        | 0.03                     |
| Walk / cycle / WFH  | 0                        |

`weekly saving = km × 2 × days/week × (current − new factor)`; annual = weekly × 52.

These are illustrative, directional estimates — not professional exposure or carbon assessments.

## Data sources

- **Air quality**: [Open-Meteo](https://open-meteo.com/) Air Quality API (CC BY 4.0), CAMS model data — modelled/forecast values, not station readings.
- **Geocoding**: Open-Meteo Geocoding API.

## Limitations

- Rate limiting is per serverless instance; use a shared store (e.g. Upstash Redis) for multi-region scale.
- CAMS data is modelled and can diverge from local sensors during hyperlocal events (crop burning, construction).
- The rule-based fallback is English-only; Hindi plans need the AI path.
- Progress is stored only in this browser's `localStorage`.

## Disclaimer

**Not medical advice.** Saans provides general public-health information based on modelled air-quality data. Consult a qualified healthcare professional for health concerns related to air pollution.
