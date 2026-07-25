import fs from 'node:fs';
import path from 'node:path';
import { openDatabase, getConnection, closeDatabase } from './database/connect.js';
import { validateParquetReadBack } from './output/validateArtifacts.js';
import { buildConfig, PipelineError } from './config.js';

async function main(): Promise<void> {
  console.log('NEP 2026 Artifact Validation');
  console.log('============================');

  const config = buildConfig({});
  const dataDir = config.finalOutputDirectory;

  // Check all artifacts exist
  const parquetPath = path.join(dataDir, 'cleaned_dataset.parquet');
  const reportPath = path.join(dataDir, 'data_quality_report.json');
  const labelsPath = path.join(dataDir, 'dimension_labels.json');

  const missing: string[] = [];
  if (!fs.existsSync(parquetPath)) missing.push('cleaned_dataset.parquet');
  if (!fs.existsSync(reportPath)) missing.push('data_quality_report.json');
  if (!fs.existsSync(labelsPath)) missing.push('dimension_labels.json');

  if (missing.length > 0) {
    throw new PipelineError(
      'validation',
      `Missing artifacts: ${missing.join(', ')}. Run the pipeline first.`,
    );
  }

  // Validate quality report structure
  const reportRaw = fs.readFileSync(reportPath, 'utf-8');
  const report = JSON.parse(reportRaw) as {
    schemaVersion: number;
    output: { parquetRows: number; parquetSha256: string };
    amounts: { detailPhpTotal: string };
  };

  if (report.schemaVersion !== 1) {
    throw new PipelineError(
      'validation',
      `Unexpected quality report schema version: ${report.schemaVersion}`,
    );
  }
  console.log('  Quality report schema version: 1');
  console.log(`  Reported parquet rows: ${report.output.parquetRows}`);
  console.log(`  Reported PHP total: ${report.amounts.detailPhpTotal}`);

  // Validate dimension labels structure
  const labelsRaw = fs.readFileSync(labelsPath, 'utf-8');
  const labels = JSON.parse(labelsRaw) as {
    schemaVersion: number;
    regions: Record<string, string>;
    organizations: Record<string, string>;
    fundingSources: Record<string, string>;
    objectCodes: Record<string, string>;
  };

  if (labels.schemaVersion !== 1) {
    throw new PipelineError(
      'validation',
      `Unexpected dimension labels schema version: ${labels.schemaVersion}`,
    );
  }
  console.log(
    `  Dimension labels: ${Object.keys(labels.regions).length} regions, ${Object.keys(labels.organizations).length} orgs, ${Object.keys(labels.fundingSources).length} funding, ${Object.keys(labels.objectCodes).length} objects`,
  );

  // Read-back Parquet file with DuckDB
  console.log('\nValidating Parquet read-back...');
  const db = await openDatabase();
  const conn = await getConnection(db);

  const readBack = await validateParquetReadBack(conn, parquetPath, config);

  // Cross-validate with quality report
  if (readBack.rowCount !== report.output.parquetRows) {
    throw new PipelineError('validation', 'Read-back row count does not match quality report', {
      readBack: readBack.rowCount,
      report: report.output.parquetRows,
    });
  }

  const reportedPhpTotal = BigInt(report.amounts.detailPhpTotal);
  if (readBack.phpTotal !== reportedPhpTotal) {
    throw new PipelineError('validation', 'Read-back PHP total does not match quality report', {
      readBack: readBack.phpTotal.toString(),
      report: report.amounts.detailPhpTotal,
    });
  }

  await closeDatabase(db);

  console.log('\n============================');
  console.log('All artifact validations PASSED');
  console.log(`  Rows: ${readBack.rowCount.toLocaleString()}`);
  console.log(`  PHP Total: ${readBack.phpTotal.toLocaleString()}`);
}

main().catch((error: unknown) => {
  if (error instanceof PipelineError) {
    console.error(`\nValidation failed: ${error.message}`);
    if (error.details) {
      for (const [key, value] of Object.entries(error.details)) {
        console.error(`  ${key}: ${JSON.stringify(value)}`);
      }
    }
  } else if (error instanceof Error) {
    console.error(`\nUnexpected error: ${error.message}`);
  } else {
    console.error('\nUnexpected error:', error);
  }
  process.exit(1);
});
