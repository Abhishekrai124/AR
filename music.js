const db = window.arraiSupabase;
const grid = document.querySelector("#musicGrid");
const status = document.querySelector("#musicStatus");
const player = document.querySelector("#musicPlayer");
const audio = document.querySelector("#audioPlayer");

let localTracks = [];
let globalTracks = [];
let activeTab = "audius-trending";
let activeQuery = "";
let isLooping = false;
let isShuffling = false;

const FAVS_KEY = "arrai_music_favs_v1";
const STATS_KEY = "arrai_music_stats_v1";
const getFavs = () => { try { return JSON.parse(localStorage.getItem(FAVS_KEY) || "[]"); } catch { return []; } };
const saveFavs = (list) => { try { localStorage.setItem(FAVS_KEY, JSON.stringify(list.slice(0, 80))); } catch {} };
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
};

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
  weeknd: "The Weeknd",
  weekend: "The Weeknd",
  taylor: "Taylor Swift",
  yoasobi: "YOASOBI",
  lofi: "lofi chill beats",
  anime: "anime ost",
};
const normalizeMusicQuery = (raw) => {
  const q = String(raw || "").trim();
  const low = q.toLowerCase();
  return ARTIST_ALIASES[low] || q;
};

function renderArtistStrip(tracksList) {
  const strip = document.querySelector("#musicArtistStrip");
  if (!strip) return;
  const fromTracks = [...new Set((tracksList || []).map((t) => t.artist).filter(Boolean))].slice(0, 5);
  const featured = [
    "Karan Aujla", "Arijit Singh", "AP Dhillon", "Diljit Dosanjh",
    "Sidhu Moose Wala", "Shreya Ghoshal", "Anuv Jain", "Badshah",
    "The Weeknd", "Alan Walker", "YOASOBI", "Taylor Swift"
  ];
  const all = [...new Set([...fromTracks, ...featured])].slice(0, 14);
  strip.innerHTML = `<small style="color:var(--muted);font-size:0.74rem;">🎤 Artists:</small>` +
    all.map((a) => `<button type="button" class="wallet-chip artist-chip" data-artist-q="${safe(a)}" style="padding:3px 9px;font-size:0.73rem;">${safe(a)}</button>`).join("");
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

          return `<article class="music-card">
            ${artHtml}
            <div style="min-width:0;flex:1;">
              <p class="eyebrow">${badge}</p>
              <h2>${safe(t.title)}</h2>
              <p>${safe(t.artist)}${t.team && !t.source ? ` · ${safe(t.team)}` : ""}</p>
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
    const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&limit=24`);
    const data = await res.json();
    const itRows = (data.results || [])
      .filter((r) => r.previewUrl)
      .map((r) => ({
        id: `it-${r.trackId}`,
        title: r.trackName || "Untitled",
        artist: r.artistName || "Artist",
        team: r.primaryGenreName || "Music",
        duration: Math.round((r.trackTimeMillis || 0) / 1000),
        description: r.collectionName || "Music",
        artwork: (r.artworkUrl100 || "").replace("100x100", "300x300"),
        media_url: r.previewUrl,
        source: "audius",
      }));
    globalTracks = mergeWithExisting ? [...globalTracks, ...itRows] : itRows;
    if (status) status.textContent = `${globalTracks.length} tracks ready for "${term}" ✦`;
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
  if (document.querySelector("#musicSearch")) document.querySelector("#musicSearch").value = artistQ;
  activeTab = "audius-search";
  activeQuery = artistQ;
  fetchAudius(`https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(artistQ)}&app_name=ARRAI`, `Loading tracks by ${artistQ}…`);
});

document.querySelectorAll("#globalMusicTabs [data-music-tab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#globalMusicTabs [data-music-tab]").forEach((b) => b.classList.toggle("active", b === btn));
    activeTab = btn.dataset.musicTab || "audius-trending";
    activeQuery = btn.dataset.query || "";
    if (activeTab === "audius-trending") {
      fetchAudius("https://discoveryprovider.audius.co/v1/tracks/trending?limit=24&app_name=ARRAI", "Loading trending full-length tracks…");
    } else if (activeTab === "audius-search") {
      fetchAudius(`https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(activeQuery)}&app_name=ARRAI`, `Searching "${activeQuery}"…`);
    } else if (activeTab === "recommended") {
      const st = getStats();
      const topGenre = Object.entries(st.genres || {}).sort((a, b) => b[1] - a[1])[0]?.[0];
      const topArtist = Object.entries(st.artists || {}).sort((a, b) => b[1] - a[1])[0]?.[0];
      const recQ = topArtist || topGenre || "bollywood lofi chill";
      activeQuery = recQ;
      fetchAudius(`https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(recQ)}&app_name=ARRAI`, `Recommended for you (${recQ}) 🎯`);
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
  fetchAudius(`https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(mq)}&app_name=ARRAI`, `Mood: ${chip.textContent.trim()}…`);
});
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
  fetchAudius(`https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&app_name=ARRAI`, `Searching "${q}"…`);
};
document.querySelector("#globalMusicSearchBtn")?.addEventListener("click", runGlobalSearch);
document.querySelector("#musicSearch")?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") { e.preventDefault(); runGlobalSearch(); }
});
document.querySelector("#musicSearch")?.addEventListener("input", () => {
  if (activeTab === "local" || activeTab === "favorites") render();
});
document.querySelector("#stopMusic")?.addEventListener("click", () => window.arraiMusic?.stop());
document.querySelector("#closePlayer")?.addEventListener("click", () => window.arraiMusic?.stop());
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
    loadLocalTracks();
    fetchAudius("https://discoveryprovider.audius.co/v1/tracks/trending?limit=24&app_name=ARRAI", "Loading trending full-length tracks…");
  })
  .catch(() => {
    loadLocalTracks();
    fetchAudius("https://discoveryprovider.audius.co/v1/tracks/trending?limit=24&app_name=ARRAI", "Loading trending full-length tracks…");
  });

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
