const ownerStatus = document.querySelector("#ownerStatus");
const ownerTools = document.querySelector("#ownerTools");
const ownerResults = document.querySelector("#ownerResults");
const ownerAnalytics = document.querySelector("#ownerAnalytics");
const recentVisitors = document.querySelector("#recentVisitors");
const visitorDetails = document.querySelector(".owner-visitor-details");
const editor = document.querySelector("#ownerEditor");
let ownerToken = "";
let ownerId = "";
let selectedProfile;

const escapeHtml = (value) =>
  String(value || "").replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[character]));

const ownerRequest = async (action, payload = {}) => {
  const response = await fetch("/api/owner", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${ownerToken}` },
    body: JSON.stringify({ action, ...payload }),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Owner request failed.");
  return body;
};

const detectiveAdminRequest = async (action, payload = {}) => {
  const response = await fetch("/api/detective-admin", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${ownerToken}` },
    body: JSON.stringify({ action, ...payload }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Detective admin request failed.");
  return body;
};

// Workspace tab switching
document.querySelectorAll("[data-owner-tab]").forEach((tabBtn) => {
  tabBtn.addEventListener("click", () => {
    const target = tabBtn.dataset.ownerTab;
    document.querySelectorAll("[data-owner-tab]").forEach((btn) => {
      const isSelected = btn.dataset.ownerTab === target;
      btn.classList.toggle("active", isSelected);
      btn.setAttribute("aria-selected", String(isSelected));
    });
    document.querySelectorAll("[data-owner-panel]").forEach((panel) => {
      panel.hidden = panel.dataset.ownerPanel !== target;
    });
  });
});

const renderProfiles = (profiles) => {
  ownerResults.innerHTML = profiles.length
    ? profiles
        .map(
          (profile) =>
            `<button class="owner-result" type="button" data-select="${escapeHtml(profile.id)}"><img src="${escapeHtml(
              profile.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.display_name)}`
            )}" alt="" /><span><b>${escapeHtml(profile.display_name)} ${profile.is_vip ? "✦ VIP" : ""}${profile.blue_tick ? " 🔵" : ""}${
              profile.gold_tick ? " 🟡" : ""
            }</b><small>@${escapeHtml(profile.username)} · ${escapeHtml(profile.account_status)}</small><small>${escapeHtml(
              profile.id
            )}</small></span></button>`
        )
        .join("")
    : '<p class="empty-state">No matching profiles.</p>';
  window.ownerProfiles = new Map(profiles.map((profile) => [profile.id, profile]));
};

const loadAnalytics = async () => {
  const data = await ownerRequest("analytics");
  const visits = data.visits || {};
  const visitorSessions = data.visitorSessions || {};
  const fmt = (n) => new Intl.NumberFormat().format(Math.max(0, Number(n) || 0));
  const totalUsers = Number(visitorSessions.total) || 0;
  const liveUsers = Number(visitorSessions.live) || 0;
  const inactiveUsers = Number.isFinite(Number(visitorSessions.inactive))
    ? Number(visitorSessions.inactive)
    : Math.max(0, totalUsers - liveUsers);
  const totalEntries = Number.isFinite(Number(visitorSessions.entries)) ? Number(visitorSessions.entries) : totalUsers;
  ownerAnalytics.innerHTML = `<span>Live users: ${fmt(liveUsers)}</span><span data-visitor-sessions-total>Total unique users: ${fmt(
    totalUsers
  )}</span><span>Inactive users: ${fmt(inactiveUsers)}</span><span>Total entries: ${fmt(totalEntries)}</span><span>Today: ${fmt(
    visitorSessions.today
  )}</span><span>7 days: ${fmt(visitorSessions.week)}</span><span>This month: ${fmt(visitorSessions.month)}</span><span>Members: ${fmt(
    data.members
  )}</span><span>VIP: ${fmt(data.vip)}</span><span>Posts: ${fmt(data.posts)}</span><span>DM Requests: ${fmt(
    data.messageRequests
  )}</span><span>Moderated: ${fmt(data.suspended)}</span>`;
  const visitors = Array.isArray(visits.recentUsers) ? visits.recentUsers : [];
  recentVisitors.innerHTML = visitors.length
    ? visitors
        .map(
          (visitor) =>
            `<li><b>${escapeHtml(visitor.display_name)}</b> · @${escapeHtml(visitor.username)} <time>${new Date(
              visitor.last_seen
            ).toLocaleString()}</time></li>`
        )
        .join("")
    : "<li>No signed-in member activity recorded yet.</li>";
};

visitorDetails?.addEventListener("toggle", () => {
  document.querySelector("#visitorListToggle").textContent = visitorDetails.open ? "Hide" : "Show";
});

const renderOwnerTelemetry = async () => {
  const body = document.querySelector("#ownerTelemetryBody");
  if (!body) return;
  let localTelem = { events: [], interests: {}, searches: [], activeSeconds: 0 };
  try { localTelem = JSON.parse(localStorage.getItem("arrai_owner_telemetry_v1") || "null") || localTelem; } catch {}

  let memberSummaries = [];
  try {
    if (window.arraiSupabase) {
      const { data: rows } = await window.arraiSupabase
        .from("profiles")
        .select("username, display_name, social_links, last_seen")
        .order("last_seen", { ascending: false })
        .limit(20);
      memberSummaries = (rows || []).filter((r) => r.social_links?.activity_summary);
    }
  } catch {}

  const interests = Object.entries(localTelem.interests || {}).sort((a, b) => b[1] - a[1]);
  const totalInt = interests.reduce((s, [, c]) => s + c, 0) || 1;
  const searches = localTelem.searches || [];
  const events = localTelem.events || [];

  body.innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;">
      <div class="owner-metric-card">
        <strong>${Math.max(1, Math.round((localTelem.activeSeconds || 0) / 60))} min</strong>
        <small>Active Session Time</small>
      </div>
      <div class="owner-metric-card">
        <strong>${searches.length}</strong>
        <small>Recorded Searches</small>
      </div>
      <div class="owner-metric-card">
        <strong>${escapeHtml(interests[0]?.[0] || "🎵 Music")}</strong>
        <small>Top Interest Category</small>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:12px;">
      <div class="social-card" style="padding:12px;">
        <strong style="display:block;margin-bottom:8px;">🔥 Top User Interests</strong>
        ${interests.length
          ? interests.map(([k, v]) => `<div style="display:flex;justify-content:space-between;font-size:0.82rem;margin-bottom:4px;"><span>${escapeHtml(k)}</span><strong>${Math.round((v / totalInt) * 100)}% (${v})</strong></div>`).join("")
          : `<small style="color:var(--muted);">No interest data yet.</small>`}
      </div>
      <div class="social-card" style="padding:12px;max-height:210px;overflow-y:auto;">
        <strong style="display:block;margin-bottom:8px;">🔍 Recent Searches</strong>
        ${searches.length
          ? searches.slice(0, 15).map((s) => `<div style="font-size:0.8rem;margin-bottom:4px;"><strong>"${escapeHtml(s.q)}"</strong> <small style="color:var(--muted);">on ${escapeHtml(s.page)}</small></div>`).join("")
          : `<small style="color:var(--muted);">No searches logged yet.</small>`}
      </div>
      <div class="social-card" style="padding:12px;max-height:210px;overflow-y:auto;">
        <strong style="display:block;margin-bottom:8px;">👥 Active Members &amp; What They Like</strong>
        ${memberSummaries.length
          ? memberSummaries.map((m) => {
              const a = m.social_links.activity_summary;
              return `<div style="font-size:0.8rem;margin-bottom:6px;"><strong>${escapeHtml(m.display_name || m.username)}</strong> (@${escapeHtml(m.username)}) · ${a.activeMinutes || 1}m · ${escapeHtml(a.topInterest || "")}</div>`;
            }).join("")
          : events.slice(0, 8).map((ev) => `<div style="font-size:0.78rem;margin-bottom:4px;">${escapeHtml(ev.interest)}: ${escapeHtml(ev.detail)}</div>`).join("") || `<small style="color:var(--muted);">Waiting for member activity…</small>`}
      </div>
    </div>
  `;
};
document.querySelector("#refreshTelemetryBtn")?.addEventListener("click", renderOwnerTelemetry);
document.querySelector("#exportTelemetryBtn")?.addEventListener("click", () => {
  const raw = localStorage.getItem("arrai_owner_telemetry_v1") || "{}";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
  a.download = `arrai-telemetry-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
});
setTimeout(renderOwnerTelemetry, 600);

const searchProfiles = async () =>
  renderProfiles((await ownerRequest("profiles", { query: document.querySelector("#ownerSearch").value })).profiles);

// --- Detective Operations & Live Case Tracking ---
const detectiveCasesList = document.querySelector("#detectiveCasesList");
const detectiveApplicationsList = document.querySelector("#detectiveApplicationsList");
const detectiveAdminStatus = document.querySelector("#detectiveAdminStatus");
const detectiveCaseSearch = document.querySelector("#detectiveCaseSearch");
const detectiveCaseStatusFilter = document.querySelector("#detectiveCaseStatusFilter");

let cachedDetectiveCases = [];
let cachedDetectiveApps = [];

const progressStageMeta = {
  case_received: { label: "1 · Case Received", pct: 25 },
  osint_analysis_active: { label: "2 · OSINT Analysis Active", pct: 50 },
  compiling_intelligence: { label: "3 · Compiling Intelligence", pct: 75 },
  report_ready: { label: "4 · Report Ready", pct: 100 },
};

const statusLabelMap = {
  new: "New",
  reviewing: "Reviewing",
  assigned: "Assigned",
  in_progress: "In Progress",
  closed: "Closed",
  declined: "Declined",
  purged: "Purged",
};

const setDetectiveStatus = (msg, isError = false) => {
  if (!detectiveAdminStatus) return;
  detectiveAdminStatus.textContent = msg;
  detectiveAdminStatus.className = `community-status ${isError ? "error" : msg ? "success" : ""}`;
};

async function loadDetectiveWorkspace() {
  if (!detectiveCasesList || !detectiveApplicationsList) return;
  setDetectiveStatus("Loading detective case register and member applications…");
  try {
    const [casesRes, appsRes] = await Promise.all([
      detectiveAdminRequest("cases"),
      detectiveAdminRequest("applications"),
    ]);
    cachedDetectiveCases = Array.isArray(casesRes.cases) ? casesRes.cases : [];
    cachedDetectiveApps = Array.isArray(appsRes.applications) ? appsRes.applications : [];
    renderDetectiveStats();
    renderDetectiveCases();
    renderDetectiveApplications();
    setDetectiveStatus(
      `Loaded ${cachedDetectiveCases.length} case(s) and ${cachedDetectiveApps.length} application(s).`
    );
  } catch (err) {
    cachedDetectiveCases = [];
    cachedDetectiveApps = [];
    renderDetectiveStats();
    detectiveCasesList.innerHTML = `<div class="owner-empty-box"><p>${escapeHtml(
      err.message || "Detective backend unavailable. Ensure Supabase detective tables and SUPABASE_SERVICE_ROLE_KEY are configured."
    )}</p></div>`;
    detectiveApplicationsList.innerHTML = "";
    setDetectiveStatus(err.message || "Could not load detective data.", true);
  }
}

function renderDetectiveStats() {
  const total = cachedDetectiveCases.length;
  const open = cachedDetectiveCases.filter((c) => !["closed", "declined", "purged"].includes(c.status)).length;
  const urgent = cachedDetectiveCases.filter((c) => c.timing === "Time-sensitive" && c.status !== "closed" && c.status !== "purged").length;
  const approved = cachedDetectiveApps.filter((a) => a.status === "approved").length;

  const setTxt = (id, val) => {
    const el = document.querySelector(`#${id}`);
    if (el) el.textContent = String(val);
  };
  setTxt("detectiveTotalCases", total);
  setTxt("detectiveOpenCases", open);
  setTxt("detectiveUrgentCases", urgent);
  setTxt("detectiveApprovedMembers", approved);
}

function renderDetectiveCases() {
  if (!detectiveCasesList) return;
  const query = (detectiveCaseSearch?.value || "").toLowerCase().trim();
  const statusFilter = detectiveCaseStatusFilter?.value || "all";

  const approvedMembers = cachedDetectiveApps.filter((a) => a.status === "approved");
  const memberLookup = new Map(cachedDetectiveApps.map((a) => [a.user_id, a.full_name]));

  const filtered = cachedDetectiveCases.filter((item) => {
    const statusMatch = statusFilter === "all" || item.status === statusFilter;
    const text = [
      item.case_number,
      item.client_name,
      item.client_email,
      item.matter_category,
      item.service_name,
      item.city,
      item.state,
    ]
      .join(" ")
      .toLowerCase();
    return statusMatch && (!query || text.includes(query));
  });

  if (!filtered.length) {
    detectiveCasesList.innerHTML =
      '<div class="owner-empty-box"><p>No matching detective cases found.</p></div>';
    return;
  }

  detectiveCasesList.innerHTML = filtered
    .map((item) => {
      const stageInfo = progressStageMeta[item.progress_stage] || progressStageMeta.case_received;
      const assignedName = item.assigned_member_id ? memberLookup.get(item.assigned_member_id) || item.assigned_member_id.slice(0, 8) : "Unassigned";
      const isPurged = item.status === "purged" || Boolean(item.purged_at);
      const loc = [item.area, item.city, item.state, item.postal_code, item.country].filter(Boolean).join(", ");
      const evidenceHtml = item.evidence?.length
        ? `<div class="owner-case-attachments">${item.evidence
            .map((file) =>
              file.downloadUrl
                ? `<a href="${escapeHtml(file.downloadUrl)}" target="_blank" rel="noreferrer">📎 ${escapeHtml(file.original_name)}</a>`
                : `<span>📎 ${escapeHtml(file.original_name)}</span>`
            )
            .join("")}</div>`
        : "";
      const invoicesHtml = item.invoices?.length
        ? `<div class="owner-case-invoices">${item.invoices
            .map((inv) => {
              const amt = inv.currency === "INR" ? `₹${(inv.amount_minor / 100).toFixed(2)}` : `${(inv.amount_minor / 100).toFixed(2)} ${inv.currency}`;
              const usdtReview =
                inv.payment_method === "usdt_manual" && inv.status === "payment_submitted"
                  ? `<span class="owner-inline-actions"><button type="button" class="follow-button" data-usdt-decision="approve" data-invoice-id="${escapeHtml(
                      inv.id
                    )}">Verify USDT ✓</button><button type="button" class="follow-button" data-usdt-decision="reject" data-invoice-id="${escapeHtml(
                      inv.id
                    )}">Reject Ref</button></span>`
                  : "";
              return `<div class="owner-invoice-row"><span><b>${escapeHtml(inv.invoice_number)}</b> · ${escapeHtml(amt)} · ${escapeHtml(
                inv.status
              )}${inv.payment_reference ? ` (${escapeHtml(inv.payment_reference)})` : ""}</span>${usdtReview}</div>`;
            })
            .join("")}</div>`
        : "";

      const memberOptions = [
        '<option value="">Unassigned (Agency Review)</option>',
        ...approvedMembers.map(
          (m) =>
            `<option value="${escapeHtml(m.user_id)}" ${item.assigned_member_id === m.user_id ? "selected" : ""}>${escapeHtml(
              m.full_name
            )} (${escapeHtml(m.applicant_role || "Investigator")})</option>`
        ),
      ].join("");

      return `
      <article class="owner-case-card" data-case-id="${escapeHtml(item.id)}">
        <div class="owner-case-head">
          <div>
            <div class="owner-case-badges">
              <span class="owner-case-id">${escapeHtml(item.case_number)}</span>
              <span class="owner-case-pill ${item.timing === "Time-sensitive" ? "is-urgent" : ""}">${escapeHtml(item.timing || "Routine")}</span>
              <span class="owner-case-pill is-status">${escapeHtml(statusLabelMap[item.status] || item.status)}</span>
            </div>
            <h3>${escapeHtml(item.client_name)} <small>(${escapeHtml(item.client_email)})</small></h3>
            <p class="owner-case-sub">${escapeHtml(item.client_type)} · ${escapeHtml(item.matter_category)} — ${escapeHtml(item.service_name)}</p>
          </div>
          <div class="owner-case-head-meta">
            <small>Opened ${escapeHtml(new Date(item.created_at).toLocaleDateString())}</small>
            <small>Assigned: <strong>${escapeHtml(assignedName)}</strong></small>
            ${item.documentUrl ? `<a class="text-button" href="${escapeHtml(item.documentUrl)}" target="_blank" rel="noreferrer">Open Intake PDF ↗</a>` : ""}
          </div>
        </div>

        <div class="owner-progress-wrap">
          <div class="owner-progress-labels">
            <span>Stage: <strong>${escapeHtml(stageInfo.label)}</strong></span>
            <span>${stageInfo.pct}%</span>
          </div>
          <div class="owner-progress-bar"><div style="width:${stageInfo.pct}%"></div></div>
        </div>

        <div class="owner-case-body">
          ${loc ? `<p><strong>Jurisdiction:</strong> ${escapeHtml(loc)}${item.police_station ? ` · PS: ${escapeHtml(item.police_station)}` : ""}</p>` : ""}
          ${
            item.organization
              ? `<p><strong>Organization:</strong> ${escapeHtml(item.organization)} (${escapeHtml(item.professional_role || "Representative")})</p>`
              : ""
          }
          <p class="owner-case-summary">${escapeHtml(item.non_sensitive_summary)}</p>
          ${evidenceHtml}
          ${invoicesHtml}
        </div>

        ${
          isPurged
            ? '<p class="owner-privacy-note">Case closed and sensitive details purged per retention policy.</p>'
            : `
        <div class="owner-case-controls">
          <form class="owner-case-form" data-case-status-form="${escapeHtml(item.id)}">
            <label>Status
              <select name="status">
                ${["new", "reviewing", "assigned", "in_progress", "closed", "declined"]
                  .map((s) => `<option value="${s}" ${item.status === s ? "selected" : ""}>${escapeHtml(statusLabelMap[s])}</option>`)
                  .join("")}
              </select>
            </label>
            <label>Investigation Stage
              <select name="progressStage">
                ${Object.entries(progressStageMeta)
                  .map(([k, v]) => `<option value="${k}" ${item.progress_stage === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`)
                  .join("")}
              </select>
            </label>
            <label>Retention
              <select name="retentionDays">
                <option value="7" ${Number(item.retention_days) !== 14 ? "selected" : ""}>7 days</option>
                <option value="14" ${Number(item.retention_days) === 14 ? "selected" : ""}>14 days</option>
              </select>
            </label>
            <button type="submit" class="button primary">Save Status</button>
          </form>

          <form class="owner-case-form" data-case-assign-form="${escapeHtml(item.id)}">
            <label>Assign Investigator
              <select name="memberUserId">${memberOptions}</select>
            </label>
            <button type="submit" class="button">Update Assignment</button>
          </form>
        </div>

        <details class="owner-case-drawer">
          <summary>Post Client Timeline Update / Create Invoice</summary>
          <div class="owner-drawer-grid">
            <form class="social-form" data-case-timeline-form="${escapeHtml(item.id)}">
              <p class="eyebrow">Add Timeline Event</p>
              <label>Update Title <input name="title" required maxlength="120" placeholder="e.g. Field verification underway" /></label>
              <label>Details <textarea name="detail" rows="2" maxlength="500" placeholder="Summary visible on client portal…"></textarea></label>
              <label style="display:flex;align-items:center;gap:8px;flex-direction:row;"><input type="checkbox" name="visibleToClient" checked style="width:auto;" /> Visible on client desk</label>
              <button type="submit" class="button primary">Post Timeline Update</button>
            </form>

            <form class="social-form" data-case-invoice-form="${escapeHtml(item.id)}">
              <p class="eyebrow">Issue Case Invoice</p>
              <label>Description <input name="description" required maxlength="160" placeholder="e.g. Verification &amp; OSINT Retainer" /></label>
              <label>Method &amp; Currency
                <select name="methodPair">
                  <option value="razorpay:INR">Razorpay (INR ₹)</option>
                  <option value="usdt_manual:USDT">Manual USDT Transfer</option>
                </select>
              </label>
              <label>Amount <input name="amount" type="number" step="0.01" min="1" max="1000000" required placeholder="e.g. 2500" /></label>
              <button type="submit" class="button">Issue Invoice</button>
            </form>
          </div>
        </details>
        `
        }
      </article>`;
    })
    .join("");
}

function renderDetectiveApplications() {
  if (!detectiveApplicationsList) return;
  if (!cachedDetectiveApps.length) {
    detectiveApplicationsList.innerHTML =
      '<div class="owner-empty-box"><p>No detective membership applications submitted yet.</p></div>';
    return;
  }

  detectiveApplicationsList.innerHTML = cachedDetectiveApps
    .map((app) => {
      const actions = [];
      if (app.status === "pending" || app.status === "rejected") {
        actions.push(`<button type="button" class="button primary" data-app-review="approve" data-user-id="${escapeHtml(app.user_id)}">Approve &amp; Issue ID</button>`);
      }
      if (app.status === "pending") {
        actions.push(`<button type="button" class="follow-button" data-app-review="reject" data-user-id="${escapeHtml(app.user_id)}">Reject</button>`);
      }
      if (app.status === "approved") {
        actions.push(`<button type="button" class="follow-button" data-app-review="rotate-id" data-user-id="${escapeHtml(app.user_id)}">Rotate Member ID</button>`);
        actions.push(`<button type="button" class="follow-button" data-app-review="suspend" data-user-id="${escapeHtml(app.user_id)}">Suspend</button>`);
      }
      if (app.status === "suspended") {
        actions.push(`<button type="button" class="button primary" data-app-review="restore" data-user-id="${escapeHtml(app.user_id)}">Restore Access</button>`);
      }

      return `
      <article class="owner-case-card">
        <div class="owner-case-head">
          <div style="display:flex; gap:12px; align-items:center;">
            ${app.photoUrl ? `<img src="${escapeHtml(app.photoUrl)}" alt="" style="width:46px;height:46px;border-radius:50%;object-fit:cover;aspect-ratio:1/1;flex:0 0 46px;border:1px solid var(--line);" />` : ""}
            <div>
              <div class="owner-case-badges">
                <span class="owner-case-pill is-status">${escapeHtml(app.status)}</span>
                ${app.member_id_suffix ? `<span class="owner-case-id">ID ••••${escapeHtml(app.member_id_suffix)}</span>` : ""}
              </div>
              <h3>${escapeHtml(app.full_name)} <small>(${escapeHtml(app.email)})</small></h3>
              <p class="owner-case-sub">${escapeHtml(app.applicant_role || "Applicant")} · ${Number(app.years_experience) || 0} yrs exp · ${escapeHtml(
                [app.city, app.state, app.country].filter(Boolean).join(", ")
              )}</p>
            </div>
          </div>
          <div class="owner-inline-actions">${actions.join("")}</div>
        </div>
        <div class="owner-case-body">
          ${Array.isArray(app.specialties) && app.specialties.length ? `<p><strong>Specialties:</strong> ${escapeHtml(app.specialties.join(", "))}</p>` : ""}
          <p class="owner-case-summary">${escapeHtml(app.motivation || "")}</p>
        </div>
      </article>`;
    })
    .join("");
}

detectiveCasesList?.addEventListener("submit", async (e) => {
  const statusForm = e.target.closest("[data-case-status-form]");
  if (statusForm) {
    e.preventDefault();
    const caseId = statusForm.dataset.caseStatusForm;
    const fd = new FormData(statusForm);
    setDetectiveStatus("Updating case status…");
    try {
      await detectiveAdminRequest("update-case-status", {
        caseId,
        status: fd.get("status"),
        progressStage: fd.get("progressStage"),
        retentionDays: Number(fd.get("retentionDays")) || 7,
      });
      await loadDetectiveWorkspace();
      setDetectiveStatus("Case status & stage updated.");
    } catch (err) {
      setDetectiveStatus(err.message, true);
    }
    return;
  }

  const assignForm = e.target.closest("[data-case-assign-form]");
  if (assignForm) {
    e.preventDefault();
    const caseId = assignForm.dataset.caseAssignForm;
    const memberUserId = new FormData(assignForm).get("memberUserId") || "";
    setDetectiveStatus("Updating investigator assignment…");
    try {
      const res = await detectiveAdminRequest("assign-case", { caseId, memberUserId });
      await loadDetectiveWorkspace();
      setDetectiveStatus(res.memberEmailSent ? "Investigator assigned and notified by email." : "Investigator assignment saved.");
    } catch (err) {
      setDetectiveStatus(err.message, true);
    }
    return;
  }

  const timelineForm = e.target.closest("[data-case-timeline-form]");
  if (timelineForm) {
    e.preventDefault();
    const caseId = timelineForm.dataset.caseTimelineForm;
    const fd = new FormData(timelineForm);
    setDetectiveStatus("Posting timeline update…");
    try {
      await detectiveAdminRequest("add-timeline-event", {
        caseId,
        title: fd.get("title"),
        detail: fd.get("detail") || "",
        visibleToClient: timelineForm.elements.visibleToClient?.checked !== false,
      });
      timelineForm.reset();
      if (timelineForm.elements.visibleToClient) timelineForm.elements.visibleToClient.checked = true;
      setDetectiveStatus("Timeline update posted.");
    } catch (err) {
      setDetectiveStatus(err.message, true);
    }
    return;
  }

  const invoiceForm = e.target.closest("[data-case-invoice-form]");
  if (invoiceForm) {
    e.preventDefault();
    const caseId = invoiceForm.dataset.caseInvoiceForm;
    const fd = new FormData(invoiceForm);
    const [paymentMethod, currency] = String(fd.get("methodPair") || "razorpay:INR").split(":");
    setDetectiveStatus("Issuing case invoice…");
    try {
      const res = await detectiveAdminRequest("create-invoice", {
        caseId,
        description: fd.get("description"),
        paymentMethod,
        currency,
        amount: Number(fd.get("amount")),
      });
      invoiceForm.reset();
      await loadDetectiveWorkspace();
      setDetectiveStatus(`Invoice ${res.invoiceNumber || ""} created.`);
    } catch (err) {
      setDetectiveStatus(err.message, true);
    }
  }
});

detectiveCasesList?.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-usdt-decision]");
  if (!btn) return;
  const decision = btn.dataset.usdtDecision;
  const invoiceId = btn.dataset.invoiceId;
  if (!(await window.cuteConfirm(`${decision === "approve" ? "Approve" : "Reject"} this USDT payment reference?`, { title: "Review USDT payment" }))) return;
  try {
    await detectiveAdminRequest("review-usdt-payment", { invoiceId, decision });
    await loadDetectiveWorkspace();
    setDetectiveStatus(`USDT payment ${decision === "approve" ? "verified" : "rejected"}.`);
  } catch (err) {
    setDetectiveStatus(err.message, true);
  }
});

detectiveApplicationsList?.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-app-review]");
  if (!btn) return;
  const decision = btn.dataset.appReview;
  const userId = btn.dataset.userId;
  if (!(await window.cuteConfirm(`Apply "${decision}" to this detective application?`, { title: "Review investigator application" }))) return;
  setDetectiveStatus("Updating application…");
  try {
    const res = await detectiveAdminRequest("review-application", { userId, decision });
    await loadDetectiveWorkspace();
    if (res.memberId) {
      setDetectiveStatus(`Member ID issued: ${res.memberId} (save or share securely; ${res.memberEmailSent ? "emailed to applicant" : "email not sent"}).`);
    } else {
      setDetectiveStatus(`Application status updated (${decision}).`);
    }
  } catch (err) {
    setDetectiveStatus(err.message, true);
  }
});

document.querySelector("#refreshDetectiveBtn")?.addEventListener("click", loadDetectiveWorkspace);
detectiveCaseSearch?.addEventListener("input", renderDetectiveCases);
detectiveCaseStatusFilter?.addEventListener("change", renderDetectiveCases);

// --- Site Appearance & Spotlight Cards ---
const siteForm = document.querySelector("#siteSettingsForm");
const loadSiteControls = async () => {
  const settings = await ownerRequest("get-site-settings");
  for (const [id, key] of [
    ["siteHeroPic", "hero_image_url"],
    ["founderName", "founder_name"],
    ["founderRole", "founder_role"],
    ["founderNote", "founder_note"],
    ["founderTags", "founder_tags"],
    ["founderLinks", "founder_links"],
  ]) {
    const el = document.querySelector(`#${id}`);
    if (el) el.value = settings[key] || "";
  }
  document.querySelector("#globalThemeSelect").value = settings.global_theme || "midnight";
  document.querySelector("#founderUsername").value = settings.founder_username || "";
  document.querySelector("#siteSaveState").textContent = "Ready";
};

siteForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const state = document.querySelector("#siteSaveState");
  state.textContent = "Saving…";
  try {
    await ownerRequest("update-site-settings", {
      global_theme: document.querySelector("#globalThemeSelect").value,
      hero_image_url: document.querySelector("#siteHeroPic").value.trim(),
      founder_username: document.querySelector("#founderUsername").value.trim(),
      founder_name: document.querySelector("#founderName").value.trim(),
      founder_role: document.querySelector("#founderRole").value.trim(),
      founder_note: document.querySelector("#founderNote").value.trim(),
      founder_tags: document.querySelector("#founderTags").value,
      founder_links: document.querySelector("#founderLinks").value,
    });
    state.textContent = "Saved ✓";
  } catch (error) {
    state.textContent = error.message;
  }
});

document.querySelector("#globalThemeSelect")?.addEventListener("change", async (event) => {
  const theme = event.target.value;
  document.body.dataset.theme = theme;
  const state = document.querySelector("#siteSaveState");
  state.textContent = "Applying theme…";
  try {
    await ownerRequest("update-site-settings", { global_theme: theme });
    state.textContent = "Theme saved ✓";
  } catch (error) {
    state.textContent = error.message;
  }
});

document.querySelector("#founderPicUpload")?.addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  const state = document.querySelector("#siteSaveState");
  state.textContent = "Uploading…";
  try {
    const path = `${ownerId}/founder/${Date.now()}-${file.name.replace(/[^a-z0-9._-]/gi, "-")}`;
    const { error } = await window.arraiSupabase.storage.from("avatars").upload(path, file, { upsert: false });
    if (error) throw error;
    const { data } = window.arraiSupabase.storage.from("avatars").getPublicUrl(path);
    document.querySelector("#siteHeroPic").value = data.publicUrl;
    state.textContent = "Uploaded — click Save Home Appearance";
  } catch (error) {
    state.textContent = error.message || "Upload failed";
  }
});

const cardForm = document.querySelector("#publicCardForm"),
  cardResults = document.querySelector("#cardUserResults"),
  cardList = document.querySelector("#publicCardList");
const loadCards = async () => {
  const cards = await ownerRequest("get-founder-cards");
  cardList.innerHTML = cards.length
    ? cards
        .map(
          (c) =>
            `<article class="owner-card-row"><img src="${escapeHtml(c.image_url || "assets/founder.jpg")}" alt=""><div><b>${escapeHtml(
              c.title
            )}</b><small>${escapeHtml(c.subtitle || "")}</small></div><button class="follow-button" data-edit-card="${
              c.id
            }" type="button">Edit</button><button class="follow-button" data-delete-card="${c.id}" type="button">Remove</button></article>`
        )
        .join("")
    : '<p class="empty-state">No spotlight cards yet.</p>';
  window.ownerCards = new Map(cards.map((c) => [c.id, c]));
};

document.querySelector("#cardUsername")?.addEventListener("input", async (event) => {
  const q = event.target.value.trim();
  if (q.length < 2) {
    cardResults.innerHTML = "";
    return;
  }
  try {
    const { profiles } = await ownerRequest("profiles", { query: q });
    window.ownerProfiles = new Map(profiles.map((p) => [p.id, p]));
    cardResults.innerHTML = profiles
      .slice(0, 5)
      .map(
        (p) =>
          `<button type="button" class="owner-result" data-card-profile="${escapeHtml(p.id)}"><img src="${escapeHtml(
            p.avatar_url || ""
          )}" alt=""><span><b>${escapeHtml(p.display_name)}</b><small>@${escapeHtml(p.username)}</small></span></button>`
      )
      .join("");
  } catch {}
});

cardResults?.addEventListener("click", (event) => {
  const b = event.target.closest("[data-card-profile]");
  if (!b) return;
  const p = window.ownerProfiles?.get(b.dataset.cardProfile);
  if (!p) return;
  cardForm.elements.title.value = p.display_name || "";
  cardForm.elements.description.value = p.bio || "";
  cardForm.elements.imageUrl.value = p.avatar_url || "";
  cardForm.elements.dateOfBirth.value = p.date_of_birth || "";
  document.querySelector("#cardUserHint").textContent = `Selected @${p.username}`;
  cardForm.dataset.profileId = p.id;
});

cardForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(cardForm));
  try {
    const payload = {
      title: data.title,
      subtitle: data.subtitle,
      image_url: data.imageUrl,
      description: data.description,
      tags: data.tags,
      links: data.links,
      date_of_birth: data.dateOfBirth,
      profile_id: cardForm.dataset.profileId || null,
    };
    await ownerRequest(
      cardForm.dataset.editId ? "update-founder-card" : "add-founder-card",
      cardForm.dataset.editId ? { ...payload, id: cardForm.dataset.editId } : payload
    );
    cardForm.reset();
    delete cardForm.dataset.profileId;
    delete cardForm.dataset.editId;
    await loadCards();
    ownerStatus.textContent = "Spotlight card saved.";
  } catch (error) {
    ownerStatus.textContent = error.message;
  }
});

cardList?.addEventListener("click", async (event) => {
  const edit = event.target.closest("[data-edit-card]");
  if (edit) {
    const c = window.ownerCards?.get(edit.dataset.editCard);
    if (c) {
      cardForm.elements.title.value = c.title || "";
      cardForm.elements.subtitle.value = c.subtitle || "";
      cardForm.elements.imageUrl.value = c.image_url || "";
      cardForm.elements.description.value = c.description || "";
      cardForm.elements.tags.value = c.tags || "";
      cardForm.elements.links.value = c.links || "";
      cardForm.elements.dateOfBirth.value = c.date_of_birth || "";
      cardForm.dataset.editId = c.id;
      cardForm.scrollIntoView({ behavior: "smooth", block: "center" });
      ownerStatus.textContent = "Editing spotlight card…";
    }
    return;
  }
  const b = event.target.closest("[data-delete-card]");
  if (!b || !(await window.cuteConfirm("Remove this card from the home page?", { title: "Remove spotlight card?", danger: true }))) return;
  try {
    await ownerRequest("delete-founder-card", { id: b.dataset.deleteCard });
    await loadCards();
    ownerStatus.textContent = "Spotlight card removed.";
  } catch (error) {
    ownerStatus.textContent = error.message;
  }
});

// --- Member Editor ---
function openEditor(profile) {
  selectedProfile = profile;
  editor.hidden = false;
  editor.elements.id.value = profile.id;
  editor.elements.displayName.value = profile.display_name || "";
  if (!editor.elements.phoneNumber) {
    const label = document.createElement("label");
    label.innerHTML = 'Mobile number <input name="phoneNumber" type="tel" maxlength="25" />';
    editor.elements.displayName.closest("label")?.after(label);
  }
  editor.elements.phoneNumber.value = profile.phone_number || "";
  editor.elements.bio.value = profile.bio || "";
  editor.elements.dateOfBirth.value = profile.date_of_birth || "";
  editor.elements.gender.value = profile.gender || "";
  editor.elements.privacy.value = profile.privacy || "public";
  editor.elements.customUsername.value = profile.is_vip ? profile.username : "";
  const isOwnerProfile = profile.id === ownerId;
  editor.classList.toggle("editing-owner-profile", isOwnerProfile);
  editor.elements.customUsername.disabled = !profile.is_vip && !isOwnerProfile;
  document.querySelector("#vipUsernameHelp").textContent = isOwnerProfile
    ? "Owner account: all profile fields can be edited."
    : profile.is_vip
      ? "VIP custom handle unlocked."
      : "Grant VIP access to unlock custom handles.";
  document.querySelector("#ownerRecord").textContent = `ID: ${profile.id} · Joined: ${new Date(
    profile.created_at
  ).toLocaleString()} · Status: ${profile.account_status} · VIP: ${profile.is_vip ? "on" : "off"} · Blue tick: ${
    profile.blue_tick ? "on" : "off"
  } · Gold tick: ${profile.gold_tick ? "on" : "off"}`;
  if (!editor.querySelector("[data-role]")) {
    editor
      .querySelector(".owner-actions")
      .insertAdjacentHTML(
        "beforeend",
        '<button class="follow-button" type="button" data-role="admin">Make admin</button><button class="follow-button" type="button" data-role="moderator">Make moderator</button><button class="follow-button" type="button" data-role="member">Remove staff role</button>'
      );
  }
}

document.querySelector("#ownerSearch").addEventListener("input", () =>
  searchProfiles().catch((error) => (ownerStatus.textContent = error.message))
);
document.querySelector("#ownerSelf").addEventListener("click", async () => {
  try {
    const { profiles } = await ownerRequest("profiles", { query: ownerId });
    const ownProfile = profiles.find((profile) => profile.id === ownerId);
    if (!ownProfile) throw new Error("Create your Community profile once before editing it here.");
    openEditor(ownProfile);
  } catch (error) {
    ownerStatus.textContent = error.message;
  }
});
ownerResults.addEventListener("click", (event) => {
  const button = event.target.closest("[data-select]");
  if (button) openEditor(window.ownerProfiles.get(button.dataset.select));
});
editor.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    await ownerRequest("update-profile", Object.fromEntries(new FormData(editor)));
    ownerStatus.textContent = "Profile updated.";
    await searchProfiles();
    openEditor(window.ownerProfiles.get(selectedProfile.id) || selectedProfile);
  } catch (error) {
    ownerStatus.textContent = error.message;
  }
});
editor.addEventListener("click", async (event) => {
  const status = event.target.dataset.status;
  const vipType = event.target.dataset.vipType;
  const removeVip = event.target.matches("[data-vip-remove]");
  const badge = event.target.dataset.badge;
  const role = event.target.dataset.role;
  const deleteAccount = event.target.matches("[data-delete-account]");
  if (!status && !vipType && !removeVip && !badge && !role && !deleteAccount) return;
  try {
    const label = deleteAccount ? "permanently delete this account" : "apply this action";
    if (!(await window.cuteConfirm(`${label} for ${selectedProfile.display_name}?`, { title: "Confirm action" }))) return;
    if (deleteAccount && !(await window.cuteConfirm("This cannot be undone. Delete this user and their profile now?", { title: "Delete user?", danger: true }))) return;
    await ownerRequest(
      deleteAccount ? "delete-account" : role ? "set-role" : badge ? "set-badge" : vipType || removeVip ? "set-vip" : "moderate",
      deleteAccount
        ? { id: selectedProfile.id }
        : role
          ? { id: selectedProfile.id, role }
          : badge
            ? { id: selectedProfile.id, badge, enabled: !selectedProfile[`${badge}_tick`] }
            : vipType || removeVip
              ? { id: selectedProfile.id, isVip: !removeVip, vipType }
              : { id: selectedProfile.id, moderationAction: status }
    );
    ownerStatus.textContent = "Member state updated.";
    await Promise.all([searchProfiles(), loadAnalytics(), loadSiteControls(), loadCards()]);
    openEditor(window.ownerProfiles.get(selectedProfile.id) || selectedProfile);
  } catch (error) {
    ownerStatus.textContent = error.message;
  }
});

// --- Shan Cyber Cafe & E-Sewa Manager ---
const esevaTotalCount = document.querySelector("#esevaTotalCount");
const esevaTotalRevenue = document.querySelector("#esevaTotalRevenue");
const esevaPendingCount = document.querySelector("#esevaPendingCount");
const esevaCompletedCount = document.querySelector("#esevaCompletedCount");
const esevaOrdersList = document.querySelector("#esevaOrdersList");
const esevaOrderSearch = document.querySelector("#esevaOrderSearch");
const esevaStatusFilter = document.querySelector("#esevaStatusFilter");
const refreshEsevaOrdersBtn = document.querySelector("#refreshEsevaOrdersBtn");
const clearDemoEsevaBtn = document.querySelector("#clearDemoEsevaBtn");

let cachedEsevaOrders = [];

function getStoredEsevaOrders() {
  try {
    return JSON.parse(localStorage.getItem("shan_eseva_applications") || "[]");
  } catch {
    return [];
  }
}

function saveStoredEsevaOrders(orders) {
  try {
    localStorage.setItem("shan_eseva_applications", JSON.stringify(orders));
  } catch {}
}

async function loadEsevaOrders() {
  if (!esevaOrdersList) return;
  let orders = getStoredEsevaOrders();

  try {
    const res = await ownerRequest("eseva-orders");
    const data = Array.isArray(res?.orders) ? res.orders : [];
    if (data.length) {
      const refMap = new Map(orders.map((o) => [o.refId, o]));
      data.forEach((row) => {
        const mapped = {
          ...(row.details || {}),
          refId: row.ref_id,
          service: row.details?.service || row.service_name,
          name: row.details?.name || row.applicant_name,
          phone: row.details?.phone || row.phone,
          email: row.details?.email || row.email,
          utr: row.details?.utr || row.payment_ref,
          fee: row.details?.fee || row.fee_paid,
          status: row.status || row.details?.status || "Pending",
          formattedDate: row.details?.formattedDate || new Date(row.created_at).toLocaleString("en-IN"),
        };
        if (!refMap.has(row.ref_id)) {
          orders.push(mapped);
        } else {
          Object.assign(refMap.get(row.ref_id), mapped);
        }
      });
    }
  } catch {}

  cachedEsevaOrders = orders;
  renderEsevaOrders();
}

function renderEsevaOrders() {
  if (!esevaOrdersList) return;
  const q = (esevaOrderSearch?.value || "").toLowerCase().trim();
  const filter = esevaStatusFilter?.value || "all";

  const filtered = cachedEsevaOrders.filter((order) => {
    const matchFilter = filter === "all" || order.status === filter;
    const matchQuery =
      !q ||
      (order.name || "").toLowerCase().includes(q) ||
      (order.phone || "").toLowerCase().includes(q) ||
      (order.refId || "").toLowerCase().includes(q) ||
      (order.service || "").toLowerCase().includes(q);
    return matchFilter && matchQuery;
  });

  const total = cachedEsevaOrders.length;
  let revenue = 0;
  let pending = 0;
  let completed = 0;

  cachedEsevaOrders.forEach((o) => {
    const num = parseInt((o.fee || "0").replace(/[^0-9]/g, ""), 10) || 0;
    revenue += num;
    if (o.status === "Completed") completed++;
    else pending++;
  });

  if (esevaTotalCount) esevaTotalCount.textContent = total;
  if (esevaTotalRevenue) esevaTotalRevenue.textContent = `₹${new Intl.NumberFormat("en-IN").format(revenue)}`;
  if (esevaPendingCount) esevaPendingCount.textContent = pending;
  if (esevaCompletedCount) esevaCompletedCount.textContent = completed;

  if (!filtered.length) {
    esevaOrdersList.innerHTML = '<div class="owner-empty-box"><p>No matching E-Sewa applications found.</p></div>';
    return;
  }

  esevaOrdersList.innerHTML = filtered
    .map(
      (order) => `
    <div style="background:rgba(15,23,42,0.85); border:1px solid ${order.status === "Completed" ? "rgba(16,185,129,0.3)" : "rgba(245,158,11,0.3)"}; border-radius:12px; padding:18px;">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
        <div>
          <span style="font-size:0.75rem; font-weight:800; background:rgba(245,158,11,0.15); color:#fde68a; border:1px solid rgba(245,158,11,0.3); padding:3px 10px; border-radius:999px;">
            REF: ${escapeHtml(order.refId)}
          </span>
          <h3 style="color:#fff; margin:8px 0 2px; font-size:1.15rem;">${escapeHtml(order.service)}</h3>
          <small style="color:#94a3b8;">Submitted: ${escapeHtml(order.formattedDate || "Recent")}</small>
        </div>
        <div style="text-align:right;">
          <span style="font-size:1.4rem; font-weight:800; color:#fde68a;">${escapeHtml(order.fee)}</span>
          <div style="margin-top:4px;">
            <span style="font-size:0.75rem; font-weight:700; padding:3px 8px; border-radius:4px; ${
              order.status === "Completed"
                ? "background:rgba(16,185,129,0.2); color:#6ee7b7;"
                : order.status === "In-Progress"
                  ? "background:rgba(56,189,248,0.2); color:#7dd3fc;"
                  : "background:rgba(245,158,11,0.2); color:#fde68a;"
            }">
              ● ${escapeHtml(order.status || "Pending")}
            </span>
          </div>
        </div>
      </div>

      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:10px; background:rgba(0,0,0,0.25); padding:12px; border-radius:8px; font-size:0.85rem; color:#cbd5e1; margin-bottom:14px;">
        <div><strong>आवेदक:</strong> ${escapeHtml(order.name)} (${escapeHtml(order.gender || "")}, DOB: ${escapeHtml(order.dob || "N/A")})</div>
        <div><strong>पिता/पति:</strong> ${escapeHtml(order.guardian || "N/A")}</div>
        <div><strong>फ़ोन:</strong> <a href="tel:${escapeHtml(order.phone)}" style="color:#38bdf8;">${escapeHtml(order.phone)}</a> (<a href="https://wa.me/91${escapeHtml(
        order.phone
      )}" target="_blank" style="color:#10b981;">WhatsApp ➔</a>)</div>
        <div><strong>ईमेल:</strong> ${escapeHtml(order.email || "N/A")}</div>
        <div style="grid-column:1/-1;"><strong>पता:</strong> ${escapeHtml(order.address || "")} (PIN: ${escapeHtml(order.pincode || "")})</div>
        <div style="grid-column:1/-1;"><strong>पेमेंट UTR / ID:</strong> <code style="color:#6ee7b7; background:rgba(0,0,0,0.5); padding:2px 6px; border-radius:4px;">${escapeHtml(
          order.utr || "Verified"
        )}</code></div>
        ${order.existingId && order.existingId !== "N/A" ? `<div><strong>पूर्व आईडी:</strong> ${escapeHtml(order.existingId)}</div>` : ""}
        ${order.fileNames ? `<div><strong>दस्तावेज़:</strong> ${escapeHtml(order.fileNames)}</div>` : ""}
        ${order.notes && order.notes !== "None" ? `<div style="grid-column:1/-1;"><strong>विशेष निर्देश:</strong> ${escapeHtml(order.notes)}</div>` : ""}
      </div>

      <div style="display:flex; gap:8px; flex-wrap:wrap; justify-content:flex-end;">
        <button class="button" type="button" style="font-size:0.8rem;" onclick="updateOrderStatus('${escapeHtml(order.refId)}', 'In-Progress')">
          ⏳ Mark In-Progress
        </button>
        <button class="button primary" type="button" style="font-size:0.8rem; background:#10b981; color:#fff;" onclick="updateOrderStatus('${escapeHtml(
          order.refId
        )}', 'Completed')">
          ✓ Mark Completed
        </button>
        <button class="button" type="button" style="font-size:0.8rem; color:#f87171; border-color:#f87171;" onclick="deleteOrder('${escapeHtml(order.refId)}')">
          🗑 Delete
        </button>
      </div>
    </div>`
    )
    .join("");
}

window.updateOrderStatus = async (refId, newStatus) => {
  const order = cachedEsevaOrders.find((o) => o.refId === refId);
  if (order) {
    order.status = newStatus;
    saveStoredEsevaOrders(cachedEsevaOrders);
    renderEsevaOrders();
  }
  try {
    await ownerRequest("update-eseva-status", { refId, status: newStatus });
  } catch {}
};

window.deleteOrder = async (refId) => {
  if (!confirm("Delete application " + refId + "?")) return;
  cachedEsevaOrders = cachedEsevaOrders.filter((o) => o.refId !== refId);
  saveStoredEsevaOrders(cachedEsevaOrders);
  renderEsevaOrders();
  try {
    await ownerRequest("delete-eseva-order", { refId });
  } catch {}
};

refreshEsevaOrdersBtn?.addEventListener("click", loadEsevaOrders);
clearDemoEsevaBtn?.addEventListener("click", () => {
  if (!confirm("Clear local test applications from this browser?")) return;
  saveStoredEsevaOrders([]);
  cachedEsevaOrders = [];
  renderEsevaOrders();
});
esevaOrderSearch?.addEventListener("input", renderEsevaOrders);
esevaStatusFilter?.addEventListener("change", renderEsevaOrders);

(async () => {
  const { data: { session } } = await window.arraiSupabase.auth.getSession();
  if (!session) return window.location.assign("auth.html?next=owner");
  ownerId = session.user.id;
  ownerToken = session.access_token;
  ownerTools.hidden = false;
  ownerStatus.textContent = "Owner session verified.";
  await Promise.allSettled([
    loadDetectiveWorkspace(),
    loadEsevaOrders().catch((e) => console.warn("E-Sewa orders error:", e)),
    searchProfiles().catch((e) => console.warn("Profiles error:", e)),
    loadAnalytics().catch((e) => console.warn("Analytics note:", e)),
    loadSiteControls().catch((e) => console.warn("Site controls error:", e)),
    loadCards().catch((e) => console.warn("Cards error:", e)),
  ]);
})();
