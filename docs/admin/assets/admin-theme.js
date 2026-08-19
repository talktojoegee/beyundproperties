/* Apply saved theme before first paint */
(function () {
  var key = 'sp-admin-theme';
  var stored = localStorage.getItem(key);
  var theme =
    stored === 'light' || stored === 'dark'
      ? stored
      : window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
  document.documentElement.setAttribute('data-theme', theme);
})();
