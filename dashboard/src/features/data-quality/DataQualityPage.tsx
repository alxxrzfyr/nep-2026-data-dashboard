import { useEffect, useState } from 'react';
import { PageHeader } from '../../components/layout/PageHeader.js';
import { formatCount, formatPercentage } from '../../data/labels/formatCurrency.js';
import type { DataQualityReport } from '../../types/qualityReport.js';
import { LoadingState } from '../../components/feedback/LoadingState.js';
import { ErrorState } from '../../components/feedback/ErrorState.js';
import './DataQualityPage.css';

export function DataQualityPage() {
  const [report, setReport] = useState<DataQualityReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/data/data_quality_report.json')
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load: ${res.status}`);
        return res.json();
      })
      .then((data: DataQualityReport) => setReport(data))
      .catch((err: Error) => setError(err.message));
  }, []);

  if (error) {
    return (
      <div className="dq-page">
        <PageHeader title="Data Quality" description="Pipeline audit and reconciliation evidence" />
        <ErrorState error={{ type: 'asset', message: error }} />
      </div>
    );
  }

  if (!report) {
    return (
      <div className="dq-page">
        <PageHeader title="Data Quality" description="Pipeline audit and reconciliation evidence" />
        <LoadingState message="Loading quality report..." />
      </div>
    );
  }

  const summaryRaw = BigInt(report.amounts.summaryRawTotal);
  const detailRaw = BigInt(report.amounts.detailRawTotal);
  const detailPhp = BigInt(report.amounts.detailPhpTotal);
  const reconciled = summaryRaw === detailRaw;

  return (
    <div className="dq-page">
      <PageHeader title="Data Quality" description="Pipeline audit and reconciliation evidence" />

      {/* Source row flow */}
      <section className="dq-section" aria-labelledby="dq-flow">
        <h2 id="dq-flow" className="dq-section-title">
          Source-to-Output Row Flow
        </h2>
        <div className="dq-flow-grid">
          <FlowCard label="Source Rows Audited" value={formatCount(report.source.sourceRows)} />
          <FlowCard
            label="Summary Rows"
            value={formatCount(report.classification.summaryRows)}
            detail="Reconciled but excluded from dashboard"
          />
          <FlowCard
            label="Detail Rows Exported"
            value={formatCount(report.classification.detailRows)}
            highlight
          />
          <FlowCard label="Invalid Rows" value={formatCount(report.classification.invalidRows)} />
        </div>
      </section>

      {/* Reconciliation */}
      <section className="dq-section" aria-labelledby="dq-recon">
        <h2 id="dq-recon" className="dq-section-title">
          Summary/Detail Reconciliation
        </h2>
        <div className="dq-recon-status" data-status={reconciled ? 'pass' : 'fail'}>
          {reconciled ? 'Reconciled' : 'MISMATCH'}
        </div>
        <table className="dq-table">
          <thead>
            <tr>
              <th scope="col">Measure</th>
              <th scope="col" className="numeric-col">
                Value
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Summary raw total</td>
              <td className="numeric-col">{summaryRaw.toLocaleString()}</td>
            </tr>
            <tr>
              <td>Detail raw total</td>
              <td className="numeric-col">{detailRaw.toLocaleString()}</td>
            </tr>
            <tr>
              <td>Detail PHP total (raw x {formatCount(report.amounts.scaleToPhp)})</td>
              <td className="numeric-col">{detailPhp.toLocaleString()}</td>
            </tr>
            <tr>
              <td>Scale factor</td>
              <td className="numeric-col">{formatCount(report.amounts.scaleToPhp)}</td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Amount classes */}
      <section className="dq-section" aria-labelledby="dq-amounts">
        <h2 id="dq-amounts" className="dq-section-title">
          Amount Classes
        </h2>
        <div className="dq-amount-grid">
          <div>
            <h3 className="dq-subsection-title">Source (all 771,594 rows)</h3>
            <table className="dq-table">
              <thead>
                <tr>
                  <th scope="col">Class</th>
                  <th scope="col" className="numeric-col">
                    Count
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Positive</td>
                  <td className="numeric-col">
                    {formatCount(report.amounts.sourceAmountClasses.positiveRows)}
                  </td>
                </tr>
                <tr>
                  <td>Zero</td>
                  <td className="numeric-col">
                    {formatCount(report.amounts.sourceAmountClasses.zeroRows)}
                  </td>
                </tr>
                <tr>
                  <td>Negative</td>
                  <td className="numeric-col text-danger">
                    {formatCount(report.amounts.sourceAmountClasses.negativeRows)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div>
            <h3 className="dq-subsection-title">Detail (568,598 exported rows)</h3>
            <table className="dq-table">
              <thead>
                <tr>
                  <th scope="col">Class</th>
                  <th scope="col" className="numeric-col">
                    Count
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Positive</td>
                  <td className="numeric-col">
                    {formatCount(report.amounts.detailAmountClasses.positiveRows)}
                  </td>
                </tr>
                <tr>
                  <td>Zero</td>
                  <td className="numeric-col">
                    {formatCount(report.amounts.detailAmountClasses.zeroRows)}
                  </td>
                </tr>
                <tr>
                  <td>Negative</td>
                  <td className="numeric-col text-danger">
                    {formatCount(report.amounts.detailAmountClasses.negativeRows)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Field missingness */}
      <section className="dq-section" aria-labelledby="dq-missing">
        <h2 id="dq-missing" className="dq-section-title">
          Field Missingness
        </h2>
        <table className="dq-table">
          <thead>
            <tr>
              <th scope="col">Field</th>
              <th scope="col" className="numeric-col">
                Missing Count
              </th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(report.quality.missingByField).map(([field, count]) => (
              <tr key={field}>
                <td>
                  <code>{field}</code>
                </td>
                <td className="numeric-col">{formatCount(count)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Attribution coverage */}
      <section className="dq-section" aria-labelledby="dq-coverage">
        <h2 id="dq-coverage" className="dq-section-title">
          Attribution Coverage
        </h2>
        <table className="dq-table">
          <thead>
            <tr>
              <th scope="col">Dimension</th>
              <th scope="col" className="numeric-col">
                Amount Coverage
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Organization</td>
              <td className="numeric-col">
                {formatPercentage(report.quality.organizationCoverageAmountPct)}
              </td>
            </tr>
            <tr>
              <td>Region</td>
              <td className="numeric-col">
                {formatPercentage(report.quality.regionCoverageAmountPct)}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Source batches */}
      <section className="dq-section" aria-labelledby="dq-batches">
        <h2 id="dq-batches" className="dq-section-title">
          Source Batches
        </h2>
        <table className="dq-table">
          <thead>
            <tr>
              <th scope="col">Batch</th>
              <th scope="col" className="numeric-col">
                Rows
              </th>
            </tr>
          </thead>
          <tbody>
            {report.source.batches.map((batch) => (
              <tr key={batch.name}>
                <td>
                  <code>{batch.name}</code>
                </td>
                <td className="numeric-col">{formatCount(batch.rows)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Output artifact */}
      <section className="dq-section" aria-labelledby="dq-output">
        <h2 id="dq-output" className="dq-section-title">
          Output Artifact
        </h2>
        <table className="dq-table">
          <thead>
            <tr>
              <th scope="col">Property</th>
              <th scope="col">Value</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Parquet rows</td>
              <td className="numeric-col">{formatCount(report.output.parquetRows)}</td>
            </tr>
            <tr>
              <td>Parquet size</td>
              <td className="numeric-col">
                {(report.output.parquetBytes / 1024 / 1024).toFixed(2)} MB
              </td>
            </tr>
            <tr>
              <td>SHA-256</td>
              <td>
                <code className="dq-hash">{report.output.parquetSha256}</code>
              </td>
            </tr>
            <tr>
              <td>Generated</td>
              <td>{report.generatedAt}</td>
            </tr>
            <tr>
              <td>Duplicate IDs</td>
              <td className="numeric-col">{formatCount(report.quality.duplicateIds)}</td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Why not 13.5T */}
      <section className="dq-section dq-explainer" aria-labelledby="dq-why">
        <h2 id="dq-why" className="dq-section-title">
          Why the metadata total must not be used
        </h2>
        <p>
          The source archive contains both summary rows (202,996) and detail rows (568,598). Summing
          all rows produces 13,586,324,000 in raw units, which is exactly double the canonical
          budget total. This happens because summary rows are a separate aggregation of the same
          underlying allocations.
        </p>
        <p>
          The dashboard uses only the 568,598 canonical detail rows. The summary rows are audited
          for reconciliation (both must independently total 6,793,162,000 raw units) but are
          excluded from all charts, tables, and filters.
        </p>
        <p>
          The correct national budget total for FY 2026 is PHP 6,793,162,000,000 (approximately PHP
          6.793 trillion), derived by multiplying the canonical raw total by the documented scale
          factor of 1,000.
        </p>
      </section>
    </div>
  );
}

function FlowCard({
  label,
  value,
  detail,
  highlight,
}: {
  label: string;
  value: string;
  detail?: string;
  highlight?: boolean;
}) {
  return (
    <div className={`dq-flow-card ${highlight ? 'highlight' : ''}`}>
      <span className="dq-flow-label">{label}</span>
      <span className="dq-flow-value">{value}</span>
      {detail && <span className="dq-flow-detail">{detail}</span>}
    </div>
  );
}
