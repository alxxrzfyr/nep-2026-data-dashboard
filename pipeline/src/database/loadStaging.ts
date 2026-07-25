import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DuckDbConnection } from './connect.js';
import { run, query, queryOne } from './execute.js';
import { PipelineConfig, PipelineError } from '../config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface StagingResult {
  totalRows: number;
  batchCounts: Array<{ batch: number; rows: number }>;
}

export async function loadStaging(
  conn: DuckDbConnection,
  config: PipelineConfig,
): Promise<StagingResult> {
  const sqlTemplate = fs.readFileSync(path.resolve(__dirname, 'sql/createStaging.sql'), 'utf-8');

  // Replace the working directory placeholder with the actual path
  // Use forward slashes for DuckDB compatibility
  const workingDir = config.workingDirectory.replace(/\\/g, '/');
  const sql = sqlTemplate.replace('WORKING_DIR', workingDir);

  await run(conn, sql);

  // Verify total row count
  const countResult = await queryOne<{ cnt: number }>(
    conn,
    'SELECT COUNT(*)::INTEGER AS cnt FROM staging',
  );
  const totalRows = countResult.cnt;

  if (totalRows !== config.expectedSourceRows) {
    throw new PipelineError('staging', `Source row count mismatch`, {
      expected: config.expectedSourceRows,
      received: totalRows,
    });
  }

  // Get per-batch counts by extracting batch number from filename
  const batchRows = await query<{ batch: number; rows: number }>(
    conn,
    `
    SELECT
      CAST(regexp_extract(source_file, 'batch_(\\d+)', 1) AS INTEGER) AS batch,
      COUNT(*)::INTEGER AS rows
    FROM staging
    GROUP BY batch
    ORDER BY batch
  `,
  );

  const batchCounts = batchRows.map((r) => ({ batch: r.batch, rows: r.rows }));

  console.log(`  Staged ${totalRows} rows across ${batchCounts.length} batches`);
  for (const b of batchCounts) {
    console.log(`    Batch ${String(b.batch).padStart(4, '0')}: ${b.rows.toLocaleString()} rows`);
  }

  return { totalRows, batchCounts };
}
