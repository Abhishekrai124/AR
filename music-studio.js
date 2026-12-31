/* ==========================================================================
   ARRAI Music Studio Pro (music-studio.js)
   10-Band Equalizer, Live Spectrum Visualizer, Synced Karaoke Lyrics,
   Multi-Playlist & Queue Manager, Ambient Sound Mixer, Sleep & Focus Timer,
   Timestamp Bookmarks, Followed Artists Bell & Listener Wrapped Analytics
   ========================================================================== */
(() => {
  "use strict";

  const PLAYLISTS_KEY = "arrai_music_playlists_v1";
  const QUEUE_KEY = "arrai_music_queue_v1";
  const EQ_KEY = "arrai_music_eq_v1";
  const BOOKMARKS_KEY = "arrai_music_bookmarks_v1";
  const FOLLOWS_KEY = "arrai_followed_artists_v1";
  const STATS_KEY = "arrai_music_stats_v1";
  const LISTEN_SEC_KEY = "arrai_music_listen_seconds_v1";

  const EQ_BANDS = [
    { freq: 32, label: "32Hz" },
    { freq: 64, label: "64Hz" },
    { freq: 125, label: "125Hz" },
    { freq: 250, label: "250Hz" },
    { freq: 500, label: "500Hz" },
    { freq: 1000, label: "1kHz" },
    { freq: 2000, label: "2kHz" },
    { freq: 4000, label: "4kHz" },
    { freq: 8000, label: "8kHz" },
    { freq: 16000, label: "16kHz" },
  ];

  const EQ_PRESETS = {
    flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    bass: [8, 7, 5, 3, 0, 0, 1, 2, 2, 1],
    bollywood: [5, 4, 2, 0, 1, 3, 4, 4, 3, 2],
    lofi: [4, 3, 2, 1, -1, -2, -3, -4, -5, -6],
    vocal: [-3, -2, -1, 1, 4, 5, 5, 3, 1, 0],
    club: [7, 6, 4, 1, 0, 2, 4, 5, 5, 4],
    night: [3, 2, 1, 0, 0, 1, 1, 0, -1, -2],
    concert: [4, 3, 1, 0, -1, 0, 2, 4, 5, 6],
  };

  const readJson = (k, fallback) => {
    try {
      const v = localStorage.getItem(k);
      return v ? JSON.parse(v) : fallback;
    } catch {
      return fallback;
    }
  };
  const writeJson = (k, val) => {
    try {
      localStorage.setItem(k, JSON.stringify(val));
    } catch {}
  };
  const esc = (s) => {
    const d = document.createElement("div");
    d.textContent = String(s || "");
    return d.innerHTML.replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  };
  const fmtTime = (sec) => {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };

  /* ------------------------------------------------------------------------
     1. Styles for Studio Dock & Drawer
     ------------------------------------------------------------------------ */
  const injectStudioStyles = () => {
    if (document.querySelector("#arraiMusicStudioStyles")) return;
    const style = document.createElement("style");
    style.id = "arraiMusicStudioStyles";
    style.textContent = `
      .studio-dock {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
        padding: 10px 14px;
        border-radius: 16px;
        background: rgba(12, 20, 40, 0.72);
        border: 1px solid rgba(103, 232, 249, 0.22);
        margin-bottom: 12px;
        backdrop-filter: blur(10px);
      }
      .studio-dock-btn {
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.12);
        color: #e2e8f0;
        border-radius: 999px;
        padding: 6px 12px;
        font-size: 0.78rem;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.18s ease;
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .studio-dock-btn:hover,
      .studio-dock-btn.is-active {
        background: linear-gradient(135deg, rgba(6, 182, 212, 0.28), rgba(99, 102, 241, 0.28));
        border-color: rgba(103, 232, 249, 0.6);
        color: #fff;
        transform: translateY(-1px);
      }
      .studio-panel {
        background: linear-gradient(165deg, rgba(11, 18, 36, 0.96), rgba(7, 11, 24, 0.98));
        border: 1px solid rgba(103, 232, 249, 0.28);
        border-radius: 20px;
        padding: 18px;
        margin-bottom: 16px;
        box-shadow: 0 18px 50px rgba(0, 0, 0, 0.45);
        color: #f8fafc;
      }
      .studio-panel[hidden] {
        display: none !important;
      }
      .studio-panel-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        margin-bottom: 14px;
        padding-bottom: 10px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      }
      .eq-grid {
        display: grid;
        grid-template-columns: repeat(10, minmax(28px, 1fr));
        gap: 8px;
        align-items: end;
        padding: 12px 6px;
        overflow-x: auto;
      }
      .eq-col {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        font-size: 0.7rem;
        color: #94a3b8;
      }
      .eq-slider {
        writing-mode: vertical-lr;
        direction: rtl;
        height: 110px;
        width: 24px;
        accent-color: #22d3ee;
        cursor: pointer;
      }
      .studio-viz-canvas {
        width: 100%;
        height: 130px;
        border-radius: 14px;
        background: radial-gradient(circle at 50% 100%, rgba(6, 182, 212, 0.14), rgba(4, 8, 18, 0.9));
        border: 1px solid rgba(255, 255, 255, 0.08);
        display: block;
      }
      .lyrics-scroll-box {
        max-height: 290px;
        overflow-y: auto;
        padding: 14px;
        border-radius: 14px;
        background: rgba(255, 255, 255, 0.03);
        border: 1px solid rgba(255, 255, 255, 0.07);
        line-height: 1.75;
      }
      .lyric-line {
        padding: 4px 8px;
        border-radius: 8px;
        color: #94a3b8;
        transition: all 0.2s ease;
        cursor: pointer;
      }
      .lyric-line:hover {
        color: #e2e8f0;
        background: rgba(255, 255, 255, 0.04);
      }
      .lyric-line.is-current {
        color: #67e8f9;
        font-weight: 700;
        font-size: 1.08em;
        background: rgba(6, 182, 212, 0.12);
      }
      .studio-list-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 9px 12px;
        border-radius: 12px;
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid rgba(255, 255, 255, 0.07);
        flex-wrap: wrap;
      }
      .ambient-card {
        padding: 12px;
        border-radius: 14px;
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid rgba(255, 255, 255, 0.09);
        display: grid;
        gap: 8px;
      }
      .wrapped-stat-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(145px, 1fr));
        gap: 10px;
        margin-bottom: 14px;
      }
      .wrapped-stat-card {
        padding: 12px;
        border-radius: 14px;
        background: linear-gradient(145deg, rgba(30, 41, 59, 0.65), rgba(15, 23, 42, 0.85));
        border: 1px solid rgba(165, 243, 252, 0.16);
      }
      .wrapped-stat-card strong {
        display: block;
        font-size: 1.3rem;
        color: #67e8f9;
        margin-top: 4px;
      }
    `;
    document.head.appendChild(style);
  };

  /* ------------------------------------------------------------------------
     2. Web Audio Engine (Safe EQ + Visualizer + Ambient Synthesizer)
     ------------------------------------------------------------------------ */
  let audioCtx = null;
  let analyser = null;
  let eqFilters = [];
  let mediaConnected = false;
  let ambientNodes = {};

  const ensureAudioCtx = () => {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  };

  const attachAudioGraphIfSafe = () => {
    const audioEl = document.querySelector("#audioPlayer");
    if (!audioEl || mediaConnected) return;
    // Only connect MediaElementSource when CORS permits or same-origin;
    // otherwise cross-origin streams without ACAO would be muted by Web Audio spec.
    const src = audioEl.currentSrc || audioEl.src || "";
    if (!src) return;
    const isSameOrigin = src.startsWith(location.origin) || src.startsWith("blob:") || src.startsWith("data:");
    const isAudius = src.includes("audius.co");
    if (!isSameOrigin && !isAudius) return;

    try {
      const ctx = ensureAudioCtx();
      if (!ctx) return;
      audioEl.crossOrigin = "anonymous";
      const source = ctx.createMediaElementSource(audioEl);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 128;

      const savedEq = readJson(EQ_KEY, { gains: EQ_PRESETS.flat });
      let prev = source;
      eqFilters = EQ_BANDS.map((band, idx) => {
        const f = ctx.createBiquadFilter();
        f.type = idx === 0 ? "lowshelf" : idx === EQ_BANDS.length - 1 ? "highshelf" : "peaking";
        f.frequency.value = band.freq;
        f.Q.value = 1.2;
        f.gain.value = Number(savedEq.gains?.[idx] || 0);
        prev.connect(f);
        prev = f;
        return f;
      });
      prev.connect(analyser);
      analyser.connect(ctx.destination);
      mediaConnected = true;
    } catch {
      mediaConnected = false;
    }
  };

  /* ------------------------------------------------------------------------
     3. Procedural Ambient Soundscapes (Rain, Vinyl, Cafe, Ocean, Brown Noise)
     ------------------------------------------------------------------------ */
  const toggleAmbientSound = (kind, volume = 0.25) => {
    const ctx = ensureAudioCtx();
    if (!ctx) return false;
    if (ambientNodes[kind]) {
      try {
        ambientNodes[kind].stop();
        ambientNodes[kind].disconnect();
      } catch {}
      delete ambientNodes[kind];
      return false;
    }
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      if (kind === "brown" || kind === "ocean") {
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.2;
      } else if (kind === "vinyl") {
        data[i] = Math.random() < 0.0025 ? (Math.random() * 2 - 1) * 0.7 : white * 0.04;
      } else if (kind === "rain") {
        data[i] = (lastOut + 0.08 * white) / 1.08;
        lastOut = data[i];
        data[i] *= 1.9;
      } else {
        data[i] = white * 0.35;
      }
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = kind === "rain" ? "bandpass" : "lowpass";
    filter.frequency.value = kind === "rain" ? 1100 : kind === "ocean" ? 420 : kind === "cafe" ? 750 : 900;

    const gain = ctx.createGain();
    gain.gain.value = volume;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    ambientNodes[kind] = {
      stop: () => src.stop(),
      disconnect: () => gain.disconnect(),
      setVolume: (v) => {
        gain.gain.value = v;
      },
    };
    return true;
  };

  /* ------------------------------------------------------------------------
     4. Studio Dock & Panels UI
     ------------------------------------------------------------------------ */
  let activeStudioPanel = null;
  let vizRaf = null;
  let vizStyle = "bars";
  let sleepTimerId = null;
  let sleepEndsAt = 0;
  let pomodoroId = null;
  let pomodoroRemaining = 25 * 60;
  let pomodoroMode = "focus";
  let syncedLyrics = [];
  let lyricsTrackKey = "";
  let lyricsFontPx = 15;

  const getCurrentTrackInfo = () => {
    const cur = window.arraiMusic?.currentTrack;
    if (cur?.title) return cur;
    const tEl = document.querySelector("#playerTitle");
    const aEl = document.querySelector("#playerArtist");
    const audioEl = document.querySelector("#audioPlayer");
    return {
      title: tEl?.textContent || "",
      artist: aEl?.textContent || "",
      url: audioEl?.src || "",
      artwork: "",
    };
  };

  const mountStudio = () => {
    const toolbar = document.querySelector(".music-toolbar");
    const statusEl = document.querySelector("#musicStatus");
    if (!toolbar || document.querySelector("#arraiStudioDock")) return;

    injectStudioStyles();

    const dock = document.createElement("div");
    dock.id = "arraiStudioDock";
    dock.className = "studio-dock";
    dock.innerHTML = `
      <small style="color:var(--muted);font-size:0.74rem;">🎛️ Studio:</small>
      <button type="button" class="studio-dock-btn" data-studio="viz">🌊 Visualizer</button>
      <button type="button" class="studio-dock-btn" data-studio="eq">🎚️ 10-Band EQ</button>
      <button type="button" class="studio-dock-btn" data-studio="lyrics">🎤 Live Lyrics</button>
      <button type="button" class="studio-dock-btn" data-studio="playlists">📋 Playlists &amp; Queue</button>
      <button type="button" class="studio-dock-btn" data-studio="ambient">🌧️ Ambient Mixer</button>
      <button type="button" class="studio-dock-btn" data-studio="timers">⏱️ Sleep &amp; Focus</button>
      <button type="button" class="studio-dock-btn" data-studio="bookmarks">✂️ Moments</button>
      <button type="button" class="studio-dock-btn" data-studio="wrapped">📊 My Wrapped</button>
      <button type="button" class="studio-dock-btn" data-studio="following">🔔 Following</button>
    `;

    const panel = document.createElement("section");
    panel.id = "arraiStudioPanel";
    panel.className = "studio-panel";
    panel.hidden = true;

    toolbar.after(dock);
    dock.after(panel);
    if (statusEl && statusEl.previousElementSibling !== panel) {
      panel.after(statusEl);
    }

    dock.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-studio]");
      if (!btn) return;
      const key = btn.dataset.studio;
      if (activeStudioPanel === key && !panel.hidden) {
        panel.hidden = true;
        activeStudioPanel = null;
        dock.querySelectorAll(".studio-dock-btn").forEach((b) => b.classList.remove("is-active"));
        if (vizRaf) cancelAnimationFrame(vizRaf);
        return;
      }
      activeStudioPanel = key;
      panel.hidden = false;
      dock.querySelectorAll(".studio-dock-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
      renderStudioPanel(key, panel);
    });
  };

  /* ------------------------------------------------------------------------
     5. Panel Renderers
     ------------------------------------------------------------------------ */
  const renderStudioPanel = (key, panel) => {
    if (vizRaf) cancelAnimationFrame(vizRaf);
    if (key === "viz") return renderVisualizerPanel(panel);
    if (key === "eq") return renderEqPanel(panel);
    if (key === "lyrics") return renderLyricsPanel(panel);
    if (key === "playlists") return renderPlaylistsPanel(panel);
    if (key === "ambient") return renderAmbientPanel(panel);
    if (key === "timers") return renderTimersPanel(panel);
    if (key === "bookmarks") return renderBookmarksPanel(panel);
    if (key === "wrapped") return renderWrappedPanel(panel);
    if (key === "following") return renderFollowingPanel(panel);
  };

  const renderVisualizerPanel = (panel) => {
    const cur = getCurrentTrackInfo();
    panel.innerHTML = `
      <div class="studio-panel-head">
        <div>
          <strong>🌊 Real-Time Spectrum Visualizer</strong>
          <small style="display:block;color:var(--muted);">${cur.title ? `${esc(cur.title)} — ${esc(cur.artist)}` : "Play any song to watch live frequency bars"}</small>
        </div>
        <div style="display:flex;gap:6px;">
          <button type="button" class="studio-dock-btn ${vizStyle === "bars" ? "is-active" : ""}" data-vz="bars">Neon Bars</button>
          <button type="button" class="studio-dock-btn ${vizStyle === "wave" ? "is-active" : ""}" data-vz="wave">Pulse Wave</button>
          <button type="button" class="studio-dock-btn ${vizStyle === "orb" ? "is-active" : ""}" data-vz="orb">Radial Orb</button>
        </div>
      </div>
      <canvas id="studioVizCanvas" class="studio-viz-canvas" width="720" height="140"></canvas>
    `;
    panel.querySelectorAll("[data-vz]").forEach((b) => {
      b.addEventListener("click", () => {
        vizStyle = b.dataset.vz;
        renderVisualizerPanel(panel);
      });
    });

    const canvas = panel.querySelector("#studioVizCanvas");
    const ctx2d = canvas?.getContext("2d");
    const audioEl = document.querySelector("#audioPlayer");
    let phase = 0;

    const draw = () => {
      if (!canvas || !ctx2d || panel.hidden || activeStudioPanel !== "viz") return;
      const w = (canvas.width = canvas.clientWidth || 720);
      const h = (canvas.height = 140);
      ctx2d.clearRect(0, 0, w, h);

      const bins = 48;
      const data = new Uint8Array(bins);
      if (analyser && mediaConnected) {
        const raw = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(raw);
        for (let i = 0; i < bins; i++) data[i] = raw[i] || 0;
      } else {
        const playing = audioEl && !audioEl.paused;
        phase += playing ? 0.11 : 0.02;
        for (let i = 0; i < bins; i++) {
          const base = playing ? 110 + 95 * Math.sin(phase + i * 0.37) * Math.cos(phase * 0.5 - i * 0.15) : 22 + 12 * Math.sin(phase + i * 0.3);
          data[i] = Math.max(10, Math.min(255, Math.round(base)));
        }
      }

      if (vizStyle === "bars") {
        const bw = w / bins;
        for (let i = 0; i < bins; i++) {
          const v = data[i] / 255;
          const bh = Math.max(6, v * (h - 16));
          const grad = ctx2d.createLinearGradient(0, h - bh, 0, h);
          grad.addColorStop(0, "#67e8f9");
          grad.addColorStop(0.6, "#6366f1");
          grad.addColorStop(1, "#ec4899");
          ctx2d.fillStyle = grad;
          ctx2d.fillRect(i * bw + 2, h - bh, Math.max(3, bw - 4), bh);
        }
      } else if (vizStyle === "wave") {
        ctx2d.beginPath();
        ctx2d.lineWidth = 3;
        ctx2d.strokeStyle = "#22d3ee";
        for (let i = 0; i < bins; i++) {
          const x = (i / (bins - 1)) * w;
          const y = h / 2 + ((data[i] - 128) / 128) * (h * 0.38);
          if (i === 0) ctx2d.moveTo(x, y);
          else ctx2d.lineTo(x, y);
        }
        ctx2d.stroke();
      } else {
        const cx = w / 2;
        const cy = h / 2;
        const baseR = 26;
        for (let i = 0; i < bins; i++) {
          const ang = (i / bins) * Math.PI * 2;
          const len = baseR + (data[i] / 255) * 38;
          ctx2d.strokeStyle = `hsl(${185 + i * 3}, 90%, 65%)`;
          ctx2d.lineWidth = 3;
          ctx2d.beginPath();
          ctx2d.moveTo(cx + Math.cos(ang) * baseR, cy + Math.sin(ang) * baseR);
          ctx2d.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
          ctx2d.stroke();
        }
      }
      vizRaf = requestAnimationFrame(draw);
    };
    draw();
  };

  const renderEqPanel = (panel) => {
    const saved = readJson(EQ_KEY, { preset: "flat", gains: [...EQ_PRESETS.flat] });
    panel.innerHTML = `
      <div class="studio-panel-head">
        <div>
          <strong>🎚️ 10-Band Graphic Equalizer &amp; Bass Boost</strong>
          <small style="display:block;color:var(--muted);">Fine-tune frequencies (32Hz–16kHz) for your headphones or speakers</small>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${Object.keys(EQ_PRESETS).map((p) => `<button type="button" class="studio-dock-btn ${saved.preset === p ? "is-active" : ""}" data-eq-preset="${p}">${p.toUpperCase()}</button>`).join("")}
        </div>
      </div>
      <div class="eq-grid">
        ${EQ_BANDS.map((b, i) => `
          <div class="eq-col">
            <span class="eq-val">${Number(saved.gains[i] || 0) > 0 ? "+" : ""}${Number(saved.gains[i] || 0)}dB</span>
            <input type="range" class="eq-slider" min="-12" max="12" step="1" value="${Number(saved.gains[i] || 0)}" data-eq-idx="${i}" />
            <strong>${b.label}</strong>
          </div>
        `).join("")}
      </div>
    `;

    const applyGains = (gains, preset = "custom") => {
      writeJson(EQ_KEY, { preset, gains });
      eqFilters.forEach((f, i) => {
        if (f) f.gain.value = Number(gains[i] || 0);
      });
    };

    panel.querySelectorAll("[data-eq-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = btn.dataset.eqPreset;
        const gains = [...(EQ_PRESETS[p] || EQ_PRESETS.flat)];
        applyGains(gains, p);
        renderEqPanel(panel);
        window.cuteNotice?.(`EQ Preset: ${p.toUpperCase()} 🎚️`, "success");
      });
    });

    panel.querySelectorAll(".eq-slider").forEach((sl) => {
      sl.addEventListener("input", () => {
        const idx = Number(sl.dataset.eqIdx);
        const cur = readJson(EQ_KEY, { preset: "custom", gains: [...EQ_PRESETS.flat] });
        cur.gains[idx] = Number(sl.value);
        cur.preset = "custom";
        const valEl = sl.previousElementSibling;
        if (valEl) valEl.textContent = `${cur.gains[idx] > 0 ? "+" : ""}${cur.gains[idx]}dB`;
        applyGains(cur.gains, "custom");
      });
    });
  };

  const parseLrc = (lrc) => {
    const lines = [];
    for (const raw of String(lrc || "").split(/\r?\n/)) {
      const m = raw.match(/^\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.*)$/);
      if (m) {
        const sec = Number(m[1]) * 60 + Number(m[2]) + (m[3] ? Number(m[3]) / 1000 : 0);
        if (m[4].trim()) lines.push({ time: sec, text: m[4].trim() });
      }
    }
    return lines;
  };

  const renderLyricsPanel = async (panel) => {
    const cur = getCurrentTrackInfo();
    const key = `${cur.title}|${cur.artist}`;
    panel.innerHTML = `
      <div class="studio-panel-head">
        <div>
          <strong>🎤 Live Karaoke &amp; Synced Lyrics</strong>
          <small style="display:block;color:var(--muted);">${cur.title ? `${esc(cur.title)} — ${esc(cur.artist)}` : "Play a song to fetch synced lyrics"}</small>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          <button type="button" class="studio-dock-btn" id="lyricsSmallerBtn">A-</button>
          <button type="button" class="studio-dock-btn" id="lyricsLargerBtn">A+</button>
          <button type="button" class="studio-dock-btn" id="lyricsRefreshBtn">↻ Fetch Lyrics</button>
        </div>
      </div>
      <div id="studioLyricsBody" class="lyrics-scroll-box" style="font-size:${lyricsFontPx}px;">
        <p style="color:var(--muted);margin:0;">${cur.title ? "Searching lyrics database…" : "No track playing yet. Hit Play on any song!"}</p>
      </div>
    `;

    panel.querySelector("#lyricsSmallerBtn")?.addEventListener("click", () => {
      lyricsFontPx = Math.max(12, lyricsFontPx - 2);
      const box = panel.querySelector("#studioLyricsBody");
      if (box) box.style.fontSize = `${lyricsFontPx}px`;
    });
    panel.querySelector("#lyricsLargerBtn")?.addEventListener("click", () => {
      lyricsFontPx = Math.min(26, lyricsFontPx + 2);
      const box = panel.querySelector("#studioLyricsBody");
      if (box) box.style.fontSize = `${lyricsFontPx}px`;
    });
    panel.querySelector("#lyricsRefreshBtn")?.addEventListener("click", () => {
      lyricsTrackKey = "";
      renderLyricsPanel(panel);
    });

    if (!cur.title) return;
    const box = panel.querySelector("#studioLyricsBody");
    if (lyricsTrackKey !== key) {
      lyricsTrackKey = key;
      syncedLyrics = [];
      try {
        const cleanTitle = cur.title.replace(/\(.*?\)|\[.*?\]/g, "").trim();
        const cleanArtist = cur.artist.split(",")[0].trim();
        const res = await fetch(`https://lrclib.net/api/search?track_name=${encodeURIComponent(cleanTitle)}&artist_name=${encodeURIComponent(cleanArtist)}`);
        const arr = await res.json();
        const best = Array.isArray(arr) ? arr.find((x) => x.syncedLyrics || x.plainLyrics) : null;
        if (best?.syncedLyrics) {
          syncedLyrics = parseLrc(best.syncedLyrics);
        } else if (best?.plainLyrics) {
          syncedLyrics = best.plainLyrics.split(/\r?\n/).filter(Boolean).map((t) => ({ time: -1, text: t }));
        }
      } catch {}
    }

    if (!box) return;
    if (!syncedLyrics.length) {
      box.innerHTML = `<p style="color:var(--muted);margin:0;">Lyrics not found in public catalog for "${esc(cur.title)}". <a href="https://www.google.com/search?q=${encodeURIComponent(`${cur.title} ${cur.artist} lyrics`)}" target="_blank" rel="noopener" style="color:#67e8f9;">Search Lyrics ↗</a></p>`;
      return;
    }

    box.innerHTML = syncedLyrics
      .map((l, i) => `<div class="lyric-line" data-ltime="${l.time}" data-lidx="${i}">${l.time >= 0 ? `<small style="opacity:0.45;margin-right:8px;">${fmtTime(l.time)}</small>` : ""}${esc(l.text)}</div>`)
      .join("");

    box.querySelectorAll(".lyric-line").forEach((el) => {
      el.addEventListener("click", () => {
        const t = Number(el.dataset.ltime);
        const audioEl = document.querySelector("#audioPlayer");
        if (t >= 0 && audioEl) audioEl.currentTime = t;
      });
    });
  };

  const renderPlaylistsPanel = (panel) => {
    const playlists = readJson(PLAYLISTS_KEY, [
      { id: "pl-vibes", name: "🌙 Late Night Vibes", tracks: [] },
      { id: "pl-gym", name: "⚡ Gym & Drive", tracks: [] },
    ]);
    const queue = readJson(QUEUE_KEY, []);
    const cur = getCurrentTrackInfo();

    panel.innerHTML = `
      <div class="studio-panel-head">
        <div>
          <strong>📋 Custom Playlists &amp; Up-Next Queue</strong>
          <small style="display:block;color:var(--muted);">Create unlimited playlists, queue songs, or export your mixes</small>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${cur.url ? `<button type="button" id="addCurToQueueBtn" class="studio-dock-btn">➕ Queue Current Song</button>` : ""}
          <button type="button" id="createPlaylistBtn" class="studio-dock-btn is-active">＋ New Playlist</button>
          <button type="button" id="exportPlaylistsBtn" class="studio-dock-btn">⬇ Export JSON</button>
        </div>
      </div>
      <div style="display:grid;gap:12px;">
        <div>
          <h4 style="margin:0 0 8px;font-size:0.9rem;color:#a5f3fc;">Your Playlists (${playlists.length})</h4>
          <div style="display:grid;gap:8px;">
            ${playlists.map((pl) => `
              <div class="studio-list-row">
                <div>
                  <strong>${esc(pl.name)}</strong>
                  <small style="display:block;color:var(--muted);">${pl.tracks.length} songs</small>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  ${cur.url ? `<button type="button" class="studio-dock-btn add-to-pl" data-pl="${esc(pl.id)}">＋ Add Playing</button>` : ""}
                  ${pl.tracks.length ? `<button type="button" class="studio-dock-btn play-pl" data-pl="${esc(pl.id)}">▶ Play</button>` : ""}
                  <button type="button" class="studio-dock-btn del-pl" data-pl="${esc(pl.id)}">🗑</button>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <h4 style="margin:0;font-size:0.9rem;color:#a5f3fc;">Up-Next Queue (${queue.length})</h4>
            ${queue.length ? `<button type="button" id="clearQueueBtn" class="studio-dock-btn">Clear Queue</button>` : ""}
          </div>
          <div style="display:grid;gap:6px;max-height:180px;overflow-y:auto;">
            ${queue.length
              ? queue.map((q, idx) => `
                <div class="studio-list-row">
                  <span>${idx + 1}. <strong>${esc(q.title)}</strong> — <small style="color:var(--muted);">${esc(q.artist)}</small></span>
                  <div style="display:flex;gap:6px;">
                    <button type="button" class="studio-dock-btn play-q" data-qidx="${idx}">▶</button>
                    <button type="button" class="studio-dock-btn rm-q" data-qidx="${idx}">✕</button>
                  </div>
                </div>
              `).join("")
              : `<p style="color:var(--muted);font-size:0.84rem;margin:0;">Queue is empty. Play a song and click "Queue Current Song" or add from any playlist.</p>`}
          </div>
        </div>
      </div>
    `;

    panel.querySelector("#createPlaylistBtn")?.addEventListener("click", () => {
      const name = prompt("New Playlist Name:");
      if (!name?.trim()) return;
      playlists.push({ id: `pl-${Date.now()}`, name: name.trim(), tracks: [] });
      writeJson(PLAYLISTS_KEY, playlists);
      renderPlaylistsPanel(panel);
    });
    panel.querySelector("#exportPlaylistsBtn")?.addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(playlists, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "arrai-playlists.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    });
    panel.querySelector("#addCurToQueueBtn")?.addEventListener("click", () => {
      if (!cur.url) return;
      queue.push(cur);
      writeJson(QUEUE_KEY, queue);
      renderPlaylistsPanel(panel);
      window.cuteNotice?.(`Queued "${cur.title}" ✓`, "success");
    });
    panel.querySelector("#clearQueueBtn")?.addEventListener("click", () => {
      writeJson(QUEUE_KEY, []);
      renderPlaylistsPanel(panel);
    });
    panel.querySelectorAll(".add-to-pl").forEach((b) => {
      b.addEventListener("click", () => {
        const pl = playlists.find((x) => x.id === b.dataset.pl);
        if (!pl || !cur.url) return;
        if (!pl.tracks.some((t) => t.url === cur.url)) pl.tracks.push(cur);
        writeJson(PLAYLISTS_KEY, playlists);
        renderPlaylistsPanel(panel);
        window.cuteNotice?.(`Added to "${pl.name}" ✓`, "success");
      });
    });
    panel.querySelectorAll(".play-pl").forEach((b) => {
      b.addEventListener("click", () => {
        const pl = playlists.find((x) => x.id === b.dataset.pl);
        if (!pl?.tracks?.length) return;
        const [first, ...rest] = pl.tracks;
        writeJson(QUEUE_KEY, rest);
        window.arraiMusic?.play(first);
        renderPlaylistsPanel(panel);
      });
    });
    panel.querySelectorAll(".del-pl").forEach((b) => {
      b.addEventListener("click", () => {
        const next = playlists.filter((x) => x.id !== b.dataset.pl);
        writeJson(PLAYLISTS_KEY, next);
        renderPlaylistsPanel(panel);
      });
    });
    panel.querySelectorAll(".play-q").forEach((b) => {
      b.addEventListener("click", () => {
        const idx = Number(b.dataset.qidx);
        const item = queue.splice(idx, 1)[0];
        writeJson(QUEUE_KEY, queue);
        if (item) window.arraiMusic?.play(item);
        renderPlaylistsPanel(panel);
      });
    });
    panel.querySelectorAll(".rm-q").forEach((b) => {
      b.addEventListener("click", () => {
        queue.splice(Number(b.dataset.qidx), 1);
        writeJson(QUEUE_KEY, queue);
        renderPlaylistsPanel(panel);
      });
    });
  };

  const renderAmbientPanel = (panel) => {
    const sounds = [
      { id: "rain", label: "🌧️ Soft Rain", desc: "Cozy rain overlay for lo-fi & study" },
      { id: "vinyl", label: "📀 Vinyl Crackle", desc: "Warm retro analog crackle" },
      { id: "ocean", label: "🌊 Ocean Waves", desc: "Deep rolling tide for relaxation" },
      { id: "cafe", label: "☕ Cafe Ambience", desc: "Gentle warm room hum" },
      { id: "brown", label: "🎧 Deep Focus Brown Noise", desc: "Blocks distractions while working" },
    ];
    panel.innerHTML = `
      <div class="studio-panel-head">
        <div>
          <strong>🌧️ Live Ambient Soundscape Mixer</strong>
          <small style="display:block;color:var(--muted);">Layer studio-synthesized rain, vinyl, or ocean waves underneath any song</small>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;">
        ${sounds.map((s) => {
          const on = Boolean(ambientNodes[s.id]);
          return `
            <div class="ambient-card">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong>${s.label}</strong>
                <button type="button" class="studio-dock-btn ${on ? "is-active" : ""}" data-amb-toggle="${s.id}">${on ? "ON" : "OFF"}</button>
              </div>
              <small style="color:var(--muted);">${s.desc}</small>
              <input type="range" min="0.02" max="0.8" step="0.02" value="0.25" data-amb-vol="${s.id}" style="accent-color:#22d3ee;" />
            </div>
          `;
        }).join("")}
      </div>
    `;
    panel.querySelectorAll("[data-amb-toggle]").forEach((b) => {
      b.addEventListener("click", () => {
        const id = b.dataset.ambToggle;
        const vol = Number(panel.querySelector(`[data-amb-vol="${id}"]`)?.value || 0.25);
        toggleAmbientSound(id, vol);
        renderAmbientPanel(panel);
      });
    });
    panel.querySelectorAll("[data-amb-vol]").forEach((sl) => {
      sl.addEventListener("input", () => {
        const id = sl.dataset.ambVol;
        ambientNodes[id]?.setVolume(Number(sl.value));
      });
    });
  };

  const renderTimersPanel = (panel) => {
    const sleepLeft = sleepEndsAt > Date.now() ? Math.ceil((sleepEndsAt - Date.now()) / 1000) : 0;
    panel.innerHTML = `
      <div class="studio-panel-head">
        <div>
          <strong>⏱️ Sleep Timer &amp; Pomodoro Focus Studio</strong>
          <small style="display:block;color:var(--muted);">Auto-fade music when you fall asleep or run 25/5 focus sprints</small>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;">
        <div class="ambient-card">
          <strong>🌙 Sleep Timer</strong>
          <small style="color:var(--muted);">${sleepLeft > 0 ? `Music fades out in ${fmtTime(sleepLeft)}` : "No active sleep timer"}</small>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${[10, 15, 30, 45, 60].map((m) => `<button type="button" class="studio-dock-btn" data-sleep-min="${m}">${m}m</button>`).join("")}
            <button type="button" class="studio-dock-btn" data-sleep-min="0">Cancel</button>
          </div>
        </div>
        <div class="ambient-card">
          <strong>🍅 Pomodoro Focus (${pomodoroMode === "focus" ? "Focus 25m" : "Break 5m"})</strong>
          <div id="pomodoroDisplay" style="font-size:1.6rem;font-weight:700;color:#67e8f9;">${fmtTime(pomodoroRemaining)}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="studio-dock-btn is-active" id="pomoStartBtn">${pomodoroId ? "⏸ Pause" : "▶ Start"}</button>
            <button type="button" class="studio-dock-btn" id="pomoResetBtn">↻ Reset</button>
          </div>
        </div>
      </div>
    `;
    panel.querySelectorAll("[data-sleep-min]").forEach((b) => {
      b.addEventListener("click", () => {
        const mins = Number(b.dataset.sleepMin);
        if (sleepTimerId) clearTimeout(sleepTimerId);
        sleepTimerId = null;
        sleepEndsAt = 0;
        if (mins > 0) {
          sleepEndsAt = Date.now() + mins * 60000;
          sleepTimerId = setTimeout(() => {
            window.arraiMusic?.stop();
            sleepEndsAt = 0;
            window.cuteNotice?.("Sleep timer ended — sweet dreams 🌙");
          }, mins * 60000);
          window.cuteNotice?.(`Sleep timer set for ${mins} minutes 🌙`, "success");
        } else {
          window.cuteNotice?.("Sleep timer cancelled");
        }
        renderTimersPanel(panel);
      });
    });
    panel.querySelector("#pomoStartBtn")?.addEventListener("click", () => {
      if (pomodoroId) {
        clearInterval(pomodoroId);
        pomodoroId = null;
      } else {
        pomodoroId = setInterval(() => {
          pomodoroRemaining -= 1;
          if (pomodoroRemaining <= 0) {
            pomodoroMode = pomodoroMode === "focus" ? "break" : "focus";
            pomodoroRemaining = pomodoroMode === "focus" ? 25 * 60 : 5 * 60;
            window.cuteNotice?.(pomodoroMode === "break" ? "Focus done! 5-min break ☕" : "Break over! Back to focus 🎯", "success");
          }
          const disp = document.querySelector("#pomodoroDisplay");
          if (disp) disp.textContent = fmtTime(pomodoroRemaining);
        }, 1000);
      }
      renderTimersPanel(panel);
    });
    panel.querySelector("#pomoResetBtn")?.addEventListener("click", () => {
      if (pomodoroId) clearInterval(pomodoroId);
      pomodoroId = null;
      pomodoroMode = "focus";
      pomodoroRemaining = 25 * 60;
      renderTimersPanel(panel);
    });
  };

  const renderBookmarksPanel = (panel) => {
    const list = readJson(BOOKMARKS_KEY, []);
    const cur = getCurrentTrackInfo();
    const audioEl = document.querySelector("#audioPlayer");
    panel.innerHTML = `
      <div class="studio-panel-head">
        <div>
          <strong>✂️ Song Moment &amp; Timestamp Bookmarks</strong>
          <small style="display:block;color:var(--muted);">Save your favorite drop, chorus, or lyric timestamp and jump back anytime</small>
        </div>
        ${cur.url ? `<button type="button" id="saveMomentBtn" class="studio-dock-btn is-active">＋ Save Current Timestamp (${fmtTime(audioEl?.currentTime || 0)})</button>` : ""}
      </div>
      <div style="display:grid;gap:8px;max-height:240px;overflow-y:auto;">
        ${list.length
          ? list.map((bm, i) => `
            <div class="studio-list-row">
              <div>
                <strong>${esc(bm.title)}</strong> <small style="color:#67e8f9;">@ ${fmtTime(bm.time)}</small>
                <small style="display:block;color:var(--muted);">${esc(bm.artist)}${bm.note ? ` · "${esc(bm.note)}"` : ""}</small>
              </div>
              <div style="display:flex;gap:6px;">
                <button type="button" class="studio-dock-btn jump-bm" data-bmi="${i}">▶ Jump</button>
                <button type="button" class="studio-dock-btn del-bm" data-bmi="${i}">✕</button>
              </div>
            </div>
          `).join("")
          : `<p style="color:var(--muted);margin:0;">No saved moments yet. Play a song and click "Save Current Timestamp".</p>`}
      </div>
    `;
    panel.querySelector("#saveMomentBtn")?.addEventListener("click", () => {
      const note = prompt("Add a short note for this moment (optional):") || "";
      list.unshift({ ...cur, time: Math.floor(audioEl?.currentTime || 0), note: note.trim() });
      writeJson(BOOKMARKS_KEY, list.slice(0, 60));
      renderBookmarksPanel(panel);
      window.cuteNotice?.("Moment bookmarked! ✂️", "success");
    });
    panel.querySelectorAll(".jump-bm").forEach((b) => {
      b.addEventListener("click", () => {
        const bm = list[Number(b.dataset.bmi)];
        if (!bm) return;
        window.arraiMusic?.play(bm);
        setTimeout(() => {
          const a = document.querySelector("#audioPlayer");
          if (a) a.currentTime = bm.time || 0;
        }, 450);
      });
    });
    panel.querySelectorAll(".del-bm").forEach((b) => {
      b.addEventListener("click", () => {
        list.splice(Number(b.dataset.bmi), 1);
        writeJson(BOOKMARKS_KEY, list);
        renderBookmarksPanel(panel);
      });
    });
  };

  const renderWrappedPanel = (panel) => {
    const st = readJson(STATS_KEY, {});
    const totalSec = Number(localStorage.getItem(LISTEN_SEC_KEY) || 0);
    const totalPlays = Object.values(st.plays || {}).reduce((a, b) => a + Number(b || 0), 0);
    const topSongs = Object.entries(st.plays || {}).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const topArtists = Object.entries(st.artists || {}).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const topGenre = Object.entries(st.genres || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || "Bollywood / Global";

    panel.innerHTML = `
      <div class="studio-panel-head">
        <div>
          <strong>📊 Your ARRAI Music Wrapped</strong>
          <small style="display:block;color:var(--muted);">Live personal listening stats, top artists, and favorite vibe</small>
        </div>
        <button type="button" id="shareWrappedBtn" class="studio-dock-btn is-active">↗ Share My Wrapped</button>
      </div>
      <div class="wrapped-stat-grid">
        <div class="wrapped-stat-card"><small>Total Plays</small><strong>${totalPlays}</strong></div>
        <div class="wrapped-stat-card"><small>Minutes Listened</small><strong>${Math.max(1, Math.round(totalSec / 60))} min</strong></div>
        <div class="wrapped-stat-card"><small>Top Artist</small><strong>${esc(topArtists[0]?.[0] || "Discovering")}</strong></div>
        <div class="wrapped-stat-card"><small>Top Genre</small><strong>${esc(topGenre)}</strong></div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;">
        <div class="ambient-card">
          <strong>🔥 Your Top Songs</strong>
          ${topSongs.length ? topSongs.map(([t, c], i) => `<small>${i + 1}. ${esc(t)} — <strong>${c} plays</strong></small>`).join("") : `<small style="color:var(--muted);">Play more songs to rank your top tracks!</small>`}
        </div>
        <div class="ambient-card">
          <strong>🎤 Your Top Artists</strong>
          ${topArtists.length ? topArtists.map(([a, c], i) => `<small>${i + 1}. ${esc(a)} — <strong>${c} plays</strong></small>`).join("") : `<small style="color:var(--muted);">Your top artists will appear here.</small>`}
        </div>
      </div>
    `;
    panel.querySelector("#shareWrappedBtn")?.addEventListener("click", () => {
      const text = `🎧 My ARRAI Music Wrapped: ${totalPlays} plays · Top Artist: ${topArtists[0]?.[0] || "Music"} · Top Vibe: ${topGenre} on arrai.in/music`;
      navigator.clipboard?.writeText(text);
      window.cuteNotice?.("Wrapped summary copied! ↗", "success");
    });
  };

  const renderFollowingPanel = (panel) => {
    const follows = readJson(FOLLOWS_KEY, ["Arijit Singh", "AUR", "Karan Aujla"]);
    panel.innerHTML = `
      <div class="studio-panel-head">
        <div>
          <strong>🔔 Followed Artists &amp; Release Radar</strong>
          <small style="display:block;color:var(--muted);">Follow any artist to jump straight to their latest drops</small>
        </div>
        <button type="button" id="followNewArtistBtn" class="studio-dock-btn is-active">＋ Follow Artist</button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${follows.map((a) => `
          <div class="studio-list-row" style="padding:6px 12px;">
            <strong>🎤 ${esc(a)}</strong>
            <button type="button" class="studio-dock-btn search-followed" data-fa="${esc(a)}">Play Latest</button>
            <button type="button" class="studio-dock-btn unfollow-a" data-fa="${esc(a)}">✕</button>
          </div>
        `).join("")}
      </div>
    `;
    panel.querySelector("#followNewArtistBtn")?.addEventListener("click", () => {
      const name = prompt("Enter artist name to follow:");
      if (!name?.trim()) return;
      if (!follows.includes(name.trim())) follows.unshift(name.trim());
      writeJson(FOLLOWS_KEY, follows);
      renderFollowingPanel(panel);
    });
    panel.querySelectorAll(".search-followed").forEach((b) => {
      b.addEventListener("click", () => {
        const inp = document.querySelector("#musicSearch");
        if (inp) inp.value = b.dataset.fa;
        document.querySelector("#globalMusicSearchBtn")?.click();
      });
    });
    panel.querySelectorAll(".unfollow-a").forEach((b) => {
      b.addEventListener("click", () => {
        writeJson(FOLLOWS_KEY, follows.filter((x) => x !== b.dataset.fa));
        renderFollowingPanel(panel);
      });
    });
  };

  /* ------------------------------------------------------------------------
     6. Live Audio Event Listeners (Listening Time, Synced Lyrics, Queue Auto-Play)
     ------------------------------------------------------------------------ */
  const wireAudioHooks = () => {
    const audioEl = document.querySelector("#audioPlayer");
    if (!audioEl) return;

    audioEl.addEventListener("play", () => {
      attachAudioGraphIfSafe();
      if (activeStudioPanel === "lyrics") {
        const panel = document.querySelector("#arraiStudioPanel");
        if (panel && !panel.hidden) renderLyricsPanel(panel);
      }
    });

    let lastTick = 0;
    audioEl.addEventListener("timeupdate", () => {
      const now = Date.now();
      if (!audioEl.paused && now - lastTick >= 2000) {
        lastTick = now;
        const prev = Number(localStorage.getItem(LISTEN_SEC_KEY) || 0);
        localStorage.setItem(LISTEN_SEC_KEY, String(prev + 2));
      }
      if (activeStudioPanel === "lyrics" && syncedLyrics.length) {
        const curT = audioEl.currentTime || 0;
        let activeIdx = -1;
        for (let i = 0; i < syncedLyrics.length; i++) {
          if (syncedLyrics[i].time >= 0 && syncedLyrics[i].time <= curT + 0.25) activeIdx = i;
        }
        if (activeIdx >= 0) {
          document.querySelectorAll("#studioLyricsBody .lyric-line").forEach((el, idx) => {
            const on = idx === activeIdx;
            el.classList.toggle("is-current", on);
            if (on) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
          });
        }
      }
    });

    audioEl.addEventListener("ended", () => {
      const queue = readJson(QUEUE_KEY, []);
      if (queue.length) {
        const next = queue.shift();
        writeJson(QUEUE_KEY, queue);
        if (next) {
          setTimeout(() => window.arraiMusic?.play(next), 150);
        }
      }
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      mountStudio();
      wireAudioHooks();
    });
  } else {
    mountStudio();
    wireAudioHooks();
  }
})();
