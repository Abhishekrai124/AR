// ARRAI Chess Arena — Full FIDE Engine, Adaptive AI, Premoves, Clocks, Online Multiplayer & Chess.com Sync
const PIECES = {
  r: "♜", n: "♞", b: "♝", q: "♛", k: "♚", p: "♟",
  R: "♖", N: "♘", B: "♗", Q: "♕", K: "♔", P: "♙",
};
const VALS = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
const START_BOARD = "rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR";

const STATS_KEY = "arraiChessStatsV2";
const GAMES_KEY = "arraiChessSavedGames";
const CHESSCOM_KEY = "arraiChessComHandle";

const el = (id) => document.getElementById(id);
const isWhite = (p) => Boolean(p && p === p.toUpperCase());
const sameColor = (a, b) => Boolean(a && b && isWhite(a) === isWhite(b));
const sqName = (i) => `${"abcdefgh"[i % 8]}${8 - Math.floor(i / 8)}`;

let state = {
  board: START_BOARD.split(""),
  turn: "white",
  castling: { K: true, Q: true, k: true, q: true },
  enPassant: -1,
  halfMoves: 0,
  selected: null,
  premove: null,
  lastMove: null,
  flipped: false,
  mode: "bot",
  botElo: 1100,
  myColor: "white",
  moves: [],
  snapshots: [],
  gameOver: false,
  soundOn: true,
  baseSeconds: 180,
  increment: 2,
  clocks: { white: 180, black: 180 },
  clockTimer: null,
  pendingPromo: null,
  roomCode: "",
  roomChannel: null,
};

let stats = (() => {
  try {
    return JSON.parse(localStorage.getItem(STATS_KEY) || '{"rating":1000,"wins":0,"draws":0,"losses":0}');
  } catch {
    return { rating: 1000, wins: 0, draws: 0, losses: 0 };
  }
})();

let currentUser = null;

// Crisp Web Audio chess sound effects
const playChessSound = (type = "move") => {
  if (!state.soundOn) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!playChessSound.ctx) playChessSound.ctx = new AudioCtx();
    const ac = playChessSound.ctx;
    if (ac.state === "suspended") ac.resume().catch(() => {});
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    if (type === "capture") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(240, t);
      osc.frequency.exponentialRampToValueAtTime(90, t + 0.09);
    } else if (type === "check") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(620, t);
      osc.frequency.exponentialRampToValueAtTime(420, t + 0.14);
    } else if (type === "end") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, t);
      osc.frequency.setValueAtTime(659.25, t + 0.1);
    } else {
      osc.type = "sine";
      osc.frequency.setValueAtTime(360, t);
      osc.frequency.exponentialRampToValueAtTime(180, t + 0.06);
    }
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.16);
  } catch {}
};

// Pseudo-legal move generation & full check validation
function pseudoMoves(board, color, castling, ep) {
  const out = [];
  const wantW = color === "white";
  for (let a = 0; a < 64; a++) {
    const p = board[a];
    if (!p || isWhite(p) !== wantW) continue;
    const ar = Math.floor(a / 8), ac = a % 8, kind = p.toLowerCase();
    if (kind === "p") {
      const dir = wantW ? -1 : 1, startR = wantW ? 6 : 1, promoR = wantW ? 0 : 7;
      const f1 = (ar + dir) * 8 + ac;
      if (ar + dir >= 0 && ar + dir < 8 && !board[f1]) {
        if (ar + dir === promoR) ["q", "r", "b", "n"].forEach((pr) => out.push({ from: a, to: f1, promo: wantW ? pr.toUpperCase() : pr }));
        else out.push({ from: a, to: f1 });
        const f2 = (ar + 2 * dir) * 8 + ac;
        if (ar === startR && !board[f2]) out.push({ from: a, to: f2, doublePush: true });
      }
      [-1, 1].forEach((dc) => {
        const nc = ac + dc, nr = ar + dir;
        if (nc < 0 || nc > 7 || nr < 0 || nr > 7) return;
        const t = nr * 8 + nc;
        if (board[t] && isWhite(board[t]) !== wantW) {
          if (nr === promoR) ["q", "r", "b", "n"].forEach((pr) => out.push({ from: a, to: t, promo: wantW ? pr.toUpperCase() : pr }));
          else out.push({ from: a, to: t });
        } else if (t === ep) {
          out.push({ from: a, to: t, epCapture: true });
        }
      });
    } else if (kind === "n") {
      [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]].forEach(([dr, dc]) => {
        const nr = ar + dr, nc = ac + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const t = nr * 8 + nc;
          if (!sameColor(p, board[t])) out.push({ from: a, to: t });
        }
      });
    } else if (kind === "k") {
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nr = ar + dr, nc = ac + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const t = nr * 8 + nc;
          if (!sameColor(p, board[t])) out.push({ from: a, to: t });
        }
      }
      if (wantW && a === 60) {
        if (castling.K && !board[61] && !board[62] && board[63] === "R") out.push({ from: 60, to: 62, castle: "K" });
        if (castling.Q && !board[59] && !board[58] && !board[57] && board[56] === "R") out.push({ from: 60, to: 58, castle: "Q" });
      }
      if (!wantW && a === 4) {
        if (castling.k && !board[5] && !board[6] && board[7] === "r") out.push({ from: 4, to: 6, castle: "k" });
        if (castling.q && !board[3] && !board[2] && !board[1] && board[0] === "r") out.push({ from: 4, to: 2, castle: "q" });
      }
    } else {
      const dirs = kind === "r" ? [[1,0],[-1,0],[0,1],[0,-1]]
        : kind === "b" ? [[1,1],[1,-1],[-1,1],[-1,-1]]
        : [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
      dirs.forEach(([dr, dc]) => {
        let nr = ar + dr, nc = ac + dc;
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const t = nr * 8 + nc;
          if (!board[t]) out.push({ from: a, to: t });
          else {
            if (!sameColor(p, board[t])) out.push({ from: a, to: t });
            break;
          }
          nr += dr; nc += dc;
        }
      });
    }
  }
  return out;
}

function isSquareAttacked(board, sq, byColor) {
  const byW = byColor === "white";
  const r = Math.floor(sq / 8), c = sq % 8;
  const pDir = byW ? 1 : -1;
  for (const dc of [-1, 1]) {
    const pr = r + pDir, pc = c + dc;
    if (pr >= 0 && pr < 8 && pc >= 0 && pc < 8 && board[pr * 8 + pc] === (byW ? "P" : "p")) return true;
  }
  for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
    const nr = r + dr, nc = c + dc;
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[nr * 8 + nc] === (byW ? "N" : "n")) return true;
  }
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue;
    const nr = r + dr, nc = c + dc;
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[nr * 8 + nc] === (byW ? "K" : "k")) return true;
  }
  for (const [dr, dc] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    let nr = r + dr, nc = c + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr * 8 + nc];
      if (p) { if (p === (byW ? "R" : "r") || p === (byW ? "Q" : "q")) return true; break; }
      nr += dr; nc += dc;
    }
  }
  for (const [dr, dc] of [[1,1],[1,-1],[-1,1],[-1,-1]]) {
    let nr = r + dr, nc = c + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr * 8 + nc];
      if (p) { if (p === (byW ? "B" : "b") || p === (byW ? "Q" : "q")) return true; break; }
      nr += dr; nc += dc;
    }
  }
  return false;
}

function applyMoveRaw(board, castling, m) {
  const b = board.slice();
  const c = { ...castling };
  const piece = b[m.from];
  b[m.to] = m.promo || piece;
  b[m.from] = "";
  if (m.epCapture) {
    const capSq = isWhite(piece) ? m.to + 8 : m.to - 8;
    b[capSq] = "";
  }
  if (m.castle === "K") { b[61] = "R"; b[63] = ""; }
  if (m.castle === "Q") { b[59] = "R"; b[56] = ""; }
  if (m.castle === "k") { b[5] = "r"; b[7] = ""; }
  if (m.castle === "q") { b[3] = "r"; b[0] = ""; }
  if (piece === "K") { c.K = false; c.Q = false; }
  if (piece === "k") { c.k = false; c.q = false; }
  if (m.from === 63 || m.to === 63) c.K = false;
  if (m.from === 56 || m.to === 56) c.Q = false;
  if (m.from === 7 || m.to === 7) c.k = false;
  if (m.from === 0 || m.to === 0) c.q = false;
  const ep = m.doublePush ? (m.from + m.to) / 2 : -1;
  return { board: b, castling: c, ep };
}

function legalMoves(board, color, castling, ep) {
  const opp = color === "white" ? "black" : "white";
  const kingChar = color === "white" ? "K" : "k";
  return pseudoMoves(board, color, castling, ep).filter((m) => {
    if (m.castle) {
      const kSq = color === "white" ? 60 : 4;
      const midSq = m.castle === "K" ? 61 : m.castle === "Q" ? 59 : m.castle === "k" ? 5 : 3;
      if (isSquareAttacked(board, kSq, opp) || isSquareAttacked(board, midSq, opp)) return false;
    }
    const next = applyMoveRaw(board, castling, m);
    const kPos = next.board.indexOf(kingChar);
    return kPos !== -1 && !isSquareAttacked(next.board, kPos, opp);
  });
}

// Adaptive AI Bot (Minimax + Alpha-Beta + Positional Bonus)
function evaluateBoard(board) {
  let score = 0;
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p) continue;
    const r = Math.floor(i / 8), c = i % 8;
    const center = (3.5 - Math.abs(3.5 - r)) + (3.5 - Math.abs(3.5 - c));
    const v = VALS[p.toLowerCase()] + center * 4;
    score += isWhite(p) ? v : -v;
  }
  return score;
}

function minimax(board, color, castling, ep, depth, alpha, beta) {
  const moves = legalMoves(board, color, castling, ep);
  if (!moves.length) {
    const kPos = board.indexOf(color === "white" ? "K" : "k");
    const inChk = isSquareAttacked(board, kPos, color === "white" ? "black" : "white");
    return inChk ? (color === "white" ? -99999 - depth : 99999 + depth) : 0;
  }
  if (depth === 0) return evaluateBoard(board);
  moves.sort((a, b) => (board[b.to] ? 1 : 0) - (board[a.to] ? 1 : 0));
  if (color === "white") {
    let best = -Infinity;
    for (const m of moves) {
      const nx = applyMoveRaw(board, castling, m);
      best = Math.max(best, minimax(nx.board, "black", nx.castling, nx.ep, depth - 1, alpha, beta));
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) {
      const nx = applyMoveRaw(board, castling, m);
      best = Math.min(best, minimax(nx.board, "white", nx.castling, nx.ep, depth - 1, alpha, beta));
      beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return best;
  }
}

function pickBotMove() {
  const moves = legalMoves(state.board, state.turn, state.castling, state.enPassant);
  if (!moves.length) return null;
  if (state.botElo <= 650) {
    const caps = moves.filter((m) => state.board[m.to]);
    return (caps.length && Math.random() < 0.6) ? caps[Math.floor(Math.random() * caps.length)] : moves[Math.floor(Math.random() * moves.length)];
  }
  const depth = state.botElo >= 2000 ? 3 : state.botElo >= 1500 ? 2 : 1;
  const wantMax = state.turn === "white";
  let bestVal = wantMax ? -Infinity : Infinity;
  let bestMoves = [];
  for (const m of moves) {
    const nx = applyMoveRaw(state.board, state.castling, m);
    const val = minimax(nx.board, wantMax ? "black" : "white", nx.castling, nx.ep, depth - 1, -Infinity, Infinity);
    if ((wantMax && val > bestVal) || (!wantMax && val < bestVal)) {
      bestVal = val;
      bestMoves = [m];
    } else if (val === bestVal) {
      bestMoves.push(m);
    }
  }
  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}

// Clocks
const fmtClock = (sec) => {
  if (state.baseSeconds === 0) return "∞";
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

function renderClocks() {
  const topColor = state.flipped ? "white" : "black";
  const botColor = state.flipped ? "black" : "white";
  const topEl = el("topClock"), botEl = el("bottomClock");
  topEl.textContent = fmtClock(state.clocks[topColor]);
  botEl.textContent = fmtClock(state.clocks[botColor]);
  topEl.className = `chess-clock${!state.gameOver && state.turn === topColor ? " active-clock" : ""}${state.baseSeconds && state.clocks[topColor] <= 15 ? " low-clock" : ""}`;
  botEl.className = `chess-clock${!state.gameOver && state.turn === botColor ? " active-clock" : ""}${state.baseSeconds && state.clocks[botColor] <= 15 ? " low-clock" : ""}`;
}

function startClockLoop() {
  clearInterval(state.clockTimer);
  if (state.baseSeconds === 0) { renderClocks(); return; }
  state.clockTimer = setInterval(() => {
    if (state.gameOver || state.moves.length === 0) return;
    state.clocks[state.turn] = Math.max(0, state.clocks[state.turn] - 1);
    renderClocks();
    if (state.clocks[state.turn] === 0) {
      const winner = state.turn === "white" ? "black" : "white";
      finishGame(winner === state.myColor ? "win" : "loss", `Time out! ${winner === "white" ? "White" : "Black"} wins on time.`);
    }
  }, 1000);
}

// Elo Calculation
function updateElo(result, oppElo = 1000) {
  const expected = 1 / (1 + Math.pow(10, (oppElo - stats.rating) / 400));
  const actual = result === "win" ? 1 : result === "draw" ? 0.5 : 0;
  const delta = Math.round(32 * (actual - expected));
  stats.rating = Math.max(100, stats.rating + delta);
  if (result === "win") stats.wins += 1;
  else if (result === "draw") stats.draws += 1;
  else stats.losses += 1;
  localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  renderStats(delta);
}

function renderStats(delta = null) {
  el("rating").textContent = stats.rating;
  el("wins").textContent = stats.wins;
  el("draws").textContent = stats.draws;
  el("losses").textContent = stats.losses;
  if (delta !== null) {
    el("ratingDelta").textContent = `${delta >= 0 ? "+" : ""}${delta} Elo`;
    el("ratingDelta").style.color = delta >= 0 ? "#86efac" : "#fda4af";
  }
  el("heroRatingBadge").textContent = `Elo ${stats.rating} · ${stats.wins}W-${stats.draws}D-${stats.losses}L`;
}

// Board & Move Execution
function executeMove(m, fromRemote = false) {
  state.snapshots.push({
    board: state.board.slice(),
    turn: state.turn,
    castling: { ...state.castling },
    enPassant: state.enPassant,
    movesLen: state.moves.length,
    lastMove: state.lastMove,
  });

  const piece = state.board[m.from];
  const captured = state.board[m.to] || (m.epCapture ? "p" : "");
  const nx = applyMoveRaw(state.board, state.castling, m);
  state.board = nx.board;
  state.castling = nx.castling;
  state.enPassant = nx.ep;
  state.lastMove = { from: m.from, to: m.to };
  state.selected = null;

  let san = m.castle === "K" || m.castle === "k" ? "O-O"
    : m.castle === "Q" || m.castle === "q" ? "O-O-O"
    : `${piece.toLowerCase() === "p" ? "" : piece.toUpperCase()}${captured ? "x" : ""}${sqName(m.to)}${m.promo ? `=${m.promo.toUpperCase()}` : ""}`;

  if (state.baseSeconds > 0 && state.moves.length > 0) {
    state.clocks[state.turn] += state.increment;
  }

  state.turn = state.turn === "white" ? "black" : "white";
  const nextMoves = legalMoves(state.board, state.turn, state.castling, state.enPassant);
  const kPos = state.board.indexOf(state.turn === "white" ? "K" : "k");
  const inCheck = kPos !== -1 && isSquareAttacked(state.board, kPos, state.turn === "white" ? "black" : "white");
  if (inCheck) san += nextMoves.length ? "+" : "#";
  state.moves.push(san);

  if (state.mode === "online" && !fromRemote && state.roomChannel) {
    state.roomChannel.send({ type: "broadcast", event: "move", payload: { m, clocks: state.clocks } });
  }

  if (!nextMoves.length) {
    playChessSound("end");
    if (inCheck) {
      const winner = state.turn === "white" ? "black" : "white";
      finishGame(state.mode === "local" ? "win" : (winner === state.myColor ? "win" : "loss"), `Checkmate! ${winner === "white" ? "White" : "Black"} wins ✦`);
    } else {
      finishGame("draw", "Stalemate — Draw!");
    }
    return;
  }

  playChessSound(inCheck ? "check" : captured ? "capture" : "move");
  el("gameMessage").textContent = inCheck ? `Check! ${state.turn === "white" ? "White" : "Black"} to move` : `${state.turn === "white" ? "White" : "Black"} to move`;
  render();

  // Execute queued premove if now my turn
  if (state.premove && state.turn === state.myColor && !state.gameOver) {
    const pm = state.premove;
    state.premove = null;
    const match = nextMoves.find((x) => x.from === pm.from && x.to === pm.to && (!x.promo || x.promo.toLowerCase() === "q"));
    if (match) {
      setTimeout(() => executeMove(match), 80);
      return;
    }
  }

  if (state.mode === "bot" && state.turn !== state.myColor && !state.gameOver) {
    setTimeout(() => {
      const bm = pickBotMove();
      if (bm) executeMove(bm);
    }, 320);
  }
}

function finishGame(result, text) {
  state.gameOver = true;
  clearInterval(state.clockTimer);
  el("gameMessage").textContent = text;
  if (state.mode !== "local") {
    const oppElo = state.mode === "bot" ? state.botElo : 1000;
    updateElo(result, oppElo);
  }
  saveCompletedGame(result, text);
  render();
}

function saveCompletedGame(result, summary) {
  try {
    const list = JSON.parse(localStorage.getItem(GAMES_KEY) || "[]");
    list.unshift({
      at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      mode: state.mode,
      result,
      summary,
      pgn: state.moves.map((m, i) => (i % 2 === 0 ? `${Math.floor(i / 2) + 1}. ${m}` : m)).join(" "),
    });
    localStorage.setItem(GAMES_KEY, JSON.stringify(list.slice(0, 15)));
    renderSavedGames();
  } catch {}
}

function renderSavedGames() {
  const box = el("savedGamesList");
  if (!box) return;
  const list = JSON.parse(localStorage.getItem(GAMES_KEY) || "[]");
  if (!list.length) {
    box.innerHTML = '<small class="mode-note">Finished games appear here automatically.</small>';
    return;
  }
  box.innerHTML = list.map((g, idx) => `
    <button type="button" class="saved-game-item" data-copy-game="${idx}">
      <span><strong>${g.result.toUpperCase()}</strong> · ${g.mode}</span>
      <small>${g.at} · Copy PGN</small>
    </button>
  `).join("");
}

function render() {
  const root = el("chessBoard");
  root.innerHTML = "";
  const legals = state.selected !== null && state.turn === (state.mode === "local" ? state.turn : state.myColor)
    ? legalMoves(state.board, state.turn, state.castling, state.enPassant).filter((m) => m.from === state.selected)
    : [];
  const kSq = state.board.indexOf(state.turn === "white" ? "K" : "k");
  const inChk = kSq !== -1 && isSquareAttacked(state.board, kSq, state.turn === "white" ? "black" : "white");

  const order = [...Array(64).keys()];
  if (state.flipped) order.reverse();
  order.forEach((i) => {
    const r = Math.floor(i / 8), c = i % 8, p = state.board[i];
    const btn = document.createElement("button");
    btn.className = `square ${(r + c) % 2 ? "dark" : "light"}`;
    if (state.lastMove && state.lastMove.from === i) btn.classList.add("last-from");
    if (state.lastMove && state.lastMove.to === i) btn.classList.add("last-to");
    if (state.selected === i) btn.classList.add("selected");
    if (state.premove && (state.premove.from === i || state.premove.to === i)) btn.classList.add("premove-sq");
    if (inChk && i === kSq) btn.classList.add("in-check");
    if (legals.some((m) => m.to === i)) btn.classList.add(state.board[i] ? "capture" : "move");

    const showFile = state.flipped ? r === 0 : r === 7;
    const showRank = state.flipped ? c === 7 : c === 0;
    btn.innerHTML = `<span class="${isWhite(p) ? "white-piece" : "black-piece"}">${PIECES[p] || ""}</span>${showRank ? `<small class="coord">${8 - r}</small>` : ""}${showFile ? `<small class="coord" style="left:auto;right:3px">${"abcdefgh"[c]}</small>` : ""}`;
    btn.onclick = () => onSquareClick(i);
    root.append(btn);
  });

  // Player bars & captured pieces
  const myName = currentUser?.name || "You";
  const oppName = state.mode === "bot" ? `ARRAI Bot (${state.botElo})` : state.mode === "online" ? "Online Opponent" : "Player 2";
  el("topPlayerName").textContent = state.flipped ? `${myName} (${stats.rating})` : oppName;
  el("bottomPlayerName").textContent = state.flipped ? oppName : `${myName} (${stats.rating})`;

  const topColor = state.flipped ? "white" : "black";
  const botColor = state.flipped ? "black" : "white";
  el("topTurnDot").classList.toggle("current", !state.gameOver && state.turn === topColor);
  el("bottomTurnDot").classList.toggle("current", !state.gameOver && state.turn === botColor);

  const hist = el("moveHistory");
  hist.innerHTML = state.moves.map((m, i) => `<li>${i % 2 === 0 ? `${Math.floor(i / 2) + 1}. ` : ""}${m}</li>`).join("");
  hist.scrollTop = hist.scrollHeight;
  el("moveCountBadge").textContent = `${state.moves.length} moves`;
  renderClocks();
}

function onSquareClick(i) {
  if (state.gameOver) return;
  const isMyTurn = state.mode === "local" || state.turn === state.myColor;
  const p = state.board[i];

  // Premove handling when waiting for bot/online opponent
  if (!isMyTurn) {
    if (state.premove && state.premove.to === i) { state.premove = null; render(); return; }
    if (state.selected === null) {
      if (p && (isWhite(p) === (state.myColor === "white"))) { state.selected = i; render(); }
    } else if (state.selected === i) {
      state.selected = null; state.premove = null; render();
    } else {
      state.premove = { from: state.selected, to: i };
      state.selected = null;
      el("gameMessage").textContent = `Premove queued: ${sqName(state.premove.from)}→${sqName(i)}`;
      render();
    }
    return;
  }

  if (state.selected === null) {
    if (p && isWhite(p) === (state.turn === "white")) { state.selected = i; render(); }
    return;
  }
  if (i === state.selected) { state.selected = null; render(); return; }

  const legals = legalMoves(state.board, state.turn, state.castling, state.enPassant).filter((m) => m.from === state.selected && m.to === i);
  if (legals.length) {
    if (legals.length > 1) {
      state.pendingPromo = legals;
      el("promotionModal").hidden = false;
    } else {
      executeMove(legals[0]);
    }
    return;
  }

  state.selected = (p && isWhite(p) === (state.turn === "white")) ? i : null;
  render();
}

el("promotionModal")?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-promo]");
  if (!btn || !state.pendingPromo) return;
  const pick = btn.dataset.promo;
  const match = state.pendingPromo.find((m) => m.promo?.toLowerCase() === pick) || state.pendingPromo[0];
  state.pendingPromo = null;
  el("promotionModal").hidden = true;
  executeMove(match);
});

function initGame(resetOnline = false) {
  const [sec, inc] = (el("timeControl")?.value || "180|2").split("|").map(Number);
  state.board = START_BOARD.split("");
  state.turn = "white";
  state.castling = { K: true, Q: true, k: true, q: true };
  state.enPassant = -1;
  state.selected = null;
  state.premove = null;
  state.lastMove = null;
  state.moves = [];
  state.snapshots = [];
  state.gameOver = false;
  state.baseSeconds = sec;
  state.increment = inc;
  state.clocks = { white: sec, black: sec };
  el("gameMessage").textContent = "White to move";
  if (resetOnline && state.roomChannel) {
    state.roomChannel.send({ type: "broadcast", event: "reset", payload: {} });
  }
  startClockLoop();
  render();
}

// Online Multiplayer Room via Supabase Broadcast
function connectRoom(code, asHost = false) {
  if (!window.arraiSupabase || !code) return;
  if (state.roomChannel) window.arraiSupabase.removeChannel(state.roomChannel);
  state.roomCode = code.toUpperCase();
  state.myColor = asHost ? "white" : "black";
  state.flipped = !asHost;
  el("roomCodeInput").value = state.roomCode;
  el("copyRoomLinkBtn").hidden = false;
  el("onlineStatusNote").textContent = `Connected to Room ${state.roomCode} as ${state.myColor.toUpperCase()}`;

  state.roomChannel = window.arraiSupabase
    .channel(`arrai-chess-room:${state.roomCode}`, { config: { broadcast: { self: false } } })
    .on("broadcast", { event: "move" }, ({ payload }) => {
      if (payload?.m) {
        if (payload.clocks) state.clocks = payload.clocks;
        executeMove(payload.m, true);
      }
    })
    .on("broadcast", { event: "reset" }, () => initGame(false))
    .on("broadcast", { event: "resign" }, () => {
      finishGame("win", "Opponent resigned — You win! ✦");
    })
    .on("broadcast", { event: "emoji" }, ({ payload }) => {
      if (payload?.emoji) showChessEmoji(payload.emoji, true);
    })
    .subscribe();
  initGame(false);
}

// Chess.com Public Live Stats Integration
async function linkChessCom(handle) {
  const clean = (handle || "").trim().toLowerCase();
  if (!clean) return;
  const box = el("chessComStatsBox");
  box.hidden = false;
  box.innerHTML = "Fetching live Chess.com profile…";
  try {
    const [pRes, sRes] = await Promise.all([
      fetch(`https://api.chess.com/pub/player/${encodeURIComponent(clean)}`),
      fetch(`https://api.chess.com/pub/player/${encodeURIComponent(clean)}/stats`),
    ]);
    if (!pRes.ok) throw new Error("Chess.com username not found.");
    const prof = await pRes.json();
    const st = sRes.ok ? await sRes.json() : {};
    localStorage.setItem(CHESSCOM_KEY, clean);
    box.innerHTML = `
      <strong>♟ ${prof.username} ${prof.title ? `(${prof.title})` : ""}</strong>
      <span>Rapid: <b>${st.chess_rapid?.last?.rating ?? "—"}</b> · Blitz: <b>${st.chess_blitz?.last?.rating ?? "—"}</b> · Bullet: <b>${st.chess_bullet?.last?.rating ?? "—"}</b></span>
      <a href="${prof.url}" target="_blank" rel="noreferrer noopener" style="color:var(--sky);">View on Chess.com ↗</a>
    `;
  } catch (err) {
    box.innerHTML = `<span style="color:#fda4af;">${err.message}</span>`;
  }
}

// Bindings
document.querySelectorAll(".mode").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".mode").forEach((b) => b.classList.remove("active-mode"));
    btn.classList.add("active-mode");
    state.mode = btn.dataset.mode;
    el("botSettings").hidden = state.mode !== "bot";
    el("onlineSettings").hidden = state.mode !== "online";
    state.myColor = "white";
    state.flipped = false;
    initGame(false);
  });
});

el("botLevel")?.addEventListener("change", (e) => { state.botElo = Number(e.target.value); initGame(false); });
el("timeControl")?.addEventListener("change", () => initGame(false));
el("newGame")?.addEventListener("click", () => initGame(state.mode === "online"));
el("flipBoard")?.addEventListener("click", () => { state.flipped = !state.flipped; render(); });
el("soundToggleBtn")?.addEventListener("click", () => {
  state.soundOn = !state.soundOn;
  el("soundToggleBtn").textContent = state.soundOn ? "🔊 Sound" : "🔇 Muted";
});
el("undoMoveBtn")?.addEventListener("click", () => {
  if (state.mode === "online" || !state.snapshots.length || state.gameOver) return;
  const steps = state.mode === "bot" && state.snapshots.length >= 2 ? 2 : 1;
  const snap = state.snapshots[state.snapshots.length - steps];
  state.snapshots.length -= steps;
  state.board = snap.board;
  state.turn = snap.turn;
  state.castling = snap.castling;
  state.enPassant = snap.enPassant;
  state.moves.length = snap.movesLen;
  state.lastMove = snap.lastMove;
  state.selected = null;
  render();
});
el("resignBtn")?.addEventListener("click", () => {
  if (state.gameOver) return;
  if (state.mode === "online" && state.roomChannel) {
    state.roomChannel.send({ type: "broadcast", event: "resign", payload: {} });
  }
  finishGame("loss", "You resigned.");
});
function showChessEmoji(emoji, fromOpponent = false) {
  const stage = document.querySelector(".board-stage");
  if (!stage) return;
  const pop = document.createElement("div");
  pop.className = "chess-emoji-pop";
  pop.textContent = `${fromOpponent ? "Opponent: " : ""}${emoji}`;
  stage.append(pop);
  setTimeout(() => pop.remove(), 1700);
}

el("chessEmojiBar")?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-chess-emoji]");
  if (!btn) return;
  const emoji = btn.dataset.chessEmoji;
  showChessEmoji(emoji, false);
  if (state.mode === "online" && state.roomChannel) {
    state.roomChannel.send({ type: "broadcast", event: "emoji", payload: { emoji } });
  }
});

el("copyPgn")?.addEventListener("click", async () => {
  const pgn = state.moves.map((m, i) => (i % 2 === 0 ? `${Math.floor(i / 2) + 1}. ${m}` : m)).join(" ") || "*";
  try { await navigator.clipboard.writeText(pgn); window.cuteNotice?.("PGN copied!"); } catch {}
});

el("createRoomBtn")?.addEventListener("click", () => {
  const code = `AR${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  connectRoom(code, true);
});
el("joinRoomBtn")?.addEventListener("click", () => {
  const code = el("roomCodeInput")?.value.trim();
  if (code) connectRoom(code, false);
});
el("copyRoomLinkBtn")?.addEventListener("click", async () => {
  const url = `${location.origin}/chess.html?room=${encodeURIComponent(state.roomCode)}`;
  try { await navigator.clipboard.writeText(url); window.cuteNotice?.("Invite link copied!"); } catch {}
});

el("chessConnect")?.addEventListener("click", () => linkChessCom(el("chessComInput")?.value));
el("savedGamesList")?.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-copy-game]");
  if (!btn) return;
  const list = JSON.parse(localStorage.getItem(GAMES_KEY) || "[]");
  const g = list[Number(btn.dataset.copyGame)];
  if (g?.pgn) { try { await navigator.clipboard.writeText(g.pgn); window.cuteNotice?.("Game PGN copied!"); } catch {} }
});

el("showAuth")?.addEventListener("click", () => { location.href = "auth.html?next=chess"; });
el("signOut")?.addEventListener("click", () => window.logout?.());
el("googleConnect")?.addEventListener("click", () => {
  window.arraiSupabase?.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/chess.html` } });
});

// Boot
(async () => {
  renderStats();
  renderSavedGames();
  const savedHandle = localStorage.getItem(CHESSCOM_KEY);
  if (savedHandle) {
    el("chessComInput").value = savedHandle;
    linkChessCom(savedHandle);
  }
  const auth = await (window.arraiAuth?.catch(() => ({ isAuthenticated: false })) || Promise.resolve({ isAuthenticated: false }));
  if (auth.isAuthenticated && auth.user) {
    currentUser = auth.user;
    el("guestView").hidden = true;
    el("memberView").hidden = false;
    el("playerName").textContent = auth.user.name || "ARRAI Player";
    el("avatarLetter").textContent = (auth.user.name || "A")[0].toUpperCase();
  }
  const urlRoom = new URLSearchParams(location.search).get("room");
  if (urlRoom) {
    document.querySelector('[data-mode="online"]')?.click();
    connectRoom(urlRoom, false);
  } else {
    initGame(false);
  }
})();
