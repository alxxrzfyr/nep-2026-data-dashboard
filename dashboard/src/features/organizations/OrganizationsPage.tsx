import { useState } from 'react';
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
import { formatPhpCompact } from '../../data/labels/formatCurrency.js';
import type { NationalSummary, RankedAllocation } from '../../types/analytics.js';
import '../shared/DimensionPage.css';

const TOP_ORGANIZATION_COUNT = 15;

export function OrganizationsPage() {
  const { engine } = useAnalytics();
  const { filters, dispatch } = useFilters();
  const [retryKey, retry] = useRetryCounter();
  const [selectedCode, setSelectedCode] = useState<string | null>(null);

  const summaryResult = useAnalyticsQuery<NationalSummary>(
    () => engine.getNationalSummary(filters),
    [filters, retryKey],
  );

  const topOrgsResult = useAnalyticsQuery<RankedAllocation[]>(
    () => engine.getTopOrganizations(filters, TOP_ORGANIZATION_COUNT),
    [filters, retryKey],
  );

  const summary = summaryResult.status === 'success' ? summaryResult.data : null;
  const selectedItem =
    topOrgsResult.status === 'success'
      ? topOrgsResult.data.find((row) => row.code === selectedCode)
      : undefined;

  return (
    <div className="dimension-page">
      <PageHeader
        title="Organizations"
        description="Budget allocations by organization. Only allocations carrying an organization code are ranked."
      />

      <GlobalFilterBar />

      {summary && (
        <Callout title="Partial view.">
          {formatPhpCompact(summary.orgUnattributedAmountPhp)} of the filtered total has no
          organization code in the source data and is excluded from this ranking, so shares here are
          measured against the attributed amount rather than the whole budget.
        </Callout>
      )}

      <ChartPanel
        title={`Top ${TOP_ORGANIZATION_COUNT} Organizations`}
        subtitle="Ranked by attributed allocation amount"
        result={topOrgsResult}
        onRetry={retry}
        onReset={() => dispatch({ type: 'reset' })}
        meta={
          summary && (
            <CoverageBadge
              label="Organization coverage"
              coveragePct={summary.orgCoveragePct}
              attributedAmount={summary.orgAttributedAmountPhp}
              totalAmount={summary.totalAmountPhp}
            />
          )
        }
      >
        {(data) => (
          <RankedBarChart
            items={data}
            emphasizeLeader
            selectedCode={selectedCode}
            onSelect={setSelectedCode}
            ariaSummary={`Horizontal bar chart of the top ${data.length} organizations by attributed allocation. Largest: ${data[0]?.label ?? 'none'} at ${data[0] ? formatPhpCompact(data[0].amountPhp) : 'no value'}. Full values are in the data table below.`}
            tableCaption="Top organizations by attributed allocation"
          />
        )}
      </ChartPanel>

      <RankedTable
        dimension="organization"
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
            dispatch({ type: 'setOrganization', value: selectedCode });
            setSelectedCode(null);
          }
        }}
      />
    </div>
  );
}
