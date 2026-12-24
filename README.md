# TRINKET LAB

**One tab, every small web tool.** A static site hosted on GitHub Pages — no build
step, no server, no accounts, no ads, no uploads. Everything runs in your browser and
keeps working offline once loaded (it's an installable PWA). The only tools that talk
to the network are the ones that must (currency rates, DNS, my-IP, speed test, HTTP client),
and PDF / OCR libraries load lazily from a CDN the first time you use them.

**Live:** https://rueyday.github.io/WebLab/

## Tools

The home page shows **10 tools**. Each bundles related jobs as tabs (23 in total), so
there is one place to look for anything to do with text, one for data, and so on.
Hover any tab or header button for a one-line explanation.

| tool | tabs |
| --- | --- |
| Text Studio | Text Metrics · Text Compare · Glyphs & Fancy Text |
| Data Studio | JSON Studio · Table Lab |
| File Workshop | PDF Workshop · Zip & Unzip |
| Image Forge | Image Forge · Sketchpad |
| Design Kit | Color Lab · CSS Studio |
| QR Studio | QR codes, barcodes, scanner |
| Media Bench | Media Tools (video/GIF/record) · Audio Bench (tone, metronome, tuner, TTS) |
| Numbers | Calculator · Unit Converter · Number Base & Bits |
| Network | Net Console (HTTP, WebSocket, DNS, my IP, speed) · Network Kit (subnets, UA, ports, MIME) · URL Inspector |
| Device Lab | Device Scope · Hardware Test · Input Tester |

URLs are `#/tool/tab` (e.g. `#/text/diff`). Old single-tool links such as `#/diff`
still resolve to the right tab.

Global: open tool N (`Alt 1–9`),
5 themes, settings, backup export/import, drag-and-drop / paste routing, offline PWA.

## Files

```
index.html          shell (header, view, overlays)
styles.css          design system + themes
js/main.js          boot: settings, shortcuts, SW
js/core.js          registry, router, storage, ui kit, modal
js/lib/*.js         pure logic (qrcode, barcode, diff, expr, units, colorkit, textkit, csv, zip, gif, exif)
js/tools/*.js       one module per tool, loaded when opened; index.js is the catalogue
sw.js               service worker (offline cache)
manifest.webmanifest, icon.svg, privacy.html
```

### Adding a tool

Create `js/tools/mytool.js`:

```js
import { h, card } from "../core.js";
export function mount(root) {
  root.append(card("Hello", h("p", "world")));
  return () => {/* cleanup */};
}
```

then add it to the `parts` of a group in `js/tools/index.js` (it becomes a tab there):

```js
{ id: "mytool", icon: "✦", tab: "My Tool", blurb: "a few words for the home card",
  desc: "What it does: shown under the title and on hover." }
```

The `id` must match the file name; the file loads the first time the tool is opened.
Finally add its path to `SHELL` in `sw.js`.

## Deploying

GitHub Pages serves straight from `main` / root. Every push republishes.
Always bump `VERSION` in `sw.js` when shipping changes: visitors keep the cached release until it changes.
On localhost the cache is bypassed, so a refresh always shows the files on disk.

Locally: `python3 -m http.server 8777` then open http://localhost:8777
(ES modules need http://, not file://).
