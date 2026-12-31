/* ==========================================================================
   ARRAI Smart Tools, Dictionary, Wiki Lookup & Study Deck (arrai-ai-copilot.js)
   Dictionary & Wikipedia Instant Lookup, JSON/Base64/UUID Dev Utils,
   Spaced-Repetition Flashcards & Daily Habit Tracker
   ========================================================================== */
(() => {
  "use strict";

  const DECK_KEY = "arrai_study_flashcards_v1";
  const HABIT_KEY = "arrai_daily_habits_v1";
  const readJson = (k, fb) => {
    try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; }
  };
  const writeJson = (k, v) => {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
  };
  const esc = (s) => {
    const d = document.createElement("div");
    d.textContent = String(s || "");
    return d.innerHTML;
  };

  window.arraiSmartTools = {
    mount(container) {
      if (!container) return;
      let active = "lookup";

      const render = () => {
        container.innerHTML = `
          <div style="display:grid;gap:12px;">
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="arrai-hub-tab ${active === "lookup" ? "is-active" : ""}" data-stt="lookup">🔍 Wiki &amp; Dictionary</button>
              <button type="button" class="arrai-hub-tab ${active === "cards" ? "is-active" : ""}" data-stt="cards">📚 Flashcards</button>
              <button type="button" class="arrai-hub-tab ${active === "habits" ? "is-active" : ""}" data-stt="habits">📅 Habit Tracker</button>
              <button type="button" class="arrai-hub-tab ${active === "dev" ? "is-active" : ""}" data-stt="dev">🧰 Dev Utils</button>
            </div>
            <div id="stBody"></div>
          </div>
        `;
        container.querySelectorAll("[data-stt]").forEach((b) => {
          b.addEventListener("click", () => { active = b.dataset.stt; render(); });
        });

        const body = container.querySelector("#stBody");
        if (active === "lookup") {
          body.innerHTML = `
            <div style="padding:12px;border-radius:14px;background:rgba(15,23,42,0.75);border:1px solid rgba(255,255,255,0.1);display:grid;gap:10px;">
              <strong>🔍 Instant Knowledge &amp; Dictionary Lookup</strong>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <input id="stQuery" placeholder="Ask any topic or word (e.g. Quantum, Bollywood, Serendipity)…" style="flex:1;min-width:180px;padding:8px 10px;border-radius:10px;background:rgba(0,0,0,0.4);color:#fff;border:1px solid rgba(255,255,255,0.18);" />
                <button type="button" id="stSearchBtn" class="button primary" style="padding:8px 14px;font-size:0.8rem;">Search</button>
              </div>
              <div id="stLookupOut" style="font-size:0.85rem;color:#e2e8f0;line-height:1.6;"></div>
            </div>
          `;
          const runLookup = async () => {
            const q = body.querySelector("#stQuery")?.value.trim();
            const out = body.querySelector("#stLookupOut");
            if (!q || !out) return;
            out.textContent = "Looking up…";
            try {
              const [wikiRes, dictRes] = await Promise.allSettled([
                fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(q)}`).then((r) => (r.ok ? r.json() : null)),
                fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(q.split(/\s+/)[0])}`).then((r) => (r.ok ? r.json() : null)),
              ]);
              let html = "";
              if (wikiRes.status === "fulfilled" && wikiRes.value?.extract) {
                html += `<p style="margin:0 0 8px;"><strong style="color:#67e8f9;">📖 ${esc(wikiRes.value.title)}:</strong> ${esc(wikiRes.value.extract)}</p>`;
              }
              if (dictRes.status === "fulfilled" && Array.isArray(dictRes.value) && dictRes.value[0]?.meanings?.[0]) {
                const def = dictRes.value[0].meanings[0].definitions?.[0]?.definition;
                if (def) html += `<p style="margin:0;"><strong style="color:#fbbf24;">📘 Definition:</strong> ${esc(def)}</p>`;
              }
              out.innerHTML = html || `No summary found for "${esc(q)}".`;
            } catch {
              out.textContent = "Could not fetch lookup right now.";
            }
          };
          body.querySelector("#stSearchBtn")?.addEventListener("click", runLookup);
          body.querySelector("#stQuery")?.addEventListener("keydown", (e) => { if (e.key === "Enter") runLookup(); });
        } else if (active === "cards") {
          const cards = readJson(DECK_KEY, [
            { q: "What does HTTP 200 mean?", a: "OK — Request succeeded!", mastered: false },
            { q: "Capital of India?", a: "New Delhi", mastered: true },
          ]);
          let idx = 0;
          let flipped = false;
          const drawCards = () => {
            const c = cards[idx];
            body.innerHTML = `
              <div style="padding:12px;border-radius:14px;background:rgba(15,23,42,0.75);border:1px solid rgba(255,255,255,0.1);display:grid;gap:10px;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <strong>📚 Study Flashcards (${cards.length})</strong>
                  <button type="button" id="stAddCard" class="arrai-hub-tab is-active">＋ Add Card</button>
                </div>
                ${c ? `
                  <div id="stCardBox" style="padding:24px;border-radius:14px;background:rgba(2,6,23,0.7);border:1px solid rgba(103,232,249,0.35);text-align:center;cursor:pointer;">
                    <small style="color:var(--muted);display:block;margin-bottom:6px;">${flipped ? "ANSWER" : "QUESTION (Tap to Flip)"}</small>
                    <strong style="font-size:1.05rem;">${esc(flipped ? c.a : c.q)}</strong>
                  </div>
                  <div style="display:flex;gap:8px;justify-content:center;">
                    <button type="button" id="stPrevCard" class="arrai-hub-tab">◀ Prev</button>
                    <button type="button" id="stNextCard" class="arrai-hub-tab">Next ▶</button>
                  </div>
                ` : `<p style="color:var(--muted);">No flashcards yet.</p>`}
              </div>
            `;
            body.querySelector("#stCardBox")?.addEventListener("click", () => { flipped = !flipped; drawCards(); });
            body.querySelector("#stPrevCard")?.addEventListener("click", () => { flipped = false; idx = (idx - 1 + cards.length) % cards.length; drawCards(); });
            body.querySelector("#stNextCard")?.addEventListener("click", () => { flipped = false; idx = (idx + 1) % cards.length; drawCards(); });
            body.querySelector("#stAddCard")?.addEventListener("click", () => {
              const q = prompt("Question:");
              const a = q ? prompt("Answer:") : "";
              if (!q || !a) return;
              cards.unshift({ q: q.trim(), a: a.trim(), mastered: false });
              writeJson(DECK_KEY, cards);
              idx = 0;
              flipped = false;
              drawCards();
            });
          };
          drawCards();
        } else if (active === "habits") {
          const habits = readJson(HABIT_KEY, [
            { name: "💧 Drink 2L Water", done: false },
            { name: "🎧 Listen / Relax 15m", done: true },
            { name: "📖 Read 10 Pages", done: false },
          ]);
          const drawHabits = () => {
            body.innerHTML = `
              <div style="padding:12px;border-radius:14px;background:rgba(15,23,42,0.75);border:1px solid rgba(255,255,255,0.1);display:grid;gap:8px;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <strong>📅 Daily Habit Tracker</strong>
                  <button type="button" id="stAddHabit" class="arrai-hub-tab is-active">＋ Add Habit</button>
                </div>
                ${habits.map((h, i) => `
                  <label style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,0.04);cursor:pointer;">
                    <span><input type="checkbox" class="st-hchk" data-hi="${i}" ${h.done ? "checked" : ""} /> ${esc(h.name)}</span>
                    <button type="button" class="arrai-hub-tab st-hdel" data-hi="${i}">✕</button>
                  </label>
                `).join("")}
              </div>
            `;
            body.querySelectorAll(".st-hchk").forEach((c) => {
              c.addEventListener("change", () => { habits[Number(c.dataset.hi)].done = c.checked; writeJson(HABIT_KEY, habits); });
            });
            body.querySelectorAll(".st-hdel").forEach((b) => {
              b.addEventListener("click", () => { habits.splice(Number(b.dataset.hi), 1); writeJson(HABIT_KEY, habits); drawHabits(); });
            });
            body.querySelector("#stAddHabit")?.addEventListener("click", () => {
              const name = prompt("Habit name:");
              if (!name?.trim()) return;
              habits.push({ name: name.trim(), done: false });
              writeJson(HABIT_KEY, habits);
              drawHabits();
            });
          };
          drawHabits();
        } else {
          body.innerHTML = `
            <div style="padding:12px;border-radius:14px;background:rgba(15,23,42,0.75);border:1px solid rgba(255,255,255,0.1);display:grid;gap:8px;">
              <strong>🧰 Developer &amp; Text Utilities</strong>
              <textarea id="stDevIn" rows="4" placeholder="Paste JSON or text to format / Base64 encode…" style="width:100%;box-sizing:border-box;padding:8px;border-radius:8px;background:rgba(0,0,0,0.4);color:#fff;border:1px solid rgba(255,255,255,0.16);"></textarea>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" id="stJsonFmt" class="arrai-hub-tab is-active">Format JSON</button>
                <button type="button" id="stB64Enc" class="arrai-hub-tab">Base64 Encode</button>
                <button type="button" id="stB64Dec" class="arrai-hub-tab">Base64 Decode</button>
                <button type="button" id="stUuidGen" class="arrai-hub-tab">New UUID</button>
              </div>
            </div>
          `;
          const inp = body.querySelector("#stDevIn");
          body.querySelector("#stJsonFmt")?.addEventListener("click", () => {
            try { inp.value = JSON.stringify(JSON.parse(inp.value), null, 2); } catch { window.cuteNotice?.("Invalid JSON", "error"); }
          });
          body.querySelector("#stB64Enc")?.addEventListener("click", () => {
            try { inp.value = btoa(unescape(encodeURIComponent(inp.value))); } catch {}
          });
          body.querySelector("#stB64Dec")?.addEventListener("click", () => {
            try { inp.value = decodeURIComponent(escape(atob(inp.value))); } catch { window.cuteNotice?.("Invalid Base64", "error"); }
          });
          body.querySelector("#stUuidGen")?.addEventListener("click", () => {
            inp.value = crypto.randomUUID();
          });
        }
      };
      render();
    },
  };
})();
