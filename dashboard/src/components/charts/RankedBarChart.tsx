import { useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import type { EChartsOption } from 'echarts';
import { EChart, CHART_TOOLTIP_STYLE, formatTooltipPhp } from './EChart.js';
import { AccessibleChartTable } from './AccessibleChartTable.js';
import { charactersPerLine, resolveAxisLabelLayout, wrapAxisLabel } from './chartAxis.js';
import { useMeasuredWidth } from './useMeasuredWidth.js';
import { formatPhpCompact, formatPercentage } from '../../data/labels/formatCurrency.js';
import './RankedBarChart.css';

/** How a bar is styled relative to the rest of the ranking. */
export type RankedBarRole = 'default' | 'leader' | 'unattributed' | 'other';

export interface RankedBarDatum {
  code: string;
  label: string;
  amountPhp: number;
  sharePct: number;
  role?: RankedBarRole;
}

interface RankedBarChartProps {
  items: RankedBarDatum[];
  /** Full sentence describing the chart for assistive technology. */
  ariaSummary: string;
  tableCaption: string;
  /** Highlights the top-ranked bar, per DESIGN.md 9.2. */
  emphasizeLeader?: boolean;
  selectedCode?: string | null;
  onSelect?: (code: string) => void;
  /** Caveat rendered between the chart and the data table, such as an excluded total. */
  note?: ReactNode;
}

// Unattributed is a pale amber fill with a dashed amber outline (DESIGN.md 9.4); fully hollow, it read as an empty input.
const BAR_COLORS: Record<RankedBarRole, string> = {
  default: '#1D4ED8',
  leader: '#0F766E',
  unattributed: '#FBEEDA',
  other: '#94A3B8',
};

const UNATTRIBUTED_OUTLINE = '#A15C07';
const SELECTED_OUTLINE = '#172033';
const AXIS_TEXT = '#5B6878';
const SPLIT_LINE = '#E6ECF2';

const LABEL_FONT_SIZE = 11;
const LABEL_LINE_HEIGHT = 14;
const MIN_CHART_HEIGHT = 280;
const MAX_VALUE_GUTTER = 76;
const VALUE_GUTTER_SHARE = 0.18;
const FALLBACK_WIDTH = 640;

// Narrow charts get a third label line because each line holds far fewer characters.
const NARROW_WIDTH = 520;
const MAX_LABEL_LINES = 2;
const MAX_LABEL_LINES_NARROW = 3;
const ROW_HEIGHT_BY_LINES: Record<number, number> = { 1: 30, 2: 34, 3: 48 };

/** Horizontal ranked bar chart for every ranked dimension view. Color encodes role, not identity. */
export function RankedBarChart({
  items,
  ariaSummary,
  tableCaption,
  emphasizeLeader = false,
  selectedCode,
  onSelect,
  note,
}: RankedBarChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const width = useMeasuredWidth(containerRef, FALLBACK_WIDTH);
  const { gutterPx: labelGutter, lines: labelLines } = resolveAxisLabelLayout(
    items.map((item) => item.label),
    width,
    LABEL_FONT_SIZE,
    width < NARROW_WIDTH ? MAX_LABEL_LINES_NARROW : MAX_LABEL_LINES,
  );

  // Proportional, or a narrow chart spends its whole canvas on two label gutters.
  const valueGutter = Math.round(Math.min(MAX_VALUE_GUTTER, width * VALUE_GUTTER_SHARE));

  const option = useMemo((): EChartsOption => {
    const maxChars = charactersPerLine(labelGutter, LABEL_FONT_SIZE);

    return {
      tooltip: {
        ...CHART_TOOLTIP_STYLE,
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter(params: unknown) {
          const list = Array.isArray(params) ? params : [params];
          const first = list[0] as { dataIndex: number } | undefined;
          const item = first ? items[first.dataIndex] : undefined;
          if (!item) return '';
          const codeLine = item.role === 'other' ? 'Multiple codes' : `Code: ${item.code}`;
          return [
            `<strong>${escapeHtml(item.label)}</strong>`,
            codeLine,
            formatTooltipPhp(item.amountPhp),
            `Share: ${formatPercentage(item.sharePct)}`,
          ].join('<br/>');
        },
      },
      grid: {
        left: labelGutter,
        right: valueGutter,
        top: 8,
        bottom: 28,
        containLabel: false,
      },
      xAxis: {
        type: 'value',
        splitNumber: 3,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: SPLIT_LINE } },
        axisLabel: {
          color: AXIS_TEXT,
          fontSize: LABEL_FONT_SIZE,
          hideOverlap: true,
          formatter: (value: number) => formatPhpCompact(value),
        },
      },
      yAxis: {
        type: 'category',
        data: items.map((item) => item.label),
        inverse: true,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          interval: 0,
          color: AXIS_TEXT,
          fontSize: LABEL_FONT_SIZE,
          lineHeight: LABEL_LINE_HEIGHT,
          formatter: (value: string) => wrapAxisLabel(value, maxChars, labelLines),
        },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 20,
          barCategoryGap: '32%',
          label: {
            show: true,
            position: 'right',
            distance: 6,
            fontSize: LABEL_FONT_SIZE,
            color: AXIS_TEXT,
            formatter: ({ dataIndex }: { dataIndex: number }) => {
              const item = items[dataIndex];
              return item ? formatPhpCompact(item.amountPhp) : '';
            },
          },
          data: items.map((item) => {
            const role = resolveRole(item, items, emphasizeLeader);
            const isSelected = item.code === selectedCode;
            const isUnattributed = role === 'unattributed';

            return {
              value: item.amountPhp,
              itemStyle: {
                color: BAR_COLORS[role],
                borderColor: isSelected
                  ? SELECTED_OUTLINE
                  : isUnattributed
                    ? UNATTRIBUTED_OUTLINE
                    : 'transparent',
                borderWidth: isSelected || isUnattributed ? 2 : 0,
                borderType:
                  isUnattributed && !isSelected ? ('dashed' as const) : ('solid' as const),
              },
            };
          }),
          emphasis: {
            itemStyle: { borderColor: SELECTED_OUTLINE, borderWidth: 2 },
          },
        },
      ],
    };
  }, [items, labelGutter, labelLines, valueGutter, emphasizeLeader, selectedCode]);

  const tableRows = items.map((item) => ({
    label: item.role === 'other' ? item.label : `${item.label} (${item.code})`,
    value: formatPhpCompact(item.amountPhp),
    rawValue: item.amountPhp,
    share: formatPercentage(item.sharePct),
  }));

  const rowHeight = ROW_HEIGHT_BY_LINES[labelLines] ?? 34;
  const minHeight = Math.max(MIN_CHART_HEIGHT, items.length * rowHeight + 36);

  return (
    <div className="ranked-bar-chart" ref={containerRef}>
      {/* Fills a stretched panel instead of leaving a void under the chart. */}
      <EChart
        option={option}
        fill
        minHeight={minHeight}
        ariaLabel={ariaSummary}
        onChartClick={(params) => {
          const item = items[params.dataIndex];
          if (item && item.role !== 'other' && onSelect) onSelect(item.code);
        }}
      />
      {note && <div className="ranked-bar-chart-note">{note}</div>}
      <AccessibleChartTable caption={tableCaption} rows={tableRows} />
    </div>
  );
}

function resolveRole(
  item: RankedBarDatum,
  items: RankedBarDatum[],
  emphasizeLeader: boolean,
): RankedBarRole {
  if (item.role && item.role !== 'default') return item.role;
  if (emphasizeLeader && items[0]?.code === item.code) return 'leader';
  return 'default';
}

// Tooltip content is HTML and labels come from data, not from code.
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
