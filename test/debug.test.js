/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import JSZip from 'jszip';
import { molangError } from '../src/core/molang-check.js';
import { readAddon } from '../src/noarmor/read.js';
import { buildOutfitPack } from '../src/noarmor/pack.js';
import { LOG_STR, logText, logDetail } from '../src/debug.js';
import { WHY } from '../src/debug-why.js';
import { jsonProblem, placeIn } from '../src/core/json-place.js';
import { parseBedrockJson } from '../src/core/json.js';
import { scanAddon } from '../src/core/scanner.js';
import { NA_STR } from '../src/noarmor/page.js';
import { zipOf, coatFiles, hairFiles, playerFilesOf } from './fixtures/outfitAddon.js';

describe('formulas the game cannot read', () => {
  it('good ones pass', () => { for (const s of ['1', '-0.5', 'math.sin(q.anim_time * 90) * -0.09', 'v.a = 1; v.b = v.a ?? 0;', "q.is_item_name_any('slot.armor.head', 0, 'a:b') ? { v.x = 1; } : { v.x = -v.y; };", 'c.owning_entity -> v.tcos0', 'loop(3, { v.x = v.x + 1; });', 'return !v.a && (v.b >= 2.0);', 'Array.skins[v.count]', 't.x=1;return t.x;', '', 'math.pi', '(v.a > 1) ? 2']) expect([s, molangError(s)]).toEqual([s, null]); });
  it('broken ones do not', () => { for (const s of ['math.sin(query.anim_time * 90) * +0.09', '-0.0q+math.sin(query.anim_time * 90) * -0.01', 'math.sin(1', 'v.a = ;', '1 +', 'a b', '{ v.x = 1;', '1 # 2']) expect([s, !!molangError(s)]).toEqual([s, true]); });
});

describe('the log of what the site does', () => {
  const run = async (files, name = 'coat.mcaddon', opts = {}) => {
    const l = [], log = (...a) => l.push(a), r = await readAddon(name, files instanceof Uint8Array ? files : await zipOf(files), { log });
    if (r.outfits.length) { const x = await buildOutfitPack(r.outfits.map((outfit) => ({ outfit, name: outfit.name, kind: outfit.kind, hide: outfit.hide, system: true })), [], { packName: 'T', lang: 'th', log, ...opts }); l.zip = await JSZip.loadAsync(x.bytes); l.x = x; }
    return l;
  };
  const of = (l, level) => l.filter((x) => x[0] === level).map((x) => x[1]);
  it('ordinary work is white', async () => {
    const l = await run(hairFiles(), 'hair.mcpack');
    expect(of(l, 'i')).toEqual(expect.arrayContaining(['r_file', 'r_pack', 'r_outfit', 'b_start', 'b_outfit', 'b_item', 'b_done']));
    expect(of(l, 'e')).toEqual([]);
  });
  it('a broken file, a broken formula and a locked file are red', async () => {
    const f = hairFiles(); f['animations/x.json'] = '{ "a": '; f['animations/y.json'] = { format_version: '1.8.0', animations: { 'animation.t.y': { bones: { head: { position: { '0.5': [0, '2 * +1', 0] } } } } } };
    const l = await run(f);
    const e = l.filter((x) => x[0] === 'e');
    expect(e.map((x) => x.slice(1, 3))).toEqual([['r_bad_json', 'animations/x.json'], ['r_formula', 'animation.t.y']]);
    expect(e[0][3]).toMatchObject({ file: 'coat.mcaddon > animations/x.json', line: 1, col: 8, why: 'json_end' });
    expect(e[1][3]).toBe('head · position · 0.5 · Y');
    expect(e[1][5]).toMatchObject({ file: 'coat.mcaddon > animations/y.json', why: 'f_plus', text: '2 * +1', path: 'animations › animation.t.y › bones › head › position › 0.5 › 1' });
    expect(of(await run(new Uint8Array([1, 2, 3])), 'e')).toEqual(['refused_bad_zip']);
  });
  it('what is not certain is yellow', async () => {
    const l = await run(coatFiles());
    expect(of(l, 'w').length).toBeGreaterThan(0);
    expect(of(l, 'w').every((c) => /^[nip]_/.test(c))).toBe(true);
  });
  it('every line has its words in both languages', async () => {
    const codes = new Set([...(await run(coatFiles())), ...(await run(hairFiles())), ...(await run(coatFiles(), 'c', { oneMenu: true }))].map((x) => x[1]));
    expect(Object.keys(LOG_STR.th).sort()).toEqual(Object.keys(LOG_STR.en).sort());
    for (const c of codes) for (const g of ['th', 'en']) { expect([c, !!(LOG_STR[g][c] || NA_STR[g][c])]).toEqual([c, true]); expect(logText(g, c, 'A', 'B', 'C')).not.toMatch(/\{\d\}|undefined/); }
  });
  it('an item that is pressed to dress shows no model in the hand', async () => {
    const l = await run(coatFiles()), t = l.x.state.token, names = Object.keys(l.zip.files), press = l.x.items[0].id;
    expect(press).toBe('t:coat_head');
    for (const n of names.filter((p) => /attachables\/.*\.json$/.test(p))) expect(await l.zip.file(n).async('string')).not.toMatch(/"identifier":\s*"t:coat_/);
    expect(names.some((n) => n.startsWith(`${t}_1_RP/textures/item_texture`))).toBe(true);
    expect(of(l, 'i')).toContain('b_hand');
  });
});

it('both converted packs carry the SleepyShop picture', async () => {
  const r = await readAddon('hair.mcpack', await zipOf(hairFiles())), x = await buildOutfitPack(r.outfits.map((outfit) => ({ outfit, name: 'Hair', kind: 'head', hide: 'none', system: true })), [], { packName: 'T', lang: 'th' });
  const z = await JSZip.loadAsync(x.bytes), logo = [...fs.readFileSync(new URL('../src/assets/pack_icon.png', import.meta.url))];
  for (const d of ['BP', 'RP']) expect([...(await z.file(`${x.state.token}_${d}/pack_icon.png`).async('uint8array'))]).toEqual(logo);
});

it('no number is missing from a line', async () => {
  const l = [], log = (...a) => l.push(a), r = await readAddon('hair.mcpack', await zipOf(hairFiles()), { log });
  await buildOutfitPack(r.outfits.map((outfit) => ({ outfit, name: 'Hair', kind: 'head', hide: 'none', system: true })), [], { packName: 'T', lang: 'en', log });
  for (const x of l) for (const m of (LOG_STR.en[x[1]] || '').matchAll(/\{(\d)\}/g)) expect([x[1], x[2 + +m[1]] === undefined || x[2 + +m[1]] === '']).toEqual([x[1], false]);
});

describe('where it is and why', () => {
  const full = (x) => { for (const g of ['th', 'en']) { const k = logDetail(g, x[1], x.slice(2)).map((d) => d[0]); expect([x[1], ['file', 'why', 'fix'].filter((n) => !k.includes(n))]).toEqual([x[1], []]); } };
  const read = async (files, name = 'a.mcaddon') => { const l = []; await readAddon(name, await zipOf(files), { log: (...a) => l.push(a) }); return l.filter((x) => x[0] !== 'i'); };
  it('finds the line of a broken JSON, whatever is wrong', () => {
    const at = (t) => { const p = jsonProblem('f', t, new Error('x')); return [p.why, p.line, p.col]; };
    expect(at('{\n  "a": 1\n  "b": 2\n}')).toEqual(['json_comma', 3, 3]);
    expect(at('// hi\n{ "a" 1 }')).toEqual(['json_colon', 2, 7]);
    expect(at('{ a: 1 }')).toEqual(['json_key', 1, 3]);
    expect(at('{ "a": "b\n" }')).toEqual(['json_string', 1, 8]);
    expect(at('{ "a": "\\q" }')).toEqual(['json_escape', 1, 9]);
    expect(at('{ "a": 01 }')).toEqual(['json_value', 1, 8]);
    expect(at('{} }')).toEqual(['json_extra', 1, 4]);
    expect(at('')).toEqual(['json_empty', 1, 1]);
    expect(at('{ "a": [1, 2 ')[0]).toBe('json_end');
  });
  it('agrees with the reader on what is broken', () => {
    for (const t of ['{"a":[1,2,],}', '/* x */{"a":-1.5e3}', '[true,null,"\\u0041"]', '{"a":1,,}', '{"a":.5}', '{"a":tru}', '[1 2]', '{"a":"x",}//e', '"a"', '{"a":1}}']) {
      let ok = true; try { parseBedrockJson(t); } catch { ok = false; }
      expect([t, jsonProblem('f', t, 'x').line === undefined]).toEqual([t, ok]);
    }
  });
  it('finds a value by its path, escaped names too', () => expect(placeIn('f', '{\n "\\u0061": [0,\n  {"b": "x"}]}', ['a', 1, 'b'], 'x')).toEqual({ file: 'f', line: 3, col: 9, path: 'a › 1 › b', text: 'x' }));
  it('says why a formula is broken', () => { for (const [s, w] of [['1 * +2', 'f_plus'], ['0.0q+1', 'f_number'], ['1 # 2', 'f_char'], ["'a", 'f_quote'], ['math.sin(1', 'f_end'], ['a b', 'f_join'], ['1)', 'f_close'], ['1 * * 2', 'f_token']]) expect([s, molangError(s).why]).toEqual([s, w]); });
  it('every doubt and every error of a converted add-on has file, reason and fix', async () => {
    const f = coatFiles(), key = Object.keys(f).find((p) => /attachables\//.test(p)), d = f[key]['minecraft:attachable'].description;
    Object.assign(d, { animations: { ...d.animations, gone: 'animation.x.gone' }, textures: { ...d.textures, more: 'textures/x/gone' }, geometry: { ...d.geometry, spare: 'geometry.x.gone' }, scripts: { ...d.scripts, scale: '1.2' }, particle_effects: { a: 'x:y' } });
    f['x/broken.json'] = '{ "a" 1 }';
    const l = await read(f), codes = l.map((x) => x[1]);
    expect(codes).toEqual(expect.arrayContaining(['r_bad_json', 'i_no_animation', 'i_no_texture', 'i_no_geometry', 'i_scale', 'i_effects']));
    l.forEach(full);
    expect(l.find((x) => x[1] === 'i_no_animation')[3]).toMatchObject({ file: `a.mcaddon > ${key}`, line: expect.any(Number), path: 'minecraft:attachable › description › animations › gone', text: 'animation.x.gone' });
  });
  it('a script that stays behind says so with its true reason', async () => {
    const s = { 'scripts/main.js': 'x' }, one = (l) => l.find((x) => /script/.test(x[1]));
    expect(one(await read({ ...playerFilesOf({ identifier: 'minecraft:player' }), ...s }))[1]).toBe('n_script_stay');
    expect(one(await read({ ...s, 'a.json': {} })).at(-1)).toMatchObject({ file: 'a.mcaddon > scripts/main.js', why: 'script_alone' });
    const c = hairFiles(); expect(one(await read({ ...c, ...s }))[1]).toBe('n_script');
  });
  it('junk left by a Mac is no error', async () => expect((await scanAddon('m.zip', await zipOf({ ...hairFiles(), '__MACOSX/items/._a.json': 'Mac' }))).trouble).toEqual([]));
  it('so has every line of the other page', async () => {
    const f = hairFiles(), key = Object.keys(f).find((p) => /attachables\//.test(p));
    f[key]['minecraft:attachable'].description.textures.default = 'textures/x/gone'; f['models/bad.json'] = '{ "a" 1 }';
    const r = await scanAddon('b.mcpack', await zipOf(f));
    expect(r.trouble.map((x) => x[1])).toEqual(expect.arrayContaining(['r_bad_json', 'l_no_tex']));
    r.trouble.forEach(full);
  });
  it('both languages know the same reasons, and every code of a doubt has one', () => {
    expect(Object.keys(WHY.th)).toEqual(Object.keys(WHY.en));
    const calm = /^n_(license|own_pack|bad_json|script_stay)/;
    for (const k of Object.keys(NA_STR.th).filter((k) => /^([nip]_|refused_)/.test(k) && !calm.test(k))) expect([k, WHY.th[k]?.length]).toEqual([k, 2]);
  });
});
