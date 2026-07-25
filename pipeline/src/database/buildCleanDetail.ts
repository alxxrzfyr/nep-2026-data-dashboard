import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DuckDbConnection } from './connect.js';
import { run, queryOne } from './execute.js';
import { PipelineConfig, PipelineError } from '../config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface CleanDetailResult {
  rowCount: number;
  amountClasses: {
    positiveRows: number;
    zeroRows: number;
    negativeRows: number;
  };
  nullChecks: Record<string, number>;
}

export async function buildCleanDetail(
  conn: DuckDbConnection,
  config: PipelineConfig,
): Promise<CleanDetailResult> {
  const sql = fs.readFileSync(path.resolve(__dirname, 'sql/createCleanDetail.sql'), 'utf-8');

  await run(conn, sql);

  // Verify row count
  const countResult = await queryOne<{ cnt: number }>(
    conn,
    `SELECT COUNT(*)::INTEGER AS cnt FROM clean_detail`,
  );
  const rowCount = countResult.cnt;

  if (rowCount !== config.expectedDetailRows) {
    throw new PipelineError('clean_detail', 'Detail row count mismatch', {
      expected: config.expectedDetailRows,
      received: rowCount,
    });
  }
  console.log(`  Clean detail rows: ${rowCount.toLocaleString()}`);

  // Verify amount classes
  const amountClassResult = await queryOne<{
    positive_rows: number;
    zero_rows: number;
    negative_rows: number;
  }>(
    conn,
    `
    SELECT
      COUNT(CASE WHEN amount_class = 'positive' THEN 1 END)::INTEGER AS positive_rows,
      COUNT(CASE WHEN amount_class = 'zero' THEN 1 END)::INTEGER AS zero_rows,
      COUNT(CASE WHEN amount_class = 'negative' THEN 1 END)::INTEGER AS negative_rows
    FROM clean_detail
  `,
  );
  const amountClasses = {
    positiveRows: amountClassResult.positive_rows,
    zeroRows: amountClassResult.zero_rows,
    negativeRows: amountClassResult.negative_rows,
  };
  console.log(
    `  Detail amount classes: ${amountClasses.positiveRows} positive, ${amountClasses.zeroRows} zero, ${amountClasses.negativeRows} negative`,
  );

  // Verify no nulls in required fields
  const nullCheckResult = await queryOne<Record<string, number>>(
    conn,
    `
    SELECT
      COUNT(CASE WHEN id IS NULL OR id = '' THEN 1 END)::INTEGER AS id_null,
      COUNT(CASE WHEN budget_type IS NULL THEN 1 END)::INTEGER AS budget_type_null,
      COUNT(CASE WHEN fiscal_year IS NULL THEN 1 END)::INTEGER AS fiscal_year_null,
      COUNT(CASE WHEN amount_raw IS NULL THEN 1 END)::INTEGER AS amount_raw_null,
      COUNT(CASE WHEN amount_php IS NULL THEN 1 END)::INTEGER AS amount_php_null,
      COUNT(CASE WHEN amount_class IS NULL THEN 1 END)::INTEGER AS amount_class_null,
      COUNT(CASE WHEN description IS NULL OR description = '' THEN 1 END)::INTEGER AS description_null,
      COUNT(CASE WHEN prexc_fpap_id IS NULL THEN 1 END)::INTEGER AS prexc_fpap_id_null,
      COUNT(CASE WHEN organization_attribution IS NULL THEN 1 END)::INTEGER AS org_attribution_null,
      COUNT(CASE WHEN region_attribution IS NULL THEN 1 END)::INTEGER AS region_attribution_null,
      COUNT(CASE WHEN funding_uacs_code IS NULL THEN 1 END)::INTEGER AS funding_null,
      COUNT(CASE WHEN funding_conversion_type IS NULL THEN 1 END)::INTEGER AS funding_type_null,
      COUNT(CASE WHEN object_uacs_code IS NULL THEN 1 END)::INTEGER AS object_null
    FROM clean_detail
  `,
  );

  const nullChecks: Record<string, number> = {};
  let hasNulls = false;
  for (const [key, value] of Object.entries(nullCheckResult)) {
    const count = Number(value);
    nullChecks[key] = count;
    if (count > 0) {
      hasNulls = true;
      console.log(`  WARNING: ${key} has ${count} null values`);
    }
  }

  if (hasNulls) {
    throw new PipelineError('clean_detail', 'Required output fields contain nulls', {
      nullChecks,
    });
  }

  // Verify description_was_missing (should be 0 for current dataset since the missing desc is on a summary row)
  const missingDescResult = await queryOne<{ cnt: number }>(
    conn,
    `SELECT COUNT(*)::INTEGER AS cnt FROM clean_detail WHERE description_was_missing = TRUE`,
  );
  console.log(`  Detail rows with missing description fallback: ${missingDescResult.cnt}`);

  // Verify leading zeros preserved in code fields
  const codeCheck = await queryOne<{
    min_org_len: number | bigint;
    min_funding_len: number | bigint;
    min_object_len: number | bigint;
  }>(
    conn,
    `
    SELECT
      MIN(LENGTH(org_uacs_code))::INTEGER AS min_org_len,
      MIN(LENGTH(funding_uacs_code))::INTEGER AS min_funding_len,
      MIN(LENGTH(object_uacs_code))::INTEGER AS min_object_len
    FROM clean_detail
  `,
  );
  console.log(
    `  Code field lengths: org=${Number(codeCheck.min_org_len)}, funding=${Number(codeCheck.min_funding_len)}, object=${Number(codeCheck.min_object_len)}`,
  );

  return { rowCount, amountClasses, nullChecks };
}
