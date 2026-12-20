import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useCategories, useDeleteCategory, useSaveCategory } from '../api/hooks.js';
import { CategoryTag } from '../components/ui/Badges.jsx';
import { Button, IconButton } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { Field, FormError } from '../components/ui/Field.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { QueryState } from '../components/ui/States.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useForm } from '../hooks/useForm.js';

const COLORS = ['orange', 'red', 'blue', 'teal', 'violet', 'pink', 'slate'];
const validate = ({ name }) => (name.trim() ? {} : { name: 'Name is required' });

function CategoryForm({ initial, onDone }) {
  const save = useSaveCategory();
  const showToast = useToast();
  const form = useForm(
    { name: initial.name ?? '', spendType: initial.spendType ?? 'variable', color: initial.color ?? 'blue' },
    validate,
  );

  const submit = form.handleSubmit(async (values) => {
    // The type of an existing category is fixed: changing it would rewrite past totals.
    await save.mutateAsync(initial.id ? { ...values, id: initial.id } : { ...values, type: initial.type });
    showToast('Category saved');
    onDone();
  });

  return (
    <form onSubmit={submit} noValidate>
      <Field label="Name" error={form.errors.name}>
        {(props) => <input {...props} {...form.bind('name')} maxLength={40} autoFocus />}
      </Field>
      {initial.type === 'expense' && (
        <Field label="Kind of spending" hint="Fixed bills are reserved in full. Variable spending is forecast from your daily pace.">
          {(props) => (
            <select {...props} {...form.bind('spendType')}>
              <option value="variable">Variable, like food or transport</option>
              <option value="fixed">Fixed, like rent or a subscription</option>
            </select>
          )}
        </Field>
      )}
      <fieldset className="color-picker">
        <legend>Colour</legend>
        {COLORS.map((color) => (
          <label key={color} title={color}>
            <input type="radio" name="color" aria-label={color} checked={form.values.color === color} onChange={() => form.setValue('color', color)} />
            <span className="swatch" data-color={color} />
          </label>
        ))}
      </fieldset>
      <FormError>{form.errors.form}</FormError>
      <div className="form-actions">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" busy={form.isSubmitting}>Save category</Button>
      </div>
    </form>
  );
}

function CategoryList({ categories, onEdit, onDelete }) {
  return (
    <ul className="plain-list">
      {categories.map((category) => (
        <li key={category.id}>
          <CategoryTag category={category} />
          <span className="list-meta">
            {category.type === 'expense' && (category.spendType === 'fixed' ? 'Fixed, ' : 'Variable, ')}
            {category.transactionCount} {category.transactionCount === 1 ? 'entry' : 'entries'}
          </span>
          <IconButton icon={Pencil} label={`Edit ${category.name}`} onClick={() => onEdit(category)} />
          <IconButton icon={Trash2} label={`Delete ${category.name}`} onClick={() => onDelete(category)} />
        </li>
      ))}
    </ul>
  );
}

export default function CategoriesPage() {
  const query = useCategories();
  const deleteCategory = useDeleteCategory();
  const showToast = useToast();
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  return (
    <div className="page">
      <QueryState query={query}>
        {(categories) => (
          <div className="grid-halves">
            {[['expense', 'Expense categories'], ['income', 'Income categories']].map(([type, title]) => (
              <Card key={type} title={title} actions={<Button icon={Plus} onClick={() => setEditing({ type })}>New</Button>}>
                <CategoryList
                  categories={categories.filter((category) => category.type === type)}
                  onEdit={setEditing}
                  onDelete={setToDelete}
                />
              </Card>
            ))}
          </div>
        )}
      </QueryState>

      {editing && (
        <Modal title={editing.id ? 'Edit category' : `New ${editing.type} category`} onClose={() => setEditing(null)}>
          <CategoryForm initial={editing} onDone={() => setEditing(null)} />
        </Modal>
      )}
      {toDelete && (
        <ConfirmDialog
          title="Delete category"
          confirmLabel="Delete"
          onClose={() => setToDelete(null)}
          onConfirm={async () => {
            await deleteCategory.mutateAsync(toDelete.id);
            showToast('Category deleted');
          }}
        >
          “{toDelete.name}” and its budget limits will be removed. Categories with transactions cannot be deleted.
        </ConfirmDialog>
      )}
    </div>
  );
}
