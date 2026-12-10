// Deck Builder: create, edit, delete cards and decks, import/export JSON.
const Builder = (() => {
  let decks = [];
  let activeId = null;
  let editingCardId = null;
  let onChange = () => {};

  const SAMPLE = {
    name: 'Sample: Biology & Coding Basics',
    cards: [
      { id: uid(), term: 'Mitochondria', definition: 'Organelle that produces most of the cell\'s ATP energy' },
      { id: uid(), term: 'Nucleus', definition: 'Membrane-bound organelle holding the cell\'s DNA' },
      { id: uid(), term: 'Ribosome', definition: 'Structure where proteins are synthesized from mRNA' },
      { id: uid(), term: 'Photosynthesis', definition: 'Process plants use to convert light, water and CO2 into glucose' },
      { id: uid(), term: 'Osmosis', definition: 'Movement of water across a membrane from low to high solute concentration' },
      { id: uid(), term: 'What is a variable?', definition: 'A named container that stores a value that can change' },
      { id: uid(), term: 'What is a function?', definition: 'A reusable block of code that performs a specific task' },
      { id: uid(), term: 'What does DOM stand for?', definition: 'Document Object Model' },
      { id: uid(), term: 'What is recursion?', definition: 'A function that calls itself to solve a smaller version of the problem' },
      { id: uid(), term: 'Binary search - time complexity', definition: 'O(log n)' }
    ]
  };

  function init(callback) {
    onChange = callback;
    decks = Store.load();
    if (!decks.length) {
      decks.push({ id: uid(), name: SAMPLE.name, cards: SAMPLE.cards.map(c => ({ ...c, status: null })) });
      persist();
    }
    activeId = Store.getActiveId();
    if (!decks.find(d => d.id === activeId)) activeId = decks[0].id;
    Store.setActiveId(activeId);
    renderSelect();
    renderDeckFields();
    renderCards();
    onChange(getActive());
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

  function renderSelect() {
    const sel = document.getElementById('deckSelect');
    sel.innerHTML = '';
    decks.forEach(d => {
      const o = document.createElement('option');
      o.value = d.id;
      o.textContent = `${d.name} (${d.cards.length})`;
      if (d.id === activeId) o.selected = true;
      sel.appendChild(o);
    });
  }

  function renderDeckFields() {
    const deck = getActive();
    document.getElementById('deckName').value = deck ? deck.name : '';
  }

  function renderCards() {
    const deck = getActive();
    const list = document.getElementById('cardList');
    const count = document.getElementById('cardCount');
    list.innerHTML = '';
    if (!deck) { count.textContent = ''; return; }
    count.textContent = `(${deck.cards.length})`;

    deck.cards.forEach(card => {
      const li = document.createElement('li');
      li.innerHTML = `
        <div class="txt"><div class="term"></div><div class="def"></div></div>
        <button data-act="edit">Edit</button>
        <button data-act="del">Delete</button>`;
      li.querySelector('.term').textContent = card.term;
      li.querySelector('.def').textContent = card.definition;
      li.querySelector('[data-act="edit"]').onclick = () => startEdit(card.id);
      li.querySelector('[data-act="del"]').onclick = () => deleteCard(card.id);
      list.appendChild(li);
    });
    if (!deck.cards.length) {
      list.innerHTML = '<li class="muted">No cards yet. Paste notes above or add one below.</li>';
    }
  }

  function startEdit(cardId) {
    const deck = getActive();
    const card = deck.cards.find(c => c.id === cardId);
    if (!card) return;
    editingCardId = cardId;
    document.getElementById('fTerm').value = card.term;
    document.getElementById('fDef').value = card.definition;
    document.getElementById('fId').value = cardId;
    document.getElementById('btnSaveCard').textContent = 'Save changes';
    document.getElementById('btnCancelEdit').hidden = false;
    document.getElementById('fTerm').focus();
  }

  function cancelEdit() {
    editingCardId = null;
    document.getElementById('cardForm').reset();
    document.getElementById('fId').value = '';
    document.getElementById('btnSaveCard').textContent = 'Add card';
    document.getElementById('btnCancelEdit').hidden = true;
  }

  function saveCardFromForm(e) {
    e.preventDefault();
    const deck = getActive();
    if (!deck) return;
    const term = document.getElementById('fTerm').value.trim();
    const definition = document.getElementById('fDef').value.trim();
    if (!term || !definition) return;

    if (editingCardId) {
      const card = deck.cards.find(c => c.id === editingCardId);
      if (card) { card.term = term; card.definition = definition; }
    } else {
      deck.cards.push({ id: uid(), term, definition, status: null });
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
    const d = { id: uid(), name: 'Untitled deck', cards: [] };
    decks.push(d);
    persist();
    setActive(d.id);
    renderSelect();
  }

  function deleteDeck() {
    if (decks.length === 1) {
      decks = [{ id: uid(), name: 'My deck', cards: [] }];
    } else {
      decks = decks.filter(d => d.id !== activeId);
    }
    activeId = decks[0].id;
    persist();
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

  function parseIntoDeck() {
    const deck = getActive();
    if (!deck) return 0;
    const text = document.getElementById('notesInput').value;
    const found = parseNotes(text);
    found.forEach(c => deck.cards.push({ id: uid(), term: c.term, definition: c.definition, status: null }));
    persist();
    renderSelect();
    renderCards();
    onChange(deck);
    return found.length;
  }

  function exportDeck() {
    const deck = getActive();
    if (!deck) return;
    const payload = {
      format: 'cardstudio-deck',
      version: 1,
      name: deck.name,
      cards: deck.cards.map(c => ({ term: c.term, definition: c.definition }))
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
            .map(c => ({ id: uid(), term: String(c.term), definition: String(c.definition), status: null }));
          const deck = { id: uid(), name: data.name || file.name.replace(/\.json$/i, ''), cards };
          decks.push(deck);
          persist();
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
    document.getElementById('deckSelect').addEventListener('change', e => setActive(e.target.value));
    document.getElementById('deckName').addEventListener('input', e => renameDeck(e.target.value));
    document.getElementById('btnNewDeck').addEventListener('click', newDeck);
    document.getElementById('btnDeleteDeck').addEventListener('click', () => {
      if (confirm('Delete this deck permanently?')) deleteDeck();
    });
    document.getElementById('btnSample').addEventListener('click', () => {
      const d = { id: uid(), name: SAMPLE.name, cards: SAMPLE.cards.map(c => ({ ...c, id: uid(), status: null })) };
      decks.push(d);
      persist();
      setActive(d.id);
      renderSelect();
    });
    document.getElementById('btnParse').addEventListener('click', () => {
      const n = parseIntoDeck();
      alert(n ? `Added ${n} card(s) from your notes.` : 'No cards detected. Use "Term - Definition" or "Question? Answer" per line.');
      if (n) document.getElementById('notesInput').value = '';
    });
    document.getElementById('btnExport').addEventListener('click', exportDeck);
    document.getElementById('importFile').addEventListener('change', async e => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const n = await importDeckFile(file);
        alert(`Imported deck with ${n} card(s).`);
      } catch (err) {
        alert('That file is not a valid deck JSON.');
      }
      e.target.value = '';
    });
    document.getElementById('cardForm').addEventListener('submit', saveCardFromForm);
    document.getElementById('btnCancelEdit').addEventListener('click', cancelEdit);
  }

  return { init, bindEvents, getActive, getDecks, persist, setActive, renderSelect, onStatusChange: () => {} };
})();