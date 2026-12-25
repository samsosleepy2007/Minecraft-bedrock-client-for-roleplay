/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */
import { readAddon } from './read.js';
import { buildOutfitPack } from './pack.js';
import { encodePng, downscale } from '../core/texture.js';

const outfits = new Map(), players = new Map();
let uid = 0, doing = '';

self.onmessage = async ({ data: msg }) => {
  const send = (m, t) => self.postMessage(m, t || []), log = (...a) => send({ type: 'log', a });
  try {
    if (msg.type === 'read') {
      for (const [i, f] of msg.files.entries()) {
        doing = f.name;
        send({ type: 'progress', p: i / msg.files.length, msg: f.name });
        const r = await readAddon(f.name, f.buffer, { log }), fid = 'f' + ++uid;
        if (r.player) players.set(fid, r.player);
        const list = r.outfits.map((o, k) => { const key = `${fid}.${k}`; outfits.set(key, o); return { key, id: o.id, name: o.name, ids: o.ids, slots: o.slots, kind: o.kind, hide: o.hide, issues: o.issues, closed: !!o.license?.closed, icon: o.icon || null }; });
        send({ type: 'file', file: { id: fid, name: r.name, refused: r.refused, notes: r.notes, player: !!r.player, system: r.system && { has: r.system.has, molang: r.system.molang, menu: r.system.menu, only: r.system.only, people: Object.keys(r.system.people).length > 0 }, outfits: list } });
      }
      send({ type: 'read-done' });
    } else if (msg.type === 'forget') {
      players.delete(msg.id);
      for (const k of [...outfits.keys()]) if (k.startsWith(msg.id + '.')) outfits.delete(k);
    } else if (msg.type === 'look') {
      const o = outfits.get(msg.key);
      if (!o?.image) return send({ type: 'look', key: msg.key, geo: null });
      const big = Math.max(o.image.width, o.image.height), img = big > 512 ? downscale(o.image, 512 / big, { alphaMode: 'emissive' }) : o.image;
      const flat = { width: img.width, height: img.height, data: new Uint8ClampedArray(img.data) };
      for (let i = 3; i < flat.data.length; i += 4) flat.data[i] = flat.data[i] > 8 ? 255 : 0;
      send({ type: 'look', key: msg.key, geo: o.main, png: encodePng(flat) });
    } else if (msg.type === 'build') {
      const picks = msg.picks.map((p) => ({ ...p, outfit: outfits.get(p.key) })).filter((p) => p.outfit);
      const r = await buildOutfitPack(picks, msg.players.map((id) => players.get(id)).filter(Boolean), { packName: msg.packName, lang: msg.lang, state: msg.state, oneMenu: msg.oneMenu, log, onProgress: (p, m) => { doing = String(m || ''); send({ type: 'progress', p, msg: m }); } });
      send({ type: 'built', ...r }, [r.bytes.buffer]);
    }
  } catch (e) {
    log('e', 'failed', String(e?.message || e), { file: doing || msg.packName || '', path: msg.type, raw: String(e?.stack || e).split('\n').slice(0, 8).join('\n') });
    send({ type: 'error', message: String(e?.message || e) });
  }
};
