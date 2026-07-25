import { CompositionDonutChart } from '../../components/charts/CompositionDonutChart.js';
import type { CompositionResult } from '../../types/analytics.js';

interface ObjectCompositionChartProps {
  data: CompositionResult;
}

export function ObjectCompositionChart({ data }: ObjectCompositionChartProps) {
  return (
    <CompositionDonutChart
      data={data}
      ariaLabelSubject="expenditure composition by object code"
      tableCaption="Expenditure object composition"
      height={280}
    />
  );
}
