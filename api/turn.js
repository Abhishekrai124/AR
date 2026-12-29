const FALLBACK_ICE_SERVERS = [
  { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302", "stun:stun2.l.google.com:19302", "stun:global.stun.twilio.com:3478"] },
];

export default async function handler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return response.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.METERED_TURN_API_KEY;
  if (!apiKey) {
    response.setHeader("Cache-Control", "private, max-age=300");
    return response.status(200).json(FALLBACK_ICE_SERVERS);
  }

  try {
    const upstream = await fetch(`https://arrai.metered.live/api/v1/turn/credentials?apiKey=${encodeURIComponent(apiKey)}`);
    if (!upstream.ok) throw new Error("TURN provider request failed");
    response.setHeader("Cache-Control", "private, max-age=300");
    return response.status(200).json(await upstream.json());
  } catch {
    response.setHeader("Cache-Control", "private, max-age=60");
    return response.status(200).json(FALLBACK_ICE_SERVERS);
  }
}
