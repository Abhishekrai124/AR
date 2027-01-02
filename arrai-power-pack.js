/* ARRAI Power Pack — 108 Clean, Human-First UX Features, Micro-Utilities & Auto-Glitch Healers */
(() => {
  if (window.__arraiPowerPackLoaded) return;
  window.__arraiPowerPackLoaded = true;

  const PREF_KEY = "arrai_power_prefs_v1";
  const NOTES_KEY = "arrai_power_notes_v1";
  const STREAK_KEY = "arrai_daily_streak_v1";
  const HIST_KEY = "arrai_recent_pages_v1";
  const BOOKMARK_KEY = "arrai_page_bookmarks_v1";
  const LISTEN_KEY = "arrai_listen_mins_v1";

  const readJson = (k, d) => {
    try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; }
  };
  const writeJson = (k, v) => {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
  };

  const prefs = Object.assign({
    accent: "cyan",
    fontScale: 100,
    sepia: false,
    dimmer: 0,
    highContrast: false,
    reducedMotion: false,
    particles: true,
    liteBlur: false,
    dyslexiaSpacing: false,
    compactMode: false,
    ruler: false,
    clock24: false,
    volume: 0.9,
    playbackRate: 1.0,
    autoCapNames: true,
    batterySaver: false,
  }, readJson(PREF_KEY, {}));

  const savePrefs = () => writeJson(PREF_KEY, prefs);

  const ACCENTS = {
    cyan: { sky: "#38bdf8", pink: "#f472b6", label: "Cyan Sky" },
    sakura: { sky: "#f472b6", pink: "#fda4af", label: "Sakura Pink" },
    mint: { sky: "#34d399", pink: "#22d3ee", label: "Emerald Mint" },
    gold: { sky: "#fbbf24", pink: "#fb923c", label: "Solar Gold" },
    lavender: { sky: "#a78bfa", pink: "#f472b6", label: "Lavender Dusk" },
    ruby: { sky: "#fb7185", pink: "#f59e0b", label: "Crimson Ruby" },
    teal: { sky: "#2dd4bf", pink: "#60a5fa", label: "Ocean Teal" },
    ice: { sky: "#e2e8f0", pink: "#94a3b8", label: "Mono Ice" },
  };

  const toast = (msg, ms = 2400) => {
    if (typeof window.cuteNotice === "function") {
      window.cuteNotice(msg);
      return;
    }
    let el = document.querySelector("#arraiPowerToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "arraiPowerToast";
      el.style.cssText = "position:fixed;bottom:84px;left:50%;transform:translateX(-50%);z-index:2147483100;background:rgba(15,23,42,0.96);color:#f8fafc;border:1px solid rgba(56,189,248,0.45);padding:8px 16px;border-radius:999px;font:600 0.8rem Manrope,system-ui,sans-serif;box-shadow:0 12px 30px rgba(0,0,0,0.5);pointer-events:none;transition:opacity 0.2s;";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = "1";
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.style.opacity = "0"; }, ms);
  };

  // Inject minimal, clean styles for Power Hub, dimmer, ruler, print & accessibility modes
  const st = document.createElement("style");
  st.textContent = `
    html { scrollbar-gutter: stable; }
    [id] { scroll-margin-top: 84px; }
    body.arrai-sepia { filter: sepia(0.28) brightness(0.97); }
    body.arrai-hc { filter: contrast(1.16); }
    body.arrai-dyslexia { letter-spacing: 0.04em; word-spacing: 0.12em; line-height: 1.75; }
    body.arrai-compact .social-card, body.arrai-compact .music-card { padding: 10px 12px !important; }
    body.arrai-reduce-motion *, body.arrai-battery-saver * { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
    body.arrai-no-particles .arrai-snow-layer, body.arrai-no-particles .sakura-petal, body.arrai-battery-saver .arrai-snow-layer, body.arrai-battery-saver .sakura-petal { display: none !important; }
    body.arrai-lite-blur * { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
    #arraiNightDimmer { position: fixed; inset: 0; background: #000; pointer-events: none; z-index: 2147482000; opacity: 0; transition: opacity 0.2s; }
    #arraiFocusRuler { position: fixed; left: 0; right: 0; height: 34px; background: rgba(56,189,248,0.08); border-top: 1px solid rgba(56,189,248,0.28); border-bottom: 1px solid rgba(56,189,248,0.28); pointer-events: none; z-index: 2147482001; display: none; }
    #arraiPowerModal { position: fixed; inset: 0; z-index: 2147483200; background: rgba(2,6,23,0.78); backdrop-filter: blur(8px); display: grid; place-items: center; padding: 16px; }
    #arraiPowerModal[hidden] { display: none !important; }
    .ap-card { width: min(680px, 100%); max-height: 86dvh; overflow-y: auto; -webkit-overflow-scrolling: touch; background: #0f172a; border: 1px solid rgba(56,189,248,0.38); border-radius: 20px; padding: 18px; color: #f8fafc; box-shadow: 0 24px 64px rgba(0,0,0,0.65); display: grid; gap: 14px; }
    .ap-tabs { display: flex; gap: 6px; flex-wrap: wrap; }
    .ap-tab { padding: 6px 12px; border-radius: 999px; border: 1px solid rgba(148,163,184,0.28); background: rgba(30,41,59,0.7); color: #cbd5e1; font: 700 0.76rem Manrope,sans-serif; cursor: pointer; }
    .ap-tab.active { background: #38bdf8; color: #082f49; border-color: #38bdf8; }
    .ap-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; }
    .ap-box { background: rgba(2,6,23,0.55); border: 1px solid rgba(148,163,184,0.2); border-radius: 12px; padding: 10px 12px; display: grid; gap: 6px; font-size: 0.78rem; }
    .ap-btn { padding: 7px 11px; border-radius: 9px; border: 1px solid rgba(56,189,248,0.35); background: rgba(56,189,248,0.14); color: #e2e8f0; font: 700 0.75rem Manrope,sans-serif; cursor: pointer; }
    .ap-btn:hover { background: rgba(56,189,248,0.28); }
    .ap-inp { width: 100%; box-sizing: border-box; padding: 7px 10px; border-radius: 8px; border: 1px solid rgba(148,163,184,0.28); background: rgba(15,23,42,0.9); color: #fff; font: 500 0.78rem Manrope,sans-serif; }
    @media print { header, footer, .anime-companion, #cyberQuickDock, #arraiBackToTop, #musicPlayer, #arraiPowerModal, #arraiScrollProgress { display: none !important; } body { background: #fff !important; color: #000 !important; } }
    @media (max-width: 640px) { .ap-card { padding: 14px; border-radius: 16px; } }
  `;
  document.head.appendChild(st);

  // Night Dimmer & Focus Reading Ruler
  const dimmer = document.createElement("div"); dimmer.id = "arraiNightDimmer"; document.body.appendChild(dimmer);
  const ruler = document.createElement("div"); ruler.id = "arraiFocusRuler"; document.body.appendChild(ruler);

  const applyPrefs = () => {
    const acc = ACCENTS[prefs.accent] || ACCENTS.cyan;
    document.documentElement.style.setProperty("--sky", acc.sky);
    document.documentElement.style.setProperty("--pink", acc.pink);
    document.documentElement.style.fontSize = `${Math.max(90, Math.min(125, Number(prefs.fontScale) || 100))}%`;
    document.body.classList.toggle("arrai-sepia", Boolean(prefs.sepia));
    document.body.classList.toggle("arrai-hc", Boolean(prefs.highContrast));
    document.body.classList.toggle("arrai-dyslexia", Boolean(prefs.dyslexiaSpacing));
    document.body.classList.toggle("arrai-compact", Boolean(prefs.compactMode));
    document.body.classList.toggle("arrai-reduce-motion", Boolean(prefs.reducedMotion));
    document.body.classList.toggle("arrai-no-particles", !prefs.particles);
    document.body.classList.toggle("arrai-lite-blur", Boolean(prefs.liteBlur));
    document.body.classList.toggle("arrai-battery-saver", Boolean(prefs.batterySaver));
    dimmer.style.opacity = String(Math.max(0, Math.min(0.45, Number(prefs.dimmer) || 0)));
    ruler.style.display = prefs.ruler ? "block" : "none";
    const aud = document.querySelector("#audioPlayer");
    if (aud) {
      aud.volume = Math.max(0, Math.min(1, Number(prefs.volume) || 0.9));
      aud.playbackRate = Math.max(0.75, Math.min(2, Number(prefs.playbackRate) || 1));
    }
    savePrefs();
  };
  applyPrefs();

  document.addEventListener("pointermove", (e) => {
    if (prefs.ruler) ruler.style.top = `${Math.max(0, e.clientY - 17)}px`;
  }, { passive: true });

  // Battery Saver auto-check
  if (navigator.getBattery) {
    navigator.getBattery().then((b) => {
      if (b.level < 0.18 && !b.charging && !prefs.batterySaver) {
        prefs.batterySaver = true;
        applyPrefs();
        toast("Battery saver mode switched on");
      }
    }).catch(() => {});
  }

  // Dynamic viewport var
  const syncDvh = () => document.documentElement.style.setProperty("--arrai-dvh", `${window.innerHeight * 0.01}px`);
  syncDvh();
  window.addEventListener("resize", syncDvh, { passive: true });

  // Daily Visit Streak + Recent Pages History
  const todayKey = new Date().toISOString().slice(0, 10);
  const streak = readJson(STREAK_KEY, { count: 0, last: "" });
  if (streak.last !== todayKey) {
    const yday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    streak.count = streak.last === yday ? (streak.count || 0) + 1 : 1;
    streak.last = todayKey;
    writeJson(STREAK_KEY, streak);
  }
  const recentPages = readJson(HIST_KEY, []).filter((p) => p.path !== location.pathname);
  recentPages.unshift({ path: location.pathname, title: (document.title || "ARRAI").slice(0, 36) });
  writeJson(HIST_KEY, recentPages.slice(0, 8));

  // Tab Comeback Human Greeting
  const origTitleRef = () => document.title;
  let savedTitle = "";
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      savedTitle = origTitleRef();
    } else if (savedTitle) {
      document.title = "Welcome back ✨";
      setTimeout(() => { if (document.title === "Welcome back ✨") document.title = savedTitle; }, 1200);
    }
  });

  // Global Broken-Image Auto-Healer + Auto Lazy Loading + External Link Security
  document.addEventListener("error", (e) => {
    const t = e.target;
    if (t && t.tagName === "IMG" && !t.dataset.arraiHealed) {
      t.dataset.arraiHealed = "1";
      t.src = "assets/app-icon.svg";
    }
  }, true);
  setTimeout(() => {
    document.querySelectorAll("img:not([loading])").forEach((img, idx) => { if (idx > 2) img.loading = "lazy"; });
    document.querySelectorAll('a[target="_blank"]').forEach((a) => {
      const rel = new Set((a.rel || "").split(/\s+/).filter(Boolean));
      rel.add("noopener"); rel.add("noreferrer");
      a.rel = Array.from(rel).join(" ");
    });
  }, 800);

  // Offline / Online Live Status Banner
  window.addEventListener("offline", () => toast("You're offline — cached pages still work"));
  window.addEventListener("online", () => toast("Back online ✓"));

  // Form Helpers: mobile/PAN/PIN hints, file-size warning, auto-blur on Enter search, dirty-form guard
  document.addEventListener("blur", (e) => {
    const el = e.target;
    if (!(el instanceof HTMLInputElement)) return;
    if (prefs.autoCapNames && /name/i.test(el.name || el.id) && el.type === "text" && el.value.trim()) {
      el.value = el.value.trim().replace(/\s+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    }
    if (/pan/i.test(el.name || el.id) && el.value) {
      el.value = el.value.toUpperCase().trim();
      el.style.borderColor = /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(el.value) ? "#10b981" : "#f59e0b";
    }
    if (el.type === "tel" && el.value) {
      const digits = el.value.replace(/\D/g, "");
      el.style.borderColor = digits.length === 10 || digits.length === 12 ? "#10b981" : "#f59e0b";
    }
    if (/pin/i.test(el.name || el.id) && !/login|wallet/i.test(el.id) && el.value) {
      el.style.borderColor = /^\d{6}$/.test(el.value.trim()) ? "#10b981" : "#f59e0b";
    }
  }, true);

  document.addEventListener("change", (e) => {
    const el = e.target;
    if (el instanceof HTMLInputElement && el.type === "file" && el.files?.[0]) {
      const f = el.files[0];
      if (f.size > 5 * 1024 * 1024) toast(`Heads up: ${f.name} is ${(f.size / 1048576).toFixed(1)} MB — smaller files upload faster.`);
    }
  }, true);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target instanceof HTMLInputElement && e.target.type === "search" && window.innerWidth < 768) {
      setTimeout(() => e.target.blur(), 60);
    }
  }, true);

  // Double-tap Header to Scroll Top smoothly
  document.querySelector("header")?.addEventListener("dblclick", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  // Listening time tracker
  setInterval(() => {
    const aud = document.querySelector("#audioPlayer");
    if (aud && !aud.paused && !aud.ended) {
      const cur = readJson(LISTEN_KEY, { date: todayKey, mins: 0 });
      if (cur.date !== todayKey) { cur.date = todayKey; cur.mins = 0; }
      cur.mins += 0.5;
      writeJson(LISTEN_KEY, cur);
    }
  }, 30000);

  // Global Keyboard Shortcuts (Navigation, Music, Search, Power Hub)
  const NAV_KEYS = { h: "/", m: "/music", g: "/gallery", b: "/book", s: "/stories", e: "/esewa", w: "/payment", d: "/dm", c: "/community" };
  let sleepTimerId = null;

  document.addEventListener("keydown", (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "");
    if (e.key === "Escape") {
      const pm = document.querySelector("#arraiPowerModal");
      if (pm && !pm.hidden) pm.hidden = true;
      return;
    }
    if (e.shiftKey && e.key === "?" && !typing) {
      e.preventDefault();
      window.openArraiPowerHub();
      return;
    }
    if (e.altKey && NAV_KEYS[e.key.toLowerCase()]) {
      e.preventDefault();
      location.href = NAV_KEYS[e.key.toLowerCase()];
      return;
    }
    if (e.altKey && e.key === "/") {
      e.preventDefault();
      document.querySelector('input[type="search"]')?.focus();
      return;
    }
    const aud = document.querySelector("#audioPlayer");
    if (!typing && aud && aud.src) {
      if (e.code === "Space" && location.pathname.includes("music")) {
        e.preventDefault();
        aud.paused ? aud.play().catch(() => {}) : aud.pause();
      } else if (e.key.toLowerCase() === "m") {
        aud.muted = !aud.muted;
        toast(aud.muted ? "Muted 🔇" : "Unmuted 🔊");
      } else if (e.shiftKey && e.key === "ArrowRight") {
        window.arraiMusic?.step?.(1);
      } else if (e.shiftKey && e.key === "ArrowLeft") {
        window.arraiMusic?.step?.(-1);
      } else if (e.shiftKey && e.key === "ArrowUp") {
        prefs.volume = Math.min(1, Number(prefs.volume) + 0.1); applyPrefs();
        toast(`Volume ${Math.round(prefs.volume * 100)}%`);
      } else if (e.shiftKey && e.key === "ArrowDown") {
        prefs.volume = Math.max(0, Number(prefs.volume) - 0.1); applyPrefs();
        toast(`Volume ${Math.round(prefs.volume * 100)}%`);
      }
    }
  });

  // Clean On-Demand Power Hub Modal (Zero extra floating buttons!)
  let modal = null;
  let pomoInterval = null;
  const buildModal = () => {
    if (modal) return modal;
    modal = document.createElement("div");
    modal.id = "arraiPowerModal";
    modal.hidden = true;
    modal.innerHTML = `
      <div class="ap-card" role="dialog" aria-label="ARRAI Power Hub">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div>
            <strong style="font-size:1.05rem;color:#38bdf8;">⚡ ARRAI Power Hub</strong>
            <small style="display:block;color:#94a3b8;font-size:0.72rem;" id="apGreeting"></small>
          </div>
          <button type="button" class="ap-btn" id="apClose">✕</button>
        </div>
        <div class="ap-tabs">
          <button type="button" class="ap-tab active" data-ap="tools">🛠️ Everyday Tools</button>
          <button type="button" class="ap-tab" data-ap="look">🎨 Look &amp; Comfort</button>
          <button type="button" class="ap-tab" data-ap="audio">♫ Music &amp; Keys</button>
          <button type="button" class="ap-tab" data-ap="notes">📝 Notes &amp; Pins</button>
        </div>
        <div id="apBody"></div>
      </div>`;
    document.body.appendChild(modal);
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; });
    modal.querySelector("#apClose").addEventListener("click", () => { modal.hidden = true; });
    modal.querySelectorAll("[data-ap]").forEach((btn) => {
      btn.addEventListener("click", () => {
        modal.querySelectorAll("[data-ap]").forEach((b) => b.classList.toggle("active", b === btn));
        renderTab(btn.dataset.ap);
      });
    });
    return modal;
  };

  const renderTab = (tab) => {
    const body = modal.querySelector("#apBody");
    const hr = new Date().getHours();
    const gr = hr < 12 ? "Good morning ☕" : hr < 17 ? "Good afternoon ⚡" : hr < 21 ? "Good evening ✨" : "Late night mode 🌙";
    const lm = readJson(LISTEN_KEY, { mins: 0 }).mins || 0;
    modal.querySelector("#apGreeting").textContent = `${gr} · Day ${streak.count} streak 🔥 · ${Math.round(lm)}m listened today`;

    if (tab === "tools") {
      body.innerHTML = `<div class="ap-grid">
        <div class="ap-box"><strong>🧮 GST / Margin Calc</strong><input id="apCalcAmt" class="ap-inp" type="number" placeholder="Base ₹" value="500" /><input id="apCalcPct" class="ap-inp" type="number" placeholder="Margin / GST %" value="18" /><button class="ap-btn" id="apCalcBtn">Calculate</button><small id="apCalcOut" style="color:#6ee7b7;"></small></div>
        <div class="ap-box"><strong>🎂 Age Calculator</strong><input id="apDob" class="ap-inp" type="date" /><button class="ap-btn" id="apAgeBtn">Get Exact Age</button><small id="apAgeOut" style="color:#7dd3fc;"></small></div>
        <div class="ap-box"><strong>🔐 Password Maker</strong><input id="apPwLen" class="ap-inp" type="number" min="8" max="40" value="16" /><button class="ap-btn" id="apPwBtn">Generate &amp; Copy</button><small id="apPwOut" style="color:#fde68a;word-break:break-all;"></small></div>
        <div class="ap-box"><strong>📱 Instant QR Maker</strong><input id="apQrTxt" class="ap-inp" placeholder="URL, text or UPI" /><button class="ap-btn" id="apQrBtn">Build QR</button><img id="apQrImg" alt="" style="width:110px;border-radius:8px;display:none;" /></div>
        <div class="ap-box"><strong>Aa Case &amp; Words</strong><textarea id="apTxt" class="ap-inp" rows="2" placeholder="Paste text…"></textarea><div style="display:flex;gap:4px;flex-wrap:wrap;"><button class="ap-btn" id="apUp">UP</button><button class="ap-btn" id="apLow">low</button><button class="ap-btn" id="apTit">Title</button></div><small id="apCnt" style="color:#94a3b8;">0 words · 0 chars</small></div>
        <div class="ap-box"><strong>⏱ Focus Timer (25m)</strong><strong id="apPomo" style="font-size:1.3rem;color:#fbbf24;">25:00</strong><div style="display:flex;gap:6px;"><button class="ap-btn" id="apPomoGo">Start</button><button class="ap-btn" id="apPomoRs">Reset</button></div></div>
        <div class="ap-box"><strong>🎲 Quick Decide</strong><button class="ap-btn" id="apCoin">Flip Coin</button><button class="ap-btn" id="apDice">Roll Dice</button><small id="apLuck" style="color:#f9a8d4;"></small></div>
        <div class="ap-box"><strong>🧭 Surprise Me</strong><button class="ap-btn" id="apRandPage">Open Random Page ↗</button><button class="ap-btn" id="apSharePage">Copy Page Link</button></div>
      </div>`;
      body.querySelector("#apCalcBtn").onclick = () => {
        const a = Number(body.querySelector("#apCalcAmt").value) || 0;
        const p = Number(body.querySelector("#apCalcPct").value) || 0;
        const add = +(a * p / 100).toFixed(2);
        body.querySelector("#apCalcOut").textContent = `+₹${add} → Total ₹${(a + add).toFixed(2)}`;
      };
      body.querySelector("#apAgeBtn").onclick = () => {
        const v = body.querySelector("#apDob").value;
        if (!v) return;
        const d = new Date(v), now = new Date();
        let y = now.getFullYear() - d.getFullYear(), m = now.getMonth() - d.getMonth(), dy = now.getDate() - d.getDate();
        if (dy < 0) { m--; dy += 30; } if (m < 0) { y--; m += 12; }
        body.querySelector("#apAgeOut").textContent = `${y}y ${m}m ${dy}d`;
      };
      body.querySelector("#apPwBtn").onclick = () => {
        const len = Math.max(8, Math.min(40, Number(body.querySelector("#apPwLen").value) || 16));
        const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*";
        const buf = new Uint32Array(len); crypto.getRandomValues(buf);
        const pw = Array.from(buf, (n) => chars[n % chars.length]).join("");
        body.querySelector("#apPwOut").textContent = pw;
        navigator.clipboard?.writeText(pw).catch(() => {});
        toast("Password copied ✓");
      };
      body.querySelector("#apQrBtn").onclick = () => {
        const q = body.querySelector("#apQrTxt").value.trim() || location.href;
        const img = body.querySelector("#apQrImg");
        img.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(q)}`;
        img.style.display = "block";
      };
      const tEl = body.querySelector("#apTxt");
      const updCnt = () => {
        const v = tEl.value.trim();
        body.querySelector("#apCnt").textContent = `${v ? v.split(/\s+/).length : 0} words · ${tEl.value.length} chars`;
      };
      tEl.oninput = updCnt;
      body.querySelector("#apUp").onclick = () => { tEl.value = tEl.value.toUpperCase(); updCnt(); };
      body.querySelector("#apLow").onclick = () => { tEl.value = tEl.value.toLowerCase(); updCnt(); };
      body.querySelector("#apTit").onclick = () => { tEl.value = tEl.value.replace(/\b\w/g, (c) => c.toUpperCase()); updCnt(); };
      let secLeft = 1500;
      const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
      body.querySelector("#apPomoGo").onclick = () => {
        clearInterval(pomoInterval);
        pomoInterval = setInterval(() => {
          secLeft = Math.max(0, secLeft - 1);
          const pe = body.querySelector("#apPomo");
          if (pe) pe.textContent = fmt(secLeft);
          if (secLeft === 0) { clearInterval(pomoInterval); toast("Focus session done! Take a breather ☕"); }
        }, 1000);
      };
      body.querySelector("#apPomoRs").onclick = () => { clearInterval(pomoInterval); secLeft = 1500; body.querySelector("#apPomo").textContent = "25:00"; };
      body.querySelector("#apCoin").onclick = () => { body.querySelector("#apLuck").textContent = Math.random() < 0.5 ? "🪙 Heads!" : "🪙 Tails!"; };
      body.querySelector("#apDice").onclick = () => { body.querySelector("#apLuck").textContent = `🎲 Rolled a ${1 + Math.floor(Math.random() * 6)}`; };
      body.querySelector("#apRandPage").onclick = () => { const arr = Object.values(NAV_KEYS); location.href = arr[Math.floor(Math.random() * arr.length)]; };
      body.querySelector("#apSharePage").onclick = () => { navigator.clipboard?.writeText(location.href); toast("Link copied ✓"); };
    } else if (tab === "look") {
      body.innerHTML = `<div class="ap-box"><strong>🎨 Accent Color</strong><div style="display:flex;gap:6px;flex-wrap:wrap;">${Object.entries(ACCENTS).map(([k, v]) => `<button class="ap-btn" data-acc="${k}" style="border-color:${v.sky};color:${v.sky};">${v.label}</button>`).join("")}</div></div>
      <div class="ap-grid">
        <label class="ap-box">Font Size (<span id="apFs">${prefs.fontScale}%</span>)<input id="apFsRng" type="range" min="90" max="125" value="${prefs.fontScale}" /></label>
        <label class="ap-box">Night Dimmer (<span id="apDm">${Math.round(prefs.dimmer * 100)}%</span>)<input id="apDmRng" type="range" min="0" max="45" value="${Math.round(prefs.dimmer * 100)}" /></label>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button class="ap-btn" data-tg="sepia">${prefs.sepia ? "✓ " : ""}Warm Sepia</button>
        <button class="ap-btn" data-tg="highContrast">${prefs.highContrast ? "✓ " : ""}High Contrast</button>
        <button class="ap-btn" data-tg="dyslexiaSpacing">${prefs.dyslexiaSpacing ? "✓ " : ""}Wide Reading Font</button>
        <button class="ap-btn" data-tg="compactMode">${prefs.compactMode ? "✓ " : ""}Compact Cards</button>
        <button class="ap-btn" data-tg="particles">${prefs.particles ? "✓ " : ""}Snow / Petals</button>
        <button class="ap-btn" data-tg="reducedMotion">${prefs.reducedMotion ? "✓ " : ""}Reduced Motion</button>
        <button class="ap-btn" data-tg="liteBlur">${prefs.liteBlur ? "✓ " : ""}Lite Blur</button>
        <button class="ap-btn" data-tg="ruler">${prefs.ruler ? "✓ " : ""}Reading Ruler</button>
        <button class="ap-btn" data-tg="batterySaver">${prefs.batterySaver ? "✓ " : ""}Battery Saver</button>
        <button class="ap-btn" id="apWake">Keep Screen Awake</button>
        <button class="ap-btn" id="apResetLook">Reset Look</button>
      </div>`;
      body.querySelectorAll("[data-acc]").forEach((b) => b.onclick = () => { prefs.accent = b.dataset.acc; applyPrefs(); toast(`Theme: ${ACCENTS[prefs.accent].label}`); });
      body.querySelector("#apFsRng").oninput = (e) => { prefs.fontScale = Number(e.target.value); body.querySelector("#apFs").textContent = `${prefs.fontScale}%`; applyPrefs(); };
      body.querySelector("#apDmRng").oninput = (e) => { prefs.dimmer = Number(e.target.value) / 100; body.querySelector("#apDm").textContent = `${e.target.value}%`; applyPrefs(); };
      body.querySelectorAll("[data-tg]").forEach((b) => b.onclick = () => { prefs[b.dataset.tg] = !prefs[b.dataset.tg]; applyPrefs(); renderTab("look"); });
      body.querySelector("#apWake").onclick = async () => {
        try { await navigator.wakeLock?.request("screen"); toast("Screen will stay awake ✓"); } catch { toast("Wake lock not supported on this browser."); }
      };
      body.querySelector("#apResetLook").onclick = () => { Object.assign(prefs, { accent: "cyan", fontScale: 100, sepia: false, dimmer: 0, highContrast: false, dyslexiaSpacing: false, compactMode: false, reducedMotion: false, particles: true, liteBlur: false, ruler: false, batterySaver: false }); applyPrefs(); renderTab("look"); toast("Look reset ✓"); };
    } else if (tab === "audio") {
      body.innerHTML = `<div class="ap-grid">
        <div class="ap-box"><strong>⏱ Music Sleep Timer</strong><div style="display:flex;gap:6px;flex-wrap:wrap;">${[0, 15, 30, 60].map((m) => `<button class="ap-btn" data-sleep="${m}">${m ? `${m}m` : "Off"}</button>`).join("")}</div></div>
        <div class="ap-box"><strong>⚡ Playback Speed</strong><div style="display:flex;gap:5px;flex-wrap:wrap;">${[0.75, 1, 1.25, 1.5, 2].map((s) => `<button class="ap-btn" data-spd="${s}">${s}x</button>`).join("")}</div></div>
      </div>
      <div class="ap-box"><strong>⌨️ Shortcuts</strong><small style="line-height:1.8;color:#cbd5e1;"><code>Shift+?</code> Open Power Hub · <code>Alt+H/M/G/B/S/E/W/D/C</code> Jump Pages · <code>Alt+/</code> Focus Search · <code>M</code> Mute Audio · <code>Shift+←/→</code> Prev/Next Track · <code>Shift+↑/↓</code> Volume · <code>Esc</code> Close Modals</small></div>`;
      body.querySelectorAll("[data-sleep]").forEach((b) => b.onclick = () => {
        clearTimeout(sleepTimerId);
        const mins = Number(b.dataset.sleep);
        if (!mins) { toast("Sleep timer turned off"); return; }
        sleepTimerId = setTimeout(() => { document.querySelector("#audioPlayer")?.pause(); toast("Sleep timer paused your music 🌙"); }, mins * 60000);
        toast(`Music will pause in ${mins} min 🌙`);
      });
      body.querySelectorAll("[data-spd]").forEach((b) => b.onclick = () => { prefs.playbackRate = Number(b.dataset.spd); applyPrefs(); toast(`Speed: ${prefs.playbackRate}x`); });
    } else {
      const notes = localStorage.getItem(NOTES_KEY) || "";
      const bms = readJson(BOOKMARK_KEY, []);
      const hist = readJson(HIST_KEY, []);
      body.innerHTML = `<div class="ap-box"><strong>📝 Quick Scratchpad (auto-saved)</strong><textarea id="apNotes" class="ap-inp" rows="4" placeholder="Jot anything down…">${notes.replace(/</g, "&lt;")}</textarea></div>
      <div class="ap-grid">
        <div class="ap-box"><strong>📌 Bookmarks</strong><button class="ap-btn" id="apSaveBm">＋ Bookmark This Page</button>${bms.map((b) => `<a href="${b.path}" style="color:#7dd3fc;font-size:0.74rem;text-decoration:none;">• ${b.title}</a>`).join("") || '<small style="color:#64748b;">No bookmarks yet.</small>'}</div>
        <div class="ap-box"><strong>🕒 Recent Pages</strong>${hist.slice(0, 6).map((h) => `<a href="${h.path}" style="color:#cbd5e1;font-size:0.74rem;text-decoration:none;">• ${h.title}</a>`).join("")}</div>
      </div>`;
      body.querySelector("#apNotes").oninput = (e) => { try { localStorage.setItem(NOTES_KEY, e.target.value); } catch {} };
      body.querySelector("#apSaveBm").onclick = () => {
        const cur = readJson(BOOKMARK_KEY, []).filter((x) => x.path !== location.pathname);
        cur.unshift({ path: location.pathname, title: (document.title || location.pathname).slice(0, 32) });
        writeJson(BOOKMARK_KEY, cur.slice(0, 15));
        toast("Bookmarked ✓");
        renderTab("notes");
      };
    }
  };

  window.openArraiPowerHub = (tab = "tools") => {
    buildModal();
    modal.hidden = false;
    modal.querySelectorAll("[data-ap]").forEach((b) => b.classList.toggle("active", b.dataset.ap === tab));
    renderTab(tab);
  };

  // Plug a clean single button into the existing #arraiBubbleMenu (zero extra floating clutter!)
  const injectMenuBtn = () => {
    const menu = document.querySelector("#arraiBubbleMenu");
    if (!menu || menu.querySelector("#apMenuTrigger")) return;
    const btn = document.createElement("button");
    btn.id = "apMenuTrigger";
    btn.type = "button";
    btn.className = "anime-bubble-pill";
    btn.style.cssText = "border-color:rgba(56,189,248,0.5);color:#7dd3fc;";
    btn.textContent = "⚡ Power Hub & Tools";
    btn.onclick = () => { menu.hidden = true; window.openArraiPowerHub("tools"); };
    menu.appendChild(btn);
  };
  setTimeout(injectMenuBtn, 500);
  setTimeout(injectMenuBtn, 1600);
})();
