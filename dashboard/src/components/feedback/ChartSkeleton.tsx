import './ChartSkeleton.css';

interface ChartSkeletonProps {
  /** Number of placeholder rows. Match the chart's expected category count. */
  rows?: number;
}

/** Reserves a loaded chart's footprint so the panel does not shift when data arrives. */
export function ChartSkeleton({ rows = 7 }: ChartSkeletonProps) {
  return (
    <div className="chart-skeleton" role="status" aria-live="polite">
      <span className="visually-hidden">Loading chart data</span>
      {Array.from({ length: rows }, (_, index) => (
        <div className="chart-skeleton-row" key={index} aria-hidden="true">
          <span className="skeleton chart-skeleton-label" />
          <span className="skeleton chart-skeleton-bar" style={{ width: `${92 - index * 9}%` }} />
        </div>
      ))}
    </div>
  );
}
