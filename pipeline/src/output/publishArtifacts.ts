import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir, rm, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { DuckDbConnection } from '../database/connect.js';
import { run } from '../database/execute.js';
import { PipelineError } from '../config.js';
import { DimensionLabels } from '../references/buildDimensionLabels.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface ExportedArtifacts {
  parquetPath: string;
  parquetBytes: number;
  parquetSha256: string;
  qualityReportPath: string;
  dimensionLabelsPath: string;
}

export async function exportParquet(
  conn: DuckDbConnection,
  outputDirectory: string,
): Promise<{ parquetPath: string }> {
  await mkdir(outputDirectory, { recursive: true });
  const parquetPath = path.join(outputDirectory, 'cleaned_dataset.parquet');

  const sqlTemplate = fs.readFileSync(
    path.resolve(__dirname, '../database/sql/exportParquet.sql'),
    'utf-8',
  );
  const sql = sqlTemplate.replace('OUTPUT_PATH', parquetPath.replace(/\\/g, '/'));

  await run(conn, sql);

  if (!fs.existsSync(parquetPath)) {
    throw new PipelineError('export', 'Parquet file was not created');
  }

  return { parquetPath };
}

export function computeFileHash(filePath: string): string {
  const content = fs.readFileSync(filePath);
  return createHash('sha256').update(content).digest('hex');
}

export async function getFileSize(filePath: string): Promise<number> {
  const info = await stat(filePath);
  return info.size;
}

export async function writeQualityReport(outputDirectory: string, report: object): Promise<string> {
  const reportPath = path.join(outputDirectory, 'data_quality_report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf-8');
  return reportPath;
}

export async function writeDimensionLabels(
  outputDirectory: string,
  labels: DimensionLabels,
): Promise<string> {
  const labelsPath = path.join(outputDirectory, 'dimension_labels.json');
  fs.writeFileSync(labelsPath, JSON.stringify(labels, null, 2), 'utf-8');
  return labelsPath;
}

export async function publishAtomically(
  tempOutputDirectory: string,
  finalOutputDirectory: string,
): Promise<void> {
  await mkdir(finalOutputDirectory, { recursive: true });

  // Copy each artifact from temp to final
  const files = ['cleaned_dataset.parquet', 'data_quality_report.json', 'dimension_labels.json'];

  for (const file of files) {
    const src = path.join(tempOutputDirectory, file);
    const dest = path.join(finalOutputDirectory, file);

    if (!fs.existsSync(src)) {
      throw new PipelineError('publish', `Missing artifact in temp output: ${file}`);
    }

    // Remove existing destination if present
    if (fs.existsSync(dest)) {
      await rm(dest);
    }

    // Copy (rename only works within same filesystem)
    fs.copyFileSync(src, dest);
  }

  // Verify all artifacts are in the final directory
  for (const file of files) {
    const dest = path.join(finalOutputDirectory, file);
    if (!fs.existsSync(dest)) {
      throw new PipelineError('publish', `Artifact publication failed for: ${file}`);
    }
  }
}
