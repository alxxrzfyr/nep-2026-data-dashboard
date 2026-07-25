import { useEffect, useState } from 'react';
import type { RefObject } from 'react';

// Ignore small reflows so charts do not re-render on layout noise.
const CHANGE_THRESHOLD_PX = 8;

/** Observed content width of an element, falling back to `fallbackPx` until measured. */
export function useMeasuredWidth(ref: RefObject<HTMLElement | null>, fallbackPx: number): number {
  const [width, setWidth] = useState(fallbackPx);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new ResizeObserver((entries) => {
      const observed = Math.round(entries[0]?.contentRect.width ?? 0);
      if (observed <= 0) return;
      setWidth((previous) =>
        Math.abs(previous - observed) >= CHANGE_THRESHOLD_PX ? observed : previous,
      );
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return width;
}
