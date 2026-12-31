const dm$ = (s) => document.querySelector(s);
if (new URLSearchParams(location.search).get("embed") === "1") {
  document.body.classList.add("dm-embed-mode");
}
const dmStatus = dm$("#dmStatus");
let dmDb, dmUser, dmProfile, activePerson, dmRealtime, dmCallChannel;
const chatPeopleCache = new Map();

const dmEscape = (value) => {
  const e = document.createElement("div");
  e.textContent = value || "";
  return e.innerHTML;
};

const dmLinkify = (text) =>
  dmEscape(text).replace(/(https?:\/\/[^\s<]+)/g, (url) => `<a href="${url}" target="_blank" rel="noopener noreferrer" style="color:var(--sky);text-decoration:underline;word-break:break-all;">${url}</a>`);

const dmFallbackUrl = (name) =>
  `https://ui-avatars.com/api/?name=${encodeURIComponent(name || "AR")}&background=38bdf8&color=0f172a&bold=true`;

const dmAvatar = (p) => p?.avatar_url || dmFallbackUrl(p?.display_name || "AR");

const bindAvatarFallback = (root) => {
  root?.querySelectorAll("img[data-fallback]").forEach((img) => {
    if (img.dataset.boundFallback) return;
    img.dataset.boundFallback = "1";
    img.addEventListener("error", () => {
      img.src = img.dataset.fallback;
    }, { once: true });
  });
};

const dmSay = (m, type = "") => {
  if (!dmStatus) return;
  dmStatus.textContent = m;
  dmStatus.className = `community-status ${type}`;
};

const formatChatDate = (iso) => {
  if (!iso) return "";
  const date = new Date(iso);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
};

async function getChats() {
  try {
    const { data, error } = await dmDb
      .from("direct_messages")
      .select("sender_id,recipient_id,body,created_at")
      .or(`sender_id.eq.${dmUser.sub},recipient_id.eq.${dmUser.sub}`)
      .order("created_at", { ascending: false })
      .limit(300);

    if (error) throw error;
    const latest = new Map();
    (data || []).forEach((m) => {
      const id = m.sender_id === dmUser.sub ? m.recipient_id : m.sender_id;
      if (!latest.has(id)) latest.set(id, m);
    });

    const ids = [...latest.keys()];
    if (!ids.length) {
      dm$("#chatList").innerHTML =
        '<p class="dm-list-empty">No conversations yet. Tap "New Chat" to start one.</p>';
      return;
    }

    const { data: people, error: peopleErr } = await dmDb
      .from("profiles")
      .select("id,username,display_name,avatar_url")
      .in("id", ids);

    const lookup = new Map((people || []).map((p) => {
      chatPeopleCache.set(p.id, p);
      return [p.id, p];
    }));
    dm$("#chatList").innerHTML = ids
      .map((id) => {
        const p = lookup.get(id) || chatPeopleCache.get(id) || { id, display_name: "Member", username: id.slice(0, 8) };
        const m = latest.get(id);
        const seenAt = localStorage.getItem(`arrai_dm_seen_${id}`) || "";
        const isUnseen = Boolean(m && m.sender_id !== dmUser.sub && (!seenAt || new Date(m.created_at) > new Date(seenAt)) && activePerson?.id !== id);
        const fallback = dmFallbackUrl(p.display_name || p.username);
        return `<button class="chat-row ${activePerson?.id === id ? "active" : ""}" data-person="${dmEscape(id)}">
          <img src="${dmEscape(dmAvatar(p))}" data-fallback="${dmEscape(fallback)}" alt="" />
          <span><b>${dmEscape(p.display_name || p.username)}${isUnseen ? ' <span style="color:#38bdf8;font-size:0.7rem;" title="Unseen">●</span>' : ""}</b><small>${dmEscape(m?.body || "Media message")}</small></span>
          <time>${dmEscape(formatChatDate(m?.created_at))}</time>
        </button>`;
      })
      .join("");
    bindAvatarFallback(dm$("#chatList"));
  } catch (err) {
    console.warn("Could not load chat list:", err);
  }
}

async function openDmPayModal(defaultAmount = 100) {
  if (!activePerson?.id || !dmUser?.sub) return;
  const recipientWallet = activePerson.social_links?.wallet?.address || `${activePerson.username}@arrai`;
  const recipientUpi = String(activePerson.social_links?.upi_id || activePerson.social_links?.wallet?.upiId || "").trim();
  const metaKey = `arrai_wallet_meta_${dmUser.sub}`;
  const myMeta = (() => { try { return JSON.parse(localStorage.getItem(metaKey) || "null"); } catch { return null; } })();
  const myPin = myMeta?.pin || "00";

  const modal = document.createElement("div");
  modal.className = "reader-modal-backdrop";
  modal.style.display = "grid";
  modal.innerHTML = `<div class="reader-modal-card" style="max-width:420px; width:92vw;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
      <div><p class="eyebrow">Instant In-DM Payment</p><h3 style="margin:0;">Pay ${dmEscape(activePerson.display_name || activePerson.username)}</h3></div>
      <button type="button" class="text-button" id="closeDmPayModal">✕</button>
    </div>
    <form id="dmPayForm" style="display:grid; gap:10px;">
      <label>Amount (₹)
        <input id="dmPayAmount" type="number" min="1" step="1" value="${dmEscape(String(defaultAmount))}" required />
      </label>
      <label>Note (Optional)
        <input id="dmPayNote" maxlength="60" placeholder="e.g. Thanks!" />
      </label>
      <div style="padding:10px; border-radius:12px; border:1px solid rgba(56,189,248,0.35); background:rgba(15,23,42,0.75);">
        <p class="eyebrow" style="margin-bottom:6px;">Option 1 · ARRAI Wallet (${dmEscape(recipientWallet)})</p>
        <label style="margin-bottom:8px;">Wallet PIN (default 00)
          <input id="dmPayPin" type="password" inputmode="numeric" pattern="\\d{2,4}" minlength="2" maxlength="4" value="${dmEscape(myPin === "00" || myPin === "0000" ? "00" : "")}" placeholder="00" required />
        </label>
        <button type="submit" class="button primary" style="width:100%; justify-content:center;">💸 Send from ARRAI Wallet ↗</button>
      </div>
      ${recipientUpi ? `
        <div style="padding:10px; border-radius:12px; border:1px solid var(--line); background:rgba(15,23,42,0.75); text-align:center;">
          <p class="eyebrow" style="margin-bottom:6px;">Option 2 · Real Money (UPI / Original QR)</p>
          <img id="dmPayQrImg" src="https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(`upi://pay?pa=${recipientUpi}&pn=${activePerson.display_name || activePerson.username}&am=${defaultAmount}&cu=INR`)}" alt="UPI QR" style="width:140px;height:140px;border-radius:10px;background:#fff;padding:6px;margin:0 auto 8px;display:block;" />
          <small style="display:block;color:#86efac;margin-bottom:8px;">UPI: <code>${dmEscape(recipientUpi)}</code></small>
          <a id="dmPayUpiAppBtn" href="upi://pay?pa=${encodeURIComponent(recipientUpi)}&pn=${encodeURIComponent(activePerson.display_name || activePerson.username)}&am=${encodeURIComponent(String(defaultAmount))}&cu=INR" class="button" style="width:100%; justify-content:center;">📱 Open UPI App ↗</a>
        </div>
      ` : `<p style="font-size:0.78rem; color:var(--muted); margin:0;">No UPI ID linked by @${dmEscape(activePerson.username)} — use ARRAI Wallet above.</p>`}
      <p id="dmPayStatus" style="font-size:0.82rem; margin:4px 0 0;"></p>
    </form>
  </div>`;
  document.body.append(modal);
  modal.querySelector("#closeDmPayModal")?.addEventListener("click", () => modal.remove());
  modal.addEventListener("click", (e) => { if (e.target === modal) modal.remove(); });

  const amtEl = modal.querySelector("#dmPayAmount");
  amtEl?.addEventListener("input", () => {
    if (!recipientUpi) return;
    const v = Number(amtEl.value || 0);
    const uri = `upi://pay?pa=${encodeURIComponent(recipientUpi)}&pn=${encodeURIComponent(activePerson.display_name || activePerson.username)}${v > 0 ? `&am=${v}` : ""}&cu=INR`;
    const qr = modal.querySelector("#dmPayQrImg");
    const appBtn = modal.querySelector("#dmPayUpiAppBtn");
    if (qr) qr.src = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(uri)}`;
    if (appBtn) appBtn.href = uri;
  });

  modal.querySelector("#dmPayForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const st = modal.querySelector("#dmPayStatus");
    const amt = Number(amtEl?.value || 0);
    const note = modal.querySelector("#dmPayNote")?.value.trim() || "DM Payment";
    const pin = modal.querySelector("#dmPayPin")?.value.trim() || "";
    const pinOk = (myPin === "00" || myPin === "0000") ? (pin === "00" || pin === "0000") : (pin === myPin);
    if (!pinOk) {
      if (st) { st.textContent = "Incorrect Wallet PIN (default is 00)."; st.style.color = "#fda4af"; }
      return;
    }
    if (st) { st.textContent = "Sending from ARRAI Wallet…"; st.style.color = "var(--sky)"; }
    try {
      const { data: { session } = {} } = await dmDb.auth.getSession();
      const res = await fetch("/api/wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` },
        body: JSON.stringify({
          action: "transfer",
          recipientId: activePerson.id,
          recipientHandle: recipientWallet,
          amount: amt,
          note,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (st) { st.textContent = data.error || "Transfer failed."; st.style.color = "#fda4af"; }
        return;
      }
      if (myMeta) {
        myMeta.balanceMinor = Number(data.balanceMinor) || 0;
        localStorage.setItem(metaKey, JSON.stringify(myMeta));
        window.arraiRefreshHeaderWallet?.();
      }
      window.cuteNotice?.(`Sent ₹${amt} to ${recipientWallet}! 💸`);
      modal.remove();
      await loadThread();
    } catch (err) {
      if (st) { st.textContent = err.message || "Network error."; st.style.color = "#fda4af"; }
    }
  });
}

async function openDm(id) {
  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id || ""));
    const matchCol = isUuid ? "id" : "username";
    const matchVal = isUuid ? id : String(id || "").replace(/^@/, "").toLowerCase();

    let person = null;
    const res1 = await dmDb
      .from("profiles")
      .select("id,username,display_name,avatar_url,blue_tick,gold_tick,community_role,social_links")
      .eq(matchCol, matchVal)
      .maybeSingle();
    if (!res1.error && res1.data) {
      person = res1.data;
    } else {
      const res2 = await dmDb
        .from("profiles")
        .select("id,username,display_name,avatar_url")
        .eq(matchCol, matchVal)
        .maybeSingle();
      if (!res2.error && res2.data) person = res2.data;
    }

    if (!person && chatPeopleCache.has(id)) {
      person = chatPeopleCache.get(id);
    }
    if (person?.id) {
      id = person.id;
      chatPeopleCache.set(person.id, person);
    }

    activePerson = person || { id, display_name: "Member", username: String(id).slice(0, 8) };
    try { localStorage.setItem(`arrai_dm_seen_${activePerson.id}`, new Date().toISOString()); } catch {}
    dm$("#dmEmpty").hidden = true;
    dm$("#dmThread").hidden = false;
    document.body.classList.add("dm-thread-open");
    const isVerified = Boolean(activePerson.blue_tick || activePerson.gold_tick || activePerson.community_role === "owner");
    dm$("#chatName").innerHTML = dmEscape(activePerson.display_name) + (isVerified ? '<span class="verified blue" title="Verified">✓</span>' : "");
    dm$("#chatHandle").textContent = `@${activePerson.username}`;
    const avatarEl = dm$("#chatAvatar");
    avatarEl.src = dmAvatar(activePerson);
    avatarEl.dataset.fallback = dmFallbackUrl(activePerson.display_name);
    bindAvatarFallback(dm$("#chatProfile"));
    dm$("#openProfile").href = activePerson.username ? `/${encodeURIComponent(activePerson.username)}` : `/profile?id=${encodeURIComponent(activePerson.id)}`;
    const payBtn = dm$("#dmPayUserBtn");
    if (payBtn) {
      payBtn.href = "#";
      payBtn.removeAttribute("target");
      payBtn.onclick = (e) => {
        e.preventDefault();
        openDmPayModal(100);
      };
    }
    const reqBtn = dm$("#dmRequestMoneyBtn");
    if (reqBtn) {
      reqBtn.onclick = async () => {
        const amtRaw = window.prompt(`Request money from @${activePerson.username || activePerson.display_name} (₹):`, "100");
        if (!amtRaw) return;
        const amt = Number(amtRaw);
        if (!Number.isFinite(amt) || amt <= 0) return dmSay("Enter a valid amount to request.", "error");
        const note = window.prompt("Reason / Note (optional):", "Payment request") || "Payment request";
        const body = `[PAYMENT_REQUEST|${amt}|${activePerson.username || ""}] ${note}`;
        await dmDb.from("direct_messages").insert({ sender_id: dmUser.sub, recipient_id: activePerson.id, body });
        await loadThread();
      };
    }
    dm$("#peoplePicker").hidden = true;

    await loadThread();
    await getChats();

    if (dmRealtime) dmDb.removeChannel(dmRealtime);
    let typingHideTimer = null;
    dmRealtime = dmDb
      .channel(`dm-thread:${[dmUser.sub, id].sort().join(":")}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "direct_messages" }, (payload) => {
        const msg = payload.new;
        if (
          (msg.sender_id === dmUser.sub && msg.recipient_id === id) ||
          (msg.sender_id === id && msg.recipient_id === dmUser.sub)
        ) {
          loadThread();
        }
        getChats();
      })
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (!payload || payload.from !== id) return;
        const h = dm$("#chatHandle");
        if (h) {
          h.textContent = "typing…";
          h.style.color = "#86efac";
          clearTimeout(typingHideTimer);
          typingHideTimer = setTimeout(() => {
            h.textContent = `@${activePerson?.username || "online"}`;
            h.style.color = "";
          }, 2200);
        }
      })
      .subscribe();

    const composerTa = dm$("#dmForm textarea");
    if (composerTa && !composerTa.dataset.typingBound) {
      composerTa.dataset.typingBound = "1";
      let lastTyped = 0;
      composerTa.addEventListener("input", () => {
        const now = Date.now();
        if (now - lastTyped > 1200 && dmRealtime) {
          lastTyped = now;
          dmRealtime.send({ type: "broadcast", event: "typing", payload: { from: dmUser.sub } }).catch(() => {});
        }
      });
    }
  } catch (err) {
    dmSay(err.message || "Failed to open conversation.", "error");
  }
}

async function loadThread() {
  if (!activePerson) return;
  try {
    const pairFilter = `and(sender_id.eq.${dmUser.sub},recipient_id.eq.${activePerson.id}),and(sender_id.eq.${activePerson.id},recipient_id.eq.${dmUser.sub})`;
    let { data, error } = await dmDb
      .from("direct_messages")
      .select("sender_id,body,media_url,media_type,created_at")
      .or(pairFilter)
      .order("created_at", { ascending: true });

    if (error && /media_url|column/i.test(error.message || "")) {
      const fallbackRes = await dmDb
        .from("direct_messages")
        .select("sender_id,body,created_at")
        .or(pairFilter)
        .order("created_at", { ascending: true });
      data = fallbackRes.data;
      error = fallbackRes.error;
    }

    if (error) throw error;
    const box = dm$("#dmMessages");
    let lastDayKey = "";
    const formatDayPill = (iso) => {
      const d = new Date(iso);
      const today = new Date();
      const yest = new Date(Date.now() - 86400000);
      if (d.toDateString() === today.toDateString()) return "Today";
      if (d.toDateString() === yest.toDateString()) return "Yesterday";
      return d.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
    };
    box.innerHTML = data?.length
      ? data
          .map((m) => {
            const dayKey = new Date(m.created_at).toDateString();
            const daySep = dayKey !== lastDayKey ? `<div class="dm-call-log-pill" style="opacity:0.75;font-size:0.7rem;"><span>${formatDayPill(m.created_at)}</span></div>` : "";
            lastDayKey = dayKey;
            const grpMatch = String(m.body || "").match(/^\[GROUP_CALL_INVITE\|([^|\]]+)\|([^\]]*)\]\s*(.*)$/);
            if (grpMatch) {
              const roomId = grpMatch[1];
              const gMode = grpMatch[2] || "video";
              const gNote = grpMatch[3] || "Join my ARRAI Group Call!";
              const isMine = m.sender_id === dmUser.sub;
              return `<article class="dm-bubble ${isMine ? "mine" : "theirs"}">
                <p><strong>👥 Group ${gMode === "audio" ? "Voice" : "Video"} Call</strong><br/>${dmEscape(gNote)}</p>
                <button type="button" class="button primary dm-join-group-btn" data-group-room="${dmEscape(roomId)}" data-group-mode="${dmEscape(gMode)}" style="margin-top:6px;padding:5px 10px;font-size:0.76rem;">📞 Join Group Call ↗</button>
                <time>${new Date(m.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>
              </article>`;
            }
            const gcMatch = String(m.body || "").match(/^\[GROUP_CHAT_INVITE\|([^|\]]+)\|([^\]]*)\]\s*(.*)$/);
            if (gcMatch) {
              const gcId = gcMatch[1];
              const gcName = gcMatch[2] || "ARRAI Group Chat";
              const isMine = m.sender_id === dmUser.sub;
              return `${daySep}<article class="dm-bubble ${isMine ? "mine" : "theirs"}">
                <p><strong>💬 Group Chat: ${dmEscape(gcName)}</strong><br/>Tap below to join the live group conversation!</p>
                <button type="button" class="button primary dm-join-gc-btn" data-gc-room="${dmEscape(gcId)}" data-gc-name="${dmEscape(gcName)}" style="margin-top:6px;padding:5px 10px;font-size:0.76rem;">💬 Open Group Chat ↗</button>
                <time>${new Date(m.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>
              </article>`;
            }
            if (String(m.body || "").startsWith("[CALL_LOG]")) {
              const rawInfo = String(m.body).replace("[CALL_LOG]", "").trim();
              const isMissed = /miss|declin|no answer/i.test(rawInfo);
              const dir = isMissed ? "📵 Missed" : (m.sender_id === dmUser.sub ? "📤 Outgoing" : "📞 Incoming");
              const timeStr = new Date(m.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
              return `<div class="dm-call-log-pill"><span>${dir} · ${dmEscape(rawInfo)}</span><time>${timeStr}</time></div>`;
            }
            const reqMatch = String(m.body || "").match(/^\[PAYMENT_REQUEST\|([^|\]]+)\|([^\]]*)\]\s*(.*)$/);
            if (reqMatch) {
              const reqAmt = reqMatch[1];
              const reqNote = reqMatch[3] || "Payment Request";
              const isMine = m.sender_id === dmUser.sub;
              return `<article class="dm-bubble ${isMine ? "mine" : "theirs"}">
                <p><strong>🪙 Payment Request · ₹${dmEscape(reqAmt)}</strong><br/>${dmEscape(reqNote)}</p>
                ${!isMine ? `<button type="button" class="button primary dm-req-pay-btn" data-req-amt="${dmEscape(reqAmt)}" style="margin-top:6px;padding:5px 10px;font-size:0.76rem;">💳 Pay ₹${dmEscape(reqAmt)} Now ↗</button>` : ""}
                <time>${new Date(m.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>
              </article>`;
            }
            if (String(m.body || "").startsWith("[ARRAI FINANCIAL SYSTEM")) {
              const isMine = m.sender_id === dmUser.sub;
              return `${daySep}<article class="dm-bubble ${isMine ? "mine" : "theirs"}" style="border:1px solid rgba(16,185,129,0.5); background:rgba(6,78,59,0.35);">
                <small style="display:block;color:#6ee7b7;font-weight:800;margin-bottom:4px;">🤖 ARRAI Financial System · Official Bot</small>
                <p style="white-space:pre-line; font-size:0.82rem;">${dmEscape(m.body)}</p>
                <time>${new Date(m.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>
              </article>`;
            }
            const mediaUrl = m.media_url ? dmEscape(m.media_url) : "";
            const mediaType = String(m.media_type || "");
            const mediaHtml = mediaUrl
              ? mediaType.startsWith("image/")
                ? `<img src="${mediaUrl}" alt="Shared attachment" style="display:block;max-width:220px;border-radius:10px;margin-top:6px;" />`
                : mediaType.startsWith("video/")
                  ? `<video src="${mediaUrl}" controls playsinline style="display:block;max-width:240px;border-radius:10px;margin-top:6px;"></video>`
                  : `<audio src="${mediaUrl}" controls style="display:block;max-width:220px;margin-top:6px;"></audio>`
              : "";
            return `${daySep}<article class="dm-bubble ${m.sender_id === dmUser.sub ? "mine" : "theirs"}">
              ${m.body ? `<p>${dmLinkify(m.body)}</p>` : ""}
              ${mediaHtml}
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:4px;">
                <time style="margin:0;">${new Date(m.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>
                <div style="display:flex;align-items:center;gap:6px;">
                  ${m.body ? `<button type="button" class="dm-copy-msg-btn" data-copy-text="${dmEscape(m.body)}" title="Copy message" style="background:none;border:0;color:rgba(255,255,255,0.55);font-size:0.65rem;cursor:pointer;padding:0;">📋</button>` : ""}
                  ${m.sender_id === dmUser.sub && m.id ? `<button type="button" class="dm-del-msg-btn" data-del-id="${dmEscape(m.id)}" title="Delete message" style="background:none;border:0;color:rgba(255,255,255,0.55);font-size:0.65rem;cursor:pointer;padding:0;">🗑️</button>` : ""}
                </div>
              </div>
            </article>`;
          })
          .join("")
      : '<div class="dm-first-note">No messages yet. Say hello to start the conversation.</div>';

    box.querySelectorAll(".dm-req-pay-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        openDmPayModal(Number(btn.dataset.reqAmt || 100));
      });
    });
    box.querySelectorAll(".dm-join-group-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        joinGroupCall(btn.dataset.groupRoom, btn.dataset.groupMode || "video");
      });
    });
    box.querySelectorAll(".dm-copy-msg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigator.clipboard?.writeText(btn.dataset.copyText || "").then(() => window.cuteNotice?.("Message copied 📋"));
      });
    });
    box.querySelectorAll(".dm-del-msg-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const msgId = btn.dataset.delId;
        if (!msgId) return;
        await dmDb.from("direct_messages").delete().eq("id", msgId).eq("sender_id", dmUser.sub);
        await loadThread();
      });
    });
    box.scrollTop = box.scrollHeight;
  } catch (err) {
    console.error("Load thread error:", err);
  }
}

async function showPeoplePicker() {
  const picker = dm$("#peoplePicker");
  picker.hidden = false;
  picker.innerHTML = '<p class="eyebrow">People</p><p class="dm-list-empty">Loading members…</p>';
  try {
    const { data, error } = await dmDb
      .from("profiles")
      .select("id,username,display_name,avatar_url")
      .neq("id", dmUser.sub)
      .order("display_name")
      .limit(40);
    if (error) throw error;

    picker.innerHTML = `<p class="eyebrow">Select a member</p>${
      data?.length
        ? data
            .map((p) => {
              const fallback = dmFallbackUrl(p.display_name);
              return `<button class="chat-row" data-new-person="${dmEscape(p.id)}">
                <img src="${dmEscape(dmAvatar(p))}" data-fallback="${dmEscape(fallback)}" alt="" />
                <span><b>${dmEscape(p.display_name)}</b><small>@${dmEscape(p.username)}</small></span>
              </button>`;
            })
            .join("")
        : '<p class="dm-list-empty">No other members registered yet.</p>'
    }`;
    bindAvatarFallback(picker);
  } catch (err) {
    picker.innerHTML = `<p class="dm-list-empty">${dmEscape(err.message)}</p>`;
  }
}

// WebRTC Voice & Video Calls using Supabase call_signals + /api/turn
let callTimer = null;
let ringTimeoutTimer = null;
let callElapsedSeconds = 0;
let dmPeerConnection = null;
let dmLocalStream = null;
let dmScreenStream = null;
let dmActiveCall = null;
let dmPendingCall = null;
let dmQueuedCandidates = [];
let preMuteAudio = false;
let preDisableVideo = false;
let dmWakeLock = null;
let lastCallTarget = null;
const seenCallSignals = new Set();

function showCallEmoji(emoji) {
  const host = document.querySelector("#callEmojiFloat");
  if (!host) return;
  const span = document.createElement("span");
  span.className = "call-emoji-pop";
  span.textContent = emoji;
  span.style.left = `${20 + Math.random() * 60}%`;
  host.append(span);
  setTimeout(() => span.remove(), 1800);
}

function setupCallModal() {
  let callModal = document.querySelector("#callModal");
  if (!callModal) {
    callModal = document.createElement("div");
    callModal.id = "callModal";
    callModal.className = "reader-modal-backdrop";
    callModal.hidden = true;
    callModal.style.display = "none";
    callModal.innerHTML = `
      <div class="reader-modal-card call-modal-card" id="callModalCard" style="max-width: 500px; text-align: center; padding: 18px 20px 24px;">
        <div class="call-modal-topbar">
          <button type="button" id="callBackBtn" class="button" style="padding:5px 10px; font-size:0.74rem;">← Back</button>
          <div style="display:flex; gap:6px;">
            <button type="button" id="callMinBtn" class="button" style="padding:5px 10px; font-size:0.74rem;" title="Minimize">🗕</button>
            <button type="button" id="callSideBtn" class="button" style="padding:5px 10px; font-size:0.74rem;" title="Side-by-Side Video">⇄ Side</button>
            <button type="button" id="callFullBtn" class="button" style="padding:5px 10px; font-size:0.74rem;" title="Fullscreen">⛶ Full</button>
          </div>
        </div>
        <div id="callAvatarContainer" class="dm-dialer-avatar-wrap">
          <span class="dm-dialer-ring"></span>
          <span class="dm-dialer-ring delay"></span>
          <img id="callAvatar" src="" style="width:100%; height:100%; object-fit: cover; border-radius:50%; position:relative; z-index:2;" alt="" />
        </div>
        <h3 id="callName" style="margin: 0 0 2px; font-size: 1.35rem;">Calling…</h3>
        <small id="callUsername" style="display:block; color:var(--sky); font-size:0.78rem; margin-bottom:4px;"></small>
        <p id="callBio" style="color:var(--muted); font-size:0.76rem; margin:0 auto 8px; max-width:320px; line-height:1.4;"></p>
        <p id="callStatus" style="color: #86efac; font-size: 0.84rem; margin: 0 0 12px; font-weight:700;">Preparing call…</p>
        <div id="dmCallVideoWrap" hidden style="display:grid; gap:10px; margin-bottom:14px; position:relative;">
          <video id="dmRemoteVideo" autoplay playsinline style="width:100%; max-height:360px; border-radius:12px; background:#020617; object-fit:contain;"></video>
          <video id="dmLocalVideo" autoplay muted playsinline style="width:128px; max-height:96px; border-radius:8px; background:#0f172a; justify-self:end; border:1px solid var(--line);"></video>
        </div>
        <div id="callEmojiFloat" class="call-emoji-float" aria-hidden="true"></div>
        <div id="callEmojiBar" class="call-emoji-bar" hidden>
          <button type="button" data-call-emoji="✨">✨</button>
          <button type="button" data-call-emoji="❤️">❤️</button>
          <button type="button" data-call-emoji="😂">😂</button>
          <button type="button" data-call-emoji="🔥">🔥</button>
          <button type="button" data-call-emoji="👏">👏</button>
        </div>
        <audio id="dmRemoteAudio" autoplay playsinline></audio>
        <div class="dm-dialer-controls" id="dmDialerControls">
          <button type="button" id="toggleMicBtn" class="dm-dial-btn" title="Mute / Unmute Mic">🎙</button>
          <button type="button" id="toggleSpeakerBtn" class="dm-dial-btn" title="Switch Speaker / Mini Speaker">🔊</button>
          <button type="button" id="toggleCamBtn" class="dm-dial-btn" title="Camera On / Off">📹</button>
          <button type="button" id="toggleScreenBtn" class="dm-dial-btn" title="Share Screen">🖥️</button>
          <button type="button" id="acceptCallBtn" class="dm-dial-btn accept" hidden title="Swipe Up or Tap to Answer">
            <span>📞</span><small>Swipe ↑</small>
          </button>
          <button type="button" id="redialCallBtn" class="dm-dial-btn accept" hidden title="Redial">
            <span>🔄</span><small>Redial</small>
          </button>
          <button type="button" id="endCallBtn" class="dm-dial-btn hangup" title="Swipe Up or Tap to Cut">
            <span>✕</span><small>Swipe ↑</small>
          </button>
        </div>
      </div>
    `;
    document.body.append(callModal);

    let minPill = document.querySelector("#callMinPill");
    if (!minPill) {
      minPill = document.createElement("button");
      minPill.id = "callMinPill";
      minPill.type = "button";
      minPill.className = "call-min-pill";
      minPill.hidden = true;
      minPill.textContent = "📞 Active Call · Tap to Expand";
      minPill.addEventListener("click", () => {
        minPill.hidden = true;
        callModal.hidden = false;
        callModal.style.display = "grid";
      });
      document.body.append(minPill);
    }

    const minimizeCall = () => {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      callModal.classList.remove("is-call-fullscreen");
      callModal.hidden = true;
      callModal.style.display = "none";
      if (dmActiveCall || dmPendingCall) minPill.hidden = false;
    };
    document.querySelector("#callBackBtn")?.addEventListener("click", minimizeCall);
    document.querySelector("#callMinBtn")?.addEventListener("click", minimizeCall);

    document.querySelector("#callSideBtn")?.addEventListener("click", (e) => {
      const side = callModal.classList.toggle("is-call-sidebyside");
      e.currentTarget.textContent = side ? "⊟ Stack" : "⇄ Side";
    });
    document.querySelector("#callFullBtn")?.addEventListener("click", (e) => {
      const isFull = callModal.classList.toggle("is-call-fullscreen");
      e.currentTarget.textContent = isFull ? "🗗 Restore" : "⛶ Full";
      if (isFull) callModal.requestFullscreen?.().catch(() => {});
      else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    });

    let dmSpeakerOn = true;
    callModal.querySelector("#toggleSpeakerBtn")?.addEventListener("click", (e) => {
      dmSpeakerOn = !dmSpeakerOn;
      window.ArraiNative?.setSpeakerphone?.(dmSpeakerOn);
      const rAud = callModal.querySelector("#dmRemoteAudio");
      if (rAud) rAud.volume = dmSpeakerOn ? 1.0 : 0.35;
      e.currentTarget.textContent = dmSpeakerOn ? "🔊" : "🔈";
      e.currentTarget.title = dmSpeakerOn ? "Speaker On (tap for Mini Speaker)" : "Mini Speaker / Earpiece (tap for Loud Speaker)";
    });

    const screenBtn = document.querySelector("#toggleScreenBtn");
    const canShareScreen = typeof navigator.mediaDevices?.getDisplayMedia === "function" || typeof navigator.getDisplayMedia === "function";
    if (screenBtn && !canShareScreen) screenBtn.hidden = true;
    screenBtn?.addEventListener("click", async (e) => {
      if (!dmPeerConnection) return;
      const btn = e.currentTarget;
      if (dmScreenStream) {
        dmScreenStream.getTracks().forEach((t) => t.stop());
        dmScreenStream = null;
        const camTrack = dmLocalStream?.getVideoTracks?.()[0] || null;
        const sender = dmPeerConnection.getSenders().find((s) => s.track?.kind === "video");
        if (sender && camTrack) await sender.replaceTrack(camTrack);
        const localVideo = document.querySelector("#dmLocalVideo");
        if (localVideo) localVideo.srcObject = camTrack ? dmLocalStream : null;
        btn.textContent = "🖥️";
        return;
      }
      if (!canShareScreen) {
        window.cuteNotice?.("Screen sharing is only supported on desktop browsers.", "warning");
        return;
      }
      try {
        dmScreenStream = typeof navigator.mediaDevices?.getDisplayMedia === "function"
          ? await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })
          : await navigator.getDisplayMedia({ video: true });
        if (!dmPeerConnection) {
          dmScreenStream?.getTracks().forEach((t) => t.stop());
          dmScreenStream = null;
          return;
        }
        const screenTrack = dmScreenStream.getVideoTracks()[0];
        const sender = dmPeerConnection.getSenders().find((s) => s.track?.kind === "video");
        if (sender) await sender.replaceTrack(screenTrack);
        else {
          dmPeerConnection.addTrack(screenTrack, dmScreenStream);
          const reOffer = await dmPeerConnection.createOffer();
          await dmPeerConnection.setLocalDescription(reOffer);
          if (dmActiveCall) await sendDmSignal(dmActiveCall.otherId, "offer", { description: reOffer, renegotiate: true, withVideo: true });
        }
        const videoWrap = document.querySelector("#dmCallVideoWrap");
        const localVideo = document.querySelector("#dmLocalVideo");
        if (videoWrap) videoWrap.hidden = false;
        if (localVideo) localVideo.srcObject = dmScreenStream;
        btn.textContent = "🛑";
        screenTrack.onended = () => {
          if (dmScreenStream) document.querySelector("#toggleScreenBtn")?.click();
        };
      } catch (err) {
        dmSay(err.message || "Screen sharing cancelled.", "error");
      }
    });

    const bindSwipeUp = (btn, onTrigger) => {
      if (!btn) return;
      let startY = null;
      btn.addEventListener("pointerdown", (e) => { startY = e.clientY; });
      btn.addEventListener("pointermove", (e) => {
        if (startY === null || !callModal.classList.contains("is-ringing")) return;
        const dy = Math.min(0, e.clientY - startY);
        btn.style.transform = `translateY(${Math.max(-56, dy)}px)`;
        if (dy < -42) {
          startY = null;
          btn.style.transform = "";
          onTrigger();
        }
      });
      const reset = () => { startY = null; btn.style.transform = ""; };
      btn.addEventListener("pointerup", reset);
      btn.addEventListener("pointercancel", reset);
      btn.addEventListener("click", onTrigger);
    };
    document.querySelector("#callEmojiBar")?.addEventListener("click", (e) => {
      const emBtn = e.target.closest("[data-call-emoji]");
      if (!emBtn || !dmActiveCall) return;
      const emoji = emBtn.dataset.callEmoji;
      showCallEmoji(emoji);
      sendDmSignal(dmActiveCall.otherId, "emoji", { emoji }).catch(() => {});
    });
    bindSwipeUp(document.querySelector("#endCallBtn"), () => { void endDmCall(true); });
    bindSwipeUp(document.querySelector("#acceptCallBtn"), () => { void acceptDmCall(); });
    document.querySelector("#redialCallBtn")?.addEventListener("click", () => {
      if (lastCallTarget) window.startCall(lastCallTarget.withVideo ? "video" : "voice");
    });
    document.querySelector("#toggleMicBtn")?.addEventListener("click", (e) => {
      const audioTrack = dmLocalStream?.getAudioTracks?.()[0];
      if (!audioTrack) {
        preMuteAudio = !preMuteAudio;
        e.currentTarget.textContent = preMuteAudio ? "🔇" : "🎙";
        return;
      }
      audioTrack.enabled = !audioTrack.enabled;
      e.currentTarget.textContent = audioTrack.enabled ? "🎙" : "🔇";
    });
    document.querySelector("#toggleCamBtn")?.addEventListener("click", (e) => {
      const videoTrack = dmLocalStream?.getVideoTracks?.()[0];
      if (!videoTrack) {
        preDisableVideo = !preDisableVideo;
        e.currentTarget.textContent = preDisableVideo ? "📷" : "📹";
        return;
      }
      videoTrack.enabled = !videoTrack.enabled;
      e.currentTarget.textContent = videoTrack.enabled ? "📹" : "📷";
    });
  }
  return callModal;
}

async function sendDmSignal(recipientId, kind, payload = {}) {
  const callId = dmActiveCall?.id || dmPendingCall?.call_id;
  if (!callId) return;
  const row = { call_id: callId, sender_id: dmUser.sub, recipient_id: recipientId, kind, payload };
  // Instant WebSocket broadcast (<200ms) + persistent DB insert
  try {
    const ch = dmDb.channel(`arrai-instant-call:${recipientId}`);
    ch.subscribe((st) => {
      if (st === "SUBSCRIBED") {
        ch.send({ type: "broadcast", event: "signal", payload: row }).finally(() => {
          setTimeout(() => dmDb.removeChannel(ch), 400);
        });
      }
    });
  } catch {}
  const { error } = await dmDb.from("call_signals").insert(row);
  if (error) throw error;
}

function startCallElapsedTimer() {
  if (callTimer) clearInterval(callTimer);
  if (ringTimeoutTimer) { clearTimeout(ringTimeoutTimer); ringTimeoutTimer = null; }
  window.arraiStopTone?.();
  callElapsedSeconds = 0;
  document.querySelector("#callModal")?.classList.remove("is-ringing");
  const emojiBar = document.querySelector("#callEmojiBar");
  if (emojiBar) emojiBar.hidden = false;
  callTimer = setInterval(() => {
    callElapsedSeconds += 1;
    const mins = String(Math.floor(callElapsedSeconds / 60)).padStart(2, "0");
    const secs = String(callElapsedSeconds % 60).padStart(2, "0");
    const statusEl = document.querySelector("#callStatus");
    if (statusEl) statusEl.textContent = `Connected · ${mins}:${secs}`;
  }, 1000);
}

async function createDmPeer(withVideo) {
  if (!navigator.mediaDevices?.getUserMedia || typeof RTCPeerConnection === "undefined") {
    throw new Error("Voice and video calls require a browser supporting WebRTC media access.");
  }
  let iceServers = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }];
  try {
    const turnRes = await fetch("/api/turn");
    if (turnRes.ok) iceServers = await turnRes.json();
  } catch {}

  const pc = new RTCPeerConnection({ iceServers, iceCandidatePoolSize: 10 });
  dmPeerConnection = pc;
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: Boolean(withVideo) });
  if (dmPeerConnection !== pc || !dmActiveCall) {
    stream.getTracks().forEach((t) => t.stop());
    throw new Error("Call was cancelled before media connected.");
  }
  dmLocalStream = stream;
  dmLocalStream.getAudioTracks().forEach((t) => { t.enabled = !preMuteAudio; });
  dmLocalStream.getVideoTracks().forEach((t) => { t.enabled = !preDisableVideo; });
  dmLocalStream.getTracks().forEach((track) => pc.addTrack(track, dmLocalStream));
  try {
    dmWakeLock = await navigator.wakeLock?.request?.("screen");
  } catch {}
  try {
    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: "Dreamy Call · This is my world", artist: "arrai.in" });
      navigator.mediaSession.setActionHandler("hangup", () => { void endDmCall(true); });
    }
  } catch {}

  const videoWrap = document.querySelector("#dmCallVideoWrap");
  const localVideo = document.querySelector("#dmLocalVideo");
  const remoteVideo = document.querySelector("#dmRemoteVideo");
  const remoteAudio = document.querySelector("#dmRemoteAudio");
  if (videoWrap) videoWrap.hidden = !withVideo;
  if (localVideo) localVideo.srcObject = withVideo ? dmLocalStream : null;

  dmPeerConnection.ontrack = (event) => {
    const stream = event.streams[0] || new MediaStream([event.track]);
    if (event.track.kind === "video" && remoteVideo) {
      if (videoWrap) videoWrap.hidden = false;
      remoteVideo.srcObject = stream;
      remoteVideo.play?.().catch(() => {});
    } else if (remoteAudio) {
      remoteAudio.srcObject = stream;
      remoteAudio.play?.().catch(() => {});
    }
  };
  dmPeerConnection.onicecandidate = (event) => {
    if (event.candidate && dmActiveCall) {
      sendDmSignal(dmActiveCall.otherId, "candidate", event.candidate.toJSON()).catch(() => {});
    }
  };
  dmPeerConnection.onconnectionstatechange = () => {
    const state = dmPeerConnection?.connectionState;
    const statusEl = document.querySelector("#callStatus");
    if (state === "connected") {
      if (statusEl) statusEl.textContent = "Connected · 00:00";
      startCallElapsedTimer();
    } else if (state === "failed" || state === "closed") {
      void endDmCall(false);
    } else if (state === "disconnected" && statusEl) {
      statusEl.textContent = "Connection ghosted us 👻 Reconnecting…";
    }
  };
  return dmPeerConnection;
}

async function endDmCall(notify = true) {
  window.arraiStopTone?.();
  if (callTimer) {
    clearInterval(callTimer);
    callTimer = null;
  }
  if (ringTimeoutTimer) {
    clearTimeout(ringTimeoutTimer);
    ringTimeoutTimer = null;
  }
  const wasCaller = Boolean(dmActiveCall?.isCaller);
  const withVid = Boolean(dmActiveCall?.withVideo || dmPendingCall?.payload?.withVideo);
  const otherId = dmActiveCall?.otherId || dmPendingCall?.sender_id;
  if (notify && otherId && (dmActiveCall || dmPendingCall)) {
    try { await sendDmSignal(otherId, "hangup"); } catch {}
    if (wasCaller && dmDb && dmUser?.sub) {
      const mins = String(Math.floor(callElapsedSeconds / 60)).padStart(2, "0");
      const secs = String(callElapsedSeconds % 60).padStart(2, "0");
      const label = callElapsedSeconds > 0
        ? `[CALL_LOG]${withVid ? "📹 Video" : "📞 Voice"} Call · ${mins}:${secs}`
        : `[CALL_LOG]📵 Missed ${withVid ? "Video" : "Voice"} Call`;
      dmDb.from("direct_messages").insert({ sender_id: dmUser.sub, recipient_id: otherId, body: label }).then(() => {
        if (activePerson?.id === otherId) loadThread();
        getChats();
      }).catch(() => {});
    }
  }
  callElapsedSeconds = 0;
  dmPeerConnection?.close();
  dmLocalStream?.getTracks().forEach((track) => track.stop());
  dmScreenStream?.getTracks().forEach((track) => track.stop());
  dmPeerConnection = null;
  dmLocalStream = null;
  dmScreenStream = null;
  dmActiveCall = null;
  dmPendingCall = null;
  dmQueuedCandidates = [];
  preMuteAudio = false;
  preDisableVideo = false;
  try { await dmWakeLock?.release?.(); dmWakeLock = null; } catch {}
  document.querySelector("#callAvatar")?.classList.remove("dm-call-pulse");
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  const minPill = document.querySelector("#callMinPill");
  if (minPill) minPill.hidden = true;
  const modal = document.querySelector("#callModal");
  if (modal) {
    modal.classList.remove("is-call-fullscreen", "is-call-sidebyside", "is-ringing");
    modal.hidden = true;
    modal.style.display = "none";
  }
  const emojiBar = document.querySelector("#callEmojiBar");
  if (emojiBar) emojiBar.hidden = true;
}

window.startCall = async (type = "voice") => {
  if (!activePerson) {
    dmSay("Select a conversation before starting a call.", "error");
    return;
  }
  const withVideo = type === "video";
  lastCallTarget = { withVideo };
  const modal = setupCallModal();
  document.querySelector("#acceptCallBtn").hidden = true;
  const redialBtn = document.querySelector("#redialCallBtn");
  if (redialBtn) redialBtn.hidden = true;
  const camBtn = document.querySelector("#toggleCamBtn");
  if (camBtn) { camBtn.hidden = !withVideo; camBtn.textContent = "📹"; }
  const micBtn = document.querySelector("#toggleMicBtn");
  if (micBtn) micBtn.textContent = "🎙";
  document.querySelector("#callAvatar").src = dmAvatar(activePerson);
  document.querySelector("#callAvatar")?.classList.add("dm-call-pulse");
  document.querySelector("#callName").textContent = activePerson.display_name;
  document.querySelector("#callUsername").textContent = activePerson.username ? `@${activePerson.username}` : "";
  document.querySelector("#callBio").textContent = activePerson.bio || "";
  document.querySelector("#callStatus").textContent = `Requesting ${withVideo ? "camera & microphone" : "microphone"}…`;
  modal.classList.remove("is-ringing");
  modal.hidden = false;
  modal.style.display = "grid";

  try {
    dmActiveCall = { id: crypto.randomUUID(), otherId: activePerson.id, withVideo, isCaller: true };
    const connection = await createDmPeer(withVideo);
    document.querySelector("#callStatus").textContent = `Ringing ${activePerson.display_name}…`;
    window.arraiPlayTone?.("ringback");
    const offer = await connection.createOffer();
    await connection.setLocalDescription(offer);
    await sendDmSignal(activePerson.id, "offer", {
      description: offer,
      callerName: dmProfile?.display_name || dmUser.name || "Member",
      withVideo,
    });
    if (ringTimeoutTimer) clearTimeout(ringTimeoutTimer);
    ringTimeoutTimer = setTimeout(async () => {
      if (!dmActiveCall || callElapsedSeconds > 0) return;
      window.arraiStopTone?.();
      try { await sendDmSignal(activePerson.id, "hangup"); } catch {}
      dmDb.from("direct_messages").insert({
        sender_id: dmUser.sub,
        recipient_id: activePerson.id,
        body: `[CALL_LOG]📵 Missed ${withVideo ? "Video" : "Voice"} Call (No Answer)`,
      }).then(() => { loadThread(); getChats(); }).catch(() => {});
      dmPeerConnection?.close();
      dmLocalStream?.getTracks().forEach((t) => t.stop());
      dmPeerConnection = null;
      dmLocalStream = null;
      dmActiveCall = null;
      document.querySelector("#callStatus").textContent = "No answer in 30s — maybe they're hiding 😴";
      const rb = document.querySelector("#redialCallBtn");
      if (rb) rb.hidden = false;
    }, 30000);
  } catch (err) {
    await endDmCall(false);
    dmSay(err.message || "Call could not be started.", "error");
  }
};

async function acceptDmCall() {
  if (!dmPendingCall) return;
  window.arraiStopTone?.();
  document.querySelector("#callModal")?.classList.remove("is-ringing");
  const emojiBar = document.querySelector("#callEmojiBar");
  if (emojiBar) emojiBar.hidden = false;
  const withVideo = Boolean(dmPendingCall.payload?.withVideo);
  document.querySelector("#acceptCallBtn").hidden = true;
  document.querySelector("#callStatus").textContent = "Connecting…";
  try {
    dmActiveCall = { id: dmPendingCall.call_id, otherId: dmPendingCall.sender_id, withVideo };
    const connection = await createDmPeer(withVideo);
    await connection.setRemoteDescription(dmPendingCall.payload.description);
    for (const candidate of dmQueuedCandidates) await connection.addIceCandidate(candidate);
    dmQueuedCandidates = [];
    const answer = await connection.createAnswer();
    await connection.setLocalDescription(answer);
    await sendDmSignal(dmActiveCall.otherId, "answer", { description: answer });
    dmPendingCall = null;
  } catch (err) {
    await endDmCall(true);
    dmSay(err.message || "Could not connect call.", "error");
  }
}

async function handleDmCallSignal(signal) {
  if (!signal || signal.recipient_id !== dmUser.sub) return;
  const sigKey = `${signal.call_id}:${signal.kind}:${signal.kind === "candidate" ? JSON.stringify(signal.payload) : ""}`;
  if (seenCallSignals.has(sigKey)) return;
  seenCallSignals.add(sigKey);

  if (signal.kind === "hangup") {
    if (signal.call_id === dmPendingCall?.call_id || signal.call_id === dmActiveCall?.id) {
      await endDmCall(false);
      dmSay("Call ended — they bounced before saying hi 💀");
    }
    return;
  }
  if (signal.kind === "offer") {
    if (signal.payload?.renegotiate && dmActiveCall && signal.call_id === dmActiveCall.id && dmPeerConnection) {
      await dmPeerConnection.setRemoteDescription(signal.payload.description);
      const reAns = await dmPeerConnection.createAnswer();
      await dmPeerConnection.setLocalDescription(reAns);
      await sendDmSignal(dmActiveCall.otherId, "answer", { description: reAns });
      return;
    }
    dmPendingCall = signal;
    dmQueuedCandidates = [];
    preMuteAudio = false;
    preDisableVideo = false;
    window.arraiPlayTone?.("call");
    const modal = setupCallModal();
    const withVid = Boolean(signal.payload?.withVideo);
    const camBtn = document.querySelector("#toggleCamBtn");
    const micBtn = document.querySelector("#toggleMicBtn");
    if (camBtn) { camBtn.hidden = !withVid; camBtn.textContent = "📹"; }
    if (micBtn) micBtn.textContent = "🎙";
    document.querySelector("#callName").textContent = signal.payload?.callerName || "Incoming Dreamer";
    document.querySelector("#callUsername").textContent = "";
    document.querySelector("#callBio").textContent = "";
    document.querySelector("#callAvatar").src = dmFallbackUrl(signal.payload?.callerName || "AR");
    document.querySelector("#callStatus").textContent = `Incoming ${withVid ? "video" : "voice"} call · Swipe ↑ to Answer or Cut`;
    document.querySelector("#acceptCallBtn").hidden = false;
    modal.classList.add("is-ringing");
    modal.hidden = false;
    modal.style.display = "grid";
    dmDb.from("profiles").select("display_name,username,avatar_url,bio").eq("id", signal.sender_id).maybeSingle().then(({ data: cp }) => {
      if (!cp) return;
      document.querySelector("#callName").textContent = cp.display_name || signal.payload?.callerName || "Dreamer";
      document.querySelector("#callUsername").textContent = cp.username ? `@${cp.username}` : "";
      document.querySelector("#callBio").textContent = cp.bio || "";
      if (cp.avatar_url) document.querySelector("#callAvatar").src = cp.avatar_url;
    }).catch(() => {});
    return;
  }
  if (signal.kind === "candidate" && dmPendingCall && signal.call_id === dmPendingCall.call_id) {
    dmQueuedCandidates.push(signal.payload);
    return;
  }
  if (!dmActiveCall || signal.call_id !== dmActiveCall.id) return;
  if (signal.kind === "answer") {
    await dmPeerConnection?.setRemoteDescription(signal.payload.description);
    for (const candidate of dmQueuedCandidates) await dmPeerConnection?.addIceCandidate(candidate);
    dmQueuedCandidates = [];
  } else if (signal.kind === "candidate") {
    if (dmPeerConnection?.remoteDescription) await dmPeerConnection.addIceCandidate(signal.payload);
    else dmQueuedCandidates.push(signal.payload);
  } else if (signal.kind === "emoji" && signal.payload?.emoji) {
    showCallEmoji(signal.payload.emoji);
  } else if (signal.kind === "hangup") {
    await endDmCall(false);
    dmSay("Call ended.");
  }
}

function subscribeDmCalls() {
  if (dmCallChannel) {
    try { dmDb.removeChannel(dmCallChannel); } catch {}
  }
  dmCallChannel = dmDb
    .channel(`dm-calls:${dmUser.sub}:${crypto.randomUUID()}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "call_signals", filter: `recipient_id=eq.${dmUser.sub}` }, (payload) => {
      handleDmCallSignal(payload.new).catch((err) => dmSay(err.message || "Call signal failed.", "error"));
    })
    .subscribe();

  dmDb
    .channel(`arrai-instant-call:${dmUser.sub}`)
    .on("broadcast", { event: "signal" }, ({ payload }) => {
      if (payload) handleDmCallSignal(payload).catch(() => {});
    })
    .subscribe();
}

let dmInboxChannel;
function subscribeDmInbox() {
  if (dmInboxChannel) {
    try { dmDb.removeChannel(dmInboxChannel); } catch {}
  }
  dmInboxChannel = dmDb
    .channel(`dm-inbox:${dmUser.sub}:${crypto.randomUUID()}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "direct_messages", filter: `recipient_id=eq.${dmUser.sub}` }, (payload) => {
      const msg = payload.new;
      getChats();
      if (activePerson && msg.sender_id === activePerson.id) {
        loadThread();
      } else {
        window.arraiPlayTone?.("message");
      }
    })
    .subscribe();
}

// Initialize DM app
async function startDm() {
  try {
    const result = window.arraiAuth
      ? await window.arraiAuth.catch(() => ({ isAuthenticated: false }))
      : { isAuthenticated: false };
    if (!result?.isAuthenticated || !result?.user?.sub) {
      dm$("#dmLogin").hidden = false;
      dmStatus.hidden = true;
      return;
    }
    dmDb = window.arraiSupabase;
    dmUser = result.user;

    let mine = null;
    try {
      const { data } = await dmDb.from("profiles").select("id,display_name,username").eq("id", dmUser.sub).maybeSingle();
      mine = data;
    } catch {}
    if (!mine) {
      const baseUser = (dmUser.email?.split("@")[0] || "user").toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 14) || "user";
      const newProfile = {
        id: dmUser.sub,
        display_name: dmUser.name || "AR Member",
        username: `${baseUser}_${Math.floor(1000 + Math.random() * 9000)}`,
        account_status: "active",
      };
      await dmDb.from("profiles").insert(newProfile).catch(() => {});
      mine = newProfile;
    }
    dmProfile = mine;

    dm$("#dmApp").hidden = false;
    dmSay("Inbox ready.", "success");
    await getChats();
    subscribeDmInbox();
    subscribeDmCalls();

  const params = new URLSearchParams(location.search);
  const requested = params.get("with");
  if (requested) await openDm(requested);

  const answerCallId = params.get("answer");
  if (answerCallId) {
    const { data: sigs } = await dmDb
      .from("call_signals")
      .select("*")
      .eq("call_id", answerCallId)
      .eq("recipient_id", dmUser.sub)
      .order("created_at", { ascending: true });
    const offerSig = (sigs || []).find((s) => s.kind === "offer");
    if (offerSig) {
      await handleDmCallSignal(offerSig);
      for (const c of (sigs || []).filter((s) => s.kind === "candidate")) {
        dmQueuedCandidates.push(c.payload);
      }
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && dmUser?.sub) {
      getChats();
      if (activePerson) loadThread();
    }
  });
  } catch (err) {
    dmSay(err?.message || "Could not load inbox.", "error");
    if (dm$("#dmLogin")) dm$("#dmLogin").hidden = false;
  }
}

// Event bindings
dm$("#dmBackToListBtn")?.addEventListener("click", () => {
  document.body.classList.remove("dm-thread-open");
  dm$("#dmThread").hidden = true;
  dm$("#dmEmpty").hidden = false;
  const side = document.querySelector(".dm-sidebar");
  if (side) side.scrollTop = 0;
});
dm$("#chatProfile")?.addEventListener("click", () => {
  if (activePerson) location.href = activePerson.username ? `/${encodeURIComponent(activePerson.username)}` : `profile.html?id=${encodeURIComponent(activePerson.id)}`;
});
dm$("#chatList")?.addEventListener("click", (e) => {
  const row = e.target.closest("[data-person]");
  if (row) openDm(row.dataset.person);
});
dm$("#newChat")?.addEventListener("click", showPeoplePicker);
dm$("#introNewChat")?.addEventListener("click", showPeoplePicker);
dm$("#emptyNewChat")?.addEventListener("click", showPeoplePicker);
dm$("#dmVoiceCallBtn")?.addEventListener("click", () => window.startCall("voice"));
dm$("#dmVideoCallBtn")?.addEventListener("click", () => window.startCall("video"));
dm$("#peoplePicker")?.addEventListener("click", (e) => {
  const row = e.target.closest("[data-new-person]");
  if (row) openDm(row.dataset.newPerson);
});

dm$(".dm-suggestions")?.addEventListener("click", (e) => {
  if (e.target.matches("button")) {
    dm$("#dmForm").elements.body.value = e.target.textContent;
    dm$("#dmForm").elements.body.focus();
  }
});

const dmTextarea = dm$("#dmForm")?.elements?.body;
dmTextarea?.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    dm$("#dmForm")?.requestSubmit();
  }
});

dm$("#dmForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const textarea = e.currentTarget.elements.body;
  const body = textarea.value.trim();
  if (!body || !activePerson) return;

  const send = e.currentTarget.querySelector("button[type=submit]");
  send.disabled = true;
  send.textContent = "Sending…";

  try {
    let res = await dmDb.rpc("send_media_message", {
      recipient: activePerson.id,
      message_body: body,
      media_url: null,
      media_type: null,
    });

    if (res.error) {
      const fallback = await dmDb.from("direct_messages").insert({
        sender_id: dmUser.sub,
        recipient_id: activePerson.id,
        body: body,
      });
      if (fallback.error) throw fallback.error;
    }

    textarea.value = "";
    await loadThread();
    await getChats();
  } catch (err) {
    dmSay(`Message could not send: ${err.message}`, "error");
  } finally {
    send.disabled = false;
    send.innerHTML = "Send <b>↗</b>";
  }
});

dm$("#dmEmojiBtn")?.addEventListener("click", () => {
  const dr = dm$("#dmEmojiDrawer");
  if (dr) dr.hidden = !dr.hidden;
});

// Helper to upload & send media/voice note in DM
async function sendDmMediaFile(fileOrBlob, fileName, mimeType, captionText) {
  if (!dmDb || !dmUser?.sub || !activePerson?.id) return;
  dmSay("Sending media…", "info");
  try {
    const path = `${dmUser.sub}/dm-${Date.now()}-${fileName.replace(/[^a-z0-9._-]/gi, "-")}`;
    const { error: upErr } = await dmDb.storage.from("avatars").upload(path, fileOrBlob, { contentType: mimeType, upsert: false });
    if (upErr) throw upErr;
    const mediaUrl = dmDb.storage.from("avatars").getPublicUrl(path).data.publicUrl;

    let res = await dmDb.rpc("send_media_message", {
      recipient: activePerson.id,
      message_body: captionText || "",
      media_url: mediaUrl,
      media_type: mimeType,
    });
    if (res.error) {
      const ins = await dmDb.from("direct_messages").insert({
        sender_id: dmUser.sub,
        recipient_id: activePerson.id,
        body: captionText || "",
        media_url: mediaUrl,
        media_type: mimeType,
      });
      if (ins.error) throw ins.error;
    }
    dmSay("Sent ✓", "success");
    await loadThread();
    await getChats();
  } catch (err) {
    dmSay("Media failed: " + (err?.message || "Upload error"), "error");
  }
}

// Voice Note Recorder (🎤)
let vnRecorder = null;
let vnChunks = [];
let vnStream = null;
let vnTimer = null;
let vnSecs = 0;

dm$("#dmVoiceNoteBtn")?.addEventListener("click", async () => {
  const btn = dm$("#dmVoiceNoteBtn");
  if (!activePerson?.id) return dmSay("Select a chat first to send a voice note.", "error");

  if (vnRecorder && vnRecorder.state === "recording") {
    vnRecorder.stop();
    clearInterval(vnTimer);
    if (btn) { btn.textContent = "🎤"; btn.style.background = ""; btn.style.borderColor = ""; }
    return;
  }

  try {
    vnStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    vnChunks = [];
    vnSecs = 0;
    const mime = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/ogg";
    vnRecorder = new MediaRecorder(vnStream, { mimeType: mime });
    vnRecorder.ondataavailable = (e) => { if (e.data?.size > 0) vnChunks.push(e.data); };
    vnRecorder.onstop = async () => {
      vnStream?.getTracks().forEach((t) => t.stop());
      const blob = new Blob(vnChunks, { type: mime });
      const ext = mime.includes("ogg") ? "ogg" : "webm";
      await sendDmMediaFile(blob, `voice-${Date.now()}.${ext}`, mime, `🎤 Voice note (${vnSecs}s)`);
    };
    vnRecorder.start();
    if (btn) {
      btn.style.background = "#e11d48";
      btn.style.borderColor = "#e11d48";
      btn.textContent = "⏹ 0s";
    }
    vnTimer = setInterval(() => {
      vnSecs++;
      if (btn) btn.textContent = `⏹ ${vnSecs}s`;
      if (vnSecs >= 120) btn?.click();
    }, 1000);
  } catch (err) {
    dmSay("Mic permission needed for voice notes: " + (err?.message || ""), "error");
  }
});

// Photo / Video / Audio Attachment (📎)
dm$("#dmAttachBtn")?.addEventListener("click", () => {
  if (!activePerson?.id) return dmSay("Select a chat first.", "error");
  dm$("#dmAttachInput")?.click();
});
dm$("#dmAttachInput")?.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  await sendDmMediaFile(file, file.name, file.type || "application/octet-stream", file.type.startsWith("image/") ? "📷 Photo" : file.type.startsWith("video/") ? "🎬 Video" : "🎵 Audio");
  e.target.value = "";
});
document.querySelectorAll(".dm-emo-pick").forEach((btn) => {
  btn.style.cssText = "background:rgba(30,41,59,0.8);border:1px solid var(--line);border-radius:8px;padding:4px 8px;font-size:1.1rem;cursor:pointer;";
  btn.addEventListener("click", () => {
    const ta = dm$("#dmForm textarea");
    if (!ta) return;
    ta.value += btn.textContent;
    ta.focus();
  });
});

dm$("#dmSearch")?.addEventListener("input", (e) => {
  const q = e.target.value.toLowerCase();
  dm$("#chatList")
    ?.querySelectorAll(".chat-row")
    .forEach((row) => (row.hidden = !row.textContent.toLowerCase().includes(q)));
  dm$("#peoplePicker")
    ?.querySelectorAll(".chat-row")
    .forEach((row) => (row.hidden = !row.textContent.toLowerCase().includes(q)));
});

startDm().catch((e) => dmSay(e.message || "Could not open messages.", "error"));

// Group Voice & Video Calls (Multi-Participant WebRTC Mesh via Supabase Realtime)
let groupRoomChannel = null;
let groupLocalStream = null;
const groupPeers = new Map();

async function joinGroupCall(roomId, mode = "video") {
  if (!dmDb || !dmUser?.sub || !roomId) return;
  if (groupRoomChannel) {
    try { await dmDb.removeChannel(groupRoomChannel); } catch {}
    groupRoomChannel = null;
  }
  groupPeers.forEach((pc) => { try { pc.close(); } catch {} });
  groupPeers.clear();

  let iceServers = [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }];
  try {
    const r = await fetch("/api/turn");
    if (r.ok) {
      const d = await r.json();
      if (Array.isArray(d.iceServers) && d.iceServers.length) iceServers = d.iceServers;
    }
  } catch {}

  try {
    groupLocalStream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: mode !== "audio",
    });
  } catch (err) {
    dmSay("Could not access Mic/Camera for Group Call: " + (err.message || "Permission denied"), "error");
    return;
  }

  const overlay = document.createElement("div");
  overlay.id = "groupCallModal";
  overlay.style.cssText = "position:fixed;inset:0;z-index:10050;background:rgba(7,12,24,0.97);display:flex;flex-direction:column;padding:14px;color:#f8fafc;";
  overlay.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px;">
      <div>
        <span class="eyebrow" style="color:#86efac;">👥 ARRAI Group ${mode === "audio" ? "Voice" : "Video"} Call</span>
        <h3 style="margin:2px 0 0;font-size:1rem;">Room: <code>${dmEscape(roomId)}</code></h3>
      </div>
      <div style="display:flex;gap:8px;">
        <button type="button" id="grpCopyLinkBtn" class="button" style="padding:6px 10px;font-size:0.76rem;">🔗 Copy Invite</button>
        <button type="button" id="grpFullscreenBtn" class="button" style="padding:6px 10px;font-size:0.76rem;">⛶ Fullscreen</button>
      </div>
    </div>
    <div id="groupVideoGrid" style="flex:1;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;overflow:auto;align-content:center;"></div>
    <div style="display:flex;justify-content:center;gap:12px;padding:12px 0 4px;flex-wrap:wrap;">
      <button type="button" id="grpMuteBtn" class="button" style="padding:10px 16px;">🎙️ Mute</button>
      <button type="button" id="grpCamBtn" class="button" style="padding:10px 16px;">📷 Cam</button>
      <button type="button" id="grpLeaveBtn" class="button" style="padding:10px 18px;background:#e11d48;border-color:#e11d48;color:#fff;">📵 Leave Call</button>
    </div>
  `;
  document.body.append(overlay);

  const grid = overlay.querySelector("#groupVideoGrid");
  const addTile = (peerId, label, stream, muted = false) => {
    let tile = grid.querySelector(`[data-peer="${peerId}"]`);
    if (!tile) {
      tile = document.createElement("div");
      tile.dataset.peer = peerId;
      tile.style.cssText = "position:relative;border-radius:16px;overflow:hidden;background:#0f172a;border:1px solid rgba(56,189,248,0.35);min-height:180px;display:grid;place-items:center;";
      const vid = document.createElement("video");
      vid.autoplay = true;
      vid.playsInline = true;
      vid.muted = muted;
      vid.style.cssText = "width:100%;height:100%;object-fit:cover;max-height:46vh;";
      const tag = document.createElement("span");
      tag.style.cssText = "position:absolute;bottom:8px;left:10px;padding:3px 9px;border-radius:999px;background:rgba(15,23,42,0.8);font-size:0.74rem;color:#e2e8f0;";
      tag.textContent = label;
      tile.append(vid, tag);
      grid.append(tile);
    }
    const v = tile.querySelector("video");
    if (v && v.srcObject !== stream) v.srcObject = stream;
  };

  addTile("local", "You", groupLocalStream, true);

  const myId = dmUser.sub;
  const createPeer = (remoteId, label, isInitiator) => {
    if (groupPeers.has(remoteId)) return groupPeers.get(remoteId);
    const pc = new RTCPeerConnection({ iceServers });
    groupPeers.set(remoteId, pc);
    groupLocalStream.getTracks().forEach((t) => pc.addTrack(t, groupLocalStream));
    pc.ontrack = (ev) => {
      if (ev.streams?.[0]) addTile(remoteId, label || "Member", ev.streams[0], false);
    };
    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        groupRoomChannel?.send({ type: "broadcast", event: "signal", payload: { from: myId, to: remoteId, candidate: ev.candidate } });
      }
    };
    if (isInitiator) {
      pc.createOffer().then((offer) => pc.setLocalDescription(offer)).then(() => {
        groupRoomChannel?.send({ type: "broadcast", event: "signal", payload: { from: myId, to: remoteId, label: dmProfile?.display_name || "Member", sdp: pc.localDescription } });
      }).catch(() => {});
    }
    return pc;
  };

  groupRoomChannel = dmDb
    .channel(`arrai-group-call:${roomId}`)
    .on("broadcast", { event: "join" }, ({ payload }) => {
      if (!payload?.from || payload.from === myId) return;
      createPeer(payload.from, payload.label, myId < payload.from);
      groupRoomChannel?.send({ type: "broadcast", event: "here", payload: { from: myId, to: payload.from, label: dmProfile?.display_name || "Member" } });
    })
    .on("broadcast", { event: "here" }, ({ payload }) => {
      if (!payload?.from || payload.to !== myId) return;
      createPeer(payload.from, payload.label, myId < payload.from);
    })
    .on("broadcast", { event: "signal" }, async ({ payload }) => {
      if (!payload || payload.to !== myId || !payload.from) return;
      const pc = createPeer(payload.from, payload.label, false);
      try {
        if (payload.sdp) {
          await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
          if (payload.sdp.type === "offer") {
            const ans = await pc.createAnswer();
            await pc.setLocalDescription(ans);
            groupRoomChannel?.send({ type: "broadcast", event: "signal", payload: { from: myId, to: payload.from, sdp: pc.localDescription } });
          }
        } else if (payload.candidate) {
          await pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
        }
      } catch {}
    })
    .on("broadcast", { event: "leave" }, ({ payload }) => {
      if (!payload?.from) return;
      const pc = groupPeers.get(payload.from);
      if (pc) { try { pc.close(); } catch {} groupPeers.delete(payload.from); }
      grid.querySelector(`[data-peer="${payload.from}"]`)?.remove();
    })
    .subscribe((status) => {
      if (status === "SUBSCRIBED") {
        groupRoomChannel.send({ type: "broadcast", event: "join", payload: { from: myId, label: dmProfile?.display_name || "Member" } });
      }
    });

  overlay.querySelector("#grpMuteBtn")?.addEventListener("click", (e) => {
    const track = groupLocalStream?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    e.currentTarget.textContent = track.enabled ? "🎙️ Mute" : "🔇 Unmute";
  });
  overlay.querySelector("#grpCamBtn")?.addEventListener("click", (e) => {
    const track = groupLocalStream?.getVideoTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    e.currentTarget.textContent = track.enabled ? "📷 Cam" : "🚫 Cam Off";
  });
  overlay.querySelector("#grpFullscreenBtn")?.addEventListener("click", () => {
    if (!document.fullscreenElement) overlay.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  });
  overlay.querySelector("#grpCopyLinkBtn")?.addEventListener("click", () => {
    const link = `${location.origin}/dm?group=${encodeURIComponent(roomId)}&mode=${mode}`;
    navigator.clipboard?.writeText(link).then(() => window.cuteNotice?.("Group Call invite link copied! 🔗"));
  });
  overlay.querySelector("#grpLeaveBtn")?.addEventListener("click", async () => {
    try { groupRoomChannel?.send({ type: "broadcast", event: "leave", payload: { from: myId } }); } catch {}
    try { await dmDb.removeChannel(groupRoomChannel); } catch {}
    groupRoomChannel = null;
    groupPeers.forEach((pc) => { try { pc.close(); } catch {} });
    groupPeers.clear();
    groupLocalStream?.getTracks().forEach((t) => t.stop());
    groupLocalStream = null;
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    overlay.remove();
  });
}

dm$("#groupCallBtn")?.addEventListener("click", async () => {
  if (!dmDb || !dmUser?.sub) return;
  const { data: members } = await dmDb
    .from("profiles")
    .select("id,username,display_name")
    .neq("id", dmUser.sub)
    .order("display_name")
    .limit(30);

  const modal = document.createElement("div");
  modal.className = "reader-modal-backdrop";
  modal.style.display = "grid";
  modal.innerHTML = `<div class="reader-modal-card" style="max-width:420px;width:92vw;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <div><p class="eyebrow">Multi-Member Room</p><h3 style="margin:0;">Start Group Call</h3></div>
      <button type="button" class="text-button" id="closeGrpSetup">✕</button>
    </div>
    <label style="display:block;margin-bottom:10px;">Call Mode
      <select id="grpSetupMode" style="width:100%;margin-top:4px;">
        <option value="video">📹 Group Video Call</option>
        <option value="audio">📞 Group Voice Call</option>
      </select>
    </label>
    <p class="eyebrow" style="margin-bottom:6px;">Invite Members (via DM)</p>
    <div id="grpMemberList" style="max-height:200px;overflow-y:auto;display:grid;gap:6px;margin-bottom:12px;">
      ${(members || []).map((m) => `<label style="display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:8px;background:rgba(15,23,42,0.6);cursor:pointer;">
        <input type="checkbox" value="${dmEscape(m.id)}" />
        <span>${dmEscape(m.display_name || m.username)} <small style="color:var(--sky);">@${dmEscape(m.username)}</small></span>
      </label>`).join("") || '<p style="color:var(--muted);font-size:0.8rem;">No members found.</p>'}
    </div>
    <button type="button" id="grpStartNowBtn" class="button primary" style="width:100%;justify-content:center;">Start Group Call &amp; Send Invites ↗</button>
  </div>`;
  document.body.append(modal);
  modal.querySelector("#closeGrpSetup")?.addEventListener("click", () => modal.remove());
  modal.addEventListener("click", (e) => { if (e.target === modal) modal.remove(); });
  modal.querySelector("#grpStartNowBtn")?.addEventListener("click", async () => {
    const mode = modal.querySelector("#grpSetupMode")?.value || "video";
    const roomId = `grp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const invitedIds = [...modal.querySelectorAll("#grpMemberList input:checked")].map((el) => el.value);
    if (invitedIds.length) {
      await Promise.all(invitedIds.map((rid) =>
        dmDb.from("direct_messages").insert({
          sender_id: dmUser.sub,
          recipient_id: rid,
          body: `[GROUP_CALL_INVITE|${roomId}|${mode}] Tap below to join our group call!`,
        })
      ));
    }
    modal.remove();
    joinGroupCall(roomId, mode);
  });
});

// Auto-join group call if ?group=roomId is in URL
const urlGroupRoom = new URLSearchParams(location.search).get("group");
if (urlGroupRoom) {
  const urlGroupMode = new URLSearchParams(location.search).get("mode") || "video";
  setTimeout(() => { if (dmUser?.sub) joinGroupCall(urlGroupRoom, urlGroupMode); }, 1200);
}

// In-Thread Message Search
dm$("#dmThreadSearchBtn")?.addEventListener("click", () => {
  const bar = dm$("#dmThreadSearchBar");
  if (!bar) return;
  bar.hidden = !bar.hidden;
  if (!bar.hidden) dm$("#dmThreadSearchInput")?.focus();
  else {
    if (dm$("#dmThreadSearchInput")) dm$("#dmThreadSearchInput").value = "";
    dm$("#dmMessages")?.querySelectorAll(".dm-bubble").forEach((b) => (b.style.display = ""));
  }
});
dm$("#dmThreadSearchClose")?.addEventListener("click", () => {
  if (dm$("#dmThreadSearchBar")) dm$("#dmThreadSearchBar").hidden = true;
  if (dm$("#dmThreadSearchInput")) dm$("#dmThreadSearchInput").value = "";
  dm$("#dmMessages")?.querySelectorAll(".dm-bubble").forEach((b) => (b.style.display = ""));
});
dm$("#dmThreadSearchInput")?.addEventListener("input", (e) => {
  const q = e.target.value.trim().toLowerCase();
  dm$("#dmMessages")?.querySelectorAll(".dm-bubble").forEach((b) => {
    b.style.display = !q || b.textContent.toLowerCase().includes(q) ? "" : "none";
  });
});

// Group Chat (GC) Room Engine (Realtime Broadcast + Local History + Invites)
function openGroupChatRoom(gcId, gcName = "ARRAI Group Chat") {
  if (!dmDb || !dmUser?.sub) return;
  document.querySelector("#arraiGcOverlay")?.remove();
  const GC_KEY = `arrai_gc_msgs_${gcId}`;
  let gcMsgs = (() => { try { return JSON.parse(localStorage.getItem(GC_KEY) || "[]").slice(-50); } catch { return []; } })();

  const overlay = document.createElement("div");
  overlay.id = "arraiGcOverlay";
  overlay.className = "reader-modal-backdrop";
  overlay.style.display = "grid";
  overlay.innerHTML = `<div class="reader-modal-card" style="max-width:520px;width:94vw;height:min(82vh,640px);display:flex;flex-direction:column;padding:16px;">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding-bottom:10px;border-bottom:1px solid var(--line);">
      <div>
        <p class="eyebrow" style="margin:0;">💬 Live Group Chat <span id="gcOnlineBadge" style="color:#86efac;margin-left:6px;">● 1 online</span></p>
        <h3 style="margin:0;">${dmEscape(gcName)}</h3>
      </div>
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
        <button type="button" id="gcPinBtn" class="button" style="padding:5px 9px;font-size:0.74rem;" title="Pin Topic">📌 Pin</button>
        <button type="button" id="gcCopyInviteBtn" class="button" style="padding:5px 9px;font-size:0.74rem;">🔗 Invite</button>
        <button type="button" id="gcVoiceCallBtn" class="button" style="padding:5px 9px;font-size:0.74rem;">📞 Call</button>
        <button type="button" id="gcMuteToneBtn" class="button" style="padding:5px 9px;font-size:0.74rem;" title="Toggle GC sound">🔔</button>
        <button type="button" id="gcClearBtn" class="button" style="padding:5px 9px;font-size:0.74rem;" title="Clear local GC messages">🧹</button>
        <button type="button" id="gcCloseBtn" class="text-button" style="padding:4px 8px;">✕</button>
      </div>
    </div>
    <div id="gcPinBar" hidden style="padding:6px 10px;margin-top:8px;border-radius:10px;background:rgba(56,189,248,0.14);border:1px solid rgba(56,189,248,0.35);font-size:0.78rem;color:#e0f2fe;"></div>
    <div id="gcMessagesBox" style="flex:1;overflow-y:auto;display:grid;align-content:start;gap:8px;padding:12px 4px;"></div>
    <small id="gcTypingLine" style="min-height:16px;color:#86efac;font-size:0.72rem;padding:0 4px;"></small>
    <div id="gcQuickEmojis" style="display:flex;gap:6px;flex-wrap:wrap;padding:4px 0 6px;">
      <button type="button" class="wallet-chip gc-emo-chip" data-emo="🔥" style="padding:3px 9px;font-size:0.78rem;">🔥</button>
      <button type="button" class="wallet-chip gc-emo-chip" data-emo="❤️" style="padding:3px 9px;font-size:0.78rem;">❤️</button>
      <button type="button" class="wallet-chip gc-emo-chip" data-emo="😂" style="padding:3px 9px;font-size:0.78rem;">😂</button>
      <button type="button" class="wallet-chip gc-emo-chip" data-emo="👏" style="padding:3px 9px;font-size:0.78rem;">👏</button>
      <button type="button" class="wallet-chip gc-emo-chip" data-emo="🎉" style="padding:3px 9px;font-size:0.78rem;">🎉</button>
    </div>
    <form id="gcComposeForm" style="display:flex;gap:8px;padding-top:6px;border-top:1px solid var(--line);">
      <input id="gcMsgInput" type="text" maxlength="800" required placeholder="Message ${dmEscape(gcName)}… (try /coin, /dice, /roast)" style="flex:1;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:#091120;color:#fff;" />
      <button type="submit" class="button primary" style="padding:8px 14px;">Send ↗</button>
    </form>
  </div>`;
  document.body.append(overlay);

  const GC_PIN_KEY = `arrai_gc_pin_${gcId}`;
  const pinBar = overlay.querySelector("#gcPinBar");
  const renderPin = (txt) => {
    if (!pinBar) return;
    if (!txt) { pinBar.hidden = true; return; }
    pinBar.hidden = false;
    pinBar.textContent = `📌 Pinned: ${txt}`;
  };
  try { renderPin(localStorage.getItem(GC_PIN_KEY) || ""); } catch {}

  const box = overlay.querySelector("#gcMessagesBox");
  const renderGc = () => {
    if (!box) return;
    box.innerHTML = gcMsgs.length
      ? gcMsgs
          .map((m) => {
            const mine = m.uid === dmUser.sub;
            return `<article class="dm-bubble ${mine ? "mine" : "theirs"}" style="max-width:85%;">
              ${!mine ? `<small style="display:block;color:var(--sky);font-weight:700;margin-bottom:2px;">${dmEscape(m.name)}</small>` : ""}
              <p>${dmLinkify(m.text)}</p>
              <time>${new Date(m.ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>
            </article>`;
          })
          .join("")
      : `<p class="dm-first-note">No messages yet — say hi to the group! ✨</p>`;
    box.scrollTop = box.scrollHeight;
  };
  renderGc();

  let gcTypingTimer = null, gcMuted = false;
  const gcCh = dmDb
    .channel(`dm-gc:${gcId}`)
    .on("broadcast", { event: "msg" }, ({ payload }) => {
      if (!payload?.text || payload.uid === dmUser.sub) return;
      gcMsgs = [...gcMsgs.slice(-49), payload];
      localStorage.setItem(GC_KEY, JSON.stringify(gcMsgs));
      renderGc();
      if (!gcMuted) window.arraiPlayTone?.("message");
    })
    .on("broadcast", { event: "pin" }, ({ payload }) => {
      localStorage.setItem(GC_PIN_KEY, payload?.text || "");
      renderPin(payload?.text || "");
    })
    .on("broadcast", { event: "typing" }, ({ payload }) => {
      if (!payload?.name || payload.uid === dmUser.sub) return;
      const line = overlay.querySelector("#gcTypingLine");
      if (line) line.textContent = `${payload.name} is typing…`;
      clearTimeout(gcTypingTimer);
      gcTypingTimer = setTimeout(() => { if (line) line.textContent = ""; }, 2000);
    })
    .on("presence", { event: "sync" }, () => {
      const state = gcCh.presenceState();
      const cnt = Math.max(1, Object.keys(state || {}).length);
      const badgeEl = overlay.querySelector("#gcOnlineBadge");
      if (badgeEl) badgeEl.textContent = `● ${cnt} online`;
    })
    .subscribe((status) => {
      if (status === "SUBSCRIBED") {
        gcCh.track({ uid: dmUser.sub, name: dmProfile?.display_name || "Member" }).catch(() => {});
      }
    });

  let lastGcTyped = 0;
  overlay.querySelector("#gcMsgInput")?.addEventListener("input", () => {
    const now = Date.now();
    if (now - lastGcTyped > 1200) {
      lastGcTyped = now;
      gcCh.send({ type: "broadcast", event: "typing", payload: { uid: dmUser.sub, name: dmProfile?.display_name || "Member" } }).catch(() => {});
    }
  });

  overlay.querySelector("#gcPinBtn")?.addEventListener("click", () => {
    const txt = window.prompt("Enter pinned topic for this Group Chat (leave empty to clear):", localStorage.getItem(GC_PIN_KEY) || "");
    if (txt === null) return;
    const clean = txt.trim().slice(0, 140);
    localStorage.setItem(GC_PIN_KEY, clean);
    renderPin(clean);
    gcCh.send({ type: "broadcast", event: "pin", payload: { text: clean } }).catch(() => {});
  });

  overlay.querySelector("#gcComposeForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const inp = overlay.querySelector("#gcMsgInput");
    let text = (inp?.value || "").trim();
    if (!text) return;
    if (text === "/coin") text = `🪙 Coin Toss: ${Math.random() < 0.5 ? "👑 Heads" : "⚡ Tails"}!`;
    else if (text === "/dice") text = `🎲 Rolled a ${1 + Math.floor(Math.random() * 6)}!`;
    else if (text === "/roast") {
      const r = ["Bhai tera Wi-Fi itna slow hai ki 'typing...' bhi thak gaya 💀", "100% bakchodi, 0% stress ⚡", "Code chal raha hai toh haath mat laga 😂"];
      text = r[Math.floor(Math.random() * r.length)];
    } else if (text === "/love") {
      const l = ["Tumhare bina notifications bhi adhure lagte hain ❤️✨", "Dark mode mein bhi tumhari smile sabse bright hai 💘", "Ek cup chai aur tumhari baatein — bas itna kaafi hai ☕❤️"];
      text = l[Math.floor(Math.random() * l.length)];
    } else if (text === "/chai") {
      const c = ["☕ Garma-garam adrak chai + doston ki bakchodi = best night!", "☕ Tapri ki cutting chai ka alag hi swaad hota hai 🔥", "☕ Ek cup chai aur? Raat abhi baaki hai ✨"];
      text = c[Math.floor(Math.random() * c.length)];
    }
    const msg = { uid: dmUser.sub, name: dmProfile?.display_name || dmUser.name || "Member", text, ts: Date.now() };
    gcMsgs = [...gcMsgs.slice(-49), msg];
    localStorage.setItem(GC_KEY, JSON.stringify(gcMsgs));
    renderGc();
    gcCh.send({ type: "broadcast", event: "msg", payload: msg }).catch(() => {});
    if (inp) inp.value = "";
  });

  overlay.querySelector("#gcCopyInviteBtn")?.addEventListener("click", () => {
    const link = `${location.origin}/dm?gc=${encodeURIComponent(gcId)}&name=${encodeURIComponent(gcName)}`;
    navigator.clipboard?.writeText(link).then(() => window.cuteNotice?.("Group Chat invite link copied! 🔗", "success"));
  });
  overlay.querySelector("#gcVoiceCallBtn")?.addEventListener("click", () => {
    joinGroupCall(`gc-call-${gcId}`, "video");
  });
  overlay.querySelector("#gcMuteToneBtn")?.addEventListener("click", (e) => {
    gcMuted = !gcMuted;
    e.currentTarget.textContent = gcMuted ? "🔕" : "🔔";
    window.cuteNotice?.(gcMuted ? "Group Chat sound muted" : "Group Chat sound enabled");
  });
  overlay.querySelector("#gcQuickEmojis")?.addEventListener("click", (e) => {
    const btn = e.target.closest(".gc-emo-chip");
    if (!btn) return;
    const inp = overlay.querySelector("#gcMsgInput");
    if (inp) {
      inp.value = btn.dataset.emo || "🔥";
      overlay.querySelector("#gcComposeForm")?.dispatchEvent(new Event("submit", { cancelable: true }));
    }
  });
  overlay.querySelector("#gcClearBtn")?.addEventListener("click", () => {
    gcMsgs = [];
    localStorage.removeItem(GC_KEY);
    renderGc();
    window.cuteNotice?.("Cleared local Group Chat view");
  });
  const closeGc = async () => {
    try { await dmDb.removeChannel(gcCh); } catch {}
    overlay.remove();
  };
  overlay.querySelector("#gcCloseBtn")?.addEventListener("click", closeGc);
}

dm$("#dmMessages")?.addEventListener("click", (e) => {
  const btn = e.target.closest(".dm-join-gc-btn");
  if (!btn) return;
  openGroupChatRoom(btn.dataset.gcRoom, btn.dataset.gcName || "ARRAI Group Chat");
});

dm$("#dmGroupChatBtn")?.addEventListener("click", async () => {
  if (!dmDb || !dmUser?.sub) return;
  const { data: members } = await dmDb
    .from("profiles")
    .select("id,username,display_name")
    .neq("id", dmUser.sub)
    .order("display_name")
    .limit(30);

  const modal = document.createElement("div");
  modal.className = "reader-modal-backdrop";
  modal.style.display = "grid";
  modal.innerHTML = `<div class="reader-modal-card" style="max-width:420px;width:92vw;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <div><p class="eyebrow">Multi-Member GC</p><h3 style="margin:0;">Create Group Chat</h3></div>
      <button type="button" class="text-button" id="closeGcSetup">✕</button>
    </div>
    <label style="display:block;margin-bottom:10px;">Group Name *
      <input id="gcSetupName" type="text" maxlength="40" value="ARRAI Squad 🔥" style="width:100%;margin-top:4px;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:#091120;color:#fff;" />
    </label>
    <p class="eyebrow" style="margin-bottom:6px;">Invite Members (sends GC link in DM)</p>
    <div id="gcMemberList" style="max-height:190px;overflow-y:auto;display:grid;gap:6px;margin-bottom:12px;">
      ${(members || []).map((m) => `<label style="display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:8px;background:rgba(15,23,42,0.6);cursor:pointer;">
        <input type="checkbox" value="${dmEscape(m.id)}" />
        <span>${dmEscape(m.display_name || m.username)} <small style="color:var(--sky);">@${dmEscape(m.username)}</small></span>
      </label>`).join("") || '<p style="color:var(--muted);font-size:0.8rem;">No members found.</p>'}
    </div>
    <button type="button" id="gcCreateNowBtn" class="button primary" style="width:100%;justify-content:center;">Create &amp; Open Group Chat 💬</button>
  </div>`;
  document.body.append(modal);
  modal.querySelector("#closeGcSetup")?.addEventListener("click", () => modal.remove());
  modal.addEventListener("click", (e) => { if (e.target === modal) modal.remove(); });
  modal.querySelector("#gcCreateNowBtn")?.addEventListener("click", async () => {
    const gcName = (modal.querySelector("#gcSetupName")?.value || "").trim() || "ARRAI Squad";
    const gcId = `gc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const invitedIds = [...modal.querySelectorAll("#gcMemberList input:checked")].map((el) => el.value);
    if (invitedIds.length) {
      await Promise.all(invitedIds.map((rid) =>
        dmDb.from("direct_messages").insert({
          sender_id: dmUser.sub,
          recipient_id: rid,
          body: `[GROUP_CHAT_INVITE|${gcId}|${gcName}] Join our group chat!`,
        })
      ));
    }
    modal.remove();
    openGroupChatRoom(gcId, gcName);
  });
});

const urlGcRoom = new URLSearchParams(location.search).get("gc");
if (urlGcRoom) {
  const urlGcName = new URLSearchParams(location.search).get("name") || "ARRAI Group Chat";
  setTimeout(() => { if (dmUser?.sub) openGroupChatRoom(urlGcRoom, urlGcName); }, 1200);
}
