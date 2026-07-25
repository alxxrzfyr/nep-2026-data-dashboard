/**
 * Validation Gate 2: Exercises the five-query suite against the real Parquet
 * using Node DuckDB (same SQL as the browser DuckDB-WASM engine).
 *
 * This script validates:
 * - Startup integrity (row count and PHP total)
 * - Query correctness (national summary, top orgs, regions, composition, combined filter)
 * - Filter behavior (amount_class, combined, NOT_ATTRIBUTED)
 * - Benchmark timings (warm-query p95 must be < 100ms)
 * - Filter-to-result p95 must be < 250ms
 *
 * The script FAILS (exit 1) if any benchmark exceeds the threshold.
 * It does NOT print "ALL CHECKS PASSED" after a benchmark failure.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase, getConnection, closeDatabase } from './database/connect.js';
import { query, queryOne, run } from './database/execute.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKSPACE_ROOT = path.resolve(__dirname, '..', '..');
const PARQUET_PATH = path.resolve(WORKSPACE_ROOT, 'dashboard/public/data/cleaned_dataset.parquet');

// Canonical constants (enforced independently)
const CANONICAL_ROWS = 568598;
const CANONICAL_PHP_TOTAL = 6793162000000n;

interface BenchmarkResult {
  name: string;
  runs: number;
  median: number;
  p95: number;
  max: number;
}

let allPassed = true;

async function main() {
  console.log('Validation Gate 2: DuckDB Query Suite');
  console.log('=====================================\n');

  const db = await openDatabase();
  const conn = await getConnection(db);

  const safePath = PARQUET_PATH.replace(/\\/g, '/');
  await run(conn, `CREATE VIEW budget AS SELECT * FROM read_parquet('${safePath}')`);

  // 1. Startup validation
  console.log('[1] Startup validation...');
  const startupResult = await queryOne<{ row_count: number; php_total: bigint }>(
    conn,
    `SELECT COUNT(*)::INTEGER AS row_count, SUM(amount_php)::BIGINT AS php_total FROM budget`,
  );
  console.log(`  Rows: ${startupResult.row_count}`);
  console.log(`  PHP Total: ${startupResult.php_total}`);
  assert(
    startupResult.row_count === CANONICAL_ROWS,
    `Row count: expected ${CANONICAL_ROWS}, got ${startupResult.row_count}`,
  );
  assert(startupResult.php_total === CANONICAL_PHP_TOTAL, `PHP total mismatch`);
  console.log('  PASS\n');

  // 2. National summary with coverage
  console.log('[2] National summary (no filter)...');
  const summary = await queryOne<{
    total: bigint;
    cnt: number;
    pos: number;
    zero: number;
    neg: number;
    org_attr: bigint;
    org_unattr: bigint;
    reg_attr: bigint;
    reg_unattr: bigint;
  }>(
    conn,
    `
    SELECT
      SUM(amount_php)::BIGINT AS total,
      COUNT(*)::INTEGER AS cnt,
      COUNT(CASE WHEN amount_class = 'positive' THEN 1 END)::INTEGER AS pos,
      COUNT(CASE WHEN amount_class = 'zero' THEN 1 END)::INTEGER AS zero,
      COUNT(CASE WHEN amount_class = 'negative' THEN 1 END)::INTEGER AS neg,
      SUM(CASE WHEN organization_attribution = 'attributed' THEN amount_php ELSE 0 END)::BIGINT AS org_attr,
      SUM(CASE WHEN organization_attribution = 'not_attributed' THEN amount_php ELSE 0 END)::BIGINT AS org_unattr,
      SUM(CASE WHEN region_attribution = 'attributed' THEN amount_php ELSE 0 END)::BIGINT AS reg_attr,
      SUM(CASE WHEN region_attribution = 'not_attributed' THEN amount_php ELSE 0 END)::BIGINT AS reg_unattr
    FROM budget
  `,
  );
  console.log(`  Total: ${summary.total}`);
  console.log(
    `  Rows: ${summary.cnt} (pos=${summary.pos}, zero=${summary.zero}, neg=${summary.neg})`,
  );
  console.log(`  Org attributed: ${summary.org_attr}, unattributed: ${summary.org_unattr}`);
  console.log(`  Region attributed: ${summary.reg_attr}, unattributed: ${summary.reg_unattr}`);
  assert(summary.cnt === CANONICAL_ROWS, 'Row count mismatch');
  assert(summary.neg === 3, `Expected 3 negative, got ${summary.neg}`);
  assert(summary.org_attr + summary.org_unattr === summary.total, 'Org coverage does not sum');
  assert(summary.reg_attr + summary.reg_unattr === summary.total, 'Region coverage does not sum');
  console.log('  PASS\n');

  // 3. Top 10 organizations (attributed only)
  console.log('[3] Top 10 organizations...');
  const topOrgs = await query<{ code: string; amount_php: bigint }>(
    conn,
    `
    SELECT org_uacs_code AS code, SUM(amount_php)::BIGINT AS amount_php
    FROM budget WHERE organization_attribution = 'attributed'
    GROUP BY org_uacs_code
    ORDER BY amount_php DESC, org_uacs_code ASC
    LIMIT 10
  `,
  );
  console.log(`  Top org: ${topOrgs[0]?.code} = ${topOrgs[0]?.amount_php}`);
  assert(topOrgs.length === 10, 'Expected 10 organizations');
  for (let i = 1; i < topOrgs.length; i++) {
    assert(topOrgs[i]!.amount_php <= topOrgs[i - 1]!.amount_php, 'Not sorted descending');
  }
  console.log('  PASS\n');

  // 4. All region allocations (including not attributed)
  console.log('[4] Region allocations...');
  const regions = await query<{ code: string; amount_php: bigint }>(
    conn,
    `
    SELECT COALESCE(region_code, '__NOT_ATTRIBUTED__') AS code, SUM(amount_php)::BIGINT AS amount_php
    FROM budget
    GROUP BY COALESCE(region_code, '__NOT_ATTRIBUTED__')
    ORDER BY amount_php DESC
  `,
  );
  console.log(`  Distinct region codes: ${regions.length}`);
  const notAttr = regions.find((r) => r.code === '__NOT_ATTRIBUTED__');
  console.log(`  Not attributed amount: ${notAttr?.amount_php}`);
  assert(regions.length === 20, `Expected 20, got ${regions.length}`);
  assert(notAttr !== undefined, 'Not attributed must be present');
  console.log('  PASS\n');

  // 5. Object composition (Other excludes zero/negative)
  console.log('[5] Object composition...');
  const objectRows = await query<{ code: string; amount_php: bigint; row_amount_class: string }>(
    conn,
    `
    SELECT object_uacs_code AS code, SUM(amount_php)::BIGINT AS amount_php, amount_class AS row_amount_class
    FROM budget
    GROUP BY object_uacs_code, amount_class
    ORDER BY amount_php DESC, object_uacs_code ASC
  `,
  );
  // Verify positive-only Other computation
  const positiveByCode = new Map<string, number>();
  for (const r of objectRows) {
    if (r.row_amount_class === 'positive') {
      positiveByCode.set(r.code, (positiveByCode.get(r.code) ?? 0) + Number(r.amount_php));
    }
  }
  const sortedPositive = [...positiveByCode.entries()].sort((a, b) => b[1] - a[1]);
  const top7 = sortedPositive.slice(0, 7);
  const otherCodes = sortedPositive.slice(7);
  const otherSum = otherCodes.reduce((s, [, v]) => s + v, 0);
  console.log(`  Positive codes: ${positiveByCode.size}`);
  console.log(`  Top 7 sum: ${top7.reduce((s, [, v]) => s + v, 0)}`);
  console.log(`  Other sum (positive only): ${otherSum}`);
  assert(positiveByCode.size > 7, 'Need more than 7 positive codes for Other');
  assert(otherSum > 0, 'Other amount must be positive');
  console.log('  PASS\n');

  // 6. Filter: amount_class = 'negative'
  console.log('[6] Filter: amount_class = negative...');
  const negResult = await queryOne<{ cnt: number; total: bigint }>(
    conn,
    `SELECT COUNT(*)::INTEGER AS cnt, SUM(amount_php)::BIGINT AS total FROM budget WHERE amount_class = 'negative'`,
  );
  assert(negResult.cnt === 3, `Expected 3, got ${negResult.cnt}`);
  assert(negResult.total < 0n, 'Negative total should be negative');
  console.log(`  3 rows, total: ${negResult.total}`);
  console.log('  PASS\n');

  // 7. Exceptions: negatives + unattributed
  console.log('[7] Exceptions query...');
  const negExceptions = await query<{ id: string; amount_php: bigint }>(
    conn,
    `SELECT id, amount_php::BIGINT AS amount_php FROM budget WHERE amount_class = 'negative' ORDER BY amount_php ASC LIMIT 10`,
  );
  const unExceptions = await query<{ id: string; amount_php: bigint }>(
    conn,
    `SELECT id, amount_php::BIGINT AS amount_php FROM budget WHERE organization_attribution = 'not_attributed' AND amount_class = 'positive' ORDER BY amount_php DESC LIMIT 5`,
  );
  assert(negExceptions.length === 3, `Expected 3 negative exceptions, got ${negExceptions.length}`);
  assert(
    unExceptions.length === 5,
    `Expected 5 unattributed exceptions, got ${unExceptions.length}`,
  );
  console.log(`  Negative: ${negExceptions.length}, Unattributed: ${unExceptions.length}`);
  console.log('  PASS\n');

  // 8. Benchmark: 20 warm runs of each query
  console.log('[8] Benchmark (1 warm-up + 20 measured runs per query)...');
  const benchmarks: BenchmarkResult[] = [];

  // Warm-up run for each
  await query(conn, `SELECT COUNT(*) AS c FROM budget`);

  benchmarks.push(
    await benchmark(
      conn,
      'nationalSummary',
      `SELECT SUM(amount_php)::BIGINT AS total, COUNT(*)::INTEGER AS cnt,
      SUM(CASE WHEN organization_attribution = 'attributed' THEN amount_php ELSE 0 END)::BIGINT AS org,
      SUM(CASE WHEN region_attribution = 'attributed' THEN amount_php ELSE 0 END)::BIGINT AS reg
    FROM budget`,
    ),
  );

  benchmarks.push(
    await benchmark(
      conn,
      'topOrganizations',
      `SELECT org_uacs_code AS code, SUM(amount_php)::BIGINT AS amount_php
    FROM budget WHERE organization_attribution = 'attributed'
    GROUP BY org_uacs_code ORDER BY amount_php DESC LIMIT 10`,
    ),
  );

  benchmarks.push(
    await benchmark(
      conn,
      'regionAllocations',
      `SELECT COALESCE(region_code, '__NA__') AS code, SUM(amount_php)::BIGINT AS amount_php
    FROM budget GROUP BY COALESCE(region_code, '__NA__') ORDER BY amount_php DESC`,
    ),
  );

  benchmarks.push(
    await benchmark(
      conn,
      'objectComposition',
      `SELECT object_uacs_code AS code, SUM(amount_php)::BIGINT AS amount_php
    FROM budget GROUP BY object_uacs_code ORDER BY amount_php DESC`,
    ),
  );

  benchmarks.push(
    await benchmark(
      conn,
      'combinedFilter',
      `SELECT SUM(amount_php)::BIGINT AS total, COUNT(*)::INTEGER AS cnt
    FROM budget WHERE region_code = '13' AND funding_uacs_code = '10101101'`,
    ),
  );

  // Filter-to-result measurement (simulate filter change: run summary + top orgs sequentially)
  const filterRenderTimes: number[] = [];
  for (let i = 0; i < 20; i++) {
    const start = performance.now();
    await query(
      conn,
      `SELECT SUM(amount_php)::BIGINT AS total FROM budget WHERE amount_class = 'positive'`,
    );
    await query(
      conn,
      `SELECT org_uacs_code AS code, SUM(amount_php)::BIGINT AS amount_php
       FROM budget WHERE organization_attribution = 'attributed' AND amount_class = 'positive'
       GROUP BY org_uacs_code ORDER BY amount_php DESC LIMIT 10`,
    );
    filterRenderTimes.push(performance.now() - start);
  }
  filterRenderTimes.sort((a, b) => a - b);
  const filterP95 = filterRenderTimes[Math.floor(20 * 0.95)]!;

  console.log('');
  console.log('  Query                 Median   p95      Max');
  console.log('  ────────────────────  ───────  ───────  ───────');
  for (const b of benchmarks) {
    console.log(
      `  ${b.name.padEnd(22)} ${b.median.toFixed(1).padStart(5)}ms  ${b.p95.toFixed(1).padStart(5)}ms  ${b.max.toFixed(1).padStart(5)}ms`,
    );
  }
  console.log('');
  console.log(`  Filter-to-render p95: ${filterP95.toFixed(1)}ms (target: < 250ms)`);

  const maxP95 = Math.max(...benchmarks.map((b) => b.p95));
  console.log(`  Max warm-query p95:   ${maxP95.toFixed(1)}ms (target: < 100ms)`);

  // Strict pass/fail
  if (maxP95 >= 100) {
    console.error('\n  FAIL: warm-query p95 exceeds 100ms threshold');
    allPassed = false;
  }
  if (filterP95 >= 250) {
    console.error('\n  FAIL: filter-to-render p95 exceeds 250ms threshold');
    allPassed = false;
  }

  await closeDatabase(db);

  console.log('\n=====================================');
  if (allPassed) {
    console.log('Validation Gate 2: ALL CHECKS PASSED');
  } else {
    console.log('Validation Gate 2: FAILED');
    process.exit(1);
  }
}

async function benchmark(
  conn: Parameters<typeof query>[0],
  name: string,
  sql: string,
): Promise<BenchmarkResult> {
  const times: number[] = [];
  const RUNS = 20;

  // 1 warm-up
  await query(conn, sql);

  for (let i = 0; i < RUNS; i++) {
    const start = performance.now();
    await query(conn, sql);
    times.push(performance.now() - start);
  }

  times.sort((a, b) => a - b);
  const median = times[Math.floor(RUNS / 2)]!;
  const p95 = times[Math.floor(RUNS * 0.95)]!;
  const max = times[RUNS - 1]!;

  return { name, runs: RUNS, median, p95, max };
}

function assert(condition: boolean, message: string): void {
  if (!condition) {
    allPassed = false;
    console.error(`  ASSERTION FAILED: ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
}

main().catch((e) => {
  console.error('\nValidation Gate 2 FAILED:', e instanceof Error ? e.message : e);
  process.exit(1);
});
