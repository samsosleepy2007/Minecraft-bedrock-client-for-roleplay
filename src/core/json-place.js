/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */
const brief = (s) => (s.length > 48 ? s.slice(0, 20) + '…' + s.slice(-10) : s);

function walk(text, root) {
  let i = 0;
  const n = text.length, fail = (why, at = i) => { throw { at, why }; };
  const skip = () => {
    for (;;) {
      while (i < n && /\s/.test(text[i])) i++;
      if (text[i] !== '/') return;
      if (text[i + 1] === '/') while (i < n && text[i] !== '\n') i++;
      else if (text[i + 1] === '*') { const e = text.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; } else return;
    }
  };
  const string = () => {
    const from = i++;
    while (text[i] !== '"') {
      if (i >= n || text[i] < ' ') fail('json_string', from);
      if (text[i] === '\\') { if (!/^\\(["\\/bfnrt]|u[\da-f]{4})/i.test(text.slice(i, i + 6))) fail('json_escape'); i++; }
      i++;
    }
    return text.slice(from, ++i);
  };
  const list = (end, one) => {
    i++;
    for (let k = 0; ; k++) {
      skip();
      if (text[i] === end) { i++; return; }
      one(k);
      skip();
      if (text[i] === ',') { i++; continue; }
      if (text[i] !== end) fail(i >= n ? 'json_end' : /["{[\w-]/.test(text[i]) ? 'json_comma' : 'json_value');
    }
  };
  const value = (node) => {
    skip();
    if (i >= n) fail('json_end');
    if (node) node.at = i;
    const c = text[i];
    if (c === '"') string();
    else if (c === '{') list('}', () => {
      if (i >= n) fail('json_end');
      if (text[i] !== '"') fail('json_key');
      const k = JSON.parse(string());
      skip();
      if (text[i] !== ':') fail(i >= n ? 'json_end' : 'json_colon');
      i++;
      value(node?.kids.get(k));
    });
    else if (c === '[') list(']', (k) => value(node?.kids.get(String(k))));
    else { const m = /^(?:-?(?:0|[1-9]\d*)(?:\.\d+)?(?:e[+-]?\d+)?|true|false|null)(?![\w.])/i.exec(text.slice(i, i + 40)); if (!m) fail('json_value'); i += m[0].length; }
  };
  skip();
  if (i >= n) fail('json_empty');
  value(root);
  skip();
  if (i < n) fail('json_extra');
}

const lineOf = (text, at) => { const before = text.slice(0, at).split('\n'); return { line: before.length, col: before.pop().length + 1 }; };
const around = (text, at) => text.slice(Math.max(0, at - 60), at + 60).replace(/\s+/g, ' ').trim();

export function jsonProblem(file, text, error) {
  const raw = String(error?.message || error || '').slice(0, 200);
  try { walk(text); } catch (e) { if (e?.why) return { file, ...lineOf(text, e.at), text: around(text, e.at), why: e.why, raw }; }
  return { file, why: 'json_value', raw };
}

export function placesIn(file, text, wanted) {
  const node = () => ({ at: null, kids: new Map() }), root = node();
  const ends = wanted.map(({ path }) => path.reduce((o, k) => { k = String(k); if (!o.kids.has(k)) o.kids.set(k, node()); return o.kids.get(k); }, root));
  try { walk(text, root); } catch (e) { if (!e?.why) throw e; }
  return wanted.map(({ path, text: found, off = 0 }, i) => {
    const at = ends[i].at, inside = off && at != null && typeof found === 'string' && text.startsWith(found, at + 1) ? off + 1 : 0;
    return { file, ...(at == null ? {} : lineOf(text, at + inside)), path: path.map((k) => brief(String(k))).join(' › '), ...(found == null ? {} : { text: String(found).slice(0, 400) }) };
  });
}
export const placeIn = (file, text, path, found) => placesIn(file, text, [{ path, text: found }])[0];
export function pathTo(o, test, path = []) {
  if (test(o, path)) return path;
  if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { const r = pathTo(v, test, [...path, k]); if (r) return r; }
  return null;
}
