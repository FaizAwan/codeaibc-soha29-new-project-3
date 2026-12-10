// Subtle Web Audio UI sounds: a soft pop on clicks and a chime on rewards.
// No audio files are needed. Mute state is remembered in localStorage.
const Sound = (() => {
  const KEY = 'cardstudio.sound.v1';
  let ctx = null;
  let muted = false;

  try { muted = localStorage.getItem(KEY) === 'off'; } catch (e) {}

  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // One soft tone with a quick envelope.
  function tone(freq, start, dur, type = 'sine', gain = 0.12) {
    const c = audio();
    if (!c) return;
    const t0 = c.currentTime + start;
    const osc = c.createOscillator();
    const amp = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function pop() {
    if (muted) return;
    const c = audio();
    if (!c) return;
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const amp = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, t0);
    osc.frequency.exponentialRampToValueAtTime(240, t0 + 0.09);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(0.16, t0 + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
    osc.connect(amp).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + 0.14);
  }

  // Rising three-note chime for XP gains and completed steps.
  function chime() {
    if (muted) return;
    tone(659.25, 0.00, 0.22);
    tone(830.61, 0.09, 0.22);
    tone(987.77, 0.18, 0.32);
  }

  function isMuted() { return muted; }

  function setMuted(value) {
    muted = !!value;
    try { localStorage.setItem(KEY, muted ? 'off' : 'on'); } catch (e) {}
    renderToggle();
  }

  function toggle() { setMuted(!muted); }

  function renderToggle() {
    const btn = document.getElementById('btnSound');
    const icon = document.getElementById('soundIcon');
    if (!btn || !icon) return;
    icon.textContent = muted ? '🔇' : '🔊';
    btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    btn.title = muted ? 'Sound off' : 'Sound on';
  }

  function bind() {
    renderToggle();
    const btn = document.getElementById('btnSound');
    if (btn) btn.addEventListener('click', toggle);
    // Soft pop on every button press (ignores disabled buttons).
    document.addEventListener('pointerdown', e => {
      const b = e.target.closest && e.target.closest('button, .opt, .tab');
      if (b && !b.disabled) pop();
    });
  }

  return { pop, chime, toggle, isMuted, bind };
})();