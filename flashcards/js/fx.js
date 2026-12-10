// Celebration effects: confetti burst and sparkle from an element.
const FX = (() => {
  const COLORS = ['#58cc02', '#1cb0f6', '#ffc800', '#ff9600', '#ff4b4b', '#ce82ff'];

  function confetti(el) {
    const rect = (el && el.getBoundingClientRect) ? el.getBoundingClientRect()
      : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const n = 26;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      s.className = 'sparkle';
      const angle = Math.random() * Math.PI * 2;
      const dist = 60 + Math.random() * 110;
      s.style.left = cx + 'px';
      s.style.top = cy + 'px';
      s.style.background = COLORS[i % COLORS.length];
      s.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
      s.style.setProperty('--dy', Math.sin(angle) * dist + 'px');
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 1050);
    }
  }

  function sparkle(el) { confetti(el); }

  function pop(el) {
    if (!el) return;
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }

  return { confetti, sparkle, pop };
})();