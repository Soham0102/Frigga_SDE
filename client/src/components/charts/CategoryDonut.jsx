import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useMoney } from '../../hooks/useMoney.js';
import { ChartTooltip } from './ChartTooltip.jsx';

const MAX_SLICES = 6;

/** Keeps the largest categories and folds the rest into one slice. */
function toSlices(breakdown) {
  const rows = breakdown.map(({ category, total }) => ({ id: category.id, name: category.name, color: category.color, total }));
  if (rows.length <= MAX_SLICES) return rows;
  const rest = rows.slice(MAX_SLICES - 1);
  return [
    ...rows.slice(0, MAX_SLICES - 1),
    { id: 'rest', name: 'Everything else', color: 'slate', total: rest.reduce((sum, row) => sum + row.total, 0) },
  ];
}

const RING = { dataKey: 'total', nameKey: 'name', startAngle: 90, endAngle: -270, isAnimationActive: false };

export function CategoryDonut({ breakdown }) {
  const money = useMoney();
  const slices = toSlices(breakdown);
  const total = slices.reduce((sum, slice) => sum + slice.total, 0);

  return (
    <div className="donut">
      <div className="donut-chart">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart accessibilityLayer={false}>
            <defs>
              {slices.map((slice) => (
                <linearGradient key={slice.id} id={`slice-${slice.id}`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor={`var(--chart-${slice.color})`} />
                  <stop offset="100%" stopColor={`var(--chart-${slice.color})`} stopOpacity="0.62" />
                </linearGradient>
              ))}
              <pattern id="donut-dots" width="4" height="4" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r="0.6" fill="var(--surface)" fillOpacity="0.55" />
              </pattern>
            </defs>
            <Pie {...RING} data={slices} innerRadius="62%" outerRadius="100%" stroke="var(--surface)" strokeWidth={2}>
              {slices.map((slice) => (
                <Cell key={slice.id} fill={`url(#slice-${slice.id})`} />
              ))}
            </Pie>
            {/* Two decorative layers: a dot texture outside, a lighter band inside. */}
            <Pie {...RING} data={slices} innerRadius="74%" outerRadius="100%" fill="url(#donut-dots)" stroke="none" className="no-pointer" />
            <Pie {...RING} data={slices} innerRadius="62%" outerRadius="74%" fill="var(--surface)" fillOpacity={0.45} stroke="none" className="no-pointer" />
            <Tooltip content={<ChartTooltip format={money} />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <span>Spent</span>
          <strong>{money(total)}</strong>
        </div>
      </div>
      <ul className="donut-legend">
        {slices.map((slice) => (
          <li key={slice.id}>
            <span className="swatch" data-color={slice.color} aria-hidden="true" />
            <span className="donut-name">{slice.name}</span>
            <span>{Math.round((slice.total / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
