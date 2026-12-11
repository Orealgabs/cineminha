// Serviço mínimo: deixa o site instalável e abrir mesmo com a internet ruim.
// Páginas: sempre tenta a rede primeiro (para pegar as novidades) e só usa a cópia guardada se a rede falhar.
// Todo o resto (vídeo, servidores da sala, bibliotecas) passa direto, sem mexer.
const CACHE = "sessao-v1";
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(["./", "icons/icon-192.png"]).catch(() => {}))); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || r.mode !== "navigate") return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put("./", copy)).catch(() => {}); }
    return res;
  }).catch(() => caches.match("./").then(m => m || Response.error())));
});
