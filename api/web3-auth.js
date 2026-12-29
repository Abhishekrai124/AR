import crypto from "node:crypto";

const supabaseUrl = process.env.SUPABASE_URL || "https://atphyjukjgnnbfbnizyx.supabase.co";
const anonKey = process.env.SUPABASE_ANON_KEY || "sb_publishable_1mRpCP5-rupEHnhOV3aK1w_lhFwAo6l";

export default async function handler(request, response) {
  response.setHeader("Access-Control-Allow-Credentials", "true");
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS,POST");
  response.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization"
  );

  if (request.method === "OPTIONS") return response.status(200).end();
  if (request.method !== "POST") return response.status(405).json({ error: "Method not allowed" });

  try {
    const { address, message, signature } = request.body || {};
    if (!address || !/^0x[a-fA-F0-9]{40}$/.test(String(address))) {
      return response.status(400).json({ error: "Valid Ethereum wallet address is required." });
    }
    if (!message || !String(message).includes(address) || !signature || !/^0x[a-fA-F0-9]{130}$/.test(String(signature))) {
      return response.status(400).json({ error: "Valid wallet signature is required." });
    }

    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!serviceKey) {
      return response.status(503).json({
        error: "Server configuration missing SUPABASE_SERVICE_ROLE_KEY for Web3 profile creation.",
      });
    }

    const normalizedAddress = String(address).toLowerCase();
    const shortAddress = `${address.slice(0, 6)}...${address.slice(-4)}`;
    const email = `wallet_${normalizedAddress}@web3.arrai.in`;
    const password = crypto
      .createHmac("sha256", serviceKey)
      .update(`arrai-web3-v1:${normalizedAddress}`)
      .digest("hex");

    const signInWithWallet = async () => {
      const tokenRes = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: {
          apikey: anonKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });
      const tokenData = await tokenRes.json().catch(() => ({}));
      return { ok: tokenRes.ok && Boolean(tokenData?.access_token), data: tokenData };
    };

    const ensureProfileRow = async (userId) => {
      if (!userId) return;
      const username = `web3_${normalizedAddress.slice(2, 8)}_${Math.floor(1000 + Math.random() * 9000)}`.slice(0, 20);
      await fetch(`${supabaseUrl}/rest/v1/profiles`, {
        method: "POST",
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          "Content-Type": "application/json",
          Prefer: "resolution=ignore-duplicates",
        },
        body: JSON.stringify({
          id: userId,
          display_name: shortAddress,
          username,
          privacy: "public",
          created_at: new Date().toISOString(),
        }),
      }).catch(() => {});
    };

    // 1. Try signing in if the Web3 wallet account already exists
    let login = await signInWithWallet();
    if (login.ok) {
      await ensureProfileRow(login.data?.user?.id);
      return response.status(200).json({
        ok: true,
        isNewUser: false,
        session: {
          access_token: login.data.access_token,
          refresh_token: login.data.refresh_token,
        },
        user: {
          id: login.data.user?.id,
          email,
          address: normalizedAddress,
        },
      });
    }

    // 2. Otherwise create the Supabase Auth user via Admin API
    const createRes = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: shortAddress,
          display_name: shortAddress,
          wallet_address: normalizedAddress,
          auth_provider: "web3",
        },
      }),
    });

    const created = await createRes.json().catch(() => ({}));
    if (!createRes.ok) {
      const msg = created.msg || created.message || created.error_description || "Could not create Web3 account.";
      return response.status(createRes.status).json({ error: msg });
    }

    await ensureProfileRow(created.id);
    login = await signInWithWallet();

    if (!login.ok) {
      return response.status(500).json({ error: "Web3 account created, but session could not be started." });
    }

    return response.status(200).json({
      ok: true,
      isNewUser: true,
      session: {
        access_token: login.data.access_token,
        refresh_token: login.data.refresh_token,
      },
      user: {
        id: login.data.user?.id || created.id,
        email,
        address: normalizedAddress,
      },
    });
  } catch (err) {
    console.error("Web3 auth error:", err);
    return response.status(500).json({ error: err.message || "Internal server error" });
  }
}
