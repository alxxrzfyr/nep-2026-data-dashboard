export interface DimensionLabels {
  schemaVersion: number;
  regions: Record<string, string>;
  organizations: Record<string, string>;
  fundingSources: Record<string, string>;
  objectCodes: Record<string, string>;
  provenance: Array<{
    dimension: string;
    sourceUrl: string;
    retrievedAt: string;
  }>;
}
