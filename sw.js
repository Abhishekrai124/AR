const CACHE = "arrai-shell-v61";
const SHELL = [
  "/",
  "/index.html",
  "/app.html",
  "/gallery.html",
  "/404.html",
  "/assets/arrai-notif.mp3",
  "/assets/hero-nature.jpg",
  "/assets/showcase-design.jpg",
  "/assets/wall-cosmic-tree.jpg",
  "/assets/anime-zenitsu-flowers.jpg",
  "/assets/wall-coastal-sail.jpg",
  "/assets/anime-hoodie-cat.jpg",
  "/assets/anime-dazai.jpg",
  "/browser.html",
  "/dm.html",
  "/community.html",
  "/profile.html",
  "/stories.html",
  "/book.html",
  "/esewa.html",
  "/payments.html",
  "/style.css",
  "/script.js",
  "/christmas.js",
  "/supabase.js",
  "/manifest.webmanifest",
  "/assets/app-icon.svg",
  "/assets/icon-192.png",
  "/assets/icon-512.png"
];
self.addEventListener("install", (event) => event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", (event) =>
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim())
  )
);
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (clients) => {
    const client = clients.find((item) => new URL(item.url).origin === self.location.origin);
    if (client) {
      await client.navigate(target);
      return client.focus();
    }
    return self.clients.openWindow(target);
  }));
});
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/") || url.pathname.startsWith("/downloads/")) return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match("/index.html")))
  );
});
