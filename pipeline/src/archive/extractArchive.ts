import fs from 'node:fs';
import path from 'node:path';
import { mkdir, rm } from 'node:fs/promises';
import unzipper from 'unzipper';
import { EXPECTED_ENTRIES } from './expectedEntries.js';
import { PipelineError } from '../config.js';

interface ExtractionResult {
  extractedFiles: string[];
  workingDirectory: string;
}

function isPathSafe(entryPath: string): boolean {
  // Reject absolute paths
  if (path.isAbsolute(entryPath)) return false;

  // Reject parent traversal
  const normalized = path.normalize(entryPath);
  if (normalized.startsWith('..') || normalized.includes('/../') || normalized.includes('\\..\\')) {
    return false;
  }

  // Reject backslash-based traversal on any platform
  if (entryPath.includes('..')) return false;

  return true;
}

export async function extractArchive(
  archivePath: string,
  workingDirectory: string,
): Promise<ExtractionResult> {
  // Clean and recreate the working directory
  await rm(workingDirectory, { recursive: true, force: true });
  await mkdir(workingDirectory, { recursive: true });
  await mkdir(path.join(workingDirectory, 'items'), { recursive: true });

  const extractedFiles: string[] = [];
  const seenEntries = new Set<string>();

  try {
    const directory = await unzipper.Open.file(archivePath);

    for (const entry of directory.files) {
      const entryPath = entry.path;

      // Skip directory entries themselves
      if (entry.type === 'Directory') {
        if (entryPath === 'items/' || entryPath === 'items') {
          seenEntries.add('items/');
        }
        continue;
      }

      // Safety: reject unsafe paths
      if (!isPathSafe(entryPath)) {
        throw new PipelineError('extraction', `Unsafe archive entry path rejected: ${entryPath}`);
      }

      // Safety: reject symbolic links (check via external attributes)
      const extAttrs = (entry as unknown as { externalFileAttributes?: number })
        .externalFileAttributes;
      if (extAttrs === 0xa0000000) {
        throw new PipelineError('extraction', `Symbolic link rejected: ${entryPath}`);
      }

      // Reject unexpected entries
      if (!EXPECTED_ENTRIES.has(entryPath)) {
        throw new PipelineError('extraction', `Unexpected archive entry: ${entryPath}`, {
          entry: entryPath,
          allowedEntries: Array.from(EXPECTED_ENTRIES).join(', '),
        });
      }

      // Reject duplicate entries
      if (seenEntries.has(entryPath)) {
        throw new PipelineError('extraction', `Duplicate archive entry: ${entryPath}`);
      }

      seenEntries.add(entryPath);

      // Extract to working directory
      const outputPath = path.join(workingDirectory, entryPath);
      const outputDir = path.dirname(outputPath);

      // Verify the resolved output path stays within working directory
      const resolvedOutput = path.resolve(outputPath);
      const resolvedWorking = path.resolve(workingDirectory);
      if (
        !resolvedOutput.startsWith(resolvedWorking + path.sep) &&
        resolvedOutput !== resolvedWorking
      ) {
        throw new PipelineError('extraction', `Path escape detected: ${entryPath}`);
      }

      await mkdir(outputDir, { recursive: true });

      await new Promise<void>((resolve, reject) => {
        const writeStream = fs.createWriteStream(outputPath);
        entry.stream().pipe(writeStream).on('finish', resolve).on('error', reject);
      });

      extractedFiles.push(entryPath);
    }

    // Also mark 'items/' as seen if we extracted item files
    if (extractedFiles.some((f) => f.startsWith('items/'))) {
      seenEntries.add('items/');
    }

    // Verify all expected file entries are present (excluding the directory entry)
    const expectedFiles = Array.from(EXPECTED_ENTRIES).filter((e) => !e.endsWith('/'));
    const missingFiles = expectedFiles.filter((e) => !seenEntries.has(e));
    if (missingFiles.length > 0) {
      throw new PipelineError(
        'extraction',
        `Missing expected archive entries: ${missingFiles.join(', ')}`,
        {
          missing: missingFiles,
        },
      );
    }

    console.log(`  Extracted ${extractedFiles.length} files from archive`);
    return { extractedFiles, workingDirectory };
  } catch (error: unknown) {
    // Clean up on failure
    await rm(workingDirectory, { recursive: true, force: true }).catch(() => {});
    if (error instanceof PipelineError) throw error;
    throw new PipelineError(
      'extraction',
      `Archive extraction failed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

export async function cleanWorkingDirectory(workingDirectory: string): Promise<void> {
  await rm(workingDirectory, { recursive: true, force: true });
}
