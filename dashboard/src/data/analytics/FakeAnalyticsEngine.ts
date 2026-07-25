import type {
  AnalyticsStatus,
  AnalyticsError,
  NationalSummary,
  RankedAllocation,
  CompositionResult,
  BudgetException,
  Dimension,
  DimensionOption,
} from '../../types/analytics.js';
import type { DashboardFilters } from '../../state/filters/filterTypes.js';
import type { AnalyticsEngine } from './AnalyticsEngine.js';

export type FakeMode = 'success' | 'empty' | 'error';

export interface FakeEngineConfig {
  mode?: FakeMode;
  delayMs?: number;
  errorType?: AnalyticsError['type'];
  errorMessage?: string;
}

export class FakeAnalyticsEngine implements AnalyticsEngine {
  private status: AnalyticsStatus = 'idle';
  private config: Required<FakeEngineConfig>;

  constructor(config: FakeEngineConfig = {}) {
    this.config = {
      mode: config.mode ?? 'success',
      delayMs: config.delayMs ?? 10,
      errorType: config.errorType ?? 'query',
      errorMessage: config.errorMessage ?? 'Fake engine error',
    };
  }

  async initialize(): Promise<void> {
    this.status = 'initializing';
    await delay(this.config.delayMs);
    if (this.config.mode === 'error') {
      this.status = 'error';
      const err: AnalyticsError = {
        type: this.config.errorType,
        message: this.config.errorMessage,
      };
      throw err;
    }
    this.status = 'ready';
  }

  getStatus(): AnalyticsStatus {
    return this.status;
  }

  setMode(mode: FakeMode): void {
    this.config.mode = mode;
  }

  private async respond<T>(data: T): Promise<T> {
    await delay(this.config.delayMs);
    if (this.config.mode === 'error') {
      const err: AnalyticsError = {
        type: this.config.errorType,
        message: this.config.errorMessage,
      };
      throw err;
    }
    if (this.config.mode === 'empty') {
      if (Array.isArray(data)) return [] as unknown as T;
      return null as unknown as T;
    }
    return data;
  }

  async getNationalSummary(_filters: DashboardFilters): Promise<NationalSummary> {
    return this.respond({
      totalAmountPhp: 6_793_162_000_000,
      rowCount: 568598,
      positiveRows: 506747,
      zeroRows: 61848,
      negativeRows: 3,
      orgAttributedAmountPhp: 4_062_082_225_000,
      orgUnattributedAmountPhp: 2_731_079_775_000,
      orgCoveragePct: 59.8,
      regionAttributedAmountPhp: 5_252_591_897_000,
      regionUnattributedAmountPhp: 1_540_570_103_000,
      regionCoveragePct: 77.32,
    });
  }

  async getTopOrganizations(
    _filters: DashboardFilters,
    limit: number,
  ): Promise<RankedAllocation[]> {
    return this.respond(
      Array.from({ length: limit }, (_, i) => ({
        code: `0${String(10010 + i * 1000).padStart(11, '0')}`,
        label: `Organization ${i + 1}`,
        amountPhp: 500_000_000_000 - i * 40_000_000_000,
        sharePct: 7.4 - i * 0.5,
      })),
    );
  }

  async getRegionAllocations(_filters: DashboardFilters): Promise<RankedAllocation[]> {
    return this.respond(
      Array.from({ length: 19 }, (_, i) => ({
        code: String(i + 1).padStart(2, '0'),
        label: `Region ${String(i + 1).padStart(2, '0')}`,
        amountPhp: 400_000_000_000 - i * 15_000_000_000,
        sharePct: 5.9 - i * 0.2,
      })),
    );
  }

  async getObjectComposition(
    _filters: DashboardFilters,
    limit: number,
  ): Promise<CompositionResult> {
    const items: RankedAllocation[] = Array.from({ length: limit }, (_, i) => ({
      code: `50201${String(i + 10).padStart(4, '0')}`,
      label: `Object Code ${i + 1}`,
      amountPhp: 800_000_000_000 - i * 80_000_000_000,
      sharePct: 11.8 - i * 1.0,
    }));
    return this.respond({
      items,
      otherAmountPhp: 1_200_000_000_000,
      otherSharePct: 17.7,
      totalAmountPhp: 6_793_162_000_000,
      denominatorAmountPhp: 6_793_162_000_000,
    });
  }

  async getFundingComposition(
    _filters: DashboardFilters,
    limit: number,
  ): Promise<CompositionResult> {
    const items: RankedAllocation[] = Array.from({ length: limit }, (_, i) => ({
      code: `0100${String(i + 1).padStart(4, '0')}`,
      label: `Funding Source ${i + 1}`,
      amountPhp: 1_000_000_000_000 - i * 90_000_000_000,
      sharePct: 14.7 - i * 1.2,
    }));
    return this.respond({
      items,
      otherAmountPhp: 500_000_000_000,
      otherSharePct: 7.4,
      totalAmountPhp: 6_793_162_000_000,
      denominatorAmountPhp: 6_793_162_000_000,
    });
  }

  async getExceptions(_filters: DashboardFilters): Promise<BudgetException[]> {
    return this.respond([
      {
        id: 'neg-1',
        code: '010010000000',
        description: 'Negative adjustment sample 1',
        amountPhp: -50_000_000,
        type: 'negative' as const,
      },
      {
        id: 'neg-2',
        code: '020020000000',
        description: 'Negative adjustment sample 2',
        amountPhp: -25_000_000,
        type: 'negative' as const,
      },
      {
        id: 'neg-3',
        code: '030030000000',
        description: 'Negative adjustment sample 3',
        amountPhp: -10_000_000,
        type: 'negative' as const,
      },
      {
        id: 'unattr-1',
        code: '',
        description: 'Largest unattributed allocation',
        amountPhp: 200_000_000_000,
        type: 'unattributed' as const,
      },
    ]);
  }

  async getDimensionOptions(_dimension: Dimension): Promise<DimensionOption[]> {
    return this.respond(
      Array.from({ length: 10 }, (_, i) => ({
        code: String(i + 1).padStart(2, '0'),
        label: `Option ${i + 1}`,
        amountPhp: 500_000_000_000 - i * 40_000_000_000,
      })),
    );
  }

  async dispose(): Promise<void> {
    this.status = 'disposed';
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
