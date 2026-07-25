import { useMemo, useState } from 'react';
import { useAnalytics } from '../../app/providers.js';
import { useFilters } from '../../state/filters/FilterProvider.js';
import { useAnalyticsQuery, useRetryCounter } from '../../data/queries/useAnalyticsQuery.js';
import { PageHeader } from '../../components/layout/PageHeader.js';
import { GlobalFilterBar } from '../../components/layout/GlobalFilterBar.js';
import { ChartPanel } from '../../components/charts/ChartPanel.js';
import { CoverageBadge } from '../../components/charts/CoverageBadge.js';
import { DetailDrawer } from '../../components/charts/DetailDrawer.js';
import { RankedBarChart } from '../../components/charts/RankedBarChart.js';
import { Callout } from '../../components/feedback/Callout.js';
import { RankedTable } from '../shared/RankedTable.js';
import {
  UNATTRIBUTED_CODE,
  UNATTRIBUTED_LABEL,
  describeSparseRegions,
  toRegionBars,
} from '../shared/regionBars.js';
import { formatPhpCompact } from '../../data/labels/formatCurrency.js';
import type { NationalSummary, RankedAllocation } from '../../types/analytics.js';
import { NOT_ATTRIBUTED } from '../../state/filters/filterTypes.js';
import '../shared/DimensionPage.css';

export function RegionsPage() {
  const { engine } = useAnalytics();
  const { filters, dispatch } = useFilters();
  const [retryKey, retry] = useRetryCounter();
  const [selectedCode, setSelectedCode] = useState<string | null>(null);

  const summaryResult = useAnalyticsQuery<NationalSummary>(
    () => engine.getNationalSummary(filters),
    [filters, retryKey],
  );

  const regionResult = useAnalyticsQuery<RankedAllocation[]>(
    () => engine.getRegionAllocations(filters),
    [filters, retryKey],
  );

  const summary = summaryResult.status === 'success' ? summaryResult.data : null;
  const bars = useMemo(
    () => (regionResult.status === 'success' ? toRegionBars(regionResult.data) : []),
    [regionResult],
  );
  const selectedBar = bars.find((bar) => bar.code === selectedCode);
  const sparseNote = useMemo(() => describeSparseRegions(bars), [bars]);

  return (
    <div className="dimension-page">
      <PageHeader
        title="Regions"
        description="Budget allocations by region, including allocations that carry no region code."
      />

      <GlobalFilterBar />

      {summary && (
        <Callout title="Partial view.">
          {formatPhpCompact(summary.regionUnattributedAmountPhp)} of the filtered total has no
          region code in the source data. It is charted below as {UNATTRIBUTED_LABEL} rather than
          distributed across regions.
        </Callout>
      )}

      <ChartPanel
        title="Regional Allocation"
        subtitle="All regions plus unattributed amounts, ranked by amount"
        result={regionResult}
        onRetry={retry}
        onReset={() => dispatch({ type: 'reset' })}
        meta={
          summary && (
            <CoverageBadge
              label="Region coverage"
              coveragePct={summary.regionCoveragePct}
              attributedAmount={summary.regionAttributedAmountPhp}
              totalAmount={summary.totalAmountPhp}
            />
          )
        }
      >
        {() => (
          <RankedBarChart
            items={bars}
            selectedCode={selectedCode}
            onSelect={setSelectedCode}
            ariaSummary={`Horizontal bar chart of allocations across ${bars.length} regions, including allocations with no region code. Largest: ${bars[0]?.label ?? 'none'} at ${bars[0] ? formatPhpCompact(bars[0].amountPhp) : 'no value'}. Full values are in the data table below.`}
            tableCaption="Regional allocation including unattributed amounts"
            note={sparseNote && <p className="text-muted">{sparseNote}</p>}
          />
        )}
      </ChartPanel>

      <RankedTable dimension="region" onSelect={setSelectedCode} selectedCode={selectedCode} />

      <DetailDrawer
        open={selectedCode !== null && selectedBar !== undefined}
        onClose={() => setSelectedCode(null)}
        code={
          selectedBar?.code === UNATTRIBUTED_CODE ? 'No region code' : (selectedBar?.code ?? '')
        }
        label={selectedBar?.label ?? ''}
        amountPhp={selectedBar?.amountPhp ?? 0}
        sharePct={selectedBar?.sharePct ?? 0}
        onApplyFilter={() => {
          if (!selectedCode) return;
          if (selectedCode === UNATTRIBUTED_CODE) {
            dispatch({ type: 'setRegion', value: NOT_ATTRIBUTED });
          } else {
            dispatch({ type: 'setRegion', value: selectedCode });
          }
          setSelectedCode(null);
        }}
      />
    </div>
  );
}
