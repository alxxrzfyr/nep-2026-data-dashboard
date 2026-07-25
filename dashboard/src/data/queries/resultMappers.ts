/**
 * Result mappers convert raw Arrow table rows into typed frontend objects.
 * These are used inside DuckDbAnalyticsEngine, not in presentation components.
 *
 * Verifies that numeric values are within JavaScript safe integer range
 * before converting for ECharts (which uses Number, not BigInt).
 */

const MAX_SAFE = Number.MAX_SAFE_INTEGER;
const MIN_SAFE = Number.MIN_SAFE_INTEGER;

export function safeNumber(value: bigint | number): number {
  const n = typeof value === 'bigint' ? Number(value) : value;
  if (n > MAX_SAFE || n < MIN_SAFE) {
    console.warn(`Value ${value} exceeds safe integer range for chart rendering`);
  }
  return n;
}

export function formatBigIntAsString(value: bigint): string {
  return value.toString();
}
