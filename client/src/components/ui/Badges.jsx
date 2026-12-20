import { CircleAlert, CircleCheck, CircleX, Loader, TrendingDown, TrendingUp } from 'lucide-react';

export function TransactionStatus({ status }) {
  const Icon = status === 'completed' ? CircleCheck : Loader;
  return (
    <span className="pill">
      <Icon size={13} aria-hidden="true" />
      {status === 'completed' ? 'Completed' : 'Pending'}
    </span>
  );
}

const BUDGET_STATUS = {
  'on-track': { label: 'On track', icon: CircleCheck, tone: 'good' },
  'at-risk': { label: 'At risk', icon: CircleAlert, tone: 'warning' },
  over: { label: 'Over budget', icon: CircleX, tone: 'bad' },
};

export function BudgetStatus({ status }) {
  const { label, icon: Icon, tone } = BUDGET_STATUS[status];
  return (
    <span className={`pill pill-${tone}`}>
      <Icon size={13} aria-hidden="true" />
      {label}
    </span>
  );
}

/** `goodWhen` says which direction is good news: more income is, more spending is not. */
export function ChangePill({ change, goodWhen }) {
  if (change === null) return null;
  const isGood = change === 0 || (change > 0 ? 'up' : 'down') === goodWhen;
  const Icon = change < 0 ? TrendingDown : TrendingUp;
  return (
    <span className={`pill pill-outline pill-${isGood ? 'good' : 'bad'}`}>
      <Icon size={13} aria-hidden="true" />
      <span className="visually-hidden">{change < 0 ? 'Down' : 'Up'}</span>
      {Math.abs(change)}%
    </span>
  );
}

export function CategoryTag({ category }) {
  return (
    <span className="category-tag">
      <span className="swatch" data-color={category.color} aria-hidden="true" />
      {category.name}
    </span>
  );
}
