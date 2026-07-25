import { formatPhpExact } from '../../data/labels/formatCurrency.js';
import type { BudgetException } from '../../types/analytics.js';
import './ExceptionsTable.css';

interface ExceptionsTableProps {
  data: BudgetException[];
}

/** Negative adjustments and largest unattributed allocations, as a table (DESIGN.md 9.6). */
export function ExceptionsTable({ data }: ExceptionsTableProps) {
  const negativeItems = data.filter((row) => row.type === 'negative');
  const unattributedItems = data.filter((row) => row.type === 'unattributed');

  if (negativeItems.length === 0 && unattributedItems.length === 0) {
    return (
      <p className="exceptions-empty">
        No negative adjustments or unattributed allocations match the current filters.
      </p>
    );
  }

  return (
    <div className="exceptions-panel">
      {negativeItems.length > 0 && (
        <section className="exceptions-section" aria-labelledby="exceptions-negative">
          <h3 id="exceptions-negative" className="exceptions-section-title">
            Negative adjustments
          </h3>
          <table className="exceptions-table">
            <thead>
              <tr>
                <th scope="col">Description</th>
                <th scope="col" className="numeric-col">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {negativeItems.map((item) => (
                <tr key={item.id}>
                  <td>
                    <span className="exceptions-desc" title={item.description}>
                      {item.description}
                    </span>
                    {item.code && <span className="exceptions-code">{item.code}</span>}
                  </td>
                  <td className="numeric-col exceptions-amount-negative">
                    {formatPhpExact(item.amountPhp)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {unattributedItems.length > 0 && (
        <section className="exceptions-section" aria-labelledby="exceptions-unattributed">
          <h3 id="exceptions-unattributed" className="exceptions-section-title">
            Largest unattributed allocations
          </h3>
          <table className="exceptions-table">
            <thead>
              <tr>
                <th scope="col">Description</th>
                <th scope="col" className="numeric-col">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {unattributedItems.map((item) => (
                <tr key={item.id}>
                  <td>
                    <span className="exceptions-desc" title={item.description}>
                      {item.description}
                    </span>
                  </td>
                  <td className="numeric-col">{formatPhpExact(item.amountPhp)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
