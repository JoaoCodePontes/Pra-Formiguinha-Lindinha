/* Mergulho da Eevee: deixa o site abrir até sem internet, depois da primeira visita.
   A página sempre tenta buscar a versão mais nova primeiro (assim as cartas e os cadeados ficam certinhos);
   só usa a cópia guardada quando não tem internet. */
const CACHE = "mergulho-v2";
const BASE = ["./", "./index.html", "./manifest.webmanifest", "./icone-192.png", "./icone-512.png", "./icone-maskable-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; /* fontes, Spotify, mapa e afins vêm direto da internet */
  if (req.headers.has("range") || /\.mp4$/i.test(url.pathname)) return; /* o vídeo vem aos pedaços direto da internet (não dá pra guardar pedaço) */
  if (req.mode === "navigate") {
    const ehSite = /\/(index\.html)?$/.test(url.pathname); /* as paginazinhas de prévia (natal.html etc.) não substituem a cópia do site */
    e.respondWith(
      fetch(req)
        .then((res) => { if (res.ok && ehSite) { const copia = res.clone(); caches.open(CACHE).then((c) => c.put("./index.html", copia)); } return res; })
        .catch(() => caches.match("./index.html").then((r) => r || caches.match("./")))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then((r) => r || fetch(req).then((res) => {
      if (res.ok) { const copia = res.clone(); caches.open(CACHE).then((c) => c.put(req, copia)); }
      return res;
    }))
  );
});
