/* Jikan API client: sessionStorage cache + friendly errors. */

const apiCache = new Map(); // in-memory layer on top of sessionStorage

function cacheGet(key) {
  if (apiCache.has(key)) return apiCache.get(key);
  try {
    const raw = sessionStorage.getItem("anistream:" + key);
    if (raw) {
      const val = JSON.parse(raw);
      apiCache.set(key, val);
      return val;
    }
  } catch (e) { /* storage full or blocked — ignore */ }
  return null;
}

function cacheSet(key, val) {
  apiCache.set(key, val);
  try { sessionStorage.setItem("anistream:" + key, JSON.stringify(val)); } catch (e) { /* ignore */ }
}

/**
 * Fetch a Jikan endpoint with caching.
 * @param {string} path e.g. "/top/anime?limit=18"
 * @returns {Promise<any>} parsed data
 * @throws {Error} with a friendly message on failure
 */
async function jikan(path) {
  const cached = cacheGet(path);
  if (cached) return cached;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(JIKAN_BASE + path, { signal: controller.signal });
    if (res.status === 429) throw new Error("Rate limited — please wait a moment and try again.");
    if (!res.ok) throw new Error("The anime database is unreachable right now.");
    const json = await res.json();
    cacheSet(path, json);
    return json;
  } catch (err) {
    if (err.name === "AbortError") throw new Error("Request timed out. Check your connection and retry.");
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

/** Debounce helper for the search box (400ms, respects Jikan's rate limit). */
function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}