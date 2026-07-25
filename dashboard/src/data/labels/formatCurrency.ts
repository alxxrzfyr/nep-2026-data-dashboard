/**
 * Format a PHP amount for display.
 * Compact form: "P6.793T", "P4.06T", "P123.4B", "P500M"
 * Exact form: "PHP 6,793,162,000,000"
 */

const TRILLION = 1_000_000_000_000;
const BILLION = 1_000_000_000;
const MILLION = 1_000_000;

export function formatPhpCompact(amountPhp: number): string {
  const abs = Math.abs(amountPhp);
  const sign = amountPhp < 0 ? '-' : '';

  if (abs >= TRILLION) {
    const value = abs / TRILLION;
    return `${sign}P${formatCompactNumber(value)}T`;
  }
  if (abs >= BILLION) {
    const value = abs / BILLION;
    return `${sign}P${formatCompactNumber(value)}B`;
  }
  if (abs >= MILLION) {
    const value = abs / MILLION;
    return `${sign}P${formatCompactNumber(value)}M`;
  }
  return `${sign}P${abs.toLocaleString()}`;
}

function formatCompactNumber(value: number): string {
  if (value >= 100) return value.toFixed(0);
  if (value >= 10) return value.toFixed(1);
  return value.toFixed(2);
}

export function formatPhpExact(amountPhp: number): string {
  const formatted = Math.abs(amountPhp).toLocaleString('en-PH');
  const sign = amountPhp < 0 ? '-' : '';
  return `${sign}PHP ${formatted}`;
}

export function formatPercentage(pct: number, decimals = 2): string {
  return `${pct.toFixed(decimals)}%`;
}

export function formatCount(count: number): string {
  return count.toLocaleString();
}
