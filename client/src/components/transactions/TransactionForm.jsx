import { useCategories, useSaveTransaction, useUser } from '../../api/hooks.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useForm } from '../../hooks/useForm.js';
import { today } from '../../utils/dates.js';
import { currencySymbol, parseAmount, toAmountInput } from '../../utils/money.js';
import { Button } from '../ui/Button.jsx';
import { Field, FormError } from '../ui/Field.jsx';
import { Segmented } from '../ui/Segmented.jsx';

const TYPES = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
];

function validate({ description, amount, category, date, status }) {
  const errors = {};
  if (!description.trim()) errors.description = 'Description is required';
  if (!parseAmount(amount)) errors.amount = 'Enter an amount above zero, like 250 or 99.50';
  if (!category) errors.category = 'Choose a category';
  if (!date) errors.date = 'Choose a date';
  else if (date > today() && status === 'completed') errors.status = 'Use "Pending" for future dates';
  return errors;
}

/** Creates a transaction, or edits one when `initial.id` is set. */
export function TransactionForm({ initial, onDone }) {
  const { currency } = useUser();
  const { data: categories = [] } = useCategories();
  const save = useSaveTransaction();
  const showToast = useToast();
  const form = useForm(
    {
      type: initial.type ?? 'expense',
      description: initial.description ?? '',
      amount: initial.amount ? toAmountInput(initial.amount) : '',
      category: initial.category?.id ?? '',
      date: initial.date ?? today(),
      status: initial.status ?? 'completed',
      note: initial.note ?? '',
    },
    validate,
  );

  const submit = form.handleSubmit(async ({ type: _type, amount, ...values }) => {
    await save.mutateAsync({ ...values, id: initial.id, amount: parseAmount(amount) });
    showToast(initial.id ? 'Transaction updated' : 'Transaction added');
    onDone();
  });

  const changeType = (type) => {
    form.setValue('type', type);
    form.setValue('category', ''); // the old category belongs to the other type
  };

  return (
    <form onSubmit={submit} noValidate>
      <Segmented label="Type" name="type" options={TYPES} value={form.values.type} onChange={changeType} />

      <Field label="Description" error={form.errors.description}>
        {(props) => <input {...props} {...form.bind('description')} maxLength={120} placeholder="Weekly groceries" autoFocus />}
      </Field>

      <div className="field-row">
        <Field label={`Amount (${currencySymbol(currency)})`} error={form.errors.amount}>
          {(props) => <input {...props} {...form.bind('amount')} inputMode="decimal" placeholder="0.00" autoComplete="off" />}
        </Field>
        <Field label="Category" error={form.errors.category}>
          {(props) => (
            <select {...props} {...form.bind('category')}>
              <option value="">Select...</option>
              {categories
                .filter((category) => category.type === form.values.type)
                .map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
            </select>
          )}
        </Field>
      </div>

      <div className="field-row">
        <Field label="Date" error={form.errors.date}>
          {(props) => <input {...props} {...form.bind('date')} type="date" />}
        </Field>
        <Field label="Status" error={form.errors.status}>
          {(props) => (
            <select {...props} {...form.bind('status')}>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
            </select>
          )}
        </Field>
      </div>

      <Field label="Note (optional)" error={form.errors.note}>
        {(props) => <textarea {...props} {...form.bind('note')} rows={2} maxLength={300} />}
      </Field>

      <FormError>{form.errors.form}</FormError>
      <div className="form-actions">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" busy={form.isSubmitting}>
          {initial.id ? 'Save changes' : 'Add transaction'}
        </Button>
      </div>
    </form>
  );
}
