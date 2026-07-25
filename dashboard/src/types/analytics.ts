/**
 * Discriminated union for async data states.
 * Every component backed by async data renders all states explicitly.
 */
export type AsyncResult<T> =
  | { status: 'idle' }
  | { status: 'loading'; previous?: T }
  | { status: 'success'; data: T; durationMs: number }
  | { status: 'empty'; durationMs: number }
  | { status: 'error'; error: AnalyticsError; previous?: T };

export interface AnalyticsError {
  type: 'initialization' | 'asset' | 'integrity' | 'query' | 'disposal';
  message: string;
  details?: Record<string, unknown>;
}

export type AnalyticsStatus = 'idle' | 'initializing' | 'ready' | 'error' | 'disposed';

export interface NationalSummary {
  totalAmountPhp: number;
  rowCount: number;
  positiveRows: number;
  zeroRows: number;
  negativeRows: number;
  orgAttributedAmountPhp: number;
  orgUnattributedAmountPhp: number;
  orgCoveragePct: number;
  regionAttributedAmountPhp: number;
  regionUnattributedAmountPhp: number;
  regionCoveragePct: number;
}

export interface RankedAllocation {
  code: string;
  label: string;
  amountPhp: number;
  sharePct: number;
}

export interface CompositionResult {
  items: RankedAllocation[];
  otherAmountPhp: number;
  otherSharePct: number;
  totalAmountPhp: number;
  /** Denominator used for share calculations (positive-only total) */
  denominatorAmountPhp: number;
}

export interface BudgetException {
  id: string;
  code: string;
  description: string;
  amountPhp: number;
  type: 'negative' | 'unattributed';
}

export type Dimension = 'region' | 'organization' | 'fundingSource' | 'objectCode';

export interface DimensionOption {
  code: string;
  label: string;
  amountPhp: number;
}
