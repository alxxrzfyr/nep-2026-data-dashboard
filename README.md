# NEP 2026 Budget Intelligence

An analytics interface for the Philippine National Expenditure Program (NEP), Fiscal Year 2026. A Node.js and DuckDB pipeline validates and exports a single Parquet file from the mixed-grain source archive; a React and TypeScript client loads that file into DuckDB-WASM inside a Web Worker and runs every query locally in the browser. There is no backend API. The production deployment is a static bundle plus one data file.

## Table of contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Technology stack](#technology-stack)
- [Dataset](#dataset)
- [Requirements](#requirements)
- [Getting started](#getting-started)
- [Commands](#commands)
- [Project structure](#project-structure)
- [Pipeline stages](#pipeline-stages)
- [Dashboard pages](#dashboard-pages)
- [Quality attributes](#quality-attributes)
- [Testing](#testing)
- [Deployment](#deployment)
- [Data source and credits](#data-source-and-credits)
- [License](#license)

## Overview

- **Local-first analytics.** DuckDB-WASM runs every query in a Web Worker against a Parquet file served from the same origin. No backend API, no server-side query, no analytics telemetry.
- **Fail-closed pipeline.** Every stage validates its output against the previous one. Duplicate IDs, invalid amounts, unknown row shapes, reconciliation mismatches, and Parquet read-back mismatches all halt the run before artifacts are published.
- **Enterprise dashboard design.** A fixed left sidebar, restrained color palette, tabular numerals, and explicit coverage badges on partial views. No decorative hero sections, no gradients, no emoji icons.
- **Accessible and responsive.** WCAG 2.2 AA contrast, keyboard operability with visible focus, focus-trapped drawers, and verified layouts at 360, 768, 1024, 1280, and 1440 pixel widths.
- **Static deployment.** The production output is a Vite bundle plus one Parquet file. All runtime assets (DuckDB WASM, workers, fonts) are served from the same deployment.

## Architecture

The repository is an npm-workspaces monorepo with two packages.

**Pipeline (`pipeline/`).** Node.js and DuckDB. Reads the source archive (771,594 records across eight JSON batches), audits and reconciles totals against known-canonical values, then produces three artifacts under `dashboard/public/data/`:

- `cleaned_dataset.parquet`: SNAPPY-compressed, canonical detail rows only.
- `data_quality_report.json`: row counts, totals, coverage percentages, and stage timings.
- `dimension_labels.json`: UACS-code-to-label resolution with per-dimension provenance.

Artifacts are written to a temporary directory and published atomically only after every validation gate passes.

**Dashboard (`dashboard/`).** Vite, React 19, and TypeScript in strict mode. Loads the exported Parquet into DuckDB-WASM in a Worker and serves seven feature pages. Feature components depend on an `AnalyticsEngine` interface, not on DuckDB directly, so the same feature code runs against the real engine in production and a `FakeAnalyticsEngine` in tests.

**Data flow.**

```
budget_2026.zip
   -> extractArchive     (streaming ZIP, entry allowlist)
   -> loadStaging        (DuckDB staging table, codes preserved as strings)
   -> auditSource        (row counts, duplicate IDs, missing-field masks)
   -> classifyRows       (summary vs canonical detail)
   -> buildCleanDetail   (transform, apply amount_php = amount_raw * 1000)
   -> reconcileTotals    (summary total vs detail total vs canonical)
   -> buildDimensionLabels (resolve UACS codes with provenance)
   -> exportParquet      (SNAPPY-compressed Parquet + JSON metadata)
   -> validateParquetReadBack (schema, row count, PHP total)
   -> publishAtomically  (rename temp dir over dashboard/public/data/)

dashboard/public/data/
   -> DuckDB-WASM (Web Worker)
   -> AnalyticsEngine (pinned query catalog)
   -> React feature pages
```

## Technology stack

| Area              | Technology                | Version         |
| ----------------- | ------------------------- | --------------- |
| Runtime           | Node.js                   | 24 LTS          |
| Language          | TypeScript (strict mode)  | 6.0.3           |
| Package manager   | npm workspaces            | bundled with 24 |
| ETL engine        | DuckDB (native)           | 1.4.4           |
| ETL streaming     | unzipper                  | 0.12.5          |
| Client framework  | React + react-dom         | 19.2.8          |
| Client bundler    | Vite                      | 8.1.5           |
| Client analytics  | @duckdb/duckdb-wasm       | 1.33.1          |
| Client routing    | react-router-dom          | 7.18.1          |
| Charts            | Apache ECharts            | 6.1.0           |
| Icons             | lucide-react              | 1.26.0          |
| Tests             | Vitest                    | 4.1.10          |
| Lint              | ESLint, typescript-eslint | 10.8.0 / 8.65.0 |
| Format            | Prettier                  | 3.9.6           |
| A11y verification | axe-core, Puppeteer       | 4.11.0 / 24.9.0 |
| Performance       | Lighthouse                | 13.4.1          |
| Deployment        | Vercel (static)           | -               |

Dependencies are pinned to exact versions (`.npmrc` sets `save-exact=true`). No runtime CDN is used for JavaScript, WASM, workers, fonts, or icons.

## Dataset

The source archive is mixed-grain. It contains both summary rows and detail rows in the same file. Publishing both together would double-count the national budget, so the pipeline audits and reconciles both grains but exports only the canonical detail rows.

| Metric                              | Value                                |
| ----------------------------------- | ------------------------------------ |
| Source rows                         | 771,594                              |
| Summary rows, audited then excluded | 202,996                              |
| Canonical detail rows, exported     | 568,598                              |
| Canonical PHP total                 | 6,793,162,000,000 (about PHP 6.79 T) |
| Amount scale                        | 1 raw unit equals PHP 1,000          |
| Organization amount coverage        | 59.80%                               |
| Region amount coverage              | 77.32%                               |
| Parquet output size                 | 6.0 MB (target ceiling 50 MB)        |

A canonical detail row has both `funding_uacs_code` and `object_uacs_code`. A summary row has none of the four analytical dimension codes (organization, region, funding, object). Any other field-presence pattern is rejected as an invalid row shape.

Zero amounts, negative amounts, and null organization or region codes are preserved rather than dropped or fabricated. Unattributed allocations surface in the UI as "Not attributed" and remain selectable in filters. Full scope, grain, and limitations are documented in the in-app _About the Data_ page.

## Requirements

- Node.js 24. The version is pinned in `.nvmrc`.
- npm 10 or newer (bundled with Node 24). Workspaces are required.
- `budget_2026.zip` placed at the repository root. The archive is intentionally excluded from version control (see `.gitignore`). It can be obtained from [BetterGov Data](https://data.bettergov.ph).

## Getting started

```bash
# From a fresh clone
nvm use                       # optional, pins to Node 24
npm install                   # installs root + both workspaces
npm run pipeline              # produces artifacts in dashboard/public/data/
npm run build                 # produces dashboard/dist/
```

For local development after the pipeline has run once:

```bash
npm run dev --workspace dashboard
```

To verify the production bundle end-to-end:

```bash
npm run preview:check
```

## Commands

**Pipeline.**

| Command                    | Purpose                                                     |
| -------------------------- | ----------------------------------------------------------- |
| `npm run pipeline`         | Full ETL: extract, stage, audit, reconcile, export.         |
| `npm run validate:data`    | Validate the published artifact schema and totals.          |
| `npm run validate:queries` | Run the dashboard query suite against the exported Parquet. |
| `npm run checksum:data`    | Print the SHA-256 checksum of `budget_2026.zip`.            |

**Dashboard.**

| Command                             | Purpose                                     |
| ----------------------------------- | ------------------------------------------- |
| `npm run build`                     | Type-check and build the production bundle. |
| `npm run preview:check`             | Smoke-test the production bundle.           |
| `npm run dev --workspace dashboard` | Vite dev server with HMR.                   |

**Quality.**

| Command             | Purpose                                             |
| ------------------- | --------------------------------------------------- |
| `npm run check`     | Typecheck, lint, and format check, in that order.   |
| `npm run typecheck` | TypeScript strict-mode typecheck for both packages. |
| `npm run lint`      | ESLint across the workspace.                        |
| `npm run format`    | Rewrite files with Prettier.                        |
| `npm test`          | Vitest, non-watch.                                  |

**Verification scripts.** These require a running preview server on `http://localhost:4173`:

| Script                                  | Purpose                                                 |
| --------------------------------------- | ------------------------------------------------------- |
| `node scripts/verify-performance.mjs`   | Warm-query and filter-to-render p95 benchmarks.         |
| `node scripts/verify-accessibility.cjs` | axe-core sweep across all seven routes.                 |
| `node scripts/verify-responsive.cjs`    | Layout checks at 360, 768, 1024, 1280, and 1440 pixels. |
| `node scripts/build-org-reference.mjs`  | Regenerate `reference/organizations.json` from labels.  |

## Project structure

```
data-analytics/
├── .kiro/
│   └── steering/
│       └── stack.md                    Project conventions and non-negotiables
├── dashboard/
│   ├── public/
│   │   └── data/                       Pipeline-produced artifacts (gitignored)
│   ├── src/
│   │   ├── app/                        Router, providers, top-level composition
│   │   │   ├── App.tsx
│   │   │   ├── providers.tsx
│   │   │   └── routes.tsx
│   │   ├── components/
│   │   │   ├── charts/                 EChart wrapper, KPI cards, rankings, donut
│   │   │   ├── feedback/               Loading, empty, and error states
│   │   │   └── layout/                 AppShell, Sidebar, PageHeader, MobileHeader
│   │   ├── data/
│   │   │   ├── analytics/              AnalyticsEngine interface + DuckDB-WASM impl
│   │   │   ├── export/                 CSV export with formula-prefix neutralization
│   │   │   ├── labels/                 Currency and dimension-label resolution
│   │   │   └── queries/                Pinned SQL catalog, parameters, result mappers
│   │   ├── features/                   One folder per route (feature-first)
│   │   │   ├── about/
│   │   │   ├── data-quality/
│   │   │   ├── expenditures/
│   │   │   ├── funding/
│   │   │   ├── organizations/
│   │   │   ├── overview/
│   │   │   ├── regions/
│   │   │   └── shared/
│   │   ├── state/
│   │   │   └── filters/                Global filter state (Context + reducer)
│   │   ├── styles/                     Design tokens and global CSS
│   │   ├── types/                      Analytics, dimensions, quality report
│   │   ├── env.d.ts
│   │   └── main.tsx
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── pipeline/
│   ├── src/
│   │   ├── archive/                    Streaming ZIP reader, entry allowlist
│   │   │   ├── expectedEntries.ts
│   │   │   └── extractArchive.ts
│   │   ├── database/                   DuckDB staging, transformation, helpers
│   │   │   ├── sql/                    Parameterized SQL organized by concern
│   │   │   ├── buildCleanDetail.ts
│   │   │   ├── connect.ts
│   │   │   ├── execute.ts
│   │   │   ├── loadStaging.ts
│   │   │   └── reconcile.ts
│   │   ├── output/                     Atomic publication and read-back validation
│   │   │   ├── publishArtifacts.ts
│   │   │   └── validateArtifacts.ts
│   │   ├── quality/                    Audit and reconciliation assertions
│   │   │   ├── assertions.ts
│   │   │   └── buildQualityReport.ts
│   │   ├── references/                 UACS resolution and provenance
│   │   │   ├── buildDimensionLabels.ts
│   │   │   └── referenceSchema.ts
│   │   ├── config.ts
│   │   ├── index.ts                    Pipeline entry point (8 stages)
│   │   ├── timing.ts
│   │   ├── validate.ts                 Standalone artifact validation
│   │   └── validateGate2.ts            Query-suite benchmark
│   ├── package.json
│   └── tsconfig.json
├── reference/                          Reviewed UACS reference files
│   ├── funding-sources.json
│   ├── object-codes.json
│   ├── organizations.json
│   └── regions.json
├── scripts/
│   ├── build-org-reference.mjs         Regenerate reference/organizations.json
│   ├── preview-check.mjs               Smoke-test the production bundle
│   ├── verify-accessibility.cjs        axe-core sweep across all routes
│   ├── verify-performance.mjs          Query benchmarks
│   └── verify-responsive.cjs           Layout checks across breakpoints
├── .gitignore
├── .npmrc
├── .nvmrc
├── .prettierignore
├── .prettierrc
├── eslint.config.js
├── package.json
├── package-lock.json
├── README.md
└── tsconfig.base.json
```

## Pipeline stages

The pipeline runs eight stages in sequence, then publishes atomically. Every stage validates its output and halts the run on any invariant violation.

| #   | Stage            | What it does                                                                                              |
| --- | ---------------- | --------------------------------------------------------------------------------------------------------- |
| 1   | Extract          | Streams `budget_2026.zip`, blocks absolute paths, parent traversal, symlinks, and unexpected entries.     |
| 2   | Staging          | Loads eight JSON batches into a DuckDB staging table. Codes are kept as strings so leading zeros survive. |
| 3   | Audit            | Checks row count against 771,594, detects duplicate IDs, and records missing-field counts.                |
| 4   | Clean detail     | Builds the canonical detail relation. Applies `amount_php = amount_raw * 1000`.                           |
| 5   | Reconcile        | Compares summary and detail totals against the canonical PHP total. Mismatches fail the run.              |
| 6   | Dimension labels | Resolves UACS codes to labels from `reference/*.json`, keeping source URL and retrieval timestamp.        |
| 7   | Export           | Writes SNAPPY-compressed Parquet plus JSON metadata to a temporary directory. Computes SHA-256.           |
| 8   | Validate         | Reads the exported Parquet back through DuckDB and asserts row count, PHP total, and column schema.       |

After stage 8, the temporary directory is renamed over `dashboard/public/data/` in a single filesystem operation, so a partial write cannot leave the dashboard reading a broken artifact.

## Dashboard pages

| Route            | Page            | Purpose                                                                       |
| ---------------- | --------------- | ----------------------------------------------------------------------------- |
| `/`              | Overview        | National KPIs, top organizations, regional allocation, composition donuts.    |
| `/organizations` | Organizations   | Complete searchable table with 59.80% coverage badge and detail drawer.       |
| `/regions`       | Regions         | Regional allocation ranked table with 77.32% coverage badge.                  |
| `/expenditures`  | Expenditures    | Expenditure objects (UACS object codes) with composition and ranking views.   |
| `/funding`       | Funding Sources | Funding sources with composition and ranked table.                            |
| `/data-quality`  | Data Quality    | Row counts, missing-field masks, reconciliation results, timing.              |
| `/about`         | About the Data  | Scope, grain, amount scaling, attribution, dimension provenance, limitations. |

All routes use lazy-loaded code-split bundles. Feature components read data through the `AnalyticsEngine` interface and depend on the pinned query catalog in `dashboard/src/data/queries/`.

## Quality attributes

### Performance

Targets from `.kiro/steering/stack.md`, measured with the scripts in `scripts/`:

| Metric                         | Target        |
| ------------------------------ | ------------- |
| Parquet output size            | at most 50 MB |
| Warm-query p95                 | below 100 ms  |
| Filter-to-chart-render p95     | below 250 ms  |
| Lighthouse desktop performance | at least 85   |
| Lighthouse accessibility       | at least 95   |
| Cumulative Layout Shift        | at most 0.1   |

Measure before optimizing. `scripts/verify-performance.mjs` runs the benchmark suite; Lighthouse is invoked against the built preview.

### Accessibility

- WCAG 2.2 AA contrast for all text and interactive elements.
- Semantic HTML with a single `h1` per route.
- Every action is keyboard operable with a visible focus ring.
- Drawers and sheets trap focus, close on Escape, and return focus to their trigger.
- All form controls have visible labels (placeholders are supplementary, never substitutes).
- Live regions announce query updates politely.
- Touch targets are at least 44 by 44 pixels on touch layouts.
- Verified breakpoints: 360, 768, 1024, 1280, and 1440 pixels.

Charts pair every ECharts instance with a semantic data table so users of assistive technology receive the same information.

### Security

- No runtime CDN. All JavaScript, WASM, workers, fonts, and icons are served from the same deployment.
- Archive extraction is strictly allowlisted (see `pipeline/src/archive/expectedEntries.ts`).
- All SQL is parameterized. Filter text is bound through DuckDB-WASM's parameter API, never interpolated.
- CSV exports escape formula prefixes (`=`, `+`, `-`, `@`) to neutralize spreadsheet injection.
- The Parquet is validated on browser startup against canonical row count, PHP total, and column schema. A mismatch fails closed and blocks all charts.
- No secrets are stored in the repository. `.env` files are gitignored.

## Testing

Vitest, non-watch. Four suites, 31 tests, colocated with the code they cover:

```
dashboard/src/data/analytics/FakeAnalyticsEngine.test.ts
dashboard/src/data/analytics/validateLoadedDataset.test.ts
dashboard/src/data/queries/queryParameters.test.ts
dashboard/src/state/filters/filterReducer.test.ts
```

The dashboard is tested against `FakeAnalyticsEngine`, an in-memory implementation of the `AnalyticsEngine` interface, so unit tests never boot DuckDB-WASM.

```bash
npm test
```

## Deployment

The dashboard is a static site. `npm run build` produces `dashboard/dist/`, a self-contained bundle that includes DuckDB WASM, workers, and the Parquet data file. The bundle is deployed to Vercel with no serverless functions or edge middleware.

To simulate the production deployment locally:

```bash
npm run build
npm run preview:check
```

The preview server starts on port 4174 for the smoke test and 4173 for the verification scripts.

## Data source and credits

The FY 2026 NEP source archive and the UACS reference data are sourced from [BetterGov Data](https://data.bettergov.ph). Provenance for each reference dimension (source URL and retrieval timestamp) is recorded in the corresponding `reference/*.json` file under `sourceUrl` and `retrievedAt`, and carried through to `dimension_labels.json` in the published artifacts. The dashboard surfaces this provenance in the _About the Data_ page.

This project was developed during a **Kiro Workshop**.

## License

No license has been declared for this repository. The source archive and reference data remain subject to the terms of their upstream sources.
