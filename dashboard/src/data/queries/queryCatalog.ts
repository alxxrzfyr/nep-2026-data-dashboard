/**
 * Fixed SQL query definitions for the analytics engine.
 * All queries use positional parameters ($1, $2, ...) for filter values.
 * Column names and sort expressions come from closed TypeScript enums.
 * No user-entered text is concatenated into SQL.
 */

import type { DashboardFilters } from '../../state/filters/filterTypes.js';
import { buildParameterizedWhere, DIMENSION_COLUMNS } from './queryParameters.js';
import type { Dimension } from '../../types/analytics.js';

export interface PreparedQuery {
  sql: string;
  params: unknown[];
}

export function nationalSummaryQuery(filters: DashboardFilters): PreparedQuery {
  const { clause, params } = buildParameterizedWhere(filters);
  return {
    sql: `
      SELECT
        COALESCE(SUM(amount_php), 0)::BIGINT AS total_amount_php,
        COUNT(*)::INTEGER AS row_count,
        COUNT(CASE WHEN amount_class = 'positive' THEN 1 END)::INTEGER AS positive_rows,
        COUNT(CASE WHEN amount_class = 'zero' THEN 1 END)::INTEGER AS zero_rows,
        COUNT(CASE WHEN amount_class = 'negative' THEN 1 END)::INTEGER AS negative_rows,
        COALESCE(SUM(CASE WHEN organization_attribution = 'attributed' THEN amount_php ELSE 0 END), 0)::BIGINT AS org_attributed,
        COALESCE(SUM(CASE WHEN organization_attribution = 'not_attributed' THEN amount_php ELSE 0 END), 0)::BIGINT AS org_unattributed,
        COALESCE(SUM(CASE WHEN region_attribution = 'attributed' THEN amount_php ELSE 0 END), 0)::BIGINT AS region_attributed,
        COALESCE(SUM(CASE WHEN region_attribution = 'not_attributed' THEN amount_php ELSE 0 END), 0)::BIGINT AS region_unattributed
      FROM budget
      ${clause}
    `,
    params,
  };
}

export function topOrganizationsQuery(filters: DashboardFilters, limit: number): PreparedQuery {
  const { clause, params } = buildParameterizedWhere(filters, [
    "organization_attribution = 'attributed'",
  ]);
  return {
    sql: `
      SELECT
        org_uacs_code AS code,
        SUM(amount_php)::BIGINT AS amount_php
      FROM budget
      ${clause}
      GROUP BY org_uacs_code
      ORDER BY amount_php DESC, org_uacs_code ASC
      LIMIT ${limit}
    `,
    params,
  };
}

export function regionAllocationsQuery(filters: DashboardFilters): PreparedQuery {
  const { clause, params } = buildParameterizedWhere(filters);
  return {
    sql: `
      SELECT
        COALESCE(region_code, '__NOT_ATTRIBUTED__') AS code,
        SUM(amount_php)::BIGINT AS amount_php
      FROM budget
      ${clause}
      GROUP BY COALESCE(region_code, '__NOT_ATTRIBUTED__')
      ORDER BY amount_php DESC, code ASC
    `,
    params,
  };
}

export function objectCompositionQuery(filters: DashboardFilters): PreparedQuery {
  const { clause, params } = buildParameterizedWhere(filters);
  return {
    sql: `
      SELECT
        object_uacs_code AS code,
        SUM(amount_php)::BIGINT AS amount_php,
        amount_class AS row_amount_class
      FROM budget
      ${clause}
      GROUP BY object_uacs_code, amount_class
      ORDER BY amount_php DESC, object_uacs_code ASC
    `,
    params,
  };
}

export function fundingCompositionQuery(filters: DashboardFilters): PreparedQuery {
  const { clause, params } = buildParameterizedWhere(filters);
  return {
    sql: `
      SELECT
        funding_uacs_code AS code,
        SUM(amount_php)::BIGINT AS amount_php,
        amount_class AS row_amount_class
      FROM budget
      ${clause}
      GROUP BY funding_uacs_code, amount_class
      ORDER BY amount_php DESC, funding_uacs_code ASC
    `,
    params,
  };
}

export function exceptionsNegativeQuery(filters: DashboardFilters): PreparedQuery {
  const { clause, params } = buildParameterizedWhere(filters, ["amount_class = 'negative'"]);
  return {
    sql: `
      SELECT id, COALESCE(org_uacs_code, '') AS code, description, amount_php::BIGINT AS amount_php
      FROM budget
      ${clause}
      ORDER BY amount_php ASC
      LIMIT 10
    `,
    params,
  };
}

export function exceptionsUnattributedQuery(filters: DashboardFilters): PreparedQuery {
  const { clause, params } = buildParameterizedWhere(filters, [
    "organization_attribution = 'not_attributed'",
    "amount_class = 'positive'",
  ]);
  return {
    sql: `
      SELECT id, COALESCE(org_uacs_code, '') AS code, description, amount_php::BIGINT AS amount_php
      FROM budget
      ${clause}
      ORDER BY amount_php DESC
      LIMIT 5
    `,
    params,
  };
}

export function dimensionOptionsQuery(dimension: Dimension): PreparedQuery {
  const column = DIMENSION_COLUMNS[dimension];
  return {
    sql: `
      SELECT ${column} AS code, SUM(amount_php)::BIGINT AS amount_php
      FROM budget
      WHERE ${column} IS NOT NULL
      GROUP BY ${column}
      ORDER BY amount_php DESC, ${column} ASC
    `,
    params: [],
  };
}

export function dimensionDetailQuery(dimension: Dimension, code: string): PreparedQuery {
  const column = DIMENSION_COLUMNS[dimension];
  return {
    sql: `
      SELECT
        ${column} AS code,
        SUM(amount_php)::BIGINT AS total_amount_php,
        COUNT(*)::INTEGER AS row_count
      FROM budget
      WHERE ${column} = $1
      GROUP BY ${column}
    `,
    params: [code],
  };
}

export function rankedTableQuery(
  dimension: Dimension,
  filters: DashboardFilters,
  limit: number,
  offset: number,
): PreparedQuery {
  const column = DIMENSION_COLUMNS[dimension];
  const { clause, params } = buildParameterizedWhere(filters, [`${column} IS NOT NULL`]);
  return {
    sql: `
      SELECT ${column} AS code, SUM(amount_php)::BIGINT AS amount_php, COUNT(*)::INTEGER AS row_count
      FROM budget
      ${clause}
      GROUP BY ${column}
      ORDER BY amount_php DESC, ${column} ASC
      LIMIT ${limit} OFFSET ${offset}
    `,
    params,
  };
}
