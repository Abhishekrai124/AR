const supabaseUrl = process.env.SUPABASE_URL || "https://atphyjukjgnnbfbnizyx.supabase.co";

const isBlockedMature = (url) => /\b(18\+|nsfw|hentai|ecchi|adult|mature)\b/i.test(String(url || ""));

export default async function handler(request, response) {
  response.setHeader("Access-Control-Allow-Credentials", "true");
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS,POST");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (request.method === "OPTIONS") return response.status(200).end();

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) {
    return response.status(503).json({ error: "Missing SUPABASE_SERVICE_ROLE_KEY." });
  }

  const adminHeaders = () => ({
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json",
  });

  if (request.method === "GET") {
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/site_settings?id=eq.global_wallpaper&select=hero_image_url`,
        { headers: adminHeaders() }
      );
      const rows = res.ok ? await res.json() : [];
      return response.status(200).json({ ok: true, url: rows?.[0]?.hero_image_url || "" });
    } catch (err) {
      return response.status(500).json({ error: err.message || "Could not load global wallpaper." });
    }
  }

  if (request.method === "POST") {
    try {
      const { url = "", isMature = false } = request.body || {};
      const cleanUrl = String(url || "").trim().slice(0, 2000);
      if (isMature || isBlockedMature(cleanUrl)) {
        return response.status(403).json({ error: "Age-restricted 18+ media cannot be set as global wallpaper." });
      }
      if (cleanUrl && !/^(assets\/|https?:\/\/)/i.test(cleanUrl)) {
        return response.status(400).json({ error: "Invalid wallpaper URL." });
      }

      const up = await fetch(`${supabaseUrl}/rest/v1/site_settings?on_conflict=id`, {
        method: "POST",
        headers: { ...adminHeaders(), Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({
          id: "global_wallpaper",
          hero_image_url: cleanUrl,
        }),
      });
      if (!up.ok) {
        const detail = await up.text();
        return response.status(500).json({ error: `Could not update global wallpaper: ${detail.slice(0, 140)}` });
      }
      return response.status(200).json({ ok: true, url: cleanUrl });
    } catch (err) {
      return response.status(500).json({ error: err.message || "Internal server error" });
    }
  }

  return response.status(405).json({ error: "Method not allowed" });
}
