export interface DataQualityReport {
  schemaVersion: number;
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
    scaleToPhp: number;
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
