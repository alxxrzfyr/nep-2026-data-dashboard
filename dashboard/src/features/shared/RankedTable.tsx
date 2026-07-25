import { useState, useMemo, useCallback, useId } from 'react';
import { Search, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { useAnalytics } from '../../app/providers.js';
import { useAnalyticsQuery } from '../../data/queries/useAnalyticsQuery.js';
import {
  formatPhpCompact,
  formatPhpExact,
  formatPercentage,
  formatCount,
} from '../../data/labels/formatCurrency.js';
import { exportTableAsCsv } from '../../data/export/exportCsv.js';
import type { Dimension, DimensionOption } from '../../types/analytics.js';
import './RankedTable.css';

interface RankedTableProps {
  dimension: Dimension;
  onSelect: (code: string) => void;
  selectedCode: string | null;
}

interface TableRow {
  code: string;
  label: string;
  amountPhp: number;
  sharePct: number;
}

const PAGE_SIZE = 20;

/** Complete searchable ranking for one dimension. The engine's catalog is not filter-aware. */
export function RankedTable({ dimension, onSelect, selectedCode }: RankedTableProps) {
  const { engine } = useAnalytics();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [exportError, setExportError] = useState<string | null>(null);
  const searchId = useId();

  const optionsResult = useAnalyticsQuery<DimensionOption[]>(
    () => engine.getDimensionOptions(dimension),
    [dimension],
  );

  const allRows: TableRow[] = useMemo(() => {
    if (optionsResult.status !== 'success') return [];
    const totalAmount = optionsResult.data.reduce((sum, row) => sum + row.amountPhp, 0);
    return optionsResult.data.map((row) => ({
      code: row.code,
      label: row.label,
      amountPhp: row.amountPhp,
      sharePct: totalAmount > 0 ? (row.amountPhp / totalAmount) * 100 : 0,
    }));
  }, [optionsResult]);

  const filteredRows = useMemo(() => {
    if (!search.trim()) return allRows;
    const needle = search.toLowerCase();
    return allRows.filter(
      (row) => row.label.toLowerCase().includes(needle) || row.code.toLowerCase().includes(needle),
    );
  }, [allRows, search]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const firstIndex = page * PAGE_SIZE;
  const pageRows = filteredRows.slice(firstIndex, firstIndex + PAGE_SIZE);

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(0);
  };

  const handleExport = useCallback(() => {
    setExportError(null);
    const dimName = dimensionLabel(dimension).replace(/s$/, '');
    const timestamp = new Date().toISOString().slice(0, 10);
    const filename = `${dimension}-allocations-${timestamp}.csv`;
    const error = exportTableAsCsv(filteredRows, dimName, filename);
    if (error) setExportError(error);
  }, [filteredRows, dimension]);

  if (optionsResult.status === 'loading' && !optionsResult.previous) {
    return (
      <section className="ranked-table-section" aria-label={`All ${dimensionLabel(dimension)}`}>
        <div className="ranked-table-loading" role="status">
          Loading the full {dimensionLabel(dimension).toLowerCase()} ranking
        </div>
      </section>
    );
  }

  return (
    <section className="ranked-table-section" aria-labelledby="ranked-table-heading">
      <div className="ranked-table-header">
        <div className="ranked-table-heading">
          <h2 id="ranked-table-heading" className="panel-title">
            All {dimensionLabel(dimension)}
          </h2>
          <p className="ranked-table-note">
            Ranked across the complete dataset. Global filters apply to the chart above, not to this
            ranking.
          </p>
        </div>
        <span className="ranked-table-count tabular-nums">
          {formatCount(filteredRows.length)} of {formatCount(allRows.length)}
        </span>
      </div>

      <div className="ranked-table-controls">
        <div className="ranked-table-search-field">
          <label className="ranked-table-search-label" htmlFor={searchId}>
            Search {dimensionLabel(dimension).toLowerCase()}
          </label>
          <div className="ranked-table-search">
            <Search size={15} aria-hidden="true" />
            <input
              id={searchId}
              type="search"
              placeholder="Name or code"
              value={search}
              onChange={(event) => handleSearch(event.target.value)}
            />
          </div>
        </div>
        <button className="ranked-table-export" onClick={handleExport}>
          <Download size={15} aria-hidden="true" />
          Export CSV
        </button>
      </div>

      {exportError && (
        <div className="ranked-table-export-error" role="alert">
          <span>Export failed: {exportError}</span>
          <button onClick={() => setExportError(null)}>Dismiss</button>
        </div>
      )}

      <div
        className="ranked-table-wrapper"
        tabIndex={0}
        role="group"
        aria-label="Table, scrollable"
      >
        <table className="ranked-table">
          <thead>
            <tr>
              <th scope="col" className="rank-col">
                Rank
              </th>
              <th scope="col">Name</th>
              <th scope="col" className="code-col">
                Code
              </th>
              <th scope="col" className="numeric-col">
                Amount
              </th>
              <th scope="col" className="numeric-col">
                Share
              </th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row, index) => {
              const isSelected = row.code === selectedCode;
              return (
                <tr key={row.code} className={isSelected ? 'selected' : ''}>
                  <td className="rank-col">{firstIndex + index + 1}</td>
                  <td className="name-col">
                    {/* A real button, not role="button" on the row, which stops it being a row. */}
                    <button
                      className="ranked-table-row-button"
                      onClick={() => onSelect(row.code)}
                      aria-pressed={isSelected}
                      title={row.label}
                    >
                      {row.label}
                    </button>
                  </td>
                  <td className="code-col">{row.code}</td>
                  <td className="numeric-col" title={formatPhpExact(row.amountPhp)}>
                    {formatPhpCompact(row.amountPhp)}
                  </td>
                  <td className="numeric-col">{formatPercentage(row.sharePct)}</td>
                </tr>
              );
            })}
            {pageRows.length === 0 && (
              <tr>
                <td colSpan={5} className="ranked-table-empty">
                  Nothing matches &ldquo;{search}&rdquo;. Clear the search to see the full ranking.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {filteredRows.length > 0 && (
        <div className="ranked-table-pagination">
          <span className="ranked-table-range tabular-nums">
            Showing {formatCount(firstIndex + 1)} to{' '}
            {formatCount(Math.min(firstIndex + PAGE_SIZE, filteredRows.length))} of{' '}
            {formatCount(filteredRows.length)}
          </span>
          <div className="ranked-table-pager">
            <button
              onClick={() => setPage((current) => Math.max(0, current - 1))}
              disabled={page === 0}
            >
              <ChevronLeft size={16} aria-hidden="true" />
              Previous
            </button>
            <span className="ranked-table-page-info tabular-nums">
              Page {formatCount(page + 1)} of {formatCount(totalPages)}
            </span>
            <button
              onClick={() => setPage((current) => Math.min(totalPages - 1, current + 1))}
              disabled={page >= totalPages - 1}
            >
              Next
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function dimensionLabel(dimension: Dimension): string {
  switch (dimension) {
    case 'organization':
      return 'Organizations';
    case 'region':
      return 'Regions';
    case 'fundingSource':
      return 'Funding Sources';
    case 'objectCode':
      return 'Expenditure Objects';
  }
}
