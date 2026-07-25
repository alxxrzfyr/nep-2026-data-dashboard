import { DuckDbConnection } from '../database/connect.js';
import { queryOne } from '../database/execute.js';
import { PipelineConfig, PipelineError } from '../config.js';

export interface ReadBackResult {
  rowCount: number;
  phpTotal: bigint;
}

export async function validateParquetReadBack(
  conn: DuckDbConnection,
  parquetPath: string,
  config: PipelineConfig,
): Promise<ReadBackResult> {
  const safePath = parquetPath.replace(/\\/g, '/');

  // Read back the Parquet file and verify row count and PHP total
  const result = await queryOne<{ row_count: number; php_total: bigint }>(
    conn,
    `
    SELECT
      COUNT(*)::INTEGER AS row_count,
      SUM(amount_php)::BIGINT AS php_total
    FROM read_parquet('${safePath}')
  `,
  );

  const rowCount = result.row_count;
  const phpTotal = result.php_total;

  if (rowCount !== config.expectedDetailRows) {
    throw new PipelineError('validation', 'Parquet read-back row count mismatch', {
      expected: config.expectedDetailRows,
      received: rowCount,
    });
  }

  if (phpTotal !== config.expectedCanonicalPhpTotal) {
    throw new PipelineError('validation', 'Parquet read-back PHP total mismatch', {
      expected: config.expectedCanonicalPhpTotal.toString(),
      received: phpTotal.toString(),
    });
  }

  console.log(
    `  Parquet read-back: ${rowCount.toLocaleString()} rows, PHP ${phpTotal.toLocaleString()}`,
  );
  console.log('  Read-back validation: PASS');

  return { rowCount, phpTotal };
}
