import { useState, useEffect, useRef, useCallback } from 'react';
import type { AsyncResult, AnalyticsError } from '../../types/analytics.js';

/**
 * Hook that executes an async query function and manages stale-result protection.
 * A monotonically increasing request number ensures that only the latest
 * result is committed to state. Stale results from earlier filter states
 * are silently discarded.
 */
export function useAnalyticsQuery<T>(queryFn: () => Promise<T>, deps: unknown[]): AsyncResult<T> {
  const [result, setResult] = useState<AsyncResult<T>>({ status: 'idle' });
  const requestIdRef = useRef(0);
  const previousDataRef = useRef<T | undefined>(undefined);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    const start = performance.now();

    setResult((prev) => {
      const previous =
        prev.status === 'success'
          ? prev.data
          : prev.status === 'loading'
            ? prev.previous
            : previousDataRef.current;
      return { status: 'loading', previous };
    });

    queryFn()
      .then((data) => {
        // Only commit if this is still the latest request
        if (requestIdRef.current !== requestId) return;
        const durationMs = Math.round(performance.now() - start);

        if (data === null || data === undefined || (Array.isArray(data) && data.length === 0)) {
          setResult({ status: 'empty', durationMs });
        } else {
          previousDataRef.current = data;
          setResult({ status: 'success', data, durationMs });
        }
      })
      .catch((error: unknown) => {
        if (requestIdRef.current !== requestId) return;
        const analyticsError: AnalyticsError = isAnalyticsError(error)
          ? error
          : {
              type: 'query',
              message: error instanceof Error ? error.message : 'Query failed',
            };
        setResult({
          status: 'error',
          error: analyticsError,
          previous: previousDataRef.current,
        });
      });
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps

  return result;
}

function isAnalyticsError(err: unknown): err is AnalyticsError {
  return (
    typeof err === 'object' &&
    err !== null &&
    'type' in err &&
    'message' in err &&
    typeof (err as AnalyticsError).type === 'string'
  );
}

/**
 * Hook that provides a manual retry trigger for a query.
 */
export function useRetryCounter(): [number, () => void] {
  const [count, setCount] = useState(0);
  const retry = useCallback(() => setCount((c) => c + 1), []);
  return [count, retry];
}
