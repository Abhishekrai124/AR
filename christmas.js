(() => {
  if (window.__arraiXmasLoaded) return;
  window.__arraiXmasLoaded = true;

  const isFestiveSeason = () => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("xmas") === "0") return false;
      if (params.get("xmas") === "1") return true;
      if (localStorage.getItem("arrai-xmas-preview") === "1") return true;
    } catch {}
    const now = new Date();
    // Active Dec 20 through Dec 31 every year (month is 0-indexed: 11 = December)
    return now.getMonth() === 11 && now.getDate() >= 20 && now.getDate() <= 31;
  };

  if (!isFestiveSeason()) return;

  const init = () => {
    if (!document.body || document.querySelector(".xmas-stage")) return;
    document.body.classList.add("xmas-active");

    const showToast = (msg) => {
      if (typeof window.cuteNotice === "function") {
        window.cuteNotice(msg, "success");
        return;
      }
      const el = document.createElement("div");
      el.className = "cute-notice show";
      el.textContent = msg;
      document.body.append(el);
      setTimeout(() => {
        el.classList.remove("show");
        setTimeout(() => el.remove(), 220);
      }, 3000);
    };

    const spawnBurst = (x, y, emojis = ["✨", "🎄", "🎁", "❄️", "⭐"]) => {
      for (let i = 0; i < 9; i++) {
        const p = document.createElement("span");
        p.className = "xmas-burst";
        p.textContent = emojis[i % emojis.length];
        const angle = (Math.PI * 2 * i) / 9;
        const dist = 34 + Math.random() * 44;
        p.style.left = `${x}px`;
        p.style.top = `${y}px`;
        p.style.setProperty("--bx", `${Math.cos(angle) * dist}px`);
        p.style.setProperty("--by", `${Math.sin(angle) * dist - 20}px`);
        document.body.append(p);
        setTimeout(() => p.remove(), 920);
      }
    };

    // 1. Twinkling String Lights Bar
    const lightsBar = document.createElement("div");
    lightsBar.className = "xmas-lights-bar";
    lightsBar.setAttribute("aria-hidden", "true");
    const bulbColors = ["red", "gold", "green", "ice"];
    const bulbCount = Math.max(18, Math.min(40, Math.floor(window.innerWidth / 38)));
    for (let i = 0; i < bulbCount; i++) {
      const bulb = document.createElement("span");
      bulb.className = `xmas-bulb xmas-bulb--${bulbColors[i % bulbColors.length]}`;
      bulb.style.animationDelay = `${(i % 4) * 0.45}s, ${(i % 3) * 0.35}s`;
      lightsBar.append(bulb);
    }
    document.body.append(lightsBar);

    // 1b. Festive Holiday Ribbon Banner (valid through Dec 31)
    const headerEl = document.querySelector("header");
    if (headerEl && !document.querySelector(".xmas-holiday-banner")) {
      const banner = document.createElement("div");
      banner.className = "xmas-holiday-banner";
      banner.innerHTML = `<span>🎄 Merry Christmas &amp; Happy Holidays!</span> <small>Festive 3D Edition · Valid through Dec 31 ✨</small>`;
      headerEl.insertAdjacentElement("afterend", banner);
    }

    // 2. Flying Santa Claus & Reindeer Sleigh
    const santa = document.createElement("button");
    santa.type = "button";
    santa.className = "xmas-santa-flyer";
    santa.setAttribute("aria-label", "Santa Claus sleigh greeting");
    santa.innerHTML = `<span class="xmas-santa-sleigh">🦌🛷🎅</span><span>Ho Ho Ho! Merry Christmas</span>`;
    santa.addEventListener("click", (e) => {
      spawnBurst(e.clientX || window.innerWidth / 2, e.clientY || 70, ["🎅", "🦌", "🎁", "✨", "🔔"]);
      showToast("Ho Ho Ho! Wishing you joy & warmth this holiday season through Dec 31! 🎅🎄");
    });
    document.body.append(santa);

    // 3. 3D Christmas Tree & Interactive Gift Boxes Corner Stage
    const stage = document.createElement("aside");
    stage.className = "xmas-stage";
    stage.setAttribute("aria-label", "Holiday 3D decorations");
    try {
      const savedMin = localStorage.getItem("arrai-xmas-minimized");
      if (savedMin === "1" || (savedMin === null && window.innerWidth < 900)) {
        stage.classList.add("is-minimized");
      }
    } catch {}

    const gifts = [
      { cls: "", wish: "🎁 Gift 1: Wishing you peace, health, and bright new beginnings!" },
      { cls: "xmas-gift-3d--emerald", wish: "🎄 Gift 2: May your projects shine bright all through the New Year!" },
      { cls: "xmas-gift-3d--gold", wish: "✨ Gift 3: Surprise! Golden holiday cheer from arrai.in!" },
    ];

    stage.innerHTML = `
      <div class="xmas-stage-scene">
        <div class="xmas-tree-3d" role="button" tabindex="0" aria-label="3D Christmas Tree">
          <span class="xmas-tree-star" aria-hidden="true">★</span>
          <span class="xmas-ornament xmas-ornament--1"></span>
          <span class="xmas-ornament xmas-ornament--2"></span>
          <span class="xmas-ornament xmas-ornament--3"></span>
          <span class="xmas-ornament xmas-ornament--4"></span>
          <span class="xmas-ornament xmas-ornament--5"></span>
          <div class="xmas-tree-tier xmas-tree-tier--1"></div>
          <div class="xmas-tree-tier xmas-tree-tier--2"></div>
          <div class="xmas-tree-tier xmas-tree-tier--3"></div>
          <div class="xmas-tree-trunk"></div>
        </div>
        <div class="xmas-gifts-row">
          ${gifts
            .map(
              (g, idx) => `
            <button type="button" class="xmas-gift-3d ${g.cls}" data-gift-idx="${idx}" aria-label="Open Christmas gift ${idx + 1}">
              <span class="xmas-gift-box"></span>
              <span class="xmas-gift-lid"></span>
            </button>`
            )
            .join("")}
        </div>
      </div>
      <div class="xmas-pill">
        <span>🎄 Holiday Mode</span>
        <button type="button" class="xmas-snow-toggle" title="Toggle snow" aria-label="Toggle snowfall">❄️</button>
        <button type="button" class="xmas-min-toggle" title="Minimize or expand decorations" aria-label="Toggle decorations">${stage.classList.contains("is-minimized") ? "+" : "−"}</button>
      </div>
    `;
    document.body.append(stage);

    const treeEl = stage.querySelector(".xmas-tree-3d");
    const triggerTree = (e) => {
      const rect = treeEl.getBoundingClientRect();
      spawnBurst(e.clientX || rect.left + rect.width / 2, e.clientY || rect.top + 20, ["🎄", "⭐", "✨", "🔔"]);
      showToast("Merry Christmas & Happy Holidays! ✨🎄");
    };
    treeEl.addEventListener("click", triggerTree);
    treeEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        triggerTree(e);
      }
    });

    stage.querySelectorAll(".xmas-gift-3d").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const idx = Number(btn.getAttribute("data-gift-idx") || 0);
        btn.classList.toggle("is-opened");
        const rect = btn.getBoundingClientRect();
        spawnBurst(e.clientX || rect.left + 15, e.clientY || rect.top, ["🎁", "✨", "🎉", "❄️"]);
        showToast(gifts[idx]?.wish || "Merry Christmas! 🎁");
      });
    });

    const minBtn = stage.querySelector(".xmas-min-toggle");
    minBtn.addEventListener("click", () => {
      const minimized = stage.classList.toggle("is-minimized");
      minBtn.textContent = minimized ? "+" : "−";
      try {
        localStorage.setItem("arrai-xmas-minimized", minimized ? "1" : "0");
      } catch {}
    });

    // 4. 3D Depth-Layered Snowfall Canvas
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const snowCanvas = document.createElement("canvas");
    snowCanvas.className = "xmas-snow-canvas";
    snowCanvas.setAttribute("aria-hidden", "true");
    document.body.append(snowCanvas);
    const ctx = snowCanvas.getContext("2d");

    let snowEnabled = !reducedMotion;
    try {
      if (localStorage.getItem("arrai-xmas-snow") === "0") snowEnabled = false;
    } catch {}

    const snowBtn = stage.querySelector(".xmas-snow-toggle");
    snowBtn.style.opacity = snowEnabled ? "1" : "0.45";

    let w = 0;
    let h = 0;
    let pointerOffset = 0;
    const flakes = [];
    const flakeCount = window.innerWidth < 700 ? 42 : 78;

    const resize = () => {
      w = snowCanvas.width = window.innerWidth;
      h = snowCanvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", (e) => {
      pointerOffset = (e.clientX / Math.max(1, w) - 0.5) * 0.9;
    }, { passive: true });

    for (let i = 0; i < flakeCount; i++) {
      const depth = 0.35 + Math.random() * 0.95;
      flakes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.2 + depth * 2.6,
        vy: 0.45 + depth * 1.15,
        vx: (Math.random() - 0.5) * 0.4,
        phase: Math.random() * Math.PI * 2,
        depth,
        alpha: 0.3 + depth * 0.55,
      });
    }

    let rafId = 0;
    const renderSnow = () => {
      ctx.clearRect(0, 0, w, h);
      if (!snowEnabled || document.hidden) {
        rafId = 0;
        return;
      }
      for (const f of flakes) {
        f.phase += 0.015 * f.depth;
        f.y += f.vy;
        f.x += f.vx + Math.sin(f.phase) * 0.45 + pointerOffset * f.depth;
        if (f.y > h + 8) {
          f.y = -8;
          f.x = Math.random() * w;
        }
        if (f.x > w + 8) f.x = -8;
        if (f.x < -8) f.x = w + 8;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(240, 249, 255, ${f.alpha.toFixed(2)})`;
        ctx.fill();
      }
      rafId = requestAnimationFrame(renderSnow);
    };

    const startSnow = () => {
      if (snowEnabled && !rafId && !document.hidden) {
        rafId = requestAnimationFrame(renderSnow);
      }
    };

    snowBtn.addEventListener("click", () => {
      snowEnabled = !snowEnabled;
      snowBtn.style.opacity = snowEnabled ? "1" : "0.45";
      try {
        localStorage.setItem("arrai-xmas-snow", snowEnabled ? "1" : "0");
      } catch {}
      if (snowEnabled) {
        startSnow();
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    });

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) startSnow();
    });

    startSnow();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
