import { createContext, useContext, useReducer, useMemo } from 'react';
import type { ReactNode, Dispatch } from 'react';
import type { DashboardFilters, FilterAction } from './filterTypes.js';
import { EMPTY_FILTERS } from './filterTypes.js';
import { filterReducer } from './filterReducer.js';

interface FilterContextValue {
  filters: DashboardFilters;
  dispatch: Dispatch<FilterAction>;
}

const FilterContext = createContext<FilterContextValue | null>(null);

export function useFilters(): FilterContextValue {
  const ctx = useContext(FilterContext);
  if (!ctx) throw new Error('useFilters must be used within FilterProvider');
  return ctx;
}

interface FilterProviderProps {
  children: ReactNode;
}

export function FilterProvider({ children }: FilterProviderProps) {
  const [filters, dispatch] = useReducer(filterReducer, EMPTY_FILTERS);

  const value = useMemo(() => ({ filters, dispatch }), [filters]);

  return <FilterContext.Provider value={value}>{children}</FilterContext.Provider>;
}
