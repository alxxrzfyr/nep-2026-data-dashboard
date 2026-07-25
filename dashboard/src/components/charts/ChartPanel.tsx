import { useId } from 'react';
import type { ReactNode } from 'react';
import type { AsyncResult } from '../../types/analytics.js';
import { ChartSkeleton } from '../feedback/ChartSkeleton.js';
import { ErrorState } from '../feedback/ErrorState.js';
import { EmptyState } from '../feedback/EmptyState.js';
import './ChartPanel.css';

interface ChartPanelProps<T> {
  title: string;
  subtitle?: string;
  /** Coverage or denominator badge shown at the end of the panel header. */
  meta?: ReactNode;
  result: AsyncResult<T>;
  onRetry?: () => void;
  onReset?: () => void;
  children: (data: T) => ReactNode;
}

export function ChartPanel<T>({
  title,
  subtitle,
  meta,
  result,
  onRetry,
  onReset,
  children,
}: ChartPanelProps<T>) {
  // Not derived from the title: aria-labelledby reads spaces as a list of separate ids.
  const headingId = useId();

  return (
    <section className="chart-panel" aria-labelledby={headingId}>
      <div className="chart-panel-header">
        <div className="chart-panel-heading">
          <h2 className="chart-panel-title" id={headingId}>
            {title}
          </h2>
          {subtitle && <p className="chart-panel-subtitle">{subtitle}</p>}
        </div>
        {meta && <div className="chart-panel-meta">{meta}</div>}
      </div>
      <div className="chart-panel-content">
        {result.status === 'idle' && <ChartSkeleton />}
        {result.status === 'loading' && !result.previous && <ChartSkeleton />}
        {result.status === 'loading' && result.previous && (
          <>
            <span className="chart-panel-updating" aria-live="polite">
              Updating
            </span>
            {children(result.previous)}
          </>
        )}
        {result.status === 'success' && children(result.data)}
        {result.status === 'empty' && <EmptyState onReset={onReset} />}
        {result.status === 'error' && <ErrorState error={result.error} onRetry={onRetry} />}
      </div>
    </section>
  );
}
