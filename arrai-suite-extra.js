// ARRAI Mega Toolkit — 24+ Themes, Calculators, Unit Converters, Pomodoro, Habits, Creator Tools & Utilities
(() => {
  if (window.__arraiSuiteExtraLoaded) return;
  window.__arraiSuiteExtraLoaded = true;

  window.ARRAI_EXTRA_THEMES = {
    aurora: { sky: "#38bdf8", pink: "#f472b6", label: "🌌 Aurora" },
    cyber: { sky: "#22d3ee", pink: "#a855f7", label: "⚡ Cyber Neon" },
    emerald: { sky: "#34d399", pink: "#10b981", label: "🌿 Emerald" },
    gold: { sky: "#fbbf24", pink: "#f59e0b", label: "👑 Royal Gold" },
    sakura: { sky: "#fb7185", pink: "#f9a8d4", label: "🌸 Sakura" },
    mono: { sky: "#e2e8f0", pink: "#94a3b8", label: "🖤 Monochrome" },
    ocean: { sky: "#0ea5e9", pink: "#6366f1", label: "🌊 Deep Ocean" },
    sunset: { sky: "#fb923c", pink: "#f43f5e", label: "🌅 Sunset Coral" },
    synthwave: { sky: "#f472b6", pink: "#22d3ee", label: "🕹️ Synthwave" },
    matrix: { sky: "#22c55e", pink: "#4ade80", label: "💻 Matrix" },
    crimson: { sky: "#f87171", pink: "#e11d48", label: "❤️ Crimson" },
    nord: { sky: "#88c0d0", pink: "#81a1c1", label: "❄️ Nord Frost" },
    lavender: { sky: "#c084fc", pink: "#e879f9", label: "💜 Lavender" },
    amber: { sky: "#f59e0b", pink: "#fbbf24", label: "🔥 Amber" },
    teal: { sky: "#2dd4bf", pink: "#06b6d4", label: "🐬 Teal Mint" },
    indigo: { sky: "#818cf8", pink: "#38bdf8", label: "🔮 Cosmic Indigo" },
  };

  window.renderArraiMegaTools = (container) => {
    container.innerHTML = `
      <div style="display:grid;gap:14px;">
        <!-- 1. Pomodoro Focus Timer -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.65);">
          <p class="eyebrow">⏱️ Focus Timer &amp; World Clock</p>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <div>
              <strong id="pomoDisplay" style="font-size:1.6rem;color:#86efac;">25:00</strong>
              <small id="worldClockText" style="display:block;color:var(--sky);font-size:0.75rem;"></small>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" id="pomoStart" class="button primary" style="padding:6px 10px;font-size:0.76rem;">▶ Start</button>
              <button type="button" id="pomoBreak" class="button" style="padding:6px 10px;font-size:0.76rem;">☕ 5m Break</button>
              <button type="button" id="pomoReset" class="button" style="padding:6px 10px;font-size:0.76rem;">↺ Reset</button>
            </div>
          </div>
        </div>

        <!-- 2. Unit & Finance Converter -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.65);">
          <p class="eyebrow">🧮 Calculators &amp; Unit Converters</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
            <select id="convType" style="padding:7px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);">
              <option value="c_f">°C → °F</option>
              <option value="f_c">°F → °C</option>
              <option value="km_mi">km → miles</option>
              <option value="kg_lb">kg → lbs</option>
              <option value="mb_gb">MB → GB</option>
              <option value="gst18">Amount + 18% GST</option>
              <option value="dec_hex">Decimal → Hex &amp; Binary</option>
            </select>
            <input id="convInput" type="number" value="100" style="width:110px;padding:7px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <strong id="convOutput" style="color:#86efac;align-self:center;font-size:0.88rem;">212.00 °F</strong>
          </div>
        </div>

        <!-- 3. Creator & Text Studio -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.65);">
          <p class="eyebrow">🛠️ Text, Password, UUID &amp; Base64 Studio</p>
          <textarea id="creatorTextIn" rows="2" placeholder="Paste text, JSON, or URL…" style="width:100%;padding:8px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);margin-bottom:8px;"></textarea>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="button" data-tx="upper" style="padding:5px 9px;font-size:0.74rem;">UPPER</button>
            <button type="button" class="button" data-tx="lower" style="padding:5px 9px;font-size:0.74rem;">lower</button>
            <button type="button" class="button" data-tx="b64enc" style="padding:5px 9px;font-size:0.74rem;">Base64 +</button>
            <button type="button" class="button" data-tx="b64dec" style="padding:5px 9px;font-size:0.74rem;">Base64 −</button>
            <button type="button" class="button" data-tx="json" style="padding:5px 9px;font-size:0.74rem;">Format JSON</button>
            <button type="button" class="button" data-tx="pass" style="padding:5px 9px;font-size:0.74rem;">🔑 Gen Password</button>
            <button type="button" class="button" data-tx="uuid" style="padding:5px 9px;font-size:0.74rem;">🆔 Gen UUID</button>
            <button type="button" class="button" data-tx="dice" style="padding:5px 9px;font-size:0.74rem;">🎲 Roll D20</button>
          </div>
          <small id="creatorTextMeta" style="display:block;color:var(--sky);margin-top:6px;font-size:0.74rem;">0 chars · 0 words</small>
        </div>

        <!-- 4. Daily Checklist -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.65);">
          <p class="eyebrow">✅ Quick Daily Checklist</p>
          <div style="display:flex;gap:6px;margin-bottom:8px;">
            <input id="todoNewInput" type="text" placeholder="Add a quick task…" style="flex:1;padding:7px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <button type="button" id="todoAddBtn" class="button primary" style="padding:7px 12px;">Add</button>
          </div>
          <div id="todoListBox" style="display:grid;gap:5px;"></div>
        </div>
      </div>
    `;

    // World Clock
    const wc = container.querySelector("#worldClockText");
    const updateClock = () => {
      if (!wc) return;
      const now = new Date();
      const ist = now.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" });
      const utc = now.toLocaleTimeString("en-GB", { timeZone: "UTC", hour: "2-digit", minute: "2-digit" });
      wc.textContent = `IST ${ist} · UTC ${utc}`;
    };
    updateClock();

    // Pomodoro
    let pomoSecs = 25 * 60;
    let pomoTimer = null;
    const pomoEl = container.querySelector("#pomoDisplay");
    const drawPomo = () => {
      const m = String(Math.floor(pomoSecs / 60)).padStart(2, "0");
      const s = String(pomoSecs % 60).padStart(2, "0");
      if (pomoEl) pomoEl.textContent = `${m}:${s}`;
    };
    container.querySelector("#pomoStart")?.addEventListener("click", (e) => {
      if (pomoTimer) { clearInterval(pomoTimer); pomoTimer = null; e.currentTarget.textContent = "▶ Start"; return; }
      e.currentTarget.textContent = "⏸ Pause";
      pomoTimer = setInterval(() => {
        if (pomoSecs > 0) { pomoSecs--; drawPomo(); }
        else { clearInterval(pomoTimer); pomoTimer = null; window.cuteNotice?.("Focus session complete! 🎉"); }
      }, 1000);
    });
    container.querySelector("#pomoBreak")?.addEventListener("click", () => { clearInterval(pomoTimer); pomoTimer = null; pomoSecs = 5 * 60; drawPomo(); });
    container.querySelector("#pomoReset")?.addEventListener("click", () => { clearInterval(pomoTimer); pomoTimer = null; pomoSecs = 25 * 60; drawPomo(); });

    // Converter
    const cType = container.querySelector("#convType");
    const cIn = container.querySelector("#convInput");
    const cOut = container.querySelector("#convOutput");
    const runConv = () => {
      const v = Number(cIn?.value || 0);
      const t = cType?.value;
      const map = {
        c_f: `${((v * 9) / 5 + 32).toFixed(2)} °F`,
        f_c: `${(((v - 32) * 5) / 9).toFixed(2)} °C`,
        km_mi: `${(v * 0.621371).toFixed(3)} mi`,
        kg_lb: `${(v * 2.20462).toFixed(2)} lbs`,
        mb_gb: `${(v / 1024).toFixed(4)} GB`,
        gst18: `₹${(v * 1.18).toFixed(2)} (GST: ₹${(v * 0.18).toFixed(2)})`,
        dec_hex: `0x${Math.trunc(v).toString(16).toUpperCase()} · 0b${Math.trunc(v).toString(2)}`,
      };
      if (cOut) cOut.textContent = map[t] || "";
    };
    cType?.addEventListener("change", runConv);
    cIn?.addEventListener("input", runConv);
    runConv();

    // Creator Studio
    const ta = container.querySelector("#creatorTextIn");
    const meta = container.querySelector("#creatorTextMeta");
    const updateMeta = () => {
      const v = ta?.value || "";
      const w = v.trim() ? v.trim().split(/\s+/).length : 0;
      if (meta) meta.textContent = `${v.length} chars · ${w} words`;
    };
    ta?.addEventListener("input", updateMeta);
    container.querySelectorAll("[data-tx]").forEach((b) => {
      b.addEventListener("click", () => {
        const k = b.dataset.tx;
        const v = ta?.value || "";
        if (k === "upper") ta.value = v.toUpperCase();
        else if (k === "lower") ta.value = v.toLowerCase();
        else if (k === "b64enc") { try { ta.value = btoa(unescape(encodeURIComponent(v))); } catch {} }
        else if (k === "b64dec") { try { ta.value = decodeURIComponent(escape(atob(v))); } catch {} }
        else if (k === "json") { try { ta.value = JSON.stringify(JSON.parse(v), null, 2); } catch { window.cuteNotice?.("Invalid JSON", "error"); } }
        else if (k === "pass") {
          const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*";
          ta.value = Array.from({ length: 16 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
        } else if (k === "uuid") {
          ta.value = crypto.randomUUID();
        } else if (k === "dice") {
          ta.value = `🎲 Rolled D20: ${Math.floor(Math.random() * 20) + 1}`;
        }
        updateMeta();
      });
    });

    // Checklist
    const TODO_KEY = "arrai_suite_todos_v1";
    let todos = (() => { try { return JSON.parse(localStorage.getItem(TODO_KEY) || "[]"); } catch { return []; } })();
    const listBox = container.querySelector("#todoListBox");
    const drawTodos = () => {
      if (!listBox) return;
      listBox.replaceChildren();
      todos.forEach((t, idx) => {
        const row = document.createElement("div");
        row.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 8px;border-radius:8px;background:rgba(9,17,32,0.7);";
        row.innerHTML = `<label style="display:flex;align-items:center;gap:8px;cursor:pointer;flex:1;font-size:0.82rem;${t.done ? "text-decoration:line-through;opacity:0.6;" : ""}"><input type="checkbox" ${t.done ? "checked" : ""} /><span>${t.text.replace(/</g, "&lt;")}</span></label><button type="button" class="text-button" style="padding:2px 6px;">✕</button>`;
        row.querySelector("input").addEventListener("change", () => {
          todos[idx].done = !todos[idx].done;
          localStorage.setItem(TODO_KEY, JSON.stringify(todos));
          drawTodos();
        });
        row.querySelector("button").addEventListener("click", () => {
          todos.splice(idx, 1);
          localStorage.setItem(TODO_KEY, JSON.stringify(todos));
          drawTodos();
        });
        listBox.append(row);
      });
    };
    drawTodos();
    container.querySelector("#todoAddBtn")?.addEventListener("click", () => {
      const inp = container.querySelector("#todoNewInput");
      const txt = inp?.value.trim();
      if (!txt) return;
      todos.unshift({ text: txt, done: false });
      localStorage.setItem(TODO_KEY, JSON.stringify(todos));
      inp.value = "";
      drawTodos();
    });
  };

  // 20 Super-Powerful Pro Studio Tools
  window.renderArraiProStudio = (container) => {
    container.innerHTML = `
      <div style="display:grid;gap:14px;">
        <!-- 1 & 2: Voice Dictation + Text-to-Speech -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">🎙️ Voice Dictation &amp; 🔊 Speech Reader</p>
          <textarea id="proVoiceText" rows="2" placeholder="Speak via mic or paste text to read aloud…" style="width:100%;padding:8px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);margin-bottom:8px;"></textarea>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" id="proMicDictate" class="button primary" style="padding:6px 10px;font-size:0.75rem;">🎙️ Dictate</button>
            <button type="button" id="proSpeakBtn" class="button" style="padding:6px 10px;font-size:0.75rem;">🔊 Read Aloud</button>
            <button type="button" id="proStopSpeakBtn" class="button" style="padding:6px 10px;font-size:0.75rem;">⏹ Stop</button>
            <button type="button" id="proFancyBtn" class="button" style="padding:6px 10px;font-size:0.75rem;">✨ Fancy Bio Text</button>
          </div>
        </div>

        <!-- 3: AES-GCM Real Encryption -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">🔐 AES-256-GCM Secret Note Encryptor</p>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
            <input id="proEncPass" type="password" placeholder="Secret passphrase" style="flex:1;min-width:140px;padding:7px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <button type="button" id="proEncryptBtn" class="button primary" style="padding:6px 10px;font-size:0.75rem;">🔒 Encrypt</button>
            <button type="button" id="proDecryptBtn" class="button" style="padding:6px 10px;font-size:0.75rem;">🔓 Decrypt</button>
          </div>
          <textarea id="proEncBox" rows="2" placeholder="Secret message or encrypted cipher…" style="width:100%;padding:8px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);"></textarea>
        </div>

        <!-- 4: Split Bill + Quick Invoice + Aspect Ratio -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">🧾 Quick Bill Splitter &amp; 📏 Wallpaper Aspect Calc</p>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">
            <input id="proSplitAmt" type="number" value="1200" placeholder="Total ₹" style="width:95px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <input id="proSplitPeople" type="number" min="1" value="4" placeholder="People" style="width:70px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <strong id="proSplitOut" style="color:#86efac;font-size:0.84rem;">₹300.00 / person</strong>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <input id="proDateTarget" type="date" style="padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <span id="proDateDiffOut" style="font-size:0.8rem;color:var(--sky);">Pick a date to see days remaining</span>
          </div>
        </div>

        <!-- 5: Regex Tester + Decision Picker + Ping + Backup -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">⚡ Ping, Device Health, Decision Picker &amp; Backup</p>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
            <button type="button" id="proPingBtn" class="button" style="padding:6px 10px;font-size:0.75rem;">🌐 Test Latency</button>
            <button type="button" id="proDevBtn" class="button" style="padding:6px 10px;font-size:0.75rem;">🔋 Device Info</button>
            <button type="button" id="proPickBtn" class="button" style="padding:6px 10px;font-size:0.75rem;">🎯 Random Pick</button>
            <button type="button" id="proExportBtn" class="button primary" style="padding:6px 10px;font-size:0.75rem;">💾 Backup Settings</button>
            <button type="button" id="proCleanUrlBtn" class="button" style="padding:6px 10px;font-size:0.75rem;">🧹 Clean URL</button>
          </div>
          <p id="proDiagOut" style="margin:0;font-size:0.8rem;color:#cbd5e1;">Ready.</p>
        </div>

        <!-- 6: Color Picker + Markdown Live Previewer -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">🎨 Color HEX/RGB Picker &amp; ✍️ Markdown Preview</p>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;">
            <input id="proColorPick" type="color" value="#38bdf8" style="width:42px;height:34px;border:0;background:none;cursor:pointer;" />
            <code id="proColorCode" style="font-size:0.82rem;color:#86efac;">#38bdf8 · rgb(56, 189, 248)</code>
          </div>
          <textarea id="proMdIn" rows="2" placeholder="# Heading&#10;Write **bold** or *italic*…" style="width:100%;padding:8px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);margin-bottom:6px;"></textarea>
          <div id="proMdOut" style="padding:8px;border-radius:8px;background:rgba(9,17,32,0.6);font-size:0.82rem;min-height:28px;"></div>
        </div>

        <!-- 7: Stopwatch, Night Dimmer, Page Highlighter, Export Text & Cache Refresh -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">⏱️ Stopwatch, 🌙 Night Dimmer &amp; 🔍 Page Tools</p>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;">
            <strong id="proSwTime" style="color:#38bdf8;font-size:1.05rem;">00:00.0</strong>
            <button type="button" id="proSwToggle" class="button primary" style="padding:5px 10px;font-size:0.74rem;">▶ Start</button>
            <button type="button" id="proSwReset" class="button" style="padding:5px 10px;font-size:0.74rem;">↺ Reset</button>
            <label style="font-size:0.76rem;display:flex;align-items:center;gap:6px;margin-left:auto;">🌙 Dimmer <input id="proDimRange" type="range" min="60" max="100" value="100" style="width:80px;" /></label>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
            <input id="proFindWord" type="text" placeholder="Highlight word on page…" style="flex:1;min-width:130px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <button type="button" id="proFindBtn" class="button" style="padding:5px 10px;font-size:0.74rem;">🔍 Highlight</button>
            <button type="button" id="proExportTxtBtn" class="button" style="padding:5px 10px;font-size:0.74rem;">📄 Save .txt</button>
            <button type="button" id="proCopyMdLinkBtn" class="button" style="padding:5px 10px;font-size:0.74rem;">🔗 Copy MD</button>
            <button type="button" id="proHardReloadBtn" class="button" style="padding:5px 10px;font-size:0.74rem;">🔄 Clear Cache</button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <button type="button" id="proRainBtn" class="button" style="padding:5px 10px;font-size:0.74rem;">🌧️ Focus Rain: OFF</button>
            <label class="button" style="padding:5px 10px;font-size:0.74rem;cursor:pointer;">🖼️ Image → Base64<input id="proImgB64In" type="file" accept="image/*" hidden /></label>
            <button type="button" id="proCoinBtn" class="button" style="padding:5px 10px;font-size:0.74rem;">🪙 Flip Coin</button>
            <button type="button" id="proOtpBtn" class="button" style="padding:5px 10px;font-size:0.74rem;">🔢 6-Digit OTP</button>
            <span id="proImgB64Out" style="font-size:0.74rem;color:#86efac;"></span>
          </div>
        </div>

        <!-- 8: EMI Calculator & Quick Typing Speed Test -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">🏦 EMI Calculator &amp; ⚡ Typing Speed (WPM) Test</p>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">
            <input id="proEmiP" type="number" value="50000" placeholder="Loan ₹" style="width:95px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <input id="proEmiR" type="number" step="0.1" value="10.5" placeholder="Rate %" style="width:70px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <input id="proEmiN" type="number" min="1" value="12" placeholder="Months" style="width:70px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <strong id="proEmiOut" style="color:#86efac;font-size:0.82rem;">EMI: ₹4,407/mo</strong>
          </div>
          <p id="proWpmPrompt" style="margin:0 0 6px;font-size:0.78rem;color:var(--sky);">Type fast: "Build digital dreams on arrai.in with clarity and speed."</p>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <input id="proWpmIn" type="text" placeholder="Start typing the sentence above…" style="flex:1;min-width:180px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <strong id="proWpmOut" style="font-size:0.8rem;color:#fde68a;">0 WPM</strong>
          </div>
        </div>

        <!-- 9: BMI Calculator & CSS Gradient Studio -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">🏥 BMI Calculator &amp; 🌈 CSS Gradient Studio</p>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">
            <input id="proBmiW" type="number" value="65" placeholder="Weight kg" style="width:85px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <input id="proBmiH" type="number" value="172" placeholder="Height cm" style="width:85px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <strong id="proBmiOut" style="color:#86efac;font-size:0.82rem;">BMI: 22.0 (Normal)</strong>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <input id="proGrad1" type="color" value="#38bdf8" style="width:36px;height:30px;border:0;background:none;" />
            <input id="proGrad2" type="color" value="#a855f7" style="width:36px;height:30px;border:0;background:none;" />
            <input id="proGradDeg" type="range" min="0" max="360" value="135" style="width:80px;" />
            <div id="proGradPrev" style="flex:1;min-width:100px;height:28px;border-radius:8px;background:linear-gradient(135deg,#38bdf8,#a855f7);cursor:pointer;" title="Click to copy CSS"></div>
          </div>
        </div>

        <!-- 10: Exact Age Calculator & Aspect Ratio Calc -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">🎂 Exact Age Calculator &amp; 📐 Aspect Ratio</p>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;">
            <input id="proDobIn" type="date" style="padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <span id="proDobOut" style="font-size:0.8rem;color:#86efac;">Select DOB</span>
          </div>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <input id="proArW" type="number" value="1920" style="width:75px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <span>×</span>
            <input id="proArH" type="number" value="1080" style="width:75px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <strong id="proArOut" style="font-size:0.8rem;color:var(--sky);">16:9</strong>
          </div>
        </div>

        <!-- 11: Discount & GST Calculator -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">📊 Discount &amp; GST Calculator</p>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px;">
            <input id="proPriceIn" type="number" value="1000" placeholder="Price ₹" style="width:85px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <input id="proDiscIn" type="number" value="15" placeholder="Disc %" style="width:65px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <input id="proGstIn" type="number" value="18" placeholder="GST %" style="width:65px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
          </div>
          <div id="proPriceOut" style="font-size:0.82rem;color:#86efac;">Final: ₹1003.00</div>
        </div>

        <!-- 12: Case & URL Slug Studio -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">🔤 Case &amp; URL Slug Studio</p>
          <input id="proCaseIn" type="text" placeholder="Type text to transform..." style="width:100%;padding:6px 8px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);margin-bottom:8px;" />
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button id="proCaseUpper" class="btn-outline" style="padding:4px 8px;font-size:0.75rem;">UPPER</button>
            <button id="proCaseLower" class="btn-outline" style="padding:4px 8px;font-size:0.75rem;">lower</button>
            <button id="proCaseTitle" class="btn-outline" style="padding:4px 8px;font-size:0.75rem;">Title</button>
            <button id="proCaseSlug" class="btn-outline" style="padding:4px 8px;font-size:0.75rem;">slug-ify</button>
            <button id="proCaseCopy" class="btn-primary" style="padding:4px 8px;font-size:0.75rem;">Copy</button>
          </div>
        </div>

        <!-- 13: Days Between Dates -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">📅 Days Between Dates</p>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px;">
            <input id="proDateA" type="date" style="padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <span>→</span>
            <input id="proDateB" type="date" style="padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
          </div>
          <div id="proDateDiffOut" style="font-size:0.82rem;color:#86efac;">Select two dates</div>
        </div>

        <!-- 14: Split Bill & Tip Calculator -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">⚡ Split Bill &amp; Tip</p>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px;">
            <input id="proBillIn" type="number" value="1200" placeholder="Bill ₹" style="width:85px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <input id="proTipIn" type="number" value="10" placeholder="Tip %" style="width:65px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <input id="proPeopleIn" type="number" value="3" min="1" placeholder="People" style="width:65px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
          </div>
          <div id="proSplitOut" style="font-size:0.82rem;color:var(--sky);">₹440.00 / person</div>
        </div>

        <!-- 15: JSON Formatter & Validator -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">🔍 JSON Formatter &amp; Validator</p>
          <textarea id="proJsonIn" rows="2" placeholder='{"arrai":"pro"}' style="width:100%;padding:6px 8px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);margin-bottom:6px;font-family:monospace;font-size:0.78rem;"></textarea>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <button id="proJsonPretty" class="btn-outline" style="padding:4px 8px;font-size:0.75rem;">Pretty</button>
            <button id="proJsonMini" class="btn-outline" style="padding:4px 8px;font-size:0.75rem;">Minify</button>
            <span id="proJsonOut" style="font-size:0.75rem;color:#86efac;">Ready</span>
          </div>
        </div>

        <!-- 16: Color Hex ↔ RGB Converter -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">🎨 Color Hex ↔ RGB</p>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px;">
            <input id="proHexPick" type="color" value="#38bdf8" style="width:36px;height:30px;border:none;background:transparent;cursor:pointer;" />
            <input id="proHexIn" type="text" value="#38bdf8" style="width:95px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);font-family:monospace;" />
            <button id="proRgbCopy" class="btn-outline" style="padding:4px 8px;font-size:0.75rem;">Copy RGB</button>
          </div>
          <div id="proRgbOut" style="font-size:0.8rem;color:var(--sky);font-family:monospace;">rgb(56, 189, 248)</div>
        </div>

        <!-- 17: Base64 Encoder & Decoder -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">🔐 Base64 Encoder &amp; Decoder</p>
          <input id="proB64In" type="text" placeholder="Text or Base64..." style="width:100%;padding:6px 8px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);margin-bottom:8px;font-family:monospace;font-size:0.78rem;" />
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button id="proB64Enc" class="btn-outline" style="padding:4px 8px;font-size:0.75rem;">Encode</button>
            <button id="proB64Dec" class="btn-outline" style="padding:4px 8px;font-size:0.75rem;">Decode</button>
            <button id="proB64Copy" class="btn-primary" style="padding:4px 8px;font-size:0.75rem;">Copy</button>
          </div>
        </div>

        <!-- 18: Px to Rem Converter -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">📏 Px ↔ Rem Converter</p>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:6px;">
            <input id="proPxIn" type="number" value="24" placeholder="px" style="width:75px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <span style="font-size:0.78rem;color:var(--muted);">base:</span>
            <input id="proRemBase" type="number" value="16" min="1" style="width:65px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
          </div>
          <div id="proRemOut" style="font-size:0.82rem;color:#86efac;font-family:monospace;">1.5rem</div>
        </div>

        <!-- 19: URL Encoder & Decoder -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">🔗 URL Encoder &amp; Decoder</p>
          <input id="proUrlIn" type="text" placeholder="Paste URL or query string..." style="width:100%;padding:6px 8px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);margin-bottom:8px;font-family:monospace;font-size:0.78rem;" />
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button id="proUrlEnc" class="btn-outline" style="padding:4px 8px;font-size:0.75rem;">Encode</button>
            <button id="proUrlDec" class="btn-outline" style="padding:4px 8px;font-size:0.75rem;">Decode</button>
            <button id="proUrlCopy" class="btn-primary" style="padding:4px 8px;font-size:0.75rem;">Copy</button>
          </div>
        </div>

        <!-- 20: Unix Timestamp Converter -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">⏱️ Unix Timestamp Converter</p>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:6px;">
            <input id="proTsIn" type="number" placeholder="Epoch (s or ms)" style="width:135px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);font-family:monospace;" />
            <button id="proTsNow" class="btn-outline" style="padding:4px 8px;font-size:0.75rem;">Now</button>
          </div>
          <div id="proTsOut" style="font-size:0.78rem;color:var(--sky);font-family:monospace;">Enter timestamp or tap Now</div>
        </div>

        <!-- 21: UUID v4 Generator -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">🎲 UUID v4 Generator</p>
          <input id="proUuidOut" type="text" readonly style="width:100%;padding:6px 8px;border-radius:8px;background:#091120;color:#86efac;border:1px solid var(--line);margin-bottom:8px;font-family:monospace;font-size:0.78rem;" />
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button id="proUuidGen" class="btn-outline" style="padding:4px 8px;font-size:0.75rem;">New UUID</button>
            <button id="proUuidCopy" class="btn-primary" style="padding:4px 8px;font-size:0.75rem;">Copy</button>
          </div>
        </div>

        <!-- 22: Number Base Converter -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">🔢 Number Base Converter</p>
          <input id="proBaseIn" type="number" value="255" placeholder="Decimal" style="width:100%;padding:6px 8px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);margin-bottom:6px;font-family:monospace;" />
          <div id="proBaseOut" style="font-size:0.78rem;color:var(--sky);font-family:monospace;">BIN: 11111111 | OCT: 377 | HEX: FF</div>
        </div>

        <!-- 23: Live Markdown Previewer -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">📝 Live Markdown Previewer</p>
          <textarea id="proMdIn" rows="2" placeholder="# Hello **ARRAI** *Pro*" style="width:100%;padding:6px 8px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);margin-bottom:6px;font-size:0.78rem;"></textarea>
          <div id="proMdOut" style="padding:6px 8px;border-radius:8px;background:rgba(2,6,23,0.6);font-size:0.8rem;min-height:28px;">Preview appears here...</div>
        </div>

        <!-- 24: Pomodoro Focus Timer -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">⏱️ Pomodoro Focus Timer</p>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <strong id="proPomoOut" style="font-size:1.1rem;font-family:monospace;color:#86efac;">25:00</strong>
            <button id="proPomoStart" class="btn-primary" style="padding:4px 10px;font-size:0.75rem;">Start</button>
            <button id="proPomoReset" class="btn-outline" style="padding:4px 10px;font-size:0.75rem;">Reset</button>
          </div>
        </div>

        <!-- 25: SIP Wealth Estimator -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">🧮 Monthly SIP Estimator</p>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px;">
            <input id="proSipAmt" type="number" value="5000" placeholder="₹/mo" style="width:85px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <input id="proSipRate" type="number" value="12" placeholder="% p.a." style="width:65px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <input id="proSipYrs" type="number" value="5" min="1" placeholder="Yrs" style="width:60px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
          </div>
          <div id="proSipOut" style="font-size:0.8rem;color:#86efac;">Est. Value: ₹4,12,432</div>
        </div>

        <!-- 26: Quick Unit Converter -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">⚖️ Quick Unit Converter</p>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:6px;">
            <input id="proUnitVal" type="number" value="10" style="width:75px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <select id="proUnitMode" style="padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);font-size:0.78rem;">
              <option value="km_mi">km → miles</option>
              <option value="kg_lb">kg → lbs</option>
              <option value="c_f">°C → °F</option>
              <option value="cm_in">cm → inches</option>
            </select>
          </div>
          <div id="proUnitOut" style="font-size:0.82rem;color:var(--sky);font-family:monospace;">6.2137 miles</div>
        </div>

        <!-- 27: Strong Password Generator -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">🔑 Strong Password Generator</p>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:6px;">
            <input id="proPassLen" type="number" value="16" min="8" max="32" style="width:65px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);" />
            <button id="proPassGen" class="btn-outline" style="padding:4px 8px;font-size:0.75rem;">Generate</button>
            <button id="proPassCopy" class="btn-primary" style="padding:4px 8px;font-size:0.75rem;">Copy</button>
          </div>
          <input id="proPassOut" type="text" readonly style="width:100%;padding:6px 8px;border-radius:8px;background:#091120;color:#86efac;border:1px solid var(--line);font-family:monospace;font-size:0.78rem;" />
        </div>

        <!-- 28: Word & Reading Time Counter -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">📊 Word &amp; Reading Time</p>
          <textarea id="proWcIn" rows="2" placeholder="Paste text to count..." style="width:100%;padding:6px 8px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);margin-bottom:6px;font-size:0.78rem;"></textarea>
          <div id="proWcOut" style="font-size:0.8rem;color:var(--sky);">0 words · 0 chars · ~0m read</div>
        </div>

        <!-- 29: Instant QR Code Generator -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">📱 Instant QR Generator</p>
          <div style="display:flex;gap:6px;align-items:center;margin-bottom:8px;">
            <input id="proQrTxt" type="text" value="https://arrai.in" placeholder="URL, UPI, or text..." style="flex:1;padding:6px 8px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);font-size:0.78rem;" />
            <button id="proQrBtn" class="btn-primary" style="padding:4px 10px;font-size:0.75rem;">Make</button>
          </div>
          <img id="proQrImg" alt="QR Preview" style="width:96px;height:96px;border-radius:8px;background:#fff;padding:4px;display:block;" src="https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=https%3A%2F%2Farrai.in" />
        </div>

        <!-- 30: Regex Live Tester -->
        <div style="padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(15,23,42,0.7);">
          <p class="eyebrow">🎯 Regex Live Tester</p>
          <div style="display:flex;gap:6px;margin-bottom:6px;">
            <input id="proRxPat" type="text" value="\d+" placeholder="Pattern" style="flex:1;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);font-family:monospace;font-size:0.78rem;" />
            <input id="proRxFlags" type="text" value="g" placeholder="Flags" style="width:48px;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);font-family:monospace;font-size:0.78rem;" />
          </div>
          <input id="proRxText" type="text" value="Order #42 costs ₹199" placeholder="Test string..." style="width:100%;padding:6px;border-radius:8px;background:#091120;color:#fff;border:1px solid var(--line);margin-bottom:6px;font-size:0.78rem;" />
          <div id="proRxOut" style="font-size:0.78rem;color:#86efac;font-family:monospace;">2 matches: 42, 199</div>
        </div>
      </div>
    `;

    const vt = container.querySelector("#proVoiceText");
    container.querySelector("#proMicDictate")?.addEventListener("click", () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return window.cuteNotice?.("Speech recognition not supported on this browser", "error");
      const rec = new SR();
      rec.lang = "en-IN";
      rec.onresult = (e) => { if (vt) vt.value += (vt.value ? " " : "") + e.results[0][0].transcript; };
      rec.start();
      window.cuteNotice?.("Listening… 🎙️");
    });
    container.querySelector("#proSpeakBtn")?.addEventListener("click", () => {
      const txt = vt?.value.trim() || window.getSelection()?.toString() || document.title;
      window.speechSynthesis?.cancel();
      window.speechSynthesis?.speak(new SpeechSynthesisUtterance(txt));
    });
    container.querySelector("#proStopSpeakBtn")?.addEventListener("click", () => window.speechSynthesis?.cancel());
    container.querySelector("#proFancyBtn")?.addEventListener("click", () => {
      if (!vt?.value) return;
      const normal = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
      const bold = "𝐀𝐁𝐂𝐃𝐄𝐅𝐆𝐇𝐈𝐉𝐊𝐋𝐌𝐍𝐎𝐏𝐐𝐑𝐒𝐓𝐔𝐕𝐖𝐗𝐘𝐙𝐚𝐛𝐜𝐝𝐞𝐟𝐠𝐡𝐢𝐣𝐤𝐥𝐦𝐧𝐨𝐩𝐪𝐫𝐬𝐭𝐮𝐯𝐰𝐱𝐲𝐳𝟎𝟏𝟐𝟑𝟒𝟓𝟔𝟕𝟖𝟗";
      const arrB = [...bold];
      vt.value = [...vt.value].map((c) => { const i = normal.indexOf(c); return i >= 0 ? arrB[i] : c; }).join("");
    });

    // AES-256-GCM
    const deriveKey = async (pass, salt) => {
      const km = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
      return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" }, km, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    };
    container.querySelector("#proEncryptBtn")?.addEventListener("click", async () => {
      const pass = container.querySelector("#proEncPass")?.value;
      const box = container.querySelector("#proEncBox");
      if (!pass || !box?.value) return window.cuteNotice?.("Enter passphrase and text", "error");
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const key = await deriveKey(pass, salt);
      const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(box.value)));
      const combined = new Uint8Array(28 + ct.length);
      combined.set(salt, 0); combined.set(iv, 16); combined.set(ct, 28);
      box.value = btoa(String.fromCharCode(...combined));
      window.cuteNotice?.("Encrypted with AES-256-GCM 🔒");
    });
    container.querySelector("#proDecryptBtn")?.addEventListener("click", async () => {
      const pass = container.querySelector("#proEncPass")?.value;
      const box = container.querySelector("#proEncBox");
      if (!pass || !box?.value) return;
      try {
        const raw = Uint8Array.from(atob(box.value.trim()), (c) => c.charCodeAt(0));
        const key = await deriveKey(pass, raw.slice(0, 16));
        const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: raw.slice(16, 28) }, key, raw.slice(28));
        box.value = new TextDecoder().decode(pt);
        window.cuteNotice?.("Decrypted 🔓");
      } catch { window.cuteNotice?.("Wrong passphrase or invalid cipher", "error"); }
    });

    // Bill Splitter & Date Diff
    const sAmt = container.querySelector("#proSplitAmt");
    const sPpl = container.querySelector("#proSplitPeople");
    const sOut = container.querySelector("#proSplitOut");
    const calcSplit = () => {
      const a = Number(sAmt?.value || 0), p = Math.max(1, Number(sPpl?.value || 1));
      if (sOut) sOut.textContent = `₹${(a / p).toFixed(2)} / person`;
    };
    sAmt?.addEventListener("input", calcSplit);
    sPpl?.addEventListener("input", calcSplit);
    container.querySelector("#proDateTarget")?.addEventListener("change", (e) => {
      const diff = Math.ceil((new Date(e.target.value).getTime() - Date.now()) / 86400000);
      container.querySelector("#proDateDiffOut").textContent = Number.isFinite(diff) ? `${Math.abs(diff)} days ${diff >= 0 ? "remaining" : "ago"}` : "";
    });

    const diag = container.querySelector("#proDiagOut");
    container.querySelector("#proPingBtn")?.addEventListener("click", async () => {
      const t0 = performance.now();
      try { await fetch("/manifest.webmanifest", { cache: "no-store" }); } catch {}
      diag.textContent = `Server Latency: ${Math.round(performance.now() - t0)} ms`;
    });
    container.querySelector("#proDevBtn")?.addEventListener("click", async () => {
      const cores = navigator.hardwareConcurrency || "?";
      const mem = navigator.deviceMemory || "?";
      let bat = "";
      try { const b = await navigator.getBattery?.(); if (b) bat = ` · Battery: ${Math.round(b.level * 100)}%${b.charging ? " ⚡" : ""}`; } catch {}
      diag.textContent = `CPU Cores: ${cores} · RAM: ${mem}GB${bat}`;
    });
    container.querySelector("#proPickBtn")?.addEventListener("click", () => {
      const raw = window.prompt("Enter comma-separated choices:", "Pizza, Burger, Biryani, Momos");
      if (!raw) return;
      const items = raw.split(",").map((s) => s.trim()).filter(Boolean);
      if (items.length) diag.textContent = `🎯 Winner: ${items[Math.floor(Math.random() * items.length)]}`;
    });
    container.querySelector("#proExportBtn")?.addEventListener("click", () => {
      const dump = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("arrai_")) dump[k] = localStorage.getItem(k);
      }
      const blob = new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `arrai-backup-${Date.now()}.json`;
      a.click();
      diag.textContent = "Exported ARRAI settings & notes JSON ✓";
    });
    container.querySelector("#proCleanUrlBtn")?.addEventListener("click", () => {
      const u = new URL(location.href);
      ["utm_source", "utm_medium", "utm_campaign", "fbclid", "gclid"].forEach((p) => u.searchParams.delete(p));
      window.arraiCopy?.(u.toString(), "Clean URL copied");
    });

    const cp = container.querySelector("#proColorPick");
    const cc = container.querySelector("#proColorCode");
    cp?.addEventListener("input", () => {
      const hex = cp.value;
      const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
      if (cc) cc.textContent = `${hex} · rgb(${r}, ${g}, ${b})`;
    });
    const mdIn = container.querySelector("#proMdIn");
    const mdOut = container.querySelector("#proMdOut");
    mdIn?.addEventListener("input", () => {
      if (!mdOut) return;
      const esc = mdIn.value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      mdOut.innerHTML = esc
        .replace(/^### (.+)$/gm, "<h4>$1</h4>")
        .replace(/^## (.+)$/gm, "<h3>$1</h3>")
        .replace(/^# (.+)$/gm, "<h2>$1</h2>")
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.+?)\*/g, "<em>$1</em>")
        .replace(/\n/g, "<br/>");
    });

    // Stopwatch
    let swMs = 0, swTimer = null;
    const swOut = container.querySelector("#proSwTime");
    const drawSw = () => {
      if (!swOut) return;
      const mins = String(Math.floor(swMs / 60000)).padStart(2, "0");
      const secs = String(Math.floor((swMs % 60000) / 1000)).padStart(2, "0");
      const tenths = Math.floor((swMs % 1000) / 100);
      swOut.textContent = `${mins}:${secs}.${tenths}`;
    };
    container.querySelector("#proSwToggle")?.addEventListener("click", (e) => {
      if (swTimer) { clearInterval(swTimer); swTimer = null; e.currentTarget.textContent = "▶ Start"; return; }
      e.currentTarget.textContent = "⏸ Pause";
      const t0 = Date.now() - swMs;
      swTimer = setInterval(() => { swMs = Date.now() - t0; drawSw(); }, 100);
    });
    container.querySelector("#proSwReset")?.addEventListener("click", () => {
      clearInterval(swTimer); swTimer = null; swMs = 0; drawSw();
      const b = container.querySelector("#proSwToggle");
      if (b) b.textContent = "▶ Start";
    });

    // Night Dimmer
    container.querySelector("#proDimRange")?.addEventListener("input", (e) => {
      document.documentElement.style.filter = `brightness(${e.target.value}%)`;
    });

    // Page Highlighter, Export .txt, Copy MD Link & Hard Cache Clear
    container.querySelector("#proFindBtn")?.addEventListener("click", () => {
      const w = container.querySelector("#proFindWord")?.value.trim();
      if (w && window.find) window.find(w);
    });
    container.querySelector("#proExportTxtBtn")?.addEventListener("click", () => {
      const txt = (document.querySelector("main")?.innerText || document.body.innerText || "").trim();
      const blob = new Blob([txt], { type: "text/plain" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${(document.title || "arrai-page").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.txt`;
      a.click();
    });
    container.querySelector("#proCopyMdLinkBtn")?.addEventListener("click", () => {
      window.arraiCopy?.(`[${document.title}](${location.href})`, "Markdown link copied");
    });
    container.querySelector("#proHardReloadBtn")?.addEventListener("click", async () => {
      try {
        const keys = await caches?.keys?.();
        if (keys) await Promise.all(keys.map((k) => caches.delete(k)));
      } catch {}
      location.reload(true);
    });

    // Focus Rain White Noise
    let rainCtx = null;
    container.querySelector("#proRainBtn")?.addEventListener("click", (e) => {
      if (rainCtx) {
        try { rainCtx.close(); } catch {}
        rainCtx = null;
        e.currentTarget.textContent = "🌧️ Focus Rain: OFF";
        return;
      }
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        rainCtx = new Ctx();
        const buf = rainCtx.createBuffer(1, rainCtx.sampleRate * 2, rainCtx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.04;
        const src = rainCtx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const filt = rainCtx.createBiquadFilter();
        filt.type = "lowpass";
        filt.frequency.value = 650;
        src.connect(filt);
        filt.connect(rainCtx.destination);
        src.start();
        e.currentTarget.textContent = "🌧️ Focus Rain: ON";
      } catch {}
    });

    // Image -> Base64 & Dimensions Inspector
    container.querySelector("#proImgB64In")?.addEventListener("change", (e) => {
      const f = e.target.files?.[0];
      const out = container.querySelector("#proImgB64Out");
      if (!f || !out) return;
      const r = new FileReader();
      r.onload = () => {
        const img = new Image();
        img.onload = () => {
          window.arraiCopy?.(r.result, "Base64 copied");
          out.textContent = `${img.width}×${img.height} · ${(f.size / 1024).toFixed(1)} KB (Base64 copied ✓)`;
        };
        img.src = r.result;
      };
      r.readAsDataURL(f);
    });

    container.querySelector("#proCoinBtn")?.addEventListener("click", () => {
      const out = container.querySelector("#proImgB64Out");
      if (out) out.textContent = Math.random() < 0.5 ? "🪙 Heads!" : "🪙 Tails!";
    });
    container.querySelector("#proOtpBtn")?.addEventListener("click", () => {
      const otp = String(Math.floor(100000 + Math.random() * 900000));
      window.arraiCopy?.(otp, `OTP ${otp} copied`);
      const out = container.querySelector("#proImgB64Out");
      if (out) out.textContent = `🔢 OTP: ${otp}`;
    });

    // EMI Calculator
    const emiP = container.querySelector("#proEmiP"), emiR = container.querySelector("#proEmiR"), emiN = container.querySelector("#proEmiN"), emiOut = container.querySelector("#proEmiOut");
    const calcEmi = () => {
      const P = Number(emiP?.value || 0), r = Number(emiR?.value || 0) / 1200, n = Math.max(1, Number(emiN?.value || 1));
      const emi = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
      if (emiOut) emiOut.textContent = `EMI: ₹${Math.round(emi).toLocaleString("en-IN")}/mo`;
    };
    [emiP, emiR, emiN].forEach((el) => el?.addEventListener("input", calcEmi));
    calcEmi();

    // Typing Speed WPM Test
    let wpmStart = 0;
    const wpmIn = container.querySelector("#proWpmIn"), wpmOut = container.querySelector("#proWpmOut");
    wpmIn?.addEventListener("input", () => {
      if (!wpmStart) wpmStart = Date.now();
      const mins = Math.max(0.01, (Date.now() - wpmStart) / 60000);
      const words = (wpmIn.value.trim().split(/\s+/).filter(Boolean)).length;
      if (wpmOut) wpmOut.textContent = `${Math.round(words / mins)} WPM`;
    });

    // BMI Calculator
    const bw = container.querySelector("#proBmiW"), bh = container.querySelector("#proBmiH"), bo = container.querySelector("#proBmiOut");
    const calcBmi = () => {
      const w = Number(bw?.value || 0), h = Number(bh?.value || 0) / 100;
      if (!w || !h) return;
      const bmi = w / (h * h);
      const cat = bmi < 18.5 ? "Underweight" : bmi < 25 ? "Normal" : bmi < 30 ? "Overweight" : "Obese";
      if (bo) bo.textContent = `BMI: ${bmi.toFixed(1)} (${cat})`;
    };
    [bw, bh].forEach((el) => el?.addEventListener("input", calcBmi));
    calcBmi();

    // CSS Gradient Studio
    const g1 = container.querySelector("#proGrad1"), g2 = container.querySelector("#proGrad2"), gd = container.querySelector("#proGradDeg"), gp = container.querySelector("#proGradPrev");
    const syncGrad = () => {
      if (!gp) return;
      const css = `linear-gradient(${gd?.value || 135}deg, ${g1?.value || "#38bdf8"}, ${g2?.value || "#a855f7"})`;
      gp.style.background = css;
      gp.dataset.css = `background: ${css};`;
    };
    [g1, g2, gd].forEach((el) => el?.addEventListener("input", syncGrad));
    syncGrad();
    gp?.addEventListener("click", () => window.arraiCopy?.(gp.dataset.css, "Gradient CSS copied"));

    // Exact Age Calculator
    container.querySelector("#proDobIn")?.addEventListener("change", (e) => {
      const dob = new Date(e.target.value);
      const out = container.querySelector("#proDobOut");
      if (!out || isNaN(dob.getTime())) return;
      const now = new Date();
      let y = now.getFullYear() - dob.getFullYear(), m = now.getMonth() - dob.getMonth(), d = now.getDate() - dob.getDate();
      if (d < 0) { m--; d += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
      if (m < 0) { y--; m += 12; }
      out.textContent = `${y}y ${m}m ${d}d`;
    });

    // Aspect Ratio Calculator
    const arW = container.querySelector("#proArW"), arH = container.querySelector("#proArH"), arOut = container.querySelector("#proArOut");
    const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
    const calcAr = () => {
      const w = Math.max(1, Math.trunc(Number(arW?.value || 1920))), h = Math.max(1, Math.trunc(Number(arH?.value || 1080)));
      const g = gcd(w, h);
      if (arOut) arOut.textContent = `${w / g}:${h / g}`;
    };
    [arW, arH].forEach((el) => el?.addEventListener("input", calcAr));
    calcAr();

    // Discount & GST Calculator
    const pIn = container.querySelector("#proPriceIn"), dIn = container.querySelector("#proDiscIn"), gIn = container.querySelector("#proGstIn"), pOut = container.querySelector("#proPriceOut");
    const calcPrice = () => {
      const price = Math.max(0, Number(pIn?.value || 0));
      const disc = Math.min(100, Math.max(0, Number(dIn?.value || 0)));
      const gst = Math.max(0, Number(gIn?.value || 0));
      const discounted = price * (1 - disc / 100);
      const tax = discounted * (gst / 100);
      const finalAmt = discounted + tax;
      if (pOut) pOut.textContent = `Final: ₹${finalAmt.toFixed(2)} (Saved ₹${(price - discounted).toFixed(2)}, GST ₹${tax.toFixed(2)})`;
    };
    [pIn, dIn, gIn].forEach((el) => el?.addEventListener("input", calcPrice));
    calcPrice();

    // Case & URL Slug Studio
    const cIn = container.querySelector("#proCaseIn");
    container.querySelector("#proCaseUpper")?.addEventListener("click", () => { if (cIn) cIn.value = cIn.value.toUpperCase(); });
    container.querySelector("#proCaseLower")?.addEventListener("click", () => { if (cIn) cIn.value = cIn.value.toLowerCase(); });
    container.querySelector("#proCaseTitle")?.addEventListener("click", () => {
      if (cIn) cIn.value = cIn.value.toLowerCase().replace(/\b\w/g, (ch) => ch.toUpperCase());
    });
    container.querySelector("#proCaseSlug")?.addEventListener("click", () => {
      if (cIn) cIn.value = cIn.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    });
    container.querySelector("#proCaseCopy")?.addEventListener("click", () => {
      if (!cIn?.value) return;
      navigator.clipboard?.writeText(cIn.value);
      window.cuteNotice?.("Copied transformed text!", "success");
    });

    // Days Between Dates
    const dA = container.querySelector("#proDateA"), dB = container.querySelector("#proDateB"), dOut = container.querySelector("#proDateDiffOut");
    const calcDates = () => {
      if (!dA?.value || !dB?.value) return;
      const ms = Math.abs(new Date(dB.value) - new Date(dA.value));
      const days = Math.round(ms / 86400000);
      const weeks = Math.floor(days / 7), rem = days % 7;
      if (dOut) dOut.textContent = `${days} days (${weeks}w ${rem}d)`;
    };
    [dA, dB].forEach((el) => el?.addEventListener("change", calcDates));

    // Split Bill & Tip Calculator
    const bIn = container.querySelector("#proBillIn"), tIn = container.querySelector("#proTipIn"), pplIn = container.querySelector("#proPeopleIn"), splitTipOut = container.querySelector("#proSplitOut");
    const calcSplitTip = () => {
      const bill = Math.max(0, Number(bIn?.value || 0));
      const tip = Math.max(0, Number(tIn?.value || 0));
      const ppl = Math.max(1, Math.trunc(Number(pplIn?.value || 1)));
      const total = bill * (1 + tip / 100);
      if (splitTipOut) splitTipOut.textContent = `₹${(total / ppl).toFixed(2)} / person (Total: ₹${total.toFixed(2)})`;
    };
    [bIn, tIn, pplIn].forEach((el) => el?.addEventListener("input", calcSplitTip));
    calcSplitTip();

    // JSON Formatter & Validator
    const jIn = container.querySelector("#proJsonIn"), jOut = container.querySelector("#proJsonOut");
    const fmtJson = (indent) => {
      try {
        const parsed = JSON.parse(jIn?.value || "");
        if (jIn) jIn.value = JSON.stringify(parsed, null, indent);
        if (jOut) { jOut.textContent = "Valid JSON"; jOut.style.color = "#86efac"; }
      } catch (err) {
        if (jOut) { jOut.textContent = err.message; jOut.style.color = "#fca5a5"; }
      }
    };
    container.querySelector("#proJsonPretty")?.addEventListener("click", () => fmtJson(2));
    container.querySelector("#proJsonMini")?.addEventListener("click", () => fmtJson(0));

    // Color Hex <-> RGB Converter
    const hPick = container.querySelector("#proHexPick"), hIn = container.querySelector("#proHexIn"), rOut = container.querySelector("#proRgbOut");
    const syncHex = (hex) => {
      const m = /^#?([0-9a-f]{6})$/i.exec((hex || "").trim());
      if (!m) return;
      const full = `#${m[1].toLowerCase()}`;
      if (hPick) hPick.value = full;
      if (hIn) hIn.value = full;
      const n = parseInt(m[1], 16);
      if (rOut) rOut.textContent = `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
    };
    hPick?.addEventListener("input", () => syncHex(hPick.value));
    hIn?.addEventListener("input", () => syncHex(hIn.value));
    container.querySelector("#proRgbCopy")?.addEventListener("click", () => {
      if (!rOut?.textContent) return;
      navigator.clipboard?.writeText(rOut.textContent);
      window.cuteNotice?.("Copied RGB value!", "success");
    });

    // Base64 Encoder & Decoder
    const b64In = container.querySelector("#proB64In");
    container.querySelector("#proB64Enc")?.addEventListener("click", () => {
      try {
        if (b64In) b64In.value = btoa(unescape(encodeURIComponent(b64In.value)));
      } catch { window.cuteNotice?.("Unable to encode text", "error"); }
    });
    container.querySelector("#proB64Dec")?.addEventListener("click", () => {
      try {
        if (b64In) b64In.value = decodeURIComponent(escape(atob(b64In.value.trim())));
      } catch { window.cuteNotice?.("Invalid Base64 string", "error"); }
    });
    container.querySelector("#proB64Copy")?.addEventListener("click", () => {
      if (!b64In?.value) return;
      navigator.clipboard?.writeText(b64In.value);
      window.cuteNotice?.("Copied Base64 output!", "success");
    });

    // Px to Rem Converter
    const pxIn = container.querySelector("#proPxIn"), remBase = container.querySelector("#proRemBase"), remOut = container.querySelector("#proRemOut");
    const calcRem = () => {
      const px = Number(pxIn?.value || 0), base = Math.max(1, Number(remBase?.value || 16));
      if (remOut) remOut.textContent = `${+(px / base).toFixed(4)}rem`;
    };
    [pxIn, remBase].forEach((el) => el?.addEventListener("input", calcRem));
    calcRem();

    // URL Encoder & Decoder
    const uIn = container.querySelector("#proUrlIn");
    container.querySelector("#proUrlEnc")?.addEventListener("click", () => {
      if (uIn) uIn.value = encodeURIComponent(uIn.value);
    });
    container.querySelector("#proUrlDec")?.addEventListener("click", () => {
      try {
        if (uIn) uIn.value = decodeURIComponent(uIn.value);
      } catch { window.cuteNotice?.("Invalid encoded URL string", "error"); }
    });
    container.querySelector("#proUrlCopy")?.addEventListener("click", () => {
      if (!uIn?.value) return;
      navigator.clipboard?.writeText(uIn.value);
      window.cuteNotice?.("Copied URL output!", "success");
    });

    // Unix Timestamp Converter
    const tsIn = container.querySelector("#proTsIn"), tsOut = container.querySelector("#proTsOut");
    const renderTs = () => {
      const raw = Number(tsIn?.value);
      if (!tsIn?.value || Number.isNaN(raw)) {
        if (tsOut) tsOut.textContent = "Enter timestamp or tap Now";
        return;
      }
      const ms = Math.abs(raw) < 1e12 ? raw * 1000 : raw;
      const d = new Date(ms);
      if (tsOut) tsOut.textContent = Number.isNaN(d.getTime()) ? "Invalid timestamp" : d.toLocaleString();
    };
    tsIn?.addEventListener("input", renderTs);
    container.querySelector("#proTsNow")?.addEventListener("click", () => {
      if (tsIn) tsIn.value = String(Math.floor(Date.now() / 1000));
      renderTs();
    });

    // UUID v4 Generator
    const uuidOut = container.querySelector("#proUuidOut");
    const genUuid = () => {
      const id = crypto?.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
      });
      if (uuidOut) uuidOut.value = id;
    };
    genUuid();
    container.querySelector("#proUuidGen")?.addEventListener("click", genUuid);
    container.querySelector("#proUuidCopy")?.addEventListener("click", () => {
      if (!uuidOut?.value) return;
      navigator.clipboard?.writeText(uuidOut.value);
      window.cuteNotice?.("Copied UUID!", "success");
    });

    // Number Base Converter
    const baseIn = container.querySelector("#proBaseIn"), baseOut = container.querySelector("#proBaseOut");
    const calcBase = () => {
      const n = Math.trunc(Number(baseIn?.value || 0));
      if (!Number.isFinite(n)) return;
      if (baseOut) baseOut.textContent = `BIN: ${n.toString(2)} | OCT: ${n.toString(8)} | HEX: ${n.toString(16).toUpperCase()}`;
    };
    baseIn?.addEventListener("input", calcBase);
    calcBase();

    // Live Markdown Previewer
    const mdPrevIn = container.querySelector("#proMdIn"), mdPrevOut = container.querySelector("#proMdOut");
    const escMd = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    mdPrevIn?.addEventListener("input", () => {
      if (!mdPrevOut) return;
      const raw = escMd(mdPrevIn.value || "");
      if (!raw.trim()) { mdPrevOut.textContent = "Preview appears here..."; return; }
      mdPrevOut.innerHTML = raw
        .replace(/^### (.*)$/gm, "<strong>$1</strong>")
        .replace(/^## (.*)$/gm, "<strong style='font-size:0.95rem;'>$1</strong>")
        .replace(/^# (.*)$/gm, "<strong style='font-size:1.05rem;color:var(--sky);'>$1</strong>")
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.+?)\*/g, "<em>$1</em>")
        .replace(/`([^`]+)`/g, "<code style='background:#0f172a;padding:1px 4px;border-radius:4px;'>$1</code>")
        .replace(/\n/g, "<br>");
    });

    // Pomodoro Focus Timer
    const pomoOut = container.querySelector("#proPomoOut"), pomoStart = container.querySelector("#proPomoStart");
    let pomoSec = 1500, pomoTimer = null;
    const renderPomo = () => {
      const m = String(Math.floor(pomoSec / 60)).padStart(2, "0"), s = String(pomoSec % 60).padStart(2, "0");
      if (pomoOut) pomoOut.textContent = `${m}:${s}`;
    };
    pomoStart?.addEventListener("click", () => {
      if (pomoTimer) {
        clearInterval(pomoTimer); pomoTimer = null;
        pomoStart.textContent = "Resume";
        return;
      }
      pomoStart.textContent = "Pause";
      pomoTimer = setInterval(() => {
        if (pomoSec > 0) { pomoSec--; renderPomo(); }
        else {
          clearInterval(pomoTimer); pomoTimer = null;
          pomoStart.textContent = "Start";
          window.cuteNotice?.("Pomodoro complete! Take a 5-min break.", "success");
        }
      }, 1000);
    });
    container.querySelector("#proPomoReset")?.addEventListener("click", () => {
      clearInterval(pomoTimer); pomoTimer = null;
      pomoSec = 1500; renderPomo();
      if (pomoStart) pomoStart.textContent = "Start";
    });

    // SIP Wealth Estimator
    const sipAmt = container.querySelector("#proSipAmt"), sipRate = container.querySelector("#proSipRate"), sipYrs = container.querySelector("#proSipYrs"), sipOut = container.querySelector("#proSipOut");
    const calcSip = () => {
      const P = Math.max(0, Number(sipAmt?.value || 0));
      const r = Math.max(0, Number(sipRate?.value || 0)) / 1200;
      const n = Math.max(1, Math.trunc(Number(sipYrs?.value || 1))) * 12;
      const fv = r === 0 ? P * n : P * (((Math.pow(1 + r, n) - 1) / r) * (1 + r));
      const inv = P * n;
      if (sipOut) sipOut.textContent = `Est. Value: ₹${Math.round(fv).toLocaleString("en-IN")} (Gain: ₹${Math.round(fv - inv).toLocaleString("en-IN")})`;
    };
    [sipAmt, sipRate, sipYrs].forEach((el) => el?.addEventListener("input", calcSip));
    calcSip();

    // Quick Unit Converter
    const uVal = container.querySelector("#proUnitVal"), uMode = container.querySelector("#proUnitMode"), uOut = container.querySelector("#proUnitOut");
    const calcUnit = () => {
      const v = Number(uVal?.value || 0), m = uMode?.value;
      const map = {
        km_mi: `${(v * 0.621371).toFixed(4)} miles`,
        kg_lb: `${(v * 2.20462).toFixed(4)} lbs`,
        c_f: `${((v * 9) / 5 + 32).toFixed(2)} °F`,
        cm_in: `${(v * 0.393701).toFixed(4)} inches`,
      };
      if (uOut) uOut.textContent = map[m] || "";
    };
    [uVal, uMode].forEach((el) => el?.addEventListener("input", calcUnit));
    calcUnit();

    // Strong Password Generator
    const passLen = container.querySelector("#proPassLen"), passOut = container.querySelector("#proPassOut");
    const genPass = () => {
      const len = Math.min(32, Math.max(8, Math.trunc(Number(passLen?.value || 16))));
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*_-";
      const buf = new Uint32Array(len);
      crypto.getRandomValues(buf);
      let res = "";
      for (let i = 0; i < len; i++) res += chars[buf[i] % chars.length];
      if (passOut) passOut.value = res;
    };
    genPass();
    container.querySelector("#proPassGen")?.addEventListener("click", genPass);
    container.querySelector("#proPassCopy")?.addEventListener("click", () => {
      if (!passOut?.value) return;
      navigator.clipboard?.writeText(passOut.value);
      window.cuteNotice?.("Copied strong password!", "success");
    });

    // Word & Reading Time Counter
    const wcIn = container.querySelector("#proWcIn"), wcOut = container.querySelector("#proWcOut");
    wcIn?.addEventListener("input", () => {
      const txt = wcIn.value || "";
      const words = txt.trim() ? txt.trim().split(/\s+/).length : 0;
      const mins = Math.ceil(words / 200);
      if (wcOut) wcOut.textContent = `${words} words · ${txt.length} chars · ~${mins}m read`;
    });

    // Instant QR Generator
    const qrTxt = container.querySelector("#proQrTxt"), qrImg = container.querySelector("#proQrImg");
    container.querySelector("#proQrBtn")?.addEventListener("click", () => {
      const val = (qrTxt?.value || "").trim() || "https://arrai.in";
      if (qrImg) qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(val)}`;
    });

    // Regex Live Tester
    const rxPat = container.querySelector("#proRxPat"), rxFlags = container.querySelector("#proRxFlags"), rxText = container.querySelector("#proRxText"), rxOut = container.querySelector("#proRxOut");
    const testRx = () => {
      try {
        const re = new RegExp(rxPat?.value || "", rxFlags?.value || "");
        const m = (rxText?.value || "").match(re);
        if (rxOut) {
          rxOut.style.color = "#86efac";
          rxOut.textContent = m && m.length ? `${m.length} match(es): ${m.slice(0, 6).join(", ")}` : "No matches";
        }
      } catch (err) {
        if (rxOut) { rxOut.style.color = "#fca5a5"; rxOut.textContent = err.message; }
      }
    };
    [rxPat, rxFlags, rxText].forEach((el) => el?.addEventListener("input", testRx));
    testRx();
  };

  // Page-Specific Polishers (Book Reader, Music Sleep Timer, Stories Focus, E-Sewa/Track Print)
  const p = location.pathname.toLowerCase();
  if (p.includes("book")) {
    document.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") document.querySelector("#nextPageBtn, .book-next")?.click();
      if (e.key === "ArrowLeft") document.querySelector("#prevPageBtn, .book-prev")?.click();
    });
  }
  if (p.includes("music")) {
    const host = document.querySelector("main") || document.body;
    if (host && !document.querySelector("#arraiMusicSleepBar")) {
      const bar = document.createElement("div");
      bar.id = "arraiMusicSleepBar";
      bar.style.cssText = "max-width:680px;margin:12px auto;padding:10px 14px;border-radius:14px;border:1px solid var(--line);background:rgba(15,23,42,0.75);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;font-size:0.8rem;";
      bar.innerHTML = `<span>🎵 Sleep Timer: <strong id="musicSleepOut" style="color:var(--sky);">Off</strong></span><div style="display:flex;gap:6px;"><button type="button" class="button" data-slp="15" style="padding:4px 10px;">15m</button><button type="button" class="button" data-slp="30" style="padding:4px 10px;">30m</button><button type="button" class="button" data-slp="0" style="padding:4px 10px;">Off</button></div>`;
      host.prepend(bar);
      let slpTimer = null;
      bar.querySelectorAll("[data-slp]").forEach((b) => b.addEventListener("click", () => {
        clearTimeout(slpTimer);
        const mins = Number(b.dataset.slp || 0);
        const out = bar.querySelector("#musicSleepOut");
        if (!mins) { if (out) out.textContent = "Off"; return; }
        if (out) out.textContent = `${mins} min active`;
        slpTimer = setTimeout(() => {
          document.querySelectorAll("audio, video").forEach((m) => m.pause());
          if (out) out.textContent = "Paused (Timer done)";
          window.cuteNotice?.("Music Sleep Timer finished 🌙");
        }, mins * 60000);
      }));
    }
  }

  // Stories & Book Reading Progress Bar
  if (p.includes("stor") || p.includes("book")) {
    const prog = document.createElement("div");
    prog.id = "arraiReadProgress";
    prog.style.cssText = "position:fixed;top:0;left:0;height:3px;width:0%;background:linear-gradient(90deg,#38bdf8,#a855f7);z-index:99999;transition:width 0.1s linear;pointer-events:none;";
    document.body.append(prog);
    window.addEventListener("scroll", () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      prog.style.width = h > 0 ? `${Math.min(100, Math.round((window.scrollY / h) * 100))}%` : "0%";
    }, { passive: true });
  }

  // Chess Zen Focus Toggle
  if (p.includes("chess")) {
    const host = document.querySelector("main") || document.body;
    if (host && !document.querySelector("#arraiChessZenBtn")) {
      const btn = document.createElement("button");
      btn.id = "arraiChessZenBtn";
      btn.type = "button";
      btn.className = "button";
      btn.textContent = "🧘 Zen Focus";
      btn.style.cssText = "display:block;margin:8px auto;padding:6px 14px;font-size:0.78rem;";
      let zen = false;
      btn.addEventListener("click", () => {
        zen = !zen;
        btn.textContent = zen ? "☀️ Exit Zen" : "🧘 Zen Focus";
        document.querySelectorAll("header, footer").forEach((el) => (el.style.opacity = zen ? "0.15" : ""));
        window.cuteNotice?.(zen ? "Chess Zen Mode ON ♟️" : "Chess Zen Mode OFF");
      });
      host.prepend(btn);
    }
  }

  // Gallery Slideshow Mode
  if (p.includes("gallery")) {
    const host = document.querySelector("main") || document.body;
    if (host && !document.querySelector("#arraiSlideshowBtn")) {
      const btn = document.createElement("button");
      btn.id = "arraiSlideshowBtn";
      btn.type = "button";
      btn.className = "button";
      btn.textContent = "🎬 Auto Slideshow";
      btn.style.cssText = "display:block;margin:8px auto;padding:6px 14px;font-size:0.78rem;";
      let slideTimer = null, slideIdx = 0;
      btn.addEventListener("click", () => {
        if (slideTimer) {
          clearInterval(slideTimer); slideTimer = null;
          btn.textContent = "🎬 Auto Slideshow";
          return;
        }
        const imgs = [...document.querySelectorAll("main img")].filter((i) => i.naturalWidth > 80);
        if (!imgs.length) return window.cuteNotice?.("No gallery images loaded yet");
        btn.textContent = "⏸ Stop Slideshow";
        slideTimer = setInterval(() => {
          const target = imgs[slideIdx % imgs.length];
          target?.scrollIntoView({ behavior: "smooth", block: "center" });
          slideIdx++;
        }, 3500);
      });
      host.prepend(btn);
    }
  }

  // Global Smooth Scroll-to-Top Button
  if (!document.querySelector("#arraiTopBtn")) {
    const topBtn = document.createElement("button");
    topBtn.id = "arraiTopBtn";
    topBtn.type = "button";
    topBtn.title = "Back to top";
    topBtn.textContent = "↑";
    topBtn.style.cssText = "position:fixed;bottom:20px;left:18px;z-index:9980;width:38px;height:38px;border-radius:50%;border:1px solid rgba(56,189,248,0.45);background:rgba(15,23,42,0.88);color:#38bdf8;font-weight:800;font-size:1rem;cursor:pointer;display:none;box-shadow:0 8px 20px rgba(0,0,0,0.4);";
    topBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
    document.body.append(topBtn);
    window.addEventListener("scroll", () => {
      topBtn.style.display = window.scrollY > 420 ? "grid" : "none";
      topBtn.style.placeItems = "center";
    }, { passive: true });
  }

  // Global "/" Quick-Search Shortcut + Live Online/Offline Connection Toast
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "")) {
      const target = document.querySelector("#feedSearchInput, #peopleSearch, #txSearchInput, #arraiBubbleSearch");
      if (target) { e.preventDefault(); target.focus(); }
    }
  });
  window.addEventListener("offline", () => window.cuteNotice?.("You are offline — check your connection 📶", "error"));
  window.addEventListener("online", () => window.cuteNotice?.("Back online! ⚡", "success"));

  // Community Double-Tap to Like with Heart Pop
  if (p.includes("community")) {
    document.addEventListener("dblclick", (e) => {
      const post = e.target.closest(".social-card.post");
      if (!post || /INPUT|TEXTAREA|BUTTON|A/.test(e.target.tagName)) return;
      post.querySelector("[data-like]")?.click();
      const heart = document.createElement("span");
      heart.textContent = "❤️";
      heart.style.cssText = `position:fixed;left:${e.clientX - 16}px;top:${e.clientY - 16}px;font-size:34px;z-index:99999;pointer-events:none;transition:transform 0.6s ease-out, opacity 0.6s ease-out;`;
      document.body.append(heart);
      requestAnimationFrame(() => { heart.style.transform = "translateY(-40px) scale(1.5)"; heart.style.opacity = "0"; });
      setTimeout(() => heart.remove(), 650);
    });
  }

  // Home Rotating Tagline & Live Anime Pinboard Refresh
  const heroRotEl = document.querySelector("#homeHeroRotatingLine");
  if (heroRotEl) {
    const heroLines = [
      "Fresh tracks, real friends, and instant tools—all in one place.",
      "Stream full-length songs, explore live visuals, and chat without limits.",
      "Built for late-night playlists, quick recharges, and real conversations.",
    ];
    let hIdx = 0;
    setInterval(() => {
      hIdx = (hIdx + 1) % heroLines.length;
      heroRotEl.textContent = heroLines[hIdx];
    }, 5500);
  }
  const animeStrip = document.querySelector("#homeAnimePinStrip");
  if (animeStrip) {
    fetch("https://nekos.best/api/v2/neko?amount=4")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const imgs = animeStrip.querySelectorAll("img");
        const spans = animeStrip.querySelectorAll("span");
        (d?.results || []).slice(0, imgs.length).forEach((item, i) => {
          if (item?.url && imgs[i]) {
            imgs[i].src = item.url;
            if (spans[i] && item.artist_name) spans[i].textContent = item.artist_name;
          }
        });
      })
      .catch(() => {});
  }

  // Home Universal Search Engine (Pages, Members, Full Songs, Videos, Knowledge)
  const homeSearchForm = document.querySelector("#homeQuickSearchForm");
  const homeSearchResults = document.querySelector("#homeSearchResults");
  homeSearchForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const rawQ = (document.querySelector("#homeQuickSearch")?.value || "").trim();
    const q = rawQ.toLowerCase();
    if (!q || !homeSearchResults) return;
    const escS = (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    homeSearchResults.hidden = false;
    homeSearchResults.style.display = "grid";
    homeSearchResults.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;"><small style="color:#67e8f9;">Searching ARRAI for "${escS(rawQ)}"…</small><button type="button" id="closeHomeSearchRes" class="wallet-chip" style="padding:2px 8px;font-size:0.72rem;">✕</button></div>`;
    homeSearchResults.querySelector("#closeHomeSearchRes")?.addEventListener("click", () => { homeSearchResults.hidden = true; homeSearchResults.style.display = "none"; });

    const routes = [
      { label: "🎵 Music Room", url: "/music", keys: "music song audio artist lyrics" },
      { label: "💬 Community", url: "/community", keys: "community posts lounge poll" },
      { label: "✨ Dreamy Messages (DM)", url: "/dm", keys: "dm chat message call group" },
      { label: "💳 Wallet & Recharge", url: "/payment", keys: "wallet pay recharge upi" },
      { label: "🎴 Pinboard & Gallery", url: "/gallery", keys: "gallery pinboard pics video anime wallpaper" },
      { label: "📖 3D Book Reader", url: "/book", keys: "book reader 3d novel" },
      { label: "📚 Stories & Lore", url: "/stories", keys: "stories lore chapter character" },
      { label: "🏛 E-Sewa Portal", url: "/esewa", keys: "esewa sewa service pan aadhaar" },
      { label: "♟️ ARRAI Chess", url: "/chess", keys: "chess game ai" },
    ];
    const pageHits = routes.filter((r) => `${r.label} ${r.keys}`.toLowerCase().includes(q));

    const [musicRes, vidRes, wikiRes, ddgRes, profRes] = await Promise.allSettled([
      fetch(`/api/music?q=${encodeURIComponent(rawQ)}&n=4`).then((r) => (r.ok ? r.json() : { tracks: [] })).catch(() => ({ tracks: [] })),
      fetch(`https://api.dailymotion.com/videos?search=${encodeURIComponent(rawQ)}&limit=3&family_filter=1&fields=id,title,embed_url`).then((r) => (r.ok ? r.json() : { list: [] })).catch(() => ({ list: [] })),
      fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(rawQ)}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch(`https://api.duckduckgo.com/?q=${encodeURIComponent(rawQ)}&format=json&no_html=1`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      window.arraiSupabase
        ? window.arraiSupabase.from("profiles").select("username,display_name").or(`username.ilike.%${rawQ.replace(/^@/, "")}%,display_name.ilike.%${rawQ}%`).limit(4)
        : Promise.resolve({ data: [] }),
    ]);

    let html = `<div style="display:flex;justify-content:space-between;align-items:center;"><strong style="font-size:0.86rem;color:#67e8f9;">Results for "${escS(rawQ)}"</strong><button type="button" id="closeHomeSearchRes" class="wallet-chip" style="padding:2px 8px;font-size:0.72rem;">✕</button></div>`;

    if (wikiRes.status === "fulfilled" && wikiRes.value?.extract) {
      html += `<div style="padding:8px 10px;border-radius:10px;background:rgba(255,255,255,0.04);font-size:0.82rem;line-height:1.45;"><strong>${escS(wikiRes.value.title)}</strong><p style="margin:4px 0 0;color:#cbd5e1;">${escS(wikiRes.value.extract.slice(0, 200))}…</p></div>`;
    } else if (ddgRes.status === "fulfilled" && ddgRes.value?.AbstractText) {
      html += `<div style="padding:8px 10px;border-radius:10px;background:rgba(255,255,255,0.04);font-size:0.82rem;line-height:1.45;"><strong>${escS(ddgRes.value.Heading || rawQ)}</strong><p style="margin:4px 0 0;color:#cbd5e1;">${escS(ddgRes.value.AbstractText.slice(0, 200))}</p></div>`;
    }

    const songs = musicRes.status === "fulfilled" && Array.isArray(musicRes.value?.tracks) ? musicRes.value.tracks.slice(0, 3) : [];
    if (songs.length) {
      html += `<div style="display:grid;gap:6px;">${songs.map((s) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:0.82rem;"><span>🎵 <strong>${escS(s.title)}</strong> — ${escS(s.artist)}</span><button type="button" class="button primary home-sr-play" data-url="${escS(s.media_url)}" data-title="${escS(s.title)}" data-artist="${escS(s.artist)}" data-art="${escS(s.artwork || "")}" style="padding:4px 10px;font-size:0.72rem;">▶ Play</button></div>`).join("")}</div>`;
    }

    const vids = vidRes.status === "fulfilled" && Array.isArray(vidRes.value?.list) ? vidRes.value.list.slice(0, 2) : [];
    if (vids.length) {
      html += `<div style="display:grid;gap:6px;">${vids.map((v) => `<a class="wallet-chip" href="${escS(v.embed_url)}" target="_blank" rel="noopener" style="justify-content:space-between;"><span>🎬 ${escS(v.title)}</span><small>Watch ↗</small></a>`).join("")}</div>`;
    }

    const members = profRes.status === "fulfilled" && Array.isArray(profRes.value?.data) ? profRes.value.data : [];
    if (members.length) {
      html += `<div style="display:flex;gap:6px;flex-wrap:wrap;">${members.map((m) => `<a class="wallet-chip" href="/${encodeURIComponent(m.username)}">👤 ${escS(m.display_name || m.username)} (@${escS(m.username)})</a>`).join("")}</div>`;
    }

    if (pageHits.length) {
      html += `<div style="display:flex;gap:6px;flex-wrap:wrap;">${pageHits.map((p) => `<a class="wallet-chip" href="${p.url}">${p.label} ↗</a>`).join("")}</div>`;
    }

    html += `<div style="display:flex;gap:8px;flex-wrap:wrap;"><a class="wallet-chip" href="/music?q=${encodeURIComponent(rawQ)}">🎵 Search Music</a><a class="wallet-chip" href="/gallery">🎴 Search Gallery</a><a class="wallet-chip" href="/book">📖 Search Books</a></div>`;

    homeSearchResults.innerHTML = html;
    homeSearchResults.querySelector("#closeHomeSearchRes")?.addEventListener("click", () => { homeSearchResults.hidden = true; homeSearchResults.style.display = "none"; });
    homeSearchResults.querySelectorAll(".home-sr-play").forEach((b) => {
      b.addEventListener("click", () => window.arraiMusic?.play({ url: b.dataset.url, title: b.dataset.title, artist: b.dataset.artist, artwork: b.dataset.art }));
    });
  });

  // Home Personalized Music Corner (Last Played, Recommendations, Trending, Search)
  const homeMusicGrid = document.querySelector("#homeMusicGrid");
  if (homeMusicGrid) {
    const getHmStats = () => { try { return JSON.parse(localStorage.getItem("arrai_music_stats_v1") || "{}"); } catch { return {}; } };
    const escHm = (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const renderHomeTracks = (list, emptyMsg) => {
      homeMusicGrid.innerHTML = list.length
        ? list.slice(0, 6).map((t) => `<article class="music-card" style="padding:10px;gap:10px;grid-template-columns:54px 1fr;">
            ${t.artwork ? `<img src="${escHm(t.artwork)}" alt="" style="width:54px;height:54px;border-radius:10px;object-fit:cover;" />` : `<div class="music-art" style="width:54px;height:54px;font-size:1.4rem;">♫</div>`}
            <div style="min-width:0;">
              <b style="display:block;font-size:0.86rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHm(t.title)}</b>
              <small style="display:block;color:var(--sky);font-size:0.72rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHm(t.artist)}</small>
              <button type="button" class="button primary hm-play-btn" data-url="${escHm(t.media_url)}" data-title="${escHm(t.title)}" data-artist="${escHm(t.artist)}" data-art="${escHm(t.artwork || "")}" style="margin-top:6px;padding:4px 10px;font-size:0.72rem;">▶ Play</button>
            </div>
          </article>`).join("")
        : `<p class="empty-state">${emptyMsg}</p>`;
    };
    const loadHmTab = async (tab, searchQ = "") => {
      if (tab === "recent") {
        const rec = getHmStats().recent || [];
        return renderHomeTracks(rec, "No recently played songs yet — play any track below or in Music Room!");
      }
      homeMusicGrid.innerHTML = '<p class="empty-state">Loading tracks…</p>';
      try {
        const st = getHmStats();
        const topArtist = Object.entries(st.artists || {}).sort((a, b) => b[1] - a[1])[0]?.[0];
        const topGenre = Object.entries(st.genres || {}).sort((a, b) => b[1] - a[1])[0]?.[0];
        const q = searchQ || topArtist || topGenre || "new hindi bollywood hits";
        const [saavnRes, audRes] = await Promise.allSettled([
          fetch(`/api/music?mode=${tab === "trending" ? "new" : "search"}&q=${encodeURIComponent(tab === "trending" && !searchQ ? "" : q)}&n=8`).then((r) => (r.ok ? r.json() : { tracks: [] })),
          fetch(tab === "trending"
            ? "https://discoveryprovider.audius.co/v1/tracks/trending?limit=8&app_name=ARRAI"
            : `https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&limit=8&app_name=ARRAI`).then((r) => (r.ok ? r.json() : { data: [] })),
        ]);
        const saavnRows = saavnRes.status === "fulfilled" && Array.isArray(saavnRes.value?.tracks) ? saavnRes.value.tracks : [];
        const audRows = audRes.status === "fulfilled"
          ? (audRes.value.data || []).filter((r) => r.id && (r.duration || 0) >= 50).map((r) => ({
              title: r.title || "Untitled",
              artist: r.user?.name || "Artist",
              artwork: r.artwork?.["150x150"] || "",
              media_url: `https://discoveryprovider.audius.co/v1/tracks/${encodeURIComponent(r.id)}/stream?app_name=ARRAI`,
            }))
          : [];
        const rows = [...saavnRows, ...audRows].slice(0, 6);
        renderHomeTracks(rows, "No matching tracks found.");
      } catch {
        renderHomeTracks(getHmStats().recent || [], "Open Music Room to browse tracks.");
      }
    };
    loadHmTab("recommended");
    document.querySelectorAll("#homeMusicTabs [data-hm-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#homeMusicTabs [data-hm-tab]").forEach((b) => b.classList.toggle("active", b === btn));
        loadHmTab(btn.dataset.hmTab);
      });
    });
    document.querySelector("#homeMusicSearchForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = (document.querySelector("#homeMusicSearchInput")?.value || "").trim();
      if (q) loadHmTab("search", q);
    });
    homeMusicGrid.addEventListener("click", (e) => {
      const btn = e.target.closest(".hm-play-btn");
      if (!btn) return;
      const st = getHmStats();
      st.recent ||= [];
      const item = { media_url: btn.dataset.url, title: btn.dataset.title, artist: btn.dataset.artist, artwork: btn.dataset.art };
      st.lastPlayed = item;
      st.recent = [item, ...st.recent.filter((r) => r.media_url !== item.media_url)].slice(0, 24);
      try { localStorage.setItem("arrai_music_stats_v1", JSON.stringify(st)); } catch {}
      const homeCards = [...homeMusicGrid.querySelectorAll(".hm-play-btn")].map((b) => ({
        url: b.dataset.url,
        title: b.dataset.title,
        artist: b.dataset.artist,
        artwork: b.dataset.art || "",
      }));
      window.arraiMusic?.setPlaylist?.(homeCards);
      window.arraiMusic?.play({ url: btn.dataset.url, title: btn.dataset.title, artist: btn.dataset.artist, artwork: btn.dataset.art });
    });
  }

  // E-Sewa / Apply / Contact Auto-Draft Saver (prevents losing form data on refresh)
  if (p.includes("sewa") || p.includes("seva") || p.includes("apply") || p.includes("contact")) {
    document.querySelectorAll("form").forEach((form, idx) => {
      const draftKey = `arrai_draft_${p}_${idx}`;
      try {
        const saved = JSON.parse(localStorage.getItem(draftKey) || "null");
        if (saved && typeof saved === "object") {
          Object.entries(saved).forEach(([k, v]) => {
            const el = form.elements?.[k];
            if (el && el.type !== "file" && el.type !== "password" && !el.value) el.value = v;
          });
        }
      } catch {}
      form.addEventListener("input", () => {
        const snap = {};
        [...form.elements].forEach((el) => {
          if (el.name && el.type !== "file" && el.type !== "password") snap[el.name] = el.value;
        });
        try { localStorage.setItem(draftKey, JSON.stringify(snap)); } catch {}
      });
      form.addEventListener("submit", () => { try { localStorage.removeItem(draftKey); } catch {} });
    });
  }

  // About & Privacy Quick-Jump Pill Bar
  if (p.includes("about") || p.includes("privacy")) {
    const host = document.querySelector("main");
    const headings = [...document.querySelectorAll("main h2")].slice(0, 6);
    if (host && headings.length > 1 && !document.querySelector("#arraiTocBar")) {
      const toc = document.createElement("div");
      toc.id = "arraiTocBar";
      toc.style.cssText = "max-width:960px;margin:10px auto 18px;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;";
      headings.forEach((h, i) => {
        if (!h.id) h.id = `sec-${i}`;
        const a = document.createElement("a");
        a.href = `#${h.id}`;
        a.className = "wallet-chip";
        a.textContent = h.textContent.trim().slice(0, 28);
        toc.append(a);
      });
      host.prepend(toc);
    }
  }

  // Global Music Keyboard Shortcuts (Space = Play/Pause, M = Mute, Shift+Arrows = Seek ±10s)
  document.addEventListener("keydown", (e) => {
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "")) return;
    const aud = document.querySelector("#audioPlayer");
    if (!aud || !aud.src) return;
    if (e.code === "Space") {
      e.preventDefault();
      if (aud.paused) aud.play().catch(() => {});
      else aud.pause();
    } else if (e.key.toLowerCase() === "m") {
      aud.muted = !aud.muted;
      window.cuteNotice?.(aud.muted ? "Music Muted 🔇" : "Music Unmuted 🔊");
    } else if (e.shiftKey && e.key === "ArrowRight") {
      aud.currentTime = Math.min(aud.duration || aud.currentTime + 10, aud.currentTime + 10);
    } else if (e.shiftKey && e.key === "ArrowLeft") {
      aud.currentTime = Math.max(0, aud.currentTime - 10);
    }
  });

  // Global Footer Live Status Pill
  const footer = document.querySelector("footer");
  if (footer && !footer.querySelector("#arraiStatusPill")) {
    const pill = document.createElement("span");
    pill.id = "arraiStatusPill";
    pill.style.cssText = "font-size:0.74rem;color:#86efac;font-weight:700;padding:4px 10px;border-radius:999px;background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.35);";
    pill.textContent = "● All Systems Online";
    footer.append(pill);
  }
})();
