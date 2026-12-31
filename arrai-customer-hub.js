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
