/* Service worker: guarda os arquivos do sistema para abrir sem internet.
 * Responde do cache e atualiza em segundo plano (a versão nova vale a partir da próxima abertura). */
var CACHE = "zb-mecanica-teixeira-l3lvhp";
var PREFIXO = CACHE.replace(/-[^-]*$/, "-"); // só apaga caches deste sistema (vários sistemas podem dividir o mesmo site)
var ARQUIVOS = ["./", "index.html", "app.js", "app.css", "config.js", "manifest.webmanifest", "icone-192.png", "icone-512.png", "favicon.png"];
self.addEventListener("install", function (ev) {
  ev.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ARQUIVOS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (ev) {
  ev.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE && k.indexOf(PREFIXO) === 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (ev) {
  var req = ev.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  ev.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req, { ignoreSearch: true }).then(function (cache) {
      var rede = fetch(req).then(function (resp) {
        if (resp && resp.ok && resp.type === "basic") c.put(req, resp.clone());
        return resp;
      }).catch(function () {
        if (cache) return cache;
        if (req.mode === "navigate") return c.match("index.html").then(function (r) { return r || Response.error(); });
        return Response.error();
      });
      return cache || rede;
    });
  }));
});
