// ARRAI Personal Wallet — Real Ledger, Razorpay Top-up, P2P Transfer & Withdrawals
const statusEl = document.querySelector("#walletStatus");
const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

let currentUser = null;
let activeRazorpayKey = null;
let ledger = { balanceMinor: 0, transactions: [] };
let userArraiWalletId = "";
let activeTxFilter = "all";
let activeTxSearch = "";

function setStatus(message, type = "") {
  if (!statusEl) return;
  statusEl.textContent = message;
  statusEl.className = `community-status wallet-status ${type}`;
}

function getStorageKey() {
  return `arrai_wallet_${currentUser?.id || "guest"}`;
}

function getMetaKey() {
  return `arrai_wallet_meta_${currentUser?.id || "guest"}`;
}

function loadLocalWallet() {
  try {
    const raw = localStorage.getItem(getStorageKey());
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.transactions)) ledger = parsed;
    }
  } catch {}
}

function saveLocalWallet() {
  try {
    localStorage.setItem(getStorageKey(), JSON.stringify(ledger));
    const metaKey = getMetaKey();
    const existing = JSON.parse(localStorage.getItem(metaKey) || "null");
    if (existing?.active) {
      existing.balanceMinor = ledger.balanceMinor;
      localStorage.setItem(metaKey, JSON.stringify(existing));
      window.arraiRefreshHeaderWallet?.();
    }
  } catch {}
}

async function postWalletEntryToServer(type, amount, category, description) {
  if (!window.arraiSupabase || !currentUser?.id) return null;
  try {
    const { data: { session } = {} } = await window.arraiSupabase.auth.getSession();
    if (!session?.access_token) return null;
    const res = await fetch("/api/wallet", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({
        type,
        amount: Math.round(Number(amount) * 100) / 100,
        category: String(category || "General").slice(0, 40),
        description: String(description || "Wallet Entry").slice(0, 100),
        idempotencyKey: crypto.randomUUID(),
      }),
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (data && Array.isArray(data.transactions)) {
      ledger = { balanceMinor: Number(data.balanceMinor) || 0, transactions: data.transactions };
      saveLocalWallet();
      renderLedger();
    }
    return data;
  } catch {
    return null;
  }
}

async function notifyOwnerFinancialDM(text) {
  if (!window.arraiSupabase || !currentUser?.id) return;
  try {
    const { data: ownerProf } = await window.arraiSupabase
      .from("profiles")
      .select("id")
      .eq("community_role", "owner")
      .limit(1)
      .maybeSingle();
    if (ownerProf?.id) {
      await window.arraiSupabase.from("direct_messages").insert({
        sender_id: currentUser.id,
        recipient_id: ownerProf.id,
        body: text,
      });
    }
  } catch {}
}

function monthStart() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

function renderLedger() {
  const thisMonth = ledger.transactions.filter((entry) => new Date(entry.created_at) >= monthStart());
  const income = thisMonth.filter((entry) => entry.type === "income").reduce((sum, entry) => sum + entry.amount_minor, 0);
  const spending = thisMonth.filter((entry) => entry.type === "expense").reduce((sum, entry) => sum + entry.amount_minor, 0);

  const balanceEl = document.querySelector("#walletBalance");
  const cardFiat = document.querySelector("#cardFiatBalance");
  const wdAvail = document.querySelector("#wdAvailBadge");
  const incomeEl = document.querySelector("#walletIncome");
  const spendingEl = document.querySelector("#walletSpending");
  const countEl = document.querySelector("#entryCount");

  const hide = localStorage.getItem("arrai_wallet_hide") === "1";
  if (balanceEl) balanceEl.textContent = hide ? "₹•••" : money.format(ledger.balanceMinor / 100);
  if (cardFiat) cardFiat.textContent = hide ? "₹•••" : money.format(ledger.balanceMinor / 100);
  if (wdAvail) wdAvail.textContent = hide ? "₹•••" : money.format(ledger.balanceMinor / 100);
  if (incomeEl) incomeEl.textContent = money.format(income / 100);
  if (spendingEl) spendingEl.textContent = money.format(spending / 100);
  if (countEl) countEl.textContent = `${ledger.transactions.length} ${ledger.transactions.length === 1 ? "entry" : "entries"}`;

  const list = document.querySelector("#walletTransactions");
  if (list) {
    list.replaceChildren();
    let filtered = activeTxFilter === "all"
      ? ledger.transactions
      : ledger.transactions.filter((e) => String(e.category || "").toLowerCase() === activeTxFilter.toLowerCase());
    if (activeTxSearch) {
      const q = activeTxSearch.toLowerCase();
      filtered = filtered.filter((e) => String(e.description || "").toLowerCase().includes(q) || String(e.category || "").toLowerCase().includes(q));
    }
    if (!filtered.length) {
      const empty = document.createElement("p");
      empty.className = "wallet-empty";
      empty.textContent = activeTxFilter === "all" ? "No entries yet. Add money via Razorpay to get started." : `No ${activeTxFilter} transactions yet.`;
      list.append(empty);
    } else {
      const sorted = [...filtered].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      sorted.slice(0, 30).forEach((entry) => {
        const li = document.createElement("div");
        li.className = `wallet-tx wallet-tx-${entry.type}`;
        const details = document.createElement("div");
        const title = document.createElement("strong");
        title.textContent = entry.description;
        const meta = document.createElement("small");
        meta.textContent = `${entry.category} · ${new Date(entry.created_at).toLocaleString()}`;
        details.append(title, meta);

        const amount = document.createElement("span");
        amount.className = "wallet-tx-amount";
        amount.textContent = `${entry.type === "income" ? "+" : "−"}${money.format(entry.amount_minor / 100)}`;

        li.append(details, amount);
        list.append(li);
      });
    }
  }
}

function creditWallet(amountRupees, description = "Wallet Top-up", category = "Top-up") {
  const minor = Math.round(Number(amountRupees) * 100);
  ledger.balanceMinor += minor;
  ledger.transactions.push({
    id: `tx-in-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type: "income",
    amount_minor: minor,
    category,
    description,
    created_at: new Date().toISOString(),
  });
  saveLocalWallet();
  renderLedger();
  setStatus(`Credited ${money.format(amountRupees)} to wallet balance ✓`, "success");
}

function debitWallet(amountRupees, description = "Transfer", category = "Transfer") {
  const minor = Math.round(Number(amountRupees) * 100);
  if (ledger.balanceMinor < minor) {
    setStatus("Insufficient wallet balance. Please add funds via Razorpay.", "error");
    return false;
  }
  ledger.balanceMinor -= minor;
  ledger.transactions.push({
    id: `tx-out-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type: "expense",
    amount_minor: minor,
    category,
    description,
    created_at: new Date().toISOString(),
  });
  saveLocalWallet();
  renderLedger();
  setStatus(`Completed ${money.format(amountRupees)}: ${description} ✓`, "success");
  return true;
}

// Fetch Live Razorpay Key from serverless endpoint
async function initRazorpayGateway() {
  try {
    const res = await fetch("/api/razorpay");
    if (res.ok) {
      const data = await res.json();
      if (data.keyId) activeRazorpayKey = data.keyId;
    }
  } catch {}
}
initRazorpayGateway();

// Add Money Fee Preview + Quick Chips
const topupAmountInput = document.querySelector("#topupAmount");
const updateTopupFeeNote = () => {
  const amt = Number(topupAmountInput?.value || 0);
  const fee = Math.round(amt * 0.05 * 100) / 100;
  const total = Math.round((amt + fee) * 100) / 100;
  const note = document.querySelector("#topupFeeNote");
  if (note) note.textContent = `Wallet Credit: ₹${amt} + 5% Adding Fee (₹${fee}) = Total Payable: ₹${total}`;
};
topupAmountInput?.addEventListener("input", updateTopupFeeNote);
document.querySelectorAll(".wallet-chip[data-quick-amount]").forEach((chip) => {
  chip.addEventListener("click", () => {
    const amt = chip.dataset.quickAmount;
    if (topupAmountInput && amt) {
      topupAmountInput.value = amt;
      updateTopupFeeNote();
      topupAmountInput.focus();
    }
  });
});

// Razorpay Add Money Form (Min ₹10, 5% Adding Fee, ARRAI Branded)
const topupForm = document.querySelector("#topupForm");
const topupStatus = document.querySelector("#topupStatus");

topupForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const amountVal = Number(topupAmountInput?.value || 0);
  if (!Number.isFinite(amountVal) || amountVal < 10) {
    setStatus("Minimum add money amount is ₹10.", "error");
    if (topupStatus) {
      topupStatus.textContent = "Minimum amount is ₹10.";
      topupStatus.style.color = "#fda4af";
    }
    return;
  }

  const feeVal = Math.round(amountVal * 0.05 * 100) / 100;
  const totalPayable = Math.round((amountVal + feeVal) * 100) / 100;
  const effectiveKey = activeRazorpayKey || window.RAZORPAY_KEY_ID;
  const savedMeta = (() => {
    try { return JSON.parse(localStorage.getItem(getMetaKey()) || "null"); } catch { return null; }
  })();

  if (!effectiveKey || typeof Razorpay === "undefined") {
    if (topupStatus) {
      topupStatus.textContent = "Razorpay gateway is loading or not configured on server. Please refresh or contact admin.";
      topupStatus.style.color = "#fda4af";
    }
    setStatus("Razorpay checkout unavailable right now.", "error");
    return;
  }

  const options = {
    key: effectiveKey,
    amount: Math.round(totalPayable * 100),
    currency: "INR",
    name: "ARRAI",
    description: `ARRAI Wallet Add Money (Credit ₹${amountVal} + 5% Fee)`,
    image: "assets/icon-192.png",
    theme: { color: "#0f172a" },
    prefill: {
      name: currentUser?.name || "ARRAI Member",
      email: savedMeta?.email || currentUser?.email || "",
      contact: savedMeta?.phone || "",
    },
    handler: async function (response) {
      const desc = `ARRAI Restock (Ref: ${response.razorpay_payment_id})`;
      creditWallet(amountVal, desc, "Top-up");
      await postWalletEntryToServer("income", amountVal, "Top-up", desc);
      await notifyOwnerFinancialDM(
        `[ARRAI FINANCIAL SYSTEM · RESTOCK ALERT]\nUser: ${currentUser?.name || "Member"} (${userArraiWalletId})\nCredited: +₹${amountVal} | Paid: ₹${totalPayable} (5% fee)\nNew Balance: ${money.format(ledger.balanceMinor / 100)}\nRef: ${response.razorpay_payment_id}`
      );
      if (topupStatus) {
        topupStatus.textContent = `₹${amountVal} restocked to your ARRAI Wallet! Ref: ${response.razorpay_payment_id}`;
        topupStatus.style.color = "#86efac";
      }
    },
    modal: {
      ondismiss: function () {
        if (topupStatus) {
          topupStatus.textContent = "Payment window closed.";
          topupStatus.style.color = "#94a3b8";
        }
      },
    },
  };

  try {
    const rzpInstance = new Razorpay(options);
    rzpInstance.open();
  } catch {
    if (topupStatus) {
      topupStatus.textContent = "Could not open Razorpay checkout. Please try again.";
      topupStatus.style.color = "#fda4af";
    }
  }
});

async function syncServerWallet() {
  if (!window.arraiSupabase || !currentUser) return false;
  try {
    const { data: { session } = {} } = await window.arraiSupabase.auth.getSession();
    if (!session?.access_token) return false;
    const res = await fetch("/api/wallet", {
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    if (!res.ok) return false;
    const data = await res.json();
    ledger = {
      balanceMinor: Number(data.balanceMinor) || 0,
      transactions: Array.isArray(data.transactions) ? data.transactions : [],
    };
    saveLocalWallet();
    return true;
  } catch {
    return false;
  }
}

function isPinValid(entered, savedPin) {
  const clean = String(entered || "").trim();
  const stored = String(savedPin || "").trim();
  if (!stored || stored === "0000" || stored === "00") {
    return clean === "0000";
  }
  return clean === stored;
}

async function setupWalletFlow(user) {
  currentUser = user || null;
  const userId = user?.id || "guest";
  let username = (user?.email?.split("@")[0] || "member").toLowerCase().replace(/[^a-z0-9_]/g, "") || "member";
  let remoteWallet = null;
  let profilePhone = "";
  let profileUpi = "";

  if (user?.id && window.arraiSupabase) {
    try {
      const { data: prof } = await window.arraiSupabase
        .from("profiles")
        .select("username,phone_number,bio")
        .eq("id", user.id)
        .maybeSingle();
      if (prof?.username) username = prof.username;
      if (prof?.phone_number) profilePhone = prof.phone_number;
      const bm = String(prof?.bio || "").match(/\[arrai-socials:([^\]]+)\]/);
      if (bm) {
        try {
          const parsedBio = JSON.parse(bm[1]);
          if (parsedBio?.upi_id) profileUpi = parsedBio.upi_id;
        } catch {}
      }
    } catch {}
  }

  const metaKey = getMetaKey();
  let walletMeta = remoteWallet || (() => {
    try { return JSON.parse(localStorage.getItem(metaKey) || "null"); } catch { return null; }
  })();
  // Auto-create wallet by default for signed-in users so they never have to repeat setup
  if (!walletMeta?.active && user?.id) {
    walletMeta = {
      active: true,
      address: `${username}@arrai`,
      pin: "00",
      phone: profilePhone || "",
      email: user.email || "",
      upiId: profileUpi || "",
      balanceMinor: ledger.balanceMinor || 0,
      createdAt: new Date().toISOString(),
    };
    localStorage.setItem(metaKey, JSON.stringify(walletMeta));
    if (window.arraiSupabase) {
      try {
        const { data: prof } = await window.arraiSupabase.from("profiles").select("social_links").eq("id", user.id).maybeSingle();
        const sl = { ...(prof?.social_links || {}), wallet: walletMeta };
        await window.arraiSupabase.from("profiles").update({ social_links: sl }).eq("id", user.id);
      } catch {}
    }
    window.arraiRefreshHeaderWallet?.();
  } else if (walletMeta?.active) {
    localStorage.setItem(metaKey, JSON.stringify(walletMeta));
  }

  const createCard = document.querySelector("#walletCreateCard");
  const activeArea = document.querySelector("#walletActiveArea");
  const guestBanner = document.querySelector("#walletGuestBanner");
  if (guestBanner) guestBanner.hidden = Boolean(user?.id);

  // Suggest handle & prefill phone (never hardcode anyone else's email)
  const handleInput = document.querySelector("#createWalletHandle");
  const phoneInput = document.querySelector("#createWalletPhone");
  const emailInput = document.querySelector("#createWalletEmail");
  if (handleInput && !handleInput.value) handleInput.value = user?.id ? username : "";
  if (phoneInput && !phoneInput.value) phoneInput.value = walletMeta?.phone || profilePhone || "";
  if (emailInput && !emailInput.value) emailInput.value = walletMeta?.email || user?.email || "";

  const applyWalletVisibility = (meta) => {
    if (!meta?.active) {
      if (createCard) createCard.hidden = false;
      if (activeArea) activeArea.hidden = true;
    } else {
      if (createCard) createCard.hidden = true;
      if (activeArea) activeArea.hidden = false;
    }
  };
  applyWalletVisibility(walletMeta);

  let walletAddress = walletMeta?.address || `${username}@arrai`;
  userArraiWalletId = walletAddress;
  const syncAddressUI = (addr, upiId) => {
    const idEl = document.querySelector("#cardWalletId");
    if (idEl) idEl.textContent = addr;
    const addrBadge = document.querySelector("#walletAddrBadge");
    if (addrBadge) addrBadge.textContent = `Address: ${addr}`;
    const upiEl = document.querySelector("#walletUpiSummary");
    if (upiEl) upiEl.textContent = upiId ? `Receiving UPI: ${upiId}` : "No receiving UPI linked";
  };
  syncAddressUI(walletAddress, walletMeta?.upiId || profileUpi);

  // Copy wallet address chip
  document.querySelector("#cardWalletIdChip")?.addEventListener("click", () => {
    navigator.clipboard?.writeText(userArraiWalletId).then(() => {
      setStatus(`Copied Wallet Address: ${userArraiWalletId} ✓`, "success");
    });
  });

  // Create Wallet Submit (One-time email check + custom handle + phone + PIN)
  document.querySelector("#createWalletForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const rawHandle = document.querySelector("#createWalletHandle")?.value.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, "") || "";
    const phone = document.querySelector("#createWalletPhone")?.value.trim() || "";
    const email = (document.querySelector("#createWalletEmail")?.value.trim() || "").toLowerCase();
    const p1 = document.querySelector("#createWalletPin")?.value.trim() || "";
    const p2 = document.querySelector("#confirmWalletPin")?.value.trim() || "";

    if (rawHandle.length < 3) {
      setStatus("Wallet handle must be at least 3 characters.", "error");
      return;
    }
    if (phone.replace(/\D/g, "").length < 8) {
      setStatus("Please enter a valid mobile number (at least 8 digits).", "error");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus("Please enter a valid email address.", "error");
      return;
    }
    if (!/^\d{4}$/.test(p1) || p1 !== p2) {
      setStatus("PINs must be 4 digits and match.", "error");
      return;
    }

    // One-time email check: prevent reusing an email that already created a wallet
    let usedEmails = [];
    try { usedEmails = JSON.parse(localStorage.getItem("arrai_used_wallet_emails") || "[]"); } catch {}
    if (usedEmails.includes(email)) {
      setStatus("This email is already registered to an ARRAI Wallet. Each email can only be used once.", "error");
      return;
    }
    if (window.arraiSupabase) {
      try {
        const { data: existingEmailProf } = await window.arraiSupabase
          .from("profiles")
          .select("id")
          .contains("social_links", { wallet: { email } })
          .limit(1);
        if (existingEmailProf?.length && existingEmailProf[0].id !== user?.id) {
          setStatus("This email is already linked to another ARRAI Wallet.", "error");
          return;
        }
      } catch {}
    }

    walletAddress = `${rawHandle}@arrai`;
    userArraiWalletId = walletAddress;
    const newMeta = {
      active: true,
      address: walletAddress,
      pin: p1,
      phone,
      email,
      upiId: profileUpi || "",
      balanceMinor: ledger.balanceMinor || 0,
      createdAt: new Date().toISOString(),
    };

    usedEmails.push(email);
    try { localStorage.setItem("arrai_used_wallet_emails", JSON.stringify(usedEmails)); } catch {}
    localStorage.setItem(metaKey, JSON.stringify(newMeta));
    walletMeta = newMeta;

    if (user?.id && window.arraiSupabase) {
      try {
        const { data: prof } = await window.arraiSupabase.from("profiles").select("social_links").eq("id", user.id).maybeSingle();
        const sl = { ...(prof?.social_links || {}), wallet: newMeta };
        await window.arraiSupabase.from("profiles").update({ phone_number: phone, social_links: sl }).eq("id", user.id);
      } catch {}
    }

    await notifyOwnerFinancialDM(
      `[WALLET CREATED]\nUser: ${user?.name || rawHandle} (@${username})\nWallet: ${walletAddress}\nEmail: ${email}\nPhone: ${phone}`
    );

    applyWalletVisibility(newMeta);
    syncAddressUI(walletAddress, newMeta.upiId);
    renderLedger();
    window.arraiRefreshHeaderWallet?.();
    setStatus(`Wallet ${walletAddress} created! Alerts enabled for ${email} & ${phone} ✦`, "success");
    window.cuteNotice?.(`Wallet ${walletAddress} created! ✦`);
  });

  // Customize Wallet Address, UPI ID, PIN & Security Question
  const customPanel = document.querySelector("#walletCustomizePanel");
  const customHandleInput = document.querySelector("#customHandleInput");
  const customUpiInput = document.querySelector("#customUpiInput");
  const customSecQ = document.querySelector("#customSecQuestion");
  const customSecA = document.querySelector("#customSecAnswer");
  const resetQText = document.querySelector("#resetPinQuestionText");
  const openCustomize = () => {
    if (!customPanel) return;
    if (customHandleInput) customHandleInput.value = userArraiWalletId.replace(/@arrai$/i, "");
    if (customUpiInput) customUpiInput.value = walletMeta?.upiId || profileUpi || "";
    if (customSecQ) customSecQ.value = walletMeta?.securityQuestion || "";
    if (customSecA) customSecA.value = walletMeta?.securityAnswer || "";
    if (resetQText) {
      resetQText.textContent = walletMeta?.securityQuestion
        ? `Security Question: ${walletMeta.securityQuestion}`
        : "Set a Security Question above first to enable instant PIN reset.";
    }
    customPanel.hidden = false;
  };
  document.querySelector("#editWalletAddrBtn")?.addEventListener("click", openCustomize);
  document.querySelector("#editOwnUpiBtn")?.addEventListener("click", openCustomize);
  document.querySelector("#closeCustomizeBtn")?.addEventListener("click", () => {
    if (customPanel) customPanel.hidden = true;
  });

  document.querySelector("#customizeWalletForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nextHandle = customHandleInput?.value.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, "") || "";
    const nextUpi = customUpiInput?.value.trim() || "";
    const nextPin = document.querySelector("#customPinInput")?.value.trim() || "";
    const nextQ = customSecQ?.value.trim() || "";
    const nextA = customSecA?.value.trim() || "";
    if (nextHandle.length < 3) {
      setStatus("Handle must be at least 3 characters.", "error");
      return;
    }
    if (nextPin && !/^\d{2,4}$/.test(nextPin)) {
      setStatus("New PIN must be 2 to 4 digits.", "error");
      return;
    }
    walletAddress = `${nextHandle}@arrai`;
    userArraiWalletId = walletAddress;
    walletMeta = {
      ...(walletMeta || {}),
      active: true,
      address: walletAddress,
      upiId: nextUpi,
      ...(nextPin ? { pin: nextPin } : {}),
      ...(nextQ ? { securityQuestion: nextQ } : {}),
      ...(nextA ? { securityAnswer: nextA } : {}),
    };
    localStorage.setItem(metaKey, JSON.stringify(walletMeta));
    if (user?.id && window.arraiSupabase) {
      try {
        const { data: prof } = await window.arraiSupabase.from("profiles").select("bio").eq("id", user.id).maybeSingle();
        const rawBio = String(prof?.bio || "");
        let existingSocials = {};
        const bm = rawBio.match(/\[arrai-socials:([^\]]+)\]/);
        if (bm) { try { existingSocials = JSON.parse(bm[1]); } catch {} }
        if (nextUpi) existingSocials.upi_id = nextUpi;
        else delete existingSocials.upi_id;
        const cleanBio = rawBio.replace(/\s*\[arrai-socials:[^\]]+\]/g, "").trim();
        const nextBio = Object.keys(existingSocials).length
          ? `${cleanBio}\n[arrai-socials:${JSON.stringify(existingSocials)}]`.trim()
          : cleanBio;
        await window.arraiSupabase.from("profiles").update({ bio: nextBio }).eq("id", user.id);
        await window.arraiSupabase.auth.updateUser({ data: { social_links: existingSocials } }).catch(() => {});
      } catch {}
    }
    syncAddressUI(walletAddress, nextUpi);
    if (resetQText && nextQ) resetQText.textContent = `Security Question: ${nextQ}`;
    if (customPanel) customPanel.hidden = true;
    window.arraiRefreshHeaderWallet?.();
    setStatus(`Updated wallet settings (${walletAddress}) ✓`, "success");
  });

  document.querySelector("#resetPinForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const st = document.querySelector("#resetPinStatus");
    const ans = document.querySelector("#resetSecAnswerInput")?.value.trim().toLowerCase() || "";
    const newPin = document.querySelector("#resetNewPinInput")?.value.trim() || "";
    const savedAns = String(walletMeta?.securityAnswer || "").trim().toLowerCase();
    if (!savedAns) {
      if (st) { st.textContent = "Please set a Security Question & Answer above first."; st.style.color = "#fda4af"; }
      return;
    }
    if (ans !== savedAns) {
      if (st) { st.textContent = "Incorrect Security Answer."; st.style.color = "#fda4af"; }
      return;
    }
    if (!/^\d{4}$/.test(newPin)) {
      if (st) { st.textContent = "New PIN must be 4 digits."; st.style.color = "#fda4af"; }
      return;
    }
    walletMeta = { ...(walletMeta || {}), active: true, pin: newPin };
    localStorage.setItem(metaKey, JSON.stringify(walletMeta));
    if (user?.id && window.arraiSupabase) {
      try {
        const { data: prof } = await window.arraiSupabase.from("profiles").select("social_links").eq("id", user.id).maybeSingle();
        const sl = { ...(prof?.social_links || {}), wallet: walletMeta };
        await window.arraiSupabase.from("profiles").update({ social_links: sl }).eq("id", user.id);
      } catch {}
    }
    e.currentTarget.reset();
    if (st) { st.textContent = "Wallet PIN reset successfully! ✓"; st.style.color = "#86efac"; }
    window.cuteNotice?.("Wallet PIN updated! 🔑");
  });

  // Lock / Close Wallet View
  document.querySelector("#closeWalletViewBtn")?.addEventListener("click", () => {
    if (activeArea) activeArea.hidden = true;
    setStatus("Wallet view locked. Refresh page to unlock.", "info");
  });

  // Live Site-Wide User Search for P2P Transfers (with Direct UPI detection)
  const userSearchInput = document.querySelector("#p2pUserSearch");
  const userResultsBox = document.querySelector("#p2pUserResults");
  const p2pTo = document.querySelector("#p2pToInput");
  const p2pRecipientId = document.querySelector("#p2pRecipientId");
  const p2pRecipientUpi = document.querySelector("#p2pRecipientUpi");
  const directUpiBox = document.querySelector("#p2pDirectUpiBox");
  const directUpiLabel = document.querySelector("#p2pDirectUpiLabel");
  const directUpiBtn = document.querySelector("#p2pDirectUpiBtn");
  let searchTimer = null;

  const updateDirectUpiOption = (name, upiId) => {
    if (!directUpiBox || !directUpiBtn || !directUpiLabel) return;
    if (upiId) {
      const amt = Number(document.querySelector("#p2pAmountInput")?.value || 0);
      const upiUrl = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(name || "ARRAI Member")}${amt > 0 ? `&am=${amt}` : ""}&cu=INR`;
      directUpiLabel.textContent = `Direct UPI linked: ${upiId}`;
      directUpiBtn.href = upiUrl;
      directUpiBox.hidden = false;
    } else {
      directUpiBox.hidden = true;
    }
  };

  const renderUserResults = (users) => {
    if (!userResultsBox) return;
    userResultsBox.replaceChildren();
    if (!users.length) {
      userResultsBox.style.display = "block";
      const empty = document.createElement("p");
      empty.style.cssText = "margin:6px 8px; font-size:0.8rem; color:#94a3b8;";
      empty.textContent = "No matching ARRAI users found.";
      userResultsBox.append(empty);
      return;
    }
    userResultsBox.style.display = "block";
    users.forEach((u) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.style.cssText = "width:100%; display:flex; align-items:center; justify-content:space-between; gap:10px; padding:8px 10px; border:none; border-radius:8px; background:transparent; color:#f8fafc; cursor:pointer; text-align:left;";
      btn.addEventListener("mouseenter", () => { btn.style.background = "rgba(56,189,248,0.14)"; });
      btn.addEventListener("mouseleave", () => { btn.style.background = "transparent"; });

      const left = document.createElement("div");
      left.style.cssText = "display:flex; align-items:center; gap:8px; min-width:0;";
      const avatar = document.createElement("img");
      avatar.src = u.avatar_url || "assets/icon-192.png";
      avatar.alt = "";
      avatar.style.cssText = "width:28px; height:28px; border-radius:50%; object-fit:cover; flex-shrink:0;";
      const textWrap = document.createElement("div");
      textWrap.style.cssText = "min-width:0;";
      const nameEl = document.createElement("strong");
      nameEl.style.cssText = "display:block; font-size:0.84rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;";
      nameEl.textContent = `${u.display_name || u.username}${u.gold_tick ? " ✦" : u.blue_tick ? " ✓" : ""}`;
      const handleEl = document.createElement("small");
      handleEl.style.cssText = "color:#38bdf8; font-size:0.74rem;";
      const recAddr = u.social_links?.wallet?.address || `${u.username}@arrai`;
      handleEl.textContent = recAddr;
      textWrap.append(nameEl, handleEl);
      left.append(avatar, textWrap);

      const pick = document.createElement("span");
      pick.style.cssText = "font-size:0.72rem; color:#86efac; font-weight:700; flex-shrink:0;";
      pick.textContent = u.social_links?.upi_id ? "Wallet + UPI →" : "Select →";
      btn.append(left, pick);

      btn.addEventListener("click", () => {
        if (p2pTo) p2pTo.value = recAddr;
        if (p2pRecipientId) p2pRecipientId.value = u.id || "";
        const recUpi = u.social_links?.upi_id || u.social_links?.wallet?.upiId || "";
        if (p2pRecipientUpi) p2pRecipientUpi.value = recUpi;
        if (userSearchInput) userSearchInput.value = `${u.display_name || u.username} (@${u.username})`;
        updateDirectUpiOption(u.display_name || u.username, recUpi);
        userResultsBox.style.display = "none";
      });
      userResultsBox.append(btn);
    });
  };

  userSearchInput?.addEventListener("input", () => {
    clearTimeout(searchTimer);
    const q = userSearchInput.value.trim().replace(/^@/, "");
    if (!q) {
      if (userResultsBox) userResultsBox.style.display = "none";
      return;
    }
    searchTimer = setTimeout(async () => {
      if (!window.arraiSupabase) return;
      try {
        const clean = q.replace(/[%_,]/g, "");
        const { data } = await window.arraiSupabase
          .from("profiles")
          .select("id,username,display_name,avatar_url,blue_tick,gold_tick")
          .or(`username.ilike.%${clean}%,display_name.ilike.%${clean}%`)
          .limit(8);
        renderUserResults((data || []).filter((row) => row.username));
      } catch {}
    }, 200);
  });

  const toParam = new URLSearchParams(location.search).get("to");
  if (toParam && p2pTo) {
    p2pTo.value = toParam.includes("@") ? toParam : `${toParam}@arrai`;
    if (window.arraiSupabase) {
      const cleanTo = toParam.replace(/@arrai$/i, "").replace(/^@/, "").toLowerCase();
      window.arraiSupabase
        .from("profiles")
        .select("id,display_name")
        .eq("username", cleanTo)
        .maybeSingle()
        .then(({ data }) => {
          if (data?.id && p2pRecipientId) p2pRecipientId.value = data.id;
          const recUpi = data?.social_links?.upi_id || data?.social_links?.wallet?.upiId || "";
          if (recUpi && p2pRecipientUpi) p2pRecipientUpi.value = recUpi;
          updateDirectUpiOption(data?.display_name || cleanTo, recUpi);
        })
        .catch(() => {});
    }
  }

  document.querySelector("#p2pAmountInput")?.addEventListener("input", (e) => {
    const amt = Number(e.target.value || 0);
    const fee = amt > 500 ? Math.round(amt * 0.01 * 100) / 100 : 0;
    const note = document.querySelector("#p2pFeeNote");
    if (note) note.textContent = `Fee: ₹${fee} · Total debit: ₹${(amt + fee).toFixed(2)}`;
    if (p2pRecipientUpi?.value) updateDirectUpiOption(p2pTo?.value, p2pRecipientUpi.value);
  });

  // P2P Wallet Transfer Submit (Real Server-Side Atomic Transfer + Company Receipt)
  document.querySelector("#p2pTransferForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const meta = JSON.parse(localStorage.getItem(metaKey) || "null");
    const toVal = p2pTo?.value.trim() || "";
    const amt = Number(document.querySelector("#p2pAmountInput")?.value || 0);
    const pin = document.querySelector("#p2pPinInput")?.value.trim() || "";
    const p2pTransferStatus = document.querySelector("#p2pTransferStatus");
    if (!meta?.active || !isPinValid(pin, meta.pin)) {
      if (p2pTransferStatus) { p2pTransferStatus.textContent = "Incorrect Wallet PIN (default is 0000)."; p2pTransferStatus.style.color = "#fda4af"; }
      setStatus("Incorrect Wallet PIN.", "error");
      return;
    }
    if (!toVal || amt <= 0) return;

    if (user?.id && window.arraiSupabase) {
      try {
        if (p2pTransferStatus) { p2pTransferStatus.textContent = "Processing transfer…"; p2pTransferStatus.style.color = "var(--sky)"; }
        const { data: { session } = {} } = await window.arraiSupabase.auth.getSession();
        if (session?.access_token) {
          const res = await fetch("/api/wallet", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
            body: JSON.stringify({
              action: "transfer",
              recipientId: p2pRecipientId?.value.trim() || "",
              recipientHandle: toVal,
              amount: amt,
              note: "P2P Wallet Transfer",
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            if (p2pTransferStatus) { p2pTransferStatus.textContent = data.error || "Transfer failed."; p2pTransferStatus.style.color = "#fda4af"; }
            setStatus(data.error || "Transfer failed.", "error");
            return;
          }
          ledger = {
            balanceMinor: Number(data.balanceMinor) || 0,
            transactions: Array.isArray(data.transactions) ? data.transactions : ledger.transactions,
          };
          saveLocalWallet();
          renderLedger();
          e.currentTarget.reset();
          if (p2pRecipientId) p2pRecipientId.value = "";
          if (p2pRecipientUpi) p2pRecipientUpi.value = "";
          if (directUpiBox) directUpiBox.hidden = true;
          if (p2pTransferStatus) {
            p2pTransferStatus.textContent = `Sent ₹${amt} to ${data.recipientAddress || toVal} ✓ (Ref: ${data.refId})`;
            p2pTransferStatus.style.color = "#86efac";
          }
          setStatus(`Sent ₹${amt} to ${data.recipientAddress || toVal} ✓`, "success");
          window.cuteNotice?.(`Sent ₹${amt} to ${data.recipientAddress || toVal}! 💸`);
          return;
        }
      } catch {}
    }

    const fee = amt > 500 ? Math.round(amt * 0.01 * 100) / 100 : 0;
    const total = amt + fee;
    const desc = `Transfer to ${toVal}${fee ? ` (incl. ₹${fee} fee)` : ""}`;
    if (!debitWallet(total, desc, "Transfer")) return;
    e.currentTarget.reset();
    if (p2pTransferStatus) {
      p2pTransferStatus.textContent = `Sent ₹${amt} to ${toVal} ✓`;
      p2pTransferStatus.style.color = "#86efac";
    }
    window.cuteNotice?.(`Sent ₹${amt} to ${toVal}! 💸`);
  });

  // Withdraw Money (7-Day Payout -> Owner DM)
  const wdMethod = document.querySelector("#wdMethod");
  const wdUpiBox = document.querySelector("#wdUpiFields");
  const wdBankBox = document.querySelector("#wdBankFields");
  const wdUseLinkedBtn = document.querySelector("#wdUseLinkedUpi");
  const linkedUpiVal = walletMeta?.upiId || profileUpi || "";
  if (wdUseLinkedBtn && linkedUpiVal) {
    wdUseLinkedBtn.hidden = false;
    wdUseLinkedBtn.addEventListener("click", () => {
      const upiEl = document.querySelector("#wdUpi");
      if (upiEl) upiEl.value = linkedUpiVal;
    });
  }
  wdMethod?.addEventListener("change", () => {
    const isBank = wdMethod.value === "bank";
    if (wdUpiBox) wdUpiBox.hidden = isBank;
    if (wdBankBox) wdBankBox.hidden = !isBank;
  });

  document.querySelector("#withdrawForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const meta = JSON.parse(localStorage.getItem(metaKey) || "null");
    const amt = Number(document.querySelector("#wdAmount")?.value || 0);
    const method = wdMethod?.value || "upi";
    const pin = document.querySelector("#wdPin")?.value.trim();
    const wdStatus = document.querySelector("#wdStatus");
    if (!meta?.active || !isPinValid(pin, meta.pin)) {
      if (wdStatus) { wdStatus.textContent = "Incorrect Wallet PIN (default is 0000)."; wdStatus.style.color = "#fda4af"; }
      return;
    }
    if (amt < 10) {
      if (wdStatus) { wdStatus.textContent = "Minimum withdrawal is ₹10."; wdStatus.style.color = "#fda4af"; }
      return;
    }
    const payoutDetails = method === "bank"
      ? `Bank: ${document.querySelector("#wdHolder")?.value.trim()} | A/C: ${document.querySelector("#wdAcc")?.value.trim()} | IFSC: ${document.querySelector("#wdIfsc")?.value.trim().toUpperCase()}`
      : `UPI ID: ${document.querySelector("#wdUpi")?.value.trim()}`;
    const desc = `Withdrawal Request (${payoutDetails})`;
    if (!debitWallet(amt, desc, "Withdrawal")) return;
    await postWalletEntryToServer("expense", amt, "Withdrawal", desc);

    await notifyOwnerFinancialDM(
      `[ARRAI FINANCIAL SYSTEM · WITHDRAWAL REQUEST]\nFrom: ${user?.name || username} (@${username})\nWallet: ${walletAddress}\nAmount: ₹${amt} (7-Day Settlement)\n${payoutDetails}\nUpdated Balance: ${money.format(ledger.balanceMinor / 100)}`
    );

    e.currentTarget.reset();
    if (wdStatus) {
      wdStatus.textContent = `Withdrawal of ₹${amt} requested! Admin notified—payout within 7 days.`;
      wdStatus.style.color = "#86efac";
    }
    window.cuteNotice?.("Withdrawal request sent! 🏦");
  });

  // Phone & Bill Recharge (Google Pay / PhonePe / Paytm / Any UPI / ARRAI Wallet)
  const rcType = document.querySelector("#rcType");
  const rcOperator = document.querySelector("#rcOperator");
  const rcNumber = document.querySelector("#rcNumber");
  const rcAmount = document.querySelector("#rcAmount");
  const rcStatus = document.querySelector("#rcStatus");
  const rcGpayBtn = document.querySelector("#rcGpayBtn");
  const rcPhonePeBtn = document.querySelector("#rcPhonePeBtn");
  const rcPaytmBtn = document.querySelector("#rcPaytmBtn");
  const rcUpiBtn = document.querySelector("#rcUpiBtn");

  const syncRechargeLinks = () => {
    const amt = Math.max(10, Number(rcAmount?.value || 299));
    const num = (rcNumber?.value || "").trim() || "Mobile";
    const op = rcOperator?.value || "Prepaid";
    const type = rcType?.value || "Recharge";
    const note = encodeURIComponent(`ARRAI ${type} ${op} ${num}`);
    const query = `pa=kuzu@ptyes&pn=ARRAI%20Recharge&am=${amt}&cu=INR&tn=${note}`;
    if (rcGpayBtn) rcGpayBtn.href = `tez://upi/pay?${query}`;
    if (rcPhonePeBtn) rcPhonePeBtn.href = `phonepe://pay?${query}`;
    if (rcPaytmBtn) rcPaytmBtn.href = `paytmmp://pay?${query}`;
    if (rcUpiBtn) rcUpiBtn.href = `upi://pay?${query}`;
  };
  [rcType, rcOperator, rcNumber, rcAmount].forEach((el) => el?.addEventListener("input", syncRechargeLinks));
  syncRechargeLinks();

  document.querySelectorAll(".rc-plan-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (rcAmount) rcAmount.value = btn.dataset.rcAmt || "299";
      syncRechargeLinks();
    });
  });

  [rcGpayBtn, rcPhonePeBtn, rcPaytmBtn, rcUpiBtn].forEach((link) => {
    link?.addEventListener("click", async (e) => {
      const num = (rcNumber?.value || "").trim();
      const amt = Number(rcAmount?.value || 0);
      if (num.length < 8 || amt < 10) {
        e.preventDefault();
        if (rcStatus) { rcStatus.textContent = "Enter a valid number and amount (min ₹10) first."; rcStatus.style.color = "#fda4af"; }
        return;
      }
      syncRechargeLinks();
      const appName = link.textContent?.replace(/[↗]/g, "").trim() || "UPI";
      const desc = `${rcType?.value || "Recharge"} (${rcOperator?.value || ""}) · ${num} · via ${appName}`;
      ledger.transactions.unshift({
        id: `rc-upi-${Date.now()}`,
        type: "expense",
        amount_minor: Math.round(amt * 100),
        category: "Recharge",
        description: desc,
        created_at: new Date().toISOString(),
      });
      saveLocalWallet();
      renderLedger();
      postWalletEntryToServer("expense", amt, "Recharge", desc);
      if (rcStatus) { rcStatus.textContent = `Opening ${appName} for ₹${amt} (${rcOperator?.value} · ${num}) — logged in history ✓`; rcStatus.style.color = "var(--sky)"; }
      notifyOwnerFinancialDM(
        `[ARRAI RECHARGE · UPI INTENT]\nUser: ${user?.name || username} (@${username})\nService: ${rcType?.value} · ${rcOperator?.value}\nNumber: ${num}\nAmount: ₹${amt} via ${appName}`
      );
    });
  });

  document.querySelector("#rcRazorpayBtn")?.addEventListener("click", () => {
    const num = (rcNumber?.value || "").trim();
    const amt = Number(rcAmount?.value || 0);
    if (num.length < 8 || amt < 10) {
      if (rcStatus) { rcStatus.textContent = "Enter a valid number and amount (min ₹10) first."; rcStatus.style.color = "#fda4af"; }
      return;
    }
    const effectiveKey = activeRazorpayKey || window.RAZORPAY_KEY_ID;
    if (!effectiveKey || typeof Razorpay === "undefined") {
      if (rcStatus) { rcStatus.textContent = "Razorpay gateway is loading or unavailable. Try Google Pay / UPI or Wallet."; rcStatus.style.color = "#fda4af"; }
      return;
    }
    const meta = (() => { try { return JSON.parse(localStorage.getItem(metaKey) || "null"); } catch { return null; } })();
    const svcLabel = `${rcType?.value || "Recharge"} (${rcOperator?.value || ""}) · ${num}`;
    const rzp = new Razorpay({
      key: effectiveKey,
      amount: Math.round(amt * 100),
      currency: "INR",
      name: "ARRAI",
      description: svcLabel,
      image: "assets/icon-192.png",
      theme: { color: "#0f172a" },
      prefill: {
        name: user?.name || "ARRAI Member",
        email: meta?.email || user?.email || "",
        contact: meta?.phone || num,
      },
      handler: async function (response) {
        const desc = `${svcLabel} · Razorpay Ref: ${response.razorpay_payment_id}`;
        ledger.transactions.unshift({
          id: `rc-rzp-${Date.now()}`,
          type: "expense",
          amount_minor: Math.round(amt * 100),
          category: "Recharge",
          description: desc,
          created_at: new Date().toISOString(),
        });
        saveLocalWallet();
        renderLedger();
        await postWalletEntryToServer("expense", amt, "Recharge", desc);
        await notifyOwnerFinancialDM(
          `[ARRAI RECHARGE · RAZORPAY PAID]\nUser: ${user?.name || username} (@${username})\nService: ${svcLabel}\nAmount: ₹${amt}\nRef: ${response.razorpay_payment_id}`
        );
        if (rcStatus) { rcStatus.textContent = `Paid ₹${amt} via Razorpay for ${num} ✓ (Ref: ${response.razorpay_payment_id})`; rcStatus.style.color = "#86efac"; }
        window.cuteNotice?.(`Recharge ₹${amt} paid via Razorpay! 📱`);
      },
      modal: {
        ondismiss: function () {
          if (rcStatus) { rcStatus.textContent = "Razorpay recharge window closed."; rcStatus.style.color = "#94a3b8"; }
        },
      },
    });
    try { rzp.open(); } catch {
      if (rcStatus) { rcStatus.textContent = "Could not open Razorpay checkout."; rcStatus.style.color = "#fda4af"; }
    }
  });

  document.querySelector("#rechargeForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const meta = JSON.parse(localStorage.getItem(metaKey) || "null");
    const num = (rcNumber?.value || "").trim();
    const amt = Number(rcAmount?.value || 0);
    const pin = (document.querySelector("#rcPin")?.value || "").trim();
    if (!meta?.active || !isPinValid(pin, meta.pin)) {
      if (rcStatus) { rcStatus.textContent = "Enter valid Wallet PIN (default is 0000)."; rcStatus.style.color = "#fda4af"; }
      return;
    }
    if (num.length < 8 || amt < 10) {
      if (rcStatus) { rcStatus.textContent = "Enter a valid number and amount (min ₹10)."; rcStatus.style.color = "#fda4af"; }
      return;
    }
    const desc = `${rcType?.value || "Recharge"} (${rcOperator?.value || ""}) · ${num}`;
    if (!debitWallet(amt, desc, "Recharge")) return;
    await postWalletEntryToServer("expense", amt, "Recharge", desc);
    await notifyOwnerFinancialDM(
      `[ARRAI RECHARGE · WALLET PAID]\nFrom: ${user?.name || username} (@${username})\nWallet: ${walletAddress}\nService: ${desc}\nAmount: ₹${amt}\nUpdated Balance: ${money.format(ledger.balanceMinor / 100)}`
    );
    e.currentTarget.reset();
    if (rcAmount) rcAmount.value = "299";
    syncRechargeLinks();
    if (rcStatus) { rcStatus.textContent = `Recharge request ₹${amt} for ${num} (${rcOperator?.value}) submitted ✓`; rcStatus.style.color = "#86efac"; }
    window.cuteNotice?.(`Recharge ₹${amt} submitted for ${num}! 📱`);
  });

  // Hide / Unhide Balance Toggle
  document.querySelector("#toggleWalletEyeBtn")?.addEventListener("click", () => {
    const next = localStorage.getItem("arrai_wallet_hide") !== "1";
    localStorage.setItem("arrai_wallet_hide", next ? "1" : "0");
    renderLedger();
    window.arraiRefreshHeaderWallet?.();
  });

  const ownerEl = document.querySelector("#walletOwnerText");
  const greetingEl = document.querySelector("#walletGreeting");
  if (user?.id) {
    if (ownerEl) ownerEl.textContent = `Logged in as ${user.name || user.email} · ${walletAddress}`;
    if (greetingEl) greetingEl.textContent = `Welcome, ${user.name || "Member"}! Your ARRAI Wallet (${walletAddress}) is ready.`;
    const synced = await syncServerWallet();
    if (!synced) loadLocalWallet();
    renderLedger();
    setStatus(
      walletMeta?.active
        ? (synced ? "Your ARRAI Wallet is synced. ✦" : "Wallet ready.")
        : "Complete the one-time setup below to create your ARRAI Wallet.",
      walletMeta?.active ? "success" : "info"
    );
  } else {
    loadLocalWallet();
    renderLedger();
    if (ownerEl) ownerEl.textContent = walletMeta?.active ? `Guest Wallet · ${walletAddress}` : "Create your wallet or sign in to sync.";
    setStatus(
      walletMeta?.active ? `Wallet active (${walletAddress}). Sign in anytime to sync across devices.` : "Create your ARRAI Wallet below.",
      walletMeta?.active ? "success" : "info"
    );
  }

  // Owner-Only Direct Wallet Credit
  const ownerCreditPanel = document.querySelector("#ownerCreditPanel");
  if (ownerCreditPanel && (user?.email || "").toLowerCase() === "abhishekrai6897@gmail.com") {
    ownerCreditPanel.hidden = false;
    document.querySelector("#ownerCreditForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const targetUser = document.querySelector("#ownerCreditUser")?.value.trim();
      const amt = Number(document.querySelector("#ownerCreditAmt")?.value || 0);
      const note = document.querySelector("#ownerCreditNote")?.value.trim() || "Owner Wallet Credit";
      const st = document.querySelector("#ownerCreditStatus");
      if (!targetUser || amt <= 0) return;
      try {
        if (st) { st.textContent = "Crediting wallet…"; st.style.color = "var(--sky)"; }
        const { data: { session } = {} } = await window.arraiSupabase.auth.getSession();
        const res = await fetch("/api/wallet", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token || ""}` },
          body: JSON.stringify({ action: "admin_credit", recipientHandle: targetUser, amount: amt, note }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Could not credit wallet.");
        e.currentTarget.reset();
        if (st) { st.textContent = `Credited ₹${amt} to ${data.recipient} ✓ (Ref: ${data.refId})`; st.style.color = "#86efac"; }
        window.cuteNotice?.(`Credited ₹${amt} to ${data.recipient}! 🏦`, "success");
      } catch (err) {
        if (st) { st.textContent = err.message; st.style.color = "#fda4af"; }
      }
    });
  }
}

// Transaction Filter, Search, Quick Chips & CSV Export
document.querySelectorAll(".p2p-amt-chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    const inp = document.querySelector("#p2pAmountInput");
    if (inp) { inp.value = btn.dataset.amt || ""; inp.dispatchEvent(new Event("input")); }
  });
});
document.querySelectorAll(".wd-amt-chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    const inp = document.querySelector("#wdAmount");
    if (!inp) return;
    inp.value = btn.dataset.amt === "max" ? Math.floor(ledger.balanceMinor / 100) : (btn.dataset.amt || "");
  });
});
document.querySelector("#txSearchInput")?.addEventListener("input", (e) => {
  activeTxSearch = e.target.value.trim();
  renderLedger();
});

document.querySelectorAll("#txFilterBar [data-tx-filter]").forEach((btn) => {
  btn.addEventListener("click", () => {
    activeTxFilter = btn.dataset.txFilter || "all";
    document.querySelectorAll("#txFilterBar [data-tx-filter]").forEach((b) => b.classList.toggle("active", b === btn));
    renderLedger();
  });
});

document.querySelector("#exportWalletCsvBtn")?.addEventListener("click", () => {
  if (!ledger.transactions.length) return setStatus("No transactions to export yet.", "info");
  const rows = [["Date", "Type", "Category", "Amount (INR)", "Description"]];
  ledger.transactions.forEach((t) => {
    rows.push([
      new Date(t.created_at).toISOString(),
      t.type,
      t.category,
      (t.amount_minor / 100).toFixed(2),
      `"${String(t.description || "").replace(/"/g, '""')}"`,
    ]);
  });
  const csv = rows.map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `arrai-wallet-statement-${Date.now()}.csv`;
  a.click();
  setStatus("Exported wallet statement CSV ✓", "success");
});

if (window.arraiAuth) {
  window.arraiAuth
    .then(({ isAuthenticated, user }) => setupWalletFlow(isAuthenticated ? user : null))
    .catch(() => setupWalletFlow(null));
} else {
  setupWalletFlow(null);
}
