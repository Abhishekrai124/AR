/* ==========================================================================
   ARRAI Security Vault, Diagnostics & Backup (arrai-security-vault.js)
   Crypto Password Generator, AES-GCM Local Vault, Live Site Health Monitor,
   and Full JSON Backup / Restore
   ========================================================================== */
(() => {
  "use strict";

  const VAULT_KEY = "arrai_encrypted_vault_v1";
  const esc = (s) => {
    const d = document.createElement("div");
    d.textContent = String(s || "");
    return d.innerHTML;
  };

  const genPassword = (len = 16, symbols = true) => {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789" + (symbols ? "!@#$%^&*()-_=+" : "");
    const arr = new Uint32Array(len);
    crypto.getRandomValues(arr);
    return Array.from(arr, (n) => chars[n % chars.length]).join("");
  };

  const measureStrength = (pw) => {
    let score = 0;
    if (pw.length >= 8) score++;
    if (pw.length >= 14) score++;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    const labels = ["Very Weak", "Weak", "Fair", "Strong", "Very Strong", "Unbreakable"];
    return { score, label: labels[score] || "Weak" };
  };

  const deriveKey = async (pass, salt) => {
    const enc = new TextEncoder();
    const base = await crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
      base,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  };

  const encryptText = async (plain, pass) => {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const key = await deriveKey(pass, salt);
    const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(plain));
    return btoa(JSON.stringify({ iv: Array.from(iv), salt: Array.from(salt), data: Array.from(new Uint8Array(cipher)) }));
  };

  const decryptText = async (b64, pass) => {
    const parsed = JSON.parse(atob(b64));
    const key = await deriveKey(pass, new Uint8Array(parsed.salt));
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: new Uint8Array(parsed.iv) },
      key,
      new Uint8Array(parsed.data)
    );
    return new TextDecoder().decode(plain);
  };

  window.arraiSecurityVault = {
    mount(container) {
      if (!container) return;
      let active = "pass";

      const render = () => {
        container.innerHTML = `
          <div style="display:grid;gap:12px;">
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="arrai-hub-tab ${active === "pass" ? "is-active" : ""}" data-svt="pass">🔐 Password Gen</button>
              <button type="button" class="arrai-hub-tab ${active === "vault" ? "is-active" : ""}" data-svt="vault">🔒 AES Vault</button>
              <button type="button" class="arrai-hub-tab ${active === "health" ? "is-active" : ""}" data-svt="health">🩺 Diagnostics</button>
              <button type="button" class="arrai-hub-tab ${active === "backup" ? "is-active" : ""}" data-svt="backup">💾 Backup &amp; Restore</button>
            </div>
            <div id="svBody"></div>
          </div>
        `;
        container.querySelectorAll("[data-svt]").forEach((b) => {
          b.addEventListener("click", () => { active = b.dataset.svt; render(); });
        });

        const body = container.querySelector("#svBody");
        if (active === "pass") {
          const initial = genPassword(16, true);
          const st = measureStrength(initial);
          body.innerHTML = `
            <div style="padding:12px;border-radius:14px;background:rgba(15,23,42,0.75);border:1px solid rgba(255,255,255,0.1);display:grid;gap:10px;">
              <strong>🔐 Cryptographic Password Generator</strong>
              <input id="svPwOut" value="${esc(initial)}" style="padding:10px;border-radius:10px;background:rgba(0,0,0,0.4);color:#67e8f9;font-weight:700;border:1px solid rgba(103,232,249,0.35);" />
              <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
                <label style="font-size:0.82rem;">Length: <strong id="svPwLenVal">16</strong> <input id="svPwLen" type="range" min="8" max="32" value="16" /></label>
                <label style="font-size:0.82rem;"><input id="svPwSym" type="checkbox" checked /> Symbols</label>
                <small id="svPwStr" style="color:#34d399;">Strength: ${st.label}</small>
              </div>
              <div style="display:flex;gap:8px;">
                <button type="button" id="svPwGen" class="button primary" style="padding:7px 14px;font-size:0.8rem;">🎲 Generate</button>
                <button type="button" id="svPwCopy" class="follow-button" style="padding:7px 14px;font-size:0.8rem;">📋 Copy</button>
              </div>
            </div>
          `;
          const refresh = () => {
            const len = Number(body.querySelector("#svPwLen")?.value || 16);
            const sym = Boolean(body.querySelector("#svPwSym")?.checked);
            const pw = genPassword(len, sym);
            body.querySelector("#svPwOut").value = pw;
            body.querySelector("#svPwLenVal").textContent = String(len);
            body.querySelector("#svPwStr").textContent = `Strength: ${measureStrength(pw).label}`;
          };
          body.querySelector("#svPwGen")?.addEventListener("click", refresh);
          body.querySelector("#svPwLen")?.addEventListener("input", refresh);
          body.querySelector("#svPwSym")?.addEventListener("change", refresh);
          body.querySelector("#svPwCopy")?.addEventListener("click", () => {
            navigator.clipboard?.writeText(body.querySelector("#svPwOut")?.value || "");
            window.cuteNotice?.("Password copied! 🔐", "success");
          });
        } else if (active === "vault") {
          const hasSaved = Boolean(localStorage.getItem(VAULT_KEY));
          body.innerHTML = `
            <div style="padding:12px;border-radius:14px;background:rgba(15,23,42,0.75);border:1px solid rgba(255,255,255,0.1);display:grid;gap:10px;">
              <strong>🔒 AES-GCM Encrypted Scratchpad (${hasSaved ? "Vault Saved" : "Empty"})</strong>
              <input id="svVaultPin" type="password" placeholder="Enter Master Passphrase…" style="padding:9px;border-radius:10px;background:rgba(0,0,0,0.4);color:#fff;border:1px solid rgba(255,255,255,0.16);" />
              <textarea id="svVaultText" rows="5" placeholder="Sensitive notes, recovery codes, or private reminders…"></textarea>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" id="svVaultEnc" class="button primary" style="padding:7px 14px;font-size:0.8rem;">🔒 Encrypt &amp; Save</button>
                <button type="button" id="svVaultDec" class="follow-button" style="padding:7px 14px;font-size:0.8rem;">🔓 Decrypt &amp; Open</button>
              </div>
            </div>
          `;
          body.querySelector("#svVaultEnc")?.addEventListener("click", async () => {
            const pass = body.querySelector("#svVaultPin")?.value;
            const txt = body.querySelector("#svVaultText")?.value || "";
            if (!pass) return window.cuteNotice?.("Enter a passphrase first.", "error");
            const enc = await encryptText(txt, pass);
            localStorage.setItem(VAULT_KEY, enc);
            window.cuteNotice?.("Encrypted & saved locally! 🔒", "success");
          });
          body.querySelector("#svVaultDec")?.addEventListener("click", async () => {
            const pass = body.querySelector("#svVaultPin")?.value;
            const b64 = localStorage.getItem(VAULT_KEY);
            if (!b64 || !pass) return window.cuteNotice?.("Need saved vault and passphrase.", "error");
            try {
              body.querySelector("#svVaultText").value = await decryptText(b64, pass);
              window.cuteNotice?.("Vault unlocked! 🔓", "success");
            } catch {
              window.cuteNotice?.("Wrong passphrase!", "error");
            }
          });
        } else if (active === "health") {
          const storageBytes = Object.keys(localStorage).reduce((sum, k) => sum + (localStorage.getItem(k) || "").length * 2, 0);
          body.innerHTML = `
            <div style="padding:12px;border-radius:14px;background:rgba(15,23,42,0.75);border:1px solid rgba(255,255,255,0.1);display:grid;gap:8px;">
              <strong>🩺 Live Site Diagnostics</strong>
              <small>Online Status: <strong>${navigator.onLine ? "🟢 Online" : "🔴 Offline"}</strong></small>
              <small>Local Storage Used: <strong>${(storageBytes / 1024).toFixed(1)} KB</strong> (${Object.keys(localStorage).length} keys)</small>
              <small>Viewport: <strong>${window.innerWidth}×${window.innerHeight}px</strong></small>
              <div id="svPingOut" style="font-size:0.82rem;color:#67e8f9;">Checking API latency…</div>
            </div>
          `;
          const t0 = performance.now();
          fetch("/sw.js", { cache: "no-store" })
            .then((r) => r.text())
            .then((txt) => {
              const m = txt.match(/CACHE\s*=\s*"([^"]+)"/);
              const ms = Math.round(performance.now() - t0);
              const out = body.querySelector("#svPingOut");
              if (out) out.textContent = `Ping: ${ms}ms · Active SW Build: ${m?.[1] || "unknown"}`;
            })
            .catch(() => {});
        } else {
          body.innerHTML = `
            <div style="padding:12px;border-radius:14px;background:rgba(15,23,42,0.75);border:1px solid rgba(255,255,255,0.1);display:grid;gap:10px;">
              <strong>💾 Full ARRAI Data Backup &amp; Restore</strong>
              <small style="color:var(--muted);">Export your playlists, notes, tasks, bookmarks, XP, and settings into one JSON file.</small>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" id="svExportAll" class="button primary" style="padding:8px 14px;font-size:0.8rem;">⬇ Export Full Backup (.json)</button>
                <label class="follow-button" style="padding:8px 14px;font-size:0.8rem;cursor:pointer;">⬆ Import Backup<input id="svImportAll" type="file" accept=".json" hidden /></label>
              </div>
            </div>
          `;
          body.querySelector("#svExportAll")?.addEventListener("click", () => {
            const dump = {};
            Object.keys(localStorage).filter((k) => k.startsWith("arrai")).forEach((k) => { dump[k] = localStorage.getItem(k); });
            const blob = new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `arrai-backup-${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 1500);
          });
          body.querySelector("#svImportAll")?.addEventListener("change", async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              const obj = JSON.parse(await f.text());
              Object.entries(obj).forEach(([k, v]) => { if (k.startsWith("arrai")) localStorage.setItem(k, String(v)); });
              window.cuteNotice?.("Backup restored! Refreshing… ✓", "success");
              setTimeout(() => location.reload(), 800);
            } catch {
              window.cuteNotice?.("Invalid backup JSON file.", "error");
            }
          });
        }
      };
      render();
    },
  };
})();
