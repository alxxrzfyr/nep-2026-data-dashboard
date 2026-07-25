import type { DashboardFilters } from '../../state/filters/filterTypes.js';

/**
 * Closed set of column names allowed in dynamic SQL.
 * These are never derived from user input.
 */
export const DIMENSION_COLUMNS = {
  region: 'region_code',
  organization: 'org_uacs_code',
  fundingSource: 'funding_uacs_code',
  objectCode: 'object_uacs_code',
} as const;

export const SORT_COLUMNS = {
  amount_php: 'amount_php',
  code: 'code',
} as const;

export type DimensionColumn = (typeof DIMENSION_COLUMNS)[keyof typeof DIMENSION_COLUMNS];

/**
 * Build a WHERE clause with positional parameter placeholders ($1, $2, ...).
 * Returns the clause string and the ordered parameter values.
 * Filter values are never concatenated into SQL.
 */
export function buildParameterizedWhere(
  filters: DashboardFilters,
  extraConditions: string[] = [],
): { clause: string; params: unknown[] } {
  const conditions: string[] = [...extraConditions];
  const params: unknown[] = [];
  let paramIdx = 1;

  if (filters.regionCode !== null) {
    if (filters.regionCode === '__NOT_ATTRIBUTED__') {
      conditions.push('region_code IS NULL');
    } else {
      conditions.push(`region_code = $${paramIdx}`);
      params.push(filters.regionCode);
      paramIdx++;
    }
  }

  if (filters.organizationCode !== null) {
    if (filters.organizationCode === '__NOT_ATTRIBUTED__') {
      conditions.push('org_uacs_code IS NULL');
    } else {
      conditions.push(`org_uacs_code = $${paramIdx}`);
      params.push(filters.organizationCode);
      paramIdx++;
    }
  }

  if (filters.fundingSourceCode !== null) {
    conditions.push(`funding_uacs_code = $${paramIdx}`);
    params.push(filters.fundingSourceCode);
    paramIdx++;
  }

  if (filters.objectCode !== null) {
    conditions.push(`object_uacs_code = $${paramIdx}`);
    params.push(filters.objectCode);
    paramIdx++;
  }

  if (filters.amountClass !== null) {
    conditions.push(`amount_class = $${paramIdx}`);
    params.push(filters.amountClass);
  }

  const clause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return { clause, params };
}

/**
 * Build WHERE clause for queries that add extra static conditions
 * before the parameterized filter conditions.
 */
export function buildParameterizedWhereWithExtra(
  filters: DashboardFilters,
  extraConditions: string[],
): { clause: string; params: unknown[] } {
  return buildParameterizedWhere(filters, extraConditions);
}
