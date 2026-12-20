import { useState } from 'react';

/** The first value is set by public/theme.js before React starts. */
export function useTheme() {
  const [theme, setThemeState] = useState(() => document.documentElement.dataset.theme);

  const setTheme = (next) => {
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('expenseflow-theme', next);
    } catch {
      // Blocked storage only means the choice is not remembered.
    }
    setThemeState(next);
  };
  return [theme, setTheme];
}
