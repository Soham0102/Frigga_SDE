import { Bell, LogOut, Moon, PanelLeft, Sun } from 'lucide-react';
import { Link, NavLink } from 'react-router';
import { useBudget, useSignOut, useUser } from '../../api/hooks.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useTheme } from '../../hooks/useTheme.js';
import { currentMonth } from '../../utils/dates.js';
import { IconButton } from '../ui/Button.jsx';
import { Segmented } from '../ui/Segmented.jsx';
import { Avatar } from './Avatar.jsx';
import { Logo } from './Logo.jsx';
import { NAV_ITEMS } from './navigation.js';

const THEMES = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
];

export function Sidebar({ onToggle, onNavigate }) {
  const user = useUser();
  const signOut = useSignOut();
  const showToast = useToast();
  const [theme, setTheme] = useTheme();
  const { data: budget } = useBudget(currentMonth());
  const alerts = budget?.items.filter((item) => item.status !== 'on-track').length ?? 0;

  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <Logo />
        <IconButton icon={PanelLeft} label="Toggle sidebar" onClick={onToggle} />
      </div>

      <nav aria-label="Main">
        {NAV_ITEMS.map(({ path, label, icon: Icon }) => (
          <NavLink key={path} to={path} end={path === '/'} className="nav-item" title={label} onClick={onNavigate}>
            <Icon size={16} aria-hidden="true" />
            <span className="sidebar-label">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <Link to="/budget" className="nav-item" title="Budget alerts" onClick={onNavigate}>
          <Bell size={16} aria-hidden="true" />
          <span className="sidebar-label">Budget alerts</span>
          {alerts > 0 && <span className="count-badge">{alerts}</span>}
        </Link>
        <div className="sidebar-user">
          <Avatar name={user.name} />
          <div className="sidebar-label">
            <strong>{user.name}</strong>
            <span>{user.email}</span>
          </div>
          <IconButton
            icon={LogOut}
            label="Sign out"
            className="sidebar-label"
            onClick={() => signOut.mutate(undefined, { onError: (error) => showToast(error.message, 'error') })}
          />
        </div>
        <div className="sidebar-label">
          <Segmented label="Theme" name="theme" options={THEMES} value={theme} onChange={setTheme} />
        </div>
      </div>
    </aside>
  );
}
