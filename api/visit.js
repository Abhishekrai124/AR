import { createHmac } from "node:crypto";

const supabaseUrl = String(process.env.SUPABASE_URL || "https://atphyjukjgnnbfbnizyx.supabase.co").trim();

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return response.status(405).json({ error: "Method not allowed" });
  }

  const origin = request.headers.origin;
  const requestHost = String(request.headers["x-forwarded-host"] || request.headers.host || "").split(",")[0].trim().toLowerCase();
  if (!origin || !requestHost) return response.status(403).json({ error: "Visitor counts accept same-site requests only." });
  try {
    const parsedOrigin = new URL(origin);
    if (!["https:", "http:"].includes(parsedOrigin.protocol) || parsedOrigin.host.toLowerCase() !== requestHost) {
      return response.status(403).json({ error: "Visitor counts accept same-site requests only." });
    }
  } catch {
    return response.status(403).json({ error: "Visitor counts accept same-site requests only." });
  }
  if (!String(request.headers["content-type"] || "").toLowerCase().includes("application/json")) {
    return response.status(415).json({ error: "Visitor counts require a JSON request." });
  }

  const serviceKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!serviceKey) return response.status(503).json({ error: "Visitor counts are not configured." });
  const sessionId = typeof request.body?.sessionId === "string" ? request.body.sessionId : "";
  if (!/^[\da-f]{8}-[\da-f]{4}-[1-8][\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(sessionId)) {
    return response.status(400).json({ error: "A valid visitor session is required." });
  }

  try {
    const sessionHash = createHmac("sha256", serviceKey).update(sessionId).digest("hex");
    const stored = await fetch(`${supabaseUrl}/rest/v1/rpc/record_site_visit_session`, {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_session_hash: sessionHash }),
    });
    if (!stored.ok) throw new Error(`Analytics storage failed (${stored.status}).`);
    const counts = (await stored.json().catch(() => ({}))) || {};
    const total = Math.max(0, Number(counts.total) || 0);
    const live = Number.isFinite(Number(counts.live)) ? Math.max(0, Number(counts.live)) : null;
    const inactive = live === null ? null : Math.max(0, Number.isFinite(Number(counts.inactive)) ? Number(counts.inactive) : total - live);
    const entries = Math.max(total, Number(counts.entries) || 0);
    response.setHeader("Cache-Control", "no-store");
    return response.status(200).json({
      live,
      total,
      inactive,
      entries,
      today: Number(counts.today) || 0,
      yesterday: Number(counts.yesterday) || 0,
      week: Number(counts.week) || 0,
      month: Number(counts.month) || 0,
      year: Number(counts.year) || 0,
    });
  } catch (error) {
    console.error("Visitor count error:", error);
    return response.status(502).json({ error: "The website visit could not be counted." });
  }
}
