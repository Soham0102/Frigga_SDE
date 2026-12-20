import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SESSION_KEY } from '../src/api/hooks.js';
import { TransactionForm } from '../src/components/transactions/TransactionForm.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';

const CATEGORIES = [
  { id: 'food', name: 'Food', type: 'expense' },
  { id: 'salary', name: 'Salary', type: 'income' },
];

function respond(status, body) {
  return { ok: status < 400, status, json: async () => body };
}

function renderForm(saveResponse) {
  const onDone = vi.fn();
  globalThis.fetch = vi.fn(async (url, options) =>
    options.method === 'POST' ? saveResponse : respond(200, { categories: CATEGORIES }),
  );
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  queryClient.setQueryData(SESSION_KEY, { name: 'Asha', currency: 'INR' });
  render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <TransactionForm initial={{}} onDone={onDone} />
      </ToastProvider>
    </QueryClientProvider>,
  );
  const savedBody = () => {
    const call = fetch.mock.calls.find(([, options]) => options.method === 'POST');
    return call && JSON.parse(call[1].body);
  };
  return { onDone, savedBody, user: userEvent.setup() };
}

async function fillIn(user) {
  await screen.findByRole('option', { name: 'Food' });
  await user.type(screen.getByLabelText('Description'), 'Lunch');
  await user.type(screen.getByLabelText('Amount (₹)'), '99.50');
  await user.selectOptions(screen.getByLabelText('Category'), 'Food');
}

describe('TransactionForm', () => {
  const originalFetch = globalThis.fetch;
  beforeEach(() => vi.restoreAllMocks());
  afterEach(() => {
    cleanup();
    globalThis.fetch = originalFetch;
  });

  it('shows what is missing and does not call the API', async () => {
    const { user, savedBody } = renderForm();
    await user.click(screen.getByRole('button', { name: 'Add transaction' }));
    expect(screen.getByText('Description is required')).toBeTruthy();
    expect(screen.getByLabelText('Category').getAttribute('aria-invalid')).toBe('true');
    expect(savedBody()).toBeUndefined();
  });

  it('sends the amount in minor units and closes', async () => {
    const { user, savedBody, onDone } = renderForm(respond(201, { transaction: {} }));
    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Add transaction' }));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(savedBody()).toMatchObject({ description: 'Lunch', amount: 9950, category: 'food', status: 'completed' });
  });

  it('shows an API error next to its field and stays open', async () => {
    const error = { message: 'Please check the highlighted fields', fields: { date: 'Use a real date' } };
    const { user, onDone } = renderForm(respond(400, { error }));
    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Add transaction' }));
    expect(await screen.findByText('Use a real date')).toBeTruthy();
    expect(onDone).not.toHaveBeenCalled();
  });

  it('offers only the categories of the chosen type', async () => {
    const { user } = renderForm();
    await screen.findByRole('option', { name: 'Food' });
    await user.click(screen.getByLabelText('Income'));
    expect(screen.queryByRole('option', { name: 'Food' })).toBeNull();
    expect(screen.getByRole('option', { name: 'Salary' })).toBeTruthy();
  });
});
