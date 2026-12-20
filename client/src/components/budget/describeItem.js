import { dayInMonth, formatShortDay } from '../../utils/dates.js';

/** One sentence that explains the state of a budget item. */
export function describeItem(item, { month, isCurrentMonth, money }) {
  if (item.status === 'over') return `${money(-item.remaining)} over the limit`;
  if (!isCurrentMonth) return `${money(item.remaining)} left`;
  if (item.status === 'at-risk') return `Runs out around ${formatShortDay(dayInMonth(month, item.runsOutOnDay))}`;
  if (item.category.spendType === 'fixed') {
    return item.remaining > 0 ? `${money(item.remaining)} kept for bills` : 'All bills covered';
  }
  return `${money(item.safePerDay)} a day is safe`;
}
