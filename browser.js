const TRACKING_PARAMS = new Set([
  "fbclid", "gclid", "dclid", "gbraid", "wbraid", "msclkid", "yclid",
  "mc_cid", "mc_eid", "igshid", "igsh", "si", "oly_enc_id", "oly_anon_id",
  "_hsenc", "_hsmi", "vero_id", "mkt_tok", "ref_src", "spm"
]);

const SEARCH_TEMPLATES = {
  ddg: "https://duckduckgo.com/?q=%s",
  google: "https://www.google.com/search?q=%s",
  brave: "https://search.brave.com/search?q=%s",
  startpage: "https://www.startpage.com/do/search?query=%s",
  wiki: "https://en.wikipedia.org/wiki/Special:Search?search=%s",
};

const QUICK_SITES = [
  { title: "DMs & Chats", url: "arrai://dm", tag: "Live Inbox & Calls" },
  { title: "Gmail.com", url: "https://mail.google.com/", tag: "Email Access" },
  { title: "Search History", url: "arrai://history", tag: "Browsing Log" },
  { title: "Files & Viewer", url: "arrai://files", tag: "Open Local Files" },
  { title: "ARRAI Pinboard", url: "arrai://gallery", tag: "Anime & Wallpapers" },
  { title: "Shan E-Sewa", url: "arrai://esewa", tag: "Citizen Services" },
  { title: "Universal Wallet", url: "arrai://wallet", tag: "UPI & Balance" },
  { title: "Community", url: "arrai://community", tag: "Feed & Friends" },
  { title: "Tor Check", url: "https://check.torproject.org/", tag: "Network Status" },
  { title: "Wikipedia Privacy", url: "https://en.wikipedia.org/wiki/Internet_privacy", tag: "Encyclopedia" },
];

const ARRAI_EMBED_MAP = {
  "arrai://dm": { title: "DMs & Calls", src: "dm.html" },
  "arrai://community": { title: "Community", src: "community.html" },
  "arrai://profile": { title: "Master Profile", src: "profile.html" },
  "arrai://gallery": { title: "ARRAI Pinboard", src: "gallery.html" },
  "arrai://esewa": { title: "Shan E-Sewa", src: "esewa.html" },
  "arrai://wallet": { title: "Universal Wallet", src: "payments.html" },
};

const HISTORY_KEY = "arrai_browser_history";
function getBrowserHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"); } catch { return []; }
}
function recordBrowserHistory(title, url) {
  if (!url || url === "arrai://home" || url === "arrai://history") return;
  try {
    const list = getBrowserHistory().filter((item) => item.url !== url);
    list.unshift({ title: title || url, url, at: new Date().toISOString() });
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 40)));
  } catch {}
}

const state = {
  mode: "shield",
  tabs: [{ id: "tab-1", title: "ARRAI Start", url: "arrai://home", kind: "home", data: null }],
  activeTabId: "tab-1",
  stats: { trackers: 0, params: 0, https: 0 },
};

const $b = (sel) => document.querySelector(sel);
const esc = (v) =>
  String(v || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function currentTab() {
  return state.tabs.find((t) => t.id === state.activeTabId) || state.tabs[0];
}

function setStatus(msg) {
  const el = $b("#browserStatusText");
  if (el) el.textContent = msg;
}

function updateStatsBar() {
  $b("#statTrackers").textContent = String(state.stats.trackers);
  $b("#statParams").textContent = String(state.stats.params);
  $b("#statHttps").textContent = String(state.stats.https);
}

function sanitizeInput(raw) {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "arrai://home") return { kind: "home", url: "arrai://home", upgraded: false, stripped: 0 };

  const looksLikeUrl =
    /^https?:\/\//i.test(trimmed) ||
    (!trimmed.includes(" ") && /\.[a-z]{2,}(?:[/:?#]|$)/i.test(trimmed));

  if (!looksLikeUrl) {
    return { kind: "search", query: trimmed, upgraded: false, stripped: 0 };
  }

  let candidate = /^https?:\/\//i.test(trimmed) ? trimmed : (trimmed.includes(".onion") ? `http://${trimmed}` : `https://${trimmed}`);
  let upgraded = false;
  const isOnion = /\.onion(?:$|\/|:)/i.test(candidate);

  if (candidate.startsWith("http://") && !isOnion) {
    candidate = "https://" + candidate.slice(7);
    upgraded = true;
  }

  let stripped = 0;
  try {
    const parsed = new URL(candidate);
    for (const k of [...parsed.searchParams.keys()]) {
      if (k.startsWith("utm_") || TRACKING_PARAMS.has(k.toLowerCase())) {
        parsed.searchParams.delete(k);
        stripped += 1;
      }
    }
    candidate = parsed.toString();
  } catch {}

  return { kind: isOnion ? "onion" : "url", url: candidate, upgraded, stripped };
}

function renderTabs() {
  const strip = $b("#browserTabStrip");
  if (!strip) return;
  strip.innerHTML = state.tabs
    .map(
      (t) => `
      <div class="browser-tab-pill ${t.id === state.activeTabId ? "active" : ""}" data-tab-id="${esc(t.id)}">
        <button type="button" class="browser-tab-select" data-select-tab="${esc(t.id)}">${esc(t.title)}</button>
        ${state.tabs.length > 1 ? `<button type="button" class="browser-tab-close" data-close-tab="${esc(t.id)}" aria-label="Close tab">×</button>` : ""}
      </div>`
    )
    .join("");
}

function renderModeButtons() {
  document.querySelectorAll(".browser-mode-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === state.mode);
  });
}

function renderArraiPassCard() {
  let profile = window.arraiMasterProfile || null;
  if (!profile) {
    try { profile = JSON.parse(localStorage.getItem("arrai_master_profile") || "null"); } catch {}
  }
  if (!profile?.id) {
    return `
      <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:14px; padding:16px 20px; border-radius:20px; border:1px solid rgba(56,189,248,0.3); background:linear-gradient(135deg, rgba(15,23,42,0.9), rgba(30,41,59,0.75)); margin-bottom:20px;">
        <div>
          <span style="font-size:0.7rem; font-weight:800; color:#7dd3fc; text-transform:uppercase; letter-spacing:0.08em;">✦ ARRAI Account Pass</span>
          <h3 style="margin:4px 0 2px; font-size:1.1rem; color:#fff;">Sign in with Google or ARRAI ID</h3>
          <small style="color:var(--muted);">Access DMs, Chats, Search History, Files &amp; Wallet directly inside ARRAI Browser.</small>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="button" id="browserGoogleSignInBtn">Continue with Google</button>
          <a class="button primary" href="auth.html?next=browser">ARRAI ID Login ↗</a>
        </div>
      </div>`;
  }
  const arraiId = profile.arraiId || `AR-${String(profile.id).replace(/-/g, "").slice(0, 4).toUpperCase()}-${String(profile.id).replace(/-/g, "").slice(4, 8).toUpperCase()}`;
  const tick = (profile.blueTick || profile.goldTick) ? '<span class="verified blue" title="Verified">✓</span>' : "";
  return `
    <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:14px; padding:16px 20px; border-radius:20px; border:1px solid rgba(16,185,129,0.34); background:linear-gradient(135deg, rgba(8,28,36,0.9), rgba(22,34,56,0.8)); margin-bottom:20px;">
      <div style="display:flex; align-items:center; gap:12px;">
        <img src="${esc(profile.avatarUrl || "assets/anime-hoodie-cat.jpg")}" alt="" width="48" height="48" style="border-radius:50%; object-fit:cover; border:2px solid var(--sky);" />
        <div>
          <strong style="display:block; color:#fff; font-size:1rem;">${esc(profile.displayName || "ARRAI Member")}${tick}</strong>
          <small style="color:var(--sky); font-family:'DM Mono',monospace;">@${esc(profile.username || "member")} · ${esc(arraiId)}</small>
        </div>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button type="button" class="button" onclick="navigator.clipboard?.writeText('${esc(arraiId)}').then(()=>window.cuteNotice?.('Copied ARRAI ID: ${esc(arraiId)}'))">📋 Copy AR-ID</button>
        <a class="button primary" href="profile.html">Open Master Profile ↗</a>
      </div>
    </div>`;
}

function renderHomeView() {
  return `
    <div class="browser-start-view">
      ${renderArraiPassCard()}
      <div class="browser-start-head">
        <h2>${
          state.mode === "onion"
            ? "Onion Mode · Zero-Trace Architecture"
            : state.mode === "multiverse"
            ? "Multiverse Hub · Unified Engines & ARRAI Apps"
            : "Shield Mode · Clean Web Reader"
        }</h2>
        <p>${
          state.mode === "onion"
            ? "Onion Mode runs inside the native Android ARRAI Browser app using an isolated 3-hop Tor daemon. Paste any link above to verify or test your browser's privacy leak posture below."
            : state.mode === "multiverse"
            ? "Combining multi-engine private search, tracker stripping, ARRAI ID sync, and quick access to every ARRAI app in one futuristic workspace."
            : "Paste any public article or URL above to read it without third-party scripts, ad trackers, or tracking parameters — or launch a private search."
        }</p>
      </div>
      <div class="browser-quick-grid">
        ${QUICK_SITES.map(
          (site) => `
          <button type="button" class="browser-quick-card" data-open-url="${esc(site.url)}">
            <span class="browser-quick-icon">${esc(site.title[0])}</span>
            <span>
              <strong>${esc(site.title)}</strong>
              <small>${esc(site.tag)} · ${esc(site.url)}</small>
            </span>
          </button>`
        ).join("")}
      </div>
      <div class="browser-sample-actions">
        <button type="button" class="button" data-open-url="http://example.org/?utm_source=ads&fbclid=9988">Test URL Cleaner + HTTPS Upgrade</button>
        <button type="button" class="button" id="startAuditBtn">Run Real Browser Leak Audit</button>
      </div>
    </div>
  `;
}

function renderReaderView(tab) {
  const d = tab.data || {};
  const blocksHtml = Array.isArray(d.blocks) && d.blocks.length
    ? d.blocks.map((b) => `<${b.tag === "li" ? "p" : b.tag}>${esc(b.text)}</${b.tag === "li" ? "p" : b.tag}>`).join("")
    : "<p>No readable text blocks extracted. Open the cleaned URL directly below.</p>";

  const linksHtml = Array.isArray(d.links) && d.links.length
    ? `<div class="browser-reader-links"><h4>Extracted Clean Links</h4><div>${d.links
        .map((l) => `<button type="button" class="browser-link-chip" data-open-url="${esc(l.url)}">${esc(l.label)}</button>`)
        .join("")}</div></div>`
    : "";

  return `
    <article class="browser-reader-card">
      <div class="browser-reader-meta">
        <span>${d.https ? "🔒 HTTPS Verified" : "Info"}</span>
        <span>HTTP ${esc(d.status || 200)}</span>
        <span>Trackers Stripped: <strong>${Number(d.trackersFound) || 0}</strong></span>
        <a href="${esc(tab.url)}" target="_blank" rel="noreferrer noopener" class="text-link">Open Cleaned URL ↗</a>
      </div>
      <h2>${esc(d.title || tab.url)}</h2>
      ${d.description ? `<p class="browser-reader-desc">${esc(d.description)}</p>` : ""}
      <div class="browser-reader-body">${blocksHtml}</div>
      ${linksHtml}
    </article>
  `;
}

function renderOnionNoticeView(tab) {
  return `
    <div class="browser-onion-notice">
      <span class="browser-onion-badge">🧅 Isolated .onion Address Detected</span>
      <h3>${esc(tab.url)}</h3>
      <p>
        Standard web browsers and cloud endpoints cannot establish end-to-end 3-hop Tor hidden service circuits safely without exposing requests to clearnet intermediaries.
      </p>
      <p>
        Open this link inside the native Android <strong>ARRAI Browser</strong> app (Onion Mode), where all DNS queries and traffic are locked inside the local Tor SOCKS5 proxy with WebRTC disabled.
      </p>
      <div style="margin-top:1rem;">
        <a class="button primary" href="/downloads/arrai-browser-arm64.apk" download="ARRAI-Browser-v1.0.0-arm64.apk">⬇ Download ARRAI Browser APK (arm64-v8a · 87 MB)</a>
      </div>
    </div>
  `;
}

function renderSearchView(tab) {
  const q = tab.data?.query || "";
  const engineKey = $b("#browserSearchSelect")?.value || "ddg";
  const targetUrl = (SEARCH_TEMPLATES[engineKey] || SEARCH_TEMPLATES.ddg).replace("%s", encodeURIComponent(q));
  const summary = tab.data?.wikiSummary;
  return `
    <div class="browser-reader-card">
      <div class="browser-reader-meta">
        <span>Private Search Launch</span>
        <a href="${esc(targetUrl)}" target="_blank" rel="noreferrer noopener" class="button primary">Open ${esc($b("#browserSearchSelect")?.selectedOptions?.[0]?.textContent || "Search")} Results ↗</a>
      </div>
      <h2>Results for “${esc(q)}”</h2>
      ${
        summary
          ? `<div class="browser-wiki-box"><small>Instant Reference Preview (Zero Trackers)</small><p>${esc(summary.extract)}</p>${summary.url ? `<button type="button" class="text-link" data-open-url="${esc(summary.url)}">Read full page in Shield Reader →</button>` : ""}</div>`
          : `<p class="browser-reader-desc">Launch your search cleanly on your chosen private engine without referral tracking headers.</p>`
      }
    </div>
  `;
}

function renderAuditView(tab) {
  const report = tab.data || {};
  return `
    <div class="browser-reader-card">
      <div class="browser-reader-meta">
        <span>Real-Time Browser Inspection</span>
        <button type="button" class="button" id="rerunAuditBtn">↻ Re-run Audit</button>
      </div>
      <h2>Privacy &amp; Leak Check</h2>
      <div class="browser-audit-grid">
        <div class="browser-audit-item"><strong>WebRTC IP Exposure</strong><span>${esc(report.webrtc || "Checking…")}</span></div>
        <div class="browser-audit-item"><strong>Global Privacy Control</strong><span>${esc(report.gpc || "Checking…")}</span></div>
        <div class="browser-audit-item"><strong>Viewport / Screen Surface</strong><span>${esc(report.screen || "Checking…")}</span></div>
        <div class="browser-audit-item"><strong>Timezone Exposed</strong><span>${esc(report.timezone || "Checking…")}</span></div>
        <div class="browser-audit-item"><strong>Cookies / Storage</strong><span>${esc(report.cookies || "Checking…")}</span></div>
        <div class="browser-audit-item"><strong>Connection Protocol</strong><span>${esc(report.protocol || location.protocol)}</span></div>
      </div>
    </div>
  `;
}

function renderHistoryView() {
  const list = getBrowserHistory();
  return `
    <div class="browser-reader-card">
      <div class="browser-reader-meta">
        <span>🕒 Browsing &amp; Search History (${list.length})</span>
        <button type="button" class="button" id="clearHistoryViewBtn">🗑 Clear All</button>
      </div>
      <h2>Your Browser History</h2>
      ${
        list.length
          ? `<div style="display:grid; gap:8px; margin-top:12px;">${list
              .map(
                (item) => `
              <button type="button" class="browser-quick-card" data-open-url="${esc(item.url)}">
                <span class="browser-quick-icon">🕒</span>
                <span style="min-width:0; text-align:left;">
                  <strong>${esc(item.title)}</strong>
                  <small style="display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${esc(item.url)} · ${esc(new Date(item.at).toLocaleString())}</small>
                </span>
              </button>`
              )
              .join("")}</div>`
          : `<p class="browser-reader-desc">No history recorded yet. Search or visit any page to see it here.</p>`
      }
    </div>
  `;
}

function renderFilesView() {
  return `
    <div class="browser-reader-card">
      <div class="browser-reader-meta">
        <span>📁 Local Files &amp; Document Reader</span>
        <label class="button primary" style="cursor:pointer;">Open File from Device <input type="file" id="browserLocalFileInput" accept="text/*,.md,.json,.csv,image/*,application/pdf" hidden /></label>
      </div>
      <h2>Open Any Local File Inside Browser</h2>
      <p class="browser-reader-desc">Inspect text files, Markdown, JSON, CSV, images, or PDFs privately without uploading them anywhere.</p>
      <div id="browserLocalFilePreview" style="margin-top:14px;"></div>
    </div>
  `;
}

function renderEmbedView(tab) {
  const meta = ARRAI_EMBED_MAP[tab.url];
  return `
    <div style="display:grid; gap:10px;">
      <div class="browser-reader-meta">
        <span>✦ Integrated App: <strong>${esc(meta?.title || tab.title)}</strong></span>
        <a href="${esc(meta?.src || "index.html")}" target="_blank" class="text-link">Open Fullscreen ↗</a>
      </div>
      <iframe class="browser-embed-frame" src="${esc(meta?.src || "index.html")}" title="${esc(meta?.title || "ARRAI App")}"></iframe>
    </div>
  `;
}

function renderViewport() {
  const tab = currentTab();
  const vp = $b("#browserViewport");
  const input = $b("#browserOmnibarInput");
  const clearBtn = $b("#clearOmnibarBtn");
  const lock = $b("#omnibarLockIcon");

  renderTabs();
  renderModeButtons();
  updateStatsBar();

  const backBtn = $b("#browserBackBtn");
  const fwdBtn = $b("#browserForwardBtn");
  if (backBtn) backBtn.disabled = !(tab.history && tab.historyIndex > 0);
  if (fwdBtn) fwdBtn.disabled = !(tab.history && tab.historyIndex < tab.history.length - 1);

  if (input) input.value = tab.url === "arrai://home" || tab.url.startsWith("arrai://") ? "" : tab.url;
  if (clearBtn) clearBtn.hidden = !input?.value;
  if (lock) lock.textContent = tab.kind === "onion" ? "🧅" : "🔒";

  if (!vp) return;
  if (tab.kind === "home") vp.innerHTML = renderHomeView();
  else if (tab.kind === "history") vp.innerHTML = renderHistoryView();
  else if (tab.kind === "files") vp.innerHTML = renderFilesView();
  else if (tab.kind === "embed") vp.innerHTML = renderEmbedView(tab);
  else if (tab.kind === "onion") vp.innerHTML = renderOnionNoticeView(tab);
  else if (tab.kind === "search") vp.innerHTML = renderSearchView(tab);
  else if (tab.kind === "audit") vp.innerHTML = renderAuditView(tab);
  else if (tab.kind === "error") {
    vp.innerHTML = `<div class="browser-reader-card"><h3>Notice</h3><p>${esc(tab.data?.message || "Could not load site.")}</p><a class="button primary" href="${esc(tab.url)}" target="_blank" rel="noreferrer noopener">Open Cleaned Link Directly ↗</a></div>`;
  } else {
    vp.innerHTML = renderReaderView(tab);
  }
}

function pushTabHistory(tab, url) {
  if (!Array.isArray(tab.history)) {
    tab.history = ["arrai://home"];
    tab.historyIndex = 0;
  }
  if (tab.history[tab.historyIndex] !== url) {
    tab.history = tab.history.slice(0, tab.historyIndex + 1);
    tab.history.push(url);
    tab.historyIndex = tab.history.length - 1;
  }
}

async function navigate(raw, skipHistoryPush = false) {
  const tab = currentTab();
  const trimmed = String(raw || "").trim();

  if (trimmed === "arrai://history") {
    tab.title = "History";
    tab.url = trimmed;
    tab.kind = "history";
    if (!skipHistoryPush) pushTabHistory(tab, trimmed);
    setStatus("Showing browsing & search history.");
    renderViewport();
    return;
  }
  if (trimmed === "arrai://files") {
    tab.title = "Files";
    tab.url = trimmed;
    tab.kind = "files";
    if (!skipHistoryPush) pushTabHistory(tab, trimmed);
    setStatus("Local file viewer ready.");
    renderViewport();
    return;
  }
  if (ARRAI_EMBED_MAP[trimmed]) {
    tab.title = ARRAI_EMBED_MAP[trimmed].title;
    tab.url = trimmed;
    tab.kind = "embed";
    if (!skipHistoryPush) pushTabHistory(tab, trimmed);
    setStatus(`Opened ${tab.title} inside ARRAI Browser.`);
    renderViewport();
    return;
  }

  const res = sanitizeInput(raw);

  if (res.upgraded) state.stats.https += 1;
  if (res.stripped) state.stats.params += res.stripped;

  if (res.kind === "home") {
    tab.title = "ARRAI Start";
    tab.url = "arrai://home";
    tab.kind = "home";
    tab.data = null;
    if (!skipHistoryPush) pushTabHistory(tab, "arrai://home");
    setStatus("Shield Mode ready.");
    renderViewport();
    return;
  }

  if (res.kind === "onion") {
    state.mode = "onion";
    tab.title = ".onion Link";
    tab.url = res.url;
    tab.kind = "onion";
    tab.data = null;
    if (!skipHistoryPush) pushTabHistory(tab, res.url);
    recordBrowserHistory(".onion Link", res.url);
    setStatus("Onion address isolated. Native ARRAI Browser Android app required for Tor routing.");
    renderViewport();
    return;
  }

  if (res.kind === "search") {
    tab.title = `Search: ${res.query.slice(0, 18)}`;
    tab.url = res.query;
    tab.kind = "search";
    tab.data = { query: res.query, wikiSummary: null };
    if (!skipHistoryPush) pushTabHistory(tab, res.query);
    recordBrowserHistory(`Search: ${res.query}`, res.query);
    setStatus(`Prepared private search for “${res.query}”. Checking instant reference…`);
    renderViewport();

    try {
      const api = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(res.query.replace(/\s+/g, "_"))}`;
      const wRes = await fetch(api);
      if (wRes.ok) {
        const wData = await wRes.json();
        if (wData.extract) {
          tab.data.wikiSummary = { extract: wData.extract, url: wData.content_urls?.desktop?.page || "" };
          renderViewport();
        }
      }
    } catch {}
    return;
  }

  tab.url = res.url;
  tab.title = new URL(res.url).hostname;
  if (!skipHistoryPush) pushTabHistory(tab, res.url);
  recordBrowserHistory(tab.title, res.url);
  setStatus(`Fetching ${tab.title} cleanly without trackers…`);
  $b("#browserViewport").innerHTML = '<div class="browser-reader-card"><p>Loading sanitized reader view…</p></div>';

  try {
    const response = await fetch("/api/browser", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: res.url }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      tab.kind = "error";
      tab.data = { message: payload.error || "Could not load clean reader view." };
      setStatus(payload.error || "Could not load clean reader view.");
    } else {
      tab.kind = "reader";
      tab.title = (payload.title || tab.title).slice(0, 24);
      tab.data = payload;
      state.stats.trackers += Number(payload.trackersFound) || 0;
      setStatus(`Loaded ${res.url}${res.upgraded ? " (HTTPS upgraded)" : ""}${res.stripped ? ` · ${res.stripped} tracker params stripped` : ""}`);
    }
  } catch {
    tab.kind = "error";
    tab.data = { message: "Network unavailable for clean reader proxy." };
    setStatus("Clean reader proxy unavailable.");
  }
  renderViewport();
}

async function runLeakAudit() {
  const tab = currentTab();
  tab.title = "Leak Audit";
  tab.url = "arrai://leak-audit";
  tab.kind = "audit";
  tab.data = {
    webrtc: "Testing ICE candidates…",
    gpc: navigator.globalPrivacyControl ? "Enabled (true)" : "Not enabled in current browser",
    screen: `${window.screen.width}×${window.screen.height} (window ${window.innerWidth}×${window.innerHeight})`,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Unknown",
    cookies: navigator.cookieEnabled ? "Cookies enabled" : "Cookies disabled",
    protocol: `${location.protocol} (${location.hostname})`,
  };
  setStatus("Running live WebRTC & surface audit on your current browser…");
  renderViewport();

  let webrtcStatus = "Protected / Unavailable";
  if (typeof RTCPeerConnection !== "undefined") {
    try {
      const pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
      const foundIps = new Set();
      pc.createDataChannel("audit");
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, 1400);
        pc.onicecandidate = (ev) => {
          if (!ev.candidate) {
            clearTimeout(timer);
            resolve();
            return;
          }
          const m = ev.candidate.candidate.match(/(\d{1,3}(?:\.\d{1,3}){3}|[a-f0-9:]+:+[a-f0-9]+)/i);
          if (m && !m[1].endsWith(".local")) foundIps.add(m[1]);
        };
      });
      pc.close();
      webrtcStatus = foundIps.size
        ? `Public/ICE address visible (${[...foundIps].join(", ")})`
        : "No raw local IP leaked (mDNS/masked)";
    } catch {
      webrtcStatus = "Blocked by browser policy";
    }
  }
  tab.data.webrtc = webrtcStatus;
  setStatus("Browser privacy audit complete.");
  renderViewport();
}

// Event bindings
$b("#browserOmnibarForm")?.addEventListener("submit", (e) => {
  e.preventDefault();
  navigate($b("#browserOmnibarInput")?.value || "arrai://home");
});

$b("#clearOmnibarBtn")?.addEventListener("click", () => {
  const input = $b("#browserOmnibarInput");
  if (input) {
    input.value = "";
    input.focus();
    $b("#clearOmnibarBtn").hidden = true;
  }
});

$b("#browserOmnibarInput")?.addEventListener("input", (e) => {
  const clearBtn = $b("#clearOmnibarBtn");
  if (clearBtn) clearBtn.hidden = !e.target.value;
});

$b("#newBrowserTabBtn")?.addEventListener("click", () => {
  const id = `tab-${Date.now()}`;
  state.tabs.push({ id, title: "ARRAI Start", url: "arrai://home", kind: "home", data: null });
  state.activeTabId = id;
  renderViewport();
});

$b("#browserTabStrip")?.addEventListener("click", (e) => {
  const sel = e.target.closest("[data-select-tab]");
  if (sel) {
    state.activeTabId = sel.dataset.selectTab;
    renderViewport();
    return;
  }
  const close = e.target.closest("[data-close-tab]");
  if (close) {
    const id = close.dataset.closeTab;
    state.tabs = state.tabs.filter((t) => t.id !== id);
    if (!state.tabs.length) {
      state.tabs.push({ id: "tab-1", title: "ARRAI Start", url: "arrai://home", kind: "home", data: null });
    }
    if (!state.tabs.some((t) => t.id === state.activeTabId)) {
      state.activeTabId = state.tabs[state.tabs.length - 1].id;
    }
    renderViewport();
  }
});

document.querySelectorAll(".browser-mode-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.mode = btn.dataset.mode;
    const tab = currentTab();
    if (state.mode === "onion" && tab.kind === "home") {
      setStatus("Onion Mode selected. Native ARRAI Browser Android app routes .onion links via Tor.");
    } else {
      setStatus("Shield Mode active.");
    }
    renderViewport();
  });
});

$b("#browserViewport")?.addEventListener("click", (e) => {
  if (e.target.closest("#browserGoogleSignInBtn")) {
    window.arraiSupabase?.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/browser.html` },
    });
    return;
  }
  if (e.target.closest("#clearHistoryViewBtn")) {
    try { localStorage.removeItem(HISTORY_KEY); } catch {}
    renderViewport();
    window.cuteNotice?.("Browser history cleared.");
    return;
  }
  const quick = e.target.closest("[data-open-url]");
  if (quick) {
    navigate(quick.dataset.openUrl);
    return;
  }
  if (e.target.closest("#startAuditBtn") || e.target.closest("#rerunAuditBtn")) {
    runLeakAudit();
  }
});

$b("#browserViewport")?.addEventListener("change", (e) => {
  if (e.target.id !== "browserLocalFileInput") return;
  const file = e.target.files?.[0];
  const preview = $b("#browserLocalFilePreview");
  if (!file || !preview) return;
  const objUrl = URL.createObjectURL(file);
  if (file.type.startsWith("image/")) {
    preview.innerHTML = `<img src="${objUrl}" alt="${esc(file.name)}" style="max-width:100%; max-height:480px; border-radius:12px;" />`;
  } else if (file.type === "application/pdf") {
    preview.innerHTML = `<iframe src="${objUrl}" style="width:100%; height:520px; border:0; border-radius:12px;"></iframe>`;
  } else {
    const reader = new FileReader();
    reader.onload = () => {
      preview.innerHTML = `<pre style="white-space:pre-wrap; padding:14px; border-radius:12px; background:#08101d; border:1px solid var(--line); max-height:460px; overflow:auto; color:#e2e8f0; font-size:0.84rem;">${esc(reader.result)}</pre>`;
    };
    reader.readAsText(file);
  }
});

$b("#browserBackBtn")?.addEventListener("click", () => {
  const tab = currentTab();
  if (tab.history && tab.historyIndex > 0) {
    tab.historyIndex -= 1;
    navigate(tab.history[tab.historyIndex], true);
  }
});
$b("#browserForwardBtn")?.addEventListener("click", () => {
  const tab = currentTab();
  if (tab.history && tab.historyIndex < tab.history.length - 1) {
    tab.historyIndex += 1;
    navigate(tab.history[tab.historyIndex], true);
  }
});
$b("#browserReloadBtn")?.addEventListener("click", () => navigate(currentTab().url, true));
$b("#browserHomeBtn")?.addEventListener("click", () => navigate("arrai://home"));

const menuBtn = $b("#browserMenuBtn");
const menuDrop = $b("#browserMenuDropdown");
menuBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  const next = menuDrop.hidden;
  menuDrop.hidden = !next;
  menuBtn.setAttribute("aria-expanded", String(next));
});
menuDrop?.addEventListener("click", (e) => {
  const tabBtn = e.target.closest("[data-arrai-tab]");
  if (tabBtn) {
    menuDrop.hidden = true;
    navigate(tabBtn.dataset.arraiTab);
    return;
  }
  if (e.target.closest("#browserMenuClearHist")) {
    try { localStorage.removeItem(HISTORY_KEY); } catch {}
    menuDrop.hidden = true;
    if (currentTab()?.kind === "history") renderViewport();
    window.cuteNotice?.("Browser history cleared.");
  }
});
document.addEventListener("click", (e) => {
  if (menuDrop && !menuDrop.hidden && !menuDrop.contains(e.target) && e.target !== menuBtn) {
    menuDrop.hidden = true;
  }
});

$b("#runLeakAuditBtn")?.addEventListener("click", runLeakAudit);
$b("#openOnionGuideBtn")?.addEventListener("click", () => {
  navigate("duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad.onion/");
});

const initialQuery = new URLSearchParams(location.search).get("q");
if (initialQuery) navigate(initialQuery);
else renderViewport();

// Re-render ARRAI Account Pass once auth resolves
window.arraiAuth?.then(() => {
  if (currentTab()?.kind === "home") renderViewport();
}).catch(() => {});

// All-OS Auto-Detection & Recommended Download Highlight
(() => {
  const ua = navigator.userAgent || "";
  const detected = /android/i.test(ua) ? "android" : /iphone|ipad|macintosh|mac os/i.test(ua) ? "mac" : /linux/i.test(ua) ? "linux" : "windows";
  document.querySelectorAll(".browser-os-card").forEach((card) => {
    const isRec = card.dataset.os === detected;
    card.classList.toggle("is-recommended", isRec);
    const badge = card.querySelector(".browser-rec-tag");
    if (badge) badge.hidden = !isRec;
  });

  const downloadTextFile = (filename, content) => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  };

  $b("#dlLinuxBtn")?.addEventListener("click", () => {
    downloadTextFile(
      "arrai-browser.desktop",
      `[Desktop Entry]\nName=ARRAI Browser\nComment=ARRAI Privacy & Multiverse Browser\nExec=xdg-open https://www.arrai.in/browser.html\nTerminal=false\nType=Application\nCategories=Network;WebBrowser;\n`
    );
    window.cuteNotice?.("Downloaded arrai-browser.desktop for Linux!");
  });

  $b("#dlWindowsBtn")?.addEventListener("click", () => {
    downloadTextFile(
      "ARRAI-Browser.url",
      `[InternetShortcut]\nURL=https://www.arrai.in/browser.html\n`
    );
    window.cuteNotice?.("Downloaded ARRAI-Browser.url shortcut! You can also click Install App in your browser bar.");
  });

  $b("#dlMacBtn")?.addEventListener("click", () => {
    window.cuteNotice?.("Tip: Use Share → Add to Home Screen (iOS) or File → Add to Dock (macOS Safari) to run ARRAI Browser as a standalone app!");
  });
})();

// Built-in Crash Telemetry & User Feedback Reporter
(() => {
  const recentErrors = [];
  window.addEventListener("error", (e) => {
    recentErrors.push(`${e.message || "Error"} (${e.lineno || 0})`);
  });
  window.addEventListener("unhandledrejection", (e) => {
    recentErrors.push(`Promise: ${e.reason?.message || String(e.reason || "rejected")}`);
  });

  const diagEl = $b("#fbDiagPreview");
  const uaShort = /android/i.test(navigator.userAgent) ? "Android" : /linux/i.test(navigator.userAgent) ? "Linux" : /win/i.test(navigator.userAgent) ? "Windows" : "macOS/iOS";
  if (diagEl) diagEl.textContent = `Diag: ${uaShort} · ${window.innerWidth}x${window.innerHeight} · Mode: ${state.mode}`;

  $b("#browserFeedbackForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const cat = $b("#fbCategory")?.value || "bug";
    const summary = $b("#fbSummary")?.value.trim();
    const details = $b("#fbDetails")?.value.trim();
    if (!summary) return;

    const btn = e.currentTarget.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = "Sending…";
    const payloadText = `[BROWSER FEEDBACK:${cat}] ${summary}\n${details || ""}\nEnv: ${uaShort} ${window.innerWidth}x${window.innerHeight} Mode=${state.mode}\nErrors: ${recentErrors.slice(-3).join(" | ") || "None"}`;

    try {
      const auth = await window.arraiAuth.catch(() => null);
      if (auth?.isAuthenticated && window.arraiSupabase) {
        await window.arraiSupabase.from("posts").insert({
          author_id: auth.user.id,
          body: payloadText.slice(0, 490),
        }).catch(() => {});
      }
      const list = JSON.parse(localStorage.getItem("arrai_browser_feedback") || "[]");
      list.unshift({ cat, summary, details, at: new Date().toISOString() });
      localStorage.setItem("arrai_browser_feedback", JSON.stringify(list.slice(0, 20)));
      e.currentTarget.reset();
      window.cuteNotice?.("Feedback & diagnostics sent! Thank you for helping improve ARRAI Browser ✨");
    } catch {
      window.cuteNotice?.("Saved locally! You can also message Abhishek via Contact.", "warning");
    } finally {
      btn.disabled = false;
      btn.textContent = "Send Feedback to Owner ↗";
    }
  });
})();
