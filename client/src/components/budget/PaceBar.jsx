import { useMoney } from '../../hooks/useMoney.js';

/**
 * Spent, pending and the forecast on one scale, with a marker at the budget limit.
 * When the forecast passes the marker, the budget will not last.
 */
export function PaceBar({ item }) {
  const money = useMoney();
  const committed = item.spent + item.pending;
  const scale = Math.max(item.limit, item.projected, committed, 1);
  const width = (amount) => `${(amount / scale) * 100}%`;

  return (
    <div
      className={`pace-bar pace-${item.status}`}
      role="img"
      aria-label={`${money(item.spent)} spent, ${money(item.pending)} pending, ${money(item.projected)} expected, limit ${money(item.limit)}`}
    >
      <div className="pace-track">
        <span className="pace-spent" style={{ width: width(item.spent) }} />
        <span className="pace-pending" style={{ width: width(item.pending) }} />
        <span className="pace-forecast" style={{ width: width(Math.max(0, item.projected - committed)) }} />
      </div>
      <span className="pace-limit" style={{ left: width(item.limit) }} />
    </div>
  );
}

export function PaceLegend({ pendingLabel = 'Pending' }) {
  return (
    <ul className="pace-legend">
      <li><span className="pace-key pace-spent" /> Spent</li>
      <li><span className="pace-key pace-pending" /> {pendingLabel}</li>
      <li><span className="pace-key pace-forecast" /> Expected by month end</li>
      <li><span className="pace-key-limit" /> Limit</li>
    </ul>
  );
}
