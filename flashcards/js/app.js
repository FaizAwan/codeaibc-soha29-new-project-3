// App entry: wires up account, tabs, theme, sound, gamification and all modes.
(function () {
  const TAB_STEP = { builder: 0, flip: 1, quiz: 2, speed: 3 };

  function showView(name) {
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.view === name));
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + name));
    Gamify.setStep(TAB_STEP[name] ?? 0);
    const deck = Builder.getActive();
    if (name === 'flip' && deck) FlipMode.start(deck, false);
    if (name === 'quiz') QuizMode.start();
    if (name === 'speed') SpeedMode.finish();
  }

  function loadAccount() {
    // Each account gets its own decks, streak and XP. Re-init everything.
    Builder.init(() => {});
    Gamify.loadState();
    const active = Builder.getActive();
    if (document.getElementById('view-flip').classList.contains('active') && active) {
      FlipMode.start(active, false);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    Theme.init();
    Sound.bind();
    Gamify.loadState();
    Builder.bindEvents();
    FlipMode.bindEvents();
    QuizMode.bindEvents();
    SpeedMode.bindEvents();

    Account.init(loadAccount);
    Builder.init(() => {});

    document.querySelectorAll('.tab').forEach(t => {
      t.addEventListener('click', () => showView(t.dataset.view));
    });

    showView('builder');
  });
})();