const supabaseUrl = process.env.SUPABASE_URL || "https://atphyjukjgnnbfbnizyx.supabase.co";
const anonKey = process.env.SUPABASE_ANON_KEY || "sb_publishable_1mRpCP5-rupEHnhOV3aK1w_lhFwAo6l";

export default async function handler(request, response) {
  response.setHeader("Access-Control-Allow-Credentials", "true");
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (request.method === "OPTIONS") return response.status(200).end();
  if (request.method !== "POST") return response.status(405).json({ error: "Method not allowed" });

  try {
    const { identifier, password } = request.body || {};
    const raw = String(identifier || "").trim();
    if (!raw || !password) {
      return response.status(400).json({ error: "ARRAI ID / Username / Email and password are required." });
    }

    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!serviceKey) {
      return response.status(503).json({ error: "Server missing SUPABASE_SERVICE_ROLE_KEY." });
    }

    const adminHeaders = () => ({
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
    });

    let targetEmail = "";

    if (raw.includes("@") && raw.includes(".")) {
      targetEmail = raw.toLowerCase();
    } else if (/^ar-[a-f0-9-]{6,12}$/i.test(raw)) {
      // Match ARRAI ID prefix (AR-XXXXXXXX -> UUID starts with hex)
      const hexPrefix = raw.replace(/^ar-/i, "").replace(/-/g, "").toLowerCase();
      const usersRes = await fetch(`${supabaseUrl}/auth/v1/admin/users?per_page=500`, {
        headers: adminHeaders(),
      });
      if (usersRes.ok) {
        const usersData = await usersRes.json().catch(() => ({}));
        const list = usersData?.users || [];
        const matched = list.find((u) => String(u.id || "").replace(/-/g, "").toLowerCase().startsWith(hexPrefix));
        if (matched?.email) targetEmail = matched.email;
      }
    } else {
      // Match @username in profiles table
      const cleanUser = raw.replace(/^@/, "").toLowerCase();
      const profRes = await fetch(
        `${supabaseUrl}/rest/v1/profiles?username=eq.${encodeURIComponent(cleanUser)}&select=id&limit=1`,
        { headers: adminHeaders() }
      );
      const rows = profRes.ok ? await profRes.json().catch(() => []) : [];
      const userId = rows?.[0]?.id;
      if (userId) {
        const uRes = await fetch(`${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
          headers: adminHeaders(),
        });
        if (uRes.ok) {
          const uData = await uRes.json().catch(() => ({}));
          if (uData?.email) targetEmail = uData.email;
        }
      }
    }

    if (!targetEmail) {
      return response.status(404).json({ error: "No account found for that ARRAI ID or username." });
    }

    const tokenRes = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { apikey: anonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ email: targetEmail, password }),
    });
    const tokenData = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenData?.access_token) {
      return response.status(401).json({ error: tokenData?.error_description || tokenData?.msg || "Invalid credentials." });
    }

    return response.status(200).json({
      ok: true,
      session: {
        access_token: tokenData.access_token,
        refresh_token: tokenData.refresh_token,
      },
    });
  } catch (err) {
    return response.status(500).json({ error: err.message || "Sign-in failed." });
  }
}
