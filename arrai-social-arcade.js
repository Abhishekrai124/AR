/* ==========================================================================
   ARRAI Social Arcade & Mini-Games (arrai-social-arcade.js)
   Memory Match, 2048 Sliding Puzzle, Neon Snake, Typing Speed Arena,
   Reflex Trainer, Spin Wheel & Trivia Quiz
   ========================================================================== */
(() => {
  "use strict";

  const SCORE_KEY = "arrai_arcade_scores_v1";
  const readScores = () => {
    try { return JSON.parse(localStorage.getItem(SCORE_KEY) || "{}"); } catch { return {}; }
  };
  const saveHighScore = (game, val, lowerIsBetter = false) => {
    const s = readScores();
    if (s[game] === undefined || (lowerIsBetter ? val < s[game] : val > s[game])) {
      s[game] = val;
      try { localStorage.setItem(SCORE_KEY, JSON.stringify(s)); } catch {}
    }
    return s[game];
  };
  const esc = (s) => {
    const d = document.createElement("div");
    d.textContent = String(s || "");
    return d.innerHTML;
  };

  const injectStyles = () => {
    if (document.querySelector("#arraiArcadeStyles")) return;
    const st = document.createElement("style");
    st.id = "arraiArcadeStyles";
    st.textContent = `
      .arc-wrap { display: grid; gap: 12px; }
      .arc-tabs { display: flex; gap: 6px; flex-wrap: wrap; }
      .arc-tab {
        background: rgba(255,255,255,0.06);
        border: 1px solid rgba(255,255,255,0.12);
        color: #cbd5e1;
        border-radius: 999px;
        padding: 6px 12px;
        font-size: 0.78rem;
        font-weight: 600;
        cursor: pointer;
      }
      .arc-tab.is-active {
        background: rgba(168,85,247,0.28);
        border-color: rgba(192,132,252,0.7);
        color: #fff;
      }
      .arc-card {
        background: rgba(15,23,42,0.78);
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 16px;
        padding: 14px;
        display: grid;
        gap: 10px;
      }
      .arc-mem-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 8px;
        max-width: 340px;
        margin: 0 auto;
      }
      .arc-mem-cell {
        aspect-ratio: 1;
        border-radius: 12px;
        border: 1px solid rgba(103,232,249,0.3);
        background: rgba(30,41,59,0.85);
        color: #fff;
        font-size: 1.5rem;
        cursor: pointer;
        display: grid;
        place-items: center;
      }
      .arc-mem-cell.open { background: rgba(6,182,212,0.25); border-color: #67e8f9; }
      .arc-2048-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 8px;
        max-width: 300px;
        margin: 0 auto;
        padding: 8px;
        border-radius: 14px;
        background: rgba(2,6,23,0.75);
      }
      .arc-2048-tile {
        aspect-ratio: 1;
        border-radius: 10px;
        display: grid;
        place-items: center;
        font-weight: 800;
        font-size: 1.1rem;
        background: rgba(30,41,59,0.7);
        color: #f8fafc;
      }
    `;
    document.head.appendChild(st);
  };

  /* ------------------------------------------------------------------------
     1. Memory Match
     ------------------------------------------------------------------------ */
  const renderMemory = (host) => {
    const icons = ["🎴","🎧","⚡","🌙","🔥","💎","🌸","🚀"];
    let deck = [...icons, ...icons].sort(() => Math.random() - 0.5).map((icon, i) => ({ i, icon, open: false, done: false }));
    let picked = [];
    let moves = 0;

    const draw = () => {
      const doneCount = deck.filter((c) => c.done).length;
      if (doneCount === deck.length) saveHighScore("memoryMoves", moves, true);
      host.innerHTML = `
        <div class="arc-card">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>🎴 Memory Match · Moves: ${moves} (Best: ${readScores().memoryMoves ?? "—"})</strong>
            <button type="button" id="arcMemReset" class="arc-tab is-active">↻ New Game</button>
          </div>
          <div class="arc-mem-grid">
            ${deck.map((c, idx) => `<button type="button" class="arc-mem-cell ${c.open || c.done ? "open" : ""}" data-mi="${idx}">${c.open || c.done ? c.icon : "✦"}</button>`).join("")}
          </div>
        </div>
      `;
      host.querySelector("#arcMemReset")?.addEventListener("click", () => renderMemory(host));
      host.querySelectorAll("[data-mi]").forEach((b) => {
        b.addEventListener("click", () => {
          const c = deck[Number(b.dataset.mi)];
          if (!c || c.open || c.done || picked.length >= 2) return;
          c.open = true;
          picked.push(c);
          draw();
          if (picked.length === 2) {
            moves++;
            const [a, d] = picked;
            if (a.icon === d.icon) {
              a.done = d.done = true;
              picked = [];
              draw();
            } else {
              setTimeout(() => {
                a.open = d.open = false;
                picked = [];
                draw();
              }, 600);
            }
          }
        });
      });
    };
    draw();
  };

  /* ------------------------------------------------------------------------
     2. 2048 Sliding Puzzle
     ------------------------------------------------------------------------ */
  const render2048 = (host) => {
    let board = Array.from({ length: 4 }, () => Array(4).fill(0));
    let score = 0;

    const addTile = () => {
      const empty = [];
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (!board[r][c]) empty.push([r, c]);
      if (!empty.length) return;
      const [r, c] = empty[Math.floor(Math.random() * empty.length)];
      board[r][c] = Math.random() < 0.9 ? 2 : 4;
    };
    addTile();
    addTile();

    const slideRow = (row) => {
      const arr = row.filter(Boolean);
      for (let i = 0; i < arr.length - 1; i++) {
        if (arr[i] === arr[i + 1]) {
          arr[i] *= 2;
          score += arr[i];
          arr.splice(i + 1, 1);
        }
      }
      while (arr.length < 4) arr.push(0);
      return arr;
    };

    const move = (dir) => {
      const prev = JSON.stringify(board);
      if (dir === "left") board = board.map(slideRow);
      else if (dir === "right") board = board.map((r) => slideRow([...r].reverse()).reverse());
      else if (dir === "up" || dir === "down") {
        for (let c = 0; c < 4; c++) {
          let col = [board[0][c], board[1][c], board[2][c], board[3][c]];
          if (dir === "down") col.reverse();
          col = slideRow(col);
          if (dir === "down") col.reverse();
          for (let r = 0; r < 4; r++) board[r][c] = col[r];
        }
      }
      if (JSON.stringify(board) !== prev) {
        addTile();
        saveHighScore("g2048", score);
        draw();
      }
    };

    const tileBg = (v) => {
      const map = { 2: "#1e293b", 4: "#334155", 8: "#0284c7", 16: "#0d9488", 32: "#7c3aed", 64: "#db2777", 128: "#d97706", 256: "#ea580c", 512: "#16a34a", 1024: "#4f46e5", 2048: "#f59e0b" };
      return map[v] || (v ? "#06b6d4" : "rgba(30,41,59,0.45)");
    };

    const draw = () => {
      host.innerHTML = `
        <div class="arc-card">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>🔢 2048 · Score: ${score} (Best: ${readScores().g2048 || 0})</strong>
            <button type="button" id="arc2048Reset" class="arc-tab is-active">↻ Restart</button>
          </div>
          <div class="arc-2048-grid">
            ${board.flat().map((v) => `<div class="arc-2048-tile" style="background:${tileBg(v)};">${v || ""}</div>`).join("")}
          </div>
          <div style="display:flex;justify-content:center;gap:8px;">
            <button type="button" class="arc-tab mv2048" data-d="left">◀</button>
            <button type="button" class="arc-tab mv2048" data-d="up">▲</button>
            <button type="button" class="arc-tab mv2048" data-d="down">▼</button>
            <button type="button" class="arc-tab mv2048" data-d="right">▶</button>
          </div>
        </div>
      `;
      host.querySelector("#arc2048Reset")?.addEventListener("click", () => render2048(host));
      host.querySelectorAll(".mv2048").forEach((b) => b.addEventListener("click", () => move(b.dataset.d)));
    };
    draw();
  };

  /* ------------------------------------------------------------------------
     3. Neon Snake
     ------------------------------------------------------------------------ */
  let snakeLoop = null;
  const renderSnake = (host) => {
    if (snakeLoop) clearInterval(snakeLoop);
    let snake = [{ x: 8, y: 8 }];
    let dir = { x: 1, y: 0 };
    let food = { x: 12, y: 8 };
    let score = 0;

    host.innerHTML = `
      <div class="arc-card" style="text-align:center;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong id="arcSnakeScore">🐍 Neon Snake · Score: 0 (Best: ${readScores().snake || 0})</strong>
          <button type="button" id="arcSnakeReset" class="arc-tab is-active">↻ Restart</button>
        </div>
        <canvas id="arcSnakeCanvas" width="288" height="288" style="margin:0 auto;border-radius:12px;background:#020617;border:1px solid rgba(103,232,249,0.3);"></canvas>
        <div style="display:flex;justify-content:center;gap:8px;">
          <button type="button" class="arc-tab snk-d" data-dx="-1" data-dy="0">◀</button>
          <button type="button" class="arc-tab snk-d" data-dx="0" data-dy="-1">▲</button>
          <button type="button" class="arc-tab snk-d" data-dx="0" data-dy="1">▼</button>
          <button type="button" class="arc-tab snk-d" data-dx="1" data-dy="0">▶</button>
        </div>
      </div>
    `;
    const canvas = host.querySelector("#arcSnakeCanvas");
    const ctx = canvas?.getContext("2d");
    const cell = 16;

    const step = () => {
      if (!document.body.contains(canvas)) { clearInterval(snakeLoop); return; }
      const head = { x: (snake[0].x + dir.x + 18) % 18, y: (snake[0].y + dir.y + 18) % 18 };
      if (snake.some((s) => s.x === head.x && s.y === head.y)) {
        clearInterval(snakeLoop);
        window.cuteNotice?.(`Game Over! Snake Score: ${score}`);
        return;
      }
      snake.unshift(head);
      if (head.x === food.x && head.y === food.y) {
        score += 10;
        const best = saveHighScore("snake", score);
        const scEl = host.querySelector("#arcSnakeScore");
        if (scEl) scEl.textContent = `🐍 Neon Snake · Score: ${score} (Best: ${best})`;
        food = { x: Math.floor(Math.random() * 18), y: Math.floor(Math.random() * 18) };
      } else {
        snake.pop();
      }
      ctx.fillStyle = "#020617";
      ctx.fillRect(0, 0, 288, 288);
      ctx.fillStyle = "#f43f5e";
      ctx.fillRect(food.x * cell + 2, food.y * cell + 2, cell - 4, cell - 4);
      snake.forEach((s, i) => {
        ctx.fillStyle = i === 0 ? "#67e8f9" : "#22d3ee";
        ctx.fillRect(s.x * cell + 1, s.y * cell + 1, cell - 2, cell - 2);
      });
    };
    snakeLoop = setInterval(step, 130);
    host.querySelector("#arcSnakeReset")?.addEventListener("click", () => renderSnake(host));
    host.querySelectorAll(".snk-d").forEach((b) => {
      b.addEventListener("click", () => {
        const dx = Number(b.dataset.dx);
        const dy = Number(b.dataset.dy);
        if (dx !== -dir.x || dy !== -dir.y) dir = { x: dx, y: dy };
      });
    });
  };

  /* ------------------------------------------------------------------------
     4. Typing Speed Arena & Reflex Test
     ------------------------------------------------------------------------ */
  const renderTyping = (host) => {
    const prompts = [
      "Itna slow type karoge toh WiFi bhi sharma ke disconnect ho jayega.",
      "Reply late dene walon ka alag hi attitude hota hai, jaise PM ka kaam chal raha ho.",
      "Tumhare typing speed se tez toh Monday subah ki neend aati hai.",
    ];
    const target = prompts[Math.floor(Math.random() * prompts.length)];
    let startTs = 0;

    host.innerHTML = `
      <div class="arc-card">
        <strong>⚡ Typing Speed Arena (Best WPM: ${readScores().wpm || 0})</strong>
        <p style="padding:10px;border-radius:10px;background:rgba(2,6,23,0.6);color:#a5f3fc;margin:0;">${esc(target)}</p>
        <textarea id="arcTypeInput" rows="3" placeholder="Start typing the sentence above…" style="width:100%;box-sizing:border-box;padding:10px;border-radius:10px;background:rgba(0,0,0,0.4);color:#fff;border:1px solid rgba(255,255,255,0.16);"></textarea>
        <div id="arcTypeStats" style="font-size:0.86rem;color:#34d399;">Waiting for first keystroke…</div>
        <button type="button" id="arcTypeNext" class="arc-tab is-active" style="width:fit-content;">↻ New Sentence</button>
      </div>
    `;
    const inp = host.querySelector("#arcTypeInput");
    const st = host.querySelector("#arcTypeStats");
    inp?.addEventListener("input", () => {
      if (!startTs) startTs = Date.now();
      const val = inp.value;
      const elapsedMin = Math.max(0.02, (Date.now() - startTs) / 60000);
      const words = val.trim().split(/\s+/).filter(Boolean).length;
      const wpm = Math.round(words / elapsedMin);
      let correct = 0;
      for (let i = 0; i < val.length; i++) if (val[i] === target[i]) correct++;
      const acc = val.length ? Math.round((correct / val.length) * 100) : 100;
      if (val === target) {
        const best = saveHighScore("wpm", wpm);
        st.textContent = `🎉 Completed! ${wpm} WPM · ${acc}% Accuracy (Best: ${best} WPM)`;
      } else {
        st.textContent = `Speed: ${wpm} WPM · Accuracy: ${acc}%`;
      }
    });
    host.querySelector("#arcTypeNext")?.addEventListener("click", () => renderTyping(host));
  };

  /* ------------------------------------------------------------------------
     5. Spin Wheel & Trivia Quiz
     ------------------------------------------------------------------------ */
  const renderWheelQuiz = (host) => {
    const questions = [
      { q: "Which city is known as the 'Pink City' of India?", a: ["Jaipur", "Mumbai", "Pune", "Lucknow"], c: 0 },
      { q: "What does HTTP stand for?", a: ["HyperText Transfer Protocol", "High Tech Text Process", "Hyperlink Terminal Tool", "None"], c: 0 },
      { q: "Which instrument has 88 keys?", a: ["Guitar", "Piano", "Sitar", "Violin"], c: 1 },
      { q: "Which planet is closest to the Sun?", a: ["Venus", "Mars", "Mercury", "Earth"], c: 2 },
    ];
    let qi = 0;
    let qScore = 0;
    const wheelItems = ["😈 Roast Someone in DM", "☕ Dost se Chai Mangwao", "😂 Apna Purana Status Padho", "🎧 Sad Song Lagao & Ro Lo", "🔥 Truth Bolna Padega", "🤡 Seen Kar Ke Chhod Do"];

    const draw = () => {
      const cur = questions[qi];
      host.innerHTML = `
        <div class="arc-card">
          <strong>🎡 Spin the Decision Wheel</strong>
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
            <button type="button" id="arcSpinBtn" class="arc-tab is-active">🎲 Spin Now!</button>
            <strong id="arcSpinOut" style="color:#fbbf24;">Tap Spin to pick a fun challenge!</strong>
          </div>
        </div>
        <div class="arc-card">
          <strong>🧠 Quick Trivia (${qi + 1}/${questions.length} · Score: ${qScore})</strong>
          <p style="margin:0;font-weight:600;">${esc(cur.q)}</p>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;">
            ${cur.a.map((opt, idx) => `<button type="button" class="arc-tab q-opt" data-oi="${idx}">${esc(opt)}</button>`).join("")}
          </div>
        </div>
      `;
      host.querySelector("#arcSpinBtn")?.addEventListener("click", () => {
        const pick = wheelItems[Math.floor(Math.random() * wheelItems.length)];
        const out = host.querySelector("#arcSpinOut");
        if (out) out.textContent = `🎉 Result: ${pick}`;
      });
      host.querySelectorAll(".q-opt").forEach((b) => {
        b.addEventListener("click", () => {
          if (Number(b.dataset.oi) === cur.c) {
            qScore++;
            window.cuteNotice?.("Correct! ✓", "success");
          } else {
            window.cuteNotice?.(`Answer: ${cur.a[cur.c]}`);
          }
          qi = (qi + 1) % questions.length;
          if (qi === 0) qScore = 0;
          draw();
        });
      });
    };
    draw();
  };

  window.arraiSocialArcade = {
    mount(container) {
      if (!container) return;
      injectStyles();
      let active = "memory";
      const render = () => {
        container.innerHTML = `
          <div class="arc-wrap">
            <div class="arc-tabs">
              <button type="button" class="arc-tab ${active === "memory" ? "is-active" : ""}" data-at="memory">🎴 Memory</button>
              <button type="button" class="arc-tab ${active === "g2048" ? "is-active" : ""}" data-at="g2048">🔢 2048</button>
              <button type="button" class="arc-tab ${active === "snake" ? "is-active" : ""}" data-at="snake">🐍 Snake</button>
              <button type="button" class="arc-tab ${active === "type" ? "is-active" : ""}" data-at="type">⚡ Typing</button>
              <button type="button" class="arc-tab ${active === "quiz" ? "is-active" : ""}" data-at="quiz">🎡 Wheel &amp; Quiz</button>
            </div>
            <div id="arcBody"></div>
          </div>
        `;
        container.querySelectorAll("[data-at]").forEach((b) => {
          b.addEventListener("click", () => { active = b.dataset.at; render(); });
        });
        const body = container.querySelector("#arcBody");
        if (active === "memory") renderMemory(body);
        else if (active === "g2048") render2048(body);
        else if (active === "snake") renderSnake(body);
        else if (active === "type") renderTyping(body);
        else renderWheelQuiz(body);
      };
      render();
    },
  };
})();
