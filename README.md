# bg-frontend — Bindgram web app

React 19 + Vite + Tailwind 3 (Bindgram brand tokens) + TanStack Query + React Router. Deployed as a Cloudflare
Worker with static assets; the Worker proxies `/api/*` to bg-backend on Render so the session cookie stays
first-party.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173, proxies /api → http://localhost:4000 (bg-backend)
# API_PROXY=http://localhost:4010 npm run dev   to point the proxy at another API
```

## Brand

- `src/styles/tokens.css` is copied verbatim from the Bindgram Brand Identity package — the source of truth.
  Tailwind maps every token (`bg-surface`, `text-ink-muted`, `bg-spine`, `text-ribbon-text`, `rounded-lg`,
  `shadow-card`, `text-h1`…) to those CSS variables, so the light and "Night reading" themes switch via
  `<html data-theme>`. Never hard-code colours.
- Fonts match the Missoi HMS app: Manrope (headings), IBM Plex Sans (UI and reading text), JetBrains Mono (codes, timers), from Google Fonts in `index.html`. Controls are 36px on desktop and 44px on phones; cards are bordered and `rounded-xl`; tabs are segmented.
- Colour themes: `src/styles/themes.css` (copied from the design system) — Bookcloth (default), Library, Midnight ink, Old paper, Garden, Tide — each with day and Night reading versions. Chosen in Settings → Theme, saved per device (`bg-palette`, `bg-theme`).
- `components/brand` has the logo/mark and the brand line icons; Lucide fills in at the same 1.75 stroke.
- Voice: sentence case, numerals, next step first, no guilt — see `messaging.md` in the brand package.

## Screens

Today (`/`) · My books (`/books`, `/books/new` — search to add, `/books/new/manual` — by hand, `/books/:id`, `/books/:id/edit`) · Reading session (`/session`) ·
Notes (`/notes`) · Notebook per book (`/books/:id/notebook`, Download PDF via the browser's Save as PDF) · Progress (`/progress`) · Settings (`/settings`) · Sign in / Create account.

The session timer lives in `localStorage` (`lib/session-timer.js`), so it survives reloads and closed tabs.

## Deploy (Cloudflare Workers)

1. Set `API_ORIGIN` in `wrangler.jsonc` to your Render URL (e.g. `https://bindgram-api.onrender.com`).
2. `npx wrangler login`
3. `npx wrangler secret put PROXY_SECRET` — same value as the backend's `PROXY_SECRET`.
4. `npm run deploy`
5. Optional: add a custom domain to the Worker, then set the backend's `CORS_ORIGIN` to it.
