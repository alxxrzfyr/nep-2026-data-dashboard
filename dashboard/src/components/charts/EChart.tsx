import { useRef, useEffect } from 'react';
import type { CSSProperties } from 'react';
import * as echarts from 'echarts';
import type { EChartsOption, ECharts as EChartsInstance } from 'echarts';

interface EChartProps {
  option: EChartsOption;
  /** Fixed chart height. Ignored when `fill` is set. */
  height?: number | string;
  /** Grow to fill a flex-column parent, never below `minHeight`. */
  fill?: boolean;
  minHeight?: number;
  ariaLabel?: string;
  onChartClick?: (params: echarts.ECElementEvent) => void;
  className?: string;
}

export function EChart({
  option,
  height = 320,
  fill = false,
  minHeight = 280,
  ariaLabel,
  onChartClick,
  className,
}: EChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<EChartsInstance | null>(null);
  const clickHandlerRef = useRef(onChartClick);
  clickHandlerRef.current = onChartClick;

  // Detect reduced motion preference
  const prefersReducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Initialize chart instance
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const chart = echarts.init(container);
    chartRef.current = chart;

    // Register click handler via ref to avoid re-binds
    chart.on('click', (params: echarts.ECElementEvent) => {
      clickHandlerRef.current?.(params);
    });

    // ResizeObserver for container changes
    const observer = new ResizeObserver(() => {
      chart.resize();
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      chart.off('click');
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  // Update options when they change
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    const mergedOption: EChartsOption = {
      ...option,
      aria: {
        enabled: true,
        label: {
          description: ariaLabel ?? undefined,
        },
      },
      animation: !prefersReducedMotion,
      animationDuration: prefersReducedMotion ? 0 : 300,
    };

    chart.setOption(mergedOption, { notMerge: true });
  }, [option, ariaLabel, prefersReducedMotion]);

  const style: CSSProperties = fill
    ? { width: '100%', flex: 1, minHeight: `${minHeight}px` }
    : {
        width: '100%',
        height: typeof height === 'number' ? `${height}px` : height,
        minHeight: `${minHeight}px`,
      };

  return (
    <div
      ref={containerRef}
      className={className}
      style={style}
      role="img"
      aria-label={ariaLabel ?? 'Chart'}
    />
  );
}

/**
 * Shared chart options for consistent styling across all charts.
 */
export const CHART_COLORS = [
  '#1D4ED8',
  '#0F766E',
  '#7C3AED',
  '#0369A1',
  '#4D7C0F',
  '#A15C07',
  '#9F1239',
  '#475569',
];

/** Color used for the "Other" remainder bucket in Top-N compositions. Never reused for a ranked category. */
export const CHART_COLOR_OTHER = '#94A3B8';

export const CHART_TOOLTIP_STYLE: echarts.TooltipComponentOption = {
  backgroundColor: '#ffffff',
  borderColor: '#d7e0e8',
  borderWidth: 1,
  textStyle: {
    color: '#172033',
    fontSize: 13,
  },
  confine: true,
};

/**
 * Format a PHP amount for tooltip display.
 */
export function formatTooltipPhp(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  return `${sign}PHP ${abs.toLocaleString('en-PH')}`;
}
