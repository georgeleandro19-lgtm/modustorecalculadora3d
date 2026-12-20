// Guarda os arquivos do site para abrir sem internet. Com internet, sempre busca a versão mais nova.
var VERSAO = "modu-v1";
var ARQUIVOS = [
  "./", "index.html", "app.css", "app.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "img/modu-logo-white.png",
  "fonts/inter-latin-400-normal.woff2", "fonts/inter-latin-500-normal.woff2", "fonts/inter-latin-600-normal.woff2", "fonts/inter-latin-700-normal.woff2",
  "fonts/barlow-condensed-latin-600-normal.woff2", "fonts/barlow-condensed-latin-700-normal.woff2"
];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSAO).then(function (c) { return c.addAll(ARQUIVOS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSAO; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    fetch(r).then(function (res) {
      var copia = res.clone();
      caches.open(VERSAO).then(function (c) { c.put(r, copia); });
      return res;
    }).catch(function () { return caches.match(r).then(function (m) { return m || caches.match("index.html"); }); })
  );
});
