import type { DimensionLabels } from '../../types/dimensions.js';
import type { Dimension } from '../../types/analytics.js';

let labels: DimensionLabels | null = null;

export function setDimensionLabels(loaded: DimensionLabels): void {
  labels = loaded;
}

export function getDimensionLabels(): DimensionLabels | null {
  return labels;
}

export function resolveLabel(dimension: Dimension, code: string): string {
  if (!labels) return fallbackLabel(dimension, code);

  let map: Record<string, string> | undefined;
  switch (dimension) {
    case 'region':
      map = labels.regions;
      break;
    case 'organization':
      map = labels.organizations;
      break;
    case 'fundingSource':
      map = labels.fundingSources;
      break;
    case 'objectCode':
      map = labels.objectCodes;
      break;
  }

  return map?.[code] ?? fallbackLabel(dimension, code);
}

function fallbackLabel(dimension: Dimension, code: string): string {
  switch (dimension) {
    case 'region':
      return `Region ${code}`;
    case 'organization':
      return `Organization ${code}`;
    case 'fundingSource':
      return `Funding Source ${code}`;
    case 'objectCode':
      return `Object Code ${code}`;
  }
}
