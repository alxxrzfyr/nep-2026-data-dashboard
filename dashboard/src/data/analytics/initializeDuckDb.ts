import * as duckdb from '@duckdb/duckdb-wasm';
import type { DataQualityReport } from '../../types/qualityReport.js';
import type { DimensionLabels } from '../../types/dimensions.js';
import type { AnalyticsError } from '../../types/analytics.js';
import {
  validateQualityReportSchema,
  validateDimensionLabelsSchema,
  enforceCanonicalConstants,
  CANONICAL_DETAIL_ROWS,
  CANONICAL_PHP_TOTAL,
  REQUIRED_PARQUET_COLUMNS,
} from './validateLoadedDataset.js';

// Local bundle paths (served from same deployment, no CDN)
import duckdbWasm from '@duckdb/duckdb-wasm/dist/duckdb-mvp.wasm?url';
import duckdbWorker from '@duckdb/duckdb-wasm/dist/duckdb-browser-mvp.worker.js?url';
import duckdbEhWasm from '@duckdb/duckdb-wasm/dist/duckdb-eh.wasm?url';
import duckdbEhWorker from '@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url';

const PARQUET_URL = '/data/cleaned_dataset.parquet';
const QUALITY_REPORT_URL = '/data/data_quality_report.json';
const DIMENSION_LABELS_URL = '/data/dimension_labels.json';

export interface InitializedDuckDb {
  db: duckdb.AsyncDuckDB;
  conn: duckdb.AsyncDuckDBConnection;
  qualityReport: DataQualityReport;
  worker: Worker;
}

export async function fetchQualityReport(): Promise<DataQualityReport> {
  const response = await fetch(QUALITY_REPORT_URL);
  if (!response.ok) {
    throw createError('asset', `Failed to fetch quality report: ${response.status}`);
  }
  const raw: unknown = await response.json();
  const report = validateQualityReportSchema(raw);
  enforceCanonicalConstants(report);
  return report;
}

export async function fetchDimensionLabels(): Promise<DimensionLabels> {
  const response = await fetch(DIMENSION_LABELS_URL);
  if (!response.ok) {
    throw createError('asset', `Failed to fetch dimension labels: ${response.status}`);
  }
  const raw: unknown = await response.json();
  return validateDimensionLabelsSchema(raw);
}

export async function initializeDuckDb(
  qualityReport: DataQualityReport,
): Promise<InitializedDuckDb> {
  const BUNDLES: duckdb.DuckDBBundles = {
    mvp: {
      mainModule: duckdbWasm,
      mainWorker: duckdbWorker,
    },
    eh: {
      mainModule: duckdbEhWasm,
      mainWorker: duckdbEhWorker,
    },
  };

  const bundle = await duckdb.selectBundle(BUNDLES);

  const worker = new Worker(bundle.mainWorker!);
  const logger = new duckdb.ConsoleLogger();
  const db = new duckdb.AsyncDuckDB(logger, worker);
  let conn: duckdb.AsyncDuckDBConnection | null = null;

  try {
    await db.instantiate(bundle.mainModule);
    await db.open({});

    // Register the Parquet file
    await db.registerFileURL('budget.parquet', PARQUET_URL, duckdb.DuckDBDataProtocol.HTTP, false);

    conn = await db.connect();

    // Create a read-only view over the Parquet file
    await conn.query(`CREATE VIEW budget AS SELECT * FROM 'budget.parquet'`);

    // Validate Parquet column schema
    await validateParquetColumns(conn);

    // Validate row count and amount total against both report AND canonical constants
    const validationResult = await conn.query(`
      SELECT
        COUNT(*)::INTEGER AS row_count,
        SUM(amount_php)::BIGINT AS php_total
      FROM budget
    `);

    const row = validationResult.get(0);
    if (!row) {
      throw createError('integrity', 'Validation query returned no results');
    }

    const rowCount = Number(row.row_count);
    const phpTotal = BigInt(row.php_total);

    // Validate against quality report
    if (rowCount !== qualityReport.output.parquetRows) {
      throw createError(
        'integrity',
        `Row count mismatch with quality report: expected ${qualityReport.output.parquetRows}, got ${rowCount}`,
        { expected: String(qualityReport.output.parquetRows), received: String(rowCount) },
      );
    }

    // Validate against canonical constants independently
    if (rowCount !== CANONICAL_DETAIL_ROWS) {
      throw createError(
        'integrity',
        `Row count does not match canonical ${CANONICAL_DETAIL_ROWS}, got ${rowCount}`,
        { expected: String(CANONICAL_DETAIL_ROWS), received: String(rowCount) },
      );
    }

    if (phpTotal !== CANONICAL_PHP_TOTAL) {
      throw createError('integrity', `PHP total does not match canonical total`, {
        expected: CANONICAL_PHP_TOTAL.toString(),
        received: phpTotal.toString(),
      });
    }

    return { db, conn, qualityReport, worker };
  } catch (err) {
    // Clean up on failure: close connection, terminate DB and Worker
    if (conn) {
      await conn.close().catch(() => {});
    }
    await db.terminate().catch(() => {});
    worker.terminate();
    throw err;
  }
}

/**
 * Validate that the loaded Parquet file has all required columns
 * with expected types.
 */
async function validateParquetColumns(conn: duckdb.AsyncDuckDBConnection): Promise<void> {
  const result = await conn.query(`
    SELECT column_name, data_type
    FROM information_schema.columns
    WHERE table_name = 'budget'
  `);

  const columns = new Map<string, string>();
  for (let i = 0; i < result.numRows; i++) {
    const row = result.get(i)!;
    columns.set(String(row.column_name), String(row.data_type));
  }

  const missing: string[] = [];
  const typeMismatch: string[] = [];

  for (const [name, allowedTypes] of Object.entries(REQUIRED_PARQUET_COLUMNS)) {
    const actualType = columns.get(name);
    if (!actualType) {
      missing.push(name);
    } else if (!allowedTypes.includes(actualType)) {
      typeMismatch.push(`${name}: expected one of [${allowedTypes.join(', ')}], got ${actualType}`);
    }
  }

  if (missing.length > 0) {
    throw createError('integrity', `Missing required Parquet columns: ${missing.join(', ')}`, {
      missing,
    });
  }

  if (typeMismatch.length > 0) {
    throw createError('integrity', `Parquet column type mismatches: ${typeMismatch.join('; ')}`, {
      mismatches: typeMismatch,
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
