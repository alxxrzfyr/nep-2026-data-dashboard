import { describe, it, expect } from 'vitest';
import {
  validateQualityReportSchema,
  validateDimensionLabelsSchema,
  enforceCanonicalConstants,
  CANONICAL_DETAIL_ROWS,
  CANONICAL_PHP_TOTAL,
} from './validateLoadedDataset.js';

describe('validateQualityReportSchema', () => {
  const validReport = {
    schemaVersion: 1,
    generatedAt: '2026-07-25T00:00:00.000Z',
    source: { archiveName: 'test.zip', sourceRows: 771594, batches: [] },
    classification: { summaryRows: 202996, detailRows: 568598, invalidRows: 0 },
    amounts: {
      scaleToPhp: 1000,
      summaryRawTotal: '6793162000',
      detailRawTotal: '6793162000',
      detailPhpTotal: '6793162000000',
      sourceAmountClasses: { positiveRows: 506748, zeroRows: 264843, negativeRows: 3 },
      detailAmountClasses: { positiveRows: 506747, zeroRows: 61848, negativeRows: 3 },
    },
    quality: {
      duplicateIds: 0,
      missingByField: {},
      organizationCoverageAmountPct: 59.8,
      regionCoverageAmountPct: 77.32,
    },
    output: {
      parquetRows: 568598,
      parquetBytes: 6000000,
      parquetSha256: 'abc123',
    },
    timingMs: {},
  };

  it('accepts a valid quality report', () => {
    const result = validateQualityReportSchema(validReport);
    expect(result.schemaVersion).toBe(1);
  });

  it('rejects null', () => {
    expect(() => validateQualityReportSchema(null)).toThrow();
  });

  it('rejects wrong schema version', () => {
    expect(() => validateQualityReportSchema({ ...validReport, schemaVersion: 2 })).toThrow(
      'schema version',
    );
  });

  it('rejects missing output.parquetRows', () => {
    const bad = { ...validReport, output: { ...validReport.output, parquetRows: undefined } };
    expect(() => validateQualityReportSchema(bad)).toThrow();
  });
});

describe('validateDimensionLabelsSchema', () => {
  it('accepts valid labels', () => {
    const valid = {
      schemaVersion: 1,
      regions: { '01': 'Region I' },
      organizations: {},
      fundingSources: {},
      objectCodes: {},
      provenance: [],
    };
    const result = validateDimensionLabelsSchema(valid);
    expect(result.schemaVersion).toBe(1);
  });

  it('rejects missing dimension maps', () => {
    expect(() => validateDimensionLabelsSchema({ schemaVersion: 1, regions: {} })).toThrow();
  });
});

describe('enforceCanonicalConstants', () => {
  it('passes with correct values', () => {
    const report = {
      output: { parquetRows: CANONICAL_DETAIL_ROWS, parquetBytes: 0, parquetSha256: '' },
      amounts: { detailPhpTotal: CANONICAL_PHP_TOTAL.toString() },
    };
    expect(() => enforceCanonicalConstants(report as never)).not.toThrow();
  });

  it('fails on wrong row count', () => {
    const report = {
      output: { parquetRows: 100, parquetBytes: 0, parquetSha256: '' },
      amounts: { detailPhpTotal: CANONICAL_PHP_TOTAL.toString() },
    };
    expect(() => enforceCanonicalConstants(report as never)).toThrow('canonical');
  });

  it('fails on wrong PHP total', () => {
    const report = {
      output: { parquetRows: CANONICAL_DETAIL_ROWS, parquetBytes: 0, parquetSha256: '' },
      amounts: { detailPhpTotal: '999' },
    };
    expect(() => enforceCanonicalConstants(report as never)).toThrow('canonical');
  });
});
