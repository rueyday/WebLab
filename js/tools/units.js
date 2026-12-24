import { h, store, input, btn, card, copy, field, select, out, tbl, num, debounce, subtabs } from "../core.js";
import { CATEGORIES, convert, unitList } from "../lib/units.js";

export function mount(root) {
  const cat = select(Object.entries(CATEGORIES).map(([k, v]) => [k, v.label]), { value: store.get("units.cat", "length"), style: { width: "auto" } });
  const from = select([], { style: { width: "auto" } }), to = select([], { style: { width: "auto" } });
  const val = input({ type: "number", value: store.get("units.val", 1), step: "any", class: "mono" });
  const result = h("div.out.big");
  const table = h("div");
  const fmt = (n) => (Math.abs(n) >= 1e15 || (Math.abs(n) < 1e-6 && n !== 0) ? n.toExponential(6) : num(+n.toPrecision(10)));

  const fillUnits = () => {
    const list = unitList(cat.value);
    [from, to].forEach((s) => { s.replaceChildren(...list.map(([id, label]) => h("option", { value: id, text: label }))); });
    const saved = store.get("units." + cat.value, null);
    from.value = saved?.[0] || list[0][0];
    to.value = saved?.[1] || list[Math.min(1, list.length - 1)][0];
  };
  const run = () => {
    store.set("units.cat", cat.value); store.set("units.val", +val.value); store.set("units." + cat.value, [from.value, to.value]);
    const v = parseFloat(val.value);
    if (!Number.isFinite(v)) { result.textContent = "—"; return; }
    try {
      const r = convert(cat.value, from.value, to.value, v);
      result.textContent = `${fmt(v)} ${from.value} = ${fmt(r)} ${to.value}`;
      const rows = unitList(cat.value).map(([id, label]) => [label, fmt(convert(cat.value, from.value, id, v))]).filter(([, x]) => x !== "NaN");
      table.replaceChildren(tbl(["unit", "value"], rows));
    } catch (e) { result.textContent = e.message; }
  };
  cat.addEventListener("change", () => { fillUnits(); run(); });
  [from, to].forEach((s) => s.addEventListener("change", run));
  val.addEventListener("input", debounce(run, 60));
  fillUnits(); run();

  /* currency (frankfurter.app — ECB reference rates, no key) */
  const cAmt = input({ type: "number", value: store.get("units.camt", 100), step: "any", class: "mono" });
  const cFrom = select([], { style: { width: "auto" } }), cTo = select([], { style: { width: "auto" } });
  const cOut = h("div.out.big"); const cTable = h("div"); const cStatus = h("span.chip", { text: "rates load on first use" });
  let rates = store.get("units.rates", null);
  const CURS = "USD EUR GBP JPY CAD AUD CHF CNY INR KRW MXN BRL SEK NOK DKK PLN CZK HUF TRY ZAR SGD HKD NZD THB IDR MYR PHP ILS RON BGN ISK".split(" ");
  const fillCur = () => { [cFrom, cTo].forEach((sel) => sel.replaceChildren(...CURS.map((c) => h("option", { value: c, text: c })))); cFrom.value = store.get("units.cfrom", "USD"); cTo.value = store.get("units.cto", "EUR"); };
  const fetchRates = async () => { cStatus.textContent = "fetching ECB rates…"; try { const j = await (await fetch("https://api.frankfurter.app/latest?from=USD")).json(); rates = { base: "USD", date: j.date, rates: { USD: 1, ...j.rates } }; store.set("units.rates", rates); cStatus.textContent = `ECB rates for ${j.date}`; runCur(); } catch { cStatus.textContent = rates ? `offline — using rates from ${rates.date}` : "could not fetch rates (offline?)"; } };
  const runCur = () => { store.set("units.camt", +cAmt.value); store.set("units.cfrom", cFrom.value); store.set("units.cto", cTo.value); if (!rates) return; const r = (c) => rates.rates[c]; if (!r(cFrom.value) || !r(cTo.value)) return (cOut.textContent = "currency not in ECB set"); const v = (+cAmt.value / r(cFrom.value)) * r(cTo.value); cOut.textContent = `${num(+cAmt.value)} ${cFrom.value} = ${num(+v.toFixed(2))} ${cTo.value}`; cTable.replaceChildren(tbl(["currency", "value", "rate"], CURS.filter((c) => r(c)).map((c) => [c, num(+((+cAmt.value / r(cFrom.value)) * r(c)).toFixed(2)), (r(c) / r(cFrom.value)).toFixed(4)]))); };
  [cAmt, cFrom, cTo].forEach((e) => e.addEventListener("input", runCur));
  fillCur();
  const currencyTab = () => { if (!rates) fetchRates(); else { cStatus.textContent = `ECB rates for ${rates.date} (cached)`; runCur(); } return h("div.split", card("Currency", h("div.col", h("div.row", field("amount", cAmt), field("from", cFrom), btn("⇄", () => { [cFrom.value, cTo.value] = [cTo.value, cFrom.value]; runCur(); }, "ghost sm"), field("to", cTo), btn("refresh", fetchRates, "ghost sm")), cOut, cStatus, h("p.hint", { text: "Daily European Central Bank reference rates via frankfurter.app — fine for estimates, not for trading." })), [btn("Copy", () => copy(cOut.textContent), "ghost sm")]), card("All currencies", cTable)); };

  const unitsTab = h("div.split",
    card("Convert", h("div.col",
      h("div.row", field("category", cat)),
      h("div.row", field("value", val), field("from", from), btn("⇄", () => { [from.value, to.value] = [to.value, from.value]; run(); }, "ghost sm"), field("to", to)),
      result), [btn("Copy result", () => copy(result.textContent), "ghost sm")]),
    card("All units", table));
  root.append(subtabs([{ id: "units", label: "Units", render: () => unitsTab }, { id: "currency", label: "Currency", render: currencyTab }], { remember: "units.tab" }));
}
