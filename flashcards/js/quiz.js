// Mode 2: Auto multiple-choice and code-output quiz with 4 options, wrong-answer review and bonus XP.
const QuizMode = (() => {
  let questions = [];
  let qIndex = 0;
  let score = 0;
  let answered = false;
  let missed = [];

  const $ = id => document.getElementById(id);

  // Build a question: correct definition plus 3 wrong definitions from other cards.
  // Prefer distractors with similar length so they are not obviously wrong.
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
      return {
        prompt: card.term,
        code: card.isCode ? card.code : '',
        correct: card.definition,
        options
      };
    });
  }

  function start() {
    const deck = Builder.getActive();
    if (!deck || deck.cards.length < 2) {
      $('quizQuestion').textContent = 'Add at least 2 cards to run a quiz.';
      $('quizOptions').innerHTML = '';
      $('quizCode').hidden = true;
      $('btnNextQ').disabled = true;
      $('quizProgress').textContent = '';
      $('quizResult').hidden = true;
      $('quizReview').hidden = true;
      return;
    }
    questions = buildQuestions(deck.cards);
    qIndex = 0;
    score = 0;
    missed = [];
    $('quizResult').hidden = true;
    $('quizReview').hidden = true;
    $('btnNextQ').textContent = 'Next';
    render();
  }

  function render() {
    const q = questions[qIndex];
    answered = false;
    $('quizProgress').textContent = `Question ${qIndex + 1} of ${questions.length}`;
    $('quizScore').textContent = score;
    $('quizQuestion').textContent = q.prompt;
    $('quizCode').textContent = q.code || '';
    $('quizCode').hidden = !q.code;
    $('quizFeedback').textContent = '';
    $('quizFeedback').className = 'feedback';
    $('btnNextQ').disabled = true;

    const box = $('quizOptions');
    box.innerHTML = '';
    q.options.forEach((opt, i) => {
      const b = document.createElement('button');
      b.className = 'opt' + (q.code ? ' code-opt' : '');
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
    document.querySelectorAll('#quizOptions .opt').forEach(b => {
      b.disabled = true;
      if (b.textContent === q.correct) b.classList.add('correct');
    });
    const fb = $('quizFeedback');
    if (opt === q.correct) {
      score++;
      btn.classList.add('correct');
      fb.textContent = 'Correct!';
      fb.classList.add('good');
      Gamify.reward('quizRight', btn);
    } else {
      btn.classList.add('wrong');
      fb.textContent = 'Not quite. The correct answer is highlighted.';
      fb.classList.add('bad');
      missed.push(q);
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
    $('quizCode').hidden = true;
    $('quizQuestion').textContent = 'Quiz complete!';
    $('quizProgress').textContent = '';
    $('btnNextQ').disabled = true;
    const r = $('quizResult');
    r.hidden = false;
    r.textContent = `You scored ${score} / ${questions.length} (${pct}%). ` +
      (pct >= 80 ? 'Excellent work! Bonus XP earned.' : pct >= 50 ? 'Good progress, review the misses.' : 'Keep practicing, you will get there.');

    const review = $('quizReview');
    review.innerHTML = '';
    if (missed.length) {
      const h = document.createElement('h3');
      h.textContent = 'Review your wrong answers';
      review.appendChild(h);
      const ul = document.createElement('ul');
      missed.forEach(m => {
        const li = document.createElement('li');
        const strong = document.createElement('strong');
        strong.textContent = m.prompt;
        li.appendChild(strong);
        li.appendChild(document.createTextNode(' → ' + m.correct));
        ul.appendChild(li);
      });
      review.appendChild(ul);
      review.hidden = false;
    } else {
      review.hidden = true;
    }

    Gamify.reward('quizDone', r);
  }

  function bindEvents() {
    $('btnNextQ').addEventListener('click', next);
    $('btnRestartQuiz').addEventListener('click', start);
  }

  return { start, bindEvents };
})();