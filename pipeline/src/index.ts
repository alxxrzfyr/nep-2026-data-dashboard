import path from 'node:path';
import { rm } from 'node:fs/promises';
import { buildConfig, PipelineError } from './config.js';
import { startStage, getTimings } from './timing.js';
import { extractArchive, cleanWorkingDirectory } from './archive/extractArchive.js';
import { openDatabase, getConnection, closeDatabase } from './database/connect.js';
import { loadStaging } from './database/loadStaging.js';
import { auditSource, classifyRows } from './quality/assertions.js';
import { buildCleanDetail } from './database/buildCleanDetail.js';
import { reconcileTotals } from './database/reconcile.js';
import { buildDimensionLabels } from './references/buildDimensionLabels.js';
import { buildQualityReport } from './quality/buildQualityReport.js';
import {
  exportParquet,
  computeFileHash,
  getFileSize,
  writeQualityReport,
  writeDimensionLabels,
  publishAtomically,
} from './output/publishArtifacts.js';
import { validateParquetReadBack } from './output/validateArtifacts.js';

function parseArgs(argv: string[]): { archivePath?: string; outputDirectory?: string } {
  const result: { archivePath?: string; outputDirectory?: string } = {};
  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--archive' && argv[i + 1]) {
      result.archivePath = argv[++i];
    } else if (arg === '--output' && argv[i + 1]) {
      result.outputDirectory = argv[++i];
    }
  }
  return result;
}

async function main(): Promise<void> {
  console.log('NEP 2026 Budget Intelligence Pipeline');
  console.log('======================================');

  const args = parseArgs(process.argv);
  const config = buildConfig(args);

  console.log(`Archive: ${config.archivePath}`);
  console.log(`Output:  ${config.finalOutputDirectory}`);
  console.log('');

  // Stage 1: Extract archive
  console.log('[1/8] Extracting archive...');
  const endExtract = startStage('extract');
  await extractArchive(config.archivePath, config.workingDirectory);
  endExtract();

  // Stage 2: Load into DuckDB staging
  console.log('[2/8] Loading into DuckDB staging...');
  const endStaging = startStage('staging');
  const db = await openDatabase();
  const conn = await getConnection(db);
  const stagingResult = await loadStaging(conn, config);
  endStaging();

  // Stage 3: Audit source
  console.log('[3/8] Auditing source data...');
  const endAudit = startStage('audit');
  const auditResult = await auditSource(conn, config);
  const classificationResult = await classifyRows(conn, config);
  auditResult.classification = classificationResult;
  auditResult.fieldPresenceMasks = classificationResult.fieldPresenceMasks;
  endAudit();

  // Stage 4: Build clean detail
  console.log('[4/8] Building canonical detail relation...');
  const endClean = startStage('clean_detail');
  const cleanDetailResult = await buildCleanDetail(conn, config);
  endClean();

  // Stage 5: Reconcile
  console.log('[5/8] Reconciling totals...');
  const endReconcile = startStage('reconciliation');
  const reconciliationResult = await reconcileTotals(conn, config);
  endReconcile();

  // Stage 6: Dimension labels
  console.log('[6/8] Building dimension labels...');
  const endLabels = startStage('dimension_labels');
  const dimensionLabels = await buildDimensionLabels(conn);
  endLabels();

  // Stage 7: Export artifacts to temp directory
  console.log('[7/8] Exporting artifacts...');
  const endExport = startStage('export');
  const { parquetPath } = await exportParquet(conn, config.outputDirectory);
  const parquetBytes = await getFileSize(parquetPath);
  const parquetSha256 = computeFileHash(parquetPath);
  const parquetSizeMB = (parquetBytes / (1024 * 1024)).toFixed(1);
  console.log(`  Parquet: ${parquetSizeMB}MB, SHA-256: ${parquetSha256.slice(0, 16)}...`);

  if (parquetBytes > 50 * 1024 * 1024) {
    console.warn(`  WARNING: Parquet size ${parquetSizeMB}MB exceeds 50MB target`);
  }

  // Build and write quality report
  const qualityReport = buildQualityReport({
    archiveName: path.basename(config.archivePath),
    staging: stagingResult,
    audit: auditResult,
    classification: classificationResult,
    cleanDetail: cleanDetailResult,
    reconciliation: reconciliationResult,
    parquetRows: cleanDetailResult.rowCount,
    parquetBytes,
    parquetSha256,
    timings: getTimings(),
  });
  await writeQualityReport(config.outputDirectory, qualityReport);
  await writeDimensionLabels(config.outputDirectory, dimensionLabels);
  endExport();

  // Stage 8: Validate read-back
  console.log('[8/8] Validating artifacts...');
  const endValidate = startStage('validation');
  await validateParquetReadBack(conn, parquetPath, config);
  endValidate();

  // Clean up database
  await closeDatabase(db);

  // Publish atomically
  console.log('\nPublishing artifacts...');
  await publishAtomically(config.outputDirectory, config.finalOutputDirectory);

  // Clean up temporary directories
  await cleanWorkingDirectory(config.workingDirectory);
  await rm(config.outputDirectory, { recursive: true, force: true });

  // Final summary
  const timings = getTimings();
  const totalMs = Object.values(timings).reduce((a, b) => a + b, 0);
  console.log('\n======================================');
  console.log('Pipeline completed successfully');
  console.log(`Total time: ${totalMs}ms`);
  console.log(`Artifacts published to: ${config.finalOutputDirectory}`);
  console.log(
    `  cleaned_dataset.parquet (${parquetSizeMB}MB, ${cleanDetailResult.rowCount.toLocaleString()} rows)`,
  );
  console.log(`  data_quality_report.json`);
  console.log(`  dimension_labels.json`);
}

main().catch((error: unknown) => {
  if (error instanceof PipelineError) {
    console.error(`\nPipeline failed at stage: ${error.stage}`);
    console.error(`  ${error.message}`);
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
