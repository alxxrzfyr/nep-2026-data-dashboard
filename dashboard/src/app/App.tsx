import { AnalyticsProvider } from './providers.js';
import { FilterProvider } from '../state/filters/FilterProvider.js';
import { AppRoutes } from './routes.js';

export function App() {
  return (
    <AnalyticsProvider>
      <FilterProvider>
        <AppRoutes />
      </FilterProvider>
    </AnalyticsProvider>
  );
}
