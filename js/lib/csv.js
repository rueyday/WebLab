/* CSV parsing / writing, and flattening nested JSON into one row. */
export function parseCSV(text, delim = ",") {
  const rows = [];
  let row = [], cell = "", q = false;
  const s = String(text).replace(/\r\n?/g, "\n");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.length > 1 || r[0] !== "");
}
export function toCSV(rows, delim = ",") {
  const q = (v) => { const s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v); return /[",\n\r]/.test(s) || s.includes(delim) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return rows.map((r) => r.map(q).join(delim)).join("\n");
}
/** {a: {b: 1}} → {"a.b": 1} */
export const flatten = (v, prefix = "", res = {}) => {
  if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) flatten(x, prefix ? `${prefix}${Array.isArray(v) ? `[${k}]` : "." + k}` : Array.isArray(v) ? `[${k}]` : k, res);
    if (!Object.keys(v).length) res[prefix] = Array.isArray(v) ? [] : {};
  } else res[prefix] = v;
  return res;
};
