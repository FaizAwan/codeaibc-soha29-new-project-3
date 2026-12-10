// Gamification: daily streak, XP points, mascot reactions and the step progress bar.
const Gamify = (() => {
  const XP = { addCard: 5, parse: 15, knowIt: 10, learning: 3, quizRight: 10, quizDone: 25, speedRound: 20, deckExport: 5 };
  const STEPS = [
    'Step 1 of 4: Build your deck',
    'Step 2 of 4: Learn with flip cards',
    'Step 3 of 4: Test with the quiz',
    'Step 4 of 4: Beat the speed round'
  ];
  const MASCOT_CHEER = ['🦉', '🎉', '🔥', '⭐', '🏆'];

  let state = { xp: 0, streak: 0, lastDay: null };

  const dayKey = d => {
    const x = d || new Date();
    return `${x.getFullYear()}-${x.getMonth() + 1}-${x.getDate()}`;
  };

  function loadState() {
    state = Store.getJSON('gamify', { xp: 0, streak: 0, lastDay: null });
    // Streak resets if the user skipped a full day
    if (state.lastDay) {
      const last = new Date(state.lastDay);
      const diff = Math.round((new Date(dayKey()) - new Date(dayKey(last))) / 86400000);
      if (diff > 1) state.streak = 0;
    }
    renderStats();
  }

  function saveState() {
    Store.setJSON('gamify', state);
    renderStats();
  }

  function touchStreak() {
    const today = dayKey();
    if (state.lastDay === today) return;
    const yesterday = dayKey(new Date(Date.now() - 86400000));
    state.streak = state.lastDay === yesterday ? state.streak + 1 : 1;
    state.lastDay = today;
  }

  function renderStats() {
    document.getElementById('xpCount').textContent = state.xp;
    document.getElementById('streakCount').textContent = state.streak;
  }

  function reward(kind, sourceEl) {
    const amount = XP[kind] || 0;
    touchStreak();
    state.xp += amount;
    saveState();
    if (amount) xpPop(sourceEl, amount);
    cheer();
    if (kind === 'quizDone' || kind === 'speedRound' || kind === 'knowIt') FX.confetti(sourceEl);
    else if (typeof Sound !== 'undefined') Sound.chime();
  }

  function xpPop(el, amount) {
    const target = el || document.getElementById('xpCount');
    const rect = target.getBoundingClientRect();
    const p = document.createElement('div');
    p.className = 'xp-pop';
    p.textContent = `+${amount} XP`;
    p.style.left = rect.left + rect.width / 2 - 30 + 'px';
    p.style.top = rect.top - 10 + 'px';
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 950);
  }

  function cheer() {
    const m = document.getElementById('mascot');
    if (!m) return;
    m.textContent = MASCOT_CHEER[Math.floor(Math.random() * MASCOT_CHEER.length)];
    m.classList.remove('cheer');
    void m.offsetWidth;
    m.classList.add('cheer');
    setTimeout(() => { m.textContent = '🦉'; }, 1400);
  }

  // Step bar: 4 steps mapped from the active tab
  function setStep(index) {
    const pct = ((index + 1) / STEPS.length) * 100;
    document.getElementById('stepFill').style.width = pct + '%';
    document.getElementById('stepLabel').textContent = STEPS[index];
    // Finishing a step gets a chime and a small burst
    if (typeof Sound !== 'undefined' && setStep.last !== undefined && setStep.last < index) {
      Sound.chime();
    }
    setStep.last = index;
  }

  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast._id);
    toast._id = setTimeout(() => { t.hidden = true; }, 2200);
  }

  function reload() { loadState(); }

  return { reward, setStep, toast, loadState: reload, renderStats };
})();