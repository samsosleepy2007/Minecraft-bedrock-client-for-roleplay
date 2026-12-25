/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */
import { describe, it, expect } from 'vitest';
import JSZip from 'jszip';
import { molangError } from '../src/core/molang-check.js';
import { readAddon } from '../src/noarmor/read.js';
import { buildOutfitPack } from '../src/noarmor/pack.js';
import { LOG_STR, logText } from '../src/debug.js';
import { NA_STR } from '../src/noarmor/page.js';
import { zipOf, coatFiles, hairFiles } from './fixtures/outfitAddon.js';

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
    expect(l.filter((x) => x[0] === 'e').map((x) => x.slice(1, 4))).toEqual([['r_bad_json', 'animations/x.json', expect.any(String)], ['r_formula', 'animation.t.y', 'head · position · 0.5']]);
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

it('no number is missing from a line', async () => {
  const l = [], log = (...a) => l.push(a), r = await readAddon('hair.mcpack', await zipOf(hairFiles()), { log });
  await buildOutfitPack(r.outfits.map((outfit) => ({ outfit, name: 'Hair', kind: 'head', hide: 'none', system: true })), [], { packName: 'T', lang: 'en', log });
  for (const x of l) for (const m of (LOG_STR.en[x[1]] || '').matchAll(/\{(\d)\}/g)) expect([x[1], x[2 + +m[1]] === undefined || x[2 + +m[1]] === '']).toEqual([x[1], false]);
});
