import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

// Resolve workspace root (two levels up from this file: src/config.ts -> pipeline/ -> root/)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKSPACE_ROOT = path.resolve(__dirname, '..', '..');

export interface PipelineConfig {
  archivePath: string;
  workingDirectory: string;
  outputDirectory: string;
  finalOutputDirectory: string;
  amountScaleToPhp: 1000;
  expectedSourceRows: 771594;
  expectedSummaryRows: 202996;
  expectedDetailRows: 568598;
  expectedCanonicalRawTotal: bigint;
  expectedCanonicalPhpTotal: bigint;
  expectedOrganizationCoveragePct: 59.8;
  expectedRegionCoveragePct: 77.32;
}

const AMOUNT_SCALE_TO_PHP = 1000 as const;
const EXPECTED_SOURCE_ROWS = 771594 as const;
const EXPECTED_SUMMARY_ROWS = 202996 as const;
const EXPECTED_DETAIL_ROWS = 568598 as const;
const EXPECTED_CANONICAL_RAW_TOTAL = 6793162000n;
const EXPECTED_CANONICAL_PHP_TOTAL = 6793162000000n;
const EXPECTED_ORGANIZATION_COVERAGE_PCT = 59.8 as const;
const EXPECTED_REGION_COVERAGE_PCT = 77.32 as const;

export function buildConfig(args: {
  archivePath?: string;
  outputDirectory?: string;
}): PipelineConfig {
  const archivePath = args.archivePath
    ? path.resolve(args.archivePath)
    : path.resolve(WORKSPACE_ROOT, 'budget_2026.zip');
  const outputDirectory = args.outputDirectory
    ? path.resolve(args.outputDirectory)
    : path.resolve(WORKSPACE_ROOT, 'dashboard/public/data');

  if (!fs.existsSync(archivePath)) {
    throw new PipelineError(
      'config',
      `Archive not found: ${archivePath}. Provide a valid path with --archive.`,
    );
  }

  const workingDirectory = path.resolve(WORKSPACE_ROOT, 'pipeline/tmp');
  const finalOutputDirectory = outputDirectory;

  // Ensure working and output directories do not overlap
  const resolvedWorking = path.resolve(workingDirectory);
  const resolvedOutput = path.resolve(finalOutputDirectory);
  if (resolvedWorking.startsWith(resolvedOutput) || resolvedOutput.startsWith(resolvedWorking)) {
    throw new PipelineError(
      'config',
      `Working directory and output directory must not overlap: ${resolvedWorking}, ${resolvedOutput}`,
    );
  }

  return {
    archivePath,
    workingDirectory,
    outputDirectory: path.resolve(WORKSPACE_ROOT, 'pipeline/output'),
    finalOutputDirectory,
    amountScaleToPhp: AMOUNT_SCALE_TO_PHP,
    expectedSourceRows: EXPECTED_SOURCE_ROWS,
    expectedSummaryRows: EXPECTED_SUMMARY_ROWS,
    expectedDetailRows: EXPECTED_DETAIL_ROWS,
    expectedCanonicalRawTotal: EXPECTED_CANONICAL_RAW_TOTAL,
    expectedCanonicalPhpTotal: EXPECTED_CANONICAL_PHP_TOTAL,
    expectedOrganizationCoveragePct: EXPECTED_ORGANIZATION_COVERAGE_PCT,
    expectedRegionCoveragePct: EXPECTED_REGION_COVERAGE_PCT,
  };
}

export class PipelineError extends Error {
  constructor(
    public readonly stage: string,
    message: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(`[${stage}] ${message}`);
    this.name = 'PipelineError';
  }
}
