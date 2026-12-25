/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */
// One outfit → files with names of its own + what the player definition needs to draw it.
import { toJson } from '../core/json.js';
import { hangOnPlayer, armBones, armsOnly } from './model.js';
import { makeScope, stringsOf, mapStrings, statements, molangOnly } from './scope.js';
import { SLOTS } from './read.js';

const LAYER = { head: 'helmet_layer_visible', chest: 'chest_layer_visible', legs: 'leg_layer_visible', feet: 'boot_layer_visible' };
const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);

/**
 * @param {object} o outfit from readAddon
 * @param {{token:string, n:number, hide:'none'|'head'|'all'}} opt token = this pack's own word, n = number of the outfit in it
 */
export function convertOutfit(o, { token, n, hide }) {
  const P = `${token}_${n}_`, dir = `${token}/${n}`, files = new Map();
  const desc = o.desc, scripts = desc.scripts || {};
  const curves = Object.values(o.acs).flatMap(({ v }) => Object.values(v.states || {}).flatMap((s) => Object.keys(s?.variables || {}))).map((k) => k.replace(/^(v|variable)\./i, ''));
  const scope = makeScope(stringsOf([scripts, o.anims, o.acs, o.rcs, desc.render_controllers]), P, { slot: o.slots[0], extra: curves });
  const R = scope.rename;

  // ---- models
  const geometry = {}, hung = {};
  for (const [k, g] of Object.entries(o.geo)) {
    const id = `geometry.${token}.o${n}.${k.replace(/\W+/g, '_')}`;
    hung[k] = hangOnPlayer(g, id, P, (t) => P + t);
    geometry[P + k] = id;
    files.set(`models/entity/${dir}/${k.replace(/\W+/g, '_')}.geo.json`, toJson({ format_version: g.fmt, 'minecraft:geometry': [hung[k]] }));
  }
  const geoKeys = Object.keys(o.geo), mainKey = geoKeys.includes('default') ? 'default' : geoKeys[0];
  const boneNames = new Map(Object.values(o.geo).flatMap((g) => g.bones.map((b) => [b.name.toLowerCase(), P + b.name])));

  // ---- pictures
  const textures = {}, done = new Map();
  for (const [k, t] of Object.entries(o.tex)) {
    if (!t.bytes) { textures[P + k] = t.ref; continue; }
    let ref = done.get(t.path);
    if (!ref) {
      ref = `textures/${dir}/${k.replace(/\W+/g, '_')}`;
      done.set(t.path, ref);
      files.set(ref + t.ext, t.bytes);
      if (t.set) {
        const set = { ...t.set.json['minecraft:texture_set'], color: ref.split('/').pop() };
        for (const [lk, l] of Object.entries(t.set.layers)) { set[lk] = `${set.color}_${lk}`; files.set(`${ref}_${lk}${l.ext}`, l.bytes); }
        files.set(`${ref}.texture_set.json`, toJson({ format_version: t.set.json.format_version || '1.16.100', 'minecraft:texture_set': set }));
      }
    }
    textures[P + k] = ref;
  }
  const materials = Object.fromEntries(Object.entries(desc.materials || { default: 'entity_alphatest' }).map(([k, v]) => [P + k, v]));

  // ---- animations: own names, only the outfit's own bones, no commands or effects
  const animations = {}, ids = new Map();
  const newId = (id, kind) => { if (!ids.has(id)) ids.set(id, `${kind}.${token}.o${n}.${ids.size}`); return ids.get(id); };
  for (const [k, id] of Object.entries(desc.animations)) animations[P + k] = o.anims[id] ? newId(id, 'animation') : newId(id, 'controller.animation');
  const byFmt = (src, key, folder, fix) => {
    const m = new Map();
    for (const [id, { fmt, v }] of Object.entries(src)) { if (!ids.has(id)) continue; if (!m.has(fmt)) m.set(fmt, {}); m.get(fmt)[ids.get(id)] = fix(v); }
    [...m].forEach(([fmt, list], i) => files.set(`${folder}/${dir}${i ? '_' + i : ''}.json`, toJson({ format_version: fmt, [key]: list })));
  };
  byFmt(o.anims, 'animations', 'animations', (v) => {
    const { particle_effects: _p, sound_effects: _s, timeline, bones, ...a } = v;
    const out = mapStrings(a, R);
    if (timeline) {
      const t = Object.entries(timeline).map(([at, x]) => [at, molangOnly(x)]).filter(([, x]) => x && x.length);
      if (t.length) out.timeline = mapStrings(Object.fromEntries(t), R);
    }
    const own = Object.entries(bones || {}).filter(([b]) => boneNames.has(b.toLowerCase()));
    if (own.length) out.bones = Object.fromEntries(own.map(([b, x]) => [boneNames.get(b.toLowerCase()), mapStrings(x, R)]));
    return out;
  });
  const listed = (list) => [].concat(list || []).map((e) => {
    if (typeof e === 'string') return animations[P + e] ? P + e : null;
    const l = Object.entries(e || {}).filter(([k]) => animations[P + k]).map(([k, c]) => [P + k, typeof c === 'string' ? R(c) : c]);
    return l.length ? Object.fromEntries(l) : null;
  }).filter(Boolean);
  byFmt(o.acs, 'animation_controllers', 'animation_controllers', (v) => {
    const c = { ...v, states: {} };
    if (c.initial_state == null && !v.states?.default) c.initial_state = Object.keys(v.states || {})[0];
    for (const [sn, s0] of Object.entries(v.states || {})) {
      const { particle_effects: _p, sound_effects: _s, animations: an, variables, ...s } = s0 || {};
      for (const k of ['on_entry', 'on_exit']) if (s[k]) s[k] = statements(molangOnly([].concat(s[k])));
      const st = mapStrings(s, R);
      if (an) st.animations = listed(an);
      if (variables) st.variables = Object.fromEntries(Object.entries(variables).map(([k, x]) => [scope.name(k.replace(/^(v|variable)\./i, '')), mapStrings(x, R)]));
      c.states[sn] = st;
    }
    return c;
  });

  // ---- render controllers (the game's own ones are written out: they would look for the plain names)
  const has = { Geometry: geometry, Material: materials, Texture: textures };
  const first = { Geometry: P + mainKey, Material: materials[P + 'default'] ? P + 'default' : Object.keys(materials)[0], Texture: P + Object.keys(o.tex).find((k) => o.tex[k] === o.mainTex) };
  if (textures[P + 'default'] && o.tex.default?.bytes) first.Texture = P + 'default';
  const refs = (s) => R(s.replace(/\b(Geometry|Material|Texture)\.(\w+)/gi, (m, t, k) => { const T = t[0].toUpperCase() + t.slice(1).toLowerCase(); return `${T}.${has[T][P + k] ? P + k : first[T]}`; }));
  const pattern = (k) => (k === '*' || k.startsWith('*') ? k : boneNames.get(k.toLowerCase()) || P + k);
  const byBone = (l) => [].concat(l || []).map((e) => (isObj(e) ? Object.fromEntries(Object.entries(e).map(([k, x]) => [pattern(k), mapStrings(x, refs)])) : e));
  const plain = { geometry: 'Geometry.' + first.Geometry, materials: [{ '*': 'Material.' + first.Material }], textures: ['Texture.' + first.Texture] };
  const rcList = [], rcOut = {}, rcDefs = {};
  for (const r of desc.render_controllers) for (const [id, cond] of typeof r === 'string' ? [[r, null]] : Object.entries(r || {})) {
    const nid = `controller.render.${token}.o${n}_${rcList.length}`, src = o.rcs[id];
    let def = plain;
    if (src) {
      const { materials: ma, part_visibility: pv, ...rest } = src.v;
      def = { ...mapStrings(rest, refs), materials: ma ? byBone(ma) : plain.materials };
      if (pv) def.part_visibility = byBone(pv);
      if (!def.geometry) def.geometry = plain.geometry;
      if (!def.textures) def.textures = plain.textures;
    }
    const fmt = src?.fmt || '1.8.0';
    (rcOut[fmt] = rcOut[fmt] || {})[nid] = def;
    rcDefs[nid] = def;
    rcList.push([nid, typeof cond === 'string' && !/^\s*1(\.0)?\s*$/.test(cond) ? R(cond) : null]);
  }
  Object.entries(rcOut).forEach(([fmt, list], i) => files.set(`render_controllers/${dir}${i ? '_' + i : ''}.json`, toJson({ format_version: fmt, render_controllers: list })));

  // ---- first person: the model's own arms
  const arms = armBones(hung[mainKey], o.image);
  let fp = null;
  if (Object.keys(arms).length) {
    const id = `geometry.${token}.o${n}.arms`, main = rcDefs[rcList[0][0]];
    files.set(`models/entity/${dir}/arms.geo.json`, toJson({ format_version: o.geo[mainKey].fmt, 'minecraft:geometry': [armsOnly(hung[mainKey], arms, id)] }));
    geometry[P + 'arms_only'] = id;
    const simple = (x, T) => (typeof x === 'string' && new RegExp(`^${T}\\.\\w+$`).test(x) ? x : `${T}.${first[T]}`);
    fp = { arms, geometry: `Geometry.${P}arms_only`, material: simple(Object.values(main.materials[0] || {})[0], 'Material'), texture: simple(main.textures[0], 'Texture') };
  }

  const animate = listed(scripts.animate).flatMap((e) => (typeof e === 'string' ? [[e, null]] : Object.entries(e).map(([k, c]) => [k, typeof c === 'string' ? c : null])));
  return {
    n, id: o.id, hide, files, materials, textures, geometry, animations, animate, rcs: rcList, fp,
    init: scope.defaults.concat(statements(scripts.initialize).map(R)), pre: statements(scripts.pre_animation).map(R),
    parentSetup: typeof scripts.parent_setup === 'string' ? scripts.parent_setup : null,
  };
}

/** The same model as normal armor for one slot (armor mode): it shares every file with the player version. */
export function armorAttachable(u, id, slot) {
  const cond = (c) => (c ? { [c[0]]: c[1] } : null);
  const usesFp = /\bv\.is_first_person\b/.test(JSON.stringify([u.pre, u.animate, u.rcs, [...u.files].filter(([p]) => /\.json$/.test(p)).map(([, d]) => d)]));
  const d = {
    identifier: id, item: { [id]: "query.owner_identifier == 'minecraft:player'" },
    materials: u.materials, textures: u.textures, geometry: u.geometry, animations: u.animations,
    scripts: {
      ...(u.parentSetup ? { parent_setup: u.parentSetup.replace(/variable\.(helmet|chest|leg|boot)_layer_visible/g, 'variable.' + LAYER[slot]) } : {}),
      initialize: u.init, pre_animation: (usesFp ? ['v.is_first_person = c.is_first_person;'] : []).concat(u.pre),
      animate: u.animate.map(([k, c]) => (c ? cond([k, c]) : k)),
    },
    render_controllers: u.rcs.map(([k, c]) => (c ? cond([k, c]) : k)),
  };
  return { format_version: '1.10.0', 'minecraft:attachable': { description: d } };
}

/** Outfits that cannot be worn together share a word here. */
export function placesOf(o, kind) {
  if (kind === 'head') return ['head'];
  const full = o.slots.length !== 1 || (o.covers.includes('body') && o.covers.includes('rightLeg')) || o.slots[0] === 'head';
  return full ? SLOTS.slice(1) : o.slots.slice();
}
