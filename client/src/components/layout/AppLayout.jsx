import { Suspense, useState } from 'react';
import { Outlet } from 'react-router';
import { TransactionFormProvider } from '../../context/TransactionFormContext.jsx';
import { Loading } from '../ui/States.jsx';
import { Header } from './Header.jsx';
import { Sidebar } from './Sidebar.jsx';

export function AppLayout() {
  // On a wide screen this collapses the sidebar, on a phone it opens it.
  const [isToggled, setToggled] = useState(false);

  const closeOnPhone = () => {
    if (window.matchMedia('(max-width: 860px)').matches) setToggled(false);
  };

  return (
    <TransactionFormProvider>
      <div className={`app ${isToggled ? 'sidebar-toggled' : ''}`}>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <Sidebar onToggle={() => setToggled(!isToggled)} onNavigate={closeOnPhone} />
        <div className="sidebar-backdrop" onClick={closeOnPhone} />
        <div className="app-body">
          <Header onOpenMenu={() => setToggled(true)} />
          <main id="main" tabIndex={-1}>
            <Suspense fallback={<Loading />}>
              <Outlet />
            </Suspense>
          </main>
        </div>
      </div>
    </TransactionFormProvider>
  );
}
