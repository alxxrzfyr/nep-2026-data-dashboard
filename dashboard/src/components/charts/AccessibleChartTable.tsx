import { useId, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import './AccessibleChartTable.css';

interface ChartTableRow {
  label: string;
  value: string;
  rawValue?: number;
  share?: string;
}

interface AccessibleChartTableProps {
  caption: string;
  rows: ChartTableRow[];
  /** When true, table is expanded by default */
  defaultExpanded?: boolean;
}

/**
 * Accessible data table alternative for charts.
 * Provides the same data in a keyboard-navigable, screen-reader-friendly format.
 * Expandable/collapsible to save space when the chart is the primary view.
 */
export function AccessibleChartTable({
  caption,
  rows,
  defaultExpanded = false,
}: AccessibleChartTableProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  // Generated per instance: the Overview page renders several of these panels, and
  // a shared static id would make every toggle point at the first table.
  const contentId = useId();

  if (rows.length === 0) return null;

  const hasShare = rows.some((row) => row.share);

  return (
    <div className="accessible-chart-table">
      <button
        className="accessible-chart-table-toggle"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        aria-controls={contentId}
      >
        {expanded ? (
          <ChevronUp size={14} aria-hidden="true" />
        ) : (
          <ChevronDown size={14} aria-hidden="true" />
        )}
        <span>{expanded ? 'Hide data table' : `Show data table (${rows.length} rows)`}</span>
      </button>

      {expanded && (
        <div id={contentId} className="accessible-chart-table-scroll">
          <table className="accessible-chart-table-content">
            <caption className="visually-hidden">{caption}</caption>
            <thead>
              <tr>
                <th scope="col">Category</th>
                <th scope="col" className="numeric-col">
                  Amount
                </th>
                {hasShare && (
                  <th scope="col" className="numeric-col">
                    Share
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label}>
                  <td>{row.label}</td>
                  <td className="numeric-col">{row.value}</td>
                  {hasShare && <td className="numeric-col">{row.share ?? ''}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
