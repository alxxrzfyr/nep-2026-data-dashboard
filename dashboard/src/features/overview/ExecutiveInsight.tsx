import {
  formatPhpCompact,
  formatPercentage,
  formatCount,
} from '../../data/labels/formatCurrency.js';
import type { NationalSummary } from '../../types/analytics.js';
import './ExecutiveInsight.css';

interface ExecutiveInsightProps {
  summary: NationalSummary | null;
}

/** Deterministic summary built from query results with sentence templates, not a model. */
export function ExecutiveInsight({ summary }: ExecutiveInsightProps) {
  return (
    <section className="panel executive-insight" aria-labelledby="executive-insight-heading">
      <h2 id="executive-insight-heading" className="panel-title">
        Executive summary
      </h2>
      {summary ? (
        <p className="executive-insight-body">
          {buildBudgetSentence(summary)} {buildCoverageSentence(summary)}{' '}
          {buildExceptionSentence(summary)}
        </p>
      ) : (
        <div className="executive-insight-placeholder" role="status">
          <span className="visually-hidden">Preparing the executive summary</span>
          <span className="skeleton executive-insight-line" aria-hidden="true" />
          <span
            className="skeleton executive-insight-line executive-insight-line-short"
            aria-hidden="true"
          />
        </div>
      )}
    </section>
  );
}

function buildBudgetSentence(summary: NationalSummary): string {
  return `The filtered view covers ${formatPhpCompact(summary.totalAmountPhp)} across ${formatCount(summary.rowCount)} individual allocations.`;
}

function buildCoverageSentence(summary: NationalSummary): string {
  return `Organization attribution accounts for ${formatPercentage(summary.orgCoveragePct)} of this total, while regional attribution covers ${formatPercentage(summary.regionCoveragePct)}.`;
}

function buildExceptionSentence(summary: NationalSummary): string {
  if (summary.negativeRows > 0) {
    return `The dataset includes ${formatCount(summary.negativeRows)} negative adjustment${summary.negativeRows === 1 ? '' : 's'} and ${formatCount(summary.zeroRows)} zero-valued allocation${summary.zeroRows === 1 ? '' : 's'}.`;
  }
  if (summary.zeroRows > 0) {
    return `The dataset includes ${formatCount(summary.zeroRows)} zero-valued allocation${summary.zeroRows === 1 ? '' : 's'} and no negative adjustments.`;
  }
  return 'All allocations in this view have positive values.';
}
