import { useState } from 'react';
import { useAnalytics } from '../../app/providers.js';
import { useFilters } from '../../state/filters/FilterProvider.js';
import { useAnalyticsQuery, useRetryCounter } from '../../data/queries/useAnalyticsQuery.js';
import { PageHeader } from '../../components/layout/PageHeader.js';
import { GlobalFilterBar } from '../../components/layout/GlobalFilterBar.js';
import { ChartPanel } from '../../components/charts/ChartPanel.js';
import { DetailDrawer } from '../../components/charts/DetailDrawer.js';
import {
  CompositionDonutChart,
  MAX_DONUT_CATEGORIES,
} from '../../components/charts/CompositionDonutChart.js';
import { RankedTable } from '../shared/RankedTable.js';
import { formatPhpCompact } from '../../data/labels/formatCurrency.js';
import type { CompositionResult } from '../../types/analytics.js';
import '../shared/DimensionPage.css';

export function ExpendituresPage() {
  const { engine } = useAnalytics();
  const { filters, dispatch } = useFilters();
  const [retryKey, retry] = useRetryCounter();
  const [selectedCode, setSelectedCode] = useState<string | null>(null);

  const compositionResult = useAnalyticsQuery<CompositionResult>(
    () => engine.getObjectComposition(filters, MAX_DONUT_CATEGORIES),
    [filters, retryKey],
  );

  const composition = compositionResult.status === 'success' ? compositionResult.data : null;
  const selectedItem = composition?.items.find((item) => item.code === selectedCode);

  return (
    <div className="dimension-page">
      <PageHeader
        title="Expenditures"
        description="Budget allocations by expenditure object code. All 138 object codes are listed in the table below."
      />

      <GlobalFilterBar />

      <ChartPanel
        title="Expenditure Composition"
        subtitle={
          composition
            ? `Top ${MAX_DONUT_CATEGORIES} object codes plus remainder. Total: ${formatPhpCompact(composition.totalAmountPhp)}`
            : `Top ${MAX_DONUT_CATEGORIES} object codes plus remainder`
        }
        result={compositionResult}
        onRetry={retry}
        onReset={() => dispatch({ type: 'reset' })}
      >
        {(data) => (
          <CompositionDonutChart
            data={data}
            ariaLabelSubject="expenditure composition by object code"
            tableCaption="Expenditure object composition"
            height={340}
            selectedCode={selectedCode}
            onSelect={setSelectedCode}
          />
        )}
      </ChartPanel>

      <RankedTable dimension="objectCode" onSelect={setSelectedCode} selectedCode={selectedCode} />

      <DetailDrawer
        open={selectedCode !== null && selectedItem !== undefined}
        onClose={() => setSelectedCode(null)}
        code={selectedItem?.code ?? ''}
        label={selectedItem?.label ?? ''}
        amountPhp={selectedItem?.amountPhp ?? 0}
        sharePct={selectedItem?.sharePct ?? 0}
        onApplyFilter={() => {
          if (selectedCode) {
            dispatch({ type: 'setObjectCode', value: selectedCode });
            setSelectedCode(null);
          }
        }}
      />
    </div>
  );
}
