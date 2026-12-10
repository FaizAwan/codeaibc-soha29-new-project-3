// Mode 3: Timed exam drill. Type the answer for the shown term before time runs out.
const SpeedMode = (() => {
  let deckCards = [];
  let current = null;
  let timer = null;
  let timeLeft = 60;
  let totalTime = 60;
  let correct = 0;
  let wrong = 0;
  let running = false;

  const $ = id => document.getElementById(id);

  function normalize(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9 ]+/g, '').replace(/\s+/g, ' ').trim();
  }

  // Accept an answer if it is close enough (allows small typos).
  function isMatch(input, target) {
    const a = normalize(input);
    const b = normalize(target);
    if (!a) return false;
    if (a === b) return true;
    if (b.length > 12 && (b.includes(a) || a.includes(b)) && a.length > b.length * 0.6) return true;
    return levenshtein(a, b) <= Math.max(1, Math.floor(b.length * 0.15));
  }

  function levenshtein(a, b) {
    const m = [];
    for (let i = 0; i <= b.length; i++) m[i] = [i];
    for (let j = 0; j <= a.length; j++) m[0][j] = j;
    for (let i = 1; i <= b.length; i++) {
      for (let j = 1; j <= a.length; j++) {
        m[i][j] = b[i - 1] === a[j - 1]
          ? m[i - 1][j - 1]
          : Math.min(m[i - 1][j - 1] + 1, m[i][j - 1] + 1, m[i - 1][j] + 1);
      }
    }
    return m[b.length][a.length];
  }

  function nextCard() {
    current = deckCards[Math.floor(Math.random() * deckCards.length)];
    $('speedPrompt').textContent = current.term;
    $('speedCode').textContent = current.isCode ? current.code : '';
    $('speedCode').hidden = !current.isCode;
    $('speedInput').value = '';
    $('speedInput').focus();
  }

  function start() {
    const deck = Builder.getActive();
    if (!deck || deck.cards.length < 1) {
      $('speedFeedback').textContent = 'Add some cards first.';
      return;
    }
    deckCards = deck.cards.slice();
    totalTime = parseInt($('speedDuration').value, 10) || 60;
    timeLeft = totalTime;
    correct = 0;
    wrong = 0;
    running = true;
    $('speedResult').hidden = true;
    $('speedScore').textContent = 0;
    $('speedWrong').textContent = 0;
    $('speedTime').textContent = timeLeft;
    $('speedBar').style.transition = 'none';
    $('speedBar').style.width = '100%';
    void $('speedBar').offsetWidth;
    $('speedBar').style.transition = 'width 1s linear';
    $('speedInput').disabled = false;
    $('btnSpeedSubmit').disabled = false;
    $('btnSpeedStop').disabled = false;
    $('btnSpeedStart').disabled = true;
    $('speedDuration').disabled = true;
    $('speedFeedback').textContent = '';
    nextCard();
    clearInterval(timer);
    timer = setInterval(tick, 1000);
  }

  function tick() {
    timeLeft--;
    $('speedTime').textContent = timeLeft;
    $('speedBar').style.width = (timeLeft / totalTime * 100) + '%';
    if (timeLeft <= 0) finish();
  }

  function submit(e) {
    e.preventDefault();
    if (!running || !current) return;
    const ok = isMatch($('speedInput').value, current.definition);
    if (ok) {
      correct++;
      $('speedFeedback').textContent = 'Correct!';
      $('speedFeedback').className = 'feedback good';
      Gamify.reward('quizRight', $('btnSpeedSubmit'));
    } else {
      wrong++;
      $('speedFeedback').textContent = `Answer: ${current.definition}`;
      $('speedFeedback').className = 'feedback bad';
    }
    $('speedScore').textContent = correct;
    $('speedWrong').textContent = wrong;
    nextCard();
  }

  function finish() {
    if (!running && !deckCards.length) return;
    const wasRunning = running;
    clearInterval(timer);
    running = false;
    $('speedInput').disabled = true;
    $('btnSpeedSubmit').disabled = true;
    $('btnSpeedStop').disabled = true;
    $('btnSpeedStart').disabled = false;
    $('speedDuration').disabled = false;
    $('speedBar').style.width = '0%';
    $('speedPrompt').textContent = "Time's up!";
    $('speedCode').hidden = true;
    const total = correct + wrong;
    const acc = total ? Math.round((correct / total) * 100) : 0;
    const r = $('speedResult');
    if (wasRunning) {
      r.hidden = false;
      r.textContent = `${correct} correct, ${wrong} wrong in ${totalTime}s. Accuracy ${acc}%.`;
      Gamify.reward('speedRound', r);
    }
  }

  function bindEvents() {
    $('btnSpeedStart').addEventListener('click', start);
    $('btnSpeedStop').addEventListener('click', finish);
    $('speedForm').addEventListener('submit', submit);
  }

  return { bindEvents, start, finish };
})();