const V = "dokun-cevir-v3";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];
const CDN = [
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"
];
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    await Promise.all(CORE.map(async u => c.put(u, await fetch(u, { cache: "reload" }))));
    await Promise.all(CDN.map(async u => { try { await c.put(u, await fetch(u, { mode: "cors" })); } catch (_) {} }));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== V) await caches.delete(k);
    await self.clients.claim();
  })());
});
const keep = (req, res) => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(req, cp)); } return res; };
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.hostname.endsWith("googleapis.com")) return;
  if (u.origin === location.origin) {
    // Kendi dosyaları: önce ağ (güncellemeler otomatik gelir). Ağ yoksa ya da sunucu 404/5xx verirse kayıtlı kopya
    const saved = () => caches.match(e.request, { ignoreSearch: true });
    e.respondWith(fetch(e.request)
      .then(res => res.ok ? keep(e.request, res) : saved().then(r => r || res))
      .catch(() => saved().then(r => r || (e.request.mode === "navigate" ? caches.match("./index.html") : undefined))));
  } else {
    // PDF.js dosyaları: önce kayıtlı kopya
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => keep(e.request, res))));
  }
});
