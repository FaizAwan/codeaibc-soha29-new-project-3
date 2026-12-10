// Celebration effects: a small sparkle burst from a given element.
const FX = (() => {
  const COLORS = ['#a5b4fc', '#67e8f9', '#f0abfc', '#fde68a', '#34d399'];

  function sparkle(el) {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const n = 14;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      s.className = 'sparkle';
      const angle = (Math.PI * 2 * i) / n + Math.random() * 0.4;
      const dist = 50 + Math.random() * 60;
      s.style.left = cx + 'px';
      s.style.top = cy + 'px';
      s.style.background = COLORS[i % COLORS.length];
      s.style.boxShadow = `0 0 10px ${COLORS[i % COLORS.length]}`;
      s.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
      s.style.setProperty('--dy', Math.sin(angle) * dist + 'px');
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 950);
    }
  }

  function pop(el) {
    if (!el) return;
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }

  return { sparkle, pop };
})();