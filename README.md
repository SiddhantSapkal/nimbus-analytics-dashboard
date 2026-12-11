# Nimbus Analytics

A data-driven subscription analytics dashboard built on top of the
[Mazer](https://github.com/zuramai/mazer) Bootstrap 5 admin template.

Nimbus Analytics is a front-end assessment project: the Mazer template is
customised into a cohesive SaaS revenue workspace, and every screen is powered
by JSON fixtures or a REST API through a single data-access layer.

> **Repository:** <https://github.com/SiddhantSapkal/nimbus-analytics-dashboard>
>
> **Live demo:** <https://siddhantsapkal.github.io/nimbus-analytics-dashboard/>

![Nimbus Analytics overview](docs/screenshots/overview.png)

## Contents

- [Highlights](#highlights)
- [Pages and features](#pages-and-features)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Screenshots](#screenshots)
- [Project structure](#project-structure)
- [Data flow](#data-flow)
- [Connecting a REST API](#connecting-a-rest-api)
- [Local persistence](#local-persistence)
- [Customisation guide](#customisation-guide)
- [Responsive behaviour and accessibility](#responsive-behaviour-and-accessibility)
- [Available scripts](#available-scripts)
- [Assessment notes](#assessment-notes)
- [Attribution](#attribution)

## Highlights

- **Mazer-based, not a from-scratch build.** The original template's build
  pipeline, Nunjucks layouts, Bootstrap 5 grid and UI library remain intact.
- **Four purpose-built analytics pages** plus a settings page, all with a
  consistent shell, sidebar and top bar.
- **Reusable front-end architecture:** API service layer, formatters, chart
  helpers, toast notifications and page controllers.
- **Interactive demo data:** filtering, sorting, pagination, CSV export, a
  create-customer flow, transaction status updates and settings persistence.
- **Responsive on mobile, tablet and desktop**, with a collapsible sidebar.
- **Light and dark themes**, including charts that re-render with theme-aware
  colours.
- **Accessible markup** with landmarks, labelled controls, live regions,
  keyboard shortcuts, focus styles and reduced-motion support.

## Pages and features

### Overview — `src/index.html`

- Four KPI cards (MRR, active customers, net revenue retention, churn) with
  ApexCharts sparklines.
- Revenue area chart comparing the current and previous year, with 6-month and
  `12-month` ranges.
- Subscription plan mix donut chart and a generated legend.
- Recent transactions, activity feed, acquisition channels, top customers and
  monthly goals.
- CSV export of the dashboard summary and revenue series.
- Skeleton loading states while data is fetched.

### Customers — `src/customers.html`

- Search across name, company, email and customer ID.
- Filter by plan and account status; sort by join date, MRR, name or company.
- Summary cards for customer count, active MRR, average MRR and at-risk
  accounts.
- Paginated customer table (8 per page).
- Customer detail drawer with contact, billing, health and ownership data.
- Add-customer modal with HTML5 validation, then optimistic local persistence.
- CSV export of the current filtered result set.

### Transactions — `src/transactions.html`

- Invoice table with customer, plan, payment method, date, amount and status.
- Search plus plan/status filters and 10-row pagination.
- Revenue summary cards by status (paid, pending, failed, refunded).
- “Mark as paid” action with an optimistic UI update and persisted status.
- CSV export of the filtered invoices.

### Insights — `src/insights.html`

- MRR movement bar chart (new business, expansion, reactivation, contraction,
  churn).
- NPS radial gauge and promoter/passive/detractor breakdown.
- Monthly cohort retention heat map.
- Revenue by region and revenue-by-plan stacked bar chart.
- Feature adoption bars and a print-friendly layout.

### Settings — `src/settings.html`

- Profile form persisted to `localStorage` and reflected in the top bar.
- Notification preference switches.
- Light/dark theme switcher.
- Live data-source indicator (`Local JSON` or the configured API base URL).
- Reset control that clears local demo overrides.

### Shared shell

- Branded sidebar with workspace navigation, plan usage and dark-mode toggle.
- Sticky top bar with global search, notifications and profile menu.
- Global search submits to the customers page with a `?q=` query parameter.
- Keyboard shortcut `/` focuses global search; `Esc` dismisses it.
- Toast notifications for successful and failed actions.

## Tech stack

| Layer | Choice |
| --- | --- |
| Template | Mazer 2.3.1 |
| UI framework | Bootstrap 5.3 |
| Build tool | Vite 5 |
| Templating | Nunjucks via `vite-plugin-nunjucks` |
| Charts | ApexCharts |
| Icons | Bootstrap Icons |
| Fonts | Nunito (`@fontsource/nunito`) |
| Data | Local JSON fixtures or REST API |
| Persistence | `localStorage` for demo mutations |
| Language | Modern ES modules (ES6+) |
| Styling | SCSS with CSS custom properties |

## Getting started

### Prerequisites

- Node.js 18 or newer (built and tested with Node 24)
- npm 9 or newer
- A modern browser

### Install

```bash
npm install
```

If npm reports peer-dependency conflicts from the template's older optional
packages, use:

```bash
npm install --legacy-peer-deps
```

### Development

```bash
npm run dev
```

Open the local URL printed by Vite (usually <http://localhost:5173>). Use the
sidebar to visit the Overview, Customers, Transactions, Insights and Settings
pages.

> The app loads JSON with `fetch`, so it must be served over HTTP. Opening
> `index.html` directly from the filesystem will not work.

### Production build

```bash
npm run build
npm run preview
```

`npm run build` writes the complete static site to `dist/` and then formats the
generated HTML with Prettier. Preview it with any static file server.

## Screenshots

| Overview | Customers |
| --- | --- |
| ![Overview](docs/screenshots/overview.png) | ![Customers](docs/screenshots/customers.png) |

| Transactions | Insights |
| --- | --- |
| ![Transactions](docs/screenshots/transactions.png) | ![Insights](docs/screenshots/insights.png) |

| Settings | Dark mode |
| --- | --- |
| ![Settings](docs/screenshots/settings.png) | ![Dark mode](docs/screenshots/overview-dark.png) |

![Mobile overview](docs/screenshots/overview-mobile.png)

## Project structure

```text
src/
├── index.html                  # Overview
├── customers.html              # Customer directory
├── transactions.html           # Invoice management
├── insights.html               # Retention and revenue analytics
├── settings.html               # Profile / preferences
├── sidebar-items.json          # Sidebar navigation model
├── layouts/
│   ├── master.html             # Shared HTML shell
│   └── sidebar.html            # Sidebar partial
├── partials/
│   └── footer.html
├── static/
│   ├── data/                   # JSON fixtures served from /data
│   │   ├── dashboard.json
│   │   ├── customers.json
│   │   ├── transactions.json
│   │   └── insights.json
│   └── js/
│       ├── config.js           # Runtime API configuration
│       ├── initTheme.js        # Early theme restoration
│       └── components/dark.js  # Theme switching
└── assets/
    ├── scss/
    │   ├── app.scss            # Light theme entry point
    │   ├── components/_nimbus.scss
    │   └── themes/dark/app-dark.scss
    └── js/
        ├── app.js              # Global bootstrap
        ├── components/
        │   ├── charts.js       # ApexCharts helpers
        │   ├── header.js       # Search and shortcuts
        │   └── toast.js        # Toast stack
        ├── pages/
        │   ├── dashboard.js
        │   ├── customers.js
        │   ├── transactions.js
        │   ├── insights.js
        │   └── settings.js
        ├── services/api.js     # JSON/REST data layer
        └── utils/format.js     # Formatting and CSV helpers
```

## Data flow

```text
JSON fixtures ─┐
               ├─> services/api.js ─> page controllers ─> DOM + ApexCharts
REST API ──────┘          │
                          └─> localStorage overrides
```

1. `src/assets/static/js/config.js` sets `window.NIMBUS_CONFIG`.
2. `services/api.js` reads that config once and selects **local JSON** or a
   **REST API**.
3. Page controllers await the service, format values and render DOM/charts.
4. Demo mutations are written to `localStorage` and merged over the seed data
   on the next read.

The service intentionally mirrors a realistic client boundary: pages never
fetch JSON directly, so swapping fixtures for a backend only requires changing
one configuration value.

## Connecting a REST API

Edit `src/assets/static/js/config.js`:

```js
window.NIMBUS_CONFIG = {
    apiBaseUrl: 'https://api.example.com/v1',
    mockLatency: 0,
};
```

Leave `apiBaseUrl` empty to keep using `src/static/data/*.json`.

### Expected endpoints

| Method | Endpoint | Response |
| --- | --- | --- |
| `GET` | `/dashboard` | Object with the same shape as `dashboard.json` |
| `GET` | `/customers` | `{ "customers": [...] }` or a customer array |
| `GET` | `/transactions` | `{ "transactions": [...] }` or a transaction array |
| `GET` | `/insights` | Object with the same shape as `insights.json` |
| `POST` | `/customers` | Created customer, or `{ "customer": {...} }` |
| `PATCH` | `/transactions/:id` | Updated transaction, or `{ "transaction": {...} }` |

`POST /customers` receives the form payload:

```json
{
  "name": "Ada Lovelace",
  "email": "ada@example.com",
  "company": "Analytical Engines",
  "location": "London, UK",
  "plan": "Growth",
  "mrr": 890,
  "seats": 10,
  "status": "active",
  "owner": "Priya Nair",
  "industry": "SaaS"
}
```

`PATCH /transactions/:id` receives `{ "status": "paid" }`.

The API must allow CORS from the site origin. In local JSON mode the same
shapes are used, with customer names and companies joined onto transactions by
`customerId`.

### JSON fixture shapes

- `dashboard.json` — summary KPIs, revenue series, plan mix, recent transaction
  IDs, top customer IDs, channels, goals and activity.
- `customers.json` — `{ "customers": [...] }`; each customer has `id`, `name`,
  `email`, `company`, `plan`, `mrr`, `status`, `joined`, `location`, `seats`,
  `owner`, `health` and `industry`.
- `transactions.json` — `{ "transactions": [...] }`; each invoice has `id`,
  `customerId`, `plan`, `amount`, `status`, `date`, `method` and
  `description`. `customerName` and `company` are enriched at read time.
- `insights.json` — MRR movement, cohort retention, regions, NPS, feature
  adoption and revenue by plan.

## Local persistence

The demo writes two keys:

| Key | Purpose |
| --- | --- |
| `nimbus.demo.overrides.v1` | Customers created in the UI and transaction status changes |
| `nimbus.settings.v1` | Profile, role, timezone and notification preferences |

The theme is stored under the existing Mazer key, `theme`.

Use **Settings → Reset demo data** to clear `nimbus.demo.overrides.v1` and return
the fixtures to their original state.

## Customisation guide

### Brand and colours

Most of the visual system lives in
`src/assets/scss/components/_nimbus.scss`. Override the `--nb-*` custom
properties at the top of that file to change the palette, radius, shadows and
sidebar treatment. Dark-mode values are defined in the
`[data-bs-theme="dark"]` block.

The dark theme re-applies the Nimbus layer inside
`src/assets/scss/themes/dark/app-dark.scss` so the template's dark Bootstrap
re-import cannot override branded components.

### Navigation

Edit `src/sidebar-items.json`. Items support `name`, `url`, `icon` (Bootstrap
Icons name without the `bi-` prefix), `key` for active-state matching and nested
`submenu` arrays.

### Page metadata

The document title is `{{ title }} - {{ web_title }}`. Set `web_title` in
`vite.config.js`; set `title` and `eyebrow` at the top of each page template.

### Data

Update the JSON files in `src/static/data/` or point `apiBaseUrl` at a backend.
Keep IDs stable: transactions reference `customerId`, and the dashboard
references transaction and customer IDs.

### Charts

Use `createChart`, `baseChartOptions`, `destroyCharts` and `onThemeChange` from
`src/assets/js/components/charts.js`. Chart labels, grid colours and tooltips
are derived from the active Bootstrap theme.

## Responsive behaviour and accessibility

- Bootstrap 5 breakpoints drive the KPI grid, chart rows and data tables.
- The sidebar becomes an off-canvas drawer below `1200px`; the top bar exposes
  a burger button and hides global search/profile text below `991px`.
- Tables scroll horizontally inside `.table-responsive` instead of breaking the
  page layout.
- The layout is verified at `1440×1000` and `390×844` with no horizontal
  overflow.
- Controls have labels or `aria-label`s, charts are decorative or paired with
  text values, and toasts use `role="status"` / `aria-live`.
- Focus-visible styles, reduced-motion support and semantic landmarks are
  included.

## Available scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Build `dist/` and format generated HTML |
| `npm run preview` | Preview the production build |
| `npm run prettify` | Format generated HTML in `dist/` |
| `npm run watch` | Rebuild on file changes |
| `npm run rtl` | Generate right-to-left styles |
| `npm run zip` | Zip the contents of `dist/` |

## Assessment notes

- The brief asked for a customised Mazer dashboard with components bound to
  JSON or API data, responsive Bootstrap 5 markup and a documented repository.
  No specific visual reference or sample dataset was supplied, so the
  subscription-analytics direction was chosen deliberately.
- The Mazer UI library and authentication pages remain in `src/` and in the
  sidebar's **Template** section to demonstrate that the existing template was
  extended rather than replaced.
- No backend is required. The JSON fixtures are the default data source and the
  mutation layer is intentionally client-side for demonstration purposes.
- Charting uses `apexcharts` through npm rather than the template's global
  script include, keeping page modules tree-shaken and typed by the bundler.

## Attribution

Built on [Mazer](https://github.com/zuramai/mazer) by
[zuramai](https://github.com/zuramai), released under the MIT License.
Bootstrap, Bootstrap Icons, ApexCharts and Nunito retain their respective
licences. The Nimbus branding, dashboard layouts and page controllers were
added for this project.
