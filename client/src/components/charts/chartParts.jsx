/** Axis style shared by all charts. */
export const AXIS = {
  axisLine: false,
  tickLine: false,
  tick: { fill: 'var(--text-muted)', fontSize: 12 },
};

export function ChartLegend({ items }) {
  return (
    <ul className="chart-legend">
      {items.map(({ name, color }) => (
        <li key={name}>
          <span className="swatch" data-color={color} aria-hidden="true" />
          {name}
        </li>
      ))}
    </ul>
  );
}
