import type * as duckdb from '@duckdb/duckdb-wasm';
import * as arrow from 'apache-arrow';
import type {
  AnalyticsStatus,
  NationalSummary,
  RankedAllocation,
  CompositionResult,
  BudgetException,
  Dimension,
  DimensionOption,
} from '../../types/analytics.js';
import type { DashboardFilters } from '../../state/filters/filterTypes.js';
import type { DataQualityReport } from '../../types/qualityReport.js';
import type { DimensionLabels } from '../../types/dimensions.js';
import type { AnalyticsEngine } from './AnalyticsEngine.js';
import { initializeDuckDb, fetchQualityReport, fetchDimensionLabels } from './initializeDuckDb.js';
import { setDimensionLabels, resolveLabel } from '../labels/resolveLabel.js';
import {
  nationalSummaryQuery,
  topOrganizationsQuery,
  regionAllocationsQuery,
  objectCompositionQuery,
  fundingCompositionQuery,
  exceptionsNegativeQuery,
  exceptionsUnattributedQuery,
  dimensionOptionsQuery,
} from '../queries/queryCatalog.js';
import type { PreparedQuery } from '../queries/queryCatalog.js';
import type { InitializedDuckDb } from './initializeDuckDb.js';

export class DuckDbAnalyticsEngine implements AnalyticsEngine {
  private status: AnalyticsStatus = 'idle';
  private initialized: InitializedDuckDb | null = null;
  private qualityReport: DataQualityReport | null = null;

  getStatus(): AnalyticsStatus {
    return this.status;
  }

  getQualityReport(): DataQualityReport | null {
    return this.qualityReport;
  }

  async initialize(): Promise<void> {
    this.status = 'initializing';
    try {
      const qualityReport = await fetchQualityReport();
      this.qualityReport = qualityReport;

      const labelsData = (await fetchDimensionLabels()) as DimensionLabels;
      setDimensionLabels(labelsData);

      const init = await initializeDuckDb(qualityReport);
      this.initialized = init;
      this.status = 'ready';
    } catch (err) {
      this.status = 'error';
      throw err;
    }
  }

  private getConn(): duckdb.AsyncDuckDBConnection {
    if (!this.initialized) throw { type: 'query' as const, message: 'Engine not initialized' };
    return this.initialized.conn;
  }

  /**
   * Execute a prepared query safely using DuckDB-WASM prepared statements.
   * No raw filter values are concatenated into SQL.
   */
  private async execQuery(query: PreparedQuery): Promise<arrow.Table> {
    const conn = this.getConn();
    if (query.params.length === 0) {
      return conn.query(query.sql);
    }
    const stmt = await conn.prepare(query.sql);
    const result = await stmt.query(...query.params);
    await stmt.close();
    return result;
  }

  async getNationalSummary(filters: DashboardFilters): Promise<NationalSummary> {
    const result = await this.execQuery(nationalSummaryQuery(filters));
    const row = result.get(0)!;
    const totalAmountPhp = Number(row.total_amount_php);
    const orgAttributed = Number(row.org_attributed);
    const orgUnattributed = Number(row.org_unattributed);
    const regionAttributed = Number(row.region_attributed);
    const regionUnattributed = Number(row.region_unattributed);
    return {
      totalAmountPhp,
      rowCount: Number(row.row_count),
      positiveRows: Number(row.positive_rows),
      zeroRows: Number(row.zero_rows),
      negativeRows: Number(row.negative_rows),
      orgAttributedAmountPhp: orgAttributed,
      orgUnattributedAmountPhp: orgUnattributed,
      orgCoveragePct: totalAmountPhp > 0 ? (orgAttributed / totalAmountPhp) * 100 : 0,
      regionAttributedAmountPhp: regionAttributed,
      regionUnattributedAmountPhp: regionUnattributed,
      regionCoveragePct: totalAmountPhp > 0 ? (regionAttributed / totalAmountPhp) * 100 : 0,
    };
  }

  async getTopOrganizations(filters: DashboardFilters, limit: number): Promise<RankedAllocation[]> {
    const result = await this.execQuery(topOrganizationsQuery(filters, limit));
    // Get total for attributed orgs to compute shares
    const totalResult = await this.execQuery(topOrganizationsQuery(filters, 999999));
    let total = 0;
    for (let i = 0; i < totalResult.numRows; i++) {
      total += Number(totalResult.get(i)!.amount_php);
    }
    return mapRankedResults(result, total, 'organization');
  }

  async getRegionAllocations(filters: DashboardFilters): Promise<RankedAllocation[]> {
    const result = await this.execQuery(regionAllocationsQuery(filters));
    let total = 0;
    for (let i = 0; i < result.numRows; i++) {
      total += Number(result.get(i)!.amount_php);
    }
    return mapRankedResults(result, total, 'region');
  }

  async getObjectComposition(filters: DashboardFilters, limit: number): Promise<CompositionResult> {
    return this.getComposition(filters, limit, 'objectCode', objectCompositionQuery);
  }

  async getFundingComposition(
    filters: DashboardFilters,
    limit: number,
  ): Promise<CompositionResult> {
    return this.getComposition(filters, limit, 'fundingSource', fundingCompositionQuery);
  }

  private async getComposition(
    filters: DashboardFilters,
    limit: number,
    dimension: Dimension,
    queryFn: (f: DashboardFilters) => PreparedQuery,
  ): Promise<CompositionResult> {
    const result = await this.execQuery(queryFn(filters));

    // Aggregate by code, separating positive from zero/negative
    const codeMap = new Map<string, { positive: number; other: number }>();
    for (let i = 0; i < result.numRows; i++) {
      const row = result.get(i)!;
      const code = String(row.code);
      const amount = Number(row.amount_php);
      const amountClass = row.row_amount_class ? String(row.row_amount_class) : null;

      const entry = codeMap.get(code) ?? { positive: 0, other: 0 };
      if (amountClass === 'positive') {
        entry.positive += amount;
      } else {
        entry.other += amount;
      }
      codeMap.set(code, entry);
    }

    // Build ranked items from positive amounts only
    const positiveItems: Array<{ code: string; amountPhp: number }> = [];
    let totalPositive = 0;
    for (const [code, { positive }] of codeMap) {
      if (positive > 0) {
        positiveItems.push({ code, amountPhp: positive });
        totalPositive += positive;
      }
    }
    positiveItems.sort((a, b) => b.amountPhp - a.amountPhp || a.code.localeCompare(b.code));

    const topItems = positiveItems.slice(0, limit);
    const restItems = positiveItems.slice(limit);
    const otherAmountPhp = restItems.reduce((sum, r) => sum + r.amountPhp, 0);

    const items: RankedAllocation[] = topItems.map((item) => ({
      code: item.code,
      label: resolveLabel(dimension, item.code),
      amountPhp: item.amountPhp,
      sharePct: totalPositive > 0 ? (item.amountPhp / totalPositive) * 100 : 0,
    }));

    // Total includes all amounts (positive + zero + negative)
    let totalAll = 0;
    for (const { positive, other } of codeMap.values()) {
      totalAll += positive + other;
    }

    return {
      items,
      otherAmountPhp,
      otherSharePct: totalPositive > 0 ? (otherAmountPhp / totalPositive) * 100 : 0,
      totalAmountPhp: totalAll,
      denominatorAmountPhp: totalPositive,
    };
  }

  async getExceptions(filters: DashboardFilters): Promise<BudgetException[]> {
    const exceptions: BudgetException[] = [];

    // Negative adjustments
    const negResult = await this.execQuery(exceptionsNegativeQuery(filters));
    for (let i = 0; i < negResult.numRows; i++) {
      const row = negResult.get(i)!;
      exceptions.push({
        id: String(row.id),
        code: String(row.code),
        description: String(row.description),
        amountPhp: Number(row.amount_php),
        type: 'negative',
      });
    }

    // Largest unattributed allocations
    const unResult = await this.execQuery(exceptionsUnattributedQuery(filters));
    for (let i = 0; i < unResult.numRows; i++) {
      const row = unResult.get(i)!;
      exceptions.push({
        id: String(row.id),
        code: String(row.code),
        description: String(row.description),
        amountPhp: Number(row.amount_php),
        type: 'unattributed',
      });
    }

    return exceptions;
  }

  async getDimensionOptions(dimension: Dimension): Promise<DimensionOption[]> {
    const result = await this.execQuery(dimensionOptionsQuery(dimension));
    const options: DimensionOption[] = [];
    for (let i = 0; i < result.numRows; i++) {
      const row = result.get(i)!;
      const code = String(row.code);
      options.push({
        code,
        label: resolveLabel(dimension, code),
        amountPhp: Number(row.amount_php),
      });
    }
    return options;
  }

  async dispose(): Promise<void> {
    if (this.initialized) {
      await this.initialized.conn.close();
      await this.initialized.db.terminate();
      this.initialized = null;
    }
    this.status = 'disposed';
  }
}

function mapRankedResults(
  result: { numRows: number; get: (i: number) => Record<string, unknown> | null },
  total: number,
  dimension: Dimension,
): RankedAllocation[] {
  const items: RankedAllocation[] = [];
  for (let i = 0; i < result.numRows; i++) {
    const row = result.get(i)!;
    const code = String(row.code);
    const amountPhp = Number(row.amount_php);
    const label = code === '__NOT_ATTRIBUTED__' ? 'Not attributed' : resolveLabel(dimension, code);
    items.push({
      code,
      label,
      amountPhp,
      sharePct: total > 0 ? (amountPhp / total) * 100 : 0,
    });
  }
  return items;
}
