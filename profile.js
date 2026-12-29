const profilePage$ = (s) => document.querySelector(s);
const profilePageStatus = profilePage$("#profilePageStatus");
const profileEscape = (v) => { const e = document.createElement("div"); e.textContent = v || ""; return e.innerHTML; };
const profileAvatar = (p) => p?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(p?.display_name || "AR")}&background=38bdf8&color=0f172a&bold=true`;

const SOCIAL_PLATFORMS = [
  { key: "whatsapp", label: "WhatsApp", placeholder: "https://wa.me/91...", icon: "💬" },
  { key: "instagram", label: "Instagram", placeholder: "https://instagram.com/username", icon: "📷" },
  { key: "facebook", label: "Facebook", placeholder: "https://facebook.com/username", icon: "💙" },
  { key: "snapchat", label: "Snapchat", placeholder: "https://snapchat.com/add/username", icon: "👻" },
  { key: "x", label: "X / Twitter", placeholder: "https://x.com/username", icon: "𝕏" },
  { key: "youtube", label: "YouTube", placeholder: "https://youtube.com/@handle", icon: "▶" },
];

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
      <a href="/profile.html?id=${encodeURIComponent(p.id)}" class="social-card" style="display:flex; align-items:center; gap:12px; padding:12px; text-decoration:none;">
        <img src="${profileAvatar(p)}" alt="" width="40" height="40" style="border-radius:50%; object-fit:cover;" />
        <div style="min-width:0;">
          <strong style="display:block; color:var(--ink);">${profileEscape(p.display_name)} <small style="color:var(--sky);">@${profileEscape(p.username)}</small></strong>
          <small style="color:var(--muted); display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${profileEscape(p.bio || "ARRAI member")}</small>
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
    const balance = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format((Number(data.balanceMinor) || 0) / 100);
    walletBox.innerHTML = `<strong>${balance}</strong> <small style="color:var(--muted);">Universal ARRAI Balance</small>`;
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
    const { data: byUser, error: uErr } = await db.from("profiles").select("id").eq("username", requestedUsername).maybeSingle();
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
  if (person.privacy === "private" && !isOwnProfile && !auth?.isAuthenticated) {
    profilePage$("#profilePageLogin").hidden = false;
    profilePageStatus.hidden = true;
    return;
  }

  const metaSocials = isOwnProfile ? (auth.user?.user_metadata?.social_links || {}) : {};
  const socials = { ...metaSocials, ...(person.social_links && typeof person.social_links === "object" ? person.social_links : {}) };
  const showBio = isOwnProfile || person.show_bio_public !== false;
  const showSocials = isOwnProfile || person.show_socials_public !== false;
  const isOwnerAccount = isOwnProfile && (auth.user?.email || "").toLowerCase() === "abhishekrai6897@gmail.com";

  const socialPills = showSocials
    ? SOCIAL_PLATFORMS.filter((p) => socials[p.key]).map((p) => {
        const href = String(socials[p.key]).trim();
        const safeHref = /^https?:\/\//i.test(href) ? href : `https://${href}`;
        return `<a class="button" href="${profileEscape(safeHref)}" target="_blank" rel="noreferrer" style="padding:7px 12px; font-size:0.78rem;">${p.icon} ${p.label}</a>`;
      }).join("")
    : "";

  const arraiId = `AR-${String(person.id || targetId).replace(/-/g, "").slice(0, 4).toUpperCase()}-${String(person.id || targetId).replace(/-/g, "").slice(4, 8).toUpperCase()}`;
  const tick = (person.blue_tick || person.gold_tick || person.is_vip || person.community_role === "owner") ? '<span class="verified blue" title="Verified">✓</span>' : "";
  const card = profilePage$("#profilePage");
  card.innerHTML = `
    <section class="profile-page-hero">
      <img id="profileAvatarImg" src="${profileAvatar(person)}" alt="${profileEscape(person.display_name)}" />
      <div style="flex:1; min-width:0;">
        <p class="eyebrow">${isOwnerAccount ? "✦ Platform Owner" : person.is_vip ? "✦ VIP Member" : "ARRAI Member"} · ${person.privacy === "private" ? "🔒 Private" : "🌐 Public"}</p>
        <h1>${profileEscape(person.display_name)} ${tick}</h1>
        <p class="profile-handle">@${profileEscape(person.username)} · <span style="color:#fde68a; font-family:'DM Mono',monospace;">${arraiId}</span></p>
        ${showBio ? `<p class="profile-bio">${profileEscape(person.bio || "Building and sharing on arrai.in.")}</p>` : ""}
        <div class="profile-stats">
          <span><b>${posts?.length || 0}</b> posts</span>
          <span><b>${followers || 0}</b> followers</span>
          <span><b>${following || 0}</b> following</span>
        </div>
        ${socialPills ? `<div style="display:flex; flex-wrap:wrap; gap:8px; margin:12px 0;">${socialPills}</div>` : ""}
        <div style="display:flex; flex-wrap:wrap; gap:10px; margin-top:12px;">
          ${isOwnProfile
            ? `<button type="button" class="button primary" id="toggleEditProfile">✏️ Edit Profile &amp; Instagram/Socials</button>
               <button type="button" class="button" id="profileChangePhotoBtn">📷 Change Photo</button>
               <input type="file" id="profilePhotoFileInput" accept="image/*" hidden />
               <a class="button" href="payments.html">💳 Open Wallet</a>
               <button type="button" class="button" id="profileLogoutBtn" style="border-color:rgba(244,63,94,0.45); color:#fda4af;">🚪 Sign Out</button>`
            : `<a class="button primary" href="/dm.html?with=${encodeURIComponent(targetId)}">Message <b>↗</b></a>`}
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
        <label>Bio (max 180 chars)<textarea name="bio" maxlength="180" rows="2">${profileEscape(person.bio || "")}</textarea></label>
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
        <p class="eyebrow" style="margin-top:6px;">Social Media Links</p>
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
      <div><p class="eyebrow">Activity</p><h2>Recent posts</h2></div>
      ${posts?.length ? posts.map((post) => `<article class="social-card"><small>${new Date(post.created_at).toLocaleDateString()}</small><p>${profileEscape(post.body)}</p>${String(post.image_url || "").trim() ? `<img src="${profileEscape(post.image_url)}" alt="Shared post" />` : ""}</article>`).join("") : '<p class="empty-state">No posts shared yet.</p>'}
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
      SOCIAL_PLATFORMS.forEach((p) => {
        const val = String(fd.get(`social_${p.key}`) || "").trim();
        if (val) socialLinks[p.key] = val;
      });
      const basePayload = {
        username: nextUsername,
        display_name: String(fd.get("display_name") || "").trim(),
        bio: String(fd.get("bio") || "").trim(),
      };
      const extPayload = {
        ...basePayload,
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
  card.hidden = false;
  profilePageStatus.hidden = true;
}

loadProfilePage().catch((e) => {
  profilePageStatus.textContent = e.message;
  profilePageStatus.classList.add("error");
});
