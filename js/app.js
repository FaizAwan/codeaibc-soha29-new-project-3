/* ============================================================
   AniStream app logic: tabs, search, watchlist, progress, player.
   Data persistence: localStorage (lives only in this browser).
   ============================================================ */

// ---------- State ----------
const store = {
  watchlist: JSON.parse(localStorage.getItem("anistream:watchlist") || "[]"),
  progress: JSON.parse(localStorage.getItem("anistream:progress") || "{}"), // { key: {title, ep, total} }
  tab: "free",
  currentAnime: null,
  currentEp: null,
  ccOn: true,
  showingTrailer: false,
  searchMode: false
};

function saveState() {
  localStorage.setItem("anistream:watchlist", JSON.stringify(store.watchlist));
  localStorage.setItem("anistream:progress", JSON.stringify(store.progress));
}

const $ = (id) => document.getElementById(id);
const esc = (s) => { const d = document.createElement("div"); d.textContent = s ?? ""; return d.innerHTML; };

// ---------- Branding ----------
$("brandName").textContent = "AniStream";
$("ownerName").textContent = OWNER_NAME;

// ---------- Tabs ----------
const TABS = [
  { key: "free", label: "Free Full Episodes" },
  { key: "trending", label: "Trending Now" },
  { key: "top", label: "Top Rated" },
  { key: "action", label: "Action & Adventure" },
  { key: "watchlist", label: "My Watchlist" }
];

function renderPills() {
  $("pills").innerHTML = TABS.map(t =>
    `<button class="pill ${t.key === store.tab ? "active" : ""}" data-tab="${t.key}" role="tab" aria-selected="${t.key === store.tab}">${t.label}</button>`
  ).join("");
  $("pills").querySelectorAll(".pill").forEach(btn =>
    btn.addEventListener("click", () => {
      store.tab = btn.dataset.tab;
      store.searchMode = false;
      $("searchInput").value = "";
      renderPills();
      loadTab();
    })
  );
}

// ---------- Catalog helpers ----------
// Curated catalog rendered as cards (with poster from MAL when malId exists)
function catalogCards() {
  return CATALOG.map(c => ({
    malId: c.malId, title: c.title, catalogId: c.id, score: null,
    year: (c.studio || "").split("•").pop().trim(), image: null, catalog: c
  }));
}

// ---------- Grid rendering ----------
function cardHTML(a) {
  const inList = store.watchlist.includes(String(a.malId || a.catalogId));
  const img = a.image
    ? `<img src="${esc(a.image)}" alt="Poster of ${esc(a.title)}" loading="lazy" width="300" height="450" />`
    : `<div class="w-full flex items-center justify-center text-5xl" style="aspect-ratio:2/3;background:linear-gradient(135deg,#1a2e28,#121216)">🎬</div>`;
  return `<article class="anime-card relative" tabindex="0" role="button" aria-label="Open ${esc(a.title)}"
      data-malid="${a.malId || ""}" data-catalogid="${a.catalogId || ""}">
    <div class="relative">${img}${a.score ? `<span class="score-badge">★ ${Number(a.score).toFixed(2)}</span>` : ""}</div>
    <div class="p-2.5">
      <h3 class="text-sm font-semibold leading-snug line-clamp-2">${esc(a.title)}</h3>
      <p class="text-[11px] text-[#a1a1aa] mt-1">${esc(a.year || "")}${a.episodes ? " • " + a.episodes.length + " free eps" : ""}</p>
      <button class="wl-btn mt-2 text-[11px] font-semibold ${inList ? "text-emerald-400" : "text-[#a1a1aa]'}"}" data-title="${esc(a.title)}" data-id="${a.malId || a.catalogId}">
        ${inList ? "✓ In Watchlist" : "+ Watchlist"}
      </button>
    </div>
  </article>`;
}

function showSkeletons(n = 12) {
  $("grid").innerHTML = Array.from({ length: n }, () => '<div class="skeleton"></div>').join("");
  $("emptyState").classList.add("hidden");
}

function renderGrid(items) {
  $("grid").innerHTML = items.map(cardHTML).join("");
  $("emptyState").classList.toggle("hidden", items.length > 0);
  wireCards();
}

function wireCards() {
  document.querySelectorAll(".anime-card").forEach(card => {
    const open = () => openModal(card.dataset);
    card.addEventListener("click", (e) => { if (!e.target.closest(".wl-btn")) open(); });
    card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  });
  document.querySelectorAll(".wl-btn").forEach(btn =>
    btn.addEventListener("click", (e) => { e.stopPropagation(); toggleWatchlist(btn.dataset.id, btn.dataset.title); })
  );
}

// ---------- Tab loading ----------
async function loadTab() {
  showSkeletons();
  try {
    if (store.tab === "free") {
      renderGrid(catalogCards());
    } else if (store.tab === "watchlist") {
      const items = store.watchlist.map(id => cacheGet("anime:" + id)).filter(Boolean);
      if (items.length === 0) { renderGrid([]); $("emptyState").querySelector("p.font-semibold").textContent = "Your watchlist is empty"; }
      else renderGrid(items.map(a => ({ ...a, image: a.images?.jpg?.image_url })));
    } else {
      const path = store.tab === "trending" ? "/top/anime?filter=airing&limit=18"
        : store.tab === "top" ? "/top/anime?limit=18"
        : "/anime?genres=1&order_by=score&sort=desc&limit=18";
      const json = await jikan(path);
      const list = (json.data || []).map(a => ({
        malId: a.mal_id, title: a.title, score: a.score, year: a.year || a.aired?.prop?.from?.year,
        image: a.images?.jpg?.image_url, synopsis: a.synopsis, genres: a.genres?.map(g => g.name),
        studio: a.studios?.map(s => s.name).join(", "), trailerId: a.trailer?.youtube_id
      }));
      renderGrid(list);
    }
  } catch (err) { showNetError(err.message); renderGrid([]); }
}

// ---------- Search ----------
const doSearch = debounce(async (q) => {
  if (!q.trim()) { store.searchMode = false; loadTab(); return; }
  store.searchMode = true;
  showSkeletons(8);
  try {
    const json = await jikan("/anime?q=" + encodeURIComponent(q) + "&limit=18&sfw=true");
    const list = (json.data || []).map(a => ({
      malId: a.mal_id, title: a.title, score: a.score, year: a.year || a.aired?.prop?.from?.year,
      image: a.images?.jpg?.image_url, synopsis: a.synopsis, genres: a.genres?.map(g => g.name),
      studio: a.studios?.map(s => s.name).join(", "), trailerId: a.trailer?.youtube_id
    }));
    renderGrid(list);
    if (list.length === 0) $("emptyState").querySelector("p.font-semibold").textContent = "No matches found";
  } catch (err) { showNetError(err.message); renderGrid([]); }
}, 400);

$("searchInput").addEventListener("input", (e) => doSearch(e.target.value));

function showNetError(msg) {
  const el = $("netStatus");
  el.textContent = "⚠ " + msg;
  el.classList.remove("hidden");
  setTimeout(() => el.classList.add("hidden"), 6000);
}

// ---------- Watchlist ----------
function toggleWatchlist(id, title) {
  id = String(id);
  const i = store.watchlist.indexOf(id);
  if (i >= 0) { store.watchlist.splice(i, 1); toast("Removed from watchlist"); }
  else { store.watchlist.push(id); toast("Added to watchlist ✓"); }
  saveState();
  if (store.tab === "watchlist" && !store.searchMode) loadTab();
  else document.querySelectorAll(`.wl-btn[data-id="${id}"]`).forEach(b => {
    const on = store.watchlist.includes(id);
    b.textContent = on ? "✓ In Watchlist" : "+ Watchlist";
    b.classList.toggle("text-emerald-400", on);
  });
  renderContinue();
  updateHeroButtons();
}

// ---------- Continue Watching ----------
function renderContinue() {
  const entries = Object.entries(store.progress);
  if (entries.length === 0) { $("continueRow").classList.add("hidden"); return; }
  $("continueRow").classList.remove("hidden");
  $("continueGrid").innerHTML = entries.map(([key, p]) => `
    <div class="anime-card p-3" tabindex="0" role="button" data-continue="${esc(key)}" aria-label="Resume ${esc(p.title)} episode ${p.ep}">
      <p class="text-sm font-semibold line-clamp-1">${esc(p.title)}</p>
      <p class="text-xs text-[#a1a1aa] mt-1">Ep ${p.ep}${p.total ? " / " + p.total : ""}</p>
      <button class="mt-2 w-full py-1.5 rounded-full bg-emerald-500 text-black text-xs font-bold">▶ Resume</button>
    </div>`).join("");
  $("continueGrid").querySelectorAll("[data-continue]").forEach(card =>
    card.addEventListener("click", () => {
      const c = CATALOG.find(x => x.id === card.dataset.continue);
      if (c) openModal({ catalogid: c.id });
    })
  );
}

// ---------- Hero ----------
async function loadHero() {
  try {
    const json = await jikan("/top/anime?limit=1");
    const a = json.data[0];
    cacheSet("anime:" + a.mal_id, a);
    $("heroBackdrop").style.backgroundImage =
      `linear-gradient(rgba(9,9,11,.3),rgba(9,9,11,.95)), url('${a.images?.jpg?.large_image_url || ""}')`;
    $("heroTitle").textContent = a.title;
    $("heroMeta").textContent = `★ ${a.score ?? "N/A"} • ${(a.studios || []).map(s => s.name).join(", ") || "Unknown studio"} • ${a.year || ""}`;
    $("heroSynopsis").textContent = a.synopsis || "No synopsis available.";
    store.heroAnime = a;
    updateHeroButtons();
    $("heroWatch").onclick = () => openModal({ malid: a.mal_id });
    $("heroWatchlist").onclick = () => toggleWatchlist(a.mal_id, a.title);
  } catch (err) {
    $("heroTitle").textContent = "Spotlight unavailable";
    $("heroSynopsis").textContent = err.message;
  }
}

function updateHeroButtons() {
  if (!store.heroAnime) return;
  const on = store.watchlist.includes(String(store.heroAnime.mal_id));
  $("heroWatchlist").textContent = on ? "✓ In Watchlist" : "+ Watchlist";
}

// ---------- Modal / Player ----------
function ytSrc(videoId, cc) {
  return `https://www.youtube-nocookie.com/embed/${videoId}?${YT_PARAMS}${cc ? "" : "&cc_load_policy=0"}`;
}

function openModal(ds) {
  const malId = ds.malid;
  const catalogId = ds.catalogid;
  store.showingTrailer = false;
  store.ccOn = true;
  $("modal").classList.remove("hidden");
  document.body.style.overflow = "hidden";

  if (catalogId) {
    const c = CATALOG.find(x => x.id === catalogId);
    store.currentAnime = {
      title: c.title, synopsis: c.synopsis, studio: c.studio,
      genres: c.genres, score: null, malId: c.malId, catalog: c
    };
    store.currentEp = c.episodes[0];
    fillModal();
    playEpisode(c.episodes[0]);
  } else {
    // Discovery catalog: fetch full record, embed trailer
    const cached = cacheGet("anime:" + malId);
    if (cached) useJikanAnime(cached);
    else jikan("/anime/" + malId + "/full").then(json => { cacheSet("anime:" + malId, json.data); useJikanAnime(json.data); })
      .catch(err => { $("modalSynopsis").textContent = err.message; });
  }
}

function useJikanAnime(a) {
  store.currentAnime = {
    title: a.title, synopsis: a.synopsis, studio: (a.studios || []).map(s => s.name).join(", "),
    genres: (a.genres || []).map(g => g.name), score: a.score, malId: a.mal_id,
    trailerId: a.trailer?.youtube_id, year: a.year
  };
  store.currentEp = null;
  fillModal();
  if (store.currentAnime.trailerId) {
    $("epShelfTitle").textContent = "Official Trailer";
    $("episodeShelf").innerHTML = "";
    $("playerHost").innerHTML = iframeHTML(ytSrc(store.currentAnime.trailerId, store.ccOn));
  } else {
    $("epShelfTitle").textContent = "No trailer available";
    $("episodeShelf").innerHTML = "";
    $("playerHost").innerHTML = `<div class="w-full h-full flex flex-col items-center justify-center gap-3 text-center p-6">
      <p class="text-3xl">📺</p>
      <p class="text-sm text-[#a1a1aa]">No embeddable video for this title.</p>
      <a class="px-4 py-2 rounded-full bg-emerald-500 text-black text-sm font-bold"
         href="https://www.youtube.com/results?search_query=${encodeURIComponent(store.currentAnime.title + " official episode")}"
         target="_blank" rel="noopener">Search on YouTube ↗</a></div>`;
  }
}

function iframeHTML(src) {
  return `<iframe src="${src}" class="w-full h-full" title="Anime video player"
    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
    allowfullscreen loading="lazy"></iframe>`;
}

function fillModal() {
  const a = store.currentAnime;
  $("modalTitle").textContent = a.title;
  $("modalScore").textContent = a.score ? "★ " + a.score : "Free • Official";
  $("modalStudio").textContent = [a.studio, a.year].filter(Boolean).join(" • ");
  $("modalSynopsis").textContent = a.synopsis || "No synopsis available.";
  $("modalGenres").innerHTML = (a.genres || []).map(g => `<span class="text-xs px-2 py-1 rounded-full bg-white/5 border border-white/10">${esc(g)}</span>`).join("");
  $("malLink").href = a.malId ? "https://myanimelist.net/anime/" + a.malId : "https://myanimelist.net/";
  $("malLink").classList.toggle("hidden", !a.malId);
  const on = a.malId ? store.watchlist.includes(String(a.malId)) : false;
  $("modalWatchlist").textContent = on ? "✓ In Watchlist" : "+ Watchlist";
  updateToggles();
}

function playEpisode(ep) {
  store.currentEp = ep;
  store.showingTrailer = false;
  $("epShelfTitle").textContent = "Official Full Episodes — " + store.currentAnime.channel;
  $("episodeShelf").innerHTML = store.currentAnime.catalog.episodes.map(e =>
    `<button class="ep-btn ${e.n === ep.n ? "active" : ""} ${isWatched(e.n) ? "watched" : ""}" data-ep="${e.n}">Ep ${e.n}</button>`
  ).join("");
  $("episodeShelf").querySelectorAll(".ep-btn").forEach(btn =>
    btn.addEventListener("click", () => {
      const e = store.currentAnime.catalog.episodes.find(x => String(x.n) === btn.dataset.ep);
      playEpisode(e);
      markWatched(e.n);
    })
  );
  $("playerHost").innerHTML = iframeHTML(ytSrc(ep.videoId, store.ccOn));
  updateToggles();
}

function isWatched(n) {
  const key = store.currentAnime.catalog.id;
  return store.progress[key] && store.progress[key].ep >= n;
}

function markWatched(n) {
  const c = store.currentAnime.catalog;
  const prev = store.progress[c.id]?.ep || 0;
  store.progress[c.id] = { title: c.title, ep: Math.max(prev, Number(n) || 0), total: c.episodes.length };
  saveState();
  renderContinue();
}

// CC + trailer toggles
function updateToggles() {
  $("ccToggle").textContent = "CC Subtitles: " + (store.ccOn ? "ON" : "OFF");
  $("ccToggle").setAttribute("aria-pressed", store.ccOn);
  $("ccToggle").classList.toggle("text-emerald-400", store.ccOn);
  $("trailerToggle").classList.toggle("hidden", !store.currentAnime?.trailerId && !store.currentAnime?.catalog);
  $("backToEpisodes").classList.toggle("hidden", !store.showingTrailer || !store.currentEp);
}

$("ccToggle").addEventListener("click", () => {
  store.ccOn = !store.ccOn;
  // Rebuild the iframe with/without captions
  if (store.showingTrailer && store.currentAnime?.trailerId) {
    $("playerHost").innerHTML = iframeHTML(ytSrc(store.currentAnime.trailerId, store.ccOn));
  } else if (store.currentEp) {
    $("playerHost").innerHTML = iframeHTML(ytSrc(store.currentEp.videoId, store.ccOn));
  }
  updateToggles();
});

$("trailerToggle").addEventListener("click", () => {
  const a = store.currentAnime;
  if (!a) return;
  if (a.trailerId) {
    store.showingTrailer = true;
    $("epShelfTitle").textContent = "Official Trailer (global)";
    $("playerHost").innerHTML = iframeHTML(ytSrc(a.trailerId, store.ccOn));
  } else {
    window.open("https://www.youtube.com/results?search_query=" + encodeURIComponent(a.title + " official trailer"), "_blank");
  }
  updateToggles();
});

$("backToEpisodes").addEventListener("click", () => {
  if (store.currentEp) playEpisode(store.currentEp);
});

// Custom YouTube link loader
$("customLinkForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const errEl = $("customLinkError");
  errEl.classList.add("hidden");
  const url = $("customLink").value.trim();
  const video = url.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/);
  const list = url.match(/[?&]list=([\w-]+)/);
  if (!video && !list) {
    errEl.textContent = "That doesn't look like a valid YouTube video or playlist link.";
    errEl.classList.remove("hidden");
    return;
  }
  store.showingTrailer = false;
  $("epShelfTitle").textContent = "Custom link loaded";
  let src;
  if (list) src = `https://www.youtube-nocookie.com/embed/videoseries?list=${list[1]}&${YT_PARAMS}`;
  else src = ytSrc(video[1], store.ccOn);
  $("playerHost").innerHTML = iframeHTML(src);
  $("customLink").value = "";
  updateToggles();
});

// Close modal
function closeModal() {
  $("modal").classList.add("hidden");
  $("playerHost").innerHTML = ""; // stop playback
  document.body.style.overflow = "";
}
$("modalClose").addEventListener("click", closeModal);
$("modal").addEventListener("click", (e) => { if (e.target === $("modal")) closeModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

// ---------- Toast ----------
function toast(msg) {
  let t = $("toast");
  if (t) t.remove();
  t = document.createElement("div");
  t.id = "toast";
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2200);
}

// ---------- Watchlist tab: cache anime records for offline rendering ----------
const origRenderGrid = renderGrid;
renderGrid = function (items) {
  items.forEach(it => { if (it.malId) cacheSet("anime:" + it.malId, it); });
  origRenderGrid(items);
};

// ---------- Init ----------
renderPills();
loadHero();
loadTab();
renderContinue();