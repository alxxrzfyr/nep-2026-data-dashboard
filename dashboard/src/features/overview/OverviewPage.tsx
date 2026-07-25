import { useAnalytics } from '../../app/providers.js';
import { useFilters } from '../../state/filters/FilterProvider.js';
import { useAnalyticsQuery, useRetryCounter } from '../../data/queries/useAnalyticsQuery.js';
import { PageHeader } from '../../components/layout/PageHeader.js';
import { GlobalFilterBar } from '../../components/layout/GlobalFilterBar.js';
import { KpiCard } from '../../components/charts/KpiCard.js';
import { ChartPanel } from '../../components/charts/ChartPanel.js';
import { MAX_DONUT_CATEGORIES } from '../../components/charts/CompositionDonutChart.js';
import { Callout } from '../../components/feedback/Callout.js';
import {
  formatPhpCompact,
  formatPhpExact,
  formatPercentage,
  formatCount,
} from '../../data/labels/formatCurrency.js';
import { TopOrganizationsChart } from './TopOrganizationsChart.js';
import { ObjectCompositionChart } from './ObjectCompositionChart.js';
import { RegionalAllocationChart } from './RegionalAllocationChart.js';
import { FundingCompositionChart } from './FundingCompositionChart.js';
import { ExceptionsTable } from './ExceptionsTable.js';
import { ExecutiveInsight } from './ExecutiveInsight.js';
import type {
  NationalSummary,
  RankedAllocation,
  CompositionResult,
  BudgetException,
} from '../../types/analytics.js';
import './OverviewPage.css';

const TOP_ORGANIZATION_COUNT = 10;
const TOP_FUNDING_COUNT = 10;

export function OverviewPage() {
  const { engine } = useAnalytics();
  const { filters, dispatch } = useFilters();
  const [retryKey, retry] = useRetryCounter();

  const summaryResult = useAnalyticsQuery<NationalSummary>(
    () => engine.getNationalSummary(filters),
    [filters, retryKey],
  );

  const orgsResult = useAnalyticsQuery<RankedAllocation[]>(
    () => engine.getTopOrganizations(filters, TOP_ORGANIZATION_COUNT),
    [filters, retryKey],
  );

  const objectResult = useAnalyticsQuery<CompositionResult>(
    () => engine.getObjectComposition(filters, MAX_DONUT_CATEGORIES),
    [filters, retryKey],
  );

  const regionResult = useAnalyticsQuery<RankedAllocation[]>(
    () => engine.getRegionAllocations(filters),
    [filters, retryKey],
  );

  const fundingResult = useAnalyticsQuery<CompositionResult>(
    () => engine.getFundingComposition(filters, TOP_FUNDING_COUNT),
    [filters, retryKey],
  );

  const exceptionsResult = useAnalyticsQuery<BudgetException[]>(
    () => engine.getExceptions(filters),
    [filters, retryKey],
  );

  const summary = summaryResult.status === 'success' ? summaryResult.data : null;
  const resetFilters = () => dispatch({ type: 'reset' });

  return (
    <div className="overview-page">
      <PageHeader
        title="Overview"
        description="National budget summary and the allocation patterns behind it, for the FY 2026 National Expenditure Program."
      />

      <GlobalFilterBar />

      <div className="kpi-grid">
        <KpiCard
          label="Total budget"
          value={summary ? formatPhpCompact(summary.totalAmountPhp) : '--'}
          exactValue={summary ? formatPhpExact(summary.totalAmountPhp) : undefined}
          context={summary ? formatPhpExact(summary.totalAmountPhp) : undefined}
        />
        <KpiCard
          label="Allocations"
          value={summary ? formatCount(summary.rowCount) : '--'}
          context={
            summary
              ? `${formatCount(summary.positiveRows)} positive, ${formatCount(summary.zeroRows)} zero, ${formatCount(summary.negativeRows)} negative`
              : undefined
          }
        />
        <KpiCard
          label="Organization coverage"
          value={summary ? formatPercentage(summary.orgCoveragePct) : '--'}
          context={
            summary
              ? `${formatPhpCompact(summary.orgAttributedAmountPhp)} of ${formatPhpCompact(summary.totalAmountPhp)} attributed`
              : undefined
          }
        />
        <KpiCard
          label="Region coverage"
          value={summary ? formatPercentage(summary.regionCoveragePct) : '--'}
          context={
            summary
              ? `${formatPhpCompact(summary.regionAttributedAmountPhp)} of ${formatPhpCompact(summary.totalAmountPhp)} attributed`
              : undefined
          }
        />
      </div>

      <Callout title="Coverage differs by dimension.">
        Organization and region attribution are not equally complete, so the two sets of charts
        below are measured against different denominators. Amounts with no code are kept visible
        rather than redistributed.
      </Callout>

      <div className="overview-grid">
        <ChartPanel
          title={`Top ${TOP_ORGANIZATION_COUNT} Organizations`}
          subtitle="Ranked by attributed allocation amount"
          result={orgsResult}
          onRetry={retry}
          onReset={resetFilters}
        >
          {(data) => (
            <TopOrganizationsChart
              data={data}
              unattributedAmount={summary?.orgUnattributedAmountPhp ?? 0}
              onSelectOrg={(code) => dispatch({ type: 'setOrganization', value: code })}
            />
          )}
        </ChartPanel>

        <ChartPanel
          title="Expenditure Composition"
          subtitle={`Top ${MAX_DONUT_CATEGORIES} object codes plus remainder`}
          result={objectResult}
          onRetry={retry}
          onReset={resetFilters}
        >
          {(data) => <ObjectCompositionChart data={data} />}
        </ChartPanel>

        <div className="overview-grid-full">
          <ChartPanel
            title="Regional Allocation"
            subtitle="All regions plus unattributed amounts, ranked by amount"
            result={regionResult}
            onRetry={retry}
            onReset={resetFilters}
          >
            {(data) => (
              <RegionalAllocationChart
                data={data}
                onSelectRegion={(code) => dispatch({ type: 'setRegion', value: code })}
              />
            )}
          </ChartPanel>
        </div>

        <ChartPanel
          title={`Top ${TOP_FUNDING_COUNT} Funding Sources`}
          subtitle="Ranked by allocation amount"
          result={fundingResult}
          onRetry={retry}
          onReset={resetFilters}
        >
          {(data) => (
            <FundingCompositionChart
              data={data}
              onSelect={(code) => dispatch({ type: 'setFundingSource', value: code })}
            />
          )}
        </ChartPanel>

        <ChartPanel
          title="Exceptions"
          subtitle="Negative adjustments and the largest unattributed allocations"
          result={exceptionsResult}
          onRetry={retry}
          onReset={resetFilters}
        >
          {(data) => <ExceptionsTable data={data} />}
        </ChartPanel>

        <div className="overview-grid-full">
          <ExecutiveInsight summary={summary} />
        </div>
      </div>
    </div>
  );
}
