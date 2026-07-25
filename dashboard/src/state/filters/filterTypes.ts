export type AmountClass = 'positive' | 'zero' | 'negative';

export const NOT_ATTRIBUTED = Symbol('NOT_ATTRIBUTED');
export type NotAttributed = typeof NOT_ATTRIBUTED;

export interface DashboardFilters {
  regionCode: string | null;
  organizationCode: string | null;
  fundingSourceCode: string | null;
  objectCode: string | null;
  amountClass: AmountClass | null;
}

export type FilterAction =
  | { type: 'setRegion'; value: string | null | NotAttributed }
  | { type: 'setOrganization'; value: string | null | NotAttributed }
  | { type: 'setFundingSource'; value: string | null }
  | { type: 'setObjectCode'; value: string | null }
  | { type: 'setAmountClass'; value: AmountClass | null }
  | { type: 'reset' };

export const EMPTY_FILTERS: DashboardFilters = {
  regionCode: null,
  organizationCode: null,
  fundingSourceCode: null,
  objectCode: null,
  amountClass: null,
};

export function hasActiveFilters(filters: DashboardFilters): boolean {
  return (
    filters.regionCode !== null ||
    filters.organizationCode !== null ||
    filters.fundingSourceCode !== null ||
    filters.objectCode !== null ||
    filters.amountClass !== null
  );
}
