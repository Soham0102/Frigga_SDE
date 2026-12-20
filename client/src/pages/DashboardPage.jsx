import { ArrowDownLeft, ArrowUpRight, ShieldCheck, Wallet } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useBudget, useSummary, useTransactions, useTrends } from '../api/hooks.js';
import { describeItem } from '../components/budget/describeItem.js';
import { PaceBar } from '../components/budget/PaceBar.jsx';
import { CategoryDonut } from '../components/charts/CategoryDonut.jsx';
import { TrendChart } from '../components/charts/TrendChart.jsx';
import { TransactionTable } from '../components/transactions/TransactionTable.jsx';
import { BudgetStatus, ChangePill } from '../components/ui/Badges.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Segmented } from '../components/ui/Segmented.jsx';
import { EmptyState, QueryState } from '../components/ui/States.jsx';
import { useTransactionForm } from '../context/TransactionFormContext.jsx';
import { useMoney } from '../hooks/useMoney.js';
import { currentMonth, formatShortDay } from '../utils/dates.js';

const RANGES = [
  { value: '6m', label: '6M' },
  { value: 'ytd', label: 'YTD' },
  { value: 'all', label: 'All' },
];
const SEVERITY = { over: 0, 'at-risk': 1, 'on-track': 2 };

function StatCard({ icon: Icon, tone, label, value, children }) {
  return (
    <div className="stat">
      <span className={`stat-icon stat-${tone}`}>
        <Icon size={20} aria-hidden="true" />
      </span>
      <div>
        <span className="stat-label">{label}</span>
        <div className="stat-row">
          <strong className="stat-value">{value}</strong>
          {children}
        </div>
      </div>
    </div>
  );
}

function Stats({ summary, budget }) {
  const money = useMoney();
  const { limit, remaining, safePerDay } = budget.totals;
  const left = limit > 0 ? Math.round((remaining / limit) * 100) : 0;
  const period = `compared with ${formatShortDay(summary.comparedWith.from)} to ${formatShortDay(summary.comparedWith.to)}`;

  return (
    <div className="stats">
      <StatCard icon={ArrowUpRight} tone="red" label="Spent this month" value={money(summary.expense.total)}>
        <span title={period}><ChangePill change={summary.expense.change} goodWhen="down" /></span>
      </StatCard>
      <StatCard icon={ArrowDownLeft} tone="green" label="Income this month" value={money(summary.income.total)}>
        <span title={period}><ChangePill change={summary.income.change} goodWhen="up" /></span>
      </StatCard>
      <StatCard icon={Wallet} tone="blue" label="Budget remaining" value={limit > 0 ? money(remaining) : 'Not set'}>
        {limit > 0 && (
          <span className="stat-meter">
            <span className="meter">
              <span style={{ width: `${Math.min(100, Math.max(0, left))}%` }} />
            </span>
            {left}% of {money(limit, { compact: true })}
          </span>
        )}
      </StatCard>
      <StatCard icon={ShieldCheck} tone="violet" label="Safe to spend per day" value={limit > 0 ? money(safePerDay) : 'Not set'}>
        {limit > 0 && <span className="stat-note">{budget.daysTotal - budget.daysElapsed + 1} days left</span>}
      </StatCard>
    </div>
  );
}

/** The budgets that need attention first, worst at the top. */
function BudgetWatch({ budget }) {
  const money = useMoney();
  if (budget.items.length === 0) {
    return (
      <EmptyState
        title="No budget for this month"
        action={<Link className="button button-secondary" to="/budget">Set a budget</Link>}
      >
        Set limits to see whether they will last.
      </EmptyState>
    );
  }
  const items = [...budget.items]
    .sort((a, b) => SEVERITY[a.status] - SEVERITY[b.status] || b.projected / (b.limit || 1) - a.projected / (a.limit || 1))
    .slice(0, 4);
  return (
    <ul className="watch-list">
      {items.map((item) => (
        <li key={item.category.id}>
          <div className="watch-row">
            <strong>{item.category.name}</strong>
            <BudgetStatus status={item.status} />
          </div>
          <PaceBar item={item} />
          <p>{describeItem(item, { month: budget.month, isCurrentMonth: true, money })}</p>
        </li>
      ))}
    </ul>
  );
}

export default function DashboardPage() {
  const [range, setRange] = useState('6m');
  const month = currentMonth();
  const summary = useSummary(month);
  const budget = useBudget(month);
  const trends = useTrends(range);
  const recent = useTransactions({ limit: 6 });
  const openTransactionForm = useTransactionForm();

  return (
    <div className="page">
      <QueryState query={summary}>
        {(summaryData) => (
          <QueryState query={budget}>{(budgetData) => <Stats summary={summaryData} budget={budgetData} />}</QueryState>
        )}
      </QueryState>

      <div className="grid-charts">
        <Card title="Category breakdown" subtitle="This month">
          <QueryState query={summary}>
            {({ breakdown }) =>
              breakdown.length > 0 ? (
                <CategoryDonut breakdown={breakdown} />
              ) : (
                <EmptyState title="Nothing spent yet this month" />
              )
            }
          </QueryState>
        </Card>
        <Card
          title="Expense trends"
          subtitle="Your three largest everyday categories. The last point is this month so far."
          actions={<Segmented label="Period" name="range" options={RANGES} value={range} onChange={setRange} />}
        >
          <QueryState query={trends}>
            {(data) =>
              data.categories.length > 0 ? <TrendChart trends={data} /> : <EmptyState title="Your trends will appear here" />
            }
          </QueryState>
        </Card>
      </div>

      <div className="grid-activity">
        <Card flush title="Recent transactions" actions={<Link to="/transactions">View all</Link>}>
          <QueryState query={recent}>
            {({ transactions }) =>
              transactions.length > 0 ? (
                <TransactionTable transactions={transactions} />
              ) : (
                <EmptyState
                  title="No transactions yet"
                  action={<Button variant="primary" onClick={() => openTransactionForm()}>Add your first one</Button>}
                />
              )
            }
          </QueryState>
        </Card>
        <Card title="Budget watch" actions={<Link to="/budget">Open budget</Link>}>
          <QueryState query={budget}>{(data) => <BudgetWatch budget={data} />}</QueryState>
        </Card>
      </div>
    </div>
  );
}
