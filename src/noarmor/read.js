/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */
import { flatten } from '../core/scanner.js';
import { parseBedrockJson } from '../core/json.js';
import { decodeImage, canDecode } from '../core/texture.js';
import { indexGeometries, resolveGeometry, coveredLimbs, kindOf } from './model.js';
import { stringsOf } from './scope.js';
import { readSystem } from './system.js';
import { sizeOf } from '../core/size.js';
import { molangError } from '../core/molang-check.js';

const dec = new TextDecoder();
const SLOT = { 'slot.armor.head': 'head', 'slot.armor.chest': 'chest', 'slot.armor.legs': 'legs', 'slot.armor.feet': 'feet' };
export const SLOTS = ['head', 'chest', 'legs', 'feet'];
const SLOT_WORD = /[\s_]*[([]?\s*(หัว|ตัว|ขา|กางเกง|เท้า|รองเท้า|head|chest|legs|feet|helmet|chestplate|leggings|boots)\s*[)\]]?\s*$/i;
export const OWN_MARK = 'sleepyarmor_outfits.json';

const hash = (s) => {
  let a = 2166136261, b = 5381;
  for (let i = 0; i < s.length; i++) { const c = typeof s === 'string' ? s.charCodeAt(i) : s[i]; a = Math.imul(a ^ c, 16777619) >>> 0; b = (Math.imul(b, 33) + c) >>> 0; }
  return a.toString(36) + b.toString(36);
};

const encrypted = (files) => [...files].some(([p, b]) => /(^|\/)contents\.json$/i.test(p) && b.length > 8 && b[4] === 0xfc && b[5] === 0xb9 && b[6] === 0xcf && b[7] === 0x9b);
const PROJECT = /(^|\/)sleepy_project\.json$/i;

function licenseOf(files) {
  const list = [], add = (file, text) => { if (text.trim() && !list.some((x) => x.text === text)) list.push({ file, text }); };
  let header = '';
  for (const [p, b] of files) {
    const base = p.split('/').pop();
    if (/licen[cs]e|copyright/i.test(base) && !/\.(png|tga|jpe?g|js|json|lang)$/i.test(base) && b.length < 200000 && !b.includes(0)) add(base, dec.decode(b));
    else if (!header && /\.(json|js)$/i.test(base) && !PROJECT.test(p)) {
      const m = /^\uFEFF?\s*\/\*([\s\S]*?)\*\//.exec(dec.decode(b.subarray(0, 20000)));
      if (m && /licen[cs]e|copyright|rights reserved|ลิขสิทธิ์/i.test(m[1])) header = m[1].trim();
    }
  }
  if (!list.length && header) add('NOTICE.txt', header + '\n');
  const closed = [header, ...list.map((x) => x.text)].some((t) => /SamSoSleepy/i.test(t) && /all rights reserved|สงวนลิขสิทธิ์/i.test(t));
  return { files: list, header, closed };
}

const FATAL = new Set(['no_attachable', 'no_model', 'no_picture']), CALM = new Set(['license_closed', 'license_file', 'own_pack']);
const FORMULAS = new Set(['rotation', 'position', 'scale', 'anim_time_update', 'blend_weight', 'start_delay', 'loop_delay']);

const brief = (s) => (s.length > 48 ? s.slice(0, 20) + '…' + s.slice(-10) : s);
function brokenFormulas(anim) {
  const out = [];
  const walk = (o, way) => {
    if (typeof o === 'string') { if (o !== 'linear' && o !== 'catmullrom') { const at = molangError(o); if (at) out.push([way.map(brief).join(' · '), at]); } }
    else if (Array.isArray(o)) o.forEach((x) => walk(x, way));
    else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (k !== 'lerp_mode') walk(v, [...way, k]);
  };
  for (const [k, v] of Object.entries(anim || {})) if (k === 'bones') { for (const [b, x] of Object.entries(v || {})) for (const [c, y] of Object.entries(x || {})) if (FORMULAS.has(c)) walk(y, [b, c]); } else if (FORMULAS.has(k)) walk(v, [k]);
  return out;
}

export async function readAddon(name, data, { log = () => {} } = {}) {
  const res = await readFiles(name, data, log);
  if (res.refused) log('e', 'refused_' + res.refused, name);
  for (const n of res.notes) if (n.code !== 'bad_json') log(FATAL.has(n.code) ? 'e' : CALM.has(n.code) ? 'i' : 'w', 'n_' + n.code, n.detail);
  for (const o of res.outfits) for (const i of o.issues) log('w', 'i_' + i.code, i.detail);
  return res;
}

async function readFiles(name, data, log) {
  const res = { name, refused: null, outfits: [], player: null, system: null, notes: [] };
  const note = (code, detail) => { if (!res.notes.some((n) => n.code === code && n.detail === detail)) res.notes.push({ code, detail }); };
  const files = new Map();
  try {
    for (const [p, f] of await flatten(data)) if (!/(^|\/)(__MACOSX\/|\._)/.test(p)) files.set(p, await f.async('uint8array'));
  } catch (e) {
    res.refused = /encrypt/i.test(e?.message || '') ? 'locked' : 'bad_zip';
    return res;
  }
  if (encrypted(files)) { res.refused = 'locked'; return res; }
  log('i', 'r_file', name, sizeOf(data.byteLength ?? data.length ?? 0), files.size);
  const license = licenseOf(files);
  if (license.closed) note('license_closed');
  else if (license.files.length) note('license_file', license.files.map((x) => x.file).join(', '));

  const lower = new Map([...files.keys()].map((p) => [p.toLowerCase(), p]));
  const roots = [], items = [], atts = new Map(), geos = new Map(), anims = new Map(), acs = new Map(), rcs = new Map(), itemTex = {}, lang = {}, sets = new Map();
  let bad = 0, ownPack = false, script = false, customMaterials = [];
  for (const [p, bytes] of files) {
    if (/\.lang$/i.test(p)) {
      for (const line of dec.decode(bytes).split(/\r?\n/)) { const m = /^([^#=\s][^=]*)=(.*)$/.exec(line); if (m && !(m[1].trim() in lang)) lang[m[1].trim()] = m[2].replace(/\t+#.*$/, '').trim(); }
      continue;
    }
    if (/(^|\/)scripts\/.*\.js$/i.test(p)) script = true;
    if (/\.material$/i.test(p)) { try { customMaterials.push(...Object.keys(parseBedrockJson(dec.decode(bytes)).materials || {}).map((k) => k.split(':')[0])); } catch { } }
    if (!/\.json$/i.test(p) || PROJECT.test(p)) continue;
    if (p.split('/').pop() === OWN_MARK) ownPack = true;
    let j;
    try { j = parseBedrockJson(dec.decode(bytes)); } catch (e) { bad++; log('e', 'r_bad_json', p, String(e?.message || e).slice(0, 120)); continue; }
    if (!j || typeof j !== 'object') continue;
    if (/(^|\/)manifest\.json$/i.test(p)) { log('i', 'r_pack', (j.modules || []).map((m) => (m?.type === 'resources' ? 'RP' : m?.type === 'data' ? 'BP' : m?.type)).join(' + '), String(lang[j.header?.name] || j.header?.name || '')); if ((j.modules || []).some((m) => m?.type === 'resources')) roots.push(p.slice(0, -'manifest.json'.length)); continue; }
    if (j['minecraft:item']) items.push(j['minecraft:item']);
    const ce = j['minecraft:client_entity']?.description;
    if (ce?.identifier === 'minecraft:player') res.player = { from: name, entity: j, license };
    const d = j['minecraft:attachable']?.description;
    if (d?.identifier) {
      if (!atts.has(d.identifier) || !/armor_stand/.test(JSON.stringify(d.item || ''))) atts.set(d.identifier, d);
      for (const k of Object.keys(typeof d.item === 'object' && d.item ? d.item : {})) if (!atts.has(k)) atts.set(k, d);
    }
    indexGeometries(j, geos);
    const fmt = String(j.format_version || '1.8.0');
    for (const [key, map] of [['animations', anims], ['animation_controllers', acs], ['render_controllers', rcs]]) {
      if (j[key] && typeof j[key] === 'object' && !Array.isArray(j[key])) for (const [k, v] of Object.entries(j[key])) map.set(k, { fmt, v });
    }
    if (j.texture_data && typeof j.texture_data === 'object') for (const [k, v] of Object.entries(j.texture_data)) if (!(k in itemTex)) itemTex[k] = v;
    if (j['minecraft:texture_set']) sets.set(p.replace(/\.texture_set\.json$/i, '').toLowerCase(), j);
  }
  if (bad) note('bad_json', String(bad));
  if (res.player) { res.player.rcs = rcs; log('i', 'r_player', name); }
  log('i', 'r_found', items.filter((x) => x.components?.['minecraft:wearable']).length, geos.size, anims.size);
  for (const [id, { v }] of anims) {
    const l = brokenFormulas(v);
    for (const [where, at] of l.slice(0, 5)) log('e', 'r_formula', brief(id), where, at);
    if (l.length > 5) log('e', 'r_formula_more', l.length - 5, brief(id));
  }
  if (ownPack) { if (script) note('script'); note('own_pack'); return res; }

  const rpRoots = roots.length ? roots : [''];
  const findImage = (ref) => {
    if (typeof ref !== 'string' || !ref) return null;
    const r = ref.replace(/\\/g, '/').replace(/^\/+/, '').toLowerCase();
    for (const root of rpRoots) for (const ext of ['.png', '.tga', '', '.jpg', '.jpeg']) { const q = lower.get(root.toLowerCase() + r + ext); if (q && /\.(png|tga|jpe?g)$/i.test(q)) return q; }
    return null;
  };
  const iconOf = (c) => {
    let ic = c?.['minecraft:icon'];
    if (ic && typeof ic === 'object') ic = ic.texture || Object.values(ic.textures || {})[0];
    if (typeof ic !== 'string') return null;
    let t = itemTex[ic]?.textures;
    if (Array.isArray(t)) t = t[0];
    if (t && typeof t === 'object') t = t.path;
    const p = findImage(typeof t === 'string' ? t : ic);
    return p && /\.png$/i.test(p) ? files.get(p) : null;
  };
  const nameOf = (id, c) => {
    const v = c?.['minecraft:display_name']?.value, short = id.split(':').pop();
    const n = [v, lang[v], lang[`item.${id}.name`], lang[`item.${id}`], lang[`item.${short}.name`]].find((x) => typeof x === 'string' && x && !/^item\./.test(x)) || short.replace(/[_-]+/g, ' ');
    const clean = n.replace(/§./g, '').trim();
    return clean.replace(SLOT_WORD, '').trim() || clean || short;
  };

  const found = [];
  const seen = new Set();
  for (const it of items) {
    const id = it.description?.identifier, c = it.components || {}, w = c['minecraft:wearable'];
    if (!id || !w) { if (id) seen.add(id); continue; }
    seen.add(id);
    const slot = SLOT[w.slot];
    if (!slot) { note('other_slot', `${id} (${w.slot})`); continue; }
    if (!atts.has(id)) { note('no_attachable', id); continue; }
    found.push({ id, slot, c, d: atts.get(id) });
  }
  if (!items.length) for (const [id, d] of atts) if (!seen.has(id) && id === d.identifier && looksWorn(d, geos)) found.push({ id, slot: null, c: null, d });

  const byLook = new Map();
  for (const f of found) {
    const o = collect(f.d);
    if (o.error) { note(o.error, `${f.id}: ${o.detail || ''}`); continue; }
    const g = byLook.get(o.look);
    if (g) { g.ids.push(f.id); if (f.slot) g.worn[f.id] = f.slot; if (f.slot && !g.slots.includes(f.slot)) g.slots.push(f.slot); continue; }
    byLook.set(o.look, Object.assign(o, { ids: [f.id], worn: f.slot ? { [f.id]: f.slot } : {}, name: nameOf(f.id, f.c), slots: f.slot ? [f.slot] : [], icon: iconOf(f.c) }));
  }
  for (const o of byLook.values()) {
    o.slots.sort((a, b) => SLOTS.indexOf(a) - SLOTS.indexOf(b));
    o.id = 'o' + hash(o.ids[0] + '|' + o.look).slice(0, 8);
    o.key = `${name}::${o.ids[0]}`;
    o.from = name;
    o.license = license;
    const img = o.image;
    o.covers = coveredLimbs(o.main, img);
    o.hide = o.covers.length === 6 ? 'all' : o.covers.includes('head') ? 'head' : 'none';
    o.kind = o.slots.length === 1 && o.slots[0] === 'head' ? 'head' : kindOf(o.main, img);
    const mats = Object.values(o.desc.materials || {}).map(String);
    const custom = mats.filter((m) => customMaterials.includes(m));
    if (custom.length) o.issues.push({ code: 'material', detail: [...new Set(custom)].join(', ') });
    res.outfits.push(o);
    log('i', 'r_outfit', o.name, o.kind, o.ids.join(', '));
  }
  res.system = res.outfits.length ? readSystem(files, lang) : null;
  if (res.system) {
    log('i', 'r_system', res.system.has.join(', '));
    if (res.system.has.includes('script')) log('i', res.system.menu ? 'r_menu' : 'r_no_menu');
    const people = new Set(Object.values(res.system.people).flat());
    if (Object.keys(res.system.people).length) log('i', 'r_lock', people.size);
  }
  const titles = [];
  for (const [p, b] of files) if (/(^|\/)manifest\.json$/i.test(p)) { try { const n = parseBedrockJson(dec.decode(b)).header?.name, t = String(lang[n] || n || '').replace(/§./g, '').trim(); if (t && !/^pack\.name$/i.test(t)) titles.push(t); } catch { } }
  for (const o of res.outfits) { o.system = res.system; o.addon = titles[0] || name.replace(/\.\w+$/, ''); }
  if (script && !res.system?.has.includes('script')) note('script');
  if (!res.outfits.length && !res.player) note(atts.size ? 'no_outfit' : 'no_attachables');
  return res;

  function collect(d0) {
    const desc = structuredClone(d0), issues = [], geo = {}, tex = {};
    const issue = (code, detail) => { if (!issues.some((x) => x.code === code && x.detail === detail)) issues.push({ code, detail }); };
    for (const [k, id] of Object.entries(desc.geometry || {})) {
      const g = resolveGeometry(id, geos);
      if (g) { geo[k] = g; if (g.missingParent) issue('geo_parent', id); } else issue('no_geometry', String(id));
    }
    const keys = Object.keys(geo);
    if (!keys.length) return { error: 'no_model', detail: Object.values(desc.geometry || {}).join(', ') };
    for (const g of Object.values(geo)) {
      if (g.bones.some((b) => b.binding)) issue('binding');
      for (const b of g.bones) if (b.bind_pose_rotation?.some?.((x) => Number(x))) issue('bind_pose');
    }
    for (const [k, ref] of Object.entries(desc.textures || {})) {
      const p = findImage(ref);
      if (!p) { if (!/^textures\/(misc|models\/armor|entity\/steve|entity\/alex)/i.test(String(ref))) issue('no_texture', String(ref)); tex[k] = { ref: String(ref) }; continue; }
      tex[k] = { path: p, ext: /\.[a-z]+$/i.exec(p)[0].toLowerCase(), bytes: files.get(p) };
      const ts = sets.get(p.replace(/\.[a-z]+$/i, '').toLowerCase());
      if (ts) {
        const layers = {};
        for (const [lk, lv] of Object.entries(ts['minecraft:texture_set'])) {
          if (lk === 'color' || typeof lv !== 'string') continue;
          const q = findImage(p.slice(rpRoots.find((r) => p.startsWith(r))?.length || 0).replace(/[^/]+$/, '') + lv) || findImage(lv);
          if (q) layers[lk] = { ext: /\.[a-z]+$/i.exec(q)[0].toLowerCase(), bytes: files.get(q) };
        }
        tex[k].set = { json: ts, layers };
      }
    }
    if (!Object.values(tex).some((t) => t.bytes)) return { error: 'no_picture', detail: Object.values(desc.textures || {}).filter((r) => !/^textures\/misc\//.test(r)).join(', ') };
    const use = { anims: {}, acs: {}, rcs: {} };
    desc.animations = { ...(desc.animations || {}) };
    const oldList = [];
    for (const [i, e] of [].concat(desc.animation_controllers || []).entries()) for (const id of typeof e === 'string' ? [e] : Object.values(e || {})) { const k = `old_controller_${i}`; desc.animations[k] = id; oldList.push(k); }
    for (const [k, id] of Object.entries(desc.animations)) {
      if (anims.has(id)) use.anims[id] = anims.get(id);
      else if (acs.has(id)) use.acs[id] = acs.get(id);
      else { if (!/^(animation|controller\.animation)\.(player|humanoid|armor|item)\b/.test(String(id))) issue('no_animation', String(id)); delete desc.animations[k]; }
    }
    desc.scripts = { ...(desc.scripts || {}) };
    if (!desc.scripts.animate) desc.scripts.animate = oldList.filter((k) => desc.animations[k]);
    desc.render_controllers = [].concat(desc.render_controllers || []);
    if (!desc.render_controllers.length) desc.render_controllers = ['controller.render.armor'];
    for (const r of desc.render_controllers) for (const id of typeof r === 'string' ? [r] : Object.keys(r || {})) if (rcs.has(id)) use.rcs[id] = rcs.get(id);
    if (['scale', 'scaleX', 'scaleY', 'scaleZ'].some((k) => desc.scripts[k] != null && !/^\s*1(\.0+)?\s*;?\s*$/.test(String(desc.scripts[k])))) issue('scale');
    if (desc.particle_effects || desc.sound_effects || /"(particle_effects|sound_effects)"/.test(JSON.stringify([use.anims, use.acs]))) issue('effects');
    if (stringsOf([desc.scripts, use]).some((s) => /\b(?:c|context)\.(?!owning_entity|is_first_person|item_slot)\w+/i.test(s))) issue('context');
    const main = geo.default || geo[keys[0]];
    const pic = tex.default?.bytes ? tex.default : Object.values(tex).find((t) => t.bytes);
    let image = null;
    try { if (canDecode(pic.path)) image = decodeImage(pic.bytes, pic.path); } catch { issue('picture_format', pic.path.split('/').pop()); }
    const { identifier: _i, item: _t, ...rest } = desc;
    const look = JSON.stringify(rest).replace(/variable\.(helmet|chest|leg|boot)_layer_visible/g, 'layer') + hash(JSON.stringify([geo, use])) + Object.values(tex).map((t) => (t.bytes ? hash(t.bytes) : t.ref)).join();
    return { desc, geo, tex, ...use, main, image, mainTex: pic, issues, look: hash(look) };
  }
}

function looksWorn(d, geos) {
  const rc = JSON.stringify(d.render_controllers || ''), g = resolveGeometry(Object.values(d.geometry || {})[0], geos);
  if (!g || g.bones.some((b) => b.binding) || /item_default/.test(rc)) return false;
  return g.bones.some((b) => /^(head|body|waist|(right|left)(arm|leg))$/i.test(b.name)) || /armor/i.test(rc);
}
