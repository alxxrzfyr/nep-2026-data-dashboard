import { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import {
  EChart,
  CHART_COLORS,
  CHART_COLOR_OTHER,
  CHART_TOOLTIP_STYLE,
  formatTooltipPhp,
} from './EChart.js';
import { AccessibleChartTable } from './AccessibleChartTable.js';
import { formatPhpCompact, formatPercentage } from '../../data/labels/formatCurrency.js';
import type { CompositionResult } from '../../types/analytics.js';
import './CompositionDonutChart.css';

// One palette color per slice, with the last reserved for the remainder bucket.
export const MAX_DONUT_CATEGORIES = CHART_COLORS.length - 1;

interface CompositionDonutChartProps {
  data: CompositionResult;
  /** Lowercase noun phrase describing what is being composed, e.g. "expenditure object composition" */
  ariaLabelSubject: string;
  /** Caption for the accessible data-table fallback */
  tableCaption: string;
  height?: number;
  selectedCode?: string | null;
  /** Omit to render the chart and legend without cross-filter selection */
  onSelect?: (code: string) => void;
}

export function CompositionDonutChart({
  data,
  ariaLabelSubject,
  tableCaption,
  height = 320,
  selectedCode,
  onSelect,
}: CompositionDonutChartProps) {
  const legendItems = useMemo(() => {
    const items = data.items.map((item, idx) => ({
      code: item.code,
      label: item.label,
      amountPhp: item.amountPhp,
      sharePct: item.sharePct,
      color: CHART_COLORS[idx % CHART_COLORS.length],
      selectable: true,
    }));
    if (data.otherAmountPhp > 0) {
      items.push({
        code: '__OTHER__',
        label: 'Other',
        amountPhp: data.otherAmountPhp,
        sharePct: data.otherSharePct,
        color: CHART_COLOR_OTHER,
        selectable: false,
      });
    }
    return items;
  }, [data]);

  const option = useMemo((): EChartsOption => {
    const pieData = legendItems.map((item) => ({
      name: item.label,
      value: item.amountPhp,
      itemStyle: {
        color: item.color,
        borderColor: item.code === selectedCode ? '#172033' : '#ffffff',
        borderWidth: item.code === selectedCode ? 3 : 1,
      },
    }));

    return {
      tooltip: {
        ...CHART_TOOLTIP_STYLE,
        trigger: 'item',
        formatter(params: unknown) {
          const p = params as { name: string; value: number; percent: number };
          return `<strong>${p.name}</strong><br/>${formatTooltipPhp(p.value)}<br/>${p.percent.toFixed(1)}%`;
        },
      },
      series: [
        {
          type: 'pie',
          radius: ['48%', '82%'],
          center: ['50%', '50%'],
          avoidLabelOverlap: true,
          label: { show: false },
          emphasis: {
            label: { show: false },
            itemStyle: { borderColor: '#172033', borderWidth: 2 },
          },
          data: pieData,
        },
      ],
      graphic: [
        {
          type: 'group',
          left: 'center',
          top: 'center',
          children: [
            {
              type: 'text',
              style: {
                text: formatPhpCompact(data.totalAmountPhp),
                fontSize: 17,
                fontWeight: 700,
                fill: '#172033',
                align: 'center',
              },
            },
            {
              type: 'text',
              top: 22,
              style: {
                text: 'Total',
                fontSize: 11,
                fontWeight: 600,
                fill: '#5b6878',
                align: 'center',
              },
            },
          ],
        },
      ],
    };
  }, [legendItems, selectedCode, data.totalAmountPhp]);

  const tableRows = legendItems.map((item) => ({
    label: `${item.label} (${item.code === '__OTHER__' ? 'multiple' : item.code})`,
    value: formatPhpCompact(item.amountPhp),
    rawValue: item.amountPhp,
    share: formatPercentage(item.sharePct),
  }));

  const topItem = legendItems[0];
  const ariaLabel = `Donut chart showing ${ariaLabelSubject}. Total: ${formatPhpCompact(data.totalAmountPhp)}. Top category: ${topItem?.label ?? 'none'} at ${topItem ? formatPercentage(topItem.sharePct) : 'n/a'}. Full breakdown available in the data table below.`;

  return (
    <div className="composition-donut-container">
      <div className="composition-donut">
        <div className="composition-donut-chart">
          <EChart
            option={option}
            height={height}
            ariaLabel={ariaLabel}
            onChartClick={(params) => {
              const item = legendItems[params.dataIndex];
              if (item?.selectable && onSelect) {
                onSelect(item.code);
              }
            }}
          />
        </div>

        {/* Hidden only when non-interactive: aria-hidden must never contain focusable rows. */}
        <ul
          className="composition-donut-legend"
          aria-hidden={onSelect ? undefined : true}
          aria-label={onSelect ? `${tableCaption} legend` : undefined}
        >
          {legendItems.map((item) => {
            const isSelected = item.code === selectedCode;
            const content = (
              <>
                <span
                  className="composition-donut-legend-swatch"
                  style={{ backgroundColor: item.color }}
                />
                <span className="composition-donut-legend-text">
                  <span className="composition-donut-legend-label" title={item.label}>
                    {item.label}
                  </span>
                  <span className="composition-donut-legend-meta">
                    {formatPhpCompact(item.amountPhp)} · {formatPercentage(item.sharePct)}
                  </span>
                </span>
              </>
            );

            return (
              <li key={item.code} className="composition-donut-legend-item">
                {item.selectable && onSelect ? (
                  <button
                    type="button"
                    className={
                      isSelected
                        ? 'composition-donut-legend-row composition-donut-legend-row-selected'
                        : 'composition-donut-legend-row'
                    }
                    onClick={() => onSelect(item.code)}
                    aria-pressed={isSelected}
                    aria-label={`${item.label}, ${formatPhpCompact(item.amountPhp)}, ${formatPercentage(item.sharePct)} share`}
                  >
                    {content}
                  </button>
                ) : (
                  <div className="composition-donut-legend-row composition-donut-legend-row-static">
                    {content}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <AccessibleChartTable caption={tableCaption} rows={tableRows} />
    </div>
  );
}
