/* ==========================================================================
   ARRAI Customer Experience Hub (arrai-customer-hub.js)
   Site-Wide Command Palette (Ctrl+K), Theme & Accessibility Studio,
   Customer Support & Song Request Desk, Daily Streak & Loyalty XP,
   and Smart Notification Center.
   ========================================================================== */
(() => {
  "use strict";

  const THEME_KEY = "arrai_hub_theme_v1";
  const XP_KEY = "arrai_customer_xp_v1";
  const TICKETS_KEY = "arrai_customer_tickets_v1";
  const NOTIFS_KEY = "arrai_customer_notifs_v1";
  const A11Y_KEY = "arrai_hub_a11y_v1";

  const THEMES = {
    cyber: { name: "Cyber Cyan", accent: "#22d3ee", bg: "radial-gradient(circle at 18% 12%, rgba(6,182,212,0.14), transparent 55%)" },
    gold: { name: "Midnight Gold", accent: "#fbbf24", bg: "radial-gradient(circle at 18% 12%, rgba(251,191,36,0.13), transparent 55%)" },
    sakura: { name: "Sakura Rose", accent: "#f472b6", bg: "radial-gradient(circle at 18% 12%, rgba(244,114,182,0.14), transparent 55%)" },
    emerald: { name: "Emerald Forest", accent: "#34d399", bg: "radial-gradient(circle at 18% 12%, rgba(52,211,153,0.13), transparent 55%)" },
    violet: { name: "Royal Violet", accent: "#a78bfa", bg: "radial-gradient(circle at 18% 12%, rgba(167,139,250,0.15), transparent 55%)" },
    crimson: { name: "Crimson Studio", accent: "#fb7185", bg: "radial-gradient(circle at 18% 12%, rgba(251,113,133,0.14), transparent 55%)" },
    arctic: { name: "Arctic Slate", accent: "#38bdf8", bg: "radial-gradient(circle at 18% 12%, rgba(56,189,248,0.12), transparent 55%)" },
  };

  const NAV_COMMANDS = [
    { label: "Home — arrai.in", url: "/", icon: "🏠", keywords: "home index main" },
    { label: "Music Room — Full-Length Songs & Artists", url: "/music", icon: "🎵", keywords: "music songs player artists" },
    { label: "Stories & Lore — Anime & Chapters", url: "/stories", icon: "📖", keywords: "stories lore book reader" },
    { label: "Work & Projects — Showcase", url: "/projects", icon: "💼", keywords: "projects work portfolio" },
    { label: "Wallet & Recharge — UPI / Razorpay", url: "/payment", icon: "💳", keywords: "wallet pay recharge upi razorpay" },
    { label: "Community — Feed, Profiles & DM", url: "/community", icon: "💬", keywords: "community chat dm profile" },
    { label: "About — Platform Overview", url: "/about", icon: "✨", keywords: "about info" },
    { label: "Contact — Reach Support", url: "/contact", icon: "📩", keywords: "contact email support" },
    { label: "Account — Sign In / Sign Up", url: "/auth", icon: "🔐", keywords: "login auth signup" },
  ];

  const readJson = (k, fb) => {
    try {
      const v = localStorage.getItem(k);
      return v ? JSON.parse(v) : fb;
    } catch {
      return fb;
    }
  };
  const writeJson = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  };
  const esc = (s) => {
    const d = document.createElement("div");
    d.textContent = String(s || "");
    return d.innerHTML.replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  };

  const pushNotif = (title, body) => {
    const list = readJson(NOTIFS_KEY, []);
    list.unshift({ id: Date.now(), title, body, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), read: false });
    writeJson(NOTIFS_KEY, list.slice(0, 30));
    updateBellBadge();
  };

  /* ------------------------------------------------------------------------
     1. Styles for Hub Launcher, Command Palette, and Drawer
     ------------------------------------------------------------------------ */
  const injectStyles = () => {
    if (document.querySelector("#arraiCustomerHubStyles")) return;
    const st = document.createElement("style");
    st.id = "arraiCustomerHubStyles";
    st.textContent = `
      .arrai-hub-fab {
        position: fixed;
        left: 16px;
        bottom: 18px;
        z-index: 9990;
        display: flex;
        gap: 8px;
        align-items: center;
      }
      .arrai-hub-pill {
        background: linear-gradient(135deg, rgba(15, 23, 42, 0.94), rgba(8, 47, 73, 0.94));
        color: #e0f2fe;
        border: 1px solid rgba(103, 232, 249, 0.35);
        border-radius: 999px;
        padding: 9px 14px;
        font-size: 0.8rem;
        font-weight: 600;
        cursor: pointer;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
        backdrop-filter: blur(10px);
        display: inline-flex;
        align-items: center;
        gap: 6px;
        transition: transform 0.16s ease, border-color 0.16s ease;
      }
      .arrai-hub-pill:hover {
        transform: translateY(-2px);
        border-color: #67e8f9;
      }
      .arrai-hub-badge {
        background: #f43f5e;
        color: #fff;
        font-size: 0.68rem;
        font-weight: 700;
        padding: 1px 6px;
        border-radius: 999px;
      }
      .arrai-hub-modal[hidden] {
        display: none !important;
      }
      .arrai-hub-modal {
        position: fixed;
        inset: 0;
        z-index: 10020;
        background: rgba(3, 7, 18, 0.78);
        backdrop-filter: blur(10px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
      }
      .arrai-hub-card {
        width: min(680px, 100%);
        max-height: 88vh;
        overflow-y: auto;
        background: linear-gradient(160deg, rgba(15, 23, 42, 0.98), rgba(7, 11, 24, 0.99));
        border: 1px solid rgba(103, 232, 249, 0.28);
        border-radius: 22px;
        padding: 20px;
        color: #f8fafc;
        box-shadow: 0 28px 80px rgba(0, 0, 0, 0.7);
        position: relative;
      }
      .arrai-hub-tabs {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
        margin-bottom: 14px;
        padding-bottom: 10px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      }
      .arrai-hub-tab {
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.12);
        color: #cbd5e1;
        border-radius: 999px;
        padding: 6px 12px;
        font-size: 0.78rem;
        font-weight: 600;
        cursor: pointer;
      }
      .arrai-hub-tab.is-active {
        background: rgba(6, 182, 212, 0.25);
        border-color: rgba(103, 232, 249, 0.6);
        color: #fff;
      }
      .arrai-cmd-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 12px;
        border-radius: 12px;
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid rgba(255, 255, 255, 0.07);
        color: #f8fafc;
        text-decoration: none;
        cursor: pointer;
        margin-bottom: 6px;
      }
      .arrai-cmd-item:hover {
        background: rgba(6, 182, 212, 0.16);
        border-color: rgba(103, 232, 249, 0.4);
      }
      .arrai-theme-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(135px, 1fr));
        gap: 8px;
        margin-bottom: 14px;
      }
      .arrai-theme-swatch {
        padding: 10px;
        border-radius: 12px;
        border: 1px solid rgba(255, 255, 255, 0.12);
        background: rgba(255, 255, 255, 0.04);
        color: #fff;
        cursor: pointer;
        text-align: left;
      }
      .arrai-theme-swatch.is-active {
        border-color: #67e8f9;
        background: rgba(6, 182, 212, 0.16);
      }
      .arrai-reduce-motion *, .arrai-reduce-motion *::before, .arrai-reduce-motion *::after {
        animation-duration: 0.001ms !important;
        transition-duration: 0.001ms !important;
      }
      @media (max-width: 640px) {
        .arrai-hub-fab {
          left: 10px;
          bottom: 12px;
        }
        .arrai-hub-pill {
          padding: 7px 11px;
          font-size: 0.74rem;
        }
      }
    `;
    document.head.appendChild(st);
  };

  /* ------------------------------------------------------------------------
     2. Theme & Accessibility Application
     ------------------------------------------------------------------------ */
  const applyThemeAndA11y = () => {
    const themeId = localStorage.getItem(THEME_KEY) || "cyber";
    const t = THEMES[themeId] || THEMES.cyber;
    document.documentElement.style.setProperty("--accent", t.accent);
    const a11y = readJson(A11Y_KEY, { fontScale: 100, reduceMotion: false });
    document.documentElement.style.fontSize = `${Math.max(85, Math.min(125, Number(a11y.fontScale || 100)))}%`;
    document.body.classList.toggle("arrai-reduce-motion", Boolean(a11y.reduceMotion));
  };

  /* ------------------------------------------------------------------------
     3. Daily Check-In Streak & XP
     ------------------------------------------------------------------------ */
  const getXpState = () => {
    const st = readJson(XP_KEY, { xp: 50, streak: 1, lastDay: "" });
    return st;
  };
  const getTier = (xp) => {
    if (xp >= 1000) return "👑 Legend";
    if (xp >= 500) return "💎 VIP Insider";
    if (xp >= 200) return "⚡ Pro Member";
    return "🌱 Explorer";
  };
  const claimDailyReward = () => {
    const today = new Date().toISOString().slice(0, 10);
    const st = getXpState();
    if (st.lastDay === today) {
      window.cuteNotice?.("Today's check-in bonus is already claimed! ✓");
      return st;
    }
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    st.streak = st.lastDay === yesterday ? (st.streak || 1) + 1 : 1;
    const bonus = 25 + Math.min(75, st.streak * 5);
    st.xp = (st.xp || 0) + bonus;
    st.lastDay = today;
    writeJson(XP_KEY, st);
    pushNotif("Daily Streak Bonus!", `Claimed +${bonus} XP (Streak: ${st.streak} days)`);
    window.cuteNotice?.(`🎉 +${bonus} XP Claimed! Streak: ${st.streak} day(s)`, "success");
    return st;
  };

  /* ------------------------------------------------------------------------
     4. Hub Modal & Tabs
     ------------------------------------------------------------------------ */
  let hubModal = null;
  let activeHubTab = "cmd";

  const updateBellBadge = () => {
    const badge = document.querySelector("#arraiHubBadge");
    if (!badge) return;
    const unread = readJson(NOTIFS_KEY, []).filter((n) => !n.read).length;
    badge.hidden = unread === 0;
    badge.textContent = String(unread);
  };

  const openHub = (tab = "cmd") => {
    activeHubTab = tab;
    if (!hubModal) {
      hubModal = document.createElement("div");
      hubModal.className = "arrai-hub-modal";
      hubModal.hidden = true;
      hubModal.addEventListener("click", (e) => {
        if (e.target === hubModal) hubModal.hidden = true;
      });
      document.body.appendChild(hubModal);
    }
    hubModal.hidden = false;
    renderHub();
  };

  const renderHub = () => {
    if (!hubModal) return;
    const xpSt = getXpState();
    const unread = readJson(NOTIFS_KEY, []).filter((n) => !n.read).length;

    hubModal.innerHTML = `
      <div class="arrai-hub-card">
        <button type="button" id="closeCustomerHub" aria-label="Close" style="position:absolute;top:14px;right:14px;background:rgba(255,255,255,0.1);border:none;color:#fff;width:32px;height:32px;border-radius:50%;cursor:pointer;">✕</button>
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;">
          <strong style="font-size:1.1rem;">✦ ARRAI Customer Hub</strong>
          <span style="font-size:0.75rem;padding:3px 9px;border-radius:999px;background:rgba(6,182,212,0.18);color:#67e8f9;">${getTier(xpSt.xp)} · ${xpSt.xp} XP</span>
        </div>
        <div class="arrai-hub-tabs">
          <button type="button" class="arrai-hub-tab ${activeHubTab === "cmd" ? "is-active" : ""}" data-ht="cmd">⚡ Quick Jump</button>
          <button type="button" class="arrai-hub-tab ${activeHubTab === "creator" ? "is-active" : ""}" data-ht="creator">🛠️ Creator</button>
          <button type="button" class="arrai-hub-tab ${activeHubTab === "arcade" ? "is-active" : ""}" data-ht="arcade">🎮 Arcade</button>
          <button type="button" class="arrai-hub-tab ${activeHubTab === "media" ? "is-active" : ""}" data-ht="media">🎹 Media Lab</button>
          <button type="button" class="arrai-hub-tab ${activeHubTab === "vault" ? "is-active" : ""}" data-ht="vault">🔐 Vault</button>
          <button type="button" class="arrai-hub-tab ${activeHubTab === "smart" ? "is-active" : ""}" data-ht="smart">🔍 Smart Tools</button>
          <button type="button" class="arrai-hub-tab ${activeHubTab === "theme" ? "is-active" : ""}" data-ht="theme">🎨 Theme</button>
          <button type="button" class="arrai-hub-tab ${activeHubTab === "support" ? "is-active" : ""}" data-ht="support">💬 Support</button>
          <button type="button" class="arrai-hub-tab ${activeHubTab === "rewards" ? "is-active" : ""}" data-ht="rewards">🏆 Rewards</button>
          <button type="button" class="arrai-hub-tab ${activeHubTab === "notifs" ? "is-active" : ""}" data-ht="notifs">🔔 Alerts ${unread ? `(${unread})` : ""}</button>
        </div>
        <div id="arraiHubBody"></div>
      </div>
    `;

    hubModal.querySelector("#closeCustomerHub")?.addEventListener("click", () => {
      hubModal.hidden = true;
    });
    hubModal.querySelectorAll("[data-ht]").forEach((b) => {
      b.addEventListener("click", () => {
        activeHubTab = b.dataset.ht;
        renderHub();
      });
    });

    const body = hubModal.querySelector("#arraiHubBody");
    if (!body) return;

    const loadSuite = (src, globalName) => {
      if (window[globalName]) return window[globalName].mount(body);
      body.innerHTML = `<p style="color:var(--muted);">Loading ${globalName}…</p>`;
      const s = document.createElement("script");
      s.src = src;
      s.onload = () => window[globalName]?.mount(body);
      s.onerror = () => { body.innerHTML = `<p style="color:#fda4af;">Could not load module.</p>`; };
      document.body.appendChild(s);
    };

    if (activeHubTab === "cmd") renderCmdTab(body);
    else if (activeHubTab === "creator") loadSuite("arrai-creator-suite.js", "arraiCreatorSuite");
    else if (activeHubTab === "arcade") loadSuite("arrai-social-arcade.js", "arraiSocialArcade");
    else if (activeHubTab === "media") loadSuite("arrai-media-pro.js", "arraiMediaPro");
    else if (activeHubTab === "vault") loadSuite("arrai-security-vault.js", "arraiSecurityVault");
    else if (activeHubTab === "smart") loadSuite("arrai-ai-copilot.js", "arraiSmartTools");
    else if (activeHubTab === "theme") renderThemeTab(body);
    else if (activeHubTab === "support") renderSupportTab(body);
    else if (activeHubTab === "rewards") renderRewardsTab(body);
    else if (activeHubTab === "notifs") renderNotifsTab(body);
  };

  const renderCmdTab = (body) => {
    body.innerHTML = `
      <input id="hubCmdSearch" type="search" placeholder="Type a page, song, or action (e.g. music, wallet, community)…" style="width:100%;padding:10px 12px;border-radius:12px;border:1px solid rgba(103,232,249,0.35);background:rgba(0,0,0,0.4);color:#fff;margin-bottom:12px;box-sizing:border-box;" />
      <div id="hubCmdResults"></div>
    `;
    const input = body.querySelector("#hubCmdSearch");
    const listEl = body.querySelector("#hubCmdResults");

    const draw = (q = "") => {
      const low = q.trim().toLowerCase();
      const items = NAV_COMMANDS.filter((c) => !low || `${c.label} ${c.keywords}`.toLowerCase().includes(low));
      let html = items
        .map((c) => `<a class="arrai-cmd-item" href="${c.url}"><span>${c.icon} <strong>${esc(c.label)}</strong></span><small style="color:#67e8f9;">Open ↗</small></a>`)
        .join("");
      if (low) {
        html += `<a class="arrai-cmd-item" href="/music?q=${encodeURIComponent(q.trim())}"><span>🎵 Search "<strong>${esc(q.trim())}</strong>" in Music Room</span><small style="color:#fbbf24;">Play ↗</small></a>`;
      }
      listEl.innerHTML = html;
    };
    draw("");
    input?.addEventListener("input", () => draw(input.value));
    setTimeout(() => input?.focus(), 40);
  };

  const renderThemeTab = (body) => {
    const curTheme = localStorage.getItem(THEME_KEY) || "cyber";
    const a11y = readJson(A11Y_KEY, { fontScale: 100, reduceMotion: false });
    body.innerHTML = `
      <p style="margin:0 0 10px;color:var(--muted);font-size:0.84rem;">Choose a live accent theme and display comfort settings across all pages:</p>
      <div class="arrai-theme-grid">
        ${Object.entries(THEMES).map(([id, t]) => `
          <button type="button" class="arrai-theme-swatch ${curTheme === id ? "is-active" : ""}" data-pick-theme="${id}">
            <span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:${t.accent};vertical-align:middle;margin-right:6px;"></span>
            <strong>${esc(t.name)}</strong>
          </button>
        `).join("")}
      </div>
      <div style="display:grid;gap:10px;padding:12px;border-radius:14px;background:rgba(255,255,255,0.04);">
        <label style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
          <span>Text Size (<strong id="hubFontVal">${a11y.fontScale}%</strong>)</span>
          <input id="hubFontSlider" type="range" min="90" max="120" step="5" value="${a11y.fontScale}" style="accent-color:#22d3ee;" />
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;gap:12px;cursor:pointer;">
          <span>Reduce Animations (Smooth Battery Mode)</span>
          <input id="hubReduceMotion" type="checkbox" ${a11y.reduceMotion ? "checked" : ""} />
        </label>
      </div>
    `;
    body.querySelectorAll("[data-pick-theme]").forEach((b) => {
      b.addEventListener("click", () => {
        localStorage.setItem(THEME_KEY, b.dataset.pickTheme);
        applyThemeAndA11y();
        renderThemeTab(body);
        window.cuteNotice?.(`Theme applied: ${THEMES[b.dataset.pickTheme].name} 🎨`, "success");
      });
    });
    body.querySelector("#hubFontSlider")?.addEventListener("input", (e) => {
      const cur = readJson(A11Y_KEY, { fontScale: 100, reduceMotion: false });
      cur.fontScale = Number(e.target.value);
      writeJson(A11Y_KEY, cur);
      const lbl = body.querySelector("#hubFontVal");
      if (lbl) lbl.textContent = `${cur.fontScale}%`;
      applyThemeAndA11y();
    });
    body.querySelector("#hubReduceMotion")?.addEventListener("change", (e) => {
      const cur = readJson(A11Y_KEY, { fontScale: 100, reduceMotion: false });
      cur.reduceMotion = e.target.checked;
      writeJson(A11Y_KEY, cur);
      applyThemeAndA11y();
    });
  };

  const renderSupportTab = (body) => {
    const tickets = readJson(TICKETS_KEY, []);
    body.innerHTML = `
      <form id="hubSupportForm" style="display:grid;gap:9px;margin-bottom:14px;">
        <select name="category" style="padding:9px;border-radius:10px;border:1px solid rgba(255,255,255,0.16);background:rgba(0,0,0,0.35);color:#fff;">
          <option value="Song / Artist Request">🎵 Request a Missing Song or Artist</option>
          <option value="Customer Support">💬 Customer Care / Payment Help</option>
          <option value="Bug Report">🐞 Report a Bug or Glitch</option>
          <option value="Feature Idea">💡 Suggest a New Feature</option>
        </select>
        <input name="subject" required placeholder="Short title (e.g. Add my song / Wallet question)" style="padding:9px;border-radius:10px;border:1px solid rgba(255,255,255,0.16);background:rgba(0,0,0,0.35);color:#fff;" />
        <textarea name="details" rows="3" required placeholder="Describe your request in detail…" style="padding:9px;border-radius:10px;border:1px solid rgba(255,255,255,0.16);background:rgba(0,0,0,0.35);color:#fff;"></textarea>
        <button type="submit" class="button primary" style="padding:9px 14px;">📩 Submit Ticket to ARRAI Care</button>
      </form>
      <h4 style="margin:0 0 8px;font-size:0.9rem;color:#a5f3fc;">Your Recent Tickets (${tickets.length})</h4>
      <div style="display:grid;gap:6px;max-height:170px;overflow-y:auto;">
        ${tickets.length
          ? tickets.map((t) => `
            <div class="arrai-cmd-item" style="cursor:default;">
              <div><strong>${esc(t.id)}</strong> · ${esc(t.subject)}<small style="display:block;color:var(--muted);">${esc(t.category)} · ${esc(t.date)}</small></div>
              <span style="color:#34d399;font-size:0.75rem;">✓ Received</span>
            </div>
          `).join("")
          : `<p style="color:var(--muted);font-size:0.84rem;margin:0;">No support tickets yet.</p>`}
      </div>
    `;
    body.querySelector("#hubSupportForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      const ticket = {
        id: `AR-${Math.floor(100000 + Math.random() * 900000)}`,
        category: String(fd.get("category") || "Support"),
        subject: String(fd.get("subject") || "").trim(),
        details: String(fd.get("details") || "").trim(),
        date: new Date().toLocaleDateString(),
      };
      tickets.unshift(ticket);
      writeJson(TICKETS_KEY, tickets.slice(0, 30));
      pushNotif(`Ticket ${ticket.id} Submitted`, `${ticket.category}: ${ticket.subject}`);

      try {
        const db = window.arraiSupabase;
        const auth = await window.arraiAuth;
        if (db && auth?.isAuthenticated) {
          const { data: ownerRow } = await db.from("profiles").select("id").eq("username", "arrai").maybeSingle();
          if (ownerRow?.id && ownerRow.id !== auth.user.id) {
            await db.from("direct_messages").insert({
              sender_id: auth.user.id,
              recipient_id: ownerRow.id,
              body: `🎫 ${ticket.id} [${ticket.category}]\nSubject: ${ticket.subject}\n${ticket.details}`,
            });
          }
        }
      } catch {}

      window.cuteNotice?.(`Ticket ${ticket.id} submitted! ✓`, "success");
      renderSupportTab(body);
    });
  };

  const renderRewardsTab = (body) => {
    const st = getXpState();
    const today = new Date().toISOString().slice(0, 10);
    const claimedToday = st.lastDay === today;
    const inviteUrl = `${location.origin}/?ref=arrai-${(st.xp || 50)}`;

    body.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:14px;">
        <div class="arrai-theme-swatch">
          <small style="color:var(--muted);">Current Tier</small>
          <strong style="display:block;font-size:1.1rem;margin-top:4px;color:#67e8f9;">${getTier(st.xp)}</strong>
        </div>
        <div class="arrai-theme-swatch">
          <small style="color:var(--muted);">Total XP</small>
          <strong style="display:block;font-size:1.1rem;margin-top:4px;color:#fbbf24;">${st.xp} XP</strong>
        </div>
        <div class="arrai-theme-swatch">
          <small style="color:var(--muted);">Daily Streak</small>
          <strong style="display:block;font-size:1.1rem;margin-top:4px;color:#34d399;">🔥 ${st.streak || 1} Day(s)</strong>
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" id="hubClaimDailyBtn" class="button primary" ${claimedToday ? "disabled" : ""}>
          ${claimedToday ? "✓ Claimed Today" : "🎁 Claim Daily Check-In Bonus"}
        </button>
        <button type="button" id="hubCopyInviteBtn" class="follow-button">🔗 Copy Invite Link (+XP)</button>
      </div>
    `;
    body.querySelector("#hubClaimDailyBtn")?.addEventListener("click", () => {
      claimDailyReward();
      renderHub();
    });
    body.querySelector("#hubCopyInviteBtn")?.addEventListener("click", () => {
      navigator.clipboard?.writeText(inviteUrl);
      window.cuteNotice?.("Invite link copied! Share with friends 🔗", "success");
    });
  };

  const renderNotifsTab = (body) => {
    const list = readJson(NOTIFS_KEY, [
      { id: 1, title: "Welcome to ARRAI ✦", body: "Full-length music, live artist profiles, and instant wallet tools are ready.", time: "Now", read: false },
    ]);
    const marked = list.map((n) => ({ ...n, read: true }));
    writeJson(NOTIFS_KEY, marked);
    updateBellBadge();
    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <small style="color:var(--muted);">Recent platform &amp; reward notifications</small>
        ${list.length ? `<button type="button" id="clearNotifsBtn" class="arrai-hub-tab">Clear All</button>` : ""}
      </div>
      <div style="display:grid;gap:8px;max-height:260px;overflow-y:auto;">
        ${list.length
          ? list.map((n) => `
            <div class="arrai-cmd-item" style="cursor:default;">
              <div><strong>${esc(n.title)}</strong><small style="display:block;color:var(--muted);">${esc(n.body)}</small></div>
              <small style="color:#67e8f9;">${esc(n.time)}</small>
            </div>
          `).join("")
          : `<p style="color:var(--muted);margin:0;">All caught up! No notifications right now.</p>`}
      </div>
    `;
    body.querySelector("#clearNotifsBtn")?.addEventListener("click", () => {
      writeJson(NOTIFS_KEY, []);
      updateBellBadge();
      renderNotifsTab(body);
    });
  };

  /* ------------------------------------------------------------------------
     5. Mount Launcher & Global Keyboard Shortcuts
     ------------------------------------------------------------------------ */
  const mountHub = () => {
    if (document.querySelector("#arraiCustomerHubFab")) return;
    injectStyles();
    applyThemeAndA11y();

    const fab = document.createElement("div");
    fab.id = "arraiCustomerHubFab";
    fab.className = "arrai-hub-fab";
    const VIBE_SUGGESTIONS = [
      { line: "Kya yaar, phir se 2 baje raat ko site khol li? 😭 Chalo ek gaana sunte hain!", song: "Tu Hai Kahan AUR" },
      { line: "Ye code aise nahi likhte bhai, pehle ek cup chai laao ☕💻", song: "Softly Karan Aujla" },
      { line: "Seen kar ke reply na karne walon ke liye alag se server banega 🤡", song: "Hass Hass Diljit Dosanjh" },
      { line: "Aaj mood thoda romantic ho raha hai kya? 🥺👉👈 Ye suno na:", song: "Apna Bana Le Arijit Singh" },
      { line: "Boring lag raha hai? Arcade mein Snake khel ya kisi ko roast maar 😈", song: "With You AP Dhillon" },
      { line: "Itna attitude toh WiFi bhi nahi dikhata jitna tum dikha rahe ho 💅✨", song: "Iraaday Abdul Hannan" },
      { line: "Missing someone? Koi baat nahi, full volume pe ye track bajao 🎧💗", song: "Husn Anuv Jain" },
    ];

    fab.innerHTML = `
      <button type="button" id="arraiHubCmdBtn" class="arrai-hub-pill" title="Quick Menu & Search (Ctrl+K)">⚡ Hub</button>
      <button type="button" id="arraiHubVibeBtn" class="arrai-hub-pill" title="Random Roast, Cute Vibe & Song Suggestion">😈 Vibe + Song</button>
      <button type="button" id="arraiHubBellBtn" class="arrai-hub-pill" title="Notifications & Support">
        🔔 <span id="arraiHubBadge" class="arrai-hub-badge" hidden>0</span>
      </button>
    `;
    document.body.appendChild(fab);
    updateBellBadge();

    fab.querySelector("#arraiHubCmdBtn")?.addEventListener("click", () => openHub("cmd"));
    fab.querySelector("#arraiHubBellBtn")?.addEventListener("click", () => openHub("notifs"));
    fab.querySelector("#arraiHubVibeBtn")?.addEventListener("click", () => {
      const pick = VIBE_SUGGESTIONS[Math.floor(Math.random() * VIBE_SUGGESTIONS.length)];
      window.cuteNotice?.(`${pick.line} 🎶 (${pick.song})`, "success");
      if (location.pathname.includes("music")) {
        const inp = document.querySelector("#musicSearch");
        if (inp) { inp.value = pick.song; document.querySelector("#globalMusicSearchBtn")?.click(); }
      }
    });

    /* ----------------------------------------------------------------------
       6. Site-Wide Prank, Search Teaser & Savage Hinglish Roast Engine
       ---------------------------------------------------------------------- */
    const prankStyle = document.createElement("style");
    prankStyle.textContent = `
      @keyframes arraiPrankShake {
        0%, 100% { transform: translate(0, 0); }
        20% { transform: translate(-6px, 3px) skewX(2deg); }
        40% { transform: translate(6px, -3px) skewX(-2deg); }
        60% { transform: translate(-4px, -2px); }
        80% { transform: translate(4px, 2px); }
      }
      .arrai-prank-glitch {
        animation: arraiPrankShake 0.42s ease-in-out 2;
        filter: hue-rotate(40deg) contrast(1.12);
      }
      .arrai-prank-banner {
        position: fixed;
        top: 18px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 10050;
        max-width: min(92vw, 440px);
        padding: 14px 18px;
        border-radius: 16px;
        background: linear-gradient(135deg, rgba(127, 29, 29, 0.96), rgba(30, 27, 75, 0.97));
        border: 1px solid rgba(251, 113, 133, 0.65);
        color: #fff;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.65);
        font-size: 0.88rem;
        line-height: 1.45;
        text-align: center;
      }
    `;
    document.head.appendChild(prankStyle);

    const showPrankBanner = (msg, ms = 3200, lockScroll = false) => {
      document.querySelector(".arrai-prank-banner")?.remove();
      const box = document.createElement("div");
      box.className = "arrai-prank-banner";
      box.innerHTML = `<strong>😈 ARRAI Roast Alert</strong><div style="margin-top:4px;">${esc(msg)}</div>`;
      document.body.appendChild(box);
      if (lockScroll) {
        document.body.classList.add("arrai-prank-glitch");
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        setTimeout(() => {
          document.body.style.overflow = prevOverflow;
          document.body.classList.remove("arrai-prank-glitch");
        }, 2200);
      }
      setTimeout(() => box.remove(), ms);
    };

    const SEARCH_ROASTS = [
      { re: /tu hai kahan|sad|arijit|breakup|alone|cry|hurt|miss/i, msg: "Arre bhai, phir se ex ki yaad aa gayi kya? 😭💔 Ye le, ro le thoda!" },
      { re: /aujla|diljit|dhillon|party|phonk|gym|badshah|honey/i, msg: "Ohooo! Aaj full badmashi mood mein hai chacha 🔥🔊" },
      { re: /18\+|nsfw|porn|hentai|xxx|nude|sexy|adult/i, msg: "Na bhai, main tere ko nahi dikhane wala! 😤🔞 Kya be, sharam kar le thodi! Scroll lock!" , lock: true },
      { re: /@|abhishek|girl|boy|crush|gf|bf|love/i, msg: "Bhai kisko stalk kar raha hai bey? 👀📸 Pakda gaya!" },
    ];

    const teaseSearch = (rawVal) => {
      const q = String(rawVal || "").trim();
      if (!q) {
        showPrankBanner("Kya be! Khali dabba search karke kya dhoondh raha hai? 🤡 Kuch toh likh le bhai!");
        return;
      }
      const hit = SEARCH_ROASTS.find((r) => r.re.test(q));
      if (hit) {
        showPrankBanner(hit.msg, 3400, Boolean(hit.lock));
      } else {
        const generic = [
          `Kya yaar "${q}" search kar raha hai? Dekhte hain tere taste mein kitna dum hai 😏🔍`,
          `Bhai "${q}"?! Thik hai chacha, laa raha hoon… sabar kar 👀⚡`,
          `Ooh "${q}"! Aaj kuch naya dekhne ka mann hai kya? 😜✨`,
        ];
        showPrankBanner(generic[Math.floor(Math.random() * generic.length)], 2600, false);
      }
    };

    document.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target?.matches('input[type="search"]')) {
        teaseSearch(e.target.value);
      }
    }, true);

    document.addEventListener("click", (e) => {
      const searchBtn = e.target.closest("#globalMusicSearchBtn, #gallerySearchBtn, #onlineBookSearchBtn, #globalStorySearchBtn, #wikiSearchBtn");
      if (searchBtn) {
        const inp = searchBtn.closest("section, form, div")?.querySelector('input[type="search"], input[type="text"]');
        if (inp) teaseSearch(inp.value);
        return;
      }
      if (e.target.closest("#safeModeToggleBtn")) {
        showPrankBanner("Na bhai, main nahi tujhe dikhaunga ye sab! 😤🙈 Pehle chill maar le!", 2600, true);
      }
    }, true);

    document.addEventListener("invalid", (e) => {
      const el = e.target;
      if (el?.matches("input, textarea, select")) {
        showPrankBanner("Galat ya adhoora daal diya bhai! Dhyan kahan hai tera? 😂🤦‍♂️", 2800, false);
      }
    }, true);

    /* ----------------------------------------------------------------------
       7. Home Cute/Flirt Lines & Media-Reactive Site Color Chameleon (11s Auto-Reset)
       ---------------------------------------------------------------------- */
    const FLIRT_LINES = [
      "तुम्हारी स्माइल देख के तो सर्वर भी ब्लश करने लगा 🥺💘",
      "Aaj toh lagta hai kisi ke dil mein rent-free rehne ka mood hai 👀💗",
      "Kya yaar, itne cute ho kar bhi akele gaane sun rahe ho? 😌✨",
      "WiFi slow chal sakta hai, par tumhara charm full 5G pe hai ⚡💖",
      "Ek cup chai aur tumhari baatein—bas aur kya chahiye zindagi mein ☕💞",
    ];
    const flirtTxtEl = document.querySelector("#homeFlirtText");
    let flirtIdx = 0;
    document.querySelector("#homeNextFlirtBtn")?.addEventListener("click", () => {
      flirtIdx = (flirtIdx + 1) % FLIRT_LINES.length;
      if (flirtTxtEl) flirtTxtEl.textContent = FLIRT_LINES[flirtIdx];
    });

    const VIBE_COLOR_KEY = "arrai_live_vibe_color_v1";
    let vibeResetTimer = null;

    const applySiteVibeColor = (hex) => {
      if (!hex) {
        document.documentElement.style.removeProperty("--accent");
        document.body.style.boxShadow = "";
        document.querySelectorAll(".ambient.one, .ambient.two").forEach((a) => { a.style.background = ""; a.style.filter = ""; });
        return;
      }
      document.documentElement.style.setProperty("--accent", hex);
      document.body.style.transition = "box-shadow 1s ease";
      document.body.style.boxShadow = `inset 0 0 140px ${hex}44`;
      document.querySelectorAll(".ambient.one, .ambient.two").forEach((a) => {
        a.style.transition = "background 1s ease";
        a.style.background = `radial-gradient(circle, ${hex}55, transparent 70%)`;
      });
    };

    const scheduleVibeReset = () => {
      if (vibeResetTimer) clearTimeout(vibeResetTimer);
      vibeResetTimer = setTimeout(() => {
        sessionStorage.removeItem(VIBE_COLOR_KEY);
        applySiteVibeColor("");
      }, 11000);
    };

    window.arraiSyncVibeColor = (artworkUrl, textHint = "") => {
      const pickByText = (txt) => {
        const l = String(txt || "").toLowerCase();
        if (/green|forest|nature|rain|emerald|neon|arijit|peace/.test(l)) return "#10b981";
        if (/love|romantic|pink|sakura|heart|dil|pyaar|tu hai kahan/.test(l)) return "#ec4899";
        if (/party|gold|aujla|diljit|punjabi|fire|sun/.test(l)) return "#f59e0b";
        if (/night|lofi|purple|dark|sad|midnight/.test(l)) return "#8b5cf6";
        return "#06b6d4";
      };
      const commitColor = (hex) => {
        try { sessionStorage.setItem(VIBE_COLOR_KEY, hex); } catch {}
        applySiteVibeColor(hex);
        const isHome = location.pathname === "/" || location.pathname.endsWith("/index.html");
        if (isHome) scheduleVibeReset();
      };
      if (artworkUrl && /^https?:\/\//.test(artworkUrl)) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          try {
            const c = document.createElement("canvas");
            c.width = 4; c.height = 4;
            const ctx = c.getContext("2d");
            ctx.drawImage(img, 0, 0, 4, 4);
            const d = ctx.getImageData(1, 1, 1, 1).data;
            const hex = `#${[d[0], d[1], d[2]].map((x) => x.toString(16).padStart(2, "0")).join("")}`;
            commitColor(hex);
          } catch {
            commitColor(pickByText(textHint));
          }
        };
        img.onerror = () => commitColor(pickByText(textHint));
        img.src = artworkUrl;
      } else {
        commitColor(pickByText(textHint));
      }
    };

    try {
      const savedVibe = sessionStorage.getItem(VIBE_COLOR_KEY);
      if (savedVibe) {
        applySiteVibeColor(savedVibe);
        const isHome = location.pathname === "/" || location.pathname.endsWith("/index.html");
        if (isHome) scheduleVibeReset();
      }
    } catch {}

    /* ----------------------------------------------------------------------
       8. Site-Wide User Telemetry (Searches, Views, Active Time & Interests)
       ---------------------------------------------------------------------- */
    const TELEM_KEY = "arrai_owner_telemetry_v1";
    const inferInterest = (path, detail = "") => {
      const txt = `${path} ${detail}`.toLowerCase();
      if (/music|song|audio|artist|play/.test(txt)) return "🎵 Music";
      if (/gallery|anime|wallpaper|video|pin/.test(txt)) return "🎴 Gallery & Anime";
      if (/community|dm|chat|profile|post/.test(txt)) return "💬 Community & DM";
      if (/book|story|stories|chapter|read/.test(txt)) return "📖 Books & Stories";
      if (/payment|wallet|esewa|sewa|recharge/.test(txt)) return "💳 Wallet & E-Sewa";
      return "🌐 Explore / Home";
    };

    window.arraiTrackEvent = (type, detail = "") => {
      try {
        const dbObj = readJson(TELEM_KEY, { events: [], interests: {}, searches: [], activeSeconds: 0, pageViews: {} });
        const page = location.pathname || "/";
        const interest = inferInterest(page, detail);
        dbObj.interests[interest] = (dbObj.interests[interest] || 0) + 1;
        dbObj.pageViews[page] = (dbObj.pageViews[page] || 0) + 1;
        if (type === "search" && detail) {
          dbObj.searches.unshift({ q: String(detail).slice(0, 80), page, ts: new Date().toISOString() });
          dbObj.searches = dbObj.searches.slice(0, 50);
        }
        dbObj.events.unshift({
          type,
          detail: String(detail || page).slice(0, 90),
          page,
          interest,
          ts: new Date().toISOString(),
        });
        dbObj.events = dbObj.events.slice(0, 80);
        writeJson(TELEM_KEY, dbObj);
      } catch {}
    };

    window.arraiTrackEvent("visit", location.pathname);

    setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const dbObj = readJson(TELEM_KEY, { events: [], interests: {}, searches: [], activeSeconds: 0, pageViews: {} });
        dbObj.activeSeconds = (dbObj.activeSeconds || 0) + 15;
        writeJson(TELEM_KEY, dbObj);
        const sb = window.arraiSupabase;
        const auth = await window.arraiAuth;
        if (sb && auth?.isAuthenticated && dbObj.activeSeconds % 60 === 0) {
          const topInt = Object.entries(dbObj.interests || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || "🌐 Explore";
          const { data: prof } = await sb.from("profiles").select("social_links").eq("id", auth.user.id).maybeSingle();
          const sl = {
            ...(prof?.social_links || {}),
            activity_summary: {
              activeMinutes: Math.round(dbObj.activeSeconds / 60),
              topInterest: topInt,
              lastPage: location.pathname,
              recentSearches: (dbObj.searches || []).slice(0, 6),
              updatedAt: new Date().toISOString(),
            },
          };
          await sb.from("profiles").update({ social_links: sl }).eq("id", auth.user.id);
        }
      } catch {}
    }, 15000);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target?.matches('input[type="search"]') && e.target.value.trim()) {
        window.arraiTrackEvent("search", e.target.value.trim());
      }
    }, true);
    document.addEventListener("click", (e) => {
      const playBtn = e.target.closest(".play-track, .hm-play-btn, .modal-play-track, .gs-read-btn, .ob-read-3d");
      if (playBtn) {
        window.arraiTrackEvent("media", playBtn.dataset.title || playBtn.textContent.trim());
      }
    }, true);

    // Silent Honeypot & Rapid-Submit Guard on Public Contact / Support / Claim Forms (Zero Friction)
    document.querySelectorAll("#hubSupportForm, #contactForm, #artistClaimForm").forEach((f) => {
      if (f.querySelector('input[name="hp_field"]')) return;
      const hp = document.createElement("input");
      hp.type = "text";
      hp.name = "hp_field";
      hp.tabIndex = -1;
      hp.autocomplete = "off";
      hp.style.cssText = "position:absolute;left:-9999px;opacity:0;height:0;width:0;pointer-events:none;";
      f.appendChild(hp);
    });

    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openHub("cmd");
      } else if (e.key === "Escape" && hubModal && !hubModal.hidden) {
        hubModal.hidden = true;
      }
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountHub);
  } else {
    mountHub();
  }
})();
