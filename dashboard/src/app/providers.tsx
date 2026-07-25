import { createContext, useContext, useEffect, useState, useRef } from 'react';
import type { ReactNode } from 'react';
import type { AnalyticsEngine } from '../data/analytics/AnalyticsEngine.js';
import type { AnalyticsError, AnalyticsStatus } from '../types/analytics.js';
import { DuckDbAnalyticsEngine } from '../data/analytics/DuckDbAnalyticsEngine.js';
import { LoadingState } from '../components/feedback/LoadingState.js';
import { ErrorState } from '../components/feedback/ErrorState.js';

interface AnalyticsContextValue {
  engine: AnalyticsEngine;
  status: AnalyticsStatus;
}

const AnalyticsContext = createContext<AnalyticsContextValue | null>(null);

export function useAnalytics(): AnalyticsContextValue {
  const ctx = useContext(AnalyticsContext);
  if (!ctx) throw new Error('useAnalytics must be used within AnalyticsProvider');
  return ctx;
}

interface AnalyticsProviderProps {
  children: ReactNode;
  /** Injected engine for testing. When provided, skips DuckDB initialization. */
  engine?: AnalyticsEngine;
}

export function AnalyticsProvider({ children, engine: injectedEngine }: AnalyticsProviderProps) {
  const engineRef = useRef<AnalyticsEngine | null>(injectedEngine ?? null);
  const [status, setStatus] = useState<AnalyticsStatus>(injectedEngine ? 'ready' : 'idle');
  const [error, setError] = useState<AnalyticsError | null>(null);

  useEffect(() => {
    // If an engine is injected, use it directly without initialization
    if (injectedEngine) {
      engineRef.current = injectedEngine;
      setStatus('ready');
      return;
    }

    const engine = new DuckDbAnalyticsEngine();
    engineRef.current = engine;

    setStatus('initializing');
    engine
      .initialize()
      .then(() => {
        setStatus('ready');
      })
      .catch((err: AnalyticsError) => {
        setStatus('error');
        setError(err);
      });

    return () => {
      engine.dispose();
    };
  }, [injectedEngine]);

  const handleRetry = async () => {
    // Dispose previous engine before creating a new one
    if (engineRef.current) {
      await engineRef.current.dispose().catch(() => {});
      engineRef.current = null;
    }

    setError(null);
    setStatus('initializing');

    const engine = new DuckDbAnalyticsEngine();
    engineRef.current = engine;

    engine
      .initialize()
      .then(() => setStatus('ready'))
      .catch((err: AnalyticsError) => {
        setStatus('error');
        setError(err);
      });
  };

  if (status === 'idle' || status === 'initializing') {
    return (
      <main id="main-content">
        <LoadingState message="Initializing analytics engine..." />
      </main>
    );
  }

  if (status === 'error' && error) {
    return (
      <main id="main-content">
        <ErrorState error={error} onRetry={error.type !== 'integrity' ? handleRetry : undefined} />
      </main>
    );
  }

  if (!engineRef.current) {
    return (
      <main id="main-content">
        <LoadingState message="Initializing..." />
      </main>
    );
  }

  return (
    <AnalyticsContext.Provider value={{ engine: engineRef.current, status }}>
      {children}
    </AnalyticsContext.Provider>
  );
}
