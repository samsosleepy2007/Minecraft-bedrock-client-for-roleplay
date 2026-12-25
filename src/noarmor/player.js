/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */
// The player definition: the game's own (or the one of another add-on) with the outfits added.
import { VANILLA_PLAYER, VANILLA_FIRST_PERSON, VANILLA_THIRD_PERSON } from './vanilla-player.js';

const TP = 'controller.render.player.third_person', FP = 'controller.render.player.first_person';
const DEF = { [TP]: VANILLA_THIRD_PERSON, [FP]: VANILLA_FIRST_PERSON };
const SEEN = '!v.is_first_person && !v.map_face_icon && !q.is_spectator';
export const GROUP = 4; // outfits are switched in groups: one animation for each combination of 4
const descOf = (e) => e['minecraft:client_entity'].description;
const entries = (l) => [].concat(l || []).flatMap((r) => (typeof r === 'string' ? [[r, '1']] : Object.entries(r || {})));
const tidy = (s) => String(s).toLowerCase().replace(/\bvariable\./g, 'v.').replace(/\bquery\./g, 'q.').replace(/\bmath\./g, 'm.').replace(/\s+/g, '').replace(/;$/, '');

/**
 * Several add-ons that each replace the player: the first one is the base, the others give what they added to the game's own.
 * @param {{from:string, entity:object, rcs:Map}[]} players
 * @returns {{entity:object, rcs:Map, notes:{from:string, code:string, detail?:string}[]}}
 */
export function mergePlayers(players) {
  const notes = [], rcs = new Map();
  const base = structuredClone(players.length ? players[0].entity : VANILLA_PLAYER), d = descOf(base);
  d.scripts = d.scripts || {};
  for (const k of ['initialize', 'pre_animation', 'animate']) d.scripts[k] = [].concat(d.scripts[k] || []);
  for (const k of ['materials', 'textures', 'geometry', 'animations']) d[k] = d[k] || {};
  d.render_controllers = [].concat(d.render_controllers || []);
  for (const p of players.slice(0, 1)) for (const [k, v] of p.rcs || []) rcs.set(k, v.v);
  const V = descOf(VANILLA_PLAYER), sets = (l) => (/^(?:v|variable)\.(\w+)=(?!=)/.exec(tidy(l)) || [])[1];
  for (const p of players.slice(1)) {
    const x = descOf(p.entity);
    for (const [k, v] of p.rcs || []) if (!rcs.has(k)) rcs.set(k, v.v);
    for (const k of ['materials', 'textures', 'geometry', 'animations']) for (const [name, v] of Object.entries(x[k] || {})) {
      if (d[k][name] === v || V[k][name] === v) continue;
      if (d[k][name] === undefined || (V[k][name] !== undefined && d[k][name] === V[k][name])) d[k][name] = v;
      else notes.push({ from: p.from, code: 'clash', detail: `${k}: ${name}` });
    }
    for (const k of ['initialize', 'pre_animation']) {
      const have = new Set(d.scripts[k].map(tidy)), names = new Set(d.scripts[k].map(sets).filter(Boolean)), own = new Set(V.scripts[k].map(tidy));
      const add = [].concat(x.scripts?.[k] || []).filter((l) => !have.has(tidy(l)) && !own.has(tidy(l)));
      // a block spread over several lines only works whole
      if (add.some((l) => /[{}]/.test(l))) { if (add.join('').split('{').length !== add.join('').split('}').length) { notes.push({ from: p.from, code: 'script_block' }); continue; } d.scripts[k].push(...add); continue; }
      for (const l of add) { const n = sets(l); if (n && names.has(n) && k === 'initialize') continue; d.scripts[k].push(l); }
    }
    const an = new Set(entries(d.scripts.animate).map(([k]) => k));
    for (const [k, c] of entries(x.scripts?.animate)) if (!an.has(k) && !entries(V.scripts.animate).some(([v]) => v === k)) d.scripts.animate.push(c === '1' ? k : { [k]: c });
    const rl = new Map(entries(d.render_controllers));
    for (const [k, c] of entries(x.render_controllers)) if (!rl.has(k)) d.render_controllers.push({ [k]: c });
    // it leaves out one of the game's own drawings (e.g. to show its own body): that cannot be told apart from "older version"
    if (V.render_controllers.some((r) => !entries(x.render_controllers).some(([k]) => k in r))) notes.push({ from: p.from, code: 'draws_player' });
    notes.push({ from: p.from, code: 'second_player' });
  }
  if (players.length && !entries(d.render_controllers).some(([k]) => k === TP)) notes.push({ from: players[0].from, code: 'draws_player' });
  return { entity: base, rcs, notes };
}

/** @returns {{files:Map<string,string>, notes:object[]}} resource pack files shared by every outfit of the pack */
export function playerFiles(base, units, token) {
  const E = base.entity, d = descOf(E), S = d.scripts, files = new Map(), extra = {}, notes = [];
  const is = (u) => `v.${token}_show${u.n} == 1`, any = (l) => '(' + l.map(is).join(' || ') + ')', arm = `v.${token}_arm`;
  S.initialize.push(...units.map((u) => `v.${token}_show${u.n} = 0;`), `${arm} = 0;`);
  for (const u of units) {
    for (const k of ['materials', 'textures', 'geometry', 'animations']) Object.assign(d[k], u[k]);
    S.initialize.push(...u.init);
    if (u.pre.length) S.pre_animation.push(`(${is(u)}) ? {`, ...u.pre, '};'); // only what is shown is worked out
    for (const [k, c] of u.animate) S.animate.push({ [k]: is(u) + (c ? ` && (${c})` : '') });
  }
  const heads = units.filter((u) => u.hide === 'head'), all = units.filter((u) => u.hide === 'all');
  // whose arms are seen in first person: 0 = the skin's · models that hide the skin come first and replace its arms
  const alone = all.filter((u) => u.fp?.arms.rightArm && u.fp.arms.leftArm), list = entries(d.render_controllers), withFp = list.some(([k]) => k === FP);
  const owners = withFp ? alone.concat(units.filter((u) => u.fp && !alone.includes(u))) : [];
  if (!withFp && units.some((u) => u.fp)) notes.push({ code: 'no_first_person' });
  if (owners.length) S.pre_animation.push(`${arm} = ${owners.reduceRight((e, u, i) => `(${is(u)} ? ${i + 1} : ${e})`, '0')};`);

  const defOf = (id) => base.rcs.get(id) || DEF[id], own = (n) => `controller.render.${token}.${n}`;
  const out = [];
  let k = 0;
  for (const [id, cond] of list) {
    if (/spectator|\.map$/.test(id)) { out.push({ [id]: cond }); continue; }
    if (id === FP) {
      out.push({ [id]: (alone.length && cond.includes('||') ? `(${cond})` : cond) + (alone.length ? ` && (${arm} == 0 || ${arm} > ${alone.length})` : '') });
      if (owners.length) { extra[own('arms')] = armsController(owners, arm, defOf(FP)); out.push({ [own('arms')]: `(${cond}) && ${arm} > 0` }); }
      continue;
    }
    const def = defOf(id), text = JSON.stringify(def || '');
    const skin = id === TP || (def && /geometry\.default/i.test(text) && /texture\.default/i.test(text) && !/^\s*(v|variable)\.is_first_person/.test(cond));
    if (!skin || !(heads.length || all.length)) { out.push({ [id]: cond }); continue; }
    if (!def) { out.push({ [id]: cond }); notes.push({ code: 'skin_stays', detail: id }); continue; }
    const c = cond === '1' ? '1' : `(${cond})`, n = k++;
    const not = (l) => (l.length ? ` && !${any(l)}` : '');
    out.push({ [id]: c + not(heads.concat(all)) });
    if (heads.length) { extra[own('no_head' + n)] = { ...structuredClone(def), part_visibility: [].concat(def.part_visibility || [{ '*': true }], { head: false }, { hat: false }, { helmet: false }) }; out.push({ [own('no_head' + n)]: `${c} && ${any(heads)}${not(all)}` }); }
    // the whole skin is drawn see-through, not left out: held items hang on its hands
    if (all.length) { extra[own('no_skin' + n)] = { ...structuredClone(def), textures: [`Texture.${token}_none`] }; out.push({ [own('no_skin' + n)]: `${c} && ${any(all)}` }); }
  }
  if (all.length) d.textures[token + '_none'] = `textures/${token}/none`;
  for (const u of units) for (const [id, c] of u.rcs) out.push({ [id]: `${SEEN} && ${is(u)}${c ? ` && (${c})` : ''}` });
  d.render_controllers = out;

  const set = {};
  for (let g = 0; g * GROUP < units.length; g++) {
    const m = units.slice(g * GROUP, (g + 1) * GROUP);
    for (let bits = 0; bits < 1 << m.length; bits++) set[`animation.${token}.set_${g}_${bits}`] = { animation_length: 0.2, timeline: { '0.0': m.map((u, i) => `v.${token}_show${u.n} = ${(bits >> i) & 1};`) } };
  }
  const J = (o) => JSON.stringify(o, null, 2);
  files.set('entity/player.entity.json', J(E));
  files.set(`animations/${token}/set.json`, J({ format_version: '1.8.0', animations: set }));
  if (Object.keys(extra).length) files.set(`render_controllers/${token}/player.json`, J({ format_version: '1.8.0', render_controllers: extra }));
  return { files, notes, seeThrough: all.length ? `textures/${token}/none.png` : null };
}

/** One controller for every model's arms: in the game, a pack with two or more of them showed no arm at all. */
function armsController(owners, arm, fpDef) {
  const vis = (n) => { const e = [].concat(fpDef?.part_visibility || []).concat(VANILLA_FIRST_PERSON.part_visibility).find((o) => n in o); return e[n]; };
  const one = owners.length === 1, r = { materials: [], textures: [], part_visibility: [{ '*': false }] };
  if (one) { const f = owners[0].fp; Object.assign(r, { geometry: f.geometry, materials: [{ '*': f.material }], textures: [f.texture] }); } else {
    const arr = (n, k) => ({ [`Array.arm_${n}`]: [owners[0], ...owners].map((u) => u.fp[k]) });
    r.arrays = { geometries: arr('geo', 'geometry'), materials: arr('mat', 'material'), textures: arr('tex', 'texture') };
    Object.assign(r, { geometry: `Array.arm_geo[${arm}]`, materials: [{ '*': `Array.arm_mat[${arm}]` }], textures: [`Array.arm_tex[${arm}]`] });
  }
  for (const side of ['rightArm', 'leftArm']) for (const u of owners) for (const b of u.fp.arms[side]?.show || []) r.part_visibility.push({ [b]: String(vis(side)) });
  return r;
}
