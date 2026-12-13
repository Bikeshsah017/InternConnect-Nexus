let initialTheme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
try {
  const saved = localStorage.getItem('ic-theme');
  if (['light', 'dark'].includes(saved)) initialTheme = saved;
} catch {}
function setTheme(theme) {
  document.documentElement.dataset.bsTheme = theme;
  document.documentElement.dataset.theme = theme;
}
setTheme(initialTheme);
