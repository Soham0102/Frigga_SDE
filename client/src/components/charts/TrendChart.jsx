import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useMoney } from '../../hooks/useMoney.js';
import { formatMonth, formatShortMonth } from '../../utils/dates.js';
import { ChartTooltip } from './ChartTooltip.jsx';
import { AXIS, ChartLegend } from './chartParts.jsx';

export function TrendChart({ trends }) {
  const money = useMoney();
  const data = trends.points.map(({ month, values }) => ({ month, ...values }));

  return (
    <>
      <div className="chart">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <defs>
              {trends.categories.map(({ id, color }) => (
                <linearGradient key={id} id={`area-${id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={`var(--chart-${color})`} stopOpacity="0.28" />
                  <stop offset="100%" stopColor={`var(--chart-${color})`} stopOpacity="0.02" />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
            <XAxis {...AXIS} dataKey="month" tickFormatter={formatShortMonth} minTickGap={16} padding={{ left: 8, right: 8 }} />
            <YAxis {...AXIS} width={56} tickFormatter={(value) => money(value, { compact: true })} />
            <Tooltip
              content={<ChartTooltip format={money} formatLabel={formatMonth} />}
              cursor={{ stroke: 'var(--chart-orange)', strokeDasharray: '3 3', strokeWidth: 1.5 }}
            />
            {trends.categories.map(({ id, name, color }) => (
              <Area
                key={id}
                type="linear"
                dataKey={id}
                name={name}
                stroke={`var(--chart-${color})`}
                strokeWidth={2}
                fill={`url(#area-${id})`}
                dot={data.length === 1}
                activeDot={{ r: 4.5, fill: `var(--chart-${color})`, stroke: 'var(--surface)', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <ChartLegend items={trends.categories} />
    </>
  );
}
