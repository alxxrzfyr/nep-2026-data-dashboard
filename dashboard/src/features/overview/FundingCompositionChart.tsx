import { useMemo } from 'react';
import { RankedBarChart } from '../../components/charts/RankedBarChart.js';
import { formatPhpCompact } from '../../data/labels/formatCurrency.js';
import { toCompositionBars } from '../shared/compositionBars.js';
import type { CompositionResult } from '../../types/analytics.js';

interface FundingCompositionChartProps {
  data: CompositionResult;
  selectedCode?: string | null;
  onSelect?: (code: string) => void;
}

export function FundingCompositionChart({
  data,
  selectedCode,
  onSelect,
}: FundingCompositionChartProps) {
  const items = useMemo(() => toCompositionBars(data), [data]);
  const leader = data.items[0];

  return (
    <RankedBarChart
      items={items}
      selectedCode={selectedCode}
      ariaSummary={`Horizontal bar chart of the largest funding sources. Total shown: ${formatPhpCompact(data.totalAmountPhp)}. Largest source: ${leader?.label ?? 'none'}. Full values are in the data table below.`}
      tableCaption="Funding source composition"
      onSelect={onSelect}
    />
  );
}
