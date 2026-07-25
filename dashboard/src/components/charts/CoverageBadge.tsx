import { formatPercentage, formatPhpCompact } from '../../data/labels/formatCurrency.js';

interface CoverageBadgeProps {
  label: string;
  coveragePct: number;
  attributedAmount: number;
  totalAmount: number;
}

/**
 * Displays data coverage and denominator information next to partial views.
 */
export function CoverageBadge({
  label,
  coveragePct,
  attributedAmount,
  totalAmount,
}: CoverageBadgeProps) {
  return (
    <span
      className="coverage-badge"
      aria-label={`${label}: ${formatPercentage(coveragePct)} of ${formatPhpCompact(totalAmount)} total`}
    >
      <span className="coverage-badge-label">{label}:</span>{' '}
      <span className="coverage-badge-value">{formatPercentage(coveragePct)}</span>
      <span className="coverage-badge-detail">
        {' '}
        ({formatPhpCompact(attributedAmount)} of {formatPhpCompact(totalAmount)})
      </span>
    </span>
  );
}
