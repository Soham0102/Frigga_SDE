import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useMoney } from '../../hooks/useMoney.js';
import { formatMonth, formatShortMonth } from '../../utils/dates.js';
import { ChartTooltip } from './ChartTooltip.jsx';
import { AXIS, ChartLegend } from './chartParts.jsx';

const SERIES = [
  { key: 'income', name: 'Income', color: 'blue' },
  { key: 'expense', name: 'Expenses', color: 'red' },
];

export function MonthlyBars({ months }) {
  const money = useMoney();
  return (
    <>
      <div className="chart">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={months} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={2}>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
            <XAxis {...AXIS} dataKey="month" tickFormatter={formatShortMonth} />
            <YAxis {...AXIS} width={56} tickFormatter={(value) => money(value, { compact: true })} />
            <Tooltip content={<ChartTooltip format={money} formatLabel={formatMonth} />} cursor={{ fill: 'var(--surface-sunken)' }} />
            {SERIES.map(({ key, name, color }) => (
              <Bar key={key} dataKey={key} name={name} fill={`var(--chart-${color})`} maxBarSize={22} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ChartLegend items={SERIES} />
    </>
  );
}
