import { DuckDbConnection } from '../database/connect.js';
import { query, queryOne } from '../database/execute.js';
import { PipelineConfig, PipelineError } from '../config.js';

export interface AuditResult {
  duplicateIds: number;
  sourceAmountClasses: {
    positiveRows: number;
    zeroRows: number;
    negativeRows: number;
  };
  missingByField: Record<string, number>;
  classification: {
    summaryRows: number;
    detailRows: number;
    invalidRows: number;
  };
  fieldPresenceMasks: Array<{ mask: string; rows: number }>;
  missingDescriptionIds: string[];
}

export async function auditSource(
  conn: DuckDbConnection,
  _config: PipelineConfig,
): Promise<AuditResult> {
  // Check duplicate IDs
  const dupResult = await queryOne<{ duplicate_count: number | bigint }>(
    conn,
    `SELECT (COUNT(*) - COUNT(DISTINCT id))::INTEGER AS duplicate_count FROM staging`,
  );
  const duplicateIds = Number(dupResult.duplicate_count);
  if (duplicateIds > 0) {
    const sampleDups = await query<{ id: string }>(
      conn,
      `
      SELECT id FROM staging GROUP BY id HAVING COUNT(*) > 1 LIMIT 5
    `,
    );
    throw new PipelineError('audit', `Found ${duplicateIds} duplicate IDs`, {
      sampleIds: sampleDups.map((r) => r.id),
    });
  }

  // Check null/empty IDs
  const nullIdResult = await queryOne<{ cnt: number }>(
    conn,
    `SELECT COUNT(*)::INTEGER AS cnt FROM staging WHERE id IS NULL OR TRIM(id) = ''`,
  );
  if (nullIdResult.cnt > 0) {
    throw new PipelineError('audit', `Found ${nullIdResult.cnt} null or empty IDs`);
  }

  // Check null amounts
  const nullAmountResult = await queryOne<{ cnt: number }>(
    conn,
    `SELECT COUNT(*)::INTEGER AS cnt FROM staging WHERE amount IS NULL`,
  );
  if (nullAmountResult.cnt > 0) {
    throw new PipelineError('audit', `Found ${nullAmountResult.cnt} null amounts`);
  }

  // Source amount classes
  const amountClasses = await queryOne<{
    positive_rows: number;
    zero_rows: number;
    negative_rows: number;
  }>(
    conn,
    `
    SELECT
      COUNT(CASE WHEN amount > 0 THEN 1 END)::INTEGER AS positive_rows,
      COUNT(CASE WHEN amount = 0 THEN 1 END)::INTEGER AS zero_rows,
      COUNT(CASE WHEN amount < 0 THEN 1 END)::INTEGER AS negative_rows
    FROM staging
  `,
  );
  const sourceAmountClasses = {
    positiveRows: amountClasses.positive_rows,
    zeroRows: amountClasses.zero_rows,
    negativeRows: amountClasses.negative_rows,
  };
  console.log(
    `  Amount classes: ${sourceAmountClasses.positiveRows} positive, ${sourceAmountClasses.zeroRows} zero, ${sourceAmountClasses.negativeRows} negative`,
  );

  // Missingness by field
  const missingnessResult = await queryOne<Record<string, number>>(
    conn,
    `
    SELECT
      COUNT(CASE WHEN id IS NULL THEN 1 END)::INTEGER AS id_missing,
      COUNT(CASE WHEN budget_type IS NULL THEN 1 END)::INTEGER AS budget_type_missing,
      COUNT(CASE WHEN fiscal_year IS NULL THEN 1 END)::INTEGER AS fiscal_year_missing,
      COUNT(CASE WHEN amount IS NULL THEN 1 END)::INTEGER AS amount_missing,
      COUNT(CASE WHEN description IS NULL OR TRIM(description) = '' THEN 1 END)::INTEGER AS description_missing,
      COUNT(CASE WHEN prexc_fpap_id IS NULL THEN 1 END)::INTEGER AS prexc_fpap_id_missing,
      COUNT(CASE WHEN org_uacs_code IS NULL THEN 1 END)::INTEGER AS org_uacs_code_missing,
      COUNT(CASE WHEN region_code IS NULL THEN 1 END)::INTEGER AS region_code_missing,
      COUNT(CASE WHEN funding_uacs_code IS NULL THEN 1 END)::INTEGER AS funding_uacs_code_missing,
      COUNT(CASE WHEN funding_conversion_type IS NULL THEN 1 END)::INTEGER AS funding_conversion_type_missing,
      COUNT(CASE WHEN object_uacs_code IS NULL THEN 1 END)::INTEGER AS object_uacs_code_missing
    FROM staging
  `,
  );
  const missingByField: Record<string, number> = {};
  for (const [key, value] of Object.entries(missingnessResult)) {
    const fieldName = key.replace('_missing', '');
    missingByField[fieldName] = Number(value);
  }
  console.log('  Missingness by field:');
  for (const [field, count] of Object.entries(missingByField)) {
    if (count > 0) console.log(`    ${field}: ${count}`);
  }

  // Identify missing-description rows
  const missingDescRows = await query<{ id: string; row_class: string }>(
    conn,
    `
    SELECT id, CASE
      WHEN org_uacs_code IS NULL AND region_code IS NULL
        AND funding_uacs_code IS NULL AND object_uacs_code IS NULL
      THEN 'summary'
      WHEN funding_uacs_code IS NOT NULL AND object_uacs_code IS NOT NULL
      THEN 'detail'
      ELSE 'invalid'
    END AS row_class
    FROM staging
    WHERE description IS NULL OR TRIM(description) = ''
    LIMIT 10
  `,
  );
  const missingDescriptionIds = missingDescRows.map((r) => r.id);
  if (missingDescRows.length > 0) {
    const classes = missingDescRows.map((r) => r.row_class);
    console.log(
      `  Missing descriptions: ${missingDescRows.length} row(s), classes: ${[...new Set(classes)].join(', ')}`,
    );
  }

  return {
    duplicateIds,
    sourceAmountClasses,
    missingByField,
    classification: { summaryRows: 0, detailRows: 0, invalidRows: 0 },
    fieldPresenceMasks: [],
    missingDescriptionIds,
  };
}

export async function classifyRows(
  conn: DuckDbConnection,
  config: PipelineConfig,
): Promise<
  AuditResult['classification'] & { fieldPresenceMasks: AuditResult['fieldPresenceMasks'] }
> {
  // Add classification column and update
  await query(conn, `ALTER TABLE staging ADD COLUMN IF NOT EXISTS row_class VARCHAR`);
  await query(
    conn,
    `
    UPDATE staging SET row_class = CASE
      WHEN org_uacs_code IS NULL
        AND region_code IS NULL
        AND funding_uacs_code IS NULL
        AND object_uacs_code IS NULL
      THEN 'summary'
      WHEN funding_uacs_code IS NOT NULL
        AND object_uacs_code IS NOT NULL
      THEN 'detail'
      ELSE 'invalid'
    END
  `,
  );

  // Get classification counts
  const classResults = await query<{ row_class: string; row_count: number }>(
    conn,
    `
    SELECT row_class, COUNT(*)::INTEGER AS row_count
    FROM staging
    GROUP BY row_class
    ORDER BY row_class
  `,
  );

  let summaryRows = 0;
  let detailRows = 0;
  let invalidRows = 0;
  for (const r of classResults) {
    if (r.row_class === 'summary') summaryRows = r.row_count;
    else if (r.row_class === 'detail') detailRows = r.row_count;
    else invalidRows += r.row_count;
  }

  console.log(
    `  Classification: ${summaryRows} summary, ${detailRows} detail, ${invalidRows} invalid`,
  );

  // Validate counts against expected
  if (summaryRows !== config.expectedSummaryRows) {
    throw new PipelineError('classification', 'Summary row count mismatch', {
      expected: config.expectedSummaryRows,
      received: summaryRows,
    });
  }
  if (detailRows !== config.expectedDetailRows) {
    throw new PipelineError('classification', 'Detail row count mismatch', {
      expected: config.expectedDetailRows,
      received: detailRows,
    });
  }
  if (invalidRows > 0) {
    const invalidSample = await query<{
      id: string;
      org: string | null;
      region: string | null;
      funding: string | null;
      obj: string | null;
    }>(
      conn,
      `
      SELECT id,
        org_uacs_code AS org,
        region_code AS region,
        funding_uacs_code AS funding,
        object_uacs_code AS obj
      FROM staging WHERE row_class = 'invalid' LIMIT 5
    `,
    );
    throw new PipelineError(
      'classification',
      `Found ${invalidRows} rows with unrecognized field-presence patterns`,
      {
        sampleRows: invalidSample,
      },
    );
  }

  // Report field-presence masks for detail rows
  const masks = await query<{ mask: string; rows: number }>(
    conn,
    `
    SELECT
      CONCAT(
        CASE WHEN org_uacs_code IS NOT NULL THEN '1' ELSE '0' END,
        CASE WHEN region_code IS NOT NULL THEN '1' ELSE '0' END,
        CASE WHEN funding_uacs_code IS NOT NULL THEN '1' ELSE '0' END,
        CASE WHEN object_uacs_code IS NOT NULL THEN '1' ELSE '0' END
      ) AS mask,
      COUNT(*)::INTEGER AS rows
    FROM staging
    GROUP BY mask
    ORDER BY rows DESC
  `,
  );
  console.log('  Field-presence masks:');
  for (const m of masks) {
    console.log(`    ${m.mask}: ${m.rows.toLocaleString()} rows`);
  }

  return { summaryRows, detailRows, invalidRows, fieldPresenceMasks: masks };
}
