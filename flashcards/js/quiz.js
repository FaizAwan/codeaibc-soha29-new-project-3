// Mode 2: Multiple choice quiz with smart distractors from other cards.
const QuizMode = (() => {
  let questions = [];
  let qIndex = 0;
  let score = 0;
  let answered = false;

  const $ = id => document.getElementById(id);

  // Build a question: correct definition plus 3 wrong definitions from other cards.
  // Prefer distractors that are similar in length so they are not obviously wrong.
  function buildQuestions(cards) {
    if (cards.length < 2) return [];
    return shuffle(cards).map(card => {
      const others = cards.filter(c => c.id !== card.id);
      const sameLen = [...others].sort(
        (a, b) => Math.abs(a.definition.length - card.definition.length) -
                  Math.abs(b.definition.length - card.definition.length)
      );
      const pool = shuffle(sameLen.slice(0, Math.min(8, sameLen.length)));
      const wrong = [...new Set(pool.map(c => c.definition))]
        .filter(d => d !== card.definition)
        .slice(0, 3);
      const options = shuffle([card.definition, ...wrong]);
      return { prompt: card.term, correct: card.definition, options };
    });
  }

  function start() {
    const deck = Builder.getActive();
    if (!deck || deck.cards.length < 2) {
      $('quizQuestion').textContent = 'Add at least 2 cards to run a quiz.';
      $('quizOptions').innerHTML = '';
      $('btnNextQ').disabled = true;
      $('quizProgress').textContent = '';
      $('quizResult').hidden = true;
      return;
    }
    questions = buildQuestions(deck.cards);
    qIndex = 0;
    score = 0;
    $('quizResult').hidden = true;
    $('btnNextQ').textContent = 'Next';
    render();
  }

  function render() {
    const q = questions[qIndex];
    answered = false;
    $('quizProgress').textContent = `Question ${qIndex + 1} of ${questions.length}`;
    $('quizScore').textContent = score;
    $('quizQuestion').textContent = q.prompt;
    $('quizFeedback').textContent = '';
    $('quizFeedback').className = 'feedback';
    $('btnNextQ').disabled = true;

    const box = $('quizOptions');
    box.innerHTML = '';
    q.options.forEach((opt, i) => {
      const b = document.createElement('button');
      b.className = 'opt';
      b.textContent = opt;
      b.style.animationDelay = (i * 0.06) + 's';
      b.addEventListener('click', () => choose(b, opt));
      box.appendChild(b);
    });
  }

  function choose(btn, opt) {
    if (answered) return;
    answered = true;
    const q = questions[qIndex];
    const buttons = document.querySelectorAll('#quizOptions .opt');
    buttons.forEach(b => {
      b.disabled = true;
      if (b.textContent === q.correct) b.classList.add('correct');
    });
    const fb = $('quizFeedback');
    if (opt === q.correct) {
      score++;
      btn.classList.add('correct');
      fb.textContent = 'Correct!';
      fb.classList.add('good');
      FX.sparkle(btn);
    } else {
      btn.classList.add('wrong');
      fb.textContent = 'Not quite. The correct answer is highlighted.';
      fb.classList.add('bad');
    }
    $('quizScore').textContent = score;
    $('btnNextQ').disabled = false;
    $('btnNextQ').textContent = qIndex === questions.length - 1 ? 'See results' : 'Next';
  }

  function next() {
    if (qIndex < questions.length - 1) {
      qIndex++;
      render();
    } else {
      showResult();
    }
  }

  function showResult() {
    const pct = Math.round((score / questions.length) * 100);
    $('quizOptions').innerHTML = '';
    $('quizQuestion').textContent = 'Quiz complete!';
    $('quizProgress').textContent = '';
    $('btnNextQ').disabled = true;
    const r = $('quizResult');
    r.hidden = false;
    r.textContent = `You scored ${score} / ${questions.length} (${pct}%). ` +
      (pct >= 80 ? 'Excellent work!' : pct >= 50 ? 'Good progress, review the misses.' : 'Keep practicing, you will get there.');
    if (pct >= 80) FX.sparkle(r);
  }

  function bindEvents() {
    $('btnNextQ').addEventListener('click', next);
    $('btnRestartQuiz').addEventListener('click', start);
  }

  return { start, bindEvents };
})();