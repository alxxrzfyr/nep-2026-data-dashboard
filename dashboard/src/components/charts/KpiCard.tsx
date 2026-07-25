import './ChartPanel.css';

interface KpiCardProps {
  label: string;
  value: string;
  exactValue?: string;
  context?: string;
}

export function KpiCard({ label, value, exactValue, context }: KpiCardProps) {
  return (
    <div className="kpi-card">
      <span className="kpi-card-label">{label}</span>
      <span className="kpi-card-value" aria-label={exactValue ?? value}>
        {value}
      </span>
      {context && <span className="kpi-card-context">{context}</span>}
    </div>
  );
}
