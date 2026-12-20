import { Link } from 'react-router';
import { useSignIn } from '../api/hooks.js';
import { Button } from '../components/ui/Button.jsx';
import { Field, FormError } from '../components/ui/Field.jsx';
import { useForm } from '../hooks/useForm.js';

const CONTENT = {
  login: { title: 'Sign in to ExpenseFlow', submit: 'Sign in', question: 'New here?', link: '/register', linkText: 'Create an account' },
  register: { title: 'Create your account', submit: 'Create account', question: 'Already registered?', link: '/login', linkText: 'Sign in' },
};

const validators = {
  login: ({ email, password }) => ({
    ...(!email.trim() && { email: 'Email is required' }),
    ...(!password && { password: 'Password is required' }),
  }),
  register: ({ name, email, password }) => ({
    ...(!name.trim() && { name: 'Name is required' }),
    ...(!/^\S+@\S+\.\S+$/.test(email.trim()) && { email: 'Enter a valid email address' }),
    ...(password.length < 8 && { password: 'Use at least 8 characters' }),
  }),
};

export function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const content = CONTENT[mode];
  const signIn = useSignIn(mode);
  const form = useForm({ name: '', email: '', password: '' }, validators[mode]);

  const submit = form.handleSubmit(({ name, ...credentials }) =>
    signIn.mutateAsync(isRegister ? { name, ...credentials } : credentials),
  );

  return (
    <div className="auth">
      <main className="auth-card">
        <span className="logo">
          <img src="/favicon.svg" alt="" width="28" height="28" />
          ExpenseFlow
        </span>
        <h1>{content.title}</h1>
        <p className="auth-intro">See where your money goes, and whether it will last the month.</p>

        <form onSubmit={submit} noValidate>
          {isRegister && (
            <Field label="Name" error={form.errors.name}>
              {(props) => <input {...props} {...form.bind('name')} autoComplete="name" maxLength={60} autoFocus />}
            </Field>
          )}
          <Field label="Email" error={form.errors.email}>
            {(props) => <input {...props} {...form.bind('email')} type="email" autoComplete="email" autoFocus={!isRegister} />}
          </Field>
          <Field label="Password" error={form.errors.password} hint={isRegister ? 'At least 8 characters' : undefined}>
            {(props) => (
              <input {...props} {...form.bind('password')} type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} />
            )}
          </Field>
          <FormError>{form.errors.form}</FormError>
          <Button type="submit" variant="primary" busy={form.isSubmitting} className="button-wide">
            {content.submit}
          </Button>
        </form>

        <p className="auth-switch">
          {content.question} <Link to={content.link}>{content.linkText}</Link>
        </p>
      </main>
      <p className="auth-credit">Developed by Soham Tawari</p>
    </div>
  );
}
