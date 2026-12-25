/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */
// Selected outfits + player definitions → one .mcaddon
import JSZip from 'jszip';
import { toJson } from '../core/json.js';
import { encodePng } from '../core/texture.js';
import { uuid } from '../core/builder.js';
import { convertOutfit, armorAttachable, placesOf } from './convert.js';
import { mergePlayers, playerFiles } from './player.js';
import { menuScript } from './script.js';
import { GAME_TEXT, fill, noticeText } from './texts.js';
import { SLOTS, OWN_MARK } from './read.js';

/** A word of its own for this pack, so two converted packs never use the same names. */
export const newToken = () => 'na' + uuid().replace(/-/g, '').slice(0, 5);

/** Coat hanger, drawn here so the pack needs no picture of anyone's. */
export function hangerIcon(size) {
  const data = new Uint8ClampedArray(size * size * 4), s = size / 32;
  const near = (x, y, a, b, w) => { const [ax, ay] = a, [bx, by] = b, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))); return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) <= w; };
  const L = [[[16, 13], [4, 23]], [[16, 13], [28, 23]], [[4, 23], [28, 23]], [[16, 13], [16, 10]]];
  const on = (x, y, w) => L.some(([a, b]) => near(x, y, a, b, w)) || (Math.abs(Math.hypot(x - 16, y - 7) - 3.2) <= w && !(x < 16 && y > 7));
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = (i + 0.5) / s, y = (j + 0.5) / s, k = (j * size + i) * 4, c = on(x, y, 1.3) ? 245 : on(x, y, 2.4) ? 30 : null;
    if (c != null) data.set([c, c, c, 255], k);
  }
  return encodePng({ width: size, height: size, data });
}

/**
 * @param {{outfit:object, name:string, kind:'head'|'outfit', hide:string}[]} picks in menu order
 * @param {{from:string, entity:object, rcs:Map}[]} players
 * @param {{packName:string, lang:'th'|'en', state?:object, onProgress?:(p:number,msg:string)=>void}} opt state = ids of the last build, so the game updates the pack
 */
export async function buildOutfitPack(picks, players, { packName, lang, state, onProgress = () => {} }) {
  const text = GAME_TEXT[lang] || GAME_TEXT.th, name = String(packName || '').trim() || text.title;
  const st = { token: state?.token || newToken(), bp: state?.bp || uuid(), rp: state?.rp || uuid(), data: state?.data || uuid(), res: state?.res || uuid(), script: state?.script || uuid(), version: (Number(state?.version) || 0) + 1 };
  const token = st.token, BP = `${token}_BP/`, RP = `${token}_RP/`, menuItem = `${token}:menu`;
  const zip = new JSZip(), put = (p, d) => zip.file(p, d);
  const cats = ['head', 'outfit'].filter((k) => picks.some((p) => p.kind === k)), withCats = cats.length > 1;

  const units = [], list = [], itemTex = { [`${token}_menu`]: { textures: `textures/${token}/menu` } }, icons = new Map();
  const used = new Set(), closed = [], kept = new Map(); // license text → number of its folder
  // every item keeps the license it came with: on top of its files, next to them, and in licenses/
  const keep = (lic, what, dirs = []) => {
    if (!lic?.files.length) return;
    const key = lic.files.map((x) => x.text).join('\0');
    if (!kept.has(key)) { kept.set(key, kept.size + 1); for (const d of [BP, RP]) for (const [i, x] of lic.files.entries()) put(`${d}licenses/${kept.get(key)}/${i ? i + '_' : ''}${x.file}`, x.text); }
    for (const d of dirs) put(d + 'LICENSE.txt', lic.files[0].text);
    closed.push({ what, dir: `licenses/${kept.get(key)}/`, closed: lic.closed });
  };
  for (const [i, p] of picks.entries()) {
    onProgress((i / picks.length) * 0.7, p.name);
    const o = p.outfit, u = convertOutfit(o, { token, n: i + 1, hide: p.hide });
    let id = o.id;
    for (let k = 2; used.has(id); k++) id = `${o.id}_${k}`;
    used.add(id);
    units.push(u);
    const top = o.license?.header ? `/*\n${o.license.header}\n*/\n` : '';
    // render controllers and arms stay bare: with a comment on them the game drew no arm in first person
    for (const [path, d] of u.files) put(RP + path, typeof d === 'string' && /^(models|animations|animation_controllers)\/.*\.json$/.test(path) && !/arms\.geo\.json$/.test(path) ? top + d : d);
    keep(o.license, p.name, [`${RP}models/entity/${token}/${i + 1}/`, `${RP}textures/${token}/${i + 1}/`]);
    let icon = `${token}_menu`;
    if (o.icon) { icon = `${token}_${id}`; itemTex[icon] = { textures: `textures/${token}/icon_${id}` }; icons.set(`textures/${token}/icon_${id}.png`, o.icon); }
    const slots = {};
    for (const s of SLOTS) {
      const iid = (slots[s] = `${token}:${id}_${s}`);
      put(`${BP}items/${id}_${s}.json`, top + toJson({ format_version: '1.21.10', 'minecraft:item': { description: { identifier: iid, menu_category: { category: 'none' } }, components: { 'minecraft:icon': icon, 'minecraft:max_stack_size': 1, 'minecraft:display_name': { value: p.name }, 'minecraft:wearable': { slot: 'slot.armor.' + s, protection: 0 } } } }));
      put(`${RP}attachables/${id}_${s}.json`, top + toJson(armorAttachable(u, iid, s)));
    }
    list.push({ n: u.n, id, name: p.name, icon: itemTex[icon].textures, cat: withCats ? cats.indexOf(p.kind) : 0, places: placesOf(o, p.kind), slots });
  }
  for (const p of players) keep(p.license, p.from + ' (player.entity.json)');
  onProgress(0.75, 'player.entity.json');
  const base = mergePlayers(players), pl = playerFiles(base, units, token);
  for (const [path, d] of pl.files) put(RP + path, d);
  if (pl.seeThrough) put(RP + pl.seeThrough, encodePng({ width: 64, height: 64, data: new Uint8ClampedArray(64 * 64 * 4) }));

  put(`${BP}items/menu.json`, toJson({ format_version: '1.21.10', 'minecraft:item': { description: { identifier: menuItem, menu_category: { category: 'equipment' } }, components: { 'minecraft:icon': `${token}_menu`, 'minecraft:max_stack_size': 1, 'minecraft:display_name': { value: name } } } }));
  put(`${BP}scripts/main.js`, menuScript(list, { token, menuItem, cats: withCats ? cats.map((k) => text[k]) : [], text: { ...text, title: name, desc: undefined, item: undefined } }));
  put(`${RP}textures/item_texture.json`, toJson({ resource_pack_name: token, texture_name: 'atlas.items', texture_data: itemTex }));
  put(`${RP}textures/${token}/menu.png`, hangerIcon(32));
  for (const [p, d] of icons) put(RP + p, d);

  const v = [1, 0, st.version], header = (id) => ({ name, description: fill(text.desc, picks.length), uuid: id, version: v, min_engine_version: [1, 21, 10] });
  const from = [...new Set(picks.map((p) => p.outfit.from).concat(players.map((p) => p.from)))], notice = noticeText(from, closed), icon = hangerIcon(128);
  put(`${BP}manifest.json`, toJson({ format_version: 2, header: header(st.bp), modules: [{ type: 'data', uuid: st.data, version: v }, { type: 'script', language: 'javascript', uuid: st.script, version: v, entry: 'scripts/main.js' }], dependencies: [{ uuid: st.rp, version: v }, { module_name: '@minecraft/server', version: '1.10.0' }, { module_name: '@minecraft/server-ui', version: '1.2.0' }] }));
  put(`${RP}manifest.json`, toJson({ format_version: 2, header: header(st.rp), modules: [{ type: 'resources', uuid: st.res, version: v }], dependencies: [{ uuid: st.bp, version: v }] }));
  for (const d of [BP, RP]) { put(d + 'README.txt', notice); put(d + 'pack_icon.png', icon); }
  put(RP + OWN_MARK, toJson({ made_with: 'SleepyArmor Lite', token, outfits: list.map((o) => o.id) }));

  onProgress(0.85, 'zip');
  const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  onProgress(1, '');
  const file = name.replace(/[\\/:*?"<>|\u0000-\u001f§]+/g, '_').trim().slice(0, 60) || 'outfits';
  return { bytes, fileName: file + '.mcaddon', state: st, notes: base.notes.concat(pl.notes), count: picks.length };
}
