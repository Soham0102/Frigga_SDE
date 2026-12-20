import { Copy, Pencil } from 'lucide-react';
import { useState } from 'react';
import { useBudget, useCopyBudget } from '../api/hooks.js';
import { BudgetForm } from '../components/budget/BudgetForm.jsx';
import { describeItem } from '../components/budget/describeItem.js';
import { PaceBar, PaceLegend } from '../components/budget/PaceBar.jsx';
import { BudgetStatus, CategoryTag } from '../components/ui/Badges.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { MonthPicker } from '../components/ui/MonthPicker.jsx';
import { EmptyState, QueryState } from '../components/ui/States.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useMoney } from '../hooks/useMoney.js';
import { addMonths, currentMonth, formatMonth } from '../utils/dates.js';

function Totals({ budget }) {
  const money = useMoney();
  const { limit, spent, pending, projected } = budget.totals;
  const difference = limit - projected;
  const figures = [
    ['Budget', money(limit)],
    ['Spent', money(spent)],
    ['Pending', money(pending)],
    ['Expected by month end', money(projected)],
    [difference >= 0 ? 'Expected to be left' : 'Expected to be missing', money(Math.abs(difference))],
  ];
  return (
    <dl className="figures">
      {figures.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function BudgetRow({ item, month }) {
  const money = useMoney();
  return (
    <li className="budget-row">
      <div className="budget-name">
        <CategoryTag category={item.category} />
        <span>{item.category.spendType === 'fixed' ? 'Fixed bills' : `About ${money(item.dailyRate)} a day`}</span>
      </div>
      <div className="budget-pace">
        <PaceBar item={item} />
        <div className="budget-amounts">
          <span>{money(item.spent + item.pending)} of {money(item.limit)}</span>
          <span>{money(item.projected)} expected</span>
        </div>
      </div>
      <div className="budget-state">
        <BudgetStatus status={item.status} />
        <span>{describeItem(item, { month, isCurrentMonth: month === currentMonth(), money })}</span>
      </div>
    </li>
  );
}

export default function BudgetPage() {
  const [month, setMonth] = useState(currentMonth());
  const [isEditing, setEditing] = useState(false);
  const query = useBudget(month);
  const copyBudget = useCopyBudget(month);
  const money = useMoney();
  const showToast = useToast();

  const copy = () =>
    copyBudget.mutate(undefined, {
      onSuccess: () => showToast('Budget copied'),
      onError: (error) => showToast(error.message, 'error'),
    });

  return (
    <div className="page">
      <div className="page-bar">
        <MonthPicker month={month} onChange={setMonth} />
        <Button icon={Pencil} disabled={!query.data} onClick={() => setEditing(true)}>Edit budget</Button>
      </div>

      <QueryState query={query}>
        {(budget) => {
          const untracked = budget.unbudgeted.filter((row) => row.spent + row.pending > 0);
          return (
            <>
              {budget.items.length === 0 ? (
                <Card>
                  <EmptyState
                    title={`No budget for ${formatMonth(month)}`}
                    action={
                      <div className="button-group">
                        <Button variant="primary" onClick={() => setEditing(true)}>Set limits</Button>
                        <Button icon={Copy} busy={copyBudget.isPending} onClick={copy}>
                          Copy {formatMonth(addMonths(month, -1))}
                        </Button>
                      </div>
                    }
                  >
                    Give each category a limit, and ExpenseFlow tells you whether it will last.
                  </EmptyState>
                </Card>
              ) : (
                <>
                  <Card>
                    <Totals budget={budget} />
                  </Card>
                  <Card title="Pace by category" actions={<PaceLegend />}>
                    <ul className="budget-list">
                      {budget.items.map((item) => (
                        <BudgetRow key={item.category.id} item={item} month={month} />
                      ))}
                    </ul>
                  </Card>
                </>
              )}
              {untracked.length > 0 && (
                <Card title="Spending without a limit">
                  <ul className="plain-list">
                    {untracked.map((row) => (
                      <li key={row.category.id}>
                        <CategoryTag category={row.category} />
                        <span>{money(row.spent + row.pending)}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
              {isEditing && (
                <Modal title={`Budget for ${formatMonth(month)}`} onClose={() => setEditing(false)}>
                  <BudgetForm budget={budget} onDone={() => setEditing(false)} />
                </Modal>
              )}
            </>
          );
        }}
      </QueryState>
    </div>
  );
}
