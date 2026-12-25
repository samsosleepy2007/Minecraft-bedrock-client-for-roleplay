/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */
const TOKEN = /\s*(?:(\d+\.?\d*(?:e[+-]?\d+)?f?|\.\d+f?)(?![\w.])|('[^']*')|([a-z_][\w.]*)|(\?\?|&&|\|\||[<>=!]=|->|[-+*/<>!?:;,=(){}[\]]))/iy;
const LEVELS = [['??'], ['||'], ['&&'], ['==', '!='], ['<', '>', '<=', '>='], ['+', '-'], ['*', '/']];

export function molangError(src) {
  const text = String(src), list = [];
  TOKEN.lastIndex = 0;
  for (let at = 0; at < text.length && text.slice(at).trim();) {
    const m = TOKEN.exec(text);
    if (!m) { const p = at + /^\s*/.exec(text.slice(at))[0].length; return problem(text, p, /[\d.]/.test(text[p]) ? 'f_number' : text[p] === "'" ? 'f_quote' : 'f_char'); }
    list.push({ k: m[1] ? 'n' : m[2] ? 's' : m[3] ? 'i' : 'o', v: m[1] || m[2] || m[3] || m[4], at: TOKEN.lastIndex - (m[1] || m[2] || m[3] || m[4]).length });
    at = TOKEN.lastIndex;
  }
  let i = 0;
  const is = (...o) => list[i]?.k === 'o' && o.includes(list[i].v), fail = () => {
    const t = list[i], b = list[i - 1], open = !b || (b.k === 'o' && !/^[)}\]]$/.test(b.v));
    throw { stop: t?.at ?? text.length, why: !t ? 'f_end' : t.v === '+' && open ? 'f_plus' : t.k !== 'o' && !open ? 'f_join' : /^[)}\]]$/.test(t.v) ? 'f_close' : 'f_token' };
  };
  const eat = (o) => { if (!is(o)) fail(); i++; };
  const block = () => { while (i < list.length && !is('}')) { if (is(';')) { i++; continue; } stmt(); if (is(';')) i++; else if (i < list.length && !is('}')) fail(); } };
  const stmt = () => {
    const w = list[i]?.k === 'i' && list[i].v.toLowerCase();
    if (w === 'return') { i++; if (i < list.length && !is(';', '}')) expr(); return; }
    if (w === 'break' || w === 'continue') { i++; return; }
    expr();
    if (is('=')) { i++; expr(); }
  };
  const expr = () => { level(0); if (is('?')) { i++; expr(); if (is(':')) { i++; expr(); } } };
  const level = (n) => { if (n === LEVELS.length) return unary(); level(n + 1); while (is(...LEVELS[n])) { i++; level(n + 1); } };
  const unary = () => {
    if (is('-', '!')) { i++; return unary(); }
    if (is('(')) { i++; expr(); eat(')'); } else if (is('{')) { i++; block(); eat('}'); } else {
      const t = list[i];
      if (!t || t.k === 'o') fail();
      i++;
      if (t.k === 'i' && is('(')) { i++; while (!is(')')) { expr(); if (is(',')) i++; else if (!is(')')) fail(); } i++; }
      if (t.k === 'i' && /^(break|continue)$/i.test(t.v)) return;
    }
    while (is('[')) { i++; expr(); eat(']'); }
    if (is('->')) { i++; unary(); }
  };
  try { block(); if (i < list.length) fail(); } catch (e) { if (e?.stop === undefined) throw e; return problem(text, e.stop, e.why); }
  return null;
}
const problem = (text, at, why) => ({ at, why, near: text.slice(Math.max(0, at - 24), at + 24).trim() });
