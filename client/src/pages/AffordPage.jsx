import { ArrowRight, CircleAlert, CircleCheck, CircleX, Info } from 'lucide-react';
import { Link } from 'react-router';
import { useAffordCheck, useCategories, useMoveBudget, useUser } from '../api/hooks.js';
import { PaceBar, PaceLegend } from '../components/budget/PaceBar.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Field, FormError } from '../components/ui/Field.jsx';
import { EmptyState } from '../components/ui/States.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useTransactionForm } from '../context/TransactionFormContext.jsx';
import { useForm } from '../hooks/useForm.js';
import { useMoney } from '../hooks/useMoney.js';
import { currentMonth } from '../utils/dates.js';
import { currencySymbol, parseAmount } from '../utils/money.js';

const VERDICTS = {
  yes: { icon: CircleCheck, tone: 'good', title: 'Yes, you can afford it' },
  tight: { icon: CircleAlert, tone: 'warning', title: 'Only if you slow down' },
  no: { icon: CircleX, tone: 'bad', title: 'Not within this budget' },
  'no-budget': { icon: Info, tone: 'neutral', title: 'This category has no limit' },
};

function explain({ verdict, category, after, shortfall }, money) {
  switch (verdict) {
    case 'yes':
      return `${category.name} should still end the month with ${money(after.limit - after.projected)} to spare.`;
    case 'tight':
      return `The money is there, but at your usual pace ${category.name} would end ${money(shortfall)} over. Staying within ${money(after.safePerDay)} a day makes it work.`;
    case 'no':
      return `This would put ${category.name} ${money(-after.remaining)} over its limit straight away.`;
    default:
      return `Set a limit for ${category.name} to get an answer.`;
  }
}

function Comparison({ before, after }) {
  const money = useMoney();
  const rows = [
    ['Left in this budget', before.remaining, after.remaining],
    // Fixed bills have no daily allowance.
    ...(before.safePerDay > 0 ? [['Safe to spend per day', before.safePerDay, after.safePerDay]] : []),
    ['Expected by month end', before.projected, after.projected],
  ];
  return (
    <table className="comparison">
      <thead>
        <tr>
          <td />
          <th scope="col">Now</th>
          <th scope="col">If you buy it</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, now, then]) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td>{money(now)}</td>
            <td>{money(then)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Donors({ result, onMoved }) {
  const money = useMoney();
  const showToast = useToast();
  const moveBudget = useMoveBudget(currentMonth());

  const move = (donor) =>
    moveBudget.mutate(
      { from: donor.category.id, to: result.category.id, amount: result.shortfall },
      {
        onSuccess: () => {
          showToast(`Moved ${money(result.shortfall)} from ${donor.category.name}`);
          onMoved();
        },
        onError: (error) => showToast(error.message, 'error'),
      },
    );

  if (result.donors.length === 0) {
    return <p className="donors-none">No other category is expected to have {money(result.shortfall)} left over.</p>;
  }
  return (
    <div className="donors">
      <h3>Make room for it</h3>
      <p>These categories are expected to finish with money left over.</p>
      <ul>
        {result.donors.map((donor) => (
          <li key={donor.category.id}>
            <span>
              <strong>{donor.category.name}</strong>
              {money(donor.slack)} to spare
            </span>
            <Button icon={ArrowRight} disabled={moveBudget.isPending} onClick={() => move(donor)}>
              Move {money(result.shortfall)}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Verdict({ result, onMoved, onBuy }) {
  const money = useMoney();
  const { icon: Icon, tone, title } = VERDICTS[result.verdict];
  const hasBudget = result.verdict !== 'no-budget';

  return (
    <>
      <div className={`verdict verdict-${tone}`} role="status">
        <Icon size={28} aria-hidden="true" />
        <div>
          <h2>{title}</h2>
          <p>{explain(result, money)}</p>
        </div>
      </div>
      {hasBudget && (
        <>
          <PaceBar item={result.after} />
          <PaceLegend pendingLabel="This purchase and pending" />
          <Comparison before={result.before} after={result.after} />
        </>
      )}
      {hasBudget && result.verdict !== 'yes' && <Donors result={result} onMoved={onMoved} />}
      <div className="form-actions">
        {!hasBudget && <Link className="button button-secondary" to="/budget">Set a limit</Link>}
        <Button variant={result.verdict === 'yes' ? 'primary' : 'secondary'} onClick={onBuy}>
          Record this purchase
        </Button>
      </div>
    </>
  );
}

function validate({ amount, category }) {
  return {
    ...(!parseAmount(amount) && { amount: 'Enter an amount above zero' }),
    ...(!category && { category: 'Choose a category' }),
  };
}

export default function AffordPage() {
  const { currency } = useUser();
  const { data: categories = [] } = useCategories();
  const check = useAffordCheck();
  const openTransactionForm = useTransactionForm();
  const form = useForm({ description: '', amount: '', category: '' }, validate);

  const submit = form.handleSubmit(({ amount, category }) =>
    check.mutateAsync({ category, amount: parseAmount(amount) }),
  );
  const result = check.data;

  return (
    <div className="page grid-afford">
      <Card title="What do you want to buy?" subtitle="Nothing is saved until you record the purchase.">
        <form onSubmit={submit} noValidate>
          <Field label="Item (optional)">
            {(props) => <input {...props} {...form.bind('description')} placeholder="Running shoes" maxLength={120} />}
          </Field>
          <Field label={`Price (${currencySymbol(currency)})`} error={form.errors.amount}>
            {(props) => <input {...props} {...form.bind('amount')} inputMode="decimal" placeholder="0.00" autoComplete="off" />}
          </Field>
          <Field label="Category" error={form.errors.category}>
            {(props) => (
              <select {...props} {...form.bind('category')}>
                <option value="">Select...</option>
                {categories.filter((category) => category.type === 'expense').map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </select>
            )}
          </Field>
          <FormError>{form.errors.form}</FormError>
          <Button type="submit" variant="primary" busy={form.isSubmitting} className="button-wide">
            Check it
          </Button>
        </form>
      </Card>

      <Card>
        {result ? (
          <Verdict
            result={result}
            onMoved={() => check.mutate({ category: result.category.id, amount: result.amount })}
            onBuy={() =>
              openTransactionForm({ description: form.values.description, amount: result.amount, category: result.category })
            }
          />
        ) : (
          <EmptyState title="Ask before you spend">
            The answer looks at what you have spent, the bills still to come and your usual daily pace, not only at what is left today.
          </EmptyState>
        )}
      </Card>
    </div>
  );
}
