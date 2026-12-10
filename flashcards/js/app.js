// App entry: wires up tabs, theme, backdrop and modules once the page loads.
(function () {
  const $ = (sel) => document.querySelector(sel);

  function showView(name) {
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.view === name));
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + name));
    const deck = Builder.getActive();
    if (name === 'flip' && deck) FlipMode.start(deck, false);
    if (name === 'quiz') QuizMode.start();
    if (name === 'speed') {
      // Stop any running timed round when leaving the tab
      SpeedMode.finish();
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    Theme.init();
    Theme.buildParticles();

    Builder.init(() => {});
    Builder.bindEvents();
    FlipMode.bindEvents();
    QuizMode.bindEvents();
    SpeedMode.bindEvents();

    document.querySelectorAll('.tab').forEach(t => {
      t.addEventListener('click', () => showView(t.dataset.view));
    });

    document.getElementById('deckSelect').addEventListener('change', () => {
      const active = Builder.getActive();
      if (document.getElementById('view-flip').classList.contains('active')) FlipMode.start(active, false);
    });

    showView('builder');
  });
})();