(function applyStoredTheme() {
  var stored = null;
  try {
    stored = localStorage.getItem('expenseflow-theme');
  } catch {
    // Storage can be blocked; the light theme is used then.
  }
  document.documentElement.dataset.theme = stored === 'dark' ? 'dark' : 'light';
})();
