// Тема системы при первом открытии; ручной выбор сохраняется в браузере.
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
let savedTheme = null;
try { savedTheme = localStorage.getItem('iitu-theme'); } catch (_) {}
function applyTheme(theme) {
  document.documentElement.dataset.bsTheme = theme;
  const button = document.getElementById('theme-toggle');
  if (button) {
    button.textContent = theme === 'dark' ? 'Светлая тема' : 'Тёмная тема';
    button.setAttribute('aria-label', 'Включить ' + (theme === 'dark' ? 'светлую' : 'тёмную') + ' тему');
  }
}
applyTheme(savedTheme === 'dark' || savedTheme === 'light' ? savedTheme : systemTheme.matches ? 'dark' : 'light');
systemTheme.addEventListener('change', event => { if (!savedTheme) applyTheme(event.matches ? 'dark' : 'light'); });
document.addEventListener('DOMContentLoaded', () => {
  applyTheme(document.documentElement.dataset.bsTheme);
  document.getElementById('theme-toggle').addEventListener('click', () => {
    savedTheme = document.documentElement.dataset.bsTheme === 'dark' ? 'light' : 'dark';
    applyTheme(savedTheme);
    try { localStorage.setItem('iitu-theme', savedTheme); } catch (_) {}
  });
});
