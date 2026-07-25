import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DuckDbConnection } from '../database/connect.js';
import { query } from '../database/execute.js';
import { PipelineError } from '../config.js';
import { validateReferenceFile } from './referenceSchema.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKSPACE_ROOT = path.resolve(__dirname, '..', '..', '..');

export interface DimensionLabels {
  schemaVersion: 1;
  regions: Record<string, string>;
  organizations: Record<string, string>;
  fundingSources: Record<string, string>;
  objectCodes: Record<string, string>;
  provenance: Array<{
    dimension: string;
    sourceUrl: string;
    retrievedAt: string;
  }>;
}

interface DimensionConfig {
  dimension: keyof Omit<DimensionLabels, 'schemaVersion' | 'provenance'>;
  referenceFile: string;
  fallbackPrefix: string;
  codeQuery: string;
}

const DIMENSION_CONFIGS: DimensionConfig[] = [
  {
    dimension: 'regions',
    referenceFile: 'reference/regions.json',
    fallbackPrefix: 'Region',
    codeQuery: `SELECT DISTINCT region_code AS code FROM clean_detail WHERE region_code IS NOT NULL ORDER BY code`,
  },
  {
    dimension: 'organizations',
    referenceFile: 'reference/organizations.json',
    fallbackPrefix: 'Organization',
    codeQuery: `SELECT DISTINCT org_uacs_code AS code FROM clean_detail WHERE org_uacs_code IS NOT NULL ORDER BY code`,
  },
  {
    dimension: 'fundingSources',
    referenceFile: 'reference/funding-sources.json',
    fallbackPrefix: 'Funding Source',
    codeQuery: `SELECT DISTINCT funding_uacs_code AS code FROM clean_detail ORDER BY code`,
  },
  {
    dimension: 'objectCodes',
    referenceFile: 'reference/object-codes.json',
    fallbackPrefix: 'Object Code',
    codeQuery: `SELECT DISTINCT object_uacs_code AS code FROM clean_detail ORDER BY code`,
  },
];

export async function buildDimensionLabels(conn: DuckDbConnection): Promise<DimensionLabels> {
  const labels: DimensionLabels = {
    schemaVersion: 1,
    regions: {},
    organizations: {},
    fundingSources: {},
    objectCodes: {},
    provenance: [],
  };

  for (const config of DIMENSION_CONFIGS) {
    const { dimension, referenceFile, fallbackPrefix, codeQuery } = config;

    // Get all distinct codes from the clean detail table
    const codes = await query<{ code: string }>(conn, codeQuery);
    const codeSet = codes.map((r) => r.code);

    // Try to load reference file
    let referenceEntries: Record<string, string> = {};
    const refPath = path.resolve(WORKSPACE_ROOT, referenceFile);

    if (fs.existsSync(refPath)) {
      try {
        const rawContent = fs.readFileSync(refPath, 'utf-8');
        const parsed: unknown = JSON.parse(rawContent);
        const validated = validateReferenceFile(parsed, referenceFile);
        referenceEntries = validated.entries;
        labels.provenance.push({
          dimension: validated.dimension,
          sourceUrl: validated.sourceUrl,
          retrievedAt: validated.retrievedAt,
        });
        console.log(
          `  Loaded ${Object.keys(referenceEntries).length} labels for ${dimension} from ${referenceFile}`,
        );
      } catch (error: unknown) {
        if (error instanceof PipelineError) throw error;
        throw new PipelineError(
          'references',
          `Failed to parse reference file: ${referenceFile}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    } else {
      console.log(`  No reference file for ${dimension} at ${referenceFile}, using fallbacks`);
    }

    // Build label map: use reference if available, otherwise deterministic fallback
    const labelMap: Record<string, string> = {};
    let resolvedCount = 0;
    let fallbackCount = 0;

    for (const code of codeSet) {
      if (referenceEntries[code]) {
        labelMap[code] = referenceEntries[code];
        resolvedCount++;
      } else {
        labelMap[code] = `${fallbackPrefix} ${code}`;
        fallbackCount++;
      }
    }

    labels[dimension] = labelMap;
    console.log(
      `  ${dimension}: ${codeSet.length} codes, ${resolvedCount} resolved, ${fallbackCount} fallbacks`,
    );
  }

  return labels;
}
