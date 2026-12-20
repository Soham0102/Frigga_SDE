/** Dark label used by all charts. Recharts passes in active, payload and label. */
export function ChartTooltip({ active, payload, label, format, formatLabel = (text) => text }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      {label !== undefined && label !== '' && <p>{formatLabel(label)}</p>}
      {payload.map((entry) => (
        <div key={entry.name}>
          <span className="swatch" data-color={entry.payload.color ?? entry.color?.match(/--chart-(\w+)/)?.[1]} />
          {entry.name}
          <strong>{format(entry.value)}</strong>
        </div>
      ))}
    </div>
  );
}
