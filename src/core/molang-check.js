/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */
const TOKEN = /\s*(?:(\d+\.?\d*(?:e[+-]?\d+)?f?|\.\d+f?)(?![\w.])|('[^']*')|([a-z_][\w.]*)|(\?\?|&&|\|\||[<>=!]=|->|[-+*/<>!?:;,=(){}[\]]))/iy;
const LEVELS = [['??'], ['||'], ['&&'], ['==', '!='], ['<', '>', '<=', '>='], ['+', '-'], ['*', '/']];

export function molangError(src) {
  const text = String(src), list = [];
  TOKEN.lastIndex = 0;
  for (let at = 0; at < text.length && text.slice(at).trim();) {
    const m = TOKEN.exec(text);
    if (!m) return near(text, at + /^\s*/.exec(text.slice(at))[0].length);
    list.push({ k: m[1] ? 'n' : m[2] ? 's' : m[3] ? 'i' : 'o', v: m[1] || m[2] || m[3] || m[4], at: TOKEN.lastIndex - (m[1] || m[2] || m[3] || m[4]).length });
    at = TOKEN.lastIndex;
  }
  let i = 0;
  const is = (...o) => list[i]?.k === 'o' && o.includes(list[i].v), fail = () => { throw list[i]?.at ?? text.length; };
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
  try { block(); if (i < list.length) fail(); } catch (e) { if (typeof e !== 'number') throw e; return near(text, e); }
  return null;
}
const near = (text, at) => text.slice(Math.max(0, at - 24), at + 24).trim();
