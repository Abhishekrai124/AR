import assistantHandler from "../lib/wallet-assistant.js";

const supabaseUrl = String(process.env.SUPABASE_URL || "https://atphyjukjgnnbfbnizyx.supabase.co").trim();
const anonKey = String(process.env.SUPABASE_ANON_KEY || "sb_publishable_1mRpCP5-rupEHnhOV3aK1w_lhFwAo6l").trim();
const serviceKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

function adminHeaders() {
  return { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" };
}

async function readJson(response) {
  const raw = await response.text();
  try { return JSON.parse(raw); } catch { return {}; }
}

const fmtInr = (minor) => `₹${((Number(minor) || 0) / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

async function updateProfileWalletBalance(userId, balanceMinor) {
  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=social_links,username`, {
      headers: adminHeaders(),
    });
    const rows = await readJson(res);
    const prof = Array.isArray(rows) ? rows[0] : null;
    if (!prof) return null;
    const sl = prof.social_links && typeof prof.social_links === "object" ? { ...prof.social_links } : {};
    const existingWallet = sl.wallet && typeof sl.wallet === "object" ? { ...sl.wallet } : { active: true, address: `${prof.username || "member"}@arrai` };
    existingWallet.active = true;
    existingWallet.balanceMinor = Number(balanceMinor) || 0;
    sl.wallet = existingWallet;
    await fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`, {
      method: "PATCH",
      headers: adminHeaders(),
      body: JSON.stringify({ social_links: sl }),
    });
    return { username: prof.username, address: existingWallet.address };
  } catch {
    return null;
  }
}

async function findProfileByTarget(recipientIdInput, rawRecipient) {
  const cleanHandle = String(rawRecipient || "").replace(/@arrai$/i, "").replace(/^@/, "").toLowerCase().trim();
  if (recipientIdInput) {
    const r = await fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(recipientIdInput)}&select=id,username,display_name`, { headers: adminHeaders() });
    const rows = await readJson(r);
    if (Array.isArray(rows) && rows[0]) return rows[0];
  }
  if (cleanHandle) {
    const r = await fetch(`${supabaseUrl}/rest/v1/profiles?username=ilike.${encodeURIComponent(cleanHandle)}&select=id,username,display_name&limit=1`, { headers: adminHeaders() });
    const rows = await readJson(r);
    if (Array.isArray(rows) && rows[0]) return rows[0];
  }
  return null;
}

async function handleP2PTransfer(user, body) {
  const amount = Number(body.amount);
  const rawRecipient = String(body.recipientHandle || "").trim();
  const recipientIdInput = String(body.recipientId || "").trim();
  const note = String(body.note || "Wallet Transfer").trim().slice(0, 60);

  if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000) {
    return { status: 400, json: { error: "Enter a valid transfer amount up to ₹1,000,000." } };
  }

  // Find recipient profile (without non-existent social_links column)
  const recipient = await findProfileByTarget(recipientIdInput, rawRecipient);
  if (!recipient) {
    return { status: 404, json: { error: "Recipient ARRAI user not found." } };
  }
  if (recipient.id === user.id) {
    return { status: 400, json: { error: "Cannot transfer to your own wallet." } };
  }

  // Fetch sender profile
  const sRes = await fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=id,username,display_name`, { headers: adminHeaders() });
  const sRows = await readJson(sRes);
  const senderProf = Array.isArray(sRows) ? sRows[0] : {};
  const senderUsername = senderProf?.username || user.email?.split("@")[0] || "member";
  const senderAddress = `${senderUsername}@arrai`;
  const recipientAddress = `${recipient.username}@arrai`;

  // Read current balances
  const senderSnapRes = await fetch(`${supabaseUrl}/rest/v1/rpc/wallet_read_snapshot`, {
    method: "POST",
    headers: adminHeaders(),
    body: JSON.stringify({ p_user_id: user.id }),
  });
  const senderSnap = await readJson(senderSnapRes);
  const senderPrevMinor = Number(senderSnap?.balanceMinor) || 0;

  const recSnapRes = await fetch(`${supabaseUrl}/rest/v1/rpc/wallet_read_snapshot`, {
    method: "POST",
    headers: adminHeaders(),
    body: JSON.stringify({ p_user_id: recipient.id }),
  });
  const recSnap = await readJson(recSnapRes);
  const recPrevMinor = Number(recSnap?.balanceMinor) || 0;

  const fee = amount > 500 ? Math.round(amount * 0.01 * 100) / 100 : 0;
  const totalDebit = Math.round((amount + fee) * 100) / 100;
  const totalDebitMinor = Math.round(totalDebit * 100);
  const creditMinor = Math.round(amount * 100);

  if (senderPrevMinor < totalDebitMinor) {
    return { status: 409, json: { error: `Insufficient balance. Available: ${fmtInr(senderPrevMinor)}, Required: ${fmtInr(totalDebitMinor)}` } };
  }

  const refId = `RAI-${Date.now().toString(36).toUpperCase()}`;
  const senderDesc = `To ${recipientAddress} (${note}) · ${refId}`.slice(0, 100);
  const recDesc = `From ${senderAddress} (${note}) · ${refId}`.slice(0, 100);

  // 1. Debit Sender
  const debitRes = await fetch(`${supabaseUrl}/rest/v1/rpc/wallet_post_entry`, {
    method: "POST",
    headers: adminHeaders(),
    body: JSON.stringify({
      p_user_id: user.id,
      p_type: "expense",
      p_amount_minor: totalDebitMinor,
      p_description: senderDesc,
      p_category: "Transfer",
      p_idempotency_key: crypto.randomUUID(),
    }),
  });
  const debitData = await readJson(debitRes);
  if (!debitRes.ok) {
    return { status: 409, json: { error: debitData.message || "Could not debit sender wallet." } };
  }

  // 2. Credit Recipient
  const creditRes = await fetch(`${supabaseUrl}/rest/v1/rpc/wallet_post_entry`, {
    method: "POST",
    headers: adminHeaders(),
    body: JSON.stringify({
      p_user_id: recipient.id,
      p_type: "income",
      p_amount_minor: creditMinor,
      p_description: recDesc,
      p_category: "Transfer",
      p_idempotency_key: crypto.randomUUID(),
    }),
  });
  const creditData = await readJson(creditRes);
  if (!creditRes.ok) {
    return { status: 502, json: { error: creditData.message || "Could not credit recipient wallet." } };
  }
  const senderNewMinor = Number(debitData?.balanceMinor ?? (senderPrevMinor - totalDebitMinor));
  const recNewMinor = Number(creditData?.balanceMinor ?? (recPrevMinor + creditMinor));

  await Promise.all([
    updateProfileWalletBalance(user.id, senderNewMinor),
    updateProfileWalletBalance(recipient.id, recNewMinor),
  ]);

  // 3. Send Company-Branded ("ARRAI Financial System") DM receipts
  const nowStr = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
  const recReceipt = [
    `[ARRAI FINANCIAL SYSTEM · CREDIT ALERT]`,
    `Amount Received: +${fmtInr(creditMinor)}`,
    `From: ${senderProf?.display_name || senderUsername} (${senderAddress})`,
    `To: ${recipientAddress}`,
    `Previous Balance: ${fmtInr(recPrevMinor)} → New Balance: ${fmtInr(recNewMinor)}`,
    `Ref: ${refId} · ${nowStr}`,
  ].join("\n");

  const senderDebitReceipt = [
    `[ARRAI FINANCIAL SYSTEM · DEBIT ALERT]`,
    `Amount Debited: -${fmtInr(totalDebitMinor)}${fee > 0 ? ` (incl. ₹${fee} fee)` : ""}`,
    `From: ${senderAddress}`,
    `To: ${recipient.display_name || recipient.username} (${recipientAddress})`,
    `Previous Balance: ${fmtInr(senderPrevMinor)} → New Balance: ${fmtInr(senderNewMinor)}`,
    `Ref: ${refId} · ${nowStr}`,
  ].join("\n");

  try {
    await fetch(`${supabaseUrl}/rest/v1/direct_messages`, {
      method: "POST",
      headers: adminHeaders(),
      body: JSON.stringify([
        {
          sender_id: user.id,
          recipient_id: recipient.id,
          body: recReceipt,
        },
        {
          sender_id: recipient.id,
          recipient_id: user.id,
          body: senderDebitReceipt,
        },
      ]),
    });
  } catch {}

  return {
    status: 200,
    json: {
      ok: true,
      refId,
      balanceMinor: senderNewMinor,
      transactions: debitData?.transactions || [],
      recipientAddress,
      recipientNewBalanceMinor: recNewMinor,
      senderPrevMinor,
      senderNewMinor,
    },
  };
}

async function handleAdminCredit(user, body) {
  if ((user.email || "").toLowerCase() !== "abhishekrai6897@gmail.com") {
    return { status: 403, json: { error: "Owner permission required." } };
  }
  const amount = Number(body.amount);
  const rawRecipient = String(body.recipientHandle || "").trim();
  const recipientIdInput = String(body.recipientId || "").trim();
  const note = String(body.note || "Owner Wallet Credit").trim().slice(0, 60);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000) {
    return { status: 400, json: { error: "Enter a valid credit amount up to ₹1,000,000." } };
  }
  const recipient = await findProfileByTarget(recipientIdInput, rawRecipient);
  if (!recipient) return { status: 404, json: { error: "Target ARRAI user not found." } };

  const recSnapRes = await fetch(`${supabaseUrl}/rest/v1/rpc/wallet_read_snapshot`, {
    method: "POST",
    headers: adminHeaders(),
    body: JSON.stringify({ p_user_id: recipient.id }),
  });
  const recSnap = await readJson(recSnapRes);
  const recPrevMinor = Number(recSnap?.balanceMinor) || 0;
  const creditMinor = Math.round(amount * 100);
  const refId = `RAI-ADM-${Date.now().toString(36).toUpperCase()}`;
  const desc = `ARRAI Financial System (${note}) · ${refId}`.slice(0, 100);

  const creditRes = await fetch(`${supabaseUrl}/rest/v1/rpc/wallet_post_entry`, {
    method: "POST",
    headers: adminHeaders(),
    body: JSON.stringify({
      p_user_id: recipient.id,
      p_type: "income",
      p_amount_minor: creditMinor,
      p_description: desc,
      p_category: "Top-up",
      p_idempotency_key: crypto.randomUUID(),
    }),
  });
  const creditData = await readJson(creditRes);
  if (!creditRes.ok) return { status: 502, json: { error: creditData.message || "Could not credit user wallet." } };
  const recNewMinor = Number(creditData?.balanceMinor ?? (recPrevMinor + creditMinor));
  const nowStr = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
  const alertMsg = [
    `[ARRAI FINANCIAL SYSTEM · CREDIT ALERT]`,
    `Amount Credited: +${fmtInr(creditMinor)}`,
    `Account: ${recipient.username}@arrai`,
    `Previous Balance: ${fmtInr(recPrevMinor)} → New Balance: ${fmtInr(recNewMinor)}`,
    `Ref: ${refId} · ${nowStr}`,
  ].join("\n");
  try {
    await fetch(`${supabaseUrl}/rest/v1/direct_messages`, {
      method: "POST",
      headers: adminHeaders(),
      body: JSON.stringify([{ sender_id: user.id, recipient_id: recipient.id, body: alertMsg }]),
    });
  } catch {}
  return { status: 200, json: { ok: true, refId, recipient: `${recipient.username}@arrai`, balanceMinor: recNewMinor } };
}

export default async function handler(request, response) {
  if (request.query?.type === "assistant" || request.url?.includes("wallet-assistant")) {
    return assistantHandler(request, response);
  }

  if (request.method !== "GET" && request.method !== "POST") {
    response.setHeader("Allow", "GET, POST");
    return response.status(405).json({ error: "Method not allowed." });
  }
  if (!supabaseUrl || !anonKey || !serviceKey) return response.status(503).json({ error: "Wallet storage is not configured. Add the Supabase server environment variables and redeploy." });

  const bearer = request.headers.authorization || "";
  if (!bearer.startsWith("Bearer ")) return response.status(401).json({ error: "Please sign in to access your ledger." });
  try {
    const authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, { headers: { apikey: anonKey, Authorization: bearer } });
    const user = await readJson(authResponse);
    if (!authResponse.ok || !user.id) return response.status(401).json({ error: "Your session could not be verified." });

    if (request.method === "POST") {
      const body = typeof request.body === "string" ? (() => { try { return JSON.parse(request.body); } catch { return {}; } })() : request.body || {};
      if (body.action === "transfer") {
        const out = await handleP2PTransfer(user, body);
        return response.status(out.status).json(out.json);
      }
      if (body.action === "admin_credit") {
        const out = await handleAdminCredit(user, body);
        return response.status(out.status).json(out.json);
      }

      const type = String(body.type || "");
      const amount = Number(body.amount);
      const category = String(body.category || "General").trim();
      const description = String(body.description || "").trim();
      const idempotencyKey = String(body.idempotencyKey || "");
      if (!["income", "expense"].includes(type)) return response.status(400).json({ error: "Choose income or expense." });
      if (!Number.isFinite(amount) || amount <= 0 || amount > 10000000 || Math.round(amount * 100) / 100 !== amount) return response.status(400).json({ error: "Enter an amount up to ₹10,000,000 with no more than two decimals." });
      if (!description || description.length > 100 || !category || category.length > 40) return response.status(400).json({ error: "Add a description and valid category." });
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idempotencyKey)) return response.status(400).json({ error: "A valid transaction request ID is required." });

      const result = await fetch(`${supabaseUrl}/rest/v1/rpc/wallet_post_entry`, {
        method: "POST",
        headers: adminHeaders(),
        body: JSON.stringify({ p_user_id: user.id, p_type: type, p_amount_minor: Math.round(amount * 100), p_description: description, p_category: category, p_idempotency_key: idempotencyKey }),
      });
      const data = await readJson(result);
      if (!result.ok) {
        if (result.status === 409 || data.code === "P0001") return response.status(409).json({ error: data.message || "This expense exceeds the recorded balance." });
        return response.status(502).json({ error: "Could not load or update your ledger." });
      }
      if (data?.balanceMinor !== undefined) await updateProfileWalletBalance(user.id, data.balanceMinor);
      return response.status(200).json(data);
    }

    const result = await fetch(`${supabaseUrl}/rest/v1/rpc/wallet_read_snapshot`, {
      method: "POST",
      headers: adminHeaders(),
      body: JSON.stringify({ p_user_id: user.id }),
    });
    const data = await readJson(result);
    if (!result.ok) {
      return response.status(502).json({ error: "Could not load your ledger." });
    }
    return response.status(200).json(data);
  } catch (err) {
    return response.status(500).json({ error: err.message || "Internal server error" });
  }
}
