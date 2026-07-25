import { RankedBarChart } from '../../components/charts/RankedBarChart.js';
import { Callout } from '../../components/feedback/Callout.js';
import { formatPhpCompact, formatPercentage } from '../../data/labels/formatCurrency.js';
import type { RankedAllocation } from '../../types/analytics.js';

interface TopOrganizationsChartProps {
  data: RankedAllocation[];
  unattributedAmount: number;
  onSelectOrg?: (code: string) => void;
}

export function TopOrganizationsChart({
  data,
  unattributedAmount,
  onSelectOrg,
}: TopOrganizationsChartProps) {
  const leader = data[0];

  return (
    <RankedBarChart
      items={data}
      emphasizeLeader
      ariaSummary={`Horizontal bar chart of the top ${data.length} organizations by attributed allocation. Largest: ${leader?.label ?? 'none'} at ${leader ? formatPhpCompact(leader.amountPhp) : 'no value'}, ${leader ? formatPercentage(leader.sharePct) : ''} of the attributed total. Full values are in the data table below.`}
      tableCaption="Top organizations by attributed allocation"
      onSelect={onSelectOrg}
      note={
        unattributedAmount > 0 ? (
          <Callout tone="warning" title="Not attributed">
            {formatPhpCompact(unattributedAmount)} carries no organization code in the source data.
            It is excluded from this ranking rather than assigned to an organization.
          </Callout>
        ) : undefined
      }
    />
  );
}
