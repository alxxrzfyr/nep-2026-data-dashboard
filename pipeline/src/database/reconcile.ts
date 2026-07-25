import { DuckDbConnection } from './connect.js';
import { queryOne } from './execute.js';
import { PipelineConfig, PipelineError } from '../config.js';

export interface ReconciliationResult {
  summaryRawTotal: bigint;
  detailRawTotal: bigint;
  detailPhpTotal: bigint;
  organizationCoveragePct: number;
  regionCoveragePct: number;
  orgAttributedAmount: bigint;
  regionAttributedAmount: bigint;
}

export async function reconcileTotals(
  conn: DuckDbConnection,
  config: PipelineConfig,
): Promise<ReconciliationResult> {
  // Summary raw total
  const summaryResult = await queryOne<{ summary_raw_total: bigint }>(
    conn,
    `
    SELECT SUM(amount)::BIGINT AS summary_raw_total
    FROM staging WHERE row_class = 'summary'
  `,
  );
  const summaryRawTotal = summaryResult.summary_raw_total;

  // Detail raw total from staging
  const detailRawResult = await queryOne<{ detail_raw_total: bigint }>(
    conn,
    `
    SELECT SUM(amount)::BIGINT AS detail_raw_total
    FROM staging WHERE row_class = 'detail'
  `,
  );
  const detailRawTotal = detailRawResult.detail_raw_total;

  // Detail PHP total from clean_detail
  const detailPhpResult = await queryOne<{ detail_php_total: bigint }>(
    conn,
    `
    SELECT SUM(amount_php)::BIGINT AS detail_php_total
    FROM clean_detail
  `,
  );
  const detailPhpTotal = detailPhpResult.detail_php_total;

  // Validate summary raw total
  if (summaryRawTotal !== config.expectedCanonicalRawTotal) {
    throw new PipelineError('reconciliation', 'Summary raw total mismatch', {
      expected: config.expectedCanonicalRawTotal.toString(),
      received: summaryRawTotal.toString(),
    });
  }

  // Validate detail raw total
  if (detailRawTotal !== config.expectedCanonicalRawTotal) {
    throw new PipelineError('reconciliation', 'Detail raw total mismatch', {
      expected: config.expectedCanonicalRawTotal.toString(),
      received: detailRawTotal.toString(),
    });
  }

  // Validate summary equals detail
  if (summaryRawTotal !== detailRawTotal) {
    throw new PipelineError('reconciliation', 'Summary and detail raw totals do not match', {
      summaryRawTotal: summaryRawTotal.toString(),
      detailRawTotal: detailRawTotal.toString(),
    });
  }

  // Validate PHP total
  if (detailPhpTotal !== config.expectedCanonicalPhpTotal) {
    throw new PipelineError('reconciliation', 'Detail PHP total mismatch', {
      expected: config.expectedCanonicalPhpTotal.toString(),
      received: detailPhpTotal.toString(),
    });
  }

  console.log(`  Summary raw total: ${summaryRawTotal.toLocaleString()}`);
  console.log(`  Detail raw total:  ${detailRawTotal.toLocaleString()}`);
  console.log(`  Detail PHP total:  ${detailPhpTotal.toLocaleString()}`);
  console.log('  Summary/detail reconciliation: PASS');

  // Organization attribution coverage
  const orgResult = await queryOne<{ org_attributed_amount: bigint; total_amount: bigint }>(
    conn,
    `
    SELECT
      SUM(CASE WHEN organization_attribution = 'attributed' THEN amount_php ELSE 0 END)::BIGINT AS org_attributed_amount,
      SUM(amount_php)::BIGINT AS total_amount
    FROM clean_detail
  `,
  );
  const orgAttributedAmount = orgResult.org_attributed_amount;
  const organizationCoveragePct =
    Math.round(Number((orgAttributedAmount * 1000000n) / orgResult.total_amount)) / 10000;

  // Region attribution coverage
  const regionResult = await queryOne<{ region_attributed_amount: bigint; total_amount: bigint }>(
    conn,
    `
    SELECT
      SUM(CASE WHEN region_attribution = 'attributed' THEN amount_php ELSE 0 END)::BIGINT AS region_attributed_amount,
      SUM(amount_php)::BIGINT AS total_amount
    FROM clean_detail
  `,
  );
  const regionAttributedAmount = regionResult.region_attributed_amount;
  const regionCoveragePct =
    Math.round(Number((regionAttributedAmount * 1000000n) / regionResult.total_amount)) / 10000;

  console.log(`  Organization coverage: ${organizationCoveragePct}%`);
  console.log(`  Region coverage: ${regionCoveragePct}%`);

  // Validate coverage percentages (compare rounded to 2 decimal places as PRD states)
  const orgRounded = Math.round(organizationCoveragePct * 100) / 100;
  const regionRounded = Math.round(regionCoveragePct * 100) / 100;
  if (Math.abs(orgRounded - config.expectedOrganizationCoveragePct) > 0.01) {
    throw new PipelineError('reconciliation', 'Organization coverage mismatch', {
      expected: config.expectedOrganizationCoveragePct,
      received: orgRounded,
    });
  }
  if (Math.abs(regionRounded - config.expectedRegionCoveragePct) > 0.01) {
    throw new PipelineError('reconciliation', 'Region coverage mismatch', {
      expected: config.expectedRegionCoveragePct,
      received: regionRounded,
    });
  }

  return {
    summaryRawTotal,
    detailRawTotal,
    detailPhpTotal,
    organizationCoveragePct,
    regionCoveragePct,
    orgAttributedAmount,
    regionAttributedAmount,
  };
}
