import { h, toolGroups, navigate, rememberedPart, store } from "../core.js";

export function mount(root) {
  const row = (p, open) => h("button.hc-row", { type: "button", onclick(e) { e.stopPropagation(); open(); } },
    h("span.hc-tab", { text: p.tab }), h("span.hc-desc", { text: p.blurb }));
  const card = (g) => {
    const open = (part) => navigate(g.id, { part: part.id });
    return h("section.home-card", { onclick: () => open(rememberedPart(g)) },
      h("button.hc-head", { type: "button" }, h("span.hc-icon", { text: g.icon }), g.name),
      g.sections
        ? g.sections.map((s) => row(s, () => { store.set(g.remember, s.id); open(g.parts[0]); }))
        : g.parts.map((p) => row(p, () => open(p))));
  };
  root.append(h("div.home-grid", toolGroups().map(card)));
}
