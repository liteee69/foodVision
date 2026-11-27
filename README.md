# foodVision

An AI operations assistant for restaurants. It compares a day with the same weekday in past weeks, shows what changed, and suggests actions with an estimated money impact.

**Status:** MVP, on hold for now; I plan to come back to it. The analytics dashboard works on generated demo data. The computer vision part is still experimental and is not part of this repository yet.

![Dashboard](screenshots/dashboard.png)

## What it does

A restaurant owner picks a date. The app compares that day with up to eight earlier days of the same weekday (for example, this Tuesday against the last Tuesdays). It shows the key numbers, the hourly revenue, and a short list of recommended actions.

Every recommendation is built from calculated numbers, not from a language model. Each one shows the evidence, the comparison baseline, a confidence score, the suggested action, and the estimated revenue impact. The app labels a finding as a correlation when it cannot prove the cause.

All data is synthetic. A seeded generator creates eight weeks of restaurant activity for a fictional "Demo restoranas", with a few planned problem days built in.

The interface is in Lithuanian (`lt-LT`, EUR, Europe/Vilnius time), because the first target market is Lithuania. The code is in English.

## Features that work today

- **Daily overview.** Seven metrics for the chosen date: revenue, guests, table occupancy, average check, table turnover, time to first waiter contact, and active staff. Each one shows the usual value for that weekday.
- **Hourly revenue chart.** The chosen day next to the average of earlier days with the same weekday.
- **Kitchen and bar.** Average preparation time for kitchen and bar orders.
- **Unserved demand.** Visits with no linked order are counted as possible walkouts, with an estimate of lost revenue.
- **Recommendations.** Rule-based checks for understaffing, overstaffing, kitchen bottleneck, bar bottleneck, slow table reset, possible walkouts, revenue changes, and links between bad reviews and slow service. They are sorted by confidence and impact.
- **Recommendation detail page.** Problem, likely cause, evidence, baseline chart, suggested action, cost, and expected financial impact.
- **Guest reviews.** Review themes for the day, linked to measured service times.
- **Demo data generator.** Repeatable data from a seed: orders, visits, staff shifts, kitchen and bar tickets, reviews, and table events.
- **Database schema.** Supabase (Postgres) migrations with row level security for all core tables. The app also runs without a database.
- **Tests.** Unit and component tests with Vitest (37 tests). Browser tests with Playwright.

## Screenshots

| Recommendation detail | Mobile |
| --- | --- |
| ![Recommendation detail](screenshots/recommendation.png) | ![Mobile view](screenshots/mobile.png) |

## Planned

These are not finished yet:

- **Live shift view.** The "Tiesioginė pamaina" tab is a placeholder for now.
- **Computer vision for tables.** A camera detects when guests sit down, leave, and when a table needs cleaning. Early prototypes exist (in-browser detection with MediaPipe on an iPhone camera, and an offline Python worker for recorded video with RF-DETR and ByteTrack), but they are not published here yet. The design is described in [`docs/PLAN.md`](docs/PLAN.md).
- **Joining camera events with sales data**, so walkouts and slow service are measured from real tables.
- **Recommendation text from a language model**, written from numbers the app has already calculated. Today the text comes from fixed templates.

## Tech stack

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS 4 and shadcn/ui
- Recharts for charts
- Supabase (Postgres, row level security), optional
- Vitest and Testing Library for unit tests, Playwright for browser tests
- pnpm

## Run it locally

You need Node.js 20.9 or newer (tested with Node 24) and pnpm.

```bash
git clone https://github.com/liteee69/foodVision.git
cd foodVision
pnpm install
pnpm dev
```

Open http://localhost:3000. No environment variables or database are needed. Without Supabase settings, the app generates the demo data in memory.

Good dates to try: `/?date=2026-08-18` (understaffed evening) and `/?date=2026-08-15` (slow kitchen).

Other commands:

```bash
pnpm test        # unit and component tests
pnpm typecheck   # TypeScript check
pnpm lint        # ESLint
pnpm build       # production build
pnpm test:e2e    # Playwright tests (run `pnpm exec playwright install` first)
```

### Optional: local Supabase

The database is not required. To try it, you need Docker.

```bash
pnpm exec supabase start
cp .env.example .env.local
# put the API URL and the publishable key from `supabase status` into .env.local
pnpm dev
```

The migrations in `supabase/migrations` create the tables and policies. There is no seed command yet. When the database is empty, the app falls back to the generated demo data.

## Project structure

```
app/                  pages (overview, recommendation detail)
features/analytics/   metrics, baselines, recommendation rules
features/dashboard/   dashboard view models and UI
features/demo/        synthetic data generator and Supabase store
features/narrative/   Lithuanian text templates
features/operations/  shared event model
supabase/             migrations and database tests
e2e/                  Playwright tests
docs/PLAN.md          architecture and decision log
```

## License

[MIT](LICENSE)

## Author

Built by [@liteee69](https://github.com/liteee69) as a solo project.
