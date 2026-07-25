import type { RankedBarDatum } from '../../components/charts/RankedBarChart.js';
import type { CompositionResult } from '../../types/analytics.js';

/** Code used for the remainder bucket, which maps to no single source code. */
export const OTHER_CODE = '__OTHER__';

/** Shape a Top-N composition for a ranked bar chart, appending the remainder only when present. */
export function toCompositionBars(data: CompositionResult): RankedBarDatum[] {
  const items: RankedBarDatum[] = data.items.map((item) => ({
    code: item.code,
    label: item.label,
    amountPhp: item.amountPhp,
    sharePct: item.sharePct,
    role: 'default',
  }));

  if (data.otherAmountPhp > 0) {
    items.push({
      code: OTHER_CODE,
      label: 'Other',
      amountPhp: data.otherAmountPhp,
      sharePct: data.otherSharePct,
      role: 'other',
    });
  }

  return items;
}
