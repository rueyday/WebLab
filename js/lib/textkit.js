/* Text analysis + transformation helpers. */
"use strict";

export const words = (t) => (t.trim() ? t.trim().split(/\s+/) : []);
export const sentences = (t) => t.split(/[.!?]+(?:\s|$)/).filter((s) => s.trim());
export const paragraphs = (t) => t.split(/\n\s*\n/).filter((p) => p.trim());

export function syllables(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const stripped = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  const groups = stripped.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

export function readability(text) {
  const w = words(text), s = sentences(text);
  const W = w.length || 1, S = s.length || 1;
  const syl = w.reduce((n, x) => n + syllables(x), 0);
  const complex = w.filter((x) => syllables(x) >= 3).length;
  const chars = text.replace(/\s/g, "").length;
  const flesch = 206.835 - 1.015 * (W / S) - 84.6 * (syl / W);
  const fk = 0.39 * (W / S) + 11.8 * (syl / W) - 15.59;
  const fog = 0.4 * (W / S + 100 * (complex / W));
  const ari = 4.71 * (chars / W) + 0.5 * (W / S) - 21.43;
  const cli = 0.0588 * ((chars / W) * 100) - 0.296 * ((S / W) * 100) - 15.8;
  const smog = S >= 3 ? 1.043 * Math.sqrt(complex * (30 / S)) + 3.1291 : NaN;
  return {
    syllables: syl, complexWords: complex,
    flesch: +flesch.toFixed(1), fleschKincaid: +fk.toFixed(1), fog: +fog.toFixed(1),
    ari: +ari.toFixed(1), coleman: +cli.toFixed(1), smog: Number.isFinite(smog) ? +smog.toFixed(1) : null,
    avgWordLen: +(chars / W).toFixed(2), avgSentenceLen: +(W / S).toFixed(2),
  };
}
export const fleschLabel = (f) =>
  f >= 90 ? "very easy (5th grade)" : f >= 80 ? "easy (6th)" : f >= 70 ? "fairly easy (7th)" : f >= 60 ? "plain (8-9th)"
  : f >= 50 ? "fairly hard (10-12th)" : f >= 30 ? "hard (college)" : "very hard (graduate)";

export function frequency(text, { minLen = 1, stop = false } = {}) {
  const STOP = new Set("the a an and or but of to in on at for with by from as is are was were be been it its this that these those i you he she we they them his her their our your not no so if then than too very can will just do does did has have had".split(" "));
  const map = new Map();
  for (const raw of text.toLowerCase().match(/[\p{L}\p{N}'’-]+/gu) || []) {
    const w = raw.replace(/^['’-]+|['’-]+$/g, "");
    if (w.length < minLen || (stop && STOP.has(w))) continue;
    map.set(w, (map.get(w) || 0) + 1);
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
export function charFrequency(text) {
  const map = new Map();
  for (const c of text) map.set(c, (map.get(c) || 0) + 1);
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}
