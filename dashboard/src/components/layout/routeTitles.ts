const ROUTE_TITLES: Record<string, string> = {
  '/': 'Overview',
  '/organizations': 'Organizations',
  '/regions': 'Regions',
  '/expenditures': 'Expenditures',
  '/funding': 'Funding Sources',
  '/data-quality': 'Data Quality',
  '/about': 'About the Data',
};

export function getRouteTitle(pathname: string): string {
  return ROUTE_TITLES[pathname] ?? 'Page Not Found';
}
