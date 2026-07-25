import type { AnalyticsError } from '../../types/analytics.js';
import type { DataQualityReport } from '../../types/qualityReport.js';
import type { DimensionLabels } from '../../types/dimensions.js';

export const CANONICAL_DETAIL_ROWS = 568598;
export const CANONICAL_PHP_TOTAL = 6793162000000n;

export const REQUIRED_PARQUET_COLUMNS: Record<string, string[]> = {
  id: ['VARCHAR'],
  source_batch: ['UTINYINT', 'TINYINT', 'SMALLINT', 'INTEGER'],
  budget_type: ['VARCHAR'],
  fiscal_year: ['SMALLINT', 'INTEGER'],
  amount_raw: ['BIGINT'],
  amount_php: ['BIGINT'],
  amount_class: ['VARCHAR'],
  description: ['VARCHAR'],
  description_was_missing: ['BOOLEAN'],
  prexc_fpap_id: ['VARCHAR'],
  org_uacs_code: ['VARCHAR'],
  organization_attribution: ['VARCHAR'],
  region_code: ['VARCHAR'],
  region_attribution: ['VARCHAR'],
  funding_uacs_code: ['VARCHAR'],
  funding_conversion_type: ['VARCHAR'],
  object_uacs_code: ['VARCHAR'],
};

/**
 * Validate the quality report JSON structure at runtime.
 */
export function validateQualityReportSchema(data: unknown): DataQualityReport {
  if (typeof data !== 'object' || data === null) {
    throw createError('asset', 'Quality report is not an object');
  }
  const obj = data as Record<string, unknown>;

  if (obj.schemaVersion !== 1) {
    throw createError('asset', `Quality report schema version must be 1, got ${obj.schemaVersion}`);
  }
  if (typeof obj.generatedAt !== 'string') {
    throw createError('asset', 'Quality report missing generatedAt');
  }

  // Validate source section
  const source = obj.source as Record<string, unknown> | undefined;
  if (!source || typeof source.sourceRows !== 'number') {
    throw createError('asset', 'Quality report missing source.sourceRows');
  }

  // Validate classification
  const classification = obj.classification as Record<string, unknown> | undefined;
  if (!classification || typeof classification.detailRows !== 'number') {
    throw createError('asset', 'Quality report missing classification.detailRows');
  }

  // Validate amounts
  const amounts = obj.amounts as Record<string, unknown> | undefined;
  if (!amounts) throw createError('asset', 'Quality report missing amounts section');
  if (typeof amounts.detailPhpTotal !== 'string') {
    throw createError('asset', 'Quality report missing amounts.detailPhpTotal');
  }
  if (typeof amounts.scaleToPhp !== 'number') {
    throw createError('asset', 'Quality report missing amounts.scaleToPhp');
  }

  // Validate output
  const output = obj.output as Record<string, unknown> | undefined;
  if (!output || typeof output.parquetRows !== 'number') {
    throw createError('asset', 'Quality report missing output.parquetRows');
  }

  return data as DataQualityReport;
}

/**
 * Validate the dimension labels JSON structure at runtime.
 */
export function validateDimensionLabelsSchema(data: unknown): DimensionLabels {
  if (typeof data !== 'object' || data === null) {
    throw createError('asset', 'Dimension labels is not an object');
  }
  const obj = data as Record<string, unknown>;

  if (obj.schemaVersion !== 1) {
    throw createError(
      'asset',
      `Dimension labels schema version must be 1, got ${obj.schemaVersion}`,
    );
  }

  for (const key of ['regions', 'organizations', 'fundingSources', 'objectCodes']) {
    if (typeof obj[key] !== 'object' || obj[key] === null) {
      throw createError('asset', `Dimension labels missing ${key} map`);
    }
  }

  return data as DimensionLabels;
}

/**
 * Enforce canonical constants independently of the quality report.
 * These assertions catch a corrupted or mismatched quality report.
 */
export function enforceCanonicalConstants(report: DataQualityReport): void {
  if (report.output.parquetRows !== CANONICAL_DETAIL_ROWS) {
    throw createError(
      'integrity',
      `Parquet rows in report (${report.output.parquetRows}) do not match canonical ${CANONICAL_DETAIL_ROWS}`,
    );
  }

  const reportedTotal = BigInt(report.amounts.detailPhpTotal);
  if (reportedTotal !== CANONICAL_PHP_TOTAL) {
    throw createError('integrity', `PHP total in report does not match canonical total`, {
      expected: CANONICAL_PHP_TOTAL.toString(),
      received: reportedTotal.toString(),
    });
  }
}

function createError(
  type: AnalyticsError['type'],
  message: string,
  details?: Record<string, unknown>,
): AnalyticsError {
  return { type, message, details };
}
