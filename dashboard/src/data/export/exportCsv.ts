/**
 * CSV export utility.
 * Exports currently filtered/sorted table results with:
 * - Formula injection protection (neutralizes =, +, -, @, tab, carriage return prefixes)
 * - Proper quoting for values containing commas, quotes, or newlines
 * - Raw code, display label, exact PHP amount, and share columns
 */

const FORMULA_PREFIXES = ['=', '+', '-', '@', '\t', '\r'];

/**
 * Escape a CSV cell value to prevent spreadsheet formula injection.
 * If the value starts with a formula-triggering character, prepend a single quote.
 * Also handles standard CSV quoting (commas, quotes, newlines).
 */
function escapeCsvCell(value: string): string {
  let escaped = value;

  // Neutralize formula prefixes
  if (FORMULA_PREFIXES.some((prefix) => escaped.startsWith(prefix))) {
    escaped = `'${escaped}`;
  }

  // Standard CSV quoting: if the value contains comma, quote, or newline, wrap in quotes
  if (escaped.includes(',') || escaped.includes('"') || escaped.includes('\n')) {
    escaped = `"${escaped.replace(/"/g, '""')}"`;
  }

  return escaped;
}

export interface CsvRow {
  code: string;
  label: string;
  amountPhp: number;
  sharePct: number;
}

/**
 * Generate CSV content from table rows.
 * Includes header row and formula-safe values.
 */
export function generateCsvContent(rows: CsvRow[], dimensionName: string): string {
  const headers = [
    'Rank',
    `${dimensionName} Code`,
    `${dimensionName} Name`,
    'Amount (PHP)',
    'Share (%)',
  ];
  const lines: string[] = [headers.map(escapeCsvCell).join(',')];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    const cells = [
      String(i + 1),
      escapeCsvCell(row.code),
      escapeCsvCell(row.label),
      escapeCsvCell(row.amountPhp.toString()),
      escapeCsvCell(row.sharePct.toFixed(2)),
    ];
    lines.push(cells.join(','));
  }

  return lines.join('\n');
}

/**
 * Trigger a browser download of CSV content.
 * Returns true on success, throws on failure.
 */
export function downloadCsv(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';

  document.body.appendChild(link);
  link.click();

  // Clean up
  setTimeout(() => {
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, 100);
}

/**
 * Export table data as CSV with error handling.
 * Returns null on success, error message on failure.
 */
export function exportTableAsCsv(
  rows: CsvRow[],
  dimensionName: string,
  filename: string,
): string | null {
  try {
    const content = generateCsvContent(rows, dimensionName);
    downloadCsv(content, filename);
    return null;
  } catch (err) {
    return err instanceof Error ? err.message : 'Export failed. Please try again.';
  }
}
