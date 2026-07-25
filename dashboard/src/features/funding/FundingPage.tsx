import { useMemo, useState } from 'react';
import { useAnalytics } from '../../app/providers.js';
import { useFilters } from '../../state/filters/FilterProvider.js';
import { useAnalyticsQuery, useRetryCounter } from '../../data/queries/useAnalyticsQuery.js';
import { PageHeader } from '../../components/layout/PageHeader.js';
import { GlobalFilterBar } from '../../components/layout/GlobalFilterBar.js';
import { ChartPanel } from '../../components/charts/ChartPanel.js';
import { DetailDrawer } from '../../components/charts/DetailDrawer.js';
import { RankedBarChart } from '../../components/charts/RankedBarChart.js';
import { RankedTable } from '../shared/RankedTable.js';
import { toCompositionBars } from '../shared/compositionBars.js';
import { formatPhpCompact } from '../../data/labels/formatCurrency.js';
import type { CompositionResult } from '../../types/analytics.js';
import '../shared/DimensionPage.css';

const TOP_SOURCE_COUNT = 10;

export function FundingPage() {
  const { engine } = useAnalytics();
  const { filters, dispatch } = useFilters();
  const [retryKey, retry] = useRetryCounter();
  const [selectedCode, setSelectedCode] = useState<string | null>(null);

  const compositionResult = useAnalyticsQuery<CompositionResult>(
    () => engine.getFundingComposition(filters, TOP_SOURCE_COUNT),
    [filters, retryKey],
  );

  const composition = compositionResult.status === 'success' ? compositionResult.data : null;
  const bars = useMemo(() => (composition ? toCompositionBars(composition) : []), [composition]);
  const selectedItem = composition?.items.find((item) => item.code === selectedCode);

  return (
    <div className="dimension-page">
      <PageHeader
        title="Funding Sources"
        description="Budget allocations by funding source code. All 88 funding sources are listed in the table below."
      />

      <GlobalFilterBar />

      <ChartPanel
        title={`Top ${TOP_SOURCE_COUNT} Funding Sources`}
        subtitle={
          composition
            ? `Ranked by amount. Total: ${formatPhpCompact(composition.totalAmountPhp)}`
            : 'Ranked by amount'
        }
        result={compositionResult}
        onRetry={retry}
        onReset={() => dispatch({ type: 'reset' })}
      >
        {(data) => (
          <RankedBarChart
            items={bars}
            selectedCode={selectedCode}
            onSelect={setSelectedCode}
            ariaSummary={`Horizontal bar chart of the top ${TOP_SOURCE_COUNT} funding sources plus a remainder bucket. Total shown: ${formatPhpCompact(data.totalAmountPhp)}. Largest source: ${data.items[0]?.label ?? 'none'}. Full values are in the data table below.`}
            tableCaption="Funding source composition"
          />
        )}
      </ChartPanel>

      <RankedTable
        dimension="fundingSource"
        onSelect={setSelectedCode}
        selectedCode={selectedCode}
      />

      <DetailDrawer
        open={selectedCode !== null && selectedItem !== undefined}
        onClose={() => setSelectedCode(null)}
        code={selectedItem?.code ?? ''}
        label={selectedItem?.label ?? ''}
        amountPhp={selectedItem?.amountPhp ?? 0}
        sharePct={selectedItem?.sharePct ?? 0}
        onApplyFilter={() => {
          if (selectedCode) {
            dispatch({ type: 'setFundingSource', value: selectedCode });
            setSelectedCode(null);
          }
        }}
      />
    </div>
  );
}
