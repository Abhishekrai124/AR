import { lookup } from "node:dns/promises";
import net from "node:net";

const TRACKER_DOMAINS = [
  "doubleclick.net",
  "google-analytics.com",
  "googletagmanager.com",
  "googlesyndication.com",
  "googleadservices.com",
  "connect.facebook.net",
  "pixel.facebook.com",
  "analytics.tiktok.com",
  "bat.bing.com",
  "scorecardresearch.com",
  "hotjar.com",
  "mixpanel.com",
  "segment.io",
  "fingerprintjs.com",
  "fpjs.io",
  "taboola.com",
  "outbrain.com",
  "criteo.com",
];

function isPrivateOrReservedIp(ip) {
  if (!ip) return true;
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();
    if (normalized === "::" || normalized === "::1") return true;
    if (normalized.startsWith("fe80:") || normalized.startsWith("fc") || normalized.startsWith("fd")) return true;
    if (normalized.startsWith("::ffff:")) return isPrivateOrReservedIp(normalized.slice(7));
    return false;
  }
  return true;
}

function decodeEntities(text) {
  return String(text || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripTags(html) {
  return decodeEntities(String(html || "").replace(/<[^>]+>/g, " "));
}

function extractReaderContent(html, finalUrl) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = stripTags(titleMatch?.[1] || "") || finalUrl;

  const descMatch =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([\s\S]*?)["'][^>]*>/i) ||
    html.match(/<meta[^>]+content=["']([\s\S]*?)["'][^>]+name=["']description["'][^>]*>/i);
  const description = decodeEntities(descMatch?.[1] || "").slice(0, 320);

  let trackersFound = 0;
  for (const domain of TRACKER_DOMAINS) {
    if (html.toLowerCase().includes(domain)) trackersFound += 1;
  }

  const sanitized = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ");

  const blocks = [];
  const blockRegex = /<(h1|h2|h3|p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let match;
  while ((match = blockRegex.exec(sanitized)) !== null && blocks.length < 36) {
    const tag = match[1].toLowerCase();
    const text = stripTags(match[2]);
    if (text.length >= (tag.startsWith("h") ? 3 : 25)) {
      blocks.push({ tag, text: text.slice(0, 600) });
    }
  }

  const links = [];
  const seen = new Set();
  const linkRegex = /<a\b[^>]+href=["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
  while ((match = linkRegex.exec(sanitized)) !== null && links.length < 18) {
    const label = stripTags(match[2]).slice(0, 80);
    if (!label || label.length < 2) continue;
    try {
      const resolved = new URL(match[1], finalUrl);
      if (!["http:", "https:"].includes(resolved.protocol)) continue;
      if (!seen.has(resolved.href)) {
        seen.add(resolved.href);
        links.push({ label, url: resolved.href });
      }
    } catch {}
  }

  return { title, description, trackersFound, blocks, links };
}

export default async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return response.status(405).json({ error: "Method not allowed." });
  }

  const rawUrl = String(request.body?.url || "").trim();
  if (!rawUrl || rawUrl.length > 1000) {
    return response.status(400).json({ error: "Enter a valid website URL." });
  }

  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return response.status(400).json({ error: "Invalid URL format." });
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    return response.status(400).json({ error: "Only HTTP and HTTPS web addresses are supported." });
  }

  const hostname = parsed.hostname.toLowerCase().trim();
  if (hostname === "onion" || hostname.endsWith(".onion")) {
    return response.status(400).json({
      isOnion: true,
      error: "Direct .onion sites require the native ARRAI Browser Android app with Tor routing enabled.",
    });
  }

  if (hostname === "localhost" || hostname.endsWith(".local") || hostname.endsWith(".internal")) {
    return response.status(403).json({ error: "Local and private hostnames cannot be fetched." });
  }

  try {
    const records = await lookup(hostname, { all: true });
    if (!records.length || records.some((r) => isPrivateOrReservedIp(r.address))) {
      return response.status(403).json({ error: "Target resolves to a restricted network address." });
    }

    const upstream = await fetch(parsed.href, {
      method: "GET",
      redirect: "manual",
      headers: {
        "User-Agent": "ARRAI-Shield-Reader/1.0 (+https://www.arrai.in/browser)",
        Accept: "text/html,application/xhtml+xml,text/plain;q=0.9",
      },
      signal: AbortSignal.timeout(7000),
    });

    if (upstream.status >= 300 && upstream.status < 400) {
      const location = upstream.headers.get("location");
      const redirectTarget = location ? new URL(location, parsed.href).href : parsed.href;
      return response.status(200).json({
        redirected: true,
        targetUrl: redirectTarget,
        status: upstream.status,
        title: `Redirect (${upstream.status})`,
        description: `Site redirects cleanly to ${redirectTarget}`,
        trackersFound: 0,
        blocks: [{ tag: "p", text: `HTTP ${upstream.status} redirect target: ${redirectTarget}` }],
        links: [{ label: "Open Redirect Target", url: redirectTarget }],
      });
    }

    const contentType = String(upstream.headers.get("content-type") || "");
    if (!/text\/html|text\/plain|application\/xhtml/i.test(contentType)) {
      return response.status(415).json({ error: `Non-HTML content type (${contentType || "unknown"}). Open directly in a tab.` });
    }

    const rawText = (await upstream.text()).slice(0, 450_000);
    const extracted = /text\/plain/i.test(contentType)
      ? {
          title: parsed.hostname,
          description: "Plain text response",
          trackersFound: 0,
          blocks: [{ tag: "p", text: rawText.slice(0, 2000) }],
          links: [],
        }
      : extractReaderContent(rawText, parsed.href);

    return response.status(200).json({
      url: parsed.href,
      status: upstream.status,
      https: parsed.protocol === "https:",
      contentType: contentType.split(";")[0],
      ...extracted,
    });
  } catch (err) {
    return response.status(502).json({
      error: err?.name === "TimeoutError" ? "Target site timed out." : "Could not load site in clean reader mode.",
    });
  }
}
