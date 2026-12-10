// Dark / light mode toggle, remembered per browser. Dark is the default.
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
    let saved = 'dark';
    try { saved = localStorage.getItem(KEY) || 'dark'; } catch (e) {}
    apply(saved);
    const btn = document.getElementById('btnTheme');
    if (btn) btn.addEventListener('click', toggle);
  }

  return { init, apply };
})();