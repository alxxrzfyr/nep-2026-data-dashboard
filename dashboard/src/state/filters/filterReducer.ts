import type { DashboardFilters, FilterAction } from './filterTypes.js';
import { NOT_ATTRIBUTED, EMPTY_FILTERS } from './filterTypes.js';

export function filterReducer(state: DashboardFilters, action: FilterAction): DashboardFilters {
  switch (action.type) {
    case 'setRegion':
      if (action.value === null) return { ...state, regionCode: null };
      if (action.value === NOT_ATTRIBUTED) return { ...state, regionCode: '__NOT_ATTRIBUTED__' };
      return { ...state, regionCode: action.value as string };

    case 'setOrganization':
      if (action.value === null) return { ...state, organizationCode: null };
      if (action.value === NOT_ATTRIBUTED)
        return { ...state, organizationCode: '__NOT_ATTRIBUTED__' };
      return { ...state, organizationCode: action.value as string };

    case 'setFundingSource':
      return { ...state, fundingSourceCode: action.value };

    case 'setObjectCode':
      return { ...state, objectCode: action.value };

    case 'setAmountClass':
      return { ...state, amountClass: action.value };

    case 'reset':
      return EMPTY_FILTERS;

    default:
      return state;
  }
}
