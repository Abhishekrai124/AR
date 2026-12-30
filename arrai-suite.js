// ARRAI Power Suite — Site-Wide Command Palette, Accessibility Studio, Utilities, Smart Page Enhancements & Page-Specific Boosts
(() => {
  if (window.__arraiSuiteLoaded) return;
  window.__arraiSuiteLoaded = true;

  const PREF_KEY = "arrai_suite_prefs_v1";
  const NOTES_KEY = "arrai_suite_notes_v1";
  const HIST_KEY = "arrai_suite_history_v1";
  const FAV_KEY = "arrai_saved_walls_v1";

  const loadJson = (k, fallback) => {
    try { return JSON.parse(localStorage.getItem(k) || "null") ?? fallback; } catch { return fallback; }
  };
  const saveJson = (k, v) => {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
  };

  const prefs = {
    accent: "aurora",
    fontScale: 100,
    highContrast: false,
    reduceMotion: false,
    dyslexiaSpacing: false,
    readingRuler: false,
    dnd: false,
    sounds: true,
    ...loadJson(PREF_KEY, {}),
  };

  if (!window.__arraiSuiteExtraLoaded && !document.querySelector('script[src*="arrai-suite-extra.js"]')) {
    const sx = document.createElement("script");
    sx.src = "/arrai-suite-extra.js";
    sx.defer = true;
    document.head.append(sx);
  }

  const DEFAULT_ACCENTS = {
    aurora: { sky: "#38bdf8", pink: "#f472b6", label: "🌌 Aurora" },
    cyber: { sky: "#22d3ee", pink: "#a855f7", label: "⚡ Cyber Neon" },
  };
  const getAccents = () => window.ARRAI_EXTRA_THEMES || DEFAULT_ACCENTS;

  // Apply Visual & Accessibility Preferences
  const applyPrefs = () => {
    const root = document.documentElement;
    const accMap = getAccents();
    const acc = accMap[prefs.accent] || accMap.aurora;
    root.style.setProperty("--sky", acc.sky);
    root.style.setProperty("--pink", acc.pink);
    root.style.fontSize = `${prefs.fontScale}%`;
    root.classList.toggle("arrai-high-contrast", Boolean(prefs.highContrast));
    root.classList.toggle("arrai-reduce-motion", Boolean(prefs.reduceMotion));
    root.classList.toggle("arrai-dyslexia", Boolean(prefs.dyslexiaSpacing));
    window.arraiDndEnabled = Boolean(prefs.dnd);
    window.arraiSoundsEnabled = Boolean(prefs.sounds);
    saveJson(PREF_KEY, prefs);
  };

  // Inject Suite Styles once
  const style = document.createElement("style");
  style.textContent = `
    .arrai-high-contrast body { filter: contrast(1.12); }
    .arrai-reduce-motion *, .arrai-reduce-motion *::before, .arrai-reduce-motion *::after { animation-duration: 0.001ms !important; transition-duration: 0.001ms !important; }
    .arrai-dyslexia body { letter-spacing: 0.03em; word-spacing: 0.08em; line-height: 1.75; }
    #arraiReadingRuler { position: fixed; left: 0; right: 0; height: 34px; pointer-events: none; z-index: 99990; background: rgba(56,189,248,0.09); border-top: 1px solid rgba(56,189,248,0.35); border-bottom: 1px solid rgba(56,189,248,0.35); display: none; }
    .arrai-suite-modal { position: fixed; inset: 0; z-index: 10070; background: rgba(4,9,20,0.82); backdrop-filter: blur(10px); display: grid; place-items: center; padding: 16px; }
    .arrai-suite-card { width: min(680px, 95vw); max-height: 86vh; overflow: auto; border-radius: 22px; background: #0b1426; border: 1px solid rgba(56,189,248,0.35); padding: 20px; color: #f8fafc; box-shadow: 0 24px 70px rgba(0,0,0,0.65); }
    .arrai-suite-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
    .arrai-suite-tab { padding: 7px 12px; border-radius: 999px; border: 1px solid rgba(148,163,184,0.28); background: rgba(15,23,42,0.8); color: #cbd5e1; font-size: 0.78rem; cursor: pointer; }
    .arrai-suite-tab.active { border-color: var(--sky, #38bdf8); background: rgba(56,189,248,0.18); color: #fff; font-weight: 700; }
    .arrai-cmd-item { width: 100%; display: flex; justify-content: space-between; align-items: center; padding: 9px 12px; border-radius: 10px; border: 1px solid transparent; background: rgba(15,23,42,0.65); color: #f8fafc; cursor: pointer; text-align: left; font-size: 0.84rem; }
    .arrai-cmd-item:hover { border-color: rgba(56,189,248,0.45); background: rgba(56,189,248,0.12); }
    code { cursor: pointer; }
    *:focus-visible { outline: 2px solid var(--sky, #38bdf8); outline-offset: 2px; }
  `;
  document.head.append(style);
  applyPrefs();

  // Reading Ruler
  const ruler = document.createElement("div");
  ruler.id = "arraiReadingRuler";
  document.body.append(ruler);
  const syncRuler = () => { ruler.style.display = prefs.readingRuler ? "block" : "none"; };
  syncRuler();
  window.addEventListener("pointermove", (e) => {
    if (prefs.readingRuler) ruler.style.top = `${Math.max(0, e.clientY - 17)}px`;
  }, { passive: true });

  // Track Recent Visited Pages History
  const hist = loadJson(HIST_KEY, []);
  const entry = { path: location.pathname || "/", title: document.title.replace(/\s*[—|·].*$/, ""), at: new Date().toISOString() };
  const nextHist = [entry, ...hist.filter((h) => h.path !== entry.path)].slice(0, 15);
  saveJson(HIST_KEY, nextHist);

  // Enforce safe external links + lazy images + double-click <code> to copy
  document.querySelectorAll('a[target="_blank"]').forEach((a) => {
    a.setAttribute("rel", "noopener noreferrer");
  });
  document.querySelectorAll("img:not([loading])").forEach((img) => {
    img.setAttribute("loading", "lazy");
  });
  document.addEventListener("dblclick", (e) => {
    const codeEl = e.target.closest?.("code");
    if (codeEl && codeEl.textContent.trim()) {
      window.arraiCopy?.(codeEl.textContent.trim(), "Copied code");
    }
  });

  // Reading Time Estimator on long content pages
  const mainArticle = document.querySelector("article.content, main.story-wrap, .about-wrap");
  if (mainArticle && !document.querySelector("#arraiReadTimeBadge")) {
    const words = (mainArticle.textContent || "").trim().split(/\s+/).filter(Boolean).length;
    if (words > 120) {
      const mins = Math.max(1, Math.round(words / 200));
      const badge = document.createElement("span");
      badge.id = "arraiReadTimeBadge";
      badge.style.cssText = "display:inline-block;margin:6px 0 12px;padding:4px 10px;border-radius:999px;font-size:0.74rem;background:rgba(56,189,248,0.14);border:1px solid rgba(56,189,248,0.3);color:var(--sky,#38bdf8);";
      badge.textContent = `📖 ~${mins} min read · ${words} words`;
      mainArticle.prepend(badge);
    }
  }

  // Universal Command & Utilities Studio Modal (Alt+K / Alt+T)
  const ROUTES = [
    { label: "🏠 Home", url: "/" },
    { label: "💳 Wallet & Payments", url: "/payment" },
    { label: "✨ Dreamy Messages (DM)", url: "/dm" },
    { label: "👤 My Profile", url: "/profile" },
    { label: "🎴 Pinboard & Wallpapers", url: "/gallery" },
    { label: "💬 Community", url: "/community" },
    { label: "♟ ARRAI Chess", url: "/chess" },
    { label: "🏛 E-Sewa Portal", url: "/esewa" },
    { label: "📖 Stories & Lore", url: "/stories" },
    { label: "📚 Book Reader", url: "/book" },
    { label: "🎵 Music", url: "/music" },
    { label: "🔍 Detective Agency", url: "/detective" },
    { label: "💼 Projects & Work", url: "/projects" },
    { label: "ℹ About & Policies", url: "/about" },
    { label: "📞 Contact", url: "/contact" },
    { label: "🔒 Privacy & Terms", url: "/privacy" },
  ];

  const openPowerSuite = (initialTab = "commands") => {
    document.querySelector("#arraiPowerSuiteModal")?.remove();
    const modal = document.createElement("div");
    modal.id = "arraiPowerSuiteModal";
    modal.className = "arrai-suite-modal";
    modal.innerHTML = `
      <div class="arrai-suite-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <div><p class="eyebrow" style="margin:0;">✦ ARRAI Power Suite</p><h3 style="margin:2px 0 0;">Quick Tools, Studio &amp; Navigation</h3></div>
          <button type="button" id="closeSuiteModal" class="text-button">✕ Close</button>
        </div>
        <div class="arrai-suite-tabs">
          <button type="button" class="arrai-suite-tab" data-stab="commands">⚡ Commands</button>
          <button type="button" class="arrai-suite-tab" data-stab="appearance">🎨 Appearance &amp; A11y</button>
          <button type="button" class="arrai-suite-tab" data-stab="tools">🧮 Tools &amp; Notes</button>
          <button type="button" class="arrai-suite-tab" data-stab="mega">🚀 Mega Lab</button>
          <button type="button" class="arrai-suite-tab" data-stab="pro">🔥 Pro Studio</button>
          <button type="button" class="arrai-suite-tab" data-stab="history">🕒 History &amp; System</button>
        </div>
        <div id="suiteTabBody"></div>
      </div>
    `;
    document.body.append(modal);
    modal.querySelector("#closeSuiteModal")?.addEventListener("click", () => modal.remove());
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.remove(); });

    const body = modal.querySelector("#suiteTabBody");
    const renderTab = (tab) => {
      modal.querySelectorAll(".arrai-suite-tab").forEach((b) => b.classList.toggle("active", b.dataset.stab === tab));
      if (tab === "commands") {
        body.innerHTML = `
          <input id="suiteCmdFilter" type="search" placeholder="Type a page or action…" style="width:100%;padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:#0f172a;color:#fff;margin-bottom:10px;" />
          <div id="suiteCmdList" style="display:grid;gap:6px;"></div>
        `;
        const listEl = body.querySelector("#suiteCmdList");
        const actions = [
          ...ROUTES.map((r) => ({ label: `Go to ${r.label}`, hint: r.url, run: () => { location.href = r.url; } })),
          { label: "🔗 Copy Current Page Link", hint: "Clipboard", run: () => window.arraiCopy?.(location.href, "Page URL copied") },
          { label: "📤 Share Current Page", hint: "Share API", run: () => navigator.share ? navigator.share({ title: document.title, url: location.href }).catch(() => {}) : window.arraiCopy?.(location.href, "Link copied") },
          { label: "🖨️ Print Current Page", hint: "Print", run: () => window.print() },
          { label: "⬆️ Scroll to Top", hint: "Top", run: () => { modal.remove(); window.scrollTo({ top: 0, behavior: "smooth" }); } },
          { label: "⬇️ Scroll to Bottom", hint: "Bottom", run: () => { modal.remove(); window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }); } },
          { label: "🔕 Toggle Do Not Disturb", hint: prefs.dnd ? "ON" : "OFF", run: () => { prefs.dnd = !prefs.dnd; applyPrefs(); renderTab("commands"); } },
          { label: "🐛 Report a Glitch / Feedback", hint: "Send to Owner", run: async () => {
            const msg = window.prompt("Describe the glitch or feedback:");
            if (!msg || !msg.trim()) return;
            if (window.arraiSupabase && window.arraiMasterProfile?.id) {
              const { data: ow } = await window.arraiSupabase.from("profiles").select("id").eq("community_role", "owner").limit(1).maybeSingle();
              if (ow?.id) {
                await window.arraiSupabase.from("direct_messages").insert({
                  sender_id: window.arraiMasterProfile.id,
                  recipient_id: ow.id,
                  body: `[BUG REPORT · ${location.pathname}]\n${msg.trim()}`,
                });
              }
            }
            window.cuteNotice?.("Report sent to ARRAI Owner! 🐛✓");
          } },
        ];
        const draw = (q = "") => {
          listEl.replaceChildren();
          actions.filter((a) => a.label.toLowerCase().includes(q.toLowerCase())).forEach((a) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "arrai-cmd-item";
            btn.innerHTML = `<span>${a.label}</span><small style="color:var(--sky);">${a.hint}</small>`;
            btn.addEventListener("click", a.run);
            listEl.append(btn);
          });
        };
        draw();
        body.querySelector("#suiteCmdFilter")?.addEventListener("input", (e) => draw(e.target.value));
        body.querySelector("#suiteCmdFilter")?.focus();
      } else if (tab === "appearance") {
        body.innerHTML = `
          <p class="eyebrow">Accent Theme</p>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
            ${Object.entries(getAccents()).map(([k, v]) => `<button type="button" class="button ${prefs.accent === k ? "primary" : ""}" data-set-accent="${k}" style="padding:7px 12px;font-size:0.8rem;">${v.label}</button>`).join("")}
          </div>
          <p class="eyebrow">Text Size (${prefs.fontScale}%)</p>
          <div style="display:flex;gap:8px;margin-bottom:14px;">
            ${[90, 100, 110, 120].map((s) => `<button type="button" class="button ${prefs.fontScale === s ? "primary" : ""}" data-set-scale="${s}" style="padding:6px 12px;">${s}%</button>`).join("")}
          </div>
          <div style="display:grid;gap:8px;">
            <label style="display:flex;align-items:center;gap:8px;"><input type="checkbox" id="stHighContrast" ${prefs.highContrast ? "checked" : ""} /> High Contrast Mode</label>
            <label style="display:flex;align-items:center;gap:8px;"><input type="checkbox" id="stReduceMotion" ${prefs.reduceMotion ? "checked" : ""} /> Reduce Animations</label>
            <label style="display:flex;align-items:center;gap:8px;"><input type="checkbox" id="stDyslexia" ${prefs.dyslexiaSpacing ? "checked" : ""} /> Wide Reading Spacing</label>
            <label style="display:flex;align-items:center;gap:8px;"><input type="checkbox" id="stRuler" ${prefs.readingRuler ? "checked" : ""} /> Reading Guide Ruler (follows cursor)</label>
            <label style="display:flex;align-items:center;gap:8px;"><input type="checkbox" id="stDnd" ${prefs.dnd ? "checked" : ""} /> Do Not Disturb (Mute Live Popups)</label>
          </div>
        `;
        body.querySelectorAll("[data-set-accent]").forEach((b) => b.addEventListener("click", () => { prefs.accent = b.dataset.setAccent; applyPrefs(); renderTab("appearance"); }));
        body.querySelectorAll("[data-set-scale]").forEach((b) => b.addEventListener("click", () => { prefs.fontScale = Number(b.dataset.setScale); applyPrefs(); renderTab("appearance"); }));
        body.querySelector("#stHighContrast")?.addEventListener("change", (e) => { prefs.highContrast = e.target.checked; applyPrefs(); });
        body.querySelector("#stReduceMotion")?.addEventListener("change", (e) => { prefs.reduceMotion = e.target.checked; applyPrefs(); });
        body.querySelector("#stDyslexia")?.addEventListener("change", (e) => { prefs.dyslexiaSpacing = e.target.checked; applyPrefs(); });
        body.querySelector("#stRuler")?.addEventListener("change", (e) => { prefs.readingRuler = e.target.checked; applyPrefs(); syncRuler(); });
        body.querySelector("#stDnd")?.addEventListener("change", (e) => { prefs.dnd = e.target.checked; applyPrefs(); });
      } else if (tab === "tools") {
        const savedNote = localStorage.getItem(NOTES_KEY) || "";
        body.innerHTML = `
          <div style="display:grid;gap:14px;">
            <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.6);">
              <p class="eyebrow">Quick Scratchpad (Auto-Saved)</p>
              <textarea id="suiteNotes" rows="3" placeholder="Jot down UPI IDs, links, or reminders…" style="width:100%;padding:8px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);">${savedNote.replace(/</g, "&lt;")}</textarea>
            </div>
            <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.6);">
              <p class="eyebrow">5% Fee &amp; Split Calculator</p>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                <input id="suiteCalcAmt" type="number" min="1" value="500" style="width:120px;padding:7px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
                <span id="suiteCalcOut" style="font-size:0.84rem;color:#86efac;">Credit: ₹500 + 5% Fee (₹25) = ₹525</span>
              </div>
            </div>
            <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.6);">
              <p class="eyebrow">Instant QR Generator</p>
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                <input id="suiteQrText" type="text" value="${location.href}" style="flex:1;min-width:180px;padding:7px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
                <button type="button" id="suiteQrGen" class="button primary" style="padding:7px 12px;">Generate</button>
              </div>
              <img id="suiteQrImg" src="https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(location.href)}" alt="QR" style="width:120px;height:120px;border-radius:10px;background:#fff;padding:6px;margin-top:10px;display:block;" />
            </div>
          </div>
        `;
        body.querySelector("#suiteNotes")?.addEventListener("input", (e) => { try { localStorage.setItem(NOTES_KEY, e.target.value); } catch {} });
        body.querySelector("#suiteCalcAmt")?.addEventListener("input", (e) => {
          const v = Number(e.target.value || 0);
          const fee = Math.round(v * 0.05 * 100) / 100;
          body.querySelector("#suiteCalcOut").textContent = `Credit: ₹${v} + 5% Fee (₹${fee}) = ₹${(v + fee).toFixed(2)}`;
        });
        body.querySelector("#suiteQrGen")?.addEventListener("click", () => {
          const txt = body.querySelector("#suiteQrText")?.value.trim() || location.href;
          body.querySelector("#suiteQrImg").src = `https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(txt)}`;
        });
      } else if (tab === "mega") {
        if (window.renderArraiMegaTools) window.renderArraiMegaTools(body);
        else body.innerHTML = '<p style="color:var(--sky);">Loading Mega Lab tools…</p>';
      } else if (tab === "pro") {
        if (window.renderArraiProStudio) window.renderArraiProStudio(body);
        else body.innerHTML = '<p style="color:var(--sky);">Loading Pro Studio…</p>';
      } else {
        const items = loadJson(HIST_KEY, []);
        const conn = navigator.connection?.effectiveType || "online";
        body.innerHTML = `
          <p class="eyebrow">Live Diagnostics</p>
          <p style="font-size:0.82rem;color:#cbd5e1;margin:4px 0 12px;">Network: <strong>${conn}</strong> · Online: <strong>${navigator.onLine ? "Yes" : "No"}</strong> · Native App: <strong>${window.ArraiNative?.isNativeApp?.() ? "Yes" : "Browser"}</strong></p>
          <p class="eyebrow">Recently Visited Pages</p>
          <div style="display:grid;gap:6px;">
            ${items.map((h) => `<a href="${h.path}" class="arrai-cmd-item" style="text-decoration:none;"><span>${h.title || h.path}</span><small style="color:var(--sky);">${window.arraiFormatTimeAgo?.(h.at) || ""}</small></a>`).join("")}
          </div>
        `;
      }
    };

    modal.querySelectorAll(".arrai-suite-tab").forEach((b) => b.addEventListener("click", () => renderTab(b.dataset.stab)));
    renderTab(initialTab);
  };
  window.arraiOpenPowerSuite = openPowerSuite;

  // Inject "✦ Power Suite" button into Bubble Menu Settings if present
  setTimeout(() => {
    const settingsRow = document.querySelector("#arraiBubbleMenu .anime-bubble-settings");
    if (settingsRow && !settingsRow.querySelector("#bubbleSuiteBtn")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "bubbleSuiteBtn";
      btn.className = "anime-bubble-setting-btn";
      btn.textContent = "⚡ Power Suite";
      btn.addEventListener("click", () => openPowerSuite("commands"));
      settingsRow.prepend(btn);
    }
  }, 400);

  // Keyboard shortcuts: Alt+K (Power Suite), Alt+T (Tools), g+h/w/d/p/g (Quick Go)
  let gPressedAt = 0;
  document.addEventListener("keydown", (e) => {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.altKey && e.key.toLowerCase() === "k") { e.preventDefault(); openPowerSuite("commands"); return; }
    if (e.altKey && e.key.toLowerCase() === "t") { e.preventDefault(); openPowerSuite("tools"); return; }
    if (e.key.toLowerCase() === "g") { gPressedAt = Date.now(); return; }
    if (Date.now() - gPressedAt < 900) {
      const map = { h: "/", w: "/payment", d: "/dm", p: "/profile", g: "/gallery", c: "/chess", a: "/about" };
      const dest = map[e.key.toLowerCase()];
      if (dest) { gPressedAt = 0; location.href = dest; }
    }
  });

  // Gallery / Pinboard Smart Boosts (Save/Favorite Wallpapers + Filter Bar)
  if (location.pathname.includes("gallery")) {
    const saved = new Set(loadJson(FAV_KEY, []));
    document.querySelectorAll(".pin-card, .gallery-card, [data-pin-id]").forEach((card) => {
      const img = card.querySelector("img");
      const src = img?.getAttribute("src") || "";
      if (!src || card.querySelector(".arrai-fav-pin-btn")) return;
      const favBtn = document.createElement("button");
      favBtn.type = "button";
      favBtn.className = "arrai-fav-pin-btn";
      favBtn.textContent = saved.has(src) ? "❤️" : "🤍";
      favBtn.title = "Save to Favorites";
      favBtn.style.cssText = "position:absolute;top:10px;right:10px;z-index:4;border:0;border-radius:999px;width:32px;height:32px;background:rgba(15,23,42,0.75);cursor:pointer;font-size:0.95rem;";
      if (getComputedStyle(card).position === "static") card.style.position = "relative";
      favBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (saved.has(src)) saved.delete(src);
        else saved.add(src);
        favBtn.textContent = saved.has(src) ? "❤️" : "🤍";
        saveJson(FAV_KEY, [...saved]);
      });
      card.append(favBtn);
    });
  }

  // Profile Bio Auto-Linkify (URLs & @mentions)
  document.querySelectorAll(".profile-bio").forEach((el) => {
    if (el.dataset.linkified) return;
    el.dataset.linkified = "1";
    const text = el.textContent || "";
    if (!text) return;
    const escaped = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    el.innerHTML = escaped
      .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer" style="color:var(--sky);">$1</a>')
      .replace(/(^|\s)@([a-zA-Z0-9_]{3,20})/g, '$1<a href="/$2" style="color:var(--pink);font-weight:700;">@$2</a>');
  });

  // Real-Time Site Presence & Activity Telemetry (feeds Owner Studio Live Radar)
  if (window.arraiSupabase && !location.pathname.includes("owner")) {
    const tabKey = sessionStorage.getItem("arrai_presence_key") || `v-${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem("arrai_presence_key", tabKey);
    const presenceCh = window.arraiSupabase.channel("arrai-live-presence", { config: { presence: { key: tabKey } } });
    const getPresenceMeta = () => {
      const mp = window.arraiMasterProfile;
      return {
        name: mp?.displayName || "Guest Visitor",
        username: mp?.username || "guest",
        userId: mp?.id || "",
        page: location.pathname || "/",
        device: /Mobi|Android/i.test(navigator.userAgent) ? "Mobile" : "Desktop",
        nativeApp: Boolean(window.ArraiNative?.isNativeApp?.()),
        joinedAt: new Date().toISOString(),
      };
    };
    presenceCh.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        presenceCh.track(getPresenceMeta()).catch(() => {});
        presenceCh.send({ type: "broadcast", event: "activity", payload: { ...getPresenceMeta(), action: "Opened page" } }).catch(() => {});
      }
    });
    window.arraiAuth?.then(() => {
      presenceCh.track(getPresenceMeta()).catch(() => {});
    }).catch(() => {});
    window.addEventListener("error", (ev) => {
      presenceCh.send({ type: "broadcast", event: "activity", payload: { ...getPresenceMeta(), action: `JS Error: ${ev.message || "Unknown"}` } }).catch(() => {});
    });

    // Global Owner Announcement Banner Reader
    window.arraiSupabase.from("profiles").select("social_links").eq("community_role", "owner").limit(1).maybeSingle().then(({ data }) => {
      const msg = data?.social_links?.site_announcement;
      if (!msg || sessionStorage.getItem("arrai_banner_dismissed") === msg) return;
      const b = document.createElement("div");
      b.style.cssText = "position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:9990;max-width:min(540px,92vw);padding:9px 16px;border-radius:999px;background:rgba(15,23,42,0.95);border:1px solid rgba(56,189,248,0.55);color:#f8fafc;font:600 0.8rem Manrope,sans-serif;display:flex;align-items:center;gap:10px;box-shadow:0 12px 32px rgba(0,0,0,0.5);";
      b.innerHTML = `<span>📢 ${String(msg).replace(/</g, "&lt;")}</span><button type="button" style="background:none;border:0;color:#94a3b8;cursor:pointer;font-size:1rem;">✕</button>`;
      b.querySelector("button").addEventListener("click", () => { sessionStorage.setItem("arrai_banner_dismissed", msg); b.remove(); });
      document.body.append(b);
    }).catch(() => {});
  }
})();
