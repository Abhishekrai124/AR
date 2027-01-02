// Vercel Serverless Full-Length Music Resolver (JioSaavn Official Web API + DES-ECB Decryptor)
// Zero external dependencies; works on Node 18/20/22+ without OpenSSL legacy provider.

const DES_KEY = "38346591";

const IP = [58,50,42,34,26,18,10,2,60,52,44,36,28,20,12,4,62,54,46,38,30,22,14,6,64,56,48,40,32,24,16,8,57,49,41,33,25,17,9,1,59,51,43,35,27,19,11,3,61,53,45,37,29,21,13,5,63,55,47,39,31,23,15,7];
const FP = [40,8,48,16,56,24,64,32,39,7,47,15,55,23,63,31,38,6,46,14,54,22,62,30,37,5,45,13,53,21,61,29,36,4,44,12,52,20,60,28,35,3,43,11,51,19,59,27,34,2,42,10,50,18,58,26,33,1,41,9,49,17,57,25];
const PC1 = [57,49,41,33,25,17,9,1,58,50,42,34,26,18,10,2,59,51,43,35,27,19,11,3,60,52,44,36,63,55,47,39,31,23,15,7,62,54,46,38,30,22,14,6,61,53,45,37,29,21,13,5,28,20,12,4];
const PC2 = [14,17,11,24,1,5,3,28,15,6,21,10,23,19,12,4,26,8,16,7,27,20,13,2,41,52,31,37,47,55,30,40,51,45,33,48,44,49,39,56,34,53,46,42,50,36,29,32];
const SHIFTS = [1,1,2,2,2,2,2,2,1,2,2,2,2,2,2,1];
const E = [32,1,2,3,4,5,4,5,6,7,8,9,8,9,10,11,12,13,12,13,14,15,16,17,16,17,18,19,20,21,20,21,22,23,24,25,24,25,26,27,28,29,28,29,30,31,32,1];
const P = [16,7,20,21,29,12,28,17,1,15,23,26,5,18,31,10,2,8,24,14,32,27,3,9,19,13,30,6,22,11,4,25];
const S = [
  [[14,4,13,1,2,15,11,8,3,10,6,12,5,9,0,7],[0,15,7,4,14,2,13,1,10,6,12,11,9,5,3,8],[4,1,14,8,13,6,2,11,15,12,9,7,3,10,5,0],[15,12,8,2,4,9,1,7,5,11,3,14,10,0,6,13]],
  [[15,1,8,14,6,11,3,4,9,7,2,13,12,0,5,10],[3,13,4,7,15,2,8,14,12,0,1,10,6,9,11,5],[0,14,7,11,10,4,13,1,5,8,12,6,9,3,2,15],[13,8,10,1,3,15,4,2,11,6,7,12,0,5,14,9]],
  [[10,0,9,14,6,3,15,5,1,13,12,7,11,4,2,8],[13,7,0,9,3,4,6,10,2,8,5,14,12,11,15,1],[13,6,4,9,8,15,3,0,11,1,2,12,5,10,14,7],[1,10,13,0,6,9,8,7,4,15,14,3,11,5,2,12]],
  [[7,13,14,3,0,6,9,10,1,2,8,5,11,12,4,15],[13,8,11,5,6,15,0,3,4,7,2,12,1,10,14,9],[10,6,9,0,12,11,7,13,15,1,3,14,5,2,8,4],[3,15,0,6,10,1,13,8,9,4,5,11,12,7,2,14]],
  [[2,12,4,1,7,10,11,6,8,5,3,15,13,0,14,9],[14,11,2,12,4,7,13,1,5,0,15,10,3,9,8,6],[4,2,1,11,10,13,7,8,15,9,12,5,6,3,0,14],[11,8,12,7,1,14,2,13,6,15,0,9,10,4,5,3]],
  [[12,1,10,15,9,2,6,8,0,13,3,4,14,7,5,11],[10,15,4,2,7,12,9,5,6,1,13,14,0,11,3,8],[9,14,15,5,2,8,12,3,7,0,4,10,1,13,11,6],[4,3,2,12,9,5,15,10,11,14,1,7,6,0,8,13]],
  [[4,11,2,14,15,0,8,13,3,12,9,7,5,10,6,1],[13,0,11,7,4,9,1,10,14,3,5,12,2,15,8,6],[1,4,11,13,12,3,7,14,10,15,6,8,0,5,9,2],[6,11,13,8,1,4,10,7,9,5,0,15,14,2,3,12]],
  [[13,2,8,4,6,15,11,1,10,9,3,14,5,0,12,7],[1,15,13,8,10,3,7,4,12,5,6,11,0,14,9,2],[7,11,4,1,9,12,14,2,0,6,10,13,15,3,5,8],[2,1,14,7,4,10,8,13,15,12,9,0,3,5,6,11]]
];

function bytesToBits(bytes) {
  const bits = new Array(bytes.length * 8);
  for (let i = 0; i < bytes.length; i++) {
    for (let b = 0; b < 8; b++) bits[i * 8 + b] = (bytes[i] >> (7 - b)) & 1;
  }
  return bits;
}
function bitsToBytes(bits) {
  const out = new Uint8Array(bits.length / 8);
  for (let i = 0; i < out.length; i++) {
    let v = 0;
    for (let b = 0; b < 8; b++) v = (v << 1) | bits[i * 8 + b];
    out[i] = v;
  }
  return out;
}
const permute = (bits, table) => table.map((pos) => bits[pos - 1]);
function makeSubkeys(keyStr) {
  const kb = new TextEncoder().encode(keyStr);
  const kBits = permute(bytesToBits(kb), PC1);
  let c = kBits.slice(0, 28);
  let d = kBits.slice(28, 56);
  const keys = [];
  for (let i = 0; i < 16; i++) {
    const sh = SHIFTS[i];
    c = c.slice(sh).concat(c.slice(0, sh));
    d = d.slice(sh).concat(d.slice(0, sh));
    keys.push(permute(c.concat(d), PC2));
  }
  return keys;
}
const SUBKEYS = makeSubkeys(DES_KEY);
function desDecryptBlock(blockBytes) {
  const p = permute(bytesToBits(blockBytes), IP);
  let L = p.slice(0, 32);
  let R = p.slice(32, 64);
  for (let round = 15; round >= 0; round--) {
    const exp = permute(R, E);
    const sk = SUBKEYS[round];
    const xored = exp.map((bit, i) => bit ^ sk[i]);
    const sOut = [];
    for (let box = 0; box < 8; box++) {
      const off = box * 6;
      const row = (xored[off] << 1) | xored[off + 5];
      const col = (xored[off + 1] << 3) | (xored[off + 2] << 2) | (xored[off + 3] << 1) | xored[off + 4];
      const val = S[box][row][col];
      sOut.push((val >> 3) & 1, (val >> 2) & 1, (val >> 1) & 1, val & 1);
    }
    const f = permute(sOut, P);
    const nextR = L.map((bit, i) => bit ^ f[i]);
    L = R;
    R = nextR;
  }
  return bitsToBytes(permute(R.concat(L), FP));
}
function decryptSaavnUrl(encB64) {
  if (!encB64) return "";
  try {
    const buf = Uint8Array.from(Buffer.from(encB64, "base64"));
    if (!buf.length || buf.length % 8 !== 0) return "";
    const out = new Uint8Array(buf.length);
    for (let i = 0; i < buf.length; i += 8) {
      out.set(desDecryptBlock(buf.subarray(i, i + 8)), i);
    }
    const pad = out[out.length - 1];
    const trimmed = pad > 0 && pad <= 8 ? out.subarray(0, out.length - pad) : out;
    let url = new TextDecoder().decode(trimmed).trim();
    if (url.startsWith("http://")) url = "https://" + url.slice(7);
    if (url.includes("_96.mp4")) url = url.replace("_96.mp4", "_320.mp4");
    return url;
  } catch {
    return "";
  }
}

const decodeHtml = (s) =>
  String(s || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

function mapSaavnSong(r) {
  const enc =
    r.encrypted_media_url ||
    r.more_info?.encrypted_media_url ||
    r.encrypted_drm_media_url ||
    r.more_info?.encrypted_drm_media_url ||
    "";
  let mediaUrl = decryptSaavnUrl(enc);
  if (!mediaUrl && r.media_preview_url) {
    mediaUrl = r.media_preview_url.replace("preview.saavncdn.com", "aac.saavncdn.com").replace("_96_p.mp4", "_160.mp4");
  }
  if (!mediaUrl) return null;
  const img = String(r.image || "").replace("150x150", "500x500").replace("50x50", "500x500");
  const artists = decodeHtml(r.primary_artists || r.more_info?.artistMap?.primary_artists?.map((a) => a.name).join(", ") || r.singers || r.music || "Artist");
  const dur = Number(r.duration || r.more_info?.duration || 0);
  return {
    id: `saavn-${r.id}`,
    title: decodeHtml(r.song || r.title || "Untitled"),
    artist: artists,
    team: decodeHtml(r.language ? `${r.language[0].toUpperCase()}${r.language.slice(1)}` : "Full Track"),
    duration: dur,
    playCount: Number(r.play_count || 0),
    description: decodeHtml(r.album || r.more_info?.album || "Original Full Track"),
    artwork: img,
    media_url: mediaUrl,
    source: "audius",
    _catalog: "saavn",
    year: r.year || "",
  };
}

const musicRateMap = new Map();
const allowMusicIp = (ip) => {
  const now = Date.now();
  const arr = (musicRateMap.get(ip) || []).filter((t) => now - t < 60000);
  if (arr.length >= 80) return false;
  arr.push(now);
  musicRateMap.set(ip, arr);
  return true;
};

export default async function handler(request, response) {
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (request.method === "OPTIONS") return response.status(200).end();
  const ip = String(request.headers["x-forwarded-for"] || request.socket?.remoteAddress || "anon").split(",")[0].trim();
  if (!allowMusicIp(ip)) {
    return response.status(429).json({ ok: false, count: 0, tracks: [], error: "Rate limit exceeded. Slow down slightly." });
  }

  const urlObj = new URL(request.url, `http://${request.headers.host || "localhost"}`);
  const q = (urlObj.searchParams.get("q") || "").trim();
  const mode = (urlObj.searchParams.get("mode") || "search").trim();
  const p = Math.max(1, Number(urlObj.searchParams.get("p") || 1));
  const n = Math.min(30, Math.max(5, Number(urlObj.searchParams.get("n") || 24)));

  try {
    let tracks = [];
    if (mode === "new" && !q) {
      const homeRes = await fetch("https://www.jiosaavn.com/api.php?__call=content.getHomepageData&_format=json&_marker=0&ctx=web6dot0", {
        headers: { "User-Agent": "Mozilla/5.0" },
      });
      const home = await homeRes.json();
      const raw = [
        ...(home.new_trending || []),
        ...(home.charts || []),
        ...(home.new_albums || []),
      ].filter((x) => x.type === "song" && (x.encrypted_media_url || x.more_info?.encrypted_media_url || x.media_preview_url));
      tracks = raw.map(mapSaavnSong).filter(Boolean);
    }

    if (q || tracks.length < 10) {
      const query = q || "new hindi bollywood songs 2026";
      const srRes = await fetch(
        `https://www.jiosaavn.com/api.php?__call=search.getResults&_format=json&_marker=0&ctx=web6dot0&n=${n}&p=${p}&q=${encodeURIComponent(query)}`,
        { headers: { "User-Agent": "Mozilla/5.0" } }
      );
      const sr = await srRes.json();
      const found = (sr.results || []).map(mapSaavnSong).filter(Boolean);
      tracks = [...tracks, ...found];
    }

    const seen = new Set();
    const deduped = tracks.filter((t) => {
      const key = `${t.title.toLowerCase()}|${t.artist.toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    return response.status(200).json({ ok: true, count: deduped.length, tracks: deduped });
  } catch (err) {
    return response.status(200).json({ ok: false, count: 0, tracks: [], error: err?.message || "Music API error" });
  }
}
