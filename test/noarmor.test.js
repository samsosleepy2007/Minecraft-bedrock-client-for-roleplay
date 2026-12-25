/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */
import { describe, it, expect } from 'vitest';
import JSZip from 'jszip';
import vm from 'node:vm';
import { readAddon } from '../src/noarmor/read.js';
import { buildOutfitPack } from '../src/noarmor/pack.js';
import { mergePlayers } from '../src/noarmor/player.js';
import { makeScope, statements } from '../src/noarmor/scope.js';
import { resolveGeometry, indexGeometries, hangOnPlayer, SKELETON, followed } from '../src/noarmor/model.js';
import { VANILLA_PLAYER } from '../src/noarmor/vanilla-player.js';
import { zipOf, coatFiles, hairFiles, playerFilesOf, BODY } from './fixtures/outfitAddon.js';

const V = VANILLA_PLAYER['minecraft:client_entity'].description;
const pick = (outfit, more) => ({ outfit, name: outfit.name, kind: outfit.kind, hide: outfit.hide, ...more });
const read = async (files, name = 'a.mcaddon') => readAddon(name, await zipOf(files));
async function unpack(bytes) {
  const z = await JSZip.loadAsync(bytes), out = {};
  for (const f of Object.values(z.files)) if (!f.dir) out[f.name] = /\.(json|js|txt)$/.test(f.name) ? await f.async('string') : await f.async('uint8array');
  return out;
}
const J = (files, re) => JSON.parse(files[Object.keys(files).find((p) => re.test(p))]);
async function build(picks, players = [], opt = {}) {
  const r = await buildOutfitPack(picks, players, { packName: 'Test', lang: 'en', ...opt });
  return { ...r, files: await unpack(r.bytes), t: r.state.token };
}

export function audit(files, token, known = {}) {
  const bad = [], all = { geo: new Map(), anim: new Map(), ac: new Map(), rc: new Map() };
  for (const [p, d] of Object.entries(files)) {
    if (!/\.json$/.test(p)) continue;
    const j = JSON.parse(d);
    for (const g of j['minecraft:geometry'] || []) all.geo.set(g.description.identifier, g);
    for (const [k, v] of Object.entries(j.animations || {})) all.anim.set(k, v);
    for (const [k, v] of Object.entries(j.animation_controllers || {})) all.ac.set(k, v);
    for (const [k, v] of Object.entries(j.render_controllers || {})) all.rc.set(k, v);
  }
  for (const [id, g] of all.geo) { const names = new Set(g.bones.map((b) => b.name)); if (names.size !== g.bones.length) bad.push('bone twice ' + id); for (const b of g.bones) if (b.parent && !names.has(b.parent)) bad.push(`${id}: ${b.name} < ${b.parent}`); }
  const descs = [];
  for (const [p, d] of Object.entries(files)) { if (!/\.json$/.test(p)) continue; const j = JSON.parse(d), x = j['minecraft:attachable'] || j['minecraft:client_entity']; if (x) descs.push([p, x.description]); }
  const file = (ref) => ['.png', '.tga'].some((e) => files[`${token}_RP/${ref}${e}`]);
  for (const [p, d] of descs) {
    const mine = (o) => Object.entries(o || {}).filter(([k]) => k.startsWith(token));
    for (const [k, id] of mine(d.geometry)) if (!all.geo.has(id)) bad.push(`${p}: geometry ${k}`);
    for (const [k, ref] of mine(d.textures)) if (!file(ref) && !/^textures\/misc/.test(ref)) bad.push(`${p}: texture ${ref}`);
    for (const [k, id] of mine(d.animations)) if (!all.anim.has(id) && !all.ac.has(id)) bad.push(`${p}: animation ${k}`);
    for (const e of d.scripts?.animate || []) for (const k of typeof e === 'string' ? [e] : Object.keys(e)) if (!d.animations[k]) bad.push(`${p}: animate ${k}`);
    const bones = new Set(Object.values(d.geometry).flatMap((id) => all.geo.get(id)?.bones.map((b) => b.name) || []));
    for (const id of Object.values(d.animations)) {
      for (const b of Object.keys(all.anim.get(id)?.bones || {})) if (!bones.has(b)) bad.push(`${id}: bone ${b}`);
      for (const s of Object.values(all.ac.get(id)?.states || {})) for (const e of s.animations || []) for (const k of typeof e === 'string' ? [e] : Object.keys(e)) if (!d.animations[k]) bad.push(`${id}: plays ${k}`);
    }
    for (const r of d.render_controllers) for (const id of typeof r === 'string' ? [r] : Object.keys(r)) {
      const c = all.rc.get(id);
      if (!c) { if (!/^controller\.render\.player\./.test(id) && !known[id]) bad.push(`${p}: controller ${id}`); continue; }
      for (const m of JSON.stringify(c).matchAll(/\b(Geometry|Material|Texture)\.(\w+)/g)) if (!d[{ Geometry: 'geometry', Material: 'materials', Texture: 'textures' }[m[1]]][m[2]]) bad.push(`${id}: ${m[0]}`);
      for (const e of [].concat(c.part_visibility || [], c.materials || [])) for (const b of Object.keys(e)) if (b.startsWith(token) && !b.includes('*') && !bones.has(b)) bad.push(`${id}: bone ${b}`);
    }
  }
  const strings = (o, out = []) => { if (typeof o === 'string') out.push(o); else if (o && typeof o === 'object') for (const x of Object.values(o)) strings(x, out); return out; };
  for (const [p, d] of Object.entries(files)) {
    if (!/_RP\/(animations|animation_controllers|render_controllers)\//.test(p)) continue;
    for (const s of strings(JSON.parse(d))) {
      if (s.split('(').length !== s.split(')').length || (s.match(/'/g) || []).length % 2) bad.push(`${p}: ${s}`);
      for (const m of s.replace(/'[^']*'/g, '').matchAll(/\b(?:v|variable)\.(\w+)/gi)) if (!m[1].startsWith(token) && !(m[1] in known) && !['is_first_person', 'attack_time', 'map_face_icon', 'tcos0'].includes(m[1]) && !new RegExp(`${m[1]}\\b`).test(JSON.stringify(V.scripts))) bad.push(`${p}: ${m[0]} in ${s}`);
    }
  }
  return bad;
}

describe('names of an outfit', () => {
  const s = makeScope(['v.a = 1; variable.B = v.c + v.attack_time;', 'v.d ?? 3', "x == 'v.q'"], 'p_', { slot: 'legs' });
  it('own variables get the prefix, the game ones stay, words in quotes stay', () => {
    expect(s.rename("v.a + Variable.b + v.attack_time + v.c == 'v.a'")).toBe("v.p_a + v.p_b + v.attack_time + v.p_c == 'v.a'");
    expect(s.defaults).toEqual(['v.p_c = 0;']);
  });
  it('what only an attachable knows is answered', () => {
    expect(s.rename("c.owning_entity -> v.a + c.is_first_person + context.count")).toBe('v.a + v.is_first_person + 0');
    expect(s.rename("c.item_slot == 'legs' && query.is_owner_identifier_any('minecraft:player', 'x')")).toBe("'legs' == 'legs' && 1");
  });
  it('statements are closed and never end the player script', () => expect(statements(['v.a = 1', ' v.b = 2; ', 'return 0;', '', 'q.x ? {', '};'])).toEqual(['v.a = 1;', 'v.b = 2;', 'q.x ? {', '};']));
});

describe('model', () => {
  const m = new Map();
  indexGeometries(BODY, m);
  const g = resolveGeometry('geometry.t.body', m), h = hangOnPlayer(g, 'geometry.x', 'p_');
  it('stands in the same place for any pose of the player', () => {
    const rot = (p, [ax, ay, az], [px, py, pz]) => { let [x, y, z] = [p[0] - px, p[1] - py, p[2] - pz]; [y, z] = [y * Math.cos(ax) - z * Math.sin(ax), y * Math.sin(ax) + z * Math.cos(ax)]; [x, z] = [x * Math.cos(ay) + z * Math.sin(ay), -x * Math.sin(ay) + z * Math.cos(ay)]; [x, y] = [x * Math.cos(az) - y * Math.sin(az), x * Math.sin(az) + y * Math.cos(az)]; return [x + px, y + py, z + pz]; };
    const pose = Object.fromEntries(Object.keys(SKELETON).map((k, i) => [k, [0.1 * i, 0.2 - 0.05 * i, 0.07 * i]]));
    const player = (p, bone) => { for (let k = bone; k; k = SKELETON[k][0]) p = rot(p, pose[k], SKELETON[k][1]); return p; };
    const old = (b, p) => { for (let x = b; x; x = g.bones.find((y) => y.name === x.parent)) { if (x.rotation) p = rot(p, x.rotation.map((r) => (r * Math.PI) / 180), x.pivot); const f = followed(x.name); if (f) return player(p, f); } return player(p, 'root'); };
    const now = (b, p) => { for (let x = b; x; x = h.bones.find((y) => y.name === x.parent)) { if (SKELETON[x.name]) return player(p, x.name); if (x.rotation) p = rot(p, x.rotation.map((r) => (r * Math.PI) / 180), x.pivot); } return p; };
    let n = 0;
    for (const b of g.bones) for (const c of b.cubes || []) { n++; old(b, c.origin).forEach((v, i) => expect(v).toBeCloseTo(now(h.bones.find((x) => x.name === 'p_' + b.name), c.origin)[i], 6)); }
    expect(n).toBe(9);
  });
  it("the player's own bones carry nothing", () => expect(h.bones.filter((b) => SKELETON[b.name] && b.cubes)).toEqual([]));
});

describe('reading add-ons', () => {
  it('four items with one look are one outfit', async () => {
    const r = await read(coatFiles());
    expect(r.outfits.length).toBe(1);
    const o = r.outfits[0];
    expect([o.name, o.slots, o.kind, o.hide, !!o.icon]).toEqual(['Coat', ['head', 'chest', 'legs', 'feet'], 'outfit', 'all', true]);
    expect([r.notes, r.system.has]).toEqual([[], ['script']]);
    expect(o.issues.map((i) => i.code).sort()).toEqual(['effects', 'no_animation']);
  });
  it('a resource pack on its own, long hair is still a head', async () => {
    const [o] = (await read(hairFiles())).outfits;
    expect([o.kind, o.hide, o.slots]).toEqual(['head', 'head', []]);
    const f = hairFiles(), g = f['models/hair.json']['minecraft:geometry'][0], [h, l] = g.bones;
    Object.assign(h, { name: 'xx_1', parent: 'body' }); Object.assign(l, { name: 'xx_2', parent: 'xx_1' }); g.bones.unshift({ name: 'body', pivot: [0, 24, 0] });
    expect((await read(f)).outfits[0].kind).toBe('head');
  });
  it('closed files stay closed', async () => {
    const enc = new Uint8Array(64); enc.set([0, 0, 0, 0, 0xfc, 0xb9, 0xcf, 0x9b]);
    expect((await read({ ...coatFiles(), 'RP/contents.json': enc })).refused).toBe('locked');
    expect((await readAddon('x.zip', new Uint8Array([1, 2, 3]))).refused).toBe('bad_zip');
  });
  it('says why something is left out', async () => {
    const f = coatFiles();
    delete f['RP/textures/t/body.png']; delete f['RP/textures/t/alt.png'];
    f['BP/items/hat.json'] = { 'minecraft:item': { description: { identifier: 't:hat' }, components: { 'minecraft:wearable': { slot: 'slot.armor.head' } } } };
    f['BP/items/ring.json'] = { 'minecraft:item': { description: { identifier: 't:ring' }, components: { 'minecraft:wearable': { slot: 'slot.weapon.offhand' } } } };
    const r = await read(f);
    expect(r.outfits.length).toBe(0);
    expect(new Set(r.notes.map((n) => n.code))).toEqual(new Set(['script', 'no_attachable', 'other_slot', 'no_picture', 'no_outfit']));
  });
});

describe('the pack', () => {
  it('finds everything it names, for one outfit and for several', async () => {
    const coat = (await read(coatFiles())).outfits[0], hair = (await read(hairFiles())).outfits[0];
    for (const picks of [[coat], [hair], [coat, hair], [coat, hair, coat, hair, coat, hair]]) for (const hide of [null, 'none', 'head', 'all']) {
      const b = await build(picks.map((o) => pick(o, hide ? { hide } : {})));
      expect(audit(b.files, b.t)).toEqual([]);
      expect(b.notes).toEqual([]);
    }
  });
  it('a broken formula stops only its own animation: each one has a file of its own', async () => {
    const files = coatFiles();
    files['RP/animations/a.json'].animations['animation.t.smile'].bones.head.position['1.0'] = [0, 'math.sin(q.anim_time) * +0.09', 0];
    const b = await build([pick((await read(files)).outfits[0])]);
    expect(audit(b.files, b.t)).toEqual([]);
    for (const key of ['animations', 'animation_controllers', 'render_controllers']) {
      const own = Object.entries(b.files).filter(([p]) => p.startsWith(`${b.t}_RP/${key}/${b.t}/1`));
      expect(own.length).toBeGreaterThan(0);
      for (const [, d] of own) expect(Object.keys(JSON.parse(d)[key])).toHaveLength(1);
    }
  });
  it('nothing empty is written into an armor item: the game reports it as a fault', async () => {
    const b = await build([pick((await read(hairFiles())).outfits[0])]);
    const list = Object.entries(b.files).filter(([p]) => /attachables\//.test(p));
    expect(list).toHaveLength(4);
    for (const [, d] of list) expect(d).not.toMatch(/\[\s*\]|"scripts": \{\s*\}/);
  });
  it('keeps the outfit as it was made, without commands, effects or vanilla poses', async () => {
    const b = await build([pick((await read(coatFiles())).outfits[0])]), p = `${b.t}_1_`, d = J(b.files, /player\.entity\.json$/)['minecraft:client_entity'].description;
    const text = Object.entries(b.files).filter(([k]) => /_RP\/(?!attachables).*\.json$/.test(k)).map(([, v]) => v).join('\n');
    expect(text).not.toMatch(/say hi|t:event|say yes|"effect"|c\.is_first|owning_entity|is_enchanted/);
    expect(d.scripts.pre_animation).toContain(`v.${p}sway = v.${p}sway + (q.modified_move_speed - v.${p}sway) * 0.2;`);
    expect(d.scripts.pre_animation).toContain(`v.${p}look = v.tcos0;`);
    expect(d.scripts.pre_animation.some((l) => /^return/.test(l))).toBe(false);
    expect(d.scripts.initialize).toContain(`v.${p}never_set = 0;`);
    expect(d.scripts.initialize).toContain(`v.${p}word = 'v.keep';`);
    expect(d.scripts.animate.at(-1)).toEqual({ [p + 'mood']: `v.${b.t}_show1 == 1 && (!v.is_first_person && 1)` });
    const all = (re, key) => Object.assign({}, ...Object.entries(b.files).filter(([k]) => re.test(k)).map(([, v]) => JSON.parse(v)[key])), a = all(/_RP\/animations\/\w+\/1\//, 'animations'), spring = a[d.animations[p + 'spring']];
    expect(Object.keys(spring.bones)).toEqual([p + 'hair', p + 'rightarm']);
    expect(spring.timeline).toEqual({ '0.0': [`v.${p}count = 2;`] });
    const st = Object.values(J(b.files, /animation_controllers/).animation_controllers)[0].states;
    expect(st.happy.variables).toHaveProperty(p + 'curve');
    expect(st.happy.animations).toEqual([p + 'smile', { [p + 'spring']: `v.${p}curve` }]);
    const rc = all(/_RP\/render_controllers\/\w+\/1\//, 'render_controllers'), r0 = rc[`controller.render.${b.t}.o1_0`];
    expect(r0.geometry).toBe(`q.is_sneaking ? Geometry.${p}back : Geometry.${p}default`);
    expect(r0.materials[0]['*']).toBe(`0 ? Material.${p}default : Material.${p}default`);
    expect(Object.keys(r0.part_visibility[2])).toEqual([p + 'hair']);
    const wing = J(b.files, /back\.geo\.json$/)['minecraft:geometry'][0].bones.map((x) => [x.name, x.parent]);
    expect(wing).toContainEqual([p + 'tip', p + 'wing']);
  });
  it("leaves the game's player as it was when nothing is worn", async () => {
    const b = await build([pick((await read(coatFiles())).outfits[0])]), d = J(b.files, /player\.entity\.json$/)['minecraft:client_entity'].description, S = V.scripts;
    expect(d.scripts.initialize.slice(0, S.initialize.length)).toEqual(S.initialize);
    expect(d.scripts.pre_animation.slice(0, S.pre_animation.length)).toEqual(S.pre_animation);
    for (const k of ['materials', 'textures', 'geometry', 'animations']) expect(d[k]).toMatchObject(V[k]);
    const rl = Object.fromEntries(d.render_controllers.flatMap(Object.entries));
    expect(rl['controller.render.player.third_person']).toBe(`(!variable.is_first_person && !variable.map_face_icon && !query.is_spectator) && !(v.${b.t}_show1 == 1)`);
    const vanilla = new Set(V.render_controllers.flatMap(Object.keys));
    for (const [k, c] of Object.entries(rl)) if (!vanilla.has(k)) expect(c).toMatch(new RegExp(`${b.t}_(show1 == 1|arm > 0)`));
  });
  it('first person has one arm controller for the whole pack', async () => {
    const coat = (await read(coatFiles())).outfits[0];
    for (const n of [1, 3]) {
      const b = await build(Array(n).fill(pick(coat))), d = J(b.files, /player\.entity\.json$/)['minecraft:client_entity'].description;
      const fp = d.render_controllers.filter((r) => /^(v|variable|\(variable)\.is_first_person|^\(?variable\.is_first_person/.test(Object.values(r)[0]));
      expect(fp.map((r) => Object.keys(r)[0])).toEqual(['controller.render.player.first_person_spectator', 'controller.render.player.first_person', `controller.render.${b.t}.arms`]);
      const arms = J(b.files, /arms\.geo\.json$/)['minecraft:geometry'][0].bones.map((x) => x.name);
      expect(arms).toEqual(expect.arrayContaining(['rightItem', 'leftItem', `${b.t}_1_sleeve_r`]));
      expect(arms).not.toContain(`${b.t}_1_head`);
    }
  });
  it('is nobody’s property: a notice, no closed license, and it can be told apart later', async () => {
    const b = await build([pick((await read(coatFiles(), 'coat pack.mcaddon')).outfits[0])]);
    const n = Object.keys(b.files).filter((p) => /README\.txt$/.test(p));
    expect(n.length).toBe(2);
    expect(b.files[n[0]]).toMatch(/ได้รับอนุญาตจากเจ้าของเดิม[\s\S]*original creators[\s\S]*coat pack\.mcaddon/);
    expect(JSON.stringify(b.files)).not.toMatch(/All rights reserved|SamSoSleepy\. /);
    const again = await readAddon('mine.mcaddon', b.bytes);
    expect([again.refused, again.outfits.length, !!again.player, again.notes.map((x) => x.code)]).toEqual([null, 0, true, expect.arrayContaining(['own_pack'])]);
  });
  it('an item keeps the license it came with, the others are not touched by it', async () => {
    const LIC = 'Coat — Addon by SamSoSleepy\nCopyright (c) 2026 SamSoSleepy. All rights reserved.\nสงวนลิขสิทธิ์ทั้งหมด · 5,000 บาท\n', HEAD = 'NOTICE: proprietary work of SamSoSleepy. All rights reserved.';
    const sealed = (o) => `/*\n${HEAD}\n*/\n` + JSON.stringify(o).replace(/"(?:[^"\\]|\\.)*"/g, (q) => '"' + [...JSON.parse(q)].map((c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')).join('') + '"');
    const f = Object.fromEntries(Object.entries(coatFiles()).map(([p, d]) => [p, /\.json$/.test(p) && typeof d === 'object' ? sealed(d) : d]));
    const r = await read({ ...f, 'BP/LICENSE.txt': LIC, 'RP/LICENSE.txt': LIC, 'RP/sleepy_project.json': '{"format":"locked","data":"SECRET"}' }, 'coat.mcaddon');
    expect([r.refused, r.outfits.length, r.outfits[0].license.closed, r.notes.map((n) => n.code)]).toEqual([null, 1, true, ['license_closed']]);
    const hair = (await read(hairFiles())).outfits[0], b = await build([pick(hair, { name: 'Hair' }), pick(r.outfits[0], { name: 'Coat' })]), t = b.t;
    for (const side of ['BP', 'RP']) expect(b.files[`${t}_${side}/licenses/1/LICENSE.txt`]).toBe(LIC);
    for (const d of ['models/entity', 'textures']) { expect(b.files[`${t}_RP/${d}/${t}/2/LICENSE.txt`]).toBe(LIC); expect(b.files[`${t}_RP/${d}/${t}/1/LICENSE.txt`]).toBeUndefined(); }
    expect(b.files[`${t}_RP/README.txt`]).toMatch(/- Coat \[All rights reserved — SamSoSleepy\] → licenses\/1\//);
    expect(b.files[`${t}_RP/README.txt`]).not.toMatch(/- Hair/);
    const topped = Object.keys(b.files).filter((p) => /\.json$/.test(p) && b.files[p].startsWith('/*\n' + HEAD));
    expect(topped).toContain(`${t}_RP/animations/${t}/2/0.json`);
    expect(topped.filter((p) => /\/items\/|\/attachables\//.test(p)).length).toBe(8);
    expect(topped.filter((p) => /render_controllers|player\.entity|arms\.geo|manifest|\/set\.json|\/1\//.test(p))).toEqual([]);
    expect(JSON.stringify(b.files)).not.toMatch(/SECRET/);
    expect(audit(Object.fromEntries(Object.entries(b.files).map(([p, d]) => [p, /\.json$/.test(p) ? d.replace(/^\/\*[\s\S]*?\*\/\n/, '') : d])), t)).toEqual([]);
  });
  it('built again: same ids, next version', async () => {
    const o = (await read(coatFiles())).outfits[0], a = await build([pick(o)]), b = await build([pick(o)], [], { state: a.state });
    const m = (x) => J(x.files, /_BP\/manifest\.json$/).header;
    expect([m(b).uuid, m(b).version, b.t]).toEqual([m(a).uuid, [1, 0, 2], a.t]);
    expect((await build([pick(o)])).t).not.toBe(a.t);
  });
});

describe('add-ons that replace the player', () => {
  const extra = { materials: { default: 'entity_alphatest', aura: 'entity_alphablend' }, textures: { default: 'textures/entity/steve', aura: 'textures/x/aura' }, geometry: { default: 'geometry.humanoid.custom', aura: 'geometry.aura' }, animations: { root: 'controller.animation.player.root', spin: 'animation.aura.spin' },
    scripts: { initialize: ['v.aura = 0;'], pre_animation: ['v.aura = v.aura + 1;'], animate: ['root', 'spin'] }, render_controllers: [{ 'controller.render.player.first_person': 'variable.is_first_person' }, { 'controller.render.player.third_person': '!variable.is_first_person' }, 'controller.render.aura'] };
  it('theirs is the base, everything they do stays', async () => {
    const p = (await read(playerFilesOf(extra), 'aura.mcpack')).player, coat = (await read(coatFiles())).outfits[0];
    const b = await build([pick(coat)], [p]), d = J(b.files, /player\.entity\.json$/)['minecraft:client_entity'].description;
    expect(audit(b.files, b.t, { 'controller.render.aura': 1, aura: 1 })).toEqual([]);
    expect(d.scripts.pre_animation[0]).toBe('v.aura = v.aura + 1;');
    expect(d.animations.spin).toBe('animation.aura.spin');
    expect(d.render_controllers).toContainEqual({ 'controller.render.aura': '1' });
    expect(b.notes).toEqual([]);
  });
  it('an old player file keeps working: no formula is split over several lines', async () => {
    const open = (l) => l.filter((x) => x.split('{').length !== x.split('}').length);
    const mine = playerFilesOf({ ...structuredClone(V), scripts: { ...structuredClone(V.scripts), pre_animation: ['v.mine = 1;'] } });
    const files = coatFiles();
    for (const s of ['head', 'chest', 'legs', 'feet']) {
      const a = files[`RP/attachables/${s}.json`];
      a.format_version = '1.26.0';
      a['minecraft:attachable'].description.scripts.pre_animation.unshift('q.is_sneaking ? {', 'v.low = 1;', '};', `v.long = ${'1 + '.repeat(2500)}1;`);
    }
    const o = (await read(files)).outfits[0], old = (await read(mine)).player;
    const b = await build([pick(o)], [old]), sc = J(b.files, /player\.entity/)['minecraft:client_entity'].description.scripts;
    expect(J(b.files, /player\.entity/).format_version).toBe('1.10.0');
    expect(open(sc.pre_animation)).toEqual([]);
    expect(open(sc.initialize)).toEqual([]);
    expect(sc.pre_animation.filter((l) => /_sway = /.test(l)).every((l) => l.startsWith(`(v.${b.t}_show1 == 1`))).toBe(true);
    for (const p of Object.keys(b.files).filter((x) => /attachables\/.*_(head|feet)\.json$/.test(x))) expect(open(JSON.parse(b.files[p])['minecraft:attachable'].description.scripts.pre_animation)).toEqual([]);
    const now = await build([pick(o)]), pre = J(now.files, /player\.entity/)['minecraft:client_entity'].description.scripts.pre_animation;
    expect(pre).toContain(`(v.${now.t}_show1 == 1) ? {`);
  });
  it('an outfit starts afresh each time it is put on, as an attachable does', async () => {
    const b = await build([pick((await read(coatFiles())).outfits[0])]), sc = J(b.files, /player\.entity/)['minecraft:client_entity'].description.scripts, t = b.t;
    expect(sc.initialize).toContain(`v.${t}_on1 = 0;`);
    const start = sc.pre_animation.findIndex((l) => l.startsWith(`(v.${t}_show1 == 1 && v.${t}_on1 == 0) ? {`));
    expect(sc.pre_animation[start]).toMatch(new RegExp(`v\\.${t}_1_sway = 0; .*v\\.${t}_on1 = 1; };$`));
    expect(sc.pre_animation.indexOf(`(v.${t}_show1 == 1) ? {`)).toBeGreaterThan(start);
    expect(sc.pre_animation).toContain(`(v.${t}_show1 != 1) ? { v.${t}_on1 = 0; };`);
  });
  it('two of them: the second gives what it added, clashes are named', async () => {
    const one = (await read(playerFilesOf(extra), 'aura.mcpack')).player;
    const two = (await read(playerFilesOf({ ...structuredClone(V), textures: { ...V.textures, aura: 'textures/other', wings: 'textures/w' }, scripts: { ...V.scripts, initialize: [...V.scripts.initialize, 'v.w = 1;'], animate: ['root', { flap: 'v.w' }] }, animations: { ...V.animations, flap: 'animation.w.flap' }, render_controllers: [...V.render_controllers, { 'controller.render.wings': '1' }] }), 'wings.mcpack')).player;
    const m = mergePlayers([one, two]), d = m.entity['minecraft:client_entity'].description;
    expect([d.textures.aura, d.textures.wings, d.scripts.initialize, d.scripts.animate]).toEqual(['textures/x/aura', 'textures/w', ['v.aura = 0;', 'v.w = 1;'], ['root', 'spin', { flap: 'v.w' }]]);
    expect(d.render_controllers.map((r) => (typeof r === 'string' ? r : Object.keys(r)[0]))).toContain('controller.render.wings');
    expect(m.notes.map((n) => [n.from, n.code])).toEqual([['wings.mcpack', 'clash'], ['wings.mcpack', 'second_player']]);
  });
  it('two converted packs work together when the first is given to the second', async () => {
    const coat = (await read(coatFiles())).outfits[0], hair = (await read(hairFiles())).outfits[0], a = await build([pick(coat)]), again = await readAddon('a', a.bytes), b = await build([pick(hair)], [again.player]);
    const d = J(b.files, /player\.entity\.json$/)['minecraft:client_entity'].description, tp = Object.fromEntries(d.render_controllers.flatMap(Object.entries));
    expect(d.animations[`${a.t}_1_spring`]).toBeTruthy();
    expect(d.scripts.initialize).toEqual(expect.arrayContaining([`v.${a.t}_show1 = 0;`, `v.${b.t}_show1 = 0;`]));
    expect(tp['controller.render.player.third_person']).toMatch(new RegExp(`${a.t}_show1 == 1\\)\\) && !\\(v\\.${b.t}_show1 == 1\\)`));
  });
});

function world(files) {
  const src = files[Object.keys(files).find((p) => /main\.js$/.test(p))].split('\n').filter((l) => !/^import /.test(l)).join('\n');
  const runs = [], use = [], spawn = [], sent = [], answers = [], forms = [], msgs = [];
  const player = (name) => { const props = {}, worn = {}, bag = [], P = { id: name, props, worn, bag, room: 9, V: {}, location: {}, getDynamicProperty: (k) => props[k], setDynamicProperty: (k, v) => { if (v === undefined) delete props[k]; else props[k] = v; }, sendMessage: (m) => msgs.push(m), playAnimation: (a, o) => { sent.push(name); for (const m of o.stopExpression.matchAll(/v\.(\w+) = (\d)/g)) P.V[m[1]] = +m[2]; },
    getComponent: (c) => (c === 'minecraft:equippable' ? { getEquipment: (s) => worn[s], setEquipment: (s, i) => { if (i) worn[s] = i; else delete worn[s]; } } : { container: { get size() { return bag.length; }, get emptySlotsCount() { return P.room; }, getItem: (i) => bag[i], addItem: (i) => { bag.push(i); } } }) }; return P; };
  const players = [player('Ann'), player('Bob')];
  const Form = function () { const f = { b: [] }, a = { title: (t) => ((f.t = t), a), body: (t) => ((f.body = t), a), button: (t, i) => (f.b.push(t), a), button1: (t) => (f.b.push(t), a), button2: (t) => (f.b.push(t), a), toggle: (t, v) => ((f.tg = f.tg || []).push(v), a), show: async () => { forms.push(f); const x = answers.shift(); if (x === undefined) return { canceled: true }; if (Array.isArray(x)) return { canceled: false, formValues: x }; const i = f.b.findIndex((t) => t.split('\n')[0].replace(/§./g, '') === x); if (i < 0) throw new Error(`no button ${x} in ${f.b}`); return { canceled: false, selection: i }; } }; return a; };
  vm.runInNewContext(src, { world: { getPlayers: () => players, afterEvents: { itemUse: { subscribe: (f) => use.push(f) }, playerSpawn: { subscribe: (f) => spawn.push(f) } } }, system: { run: (f) => f(), runInterval: (f) => runs.push(f), runTimeout: (f) => f() }, EquipmentSlot: { Head: 'Head', Chest: 'Chest', Legs: 'Legs', Feet: 'Feet' }, ItemStack: function (id) { this.typeId = id; }, ActionFormData: Form, MessageFormData: Form, ModalFormData: Form });
  const menu = /MENU_ITEM = "([^"]+)"/.exec(src)[1];
  const go = async (...a) => { answers.length = forms.length = msgs.length = 0; answers.push(...a); use.forEach((f) => f({ source: players[0], itemStack: { typeId: menu } })); await new Promise((r) => setTimeout(r, 5)); return Object.keys(players[0].V).filter((k) => players[0].V[k]).map((k) => k.split('_').pop()).sort().join(); };
  return { go, ann: players[0], bob: players[1], forms, msgs, sent, tick: () => runs.forEach((f) => f()), spawn: (p) => spawn.forEach((f) => f({ initialSpawn: true, player: p })), menu, worn: () => Object.fromEntries(Object.entries(players[0].worn).map(([k, v]) => [k, v.typeId])) };
}

describe('the menu in the game', () => {
  const start = async (more = {}) => { const coat = (await read(coatFiles())).outfits[0], hair = (await read(hairFiles())).outfits[0]; const b = await build([pick(coat, { name: 'Coat' }), pick(hair, { name: 'Hair' }), pick(hair, { name: 'Hair 2' })], [], more); return { b, w: world(b.files) }; };
  it('one head and one outfit at a time, more with stacking', async () => {
    const { w } = await start();
    expect(await w.go('Heads', 'Hair')).toBe('show2');
    expect(await w.go('Outfits', 'Coat')).toBe('show1,show2');
    expect(await w.go('Heads', 'Hair 2')).toBe('show1,show3');
    await w.go('Settings', [true, false]);
    expect(await w.go('Heads', 'Hair')).toBe('show1,show2,show3');
    expect(await w.go('Heads', 'Hair')).toBe('show1,show3');
    expect(await w.go('Take off', 'Take off everything')).toBe('');
    expect(w.forms[0].b.map((t) => t.replace(/§./g, ''))).toEqual(['Settings', 'Take off', 'Heads', 'Outfits']);
  });
  it('armor slot mode and back, own armor goes to the bag', async () => {
    const { w, b } = await start();
    await w.go('Outfits', 'Coat');
    expect(await w.go('Settings', [false, true])).toBe('');
    w.ann.worn.Legs = { typeId: 'minecraft:iron_leggings' };
    await w.go('Outfits', 'Coat', 'Legs', 'Wear it');
    expect([w.worn().Legs, w.ann.bag[0].typeId]).toEqual([expect.stringMatching(new RegExp(`^${b.t}:o\\w+_legs$`)), 'minecraft:iron_leggings']);
    await w.go('Heads', 'Hair', 'Head');
    expect(Object.keys(w.worn())).toEqual(['Head']);
    w.ann.room = 0; w.ann.worn.Chest = { typeId: 'x:y' };
    await w.go('Outfits', 'Coat', 'Chest', 'Wear it');
    expect(w.worn().Chest).toBe('x:y');
    expect(await w.go('Settings', [false, false])).toBe('show1');
    expect(w.worn()).toEqual({ Chest: 'x:y' });
  });
  it('nothing is sent for players wearing nothing', async () => {
    const { w } = await start();
    for (let i = 0; i < 5; i++) w.tick();
    expect(w.sent.length).toBe(0);
    await w.go('Heads', 'Hair'); w.sent.length = 0;
    for (let i = 0; i < 5; i++) w.tick();
    expect(w.sent).toEqual(Array(5).fill('Ann'));
    await w.go('Take off'); w.sent.length = 0;
    for (let i = 0; i < 9; i++) w.tick();
    expect(w.sent.length).toBe(3);
  });
  it('the menu item is given once', async () => {
    const { w } = await start();
    w.spawn(w.bob); w.spawn(w.bob);
    expect(w.bob.bag.map((i) => i.typeId)).toEqual([w.menu]);
  });
  it('one kind only: no categories · Thai', async () => {
    const hair = (await read(hairFiles())).outfits[0], b = await build([pick(hair, { name: 'ผม "ยาว"' })], [], { lang: 'th', packName: 'ตู้ของฉัน' }), w = world(b.files);
    expect(await w.go('ผม "ยาว"')).toBe('show1');
    expect(w.forms[0].t).toBe('ตู้ของฉัน');
    expect(b.fileName).toBe('ตู้ของฉัน.mcaddon');
    expect(['RP', 'BP'].map((k) => J(b.files, new RegExp(`_${k}/manifest`)).header.name)).toEqual(['[เอาไว้เหนือแอดออนหัว/ชุด/ฟิก] ตู้ของฉัน', 'ตู้ของฉัน']);
  });
});
