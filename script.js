if (location.pathname.endsWith(".html") && location.hostname !== "localhost") {
  const cleanPath = location.pathname === "/index.html" ? "/" : location.pathname.slice(0, -5);
  try { history.replaceState(null, "", cleanPath + location.search + location.hash); } catch {}
}

// Enforce native app feel: lock viewport zoom & prevent accidental browser pinch/overscroll
(() => {
  let vp = document.querySelector('meta[name="viewport"]');
  if (!vp) {
    vp = document.createElement("meta");
    vp.name = "viewport";
    document.head.append(vp);
  }
  vp.content = "width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover";
  document.documentElement.classList.add("arrai-native-shell");
  document.addEventListener("gesturestart", (e) => e.preventDefault(), { passive: false });
})();

const button = document.querySelector(".menu-button"),
  nav = document.querySelector("header nav");
let deferredInstallPrompt;
// Friendly, app-style confirmations used across the site.
window.cuteConfirm = (message, { title = "Are you sure?", danger = false } = {}) => new Promise((resolve) => {
  const overlay = document.createElement("div");
  overlay.className = "cute-dialog-backdrop";
  overlay.innerHTML = `<section class="cute-dialog ${danger ? "is-danger" : ""}" role="dialog" aria-modal="true" aria-label="${title}">
    <div class="cute-dialog-sparkle">✦</div><h3>${title}</h3><p>${message}</p>
    <div class="cute-dialog-actions"><button type="button" class="button cute-cancel">No, go back</button><button type="button" class="button primary cute-ok">Yes, continue</button></div>
  </section>`;
  document.body.append(overlay);
  const close = (value) => { overlay.classList.add("is-closing"); setTimeout(() => overlay.remove(), 180); resolve(value); };
  overlay.querySelector(".cute-cancel").addEventListener("click", () => close(false));
  overlay.querySelector(".cute-ok").addEventListener("click", () => close(true));
  overlay.addEventListener("click", (event) => { if (event.target === overlay) close(false); });
  overlay.querySelector(".cute-ok").focus();
});
window.cuteNotice = (message, type = "success") => {
  const notice = document.createElement("div"); notice.className = `cute-notice ${type}`; notice.textContent = message;
  document.body.append(notice); requestAnimationFrame(() => notice.classList.add("show"));
  setTimeout(() => { notice.classList.remove("show"); setTimeout(() => notice.remove(), 220); }, 3200);
};
if (!document.querySelector('link[rel="manifest"]')) { const manifest = document.createElement("link"); manifest.rel = "manifest"; manifest.href = "/manifest.webmanifest"; document.head.append(manifest); }
if (!window.__arraiXmasLoaded && !document.querySelector('script[src*="christmas.js"]')) {
  const xmasScript = document.createElement("script");
  xmasScript.src = "christmas.js";
  xmasScript.defer = true;
  document.head.append(xmasScript);
}
const appleIcon = document.querySelector('link[rel="apple-touch-icon"]') || document.createElement("link");
appleIcon.rel = "apple-touch-icon";
appleIcon.href = "/assets/apple-touch-icon.png";
if (!appleIcon.isConnected) document.head.append(appleIcon);
const installDismissKey = "arrai-install-dismissed";
const installShownKey = "arrai-install-shown-count";
let installPopupTimer;
const isStandaloneMode = () =>
  window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
const closeInstallPopup = (popup, persistDismiss = true) => {
  if (persistDismiss) {
    try { localStorage.setItem(installDismissKey, "1"); } catch {}
  }
  if (!popup) return;
  popup.classList.remove("show");
  setTimeout(() => popup.remove(), 240);
};
const showInstallPopup = () => {
  if (
    !deferredInstallPrompt ||
    isStandaloneMode() ||
    document.body.classList.contains("auth-page") ||
    document.querySelector(".install-popup")
  ) return;
  try {
    if (localStorage.getItem(installDismissKey)) return;
    const shown = Number(localStorage.getItem(installShownKey) || 0);
    if (shown >= 1) return;
    localStorage.setItem(installShownKey, String(shown + 1));
  } catch { return; }

  const popup = document.createElement("aside");
  popup.className = "install-popup";
  popup.setAttribute("role", "dialog");
  popup.setAttribute("aria-label", "Install ARRAI app");
  popup.innerHTML = `
    <button type="button" class="install-popup-close" aria-label="Dismiss install prompt">×</button>
    <div class="install-popup-head">
      <img src="/assets/icon-192.png" alt="" width="40" height="40" />
      <div>
        <strong>Install ARRAI App</strong>
        <p>Open faster from your home screen with full app experience.</p>
      </div>
    </div>
    <div class="install-popup-actions">
      <button type="button" class="button install-popup-later">Not now</button>
      <button type="button" class="button primary install-popup-confirm">Install App ↗</button>
    </div>`;
  document.body.append(popup);
  requestAnimationFrame(() => popup.classList.add("show"));

  const autoTimer = setTimeout(() => closeInstallPopup(popup, false), 20000);
  popup.querySelector(".install-popup-close").addEventListener("click", () => {
    clearTimeout(autoTimer);
    closeInstallPopup(popup, true);
  });
  popup.querySelector(".install-popup-later").addEventListener("click", () => {
    clearTimeout(autoTimer);
    closeInstallPopup(popup, true);
  });
  popup.querySelector(".install-popup-confirm").addEventListener("click", async () => {
    clearTimeout(autoTimer);
    if (!deferredInstallPrompt) return closeInstallPopup(popup, true);
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice.catch(() => null);
    deferredInstallPrompt = null;
    closeInstallPopup(popup, true);
  });
};
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  clearTimeout(installPopupTimer);
  installPopupTimer = setTimeout(showInstallPopup, 6000);
});
window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  clearTimeout(installPopupTimer);
  closeInstallPopup(document.querySelector(".install-popup"), true);
});
const ARRAI_APP_VERSION = "2026.12.29-v51";
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").then((reg) => {
      reg.update?.().catch(() => {});
    }).catch(() => {});
    try { localStorage.setItem("arrai_app_version", ARRAI_APP_VERSION); } catch {}
  });
}
nav?.querySelector("[data-install-app]")?.remove();
const headerEl = document.querySelector("header");
const ensureHeaderActions = () => {
  if (!headerEl) return null;
  let actions = headerEl.querySelector(".header-actions");
  if (!actions) {
    actions = document.createElement("div");
    actions.className = "header-actions";
    if (button && button.parentElement === headerEl) headerEl.insertBefore(actions, button);
    else headerEl.append(actions);
  }
  return actions;
};
const navSlug = () => {
  const raw = (location.pathname.split("/").pop() || "index").replace(/\.html$/, "") || "index";
  if (raw === "story-chapter" || raw === "story-character") return "stories";
  if (raw === "services") return "projects";
  return raw;
};
const syncSiteNavigation = () => {
  if (!nav || !nav.querySelector('[href="community.html"], [href="projects.html"]')) return;
  const primaryNavItems = [
    { href: "index.html", label: "Home" },
    { href: "esewa.html", label: "शान ई-सेवा", accent: "eseva" },
    { href: "detective.html", label: "Detective" },
    { href: "payment.html", label: "Payment" },
    { href: "stories.html", label: "Stories" },
    { href: "gallery.html", label: "Gallery" },
    { href: "community.html", label: "Community" },
    { href: "/dm", match: '[href="dm.html"], [href="/dm"]', label: "DM" },
    { href: "projects.html", label: "Work" },
  ];
  const moreNavItems = [
    { href: "music.html", label: "Music" },
    { href: "chess.html", label: "Chess" },
    { href: "track.html", label: "Track E-Seva" },
    { href: "about.html", label: "About" },
    { href: "contact.html", label: "Contact" },
  ];
  const currentSlug = navSlug();
  const buildLink = (item) => {
    const link = document.createElement("a");
    link.href = item.href;
    link.textContent = item.label;
    if (item.accent === "eseva") link.style.cssText = "color:#f59e0b;font-weight:700;";
    const targetSlug = item.href.split("?")[0].split("#")[0].replace(/^\//, "").replace(/\.html$/, "");
    if (targetSlug === currentSlug) link.classList.add("active");
    return link;
  };
  nav.replaceChildren();
  primaryNavItems.forEach((item) => nav.append(buildLink(item)));

  const moreWrap = document.createElement("div");
  moreWrap.className = "nav-more";
  const moreBtn = document.createElement("button");
  moreBtn.type = "button";
  moreBtn.className = "nav-more-btn";
  moreBtn.setAttribute("aria-expanded", "false");
  moreBtn.setAttribute("aria-haspopup", "true");
  moreBtn.textContent = "More ▾";
  const moreMenu = document.createElement("div");
  moreMenu.className = "nav-more-menu";
  moreMenu.setAttribute("role", "menu");
  let moreHasActive = false;
  moreNavItems.forEach((item) => {
    const link = buildLink(item);
    if (link.classList.contains("active")) moreHasActive = true;
    moreMenu.append(link);
  });
  if (moreHasActive) moreBtn.classList.add("active");
  moreWrap.append(moreBtn, moreMenu);
  nav.append(moreWrap);

  const setMoreOpen = (open) => {
    moreWrap.classList.toggle("open", open);
    moreBtn.setAttribute("aria-expanded", String(open));
  };
  moreBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    setMoreOpen(!moreWrap.classList.contains("open"));
  });
  document.addEventListener("click", (event) => {
    if (moreWrap.classList.contains("open") && !moreWrap.contains(event.target)) setMoreOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && moreWrap.classList.contains("open")) setMoreOpen(false);
  });
};
syncSiteNavigation();
const ownerEmail = "abhishekrai6897@gmail.com";
const avatarFallback = (name) => `https://ui-avatars.com/api/?name=${encodeURIComponent(name || "AR")}&background=38bdf8&color=0f172a&bold=true`;
const makeAccountLink = (user, profile = {}) => {
  const account = document.createElement("a");
  const name = String(profile.display_name || user?.name || user?.email?.split("@")[0] || "Account").trim();
  const isVerified = Boolean(profile.blue_tick || profile.is_vip || profile.community_role === "owner" || user?.email?.toLowerCase() === ownerEmail);
  account.href = "profile.html";
  account.className = "nav-account";
  account.title = name;
  account.setAttribute("aria-label", `Open ${name}'s profile`);
  const image = document.createElement("img");
  image.src = profile.avatar_url || user?.avatarUrl || avatarFallback(name);
  image.alt = "";
  image.addEventListener("error", () => { image.src = avatarFallback(name); }, { once: true });
  const label = document.createElement("span");
  label.textContent = name;
  account.append(image, label);
  if (isVerified) {
    const tick = document.createElement("span");
    tick.className = "verified blue";
    tick.title = "Verified";
    tick.textContent = "✓";
    account.append(tick);
  }
  return account;
};
const loadNavigationProfile = async (user) => {
  if (!window.arraiSupabase || !user?.id) return {};
  const { data } = await window.arraiSupabase.from("profiles").select("username, display_name, avatar_url, blue_tick, gold_tick, community_role").eq("id", user.id).maybeSingle();
  if (data) {
    const existingMeta = (() => { try { return JSON.parse(localStorage.getItem(`arrai_wallet_meta_${user.id}`) || "null"); } catch { return null; } })();
    if (!existingMeta?.active) {
      const uname = (data.username || user.email?.split("@")[0] || "member").toLowerCase().replace(/[^a-z0-9_]/g, "");
      const defaultWallet = {
        active: true,
        address: `${uname}@arrai`,
        pin: "0000",
        email: user.email || "",
        balanceMinor: 0,
        createdAt: new Date().toISOString(),
      };
      try { localStorage.setItem(`arrai_wallet_meta_${user.id}`, JSON.stringify(defaultWallet)); } catch {}
    }
    window.arraiRefreshHeaderWallet?.();
  }
  return data || {};
};
const updateNavigationForUser = ({ isAuthenticated, user }) => {
  if (!nav) return;
  const actions = ensureHeaderActions();
  const isOwnerUser = user?.email?.toLowerCase() === ownerEmail;
  nav.querySelectorAll('[href="auth.html"], .nav-account, .nav-logout, .mobile-only-nav').forEach((el) => el.remove());
  if (actions) actions.replaceChildren();

  if (isAuthenticated) {
    if (isOwnerUser) {
      if (actions) {
        const ownerLink = document.createElement("a");
        ownerLink.href = "owner.html";
        ownerLink.className = "nav-owner-link";
        ownerLink.textContent = "Owner Studio";
        if (navSlug() === "owner") ownerLink.classList.add("active");
        actions.append(ownerLink);
      }
      if (!nav.querySelector('[href="owner.html"]')) {
        const mobileOwner = document.createElement("a");
        mobileOwner.href = "owner.html";
        mobileOwner.className = "mobile-only-nav";
        mobileOwner.textContent = "Owner Studio";
        nav.append(mobileOwner);
      }
    }
    const buildLogout = (className) => {
      const logout = document.createElement("button");
      logout.type = "button";
      logout.className = className;
      logout.textContent = "Logout";
      logout.addEventListener("click", () => window.logout?.());
      return logout;
    };
    if (actions) {
      actions.prepend(makeAccountLink(user, {}));
      const renderHeaderWalletPill = () => {
        actions.querySelector(".header-wallet-wrap")?.remove();
        try {
          const wData = JSON.parse(localStorage.getItem(`arrai_wallet_meta_${user.id}`) || "null");
          if (!wData?.active) return;
          const wrapPill = document.createElement("span");
          wrapPill.className = "header-wallet-wrap";
          wrapPill.style.cssText = "position:relative; display:inline-flex; align-items:center;";
          const wPill = document.createElement("span");
          wPill.className = "header-wallet-pill";
          const balHidden = localStorage.getItem("arrai_wallet_hide") === "1";
          const balText = `₹${((Number(wData.balanceMinor) || 0) / 100).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
          wPill.innerHTML = `<button type="button" class="hw-trigger" style="background:none;border:none;color:inherit;font:inherit;cursor:pointer;padding:0;display:inline-flex;align-items:center;gap:4px;"><span class="hw-amt">${balHidden ? "₹•••" : balText}</span></button><button type="button" class="header-wallet-eye" title="Hide / Show Balance">👁️</button>`;

          const pop = document.createElement("div");
          pop.hidden = true;
          pop.style.cssText = "position:absolute; top:calc(100% + 8px); right:0; min-width:190px; padding:8px; border-radius:14px; background:rgba(15,23,42,0.98); border:1px solid rgba(56,189,248,0.35); box-shadow:0 16px 40px rgba(0,0,0,0.55); display:grid; gap:6px; z-index:9999;";
          pop.innerHTML = `
            <a href="/payment#send" class="button" style="justify-content:flex-start; padding:7px 10px; font-size:0.8rem;">💸 Send Money</a>
            <a href="/payment#add" class="button" style="justify-content:flex-start; padding:7px 10px; font-size:0.8rem;">💳 Add Money</a>
            <a href="/payment#withdraw" class="button" style="justify-content:flex-start; padding:7px 10px; font-size:0.8rem;">🏦 Withdraw</a>
            <a href="/payment" class="button primary" style="justify-content:center; padding:7px 10px; font-size:0.78rem;">Open Wallet ↗</a>
          `;
          pop.style.display = "none";

          wPill.querySelector(".hw-trigger")?.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            const isHidden = pop.style.display === "none";
            pop.style.display = isHidden ? "grid" : "none";
            pop.hidden = !isHidden;
          });
          document.addEventListener("click", (ev) => {
            if (!wrapPill.contains(ev.target)) {
              pop.style.display = "none";
              pop.hidden = true;
            }
          });
          wPill.querySelector(".header-wallet-eye")?.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            const nextHide = localStorage.getItem("arrai_wallet_hide") !== "1";
            localStorage.setItem("arrai_wallet_hide", nextHide ? "1" : "0");
            wPill.querySelector(".hw-amt").textContent = nextHide ? "₹•••" : balText;
          });

          wrapPill.append(wPill, pop);
          const logoutNode = actions.querySelector(".nav-logout");
          if (logoutNode) actions.insertBefore(wrapPill, logoutNode);
          else actions.append(wrapPill);
        } catch {}
      };
      window.arraiRefreshHeaderWallet = renderHeaderWalletPill;
      renderHeaderWalletPill();
      actions.append(buildLogout("nav-logout"));
    } else {
      nav.append(makeAccountLink(user, {}), buildLogout("nav-logout"));
    }
    nav.append(buildLogout("nav-logout mobile-only-nav"));

    loadNavigationProfile(user).catch(() => ({})).then((profile) => {
      if (actions) {
        actions.querySelector(".nav-account")?.replaceWith(makeAccountLink(user, profile));
      } else {
        nav.querySelector(".nav-account")?.replaceWith(makeAccountLink(user, profile));
      }
    });
    const welcomeKey = `arrai-welcome-${user?.id || user?.email}`;
    if (!sessionStorage.getItem(welcomeKey) && !document.body.classList.contains("auth-page")) {
      sessionStorage.setItem(welcomeKey, "1");
      const welcome = document.createElement("section");
      welcome.className = "prince-welcome";
      welcome.innerHTML = `<div><button type="button" aria-label="Close welcome">×</button><span>✦</span><p>${isOwnerUser ? "Owner Session" : "Welcome back"}</p><h2>${isOwnerUser ? "Abhishek Rai" : user?.name || "Member"}</h2><small>${isOwnerUser ? "Owner access verified across arrai.in." : "You are signed in to arrai.in."}</small></div>`;
      document.body.append(welcome);
      welcome.querySelector("button").addEventListener("click", () => welcome.remove());
      setTimeout(() => welcome.remove(), 4200);
    }
  } else if (!document.body.classList.contains("auth-page")) {
    const buildLogin = (className) => {
      const authLink = document.createElement("a");
      authLink.href = "auth.html";
      authLink.className = className;
      authLink.textContent = "Login";
      return authLink;
    };
    if (actions) actions.append(buildLogin("nav-login-pill"));
    nav.append(buildLogin("mobile-only-nav"));
  }
};
if (window.arraiAuth) window.arraiAuth.then(updateNavigationForUser).catch(() => updateNavigationForUser({ isAuthenticated: false }));
else updateNavigationForUser({ isAuthenticated: false });
window.hideBrokenImages = (root = document) => {
  root.querySelectorAll("img.post-image, .profile-page-posts img, .profile-posts img").forEach((img) => {
    if (img.dataset.errorBound) return;
    img.dataset.errorBound = "1";
    const hide = () => img.remove();
    if (img.complete && img.naturalWidth === 0) hide();
    else img.addEventListener("error", hide, { once: true });
  });
};
const communityPreview = document.querySelector("#communityPreview");
if (communityPreview && window.arraiSupabase) {
  const loadCommunityPreview = async () => {
    const auth = window.arraiAuth ? await window.arraiAuth.catch(() => ({ isAuthenticated: false })) : { isAuthenticated: false };
    const { data: posts } = await window.arraiSupabase
      .from("posts")
      .select("body, image_url, created_at, author_id, profiles!posts_author_id_fkey(display_name, username, privacy)")
      .order("created_at", { ascending: false })
      .limit(16);
    const visiblePosts = (posts || [])
      .filter((item) => item.profiles?.privacy === "public" || (auth.isAuthenticated && item.author_id === auth.user?.id))
      .slice(0, 8);
    if (!visiblePosts.length) return;
    const safe = (value) => { const e = document.createElement("div"); e.textContent = value || ""; return e.innerHTML; };
    const container = document.querySelector("#communityPreviewPost");
    if (!container) return;
    container.innerHTML = visiblePosts.map((post) => {
      const imageUrl = String(post.image_url || "").trim();
      return `<article class="home-update"><p class="eyebrow">@${safe(post.profiles?.username || "member")} · ${new Date(post.created_at).toLocaleDateString()}</p><h3>${safe(post.profiles?.display_name || "AR member")}</h3><p>${safe(post.body)}</p>${imageUrl ? `<img class="post-image" src="${safe(imageUrl)}" alt="Community update" />` : ""}</article>`;
    }).join("");
    window.hideBrokenImages(container);
    communityPreview.hidden = false;
  };
  loadCommunityPreview().catch(() => {});
}
if (button && nav) {
  const setMenuOpen = (open) => {
    nav.classList.toggle("open", open);
    button.setAttribute("aria-expanded", String(open));
    button.textContent = open ? "×" : "☰";
  };
  button.addEventListener("click", () => setMenuOpen(!nav.classList.contains("open")));
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenuOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) setMenuOpen(false);
  });
  document.addEventListener("click", (event) => {
    if (nav.classList.contains("open") && !event.target.closest("header")) setMenuOpen(false);
  });
}

// Owner-selected theme is the default across every page. VIP members may override it locally.
const applyGlobalTheme = async () => {
  if (!window.arraiSupabase) return "midnight";
  const { data } = await window.arraiSupabase.from("site_settings").select("global_theme").eq("id", "global").maybeSingle();
  const theme = data?.global_theme || "midnight";
  document.body.dataset.globalTheme = theme;
  if (!document.body.dataset.userTheme) document.body.dataset.theme = theme;
  return theme;
};
applyGlobalTheme().catch(() => {});

// Public home content is editable from Owner Studio and remains readable without login.
const loadPublicHomeContent = async () => {
  if (!document.querySelector("#founderCards") || !window.arraiSupabase) return;
  const safe = (value) => { const el = document.createElement("div"); el.textContent = value || ""; return el.innerHTML; };
  const [{ data: settings }, { data: cards }] = await Promise.all([
    window.arraiSupabase.from("site_settings").select("*").eq("id", "global").maybeSingle(),
    window.arraiSupabase.from("founder_cards").select("*").order("order_index", { ascending: true })
  ]);
  if (settings) {
    if (settings.founder_profile_id) { const { data: founderProfile } = await window.arraiSupabase.from("profiles").select("avatar_url,display_name,username").eq("id", settings.founder_profile_id).maybeSingle(); if (founderProfile) { if (founderProfile.avatar_url) settings.hero_image_url = founderProfile.avatar_url; if (!settings.founder_name) settings.founder_name = founderProfile.display_name; } }
    document.body.dataset.theme = settings.global_theme || "midnight";
    const pic = document.querySelector("#heroFounderPic"); if (pic && settings.hero_image_url) pic.src = settings.hero_image_url;
    const name = document.querySelector("#founder-title span"); if (name && settings.founder_name) name.textContent = settings.founder_name;
    const role = document.querySelector(".founder-role"); if (role && settings.founder_role) role.textContent = settings.founder_role;
    const note = document.querySelector(".founder-note"); if (note && settings.founder_note) note.textContent = settings.founder_note;
    const tags = document.querySelector(".founder-tags"); if (tags && settings.founder_tags) tags.innerHTML = String(settings.founder_tags).split(/\r?\n/).filter(Boolean).map(t => `<span>${safe(t)}</span>`).join("");
    const links = document.querySelector(".founder-connect");
    if (links && settings.founder_links) {
      const parsedLinks = String(settings.founder_links).split(/\r?\n/).map(x=>x.split("|")).filter(x=>x[0]&&x[1]);
      if (parsedLinks.length) {
        links.innerHTML = parsedLinks.map(x=>`<a href="${safe(x[1].trim())}" target="_blank" rel="noreferrer">${safe(x[0].trim())}</a>`).join("");
      }
    }
  }
  if (cards?.length) cards.forEach((card) => { const node = document.createElement("article"); node.className = "founder-card public-founder-card"; node.innerHTML = `<div class="founder-photo-frame"><img src="${safe(card.image_url || "assets/founder.jpg")}" alt="${safe(card.title)}" /></div><p class="eyebrow">Community spotlight</p><h2 class="prince-name"><span>${safe(card.title)}</span></h2><p class="founder-role">${safe(card.subtitle || "")}</p><p class="founder-note">${safe(card.description || "")}</p><div class="founder-tags">${String(card.tags || "").split(/\r?\n/).filter(Boolean).map(t=>`<span>${safe(t)}</span>`).join("")}</div><div class="founder-connect">${String(card.links || "").split(/\r?\n/).map(x=>x.split("|")).filter(x=>x[0]&&x[1]).map(x=>`<a href="${safe(x[1].trim())}" target="_blank" rel="noreferrer">${safe(x[0].trim())}</a>`).join("")}</div>`; document.querySelector("#founderCards").append(node); });
};
loadPublicHomeContent().catch(() => {});

// Owner (abhishekrai6897@gmail.com) homepage photo permission & Google avatar auto-sync
const mountOwnerHomePhotoControls = async () => {
  const founderCard = document.querySelector("#founderCards .founder-card");
  const pic = document.querySelector("#heroFounderPic");
  if (!founderCard || !pic || !window.arraiAuth || !window.arraiSupabase) return;

  try {
    const auth = await window.arraiAuth;
    const email = (auth?.user?.email || "").toLowerCase();
    if (!auth?.isAuthenticated || email !== ownerEmail) return;

    const googleAvatar = auth.user?.avatarUrl || "";
    const customLocked = localStorage.getItem("arrai-owner-custom-photo") === "1";

    const saveHeroImage = async (imageUrl) => {
      const { data: sessionData } = await window.arraiSupabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      if (!token) throw new Error("Please sign in again to save your homepage photo.");
      const res = await fetch("/api/owner", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: "update-site-settings",
          hero_image_url: imageUrl,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || `Could not save homepage photo (${res.status}).`);
    };

    // Auto-switch homepage photo to Google profile photo on owner sign-in unless custom-locked
    if (googleAvatar && !customLocked) {
      const currentSrc = pic.getAttribute("src") || "";
      if (!currentSrc || currentSrc.includes("assets/founder.jpg")) {
        pic.src = googleAvatar;
        await saveHeroImage(googleAvatar).catch(() => {});
      }
    }

    if (founderCard.querySelector(".owner-photo-controls")) return;
    const controls = document.createElement("div");
    controls.className = "owner-photo-controls";
    controls.innerHTML = `
      <input type="file" accept="image/*" class="owner-photo-input" hidden />
      <button type="button" class="owner-photo-btn owner-photo-upload">📷 Add / Change Photo</button>
      ${googleAvatar ? '<button type="button" class="owner-photo-btn owner-photo-google">🔄 Sync Google Photo</button>' : ""}
    `;
    const photoFrame = founderCard.querySelector(".founder-photo-frame");
    if (photoFrame) {
      photoFrame.insertAdjacentElement("afterend", controls);
    } else {
      founderCard.prepend(controls);
    }

    const fileInput = controls.querySelector(".owner-photo-input");
    const uploadBtn = controls.querySelector(".owner-photo-upload");
    const googleBtn = controls.querySelector(".owner-photo-google");

    uploadBtn?.addEventListener("click", () => fileInput?.click());
    fileInput?.addEventListener("change", async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      uploadBtn.disabled = true;
      uploadBtn.textContent = "Uploading…";
      try {
        const ext = (file.name.split(".").pop() || "jpg").replace(/[^a-z0-9]/gi, "").toLowerCase() || "jpg";
        const path = `${auth.user.id}/hero-${Date.now()}.${ext}`;
        const { error: upErr } = await window.arraiSupabase.storage.from("avatars").upload(path, file, { upsert: true });
        if (upErr) throw upErr;
        const { data: pub } = window.arraiSupabase.storage.from("avatars").getPublicUrl(path);
        const publicUrl = pub?.publicUrl;
        if (!publicUrl) throw new Error("Could not resolve public photo URL.");
        await saveHeroImage(publicUrl);
        pic.src = publicUrl;
        try { localStorage.setItem("arrai-owner-custom-photo", "1"); } catch {}
        window.cuteNotice?.("Homepage photo updated!");
      } catch (err) {
        window.cuteNotice?.(err?.message || "Photo upload failed.", "error");
      } finally {
        uploadBtn.disabled = false;
        uploadBtn.textContent = "📷 Add / Change Photo";
        fileInput.value = "";
      }
    });

    googleBtn?.addEventListener("click", async () => {
      if (!googleAvatar) return;
      googleBtn.disabled = true;
      try {
        await saveHeroImage(googleAvatar);
        pic.src = googleAvatar;
        try { localStorage.removeItem("arrai-owner-custom-photo"); } catch {}
        window.cuteNotice?.("Synced homepage photo with your Google account!");
      } catch (err) {
        window.cuteNotice?.(err?.message || "Could not sync Google photo.", "error");
      } finally {
        googleBtn.disabled = false;
      }
    });
  } catch {}
};
mountOwnerHomePhotoControls();

// Contact page user directory search
const contactUserForm = document.querySelector("#contactUserSearchForm");
const contactUserInput = document.querySelector("#contactUserSearchInput");
const contactUserResults = document.querySelector("#contactUserResults");
if (contactUserForm && contactUserInput && contactUserResults && window.arraiSupabase) {
  const esc = (v) => { const d = document.createElement("div"); d.textContent = v || ""; return d.innerHTML; };
  contactUserForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = contactUserInput.value.trim().replace(/^@/, "");
    if (!q) { contactUserResults.innerHTML = ""; return; }
    contactUserResults.innerHTML = '<small style="color:var(--muted);">Searching members…</small>';
    const { data, error } = await window.arraiSupabase
      .from("profiles")
      .select("id,username,display_name,bio,avatar_url,privacy,blue_tick,gold_tick,community_role")
      .or(`username.ilike.%${q}%,display_name.ilike.%${q}%`)
      .limit(9);
    if (error) {
      contactUserResults.innerHTML = '<small style="color:#fda4af;">Could not search users right now.</small>';
      return;
    }
    const visible = (data || []).filter((p) => p.privacy !== "private");
    if (!visible.length) {
      contactUserResults.innerHTML = '<small style="color:var(--muted);">No public profiles matched that username or name.</small>';
      return;
    }
    contactUserResults.innerHTML = visible.map((p) => {
      const pic = p.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(p.display_name || "AR")}&background=38bdf8&color=0f172a&bold=true`;
      const tick = (p.blue_tick || p.gold_tick || p.community_role === "owner") ? '<span class="verified blue" title="Verified">✓</span>' : "";
      return `
        <div class="social-card" style="padding:14px; display:grid; gap:8px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <img src="${esc(pic)}" alt="" width="40" height="40" style="border-radius:50%; object-fit:cover;" />
            <div style="min-width:0;">
              <strong style="display:block;">${esc(p.display_name)}${tick}</strong>
              <small style="color:var(--sky);">@${esc(p.username)}</small>
            </div>
          </div>
          <p style="margin:0; font-size:0.8rem; color:var(--muted);">${esc(p.bio || "ARRAI member")}</p>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <a class="button" href="profile.html?id=${encodeURIComponent(p.id)}" style="padding:6px 10px; font-size:0.75rem;">View Profile</a>
            <a class="button primary" href="dm.html?with=${encodeURIComponent(p.id)}" style="padding:6px 10px; font-size:0.75rem;">Message ↗</a>
          </div>
        </div>`;
    }).join("");
  });
}

const tooltip = document.createElement("div");
tooltip.className = "cute-tooltip";
tooltip.setAttribute("role", "tooltip");
document.body.append(tooltip);
const tooltipTargets = [...document.querySelectorAll("button, a")];
const tooltipText = (node) => node.dataset.cuteTip || node.getAttribute("aria-label") || node.textContent.trim().replace(/\s+/g, " ").slice(0, 72);
const placeTooltip = (node) => { const rect = node.getBoundingClientRect(); tooltip.textContent = tooltipText(node); tooltip.style.left = `${rect.left + rect.width / 2}px`; tooltip.style.top = `${Math.max(8, rect.top - 34)}px`; tooltip.classList.add("show"); };
tooltipTargets.forEach((node) => {
  node.addEventListener("mouseenter", () => placeTooltip(node));
  node.addEventListener("focus", () => placeTooltip(node));
  node.addEventListener("mouseleave", () => tooltip.classList.remove("show"));
  node.addEventListener("blur", () => tooltip.classList.remove("show"));
  node.addEventListener("touchstart", () => { placeTooltip(node); setTimeout(() => tooltip.classList.remove("show"), 1100); }, { passive: true });
});

// Soft motion follows a mouse or touch lightly, without making the page hard to read.
const softText = [...document.querySelectorAll("h1, h2, h3, p, .button, .text-link, .brand, nav a")];
softText.forEach((node, index) => { node.classList.add("soft-text"); node.dataset.softIndex = index; });
let lastSoftMotion = 0;
window.addEventListener("pointermove", (event) => {
  const now = performance.now();
  if (now - lastSoftMotion < 45) return;
  lastSoftMotion = now;
  const x = event.clientX / window.innerWidth - .5, y = event.clientY / window.innerHeight - .5;
  softText.forEach((node, index) => {
    const strength = 1.2 + (index % 4) * .45;
    node.style.setProperty("--soft-shift-x", `${(x * strength * 2).toFixed(2)}px`);
    node.style.setProperty("--soft-shift-y", `${(y * strength * 2).toFixed(2)}px`);
  });
}, { passive: true });

const typeTargets = [...document.querySelectorAll(".eyebrow")];
const writer = new IntersectionObserver((entries) => entries.forEach((entry) => {
  if (!entry.isIntersecting || entry.target.dataset.written) return;
  const node = entry.target, text = node.dataset.originalText || node.textContent.trim();
  node.dataset.written = "true"; node.dataset.originalText = text; node.textContent = ""; node.classList.add("ink-reveal");
  let index = 0;
  const type = () => { node.textContent = text.slice(0, ++index); if (index < text.length) setTimeout(type, 18); else node.classList.add("written"); };
  type(); writer.unobserve(node);
}), { threshold: .55 });
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) typeTargets.forEach((node) => writer.observe(node));

// A gentle sakura shower (toggleable from Profile & Bubble Menu) and a small sparkle trail make every page feel alive.
const SAKURA_KEY = "arrai-sakura-enabled";
window.arraiIsSakuraEnabled = () => {
  try { return localStorage.getItem(SAKURA_KEY) !== "0"; } catch { return true; }
};
const renderSakuraPetals = (enabled) => {
  document.querySelectorAll(".sakura-petal").forEach((el) => el.remove());
  if (!enabled || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const petalCount = 18;
  for (let i = 0; i < petalCount; i += 1) {
    const petal = document.createElement("span");
    petal.className = "sakura-petal";
    petal.style.left = `${Math.random() * 100}%`;
    petal.style.setProperty("--fall-time", `${9 + Math.random() * 9}s`);
    petal.style.setProperty("--fall-delay", `${-Math.random() * 16}s`);
    const sway = 30 + Math.random() * 90;
    petal.style.setProperty("--sway", `${sway}px`);
    petal.style.setProperty("--end-sway", `${-sway}px`);
    petal.style.transform = `scale(${0.65 + Math.random() * 0.8})`;
    document.body.append(petal);
  }
};
window.arraiToggleSakura = () => {
  const next = !window.arraiIsSakuraEnabled();
  try { localStorage.setItem(SAKURA_KEY, next ? "1" : "0"); } catch {}
  renderSakuraPetals(next);
  return next;
};
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  renderSakuraPetals(window.arraiIsSakuraEnabled());

  let lastSparkle = 0;
  const makeSparkle = (x, y, burst = false) => {
    const now = Date.now();
    if (!burst && now - lastSparkle < 65) return;
    lastSparkle = now;
    const sparkle = document.createElement("span");
    sparkle.className = "cursor-sparkle";
    sparkle.textContent = Math.random() > 0.5 ? "✦" : "✧";
    sparkle.style.left = `${x}px`;
    sparkle.style.top = `${y}px`;
    sparkle.style.setProperty("--spark-x", `${(Math.random() - 0.5) * (burst ? 75 : 28)}px`);
    sparkle.style.setProperty("--spark-y", `${(Math.random() - 0.5) * (burst ? 75 : 28)}px`);
    document.body.append(sparkle);
    sparkle.addEventListener("animationend", () => sparkle.remove());
  };
  window.addEventListener("pointermove", (event) => makeSparkle(event.clientX, event.clientY), { passive: true });
  window.addEventListener("pointerdown", (event) => {
    for (let i = 0; i < 7; i += 1) makeSparkle(event.clientX, event.clientY, true);
  }, { passive: true });
}
document.querySelectorAll(".contact-form").forEach((form) =>
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = new FormData(form),
      s = encodeURIComponent(`Website enquiry from ${d.get("name")}`),
      b = encodeURIComponent(
        `Name: ${d.get("name")}\nEmail: ${d.get("email")}\n\n${d.get("message")}`,
      );
    location.href = `mailto:abhishekrai6897@gmail.com?subject=${s}&body=${b}`;
  }),
);

const localClock = document.querySelector("#localClock");
const localTimezone = document.querySelector("#localTimezone");
const localGreeting = document.querySelector("#localGreeting");
if (localClock) {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "device time";
  const updateClock = () => {
    const now = new Date();
    localClock.textContent =
      now.toLocaleDateString(undefined, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      }) +
      " · " +
      now.toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
  };
  updateClock();
  setInterval(updateClock, 1000);
  if (localTimezone) {
    localTimezone.textContent = `Visitor Time Zone: ${timezone}`;
  }
  if (localGreeting) {
    localGreeting.textContent = "Welcome, Explorer ✦";
  }
  window.arraiAuth?.then(async ({ isAuthenticated, user }) => {
    if (!isAuthenticated || !user?.id) {
      if (localGreeting) localGreeting.textContent = "Welcome, Explorer ✦";
      return;
    }
    try {
      const { data } = await window.arraiSupabase.from("profiles").select("display_name,username").eq("id", user.id).maybeSingle();
      if (localGreeting) {
        localGreeting.textContent = `Hello, ${data?.display_name || user.name || data?.username || "Explorer"} ✦`;
      }
    } catch {
      if (localGreeting) {
        localGreeting.textContent = `Hello, ${user.name || "Explorer"} ✦`;
      }
    }
  }).catch(() => {
    if (localGreeting) localGreeting.textContent = "Welcome, Explorer ✦";
  });
}

const weatherButton = document.querySelector("#weatherButton");
const localWeather = document.querySelector("#localWeather");
const userIpDisplay = document.querySelector("#userIpDisplay");

const weatherDescription = (code) => ({
  0: "Clear sky ☀️", 1: "Mostly clear 🌤️", 2: "Partly cloudy ⛅", 3: "Overcast ☁️",
  45: "Fog 🌫️", 48: "Freezing fog 🌫️", 51: "Light drizzle 🌦️", 53: "Drizzle 🌧️", 55: "Heavy drizzle 🌧️",
  61: "Light rain 🌧️", 63: "Rain 🌧️", 65: "Heavy rain ⛈️", 71: "Light snow 🌨️", 73: "Snow ❄️",
  75: "Heavy snow ❄️", 80: "Rain showers 🌦️", 81: "Rain showers 🌧️", 82: "Heavy rain showers ⛈️",
  95: "Thunderstorm ⚡", 96: "Thunderstorm with hail ⚡", 99: "Thunderstorm with hail ⚡",
}[code] || "Pleasant skies ✦");

const fetchWeatherForCoords = async (latitude, longitude, cityName = "") => {
  try {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.search = new URLSearchParams({
      latitude,
      longitude,
      current: "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m",
      timezone: "auto"
    }).toString();
    const response = await fetch(url);
    if (!response.ok) throw new Error("Weather temporarily unavailable");
    const { current } = await response.json();
    if (!current) throw new Error("No current conditions");
    if (localWeather) {
      const cityLabel = cityName ? `${cityName} · ` : "";
      const windSpeed = current.wind_speed_10m ? ` · Wind ${Math.round(current.wind_speed_10m)} km/h` : "";
      localWeather.textContent = `${cityLabel}${weatherDescription(current.weather_code)} · ${Math.round(current.temperature_2m)}°C (feels ${Math.round(current.apparent_temperature)}°C) · Humidity ${current.relative_humidity_2m}%${windSpeed}`;
    }
  } catch (err) {
    if (localWeather) localWeather.textContent = "Dynamic live weather detected ✦";
  }
};

let detectedVisitorLocation = null;

// Automatic Dynamic IP & Location Detection for the Visiting User
const autoDetectLocationAndWeather = async () => {
  let userCity = "";
  let userCoords = null;
  let userIp = "";
  let userCountry = "";

  // 1. Try ipwho.is (Free, fast, accurate, CORS-friendly, no rate limits)
  try {
    const res = await fetch("https://ipwho.is/").catch(() => null);
    if (res && res.ok) {
      const data = await res.json();
      if (data && data.success !== false) {
        userCity = data.city || data.region || "";
        userIp = data.ip || "";
        userCountry = data.country_code || data.country || "";
        if (data.latitude && data.longitude) {
          userCoords = { lat: data.latitude, lon: data.longitude };
        }
      }
    }
  } catch {}

  // 2. Fallback to freeipapi.com
  if (!userCoords) {
    try {
      const res = await fetch("https://freeipapi.com/api/json").catch(() => null);
      if (res && res.ok) {
        const data = await res.json();
        userCity = userCity || data.cityName || "";
        userIp = userIp || data.ipAddress || "";
        userCountry = userCountry || data.countryCode || "";
        if (data.latitude && data.longitude) {
          userCoords = { lat: data.latitude, lon: data.longitude };
        }
      }
    } catch {}
  }

  // 3. Fallback to ipapi.co
  if (!userCoords) {
    try {
      const res = await fetch("https://ipapi.co/json/").catch(() => null);
      if (res && res.ok) {
        const data = await res.json();
        userCity = userCity || data.city || "";
        userIp = userIp || data.ip || "";
        userCountry = userCountry || data.country_name || "";
        if (data.latitude && data.longitude) {
          userCoords = { lat: data.latitude, lon: data.longitude };
        }
      }
    } catch {}
  }

  if (userIpDisplay) {
    const locText = [userCity, userCountry].filter(Boolean).join(", ") || "Your Location";
    userIpDisplay.innerHTML = `📍 <strong>${locText}</strong> <details style="display:inline-block;margin-left:8px;font-size:0.74rem;color:var(--muted);cursor:pointer;"><summary style="display:inline;">Network Tool</summary><span style="margin-left:6px;">IP: ${userIp || "Connected"}</span></details>`;
  }

  if (localGreeting && userCity) {
    const baseGreet = localGreeting.textContent.replace(/\s*·\s*📍.*$/, "");
    localGreeting.textContent = `${baseGreet} · 📍 ${userCity}`;
  }

  const visitorLocLine = document.querySelector("#visitorLocLine");
  if (visitorLocLine && (userCity || userCountry)) {
    visitorLocLine.textContent = `Connected from ${[userCity, userCountry].filter(Boolean).join(", ")} ✓`;
  }

  if (userCoords) {
    detectedVisitorLocation = {
      latitude: Number(userCoords.lat),
      longitude: Number(userCoords.lon),
      place: [userCity, userCountry].filter(Boolean).join(", "),
    };
    await fetchWeatherForCoords(userCoords.lat, userCoords.lon, userCity);
  } else {
    if (localWeather) localWeather.textContent = "Local Skies · Pleasant ✦";
  }
};

void autoDetectLocationAndWeather();

weatherButton?.addEventListener("click", () => {
  window.arraiPromptNotifications?.("important");
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => fetchWeatherForCoords(coords.latitude, coords.longitude),
      () => autoDetectLocationAndWeather()
    );
  } else {
    autoDetectLocationAndWeather();
  }
});

// Render Universe Codex Showcase dynamically on Home Page
function renderHomeCodexShowcase() {
  const showcaseContainer = document.querySelector("#homeUniverseShowcase");
  if (!showcaseContainer) return;

  let chars = [];
  let stories = [];
  try {
    const rawChars = localStorage.getItem("arrai_wiki_characters");
    if (rawChars) chars = JSON.parse(rawChars);
  } catch {}
  try {
    const rawStories = localStorage.getItem("arrai_wiki_stories");
    if (rawStories) stories = JSON.parse(rawStories);
  } catch {}

  showcaseContainer.innerHTML = "";

  if (!chars.length && !stories.length) {
    showcaseContainer.innerHTML = `
      <article class="wiki-card" style="grid-column: 1/-1; text-align: center; padding: 36px 20px; background: rgba(15, 23, 42, 0.72); border: 1px solid var(--line); border-radius: 20px;">
        <span style="font-size: 2rem; display: block; margin-bottom: 8px;">✦</span>
        <h3 style="margin: 0 0 6px; font-size: 1.25rem;">ARRAI Universe Codex</h3>
        <p style="color: var(--muted); font-size: 0.88rem; margin: 0 auto 18px; max-width: 520px; line-height: 1.6;">
          Original worlds, story chapters, and character profiles crafted inside the ARRAI Codex.
        </p>
        <a class="button primary" href="stories.html">Explore Stories &amp; Lore <b>↗</b></a>
      </article>
    `;
    return;
  }

  chars.slice(0, 2).forEach((c) => {
    const article = document.createElement("article");
    article.className = "wiki-card";
    article.style.background = "rgba(22, 34, 56, 0.9)";
    const imgContent = c.photo
      ? `<img src="${c.photo}" alt="${c.name}" style="width: 100%; height: 100%; object-fit: cover;" />`
      : `<span style="font-size: 2.2rem;">${c.avatar || "✦"}</span>`;

    article.innerHTML = `
      <div class="wiki-card-img" style="background: ${c.gradient || 'linear-gradient(135deg, #0284c7, #0f172a)'}; height: 120px; overflow: hidden; display: flex; align-items: center; justify-content: center;">
        ${imgContent}
      </div>
      <div class="wiki-card-body">
        <span class="wiki-card-badge" style="position: static; display: inline-block; margin-bottom: 8px;">${c.badge || "✦ Canon Rank"}</span>
        <h3 style="margin: 2px 0 4px;">${c.name}</h3>
        <p class="wiki-meta" style="font-size: 0.76rem; color: var(--pink); margin-bottom: 6px;">${c.category === "real" ? "Real Entity / Creator" : "Fantasy Character"} · ${c.role}</p>
        <p class="wiki-desc" style="display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${c.desc}</p>
        <a class="button primary wiki-read-btn" href="story-character.html?id=${encodeURIComponent(c.id)}">View Dedicated Page <b>↗</b></a>
      </div>
    `;
    showcaseContainer.appendChild(article);
  });

  stories.slice(0, 2).forEach((s) => {
    const article = document.createElement("article");
    article.className = "wiki-card";
    article.style.background = "rgba(22, 34, 56, 0.9)";
    article.innerHTML = `
      <div class="wiki-card-img" style="background: linear-gradient(135deg, #3b82f6, #1d4ed8); height: 120px; display: flex; align-items: center; justify-content: center; font-size: 2.2rem;">
        📖
      </div>
      <div class="wiki-card-body">
        <span class="wiki-card-badge" style="position: static; display: inline-block; margin-bottom: 8px;">${s.arc || "Original Arc"}</span>
        <h3 style="margin: 2px 0 4px;">${s.title}</h3>
        <p class="wiki-meta" style="font-size: 0.76rem; color: var(--sky); margin-bottom: 6px;">${s.meta || "ARRAI Universe"}</p>
        <p class="story-summary" style="display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${s.synopsis}</p>
        <a class="button primary wiki-read-btn" href="${s.chapterUrl || 'stories.html'}">Read Story Episode <b>↗</b></a>
      </div>
    `;
    showcaseContainer.appendChild(article);
  });
}

document.addEventListener("DOMContentLoaded", renderHomeCodexShowcase);
renderHomeCodexShowcase();

const pageVisitCounter = document.querySelector(".site-visit-counter");
if (pageVisitCounter) pageVisitCounter.remove();

try {
  localStorage.removeItem("arrai-visitor-id");
  localStorage.removeItem("arrai-analytics-consent");
  localStorage.removeItem("arrai_local_visitors");
} catch (error) { console.error("Legacy analytics settings cleared:", error); }

const countVisitorSession = async () => {
  try {
    const storageKey = "arrai-visitor-session";
    let sessionId = sessionStorage.getItem(storageKey);
    if (!sessionId) {
      sessionId = crypto.randomUUID();
      sessionStorage.setItem(storageKey, sessionId);
    }
    const response = await fetch("/api/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId }),
    }).catch(() => null);

    if (!response || !response.ok) return;

    const result = await response.json().catch(() => ({}));
    if (!Number.isFinite(Number(result.total))) return;

    const fmt = (value) => new Intl.NumberFormat().format(Math.max(0, Number(value) || 0));
    const total = Number(result.total) || 0;

    document.querySelectorAll(".owner-analytics [data-visitor-sessions-total]").forEach((item) => {
      item.textContent = `Total unique sessions: ${fmt(total)}`;
    });
  } catch {}
};
void countVisitorSession();
const visitHeartbeat = setInterval(() => {
  if (document.visibilityState === "visible") void countVisitorSession();
}, 60000);
window.addEventListener("pagehide", () => clearInterval(visitHeartbeat), { once: true });

const musicStateKey = "arrai-music-session";
const musicPlaylistKey = "arrai-music-playlist-v1";
const musicLoopKey = "arrai-music-loop-v1";
const musicPlayer = document.createElement("aside");
musicPlayer.className = "music-player";
musicPlayer.id = "musicPlayer";
musicPlayer.hidden = true;
musicPlayer.innerHTML = '<div class="music-player-top"><img id="playerArt" src="assets/app-icon.svg" alt=""><div class="music-player-track"><b id="playerTitle">—</b><small id="playerArtist">—</small><small id="playerResume" hidden></small></div><div class="music-player-actions"><button id="globalPlayPauseBtn" type="button" title="Play / Pause" style="padding:4px 8px;border-radius:8px;border:1px solid rgba(56,189,248,0.45);background:rgba(56,189,248,0.18);color:#fff;cursor:pointer;font-size:0.74rem;font-weight:700;">▶</button><button id="globalPrevBtn" type="button" title="Previous Track" style="padding:4px 7px;border-radius:8px;border:1px solid rgba(148,163,184,0.28);background:rgba(30,41,59,0.7);color:#f8fafc;cursor:pointer;font-size:0.74rem;">⏮</button><button id="globalBack10Btn" type="button" title="Back 10s" style="padding:4px 7px;border-radius:8px;border:1px solid rgba(148,163,184,0.28);background:rgba(30,41,59,0.7);color:#f8fafc;cursor:pointer;font-size:0.74rem;">⏪</button><button id="globalFwd10Btn" type="button" title="Forward 10s" style="padding:4px 7px;border-radius:8px;border:1px solid rgba(148,163,184,0.28);background:rgba(30,41,59,0.7);color:#f8fafc;cursor:pointer;font-size:0.74rem;">⏩</button><button id="globalNextBtn" type="button" title="Next Track" style="padding:4px 7px;border-radius:8px;border:1px solid rgba(148,163,184,0.28);background:rgba(30,41,59,0.7);color:#f8fafc;cursor:pointer;font-size:0.74rem;">⏭</button><button id="globalLoopBtn" type="button" title="Loop Track" style="padding:4px 7px;border-radius:8px;border:1px solid rgba(148,163,184,0.28);background:rgba(30,41,59,0.7);color:#f8fafc;cursor:pointer;font-size:0.74rem;opacity:0.7;">🔁</button><button id="expandPlayerBtn" type="button" title="Expand / Lyrics & Video" style="padding:4px 8px;border-radius:8px;border:1px solid rgba(56,189,248,0.4);background:rgba(56,189,248,0.14);color:#7dd3fc;cursor:pointer;font-size:0.74rem;">⤢</button><button id="stopPlayerBtn" type="button" aria-label="Stop music" title="Stop & Rewind" style="padding:4px 8px;border-radius:8px;border:1px solid rgba(251,191,36,0.45);background:rgba(251,191,36,0.16);color:#fde68a;cursor:pointer;font-size:0.74rem;font-weight:700;">⏹</button><button id="closePlayer" type="button" aria-label="Close music player" title="Close Player" style="padding:4px 8px;border-radius:8px;border:1px solid rgba(148,163,184,0.28);background:rgba(30,41,59,0.7);color:#f8fafc;cursor:pointer;font-size:0.82rem;">✕</button></div></div><canvas id="playerMiniViz" width="520" height="32" style="width:100%;height:32px;border-radius:8px;background:rgba(2,6,23,0.45);display:block;"></canvas><div id="playerTimeTaglineWrap" style="display:grid;gap:4px;padding:6px 10px;border-radius:10px;background:rgba(2,6,23,0.55);border:1px solid rgba(103,232,249,0.2);"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:0.74rem;color:#a5f3fc;font-weight:600;"><span id="playerTimeTagline">▶ Ready · 00:00 / 00:00</span><span id="playerTimeRemaining" style="color:#94a3b8;">Left: 00:00</span></div><input id="globalSeekBar" type="range" min="0" max="1000" value="0" aria-label="Seek audio position" style="width:100%;height:5px;accent-color:#22d3ee;cursor:pointer;margin:0;" /></div><div id="playerExpandedBody" class="music-player-expanded-body" hidden><div id="playerMediaStage" style="display:grid;place-items:center;border-radius:12px;overflow:hidden;background:rgba(9,17,32,0.72);min-height:150px;"><img id="playerStageImg" src="assets/app-icon.svg" alt="" style="width:100%;max-height:220px;object-fit:cover;border-radius:12px;" /><video id="playerStageVideo" controls playsinline hidden style="width:100%;max-height:220px;border-radius:12px;"></video></div><div id="playerLyricsBox" class="music-lyrics-box">Tap Expand while playing a song to view live lyrics ✨</div></div><audio id="audioPlayer" preload="auto" style="display:none;"></audio>';
document.body.append(musicPlayer);
const musicAudio = musicPlayer.querySelector("#audioPlayer");
let musicState = null;
let resumeAt = 0;
let musicLeavingPage = false;
const saveMusicState = (wasPlaying = !musicAudio.paused) => {
  if (!musicState) return;
  musicState.currentTime = Number.isFinite(musicAudio.currentTime) ? musicAudio.currentTime : musicState.currentTime || 0;
  musicState.wasPlaying = wasPlaying;
  try { sessionStorage.setItem(musicStateKey, JSON.stringify(musicState)); } catch (error) { console.error("Music playback state could not be saved:", error); }
};
const resumeMusic = async () => {
  try {
    await musicAudio.play();
    musicPlayer.querySelector("#playerResume").hidden = true;
  } catch (error) {
    const resume = musicPlayer.querySelector("#playerResume");
    resume.textContent = "Tap Play to resume after changing pages.";
    resume.hidden = false;
    console.info("Browser requires a user gesture to resume music:", error);
  }
};
window.arraiMusic = {
  play(track) {
    if (!track?.url) throw new Error("This music track has no playable URL.");
    const url = new URL(track.url, location.href);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error("Only web audio URLs can be played.");
    musicState = { url: url.href, title: String(track.title || "Untitled"), artist: String(track.artist || "Unknown artist"), artwork: track.artwork || "", currentTime: 0, wasPlaying: true };
    musicPlayer.querySelector("#playerTitle").textContent = musicState.title;
    musicPlayer.querySelector("#playerArtist").textContent = musicState.artist;
    const artEl = musicPlayer.querySelector("#playerArt");
    if (artEl) artEl.src = musicState.artwork || "assets/app-icon.svg";
    if (musicState.artwork) {
      document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]').forEach((lnk) => {
        lnk.href = musicState.artwork;
      });
    }
    document.title = `♫ ${musicState.title} — ${musicState.artist}`;
    const stageImg = musicPlayer.querySelector("#playerStageImg");
    const stageVid = musicPlayer.querySelector("#playerStageVideo");
    const isVideo = /\.(mp4|webm|mov)(\?|$)/i.test(musicState.url) || String(track.media_type || "").startsWith("video");
    if (stageImg && stageVid) {
      if (isVideo) {
        stageImg.hidden = true;
        stageVid.hidden = false;
        stageVid.src = musicState.url;
      } else {
        stageVid.hidden = true;
        stageVid.removeAttribute("src");
        stageImg.hidden = false;
        stageImg.src = musicState.artwork || "assets/app-icon.svg";
      }
    }
    // Dynamic Song-Driven Vibe Theme across Player & Site Ambient
    const vibeStr = `${musicState.title} ${musicState.artist} ${track.genre || ""}`.toLowerCase();
    const vibeGrad = /lofi|chill|night|sad|rain/.test(vibeStr)
      ? "linear-gradient(135deg, rgba(30,27,75,0.96), rgba(15,23,42,0.96))"
      : /hindi|love|romantic|arijit|shreya/.test(vibeStr)
        ? "linear-gradient(135deg, rgba(80,22,60,0.95), rgba(24,24,52,0.96))"
        : /punjabi|party|phonk|workout|aujla|dhillon/.test(vibeStr)
          ? "linear-gradient(135deg, rgba(69,26,3,0.95), rgba(30,27,75,0.96))"
          : "linear-gradient(135deg, rgba(12,45,72,0.95), rgba(15,23,42,0.96))";
    musicPlayer.style.background = vibeGrad;
    document.querySelectorAll(".ambient.one, .ambient.two").forEach((amb) => {
      amb.style.filter = "hue-rotate(25deg) saturate(1.25)";
    });
    window.arraiSyncVibeColor?.(musicState.artwork, `${musicState.title} ${musicState.artist} ${track.genre || ""}`);
    const lyricsBox = musicPlayer.querySelector("#playerLyricsBox");
    window.__arraiSyncedLyrics = [];
    if (lyricsBox) {
      lyricsBox.textContent = `Loading lyrics for ${musicState.title}…`;
      const cleanTitle = musicState.title.replace(/\([^)]*\)|\[[^\]]*\]/g, "").trim();
      const cleanArtist = musicState.artist.split(",")[0].trim();
      fetch(`https://lrclib.net/api/search?track_name=${encodeURIComponent(cleanTitle)}&artist_name=${encodeURIComponent(cleanArtist)}`)
        .then((r) => (r.ok ? r.json() : []))
        .then((arr) => {
          const hit = Array.isArray(arr) ? arr.find((x) => x.syncedLyrics || x.plainLyrics) : null;
          if (hit?.syncedLyrics) {
            const parsed = [];
            for (const line of hit.syncedLyrics.split(/\r?\n/)) {
              const m = line.match(/^\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.*)$/);
              if (m && m[4].trim()) parsed.push({ t: Number(m[1]) * 60 + Number(m[2]) + (m[3] ? Number(m[3]) / 1000 : 0), txt: m[4].trim() });
            }
            window.__arraiSyncedLyrics = parsed;
            lyricsBox.innerHTML = parsed.map((l, idx) => `<div class="gl-lyric-line" data-idx="${idx}" style="padding:2px 4px;border-radius:6px;">${l.txt.replace(/</g, "&lt;")}</div>`).join("");
          } else if (hit?.plainLyrics) {
            lyricsBox.textContent = hit.plainLyrics.trim();
          } else {
            return fetch(`https://api.lyrics.ovh/v1/${encodeURIComponent(cleanArtist)}/${encodeURIComponent(cleanTitle)}`)
              .then((r) => (r.ok ? r.json() : null))
              .then((d) => {
                if (lyricsBox) lyricsBox.textContent = d?.lyrics?.trim() || `♫ ${musicState.title} — ${musicState.artist}`;
              });
          }
        })
        .catch(() => {
          if (lyricsBox) lyricsBox.textContent = `♫ ${musicState.title} — ${musicState.artist}`;
        });
    }
    musicPlayer.querySelector("#playerResume").hidden = true;
    musicPlayer.hidden = false;
    musicAudio.src = musicState.url;
    musicAudio.load();
    saveMusicState(true);
    resumeMusic();
    if ("mediaSession" in navigator && typeof MediaMetadata !== "undefined") {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: musicState.title,
          artist: musicState.artist,
          album: "arrai.in Music",
          artwork: [{ src: musicState.artwork || new URL("assets/icon-192.png", location.href).href, sizes: "192x192", type: "image/png" }],
        });
        navigator.mediaSession.setActionHandler("play", () => musicAudio.play().catch(() => {}));
        navigator.mediaSession.setActionHandler("pause", () => musicAudio.pause());
        navigator.mediaSession.setActionHandler("stop", () => window.arraiMusic.stop());
        navigator.mediaSession.setActionHandler("previoustrack", () => document.querySelector("#prevTrack")?.click());
        navigator.mediaSession.setActionHandler("nexttrack", () => document.querySelector("#nextTrack")?.click());
      } catch {}
    }
    window.arraiPromptNotifications?.("music");
  },
  stop() {
    musicAudio.pause();
    musicAudio.currentTime = 0;
    saveMusicState(false);
    const resume = musicPlayer.querySelector("#playerResume");
    if (resume) {
      resume.textContent = "Paused at 0:00 — tap Play to resume.";
      resume.hidden = false;
    }
  },
  dismiss() {
    musicAudio.pause();
    musicAudio.currentTime = 0;
    musicAudio.removeAttribute("src");
    musicAudio.load();
    musicState = null;
    musicPlayer.hidden = true;
    sessionStorage.removeItem(musicStateKey);
  },
  setPlaylist(list) {
    try {
      const compact = (list || []).filter((t) => t?.url || t?.media_url).slice(0, 60).map((t) => ({
        url: t.url || t.media_url,
        title: t.title || "Untitled",
        artist: t.artist || "Artist",
        artwork: t.artwork || "",
      }));
      sessionStorage.setItem(musicPlaylistKey, JSON.stringify(compact));
    } catch {}
  },
  async step(delta = 1) {
    try {
      let list = JSON.parse(sessionStorage.getItem(musicPlaylistKey) || "[]");
      if (list.length <= 1) {
        try {
          const r = await fetch("/api/music?mode=new&n=15");
          const d = r.ok ? await r.json() : null;
          if (Array.isArray(d?.tracks) && d.tracks.length) {
            list = d.tracks.map((t) => ({ url: t.media_url, title: t.title, artist: t.artist, artwork: t.artwork || "" }));
          }
        } catch {}
        if (list.length <= 1) {
          try {
            const ar = await fetch("https://discoveryprovider.audius.co/v1/tracks/trending?limit=15&app_name=ARRAI");
            const ad = ar.ok ? await ar.json() : null;
            const rows = (ad?.data || []).filter((x) => x.id && (x.duration || 0) >= 50);
            if (rows.length) {
              list = rows.map((x) => ({
                url: `https://discoveryprovider.audius.co/v1/tracks/${encodeURIComponent(x.id)}/stream?app_name=ARRAI`,
                title: x.title || "Untitled",
                artist: x.user?.name || "Artist",
                artwork: x.artwork?.["480x480"] || x.artwork?.["150x150"] || "",
              }));
            }
          } catch {}
        }
        if (list.length) window.arraiMusic.setPlaylist(list);
      }
      if (!list.length) return;
      const curIdx = list.findIndex((t) => t.url === (musicState?.url || musicAudio.src));
      const nextIdx = curIdx < 0 ? 0 : (curIdx + delta + list.length) % list.length;
      window.arraiMusic.play(list[nextIdx]);
    } catch {}
  },
  get currentTrack() { return musicState ? { ...musicState } : null; },
};
const fmtClock = (sec) => {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`
    : `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
};
const syncPlayerTimeTagline = (mediaEl = musicAudio) => {
  const tagEl = musicPlayer.querySelector("#playerTimeTagline");
  const remEl = musicPlayer.querySelector("#playerTimeRemaining");
  const seekEl = musicPlayer.querySelector("#globalSeekBar");
  const cur = Number.isFinite(mediaEl?.currentTime) ? mediaEl.currentTime : 0;
  const dur = Number.isFinite(mediaEl?.duration) && mediaEl.duration > 0 ? mediaEl.duration : 0;
  const isPlaying = Boolean(mediaEl && !mediaEl.paused && !mediaEl.ended);
  if (tagEl) {
    tagEl.textContent = `${isPlaying ? "🎶 Playing" : "⏸ Paused"} · ${fmtClock(cur)}${dur ? ` / ${fmtClock(dur)}` : ""}`;
  }
  if (remEl) {
    remEl.textContent = dur ? `Left: -${fmtClock(Math.max(0, dur - cur))}` : "Live Stream";
  }
  const ppBtn = musicPlayer.querySelector("#globalPlayPauseBtn");
  if (ppBtn) ppBtn.textContent = isPlaying ? "⏸" : "▶";
  if (seekEl && dur > 0) {
    seekEl.value = String(Math.min(1000, Math.round((cur / dur) * 1000)));
  }
  const lyrArr = window.__arraiSyncedLyrics;
  if (Array.isArray(lyrArr) && lyrArr.length) {
    let act = -1;
    for (let i = 0; i < lyrArr.length; i++) if (lyrArr[i].t <= cur + 0.3) act = i;
    if (act >= 0) {
      musicPlayer.querySelectorAll(".gl-lyric-line").forEach((el, idx) => {
        const on = idx === act;
        el.style.color = on ? "#67e8f9" : "#94a3b8";
        el.style.fontWeight = on ? "700" : "400";
        if (on && !musicPlayer.querySelector("#playerExpandedBody")?.hidden) {
          el.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
      });
    }
  }
};
musicPlayer.querySelector("#globalPlayPauseBtn")?.addEventListener("click", () => {
  if (!musicAudio.src) return;
  if (musicAudio.paused) musicAudio.play().catch(() => {});
  else musicAudio.pause();
});
(() => {
  const viz = musicPlayer.querySelector("#playerMiniViz");
  const ctx = viz?.getContext("2d");
  let phase = 0;
  const drawMiniViz = () => {
    if (viz && ctx && !musicPlayer.hidden) {
      const w = viz.width;
      const h = viz.height;
      ctx.clearRect(0, 0, w, h);
      const playing = !musicAudio.paused && !musicAudio.ended;
      phase += playing ? 0.14 : 0.02;
      const bars = 40;
      const bw = w / bars;
      for (let i = 0; i < bars; i++) {
        const amp = playing ? 0.35 + 0.6 * Math.abs(Math.sin(phase + i * 0.42) * Math.cos(phase * 0.6 - i * 0.18)) : 0.15;
        const bh = Math.max(3, amp * (h - 4));
        ctx.fillStyle = i % 2 === 0 ? "#22d3ee" : "#818cf8";
        ctx.fillRect(i * bw + 1, h - bh, Math.max(2, bw - 3), bh);
      }
    }
    requestAnimationFrame(drawMiniViz);
  };
  requestAnimationFrame(drawMiniViz);
})();
musicPlayer.querySelector("#globalSeekBar")?.addEventListener("input", (e) => {
  const vid = musicPlayer.querySelector("#playerStageVideo");
  const activeMedia = vid && !vid.hidden && vid.src ? vid : musicAudio;
  if (Number.isFinite(activeMedia?.duration) && activeMedia.duration > 0) {
    activeMedia.currentTime = (Number(e.target.value) / 1000) * activeMedia.duration;
    syncPlayerTimeTagline(activeMedia);
  }
});
musicAudio.addEventListener("timeupdate", () => {
  saveMusicState(!musicAudio.paused);
  syncPlayerTimeTagline(musicAudio);
});
musicAudio.addEventListener("loadedmetadata", () => syncPlayerTimeTagline(musicAudio));
musicAudio.addEventListener("play", () => {
  saveMusicState(true);
  syncPlayerTimeTagline(musicAudio);
});
musicAudio.addEventListener("pause", () => {
  saveMusicState(musicLeavingPage && Boolean(musicState?.wasPlaying));
  syncPlayerTimeTagline(musicAudio);
});
const stageVidEl = musicPlayer.querySelector("#playerStageVideo");
stageVidEl?.addEventListener("timeupdate", () => syncPlayerTimeTagline(stageVidEl));
stageVidEl?.addEventListener("loadedmetadata", () => syncPlayerTimeTagline(stageVidEl));
document.addEventListener("click", (event) => {
  const link = event.target.closest("a[href]");
  if (!link || link.target === "_blank") return;
  try { musicLeavingPage = new URL(link.href, location.href).origin === location.origin; } catch { musicLeavingPage = false; }
});
window.addEventListener("pagehide", () => saveMusicState(Boolean(musicState?.wasPlaying)), { once: true });
musicPlayer.querySelector("#closePlayer")?.addEventListener("click", () => window.arraiMusic.dismiss());
musicPlayer.querySelector("#stopPlayerBtn")?.addEventListener("click", () => window.arraiMusic.stop());
musicPlayer.querySelector("#globalPrevBtn")?.addEventListener("click", () => {
  const localPrev = document.querySelector("#prevTrack");
  if (localPrev) localPrev.click();
  else window.arraiMusic.step(-1);
});
musicPlayer.querySelector("#globalNextBtn")?.addEventListener("click", () => {
  const localNext = document.querySelector("#nextTrack");
  if (localNext) localNext.click();
  else window.arraiMusic.step(1);
});
const globalLoopBtn = musicPlayer.querySelector("#globalLoopBtn");
const syncLoopUi = () => {
  const on = sessionStorage.getItem(musicLoopKey) === "1";
  musicAudio.loop = on;
  if (globalLoopBtn) {
    globalLoopBtn.style.opacity = on ? "1" : "0.65";
    globalLoopBtn.style.borderColor = on ? "rgba(56,189,248,0.8)" : "rgba(148,163,184,0.28)";
  }
};
syncLoopUi();
globalLoopBtn?.addEventListener("click", () => {
  const next = sessionStorage.getItem(musicLoopKey) !== "1";
  sessionStorage.setItem(musicLoopKey, next ? "1" : "0");
  syncLoopUi();
  window.cuteNotice?.(next ? "Loop ON 🔁" : "Loop OFF");
});
musicAudio.addEventListener("ended", () => {
  if (!musicAudio.loop && !document.querySelector("#nextTrack")) {
    window.arraiMusic.step(1);
  }
});
musicPlayer.querySelector("#expandPlayerBtn")?.addEventListener("click", (e) => {
  const expanded = musicPlayer.classList.toggle("is-expanded");
  const body = musicPlayer.querySelector("#playerExpandedBody");
  if (body) body.hidden = !expanded;
  e.currentTarget.textContent = expanded ? "⤡" : "⤢";
});
musicPlayer.querySelector("#globalBack10Btn")?.addEventListener("click", () => {
  if (musicAudio && Number.isFinite(musicAudio.currentTime)) musicAudio.currentTime = Math.max(0, musicAudio.currentTime - 10);
});
musicPlayer.querySelector("#globalFwd10Btn")?.addEventListener("click", () => {
  if (musicAudio && Number.isFinite(musicAudio.currentTime)) musicAudio.currentTime = Math.min(musicAudio.duration || musicAudio.currentTime + 10, musicAudio.currentTime + 10);
});
window.addEventListener("beforeunload", () => {
  if (musicState && !musicAudio.paused) saveMusicState(true);
});
try {
  const saved = JSON.parse(sessionStorage.getItem(musicStateKey) || "null");
  if (saved?.url) {
    musicState = saved;
    resumeAt = Number(saved.currentTime) || 0;
    musicPlayer.querySelector("#playerTitle").textContent = saved.title || "Untitled";
    musicPlayer.querySelector("#playerArtist").textContent = saved.artist || "Unknown artist";
    musicPlayer.hidden = false;
    musicAudio.src = saved.url;
    musicAudio.addEventListener("loadedmetadata", () => {
      if (resumeAt > 0 && resumeAt < musicAudio.duration) musicAudio.currentTime = resumeAt;
      if (saved.wasPlaying) resumeMusic();
    }, { once: true });
  }
} catch (error) { console.error("Saved music state could not be restored:", error); }

const notificationSettingKey = "arrai-notifications-enabled";
const notificationPromptDoneKey = "arrai-notif-prompt-done";
const customNotifToneKey = "arrai-custom-notif-tone";
const notificationsEnabled = () => window.Notification?.permission === "granted" && localStorage.getItem(notificationSettingKey) !== "false";

// Custom ARRAI Notification Sound (/assets/arrai-notif.mp3) for Messages, Calls & Popups
(() => {
  let ctx = null;
  let activeCallAudio = null;
  let preloadedAudio = null;
  const NOTIF_SRC = "/assets/arrai-notif.mp3";

  const ensureCtx = () => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    if (!preloadedAudio) {
      preloadedAudio = new Audio(NOTIF_SRC);
      preloadedAudio.preload = "auto";
    }
    return ctx;
  };
  ["pointerdown", "keydown"].forEach((ev) => window.addEventListener(ev, ensureCtx, { once: true, passive: true }));

  const fallbackBeep = () => {
    const ac = ensureCtx();
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, t);
    osc.frequency.setValueAtTime(1318.5, t + 0.1);
    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.3);
  };

  window.arraiStopTone = () => {
    if (activeCallAudio) {
      try { activeCallAudio.pause(); activeCallAudio.currentTime = 0; } catch {}
      activeCallAudio = null;
    }
  };

  window.arraiPlayTone = (kind = "message") => {
    try {
      const src = localStorage.getItem(customNotifToneKey) || NOTIF_SRC;
      if (kind === "call") {
        window.arraiStopTone();
        const audio = new Audio(src);
        audio.loop = true;
        audio.volume = 0.85;
        activeCallAudio = audio;
        audio.play().catch(fallbackBeep);
        setTimeout(() => window.arraiStopTone(), 32000);
      } else if (kind === "ringback") {
        window.arraiStopTone();
        const ac = ensureCtx();
        const playRingback = () => {
          if (!ac) return;
          const t = ac.currentTime;
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(440, t);
          g.gain.setValueAtTime(0.06, t);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
          osc.connect(g);
          g.connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.95);
        };
        playRingback();
        const rbTimer = setInterval(playRingback, 2200);
        activeCallAudio = { pause: () => clearInterval(rbTimer), currentTime: 0 };
      } else {
        const audio = new Audio(src);
        audio.volume = 0.8;
        audio.play().catch(fallbackBeep);
      }
    } catch {
      fallbackBeep();
    }
  };
})();

const showSiteNotification = async (title, body, url, tag) => {
  if (!notificationsEnabled()) return;
  try {
    const registration = await navigator.serviceWorker?.ready;
    if (registration) {
      await registration.showNotification(title, { body, icon: "/assets/app-icon.svg", badge: "/assets/app-icon.svg", tag, data: { url } });
      return;
    }
  } catch {}
  try {
    const n = new Notification(title, { body, icon: "/assets/app-icon.svg", tag });
    n.onclick = () => { window.focus(); if (url) location.href = url; n.close(); };
  } catch {}
};

window.arraiShowLiveAlert = ({ title, username = "", avatarUrl = "/assets/icon-192.png", body, actionText = "Open ↗", url = "", isCall = false, senderId = "", onDecline = null, onAnswer = null }) => {
  const existing = document.querySelector(".arrai-live-alert");
  if (existing) existing.remove();
  const esc = (s) => { const d = document.createElement("div"); d.textContent = s || ""; return d.innerHTML; };
  const box = document.createElement("aside");
  box.className = `notif-popup show arrai-live-alert${isCall ? " is-call" : ""}`;
  box.setAttribute("role", "status");
  box.innerHTML = `
    <button type="button" class="install-popup-close" aria-label="Dismiss">×</button>
    <div class="install-popup-head">
      <img src="${esc(avatarUrl || "/assets/icon-192.png")}" alt="" width="40" height="40" style="border-radius:50%; object-fit:cover; border:1.5px solid var(--sky);" />
      <div style="min-width:0;">
        <strong>${esc(title)} ${username ? `<small style="color:var(--sky);font-weight:600;">@${esc(username)}</small>` : ""}</strong>
        <p style="margin:3px 0 0; word-break:break-word;">${esc(body)}</p>
      </div>
    </div>
    ${!isCall && senderId ? `<form class="arrai-live-alert-reply"><input type="text" maxlength="500" placeholder="Reply instantly…" /><button type="submit" class="button primary">Send ↗</button></form>` : ""}
    <div class="install-popup-actions">
      <button type="button" class="button arrai-alert-dismiss">${isCall ? "✕ Decline" : "Dismiss"}</button>
      ${onAnswer ? `<button type="button" class="button primary arrai-alert-answer">📞 Answer</button>` : (url ? `<a class="button primary" href="${url}">${isCall ? "📞 Answer ↗" : actionText}</a>` : "")}
    </div>`;
  document.body.append(box);
  const close = () => {
    if (isCall) window.arraiStopTone?.();
    box.classList.remove("show");
    setTimeout(() => box.remove(), 220);
  };
  box.querySelector(".install-popup-close")?.addEventListener("click", close);
  box.querySelector(".arrai-alert-answer")?.addEventListener("click", () => {
    if (isCall) window.arraiStopTone?.();
    box.remove();
    onAnswer?.();
  });
  box.querySelector(".arrai-alert-dismiss")?.addEventListener("click", () => {
    if (isCall && onDecline) onDecline();
    close();
  });
  const replyForm = box.querySelector(".arrai-live-alert-reply");
  replyForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const inp = replyForm.querySelector("input");
    const txt = inp?.value.trim();
    if (!txt || !senderId || !window.arraiSupabase) return;
    const btn = replyForm.querySelector("button");
    btn.disabled = true;
    btn.textContent = "…";
    try {
      const auth = await window.arraiAuth;
      if (auth?.user?.id) {
        await window.arraiSupabase.from("direct_messages").insert({
          sender_id: auth.user.id,
          recipient_id: senderId,
          body: txt,
        });
        window.cuteNotice?.("Reply sent ✨");
        close();
      }
    } catch {
      btn.disabled = false;
      btn.textContent = "Send ↗";
    }
  });
  setTimeout(close, isCall ? 30000 : 12000);
};

const closeNotifPopup = (popup, persistDismiss = true) => {
  if (persistDismiss) {
    try { localStorage.setItem(notificationPromptDoneKey, "1"); } catch {}
  }
  if (!popup) return;
  popup.classList.remove("show");
  setTimeout(() => popup.remove(), 240);
};

window.arraiPromptNotifications = (reason = "important") => {
  if (
    !("Notification" in window) ||
    notificationsEnabled() ||
    window.Notification.permission === "denied" ||
    document.querySelector(".notif-popup, .install-popup")
  ) return;
  try {
    if (localStorage.getItem(notificationPromptDoneKey) === "1") return;
    localStorage.setItem(notificationPromptDoneKey, "1");
  } catch { return; }

  const copyMap = {
    music: {
      title: "Turn on playback & release alerts?",
      body: "Get optional updates when new tracks go live or while listening on arrai.in.",
    },
    documents: {
      title: "Enable document & case alerts?",
      body: "Receive browser notifications for E-Sewa tracking, PDF updates, and case milestones.",
    },
    messages: {
      title: "Enable message notifications?",
      body: "Stay updated while browsing when someone sends a DM or community reply.",
    },
    important: {
      title: "Turn on site alerts?",
      body: "Enable optional notifications for important messages and document updates.",
    },
  };
  const copy = copyMap[reason] || copyMap.important;

  const popup = document.createElement("aside");
  popup.className = "notif-popup";
  popup.setAttribute("role", "dialog");
  popup.setAttribute("aria-label", "Notification preference");
  popup.innerHTML = `
    <button type="button" class="install-popup-close" aria-label="Dismiss notification prompt">×</button>
    <div class="install-popup-head">
      <img src="/assets/icon-192.png" alt="" width="38" height="38" />
      <div>
        <strong>${copy.title}</strong>
        <p>${copy.body}</p>
      </div>
    </div>
    <div class="install-popup-actions">
      <button type="button" class="button notif-popup-later">Not now</button>
      <button type="button" class="button primary notif-popup-confirm">Allow alerts</button>
    </div>`;
  document.body.append(popup);
  requestAnimationFrame(() => popup.classList.add("show"));

  const autoHideTimer = setTimeout(() => closeNotifPopup(popup, true), 10000);
  popup.querySelector(".install-popup-close").addEventListener("click", () => {
    clearTimeout(autoHideTimer);
    closeNotifPopup(popup, true);
  });
  popup.querySelector(".notif-popup-later").addEventListener("click", () => {
    clearTimeout(autoHideTimer);
    closeNotifPopup(popup, true);
  });
  popup.querySelector(".notif-popup-confirm").addEventListener("click", async () => {
    clearTimeout(autoHideTimer);
    try {
      const permission = await window.Notification.requestPermission();
      if (permission === "granted") {
        localStorage.setItem(notificationSettingKey, "true");
        const registration = await navigator.serviceWorker?.ready;
        if (registration) {
          await registration.showNotification("Notifications enabled", {
            body: "You will get alerts for important updates while using arrai.in.",
            icon: "/assets/app-icon.svg",
          });
        }
        window.cuteNotice?.("Notifications enabled.");
      } else {
        localStorage.setItem(notificationSettingKey, "false");
        window.cuteNotice?.("Notifications were not enabled.", "warning");
      }
    } catch (error) {
      window.cuteNotice?.(error.message || "Notifications could not be enabled.", "warning");
    }
    closeNotifPopup(popup, true);
  });
};

const pageSlug = navSlug();
if (!document.body.dataset.natureTheme) {
  const natureThemeMap = {
    index: "aurora",
    projects: "ocean",
    services: "ocean",
    about: "ocean",
    contact: "ocean",
    stories: "sakura",
    gallery: "sakura",
    book: "sakura",
    "story-chapter": "sakura",
    "story-character": "sakura",
    music: "nebula",
    esewa: "amber",
    track: "amber",
    apply: "amber",
    resume: "amber",
    detective: "cyber",
    browser: "cyber",
    "client-cases": "cyber",
    community: "royal",
    dm: "royal",
    profile: "royal",
    auth: "royal",
    owner: "royal",
    payments: "emerald",
    netbanking: "emerald",
  };
  document.body.dataset.natureTheme = natureThemeMap[pageSlug] || "ocean";
}
if (["dm", "browser", "community", "track", "client-cases", "esewa"].includes(pageSlug)) {
  const contextualReason = pageSlug === "dm" || pageSlug === "browser" ? "messages" : "documents";
  setTimeout(() => window.arraiPromptNotifications?.(contextualReason), 1800);
}
window.arraiAuth?.then(({ isAuthenticated, user }) => {
  if (!isAuthenticated || !user?.id || !window.arraiSupabase) return;
  const seenGlobalSignals = new Set();
  const handleGlobalCallSignal = async (sig) => {
    if (!sig || pageSlug === "dm" || sig.recipient_id !== user.id) return;
    const key = `${sig.call_id}:${sig.kind}`;
    if (sig.kind === "offer") {
      if (seenGlobalSignals.has(key)) return;
      seenGlobalSignals.add(key);
      let caller = sig.payload?.callerName || "Dreamer";
      let username = "";
      let avatarUrl = "";
      try {
        const { data: p } = await window.arraiSupabase.from("profiles").select("display_name,username,avatar_url").eq("id", sig.sender_id).maybeSingle();
        if (p) {
          caller = p.display_name || caller;
          username = p.username || "";
          avatarUrl = p.avatar_url || "";
        }
      } catch {}
      const callType = sig.payload?.withVideo ? "Video" : "Voice";
      const callUrl = `/dm.html?with=${encodeURIComponent(sig.sender_id)}&answer=${encodeURIComponent(sig.call_id)}`;
      window.arraiPlayTone?.("call");
      window.arraiShowLiveAlert?.({
        title: `${caller}`,
        username,
        avatarUrl,
        body: `Incoming ${callType} Call · Answer right here`,
        url: callUrl,
        isCall: true,
        onAnswer: async () => {
          try {
            let iceServers = [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }];
            try {
              const r = await fetch("/api/turn");
              if (r.ok) { const d = await r.json(); if (Array.isArray(d.iceServers) && d.iceServers.length) iceServers = d.iceServers; }
            } catch {}
            const withVideo = Boolean(sig.payload?.withVideo);
            const localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: withVideo });
            const pc = new RTCPeerConnection({ iceServers });
            localStream.getTracks().forEach((t) => pc.addTrack(t, localStream));

            const modal = document.createElement("div");
            modal.id = "globalActiveCallModal";
            modal.style.cssText = "position:fixed;bottom:18px;right:18px;z-index:10050;width:min(340px,92vw);border-radius:18px;background:rgba(11,20,38,0.97);border:1px solid rgba(56,189,248,0.45);box-shadow:0 20px 50px rgba(0,0,0,0.65);padding:14px;color:#f8fafc;";
            modal.innerHTML = `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
                <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                  <img src="${avatarUrl || "/assets/icon-192.png"}" alt="" style="width:32px;height:32px;border-radius:50%;object-fit:cover;" />
                  <div style="min-width:0;"><strong style="display:block;font-size:0.86rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${caller}</strong><small style="color:#86efac;font-size:0.72rem;">Connected (${callType})</small></div>
                </div>
              </div>
              <video id="gRemoteVid" autoplay playsinline style="width:100%;border-radius:12px;background:#020617;max-height:200px;object-fit:cover;${withVideo ? "" : "display:none;"}"></video>
              <audio id="gRemoteAud" autoplay playsinline></audio>
              <div style="display:flex;justify-content:center;gap:8px;margin-top:10px;flex-wrap:wrap;">
                <button type="button" id="gMicBtn" class="button" style="padding:7px 11px;font-size:0.78rem;">🎙️ Mic</button>
                ${withVideo ? `<button type="button" id="gCamBtn" class="button" style="padding:7px 11px;font-size:0.78rem;">📹 Cam</button>` : ""}
                <button type="button" id="gSpkBtn" class="button" style="padding:7px 11px;font-size:0.78rem;" title="Switch Speaker / Mini Speaker">🔊 Speaker</button>
                <button type="button" id="gEndBtn" class="button" style="padding:7px 12px;font-size:0.78rem;background:#e11d48;border-color:#e11d48;color:#fff;">✕ End</button>
              </div>
            `;
            document.body.append(modal);
            const rVid = modal.querySelector("#gRemoteVid");
            const rAud = modal.querySelector("#gRemoteAud");
            pc.ontrack = (ev) => {
              if (ev.streams?.[0]) {
                if (rVid && withVideo) rVid.srcObject = ev.streams[0];
                if (rAud) rAud.srcObject = ev.streams[0];
              }
            };
            pc.onicecandidate = (ev) => {
              if (ev.candidate) {
                window.arraiSupabase.from("call_signals").insert({ call_id: sig.call_id, sender_id: user.id, recipient_id: sig.sender_id, kind: "ice", payload: { candidate: ev.candidate } }).catch(() => {});
              }
            };
            await pc.setRemoteDescription(new RTCSessionDescription(sig.payload.sdp));
            const ans = await pc.createAnswer();
            await pc.setLocalDescription(ans);
            await window.arraiSupabase.from("call_signals").insert({ call_id: sig.call_id, sender_id: user.id, recipient_id: sig.sender_id, kind: "answer", payload: { sdp: pc.localDescription } });

            const sigCh = window.arraiSupabase.channel(`gcall:${sig.call_id}`)
              .on("postgres_changes", { event: "INSERT", schema: "public", table: "call_signals", filter: `call_id=eq.${sig.call_id}` }, async (ev) => {
                const s = ev.new;
                if (!s || s.sender_id === user.id) return;
                if (s.kind === "ice" && s.payload?.candidate) {
                  await pc.addIceCandidate(new RTCIceCandidate(s.payload.candidate)).catch(() => {});
                } else if (s.kind === "hangup") {
                  cleanup();
                }
              }).subscribe();

            const cleanup = () => {
              try { pc.close(); } catch {}
              localStream.getTracks().forEach((t) => t.stop());
              window.arraiSupabase.removeChannel(sigCh).catch(() => {});
              modal.remove();
            };

            let spkOn = true;
            window.ArraiNative?.setSpeakerphone?.(true);
            modal.querySelector("#gMicBtn")?.addEventListener("click", (e) => {
              const t = localStream.getAudioTracks()[0];
              if (!t) return;
              t.enabled = !t.enabled;
              e.currentTarget.textContent = t.enabled ? "🎙️ Mic" : "🔇 Muted";
            });
            modal.querySelector("#gCamBtn")?.addEventListener("click", (e) => {
              const t = localStream.getVideoTracks()[0];
              if (!t) return;
              t.enabled = !t.enabled;
              e.currentTarget.textContent = t.enabled ? "📹 Cam" : "🚫 Cam Off";
            });
            modal.querySelector("#gSpkBtn")?.addEventListener("click", (e) => {
              spkOn = !spkOn;
              window.ArraiNative?.setSpeakerphone?.(spkOn);
              if (rAud) rAud.volume = spkOn ? 1.0 : 0.35;
              e.currentTarget.textContent = spkOn ? "🔊 Speaker" : "🔈 Mini";
            });
            modal.querySelector("#gEndBtn")?.addEventListener("click", () => {
              window.arraiSupabase.from("call_signals").insert({ call_id: sig.call_id, sender_id: user.id, recipient_id: sig.sender_id, kind: "hangup", payload: {} }).catch(() => {});
              cleanup();
            });
          } catch (err) {
            window.cuteNotice?.("Could not answer call: " + (err.message || "Permission denied"), "error");
          }
        },
        onDecline: () => {
          window.arraiSupabase.from("call_signals").insert({ call_id: sig.call_id, sender_id: user.id, recipient_id: sig.sender_id, kind: "hangup", payload: {} }).catch(() => {});
        },
      });
      showSiteNotification(`Incoming ${callType} Call`, `${caller} is calling you on ARRAI.in`, callUrl, `call-${sig.call_id}`).catch(() => {});
    } else if (sig.kind === "hangup") {
      window.arraiStopTone?.();
      document.querySelector(".arrai-live-alert.is-call")?.remove();
    }
  };

  const subscribeGlobalRealtime = () => {
    const channel = window.arraiSupabase.channel(`site-notifications:${user.id}:${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "direct_messages", filter: `recipient_id=eq.${user.id}` }, async (event) => {
        const message = event.new;
        if (!message || message.sender_id === user.id || String(message.body || "").startsWith("[CALL_LOG]")) return;
        const dmUrl = `/dm.html?with=${encodeURIComponent(message.sender_id)}`;
        const activeWith = new URLSearchParams(location.search).get("with");
        const inActiveThread = pageSlug === "dm" && activeWith === message.sender_id && !document.hidden;
        if (!inActiveThread) {
          let senderName = "Dreamy Message";
          let senderUser = "";
          let senderAvatar = "";
          try {
            const { data: sp } = await window.arraiSupabase.from("profiles").select("display_name,username,avatar_url").eq("id", message.sender_id).maybeSingle();
            if (sp) {
              senderName = sp.display_name || senderName;
              senderUser = sp.username || "";
              senderAvatar = sp.avatar_url || "";
            }
          } catch {}
          window.arraiPlayTone?.("message");
          window.arraiShowLiveAlert?.({
            title: senderName,
            username: senderUser,
            avatarUrl: senderAvatar,
            body: (message.body || "Sent you a media attachment").slice(0, 140),
            actionText: "Open Chat ↗",
            url: dmUrl,
            senderId: message.sender_id,
          });
        }
        showSiteNotification("New Dreamy Message", (message.body || "You have a new private message.").slice(0, 120), dmUrl, `message-${message.id}`).catch(() => {});
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "call_signals", filter: `recipient_id=eq.${user.id}` }, (event) => {
        handleGlobalCallSignal(event.new);
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "posts" }, async (event) => {
        if (event.new.author_id === user.id) return;
        const { data: author, error } = await window.arraiSupabase.from("profiles").select("privacy").eq("id", event.new.author_id).maybeSingle();
        if (error || author?.privacy === "private") return;
        window.arraiPlayTone?.("notify");
        showSiteNotification("New community post", "A member shared a new update.", "/community.html", `post-${event.new.id}`).catch(() => {});
      })
      .subscribe((status) => { if (status === "CHANNEL_ERROR") console.error("Site notification updates could not connect."); });

    window.arraiSupabase.channel(`arrai-instant-call:${user.id}`)
      .on("broadcast", { event: "signal" }, ({ payload }) => {
        if (payload) handleGlobalCallSignal(payload);
      })
      .subscribe();
    return channel;
  };
  let channel = subscribeGlobalRealtime();
  window.addEventListener("online", () => {
    try { window.arraiSupabase.removeChannel(channel); } catch {}
    channel = subscribeGlobalRealtime();
  });
  window.addEventListener("pagehide", () => window.arraiSupabase.removeChannel(channel), { once: true });
}).catch((error) => console.error("Could not start site notifications:", error));

// Universal General Wallpaper Engine (Instant Global Sync for General Wallpapers; 18+ strictly blocked)
(() => {
  const BASE_WALL_KEY = "arrai-custom-wallpaper";
  const GLOBAL_WALL_CACHE = "arrai_global_wallpaper_cache";
  let activeScope = "guest";
  let wallChannel = null;
  try {
    const cachedUser = JSON.parse(localStorage.getItem("arrai_current_user") || "null");
    if (cachedUser?.id) activeScope = cachedUser.id;
  } catch {}
  const getKey = (scope = activeScope) => `${BASE_WALL_KEY}:${scope}`;

  const applyWallpaper = (url) => {
    let layer = document.getElementById("arraiCustomWallpaper");
    if (!url) {
      if (layer) layer.remove();
      document.body.classList.remove("has-custom-wallpaper");
      return;
    }
    if (!layer) {
      layer = document.createElement("div");
      layer.id = "arraiCustomWallpaper";
      layer.className = "arrai-custom-wallpaper";
      layer.setAttribute("aria-hidden", "true");
      document.body.prepend(layer);
    }
    const isVid = /\.(mp4|webm|mov)(\?|$)/i.test(url);
    if (isVid) {
      layer.style.backgroundImage = "none";
      if (layer.dataset.vidSrc !== url) {
        layer.dataset.vidSrc = url;
        layer.innerHTML = `<video src="${url}" autoplay muted loop playsinline style="width:100%;height:100%;object-fit:cover;pointer-events:none;"></video>`;
      }
    } else {
      layer.dataset.vidSrc = "";
      layer.innerHTML = "";
      layer.style.backgroundImage = `url("${url}")`;
    }
    document.body.classList.add("has-custom-wallpaper");
  };

  window.arraiSetWallpaper = async (url, { global = true, isMature = false } = {}) => {
    if (isMature) {
      window.cuteNotice?.("18+ media cannot be set as global wallpaper.", "warning");
      return;
    }
    const cleanUrl = String(url || "").trim();
    try {
      if (cleanUrl) localStorage.setItem(getKey(), cleanUrl);
      else localStorage.removeItem(getKey());
      if (global) {
        if (cleanUrl) localStorage.setItem(GLOBAL_WALL_CACHE, cleanUrl);
        else localStorage.removeItem(GLOBAL_WALL_CACHE);
      }
    } catch {}
    applyWallpaper(cleanUrl);

    if (global) {
      try {
        await fetch("/api/wallpaper", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: cleanUrl, isMature: false }),
        });
        wallChannel?.send({
          type: "broadcast",
          event: "wallpaper-update",
          payload: { url: cleanUrl },
        });
      } catch {}
    }
  };

  try {
    localStorage.removeItem(BASE_WALL_KEY);
    const initialWall = localStorage.getItem(GLOBAL_WALL_CACHE) || localStorage.getItem(getKey()) || "";
    if (initialWall) applyWallpaper(initialWall);
  } catch {}

  // Fetch latest global general wallpaper & subscribe for instant updates across all users
  fetch("/api/wallpaper")
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (!data?.ok) return;
      const globalUrl = data.url || "";
      try {
        if (globalUrl) localStorage.setItem(GLOBAL_WALL_CACHE, globalUrl);
        else localStorage.removeItem(GLOBAL_WALL_CACHE);
      } catch {}
      applyWallpaper(globalUrl);
    })
    .catch(() => {});

  if (window.arraiSupabase) {
    wallChannel = window.arraiSupabase
      .channel("arrai-global-wallpaper")
      .on("broadcast", { event: "wallpaper-update" }, (msg) => {
        const nextUrl = msg?.payload?.url || "";
        try {
          if (nextUrl) localStorage.setItem(GLOBAL_WALL_CACHE, nextUrl);
          else localStorage.removeItem(GLOBAL_WALL_CACHE);
        } catch {}
        applyWallpaper(nextUrl);
      })
      .subscribe();
  }
})();

// Toggleable Winter Snowfall ("Barf")
(() => {
  const SNOW_KEY = "arrai-snow-enabled";
  const renderSnow = (enabled) => {
    const existing = document.querySelector(".arrai-snow-layer");
    if (!enabled || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      if (existing) existing.remove();
      return;
    }
    if (existing) return;
    const snowLayer = document.createElement("div");
    snowLayer.className = "arrai-snow-layer";
    snowLayer.setAttribute("aria-hidden", "true");
    const count = window.innerWidth < 700 ? 22 : 38;
    for (let i = 0; i < count; i += 1) {
      const flake = document.createElement("span");
      flake.className = "arrai-snowflake";
      const size = 2.5 + Math.random() * 4.5;
      flake.style.width = `${size}px`;
      flake.style.height = `${size}px`;
      flake.style.left = `${Math.random() * 100}%`;
      flake.style.setProperty("--snow-dur", `${8 + Math.random() * 10}s`);
      flake.style.setProperty("--snow-delay", `${-Math.random() * 14}s`);
      flake.style.setProperty("--snow-drift", `${(Math.random() - 0.5) * 90}px`);
      flake.style.setProperty("--snow-alpha", `${0.4 + Math.random() * 0.5}`);
      snowLayer.append(flake);
    }
    document.body.append(snowLayer);
  };
  const isSnowOn = () => {
    try { return localStorage.getItem(SNOW_KEY) !== "0"; } catch { return true; }
  };
  window.arraiIsSnowEnabled = isSnowOn;
  window.arraiToggleSnow = () => {
    const next = !isSnowOn();
    try { localStorage.setItem(SNOW_KEY, next ? "1" : "0"); } catch {}
    renderSnow(next);
    return next;
  };
  renderSnow(isSnowOn());
})();

// Native Android Hybrid Bridge Helpers (when running inside ARRAI Android APK)
window.arraiNativeNotify = (title, body, url = "/") => {
  if (window.ArraiNative?.showNotification) {
    try { window.ArraiNative.showNotification(String(title || "ARRAI"), String(body || ""), String(url || "/")); return true; } catch {}
  }
  return false;
};
window.arraiNativeSetWallpaper = (imageUrl, target = "both") => {
  if (window.ArraiNative?.setWallpaper) {
    try { window.ArraiNative.setWallpaper(String(imageUrl), String(target)); return true; } catch {}
  }
  return false;
};
window.arraiNativeSaveWallpaper = (imageUrl, filename = "") => {
  if (window.ArraiNative?.saveWallpaper) {
    try { window.ArraiNative.saveWallpaper(String(imageUrl), String(filename)); return true; } catch {}
  }
  return false;
};

// Universal Master User Profile (Synced across E-Sewa, Contact, Detective, Wallet, Community & Bubble Menu)
window.arraiMasterProfile = null;
const applyMasterProfileToForms = (profile) => {
  if (!profile) return;
  const fillIfEmpty = (selectors, value) => {
    if (!value) return;
    document.querySelectorAll(selectors).forEach((el) => {
      if (el && !el.value) el.value = value;
    });
  };
  fillIfEmpty('input[name="name"], #applicantName, #custName, #fullName, #clientName', profile.displayName);
  fillIfEmpty('input[name="email"], #applicantEmail, #custEmail, #clientEmail', profile.email);
  document.querySelectorAll(".nav-account").forEach((el) => {
    el.href = "profile.html";
  });
};

// Red Anime Mascot Bubble Menu + User Settings (Festive Mode, Snowfall, Reset BG, Navigation & Master Profile)
(() => {
  if (document.body.classList.contains("auth-page") || document.querySelector(".anime-companion")) return;
  const wrap = document.createElement("aside");
  wrap.className = "anime-companion";
  wrap.setAttribute("aria-label", "ARRAI Quick Menu & Profile");

  const isXmasOn = () => {
    try { return localStorage.getItem("arrai-xmas-preview") === "1"; } catch { return false; }
  };

  wrap.innerHTML = `
    <div class="anime-bubble-menu" id="arraiBubbleMenu" hidden>
      <div class="anime-bubble-profile-row">
        <a class="anime-bubble-profile" href="auth.html?next=profile" id="bubbleMasterProfile">
          <span class="anime-bubble-avatar-ring">
            <img id="bubbleProfileAvatar" src="assets/anime-hoodie-cat.jpg" alt="Profile" />
          </span>
          <div style="min-width:0;">
            <b id="bubbleProfileName">Sign In</b>
            <small id="bubbleProfileHandle">Continue with Google or ARRAI ID ↗</small>
          </div>
        </a>
        <button type="button" class="anime-bubble-cam-btn" id="bubbleChangePhotoBtn" hidden title="Change Profile Photo">📷</button>
        <input type="file" id="bubblePhotoInput" accept="image/*" hidden />
      </div>
      <div class="bubble-search-wrap">
        <input type="search" id="bubbleSearchInput" placeholder="🔍 Search ARRAI, @users, or Web…" autocomplete="off" />
        <div id="bubbleSearchResults" class="bubble-search-results" hidden></div>
      </div>
      <div class="anime-bubble-grid">
        <a class="anime-bubble-pill" href="/">🏠 Home</a>
        <a class="anime-bubble-pill" href="/esewa">🏛 E-Sewa</a>
        <a class="anime-bubble-pill" href="/track">📋 Track</a>
        <a class="anime-bubble-pill" href="/gallery">🎴 Pinboard</a>
        <a class="anime-bubble-pill" href="/stories">📖 Stories</a>
        <a class="anime-bubble-pill" href="/book">📚 Book Reader</a>
        <a class="anime-bubble-pill" href="/music">🎵 Music</a>
        <a class="anime-bubble-pill" href="/payment">💳 Payment &amp; Wallet</a>
        <a class="anime-bubble-pill" href="/detective">🔍 Detective</a>
        <a class="anime-bubble-pill" href="/chess">♟ Chess</a>
        <a class="anime-bubble-pill" href="/community">💬 Community</a>
        <a class="anime-bubble-pill" href="/dm">✨ Dreamy Messages</a>
        <a class="anime-bubble-pill" href="/projects">💼 Work</a>
        <a class="anime-bubble-pill" href="/about">ℹ About</a>
        <a class="anime-bubble-pill" href="/contact">📞 Contact</a>
        <a class="anime-bubble-pill" href="https://github.com/Abhishekrai124/AR/raw/main/downloads/arrai-native-app.apk" target="_blank" rel="noopener" style="border-color:rgba(16,185,129,0.45); color:#6ee7b7;">📱 Get Android App</a>
        <button type="button" class="anime-bubble-pill" id="bubbleEditPageBtn" hidden style="border-color:rgba(56,189,248,0.6); color:#7dd3fc;">✏️ Edit Page</button>
        <button type="button" class="anime-bubble-pill" id="bubbleStealthToggleBtn" hidden style="border-color:rgba(244,114,182,0.55); color:#fbcfe8;">👁️ My Data: ON</button>
        <a class="anime-bubble-pill" href="/owner" id="bubbleOwnerPill" hidden style="border-color:rgba(253,230,138,0.45); color:#fde68a;">👑 Owner Studio</a>
      </div>
      <div class="anime-bubble-settings">
        <button type="button" class="anime-bubble-setting-btn" id="bubbleSakuraToggle">🌸 Sakura: ON</button>
        <button type="button" class="anime-bubble-setting-btn" id="bubbleSnowToggle">❄️ Snow: ON</button>
        <button type="button" class="anime-bubble-setting-btn" id="bubbleXmasToggle">🎄 Festive: OFF</button>
        <button type="button" class="anime-bubble-setting-btn" id="bubbleResetBg">↺ Reset BG</button>
        <button type="button" class="anime-bubble-setting-btn" id="bubbleHideMenuBtn">👁️ Hide Menu</button>
        <button type="button" class="anime-bubble-setting-btn" id="bubbleLogoutBtn" hidden style="border-color:rgba(244,63,94,0.45); color:#fda4af;">🚪 Sign Out</button>
      </div>
    </div>
    <button type="button" class="anime-dm-dock-btn" id="arraiDmDockBtn" hidden aria-label="Open Dreamy Messages" title="Dreamy Messages · This is my world">✨</button>
    <button type="button" class="anime-companion-btn" id="arraiBubbleTrigger" aria-expanded="false" aria-label="Open ARRAI Quick Bubble Menu">
      <img class="anime-companion-avatar" id="arraiTriggerAvatar" src="assets/anime-hoodie-cat.jpg" alt="ARRAI Menu Mascot" draggable="false" />
      <div class="anime-companion-meta">
        <b id="arraiTriggerTitle">ARRAI Menu ✦</b>
        <small id="arraiTriggerSub">Tap for Bubbles</small>
      </div>
    </button>
  `;
  document.body.append(wrap);

  const menu = wrap.querySelector("#arraiBubbleMenu");
  const trigger = wrap.querySelector("#arraiBubbleTrigger");
  const sakuraBtn = wrap.querySelector("#bubbleSakuraToggle");
  const snowBtn = wrap.querySelector("#bubbleSnowToggle");
  const xmasBtn = wrap.querySelector("#bubbleXmasToggle");
  const resetBgBtn = wrap.querySelector("#bubbleResetBg");
  const hideMenuBtn = wrap.querySelector("#bubbleHideMenuBtn");
  const bubbleLogoutBtn = wrap.querySelector("#bubbleLogoutBtn");

  const restorePill = document.createElement("button");
  restorePill.type = "button";
  restorePill.id = "arraiRestoreMenuPill";
  restorePill.className = "arrai-restore-menu-pill";
  restorePill.textContent = "✦ Menu";
  restorePill.hidden = true;
  document.body.append(restorePill);

  const setMenuHidden = (hide) => {
    wrap.hidden = hide;
    menu.hidden = true;
    restorePill.hidden = !hide;
    try { localStorage.setItem("arrai_menu_hidden", hide ? "1" : "0"); } catch {}
  };
  try {
    if (localStorage.getItem("arrai_menu_hidden") === "1") setMenuHidden(true);
  } catch {}
  hideMenuBtn?.addEventListener("click", () => setMenuHidden(true));
  restorePill.addEventListener("click", () => setMenuHidden(false));

  // Standalone fixed menu + smart viewport-aware placement (never shifts trigger or clips off-screen)
  document.body.append(menu);
  if (!document.querySelector('link[href*="style.css"]')) {
    const fallbackStyle = document.createElement("style");
    fallbackStyle.textContent = `
      .anime-companion{position:fixed;right:18px;bottom:20px;z-index:2147483000!important;pointer-events:auto;font-family:system-ui,-apple-system,sans-serif}
      .anime-companion-btn{pointer-events:auto;display:flex;align-items:center;gap:9px;padding:5px 12px 5px 5px;border-radius:999px;border:1px solid rgba(249,168,212,.48);background:rgba(15,23,42,.94);color:#fff;cursor:grab;touch-action:none;user-select:none;box-shadow:0 12px 32px rgba(0,0,0,.48)}
      .anime-companion-avatar{width:40px;height:40px;border-radius:50%;object-fit:cover;border:2px solid #f9a8d4}
      .anime-companion-meta{text-align:left;line-height:1.15}.anime-companion-meta b{display:block;font-size:12px;color:#fbcfe8}.anime-companion-meta small{font-size:10px;color:#38bdf8}
      .anime-bubble-menu{position:fixed;z-index:2147483001!important;pointer-events:auto;width:min(360px,calc(100vw - 24px));max-height:74vh;overflow-y:auto;padding:16px;border-radius:24px;border:1px solid rgba(249,168,212,.36);background:rgba(9,17,30,.97);box-shadow:0 24px 70px rgba(0,0,0,.65);display:grid;gap:12px}
      .anime-bubble-menu[hidden]{display:none!important}
      .anime-bubble-profile-row{display:flex;align-items:center;gap:8px}.anime-bubble-profile{flex:1;display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:999px;background:rgba(30,41,59,.85);color:#fff;text-decoration:none}
      .anime-bubble-avatar-ring{width:40px;height:40px;border-radius:50%;overflow:hidden;flex-shrink:0}.anime-bubble-avatar-ring img{width:100%;height:100%;object-fit:cover}
      .anime-bubble-cam-btn{width:38px;height:38px;border-radius:50%;border:1px solid rgba(125,211,252,.36);background:rgba(15,23,42,.9);color:#fff;cursor:pointer}
      .anime-bubble-grid,.anime-bubble-settings{display:flex;flex-wrap:wrap;gap:7px}
      .anime-bubble-pill,.anime-bubble-setting-btn{padding:7px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.15);background:rgba(15,23,42,.85);color:#e2e8f0;font-size:12px;font-weight:700;text-decoration:none;cursor:pointer}
      .anime-bubble-setting-btn.is-on{border-color:rgba(16,185,129,.55);color:#6ee7b7}
    `;
    document.head.append(fallbackStyle);
  }
  const cyberDock = document.getElementById("cyberQuickDock");
  if (cyberDock) cyberDock.style.bottom = "86px";

  const positionMenuSmartly = () => {
    if (menu.hidden) return;
    const rect = trigger.getBoundingClientRect();
    const menuW = Math.min(360, window.innerWidth - 24);
    const spaceAbove = rect.top - 12;
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const openAbove = spaceAbove >= spaceBelow || spaceBelow < 220;
    const availH = Math.max(180, (openAbove ? spaceAbove : spaceBelow) - 8);

    const left = Math.max(12, Math.min(window.innerWidth - menuW - 12, rect.right - menuW));
    menu.style.left = `${left}px`;
    menu.style.right = "auto";
    menu.style.maxHeight = `${Math.min(540, availH)}px`;
    if (openAbove) {
      menu.style.top = "auto";
      menu.style.bottom = `${Math.max(12, window.innerHeight - rect.top + 10)}px`;
    } else {
      menu.style.bottom = "auto";
      menu.style.top = `${Math.max(12, rect.bottom + 10)}px`;
    }
  };

  // Hold & Drag Anywhere (strictly bounded to viewport, never moves menu off-screen)
  const POS_KEY = "arrai_bubble_pos";
  const clampPos = (left, top) => {
    const w = wrap.offsetWidth || 56;
    const h = wrap.offsetHeight || 56;
    return {
      left: Math.max(8, Math.min(window.innerWidth - w - 8, left)),
      top: Math.max(8, Math.min(window.innerHeight - h - 8, top)),
    };
  };
  try {
    const savedPos = JSON.parse(localStorage.getItem(POS_KEY) || "null");
    if (savedPos && Number.isFinite(savedPos.left) && Number.isFinite(savedPos.top)) {
      const c = clampPos(savedPos.left, savedPos.top);
      wrap.style.right = "auto";
      wrap.style.bottom = "auto";
      wrap.style.left = `${c.left}px`;
      wrap.style.top = `${c.top}px`;
    }
  } catch {}

  let dragStart = null;
  let wasDragged = false;
  trigger.addEventListener("pointerdown", (e) => {
    if (e.button && e.button !== 0) return;
    const rect = wrap.getBoundingClientRect();
    dragStart = { x: e.clientX, y: e.clientY, left: rect.left, top: rect.top };
    wasDragged = false;
    trigger.setPointerCapture?.(e.pointerId);
  });
  trigger.addEventListener("pointermove", (e) => {
    if (!dragStart) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    if (!wasDragged && Math.hypot(dx, dy) < 6) return;
    wasDragged = true;
    menu.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    const c = clampPos(dragStart.left + dx, dragStart.top + dy);
    wrap.style.right = "auto";
    wrap.style.bottom = "auto";
    wrap.style.left = `${c.left}px`;
    wrap.style.top = `${c.top}px`;
  });
  const finishDrag = () => {
    if (dragStart && wasDragged) {
      const rect = wrap.getBoundingClientRect();
      try { localStorage.setItem(POS_KEY, JSON.stringify({ left: rect.left, top: rect.top })); } catch {}
    }
    dragStart = null;
  };
  trigger.addEventListener("pointerup", finishDrag);
  trigger.addEventListener("pointercancel", finishDrag);
  window.addEventListener("resize", positionMenuSmartly);

  bubbleLogoutBtn?.addEventListener("click", () => window.logout?.());

  const camBtn = wrap.querySelector("#bubbleChangePhotoBtn");
  const photoInput = wrap.querySelector("#bubblePhotoInput");

  const renderBubbleUser = (profile) => {
    const linkEl = menu.querySelector("#bubbleMasterProfile");
    const nameEl = menu.querySelector("#bubbleProfileName");
    const handleEl = menu.querySelector("#bubbleProfileHandle");
    const avatarEl = menu.querySelector("#bubbleProfileAvatar");
    const trigAvatar = wrap.querySelector("#arraiTriggerAvatar");
    const trigTitle = wrap.querySelector("#arraiTriggerTitle");
    const trigSub = wrap.querySelector("#arraiTriggerSub");
    const ownerPill = menu.querySelector("#bubbleOwnerPill");
    const editPageBtn = menu.querySelector("#bubbleEditPageBtn");
    const stealthBtn = menu.querySelector("#bubbleStealthToggleBtn");

    if (!profile) {
      if (linkEl) linkEl.href = "/auth?next=profile";
      if (nameEl) nameEl.textContent = "Sign In";
      if (handleEl) handleEl.textContent = "Continue with Google or ARRAI ID ↗";
      if (avatarEl) avatarEl.src = "assets/anime-hoodie-cat.jpg";
      if (trigAvatar) trigAvatar.src = "assets/anime-hoodie-cat.jpg";
      if (trigTitle) trigTitle.textContent = "Sign In";
      if (trigSub) trigSub.textContent = "Menu";
      if (ownerPill) ownerPill.hidden = true;
      if (editPageBtn) editPageBtn.hidden = true;
      if (stealthBtn) stealthBtn.hidden = true;
      if (camBtn) camBtn.hidden = true;
      if (bubbleLogoutBtn) bubbleLogoutBtn.hidden = true;
      return;
    }

    if (linkEl) linkEl.href = profile.username ? `/${encodeURIComponent(profile.username)}` : "/profile";
    if (camBtn) camBtn.hidden = false;
    if (bubbleLogoutBtn) bubbleLogoutBtn.hidden = false;
    if (nameEl) {
      nameEl.textContent = profile.displayName;
      if (profile.blueTick || profile.goldTick) {
        const tick = document.createElement("span");
        tick.className = "verified blue";
        tick.title = "Verified";
        tick.textContent = "✓";
        nameEl.append(tick);
      }
    }
    const arraiId = profile.arraiId || (profile.id ? `AR-${String(profile.id).replace(/-/g, "").slice(0, 4).toUpperCase()}-${String(profile.id).replace(/-/g, "").slice(4, 8).toUpperCase()}` : "");
    if (handleEl) handleEl.textContent = `@${profile.username}${arraiId ? ` · ${arraiId}` : ""} ↗`;
    if (avatarEl) avatarEl.src = profile.avatarUrl;
    if (trigAvatar) trigAvatar.src = profile.avatarUrl;
    if (trigTitle) trigTitle.textContent = (profile.displayName || "Member").split(" ")[0].slice(0, 14);
    if (trigSub) trigSub.textContent = `@${profile.username}`;
    const isOwner = (profile.email || "").toLowerCase() === ownerEmail;
    if (ownerPill) ownerPill.hidden = !isOwner;
    if (editPageBtn) editPageBtn.hidden = !isOwner;
    if (stealthBtn) {
      stealthBtn.hidden = !isOwner;
      const off = window.arraiIsStealthMode?.();
      stealthBtn.textContent = off ? "🕵️ My Data: OFF" : "👁️ My Data: ON";
    }
  };

  // Global Owner Identity Stealth / Pure arrai.in Brand Mode (Default ON for all visitors; Owner can toggle ON/OFF)
  const STEALTH_KEY = "arrai_stealth_brand_mode";
  window.arraiIsStealthMode = () => {
    try { return localStorage.getItem(STEALTH_KEY) !== "0"; } catch { return true; }
  };
  window.applyArraiStealthMode = () => {
    if (!window.arraiIsStealthMode()) return;
    document.title = document.title.replace(/Abhishek\s*Rai/gi, "arrai.in");
    document.querySelectorAll('meta[name="description"], meta[name="author"]').forEach((m) => {
      if (m.content) m.content = m.content.replace(/Abhishek\s*Rai/gi, "arrai.in");
    });
    document.querySelectorAll(".founder, #founderCards, .owner-tag, [data-owner-only]").forEach((el) => {
      el.style.display = "none";
    });
    const headerOwnerBtn = document.querySelector('a[href="/owner"]:not(#bubbleOwnerPill), #ownerStudioLink');
    if (headerOwnerBtn) headerOwnerBtn.style.display = "none";
    const replacements = [
      [/Abhishek\s*Rai/gi, "arrai.in"],
      [/abhishekrai6897@gmail\.com/gi, "support@arrai.in"],
      [/\+91\s*7009446821|7009446821/g, "arrai.in Support"],
      [/Shaa?n\s*Cyber\s*Cafe/gi, "ARRAI Digital Services"],
      [/शान\s*साइबर\s*कैफे/g, "ARRAI डिजिटल सेवा"],
      [/शान\s*ई-सेवा/g, "ई-सेवा"],
      [/RaiGenZ\s*Foundation/gi, "ARRAI"],
      [/AR\s*Tech\s*Solutions/gi, "ARRAI"],
      [/Founder\s*&?\s*CEO/gi, "ARRAI Platform"],
      [/Platform\s*Owner/gi, "ARRAI Member"],
      [/♛\s*Owner\s*·\s*all\s*access/gi, "Standard member"],
      [/arrai\.in\s*·\s*OWNER/gi, ""],
    ];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent || parent.closest("script, style, textarea, input, #arraiBubbleMenu, #profilePage, #profileDetails")) continue;
      const isUserIdentityEl = Boolean(parent.closest(".dm-person b, .chat-row b, .profile-link, .person-row b, header nav, .header-user-pill"));
      let txt = node.nodeValue;
      let changed = false;
      for (const [re, rep] of replacements) {
        if (isUserIdentityEl && re.source.includes("Abhishek")) continue;
        if (re.test(txt)) { txt = txt.replace(re, rep); changed = true; }
      }
      if (changed) node.nodeValue = txt;
    }
    document.querySelectorAll('a[href^="mailto:"], a[href^="tel:"], a[href*="wa.me/917009446821"]').forEach((a) => {
      if (a.closest("#profilePage")) return;
      if (/abhishekrai6897/i.test(a.href)) a.href = "mailto:support@arrai.in";
      if (/7009446821/.test(a.href)) { a.href = "/contact"; a.removeAttribute("target"); }
    });
    document.querySelectorAll('a[href*="upi://pay"]').forEach((a) => {
      if (a.closest("#profilePage")) return;
      if (/ABHISHEK/i.test(a.href)) a.href = a.href.replace(/ABHISHEK(%20|\s)+RAI/gi, "ARRAI");
    });
    document.querySelectorAll("img[alt]").forEach((img) => {
      if (img.closest("#profilePage")) return;
      if (/Abhishek/i.test(img.alt)) img.alt = img.alt.replace(/Abhishek\s*Rai/gi, "arrai.in");
    });
  };
  if (window.arraiIsStealthMode()) {
    window.applyArraiStealthMode();
    new MutationObserver(() => window.applyArraiStealthMode()).observe(document.body, { childList: true, subtree: true });
  }

  // Global Supabase Sync for Owner My Data ON/OFF across ALL visitors worldwide
  const syncGlobalStealthFromServer = async () => {
    try {
      const sb = window.arraiSupabase;
      if (!sb) return;
      const [{ data: ownerProf }, { data: siteRow }] = await Promise.all([
        sb.from("profiles").select("social_links").eq("community_role", "owner").limit(1).maybeSingle(),
        sb.from("site_settings").select("site_name").eq("id", "global").maybeSingle(),
      ]);
      const sl = ownerProf?.social_links;
      let isPublic = null;
      if (sl && typeof sl.owner_data_public === "boolean") {
        isPublic = sl.owner_data_public;
      } else if (siteRow?.site_name) {
        isPublic = /Abhishek/i.test(siteRow.site_name);
      }
      if (typeof isPublic === "boolean") {
        const serverStealth = !isPublic;
        const localStealth = window.arraiIsStealthMode();
        localStorage.setItem(STEALTH_KEY, serverStealth ? "1" : "0");
        if (serverStealth !== localStealth) {
          if (serverStealth) {
            window.applyArraiStealthMode();
          } else {
            location.reload();
          }
        }
      }
    } catch {}
  };
  setTimeout(syncGlobalStealthFromServer, 120);
  setInterval(syncGlobalStealthFromServer, 12000);

  const stealthToggleBtn = document.querySelector("#bubbleStealthToggleBtn") || wrap.querySelector("#bubbleStealthToggleBtn");
  stealthToggleBtn?.addEventListener("click", async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const nextOff = !window.arraiIsStealthMode();
    try { localStorage.setItem(STEALTH_KEY, nextOff ? "1" : "0"); } catch {}
    stealthToggleBtn.textContent = nextOff ? "🕵️ My Data: OFF" : "👁️ My Data: ON";
    if (nextOff) window.applyArraiStealthMode();
    try {
      const sb = window.arraiSupabase;
      if (sb) {
        const { data: sess } = await sb.auth.getSession();
        const token = sess?.session?.access_token;
        if (token) {
          await fetch("/api/owner", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify({ action: "set-owner-data-public", public: !nextOff }),
          });
        }
      }
    } catch {}
    window.cuteNotice?.(nextOff ? "My Data: OFF — Hidden globally for everyone 🕵️" : "My Data: ON — Publicly visible to everyone 👁️", "success");
    setTimeout(() => location.reload(), 250);
  });

  camBtn?.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    photoInput?.click();
  });

  photoInput?.addEventListener("change", async () => {
    const file = photoInput.files?.[0];
    const profile = window.arraiMasterProfile;
    if (!file || !profile?.id || !window.arraiSupabase) return;
    camBtn.disabled = true;
    camBtn.textContent = "⏳";
    try {
      const path = `${profile.id}/avatar-${Date.now()}-${file.name.replace(/[^a-z0-9._-]/gi, "-")}`;
      const { error: upErr } = await window.arraiSupabase.storage.from("avatars").upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const newUrl = window.arraiSupabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
      await window.arraiSupabase.from("profiles").update({ avatar_url: newUrl }).eq("id", profile.id);
      profile.avatarUrl = newUrl;
      window.arraiMasterProfile = profile;
      try { localStorage.setItem("arrai_master_profile", JSON.stringify(profile)); } catch {}
      renderBubbleUser(profile);
      document.querySelectorAll(".nav-account img, #profileAvatarImg").forEach((img) => { img.src = newUrl; });
      window.cuteNotice?.("Profile photo updated across arrai.in! ✨");
    } catch (err) {
      window.cuteNotice?.(err.message || "Could not update profile photo.", "error");
    } finally {
      camBtn.disabled = false;
      camBtn.textContent = "📷";
      photoInput.value = "";
    }
  });

  // Immediately hydrate from localStorage (or Supabase auth token) so signed-in users never see "Sign In"
  try {
    let cachedMaster = JSON.parse(localStorage.getItem("arrai_master_profile") || "null");
    let cachedUser = JSON.parse(localStorage.getItem("arrai_current_user") || "null");
    if (!cachedUser?.id) {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("sb-") && k.endsWith("-auth-token")) {
          const parsed = JSON.parse(localStorage.getItem(k) || "null");
          const u = parsed?.user || parsed?.currentSession?.user;
          if (u?.id) {
            cachedUser = {
              id: u.id,
              email: u.email,
              name: u.user_metadata?.full_name || u.user_metadata?.name || u.email?.split("@")[0] || "Member",
              avatarUrl: u.user_metadata?.avatar_url || u.user_metadata?.picture || "",
            };
            break;
          }
        }
      }
    }
    if (cachedMaster?.id) {
      window.arraiMasterProfile = cachedMaster;
      renderBubbleUser(cachedMaster);
      applyMasterProfileToForms(cachedMaster);
    } else if (cachedUser?.id) {
      const quickProfile = {
        id: cachedUser.id,
        email: cachedUser.email || "",
        displayName: cachedUser.name || cachedUser.email?.split("@")[0] || "Member",
        username: cachedUser.email?.split("@")[0] || "member",
        avatarUrl: cachedUser.avatarUrl || avatarFallback(cachedUser.name),
        blueTick: (cachedUser.email || "").toLowerCase() === ownerEmail,
        goldTick: false,
      };
      window.arraiMasterProfile = quickProfile;
      renderBubbleUser(quickProfile);
      applyMasterProfileToForms(quickProfile);
    }
  } catch {}

  const syncSettingsUI = () => {
    const sakuraOn = window.arraiIsSakuraEnabled?.() ?? true;
    const snowOn = window.arraiIsSnowEnabled?.() ?? true;
    const xmasOn = isXmasOn();
    sakuraBtn.textContent = sakuraOn ? "🌸 Sakura: ON" : "🌸 Sakura: OFF";
    sakuraBtn.classList.toggle("is-on", sakuraOn);
    snowBtn.textContent = snowOn ? "❄️ Snow: ON" : "❄️ Snow: OFF";
    snowBtn.classList.toggle("is-on", snowOn);
    xmasBtn.textContent = xmasOn ? "🎄 Festive: ON" : "🎄 Festive: OFF";
    xmasBtn.classList.toggle("is-on", xmasOn);
  };
  syncSettingsUI();
  window.arraiSyncEffectToggles = syncSettingsUI;

  trigger.addEventListener("click", (e) => {
    e.stopPropagation();
    if (wasDragged) { wasDragged = false; return; }
    const opening = menu.hidden;
    menu.hidden = !opening;
    trigger.setAttribute("aria-expanded", String(opening));
    if (opening) positionMenuSmartly();
  });

  document.addEventListener("click", (e) => {
    if (!menu.hidden && !wrap.contains(e.target) && !menu.contains(e.target)) {
      menu.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
    }
  });

  sakuraBtn.addEventListener("click", () => {
    const next = window.arraiToggleSakura?.();
    syncSettingsUI();
    window.cuteNotice?.(next ? "Sakura petals enabled 🌸" : "Sakura petals paused.");
  });

  snowBtn.addEventListener("click", () => {
    const next = window.arraiToggleSnow?.();
    syncSettingsUI();
    window.cuteNotice?.(next ? "Winter snowfall enabled ❄️" : "Snowfall paused.");
  });

  xmasBtn.addEventListener("click", () => {
    const next = !isXmasOn();
    try { localStorage.setItem("arrai-xmas-preview", next ? "1" : "0"); } catch {}
    syncSettingsUI();
    window.cuteNotice?.(next ? "Festive 3D mode enabled! Reloading…" : "Festive mode turned off. Reloading…");
    setTimeout(() => window.location.reload(), 650);
  });

  resetBgBtn.addEventListener("click", () => {
    window.arraiSetWallpaper?.("");
    window.cuteNotice?.("Personal background reset to site theme.");
  });

  const syncLiveProfile = async (user) => {
    if (!user?.id) {
      window.arraiMasterProfile = null;
      renderBubbleUser(null);
      return;
    }
    let profileRow = {};
    if (window.arraiSupabase) {
      try {
        const res = await window.arraiSupabase
          .from("profiles")
          .select("username,display_name,avatar_url,bio,privacy,blue_tick,gold_tick,community_role")
          .eq("id", user.id)
          .maybeSingle();
        if (res?.data) {
          profileRow = res.data;
        } else if (res?.error) {
          const fallback = await window.arraiSupabase
            .from("profiles")
            .select("username,display_name,avatar_url,bio")
            .eq("id", user.id)
            .maybeSingle();
          profileRow = fallback?.data || {};
        }
      } catch {}
    }
    const displayName = profileRow.display_name || user.name || user.email?.split("@")[0] || "Member";
    const username = profileRow.username || user.email?.split("@")[0] || "member";
    const avatarUrl = profileRow.avatar_url || user.avatarUrl || avatarFallback(displayName);
    const isVerified = Boolean(profileRow.blue_tick || profileRow.community_role === "owner" || user.email?.toLowerCase() === ownerEmail);
    const arraiId = `AR-${String(user.id).replace(/-/g, "").slice(0, 4).toUpperCase()}-${String(user.id).replace(/-/g, "").slice(4, 8).toUpperCase()}`;
    window.arraiMasterProfile = {
      id: user.id,
      arraiId,
      email: user.email || "",
      displayName,
      username,
      avatarUrl,
      bio: profileRow.bio || "",
      privacy: profileRow.privacy || "public",
      socialLinks: profileRow.social_links || {},
      blueTick: isVerified,
      goldTick: Boolean(profileRow.gold_tick),
    };
    try { localStorage.setItem("arrai_master_profile", JSON.stringify(window.arraiMasterProfile)); } catch {}
    renderBubbleUser(window.arraiMasterProfile);
    applyMasterProfileToForms(window.arraiMasterProfile);
  };

  window.arraiAuth?.then(async ({ isAuthenticated, user }) => {
    if (isAuthenticated && user?.id) await syncLiveProfile(user);
    else renderBubbleUser(null);
  }).catch(() => {});

  window.arraiSupabase?.auth?.onAuthStateChange?.((event, session) => {
    const sUser = session?.user;
    if (sUser) {
      syncLiveProfile({
        id: sUser.id,
        email: sUser.email,
        name: sUser.user_metadata?.full_name || sUser.user_metadata?.name || sUser.email?.split("@")[0],
        avatarUrl: sUser.user_metadata?.avatar_url || sUser.user_metadata?.picture || "",
      });
    } else if (event === "SIGNED_OUT") {
      renderBubbleUser(null);
    }
  });

  // 1. Live ARRAI + Member + Web Search Engine inside Bubble Menu
  const searchInput = menu.querySelector("#bubbleSearchInput");
  const searchResults = menu.querySelector("#bubbleSearchResults");
  const siteIndex = [
    { label: "♟ ARRAI Chess", url: "chess.html", keys: "chess game bot elo" },
    { label: "🏛 E-Sewa", url: "esewa.html", keys: "esewa services pan aadhar" },
    { label: "🎴 Pinboard", url: "gallery.html", keys: "gallery wallpapers anime" },
    { label: "✨ Dreamy Messages", url: "dm.html", keys: "dreamy dm messenger chat call video" },
    { label: "💳 Payment & Wallet", url: "payment.html", keys: "payment wallet upi recharge netbanking pay balance" },
    { label: "🎵 Music", url: "music.html", keys: "music audio songs" },
    { label: "📖 Stories", url: "stories.html", keys: "stories lore" },
    { label: "📚 Book Reader", url: "book.html", keys: "book reader pdf" },
    { label: "🔍 Detective", url: "detective.html", keys: "detective cases" },
    { label: "👤 Master Profile", url: "profile.html", keys: "profile edit account" },
  ];
  let searchTimer = null;
  searchInput?.addEventListener("input", () => {
    const q = searchInput.value.trim();
    if (!q) { searchResults.hidden = true; searchResults.innerHTML = ""; return; }
    const ql = q.toLowerCase();
    const pageHits = siteIndex.filter((x) => x.label.toLowerCase().includes(ql) || x.keys.includes(ql)).slice(0, 4);
    searchResults.hidden = false;
    searchResults.innerHTML = pageHits.map((p) => `<a href="${p.url}"><span>${p.label}</span><small>Page ↗</small></a>`).join("")
      + `<a href="https://www.google.com/search?q=${encodeURIComponent(q)}" target="_blank" rel="noreferrer noopener"><span>🔍 Search "${q.slice(0, 22)}" on Google</span><small>Web ↗</small></a>`;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(async () => {
      if (!window.arraiSupabase || q.length < 2) return;
      try {
        const clean = q.replace(/[%_,]/g, "");
        const { data } = await window.arraiSupabase.from("profiles").select("id,username,display_name").or(`username.ilike.%${clean}%,display_name.ilike.%${clean}%`).limit(3);
        if (data?.length && searchInput.value.trim() === q) {
          const userHtml = data.map((u) => `<a href="/${encodeURIComponent(u.username)}"><span>👤 ${u.display_name || u.username} (@${u.username})</span><small>arrai.in/${u.username} ↗</small></a>`).join("");
          searchResults.innerHTML = userHtml + searchResults.innerHTML;
        }
      } catch {}
    }, 260);
  });
  searchInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const q = searchInput.value.trim();
      if (q) window.open(`https://www.google.com/search?q=${encodeURIComponent(q)}`, "_blank", "noopener,noreferrer");
    }
  });

  // 2. Persistent Floating DM & Call Pop-up Button above Menu Circle
  const dmDockBtn = wrap.querySelector("#arraiDmDockBtn");
  if (dmDockBtn && !document.body.classList.contains("dm-page") && window.self === window.top) {
    dmDockBtn.hidden = false;
    const dmPopup = document.createElement("aside");
    dmPopup.id = "arraiDmPopup";
    dmPopup.className = "arrai-dm-popup";
    dmPopup.hidden = true;
    dmPopup.innerHTML = `
      <div class="arrai-dm-popup-head">
        <strong>✨ Dreamy Messages · This is my world</strong>
        <div class="arrai-dm-popup-actions">
          <button type="button" id="dmPopMinBtn" title="Minimize">🗕</button>
          <button type="button" id="dmPopMaxBtn" title="Maximize">⛶</button>
          <a href="dm.html" title="Open Full Page">↗</a>
          <button type="button" id="dmPopCloseBtn" title="Close">×</button>
        </div>
      </div>
      <iframe id="arraiDmPopupFrame" src="about:blank" allow="camera; microphone; display-capture; fullscreen" style="width:100%;height:100%;border:0;background:#08101d;"></iframe>
    `;
    document.body.append(dmPopup);
    const frame = dmPopup.querySelector("#arraiDmPopupFrame");
    const positionDmPopupSmartly = () => {
      if (dmPopup.hidden || dmPopup.classList.contains("is-maximized")) return;
      if (window.innerWidth <= 640) {
        dmPopup.style.left = "10px";
        dmPopup.style.right = "10px";
        dmPopup.style.width = "auto";
        dmPopup.style.top = "auto";
        dmPopup.style.bottom = "128px";
        return;
      }
      const rect = dmDockBtn.getBoundingClientRect();
      const popW = Math.min(370, window.innerWidth - 24);
      const popH = Math.min(500, window.innerHeight - 100);
      const left = Math.max(12, Math.min(window.innerWidth - popW - 12, rect.right - popW));
      const openAbove = rect.top > popH + 20 || (window.innerHeight - rect.bottom) < 260;
      dmPopup.style.width = `${popW}px`;
      dmPopup.style.height = `${popH}px`;
      dmPopup.style.left = `${left}px`;
      dmPopup.style.right = "auto";
      if (openAbove) {
        dmPopup.style.top = "auto";
        dmPopup.style.bottom = `${Math.max(12, window.innerHeight - rect.top + 10)}px`;
      } else {
        dmPopup.style.bottom = "auto";
        dmPopup.style.top = `${Math.max(12, rect.bottom + 10)}px`;
      }
    };
    dmDockBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
    dmDockBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      menu.hidden = true;
      const open = dmPopup.hidden;
      dmPopup.hidden = !open;
      if (open) {
        positionDmPopupSmartly();
        if (frame.getAttribute("src") === "about:blank") {
          frame.src = "dm.html?embed=1";
        }
      }
    });
    window.addEventListener("resize", positionDmPopupSmartly);
    dmPopup.querySelector("#dmPopCloseBtn")?.addEventListener("click", () => { dmPopup.hidden = true; });
    dmPopup.querySelector("#dmPopMinBtn")?.addEventListener("click", () => { dmPopup.hidden = true; });
    dmPopup.querySelector("#dmPopMaxBtn")?.addEventListener("click", (e) => {
      const max = dmPopup.classList.toggle("is-maximized");
      e.currentTarget.textContent = max ? "🗗" : "⛶";
    });
  }
})();

// Global UX Suite: Scroll Progress, Back-to-Top, Keyboard Shortcuts, Offline/Online Banner & Helpers
(() => {
  window.arraiFormatTimeAgo = (iso) => {
    const diff = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diff < 60) return "just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };
  window.arraiCopy = async (text, label = "Copied") => {
    try {
      await navigator.clipboard.writeText(String(text || ""));
      window.cuteNotice?.(`${label} ✓`);
      return true;
    } catch { return false; }
  };

  // Top Scroll Progress Bar
  const bar = document.createElement("div");
  bar.id = "arraiScrollProgress";
  bar.style.cssText = "position:fixed;top:0;left:0;height:2.5px;width:0%;z-index:10060;background:linear-gradient(90deg,#38bdf8,#f472b6,#a78bfa);pointer-events:none;transition:width 80ms linear;";
  document.body.append(bar);

  // Back-to-Top Pill
  const topBtn = document.createElement("button");
  topBtn.type = "button";
  topBtn.id = "arraiBackToTop";
  topBtn.textContent = "↑ Top";
  topBtn.hidden = true;
  topBtn.style.cssText = "position:fixed;bottom:20px;left:18px;z-index:9980;padding:8px 13px;border-radius:999px;border:1px solid rgba(56,189,248,0.45);background:rgba(15,23,42,0.9);color:#e2e8f0;font:700 0.75rem Manrope,sans-serif;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,0.45);";
  document.body.append(topBtn);
  topBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  window.addEventListener("scroll", () => {
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    bar.style.width = max > 0 ? `${Math.min(100, (window.scrollY / max) * 100)}%` : "0%";
    topBtn.hidden = window.scrollY < 400;
  }, { passive: true });

  // Ctrl+K to open Bubble Menu search, Escape to close modals/menus
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      const menu = document.querySelector("#arraiBubbleMenu");
      if (menu) {
        menu.hidden = false;
        document.querySelector("#bubbleSearchInput")?.focus();
      }
    } else if (e.key === "Escape") {
      const menu = document.querySelector("#arraiBubbleMenu");
      if (menu && !menu.hidden) menu.hidden = true;
      document.querySelectorAll(".reader-modal-backdrop").forEach((m) => { if (m.style.display !== "none") m.remove(); });
    }
  });

  // Offline / Online Live Feedback
  window.addEventListener("offline", () => window.cuteNotice?.("You are offline — cached mode active", "warning"));
  window.addEventListener("online", () => window.cuteNotice?.("Back online ✦"));

  // Highlight active page inside Bubble Menu
  const path = location.pathname.replace(/\.html$/, "") || "/";
  document.querySelectorAll("#arraiBubbleMenu .anime-bubble-pill").forEach((a) => {
    const href = (a.getAttribute("href") || "").replace(/\.html$/, "");
    if (href && (href === path || (path === "/" && href === "/"))) {
      a.style.borderColor = "rgba(56,189,248,0.8)";
      a.style.background = "rgba(56,189,248,0.18)";
    }
  });

  // Load ARRAI Power Suite lazily on every page
  if (!window.__arraiSuiteLoaded && !document.querySelector('script[src*="arrai-suite.js"]')) {
    const s = document.createElement("script");
    s.src = "/arrai-suite.js";
    s.defer = true;
    document.head.append(s);
  }
})();

// Owner Live Visual Page Editor + Global Site Text Overrides
(() => {
  const OVERRIDES_KEY = "arrai_site_text_overrides_v1";
  const pageKey = (location.pathname.replace(/\.html$/, "") || "/");
  const EDIT_SELECTORS = "main h1, main h2, main h3, main p, main .eyebrow, main a.button, main button.button, main .tag, main small";

  const getEditableNodes = () =>
    [...document.querySelectorAll(EDIT_SELECTORS)].filter((el) =>
      !el.closest("#arraiBubbleMenu, .anime-companion, #arraiOwnerEditBar, #arraiPowerSuiteModal")
    );

  const applyOverrides = (allOverrides) => {
    const pageMap = allOverrides?.[pageKey];
    if (!pageMap || typeof pageMap !== "object") return;
    const nodes = getEditableNodes();
    nodes.forEach((el, idx) => {
      const k = `${el.tagName}#${idx}`;
      if (typeof pageMap[k] === "string" && pageMap[k].length) {
        if (!el.dataset.arraiOrigText) el.dataset.arraiOrigText = el.textContent;
        el.textContent = pageMap[k];
      }
    });
  };

  try {
    const localOv = JSON.parse(localStorage.getItem(OVERRIDES_KEY) || "null");
    if (localOv) applyOverrides(localOv);
  } catch {}

  let editActive = false;
  const toggleLiveEdit = () => {
    editActive = !editActive;
    const nodes = getEditableNodes();
    const existingBar = document.querySelector("#arraiOwnerEditBar");
    if (!editActive) {
      nodes.forEach((el) => {
        el.removeAttribute("contenteditable");
        el.style.outline = "";
      });
      existingBar?.remove();
      return;
    }

    const menu = document.querySelector("#arraiBubbleMenu");
    if (menu) menu.hidden = true;

    nodes.forEach((el) => {
      if (!el.dataset.arraiOrigText) el.dataset.arraiOrigText = el.textContent;
      el.setAttribute("contenteditable", "true");
      el.style.outline = "1px dashed rgba(56,189,248,0.65)";
    });

    const bar = document.createElement("div");
    bar.id = "arraiOwnerEditBar";
    bar.style.cssText = "position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483500;display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 14px;border-radius:999px;background:rgba(15,23,42,0.96);border:1px solid rgba(56,189,248,0.55);box-shadow:0 12px 36px rgba(0,0,0,0.6);color:#f8fafc;font:600 0.8rem Manrope,sans-serif;";
    bar.innerHTML = `
      <span>✏️ Owner Live Edit</span>
      <button type="button" id="ownerSavePageBtn" class="button primary" style="padding:5px 12px;font-size:0.76rem;">💾 Save Globally</button>
      <button type="button" id="ownerResetPageBtn" class="button" style="padding:5px 10px;font-size:0.76rem;">↺ Reset Page</button>
      <button type="button" id="ownerDoneEditBtn" class="button" style="padding:5px 10px;font-size:0.76rem;">✕ Done</button>
    `;
    document.body.append(bar);

    bar.querySelector("#ownerDoneEditBtn")?.addEventListener("click", () => toggleLiveEdit());
    bar.querySelector("#ownerResetPageBtn")?.addEventListener("click", async () => {
      nodes.forEach((el) => {
        if (el.dataset.arraiOrigText !== undefined) el.textContent = el.dataset.arraiOrigText;
      });
      let allOv = {};
      try { allOv = JSON.parse(localStorage.getItem(OVERRIDES_KEY) || "{}"); } catch {}
      delete allOv[pageKey];
      try { localStorage.setItem(OVERRIDES_KEY, JSON.stringify(allOv)); } catch {}
      if (window.arraiSupabase && window.arraiMasterProfile?.id) {
        try {
          const { data: prof } = await window.arraiSupabase.from("profiles").select("social_links").eq("id", window.arraiMasterProfile.id).maybeSingle();
          const sl = { ...(prof?.social_links || {}), site_overrides: allOv };
          await window.arraiSupabase.from("profiles").update({ social_links: sl }).eq("id", window.arraiMasterProfile.id);
        } catch {}
      }
      window.cuteNotice?.("Page text reset to original ✓");
    });

    bar.querySelector("#ownerSavePageBtn")?.addEventListener("click", async () => {
      const saveBtn = bar.querySelector("#ownerSavePageBtn");
      if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = "Saving…"; }
      let allOv = {};
      try { allOv = JSON.parse(localStorage.getItem(OVERRIDES_KEY) || "{}"); } catch {}
      const pageMap = {};
      nodes.forEach((el, idx) => {
        const txt = el.textContent;
        if (el.dataset.arraiOrigText !== undefined && txt !== el.dataset.arraiOrigText) {
          pageMap[`${el.tagName}#${idx}`] = txt;
        }
      });
      if (Object.keys(pageMap).length) allOv[pageKey] = pageMap;
      else delete allOv[pageKey];
      try { localStorage.setItem(OVERRIDES_KEY, JSON.stringify(allOv)); } catch {}

      if (window.arraiSupabase && window.arraiMasterProfile?.id) {
        try {
          const { data: prof } = await window.arraiSupabase.from("profiles").select("social_links").eq("id", window.arraiMasterProfile.id).maybeSingle();
          const sl = { ...(prof?.social_links || {}), site_overrides: allOv };
          await window.arraiSupabase.from("profiles").update({ social_links: sl }).eq("id", window.arraiMasterProfile.id);
        } catch {}
      }
      if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = "💾 Save Globally"; }
      window.cuteNotice?.("Saved globally across arrai.in ✓");
      toggleLiveEdit();
    });
  };

  setTimeout(() => {
    document.querySelector("#bubbleEditPageBtn")?.addEventListener("click", toggleLiveEdit);
  }, 300);

  if (!document.querySelector('script[src*="arrai-customer-hub.js"]')) {
    const hubScript = document.createElement("script");
    hubScript.src = "arrai-customer-hub.js";
    hubScript.defer = true;
    document.body.appendChild(hubScript);
  }
})();
