import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { useSession } from './api/hooks.js';
import { AppLayout } from './components/layout/AppLayout.jsx';
import { ErrorState, Loading } from './components/ui/States.jsx';
import { AuthPage } from './pages/AuthPage.jsx';

// Loaded on demand, so the sign-in page does not download the chart library.
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const TransactionsPage = lazy(() => import('./pages/TransactionsPage.jsx'));
const BudgetPage = lazy(() => import('./pages/BudgetPage.jsx'));
const AffordPage = lazy(() => import('./pages/AffordPage.jsx'));
const ReportsPage = lazy(() => import('./pages/ReportsPage.jsx'));
const CategoriesPage = lazy(() => import('./pages/CategoriesPage.jsx'));
const SettingsPage = lazy(() => import('./pages/SettingsPage.jsx'));

export function App() {
  const session = useSession();

  if (session.isPending) return <Loading fullPage />;
  if (session.isError) return <ErrorState error={session.error} onRetry={session.refetch} fullPage />;

  if (!session.data) {
    return (
      <Routes>
        <Route path="/register" element={<AuthPage key="register" mode="register" />} />
        <Route path="*" element={<AuthPage key="login" mode="login" />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="transactions" element={<TransactionsPage />} />
        <Route path="budget" element={<BudgetPage />} />
        <Route path="afford" element={<AffordPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
