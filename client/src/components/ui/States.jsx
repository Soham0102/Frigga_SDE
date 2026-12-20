import { Button } from './Button.jsx';

export function Loading({ fullPage = false }) {
  return (
    <div className={`state ${fullPage ? 'state-full' : ''}`} role="status">
      <span className="spinner" aria-hidden="true" />
      <span className="visually-hidden">Loading</span>
    </div>
  );
}

export function ErrorState({ error, onRetry, fullPage = false }) {
  return (
    <div className={`state ${fullPage ? 'state-full' : ''}`} role="alert">
      <p>{error.message}</p>
      <Button onClick={() => onRetry()}>Try again</Button>
    </div>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="state">
      <p className="state-title">{title}</p>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

/** Shows loading or error for a query, and its data otherwise. */
export function QueryState({ query, children }) {
  if (query.isPending) return <Loading />;
  if (query.isError) return <ErrorState error={query.error} onRetry={query.refetch} />;
  return children(query.data);
}
