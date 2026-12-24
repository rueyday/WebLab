/* ═══════════════════════════════════════════════════════════
   TRINKET LAB — core runtime
   registry · router · storage · ui kit · shortcuts
   ═══════════════════════════════════════════════════════════ */
"use strict";

/* ── tiny dom ───────────────────────────────────────────── */
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const isPlain = (v) =>
  v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Node);

/** h("div.card", {onclick, style:{}, html, text, ...attrs}, ...children) */
export function h(spec, props, ...kids) {
  const [tagRaw, ...classes] = String(spec).split(".");
  const node = document.createElement(tagRaw || "div");
  if (classes.length) node.className = classes.join(" ");
  if (props !== undefined && !isPlain(props)) {
    kids.unshift(props);
    props = null;
  }
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") node.className = [node.className, v].filter(Boolean).join(" ");
    else if (k === "text") node.textContent = v;
    else if (k === "html") node.innerHTML = v;
    else if (k === "style" && isPlain(v)) Object.assign(node.style, v);
    else if (k === "dataset") Object.assign(node.dataset, v);
    else if (k.startsWith("on") && typeof v === "function")
      node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k in node && (k === "value" || k === "checked" || k === "disabled" || k === "hidden"))
      node[k] = v;
    else node.setAttribute(k, v === true ? "" : v);
  }
  const add = (c) => {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) return c.forEach(add);
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  };
  kids.forEach(add);
  return node;
}

export const clear = (node) => { while (node.firstChild) node.removeChild(node.firstChild); return node; };

/* ── formatting ─────────────────────────────────────────── */
const nf = new Intl.NumberFormat();
export const num = (n) => (Number.isFinite(n) ? nf.format(n) : "—");
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const round = (v, p = 2) => {
  const m = 10 ** p;
  return Math.round((v + Number.EPSILON) * m) / m;
};
export function bytes(n) {
  if (!Number.isFinite(n)) return "—";
  const u = ["B", "KB", "MB", "GB", "TB"];
  let i = 0;
  while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
  return `${i === 0 ? n : n.toFixed(n < 10 ? 2 : 1)} ${u[i]}`;
}
export function debounce(fn, ms = 160) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

/* ── storage ────────────────────────────────────────────── */
const NS = "trinket:";
export const store = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(NS + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(NS + key, JSON.stringify(value)); return true; }
    catch { toast("local storage is full or blocked", "bad"); return false; }
  },
  del(key) { try { localStorage.removeItem(NS + key); } catch {} },
  keys() {
    try { return Object.keys(localStorage).filter((k) => k.startsWith(NS)).map((k) => k.slice(NS.length)); }
    catch { return []; }
  },
  dump() {
    const out = {};
    for (const k of store.keys()) out[k] = store.get(k);
    return out;
  },
  load(obj) { for (const [k, v] of Object.entries(obj || {})) store.set(k, v); },
  wipe() { for (const k of store.keys()) store.del(k); },
};

/* ── toast ──────────────────────────────────────────────── */
let toastStack;
export function toast(msg, kind = "") {
  toastStack ||= $("#toast-stack");
  if (!toastStack) return;
  const el = h("div.toast" + (kind ? "." + kind : ""), { text: msg });
  toastStack.append(el);
  requestAnimationFrame(() => el.classList.add("show"));
  setTimeout(() => {
    el.classList.remove("show");
    setTimeout(() => el.remove(), 300);
  }, 2400);
}

/* ── clipboard / files ──────────────────────────────────── */
export async function copy(text, label = "copied to clipboard") {
  const s = String(text ?? "");
  if (!s) return toast("nothing to copy");
  try {
    await navigator.clipboard.writeText(s);
    toast(label, "ok");
  } catch {
    const ta = h("textarea", { style: { position: "fixed", opacity: "0" } }, s);
    document.body.append(ta);
    ta.select();
    try { document.execCommand("copy"); toast(label, "ok"); }
    catch { toast("clipboard blocked — copy manually", "bad"); }
    ta.remove();
  }
}
export async function readClipboard() {
  try { return await navigator.clipboard.readText(); }
  catch { toast("clipboard read blocked — use ⌘V / Ctrl+V", "bad"); return null; }
}
export function download(data, filename, mime = "text/plain") {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime + ";charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = h("a", { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast(`saved ${filename}`, "ok");
}
export function pickFile({ accept = "", multiple = false } = {}) {
  return new Promise((resolve) => {
    const input = h("input", { type: "file", accept, multiple, hidden: true });
    input.addEventListener("change", () => {
      resolve(multiple ? [...input.files] : input.files[0] || null);
      input.remove();
    });
    document.body.append(input);
    input.click();
  });
}
export const readAs = {
  text: (f) => f.text(),
  buffer: (f) => f.arrayBuffer(),
  dataURL: (f) => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(f);
  }),
};

/* ── ui kit ─────────────────────────────────────────────── */
export function card(title, body, actions) {
  return h("section.card",
    (title || actions) &&
      h("div.card-head",
        h("h3", { text: title || "" }),
        actions ? h("div.card-actions", actions) : null),
    h("div.card-body", body));
}
export function field(labelText, control, hintText) {
  return h("label.field",
    h("span.label", { text: labelText }),
    control,
    hintText ? h("span.hint", { text: hintText }) : null);
}
export function input(props = {}) { return h("input", { type: "text", ...props }); }
export function textarea(props = {}) { return h("textarea", { spellcheck: "false", ...props }); }
export function select(options, props = {}) {
  const sel = h("select", props);
  for (const o of options) {
    const [val, label] = Array.isArray(o) ? o : [o, o];
    sel.append(h("option", { value: val, text: label }));
  }
  if (props.value !== undefined) sel.value = props.value;
  return sel;
}
export function btn(label, onclick, cls = "") {
  return h("button.btn" + (cls ? "." + cls.split(" ").join(".") : ""), { type: "button", onclick, text: label });
}
export function stat(label, value, sub, accent = "cyan") {
  const v = h("div.stat-value", { text: value });
  const node = h("div.stat", { dataset: { accent } },
    h("div.stat-label", { text: label }), v, sub ? h("div.stat-sub", { text: sub }) : null);
  node.set = (next) => {
    const s = String(next);
    if (v.textContent === s) return;
    v.textContent = s;
    v.classList.remove("bump");
    void v.offsetWidth;
    v.classList.add("bump");
  };
  return node;
}
export function seg(options, onchange, initial) {
  const wrap = h("div.seg");
  let value = initial ?? (Array.isArray(options[0]) ? options[0][0] : options[0]);
  const buttons = options.map((o) => {
    const [val, label] = Array.isArray(o) ? o : [o, o];
    const b = h("button", { type: "button", text: label, dataset: { val } });
    b.addEventListener("click", () => { wrap.select(val); onchange?.(val); });
    return b;
  });
  wrap.append(...buttons);
  wrap.select = (val) => {
    value = val;
    buttons.forEach((b) => b.classList.toggle("on", b.dataset.val === String(val)));
  };
  Object.defineProperty(wrap, "value", { get: () => value });
  wrap.select(value);
  return wrap;
}
/** Sub-tab strip: sections = [{id, label, render()}] */
export function subtabs(sections, opts = {}) {
  const body = h("div.col");
  const show = (id) => {
    const sec = sections.find((s) => s.id === id) || sections[0];
    strip.select(sec.id);
    clear(body);
    body.append(sec.render());
    if (opts.remember) store.set(opts.remember, sec.id);
  };
  const strip = seg(sections.map((s) => [s.id, s.label]), show);
  const root = h("div.col", strip, body);
  root.show = show;
  Object.defineProperty(root, "value", { get: () => strip.value });
  show(opts.remember ? store.get(opts.remember) : sections[0].id);
  return root;
}
export function kv(label, value) {
  return h("div.kv", h("b", { text: label }), h("span", { text: value }));
}
export function tbl(headers, rows) {
  return h("div.tbl-wrap",
    h("div.tbl-scroll",
      h("table.tbl",
        h("thead", h("tr", headers.map((x) => h("th", { text: x })))),
        h("tbody", rows.map((r) => h("tr", r.map((c) => h("td", c instanceof Node ? c : { text: String(c) }))))))));
}
export function out(text = "", cls = "") {
  return h("div.out" + (cls ? "." + cls.split(" ").join(".") : ""), { text });
}

/* ── catalogue: groups are the home-page cards, their parts are tools shown as tabs ── */
export const groups = [];
/** every group except the home page itself */
export const toolGroups = () => groups.filter((g) => g.id !== "home");
let loadTool = null;
/** defs: see tools/index.js · load(id) → promise of the module exporting mount(root) */
export function defineGroups(defs, load) {
  groups.push(...defs);
  loadTool = load;
}
/** last tab the user had open in a group (falls back to its first tab) */
export const rememberedPart = (g) => g.parts.find((p) => p.id === store.get("part:" + g.id)) || g.parts[0];
/**
 * resolve any id to {group, part}:
 *   "text/diff" → group text, tab diff        "diff" → the group that holds tool diff, tab diff
 *   "data"       → group data, remembered tab   (a tool id wins over a group id of the same name)
 */
function resolve(id, partId) {
  if (id.includes("/")) [id, partId] = id.split("/");
  const group = groups.find((g) => g.id === id);
  if (group && partId) return { group, part: group.parts.find((p) => p.id === partId) || rememberedPart(group) };
  for (const g of groups) {
    const part = g.parts.find((p) => p.id === id);
    if (part) return { group: g, part };
  }
  return group ? { group, part: rememberedPart(group) } : null;
}

/* ── router ─────────────────────────────────────────────── */
let activeGroup = null;   // group object currently on screen
let activePart = null;    // tool object currently mounted inside it
let teardown = null;      // the mounted tool's cleanup
let mountTurn = 0;        // counts mounts, so a slow load never lands on a newer page
let partBody = null, partStrip = null, partDesc = null;

function unmountPart() {
  try { teardown?.(); } catch (err) { console.warn("teardown failed", err); }
  teardown = null;
  activePart = null;
}
async function mountPart(part) {
  unmountPart();
  activePart = part;
  const g = activeGroup, body = partBody, turn = ++mountTurn;
  if (partStrip) {
    store.set("part:" + g.id, part.id);
    $$(".part", partStrip).forEach((b) => b.classList.toggle("on", b.dataset.id === part.id));
  }
  if (partDesc) partDesc.textContent = part.desc;
  const hash = hashFor(g, part);
  if (location.hash !== hash) history.replaceState(null, "", hash);
  document.title = g.id === "home" ? "TRINKET LAB" : `${partStrip ? part.tab + " · " : ""}${g.name} // TRINKET LAB`;
  clear(body);
  try {
    const { mount } = await loadTool(part.id);
    if (turn !== mountTurn) return; // the user moved on while it loaded
    body.classList.remove("panel-anim"); void body.offsetWidth; body.classList.add("panel-anim");
    const result = mount(body);
    if (typeof result === "function") teardown = result;
  } catch (err) {
    if (turn !== mountTurn) return;
    console.error(err);
    body.append(out("This tool failed to start — reloading the page may help.\n" + (err?.stack || err), "err"));
  }
}
const hashFor = (g, part) => "#/" + g.id + (g.parts.length > 1 ? "/" + part.id : "");

/** navigate("image") · navigate("text", {part: "diff"}) · navigate("text/diff") */
export function navigate(id, opts = {}) {
  const r = resolve(id, opts.part) || resolve("home");
  const { group, part } = r;
  if (activeGroup?.id === group.id) {
    if (activePart?.id !== part.id) mountPart(part);
    return;
  }
  unmountPart();
  activeGroup = group;
  const hash = hashFor(group, part);
  if (location.hash !== hash) { if (opts.fromHash) history.replaceState(null, "", hash); else location.hash = hash; }

  const view = $("#view");
  clear(view);
  partDesc = group.id === "home" ? null : h("p");
  const head = partDesc && h("div.tool-head",
    h("div.tool-title",
      h("span.t-icon", { text: group.icon }),
      h("div", h("h2", { text: group.name }), partDesc)),
    h("div.card-actions",
      btn("⌂ all tools", () => navigate("home"), "ghost sm")));
  partStrip = group.parts.length > 1
    ? h("nav.parts", { "aria-label": group.name + " tabs" },
        group.parts.map((p) => h("button.part", {
          type: "button", dataset: { id: p.id }, "data-tip": p.desc,
          onclick: () => navigate(group.id, { part: p.id }),
        }, h("span.p-icon", { text: p.icon }), h("span", { text: p.tab }))))
    : null;
  partBody = h("div.panel-anim");
  view.append(...[head, partStrip, partBody].filter(Boolean));
  window.scrollTo({ top: 0, behavior: "instant" in document.body.style ? "instant" : "auto" });

  mountPart(part);
}
/** id of the tool currently mounted, e.g. "diff" */
export const current = () => activePart?.id ?? null;

/* ── handing a file to a tool ───────────────────────────── */
let handedOff = null;
/** open a tool with a file; the tool receives it through onFile() */
export function sendFile(toolId, file) {
  handedOff = { toolId, file };
  if (current() === toolId) document.dispatchEvent(new CustomEvent("trinket:file", { detail: file }));
  else navigate(toolId);
}
/** receive files sent to this tool, now and while it is open; returns the cleanup */
export function onFile(toolId, fn) {
  const listen = (e) => fn(e.detail);
  document.addEventListener("trinket:file", listen);
  if (handedOff?.toolId === toolId) {
    const { file } = handedOff;
    handedOff = null;
    fn(file);
  }
  return () => document.removeEventListener("trinket:file", listen);
}

export function startRouter() {
  const fromHash = () => {
    const id = location.hash.replace(/^#\/?/, "") || "home";
    navigate(id, { fromHash: true });
  };
  window.addEventListener("hashchange", fromHash);
  fromHash();
}

/* ── modal ──────────────────────────────────────────────── */
/** open a dialog; returns the function that closes it */
export function modal(title, body) {
  const host = $("#modal-host");
  clear(host);
  const overlay = h("div.overlay", { onclick(e) { if (e.target === overlay) closeModal(); } },
    h("div.modal-box",
      h("div.modal-head",
        h("h3", { text: title }),
        h("button.icon-btn", { text: "✕", title: "Close", onclick: closeModal })),
      h("div.modal-body", body)));
  host.append(overlay);
  host.hidden = false;
  return closeModal;
}
/** close the open dialog; false when there was none */
export function closeModal() {
  const host = $("#modal-host");
  if (host.hidden) return false;
  host.hidden = true;
  clear(host);
  return true;
}

/* ── tooltips: one floating box for every [data-tip] (tabs, header buttons) ── */
export function startTooltips() {
  const tip = h("div.tip", { role: "tooltip", hidden: true });
  document.body.append(tip);
  let target = null;
  const hide = () => { target = null; tip.hidden = true; };
  const place = (el) => {
    const r = el.getBoundingClientRect(), w = tip.offsetWidth, hgt = tip.offsetHeight, pad = 8;
    const vw = innerWidth, vh = innerHeight;
    const left = r.left + r.width / 2 - w / 2;
    let top = r.bottom + 8;
    if (top + hgt > vh - pad) top = r.top - hgt - 8;
    tip.style.left = clamp(left, pad, vw - w - pad) + "px";
    tip.style.top = clamp(top, pad, vh - hgt - pad) + "px";
  };
  const show = (el) => {
    const text = el.dataset.tip;
    if (!text) return hide();
    target = el;
    tip.textContent = text;
    tip.hidden = false;
    place(el);
  };
  const onEnter = (e) => {
    const el = e.target.closest?.("[data-tip]");
    if (el && el !== target) show(el);
    else if (!el && target) hide();
  };
  document.addEventListener("mouseover", onEnter);
  document.addEventListener("focusin", (e) => { if (e.target.matches?.(":focus-visible")) onEnter(e); });
  document.addEventListener("mouseout", (e) => { if (target && !e.relatedTarget) hide(); });
  document.addEventListener("focusout", hide);
  ["mousedown", "keydown", "scroll", "wheel"].forEach((ev) => document.addEventListener(ev, hide, { passive: true, capture: true }));
  window.addEventListener("resize", hide);
  window.addEventListener("hashchange", hide);
}

/* ── lazy external library loader (cached by the service worker) ── */
const scriptCache = new Map();
export function loadScript(url, globalName) {
  if (globalName && window[globalName]) return Promise.resolve(window[globalName]);
  if (scriptCache.has(url)) return scriptCache.get(url);
  const p = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = url;
    s.async = true;
    s.onload = () => resolve(globalName ? window[globalName] : true);
    s.onerror = () => { scriptCache.delete(url); reject(new Error("could not load " + url + (navigator.onLine ? "" : " — you are offline"))); };
    document.head.append(s);
  });
  scriptCache.set(url, p);
  return p;
}

/** Drop zone element that accepts files (multiple) and calls onFiles(files). */
export function dropzone(label, onFiles, { accept = "", multiple = true } = {}) {
  const dz = h("div.dropzone", { tabindex: 0 },
    h("div.dz-icon", { text: "⇩" }), h("p.dz-title", { text: label }),
    h("p.dz-sub", "drop files here · or ", h("span.link", { text: "browse" })));
  dz.addEventListener("click", async () => { const f = await pickFile({ accept, multiple }); const list = multiple ? f : f ? [f] : []; if (list.length) onFiles(list); });
  dz.addEventListener("keydown", (e) => { if (e.key === "Enter") dz.click(); });
  dz.addEventListener("dragover", (e) => { e.preventDefault(); e.stopPropagation(); dz.classList.add("hot"); });
  dz.addEventListener("dragleave", () => dz.classList.remove("hot"));
  dz.addEventListener("drop", (e) => { e.preventDefault(); e.stopPropagation(); dz.classList.remove("hot"); const files = [...(e.dataTransfer?.files || [])]; if (files.length) onFiles(multiple ? files : files.slice(0, 1)); });
  return dz;
}
