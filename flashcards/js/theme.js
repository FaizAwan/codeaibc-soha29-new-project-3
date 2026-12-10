// Theme switcher: cycles between three moods and remembers the choice.
const Theme = (() => {
  const KEY = 'cardstudio.theme.v1';
  const THEMES = [
    { id: 'aurora', label: 'Midnight Aurora' },
    { id: 'sunset', label: 'Cyber Sunset' },
    { id: 'daylight', label: 'Clean Daylight' }
  ];

  function apply(id) {
    const t = THEMES.find(x => x.id === id) || THEMES[0];
    document.documentElement.setAttribute('data-theme', t.id);
    const label = document.getElementById('themeLabel');
    if (label) label.textContent = t.label;
    try { localStorage.setItem(KEY, t.id); } catch (e) {}
  }

  function next() {
    const current = document.documentElement.getAttribute('data-theme');
    const idx = THEMES.findIndex(t => t.id === current);
    apply(THEMES[(idx + 1) % THEMES.length].id);
  }

  function init() {
    let saved = 'aurora';
    try { saved = localStorage.getItem(KEY) || 'aurora'; } catch (e) {}
    apply(saved);
    const btn = document.getElementById('btnTheme');
    if (btn) btn.addEventListener('click', next);
  }

  // Animated floating particles for the backdrop
  function buildParticles() {
    const box = document.getElementById('particles');
    if (!box) return;
    const count = window.innerWidth < 600 ? 18 : 34;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      p.className = 'particle';
      p.style.left = Math.random() * 100 + '%';
      p.style.animationDuration = (12 + Math.random() * 18) + 's';
      p.style.animationDelay = (-Math.random() * 20) + 's';
      p.style.width = p.style.height = (2 + Math.random() * 4) + 'px';
      box.appendChild(p);
    }
  }

  return { init, buildParticles, apply };
})();