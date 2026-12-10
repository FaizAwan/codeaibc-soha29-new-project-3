// Mode 1: 3D flip flashcards with Mastered / Still Learning tracking and code-block support.
const FlipMode = (() => {
  let queue = [];
  let index = 0;
  let flipped = false;

  const $ = id => document.getElementById(id);

  function start(deck, onlyLearning = false) {
    if (!deck) return;
    const pool = deck.cards.filter(c => !onlyLearning || c.status === 'learning');
    queue = shuffle(pool);
    index = 0;
    flipped = false;
    render();
  }

  // Shows a code box only when the card has code.
  function setCode(el, code) {
    el.textContent = code || '';
    el.hidden = !code;
  }

  function render() {
    const deck = Builder.getActive();
    if (!deck) return;
    const total = queue.length;
    const known = deck.cards.filter(c => c.status === 'known').length;
    const learning = deck.cards.filter(c => c.status === 'learning').length;
    $('knownCount').textContent = known;
    $('learningCount').textContent = learning;
    $('remainCount').textContent = Math.max(0, total - index);

    const done = index >= total;
    $('flipScene').style.display = done ? 'none' : '';
    $('btnKnow').disabled = done;
    $('btnLearning').disabled = done;
    $('flipDone').hidden = !done;
    $('btnReviewLearning').hidden = !(done && learning > 0);

    if (!done) {
      const card = queue[index];
      $('frontText').textContent = card.term;
      $('backText').textContent = card.definition;
      setCode($('frontCode'), card.isCode ? card.code : '');
      setCode($('backCode'), '');
      flipped = false;
      $('flipCard').classList.remove('flipped');
      FX.pop($('flipCard'));
    }
  }

  function flip() {
    if (index >= queue.length) return;
    flipped = !flipped;
    $('flipCard').classList.toggle('flipped', flipped);
  }

  function mark(status) {
    if (index >= queue.length) return;
    const card = queue[index];
    const deck = Builder.getActive();
    const real = deck.cards.find(c => c.id === card.id);
    if (real) real.status = status;
    Builder.persist();
    Gamify.reward(status === 'known' ? 'knowIt' : 'learning', $('btnKnow'));
    index++;
    render();
    if (index >= queue.length) {
      Gamify.reward('quizDone', $('flipDone'));
    }
  }

  function reset() {
    const deck = Builder.getActive();
    if (!deck) return;
    deck.cards.forEach(c => c.status = null);
    Builder.persist();
    start(deck, false);
  }

  function bindEvents() {
    $('flipScene').addEventListener('click', flip);
    $('btnKnow').addEventListener('click', () => mark('known'));
    $('btnLearning').addEventListener('click', () => mark('learning'));
    $('btnRestartFlip').addEventListener('click', reset);
    $('btnReviewLearning').addEventListener('click', () => start(Builder.getActive(), true));
    document.addEventListener('keydown', e => {
      if (!$('view-flip').classList.contains('active')) return;
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (e.key === ' ') { e.preventDefault(); flip(); }
      if (e.key === 'ArrowRight') mark('known');
      if (e.key === 'ArrowLeft') mark('learning');
    });
  }

  return { start, bindEvents, render };
})();