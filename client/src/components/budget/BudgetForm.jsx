import { useSaveBudget, useUser } from '../../api/hooks.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useForm } from '../../hooks/useForm.js';
import { currencySymbol, formatMoney, parseAmount, toAmountInput } from '../../utils/money.js';
import { Button } from '../ui/Button.jsx';
import { Field, FormError } from '../ui/Field.jsx';

const isEmpty = (text) => text.trim() === '' || parseAmount(text) === 0;

function validate(values) {
  const invalid = Object.entries(values).filter(([, text]) => !isEmpty(text) && parseAmount(text) === null);
  return Object.fromEntries(invalid.map(([id]) => [id, 'Enter an amount like 5000']));
}

/** One limit per expense category; an empty field means "no budget". */
export function BudgetForm({ budget, onDone }) {
  const { currency } = useUser();
  const save = useSaveBudget(budget.month);
  const showToast = useToast();
  const rows = [...budget.items, ...budget.unbudgeted];
  const form = useForm(
    Object.fromEntries(rows.map((row) => [row.category.id, row.limit ? toAmountInput(row.limit) : ''])),
    validate,
  );
  const total = Object.values(form.values).reduce((sum, text) => sum + (parseAmount(text) ?? 0), 0);

  const submit = form.handleSubmit(async (values) => {
    await save.mutateAsync(
      Object.entries(values)
        .filter(([, text]) => !isEmpty(text))
        .map(([category, text]) => ({ category, limit: parseAmount(text) })),
    );
    showToast('Budget saved');
    onDone();
  });

  return (
    <form onSubmit={submit} noValidate>
      <div className="budget-form-grid">
        {rows.map(({ category }) => (
          <Field key={category.id} label={`${category.name} (${currencySymbol(currency)})`} error={form.errors[category.id]}>
            {(props) => <input {...props} {...form.bind(category.id)} inputMode="decimal" placeholder="No limit" autoComplete="off" />}
          </Field>
        ))}
      </div>
      <FormError>{form.errors.form}</FormError>
      <div className="form-actions">
        <span className="form-total">Total {formatMoney(total, currency)}</span>
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" busy={form.isSubmitting}>
          Save budget
        </Button>
      </div>
    </form>
  );
}
