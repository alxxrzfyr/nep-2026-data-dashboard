import { useEffect, useState } from 'react';
import { PageHeader } from '../../components/layout/PageHeader.js';
import type { DataQualityReport } from '../../types/qualityReport.js';
import type { DimensionLabels } from '../../types/dimensions.js';
import { LoadingState } from '../../components/feedback/LoadingState.js';
import './AboutPage.css';

export function AboutPage() {
  const [report, setReport] = useState<DataQualityReport | null>(null);
  const [labels, setLabels] = useState<DimensionLabels | null>(null);

  useEffect(() => {
    fetch('/data/data_quality_report.json')
      .then((res) => res.json())
      .then(setReport)
      .catch(() => {});
    fetch('/data/dimension_labels.json')
      .then((res) => res.json())
      .then(setLabels)
      .catch(() => {});
  }, []);

  if (!report) {
    return (
      <div className="about-page">
        <PageHeader
          title="About the Data"
          description="Scope, method, source, units, and limitations"
        />
        <LoadingState message="Loading metadata..." />
      </div>
    );
  }

  return (
    <div className="about-page">
      <PageHeader
        title="About the Data"
        description="Scope, method, source, units, and limitations"
      />

      <section className="about-section" aria-labelledby="about-scope">
        <h2 id="about-scope" className="about-section-title">
          Scope
        </h2>
        <p>
          This dashboard presents the Philippine National Expenditure Program (NEP) for Fiscal Year
          2026, sourced from a public dataset archive containing 771,594 records across eight JSON
          batches.
        </p>
        <p>
          The dashboard displays only the 568,598 canonical detail rows that have both a funding
          source code and an expenditure object code. Summary-level rows (202,996) are used for
          reconciliation but excluded from all analytical views to prevent double counting.
        </p>
      </section>

      <section className="about-section" aria-labelledby="about-grain">
        <h2 id="about-grain" className="about-section-title">
          Canonical Grain
        </h2>
        <p>
          A canonical detail row is any source record that has both <code>funding_uacs_code</code>{' '}
          and <code>object_uacs_code</code> present. Summary rows have none of the four analytical
          dimension codes (organization, region, funding, object). Any other field-presence pattern
          would be rejected by the pipeline as an invalid row shape.
        </p>
      </section>

      <section className="about-section" aria-labelledby="about-units">
        <h2 id="about-units" className="about-section-title">
          Amount Scaling
        </h2>
        <p>
          The source archive stores amounts in raw integer units. Based on reconciliation with the
          officially published FY 2026 budget of approximately PHP 6.793 trillion, each raw unit
          represents PHP 1,000. The pipeline applies the transformation:
        </p>
        <pre className="about-code">amount_php = amount_raw x 1,000</pre>
        <p>
          The canonical detail raw total is 6,793,162,000. After scaling, the PHP total is
          6,793,162,000,000 (approximately PHP 6.793 trillion).
        </p>
      </section>

      <section className="about-section" aria-labelledby="about-attribution">
        <h2 id="about-attribution" className="about-section-title">
          Attribution Coverage
        </h2>
        <p>Not all detail rows can be attributed to a specific organization or region:</p>
        <ul className="about-list">
          <li>
            <strong>Organization coverage:</strong> 59.80% of the canonical amount can be attributed
            to a specific organization code. The remaining 40.20% has no organization code in the
            source data.
          </li>
          <li>
            <strong>Region coverage:</strong> 77.32% of the canonical amount can be attributed to a
            specific region code. The remaining 22.68% has no region code.
          </li>
        </ul>
        <p>
          Unattributed allocations are preserved as null values and displayed as "Not attributed" in
          charts and filters. They are never fabricated or dropped.
        </p>
      </section>

      <section className="about-section" aria-labelledby="about-labels">
        <h2 id="about-labels" className="about-section-title">
          Dimension Labels
        </h2>
        <p>
          The source archive provides UACS codes but not authoritative human-readable names. Labels
          are resolved from reviewed local reference files when available, with a deterministic
          fallback pattern (e.g., "Organization 010010000000") when no label exists.
        </p>
        <p>
          Labels are never inferred from free-text descriptions or code prefixes. The raw code is
          always visible in detail views and exports.
        </p>
        {labels && labels.provenance.length > 0 && (
          <div className="about-provenance">
            <h3 className="about-subsection-title">Label Provenance</h3>
            <table className="about-table">
              <thead>
                <tr>
                  <th scope="col">Dimension</th>
                  <th scope="col">Source</th>
                  <th scope="col">Retrieved</th>
                </tr>
              </thead>
              <tbody>
                {labels.provenance.map((p, i) => (
                  <tr key={i}>
                    <td>{p.dimension}</td>
                    <td className="about-url">{p.sourceUrl}</td>
                    <td>{p.retrievedAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="about-section" aria-labelledby="about-limitations">
        <h2 id="about-limitations" className="about-section-title">
          Limitations
        </h2>
        <ul className="about-list">
          <li>
            This dashboard reflects only the National Expenditure Program (NEP) 2026 proposed budget
            allocation data published by BetterGov Data (data.bettergov.ph). It does not include the
            enacted General Appropriations Act, later budget adjustments, or actual disbursement
            records, and no other government dataset has been cross-referenced or merged in.
          </li>
          <li>
            A low or missing figure for a specific region or organization reflects how this single
            source archive attributes that code, not a complete account of government presence or
            spending in that area. Coverage gaps in the source data are disclosed, not filled in.
          </li>
          <li>No year-over-year comparison is available. Only FY 2026 data is included.</li>
          <li>
            No geographic map is provided because no validated GeoJSON asset with region boundaries
            has been supplied.
          </li>
          <li>
            Organization and region views are partial. They cover 59.80% and 77.32% of the budget by
            amount, respectively. Totals shown on those pages do not represent 100% of national
            allocations.
          </li>
          <li>
            Dimension labels may be incomplete. When a reference file does not cover a code, the raw
            code is used as the display name.
          </li>
          <li>
            The amount unit interpretation (raw x 1,000 = PHP) is based on reconciliation with
            published totals, not an explicit declaration in the source data.
          </li>
        </ul>
      </section>

      <section className="about-section" aria-labelledby="about-source">
        <h2 id="about-source" className="about-section-title">
          Source and Method
        </h2>
        <p>
          Dataset source: BetterGov Data (data.bettergov.ph). The pipeline processes the archive
          using Node.js and DuckDB, validates all invariants, and exports a single Parquet file with
          SNAPPY compression. The browser loads this file into DuckDB-WASM and runs all queries
          locally with no backend API.
        </p>
        {report && (
          <div className="about-meta">
            <dl className="about-meta-list">
              <div>
                <dt>Archive</dt>
                <dd>{report.source.archiveName}</dd>
              </div>
              <div>
                <dt>Generated</dt>
                <dd>{report.generatedAt}</dd>
              </div>
              <div>
                <dt>Parquet SHA-256</dt>
                <dd className="about-hash">{report.output.parquetSha256}</dd>
              </div>
            </dl>
          </div>
        )}
      </section>
    </div>
  );
}
