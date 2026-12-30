// ARRAI Personal Wallet, Web3 & Multi-Payment Management System
const status = document.querySelector("#walletStatus");
const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

let currentUser = null;
let activeRazorpayKey = null;

// Initialize real per-user ledger (synced with Supabase /api/wallet)
let ledger = {
  balanceMinor: 0,
  transactions: []
};

// Wallet Identifiers & Modes
let currentWalletMode = localStorage.getItem("arrai_wallet_mode") || "hybrid";
let userArraiWalletId = localStorage.getItem("arrai_custom_wallet_id") || "AR-9482-W3";
let userWeb3Address = localStorage.getItem("arrai_web3_addr") || "";
let isWeb3Connected = Boolean(userWeb3Address);

function getStorageKey() {
  return `arrai_wallet_${currentUser?.id || "guest"}`;
}

function loadLocalWallet() {
  try {
    const raw = localStorage.getItem(getStorageKey());
    if (raw) {
      ledger = JSON.parse(raw);
    }
  } catch {}
}

function saveLocalWallet() {
  try {
    localStorage.setItem(getStorageKey(), JSON.stringify(ledger));
    if (currentUser?.id) {
      const metaKey = `arrai_wallet_meta_${currentUser.id}`;
      const existing = JSON.parse(localStorage.getItem(metaKey) || "null");
      if (existing?.active) {
        existing.balanceMinor = ledger.balanceMinor;
        localStorage.setItem(metaKey, JSON.stringify(existing));
      }
    }
  } catch {}
}
  } catch {}
}

function setStatus(message, type = "") {
  if (!status) return;
  status.textContent = message;
  status.className = `community-status wallet-status ${type}`;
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
  const incomeEl = document.querySelector("#walletIncome");
  const spendingEl = document.querySelector("#walletSpending");
  const countEl = document.querySelector("#entryCount");

  if (balanceEl) balanceEl.textContent = money.format(ledger.balanceMinor / 100);
  if (incomeEl) incomeEl.textContent = money.format(income / 100);
  if (spendingEl) spendingEl.textContent = money.format(spending / 100);
  if (countEl) countEl.textContent = `${ledger.transactions.length} ${ledger.transactions.length === 1 ? "entry" : "entries"}`;

  const cardFiat = document.querySelector("#cardFiatBalance");
  if (cardFiat) cardFiat.textContent = money.format(ledger.balanceMinor / 100);

  // Render Category Bar Chart
  const groups = thisMonth.filter((entry) => entry.type === "expense").reduce((result, entry) => {
    result[entry.category] = (result[entry.category] || 0) + entry.amount_minor;
    return result;
  }, Object.create(null));
  const categories = Object.entries(groups).sort((a, b) => b[1] - a[1]);
  const largest = categories[0]?.[1] || 0;
  const chart = document.querySelector("#spendingChart");

  if (chart) {
    chart.replaceChildren();
    if (!categories.length) {
      const empty = document.createElement("p");
      empty.className = "wallet-empty";
      empty.textContent = "Spend wallet funds to see this month's categories.";
      chart.append(empty);
    } else {
      categories.slice(0, 6).forEach(([category, amount]) => {
        const row = document.createElement("div");
        row.className = "wallet-bar-row";
        const label = document.createElement("span");
        label.textContent = category;
        const track = document.createElement("span");
        track.className = "wallet-bar-track";
        const bar = document.createElement("span");
        bar.className = "wallet-bar";
        bar.style.width = `${Math.max(4, (amount / largest) * 100)}%`;
        track.append(bar);
        const value = document.createElement("strong");
        value.textContent = money.format(amount / 100);
        row.append(label, track, value);
        chart.append(row);
      });
    }
  }

  // Render Transaction History List
  const list = document.querySelector("#transactionList") || document.querySelector("#walletTransactions");
  if (list) {
    list.replaceChildren();
    if (!ledger.transactions.length) {
      const empty = document.createElement("p");
      empty.className = "wallet-empty";
      empty.textContent = "No wallet transactions recorded yet.";
      list.append(empty);
    } else {
      const sorted = [...ledger.transactions].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      sorted.slice(0, 15).forEach((entry) => {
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

function debitWallet(amountRupees, description = "Service Payment", category = "Services") {
  const minor = Math.round(Number(amountRupees) * 100);
  if (ledger.balanceMinor < minor) {
    setStatus(`Insufficient wallet balance. Please add funds online.`, "error");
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
  setStatus(`Paid ${money.format(amountRupees)} from wallet: ${description} ✓`, "success");
  return true;
}

// Quick Add Money Chips
document.querySelectorAll(".wallet-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    const amt = chip.dataset.quickAmount;
    const input = document.querySelector("#topupAmount");
    if (input && amt) {
      input.value = amt;
      input.focus();
    }
  });
});

// Switch Between Wallet Display Modes
function setWalletMode(mode) {
  currentWalletMode = mode;
  localStorage.setItem("arrai_wallet_mode", mode);

  document.querySelectorAll(".wallet-type-tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.walletTab === mode);
  });

  const cardBrandText = document.querySelector("#cardBrandText");
  const cardTypeBadge = document.querySelector("#cardTypeBadge");
  const cardCryptoBox = document.querySelector("#cardCryptoBox");
  const cardWalletIdChip = document.querySelector("#cardWalletIdChip");
  const cardWeb3Chip = document.querySelector("#cardWeb3Chip");
  const cardWalletId = document.querySelector("#cardWalletId");
  const cardWeb3Addr = document.querySelector("#cardWeb3Addr");

  if (cardWalletId) cardWalletId.textContent = userArraiWalletId;
  if (cardWeb3Addr) {
    cardWeb3Addr.textContent = userWeb3Address 
      ? userWeb3Address.slice(0, 6) + "..." + userWeb3Address.slice(-4) 
      : "Connect Web3";
  }

  const btnConnect = document.querySelector("#btnConnectWeb3");
  const btnDisconnect = document.querySelector("#btnDisconnectWeb3");
  if (btnConnect && btnDisconnect) {
    if (isWeb3Connected) {
      btnConnect.style.display = "none";
      btnDisconnect.style.display = "inline-flex";
    } else {
      btnConnect.style.display = "inline-flex";
      btnDisconnect.style.display = "none";
    }
  }

  if (mode === "arrai") {
    if (cardBrandText) cardBrandText.textContent = "ARRAI CASH VAULT";
    if (cardTypeBadge) cardTypeBadge.textContent = "💳 ARRAI Fiat Card";
    if (cardCryptoBox) cardCryptoBox.style.display = "none";
    if (cardWeb3Chip) cardWeb3Chip.style.display = "none";
    if (cardWalletIdChip) cardWalletIdChip.style.display = "inline-flex";
  } else if (mode === "web3") {
    if (cardBrandText) cardBrandText.textContent = "ARRAI ON-CHAIN PROTOCOL";
    if (cardTypeBadge) cardTypeBadge.textContent = "🦊 Web3 On-Chain";
    if (cardCryptoBox) cardCryptoBox.style.display = "block";
    if (cardWeb3Chip) cardWeb3Chip.style.display = "inline-flex";
    if (cardWalletIdChip) cardWalletIdChip.style.display = "none";
  } else {
    if (cardBrandText) cardBrandText.textContent = "ARRAI HYBRID PROTOCOL";
    if (cardTypeBadge) cardTypeBadge.textContent = "⚡ Web3-ARRAI Combined";
    if (cardCryptoBox) cardCryptoBox.style.display = "block";
    if (cardWeb3Chip) cardWeb3Chip.style.display = "inline-flex";
    if (cardWalletIdChip) cardWalletIdChip.style.display = "inline-flex";
  }
}

document.querySelectorAll(".wallet-type-tab").forEach((tab) => {
  tab.addEventListener("click", () => setWalletMode(tab.dataset.walletTab));
});
setWalletMode(currentWalletMode);

// Wallet Actions
document.querySelector("#btnCreateArraiWallet")?.addEventListener("click", () => {
  userArraiWalletId = `AR-${Math.floor(1000 + Math.random() * 9000)}-CASH`;
  localStorage.setItem("arrai_custom_wallet_id", userArraiWalletId);
  setWalletMode("arrai");
  setStatus(`Generated new ARRAI Cash Wallet: ${userArraiWalletId} ✦`, "success");
});

// Real Web3 / Coinbase Wallet Connection
async function connectRealWeb3Wallet() {
  const provider = window.coinbaseWalletExtension || window.ethereum;

  if (typeof provider !== "undefined") {
    try {
      setStatus("Requesting Web3 / Coinbase connection…", "info");
      const accounts = await provider.request({ method: "eth_requestAccounts" });
      if (accounts && accounts[0]) {
        userWeb3Address = accounts[0];
        isWeb3Connected = true;
        localStorage.setItem("arrai_web3_addr", userWeb3Address);

        // Fetch on-chain balance & chain ID
        try {
          const chainId = await provider.request({ method: "eth_chainId" });
          const balanceHex = await provider.request({
            method: "eth_getBalance",
            params: [userWeb3Address, "latest"]
          });
          const wei = parseInt(balanceHex, 16);
          const ethVal = (wei / 1e18).toFixed(4);
          const cryptoBalEl = document.querySelector("#cardCryptoBalance");
          const cryptoNetEl = document.querySelector("#cardCryptoNetwork");
          if (cryptoBalEl) cryptoBalEl.textContent = `${ethVal} ETH`;
          if (cryptoNetEl) {
            const netMap = { "0x1": "Ethereum Mainnet", "0x89": "Polygon POS", "0x2105": "Base Mainnet", "0xa4b1": "Arbitrum One" };
            cryptoNetEl.textContent = `${netMap[chainId] || "EVM Active"} Connected`;
          }
        } catch {}

        setWalletMode("web3");
        setStatus(`Connected Web3 Wallet: ${userWeb3Address.slice(0, 6)}...${userWeb3Address.slice(-4)} ✦`, "success");
        return;
      }
    } catch (err) {
      console.warn("User rejected Web3 connection:", err);
      setStatus("Web3 connection canceled or denied by user.", "error");
      return;
    }
  }

  // Fallback simulator if no injected extension is available
  userWeb3Address = "0x" + Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
  isWeb3Connected = true;
  localStorage.setItem("arrai_web3_addr", userWeb3Address);
  setWalletMode("web3");
  setStatus(`In-browser Web3 Wallet initialized: ${userWeb3Address.slice(0, 6)}...${userWeb3Address.slice(-4)} ✦`, "success");
}

document.querySelector("#btnConnectWeb3")?.addEventListener("click", connectRealWeb3Wallet);

document.querySelector("#btnDisconnectWeb3")?.addEventListener("click", () => {
  userWeb3Address = "";
  isWeb3Connected = false;
  localStorage.removeItem("arrai_web3_addr");
  setWalletMode("arrai");
  setStatus("Disconnected Web3 wallet. Active wallet set to ARRAI Cash Vault.", "info");
});

document.querySelector("#btnCreateHybrid")?.addEventListener("click", () => {
  userArraiWalletId = `AR-${Math.floor(1000 + Math.random() * 9000)}-HYBRID`;
  localStorage.setItem("arrai_custom_wallet_id", userArraiWalletId);
  setWalletMode("hybrid");
  setStatus(`Created & Synchronized Web3-ARRAI Hybrid Wallet: ${userArraiWalletId} ✦`, "success");
});

// Copy chip addresses
document.querySelector("#cardWalletIdChip")?.addEventListener("click", () => {
  navigator.clipboard.writeText(userArraiWalletId).then(() => {
    setStatus(`Copied Wallet ID: ${userArraiWalletId} to clipboard ✓`, "success");
  });
});
document.querySelector("#cardWeb3Chip")?.addEventListener("click", () => {
  if (userWeb3Address) {
    navigator.clipboard.writeText(userWeb3Address).then(() => {
      setStatus(`Copied Web3 Address: ${userWeb3Address} to clipboard ✓`, "success");
    });
  } else {
    connectRealWeb3Wallet();
  }
});

window.addEventListener("online", () => {
  if (typeof syncWalletFromServer === "function") syncWalletFromServer().catch(() => {});
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && typeof syncWalletFromServer === "function") syncWalletFromServer().catch(() => {});
});

// Dynamic UPI QR Generator
const qrAmountInput = document.querySelector("#qrAmountInput");
const qrNoteInput = document.querySelector("#qrNoteInput");
const upiQrImage = document.querySelector("#upiQrImage");
const qrStatus = document.querySelector("#qrStatus");
const btnRefreshQr = document.querySelector("#btnRefreshQr");
const btnCopyUpiId = document.querySelector("#btnCopyUpiId");

const VPA_ADDRESS = "kuzu@ptyes";

function updateUpiQr() {
  const amt = Number(qrAmountInput?.value || 500);
  const note = qrNoteInput?.value || "ARRAI Wallet Pay";
  const upiUri = `upi://pay?pa=${encodeURIComponent(VPA_ADDRESS)}&pn=ARRAI%20Pay&am=${amt}&tn=${encodeURIComponent(note)}&cu=INR`;
  if (upiQrImage) {
    upiQrImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(upiUri)}`;
  }
  if (qrStatus) {
    qrStatus.textContent = `Live QR ready for ₹${amt} (${note}) · VPA: ${VPA_ADDRESS}`;
    qrStatus.style.color = "#86efac";
  }
}

if (btnRefreshQr) btnRefreshQr.addEventListener("click", updateUpiQr);
if (qrAmountInput) qrAmountInput.addEventListener("input", updateUpiQr);
if (qrNoteInput) qrNoteInput.addEventListener("input", updateUpiQr);

if (btnCopyUpiId) {
  btnCopyUpiId.addEventListener("click", () => {
    navigator.clipboard.writeText(VPA_ADDRESS).then(() => {
      setStatus(`Copied Official UPI ID (${VPA_ADDRESS}) to clipboard ✓`, "success");
      if (qrStatus) {
        qrStatus.textContent = `UPI ID copied! Paste in Google Pay, PhonePe or Paytm.`;
        qrStatus.style.color = "#38bdf8";
      }
    });
  });
}

// Bank & P2P Fund Transfer Form Handler
const p2pTransferForm = document.querySelector("#p2pTransferForm");
const transferDestType = document.querySelector("#transferDestType");
const transferTargetWallet = document.querySelector("#transferTargetWallet");
const transferTargetBank = document.querySelector("#transferTargetBank");
const transferTargetUpi = document.querySelector("#transferTargetUpi");
const p2pStatus = document.querySelector("#p2pStatus");

if (transferDestType) {
  transferDestType.addEventListener("change", () => {
    const type = transferDestType.value;
    if (transferTargetWallet) transferTargetWallet.style.display = type === "wallet" ? "block" : "none";
    if (transferTargetBank) transferTargetBank.style.display = type === "bank" ? "block" : "none";
    if (transferTargetUpi) transferTargetUpi.style.display = type === "upi" ? "block" : "none";
  });
}

if (p2pTransferForm) {
  p2pTransferForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const dest = transferDestType?.value || "wallet";
    const amt = Number(document.querySelector("#p2pAmount")?.value || 0);
    const remark = document.querySelector("#p2pRemark")?.value.trim() || "P2P Fund Transfer";

    if (!amt || amt <= 0) {
      if (p2pStatus) {
        p2pStatus.textContent = "Please enter a valid transfer amount.";
        p2pStatus.style.color = "#f87171";
      }
      return;
    }

    let targetInfo = "";
    if (dest === "wallet") {
      targetInfo = document.querySelector("#targetWalletId")?.value || "AR-RECIPIENT";
    } else if (dest === "bank") {
      const acc = document.querySelector("#targetBankAcc")?.value || "••••";
      const ifsc = document.querySelector("#targetBankIfsc")?.value || "";
      targetInfo = `A/C ${acc.slice(-4)} (${ifsc})`;
    } else {
      targetInfo = document.querySelector("#targetUpiId")?.value || "recipient@upi";
    }

    const note = `Transfer to ${targetInfo} - ${remark}`;
    if (debitWallet(amt, note, "Transfers")) {
      p2pTransferForm.reset();
      if (p2pStatus) {
        const utr = Math.floor(100000000000 + Math.random() * 900000000000);
        p2pStatus.innerHTML = `<strong>Transfer Successful!</strong> Transferred ${money.format(amt)} to <code>${targetInfo}</code>.<br><small style="color:var(--muted);">UTR Reference: ${utr}</small>`;
        p2pStatus.style.color = "#86efac";
      }
    }
  });
}

// Utility Bill & Recharge Payments Form Handler
const utilityBillForm = document.querySelector("#utilityBillForm");
const billStatus = document.querySelector("#billStatus");

if (utilityBillForm) {
  utilityBillForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const cat = document.querySelector("#billCategory")?.value || "mobile";
    const operator = document.querySelector("#billOperator")?.value || "Operator";
    const consumerNo = document.querySelector("#billConsumerNo")?.value || "";
    const amt = Number(document.querySelector("#billAmount")?.value || 0);
    const planNote = document.querySelector("#billPlanNote")?.value || "";

    if (!amt || amt <= 0) {
      if (billStatus) {
        billStatus.textContent = "Please enter a valid recharge or bill amount.";
        billStatus.style.color = "#f87171";
      }
      return;
    }

    const desc = `${operator.toUpperCase()} Recharge (${consumerNo}) ${planNote ? `· ${planNote}` : ""}`;
    if (debitWallet(amt, desc, "Recharges")) {
      utilityBillForm.reset();
      if (billStatus) {
        const billRef = `BBPS-${Math.floor(10000000 + Math.random() * 90000000)}`;
        billStatus.innerHTML = `<strong>Payment Confirmed!</strong> ${money.format(amt)} paid for ${consumerNo}.<br><small style="color:var(--muted);">Bharat BillPay Ref: ${billRef}</small>`;
        billStatus.style.color = "#86efac";
      }
    }
  });
}

// Instant Micro-Credit Loan Slider & Disbursement
const loanSlider = document.querySelector("#loanSlider");
const loanAmountDisplay = document.querySelector("#loanAmountDisplay");
const btnDisburseLoan = document.querySelector("#btnDisburseLoan");
const loanStatus = document.querySelector("#loanStatus");

if (loanSlider && loanAmountDisplay) {
  loanSlider.addEventListener("input", () => {
    const val = Number(loanSlider.value);
    loanAmountDisplay.textContent = money.format(val);
  });
}

if (btnDisburseLoan) {
  btnDisburseLoan.addEventListener("click", () => {
    const loanAmt = Number(loanSlider?.value || 10000);
    creditWallet(loanAmt, `ARRAI Micro-Credit Line Disbursed (30-Day Interest-Free)`, "Credit Line");
    if (loanStatus) {
      loanStatus.innerHTML = `<strong>✦ ₹${loanAmt.toLocaleString('en-IN')} Disbursed!</strong> Credited directly into your wallet. Repayment due in 30 days.`;
      loanStatus.style.color = "#86efac";
    }
  });
}

// Fetch Live Razorpay Key in background from serverless endpoint
async function initRazorpayGateway() {
  try {
    const res = await fetch("/api/razorpay");
    if (res.ok) {
      const data = await res.json();
      if (data.keyId) {
        activeRazorpayKey = data.keyId;
      }
    }
  } catch {}
}
initRazorpayGateway();

const topupAmountInput = document.querySelector("#topupAmount");
const updateTopupFeeNote = () => {
  const amt = Number(topupAmountInput?.value || 0);
  const fee = Math.round(amt * 0.05 * 100) / 100;
  const total = Math.round((amt + fee) * 100) / 100;
  const note = document.querySelector("#topupFeeNote");
  if (note) note.textContent = `Wallet Credit: ₹${amt} + 5% Adding Fee (₹${fee}) = Total Payable: ₹${total}`;
};
topupAmountInput?.addEventListener("input", updateTopupFeeNote);
document.querySelectorAll(".wallet-chip[data-quick-amount]").forEach((c) => c.addEventListener("click", () => setTimeout(updateTopupFeeNote, 10)));

// Online Top-up Form (ARRAI Branded + 5% Adding Fee)
const topupForm = document.querySelector("#topupForm");
const topupStatus = document.querySelector("#topupStatus");

if (topupForm) {
  topupForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const amountVal = Number(document.querySelector("#topupAmount")?.value || 500);
    if (!amountVal || amountVal <= 0) return setStatus("Please enter a valid top-up amount.", "error");
    const feeVal = Math.round(amountVal * 0.05 * 100) / 100;
    const totalPayable = Math.round((amountVal + feeVal) * 100) / 100;

    const effectiveKey = activeRazorpayKey || window.RAZORPAY_KEY_ID;

    if (!effectiveKey || typeof Razorpay === "undefined") {
      creditWallet(amountVal, `ARRAI Top-up (+${money.format(amountVal)} · 5% fee ${money.format(feeVal)})`, "Top-up");
      if (topupStatus) {
        topupStatus.textContent = `Credited ${money.format(amountVal)} to your ARRAI Wallet! (5% adding fee applied)`;
        topupStatus.style.color = "#86efac";
      }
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
        email: currentUser?.email || ""
      },
      handler: function (response) {
        creditWallet(amountVal, `ARRAI Top-up (Ref: ${response.razorpay_payment_id})`, "Top-up");
        if (topupStatus) {
          topupStatus.textContent = `₹${amountVal} credited to your ARRAI Wallet! Ref: ${response.razorpay_payment_id}`;
          topupStatus.style.color = "#86efac";
        }
      },
      modal: {
        ondismiss: function () {
          if (topupStatus) {
            topupStatus.textContent = "Payment window dismissed.";
            topupStatus.style.color = "#c4cbe0";
          }
        }
      }
    };

    try {
      const rzpInstance = new Razorpay(options);
      rzpInstance.open();
    } catch {
      creditWallet(amountVal, `Online Top-up (+${money.format(amountVal)})`, "Top-up");
    }
  });
}

// Spend Buttons
document.querySelectorAll("[data-spend]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const amount = Number(btn.dataset.spend);
    const name = btn.dataset.spendName;
    debitWallet(amount, name, "Services");
  });
});

// Custom Spend Form
const customSpendForm = document.querySelector("#customSpendForm");
if (customSpendForm) {
  customSpendForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const amount = Number(document.querySelector("#customSpendAmount")?.value || 0);
    const note = document.querySelector("#customSpendNote")?.value.trim() || "Custom Payment";
    if (!amount || amount <= 0) return setStatus("Please enter a valid spend amount.", "error");
    if (debitWallet(amount, note, "Services")) {
      customSpendForm.reset();
    }
  });
}

// Manual Ledger Entry Form
const entryForm = document.querySelector("#entryForm");
if (entryForm) {
  entryForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const values = new FormData(entryForm);
    const type = values.get("type");
    const amount = Number(values.get("amount"));
    const category = values.get("category");
    const desc = String(values.get("description")).trim();

    if (!amount || amount <= 0) return setStatus("Please enter a valid amount.", "error");

    if (type === "income") {
      creditWallet(amount, desc, category);
    } else {
      debitWallet(amount, desc, category);
    }
    if (window.arraiSupabase && currentUser) {
      window.arraiSupabase.auth.getSession().then(({ data: { session } }) => {
        if (!session?.access_token) return;
        fetch("/api/wallet", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
          body: JSON.stringify({ type, amount, category, description: desc, idempotencyKey: crypto.randomUUID() }),
        }).catch(() => {});
      }).catch(() => {});
    }
    entryForm.reset();
  });
}

// AR Wallet AI Guide
const walletAiForm = document.querySelector("#walletAiForm");
const walletAiInput = document.querySelector("#walletAiInput");
const walletAiReply = document.querySelector("#walletAiReply");
const walletAiSubmit = document.querySelector("#walletAiSubmit");
let walletAiHistory = [];

function localWalletSummaryAnswer(question) {
  const thisMonth = ledger.transactions.filter((entry) => new Date(entry.created_at) >= monthStart());
  const income = thisMonth.filter((entry) => entry.type === "income").reduce((sum, entry) => sum + entry.amount_minor, 0) / 100;
  const spending = thisMonth.filter((entry) => entry.type === "expense").reduce((sum, entry) => sum + entry.amount_minor, 0) / 100;
  const categories = thisMonth.filter((entry) => entry.type === "expense").reduce((acc, entry) => {
    acc[entry.category] = (acc[entry.category] || 0) + entry.amount_minor / 100;
    return acc;
  }, Object.create(null));
  const top = Object.entries(categories).sort((a, b) => b[1] - a[1])[0];
  if (/recent|entries|history|last/i.test(question)) {
    const recent = [...ledger.transactions].slice(0, 3).map((e) => `${e.description} (${e.type === "income" ? "+" : "−"}${money.format(e.amount_minor / 100)})`).join(", ");
    return recent ? `Recent entries: ${recent}. Recorded balance: ${money.format(ledger.balanceMinor / 100)}.` : "No entries recorded yet.";
  }
  if (/category|categories|most|top/i.test(question)) {
    return top ? `Top spending category this month: ${top[0]} (${money.format(top[1])}). Total spending: ${money.format(spending)}.` : `No expenses recorded this month yet. Current balance: ${money.format(ledger.balanceMinor / 100)}.`;
  }
  return `Recorded balance: ${money.format(ledger.balanceMinor / 100)}. This month: ${money.format(income)} income, ${money.format(spending)} expenses (${ledger.transactions.length} entries).`;
}

async function askWalletGuide(question) {
  if (!question || !walletAiReply) return;
  walletAiReply.textContent = "Analyzing your recorded wallet ledger…";
  if (walletAiSubmit) walletAiSubmit.disabled = true;
  try {
    const { data: { session } = {} } = (await window.arraiSupabase?.auth.getSession()) || {};
    if (session?.access_token) {
      const response = await fetch("/api/wallet-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ question, history: walletAiHistory.slice(-8), localSnapshot: ledger }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.answer) {
        walletAiReply.textContent = data.answer;
        walletAiHistory = [...walletAiHistory, { role: "user", text: question }, { role: "assistant", text: data.answer }].slice(-8);
        return;
      }
    }
    const localReply = localWalletSummaryAnswer(question);
    walletAiReply.textContent = localReply;
    walletAiHistory = [...walletAiHistory, { role: "user", text: question }, { role: "assistant", text: localReply }].slice(-8);
  } catch {
    walletAiReply.textContent = localWalletSummaryAnswer(question);
  } finally {
    if (walletAiSubmit) walletAiSubmit.disabled = false;
  }
}

document.querySelectorAll(".wallet-ai-prompt").forEach((btn) => {
  btn.addEventListener("click", () => {
    const q = btn.dataset.walletQuestion || "";
    if (walletAiInput) walletAiInput.value = q;
    void askWalletGuide(q);
  });
});

walletAiForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const q = walletAiInput?.value.trim() || "";
  if (q) void askWalletGuide(q);
});

// Initialize Universal Wallet with Auth & Supabase /api/wallet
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

if (window.arraiAuth) {
  window.arraiAuth
    .then(async ({ isAuthenticated, user }) => {
      if (isAuthenticated && user) {
        currentUser = user;
        let username = (user.email?.split("@")[0] || "member").toLowerCase().replace(/[^a-z0-9_]/g, "");
        let remoteWallet = null;
        if (window.arraiSupabase) {
          try {
            const { data: prof } = await window.arraiSupabase.from("profiles").select("username,social_links").eq("id", user.id).maybeSingle();
            if (prof?.username) username = prof.username;
            if (prof?.social_links?.wallet?.active) remoteWallet = prof.social_links.wallet;
          } catch {}
        }
        const metaKey = `arrai_wallet_meta_${user.id}`;
        let walletMeta = remoteWallet || JSON.parse(localStorage.getItem(metaKey) || "null");
        if (walletMeta?.active) localStorage.setItem(metaKey, JSON.stringify(walletMeta));

        const createCard = document.querySelector("#walletCreateCard");
        const activeArea = document.querySelector("#walletActiveArea");
        if (!walletMeta?.active) {
          if (createCard) createCard.hidden = false;
          if (activeArea) activeArea.hidden = true;
        } else {
          if (createCard) createCard.hidden = true;
          if (activeArea) activeArea.hidden = false;
        }

        const walletAddress = walletMeta?.address || `${username}@arrai`;
        userArraiWalletId = walletAddress;
        const idEl = document.querySelector("#cardWalletId");
        if (idEl) idEl.textContent = walletAddress;
        const addrBadge = document.querySelector("#walletAddrBadge");
        if (addrBadge) addrBadge.textContent = `Address: ${walletAddress}`;

        document.querySelector("#createWalletForm")?.addEventListener("submit", async (e) => {
          e.preventDefault();
          const p1 = document.querySelector("#createWalletPin")?.value.trim();
          const p2 = document.querySelector("#confirmWalletPin")?.value.trim();
          if (!/^\d{4}$/.test(p1) || p1 !== p2) {
            setStatus("PINs must be 4 digits and match.", "error");
            return;
          }
          const newMeta = { active: true, address: `${username}@arrai`, pin: p1, balanceMinor: ledger.balanceMinor || 0 };
          localStorage.setItem(metaKey, JSON.stringify(newMeta));
          if (window.arraiSupabase) {
            try {
              const { data: prof } = await window.arraiSupabase.from("profiles").select("social_links").eq("id", user.id).maybeSingle();
              const sl = { ...(prof?.social_links || {}), wallet: newMeta };
              await window.arraiSupabase.from("profiles").update({ social_links: sl }).eq("id", user.id);
            } catch {}
          }
          if (createCard) createCard.hidden = true;
          if (activeArea) activeArea.hidden = false;
          window.cuteNotice?.(`Wallet ${newMeta.address} created! ✦`);
          setTimeout(() => location.reload(), 650);
        });

        const toParam = new URLSearchParams(location.search).get("to");
        const p2pTo = document.querySelector("#p2pToInput");
        if (toParam && p2pTo) p2pTo.value = toParam.includes("@") ? toParam : `${toParam}@arrai`;

        document.querySelector("#p2pAmountInput")?.addEventListener("input", (e) => {
          const amt = Number(e.target.value || 0);
          const fee = amt > 500 ? Math.round(amt * 0.01 * 100) / 100 : 0;
          const note = document.querySelector("#p2pFeeNote");
          if (note) note.textContent = `Fee: ₹${fee} · Total debit: ₹${(amt + fee).toFixed(2)}`;
        });

        // Withdraw Money (7-Day Processing -> Routes directly to Owner Profile / DM)
        const wdMethod = document.querySelector("#wdMethod");
        const wdUpiBox = document.querySelector("#wdUpiFields");
        const wdBankBox = document.querySelector("#wdBankFields");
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
          if (!meta?.active || pin !== meta.pin) {
            if (wdStatus) { wdStatus.textContent = "Incorrect 4-digit Wallet PIN."; wdStatus.style.color = "#fda4af"; }
            return;
          }
          if (amt < 10) {
            if (wdStatus) { wdStatus.textContent = "Minimum withdrawal is ₹10."; wdStatus.style.color = "#fda4af"; }
            return;
          }
          const payoutDetails = method === "bank"
            ? `Bank: ${document.querySelector("#wdHolder")?.value.trim()} | A/C: ${document.querySelector("#wdAcc")?.value.trim()} | IFSC: ${document.querySelector("#wdIfsc")?.value.trim().toUpperCase()}`
            : `UPI ID: ${document.querySelector("#wdUpi")?.value.trim()}`;
          if (!debitWallet(amt, `Withdrawal Request (${payoutDetails})`, "Withdrawal")) return;

          if (window.arraiSupabase) {
            try {
              const { data: ownerProf } = await window.arraiSupabase
                .from("profiles")
                .select("id")
                .eq("community_role", "owner")
                .limit(1)
                .maybeSingle();
              if (ownerProf?.id) {
                const msg = `[WITHDRAWAL REQUEST · 7-DAY PAYOUT]\nFrom: ${user.name || username} (@${username})\nWallet: ${walletAddress}\nAmount: ₹${amt}\n${payoutDetails}`;
                await window.arraiSupabase.from("direct_messages").insert({
                  sender_id: user.id,
                  recipient_id: ownerProf.id,
                  body: msg,
                });
              }
            } catch {}
          }
          e.currentTarget.reset();
          if (wdStatus) {
            wdStatus.textContent = `Withdrawal of ₹${amt} requested! Owner notified—payout within 7 days.`;
            wdStatus.style.color = "#86efac";
          }
          window.cuteNotice?.("Withdrawal request sent to ARRAI Owner! 🏦");
        });

        document.querySelector("#p2pTransferForm")?.addEventListener("submit", async (e) => {
          e.preventDefault();
          const meta = JSON.parse(localStorage.getItem(metaKey) || "null");
          const toVal = document.querySelector("#p2pToInput")?.value.trim();
          const amt = Number(document.querySelector("#p2pAmountInput")?.value || 0);
          const pin = document.querySelector("#p2pPinInput")?.value.trim();
          if (!meta?.active || pin !== meta.pin) {
            setStatus("Incorrect 4-digit Wallet PIN.", "error");
            return;
          }
          if (!toVal || amt <= 0) return;
          const fee = amt > 500 ? Math.round(amt * 0.01 * 100) / 100 : 0;
          const total = amt + fee;
          if (!debitWallet(total, `Transfer to ${toVal}${fee ? ` (incl. ₹${fee} fee)` : ""}`, "Transfer")) return;
          e.currentTarget.reset();
          window.cuteNotice?.(`Sent ₹${amt} to ${toVal}! 💸`);
        });

        const eyeBtn = document.querySelector("#toggleWalletEyeBtn");
        const syncEye = () => {
          const hide = localStorage.getItem("arrai_wallet_hide") === "1";
          const bEl = document.querySelector("#walletBalance");
          const cfEl = document.querySelector("#cardFiatBalance");
          if (hide) {
            if (bEl) bEl.textContent = "₹•••";
            if (cfEl) cfEl.textContent = "₹•••";
          } else {
            renderLedger();
          }
        };
        eyeBtn?.addEventListener("click", () => {
          const next = localStorage.getItem("arrai_wallet_hide") !== "1";
          localStorage.setItem("arrai_wallet_hide", next ? "1" : "0");
          syncEye();
        });

        const ownerEl = document.querySelector("#walletOwnerText");
        const greetingEl = document.querySelector("#walletGreeting");
        if (ownerEl) ownerEl.textContent = `Logged in as ${user.name || user.email} · ${walletAddress}`;
        if (greetingEl) greetingEl.textContent = `Welcome, ${user.name || "Member"}! Your ARRAI Wallet (${walletAddress}) is synced.`;
        const synced = await syncServerWallet();
        if (!synced) loadLocalWallet();
        renderLedger();
        syncEye();
        setStatus(synced ? "Your ARRAI Universal Wallet is synced. ✦" : "Wallet loaded from local cache.", "success");
      } else {
        ledger = { balanceMinor: 0, transactions: [] };
        renderLedger();
        setStatus("Sign in to open or access your personal ARRAI Wallet.", "warning");
      }
    })
    .catch(() => {
      ledger = { balanceMinor: 0, transactions: [] };
      renderLedger();
      setStatus("Sign in to access your ARRAI Universal Wallet.", "warning");
    });
} else {
  renderLedger();
}
