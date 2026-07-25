/**
 * The exact set of entries allowed in the source archive.
 * Any entry not in this list is rejected. Any entry in this list
 * that is missing from the archive causes a failure.
 */
export const EXPECTED_ENTRIES: ReadonlySet<string> = new Set([
  'budget-mapping.json',
  'items/nep_2026_batch_0001.json',
  'items/nep_2026_batch_0002.json',
  'items/nep_2026_batch_0003.json',
  'items/nep_2026_batch_0004.json',
  'items/nep_2026_batch_0005.json',
  'items/nep_2026_batch_0006.json',
  'items/nep_2026_batch_0007.json',
  'items/nep_2026_batch_0008.json',
  'items/',
]);

export const BATCH_FILE_COUNT = 8;

export function getBatchEntries(): string[] {
  return Array.from(EXPECTED_ENTRIES).filter((e) => e.startsWith('items/') && e.endsWith('.json'));
}
