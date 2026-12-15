/* ============================================================
   AniStream configuration — edit this file to customise.
   ============================================================ */

// Your brand name (shown in the navbar and footer)
const OWNER_NAME = "Your Name";

// Jikan API base (keyless, 3 req/sec)
const JIKAN_BASE = "https://api.jikan.moe/v4";

// YouTube embed params.
// cc_load_policy=1 + cc_lang_pref=en => English closed captions ON by default.
const YT_PARAMS = "autoplay=1&rel=0&modestbranding=1&playsinline=1&fullscreen=1&cc_load_policy=1&cc_lang_pref=en";

// Curated catalog of GLOBALLY available official free streams.
// Channels chosen for worldwide availability (no region locks):
//   GundamInfo (Sunrise), TMS Anime Official, Pokémon Official,
//   Ani-One Asia / Crunchyroll official trailers.
// NOTE: if any single video is ever unavailable in a country, replace its
// videoId here — nothing else in the app needs to change.
const CATALOG = [
  {
    id: "gundam-0079",
    malId: 80,
    title: "Mobile Suit Gundam",
    channel: "GundamInfo (Official)",
    studio: "Sunrise • 1979",
    genres: ["Action", "Sci-Fi", "Mecha"],
    synopsis: "The year is 0079 of the Universal Century. A war of independence between Earth and its space colonies turns amnesiac teenager Amuro Ray into an unlikely pilot of the Federation's prototype mobile suit, Gundam.",
    // Full episodes uploaded worldwide by GundamInfo
    episodes: [
      { n: 1, videoId: "y9eIaGKEGpk" },
      { n: 2, videoId: "QGJSdsR_hHk" },
      { n: 3, videoId: "HGe9VN-MWoU" }
    ]
  },
  {
    id: "gundam-wing",
    malId: 90,
    title: "Mobile Suit Gundam Wing",
    channel: "GundamInfo (Official)",
    studio: "Sunrise • 1995",
    genres: ["Action", "Sci-Fi", "Mecha"],
    synopsis: "Five teenage pilots descend to Earth in advanced mobile suits to fight the tyrannical alliance that rules the colonies — but their mission is far more complicated than it seems.",
    episodes: [
      { n: 1, videoId: "g8LcUuLzGkw" },
      { n: 2, videoId: "k0SdX1CbVU0" }
    ]
  },
  {
    id: "sherlock-hound",
    malId: 2221,
    title: "Sherlock Hound",
    channel: "TMS Anime Official (Global)",
    studio: "TMS Entertainment • 1984",
    genres: ["Adventure", "Mystery", "Family"],
    synopsis: "A charming canine reimagining of Sherlock Holmes, directed in part by Hayao Miyazaki. The famous detective solves mysteries across a steampunk Victorian London.",
    episodes: [
      { n: 1, videoId: "1Ckv_DzSfoE" },
      { n: 2, videoId: "ZB8mGbHd0Tk" }
    ]
  },
  {
    id: "pokemon",
    malId: 527,
    title: "Pokémon",
    channel: "Official Pokémon (Global)",
    studio: "OLM • 1997",
    genres: ["Adventure", "Comedy", "Kids"],
    synopsis: "Ash Ketchum sets off with Pikachu to catch Pokémon, battle gym leaders and chase his dream of becoming a Pokémon Master.",
    episodes: [
      { n: 1, videoId: "Nig2SHzAd0c" },
      { n: 2, videoId: "GeyPqYE5dvE" }
    ]
  },
  {
    id: "anione-trailers",
    malId: null,
    title: "Ani-One Asia — Official Trailers",
    channel: "Ani-One Asia (Official)",
    studio: "Ani-One • Ongoing",
    genres: ["Trailers", "Seasonal"],
    synopsis: "A rotating shelf of official, globally available trailers from Ani-One Asia — the licensed distributor streaming simulcast anime across YouTube.",
    episodes: [
      { n: "Mix 1", videoId: "ZOm5lZ9tE-U" },
      { n: "Mix 2", videoId: "6ohYYtxfDCg" }
    ]
  }
];