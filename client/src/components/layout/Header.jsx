import { Menu, Plus, Search } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useUser } from '../../api/hooks.js';
import { useTransactionForm } from '../../context/TransactionFormContext.jsx';
import { Button, IconButton } from '../ui/Button.jsx';
import { Avatar } from './Avatar.jsx';
import { NAV_ITEMS } from './navigation.js';

export function Header({ onOpenMenu }) {
  const user = useUser();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const openTransactionForm = useTransactionForm();
  const page = NAV_ITEMS.find((item) => item.path === pathname) ?? NAV_ITEMS[0];

  const search = (event) => {
    event.preventDefault();
    const text = new FormData(event.currentTarget).get('search').trim();
    event.currentTarget.reset();
    navigate(text ? `/transactions?${new URLSearchParams({ search: text })}` : '/transactions');
  };

  return (
    <header className="header">
      <IconButton icon={Menu} label="Open menu" className="menu-button" onClick={onOpenMenu} />
      <div className="header-title">
        <span>{page.label}</span>
        <h1>{page.title}</h1>
      </div>
      <form className="search-box" role="search" onSubmit={search}>
        <Search size={15} aria-hidden="true" />
        <input type="search" name="search" placeholder="Search transactions..." aria-label="Search transactions" />
      </form>
      <Button variant="primary" icon={Plus} onClick={() => openTransactionForm()}>
        <span className="add-label">Add transaction</span>
      </Button>
      <Link to="/settings" className="header-user" aria-label="Account settings">
        <Avatar name={user.name} />
      </Link>
    </header>
  );
}
