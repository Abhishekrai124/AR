const db = window.arraiSupabase;
const grid = document.querySelector("#musicGrid");
const status = document.querySelector("#musicStatus");
const player = document.querySelector("#musicPlayer");
const audio = document.querySelector("#audioPlayer");

let localTracks = [];
let globalTracks = [];
let activeTab = "new-releases";
let activeQuery = "";
let pageOffset = 0;
let isLoadingMore = false;
let isLooping = false;
let isShuffling = false;

const REGION_KEY = "arrai_music_region_v1";
const REGION_PROFILES = {
  in: { country: "in", lang: "hindi", label: "🇮🇳 India · Hindi / Bollywood", keywords: ["hindi", "bollywood", "punjabi", "desi", "indian", "arijit", "diljit", "bhojpuri", "tamil", "telugu"], queries: ["new hindi songs 2026", "latest bollywood songs", "new punjabi songs", "indian indie trending", "bhojpuri hit songs", "arijit singh latest"] },
  pk: { country: "pk", lang: "urdu", label: "🇵🇰 Pakistan · Urdu / Sufi", keywords: ["urdu", "pakistan", "coke studio", "sufi", "punjabi", "qawwali", "ghazal", "aur", "atif", "talha"], queries: ["new pakistani songs", "coke studio pakistan", "urdu hit songs", "new punjabi songs", "talha anjum", "atif aslam"] },
  punjabi: { country: "in", lang: "punjabi", label: "🔥 Punjabi Hits", keywords: ["punjabi", "karan aujla", "diljit", "ap dhillon", "sidhu", "shubh", "bhangra"], queries: ["new punjabi songs 2026", "karan aujla", "diljit dosanjh", "ap dhillon", "shubh punjabi"] },
  us: { country: "us", lang: "english", label: "🇺🇸 Global · English", keywords: ["pop", "hip-hop", "rap", "rock", "electronic", "r&b"], queries: ["new music friday 2026", "global top 50 hits", "billboard hot 100", "trending pop hits"] },
  jp: { country: "jp", lang: "japanese", label: "🇯🇵 Japan · Anime / J-Pop", keywords: ["j-pop", "anime", "japanese", "yoasobi", "ado", "lisa"], queries: ["new jpop 2026", "anime opening 2026", "yoasobi", "ado japanese"] },
  kr: { country: "kr", lang: "korean", label: "🇰🇷 Korea · K-Pop", keywords: ["k-pop", "korean", "bts", "blackpink", "newjeans", "stray kids"], queries: ["new kpop 2026", "korean top charts", "newjeans", "stray kids"] },
};
const getRegionProfile = () => {
  const saved = localStorage.getItem(REGION_KEY) || "auto";
  if (saved !== "auto" && REGION_PROFILES[saved]) return REGION_PROFILES[saved];
  const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || "").toLowerCase();
  const langs = (navigator.languages || [navigator.language || ""]).join(",").toLowerCase();
  if (tz.includes("karachi") || langs.includes("ur")) return REGION_PROFILES.pk;
  if (tz.includes("tokyo") || langs.includes("ja")) return REGION_PROFILES.jp;
  if (tz.includes("seoul") || langs.includes("ko")) return REGION_PROFILES.kr;
  if (tz.includes("kolkata") || tz.includes("calcutta") || langs.includes("hi") || langs.includes("pa") || langs.includes("bn")) return REGION_PROFILES.in;
  return REGION_PROFILES.in;
};

const FAVS_KEY = "arrai_music_favs_v1";
const STATS_KEY = "arrai_music_stats_v1";
const CLAIMED_ARTISTS_KEY = "arrai_claimed_artists_v1";
const getFavs = () => { try { return JSON.parse(localStorage.getItem(FAVS_KEY) || "[]"); } catch { return []; } };
const saveFavs = (list) => {
  try { localStorage.setItem(FAVS_KEY, JSON.stringify(list.slice(0, 80))); } catch {}
  window.arraiSyncMehfilCloud?.();
};
const getClaimedArtists = () => { try { return JSON.parse(localStorage.getItem(CLAIMED_ARTISTS_KEY) || "{}"); } catch { return {}; } };
const getArtistClaim = (name) => {
  const key = String(name || "").trim().toLowerCase();
  if (!key) return null;
  return getClaimedArtists()[key] || null;
};
const saveArtistClaim = (name, data) => {
  const key = String(name || "").trim().toLowerCase();
  if (!key) return;
  const all = getClaimedArtists();
  all[key] = { ...data, artistName: name.trim(), claimedAt: new Date().toISOString(), verified: true };
  try { localStorage.setItem(CLAIMED_ARTISTS_KEY, JSON.stringify(all)); } catch {}
};
const getStats = () => { try { return JSON.parse(localStorage.getItem(STATS_KEY) || "{}"); } catch { return {}; } };
const recordPlayStat = (track) => {
  const st = getStats();
  st.plays ||= {};
  st.genres ||= {};
  st.artists ||= {};
  st.recent ||= [];
  if (track?.title) st.plays[track.title] = (st.plays[track.title] || 0) + 1;
  if (track?.genre) st.genres[track.genre] = (st.genres[track.genre] || 0) + 1;
  if (track?.artist) st.artists[track.artist] = (st.artists[track.artist] || 0) + 1;
  if (track?.media_url) {
    st.lastPlayed = track;
    st.recent = [track, ...st.recent.filter((r) => r.media_url !== track.media_url)].slice(0, 24);
  }
  try { localStorage.setItem(STATS_KEY, JSON.stringify(st)); } catch {}
  window.arraiSyncMehfilCloud?.();
};

// Cross-Device Metrolist-Style Sync (Browser <-> Phone APK <-> Laptop) via Supabase profiles.social_links.mehfil_sync
window.arraiSyncMehfilCloud = (() => {
  let syncTimer = null;
  const pushSync = async () => {
    try {
      const auth = await window.arraiAuth;
      if (!db || !auth?.isAuthenticated) return;
      const payload = {
        favs: getFavs().slice(0, 40),
        recent: (getStats().recent || []).slice(0, 15),
        playlists: JSON.parse(localStorage.getItem("arrai_music_playlists_v1") || "[]").slice(0, 15),
        lastPlayed: getStats().lastPlayed || null,
        updatedAt: new Date().toISOString(),
      };
      const { data: prof } = await db.from("profiles").select("social_links").eq("id", auth.user.id).maybeSingle();
      await db.from("profiles").update({ social_links: { ...(prof?.social_links || {}), mehfil_sync: payload } }).eq("id", auth.user.id);
    } catch {}
  };
  return () => {
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(pushSync, 1500);
  };
})();

(async () => {
  try {
    const auth = await window.arraiAuth;
    if (!db || !auth?.isAuthenticated) return;
    const { data: prof } = await db.from("profiles").select("social_links").eq("id", auth.user.id).maybeSingle();
    const sync = prof?.social_links?.mehfil_sync;
    if (!sync) return;
    if (Array.isArray(sync.favs) && sync.favs.length) {
      const localFavs = getFavs();
      const mergedFavs = [...localFavs, ...sync.favs.filter((f) => !localFavs.some((l) => l.media_url === f.media_url))].slice(0, 80);
      localStorage.setItem(FAVS_KEY, JSON.stringify(mergedFavs));
    }
    if (Array.isArray(sync.playlists) && sync.playlists.length && !localStorage.getItem("arrai_music_playlists_v1")) {
      localStorage.setItem("arrai_music_playlists_v1", JSON.stringify(sync.playlists));
    }
    if (Array.isArray(sync.recent) && sync.recent.length) {
      const st = getStats();
      st.recent ||= [];
      st.recent = [...st.recent, ...sync.recent.filter((r) => !st.recent.some((l) => l.media_url === r.media_url))].slice(0, 24);
      localStorage.setItem(STATS_KEY, JSON.stringify(st));
    }
  } catch {}
})();

const fmtDur = (sec) => {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  if (!s) return "";
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

const PLAY_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg>`;

const safe = (v) => {
  const e = document.createElement("div");
  e.textContent = v || "";
  return e.innerHTML.replace(/"/g, "&quot;").replace(/'/g, "&#39;");
};

const ARTIST_ALIASES = {
  aujla: "Karan Aujla",
  karan: "Karan Aujla",
  sidhu: "Sidhu Moose Wala",
  moosewala: "Sidhu Moose Wala",
  arijit: "Arijit Singh",
  dhillon: "AP Dhillon",
  ap: "AP Dhillon",
  diljit: "Diljit Dosanjh",
  dosanjh: "Diljit Dosanjh",
  shreya: "Shreya Ghoshal",
  anuv: "Anuv Jain",
  honeysingh: "Yo Yo Honey Singh",
  honey: "Yo Yo Honey Singh",
  badshah: "Badshah",
  shubh: "Shubh",
  aur: "AUR",
  talha: "Talha Anjum",
  anjum: "Talha Anjum",
  atif: "Atif Aslam",
  nusrat: "Nusrat Fateh Ali Khan",
  rahat: "Rahat Fateh Ali Khan",
  sonu: "Sonu Nigam",
  kk: "KK",
  mohit: "Mohit Chauhan",
  rahman: "A.R. Rahman",
  anirudh: "Anirudh Ravichander",
  pritam: "Pritam",
  jubin: "Jubin Nautiyal",
  darshan: "Darshan Raval",
  bpraak: "B Praak",
  guru: "Guru Randhawa",
  harrdy: "Harrdy Sandhu",
  parmish: "Parmish Verma",
  raftaar: "Raftaar",
  krsna: "KR$NA",
  divine: "DIVINE",
  king: "King",
  pawan: "Pawan Singh",
  khesari: "Khesari Lal Yadav",
  weeknd: "The Weeknd",
  weekend: "The Weeknd",
  taylor: "Taylor Swift",
  billie: "Billie Eilish",
  drake: "Drake",
  ed: "Ed Sheeran",
  coldplay: "Coldplay",
  bts: "BTS",
  blackpink: "BLACKPINK",
  yoasobi: "YOASOBI",
  ado: "Ado",
  lofi: "lofi chill beats",
  anime: "anime ost",
};
const FEATURED_ARTISTS = [
  "Arijit Singh", "AUR", "Karan Aujla", "Diljit Dosanjh", "AP Dhillon", "Sidhu Moose Wala", "Shubh",
  "Talha Anjum", "Atif Aslam", "Rahat Fateh Ali Khan", "Nusrat Fateh Ali Khan", "Shreya Ghoshal",
  "Sonu Nigam", "KK", "Mohit Chauhan", "A.R. Rahman", "Pritam", "Anirudh Ravichander",
  "Anuv Jain", "Prateek Kuhad", "Darshan Raval", "Jubin Nautiyal", "B Praak", "Armaan Malik",
  "Vishal Mishra", "Sachet Tandon", "Badshah", "Yo Yo Honey Singh", "Raftaar", "KR$NA",
  "DIVINE", "Seedhe Maut", "King", "MC Stan", "Emiway Bantai", "Guru Randhawa",
  "Harrdy Sandhu", "Parmish Verma", "Gippy Grewal", "Ammy Virk", "Babbu Maan", "Satinder Sartaaj",
  "Pawan Singh", "Khesari Lal Yadav", "Alka Yagnik", "Udit Narayan", "Kumar Sanu", "Lata Mangeshkar",
  "Kishore Kumar", "Neha Kakkar", "Sunidhi Chauhan", "Shankar Mahadevan", "The Weeknd", "Taylor Swift",
  "Billie Eilish", "Drake", "Ed Sheeran", "Alan Walker", "Imagine Dragons", "Coldplay",
  "Bruno Mars", "Justin Bieber", "Dua Lipa", "BTS", "BLACKPINK", "YOASOBI", "Ado", "Kenshi Yonezu"
];
let showAllArtists = false;
const normalizeMusicQuery = (raw) => {
  const q = String(raw || "").trim();
  const low = q.toLowerCase();
  return ARTIST_ALIASES[low] || q;
};

function renderArtistStrip(tracksList) {
  const strip = document.querySelector("#musicArtistStrip");
  if (!strip) return;
  const fromTracks = [...new Set((tracksList || []).map((t) => String(t.artist || "").split(",")[0].trim()).filter(Boolean))].slice(0, 6);
  const pool = [...new Set([...fromTracks, ...FEATURED_ARTISTS])];
  const visible = showAllArtists ? pool : pool.slice(0, 16);
  strip.innerHTML = `<small style="color:var(--muted);font-size:0.74rem;">🎤 Artists (${pool.length}):</small>` +
    visible.map((a) => `<button type="button" class="wallet-chip artist-chip" data-artist-q="${safe(a)}" style="padding:3px 9px;font-size:0.73rem;">${safe(a)}</button>`).join("") +
    `<button type="button" id="toggleAllArtistsBtn" class="wallet-chip" style="padding:3px 9px;font-size:0.73rem;border-color:rgba(103,232,249,0.5);color:#67e8f9;">${showAllArtists ? "Show Less ▴" : `All ${pool.length} Artists ▾`}</button>`;
  strip.querySelector("#toggleAllArtistsBtn")?.addEventListener("click", () => {
    showAllArtists = !showAllArtists;
    renderArtistStrip(tracksList);
  });
}

function getVisibleTracks() {
  const q = (document.querySelector("#musicSearch")?.value || "").trim().toLowerCase();
  const base = activeTab === "local" ? localTracks : activeTab === "favorites" ? getFavs() : activeTab === "recent" ? (getStats().recent || []) : globalTracks;
  if (!q || (activeTab !== "local" && activeTab !== "favorites" && activeTab !== "recent")) return base;
  return base.filter((t) =>
    [t.title, t.artist, t.team, t.uploader?.display_name, t.uploader?.username].join(" ").toLowerCase().includes(q)
  );
}

function render() {
  const rows = getVisibleTracks();
  if (!grid) return;
  const favUrls = new Set(getFavs().map((f) => f.media_url));
  const stats = getStats();
  grid.innerHTML = rows.length
    ? rows
        .map((t) => {
          const isFav = favUrls.has(t.media_url);
          const artHtml = t.artwork
            ? `<img src="${safe(t.artwork)}" alt="${safe(t.title)}" loading="lazy" style="width:68px;height:68px;border-radius:12px;object-fit:cover;flex-shrink:0;" />`
            : `<div class="music-art">♫</div>`;
          const dur = t.duration ? ` · ${fmtDur(t.duration)}` : "";
          const badge = t.source === "audius"
            ? `${safe(t.team || "Full Track")}${dur}`
            : t.source === "radio"
              ? `Live FM · ${safe(t.team || "24/7")}`
              : t.media_type?.startsWith("video")
                ? "Music Video"
                : "ARRAI Creator Track";
          const localPlays = stats.plays?.[t.title] || 0;
          const totalPlays = (Number(t.playCount) || 0) + localPlays;
          const playLabel = totalPlays > 0 ? ` · ▶ ${totalPlays.toLocaleString()} plays` : "";
          const subline = t.source
            ? `${safe(t.description || "Full-Length Audio")}${playLabel}`
            : `Uploaded by @${safe(t.uploader?.username || "member")}${playLabel}`;
          const ownerActions = !t.source && t.owner_id === window.currentMusicUser
            ? `<div class="music-manage"><button class="follow-button edit-track" data-id="${t.id}">Edit</button><button class="follow-button delete-track" data-id="${t.id}">Delete</button></div>`
            : "";

          const claimInfo = getArtistClaim(t.artist);
          const artistBadge = claimInfo ? ` <span title="Verified Claimed Artist" style="color:#fbbf24;">👑</span>` : "";
          const rankIdx = rows.indexOf(t) + 1;
          const rankBadge = (activeTab === "new-releases" || activeTab === "most-played" || activeTab === "audius-trending") && rankIdx <= 10
            ? `<span style="color:#fbbf24;font-weight:700;">#${rankIdx}</span> · `
            : "";

          return `<article class="music-card">
            ${artHtml}
            <div style="min-width:0;flex:1;">
              <p class="eyebrow">${rankBadge}${badge}</p>
              <h2>${safe(t.title)}</h2>
              <p><button type="button" class="artist-profile-link" data-artist="${safe(t.artist)}">${safe(t.artist)}${artistBadge}</button>${t.team && !t.source ? ` · ${safe(t.team)}` : ""}</p>
              <small>${subline}</small>
              <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                <button class="button primary play-track" data-url="${safe(t.media_url)}" data-title="${safe(t.title)}" data-artist="${safe(t.artist)}" data-art="${safe(t.artwork || "")}" data-genre="${safe(t.team || "")}" style="padding:6px 12px;font-size:0.78rem;">
                  ${PLAY_SVG} Play
                </button>
                <button type="button" class="follow-button fav-track" data-url="${safe(t.media_url)}" data-title="${safe(t.title)}" data-artist="${safe(t.artist)}" data-art="${safe(t.artwork || "")}" data-source="${safe(t.source || "local")}">${isFav ? "❤️ Saved" : "🤍 Save"}</button>
                <button type="button" class="follow-button share-track" data-title="${safe(t.title)}" data-artist="${safe(t.artist)}" data-url="${safe(t.media_url)}">↗ Share</button>
                ${t.source !== "radio" ? `<button type="button" class="follow-button dl-track" data-url="${safe(t.media_url)}" data-title="${safe(t.title)}">⬇ Save</button>` : ""}
                ${t.artwork ? `<button type="button" class="follow-button wp-track" data-art="${safe(t.artwork)}">🖼 Wallpaper</button>` : ""}
              </div>
              ${ownerActions}
            </div>
          </article>`;
        })
        .join("")
    : `<p class="empty-state">No tracks found. Try another search or switch tabs above.</p>`;
}

const scoreTrackRelevance = (track, query) => {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return 0;
  const title = String(track.title || "").toLowerCase();
  const artist = String(track.artist || "").toLowerCase();
  const words = q.split(/\s+/).filter(Boolean);
  let score = 0;
  if (title === q) score += 1000;
  else if (title.startsWith(q)) score += 600;
  else if (title.includes(q)) score += 320;
  if (artist === q) score += 450;
  else if (artist.includes(q)) score += 180;
  const combined = `${title} ${artist}`;
  const matchedWords = words.filter((w) => combined.includes(w)).length;
  if (words.length && matchedWords === words.length) score += 200;
  score += matchedWords * 35;
  if (track._catalog === "saavn") score += 45;
  if ((Number(track.duration) || 0) >= 60) score += 40;
  if (track.playCount) score += Math.min(20, Math.log10(track.playCount + 1) * 4);
  return score;
};

const dedupeAndRankTracks = (tracks, query) => {
  const seen = new Set();
  const out = [];
  for (const t of tracks) {
    if (!t?.media_url) continue;
    const key = `${String(t.title || "").trim().toLowerCase()}|${String(t.artist || "").trim().toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  if (query) {
    out.sort((a, b) => scoreTrackRelevance(b, query) - scoreTrackRelevance(a, query));
  }
  return out;
};

async function fetchFullSaavn(query, mode = "search", page = 1, limit = 24) {
  try {
    const res = await fetch(`/api/music?mode=${encodeURIComponent(mode)}&q=${encodeURIComponent(query || "")}&p=${page}&n=${limit}`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.tracks) ? data.tracks : [];
  } catch {
    return [];
  }
}

async function searchAllMusic(query, label, append = false) {
  const q = String(query || "").trim();
  if (!q) return;
  if (!append) pageOffset = 0;
  const reg = getRegionProfile();
  if (status && !append) status.textContent = label || `Searching "${q}" (full-length tracks)…`;
  try {
    const page = pageOffset + 1;
    const off = pageOffset * 24;
    const [saavnRows, audRes] = await Promise.allSettled([
      fetchFullSaavn(q, "search", page, 24),
      fetch(`https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&limit=24&offset=${off}&app_name=ARRAI`).then((r) => (r.ok ? r.json() : { data: [] })),
    ]);
    const fullRows = saavnRows.status === "fulfilled" ? saavnRows.value : [];
    const audRows = audRes.status === "fulfilled"
      ? (audRes.value.data || []).filter((r) => r.id && r.is_streamable !== false && (r.duration || 0) >= 50).map(mapAudiusTrack)
      : [];
    const localMatches = localTracks.filter((t) => `${t.title} ${t.artist} ${t.team}`.toLowerCase().includes(q.toLowerCase()));
    const merged = append ? [...globalTracks, ...fullRows, ...audRows] : [...fullRows, ...audRows, ...localMatches];
    globalTracks = dedupeAndRankTracks(merged, append ? "" : q);
    if (status) status.textContent = `${globalTracks.length} full-length tracks ready for "${q}" (${reg.label}) ✦`;
    renderArtistStrip(globalTracks);
    render();
  } catch {
    if (status) status.textContent = "Could not load tracks right now.";
  }
}

const rankTracksByRegionAndPopularity = (list) => {
  const reg = getRegionProfile();
  const st = getStats();
  const plays = st.plays || {};
  const score = (t) => {
    const txt = `${t.title || ""} ${t.artist || ""} ${t.team || ""} ${t.description || ""}`.toLowerCase();
    const regHit = reg.keywords.some((kw) => txt.includes(kw)) ? 400 : 0;
    const chartScore = t._chartRank ? Math.max(0, 500 - t._chartRank * 14) : 0;
    const localPlayScore = (plays[t.title] || 0) * 60;
    const globalPlayScore = Math.min(250, Math.log10((Number(t.playCount) || 0) + 1) * 35);
    const freshLocal = !t.source && t.created_at ? 320 : 0;
    return regHit + chartScore + localPlayScore + globalPlayScore + freshLocal;
  };
  return [...list].sort((a, b) => score(b) - score(a));
};

async function fetchNewReleases(append = false) {
  const reg = getRegionProfile();
  if (!append) {
    pageOffset = 0;
    if (status) status.textContent = `Fetching full-length New Releases for ${reg.label}…`;
  }
  const q = reg.queries[pageOffset % reg.queries.length];
  const page = pageOffset + 1;
  const off = pageOffset * 20;
  try {
    const [saavnHome, saavnQuery, audRes] = await Promise.allSettled([
      !append ? fetchFullSaavn("", "new", 1, 24) : Promise.resolve([]),
      fetchFullSaavn(q, "search", page, 24),
      fetch(`https://discoveryprovider.audius.co/v1/tracks/trending?time=week&limit=20&offset=${off}&app_name=ARRAI`).then((r) => (r.ok ? r.json() : { data: [] })),
    ]);
    const homeRows = saavnHome.status === "fulfilled" ? saavnHome.value : [];
    const queryRows = saavnQuery.status === "fulfilled" ? saavnQuery.value : [];
    const audRows = audRes.status === "fulfilled"
      ? (audRes.value.data || []).filter((r) => r.id && r.is_streamable !== false && (r.duration || 0) >= 50).map(mapAudiusTrack)
      : [];
    const freshUploads = !append ? localTracks.slice(0, 8) : [];
    const combined = append
      ? [...globalTracks, ...queryRows, ...audRows]
      : [...freshUploads, ...homeRows, ...queryRows, ...audRows];
    globalTracks = rankTracksByRegionAndPopularity(dedupeAndRankTracks(combined, ""));
    if (status) status.textContent = `${globalTracks.length} full-length New Releases (${reg.label}) 🆕`;
    renderArtistStrip(globalTracks);
    render();
  } catch {
    if (status) status.textContent = "Could not load New Releases right now.";
  }
}

async function fetchMostPlayed(append = false) {
  const reg = getRegionProfile();
  if (!append) {
    pageOffset = 0;
    if (status) status.textContent = `Ranking Most Played full-length songs for ${reg.label}…`;
  }
  const page = pageOffset + 1;
  const off = pageOffset * 24;
  try {
    const [saavnRows, audRes] = await Promise.allSettled([
      fetchFullSaavn(reg.queries[pageOffset % reg.queries.length], "search", page, 24),
      fetch(`https://discoveryprovider.audius.co/v1/tracks/trending?time=allTime&limit=24&offset=${off}&app_name=ARRAI`).then((r) => (r.ok ? r.json() : { data: [] })),
    ]);
    const fullRows = saavnRows.status === "fulfilled" ? saavnRows.value : [];
    const audRows = audRes.status === "fulfilled"
      ? (audRes.value.data || []).filter((r) => r.id && r.is_streamable !== false && (r.duration || 0) >= 50).map(mapAudiusTrack)
      : [];
    const st = getStats();
    const merged = dedupeAndRankTracks(append ? [...globalTracks, ...fullRows, ...audRows] : [...localTracks, ...fullRows, ...audRows], "");
    globalTracks = merged.sort((a, b) => {
      const aScore = (Number(a.playCount) || 0) + (st.plays?.[a.title] || 0) * 10000;
      const bScore = (Number(b.playCount) || 0) + (st.plays?.[b.title] || 0) * 10000;
      return bScore - aScore;
    });
    if (status) status.textContent = `${globalTracks.length} Most Played full-length songs ranked #1→#${globalTracks.length} 👑`;
    renderArtistStrip(globalTracks);
    render();
  } catch {}
}

async function loadMoreSongs() {
  if (isLoadingMore) return;
  if (activeTab === "local" || activeTab === "favorites" || activeTab === "recent" || activeTab === "radio") return;
  isLoadingMore = true;
  const btn = document.querySelector("#musicLoadMoreBtn");
  if (btn) btn.textContent = "Loading more songs… ⏳";
  pageOffset += 1;
  try {
    if (activeTab === "new-releases") await fetchNewReleases(true);
    else if (activeTab === "most-played") await fetchMostPlayed(true);
    else if (activeTab === "audius-trending") {
      const res = await fetch(`https://discoveryprovider.audius.co/v1/tracks/trending?limit=24&offset=${pageOffset * 24}&app_name=ARRAI`);
      const d = await res.json();
      const extra = (d.data || []).filter((r) => r.id && r.is_streamable !== false).map(mapAudiusTrack);
      globalTracks = dedupeAndRankTracks([...globalTracks, ...extra], "");
      if (status) status.textContent = `${globalTracks.length} trending tracks loaded ✦`;
      render();
    } else {
      const q = activeQuery || getRegionProfile().queries[pageOffset % getRegionProfile().queries.length];
      await searchAllMusic(q, "", true);
    }
  } finally {
    isLoadingMore = false;
    if (btn) btn.textContent = "➕ Load More Songs (Infinite)";
  }
}

const mapAudiusTrack = (r) => ({
  id: `aud-${r.id}`,
  title: r.title || "Untitled",
  artist: r.user?.name || r.user?.handle || "Artist",
  team: r.genre || "Music",
  duration: r.duration || 0,
  playCount: r.play_count || 0,
  description: r.mood || r.genre || "Original Track",
  artwork: r.artwork?.["480x480"] || r.artwork?.["150x150"] || "",
  media_url: `https://discoveryprovider.audius.co/v1/tracks/${encodeURIComponent(r.id)}/stream?app_name=ARRAI`,
  source: "audius",
});

async function fetchAudius(endpoint, label) {
  if (status) status.textContent = label;
  try {
    const res = await fetch(endpoint);
    if (!res.ok) throw new Error("Music catalog busy.");
    const data = await res.json();
    const rows = (data.data || []).filter((r) => r.id && r.is_streamable !== false);
    globalTracks = rows.map(mapAudiusTrack);
    if (globalTracks.length < 6 && activeQuery) {
      await fetchFallbackItunes(activeQuery, true);
      return;
    }
    if (status) status.textContent = `${globalTracks.length} tracks ready ✦`;
    renderArtistStrip(globalTracks);
    render();
  } catch {
    if (activeQuery) return fetchFallbackItunes(activeQuery, false);
    if (status) status.textContent = "Could not load tracks right now.";
  }
}

async function fetchFallbackItunes(term, mergeWithExisting = false) {
  try {
    const fullRows = await fetchFullSaavn(term, "search", 1, 24);
    globalTracks = mergeWithExisting ? dedupeAndRankTracks([...globalTracks, ...fullRows], term) : fullRows;
    if (status) status.textContent = `${globalTracks.length} full-length tracks ready for "${term}" ✦`;
    renderArtistStrip(globalTracks);
    render();
  } catch {}
}

async function fetchLiveRadio(tag = "hindi") {
  if (status) status.textContent = "Tuning into live 24/7 radio stations…";
  try {
    const res = await fetch(`https://de1.api.radio-browser.info/json/stations/bytag/${encodeURIComponent(tag)}?limit=20&hidebroken=true&order=votes&reverse=true`);
    if (!res.ok) throw new Error("Radio unavailable.");
    const data = await res.json();
    globalTracks = (data || [])
      .filter((s) => s.url_resolved || s.url)
      .map((s) => ({
        id: `rad-${s.stationuuid}`,
        title: s.name || "Live Station",
        artist: s.country || "Global FM",
        team: s.bitrate ? `${s.bitrate} kbps` : "Live FM",
        description: (s.tags || "24/7 Live Radio").split(",").slice(0, 3).join(" · "),
        artwork: s.favicon || "",
        media_url: s.url_resolved || s.url,
        source: "radio",
      }));
    if (status) status.textContent = `${globalTracks.length} live 24/7 radio stations ready 📻`;
    render();
  } catch (err) {
    if (status) status.textContent = err.message || "Could not load live radio.";
    globalTracks = [];
    render();
  }
}

async function loadLocalTracks() {
  if (!db) return;
  try {
    const { data, error } = await db
      .from("music_tracks")
      .select("*, uploader:profiles(display_name,username)")
      .order("created_at", { ascending: false });
    if (!error) localTracks = data || [];
    if (activeTab === "local") {
      if (status) status.textContent = `${localTracks.length} ARRAI creator tracks`;
      render();
    }
  } catch {}
}

grid?.addEventListener("click", async (e) => {
  const artistLink = e.target.closest(".artist-profile-link");
  if (artistLink) {
    openArtistProfile(artistLink.dataset.artist || "");
    return;
  }
  const b = e.target.closest(".play-track");
  if (b) {
    recordPlayStat({
      media_url: b.dataset.url,
      title: b.dataset.title,
      artist: b.dataset.artist,
      artwork: b.dataset.art || "",
      genre: b.dataset.genre || "",
      team: b.dataset.genre || "Music",
      source: "audius",
    });
    window.arraiMusic?.setPlaylist?.(getVisibleTracks());
    window.arraiMusic?.play({ url: b.dataset.url, title: b.dataset.title, artist: b.dataset.artist, artwork: b.dataset.art });
    render();
    return;
  }
  const favBtn = e.target.closest(".fav-track");
  if (favBtn) {
    const list = getFavs();
    const idx = list.findIndex((f) => f.media_url === favBtn.dataset.url);
    if (idx >= 0) {
      list.splice(idx, 1);
      window.cuteNotice?.("Removed from Favorites");
    } else {
      list.unshift({
        media_url: favBtn.dataset.url,
        title: favBtn.dataset.title,
        artist: favBtn.dataset.artist,
        artwork: favBtn.dataset.art,
        source: favBtn.dataset.source || "local",
      });
      window.cuteNotice?.("Added to Favorites ❤️", "success");
    }
    saveFavs(list);
    render();
    return;
  }
  const shareBtn = e.target.closest(".share-track");
  if (shareBtn) {
    const shareText = `♫ Listening to "${shareBtn.dataset.title}" by ${shareBtn.dataset.artist} on arrai.in/music`;
    if (navigator.share) {
      navigator.share({ title: shareBtn.dataset.title, text: shareText, url: location.href }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(`${shareText} — ${shareBtn.dataset.url}`);
      window.cuteNotice?.("Track link copied! ↗", "success");
    }
    return;
  }
  const dlBtn = e.target.closest(".dl-track");
  if (dlBtn) {
    window.cuteNotice?.("Downloading track… ↓");
    try {
      const res = await fetch(dlBtn.dataset.url);
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${(dlBtn.dataset.title || "track").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.mp3`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch {
      window.open(dlBtn.dataset.url, "_blank", "noopener");
    }
    return;
  }
  const wpBtn = e.target.closest(".wp-track");
  if (wpBtn) {
    try {
      localStorage.setItem("arrai_custom_wallpaper_v1", JSON.stringify({ url: wpBtn.dataset.art, type: "image" }));
      document.body.style.backgroundImage = `linear-gradient(rgba(7,12,24,0.65), rgba(7,12,24,0.75)), url('${wpBtn.dataset.art}')`;
      document.body.style.backgroundSize = "cover";
      document.body.style.backgroundAttachment = "fixed";
      window.cuteNotice?.("Album art applied as your site wallpaper! 🖼️", "success");
    } catch {}
    return;
  }
  const del = e.target.closest(".delete-track");
  if (del && confirm("Delete this upload?")) {
    const r = await db.from("music_tracks").delete().eq("id", del.dataset.id).eq("owner_id", window.currentMusicUser);
    if (r.error) status.textContent = r.error.message;
    else await loadLocalTracks();
    return;
  }
  const edit = e.target.closest(".edit-track");
  if (edit) {
    const t = localTracks.find((x) => x.id === edit.dataset.id);
    if (!t) return;
    const title = prompt("Song title", t.title);
    const artist = prompt("Artist name", t.artist);
    if (!title || !artist) return;
    const r = await db.from("music_tracks").update({ title: title.trim(), artist: artist.trim() }).eq("id", t.id).eq("owner_id", window.currentMusicUser);
    if (r.error) status.textContent = r.error.message;
    else await loadLocalTracks();
  }
});

document.querySelector("#musicArtistStrip")?.addEventListener("click", (e) => {
  const chip = e.target.closest(".artist-chip");
  if (!chip) return;
  const artistQ = chip.dataset.artistQ || "";
  openArtistProfile(artistQ);
});

document.querySelectorAll("#globalMusicTabs [data-music-tab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#globalMusicTabs [data-music-tab]").forEach((b) => b.classList.toggle("active", b === btn));
    activeTab = btn.dataset.musicTab || "audius-trending";
    activeQuery = btn.dataset.query || "";
    if (activeTab === "new-releases") {
      fetchNewReleases(false);
    } else if (activeTab === "most-played") {
      fetchMostPlayed(false);
    } else if (activeTab === "audius-trending") {
      pageOffset = 0;
      fetchAudius("https://discoveryprovider.audius.co/v1/tracks/trending?limit=24&app_name=ARRAI", "Loading trending full-length tracks…");
    } else if (activeTab === "audius-search") {
      searchAllMusic(activeQuery, `Searching "${activeQuery}"…`);
    } else if (activeTab === "recommended") {
      const st = getStats();
      const topGenre = Object.entries(st.genres || {}).sort((a, b) => b[1] - a[1])[0]?.[0];
      const topArtist = Object.entries(st.artists || {}).sort((a, b) => b[1] - a[1])[0]?.[0];
      const recQ = topArtist || topGenre || "bollywood lofi chill";
      activeQuery = recQ;
      searchAllMusic(recQ, `Recommended for you (${recQ}) 🎯`);
    } else if (activeTab === "recent") {
      const rec = getStats().recent || [];
      if (status) status.textContent = rec.length ? `${rec.length} recently played tracks 🕒` : "Play any song to build your Last Played list!";
      render();
    } else if (activeTab === "radio") {
      fetchLiveRadio(activeQuery || "hindi");
    } else if (activeTab === "favorites") {
      const favs = getFavs();
      if (status) status.textContent = `${favs.length} saved favorite tracks ❤️`;
      render();
    } else {
      if (status) status.textContent = `${localTracks.length} ARRAI creator tracks`;
      render();
    }
  });
});

document.querySelector("#musicMoodStrip")?.addEventListener("click", (e) => {
  const chip = e.target.closest(".mood-q-chip");
  if (!chip) return;
  const mq = chip.dataset.mq || "";
  activeTab = "audius-search";
  activeQuery = mq;
  searchAllMusic(mq, `Mood: ${chip.textContent.trim()}…`);
});
const regionEl = document.querySelector("#musicRegionSelect");
if (regionEl) {
  regionEl.value = localStorage.getItem(REGION_KEY) || "auto";
  regionEl.addEventListener("change", (e) => {
    localStorage.setItem(REGION_KEY, e.target.value);
    window.cuteNotice?.(`Region updated: ${getRegionProfile().label}`, "success");
    if (activeTab === "new-releases") fetchNewReleases(false);
    else if (activeTab === "most-played") fetchMostPlayed(false);
    else if (activeTab === "audius-search" && activeQuery) searchAllMusic(activeQuery);
  });
}
document.querySelector("#musicLoadMoreBtn")?.addEventListener("click", loadMoreSongs);
const loadMoreWrap = document.querySelector("#musicLoadMoreWrap");
if (loadMoreWrap && "IntersectionObserver" in window) {
  new IntersectionObserver((entries) => {
    if (entries[0]?.isIntersecting && !isLoadingMore && globalTracks.length > 0) loadMoreSongs();
  }, { rootMargin: "240px" }).observe(loadMoreWrap);
}
document.querySelector("#musicSpeedSelect")?.addEventListener("change", (e) => {
  const rate = Number(e.target.value || 1);
  if (audio) audio.playbackRate = rate;
  window.cuteNotice?.(`Playback speed: ${rate}x`);
});
document.querySelector("#musicExportFavsBtn")?.addEventListener("click", () => {
  const favs = getFavs();
  if (!favs.length) return window.cuteNotice?.("Save some favorite songs first!");
  const blob = new Blob([JSON.stringify(favs, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "arrai-favorite-songs.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  window.cuteNotice?.(`Exported ${favs.length} favorite tracks! ❤️`, "success");
});

const runGlobalSearch = () => {
  const rawQ = (document.querySelector("#musicSearch")?.value || "").trim();
  if (!rawQ) {
    if (activeTab === "local" || activeTab === "favorites") render();
    return;
  }
  const q = normalizeMusicQuery(rawQ);
  if (q !== rawQ && document.querySelector("#musicSearch")) {
    document.querySelector("#musicSearch").value = q;
  }
  activeTab = "audius-search";
  activeQuery = q;
  document.querySelectorAll("#globalMusicTabs [data-music-tab]").forEach((b) => b.classList.remove("active"));
  searchAllMusic(q, `Searching "${q}" across world catalogs…`);
};
document.querySelector("#globalMusicSearchBtn")?.addEventListener("click", runGlobalSearch);
document.querySelector("#musicSearch")?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") { e.preventDefault(); runGlobalSearch(); }
});
document.querySelector("#musicSearch")?.addEventListener("input", () => {
  if (activeTab === "local" || activeTab === "favorites") render();
});
document.querySelector("#stopMusic")?.addEventListener("click", () => window.arraiMusic?.stop());
document.querySelector("#closePlayer")?.addEventListener("click", () => window.arraiMusic?.dismiss?.());
audio?.addEventListener("play", () => { if (player) player.hidden = false; });

document.querySelector("#musicForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const auth = await window.arraiAuth;
  if (!auth.isAuthenticated) return location.assign("auth.html");
  const d = new FormData(e.currentTarget);
  const file = d.get("file");
  const external = d.get("mediaUrl").trim();
  if (!file?.size && !external) return (status.textContent = "Choose a file or paste an internet media URL.");
  if (file?.size > 75 * 1024 * 1024) return (status.textContent = "File must be 75 MB or smaller.");
  status.textContent = "Uploading…";
  let url = external, type = "audio/*";
  if (file?.size) {
    const path = `${auth.user.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-z0-9._-]/gi, "-")}`;
    const up = await db.storage.from("music-media").upload(path, file);
    if (up.error) return (status.textContent = up.error.message);
    url = db.storage.from("music-media").getPublicUrl(path).data.publicUrl;
    type = file.type;
  }
  const row = {
    owner_id: auth.user.id,
    title: d.get("title").trim(),
    artist: d.get("artist").trim(),
    team: d.get("team").trim(),
    description: d.get("description").trim(),
    media_url: url,
    media_type: type,
  };
  const ins = await db.from("music_tracks").insert(row);
  if (ins.error) return (status.textContent = ins.error.message);
  e.currentTarget.reset();
  status.textContent = "Uploaded to music room ✦";
  await loadLocalTracks();
});

window.arraiAuth
  .then(({ isAuthenticated, user }) => {
    window.currentMusicUser = isAuthenticated ? user.id : null;
    if (!isAuthenticated) {
      const btn = document.querySelector("#musicForm button");
      if (btn) btn.textContent = "Sign in to upload ↗";
    }
    loadLocalTracks().then(() => fetchNewReleases(false));
  })
  .catch(() => {
    loadLocalTracks().then(() => fetchNewReleases(false));
  });

setInterval(async () => {
  const prevCount = localTracks.length;
  await loadLocalTracks();
  if (localTracks.length > prevCount && activeTab === "new-releases") {
    fetchNewReleases(false);
  }
}, 30000);

if (player && player.querySelector("audio")) {
  const playerEnhancements = document.createElement("div");
  playerEnhancements.className = "player-enhancements";
  playerEnhancements.innerHTML =
    '<div style="display:flex;gap:6px;align-items:center;"><button type="button" id="prevTrack" title="Previous">⏮</button><button type="button" id="nextTrack" title="Next">⏭</button><button type="button" id="loopTrack" title="Loop">🔁</button><button type="button" id="shuffleTrack" title="Shuffle">🔀</button></div><div style="display:flex;gap:6px;align-items:center;"><select id="playerTheme"><option value="aurora">Aurora</option><option value="sakura">Sakura</option><option value="ocean">Ocean</option><option value="gold">Gold</option><option value="midnight">Midnight</option></select><button type="button" id="minPlayer" title="Minimize">⌃</button></div>';
  player.querySelector("audio").before(playerEnhancements);
  player.dataset.theme = localStorage.getItem("arraiPlayerTheme") || "aurora";
  const themeEl = document.querySelector("#playerTheme");
  if (themeEl) themeEl.value = player.dataset.theme;
  const playAt = async (i) => {
    let list = getVisibleTracks();
    if (!list.length) return;
    if (i >= list.length && !isShuffling && !isLooping) {
      // Infinite Spotify-style Auto-Queue: fetch related tracks seamlessly
      const cur = window.arraiMusic?.currentTrack;
      const seed = activeQuery || cur?.artist || "trending hits";
      try {
        const res = await fetch(`https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(seed)}&limit=12&app_name=ARRAI`);
        const d = await res.json();
        const extra = (d.data || []).filter((r) => r.id).map(mapAudiusTrack).filter((x) => !list.some((y) => y.media_url === x.media_url));
        if (extra.length) {
          globalTracks = [...globalTracks, ...extra];
          render();
          list = getVisibleTracks();
        }
      } catch {}
    }
    const idx = isShuffling ? Math.floor(Math.random() * list.length) : ((i % list.length) + list.length) % list.length;
    const t = list[idx];
    recordPlayStat(t);
    window.arraiMusic?.play({ url: t.media_url, title: t.title, artist: t.artist, artwork: t.artwork, genre: t.team || "" });
  };
  document.querySelector("#nextTrack")?.addEventListener("click", () => {
    const list = getVisibleTracks();
    playAt(list.findIndex((t) => t.media_url === audio?.src) + 1);
  });
  document.querySelector("#prevTrack")?.addEventListener("click", () => {
    const list = getVisibleTracks();
    playAt(list.findIndex((t) => t.media_url === audio?.src) - 1);
  });
  document.querySelector("#loopTrack")?.addEventListener("click", (e) => {
    isLooping = !isLooping;
    if (audio) audio.loop = isLooping;
    e.currentTarget.style.opacity = isLooping ? "1" : "0.6";
    window.cuteNotice?.(isLooping ? "Loop ON 🔁" : "Loop OFF");
  });
  document.querySelector("#shuffleTrack")?.addEventListener("click", (e) => {
    isShuffling = !isShuffling;
    e.currentTarget.style.opacity = isShuffling ? "1" : "0.6";
    window.cuteNotice?.(isShuffling ? "Shuffle ON 🔀" : "Shuffle OFF");
  });
  audio?.addEventListener("ended", () => {
    if (!isLooping) document.querySelector("#nextTrack")?.click();
  });
  themeEl?.addEventListener("change", (e) => {
    player.dataset.theme = e.target.value;
    localStorage.setItem("arraiPlayerTheme", e.target.value);
  });
  document.querySelector("#minPlayer")?.addEventListener("click", () => {
    player.classList.toggle("is-minimized");
    const mp = document.querySelector("#minPlayer");
    if (mp) mp.textContent = player.classList.contains("is-minimized") ? "⌄" : "⌃";
  });
}

async function openArtistProfile(artistName) {
  const modal = document.querySelector("#artistProfileModal");
  const name = String(artistName || "").trim();
  if (!modal || !name) return;
  modal.hidden = false;
  modal.innerHTML = `<div class="artist-modal-card"><p style="margin:0;color:#a5f3fc;">Loading <strong>${safe(name)}</strong>'s Artist Profile &amp; full catalog…</p></div>`;

  let artistTracks = [];
  try {
    const [saavnRows, audRes] = await Promise.allSettled([
      fetchFullSaavn(name, "search", 1, 30),
      fetch(`https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(name)}&limit=24&app_name=ARRAI`).then((r) => (r.ok ? r.json() : { data: [] })),
    ]);
    const fullRows = saavnRows.status === "fulfilled" ? saavnRows.value : [];
    const audRows = audRes.status === "fulfilled"
      ? (audRes.value.data || []).filter((r) => r.id && r.is_streamable !== false && (r.duration || 0) >= 50).map(mapAudiusTrack)
      : [];
    const localRows = localTracks.filter((t) => `${t.artist} ${t.title}`.toLowerCase().includes(name.toLowerCase()));
    const combined = dedupeAndRankTracks([...fullRows, ...audRows, ...localRows], name);
    const low = name.toLowerCase();
    artistTracks = combined.sort((a, b) => {
      const aMatch = String(a.artist || "").toLowerCase().includes(low) ? 1 : 0;
      const bMatch = String(b.artist || "").toLowerCase().includes(low) ? 1 : 0;
      return bMatch - aMatch;
    });
  } catch {}

  let ownerMode = false;
  let isOwnerSession = false;
  try {
    const auth = await window.arraiAuth;
    isOwnerSession = String(auth?.user?.email || "").toLowerCase() === "abhishekrai6897@gmail.com";
  } catch {}

  const renderModal = (showClaimForm = false, showOwnerForm = false) => {
    const claim = getArtistClaim(name);
    const stats = getStats();
    const cover = claim?.extraPhotoUrl || artistTracks.find((t) => t.artwork)?.artwork || "";
    const genres = [...new Set(artistTracks.map((t) => t.team).filter(Boolean))].slice(0, 4).join(" · ") || "Global Music";
    const profileUrl = `${location.origin}/music.html?artist=${encodeURIComponent(name)}`;
    const totalPlays = artistTracks.reduce((sum, t) => sum + (Number(t.playCount) || 0) + (stats.plays?.[t.title] || 0), 0);
    const relatedPics = [...new Set([
      ...(claim?.extraPhotoUrl ? [claim.extraPhotoUrl] : []),
      ...artistTracks.map((t) => t.artwork).filter(Boolean),
    ])].slice(0, 12);

    modal.innerHTML = `
      <div class="artist-modal-card">
        <button type="button" id="closeArtistModal" aria-label="Close" style="position:absolute;top:14px;right:14px;background:rgba(255,255,255,0.1);border:none;color:#fff;width:34px;height:34px;border-radius:50%;cursor:pointer;font-size:1rem;">✕</button>
        <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap;">
          ${cover
            ? `<img src="${safe(cover)}" alt="${safe(name)}" style="width:88px;height:88px;border-radius:18px;object-fit:cover;border:2px solid rgba(165,243,252,0.4);" />`
            : `<div style="width:88px;height:88px;border-radius:18px;background:linear-gradient(135deg,#6366f1,#06b6d4);display:grid;place-items:center;font-size:2rem;font-weight:700;">${safe(name.charAt(0).toUpperCase())}</div>`}
          <div style="flex:1;min-width:210px;">
            <p class="eyebrow" style="margin:0 0 4px;">${claim ? "👑 Verified Claimed Artist Profile" : "🎤 Public Artist Profile"}</p>
            <h2 style="margin:0;font-size:1.5rem;">${safe(claim?.displayName || name)} ${claim ? '<span title="Verified Artist" style="color:#fbbf24;">✓</span>' : ""}</h2>
            <p style="margin:4px 0 0;color:var(--muted);font-size:0.86rem;">${safe(genres)} · ${artistTracks.length} songs · ▶ ${totalPlays.toLocaleString()} total plays</p>
            ${claim?.handle ? `<p style="margin:4px 0 0;font-size:0.8rem;color:#a5f3fc;">${safe(claim.handle)}${claim?.assignedArId ? ` · ID: ${safe(claim.assignedArId)}` : ""}${claim?.docName ? ` · 📄 Doc Verified (${safe(claim.docName)})` : ""}</p>` : ""}
            ${claim?.bio ? `<p style="margin:8px 0 0;font-size:0.88rem;color:#e2e8f0;line-height:1.45;">${safe(claim.bio)}</p>` : ""}
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px;">
              ${claim?.socialUrl ? `<a href="${safe(claim.socialUrl)}" target="_blank" rel="noopener" style="color:#67e8f9;font-size:0.82rem;">🔗 Official Link ↗</a>` : ""}
              ${claim?.extraLinks ? `<a href="${safe(claim.extraLinks)}" target="_blank" rel="noopener" style="color:#a5f3fc;font-size:0.82rem;">🌐 Social / Channel ↗</a>` : ""}
            </div>
          </div>
        </div>

        ${relatedPics.length ? `
          <div style="margin:14px 0 6px;">
            <small style="color:var(--muted);display:block;margin-bottom:6px;">📸 Artist Photos &amp; Related Visuals (${relatedPics.length})</small>
            <div style="display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;">
              ${relatedPics.map((pic) => `<a href="${safe(pic)}" target="_blank" rel="noopener" style="flex-shrink:0;"><img src="${safe(pic)}" alt="${safe(name)}" loading="lazy" style="width:68px;height:68px;border-radius:12px;object-fit:cover;border:1px solid rgba(255,255,255,0.18);" /></a>`).join("")}
            </div>
          </div>
        ` : ""}

        <div style="display:flex;gap:8px;flex-wrap:wrap;margin:14px 0;">
          ${artistTracks.length ? `<button type="button" id="artistPlayAllBtn" class="button primary" style="padding:8px 14px;font-size:0.82rem;">▶ Play Top Track</button>` : ""}
          <button type="button" id="artistCopyLinkBtn" class="follow-button" style="padding:8px 12px;font-size:0.82rem;">🔗 Copy Public Profile Link</button>
          <button type="button" id="artistFilterGridBtn" class="follow-button" style="padding:8px 12px;font-size:0.82rem;">🔍 Show in Music Grid</button>
          <button type="button" id="artistToggleClaimBtn" class="button" style="padding:8px 14px;font-size:0.82rem;background:linear-gradient(135deg,#f59e0b,#ea580c);color:#fff;border:none;">
            ${claim ? "✏️ Edit Claimed Profile" : "👑 Claim This Artist Profile (₹1,000)"}
          </button>
          ${isOwnerSession ? `<button type="button" id="artistOwnerCreateBtn" class="button" style="padding:8px 14px;font-size:0.82rem;background:linear-gradient(135deg,#06b6d4,#6366f1);color:#fff;border:none;">🆔 Owner: Create ID &amp; Assign Claim</button>` : ""}
        </div>

        ${showClaimForm ? `
          <form id="artistClaimForm" style="background:rgba(255,255,255,0.05);border:1px solid rgba(251,191,36,0.35);border-radius:16px;padding:16px;margin-bottom:16px;display:grid;gap:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong style="color:#fde68a;">👑 Claim &amp; Verify "${safe(name)}" — ₹1,000 One-Time Fee</strong>
              <small style="color:var(--muted);">Document + Biodata + Official Links required for verification</small>
            </div>
            <input name="displayName" required placeholder="Artist / Stage Name" value="${safe(claim?.displayName || name)}" style="padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,0.16);background:rgba(0,0,0,0.35);color:#fff;" />
            <input name="handle" required placeholder="Public Handle (e.g. @aurmusic)" value="${safe(claim?.handle || "")}" style="padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,0.16);background:rgba(0,0,0,0.35);color:#fff;" />
            <textarea name="bio" required rows="3" placeholder="Full Artist Biodata (city, label, career bio &amp; achievements)…" style="padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,0.16);background:rgba(0,0,0,0.35);color:#fff;">${safe(claim?.bio || "")}</textarea>
            <input name="socialUrl" required type="url" placeholder="Official Website / YouTube / Spotify URL (Required)" value="${safe(claim?.socialUrl || "")}" style="padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,0.16);background:rgba(0,0,0,0.35);color:#fff;" />
            <input name="extraLinks" type="url" placeholder="Additional Official Link (Instagram / Apple Music)" value="${safe(claim?.extraLinks || "")}" style="padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,0.16);background:rgba(0,0,0,0.35);color:#fff;" />
            <input name="extraPhotoUrl" type="url" placeholder="Artist Profile Photo URL (Optional)" value="${safe(claim?.extraPhotoUrl || "")}" style="padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,0.16);background:rgba(0,0,0,0.35);color:#fff;" />
            <label style="display:grid;gap:4px;font-size:0.82rem;color:#cbd5e1;">
              📄 Upload Verification Document (Govt ID / Label Authorization / Artist Proof):
              <input name="claimDoc" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" ${claim?.docName ? "" : "required"} style="padding:8px;border-radius:10px;border:1px dashed rgba(251,191,36,0.45);background:rgba(0,0,0,0.28);color:#fff;" />
              ${claim?.docName ? `<small style="color:#86efac;">Current Document: ${safe(claim.docName)}</small>` : ""}
            </label>
            <input name="contactEmail" type="email" required placeholder="Artist Verification Email" value="${safe(claim?.contactEmail || "")}" style="padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,0.16);background:rgba(0,0,0,0.35);color:#fff;" />
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <button type="submit" data-pay-mode="razorpay" class="button primary" style="padding:9px 14px;font-size:0.84rem;">${claim ? "💾 Save Profile Updates (Free)" : "💳 Pay ₹1,000 via Razorpay &amp; Claim"}</button>
              ${!claim ? `<button type="button" id="artistClaimUpiBtn" class="follow-button" style="padding:9px 14px;font-size:0.84rem;">📱 Pay ₹1,000 via UPI (kuzu@ptyes)</button>` : ""}
            </div>
            <div id="artistUpiBox" hidden style="padding:10px;border-radius:10px;background:rgba(6,182,212,0.1);border:1px solid rgba(6,182,212,0.3);display:grid;gap:8px;">
              <small>Pay <strong>₹1,000</strong> to UPI ID: <code>kuzu@ptyes</code> — then enter your 12-digit UTR / Ref ID below to activate:</small>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <input id="artistUpiUtr" placeholder="Enter UPI UTR / Transaction ID" style="flex:1;min-width:180px;padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:rgba(0,0,0,0.35);color:#fff;" />
                <button type="button" id="artistVerifyUtrBtn" class="button primary" style="padding:8px 14px;font-size:0.82rem;">✓ Verify &amp; Claim</button>
              </div>
            </div>
          </form>
        ` : ""}

        ${showOwnerForm && isOwnerSession ? `
          <form id="ownerAssignArtistForm" style="background:rgba(6,182,212,0.08);border:1px solid rgba(103,232,249,0.45);border-radius:16px;padding:16px;margin-bottom:16px;display:grid;gap:10px;">
            <strong style="color:#67e8f9;">🆔 Owner Studio: Create User ID &amp; Assign "${safe(name)}" Claim</strong>
            <small style="color:var(--muted);">Create an ARRAI User ID for anyone and directly grant them verified ownership of this Artist Profile.</small>
            <input name="userDisplayName" required placeholder="User Full Name" value="${safe(name)}" style="padding:9px;border-radius:10px;border:1px solid rgba(255,255,255,0.16);background:rgba(0,0,0,0.35);color:#fff;" />
            <input name="userHandle" required pattern="[a-z0-9_]{3,20}" placeholder="Username (lowercase, e.g. aur_official)" style="padding:9px;border-radius:10px;border:1px solid rgba(255,255,255,0.16);background:rgba(0,0,0,0.35);color:#fff;" />
            <input name="userEmail" type="email" required placeholder="User Email" style="padding:9px;border-radius:10px;border:1px solid rgba(255,255,255,0.16);background:rgba(0,0,0,0.35);color:#fff;" />
            <input name="userPass" type="password" minlength="6" required placeholder="Temporary Password (6+ chars)" style="padding:9px;border-radius:10px;border:1px solid rgba(255,255,255,0.16);background:rgba(0,0,0,0.35);color:#fff;" />
            <textarea name="bio" rows="2" placeholder="Artist Biodata…" style="padding:9px;border-radius:10px;border:1px solid rgba(255,255,255,0.16);background:rgba(0,0,0,0.35);color:#fff;">${safe(claim?.bio || "")}</textarea>
            <input name="socialUrl" type="url" placeholder="Official Artist Link (Optional)" value="${safe(claim?.socialUrl || "")}" style="padding:9px;border-radius:10px;border:1px solid rgba(255,255,255,0.16);background:rgba(0,0,0,0.35);color:#fff;" />
            <button type="submit" class="button primary" style="padding:9px 14px;font-size:0.84rem;">🆔 Create User ID &amp; Grant Artist Claim</button>
          </form>
        ` : ""}

        <h3 style="margin:8px 0 10px;font-size:1rem;">🎵 All Songs &amp; Releases (${artistTracks.length})</h3>
        <div style="display:grid;gap:8px;max-height:340px;overflow-y:auto;padding-right:4px;">
          ${artistTracks.length
            ? artistTracks.map((t, idx) => {
                const tPlays = (Number(t.playCount) || 0) + (stats.plays?.[t.title] || 0);
                return `
              <div class="artist-track-row">
                <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
                  ${t.artwork ? `<img src="${safe(t.artwork)}" alt="" style="width:42px;height:42px;border-radius:8px;object-fit:cover;flex-shrink:0;" />` : `<div style="width:42px;height:42px;border-radius:8px;background:rgba(255,255,255,0.08);display:grid;place-items:center;">♫</div>`}
                  <div style="min-width:0;">
                    <div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${idx + 1}. ${safe(t.title)}</div>
                    <small style="color:var(--muted);">${safe(t.description || t.team || "Music")}${t.duration ? ` · ${fmtDur(t.duration)}` : ""} · ▶ ${tPlays.toLocaleString()} plays</small>
                  </div>
                </div>
                <div style="display:flex;gap:6px;flex-shrink:0;">
                  <button type="button" class="button primary modal-play-track" data-url="${safe(t.media_url)}" data-title="${safe(t.title)}" data-artist="${safe(t.artist)}" data-art="${safe(t.artwork || "")}" data-genre="${safe(t.team || "")}" style="padding:6px 11px;font-size:0.78rem;">${PLAY_SVG} Play</button>
                </div>
              </div>
            `;
              }).join("")
            : `<p class="empty-state">No tracks found yet for ${safe(name)}.</p>`}
        </div>
      </div>
    `;

    modal.querySelector("#closeArtistModal")?.addEventListener("click", () => { modal.hidden = true; });
    modal.querySelector("#artistPlayAllBtn")?.addEventListener("click", () => {
      const first = artistTracks[0];
      if (!first) return;
      recordPlayStat(first);
      window.arraiMusic?.play({ url: first.media_url, title: first.title, artist: first.artist, artwork: first.artwork, genre: first.team || "" });
    });
    modal.querySelector("#artistCopyLinkBtn")?.addEventListener("click", () => {
      navigator.clipboard?.writeText(profileUrl);
      window.cuteNotice?.("Public Artist Profile link copied! 🔗", "success");
    });
    modal.querySelector("#artistFilterGridBtn")?.addEventListener("click", () => {
      modal.hidden = true;
      if (document.querySelector("#musicSearch")) document.querySelector("#musicSearch").value = name;
      activeTab = "audius-search";
      activeQuery = name;
      globalTracks = artistTracks;
      if (status) status.textContent = `${artistTracks.length} tracks by ${name} ✦`;
      render();
    });
    modal.querySelector("#artistToggleClaimBtn")?.addEventListener("click", () => renderModal(!showClaimForm, false));
    modal.querySelector("#artistOwnerCreateBtn")?.addEventListener("click", () => renderModal(false, !showOwnerForm));

    modal.querySelectorAll(".modal-play-track").forEach((btn) => {
      btn.addEventListener("click", () => {
        recordPlayStat({ media_url: btn.dataset.url, title: btn.dataset.title, artist: btn.dataset.artist, artwork: btn.dataset.art || "", genre: btn.dataset.genre || "" });
        window.arraiMusic?.play({ url: btn.dataset.url, title: btn.dataset.title, artist: btn.dataset.artist, artwork: btn.dataset.art });
      });
    });

    const finalizeClaim = async (formValues, paymentRef) => {
      saveArtistClaim(name, { ...formValues, paymentRef, amountInr: formValues.ownerGranted ? 0 : 1000 });
      try {
        const auth = await window.arraiAuth;
        if (db && auth?.isAuthenticated) {
          const { data: ownerRow } = await db.from("profiles").select("id").eq("username", "arrai").maybeSingle();
          if (ownerRow?.id && ownerRow.id !== auth.user.id) {
            await db.from("direct_messages").insert({
              sender_id: auth.user.id,
              recipient_id: ownerRow.id,
              body: `👑 ARTIST PROFILE CLAIMED (₹1,000)\nArtist: ${formValues.displayName} (${name})\nHandle: ${formValues.handle}\nDoc: ${formValues.docName || "Verified"}\nEmail: ${formValues.contactEmail}\nRef: ${paymentRef}`,
            });
          }
        }
      } catch {}
      window.cuteNotice?.(`👑 "${formValues.displayName}" Artist Profile Claimed & Verified!`, "success");
      render();
      renderModal(false, false);
    };

    const ownerForm = modal.querySelector("#ownerAssignArtistForm");
    if (ownerForm) {
      ownerForm.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const fd = new FormData(ownerForm);
        const uName = String(fd.get("userDisplayName") || name).trim();
        const uHandle = String(fd.get("userHandle") || "").trim().toLowerCase();
        const uEmail = String(fd.get("userEmail") || "").trim();
        const uPass = String(fd.get("userPass") || "").trim();
        const arId = `AR-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
        try {
          const res = await fetch("/api/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: uEmail, password: uPass, username: uHandle, displayName: uName, arId }),
          });
          if (!res.ok && db) {
            await db.auth.signUp({ email: uEmail, password: uPass, options: { data: { username: uHandle, display_name: uName } } });
          }
        } catch {}
        await finalizeClaim({
          displayName: uName,
          handle: `@${uHandle}`,
          bio: String(fd.get("bio") || "").trim(),
          socialUrl: String(fd.get("socialUrl") || "").trim(),
          contactEmail: uEmail,
          docName: "Owner-Verified",
          assignedArId: arId,
          ownerGranted: true,
        }, `OWNER-GRANT-${arId}`);
        window.cuteNotice?.(`🆔 Created ${arId} (@${uHandle}) & assigned "${uName}" Artist Claim!`, "success");
      });
    }

    const form = modal.querySelector("#artistClaimForm");
    if (form) {
      const readForm = () => {
        const fd = new FormData(form);
        const docFile = fd.get("claimDoc");
        return {
          displayName: String(fd.get("displayName") || name).trim(),
          handle: String(fd.get("handle") || "").trim(),
          bio: String(fd.get("bio") || "").trim(),
          socialUrl: String(fd.get("socialUrl") || "").trim(),
          extraLinks: String(fd.get("extraLinks") || "").trim(),
          extraPhotoUrl: String(fd.get("extraPhotoUrl") || "").trim(),
          docName: docFile?.name || claim?.docName || "Verified-Doc",
          contactEmail: String(fd.get("contactEmail") || "").trim(),
        };
      };
      form.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const vals = readForm();
        if (claim) return finalizeClaim(vals, claim.paymentRef || "OWNER-EDIT");
        try {
          const cfgRes = await fetch("/api/razorpay");
          const cfg = await cfgRes.json();
          if (!cfg?.keyId || !window.Razorpay) {
            window.cuteNotice?.("Razorpay gateway unavailable — use the ₹1,000 UPI option below.", "error");
            const box = modal.querySelector("#artistUpiBox");
            if (box) box.hidden = false;
            return;
          }
          const rzp = new window.Razorpay({
            key: cfg.keyId,
            amount: 100000,
            currency: "INR",
            name: "arrai.in Artist Verification",
            description: `Claim Public Artist Profile: ${vals.displayName}`,
            prefill: { name: vals.displayName, email: vals.contactEmail },
            theme: { color: "#06b6d4" },
            handler: (resp) => finalizeClaim(vals, resp?.razorpay_payment_id || "RZP-1000"),
          });
          rzp.open();
        } catch {
          window.cuteNotice?.("Could not open Razorpay. Try UPI ₹1,000 below.", "error");
          const box = modal.querySelector("#artistUpiBox");
          if (box) box.hidden = false;
        }
      });

      modal.querySelector("#artistClaimUpiBtn")?.addEventListener("click", () => {
        const box = modal.querySelector("#artistUpiBox");
        if (box) box.hidden = false;
        const upiUri = `upi://pay?pa=kuzu@ptyes&pn=ARRAI&am=1000&cu=INR&tn=${encodeURIComponent(`Claim Artist ${name}`)}`;
        window.open(upiUri, "_blank");
      });

      modal.querySelector("#artistVerifyUtrBtn")?.addEventListener("click", () => {
        const utr = String(modal.querySelector("#artistUpiUtr")?.value || "").trim();
        if (utr.length < 6) return window.cuteNotice?.("Enter a valid UPI UTR / Transaction ID (6+ chars).", "error");
        if (!form.reportValidity()) return;
        finalizeClaim(readForm(), `UPI-UTR:${utr}`);
      });
    }
  };

  modal.onclick = (e) => { if (e.target === modal) modal.hidden = true; };
  renderModal(false);
}

const urlArtistParam = new URLSearchParams(location.search).get("artist");
if (urlArtistParam) {
  setTimeout(() => openArtistProfile(urlArtistParam), 350);
}
