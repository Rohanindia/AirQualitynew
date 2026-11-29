# Saans — Urban Air Quality Assistant

> **Hack2skill PromptWars — Challenge 6.** A GenAI assistant that helps families and communities navigate urban air pollution with personalised low-emission routines, indoor air-quality hacks and sustainable alternatives.

**Live demo:** https://air-qualitynew.vercel.app

**Saans** (Hindi: सांस, "breath") turns live AQI forecasts into a concrete, household-specific action plan. It combines Open-Meteo (CAMS) air-quality data with an AI planner (Groq, OpenAI-compatible API) and a deterministic, evidence-informed rule engine that is always available as a fallback.

> ⚕️ **Not medical advice.** This tool provides general public-health information based on modelled air-quality data. Consult a qualified healthcare professional for health concerns related to air pollution.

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

---

## Architecture

```
Browser (Next.js App Router, React 19)
  page.tsx ── useLatestRequest (abort stale requests)
  ├─ LocationSearch ──► GET  /api/geocode ──► Open-Meteo Geocoding
  ├─ AqiCard, HourlyChart ◄─ GET /api/air ──► Open-Meteo Air Quality (CAMS)
  ├─ ProfileForm (localStorage)
  └─ PlanView ◄──────────── POST /api/plan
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
│  │                          useCheckedActions, useCanShare, useTransientFlag, useLatestRequest
│  └─ lib/
│     ├─ aqi.ts               Category lookup, best/worst window, advisories (pure)
│     ├─ actionLibrary.ts     Curated action catalogue (~40 actions)
│     ├─ apiClient.ts         Browser fetch wrapper (abort, error shaping)
│     ├─ chart.ts             SVG chart geometry (pure)
│     ├─ constants.ts         All enums, AQI breakpoints, cache TTLs, limits
│     ├─ emissions.ts         CO₂e model (pure)
│     ├─ errors.ts            Error type helpers
│     ├─ exposure.ts          PM2.5 dose model (pure)
│     ├─ geolocation.ts       Geolocation API wrapper
│     ├─ http.ts              Server-side helpers: rate-limit, body parsing, error responses
│     ├─ llm.ts               Groq AI call (server-only, never reaches browser)
│     ├─ math.ts              Rounding, mean, clamping helpers (pure)
│     ├─ openmeteo.ts         Open-Meteo API client (server-only)
│     ├─ planService.ts       Orchestrates AI + fallback plan generation
│     ├─ profileOptions.ts    UI option lists and defaults
│     ├─ prompts.ts           System + user prompt builders
│     ├─ rateLimit.ts         Sliding-window in-memory rate limiter
│     ├─ rules.ts             Deterministic rule engine (no network calls)
│     ├─ sanitize.ts          Location name sanitisation + coordinate rounding
│     ├─ schemas.ts           Zod schemas for every API boundary
│     ├─ securityHeaders.ts   CSP + other HTTP security headers
│     ├─ share.ts             Web Share / clipboard plan sharing
│     └─ storage.ts           localStorage profile + checked-action persistence
└─ tests/                     Vitest unit + integration tests (308 tests, 100% coverage)
```

---

## AQI Categories (US AQI)

| Range   | Category                       | General advisory                                       |
| ------- | ------------------------------ | ------------------------------------------------------ |
| 0–50    | Good                           | Air quality is satisfactory.                           |
| 51–100  | Moderate                       | Acceptable; moderate concern for sensitive people.     |
| 101–150 | Unhealthy for Sensitive Groups | Sensitive groups may experience health effects.        |
| 151–200 | Unhealthy                      | Everyone may begin to experience health effects.       |
| 201–300 | Very Unhealthy                 | Health alert: everyone may experience serious effects. |
| 301–500 | Hazardous                      | Emergency conditions. Entire population affected.      |

---

## Setup

### Prerequisites

- Node.js ≥ 22.12.0
- npm (comes with Node.js)

### Environment variables

Copy `.env.example` to `.env.local` and fill in:

```env
# Groq API key for AI-personalised plans (optional — the app falls back to rule-based plans)
GROQ_API_KEY=

# Optional: override the default Groq model
GROQ_MODEL=
```

### Install and run

```bash
npm ci          # install locked dependencies
npm run dev     # start development server on http://localhost:3000
```

---

## Scripts

| Script                  | Description                                                  |
| ----------------------- | ------------------------------------------------------------ |
| `npm run dev`           | Development server (Next.js with Turbopack)                  |
| `npm run build`         | Production build                                             |
| `npm run start`         | Start the production build                                   |
| `npm run lint`          | ESLint (0 errors required)                                   |
| `npm run format:check`  | Prettier format check                                        |
| `npm run format`        | Auto-format all files                                        |
| `npm run typecheck`     | TypeScript strict check (`tsc --noEmit`)                     |
| `npm run test`          | Run all tests once (Vitest)                                  |
| `npm run test:coverage` | Tests + coverage report (100% threshold)                     |
| `npm run audit`         | `npm audit --audit-level=high`                               |
| `npm run verify`        | Full gate: lint + format + typecheck + tests + build + audit |

---

## Testing

```bash
npm run test            # all 308 tests
npm run test:coverage   # + coverage report (HTML in coverage/)
```

Coverage threshold: **100%** statements, branches, functions and lines on `src/**`.

Tests cover:

- AQI category boundaries (50/51, 100/101, 150/151, 200/201, 300/301)
- Best/worst window selection with edge cases
- Plan builder + rules engine + AI fallback
- Input validators and sanitizers
- Rate limiter
- API handlers (success, timeout, 429, malformed JSON, wrong method)
- Corrupted localStorage
- XSS payloads in city search / household fields / mocked AI output (rendered inert)
- axe-core accessibility scans for every rendered component

---

## Security

- **Secrets server-side only.** The Groq API key never reaches the browser; all third-party calls are made from Next.js server routes. `connect-src 'self'` in the CSP prevents the browser from calling external APIs directly.
- **Prompt injection hardened.** The location name is sanitised, quoted and explicitly marked as data in the prompt. AI output is schema-validated before use and rendered via React text nodes (no `innerHTML` / `dangerouslySetInnerHTML`).
- **API hardening.** Per-IP sliding-window rate limits (10/min for plans, 60/min otherwise). `POST /api/plan` requires `application/json`, same-origin `Origin`, and a body under 4 KB. Errors never include stack traces. Explicit 405 responses for wrong methods.
- **CSP.** `Content-Security-Policy` with `connect-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, no `unsafe-eval` in production. Set in both `next.config.ts` and `vercel.json`.
- **Headers.** HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: geolocation=(self)`, COOP, CORP. `X-Powered-By` disabled.
- **Privacy.** Coordinates rounded to ≈1.1 km. Profile stays in `localStorage` and is only sent when generating a plan. No cookies, no analytics.
- **Rate limiting note.** The in-memory limiter is per serverless instance (resets on cold start). For multi-region production, replace with a shared store such as Upstash Redis.

---

## Accessibility (WCAG 2.2 AA)

- Semantic landmarks (`header`, `main`, `footer`), single `h1`, logical heading order (h1 → h2 → h3 → h4), skip link to `#main-content`.
- ARIA 1.2 combobox (`role="combobox"`, `aria-activedescendant`, `aria-expanded`, keyboard navigation ↑ ↓ Enter Escape).
- City chips use `aria-pressed` toggle semantics in a labelled `role="group"`.
- Form fields grouped in `<fieldset>`/`<legend>`; hints linked with `aria-describedby`.
- Live regions: `role="status"` for AQI results and copy confirmation; `role="alert"` for errors; `aria-live="polite"` for geocoding status.
- Chart: `role="img"` + `<title>` + `aria-labelledby` with a text summary; "Show data table" uses `aria-expanded` + `aria-controls`.
- Icon-only locate button has `aria-label="Use my current location"`.
- Decorative emoji: `aria-hidden="true"`. AI-generated Hindi text: `lang="hi"`.
- Minimum 44 × 44 px touch targets (`min-height: 44px` in global CSS).
- `prefers-reduced-motion` and `prefers-color-scheme` respected.
- Visible `:focus-visible` ring (3px solid, ≥ 3:1 contrast).
- All text/background token pairs meet ≥ 4.5:1; control borders and focus rings meet ≥ 3:1 in both light and dark themes.
- 0 axe-core violations in every component state.

---

## Impact models — assumptions

### Exposure (`src/lib/exposure.ts`)

| Microenvironment             | Factor | Assumption                                         |
| ---------------------------- | ------ | -------------------------------------------------- |
| Outdoors                     | 1.0    | Full outdoor PM2.5                                 |
| Indoors, natural ventilation | 0.6    | Typical South Asian winter home; some infiltration |
| Indoors with HEPA purifier   | 0.25   | Adequately sized purifier running continuously     |
| Outdoors with fitted N95     | 0.3    | ~70% effective filtration including fit            |

Default day: 8 h sleep + 12 h other indoor time + 2 h commute + 2 h outdoors. Dose = Σ hours × PM2.5 × factor. These are **estimates**, not professional exposure assessments.

### Emissions (`src/lib/emissions.ts`)

| Mode                | kg CO₂e per passenger-km |
| ------------------- | ------------------------ |
| Car (petrol/diesel) | 0.17                     |
| Bus                 | 0.08                     |
| Two-wheeler         | 0.06                     |
| Metro / rail        | 0.03                     |
| Walk / cycle / WFH  | 0                        |

`weekly saving = km × 2 × days/week × (current − new factor)`. Annual = weekly × 52. These are **illustrative, directional estimates** — not professional carbon assessments.

---

## Data sources

- **Air quality & geocoding:** [Open-Meteo](https://open-meteo.com/) (CC BY 4.0) — CAMS model data, not real-time station readings.
- **AI:** [Groq](https://groq.com/) chat-completions API (optional; app works without it).

---

## Limitations

- Rate limiting is per serverless instance; a shared store (e.g. Upstash Redis) is needed for consistent limits across multi-region deployments.
- CAMS data is modelled and can diverge from local sensors during hyperlocal events (crop burning, construction).
- The rule-based fallback is English-only; Hindi plans require the AI path (GROQ_API_KEY set).
- Progress is stored only in this browser's `localStorage` (no cross-device sync).

---

## Disclaimer

**Not medical advice.** Saans provides general public-health information based on modelled air-quality data. Consult a qualified healthcare professional for health concerns related to air pollution.

---

## License

[MIT](LICENSE) © 2026 Rohin India
