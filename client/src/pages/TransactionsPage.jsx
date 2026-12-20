import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useCategories, useDeleteTransaction, useTransactions } from '../api/hooks.js';
import { TransactionTable } from '../components/transactions/TransactionTable.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { EmptyState, QueryState } from '../components/ui/States.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useTransactionForm } from '../context/TransactionFormContext.jsx';

const FILTERS = ['search', 'type', 'category', 'status', 'from', 'to', 'sort'];

export default function TransactionsPage() {
  // Filters live in the URL, so a filtered list survives a reload and can be shared.
  const [searchParams, setSearchParams] = useSearchParams();
  const [toDelete, setToDelete] = useState(null);
  const { data: categories = [] } = useCategories();
  const deleteTransaction = useDeleteTransaction();
  const openTransactionForm = useTransactionForm();
  const showToast = useToast();

  const filters = Object.fromEntries(FILTERS.map((name) => [name, searchParams.get(name) ?? '']));
  const hasFilters = FILTERS.some((name) => name !== 'sort' && filters[name]);
  const query = useTransactions({ ...filters, page: searchParams.get('page') ?? 1, limit: 12 });

  const setParam = (name, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(name, value);
    else next.delete(name);
    if (name !== 'page') next.delete('page'); // a new filter starts on the first page
    setSearchParams(next, { replace: name === 'search' });
  };
  const bind = (name) => ({ value: filters[name], onChange: (event) => setParam(name, event.target.value) });

  return (
    <div className="page">
      <div className="toolbar">
        <input type="search" aria-label="Filter by description" placeholder="Filter by description" {...bind('search')} />
        <select aria-label="Type" {...bind('type')}>
          <option value="">All types</option>
          <option value="expense">Expenses</option>
          <option value="income">Income</option>
        </select>
        <select aria-label="Category" {...bind('category')}>
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>{category.name}</option>
          ))}
        </select>
        <select aria-label="Status" {...bind('status')}>
          <option value="">Any status</option>
          <option value="completed">Completed</option>
          <option value="pending">Pending</option>
        </select>
        <label>From <input type="date" {...bind('from')} /></label>
        <label>To <input type="date" {...bind('to')} /></label>
        <select aria-label="Sort by" {...bind('sort')}>
          <option value="">Newest first</option>
          <option value="date">Oldest first</option>
          <option value="-amount">Largest amount</option>
          <option value="amount">Smallest amount</option>
        </select>
        {hasFilters && <Button icon={X} onClick={() => setSearchParams({})}>Clear</Button>}
      </div>

      <Card flush>
        <QueryState query={query}>
          {({ transactions, pagination }) =>
            transactions.length === 0 ? (
              <EmptyState
                title={hasFilters ? 'No transactions match these filters' : 'No transactions yet'}
                action={
                  hasFilters ? (
                    <Button onClick={() => setSearchParams({})}>Clear filters</Button>
                  ) : (
                    <Button variant="primary" onClick={() => openTransactionForm()}>Add your first one</Button>
                  )
                }
              />
            ) : (
              <>
                <TransactionTable transactions={transactions} onEdit={openTransactionForm} onDelete={setToDelete} />
                <footer className="pagination">
                  <span>
                    {(pagination.page - 1) * pagination.limit + 1} to {(pagination.page - 1) * pagination.limit + transactions.length} of {pagination.total}
                  </span>
                  <Button icon={ChevronLeft} disabled={pagination.page <= 1} onClick={() => setParam('page', pagination.page - 1)}>
                    Previous
                  </Button>
                  <Button disabled={pagination.page >= pagination.pages} onClick={() => setParam('page', pagination.page + 1)}>
                    Next <ChevronRight size={16} aria-hidden="true" />
                  </Button>
                </footer>
              </>
            )
          }
        </QueryState>
      </Card>

      {toDelete && (
        <ConfirmDialog
          title="Delete transaction"
          confirmLabel="Delete"
          onClose={() => setToDelete(null)}
          onConfirm={async () => {
            await deleteTransaction.mutateAsync(toDelete.id);
            showToast('Transaction deleted');
          }}
        >
          “{toDelete.description}” will be removed from your budget and reports. This cannot be undone.
        </ConfirmDialog>
      )}
    </div>
  );
}
