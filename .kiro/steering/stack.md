# NEP 2026 Budget Intelligence Project Steering

## Source of Truth

> **Note:** `PRD.md`, `DESIGN.md`, and `IMPLEMENTATION_PLAN.md` were example-only planning
> documents used during development. They were intentionally removed once the project reached
> completion. `README.md` is the current reference for setup, scripts, and project scope. The
> data invariants and conventions below remain authoritative regardless of that removal.

Read these documents before implementing or changing behavior, if present:

1. `PRD.md` (example only, removed) for product requirements and acceptance criteria
2. `DESIGN.md` (example only, removed) for architecture, data contracts, and enterprise dashboard design
3. `IMPLEMENTATION_PLAN.md` (example only, removed) for task order and validation gates

When documents disagree, use `PRD.md` for required behavior and `DESIGN.md` for implementation structure. Do not silently change a documented data invariant.

## Project Stack

- Runtime: Node.js 24 LTS
- Package manager: npm workspaces with a committed lockfile
- Language: TypeScript in strict mode
- Pipeline: Node.js, DuckDB SQL, and a streaming ZIP reader
- Output: Parquet with SNAPPY compression plus JSON metadata
- Dashboard: Vite, React, and TypeScript
- Browser analytics: `@duckdb/duckdb-wasm` in a Web Worker
- Charts: Apache ECharts through a project-owned React component
- Navigation: React Router
- Styling: CSS custom properties and feature-scoped styles
- Deployment: Vercel static deployment

Install dependencies with exact versions. Do not use runtime CDNs for JavaScript, WASM, Workers, fonts, or icons.

## Non-Negotiable Data Invariants

The source archive is mixed-grain.

- Source rows: 771,594
- Summary rows: 202,996
- Canonical detail rows: 568,598
- Summary raw total: 6,793,162,000
- Detail raw total: 6,793,162,000
- Combined metadata total: 13,586,324,000, which is double-counted and must never be presented as the national budget
- Amount scale: one raw unit equals PHP 1,000
- Canonical PHP total: PHP 6,793,162,000,000
- Organization amount coverage: 59.80%
- Region amount coverage: 77.32%

A detail row has both `funding_uacs_code` and `object_uacs_code`. A summary row has no organization, region, funding, or object code. Reject every other field-presence pattern unless the PRD and baseline are deliberately updated.

Export detail rows only to `cleaned_dataset.parquet`. Audit and reconcile summary rows, but do not include them in dashboard aggregations.

Preserve zero and negative amounts. Preserve missing organization and region codes as null. Never fabricate attribution or drop materially unattributed allocations.

## Pipeline Conventions

- Treat the ZIP and all extracted JSON as untrusted input.
- Extract only the exact expected entries and block absolute paths, parent traversal, symbolic links, duplicate entries, and unexpected files.
- Keep code fields as strings so leading zeros survive.
- Use DuckDB for bulk ingestion, transformation, aggregation, reconciliation, and Parquet export.
- Do not construct SQL from unchecked input.
- Keep SQL by concern in `pipeline/src/database/sql/`.
- Fail the pipeline on duplicate IDs, invalid numeric amounts, unknown row shapes, reconciliation mismatches, or Parquet read-back mismatches.
- Write output to a temporary location and publish artifacts atomically only after validation passes.
- Serialize large integer totals as decimal strings in JSON.
- Log stage, duration, expected value, and received value. Do not dump the full source or sensitive environment values.
- Keep `budget_2026.zip` unchanged. Do not commit it if repository size policy excludes it.

## Dimension Labels

The archive contains codes but no authoritative human-readable UACS names.

- Resolve names from reviewed local reference files when available.
- Keep provenance for every populated reference set.
- Use deterministic fallbacks such as `Organization <code>` when a label is missing.
- Display the raw code in detail views and exports.
- Never infer organization, funding, region, or object names from free-text descriptions.
- Never infer a UACS category from a code prefix without a documented authoritative mapping.

## Frontend Architecture

- Use feature-first organization as defined in `DESIGN.md`.
- Presentation components must not import DuckDB-WASM directly.
- Access analytics through the `AnalyticsEngine` interface.
- Keep SQL in a fixed query catalog and bind filter values through the pinned client API.
- Use React Context plus `useReducer` only for shared global filter state.
- Keep pagination, disclosure, and temporary selection state local.
- Ignore stale query results when filters change rapidly.
- Dispose DuckDB connections, Workers, observers, and ECharts instances.
- Model loading, updating, success, empty, and error states explicitly.
- Integrity errors fail closed and block charts.

## Enterprise Dashboard Design

The interface is a professional financial intelligence dashboard, not a marketing page.

- Desktop uses a fixed left sidebar, 248px expanded and 72px collapsed.
- Sidebar destinations are Overview, Organizations, Regions, Expenditures, Funding Sources, Data Quality, and About the Data.
- Below 1024px, navigation becomes an accessible modal drawer.
- Use a dark navy sidebar, neutral slate canvas, white panels, subtle borders, and restrained color.
- Do not use gradients, glass effects, decorative hero sections, oversized promotional text, or emoji icons.
- Use tabular numerals for currency and counts.
- Show data coverage and denominators next to partial organization and region views.
- Keep `Not attributed` visible and selectable.
- Use Top-N charts for overview and complete searchable tables for high-cardinality dimensions.
- Do not add a choropleth until validated GeoJSON and region mappings are supplied.

Use the tokens and chart specifications from `DESIGN.md`. Do not introduce one-off colors, spacing, chart behavior, or panel styles.

## Apache ECharts Conventions

- Create ECharts instances only inside the shared `EChart` component.
- Use `ResizeObserver` for container changes.
- Remove event handlers and dispose each instance on unmount.
- Enable ECharts ARIA descriptions.
- Respect `prefers-reduced-motion`.
- Pair every chart with a text summary and semantic data table.
- Show exact PHP values and percentage share in tooltips.
- Keep negative values separate from `Other`.
- Never encode selection or status through color alone.

## Accessibility and Responsive Requirements

- Meet WCAG 2.2 AA contrast.
- Use semantic HTML and one `h1` per route.
- Keep every action keyboard operable with visible focus.
- Drawers and sheets trap focus, close with Escape, and return focus to their trigger.
- Labels remain visible for all controls.
- Use a polite live region for query updates.
- Support 360px, 768px, 1024px, 1280px, and 1440px layouts.
- Prevent page-level horizontal overflow.
- Use at least 44 by 44px touch targets on touch layouts.

## Security Requirements

- Do not commit secrets or local environment files.
- Do not send project data or code to external services.
- Do not interpolate filter text into SQL.
- Validate artifact schemas and startup totals before rendering charts.
- Escape CSV values and neutralize spreadsheet-formula prefixes.
- Serve all runtime assets from the same deployment.

## Performance Requirements

Measure before optimizing.

- Parquet target: at most 50MB
- Warm-query p95: below 100ms after data is loaded
- Filter-to-chart-render p95: below 250ms
- Lighthouse desktop performance: at least 85
- Lighthouse accessibility: at least 95
- Cumulative Layout Shift: at most 0.1

Use the benchmark procedure in `PRD.md`. Do not claim performance without actual measurements.

## Validation

After each logical implementation task, run the smallest relevant checks. Before release, run:

1. Pipeline against the complete archive
2. Parquet read-back assertions
3. Type checking
4. Lint and formatting checks
5. Relevant unit and integration checks
6. Production build
7. Browser startup and query smoke test
8. Keyboard and responsive checks
9. Performance query suite
10. Lighthouse on the production build

State exactly what passed and what was not verified. A clean command exit alone is not proof that dataset totals or UI behavior are correct.
