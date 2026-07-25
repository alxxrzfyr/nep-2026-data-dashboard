import { useMemo } from 'react';
import { RankedBarChart } from '../../components/charts/RankedBarChart.js';
import type { RankedBarDatum } from '../../components/charts/RankedBarChart.js';
import { formatPhpCompact } from '../../data/labels/formatCurrency.js';
import type { RankedAllocation } from '../../types/analytics.js';
import { NOT_ATTRIBUTED } from '../../state/filters/filterTypes.js';
import { UNATTRIBUTED_CODE, describeSparseRegions, toRegionBars } from '../shared/regionBars.js';

interface RegionalAllocationChartProps {
  data: RankedAllocation[];
  onSelectRegion?: (code: string | typeof NOT_ATTRIBUTED) => void;
}

export function RegionalAllocationChart({ data, onSelectRegion }: RegionalAllocationChartProps) {
  const items: RankedBarDatum[] = useMemo(() => toRegionBars(data), [data]);
  const total = items.reduce((sum, item) => sum + item.amountPhp, 0);
  const sparseNote = useMemo(() => describeSparseRegions(items), [items]);

  return (
    <RankedBarChart
      items={items}
      ariaSummary={`Horizontal bar chart of allocations across ${items.length} regions, including allocations with no region code. Total shown: ${formatPhpCompact(total)}. Full values are in the data table below.`}
      tableCaption="Regional allocation including unattributed amounts"
      note={sparseNote && <p className="text-muted">{sparseNote}</p>}
      onSelect={(code) => {
        if (!onSelectRegion) return;
        onSelectRegion(code === UNATTRIBUTED_CODE ? NOT_ATTRIBUTED : code);
      }}
    />
  );
}
