// Splits messy pasted notes into {term, definition} cards.
// Supports: "Term - Definition", "Term: Definition", "Question? Answer", "Term – Definition".
function parseNotes(text) {
  const cards = [];
  const lines = String(text || '').split(/\r?\n/);

  for (let raw of lines) {
    const line = raw.trim().replace(/^[-*•\d.)\s]+(?=\S)/, (m) => (/^\d/.test(m) || /^[*•]/.test(m) ? '' : m));
    if (!line) continue;

    let term = '', definition = '';

    // 1) Question? Answer
    const qMatch = line.match(/^(.+?\?)\s+(.+)$/);
    if (qMatch) {
      term = qMatch[1].trim();
      definition = qMatch[2].trim();
    } else {
      // 2) Term - Definition  or  Term – Definition  or  Term: Definition
      const sepMatch = line.match(/^(.+?)\s+[-–—]\s+(.+)$/) || line.match(/^([^:]+?):\s+(.+)$/);
      if (sepMatch) {
        term = sepMatch[1].trim();
        definition = sepMatch[2].trim();
      }
    }

    if (term && definition) {
      cards.push({ term, definition });
    }
  }
  return cards;
}

// Shuffle helper (Fisher-Yates)
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}