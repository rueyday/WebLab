/* The catalogue: every tool, in home-page order. Tools in one group are its tabs.
   A tool's code lives in ./<id>.js, exports mount(root), and loads the first time it is opened.
   tab = tab label · blurb = a few words for the home card · desc = line under the title, and tooltip */
import { defineGroups } from "../core.js";

defineGroups([
  { id: "home", parts: [{ id: "home" }] },
  { id: "text", name: "Text Studio", icon: "≡", parts: [
    { id: "text", icon: "≡", tab: "Metrics", blurb: "Word counts, readability",
      desc: "Live counts, readability scores, reading time and word frequency." },
    { id: "diff", icon: "⇄", tab: "Compare", blurb: "Spot what changed",
      desc: "Line, word or character diff between two texts, with unified output." },
    { id: "glyphs", icon: "✦", tab: "Symbols", blurb: "Emoji, fancy text",
      desc: "Emoji & symbol picker, fancy unicode text styles, invisible characters, character inspector." }] },
  { id: "data", name: "Data Studio", icon: "{}", parts: [
    { id: "json", icon: "{}", tab: "JSON", blurb: "Format, validate, query",
      desc: "Format, minify, validate and sort keys; browse as a tree, query by path; convert to YAML or TypeScript types." },
    { id: "table", icon: "▦", tab: "Tables & CSV", blurb: "Edit, sort, convert",
      desc: "Paste CSV / TSV / JSON / Markdown / HTML tables → edit, sort, filter, transpose → export CSV, JSON, Markdown, HTML, SQL, Excel." }] },
  { id: "files", name: "File Workshop", icon: "⎘", parts: [
    { id: "pdf", icon: "⎘", tab: "PDF", blurb: "Merge, split, convert",
      desc: "Merge, split, rotate, reorder, watermark, page-number; images → PDF; PDF → PNG / text. All in-browser." },
    { id: "archive", icon: "▤", tab: "Zip", blurb: "Create & open archives",
      desc: "Create zip archives, browse and extract zips, gzip / gunzip single files — no upload." }] },
  { id: "image", name: "Image Forge", icon: "▣", parts: [
    { id: "image", icon: "▣", tab: "Edit", blurb: "Crop, resize, convert",
      desc: "Crop, resize, rotate, redact, text/watermark, filters, adjustments, EXIF, OCR, convert & compress. Paste, drop or browse." },
    { id: "draw", icon: "✎", tab: "Sketch", blurb: "Blank canvas",
      desc: "Quick drawings, annotations and diagrams. Pen, shapes, text, undo — export PNG." }] },
  { id: "design", name: "Design Kit", icon: "◈", parts: [
    { id: "color", icon: "◈", tab: "Colour", blurb: "Palettes, contrast",
      desc: "Convert between formats, build palettes, shades & gradients, mix colours, check WCAG contrast, simulate colour blindness." },
    { id: "css", icon: "{;}", tab: "CSS", blurb: "Shadows, easing, type",
      desc: "Generators for shadows, radius, filters, transforms, easing curves, glass cards, fluid type, type scales." }] },
  { id: "qr", name: "QR Studio", icon: "▦", parts: [
    { id: "qr", icon: "▦", tab: "QR Studio",
      desc: "QR codes for links, Wi-Fi, contacts, email, SMS, geo, events; EAN/UPC barcodes; camera & image scanner." }],
    remember: "qr.mode",
    sections: [ // a single tool: the home card lists its own sections instead of tabs
      { id: "qr", tab: "QR codes", blurb: "Links, Wi-Fi, contacts" },
      { id: "bar", tab: "Barcodes", blurb: "EAN & UPC" },
      { id: "scan", tab: "Scanner", blurb: "Camera or image" },
    ] },
  { id: "media", name: "Media Bench", icon: "🎞", parts: [
    { id: "media", icon: "🎞", tab: "Video & Record", blurb: "GIFs, trim, capture",
      desc: "Video → GIF / frames / audio, audio trim & convert to WAV, record screen / mic / camera, images → GIF." },
    { id: "audio", icon: "♫", tab: "Audio Bench", blurb: "Tuner, metronome, speech",
      desc: "Tone generator, metronome, noise machine, chromatic tuner, text-to-speech and dictation." }] },
  { id: "numbers", name: "Numbers", icon: "∑", parts: [
    { id: "calc", icon: "∑", tab: "Calculator", blurb: "Graphs, money, stats",
      desc: "Calculator with history & variables, graphing, matrices, number facts, statistics; tax, tips, loans, interest, BMI." },
    { id: "units", icon: "⇆", tab: "Units & Currency", blurb: "Convert anything",
      desc: "Length, mass, temperature, area, volume, speed, time, data, pressure, energy, power, fuel, CSS units — and live currency." },
    { id: "base", icon: "0x", tab: "Bases & Bits", blurb: "Binary, hex, roman",
      desc: "Binary, octal, decimal, hex and any base 2–36; bitwise ops; roman numerals; number to words; two's complement." }] },
  { id: "net", name: "Network", icon: "⇌", parts: [
    { id: "api", icon: "⇌", tab: "HTTP & Ping", blurb: "Requests, DNS, speed",
      desc: "HTTP request client, WebSocket tester, DNS lookup, what's-my-IP, speed & latency test, site reachability." },
    { id: "net", icon: "⌘", tab: "Network Kit", blurb: "Subnets, ports, codes",
      desc: "Subnet calculator, user-agent parser, chmod, MAC addresses, HTTP status codes, ports and MIME types." },
    { id: "url", icon: "⛓", tab: "URL", blurb: "Parse & clean links",
      desc: "Parse, edit and rebuild URLs; query params table; encode/decode; strip trackers." }] },
  { id: "device", name: "Device Lab", icon: "◉", parts: [
    { id: "device", icon: "◉", tab: "Device Info", blurb: "Screen, GPU, battery",
      desc: "What your browser knows about this machine: screen, GPU, network, battery, storage, location, features, permissions." },
    { id: "hardware", icon: "🖥", tab: "Hardware Test", blurb: "Display, camera, mic",
      desc: "Test your display (dead pixels, banding, refresh rate), camera, microphone, speakers and motion sensors." },
    { id: "input", icon: "⌨", tab: "Input Tester", blurb: "Keyboard, mouse, gamepad",
      desc: "Keyboard key codes, mouse buttons & position, gamepad state, touch points, and typing speed." }] },
], (id) => import(`./${id}.js`));
