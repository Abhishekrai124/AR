/* ==========================================================================
   ARRAI Media Lab Pro (arrai-media-pro.js)
   Playable Web Audio Synth & Drum Pad, Canvas Image Filter & Meme Studio,
   QR/Share Card Generator, and Voice Memo Recorder
   ========================================================================== */
(() => {
  "use strict";

  const esc = (s) => {
    const d = document.createElement("div");
    d.textContent = String(s || "");
    return d.innerHTML;
  };

  let synthCtx = null;
  const getCtx = () => {
    if (!synthCtx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (C) synthCtx = new C();
    }
    if (synthCtx?.state === "suspended") synthCtx.resume().catch(() => {});
    return synthCtx;
  };

  const playTone = (freq, type = "sine", dur = 0.32) => {
    const ctx = getCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.24, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  };

  const playDrum = (kind) => {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (kind === "kick") {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.16);
      g.gain.setValueAtTime(0.6, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    } else if (kind === "snare" || kind === "hihat") {
      const buf = ctx.createBuffer(1, ctx.sampleRate * 0.12, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = kind === "hihat" ? "highpass" : "bandpass";
      f.frequency.value = kind === "hihat" ? 6500 : 1800;
      const g = ctx.createGain();
      g.gain.setValueAtTime(kind === "hihat" ? 0.25 : 0.45, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (kind === "hihat" ? 0.06 : 0.12));
      src.connect(f);
      f.connect(g);
      g.connect(ctx.destination);
      src.start(now);
    } else {
      playTone(kind === "clap" ? 520 : 280, "triangle", 0.12);
    }
  };

  /* ------------------------------------------------------------------------
     1. Synth & Drum Studio
     ------------------------------------------------------------------------ */
  const renderSynthTab = (host) => {
    const notes = [
      { n: "C4", f: 261.63 }, { n: "D4", f: 293.66 }, { n: "E4", f: 329.63 }, { n: "F4", f: 349.23 },
      { n: "G4", f: 392.00 }, { n: "A4", f: 440.00 }, { n: "B4", f: 493.88 }, { n: "C5", f: 523.25 },
    ];
    let wave = "triangle";

    host.innerHTML = `
      <div style="display:grid;gap:12px;">
        <div style="padding:12px;border-radius:14px;background:rgba(15,23,42,0.75);border:1px solid rgba(255,255,255,0.1);">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <strong>🎹 Mini Synth Piano</strong>
            <select id="mpWaveSel" style="padding:5px 10px;border-radius:8px;background:#091120;color:#fff;border:1px solid rgba(255,255,255,0.18);">
              <option value="triangle">Triangle (Warm)</option>
              <option value="sine">Sine (Soft)</option>
              <option value="sawtooth">Sawtooth (EDM)</option>
              <option value="square">Square (8-Bit)</option>
            </select>
          </div>
          <div style="display:grid;grid-template-columns:repeat(8,1fr);gap:6px;">
            ${notes.map((x) => `<button type="button" class="mp-key" data-freq="${x.f}" style="padding:20px 4px;border-radius:10px;border:1px solid rgba(103,232,249,0.35);background:linear-gradient(180deg,#1e293b,#0f172a);color:#fff;font-weight:700;cursor:pointer;">${x.n}</button>`).join("")}
          </div>
        </div>
        <div style="padding:12px;border-radius:14px;background:rgba(15,23,42,0.75);border:1px solid rgba(255,255,255,0.1);">
          <strong style="display:block;margin-bottom:10px;">🥁 Beat Drum Pads</strong>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;">
            ${[
              { k: "kick", l: "🥁 Kick" },
              { k: "snare", l: "💥 Snare" },
              { k: "hihat", l: "🔔 Hi-Hat" },
              { k: "clap", l: "👏 Clap" },
            ].map((d) => `<button type="button" class="mp-drum" data-dk="${d.k}" style="padding:14px 8px;border-radius:12px;border:1px solid rgba(244,114,182,0.4);background:rgba(244,114,182,0.14);color:#fbcfe8;font-weight:700;cursor:pointer;">${d.l}</button>`).join("")}
          </div>
        </div>
      </div>
    `;
    host.querySelector("#mpWaveSel")?.addEventListener("change", (e) => { wave = e.target.value; });
    host.querySelectorAll(".mp-key").forEach((b) => {
      b.addEventListener("click", () => playTone(Number(b.dataset.freq), wave, 0.35));
    });
    host.querySelectorAll(".mp-drum").forEach((b) => {
      b.addEventListener("click", () => playDrum(b.dataset.dk));
    });
  };

  /* ------------------------------------------------------------------------
     2. Canvas Image Filter & Quote/Meme Card Maker
     ------------------------------------------------------------------------ */
  const renderImageLabTab = (host) => {
    let loadedImg = null;
    host.innerHTML = `
      <div style="padding:12px;border-radius:14px;background:rgba(15,23,42,0.75);border:1px solid rgba(255,255,255,0.1);display:grid;gap:10px;">
        <strong>🖼️ Image Filter &amp; Quote Card Studio</strong>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <input id="mpImgFile" type="file" accept="image/*" style="font-size:0.8rem;" />
          <select id="mpImgFilter" style="padding:6px 10px;border-radius:8px;background:#091120;color:#fff;border:1px solid rgba(255,255,255,0.18);">
            <option value="none">Original</option>
            <option value="grayscale(100%)">B&amp;W Classic</option>
            <option value="sepia(85%)">Vintage Sepia</option>
            <option value="contrast(135%) saturate(140%)">Cyber Vivid</option>
            <option value="hue-rotate(90deg) saturate(130%)">Neon Shift</option>
          </select>
          <input id="mpImgCaption" placeholder="Overlay text / meme caption…" style="flex:1;min-width:160px;padding:6px 10px;border-radius:8px;background:rgba(0,0,0,0.35);color:#fff;border:1px solid rgba(255,255,255,0.18);" />
          <button type="button" id="mpImgDownload" class="button primary" style="padding:6px 12px;font-size:0.78rem;">⬇ Download PNG</button>
        </div>
        <canvas id="mpImgCanvas" width="480" height="280" style="width:100%;max-width:480px;margin:0 auto;border-radius:12px;background:#020617;border:1px solid rgba(255,255,255,0.12);"></canvas>
      </div>
    `;

    const canvas = host.querySelector("#mpImgCanvas");
    const ctx = canvas?.getContext("2d");
    const redraw = () => {
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.filter = host.querySelector("#mpImgFilter")?.value || "none";
      if (loadedImg) {
        ctx.drawImage(loadedImg, 0, 0, canvas.width, canvas.height);
      } else {
        const g = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        g.addColorStop(0, "#0f172a");
        g.addColorStop(1, "#0891b2");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.restore();
      const cap = host.querySelector("#mpImgCaption")?.value.trim();
      if (cap) {
        ctx.font = "bold 24px sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(16, canvas.height - 54, canvas.width - 32, 40);
        ctx.fillStyle = "#fff";
        ctx.fillText(cap, canvas.width / 2, canvas.height - 26);
      }
    };
    redraw();

    host.querySelector("#mpImgFile")?.addEventListener("change", (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const img = new Image();
      img.onload = () => { loadedImg = img; redraw(); };
      img.src = URL.createObjectURL(f);
    });
    host.querySelector("#mpImgFilter")?.addEventListener("change", redraw);
    host.querySelector("#mpImgCaption")?.addEventListener("input", redraw);
    host.querySelector("#mpImgDownload")?.addEventListener("click", () => {
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = "arrai-studio-card.png";
      a.click();
    });
  };

  /* ------------------------------------------------------------------------
     3. Voice Memo Recorder & QR Share Card
     ------------------------------------------------------------------------ */
  const renderVoiceQrTab = (host) => {
    let mediaRec = null;
    let chunks = [];

    host.innerHTML = `
      <div style="display:grid;gap:12px;">
        <div style="padding:12px;border-radius:14px;background:rgba(15,23,42,0.75);border:1px solid rgba(255,255,255,0.1);display:grid;gap:8px;">
          <strong>🎙️ Voice Memo Recorder</strong>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <button type="button" id="mpRecStart" class="button primary" style="padding:7px 14px;font-size:0.8rem;">● Start Recording</button>
            <button type="button" id="mpRecStop" class="follow-button" disabled style="padding:7px 14px;font-size:0.8rem;">⏹ Stop</button>
            <small id="mpRecStatus" style="color:var(--muted);">Ready to record mic audio</small>
          </div>
          <audio id="mpRecAudio" controls hidden style="width:100%;"></audio>
          <a id="mpRecDl" hidden class="follow-button" download="arrai-voice-memo.webm" style="width:fit-content;">⬇ Download Audio</a>
        </div>
        <div style="padding:12px;border-radius:14px;background:rgba(15,23,42,0.75);border:1px solid rgba(255,255,255,0.1);display:grid;gap:8px;">
          <strong>📷 Instant QR Code Generator</strong>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <input id="mpQrInput" value="${esc(location.href)}" placeholder="Enter any URL or UPI link…" style="flex:1;min-width:180px;padding:7px 10px;border-radius:8px;background:rgba(0,0,0,0.35);color:#fff;border:1px solid rgba(255,255,255,0.18);" />
            <button type="button" id="mpQrGen" class="button primary" style="padding:7px 12px;font-size:0.8rem;">Generate QR</button>
          </div>
          <img id="mpQrImg" alt="QR Code" style="width:150px;height:150px;border-radius:12px;background:#fff;padding:6px;" src="https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(location.href)}" />
        </div>
      </div>
    `;

    const stEl = host.querySelector("#mpRecStatus");
    const startBtn = host.querySelector("#mpRecStart");
    const stopBtn = host.querySelector("#mpRecStop");

    startBtn?.addEventListener("click", async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        chunks = [];
        mediaRec = new MediaRecorder(stream);
        mediaRec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
        mediaRec.onstop = () => {
          const blob = new Blob(chunks, { type: "audio/webm" });
          const url = URL.createObjectURL(blob);
          const aud = host.querySelector("#mpRecAudio");
          const dl = host.querySelector("#mpRecDl");
          if (aud) { aud.src = url; aud.hidden = false; }
          if (dl) { dl.href = url; dl.hidden = false; }
          stream.getTracks().forEach((t) => t.stop());
        };
        mediaRec.start();
        startBtn.disabled = true;
        stopBtn.disabled = false;
        if (stEl) stEl.textContent = "Recording live… 🔴";
      } catch {
        if (stEl) stEl.textContent = "Mic permission denied or unavailable.";
      }
    });
    stopBtn?.addEventListener("click", () => {
      mediaRec?.stop();
      startBtn.disabled = false;
      stopBtn.disabled = true;
      if (stEl) stEl.textContent = "Recording saved! ▶";
    });
    host.querySelector("#mpQrGen")?.addEventListener("click", () => {
      const val = host.querySelector("#mpQrInput")?.value.trim() || location.href;
      const img = host.querySelector("#mpQrImg");
      if (img) img.src = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(val)}`;
    });
  };

  window.arraiMediaPro = {
    mount(container) {
      if (!container) return;
      let active = "synth";
      const render = () => {
        container.innerHTML = `
          <div style="display:grid;gap:12px;">
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="arrai-hub-tab ${active === "synth" ? "is-active" : ""}" data-mpt="synth">🎹 Synth &amp; Drums</button>
              <button type="button" class="arrai-hub-tab ${active === "img" ? "is-active" : ""}" data-mpt="img">🖼️ Image &amp; Meme Lab</button>
              <button type="button" class="arrai-hub-tab ${active === "voice" ? "is-active" : ""}" data-mpt="voice">🎙️ Voice &amp; QR</button>
            </div>
            <div id="mpBody"></div>
          </div>
        `;
        container.querySelectorAll("[data-mpt]").forEach((b) => {
          b.addEventListener("click", () => { active = b.dataset.mpt; render(); });
        });
        const body = container.querySelector("#mpBody");
        if (active === "synth") renderSynthTab(body);
        else if (active === "img") renderImageLabTab(body);
        else renderVoiceQrTab(body);
      };
      render();
    },
  };
})();
