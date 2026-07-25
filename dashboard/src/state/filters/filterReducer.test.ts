import { describe, it, expect } from 'vitest';
import { filterReducer } from './filterReducer.js';
import { EMPTY_FILTERS, NOT_ATTRIBUTED } from './filterTypes.js';
import type { DashboardFilters } from './filterTypes.js';

describe('filterReducer', () => {
  it('starts with all null filters', () => {
    expect(EMPTY_FILTERS.regionCode).toBeNull();
    expect(EMPTY_FILTERS.organizationCode).toBeNull();
    expect(EMPTY_FILTERS.fundingSourceCode).toBeNull();
    expect(EMPTY_FILTERS.objectCode).toBeNull();
    expect(EMPTY_FILTERS.amountClass).toBeNull();
  });

  it('sets a region code', () => {
    const state = filterReducer(EMPTY_FILTERS, { type: 'setRegion', value: '13' });
    expect(state.regionCode).toBe('13');
  });

  it('sets region to NOT_ATTRIBUTED sentinel', () => {
    const state = filterReducer(EMPTY_FILTERS, { type: 'setRegion', value: NOT_ATTRIBUTED });
    expect(state.regionCode).toBe('__NOT_ATTRIBUTED__');
  });

  it('sets organization to NOT_ATTRIBUTED sentinel', () => {
    const state = filterReducer(EMPTY_FILTERS, {
      type: 'setOrganization',
      value: NOT_ATTRIBUTED,
    });
    expect(state.organizationCode).toBe('__NOT_ATTRIBUTED__');
  });

  it('clears a filter by setting null', () => {
    const withRegion = filterReducer(EMPTY_FILTERS, { type: 'setRegion', value: '05' });
    const cleared = filterReducer(withRegion, { type: 'setRegion', value: null });
    expect(cleared.regionCode).toBeNull();
  });

  it('resets all filters', () => {
    const state: DashboardFilters = {
      regionCode: '13',
      organizationCode: '010010000000',
      fundingSourceCode: '01000000',
      objectCode: '5020100000',
      amountClass: 'positive',
    };
    const reset = filterReducer(state, { type: 'reset' });
    expect(reset).toEqual(EMPTY_FILTERS);
  });

  it('sets amount class', () => {
    const state = filterReducer(EMPTY_FILTERS, { type: 'setAmountClass', value: 'negative' });
    expect(state.amountClass).toBe('negative');
  });

  it('preserves other filters when one changes', () => {
    const state: DashboardFilters = {
      regionCode: '05',
      organizationCode: null,
      fundingSourceCode: '01000000',
      objectCode: null,
      amountClass: null,
    };
    const next = filterReducer(state, { type: 'setObjectCode', value: '5020100000' });
    expect(next.regionCode).toBe('05');
    expect(next.fundingSourceCode).toBe('01000000');
    expect(next.objectCode).toBe('5020100000');
  });
});
