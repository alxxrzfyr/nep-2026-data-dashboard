import { AuditResult } from './assertions.js';
import { ReconciliationResult } from '../database/reconcile.js';
import { StagingResult } from '../database/loadStaging.js';
import { CleanDetailResult } from '../database/buildCleanDetail.js';
import { StageTimings } from '../timing.js';

export interface DataQualityReport {
  schemaVersion: 1;
  generatedAt: string;
  source: {
    archiveName: string;
    sourceRows: number;
    batches: Array<{ name: string; rows: number }>;
  };
  classification: {
    summaryRows: number;
    detailRows: number;
    invalidRows: number;
  };
  amounts: {
    scaleToPhp: 1000;
    summaryRawTotal: string;
    detailRawTotal: string;
    detailPhpTotal: string;
    sourceAmountClasses: {
      positiveRows: number;
      zeroRows: number;
      negativeRows: number;
    };
    detailAmountClasses: {
      positiveRows: number;
      zeroRows: number;
      negativeRows: number;
    };
  };
  quality: {
    duplicateIds: number;
    missingByField: Record<string, number>;
    organizationCoverageAmountPct: number;
    regionCoverageAmountPct: number;
  };
  output: {
    parquetRows: number;
    parquetBytes: number;
    parquetSha256: string;
  };
  timingMs: Record<string, number>;
}

export function buildQualityReport(params: {
  archiveName: string;
  staging: StagingResult;
  audit: AuditResult;
  classification: { summaryRows: number; detailRows: number; invalidRows: number };
  cleanDetail: CleanDetailResult;
  reconciliation: ReconciliationResult;
  parquetRows: number;
  parquetBytes: number;
  parquetSha256: string;
  timings: StageTimings;
}): DataQualityReport {
  const {
    archiveName,
    staging,
    audit,
    classification,
    cleanDetail,
    reconciliation,
    parquetRows,
    parquetBytes,
    parquetSha256,
    timings,
  } = params;

  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    source: {
      archiveName,
      sourceRows: staging.totalRows,
      batches: staging.batchCounts.map((b) => ({
        name: `nep_2026_batch_${String(b.batch).padStart(4, '0')}.json`,
        rows: b.rows,
      })),
    },
    classification: {
      summaryRows: classification.summaryRows,
      detailRows: classification.detailRows,
      invalidRows: classification.invalidRows,
    },
    amounts: {
      scaleToPhp: 1000,
      summaryRawTotal: reconciliation.summaryRawTotal.toString(),
      detailRawTotal: reconciliation.detailRawTotal.toString(),
      detailPhpTotal: reconciliation.detailPhpTotal.toString(),
      sourceAmountClasses: audit.sourceAmountClasses,
      detailAmountClasses: cleanDetail.amountClasses,
    },
    quality: {
      duplicateIds: audit.duplicateIds,
      missingByField: audit.missingByField,
      organizationCoverageAmountPct: reconciliation.organizationCoveragePct,
      regionCoverageAmountPct: reconciliation.regionCoveragePct,
    },
    output: {
      parquetRows,
      parquetBytes,
      parquetSha256,
    },
    timingMs: timings,
  };
}
