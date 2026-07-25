import { describe, it, expect } from 'vitest';
import { buildParameterizedWhere } from './queryParameters.js';
import type { DashboardFilters } from '../../state/filters/filterTypes.js';
import { EMPTY_FILTERS } from '../../state/filters/filterTypes.js';

describe('buildParameterizedWhere', () => {
  it('returns empty clause and no params for empty filters', () => {
    const { clause, params } = buildParameterizedWhere(EMPTY_FILTERS);
    expect(clause).toBe('');
    expect(params).toEqual([]);
  });

  it('builds region filter with parameter binding', () => {
    const filters: DashboardFilters = { ...EMPTY_FILTERS, regionCode: '13' };
    const { clause, params } = buildParameterizedWhere(filters);
    expect(clause).toBe('WHERE region_code = $1');
    expect(params).toEqual(['13']);
  });

  it('builds NOT_ATTRIBUTED as IS NULL without parameter', () => {
    const filters: DashboardFilters = { ...EMPTY_FILTERS, regionCode: '__NOT_ATTRIBUTED__' };
    const { clause, params } = buildParameterizedWhere(filters);
    expect(clause).toBe('WHERE region_code IS NULL');
    expect(params).toEqual([]);
  });

  it('builds org NOT_ATTRIBUTED as IS NULL', () => {
    const filters: DashboardFilters = {
      ...EMPTY_FILTERS,
      organizationCode: '__NOT_ATTRIBUTED__',
    };
    const { clause, params } = buildParameterizedWhere(filters);
    expect(clause).toBe('WHERE org_uacs_code IS NULL');
    expect(params).toEqual([]);
  });

  it('builds multiple filters with correct parameter indices', () => {
    const filters: DashboardFilters = {
      regionCode: '05',
      organizationCode: '010010000000',
      fundingSourceCode: '01000000',
      objectCode: '5020100000',
      amountClass: 'positive',
    };
    const { clause, params } = buildParameterizedWhere(filters);
    expect(clause).toContain('region_code = $1');
    expect(clause).toContain('org_uacs_code = $2');
    expect(clause).toContain('funding_uacs_code = $3');
    expect(clause).toContain('object_uacs_code = $4');
    expect(clause).toContain('amount_class = $5');
    expect(params).toEqual(['05', '010010000000', '01000000', '5020100000', 'positive']);
  });

  it('adds extra conditions before filter params', () => {
    const filters: DashboardFilters = { ...EMPTY_FILTERS, amountClass: 'positive' };
    const { clause, params } = buildParameterizedWhere(filters, [
      "organization_attribution = 'attributed'",
    ]);
    expect(clause).toContain("organization_attribution = 'attributed'");
    expect(clause).toContain('amount_class = $1');
    expect(params).toEqual(['positive']);
  });

  it('never concatenates raw values into SQL', () => {
    const malicious: DashboardFilters = {
      ...EMPTY_FILTERS,
      regionCode: "'; DROP TABLE budget; --",
    };
    const { clause, params } = buildParameterizedWhere(malicious);
    // The value should be in params, not in the clause
    expect(clause).toBe('WHERE region_code = $1');
    expect(params).toEqual(["'; DROP TABLE budget; --"]);
    expect(clause).not.toContain('DROP');
  });
});
