// Storage helpers: all decks live in localStorage under one key.
const STORE_KEY = 'cardstudio.decks.v1';
const ACTIVE_KEY = 'cardstudio.activeDeck.v1';

const Store = {
  load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.warn('Could not read saved decks', e);
      return [];
    }
  },
  save(decks) {
    localStorage.setItem(STORE_KEY, JSON.stringify(decks));
  },
  getActiveId() {
    return localStorage.getItem(ACTIVE_KEY);
  },
  setActiveId(id) {
    if (id) localStorage.setItem(ACTIVE_KEY, id);
    else localStorage.removeItem(ACTIVE_KEY);
  }
};

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}