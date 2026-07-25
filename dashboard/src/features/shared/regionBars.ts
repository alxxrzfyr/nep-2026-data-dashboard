import type { RankedBarDatum } from '../../components/charts/RankedBarChart.js';
import type { RankedAllocation } from '../../types/analytics.js';

export const UNATTRIBUTED_CODE = '__NOT_ATTRIBUTED__';
export const UNATTRIBUTED_LABEL = 'Not attributed';

const NEGLIGIBLE_SHARE_OF_MAX = 0.01;

export function toRegionBars(data: RankedAllocation[]): RankedBarDatum[] {
  const total = data.reduce((sum, row) => sum + row.amountPhp, 0);

  return data.map((row) => {
    const isUnattributed = row.code === UNATTRIBUTED_CODE;
    return {
      code: row.code,
      label: isUnattributed ? UNATTRIBUTED_LABEL : row.label,
      amountPhp: row.amountPhp,
      sharePct: total > 0 ? (row.amountPhp / total) * 100 : 0,
      role: isUnattributed ? 'unattributed' : 'default',
    };
  });
}

export function describeSparseRegions(bars: RankedBarDatum[]): string | null {
  const attributed = bars.filter((bar) => bar.role !== 'unattributed' && bar.amountPhp > 0);
  if (attributed.length === 0) return null;

  const maxAmount = Math.max(...attributed.map((bar) => bar.amountPhp));
  if (maxAmount <= 0) return null;

  const sparse = attributed.filter((bar) => bar.amountPhp / maxAmount < NEGLIGIBLE_SHARE_OF_MAX);
  if (sparse.length === 0) return null;

  const names = sparse.map((bar) => bar.label).join(', ');
  const isPlural = sparse.length > 1;
  const verb = isPlural ? 'render' : 'renders';
  const pronoun = isPlural ? 'These reflect' : 'This reflects';
  const codeNoun = isPlural ? 'these region codes' : 'this region code';
  return `${names} ${verb} as a near-invisible bar at this scale. ${pronoun} how few allocations in the source data carry ${codeNoun}, not a missing or broken chart.`;
}
