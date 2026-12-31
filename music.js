const db = window.arraiSupabase;
const grid = document.querySelector("#musicGrid");
const status = document.querySelector("#musicStatus");
const player = document.querySelector("#musicPlayer");
const audio = document.querySelector("#audioPlayer");

let localTracks = [];
let globalTracks = [];
let activeTab = "global";
let activeQuery = "top hits 2026";

const PLAY_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg>`;

const safe = (v) => {
  const e = document.createElement("div");
  e.textContent = v || "";
  return e.innerHTML.replace(/"/g, "&quot;").replace(/'/g, "&#39;");
};

function getVisibleTracks() {
  const q = (document.querySelector("#musicSearch")?.value || "").trim().toLowerCase();
  const base = activeTab === "local" ? localTracks : globalTracks;
  if (!q || activeTab !== "local") return base;
  return base.filter((t) =>
    [t.title, t.artist, t.team, t.uploader?.display_name, t.uploader?.username].join(" ").toLowerCase().includes(q)
  );
}

function render() {
  const rows = getVisibleTracks();
  if (!grid) return;
  grid.innerHTML = rows.length
    ? rows
        .map((t) => {
          const artHtml = t.artwork
            ? `<img src="${safe(t.artwork)}" alt="${safe(t.title)}" loading="lazy" style="width:68px;height:68px;border-radius:12px;object-fit:cover;flex-shrink:0;" />`
            : `<div class="music-art">♫</div>`;
          const badge = t.source === "global"
            ? "Global Stream · Third-Party CDN"
            : t.source === "radio"
              ? `Live Radio · ${safe(t.team || "24/7")}`
              : t.media_type?.startsWith("video")
                ? "Music Video"
                : "ARRAI Creator Track";
          const subline = t.source
            ? safe(t.description || "Streamed directly from external audio server")
            : `Uploaded by @${safe(t.uploader?.username || "member")}`;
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
              <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                <button class="button primary play-track" data-url="${safe(t.media_url)}" data-title="${safe(t.title)}" data-artist="${safe(t.artist)}" style="padding:7px 14px;font-size:0.8rem;">
                  ${PLAY_SVG} Play
                </button>
              </div>
              ${ownerActions}
            </div>
          </article>`;
        })
        .join("")
    : `<p class="empty-state">No tracks found. Try another search or switch tabs above.</p>`;
}

async function fetchGlobalMusic(term) {
  if (status) status.textContent = `Searching global music for "${term}"…`;
  try {
    const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&limit=24`);
    if (!res.ok) throw new Error("Global music service busy.");
    const data = await res.json();
    globalTracks = (data.results || [])
      .filter((r) => r.previewUrl)
      .map((r) => ({
        id: `it-${r.trackId}`,
        title: r.trackName || "Untitled",
        artist: r.artistName || "Unknown Artist",
        team: r.primaryGenreName || "Music",
        description: r.collectionName || "Global Music Stream",
        artwork: (r.artworkUrl100 || "").replace("100x100", "300x300"),
        media_url: r.previewUrl,
        source: "global",
      }));
    if (status) status.textContent = `${globalTracks.length} global tracks ready (0 MB stored on arrai.in) ✦`;
    render();
  } catch (err) {
    if (status) status.textContent = err.message || "Could not load global tracks.";
    globalTracks = [];
    render();
  }
}

async function fetchLiveRadio(tag = "hindi") {
  if (status) status.textContent = "Tuning into live 24/7 global radio stations…";
  try {
    const res = await fetch(`https://de1.api.radio-browser.info/json/stations/bytag/${encodeURIComponent(tag)}?limit=20&hidebroken=true&order=votes&reverse=true`);
    if (!res.ok) throw new Error("Radio directory unavailable.");
    const data = await res.json();
    globalTracks = (data || [])
      .filter((s) => s.url_resolved || s.url)
      .map((s) => ({
        id: `rad-${s.stationuuid}`,
        title: s.name || "Live Station",
        artist: s.country || "Global FM",
        team: s.bitrate ? `${s.bitrate} kbps` : "Live Stream",
        description: (s.tags || "24/7 Internet Radio").split(",").slice(0, 3).join(" · "),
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
    window.arraiMusic?.play({ url: b.dataset.url, title: b.dataset.title, artist: b.dataset.artist });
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

document.querySelectorAll("#globalMusicTabs [data-music-tab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#globalMusicTabs [data-music-tab]").forEach((b) => b.classList.toggle("active", b === btn));
    activeTab = btn.dataset.musicTab || "global";
    activeQuery = btn.dataset.query || "top hits";
    if (activeTab === "global") fetchGlobalMusic(activeQuery);
    else if (activeTab === "radio") fetchLiveRadio(activeQuery || "hindi");
    else {
      if (status) status.textContent = `${localTracks.length} ARRAI creator tracks`;
      render();
    }
  });
});

const runGlobalSearch = () => {
  const q = (document.querySelector("#musicSearch")?.value || "").trim();
  if (!q) {
    if (activeTab === "local") render();
    return;
  }
  activeTab = "global";
  document.querySelectorAll("#globalMusicTabs [data-music-tab]").forEach((b) => b.classList.remove("active"));
  fetchGlobalMusic(q);
};
document.querySelector("#globalMusicSearchBtn")?.addEventListener("click", runGlobalSearch);
document.querySelector("#musicSearch")?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") { e.preventDefault(); runGlobalSearch(); }
});
document.querySelector("#musicSearch")?.addEventListener("input", () => {
  if (activeTab === "local") render();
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
    fetchGlobalMusic(activeQuery);
  })
  .catch(() => {
    loadLocalTracks();
    fetchGlobalMusic(activeQuery);
  });

if (player && player.querySelector("audio")) {
  const playerEnhancements = document.createElement("div");
  playerEnhancements.className = "player-enhancements";
  playerEnhancements.innerHTML =
    '<button type="button" id="prevTrack">⏮</button><button type="button" id="nextTrack">⏭</button><select id="playerTheme"><option value="aurora">Aurora</option><option value="sakura">Sakura</option><option value="ocean">Ocean</option><option value="gold">Gold</option><option value="midnight">Midnight</option></select><button type="button" id="minPlayer">⌃</button>';
  player.querySelector("audio").before(playerEnhancements);
  player.dataset.theme = localStorage.getItem("arraiPlayerTheme") || "aurora";
  const themeEl = document.querySelector("#playerTheme");
  if (themeEl) themeEl.value = player.dataset.theme;
  const playAt = (i) => {
    const list = getVisibleTracks();
    if (!list.length) return;
    const t = list[(i + list.length) % list.length];
    window.arraiMusic?.play({ url: t.media_url, title: t.title, artist: t.artist });
  };
  document.querySelector("#nextTrack")?.addEventListener("click", () => {
    const list = getVisibleTracks();
    playAt(list.findIndex((t) => t.media_url === audio?.src) + 1);
  });
  document.querySelector("#prevTrack")?.addEventListener("click", () => {
    const list = getVisibleTracks();
    playAt(list.findIndex((t) => t.media_url === audio?.src) - 1);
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
  let drag = { x: 0, y: 0, active: false };
  player.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button,select,a,audio")) return;
    drag = { x: e.clientX - player.offsetLeft, y: e.clientY - player.offsetTop, active: true };
    player.setPointerCapture(e.pointerId);
  });
  player.addEventListener("pointermove", (e) => {
    if (!drag.active) return;
    player.style.left = `${Math.max(6, Math.min(innerWidth - player.offsetWidth - 6, e.clientX - drag.x))}px`;
    player.style.top = `${Math.max(6, Math.min(innerHeight - player.offsetHeight - 6, e.clientY - drag.y))}px`;
    player.style.right = "auto";
    player.style.bottom = "auto";
  });
  player.addEventListener("pointerup", () => { drag.active = false; });
}
