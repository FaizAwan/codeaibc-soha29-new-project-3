// Light / dark mode toggle, remembered per browser.
const Theme = (() => {
  const KEY = 'cardstudio.theme.v2';

  function apply(mode) {
    document.documentElement.setAttribute('data-theme', mode);
    const label = document.getElementById('themeLabel');
    if (label) label.textContent = mode === 'dark' ? 'Light mode' : 'Dark mode';
    try { localStorage.setItem(KEY, mode); } catch (e) {}
  }

  function toggle() {
    const current = document.documentElement.getAttribute('data-theme');
    apply(current === 'dark' ? 'light' : 'dark');
  }

  function init() {
    let saved = 'light';
    try { saved = localStorage.getItem(KEY) || 'light'; } catch (e) {}
    apply(saved);
    const btn = document.getElementById('btnTheme');
    if (btn) btn.addEventListener('click', toggle);
  }

  return { init, apply };
})();