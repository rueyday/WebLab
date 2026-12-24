/* TRINKET LAB service worker — cache-first for the app shell so it works offline. */
const VERSION = "trinket-v4.4.0";
const SHELL = [
  "./", "./index.html", "./styles.css", "./manifest.webmanifest", "./icon.svg", "./privacy.html",
  "./js/main.js", "./js/core.js",
  "./js/lib/qrcode.js", "./js/lib/diff.js", "./js/lib/expr.js", "./js/lib/units.js",
  "./js/lib/colorkit.js", "./js/lib/textkit.js", "./js/lib/csv.js",
  "./js/tools/index.js", "./js/tools/home.js", "./js/tools/text.js",
  "./js/tools/diff.js", "./js/tools/json.js", "./js/tools/url.js",
  "./js/tools/image.js", "./js/tools/color.js",
  "./js/tools/qr.js", "./js/tools/draw.js", "./js/tools/units.js", "./js/tools/base.js", "./js/tools/calc.js",
  "./js/tools/net.js", "./js/tools/device.js", "./js/tools/input.js",
  "./js/tools/audio.js",
  "./js/tools/pdf.js", "./js/tools/archive.js", "./js/tools/glyphs.js", "./js/tools/css.js",
  "./js/tools/table.js", "./js/tools/media.js", "./js/tools/hardware.js", "./js/tools/api.js",
  "./js/lib/zip.js", "./js/lib/gif.js", "./js/lib/barcode.js", "./js/lib/exif.js",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  // fonts and other cross-origin: network first, fall back to cache
  if (url.origin !== location.origin) {
    e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
    return;
  }
  const cached = () => caches.open(VERSION).then((c) => c.match(e.request));
  // local preview: always the files on disk
  if (["localhost", "127.0.0.1"].includes(location.hostname)) {
    e.respondWith(fetch(e.request.url, { cache: "no-cache" }).catch(cached));
    return;
  }
  // app shell: only ever from this VERSION's cache, so files of two releases never mix
  e.respondWith(cached().then((r) => r || fetch(e.request)));
});
