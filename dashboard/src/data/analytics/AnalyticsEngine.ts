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

/**
 * Analytics engine interface.
 * Feature components depend on this interface, not DuckDB-WASM directly.
 */
export interface AnalyticsEngine {
  initialize(): Promise<void>;
  getStatus(): AnalyticsStatus;
  getNationalSummary(filters: DashboardFilters): Promise<NationalSummary>;
  getTopOrganizations(filters: DashboardFilters, limit: number): Promise<RankedAllocation[]>;
  getRegionAllocations(filters: DashboardFilters): Promise<RankedAllocation[]>;
  getObjectComposition(filters: DashboardFilters, limit: number): Promise<CompositionResult>;
  getFundingComposition(filters: DashboardFilters, limit: number): Promise<CompositionResult>;
  getExceptions(filters: DashboardFilters): Promise<BudgetException[]>;
  getDimensionOptions(dimension: Dimension): Promise<DimensionOption[]>;
  dispose(): Promise<void>;
}
