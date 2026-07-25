import { describe, it, expect } from 'vitest';
import { FakeAnalyticsEngine } from './FakeAnalyticsEngine.js';
import { EMPTY_FILTERS } from '../../state/filters/filterTypes.js';

describe('FakeAnalyticsEngine', () => {
  it('initializes successfully in success mode', async () => {
    const engine = new FakeAnalyticsEngine({ mode: 'success', delayMs: 0 });
    await engine.initialize();
    expect(engine.getStatus()).toBe('ready');
  });

  it('throws on initialize in error mode', async () => {
    const engine = new FakeAnalyticsEngine({
      mode: 'error',
      delayMs: 0,
      errorType: 'initialization',
      errorMessage: 'Test init failure',
    });
    await expect(engine.initialize()).rejects.toMatchObject({
      type: 'initialization',
      message: 'Test init failure',
    });
    expect(engine.getStatus()).toBe('error');
  });

  it('returns empty arrays in empty mode', async () => {
    const engine = new FakeAnalyticsEngine({ mode: 'empty', delayMs: 0 });
    await engine.initialize();
    const orgs = await engine.getTopOrganizations(EMPTY_FILTERS, 10);
    expect(orgs).toEqual([]);
  });

  it('returns national summary with correct canonical total', async () => {
    const engine = new FakeAnalyticsEngine({ mode: 'success', delayMs: 0 });
    await engine.initialize();
    const summary = await engine.getNationalSummary(EMPTY_FILTERS);
    expect(summary.totalAmountPhp).toBe(6_793_162_000_000);
    expect(summary.rowCount).toBe(568598);
    expect(summary.orgCoveragePct).toBe(59.8);
    expect(summary.regionCoveragePct).toBe(77.32);
  });

  it('returns both negative and unattributed exceptions', async () => {
    const engine = new FakeAnalyticsEngine({ mode: 'success', delayMs: 0 });
    await engine.initialize();
    const exceptions = await engine.getExceptions(EMPTY_FILTERS);
    const negatives = exceptions.filter((e) => e.type === 'negative');
    const unattributed = exceptions.filter((e) => e.type === 'unattributed');
    expect(negatives.length).toBeGreaterThan(0);
    expect(unattributed.length).toBeGreaterThan(0);
  });

  it('composition includes denominatorAmountPhp', async () => {
    const engine = new FakeAnalyticsEngine({ mode: 'success', delayMs: 0 });
    await engine.initialize();
    const comp = await engine.getObjectComposition(EMPTY_FILTERS, 7);
    expect(comp.denominatorAmountPhp).toBeGreaterThan(0);
    expect(comp.items.length).toBe(7);
  });

  it('can switch mode at runtime', async () => {
    const engine = new FakeAnalyticsEngine({ mode: 'success', delayMs: 0 });
    await engine.initialize();
    const data = await engine.getTopOrganizations(EMPTY_FILTERS, 5);
    expect(data.length).toBe(5);

    engine.setMode('empty');
    const empty = await engine.getTopOrganizations(EMPTY_FILTERS, 5);
    expect(empty).toEqual([]);
  });
});
