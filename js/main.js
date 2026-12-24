/* TRINKET LAB — boot */
import {
  $, h, toast, store, toolGroups, rememberedPart, navigate, startRouter,
  startTooltips, modal, closeModal,
  download, pickFile, readAs, btn, seg, field, current, sendFile,
} from "./core.js";
import "./tools/index.js";

/* ── settings ───────────────────────────────────────────── */
const THEMES = ["midnight", "aurora", "ember", "matrix", "paper"];
const defaults = { theme: "midnight", fx: true, glow: true, motion: true, density: "cozy", clock24: true, showSeconds: true };
const settings = { ...defaults, ...store.get("settings", {}) };
function applySettings() {
  const root = document.documentElement;
  root.dataset.theme = settings.theme;
  root.dataset.fx = settings.fx ? "on" : "off";
  root.dataset.glow = settings.glow ? "on" : "off";
  root.dataset.motion = settings.motion ? "on" : "off";
  root.dataset.density = settings.density;
  $("meta[name=theme-color]")?.setAttribute("content", getComputedStyle(document.body).getPropertyValue("--bg").trim() || "#04060d");
  store.set("settings", settings);
}
function setTheme(t) { settings.theme = t; applySettings(); toast("theme · " + t); }
function cycleTheme() { setTheme(THEMES[(THEMES.indexOf(settings.theme) + 1) % THEMES.length]); }
applySettings();

$("#brand-home").addEventListener("click", () => navigate("home"));
$("#btn-theme").addEventListener("click", cycleTheme);
$("#btn-help").addEventListener("click", showHelp);
$("#btn-settings").addEventListener("click", showSettings);

/* ── clock ──────────────────────────────────────────────── */
const clockEl = $("#clock");
function tickClock() {
  const d = new Date();
  clockEl.textContent = d.toLocaleTimeString([], {
    hour12: !settings.clock24, hour: "2-digit", minute: "2-digit", second: settings.showSeconds ? "2-digit" : undefined,
  });
}
tickClock();
setInterval(tickClock, 1000);

/* ── data export / import ───────────────────────────────── */
function exportData() {
  const data = { app: "trinketlab", version: 2, exportedAt: new Date().toISOString(), data: store.dump() };
  download(JSON.stringify(data, null, 2), `trinketlab-backup-${new Date().toISOString().slice(0, 10)}.json`, "application/json");
}
async function importData() {
  const f = await pickFile({ accept: "application/json,.json" });
  if (!f) return;
  try {
    const parsed = JSON.parse(await readAs.text(f));
    const payload = parsed.app === "trinketlab" ? parsed.data : parsed;
    store.load(payload);
    toast("data imported — reloading", "ok");
    setTimeout(() => location.reload(), 600);
  } catch { toast("that file is not a TRINKET LAB backup", "bad"); }
}

/* ── settings modal ─────────────────────────────────────── */
function showSettings() {
  const themeSeg = seg(THEMES, (v) => setTheme(v), settings.theme);
  const toggle = (key, label) => h("label.check",
    h("input", { type: "checkbox", checked: !!settings[key], onchange(e) { settings[key] = e.target.checked; applySettings(); } }),
    label);
  const body = h("div.col",
    field("theme", themeSeg),
    field("density", seg([["cozy", "cozy"], ["compact", "compact"]], (v) => { settings.density = v; applySettings(); }, settings.density)),
    h("div.row", toggle("fx", "background effects"), toggle("glow", "neon glow"), toggle("motion", "animations")),
    h("div.row", toggle("clock24", "24-hour clock"), toggle("showSeconds", "clock seconds")),
    h("hr", { style: { border: 0, borderTop: "1px solid var(--line)", width: "100%" } }),
    h("div.row",
      btn("Export all data", exportData, "ghost"),
      btn("Import backup", importData, "ghost"),
      btn("Reset everything", () => {
        if (!confirm("Wipe all TRINKET LAB data in this browser (saved inputs, settings)?")) return;
        store.wipe();
        location.reload();
      }, "ghost danger")),
    h("p.hint", { text: `storage used: ${storageUsed()} · ${toolGroups().length} tools · ${toolGroups().flatMap((g) => g.parts).length} tabs` }));
  modal("Settings", body);
}
function storageUsed() {
  let n = 0;
  try { for (const k of Object.keys(localStorage)) if (k.startsWith("trinket:")) n += (localStorage.getItem(k) || "").length * 2; } catch {}
  return n > 1024 * 1024 ? (n / 1048576).toFixed(2) + " MB" : (n / 1024).toFixed(1) + " KB";
}

/* ── shortcuts + help ───────────────────────────────────── */
const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
const MOD = isMac ? "⌘" : "Ctrl";
let lastG = 0; // when "g" was pressed, for the G-then-H chord
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { if (closeModal()) e.preventDefault(); return; }
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
  const run = (fn) => { e.preventDefault(); fn(); };
  const mod = e.metaKey || e.ctrlKey;
  const chord = Date.now() - lastG < 900;
  lastG = e.key === "g" && !mod ? Date.now() : 0;
  if (e.altKey && /^[1-9]$/.test(e.key)) {
    const g = toolGroups()[+e.key - 1];
    if (g) run(() => navigate(g.id, { part: rememberedPart(g).id }));
  } else if (mod && e.shiftKey && e.key.toLowerCase() === "t") run(cycleTheme);
  else if (e.key === "?" && !mod) run(showHelp);
  else if (e.key === "h" && chord) run(() => navigate("home"));
});

function showHelp() {
  const rows = [
    [`${MOD} ⇧ T`, "Cycle colour theme"],
    ["G then H", "Go home"],
    ["Alt 1–9", "Open tool N, in home-page order"],
    ["?", "Show this help"],
    ["Esc", "Close dialogs · clear selections"],
    [`${MOD} V`, "Paste an image anywhere → opens Image Forge"],
    ["Drag & drop", "Drop any image on the page → opens Image Forge"],
  ];
  modal("Keyboard shortcuts",
    h("div",
      rows.map(([k, d]) => h("div.shortcut-row", h("span", { text: d }), h("span.kbd", { text: k }))),
      h("p.hint", { style: { marginTop: "14px" }, text: "Tip: hover any tab or button for what it does. Every tool remembers its inputs in this browser. Nothing is ever uploaded." })));
}

/* ── global image capture → Image Forge ─────────────────── */
["dragenter", "dragover"].forEach((ev) => document.addEventListener(ev, (e) => {
  if ([...(e.dataTransfer?.types || [])].includes("Files")) e.preventDefault();
}));
document.addEventListener("drop", (e) => {
  const file = e.dataTransfer?.files?.[0];
  if (!file) return;
  e.preventDefault();
  routeFile(file);
});
document.addEventListener("paste", (e) => {
  const typing = /^(INPUT|TEXTAREA)$/.test(e.target.tagName);
  const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith("image/"));
  if (!item) return;
  if (typing && current() !== "image") return;
  e.preventDefault();
  routeFile(item.getAsFile());
});
function routeFile(file) {
  const tool = file.type.startsWith("image/") ? "image"
    : /^text\/|json|csv|xml|javascript/.test(file.type) || /\.(txt|md|json|csv|js|ts|html|css|log)$/i.test(file.name) ? "text"
    : null;
  if (!tool) return toast("no tool opens that file by dropping it here — open the tool first", "bad");
  sendFile(tool, file);
}

/* ── service worker / offline ───────────────────────────── */
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").then((reg) => {
    $("#foot-offline").hidden = false;
    reg.addEventListener("updatefound", () => {
      const w = reg.installing;
      w?.addEventListener("statechange", () => {
        if (w.state === "installed" && navigator.serviceWorker.controller) toast("update ready — reload to get it", "ok");
      });
    });
  }).catch(() => {});
}
window.addEventListener("online", () => toast("back online", "ok"));
window.addEventListener("offline", () => toast("offline — everything still works"));

/* ── go ─────────────────────────────────────────────────── */
startTooltips();
startRouter();
sessionStorage.removeItem("boot-retries"); // see index.html
