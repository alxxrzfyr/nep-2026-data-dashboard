import { lazy, Suspense } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell.js';
import { PageHeader } from '../components/layout/PageHeader.js';
import { LoadingState } from '../components/feedback/LoadingState.js';
import './routes.css';

// Lazy-load feature routes for code splitting
const OverviewPage = lazy(() =>
  import('../features/overview/OverviewPage.js').then((m) => ({ default: m.OverviewPage })),
);
const OrganizationsPage = lazy(() =>
  import('../features/organizations/OrganizationsPage.js').then((m) => ({
    default: m.OrganizationsPage,
  })),
);
const RegionsPage = lazy(() =>
  import('../features/regions/RegionsPage.js').then((m) => ({ default: m.RegionsPage })),
);
const ExpendituresPage = lazy(() =>
  import('../features/expenditures/ExpendituresPage.js').then((m) => ({
    default: m.ExpendituresPage,
  })),
);
const FundingPage = lazy(() =>
  import('../features/funding/FundingPage.js').then((m) => ({ default: m.FundingPage })),
);
const DataQualityPage = lazy(() =>
  import('../features/data-quality/DataQualityPage.js').then((m) => ({
    default: m.DataQualityPage,
  })),
);
const AboutPage = lazy(() =>
  import('../features/about/AboutPage.js').then((m) => ({ default: m.AboutPage })),
);

function PageSuspense({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<LoadingState message="Loading page..." />}>{children}</Suspense>;
}

function NotFound() {
  return (
    <div className="not-found-page">
      <PageHeader
        title="Page not found"
        description="This route does not exist in the dashboard."
        status={null}
      />
      <div className="panel">
        <p className="text-muted">
          Check the address, or return to the <Link to="/">Overview</Link>.
        </p>
      </div>
    </div>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route
          path="/"
          element={
            <PageSuspense>
              <OverviewPage />
            </PageSuspense>
          }
        />
        <Route
          path="/organizations"
          element={
            <PageSuspense>
              <OrganizationsPage />
            </PageSuspense>
          }
        />
        <Route
          path="/regions"
          element={
            <PageSuspense>
              <RegionsPage />
            </PageSuspense>
          }
        />
        <Route
          path="/expenditures"
          element={
            <PageSuspense>
              <ExpendituresPage />
            </PageSuspense>
          }
        />
        <Route
          path="/funding"
          element={
            <PageSuspense>
              <FundingPage />
            </PageSuspense>
          }
        />
        <Route
          path="/data-quality"
          element={
            <PageSuspense>
              <DataQualityPage />
            </PageSuspense>
          }
        />
        <Route
          path="/about"
          element={
            <PageSuspense>
              <AboutPage />
            </PageSuspense>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
