const profilePage$ = (s) => document.querySelector(s);
const profilePageStatus = profilePage$("#profilePageStatus");
const profileEscape = (v) => { const e = document.createElement("div"); e.textContent = v || ""; return e.innerHTML; };
const profileAvatar = (p) => p?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(p?.display_name || "AR")}&background=38bdf8&color=0f172a&bold=true`;

const SOCIAL_PLATFORMS = [
  { key: "whatsapp", label: "WhatsApp", placeholder: "9876543210 or wa.me/...", icon: "💬", base: "https://wa.me/" },
  { key: "instagram", label: "Instagram", placeholder: "username (auto-links)", icon: "📷", base: "https://instagram.com/" },
  { key: "facebook", label: "Facebook", placeholder: "username (auto-links)", icon: "💙", base: "https://facebook.com/" },
  { key: "snapchat", label: "Snapchat", placeholder: "username (auto-links)", icon: "👻", base: "https://snapchat.com/add/" },
  { key: "x", label: "X / Twitter", placeholder: "username (auto-links)", icon: "𝕏", base: "https://x.com/" },
  { key: "youtube", label: "YouTube", placeholder: "@handle (auto-links)", icon: "▶", base: "https://youtube.com/" },
];

const normalizeSocialLink = (key, raw) => {
  const val = String(raw || "").trim();
  if (!val) return "";
  if (/^https?:\/\//i.test(val)) return val;
  const clean = val.replace(/^@/, "");
  if (key === "whatsapp") {
    const digits = clean.replace(/[^\d]/g, "");
    return digits ? `https://wa.me/${digits.length === 10 ? "91" + digits : digits}` : `https://${clean}`;
  }
  const plat = SOCIAL_PLATFORMS.find((p) => p.key === key);
  if (key === "youtube") return `https://youtube.com/@${clean}`;
  return plat?.base ? `${plat.base}${encodeURIComponent(clean)}` : `https://${clean}`;
};

async function initProfileSearch() {
  const form = profilePage$("#profileSearchForm");
  const input = profilePage$("#profileSearchInput");
  const results = profilePage$("#profileSearchResults");
  if (!form || !input || !results || !window.arraiSupabase) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = input.value.trim().replace(/^@/, "");
    if (!q) { results.innerHTML = ""; return; }
    results.innerHTML = '<small style="color:var(--muted);">Searching profiles…</small>';
    const { data, error } = await window.arraiSupabase
      .from("profiles")
      .select("id,username,display_name,bio,avatar_url,privacy")
      .or(`username.ilike.%${q}%,display_name.ilike.%${q}%`)
      .limit(8);
    if (error) {
      results.innerHTML = `<small style="color:#fda4af;">Could not search profiles right now.</small>`;
      return;
    }
    const visible = (data || []).filter((p) => p.privacy !== "private");
    if (!visible.length) {
      results.innerHTML = '<small style="color:var(--muted);">No public profiles matched that search.</small>';
      return;
    }
    results.innerHTML = visible.map((p) => `
      <a href="/${encodeURIComponent(p.username || "")}" class="social-card" style="display:flex; align-items:center; gap:12px; padding:12px; text-decoration:none;">
        <img src="${profileAvatar(p)}" alt="" width="40" height="40" style="border-radius:50%; object-fit:cover;" />
        <div style="min-width:0;">
          <strong style="display:block; color:var(--ink);">${profileEscape(p.display_name)} <small style="color:var(--sky);">@${profileEscape(p.username)}</small></strong>
          <small style="color:var(--muted); display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">arrai.in/${profileEscape(p.username)} · ${profileEscape(p.bio || "ARRAI member")}</small>
        </div>
      </a>
    `).join("");
  });
}

async function fetchUserWalletPreview(card) {
  const walletBox = card.querySelector("#profileWalletSummary");
  if (!walletBox || !window.arraiSupabase) return;
  try {
    const { data: { session } = {} } = await window.arraiSupabase.auth.getSession();
    if (!session?.access_token) return;
    const res = await fetch("/api/wallet", {
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    if (!res.ok) return;
    const data = await res.json();
    const balMinor = Number(data.balanceMinor) || 0;
    const balance = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(balMinor / 100);
    const hide = localStorage.getItem("arrai_wallet_hide") === "1";
    const meta = (() => { try { return JSON.parse(localStorage.getItem(`arrai_wallet_meta_${session.user.id}`) || "null"); } catch { return null; } })();
    const addr = meta?.address || `${session.user.email?.split("@")[0] || "member"}@arrai`;
    walletBox.style.cssText = "margin-top:12px; padding:12px 14px; border-radius:14px; border:1px solid rgba(56,189,248,0.35); background:rgba(15,23,42,0.7); display:flex; flex-wrap:wrap; gap:10px; align-items:center; justify-content:space-between;";
    walletBox.innerHTML = `
      <div>
        <div style="display:flex;align-items:center;gap:6px;">
          <strong id="profWalletBal" style="font-size:1.1rem;color:#86efac;">${hide ? "₹•••" : balance}</strong>
          <button type="button" id="profWalletEye" class="header-wallet-eye" title="Hide / Show Balance">👁️</button>
        </div>
        <small style="color:var(--sky);">${profileEscape(addr)}</small>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <a href="/payment#add" class="button primary" style="padding:5px 10px;font-size:0.74rem;">💳 Restock</a>
        <a href="/payment#send" class="button" style="padding:5px 10px;font-size:0.74rem;">💸 Send</a>
        <a href="/payment#withdraw" class="button" style="padding:5px 10px;font-size:0.74rem;">🏦 Withdraw</a>
      </div>
    `;
    walletBox.querySelector("#profWalletEye")?.addEventListener("click", () => {
      const next = localStorage.getItem("arrai_wallet_hide") !== "1";
      localStorage.setItem("arrai_wallet_hide", next ? "1" : "0");
      const el = walletBox.querySelector("#profWalletBal");
      if (el) el.textContent = next ? "₹•••" : balance;
      window.arraiRefreshHeaderWallet?.();
    });
  } catch {}
}

async function loadProfilePage() {
  initProfileSearch();
  const auth = await window.arraiAuth;
  const db = window.arraiSupabase;
  const rawSegment = location.pathname.split("/").filter(Boolean).pop();
  const requestedUsername = rawSegment && !["profile", "profile.html"].includes(rawSegment) ? rawSegment : null;
  const queryId = new URLSearchParams(location.search).get("id");

  if (!auth.isAuthenticated && !requestedUsername && !queryId) {
    profilePage$("#profilePageLogin").hidden = false;
    profilePageStatus.hidden = true;
    return;
  }

  let targetId = queryId || auth?.user?.sub || null;
  if (requestedUsername) {
    const cleanHandle = decodeURIComponent(requestedUsername).replace(/^@/, "").trim();
    const { data: byUser, error: uErr } = await db.from("profiles").select("id").ilike("username", cleanHandle).maybeSingle();
    if (uErr) throw uErr;
    targetId = byUser?.id || null;
  }
  if (!targetId) throw new Error("We couldn’t find that profile.");

  const isOwnProfile = Boolean(auth?.isAuthenticated && targetId === auth.user.sub);

  const [{ data: person, error }, { count: followers }, { count: following }, { data: posts }] = await Promise.all([
    db.from("profiles").select("*").eq("id", targetId).maybeSingle(),
    db.from("follows").select("*", { count: "exact", head: true }).eq("following_id", targetId),
    db.from("follows").select("*", { count: "exact", head: true }).eq("follower_id", targetId),
    db.from("posts").select("body,image_url,created_at").eq("author_id", targetId).order("created_at", { ascending: false }).limit(18),
  ]);

  if (error) throw error;
  if (!person) throw new Error("Profile not found.");
  if (person.username && (location.pathname === "/profile.html" || location.pathname === "/profile")) {
    try { history.replaceState(null, "", `/${encodeURIComponent(person.username)}`); } catch {}
  }
  if (person.privacy === "private" && !isOwnProfile && !auth?.isAuthenticated) {
    profilePage$("#profilePageLogin").hidden = false;
    profilePageStatus.hidden = true;
    return;
  }

  const rawBio = String(person.bio || "");
  let bioSocials = {};
  const bioMatch = rawBio.match(/\[arrai-socials:([^\]]+)\]/);
  if (bioMatch) {
    try { bioSocials = JSON.parse(bioMatch[1]); } catch {}
  }
  const cleanBio = rawBio.replace(/\s*\[arrai-socials:[^\]]+\]/g, "").trim();

  const metaSocials = isOwnProfile ? (auth.user?.user_metadata?.social_links || {}) : {};
  const socials = { ...bioSocials, ...metaSocials, ...(person.social_links && typeof person.social_links === "object" ? person.social_links : {}) };
  const showBio = isOwnProfile || person.show_bio_public !== false;
  const showSocials = isOwnProfile || person.show_socials_public !== false;
  const isOwnerAccount = !window.arraiIsStealthMode?.() && isOwnProfile && (auth.user?.email || "").toLowerCase() === "abhishekrai6897@gmail.com";

  const socialPills = showSocials
    ? SOCIAL_PLATFORMS.filter((p) => socials[p.key]).map((p) => {
        const safeHref = normalizeSocialLink(p.key, socials[p.key]);
        return `<a class="button" href="${profileEscape(safeHref)}" target="_blank" rel="noreferrer" style="padding:7px 12px; font-size:0.78rem;">${p.icon} ${p.label} ↗</a>`;
      }).join("")
    : "";

  const extraBio = [
    socials.nickname ? `aka "${socials.nickname}"` : "",
    socials.profession || "",
    socials.position || "",
    socials.address || "",
  ].filter(Boolean).join(" · ");

  const arraiId = `AR-${String(person.id || targetId).replace(/-/g, "").slice(0, 4).toUpperCase()}-${String(person.id || targetId).replace(/-/g, "").slice(4, 8).toUpperCase()}`;
  const tick = (person.blue_tick || person.gold_tick || person.is_vip || (!window.arraiIsStealthMode?.() && person.community_role === "owner")) ? '<span class="verified blue" title="Verified">✓</span>' : "";
  const card = profilePage$("#profilePage");
  card.innerHTML = `
    <section class="profile-page-hero cinematic-profile-hero">
      <img id="profileAvatarImg" src="${profileAvatar(person)}" alt="${profileEscape(person.display_name)}" />
      <div style="flex:1; min-width:0;">
        <p class="eyebrow">${isOwnerAccount ? "✦ Platform Owner" : person.is_vip ? "✦ VIP Member" : "ARRAI Member"} · ${person.privacy === "private" ? "🔒 Private" : "🌐 Public"}</p>
        <h1>${profileEscape(person.display_name)} ${tick}</h1>
        <p class="profile-handle">@${profileEscape(person.username)} · <span style="color:#a5b4fc;">arrai.in/${profileEscape(person.username)}</span> · <span style="color:#fde68a; font-family:'DM Mono',monospace;">${arraiId}</span></p>
        ${extraBio ? `<p style="font-size:0.8rem; color:#bae6fd; margin:4px 0 8px;">${profileEscape(extraBio)}</p>` : ""}
        ${showBio ? `<p class="profile-bio">${profileEscape(cleanBio || "Building and sharing on arrai.in.")}</p>` : ""}
        <div class="profile-stats">
          <span><b>${posts?.length || 0}</b> posts</span>
          <button type="button" class="text-button" id="openFollowersBtn" style="padding:4px 10px;"><b>${followers || 0}</b> followers</button>
          <button type="button" class="text-button" id="openFollowingBtn" style="padding:4px 10px;"><b>${following || 0}</b> following</button>
        </div>
        ${socialPills ? `<div style="display:flex; flex-wrap:wrap; gap:8px; margin:12px 0;">${socialPills}</div>` : ""}
        <div style="display:flex; flex-wrap:wrap; gap:10px; margin-top:12px;">
          ${isOwnProfile
            ? `<button type="button" class="button primary" id="toggleEditProfile">✏️ Edit Profile &amp; Socials</button>
               <button type="button" class="button" id="profileChangePhotoBtn">📷 Change Photo</button>
               <input type="file" id="profilePhotoFileInput" accept="image/*" hidden />
               <button type="button" class="button" id="copyProfileUrlBtn">🔗 Copy arrai.in/${profileEscape(person.username)}</button>
               <button type="button" class="button" id="profileQrBtn">📱 QR</button>
               <a class="button" href="/payment">💳 Payment &amp; Wallet</a>
               <button type="button" class="button" id="profileLogoutBtn" style="border-color:rgba(244,63,94,0.45); color:#fda4af;">🚪 Sign Out</button>`
            : `<button type="button" class="button primary" id="profileFollowBtn">Follow +</button>
               <button type="button" class="button" id="profilePayBtn" style="border-color:rgba(16,185,129,0.5); color:#6ee7b7;">💳 Pay</button>
               <a class="button" href="/dm.html?with=${encodeURIComponent(targetId)}">Message <b>↗</b></a>`}
        </div>
        ${isOwnProfile ? `<div id="profileWalletSummary" style="margin-top:12px; padding:10px 14px; border-radius:12px; border:1px solid var(--line); background:rgba(15,23,42,0.55); display:inline-flex; gap:10px; align-items:center;"><small style="color:var(--muted);">Checking universal wallet…</small></div>
        <div id="profileEffectsBar" style="margin-top:14px; display:flex; flex-wrap:wrap; gap:8px;">
          <button type="button" class="anime-bubble-setting-btn" id="profSakuraToggle">🌸 Sakura: ON</button>
          <button type="button" class="anime-bubble-setting-btn" id="profSnowToggle">❄️ Snow: ON</button>
          <button type="button" class="anime-bubble-setting-btn" id="profXmasToggle">🎄 Festive: OFF</button>
          <button type="button" class="anime-bubble-setting-btn" id="profResetBgBtn">↺ Reset BG</button>
        </div>` : ""}
      </div>
    </section>

    ${isOwnProfile ? `
    <section id="profileEditPanel" class="social-card" hidden style="margin-top:18px;">
      <p class="eyebrow">Customize Your Profile</p>
      <h2 style="margin:4px 0 14px;">Edit Identity, Visibility &amp; Social Links</h2>
      <form id="profileEditForm" class="social-form" style="display:grid; gap:12px;">
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:12px;">
          <label>Unique Username (a-z, 0-9, _)<input name="username" required minlength="3" maxlength="20" pattern="[a-z0-9_]{3,20}" value="${profileEscape(person.username)}" /></label>
          <label>Display Name<input name="display_name" required maxlength="50" value="${profileEscape(person.display_name)}" /></label>
        </div>
        <label>Bio (max 180 chars)<textarea name="bio" maxlength="180" rows="2">${profileEscape(cleanBio || "")}</textarea></label>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:12px;">
          <label>Profile Visibility
            <select name="privacy">
              <option value="public" ${person.privacy !== "private" ? "selected" : ""}>Public (Searchable by anyone)</option>
              <option value="private" ${person.privacy === "private" ? "selected" : ""}>Private (Signed-in members only)</option>
            </select>
          </label>
          <label style="display:flex; align-items:center; gap:8px; padding-top:22px;"><input type="checkbox" name="show_bio_public" ${person.show_bio_public !== false ? "checked" : ""} /> Show bio publicly</label>
          <label style="display:flex; align-items:center; gap:8px; padding-top:22px;"><input type="checkbox" name="show_socials_public" ${person.show_socials_public !== false ? "checked" : ""} /> Show social links publicly</label>
        </div>
        <p class="eyebrow" style="margin-top:6px;">Payment &amp; Social Links</p>
        <label>📱 My UPI ID (for receiving direct UPI / QR payments)<input name="upi_id" placeholder="e.g. yourname@okaxis" value="${profileEscape(socials.upi_id || socials.wallet?.upiId || "")}" /></label>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px;">
          ${SOCIAL_PLATFORMS.map((p) => `<label>${p.icon} ${p.label}<input name="social_${p.key}" placeholder="${p.placeholder}" value="${profileEscape(socials[p.key] || "")}" /></label>`).join("")}
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
          <button type="submit" class="button primary">Save Profile Changes <b>✓</b></button>
          <span id="profileSaveStatus" style="font-size:0.82rem; color:var(--sky);"></span>
        </div>
      </form>
    </section>` : ""}

    <section class="profile-page-posts">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <div><p class="eyebrow">✦ Showcase &amp; Activity</p><h2>Posts (${posts?.length || 0})</h2></div>
      </div>
      <div class="ig-posts-grid">
        ${posts?.length ? posts.map((post) => `<article class="social-card ig-post-card">
          ${String(post.image_url || "").trim() ? `<img src="${profileEscape(post.image_url)}" alt="Shared post" loading="lazy" />` : `<div class="ig-text-post"><p>${profileEscape(post.body)}</p></div>`}
          <div class="ig-post-meta"><small>${new Date(post.created_at).toLocaleDateString()}</small>${String(post.image_url || "").trim() && post.body ? `<p>${profileEscape(post.body)}</p>` : ""}</div>
        </article>`).join("") : '<p class="empty-state">No posts shared yet.</p>'}
      </div>
    </section>
  `;

  if (isOwnProfile) {
    fetchUserWalletPreview(card);
    const pSakura = card.querySelector("#profSakuraToggle");
    const pSnow = card.querySelector("#profSnowToggle");
    const pXmas = card.querySelector("#profXmasToggle");
    const pResetBg = card.querySelector("#profResetBgBtn");
    const syncProfEffects = () => {
      const sOn = window.arraiIsSakuraEnabled?.() ?? true;
      const wOn = window.arraiIsSnowEnabled?.() ?? true;
      let xOn = false;
      try { xOn = localStorage.getItem("arrai-xmas-preview") === "1"; } catch {}
      if (pSakura) { pSakura.textContent = sOn ? "🌸 Sakura: ON" : "🌸 Sakura: OFF"; pSakura.classList.toggle("is-on", sOn); }
      if (pSnow) { pSnow.textContent = wOn ? "❄️ Snow: ON" : "❄️ Snow: OFF"; pSnow.classList.toggle("is-on", wOn); }
      if (pXmas) { pXmas.textContent = xOn ? "🎄 Festive: ON" : "🎄 Festive: OFF"; pXmas.classList.toggle("is-on", xOn); }
    };
    syncProfEffects();
    pSakura?.addEventListener("click", () => {
      const next = window.arraiToggleSakura?.();
      syncProfEffects();
      window.arraiSyncEffectToggles?.();
      window.cuteNotice?.(next ? "Sakura petals enabled 🌸" : "Sakura petals paused.");
    });
    pSnow?.addEventListener("click", () => {
      const next = window.arraiToggleSnow?.();
      syncProfEffects();
      window.arraiSyncEffectToggles?.();
      window.cuteNotice?.(next ? "Snowfall enabled ❄️" : "Snowfall paused.");
    });
    pXmas?.addEventListener("click", () => {
      let next = true;
      try {
        next = localStorage.getItem("arrai-xmas-preview") !== "1";
        localStorage.setItem("arrai-xmas-preview", next ? "1" : "0");
      } catch {}
      syncProfEffects();
      window.cuteNotice?.(next ? "Festive 3D mode enabled! Reloading…" : "Festive mode turned off. Reloading…");
      setTimeout(() => location.reload(), 650);
    });
    pResetBg?.addEventListener("click", () => {
      window.arraiSetWallpaper?.("", { global: true, isMature: false });
      window.cuteNotice?.("Background image reset to default.");
    });

    const profPhotoBtn = card.querySelector("#profileChangePhotoBtn");
    const profPhotoInput = card.querySelector("#profilePhotoFileInput");
    card.querySelector("#profileLogoutBtn")?.addEventListener("click", () => window.logout?.());
    profPhotoBtn?.addEventListener("click", () => profPhotoInput?.click());
    profPhotoInput?.addEventListener("change", async () => {
      const file = profPhotoInput.files?.[0];
      if (!file) return;
      profPhotoBtn.disabled = true;
      profPhotoBtn.textContent = "Uploading…";
      try {
        const path = `${targetId}/avatar-${Date.now()}-${file.name.replace(/[^a-z0-9._-]/gi, "-")}`;
        const { error: upErr } = await db.storage.from("avatars").upload(path, file, { upsert: true });
        if (upErr) throw upErr;
        const newUrl = db.storage.from("avatars").getPublicUrl(path).data.publicUrl;
        await db.from("profiles").update({ avatar_url: newUrl }).eq("id", targetId);
        card.querySelector("#profileAvatarImg").src = newUrl;
        document.querySelectorAll(".nav-account img, #bubbleProfileAvatar, #arraiTriggerAvatar").forEach((img) => { img.src = newUrl; });
        window.cuteNotice?.("Profile photo updated! ✨");
      } catch (err) {
        window.cuteNotice?.(err.message || "Photo upload failed.", "error");
      } finally {
        profPhotoBtn.disabled = false;
        profPhotoBtn.textContent = "📷 Change Photo";
        profPhotoInput.value = "";
      }
    });

    const editBtn = card.querySelector("#toggleEditProfile");
    const editPanel = card.querySelector("#profileEditPanel");
    const editForm = card.querySelector("#profileEditForm");
    const saveStatus = card.querySelector("#profileSaveStatus");
    editBtn?.addEventListener("click", () => { editPanel.hidden = !editPanel.hidden; });
    editForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      saveStatus.textContent = "Saving…";
      const fd = new FormData(editForm);
      const nextUsername = String(fd.get("username") || "").trim().toLowerCase();
      const socialLinks = {};
      if (socials.wallet) socialLinks.wallet = socials.wallet;
      const upiVal = String(fd.get("upi_id") || "").trim();
      if (upiVal) socialLinks.upi_id = upiVal;
      SOCIAL_PLATFORMS.forEach((p) => {
        const val = String(fd.get(`social_${p.key}`) || "").trim();
        if (val) socialLinks[p.key] = val;
      });
      const cleanBioInput = String(fd.get("bio") || "").replace(/\s*\[arrai-socials:[^\]]+\]/g, "").trim();
      const basePayload = {
        username: nextUsername,
        display_name: String(fd.get("display_name") || "").trim(),
        bio: Object.keys(socialLinks).length ? `${cleanBioInput}\n[arrai-socials:${JSON.stringify(socialLinks)}]`.trim() : cleanBioInput,
      };
      const extPayload = {
        ...basePayload,
        bio: cleanBioInput,
        privacy: String(fd.get("privacy") || "public"),
        show_bio_public: fd.get("show_bio_public") === "on",
        show_socials_public: fd.get("show_socials_public") === "on",
        social_links: socialLinks,
      };
      let { error: upErr } = await db.from("profiles").update(extPayload).eq("id", targetId);
      if (upErr && /column|schema/i.test(upErr.message || "")) {
        ({ error: upErr } = await db.from("profiles").update(basePayload).eq("id", targetId));
        await db.auth.updateUser({ data: { social_links: socialLinks, privacy: extPayload.privacy } }).catch(() => {});
      }
      if (upErr) {
        saveStatus.textContent = upErr.message || "Could not save profile.";
        return;
      }
      saveStatus.textContent = "Saved! Reloading…";
      setTimeout(() => location.reload(), 600);
    });
  }

  window.hideBrokenImages?.(card);
  card.querySelector("#copyProfileUrlBtn")?.addEventListener("click", async () => {
    const shareUrl = `${location.origin}/${person.username}`;
    try { await navigator.clipboard.writeText(shareUrl); window.cuteNotice?.(`Copied ${shareUrl}`); } catch {}
  });

  card.querySelector("#profileQrBtn")?.addEventListener("click", () => {
    const shareUrl = `${location.origin}/${person.username}`;
    const m = document.createElement("div");
    m.className = "reader-modal-backdrop";
    m.style.display = "grid";
    m.innerHTML = `<div class="reader-modal-card" style="max-width:360px;width:90vw;text-align:center;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <strong>@${profileEscape(person.username)} QR</strong>
        <button type="button" class="text-button" id="closeProfQr">✕</button>
      </div>
      <img src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(shareUrl)}" alt="Profile QR" style="width:180px;height:180px;border-radius:12px;background:#fff;padding:8px;margin:0 auto 10px;display:block;" />
      <small style="color:var(--sky);display:block;margin-bottom:10px;">${profileEscape(shareUrl)}</small>
    </div>`;
    document.body.append(m);
    m.querySelector("#closeProfQr")?.addEventListener("click", () => m.remove());
    m.addEventListener("click", (e) => { if (e.target === m) m.remove(); });
  });

  card.querySelector("#profileAvatarImg")?.addEventListener("click", () => {
    const src = card.querySelector("#profileAvatarImg")?.src;
    if (!src) return;
    const m = document.createElement("div");
    m.className = "reader-modal-backdrop";
    m.style.display = "grid";
    m.innerHTML = `<div style="position:relative;max-width:90vw;max-height:85vh;"><img src="${src}" alt="Avatar" style="max-width:100%;max-height:80vh;border-radius:20px;border:2px solid var(--sky);" /></div>`;
    document.body.append(m);
    m.addEventListener("click", () => m.remove());
  });

  card.querySelector("#profilePayBtn")?.addEventListener("click", () => {
    const recipientUpi = String(socials.upi_id || socials.wallet?.upiId || "").trim();
    const walletTarget = socials.wallet?.address || `${person.username}@arrai`;
    const upiUri = recipientUpi
      ? `upi://pay?pa=${encodeURIComponent(recipientUpi)}&pn=${encodeURIComponent(person.display_name || person.username)}&cu=INR`
      : "";
    const modal = document.createElement("div");
    modal.className = "reader-modal-backdrop";
    modal.style.display = "grid";
    modal.innerHTML = `<div class="reader-modal-card" style="max-width:420px; width:92vw; text-align:center;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;text-align:left;">
        <div><p class="eyebrow">Two Simple Options</p><h3 style="margin:0;">Pay ${profileEscape(person.display_name || person.username)}</h3></div>
        <button type="button" class="text-button" id="closePayModal">✕</button>
      </div>
      <div style="display:grid; gap:12px;">
        <a href="/payment?to=${encodeURIComponent(person.username)}#send" class="button primary" style="justify-content:center; padding:12px;">💳 Pay from ARRAI Wallet (${profileEscape(walletTarget)}) ↗</a>
        ${recipientUpi ? `
          <div style="padding:12px; border-radius:14px; border:1px solid var(--line); background:rgba(15,23,42,0.75);">
            <p class="eyebrow" style="margin-bottom:8px;">Option 2 · Direct UPI / QR</p>
            <img src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(upiUri)}" alt="UPI QR" style="width:160px;height:160px;border-radius:12px;background:#fff;padding:8px;margin:0 auto 10px;display:block;" />
            <p style="font-size:0.82rem;color:#86efac;margin:0 0 10px;">UPI ID: <code>${profileEscape(recipientUpi)}</code></p>
            <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
              <a href="${upiUri}" class="button primary" style="padding:8px 14px;font-size:0.82rem;">📱 Open UPI App ↗</a>
              <button type="button" class="button" id="copyRecipientUpiBtn" style="padding:8px 14px;font-size:0.82rem;">📋 Copy UPI ID</button>
            </div>
          </div>
        ` : `<p style="font-size:0.8rem;color:var(--muted);margin:4px 0 0;">This user hasn't linked a UPI ID yet — use ARRAI Wallet above.</p>`}
      </div>
    </div>`;
    document.body.append(modal);
    modal.querySelector("#closePayModal")?.addEventListener("click", () => modal.remove());
    modal.querySelector("#copyRecipientUpiBtn")?.addEventListener("click", () => {
      navigator.clipboard?.writeText(recipientUpi).then(() => window.cuteNotice?.(`Copied ${recipientUpi} ✓`));
    });
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.remove(); });
  });

  // Followers / Following Modal Viewer
  const openFollowModal = async (kind) => {
    const col = kind === "followers" ? "follower_id" : "following_id";
    const filterCol = kind === "followers" ? "following_id" : "follower_id";
    const { data: rows } = await db.from("follows").select(col).eq(filterCol, targetId).limit(40);
    const ids = (rows || []).map((r) => r[col]).filter(Boolean);
    let people = [];
    if (ids.length) {
      const { data: profs } = await db.from("profiles").select("id,username,display_name,avatar_url").in("id", ids);
      people = profs || [];
    }
    const modal = document.createElement("div");
    modal.className = "reader-modal-backdrop";
    modal.style.display = "grid";
    modal.innerHTML = `<div class="reader-modal-card" style="max-width:420px; width:92vw;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <h3 style="margin:0;">${kind === "followers" ? "Followers" : "Following"} (${people.length})</h3>
        <button type="button" class="button" id="closeFollowListBtn" style="padding:4px 10px;">×</button>
      </div>
      <div style="display:grid;gap:8px;max-height:55vh;overflow-y:auto;">
        ${people.length ? people.map((u) => `<a href="/${encodeURIComponent(u.username || "")}" style="display:flex;align-items:center;gap:10px;padding:8px;border-radius:10px;background:rgba(15,23,42,0.7);text-decoration:none;color:#fff;">
          <img src="${profileAvatar(u)}" width="36" height="36" style="border-radius:50%;object-fit:cover;" alt="" />
          <div><strong style="display:block;font-size:0.84rem;">${profileEscape(u.display_name)}</strong><small style="color:var(--sky);">@${profileEscape(u.username)}</small></div>
        </a>`).join("") : '<small style="color:var(--muted);">No users yet.</small>'}
      </div>
    </div>`;
    document.body.append(modal);
    modal.querySelector("#closeFollowListBtn")?.addEventListener("click", () => modal.remove());
    modal.addEventListener("click", (ev) => { if (ev.target === modal) modal.remove(); });
  };
  card.querySelector("#openFollowersBtn")?.addEventListener("click", () => openFollowModal("followers"));
  card.querySelector("#openFollowingBtn")?.addEventListener("click", () => openFollowModal("following"));

  // Follow / Unfollow Toggle when viewing another user's profile
  const followBtn = card.querySelector("#profileFollowBtn");
  if (followBtn && auth?.isAuthenticated) {
    const { data: existing } = await db.from("follows").select("follower_id").eq("follower_id", auth.user.sub).eq("following_id", targetId).maybeSingle();
    let isFollowing = Boolean(existing);
    followBtn.textContent = isFollowing ? "Following ✓" : "Follow +";
    followBtn.addEventListener("click", async () => {
      if (isFollowing) {
        await db.from("follows").delete().eq("follower_id", auth.user.sub).eq("following_id", targetId);
        isFollowing = false;
      } else {
        await db.from("follows").insert({ follower_id: auth.user.sub, following_id: targetId });
        isFollowing = true;
      }
      followBtn.textContent = isFollowing ? "Following ✓" : "Follow +";
    });
  }

  card.hidden = false;
  profilePageStatus.hidden = true;
}

loadProfilePage().catch((e) => {
  profilePageStatus.textContent = e.message;
  profilePageStatus.classList.add("error");
});
