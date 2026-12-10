// Deck Builder: subjects and levels, cards (with code blocks), decks, import/export JSON.
const Builder = (() => {
  let decks = [];
  let activeId = null;
  let editingCardId = null;
  let onChange = () => {};
  let levelFilter = 'all';
  let subjectFilter = '';

  const $ = id => document.getElementById(id);

  function init(callback) {
    onChange = callback || (() => {});
    decks = Store.load();
    if (!decks.length) {
      const starter = Starters.build('bio-cells');
      decks.push({ id: uid(), name: starter.name, subject: starter.subject, level: starter.level, cards: starter.cards.map(toCard) });
      persist();
    }
    activeId = Store.getActiveId();
    if (!decks.find(d => d.id === activeId)) activeId = decks[0].id;
    Store.setActiveId(activeId);
    refreshSubjectOptions();
    renderSelect();
    renderDeckFields();
    renderCards();
    onChange(getActive());
  }

  function toCard(c) {
    return {
      id: uid(),
      term: c.term,
      definition: c.definition,
      code: c.code || '',
      isCode: !!(c.isCode || c.code),
      status: null
    };
  }

  function persist() { Store.save(decks); }
  function getDecks() { return decks; }
  function getActive() { return decks.find(d => d.id === activeId) || null; }

  function setActive(id) {
    activeId = id;
    Store.setActiveId(id);
    renderDeckFields();
    renderCards();
    onChange(getActive());
  }

  // Keeps the subject dropdown and the datalist of subjects in sync with decks and levels.
  function refreshSubjectOptions() {
    const sel = $('subjectSelect');
    const subjects = [...new Set(decks.map(d => d.subject).filter(Boolean))].sort();
    const starterSubjects = Starters.subjects(levelFilter);
    const all = [...new Set([...subjects, ...(levelFilter === 'all' ? [] : starterSubjects)])].sort();
    sel.innerHTML = '';
    const any = document.createElement('option');
    any.value = '';
    any.textContent = 'All subjects';
    sel.appendChild(any);
    all.forEach(s => {
      const o = document.createElement('option');
      o.value = s;
      o.textContent = s;
      if (s === subjectFilter) o.selected = true;
      sel.appendChild(o);
    });
    const dl = $('subjectList');
    dl.innerHTML = '';
    [...new Set([...subjects, ...Starters.subjects('all')])].sort().forEach(s => {
      const o = document.createElement('option');
      o.value = s;
      dl.appendChild(o);
    });
  }

  function visibleDecks() {
    return decks.filter(d =>
      (levelFilter === 'all' || d.level === levelFilter) &&
      (!subjectFilter || d.subject === subjectFilter)
    );
  }

  function renderSelect() {
    const sel = $('deckSelect');
    sel.innerHTML = '';
    let list = visibleDecks();
    // Always keep the active deck visible even if filtered out.
    const active = getActive();
    if (active && !list.includes(active)) list = [active, ...list];
    list.forEach(d => {
      const o = document.createElement('option');
      o.value = d.id;
      o.textContent = `${d.name} · ${d.subject || 'General'} (${d.cards.length})`;
      if (d.id === activeId) o.selected = true;
      sel.appendChild(o);
    });
  }

  function renderDeckFields() {
    const deck = getActive();
    $('deckName').value = deck ? deck.name : '';
    $('deckSubject').value = deck ? (deck.subject || '') : '';
    $('deckLevel').value = deck ? (deck.level || 'Coding / Tech') : 'Coding / Tech';
  }

  function renderCards() {
    const deck = getActive();
    const list = $('cardList');
    const count = $('cardCount');
    list.innerHTML = '';
    if (!deck) { count.textContent = ''; return; }
    count.textContent = `(${deck.cards.length})`;

    deck.cards.forEach(card => {
      const li = document.createElement('li');
      li.innerHTML = `
        <div class="txt"><div class="term"></div><div class="def"></div><div class="tags"></div></div>
        <button data-act="edit">Edit</button>
        <button data-act="del">Delete</button>`;
      li.querySelector('.term').textContent = card.term;
      li.querySelector('.def').textContent = card.definition;
      const tags = li.querySelector('.tags');
      if (card.isCode) {
        const t = document.createElement('span');
        t.className = 'tag code';
        t.textContent = 'code';
        tags.appendChild(t);
      }
      li.querySelector('[data-act="edit"]').onclick = () => startEdit(card.id);
      li.querySelector('[data-act="del"]').onclick = () => deleteCard(card.id);
      list.appendChild(li);
    });
    if (!deck.cards.length) {
      list.innerHTML = '<li class="muted">No cards yet. Paste notes above, load a starter deck, or add one below.</li>';
    }
  }

  function syncCodeToggle() {
    const on = $('fIsCode').checked;
    $('fCode').hidden = !on;
  }

  function startEdit(cardId) {
    const deck = getActive();
    const card = deck.cards.find(c => c.id === cardId);
    if (!card) return;
    editingCardId = cardId;
    $('fTerm').value = card.term;
    $('fDef').value = card.definition;
    $('fCode').value = card.code || '';
    $('fIsCode').checked = !!card.isCode;
    syncCodeToggle();
    $('fId').value = cardId;
    $('btnSaveCard').textContent = 'Save changes';
    $('btnCancelEdit').hidden = false;
    $('fTerm').focus();
  }

  function cancelEdit() {
    editingCardId = null;
    $('cardForm').reset();
    $('fId').value = '';
    $('btnSaveCard').textContent = 'Add card';
    $('btnCancelEdit').hidden = true;
    syncCodeToggle();
  }

  function saveCardFromForm(e) {
    e.preventDefault();
    const deck = getActive();
    if (!deck) return;
    const term = $('fTerm').value.trim();
    const definition = $('fDef').value.trim();
    const isCode = $('fIsCode').checked;
    // Code is kept with its indentation (no trim on the code body).
    const code = isCode ? $('fCode').value.replace(/\s+$/, '') : '';
    if (!term || !definition) return;

    if (editingCardId) {
      const card = deck.cards.find(c => c.id === editingCardId);
      if (card) Object.assign(card, { term, definition, code, isCode });
    } else {
      deck.cards.push({ id: uid(), term, definition, code, isCode, status: null });
      Gamify.reward('addCard', $('btnSaveCard'));
    }
    persist();
    cancelEdit();
    renderSelect();
    renderCards();
    onChange(deck);
  }

  function deleteCard(cardId) {
    const deck = getActive();
    deck.cards = deck.cards.filter(c => c.id !== cardId);
    persist();
    renderSelect();
    renderCards();
    onChange(deck);
  }

  function newDeck() {
    const subject = $('deckSubject').value.trim() || 'General';
    const level = $('deckLevel').value;
    const d = { id: uid(), name: 'Untitled deck', subject, level, cards: [] };
    decks.push(d);
    persist();
    refreshSubjectOptions();
    setActive(d.id);
    renderSelect();
  }

  // Loads the starter that matches the chosen subject. If the subject has no
  // starter, the first starter for the selected level is used instead.
  function pickStarterId() {
    const wanted = $('deckSubject').value.trim().toLowerCase();
    const level = $('deckLevel').value;
    const all = Starters.list();
    const exact = all.find(s => s.subject.toLowerCase() === wanted);
    if (exact) return exact.id;
    const sameLevel = all.find(s => s.level === level);
    return (sameLevel || all[0]).id;
  }

  function loadStarter() {
    const starter = Starters.build(pickStarterId());
    if (!starter) return;
    const d = { id: uid(), name: starter.name, subject: starter.subject, level: starter.level, cards: starter.cards.map(toCard) };
    decks.push(d);
    persist();
    refreshSubjectOptions();
    setActive(d.id);
    renderSelect();
    Gamify.toast(`Loaded "${d.name}" (${d.cards.length} cards)`);
  }

  function deleteDeck() {
    if (decks.length === 1) {
      decks = [{ id: uid(), name: 'My deck', subject: 'General', level: 'Coding / Tech', cards: [] }];
    } else {
      decks = decks.filter(d => d.id !== activeId);
    }
    activeId = decks[0].id;
    persist();
    refreshSubjectOptions();
    setActive(activeId);
    renderSelect();
  }

  function renameDeck(name) {
    const deck = getActive();
    if (!deck) return;
    deck.name = name.trim() || 'Untitled deck';
    persist();
    renderSelect();
  }

  function updateDeckMeta() {
    const deck = getActive();
    if (!deck) return;
    deck.subject = $('deckSubject').value.trim() || 'General';
    deck.level = $('deckLevel').value;
    persist();
    refreshSubjectOptions();
    renderSelect();
  }

  function parseIntoDeck() {
    const deck = getActive();
    if (!deck) return 0;
    const found = parseNotes($('notesInput').value);
    found.forEach(c => deck.cards.push(toCard(c)));
    persist();
    renderSelect();
    renderCards();
    onChange(deck);
    if (found.length) Gamify.reward('parse', $('btnParse'));
    return found.length;
  }

  function exportDeck() {
    const deck = getActive();
    if (!deck) return;
    const payload = {
      format: 'cardstudio-deck',
      version: 2,
      name: deck.name,
      subject: deck.subject || 'General',
      level: deck.level || 'Coding / Tech',
      cards: deck.cards.map(c => ({
        term: c.term,
        definition: c.definition,
        code: c.isCode ? (c.code || '') : '',
        isCode: !!c.isCode
      }))
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (deck.name || 'deck').replace(/[^\w-]+/g, '_') + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 500);
    Gamify.reward('deckExport', $('btnExport'));
  }

  function importDeckFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(reader.result);
          if (!data || !Array.isArray(data.cards)) throw new Error('Invalid deck file');
          const cards = data.cards
            .filter(c => c && c.term && c.definition)
            .map(c => toCard({ term: String(c.term), definition: String(c.definition), code: c.code || '', isCode: !!c.isCode }));
          const deck = {
            id: uid(),
            name: data.name || file.name.replace(/\.json$/i, ''),
            subject: data.subject || 'General',
            level: data.level || 'Coding / Tech',
            cards
          };
          decks.push(deck);
          persist();
          refreshSubjectOptions();
          setActive(deck.id);
          renderSelect();
          resolve(cards.length);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error('Could not read file'));
      reader.readAsText(file);
    });
  }

  function bindEvents() {
    $('levelSelect').addEventListener('change', e => {
      levelFilter = e.target.value;
      subjectFilter = '';
      refreshSubjectOptions();
      renderSelect();
    });
    $('subjectSelect').addEventListener('change', e => {
      subjectFilter = e.target.value;
      renderSelect();
    });
    $('deckSelect').addEventListener('change', e => setActive(e.target.value));
    $('deckName').addEventListener('input', e => renameDeck(e.target.value));
    $('deckSubject').addEventListener('change', updateDeckMeta);
    $('deckLevel').addEventListener('change', updateDeckMeta);
    $('btnNewDeck').addEventListener('click', newDeck);
    $('btnStarter').addEventListener('click', loadStarter);
    $('btnDeleteDeck').addEventListener('click', () => {
      if (confirm('Delete this deck permanently?')) deleteDeck();
    });
    $('btnParse').addEventListener('click', () => {
      const n = parseIntoDeck();
      Gamify.toast(n ? `Added ${n} card(s) from your notes` : 'No cards detected. Use "Term - Definition" or "Question? Answer" per line.');
      if (n) $('notesInput').value = '';
    });
    $('btnExport').addEventListener('click', exportDeck);
    $('importFile').addEventListener('change', async e => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const n = await importDeckFile(file);
        Gamify.toast(`Imported deck with ${n} card(s)`);
      } catch (err) {
        Gamify.toast('That file is not a valid deck JSON.');
      }
      e.target.value = '';
    });
    $('fIsCode').addEventListener('change', syncCodeToggle);
    $('cardForm').addEventListener('submit', saveCardFromForm);
    $('btnCancelEdit').addEventListener('click', cancelEdit);
    syncCodeToggle();
  }

  return { init, bindEvents, getActive, getDecks, persist, setActive, renderSelect, onStatusChange: () => {} };
})();