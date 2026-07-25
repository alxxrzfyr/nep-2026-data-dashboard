// Wrapping is done here with explicit newlines so results do not vary with the chart library's text-overflow behavior.

const CHARACTER_WIDTH_RATIO = 0.55;
const LABEL_INSET_PX = 10;
const MIN_CHARS_PER_LINE = 8;
const ELLIPSIS = '\u2026';

const MIN_GUTTER_PX = 96;
const MAX_GUTTER_PX = 340;
const MAX_GUTTER_SHARE = 0.4;

export interface AxisLabelLayout {
  gutterPx: number;
  lines: number;
}

export function resolveAxisLabelLayout(
  labels: string[],
  containerWidthPx: number,
  fontSizePx: number,
  maxLines: number,
): AxisLabelLayout {
  const longest = labels.reduce((max, label) => Math.max(max, label.trim().length), 0);
  const characterWidth = fontSizePx * CHARACTER_WIDTH_RATIO;
  const ceiling = Math.min(MAX_GUTTER_PX, containerWidthPx * MAX_GUTTER_SHARE);

  for (let lines = 1; lines <= maxLines; lines += 1) {
    const needed = Math.ceil(longest / lines) * characterWidth + LABEL_INSET_PX;
    if (needed <= ceiling) {
      return { gutterPx: Math.round(Math.max(MIN_GUTTER_PX, needed)), lines };
    }
  }

  return { gutterPx: Math.round(Math.max(MIN_GUTTER_PX, ceiling)), lines: maxLines };
}

/** Characters that fit on one line inside a label gutter of `gutterPx`. */
export function charactersPerLine(gutterPx: number, fontSizePx: number): number {
  const usable = gutterPx - LABEL_INSET_PX;
  return Math.max(MIN_CHARS_PER_LINE, Math.floor(usable / (fontSizePx * CHARACTER_WIDTH_RATIO)));
}

/**
 * Wrap a label onto at most `maxLines` lines of `maxChars`, marking a dropped tail with an ellipsis.
 * Returns lines joined by newlines; the full label stays in the tooltip and data table.
 */
export function wrapAxisLabel(label: string, maxChars: number, maxLines = 2): string {
  const normalized = label.trim().replace(/\s+/g, ' ');
  if (normalized.length <= maxChars) return normalized;

  const words = normalized.split(' ');
  const lines: string[] = [];
  let current = '';
  let index = 0;

  while (index < words.length && lines.length < maxLines) {
    const word = words[index] ?? '';
    const candidate = current ? `${current} ${word}` : word;

    if (candidate.length <= maxChars) {
      current = candidate;
      index += 1;
      continue;
    }

    if (current) {
      lines.push(current);
      current = '';
      continue;
    }

    // A single word wider than the line: hard-split rather than overflow the gutter.
    lines.push(word.slice(0, maxChars));
    const remainder = word.slice(maxChars);
    if (remainder) {
      words[index] = remainder;
    } else {
      index += 1;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
    current = '';
  }

  const hasDroppedText = index < words.length || current.length > 0;
  if (hasDroppedText && lines.length > 0) {
    const lastIndex = lines.length - 1;
    const last = lines[lastIndex] ?? '';
    lines[lastIndex] =
      last.length < maxChars ? `${last}${ELLIPSIS}` : `${last.slice(0, maxChars - 1)}${ELLIPSIS}`;
  }

  return lines.join('\n');
}
