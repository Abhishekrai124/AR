/* ==========================================================================
   ARRAI Creator & Productivity Suite (arrai-creator-suite.js)
   Notes & Markdown Studio, Kanban Board, World Clock & Timers,
   Scientific/Finance/Unit Calculator, and CSS Gradient Studio
   ========================================================================== */
(() => {
  "use strict";

  const NOTES_KEY = "arrai_creator_notes_v1";
  const KANBAN_KEY = "arrai_creator_kanban_v1";
  const GRADIENTS_KEY = "arrai_creator_gradients_v1";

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

  const injectStyles = () => {
    if (document.querySelector("#arraiCreatorSuiteStyles")) return;
    const st = document.createElement("style");
    st.id = "arraiCreatorSuiteStyles";
    st.textContent = `
      .cs-wrap { display: grid; gap: 14px; }
      .cs-tabs { display: flex; gap: 6px; flex-wrap: wrap; }
      .cs-tab {
        background: rgba(255,255,255,0.06);
        border: 1px solid rgba(255,255,255,0.12);
        color: #cbd5e1;
        border-radius: 999px;
        padding: 6px 12px;
        font-size: 0.78rem;
        font-weight: 600;
        cursor: pointer;
      }
      .cs-tab.is-active {
        background: rgba(6,182,212,0.24);
        border-color: rgba(103,232,249,0.65);
        color: #fff;
      }
      .cs-card {
        background: rgba(15,23,42,0.72);
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 16px;
        padding: 14px;
        display: grid;
        gap: 10px;
      }
      .cs-input, .cs-textarea, .cs-select {
        width: 100%;
        box-sizing: border-box;
        padding: 9px 12px;
        border-radius: 10px;
        border: 1px solid rgba(255,255,255,0.16);
        background: rgba(0,0,0,0.38);
        color: #f8fafc;
        font: inherit;
        font-size: 0.85rem;
      }
      .cs-grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; }
      .cs-grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; }
      .cs-btn {
        background: rgba(255,255,255,0.08);
        border: 1px solid rgba(255,255,255,0.15);
        color: #f8fafc;
        border-radius: 10px;
        padding: 7px 12px;
        font-size: 0.78rem;
        font-weight: 600;
        cursor: pointer;
      }
      .cs-btn.primary {
        background: linear-gradient(135deg, #06b6d4, #6366f1);
        border: none;
        color: #fff;
      }
      .cs-kanban-col {
        background: rgba(2,6,23,0.55);
        border: 1px solid rgba(255,255,255,0.08);
        border-radius: 14px;
        padding: 10px;
        display: grid;
        gap: 8px;
        align-content: start;
      }
      .cs-task-item {
        background: rgba(30,41,59,0.75);
        border: 1px solid rgba(255,255,255,0.09);
        border-radius: 10px;
        padding: 9px;
        display: grid;
        gap: 6px;
      }
      .cs-calc-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 6px;
      }
      .cs-calc-key {
        padding: 11px 8px;
        border-radius: 10px;
        border: 1px solid rgba(255,255,255,0.12);
        background: rgba(30,41,59,0.7);
        color: #fff;
        font-weight: 700;
        cursor: pointer;
      }
      .cs-calc-key.op { background: rgba(6,182,212,0.22); color: #67e8f9; }
      .cs-calc-key.eq { background: linear-gradient(135deg,#06b6d4,#6366f1); border: none; }
      .cs-md-preview {
        padding: 12px;
        border-radius: 12px;
        background: rgba(2,6,23,0.6);
        border: 1px solid rgba(255,255,255,0.08);
        min-height: 150px;
        max-height: 260px;
        overflow-y: auto;
        line-height: 1.6;
        font-size: 0.86rem;
      }
    `;
    document.head.appendChild(st);
  };

  /* ------------------------------------------------------------------------
     1. Markdown Notes Studio
     ------------------------------------------------------------------------ */
  const renderMarkdown = (src) => {
    const safe = esc(src);
    return safe
      .replace(/^### (.*)$/gm, "<h4 style='margin:6px 0;color:#a5f3fc;'>$1</h4>")
      .replace(/^## (.*)$/gm, "<h3 style='margin:8px 0;color:#67e8f9;'>$1</h3>")
      .replace(/^# (.*)$/gm, "<h2 style='margin:10px 0;color:#fff;'>$1</h2>")
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      .replace(/`([^`]+)`/g, "<code style='background:rgba(255,255,255,0.1);padding:2px 5px;border-radius:4px;'>$1</code>")
      .replace(/^- (.*)$/gm, "<li>$1</li>")
      .replace(/\n/g, "<br />");
  };

  const renderNotesTab = (host) => {
    const notes = readJson(NOTES_KEY, [
      { id: "n-1", title: "Welcome Note", tag: "General", body: "# ARRAI Notes\nWrite **Markdown**, ideas, scripts, or lyrics here.\n- Auto-saved locally\n- Instant word count & export" },
    ]);
    let activeId = notes[0]?.id || "";
    const activeNote = () => notes.find((n) => n.id === activeId) || notes[0];

    const draw = () => {
      const cur = activeNote();
      const words = cur ? cur.body.trim().split(/\s+/).filter(Boolean).length : 0;
      const chars = cur ? cur.body.length : 0;
      const readMin = Math.max(1, Math.ceil(words / 200));

      host.innerHTML = `
        <div class="cs-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <strong>📝 Markdown Notes &amp; Script Studio</strong>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" id="csNewNoteBtn" class="cs-btn primary">＋ New Note</button>
              <button type="button" id="csExportMdBtn" class="cs-btn">⬇ Export .md</button>
              <button type="button" id="csDelNoteBtn" class="cs-btn">🗑 Delete</button>
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${notes.map((n) => `<button type="button" class="cs-tab ${n.id === cur?.id ? "is-active" : ""}" data-nid="${esc(n.id)}">${esc(n.title || "Untitled")}</button>`).join("")}
          </div>
          ${cur ? `
            <div class="cs-grid-2">
              <input id="csNoteTitle" class="cs-input" value="${esc(cur.title)}" placeholder="Note title…" />
              <input id="csNoteTag" class="cs-input" value="${esc(cur.tag || "")}" placeholder="Tag (e.g. Idea, Lyrics, Work)" />
            </div>
            <div class="cs-grid-2">
              <textarea id="csNoteBody" class="cs-textarea" rows="8" placeholder="Write in Markdown…">${esc(cur.body)}</textarea>
              <div id="csNotePreview" class="cs-md-preview">${renderMarkdown(cur.body)}</div>
            </div>
            <small id="csNoteStats" style="color:var(--muted);">${words} words · ${chars} chars · ~${readMin} min read</small>
          ` : `<p style="color:var(--muted);">No notes yet. Click "+ New Note".</p>`}
        </div>
      `;

      host.querySelectorAll("[data-nid]").forEach((b) => {
        b.addEventListener("click", () => {
          activeId = b.dataset.nid;
          draw();
        });
      });
      host.querySelector("#csNewNoteBtn")?.addEventListener("click", () => {
        const id = `n-${Date.now()}`;
        notes.unshift({ id, title: `Note ${notes.length + 1}`, tag: "Draft", body: "# New Note\nStart typing…" });
        activeId = id;
        writeJson(NOTES_KEY, notes);
        draw();
      });
      host.querySelector("#csDelNoteBtn")?.addEventListener("click", () => {
        if (!cur) return;
        const idx = notes.findIndex((n) => n.id === cur.id);
        if (idx >= 0) notes.splice(idx, 1);
        activeId = notes[0]?.id || "";
        writeJson(NOTES_KEY, notes);
        draw();
      });
      host.querySelector("#csExportMdBtn")?.addEventListener("click", () => {
        if (!cur) return;
        const blob = new Blob([`# ${cur.title}\n\n${cur.body}`], { type: "text/markdown" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `${(cur.title || "note").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.md`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      });
      host.querySelector("#csNoteTitle")?.addEventListener("input", (e) => {
        if (!cur) return;
        cur.title = e.target.value;
        writeJson(NOTES_KEY, notes);
      });
      host.querySelector("#csNoteTag")?.addEventListener("input", (e) => {
        if (!cur) return;
        cur.tag = e.target.value;
        writeJson(NOTES_KEY, notes);
      });
      host.querySelector("#csNoteBody")?.addEventListener("input", (e) => {
        if (!cur) return;
        cur.body = e.target.value;
        writeJson(NOTES_KEY, notes);
        const prev = host.querySelector("#csNotePreview");
        if (prev) prev.innerHTML = renderMarkdown(cur.body);
        const w = cur.body.trim().split(/\s+/).filter(Boolean).length;
        const stEl = host.querySelector("#csNoteStats");
        if (stEl) stEl.textContent = `${w} words · ${cur.body.length} chars · ~${Math.max(1, Math.ceil(w / 200))} min read`;
      });
    };
    draw();
  };

  /* ------------------------------------------------------------------------
     2. Kanban Task & Goal Board
     ------------------------------------------------------------------------ */
  const renderKanbanTab = (host) => {
    const tasks = readJson(KANBAN_KEY, [
      { id: "t-1", title: "Explore ARRAI Music Studio", col: "todo", priority: "Medium" },
      { id: "t-2", title: "Customize Site Theme", col: "doing", priority: "High" },
      { id: "t-3", title: "Claim Daily Streak XP", col: "done", priority: "Low" },
    ]);

    const draw = () => {
      const cols = [
        { key: "todo", label: "📋 To Do" },
        { key: "doing", label: "⚡ In Progress" },
        { key: "done", label: "✅ Done" },
      ];
      const donePct = tasks.length ? Math.round((tasks.filter((t) => t.col === "done").length / tasks.length) * 100) : 0;

      host.innerHTML = `
        <div class="cs-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <strong>✅ Personal Kanban &amp; Goal Board (${donePct}% Complete)</strong>
            <form id="csKanbanAddForm" style="display:flex;gap:6px;flex-wrap:wrap;">
              <input id="csTaskTitle" class="cs-input" placeholder="New task…" required style="width:180px;" />
              <select id="csTaskPrio" class="cs-select" style="width:105px;">
                <option value="High">🔥 High</option>
                <option value="Medium" selected>⚡ Med</option>
                <option value="Low">🌱 Low</option>
              </select>
              <button type="submit" class="cs-btn primary">＋ Add</button>
            </form>
          </div>
          <div style="height:6px;border-radius:999px;background:rgba(255,255,255,0.08);overflow:hidden;">
            <div style="width:${donePct}%;height:100%;background:linear-gradient(90deg,#06b6d4,#34d399);"></div>
          </div>
          <div class="cs-grid-3">
            ${cols.map((c) => {
              const items = tasks.filter((t) => t.col === c.key);
              return `
                <div class="cs-kanban-col">
                  <strong style="font-size:0.84rem;color:#a5f3fc;">${c.label} (${items.length})</strong>
                  ${items.map((t) => `
                    <div class="cs-task-item">
                      <div style="display:flex;justify-content:space-between;gap:6px;">
                        <span style="font-size:0.82rem;font-weight:600;">${esc(t.title)}</span>
                        <small style="color:${t.priority === "High" ? "#fb7185" : t.priority === "Medium" ? "#fbbf24" : "#34d399"};">${esc(t.priority)}</small>
                      </div>
                      <div style="display:flex;gap:4px;flex-wrap:wrap;">
                        ${c.key !== "todo" ? `<button type="button" class="cs-btn mv-task" data-tid="${esc(t.id)}" data-to="todo" style="padding:3px 7px;font-size:0.7rem;">← To Do</button>` : ""}
                        ${c.key !== "doing" ? `<button type="button" class="cs-btn mv-task" data-tid="${esc(t.id)}" data-to="doing" style="padding:3px 7px;font-size:0.7rem;">⚡ Doing</button>` : ""}
                        ${c.key !== "done" ? `<button type="button" class="cs-btn mv-task" data-tid="${esc(t.id)}" data-to="done" style="padding:3px 7px;font-size:0.7rem;">✓ Done</button>` : ""}
                        <button type="button" class="cs-btn del-task" data-tid="${esc(t.id)}" style="padding:3px 7px;font-size:0.7rem;margin-left:auto;">✕</button>
                      </div>
                    </div>
                  `).join("") || `<small style="color:var(--muted);">Empty</small>`}
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;

      host.querySelector("#csKanbanAddForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const title = host.querySelector("#csTaskTitle")?.value.trim();
        const priority = host.querySelector("#csTaskPrio")?.value || "Medium";
        if (!title) return;
        tasks.unshift({ id: `t-${Date.now()}`, title, col: "todo", priority });
        writeJson(KANBAN_KEY, tasks);
        draw();
      });
      host.querySelectorAll(".mv-task").forEach((b) => {
        b.addEventListener("click", () => {
          const item = tasks.find((x) => x.id === b.dataset.tid);
          if (item) item.col = b.dataset.to;
          writeJson(KANBAN_KEY, tasks);
          draw();
        });
      });
      host.querySelectorAll(".del-task").forEach((b) => {
        b.addEventListener("click", () => {
          const idx = tasks.findIndex((x) => x.id === b.dataset.tid);
          if (idx >= 0) tasks.splice(idx, 1);
          writeJson(KANBAN_KEY, tasks);
          draw();
        });
      });
    };
    draw();
  };

  /* ------------------------------------------------------------------------
     3. World Clock, Stopwatch & Countdown Timer
     ------------------------------------------------------------------------ */
  let clockInterval = null;
  let swRunning = false;
  let swElapsed = 0;
  let swStartTs = 0;
  let laps = [];
  let cdRunning = false;
  let cdLeft = 300;

  const renderClocksTab = (host) => {
    if (clockInterval) clearInterval(clockInterval);
    const zones = [
      { label: "🇮🇳 India (IST)", tz: "Asia/Kolkata" },
      { label: "🇵🇰 Pakistan (PKT)", tz: "Asia/Karachi" },
      { label: "🇬🇧 London (UTC/GMT)", tz: "Europe/London" },
      { label: "🇺🇸 New York (EST)", tz: "America/New_York" },
      { label: "🇯🇵 Tokyo (JST)", tz: "Asia/Tokyo" },
      { label: "🇦🇪 Dubai (GST)", tz: "Asia/Dubai" },
    ];

    const fmtMs = (ms) => {
      const totalSec = Math.floor(ms / 1000);
      const m = Math.floor(totalSec / 60);
      const s = totalSec % 60;
      const cs = Math.floor((ms % 1000) / 10);
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
    };

    host.innerHTML = `
      <div class="cs-card">
        <strong>🌍 Live World Clocks</strong>
        <div class="cs-grid-3" id="csWorldClockGrid">
          ${zones.map((z, i) => `
            <div class="cs-task-item">
              <small style="color:var(--muted);">${z.label}</small>
              <strong id="csTz-${i}" style="font-size:1.1rem;color:#67e8f9;">--:--:--</strong>
            </div>
          `).join("")}
        </div>
      </div>
      <div class="cs-grid-2">
        <div class="cs-card">
          <strong>⏱️ Precision Stopwatch</strong>
          <div id="csSwDisplay" style="font-size:1.8rem;font-weight:700;color:#fbbf24;">${fmtMs(swElapsed)}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" id="csSwToggle" class="cs-btn primary">${swRunning ? "⏸ Pause" : "▶ Start"}</button>
            <button type="button" id="csSwLap" class="cs-btn">🏁 Lap</button>
            <button type="button" id="csSwReset" class="cs-btn">↻ Reset</button>
          </div>
          <div id="csSwLaps" style="max-height:90px;overflow-y:auto;font-size:0.78rem;color:var(--muted);">
            ${laps.map((l, idx) => `<div>Lap ${laps.length - idx}: ${esc(l)}</div>`).join("")}
          </div>
        </div>
        <div class="cs-card">
          <strong>⏳ Quick Countdown Timer</strong>
          <div id="csCdDisplay" style="font-size:1.8rem;font-weight:700;color:#34d399;">${Math.floor(cdLeft / 60)}:${String(cdLeft % 60).padStart(2, "0")}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="cs-btn cd-preset" data-sec="60">1m</button>
            <button type="button" class="cs-btn cd-preset" data-sec="300">5m</button>
            <button type="button" class="cs-btn cd-preset" data-sec="600">10m</button>
            <button type="button" id="csCdToggle" class="cs-btn primary">${cdRunning ? "⏸ Pause" : "▶ Start"}</button>
          </div>
        </div>
      </div>
    `;

    const tick = () => {
      if (!document.body.contains(host)) {
        clearInterval(clockInterval);
        return;
      }
      const now = new Date();
      zones.forEach((z, i) => {
        const el = host.querySelector(`#csTz-${i}`);
        if (el) {
          try {
            el.textContent = now.toLocaleTimeString("en-US", { timeZone: z.tz, hour12: true });
          } catch {}
        }
      });
      if (swRunning) {
        const cur = swElapsed + (Date.now() - swStartTs);
        const swEl = host.querySelector("#csSwDisplay");
        if (swEl) swEl.textContent = fmtMs(cur);
      }
    };
    tick();
    clockInterval = setInterval(tick, 100);

    host.querySelector("#csSwToggle")?.addEventListener("click", () => {
      if (swRunning) {
        swElapsed += Date.now() - swStartTs;
        swRunning = false;
      } else {
        swStartTs = Date.now();
        swRunning = true;
      }
      renderClocksTab(host);
    });
    host.querySelector("#csSwLap")?.addEventListener("click", () => {
      const cur = swRunning ? swElapsed + (Date.now() - swStartTs) : swElapsed;
      laps.unshift(fmtMs(cur));
      laps = laps.slice(0, 15);
      renderClocksTab(host);
    });
    host.querySelector("#csSwReset")?.addEventListener("click", () => {
      swRunning = false;
      swElapsed = 0;
      laps = [];
      renderClocksTab(host);
    });
    host.querySelectorAll(".cd-preset").forEach((b) => {
      b.addEventListener("click", () => {
        cdLeft = Number(b.dataset.sec || 300);
        cdRunning = false;
        renderClocksTab(host);
      });
    });
    host.querySelector("#csCdToggle")?.addEventListener("click", () => {
      cdRunning = !cdRunning;
      if (cdRunning) {
        const cdTick = setInterval(() => {
          if (!cdRunning) { clearInterval(cdTick); return; }
          cdLeft -= 1;
          const d = host.querySelector("#csCdDisplay");
          if (d) d.textContent = `${Math.floor(Math.max(0, cdLeft) / 60)}:${String(Math.max(0, cdLeft) % 60).padStart(2, "0")}`;
          if (cdLeft <= 0) {
            cdRunning = false;
            clearInterval(cdTick);
            window.cuteNotice?.("⏳ Countdown Complete!", "success");
          }
        }, 1000);
      }
      renderClocksTab(host);
    });
  };

  /* ------------------------------------------------------------------------
     4. Scientific, EMI/GST Finance & Unit Calculator
     ------------------------------------------------------------------------ */
  const renderCalcTab = (host) => {
    let expr = "0";
    host.innerHTML = `
      <div class="cs-grid-2">
        <div class="cs-card">
          <strong>🧮 Smart Calculator</strong>
          <input id="csCalcOut" class="cs-input" value="0" readonly style="text-align:right;font-size:1.3rem;font-weight:700;color:#67e8f9;" />
          <div class="cs-calc-grid">
            ${["7","8","9","/","4","5","6","*","1","2","3","-","0",".","C","+"].map((k) => `<button type="button" class="cs-calc-key ${["/","*","-","+"].includes(k) ? "op" : ""}" data-ck="${k}">${k}</button>`).join("")}
            <button type="button" class="cs-calc-key op" data-ck="(">(</button>
            <button type="button" class="cs-calc-key op" data-ck=")">)</button>
            <button type="button" class="cs-calc-key op" data-ck="DEL">⌫</button>
            <button type="button" class="cs-calc-key eq" data-ck="=">=</button>
          </div>
        </div>
        <div class="cs-card">
          <strong>💰 Loan EMI &amp; GST Calculator</strong>
          <input id="csEmiAmt" type="number" class="cs-input" value="100000" placeholder="Principal / Amount (₹)" />
          <div style="display:flex;gap:6px;">
            <input id="csEmiRate" type="number" step="0.1" class="cs-input" value="9.5" placeholder="Rate %" />
            <input id="csEmiMonths" type="number" class="cs-input" value="12" placeholder="Months" />
          </div>
          <button type="button" id="csCalcEmiBtn" class="cs-btn primary">Calculate EMI &amp; 18% GST</button>
          <div id="csEmiOut" style="font-size:0.84rem;color:#a5f3fc;"></div>
        </div>
      </div>
      <div class="cs-card">
        <strong>📏 Instant Unit Converter</strong>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <input id="csUnitVal" type="number" class="cs-input" value="1" style="width:110px;" />
          <select id="csUnitType" class="cs-select" style="flex:1;min-width:180px;">
            <option value="km_mi">Kilometers → Miles</option>
            <option value="mi_km">Miles → Kilometers</option>
            <option value="c_f">Celsius (°C) → Fahrenheit (°F)</option>
            <option value="f_c">Fahrenheit (°F) → Celsius (°C)</option>
            <option value="kg_lb">Kilograms → Pounds</option>
            <option value="gb_mb">Gigabytes (GB) → Megabytes (MB)</option>
          </select>
          <strong id="csUnitRes" style="color:#34d399;">= 0.6214 miles</strong>
        </div>
      </div>
    `;

    const outEl = host.querySelector("#csCalcOut");
    host.querySelectorAll("[data-ck]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const k = btn.dataset.ck;
        if (k === "C") expr = "0";
        else if (k === "DEL") expr = expr.length > 1 ? expr.slice(0, -1) : "0";
        else if (k === "=") {
          try {
            if (/^[0-9+\-*/().\s]+$/.test(expr)) {
              const val = Function(`"use strict"; return (${expr});`)();
              expr = Number.isFinite(val) ? String(Number(val.toFixed(6))) : "Error";
            }
          } catch {
            expr = "Error";
          }
        } else {
          expr = expr === "0" || expr === "Error" ? k : expr + k;
        }
        if (outEl) outEl.value = expr;
      });
    });

    const calcEmi = () => {
      const p = Number(host.querySelector("#csEmiAmt")?.value || 0);
      const rAnn = Number(host.querySelector("#csEmiRate")?.value || 0);
      const n = Math.max(1, Number(host.querySelector("#csEmiMonths")?.value || 1));
      const r = rAnn / 12 / 100;
      const emi = r > 0 ? (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : p / n;
      const gst18 = p * 0.18;
      const el = host.querySelector("#csEmiOut");
      if (el) {
        el.innerHTML = `Monthly EMI: <strong>₹${Math.round(emi).toLocaleString()}</strong><br />Total Payable: ₹${Math.round(emi * n).toLocaleString()}<br />18% GST on ₹${p.toLocaleString()}: ₹${Math.round(gst18).toLocaleString()} (Total ₹${Math.round(p + gst18).toLocaleString()})`;
      }
    };
    host.querySelector("#csCalcEmiBtn")?.addEventListener("click", calcEmi);
    calcEmi();

    const updateUnit = () => {
      const v = Number(host.querySelector("#csUnitVal")?.value || 0);
      const t = host.querySelector("#csUnitType")?.value;
      let res = "";
      if (t === "km_mi") res = `${(v * 0.621371).toFixed(4)} miles`;
      else if (t === "mi_km") res = `${(v * 1.60934).toFixed(4)} km`;
      else if (t === "c_f") res = `${(v * 9 / 5 + 32).toFixed(2)} °F`;
      else if (t === "f_c") res = `${(((v - 32) * 5) / 9).toFixed(2)} °C`;
      else if (t === "kg_lb") res = `${(v * 2.20462).toFixed(3)} lbs`;
      else if (t === "gb_mb") res = `${(v * 1024).toLocaleString()} MB`;
      const el = host.querySelector("#csUnitRes");
      if (el) el.textContent = `= ${res}`;
    };
    host.querySelector("#csUnitVal")?.addEventListener("input", updateUnit);
    host.querySelector("#csUnitType")?.addEventListener("change", updateUnit);
  };

  /* ------------------------------------------------------------------------
     5. CSS Gradient & Color Studio
     ------------------------------------------------------------------------ */
  const renderGradientTab = (host) => {
    let c1 = "#06b6d4";
    let c2 = "#6366f1";
    let angle = 135;
    const saved = readJson(GRADIENTS_KEY, []);

    const draw = () => {
      const cssStr = `linear-gradient(${angle}deg, ${c1}, ${c2})`;
      host.innerHTML = `
        <div class="cs-card">
          <strong>🎨 CSS Gradient &amp; Palette Studio</strong>
          <div id="csGradPreview" style="height:110px;border-radius:14px;background:${cssStr};border:1px solid rgba(255,255,255,0.2);"></div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
            <label style="font-size:0.8rem;">Color 1 <input id="csGradC1" type="color" value="${c1}" /></label>
            <label style="font-size:0.8rem;">Color 2 <input id="csGradC2" type="color" value="${c2}" /></label>
            <label style="font-size:0.8rem;flex:1;">Angle (${angle}°) <input id="csGradAng" type="range" min="0" max="360" value="${angle}" /></label>
          </div>
          <code id="csGradCode" style="padding:8px;border-radius:8px;background:rgba(0,0,0,0.45);font-size:0.8rem;">background: ${cssStr};</code>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" id="csCopyGrad" class="cs-btn primary">📋 Copy CSS</button>
            <button type="button" id="csRandGrad" class="cs-btn">🎲 Randomize</button>
            <button type="button" id="csSaveGrad" class="cs-btn">💾 Save Swatch</button>
          </div>
          ${saved.length ? `<div style="display:flex;gap:8px;flex-wrap:wrap;">${saved.map((g, i) => `<button type="button" class="cs-btn pick-grad" data-gi="${i}" style="background:${esc(g)};width:42px;height:28px;"></button>`).join("")}</div>` : ""}
        </div>
      `;
      host.querySelector("#csGradC1")?.addEventListener("input", (e) => { c1 = e.target.value; draw(); });
      host.querySelector("#csGradC2")?.addEventListener("input", (e) => { c2 = e.target.value; draw(); });
      host.querySelector("#csGradAng")?.addEventListener("input", (e) => { angle = Number(e.target.value); draw(); });
      host.querySelector("#csCopyGrad")?.addEventListener("click", () => {
        navigator.clipboard?.writeText(`background: ${cssStr};`);
        window.cuteNotice?.("Gradient CSS copied! 🎨", "success");
      });
      host.querySelector("#csRandGrad")?.addEventListener("click", () => {
        const rnd = () => `#${Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, "0")}`;
        c1 = rnd();
        c2 = rnd();
        angle = Math.floor(Math.random() * 360);
        draw();
      });
      host.querySelector("#csSaveGrad")?.addEventListener("click", () => {
        saved.unshift(cssStr);
        writeJson(GRADIENTS_KEY, saved.slice(0, 12));
        draw();
      });
    };
    draw();
  };

  /* ------------------------------------------------------------------------
     Public Mount API
     ------------------------------------------------------------------------ */
  window.arraiCreatorSuite = {
    mount(container) {
      if (!container) return;
      injectStyles();
      let active = "notes";
      const render = () => {
        container.innerHTML = `
          <div class="cs-wrap">
            <div class="cs-tabs">
              <button type="button" class="cs-tab ${active === "notes" ? "is-active" : ""}" data-cst="notes">📝 Notes &amp; MD</button>
              <button type="button" class="cs-tab ${active === "kanban" ? "is-active" : ""}" data-cst="kanban">✅ Kanban</button>
              <button type="button" class="cs-tab ${active === "clocks" ? "is-active" : ""}" data-cst="clocks">⏱️ Clocks &amp; Timer</button>
              <button type="button" class="cs-tab ${active === "calc" ? "is-active" : ""}" data-cst="calc">🧮 Calculator</button>
              <button type="button" class="cs-tab ${active === "grad" ? "is-active" : ""}" data-cst="grad">🎨 Gradients</button>
            </div>
            <div id="csTabBody"></div>
          </div>
        `;
        container.querySelectorAll("[data-cst]").forEach((b) => {
          b.addEventListener("click", () => {
            active = b.dataset.cst;
            render();
          });
        });
        const body = container.querySelector("#csTabBody");
        if (active === "notes") renderNotesTab(body);
        else if (active === "kanban") renderKanbanTab(body);
        else if (active === "clocks") renderClocksTab(body);
        else if (active === "calc") renderCalcTab(body);
        else renderGradientTab(body);
      };
      render();
    },
  };
})();
