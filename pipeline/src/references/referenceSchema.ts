import { PipelineError } from '../config.js';

/**
 * Schema for a local reference file.
 * Each file maps a raw code to a human-readable label.
 */
export interface ReferenceFile {
  dimension: string;
  sourceUrl: string;
  retrievedAt: string;
  entries: Record<string, string>;
}

export function validateReferenceFile(data: unknown, filePath: string): ReferenceFile {
  if (typeof data !== 'object' || data === null) {
    throw new PipelineError('references', `Invalid reference file: ${filePath} is not an object`);
  }

  const obj = data as Record<string, unknown>;

  if (typeof obj.dimension !== 'string' || obj.dimension.length === 0) {
    throw new PipelineError(
      'references',
      `Invalid reference file: ${filePath} missing "dimension"`,
    );
  }
  if (typeof obj.sourceUrl !== 'string' || obj.sourceUrl.length === 0) {
    throw new PipelineError(
      'references',
      `Invalid reference file: ${filePath} missing "sourceUrl"`,
    );
  }
  if (typeof obj.retrievedAt !== 'string' || obj.retrievedAt.length === 0) {
    throw new PipelineError(
      'references',
      `Invalid reference file: ${filePath} missing "retrievedAt"`,
    );
  }
  if (typeof obj.entries !== 'object' || obj.entries === null || Array.isArray(obj.entries)) {
    throw new PipelineError(
      'references',
      `Invalid reference file: ${filePath} missing or invalid "entries"`,
    );
  }

  const entries = obj.entries as Record<string, unknown>;
  for (const [key, value] of Object.entries(entries)) {
    if (typeof value !== 'string') {
      throw new PipelineError(
        'references',
        `Invalid reference file: ${filePath} entry "${key}" is not a string`,
      );
    }
  }

  return {
    dimension: obj.dimension as string,
    sourceUrl: obj.sourceUrl as string,
    retrievedAt: obj.retrievedAt as string,
    entries: entries as Record<string, string>,
  };
}
