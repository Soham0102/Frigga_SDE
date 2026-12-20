import { useSaveProfile, useUser } from '../api/hooks.js';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Field, FormError } from '../components/ui/Field.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useForm } from '../hooks/useForm.js';

const validate = ({ name }) => (name.trim() ? {} : { name: 'Name is required' });

export default function SettingsPage() {
  const user = useUser();
  const save = useSaveProfile();
  const showToast = useToast();
  const form = useForm({ name: user.name, currency: user.currency }, validate);

  const submit = form.handleSubmit(async (values) => {
    await save.mutateAsync(values);
    showToast('Settings saved');
  });

  return (
    <div className="page page-narrow">
      <Card title="Profile">
        <form onSubmit={submit} noValidate>
          <Field label="Name" error={form.errors.name}>
            {(props) => <input {...props} {...form.bind('name')} maxLength={60} autoComplete="name" />}
          </Field>
          <Field label="Email" hint="Used to sign in. It cannot be changed yet.">
            {(props) => <input {...props} value={user.email} disabled />}
          </Field>
          <Field label="Currency" hint="Changes the symbol only. Existing amounts are not converted." error={form.errors.currency}>
            {(props) => (
              <select {...props} {...form.bind('currency')}>
                <option value="INR">Indian rupee (₹)</option>
                <option value="USD">US dollar ($)</option>
                <option value="EUR">Euro (€)</option>
                <option value="GBP">British pound (£)</option>
              </select>
            )}
          </Field>
          <FormError>{form.errors.form}</FormError>
          <div className="form-actions">
            <Button type="submit" variant="primary" busy={form.isSubmitting}>Save settings</Button>
          </div>
        </form>
      </Card>
      <p className="credit">ExpenseFlow, developed by Soham Tawari</p>
    </div>
  );
}
