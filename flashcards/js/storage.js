// Storage helpers. All data is saved under a key scoped to the signed-in account
// (email or guest), so each person's subjects, decks, streak and XP stay separate.
const Store = (() => {
  const BASE = 'cardstudio.v3';
  const ACCOUNT_KEY = 'cardstudio.account.v2';

  function getAccount() {
    try { return localStorage.getItem(ACCOUNT_KEY) || 'guest'; } catch (e) { return 'guest'; }
  }
  function setAccount(id) {
    try { localStorage.setItem(ACCOUNT_KEY, id); } catch (e) {}
  }
  function scopedKey(suffix) {
    return `${BASE}:${getAccount()}:${suffix}`;
  }

  return {
    getAccount,
    setAccount,
    load() {
      try {
        const raw = localStorage.getItem(scopedKey('decks'));
        return raw ? JSON.parse(raw) : [];
      } catch (e) {
        console.warn('Could not read saved decks', e);
        return [];
      }
    },
    save(decks) {
      try { localStorage.setItem(scopedKey('decks'), JSON.stringify(decks)); } catch (e) {}
    },
    getActiveId() {
      return localStorage.getItem(scopedKey('activeDeck'));
    },
    setActiveId(id) {
      if (id) localStorage.setItem(scopedKey('activeDeck'), id);
      else localStorage.removeItem(scopedKey('activeDeck'));
    },
    // Generic per-account key/value (used by gamification: xp, streak, subjects)
    getJSON(suffix, fallback) {
      try {
        const raw = localStorage.getItem(scopedKey(suffix));
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) { return fallback; }
    },
    setJSON(suffix, value) {
      try { localStorage.setItem(scopedKey(suffix), JSON.stringify(value)); } catch (e) {}
    }
  };
})();

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}