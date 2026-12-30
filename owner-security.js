// Owner Studio — Cybersecurity Command Center, Glitch Scanner & Financial Payouts Desk
(() => {
  const runHealthCheck = async () => {
    const grid = document.querySelector("#cyberHealthGrid");
    if (!grid) return;
    grid.innerHTML = '<p style="color:var(--sky);">Running live diagnostics across endpoints…</p>';
    const checks = [
      { name: "Razorpay Gateway (/api/razorpay)", url: "/api/razorpay" },
      { name: "WebRTC TURN/ICE (/api/turn)", url: "/api/turn" },
      { name: "Service Worker & Manifest", url: "/manifest.webmanifest" },
      { name: "ARRAI Power Suite", url: "/arrai-suite.js" },
    ];
    const rows = [];
    for (const c of checks) {
      const t0 = performance.now();
      try {
        const res = await fetch(c.url, { cache: "no-store" });
        rows.push({ name: c.name, ok: res.ok, code: res.status, ms: Math.round(performance.now() - t0) });
      } catch {
        rows.push({ name: c.name, ok: false, code: "ERR", ms: Math.round(performance.now() - t0) });
      }
    }
    // Supabase check
    const tSb = performance.now();
    let sbOk = false;
    try {
      const { error } = await window.arraiSupabase.from("profiles").select("id").limit(1);
      sbOk = !error;
    } catch {}
    rows.push({ name: "Supabase Profiles DB", ok: sbOk, code: sbOk ? "200" : "ERR", ms: Math.round(performance.now() - tSb) });

    grid.innerHTML = rows.map((r) => `
      <div class="owner-metric-card" style="text-align:left;border-color:${r.ok ? "rgba(16,185,129,0.45)" : "rgba(244,63,94,0.55)"};">
        <strong style="font-size:0.9rem;color:${r.ok ? "#86efac" : "#fda4af"};">${r.ok ? "✓ ONLINE" : "✕ ISSUE"} (${r.code})</strong>
        <small style="display:block;margin-top:4px;">${r.name}</small>
        <small style="color:var(--sky);">${r.ms} ms</small>
      </div>
    `).join("");
  };

  const scanGlitchesAndSecurity = async () => {
    const out = document.querySelector("#cyberScanOutput");
    if (!out || !window.arraiSupabase) return;
    out.textContent = "Scanning profiles, gallery pins, and security posture…";
    try {
      const [{ count: userCount }, { data: recentPins }, { data: recentPosts }] = await Promise.all([
        window.arraiSupabase.from("profiles").select("*", { count: "exact", head: true }),
        window.arraiSupabase.from("music_tracks").select("id,title,media_url,description").ilike("description", "%[arrai-pin:%").order("created_at", { ascending: false }).limit(20),
        window.arraiSupabase.from("community_posts").select("id,body,image_url").order("created_at", { ascending: false }).limit(20),
      ]);
      const brokenPins = (recentPins || []).filter((p) => !p.media_url || String(p.media_url).startsWith("blob:"));
      const adultPins = (recentPins || []).filter((p) => /mature:18\+/i.test(p.description || ""));
      const httpsOk = location.protocol === "https:" || location.hostname === "localhost";
      out.innerHTML = `
        <div style="display:grid;gap:6px;font-size:0.84rem;">
          <div>• <strong>HTTPS Transport:</strong> ${httpsOk ? '<span style="color:#86efac;">Secure (TLS Active)</span>' : '<span style="color:#fda4af;">Not HTTPS</span>'}</div>
          <div>• <strong>Registered Members:</strong> ${userCount ?? "—"}</div>
          <div>• <strong>Recent Gallery Pins Scanned:</strong> ${(recentPins || []).length} (${adultPins.length} age-gated 18+, ${brokenPins.length} temporary/blob URLs)</div>
          <div>• <strong>Recent Community Posts Scanned:</strong> ${(recentPosts || []).length}</div>
          <div>• <strong>Service Worker:</strong> ${navigator.serviceWorker?.controller ? '<span style="color:#86efac;">Active</span>' : "Not controlling"}</div>
        </div>
      `;
    } catch (err) {
      out.textContent = "Scan error: " + (err?.message || "Failed");
    }
  };

  const loadFinanceDesk = async () => {
    const wdList = document.querySelector("#ownerWithdrawQueue");
    const finList = document.querySelector("#ownerFinanceLog");
    if (!wdList || !finList || !window.arraiSupabase) return;
    wdList.innerHTML = '<p style="color:var(--sky);">Loading withdrawal requests…</p>';
    finList.innerHTML = '<p style="color:var(--sky);">Loading financial activity…</p>';
    try {
      const auth = await window.arraiAuth;
      if (!auth?.isAuthenticated) return;
      const { data: dms } = await window.arraiSupabase
        .from("direct_messages")
        .select("id,sender_id,body,created_at")
        .eq("recipient_id", auth.user.id)
        .or("body.ilike.%WITHDRAWAL REQUEST%,body.ilike.%ARRAI FINANCIAL SYSTEM%,body.ilike.%WALLET %")
        .order("created_at", { ascending: false })
        .limit(40);

      const rows = dms || [];
      const withdrawals = rows.filter((r) => /WITHDRAWAL REQUEST/i.test(r.body || ""));
      wdList.innerHTML = withdrawals.length
        ? withdrawals.map((w) => `
          <article class="social-card" style="padding:12px;border-color:rgba(245,158,11,0.4);">
            <p style="white-space:pre-line;font-size:0.82rem;margin:0 0 8px;">${w.body.replace(/</g, "&lt;")}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;">
              <small style="color:var(--muted);">${new Date(w.created_at).toLocaleString("en-IN")}</small>
              <div style="display:flex;gap:6px;">
                <button type="button" class="button primary owner-wd-paid" data-uid="${w.sender_id}" style="padding:4px 10px;font-size:0.74rem;">✓ Mark Paid</button>
                <a href="/dm?with=${encodeURIComponent(w.sender_id)}" class="button" style="padding:4px 10px;font-size:0.74rem;">💬 DM User</a>
              </div>
            </div>
          </article>
        `).join("")
        : '<p style="color:var(--muted);font-size:0.84rem;">No pending withdrawal requests in inbox.</p>';

      wdList.querySelectorAll(".owner-wd-paid").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const uid = btn.dataset.uid;
          if (!uid) return;
          btn.disabled = true;
          await window.arraiSupabase.from("direct_messages").insert({
            sender_id: auth.user.id,
            recipient_id: uid,
            body: "[ARRAI FINANCIAL SYSTEM · PAYOUT SETTLED]\nYour withdrawal request has been processed and settled by ARRAI Admin. ✓",
          });
          btn.textContent = "Settled ✓";
          window.cuteNotice?.("User notified that payout is settled ✓");
        });
      });

      finList.innerHTML = rows.length
        ? rows.map((r) => `
          <div style="padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:rgba(15,23,42,0.6);font-size:0.8rem;">
            <p style="white-space:pre-line;margin:0 0 4px;">${r.body.replace(/</g, "&lt;")}</p>
            <small style="color:var(--sky);">${new Date(r.created_at).toLocaleString("en-IN")}</small>
          </div>
        `).join("")
        : '<p style="color:var(--muted);font-size:0.84rem;">No financial alerts recorded yet.</p>';
    } catch (err) {
      wdList.textContent = "Error loading finance desk: " + (err?.message || "");
    }
  };

  // Wire buttons & Wallet Lookup
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelector("#runCyberHealthBtn")?.addEventListener("click", runHealthCheck);
    document.querySelector("#runCyberScanBtn")?.addEventListener("click", scanGlitchesAndSecurity);
    document.querySelector("#refreshFinanceDeskBtn")?.addEventListener("click", loadFinanceDesk);

    document.querySelector("#ownerWalletLookupForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const q = document.querySelector("#ownerWalletLookupInput")?.value.trim().replace(/^@/, "").replace(/@arrai$/i, "").toLowerCase();
      const out = document.querySelector("#ownerWalletLookupOut");
      if (!q || !out || !window.arraiSupabase) return;
      out.textContent = "Searching…";
      const { data } = await window.arraiSupabase
        .from("profiles")
        .select("id,username,display_name,phone_number,blue_tick,social_links")
        .or(`username.ilike.%${q}%,display_name.ilike.%${q}%`)
        .limit(5);
      if (!data?.length) { out.textContent = "No member found."; return; }
      out.innerHTML = data.map((u) => {
        const w = u.social_links?.wallet || {};
        const bal = `₹${((Number(w.balanceMinor) || 0) / 100).toFixed(2)}`;
        return `<div style="padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:rgba(15,23,42,0.7);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:6px;">
          <div><strong>${u.display_name || u.username}</strong> (@${u.username})<br/><small style="color:var(--sky);">${w.address || `${u.username}@arrai`} · UPI: ${u.social_links?.upi_id || "None"} · Phone: ${u.phone_number || "—"}</small></div>
          <strong style="color:#86efac;">${bal}</strong>
        </div>`;
      }).join("");
    });

    document.querySelector('[data-owner-tab="cyber"]')?.addEventListener("click", () => {
      runHealthCheck();
      scanGlitchesAndSecurity();
    });
    document.querySelector('[data-owner-tab="finance"]')?.addEventListener("click", () => {
      loadFinanceDesk();
    });

    document.querySelector("#ownerFinNoticeForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const uname = document.querySelector("#ownerFinUser")?.value.trim().replace(/^@/, "").toLowerCase();
      const amt = document.querySelector("#ownerFinAmt")?.value.trim();
      const note = document.querySelector("#ownerFinNote")?.value.trim();
      const auth = await window.arraiAuth;
      if (!uname || !amt || !auth?.isAuthenticated || !window.arraiSupabase) return;
      const { data: rec } = await window.arraiSupabase.from("profiles").select("id").eq("username", uname).maybeSingle();
      if (!rec?.id) return window.cuteNotice?.(`@${uname} not found`, "error");
      await window.arraiSupabase.from("direct_messages").insert({
        sender_id: auth.user.id,
        recipient_id: rec.id,
        body: `[ARRAI FINANCIAL SYSTEM · OFFICIAL NOTICE]\nAmount: ₹${amt}\nNote: ${note}`,
      });
      e.currentTarget.reset();
      window.cuteNotice?.(`Financial notice sent to @${uname} ✓`);
    });

    // Live Presence & Activity Radar
    let radarStarted = false;
    const radarEvents = [];
    const startLiveRadar = () => {
      if (radarStarted || !window.arraiSupabase) return;
      radarStarted = true;
      const onlineCountEl = document.querySelector("#radarOnlineCount");
      const onlineListEl = document.querySelector("#radarOnlineList");
      const feedEl = document.querySelector("#radarActivityFeed");

      const pushFeed = (badge, text, color = "#e2e8f0") => {
        const ts = new Date().toLocaleTimeString("en-IN");
        radarEvents.unshift({ time: ts, badge, text });
        if (radarEvents.length > 100) radarEvents.pop();
        if (!feedEl) return;
        const row = document.createElement("div");
        row.style.cssText = `padding:7px 10px;border-radius:8px;border:1px solid var(--line);background:rgba(15,23,42,0.65);font-size:0.8rem;color:${color};display:flex;justify-content:space-between;gap:8px;`;
        row.innerHTML = `<span><strong>${badge}</strong> ${text.replace(/</g, "&lt;")}</span><small style="color:var(--muted);flex-shrink:0;">${ts}</small>`;
        feedEl.prepend(row);
        if (feedEl.children.length > 60) feedEl.lastElementChild?.remove();
      };

      const ch = window.arraiSupabase.channel("arrai-live-presence");
      const renderPresence = () => {
        const state = ch.presenceState();
        const entries = Object.values(state).flat();
        if (onlineCountEl) onlineCountEl.textContent = String(entries.length);
        if (onlineListEl) {
          onlineListEl.innerHTML = entries.length
            ? entries.map((u) => `
              <div style="padding:10px 12px;border-radius:12px;border:1px solid rgba(16,185,129,0.4);background:rgba(15,23,42,0.75);">
                <strong style="color:#86efac;">● ${(u.name || "Guest").replace(/</g, "&lt;")}</strong> <small style="color:var(--sky);">@${(u.username || "guest").replace(/</g, "&lt;")}</small>
                <div style="font-size:0.76rem;color:#cbd5e1;margin-top:4px;">Page: <code>${(u.page || "/").replace(/</g, "&lt;")}</code> · ${u.nativeApp ? "📱 Native App" : (u.device || "Web")}</div>
              </div>
            `).join("")
            : '<p style="color:var(--muted);font-size:0.84rem;">No active visitors detected yet.</p>';
        }
      };

      ch.on("presence", { event: "sync" }, renderPresence)
        .on("presence", { event: "join" }, ({ newPresences }) => {
          (newPresences || []).forEach((u) => pushFeed("🟢 Arrived", `${u.name || "Guest"} (@${u.username || "guest"}) on ${u.page || "/"} (${u.nativeApp ? "App" : u.device})`, "#86efac"));
          renderPresence();
        })
        .on("presence", { event: "leave" }, ({ leftPresences }) => {
          (leftPresences || []).forEach((u) => pushFeed("🔴 Left", `${u.name || "Guest"} (@${u.username || "guest"}) from ${u.page || "/"}`, "#fda4af"));
          renderPresence();
        })
        .on("broadcast", { event: "activity" }, ({ payload }) => {
          if (!payload) return;
          const isErr = String(payload.action || "").startsWith("JS Error");
          pushFeed(isErr ? "⚠️ Error" : "⚡ Activity", `${payload.name || "Guest"} (@${payload.username || "guest"}) · ${payload.action} on ${payload.page || "/"}`, isErr ? "#fda4af" : "#7dd3fc");
        })
        .subscribe();
    };

    document.querySelector('[data-owner-tab="radar"]')?.addEventListener("click", startLiveRadar);
    document.querySelector("#exportRadarLogBtn")?.addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(radarEvents, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `arrai-live-radar-${Date.now()}.json`;
      a.click();
    });

    // Global Site Announcement Banner
    const saveAnnouncement = async (text) => {
      const auth = await window.arraiAuth;
      if (!auth?.isAuthenticated || !window.arraiSupabase) return;
      const { data: prof } = await window.arraiSupabase.from("profiles").select("social_links").eq("id", auth.user.id).maybeSingle();
      const sl = { ...(prof?.social_links || {}), site_announcement: text || "" };
      await window.arraiSupabase.from("profiles").update({ social_links: sl }).eq("id", auth.user.id);
      window.cuteNotice?.(text ? "Global announcement published 📢" : "Announcement cleared ✓");
    };
    document.querySelector("#ownerBroadcastForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const txt = document.querySelector("#ownerBroadcastInput")?.value.trim() || "";
      if (txt) saveAnnouncement(txt);
    });
    document.querySelector("#ownerClearBroadcastBtn")?.addEventListener("click", () => {
      const inp = document.querySelector("#ownerBroadcastInput");
      if (inp) inp.value = "";
      saveAnnouncement("");
    });

    // Quick Verification & Moderation
    document.querySelectorAll("[data-mod-act]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const uname = document.querySelector("#ownerModUsername")?.value.trim().replace(/^@/, "").toLowerCase();
        const st = document.querySelector("#ownerModStatus");
        if (!uname || !window.arraiSupabase) return;
        const { data: u } = await window.arraiSupabase.from("profiles").select("id,blue_tick,is_vip,account_status").eq("username", uname).maybeSingle();
        if (!u) { if (st) st.textContent = `@${uname} not found.`; return; }
        const act = btn.dataset.modAct;
        const patch = act === "blue" ? { blue_tick: !u.blue_tick }
          : act === "vip" ? { is_vip: !u.is_vip }
          : { account_status: u.account_status === "suspended" ? "active" : "suspended" };
        await window.arraiSupabase.from("profiles").update(patch).eq("id", u.id);
        if (st) st.textContent = `Updated @${uname}: ${JSON.stringify(patch)} ✓`;
      });
    });
  });
})();
