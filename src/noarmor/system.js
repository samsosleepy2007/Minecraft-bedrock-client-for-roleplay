/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */
import { parseBedrockJson, toJson } from '../core/json.js';
import { uuid } from '../core/builder.js';
import { bridgeScript, expandCommand, linkedItems } from './bridge.js';

const dec = new TextDecoder();
const SERVER_MODULE = 'b26a4d4c-afdf-4690-88f8-931846312678';
const UI_MODULE = '2bd50a27-ab5f-4f40-a596-3641627c635e';
const DROP = /(^|\/)(sleepy_project\.json|sleepyarmor_outfits\.json|signatures\.json|contents\.json|manifest\.json)$/i;
const isPlayerFile = (p, b) => { if (!/^entity\/.*\.json$/i.test(p)) return false; try { return parseBedrockJson(dec.decode(b))['minecraft:client_entity']?.description?.identifier === 'minecraft:player'; } catch { return false; } };

const listIn = (src) => {
  const at = /\bconst\s+ITEMS\s*=\s*\[/.exec(src);
  if (!at) return null;
  const from = at.index + at[0].length - 1;
  for (let i = from, deep = 0, text = false; i < src.length; i++) {
    const c = src[i];
    if (text) { if (c === '\\') i++; else if (c === '"') text = false; }
    else if (c === '"') text = true;
    else if (c === '[' || c === '{') deep++;
    else if ((c === ']' || c === '}') && !--deep) { try { return JSON.parse(src.slice(from, i + 1).replace(/\\(\\|x([0-9a-f]{2}))/gi, (m, _, h) => (h ? '\\u00' + h : m))); } catch { return null; } }
  }
  return null;
};
const strings = (o) => (typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : []);

function readDressing(packs) {
  const people = {}, code = packs.filter((k) => k.kind === 'BP').flatMap((k) => k.files.filter(([p]) => /^scripts\/.*\.js$/i.test(p)).map(([, b]) => dec.decode(b).replace(/\/\*[\s\S]*?\*\//g, '')));
  let plain = code.length === 1;
  for (const src of code) {
    const items = listIn(src);
    if (!Array.isArray(items) || !items.length) { plain = false; continue; }
    for (const it of items) if (it?.lock === true && Array.isArray(it.allowed)) for (const id of strings([it.id, it.slots, it.ng, it.tw])) people[id] = it.allowed.map((x) => String(x).toLowerCase().trim());
    const events = [...src.matchAll(/\b(?:afterEvents|beforeEvents)\s*\.\s*(\w+)/g)].map((m) => m[1]);
    if (!/\bMENU_ITEM\b/.test(src) || /\bWEAPONS\b|\bplayAnimation\b/.test(src) || events.some((x) => x !== 'itemUse' && x !== 'playerSpawn')
      || !items.every((it) => it?.slots && Array.isArray(it.effects) && !it.effects.length && !strings([it.ng, it.tw]).length)) plain = false;
  }
  return { people, plain };
}

const attachableOf = (b) => { try { return parseBedrockJson(dec.decode(b))['minecraft:attachable']?.description?.identifier; } catch { return undefined; } };

export function readSystem(files, lang = {}) {
  const packs = [];
  for (const [p, bytes] of files) {
    if (!/(^|\/)manifest\.json$/i.test(p)) continue;
    let text = dec.decode(bytes), json;
    try { json = parseBedrockJson(text); } catch { continue; }
    const types = (json.modules || []).map((m) => m?.type), kind = types.some((t) => ['data', 'script', 'javascript'].includes(t)) ? 'BP' : types.includes('resources') ? 'RP' : null;
    if (kind && json.header?.uuid) packs.push({ root: p.slice(0, -'manifest.json'.length), kind, json, note: /^\uFEFF?\s*(\/\*[\s\S]*?\*\/)/.exec(text)?.[1] || '' });
  }
  for (const k of packs) {
    k.files = [...files].filter(([p]) => p.startsWith(k.root) && !packs.some((o) => o !== k && o.root.length > k.root.length && p.startsWith(o.root))).map(([p, b]) => [p.slice(k.root.length), b]);
    k.name = lang[k.json.header.name] || String(k.json.header.name || '');
  }
  const paths = packs.filter((k) => k.kind === 'BP').flatMap((k) => k.files.map(([p]) => p));
  const has = [['script', /^scripts\/.*\.js$/i], ['functions', /^functions\/.*\.mcfunction$/i], ['world', /^(entities|blocks|animation_controllers|dialogue)\/.*\.json$/i]].filter(([, re]) => paths.some((p) => re.test(p))).map(([k]) => k);
  if (!has.length) return null;
  const molang = packs.some((k) => k.kind === 'BP' && k.files.some(([p, b]) => /^(entities|animations|animation_controllers|items)\/.*\.json$/i.test(p) && /(is_item_name_any|equipped_item_(any|all)_tags?|is_item_equipped)\s*\(\s*'slot\.armor/.test(dec.decode(b))));
  const menu = packs.some((k) => k.kind === 'BP' && (k.json.dependencies || []).some((d) => d?.module_name === '@minecraft/server-ui' || String(d?.uuid).toLowerCase() === UI_MODULE)
    && k.files.some(([p, b]) => /^scripts\/.*\.js$/i.test(p) && /\bsetEquipment\b|replaceitem/.test(dec.decode(b))));
  const { people, plain } = readDressing(packs);
  return { packs, has, molang, menu, people, only: menu && plain && has.join() === 'script' };
}

const rewriteCommands = (node, items, ns) => {
  let changed = false;
  const walk = (o, key) => {
    if (Array.isArray(o)) return o.flatMap((x) => { if (typeof x !== 'string') return [walk(x)]; const l = /hasitem|replaceitem/.test(x) ? expandCommand(x, items, ns) : [x]; if (l.length > 1 || l[0] !== x) changed = true; return l; });
    if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, walk(v, k)]));
    if (typeof o !== 'string' || key !== 'command' || !/hasitem|replaceitem/.test(o)) return o;
    const l = expandCommand(o, items, ns);
    if (l.length === 1 && l[0] === o) return o;
    changed = true;
    return l.length > 1 ? l : l[0];
  };
  const out = walk(node);
  return changed ? out : null;
};

export function carrySystem(system, suits, { token, n, ids, version, label, held = [], log = () => {} }) {
  const out = [], items = linkedItems(suits, token), fresh = (id) => (ids[String(id).toLowerCase()] ||= uuid());
  const known = new Set(system.packs.map((k) => String(k.json.header.uuid).toLowerCase())), names = [];
  const count = { BP: 0, RP: 0 };
  for (const k of system.packs) {
    const c = ++count[k.kind], dir = `${token}_${n}${c > 1 ? '_' + c : ''}_${k.kind}/`, m = structuredClone(k.json);
    const v = (old) => (typeof old === 'string' ? version.join('.') : version);
    m.header = { ...m.header, name: `${label} ${k.name}`.trim(), uuid: fresh(m.header.uuid), version: v(m.header.version) };
    names.push(m.header.name + ' ' + k.kind);
    for (const x of m.modules) { if (x.uuid) x.uuid = fresh(x.uuid + '#' + m.header.uuid); x.version = v(x.version); }
    for (const d of m.dependencies || []) if (d.uuid && known.has(String(d.uuid).toLowerCase())) { d.uuid = fresh(d.uuid); d.version = v(d.version); }
    const script = m.modules.find((x) => (x.type === 'script' || x.type === 'javascript') && x.entry);
    const server = (m.dependencies || []).some((d) => d.module_name === '@minecraft/server' || String(d.uuid).toLowerCase() === SERVER_MODULE);
    const linked = k.kind === 'BP' && script && server && suits.length;
    if (linked) {
      const entry = script.entry.replace(/\\/g, '/').replace(/^\.?\//, '').replace(/^scripts\//, '');
      let start = 'slp_start', bridge = 'slp_bridge';
      while (k.files.some(([p]) => [`scripts/${start}.js`, `scripts/${bridge}.js`].includes(p))) { start += '_'; bridge += '_'; }
      script.entry = `scripts/${start}.js`;
      out.push([`${dir}scripts/${start}.js`, `import "./${bridge}.js";\nimport "./${entry}";\n`], [`${dir}scripts/${bridge}.js`, bridgeScript(suits, token)]);
    }
    out.push([dir + 'manifest.json', (k.note ? k.note + '\n' : '') + toJson(m)]);
    for (const [p, b] of k.files) {
      if (DROP.test(p) || (k.kind === 'RP' && isPlayerFile(p, b))) continue;
      if (k.kind === 'RP' && held.length && /^attachables\/.*\.json$/i.test(p)) { const id = attachableOf(b); if (held.includes(id)) { log('i', 'b_hand', id); continue; } }
      let d = b;
      if (k.kind === 'BP' && suits.length && /^functions\/.*\.mcfunction$/i.test(p)) {
        const text = dec.decode(b);
        if (/hasitem|replaceitem/i.test(text)) d = text.split('\n').flatMap((line) => (/^\s*#/.test(line) ? [line] : expandCommand(line.replace(/\r$/, ''), items, token))).join('\n');
      } else if (k.kind === 'BP' && suits.length && /^(entities|animations|animation_controllers|items|blocks|dialogue)\/.*\.json$/i.test(p)) {
        const text = dec.decode(b);
        const worn = held.length && /^items\//i.test(p);
        if (worn || /hasitem|replaceitem|\\u/i.test(text)) {
          let j = null;
          try {
            const src = parseBedrockJson(text), it = src['minecraft:item'], off = worn && held.includes(it?.description?.identifier) && it.components?.['minecraft:wearable'];
            if (off) { delete it.components['minecraft:wearable']; log('i', 'b_slot', it.description.identifier); }
            j = rewriteCommands(src, items, token) || (off ? src : null);
          } catch { }
          if (j) d = (/^\uFEFF?\s*(\/\*[\s\S]*?\*\/)/.exec(text)?.[1] || '') + '\n' + toJson(j);
        }
      }
      out.push([dir + p, d]);
    }
  }
  return { files: out, names };
}
