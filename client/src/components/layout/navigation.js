import { ChartColumn, LayoutDashboard, ReceiptText, Settings, ShoppingBag, Tag, Wallet } from 'lucide-react';

export const NAV_ITEMS = [
  { path: '/', label: 'Dashboard', title: 'Dashboard Overview', icon: LayoutDashboard },
  { path: '/transactions', label: 'Transactions', title: 'All Transactions', icon: ReceiptText },
  { path: '/budget', label: 'Budget', title: 'Monthly Budget', icon: Wallet },
  { path: '/afford', label: 'Can I afford it?', title: 'Check a Purchase', icon: ShoppingBag },
  { path: '/reports', label: 'Reports', title: 'Income and Expense Report', icon: ChartColumn },
  { path: '/categories', label: 'Categories', title: 'Manage Categories', icon: Tag },
  { path: '/settings', label: 'Settings', title: 'Account Settings', icon: Settings },
];
