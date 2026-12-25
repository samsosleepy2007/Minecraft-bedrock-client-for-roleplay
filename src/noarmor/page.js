/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */
import { crashAt } from '../core/crash.js';
export const NA_STR = {
  th: {
    title: 'แปลงแอดออนให้ใส่ชุดได้ ไม่ต้องใช้ช่องเกราะ', sub: 'ใส่ได้หลายไฟล์ รวมเป็นแพ็กเดียวให้ · ทำในเครื่องคุณ ไม่อัปโหลดไฟล์',
    s1: 'ใส่ไฟล์', s2: 'ชุดที่พบ', s3: 'ผลตรวจ', tap: 'แตะเพื่อเลือกไฟล์ หรือลากมาวาง', types: '.mcaddon · .mcpack · .zip (หลายไฟล์ได้)', reading: 'กำลังอ่าน…',
    noFiles: 'ยังไม่มีไฟล์', noOutfits: 'ใส่ไฟล์ก่อน แล้วชุดจะขึ้นที่นี่', pickAll: 'เลือกทั้งหมด', pickNone: 'ไม่เลือกเลย', remove: 'เอาไฟล์ออก',
    filePlayer: 'มีไฟล์แก้ตัวผู้เล่น จะรวมให้', fileOutfits: '{0} ชุด', kind: 'หมวด', head: 'หัว', outfit: 'ชุด', hide: 'ซ่อนสกิน', hide_none: 'ไม่ซ่อน', hide_head: 'ซ่อนหัว', hide_all: 'ซ่อนทั้งตัว', nameLabel: 'ชื่อในเกม', more: 'ตั้งค่าชุดนี้',
    ok: 'รวมได้', maybe: 'อาจเพี้ยน', no: 'รวมไม่ได้', checkEmpty: 'ใส่ไฟล์แล้วจะบอกตรงนี้ว่าอะไรรวมได้ อะไรมีปัญหา',
    packName: 'ชื่อแพ็ก', packDefault: 'ตู้เสื้อผ้า', build: 'แปลงชุด', building: 'กำลังแปลง…', needPick: 'เลือกชุดอย่างน้อย 1 ชุด', count: '{0} ชุดในแพ็กนี้', many: 'แนะนำไม่เกิน 30 ชุดต่อแพ็ก ยิ่งเยอะเกมยิ่งโหลดนาน',
    done: 'เสร็จแล้ว', again: 'ดาวน์โหลดอีกครั้ง', share: 'ส่งเข้า Minecraft',
    how: 'วิธีใช้ในเกม', how1: 'เปิดไฟล์ .mcaddon ด้วย Minecraft แล้วเปิดทั้ง Behavior Pack และ Resource Pack ในโลก', how2: 'ชุดไม่ถูกแจกให้ใครเอง หยิบไอเทมจากคลังโหมดสร้างสรรค์หรือใช้คำสั่ง /give แล้วกดใช้: ไอเทมของชุด กดใส่ กดอีกครั้งถอด ส่วนไอเทมไม้แขวนเสื้อเปิดเมนูให้เลือกชุด', oneMenu: 'รวมทุกชุดในเมนูเดียว', oneMenuNote: 'ถ้าไม่ติ๊ก จะแยกตามแอดออน: มีเมนูเดิมก็ใช้เมนูเดิม มีชุดเดียวเป็นไอเทมกดใส่ มีหลายชุดทำเมนูให้', gives: 'ไม่แจกให้ใครเอง หยิบจากคลังโหมดสร้างสรรค์ หรือใช้คำสั่งนี้', givesOwn: 'ใช้เมนูและการแจกของสคริปต์เดิม ไม่มีไอเทมเพิ่ม', isMenu: 'เมนู', isItem: 'กดใส่', copy: 'คัดลอกคำสั่ง', copied: 'คัดลอกแล้ว', setGive: 'ตั้งค่าใส่ซ้อนกันหรือโหมดช่องเกราะ', how3: 'ในรายการ Resource Pack ให้เอาแพ็กที่ขึ้นต้นว่า [เอาไว้เหนือแอดออนหัว/ชุด/ฟิก] ไว้บนสุด', how4: 'แอดออนชุดเดิมไม่ต้องลงแล้ว ส่วนแอดออนที่มีไฟล์แก้ตัวผู้เล่นยังต้องลงไว้ใต้แพ็กนี้', how5: 'ถ้าชุดไม่ขึ้นเพราะทับกับแอดออนอื่น เปิด "โหมดใส่ช่องเกราะ" ในตั้งค่าของเมนู',
    rights: 'โมเดลเป็นของผู้สร้างเดิม ขออนุญาตก่อนแจกหรือนำขึ้นเซิร์ฟเวอร์',
    refused_locked: 'ไฟล์เข้ารหัสไว้ เปิดไม่ได้', refused_bad_zip: 'ไฟล์เสียหรือไม่ใช่แอดออน',
    sys: 'เอาระบบเดิมมาด้วย', sys_script: 'สคริปต์', sys_functions: 'ฟังก์ชัน', sys_world: 'มอนสเตอร์ บล็อก และตัวควบคุม', sys_on: 'เอาระบบเดิมมาด้วย ({0}) สคริปต์เดิมจะเห็นชุดที่เลือกในเมนูเหมือนใส่เกราะ', sys_own: 'มีเมนูของตัวเอง ใช้ไอเทมเมนูเดิม และแจกตามสคริปต์เดิม', sys_merged: 'สคริปต์เดิมมีแค่เมนูใส่ชุด จึงรวมเข้าเมนูเดียวให้ ไม่มีไอเทมเมนูซ้ำ', sys_people: 'ชุดนี้ล็อกไว้ให้เฉพาะบางชื่อผู้เล่น ล็อกนี้ยังอยู่หลังแปลง', sys_molang: 'ระบบเดิมบางส่วนเช็กเกราะด้วยสูตรของเกม ส่วนนั้นจะไม่เห็นชุดที่ใส่แบบไม่ใช้ช่องเกราะ', sys_packs: 'ไฟล์นี้มีแพ็กระบบเดิมเพิ่ม {0} แพ็ก ต้องเปิดให้ครบ และเอาแอดออนต้นฉบับออกจากโลก', how6: 'ถ้าเอาระบบเดิมมาด้วย ให้เปิดแพ็กที่ขึ้นต้นว่า [ระบบเดิม] ให้ครบทุกแพ็ก และเอาแอดออนต้นฉบับออก ไม่อย่างนั้นสคริปต์จะทำงานซ้อนกัน',
    n_script_stay: 'ต้องลงแอดออนนี้ไว้เหมือนเดิม สคริปต์เดิมจึงยังทำงานครบ',
    n_script: 'สคริปต์เดิม (สกิล เมนู) ไม่ได้ย้ายมาด้วย', n_own_pack: 'เป็นแพ็กจากเว็บนี้ จะรวมส่วนตัวผู้เล่นให้ใช้คู่กันได้ ถ้าอยากรวมชุดเป็นแพ็กเดียวให้ใส่ไฟล์ต้นฉบับ', n_license_file: 'มี licence ของเดิม แนบไปกับไอเทมให้แล้ว อ่านก่อนใช้: {0}', n_license_closed: 'ติด licence ของ SamSoSleepy: ใช้เล่นได้ แต่ห้ามแก้ แจก หรือขาย licence เดิมยังอยู่กับไอเทมนี้', closed: 'licence จำกัด', n_bad_json: 'มีไฟล์ที่อ่านไม่ออก {0} ไฟล์',
    n_other_slot: 'ไม่ใช่ช่องหัว ตัว ขา เท้า ข้ามไว้: {0}', n_no_attachable: 'ไม่มีโมเดล ข้ามไว้: {0}', n_no_model: 'ไม่พบโมเดลในไฟล์: {0}', n_no_picture: 'ไม่พบรูปของโมเดล: {0}', n_no_outfit: 'ไม่พบชุดที่ใส่ได้ในไฟล์นี้', n_no_attachables: 'ไฟล์นี้ไม่มีชุด',
    i_binding: 'โมเดลผูกกับมือหรือกระดูกแบบพิเศษ ตำแหน่งอาจเลื่อน', i_bind_pose: 'โมเดลแบบเก่ามาก ท่าอาจเอียง', i_geo_parent: 'โมเดลต่อยอดจากของเกม บางส่วนอาจหาย', i_no_geometry: 'โมเดลสำรองหายไป: {0}', i_no_texture: 'รูปบางใบหายไป: {0}', i_no_animation: 'อนิเมชันหายไป: {0}', i_scale: 'ชุดย่อขยายตัวเองด้วยสูตร ขนาดอาจไม่เท่าเดิม', i_effects: 'เอฟเฟกต์และเสียงไม่ได้ย้ายมาด้วย', i_context: 'ใช้ค่าที่มีเฉพาะตอนใส่เกราะ บางท่าอาจต่างไป', i_picture_format: 'อ่านรูปไม่ได้ เลยเดาการซ่อนสกินไม่ได้: {0}', i_material: 'ใช้วัสดุพิเศษ ต้องลงแอดออนเดิมไว้ด้วย: {0}',
    p_clash: 'ชื่อชนกับอีกแอดออน ใช้ของไฟล์แรก: {0}', p_script_block: 'สูตรบางส่วนรวมไม่ได้', p_draws_player: 'แอดออนนี้วาดตัวผู้เล่นเอง อาจซ้อนกับชุด', p_second_player: 'รวมกับแอดออนตัวผู้เล่นอีกไฟล์แล้ว ลองในเกมก่อนใช้จริง', p_no_first_person: 'มุมมองบุคคลที่ 1 จะไม่เห็นแขนของชุด', p_skin_stays: 'ซ่อนสกินไม่ได้เพราะแอดออนวาดตัวเอง: {0}',
  },
  en: {
    title: 'Wear add-on outfits without armor slots', sub: 'Add several files, get one pack · runs on your device, nothing is uploaded',
    s1: 'Add files', s2: 'Outfits found', s3: 'Check', tap: 'Tap to choose files, or drop them here', types: '.mcaddon · .mcpack · .zip (multiple allowed)', reading: 'Reading…',
    noFiles: 'No files yet', noOutfits: 'Add a file and its outfits appear here', pickAll: 'Select all', pickNone: 'Select none', remove: 'Remove file',
    filePlayer: 'Changes the player: will be merged', fileOutfits: '{0} outfit(s)', kind: 'Category', head: 'Head', outfit: 'Outfit', hide: 'Hide skin', hide_none: 'Keep skin', hide_head: 'Hide head', hide_all: 'Hide all', nameLabel: 'Name in game', more: 'Outfit settings',
    ok: 'Works', maybe: 'May look off', no: 'Cannot be used', checkEmpty: 'After you add files, this shows what works and what does not',
    packName: 'Pack name', packDefault: 'Wardrobe', build: 'Convert', building: 'Converting…', needPick: 'Select at least one outfit', count: '{0} outfit(s) in this pack', many: 'Best kept under 30 outfits per pack: more take longer to load',
    done: 'Done', again: 'Download again', share: 'Send to Minecraft',
    how: 'How to use it in the game', how1: 'Open the .mcaddon with Minecraft, then turn on both the behavior pack and the resource pack in your world', how2: 'Nothing is handed out. Take the item from the creative inventory or use /give, then use it: an outfit item puts the outfit on, and off again. A coat hanger item opens a menu of outfits', oneMenu: 'Put every outfit in one menu', oneMenuNote: 'Off: each add-on on its own. Its own menu if it has one, an item to put on if it holds one outfit, a new menu if it holds several', gives: 'Nothing is handed out. Take it from the creative inventory, or use this command', givesOwn: 'Dressing and handing out stay with the original scripts, no item is added', isMenu: 'Menu', isItem: 'Outfit', copy: 'Copy command', copied: 'Copied', setGive: 'Stacking and armor slot mode', how3: 'In the resource pack list, keep the pack whose name starts with [Keep above head/outfit/physics add-ons] at the top', how4: 'The original outfit add-ons are no longer needed. Add-ons that change the player must stay installed, below this pack', how5: 'If an outfit does not show because of another add-on, turn on "Armor slot mode" in the menu settings',
    rights: 'Models belong to their creators. Ask before you share the pack or put it on a server',
    refused_locked: 'Encrypted file, cannot be opened', refused_bad_zip: 'Broken file or not an add-on',
    sys: 'Bring its original systems', sys_own: 'Has its own menu: its own item, handed out by its own script', sys_merged: 'Its script is only a dressing menu, so it is merged into one menu: no second menu item', sys_people: 'Only certain player names may wear this outfit. That stays after converting', sys_script: 'scripts', sys_functions: 'functions', sys_world: 'mobs, blocks and controllers', sys_on: 'Its original systems come along ({0}). Its scripts see an outfit chosen in the menu as worn armor', sys_molang: 'Some of its systems check armor with game formulas. Those will not see outfits worn without armor slots', sys_packs: 'This file holds {0} more pack(s) with the original systems. Turn all of them on and remove the original add-on from the world', how6: 'If you bring the original systems, turn on every pack whose name starts with [Original] and remove the original add-on, or its scripts run twice',
    n_script_stay: 'Keep this add-on installed, so its scripts go on working',
    n_script: 'Its scripts (skills, menus) are not carried over', n_own_pack: 'A pack from this site: its player part is merged so both work together. To get one pack, add the original files instead', n_license_file: 'It comes with a license, kept with the item. Read it first: {0}', n_license_closed: 'Under SamSoSleepy’s license: fine to play with, not to edit, share or sell. The license stays with this item', closed: 'Restricted license', n_bad_json: '{0} file(s) could not be read',
    n_other_slot: 'Not worn on head, chest, legs or feet, skipped: {0}', n_no_attachable: 'No model, skipped: {0}', n_no_model: 'Model missing from the file: {0}', n_no_picture: 'Model picture missing: {0}', n_no_outfit: 'No wearable outfit in this file', n_no_attachables: 'There are no outfits in this file',
    i_binding: 'The model is tied to a hand or bone in a special way, it may sit elsewhere', i_bind_pose: 'Very old model format, the pose may tilt', i_geo_parent: 'Builds on a model of the game, parts may be missing', i_no_geometry: 'A spare model is missing: {0}', i_no_texture: 'A picture is missing: {0}', i_no_animation: 'An animation is missing: {0}', i_scale: 'The outfit resizes itself, its size may differ', i_effects: 'Effects and sounds are not carried over', i_context: 'Reads values that only exist for worn armor, some poses may differ', i_picture_format: 'Picture unreadable, so hiding the skin could not be guessed: {0}', i_material: 'Uses a custom material, keep the original add-on installed: {0}',
    p_clash: 'Same name as in another add-on, the first file wins: {0}', p_script_block: 'Some formulas could not be merged', p_draws_player: 'This add-on draws the player itself, it may overlap the outfit', p_second_player: 'Merged with another add-on that changes the player, try it in the game first', p_no_first_person: 'The outfit’s arms will not show in first person', p_skin_stays: 'The skin cannot be hidden, the add-on draws it: {0}',
  },
};
const FATAL = new Set(['no_attachable', 'no_model', 'no_picture', 'no_outfit', 'no_attachables', 'other_slot']);
const MILD = new Set(['effects', 'no_animation']);
const LOOK_LIMIT = 40;

export function createOutfitsPage(ctx) {
  const { esc, icon, store } = ctx;
  const s = { files: [], picked: new Set(), noSys: new Set(), set: {}, open: null, busy: false, progress: null, result: null, looks: {}, name: store.get('naName', ''), howOpen: false, oneMenu: false };
  const t = (k, ...a) => (NA_STR[ctx.lang()][k] ?? k).replace(/\{(\d)\}/g, (_, i) => a[i] ?? '');
  let worker = null;
  const post = (m, tr) => {
    if (!worker) { worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); worker.onmessage = ({ data }) => onMessage(data); worker.onerror = (e) => { ctx.log('e', 'worker', e?.message || '', crashAt(e)); s.busy = false; s.progress = null; ctx.toast(t('refused_bad_zip')); ctx.render(); }; }
    worker.postMessage(m, tr || []);
  };
  const all = () => s.files.flatMap((f) => f.outfits);
  const brings = (f) => !!f.system && !s.noSys.has(f.id);
  const hasMenu = () => s.files.some((f) => brings(f) && f.system.menu && f.outfits.some((o) => s.picked.has(o.key)));
  const merged = (f) => brings(f) && f.system.only && s.oneMenu;
  const conf = (o) => ({ name: o.name, kind: o.kind, hide: o.hide, ...s.set[o.key] });

  function onMessage(m) {
    if (m.type === 'log') return ctx.log(...m.a);
    if (m.type === 'progress') { s.progress = m; ctx.progress(m.p, m.msg); return; }
    if (m.type === 'file') {
      const known = new Set(all().map((o) => o.id));
      for (const o of m.file.outfits) { if (o.icon) { o.iconUrl = URL.createObjectURL(new Blob([o.icon], { type: 'image/png' })); delete o.icon; } if (!known.has(o.id)) s.picked.add(o.key); }
      s.files.push(m.file);
      for (const o of m.file.outfits) if (Object.keys(s.looks).length < LOOK_LIMIT) { s.looks[o.key] = 'wait'; post({ type: 'look', key: o.key }); }
    } else if (m.type === 'read-done') { s.busy = false; s.progress = null; }
    else if (m.type === 'look') { draw(m); return; }
    else if (m.type === 'built') {
      s.busy = false; s.progress = null;
      store.set('naState:' + packName(), m.state);
      if (s.result) URL.revokeObjectURL(s.result.url);
      const blob = new Blob([m.bytes], { type: 'application/octet-stream' });
      s.result = { blob, url: URL.createObjectURL(blob), fileName: m.fileName, notes: m.notes, count: m.count, carried: m.carried.length, items: m.items, menuItem: m.menuItem, version: m.state.version };
      ctx.render();
      document.getElementById('na-dl')?.click();
      document.getElementById('na-result')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    } else if (m.type === 'error') { s.busy = false; s.progress = null; ctx.toast(m.message); }
    ctx.render();
  }
  async function draw(m) {
    const { renderModel } = await import('../preview3d.js').catch(() => ({ renderModel: async () => null }));
    const url = m.geo && (await renderModel(m.geo, m.png, { trim: true }).catch((e) => { const f = s.files.find((x) => x.outfits.some((o) => o.key === m.key)); ctx.log('w', 'no_preview', String(e?.message || e), { file: f?.name || '', path: f?.outfits.find((o) => o.key === m.key)?.ids.join(', '), raw: String(e?.stack || e).split('\n').slice(0, 6).join('\n') }); return null; }));
    if (!all().some((o) => o.key === m.key)) return url && URL.revokeObjectURL(url);
    s.looks[m.key] = url || null;
    ctx.render();
  }
  const packName = () => s.name.trim() || t('packDefault');

  async function addFiles(files) {
    if (!files.length || s.busy) return;
    ctx.log('i', 'ui_files', files.length);
    s.busy = true;
    s.result = null;
    ctx.render();
    ctx.progress(0, t('reading'));
    const list = [];
    for (const f of files) list.push({ name: f.name, buffer: await f.arrayBuffer() });
    post({ type: 'read', files: list }, list.map((x) => x.buffer));
  }
  function build() {
    const picks = s.files.flatMap((f) => f.outfits.map((o) => [o, brings(f)])).filter(([o]) => s.picked.has(o.key)).map(([o, system]) => ({ key: o.key, system, ...conf(o), name: conf(o).name.trim() || o.name }));
    if (!picks.length) return ctx.toast(t('needPick'));
    s.busy = true;
    s.result = null;
    ctx.render();
    ctx.progress(0, t('building'));
    post({ type: 'build', picks, players: s.files.filter((f) => f.player).map((f) => f.id), packName: packName(), lang: ctx.lang(), oneMenu: s.oneMenu, state: store.get('naState:' + packName(), null) });
  }

  function report() {
    const lines = [], fine = [], clean = (l) => [...new Set(l)];
    for (const f of s.files) {
      if (f.refused) { lines.push(['no', f.name, [t('refused_' + f.refused)]]); continue; }
      const bad = f.notes.filter((n) => FATAL.has(n.code)), rest = f.notes.filter((n) => !FATAL.has(n.code)).map((n) => t(n.code === 'script' && f.player && !f.outfits.length ? 'n_script_stay' : 'n_' + n.code, n.detail));
      if (f.system) rest.unshift(...(merged(f) ? [t('sys_merged')] : brings(f) ? [t('sys_on', f.system.has.map((k) => t('sys_' + k)).join(' · '))].concat(f.system.menu && !s.oneMenu ? [t('sys_own')] : [], f.system.molang ? [t('sys_molang')] : []) : [t('n_script')]), ...(f.system.people ? [t('sys_people')] : []));
      if (f.player) lines.push(['ok', f.name, clean([t('filePlayer'), ...rest])]);
      const good = [];
      const byCode = new Map();
      for (const n of bad) byCode.set(n.code, (byCode.get(n.code) || new Set()).add(n.detail || ''));
      for (const o of f.outfits) {
        if (!s.picked.has(o.key)) continue;
        const why = o.issues.map((i) => t('i_' + i.code, i.detail));
        if (o.issues.some((i) => !MILD.has(i.code))) lines.push(['maybe', conf(o).name, clean(why)]);
        else good.push([conf(o).name, why]);
      }
      const why = clean(good.flatMap((g) => g[1]).concat(f.player ? [] : rest));
      if (good.length && !why.length) fine.push(...good.map((g) => g[0]));
      else if (good.length) lines.push(['ok', good.length > 3 ? `${f.name} · ${t('fileOutfits', good.length)}` : good.map((g) => g[0]).join(', '), why]);
      if (bad.length) lines.push(['no', f.name, [...byCode].map(([c, d]) => t('n_' + c, [...d].join(' · ')))]);
      else if (!good.length && !f.player && rest.length && !f.outfits.length) lines.push(['no', f.name, rest]);
    }
    if (fine.length) lines.push(['ok', fine.length > 1 ? t('fileOutfits', fine.length) : fine[0], fine.length > 1 ? [fine.join(', ')] : []]);
    for (const n of s.result?.notes || []) lines.push(['maybe', n.from || packName(), [t('p_' + n.code, n.detail)]]);
    const order = { no: 0, maybe: 1, ok: 2 };
    return lines.sort((a, b) => order[a[0]] - order[b[0]]);
  }

  const seg = (o, key, options, cur) => `<div class="mini" role="radiogroup" aria-label="${t(key)}">${options.map((v) => `<button type="button" role="radio" aria-checked="${v === cur}" class="${v === cur ? 'on' : ''}" data-na-set="${key}" data-key="${esc(o.key)}" data-v="${v}">${t(key === 'hide' ? 'hide_' + v : v)}</button>`).join('')}</div>`;
  function outfitCard(o) {
    const c = conf(o), on = s.picked.has(o.key), look = s.looks[o.key], open = s.open === o.key;
    const img = look && look !== 'wait' ? look : o.iconUrl;
    const level = o.issues.some((i) => !MILD.has(i.code)) ? 'maybe' : 'ok';
    return `<div class="fit ${on ? 'on' : ''}" data-fit="${esc(o.key)}">
      <label class="fitmain"><input type="checkbox" class="ck" data-na-pick="${esc(o.key)}" ${on ? 'checked' : ''}>
        <span class="fitpic">${img ? `<img src="${img}" alt="">` : icon.hanger}</span>
        <span class="fitname">${esc(c.name)}</span>
        <span class="fittags"><i>${t(c.kind)}</i>${c.hide !== 'none' ? `<i>${t('hide_' + c.hide)}</i>` : ''}${o.closed ? `<i class="lic">${t('closed')}</i>` : ''}${level === 'maybe' ? `<i class="maybe">${t('maybe')}</i>` : ''}</span></label>
      <button type="button" class="fitmore ${open ? 'rot' : ''}" data-na-open="${esc(o.key)}" aria-expanded="${open}" aria-label="${t('more')}: ${esc(c.name)}">${icon.chev}</button>
      ${open ? `<div class="fitset">
        <label class="stack">${t('nameLabel')}<input type="text" maxlength="60" data-na-name="${esc(o.key)}" value="${esc(c.name)}"></label>
        <div class="stack"><span>${t('kind')}</span>${seg(o, 'kind', ['head', 'outfit'], c.kind)}</div>
        <div class="stack"><span>${t('hide')}</span>${seg(o, 'hide', ['none', 'head', 'all'], c.hide)}</div></div>` : ''}
    </div>`;
  }

  function gives() {
    const { items, menuItem } = s.result, row = (tag, name, id) => `<li><span>${esc(name)}${tag ? ` <i>${tag}</i>` : ''}<code>/give @s ${esc(id)}</code></span><button type="button" class="icon" data-na-copy="/give @s ${esc(id)}" aria-label="${t('copy')}: ${esc(name)}">${icon.copy}</button></li>`;
    return `<p class="note">${t(items.length ? 'gives' : 'givesOwn')}</p><ul class="gives">${items.map((x) => row(t(x.menu ? 'isMenu' : 'isItem'), x.name, x.id)).join('')}${items.some((x) => x.menu) ? '' : row('', t('setGive'), menuItem)}</ul>`;
  }

  function view() {
    const list = all(), n = list.filter((o) => s.picked.has(o.key)).length, lines = report();
    return `
    <div class="hero"><h1>${t('title').replace(/^(\S+) (\S+)$/, '<span class="nb">$1</span> <span class="nb">$2</span>')}</h1><p>${t('sub')}</p></div>
    <div class="cols na">
      <section class="card col">
        ${ctx.stepHead(1, t('s1'))}
        <label class="drop ${s.busy ? 'off' : ''}" data-drop>${icon.upload}<span class="big">${t('tap')}</span><span class="muted sm">${t('types')}</span>
          <input id="na-files" type="file" multiple ${s.busy ? 'disabled' : ''}></label>
        <div id="progress" ${s.progress ? '' : 'hidden'}><div class="track"><div id="bar" style="width:${Math.round((s.progress?.p || 0) * 100)}%"></div></div><small id="pmsg">${esc(s.progress?.msg || '')}</small></div>
        ${s.files.length ? `<ul class="files">${s.files.map((f) => `<li><span class="fname">${esc(f.name)}<small class="${f.refused ? 'bad' : ''}">${f.refused ? t('refused_' + f.refused) : [f.outfits.length || !f.player ? t('fileOutfits', f.outfits.length) : '', f.player ? t('filePlayer') : ''].filter(Boolean).join(' · ')}</small>${f.system ? `<label class="tgl left sys"><input type="checkbox" class="ck" data-na-sys="${f.id}" ${brings(f) ? 'checked' : ''} ${s.busy ? 'disabled' : ''}><span>${t('sys')}</span></label>` : ''}</span>
          <button type="button" class="icon x" data-na-del="${f.id}" ${s.busy ? 'disabled' : ''} aria-label="${t('remove')}: ${esc(f.name)}">${icon.close}</button></li>`).join('')}</ul>` : ''}
        <details id="na-how" class="how2" ${s.howOpen ? 'open' : ''}><summary>${t('how')}${icon.chev}</summary><ol>${[1, 2, 3, 4, 5, 6].map((i) => `<li>${t('how' + i)}</li>`).join('')}</ol></details>
      </section>
      <section class="card col wide">
        ${ctx.stepHead(2, t('s2') + (list.length ? ` <span class="muted">${list.length}</span>` : ''), list.length ? `<button id="na-all" type="button" class="link">${t(n === list.length ? 'pickNone' : 'pickAll')}</button>` : '')}
        ${list.length ? `<div class="fits">${list.map(outfitCard).join('')}</div>` : `<div class="empty">${icon.hanger}<p>${t('noOutfits')}</p></div>`}
      </section>
      <section class="card col">
        ${ctx.stepHead(3, t('s3'))}
        <div class="checks">${lines.length ? lines.map(([l, a, why]) => `<div class="chk ${l}"><b><span class="lvl">${t(l)}</span>${esc(a)}</b>${why.map((w) => `<small>${esc(w)}</small>`).join('')}</div>`).join('') : `<p class="muted sm">${t('checkEmpty')}</p>`}</div>
        <div class="buildbox">
          <label class="stack">${t('packName')}<input id="na-name" type="text" maxlength="60" value="${esc(s.name)}" placeholder="${t('packDefault')}"></label>
          ${hasMenu() || n > 1 ? `<label class="tgl left sys"><input type="checkbox" class="ck" id="na-onemenu" ${s.oneMenu ? 'checked' : ''} ${s.busy ? 'disabled' : ''}><span>${t('oneMenu')}</span></label><p class="note">${t('oneMenuNote')}</p>` : ''}
          <button id="na-build" type="button" class="cta" ${s.busy || !n ? 'disabled' : ''}>${icon.down}${s.busy ? t('building') : t('build')}</button>
          <p class="note">${n ? t('count', n) + (n > 30 ? ' · ' + t('many') : '') : t('needPick')}</p>
          ${s.result ? `<div id="na-result" class="result"><p>${t('done')} <b>${esc(s.result.fileName)}</b> <span class="muted sm">v1.0.${s.result.version} · ${(s.result.blob.size / 1048576).toFixed(2)} MB</span></p>${s.result.carried ? `<p class="note">${t('sys_packs', s.result.carried)}</p>` : ''}${gives()}
            <div class="btns"><a id="na-dl" class="btn" href="${s.result.url}" download="${esc(s.result.fileName)}">${icon.down}${t('again')}</a><button id="na-share" type="button" class="btn">${icon.share}${t('share')}</button></div></div>` : ''}
          <p class="note">${t('rights')}</p>
        </div>
      </section>
    </div>`;
  }

  function onChange(el) {
    if (el.id === 'na-files') { const l = [...el.files]; el.value = ''; addFiles(l); return false; }
    if (el.id === 'na-name') { s.name = el.value; store.set('naName', s.name); return false; }
    const d = el.dataset;
    if (el.id === 'na-onemenu') { s.oneMenu = el.checked; s.result = null; return true; }
    if (d.naPick) { if (el.checked) s.picked.add(d.naPick); else s.picked.delete(d.naPick); s.result = null; return true; }
    if (d.naSys) { if (el.checked) s.noSys.delete(d.naSys); else s.noSys.add(d.naSys); s.result = null; return true; }
    if (d.naName) { s.set[d.naName] = { ...s.set[d.naName], name: el.value }; return true; }
    return false;
  }
  function onClick(el) {
    const d = el.dataset;
    if (el.id === 'na-build') build();
    else if (el.id === 'na-share') ctx.share(s.result);
    else if (d.naCopy) navigator.clipboard?.writeText(d.naCopy).then(() => ctx.toast(t('copied')), () => {});
    else if (el.id === 'na-all') { const l = all(); if (l.every((o) => s.picked.has(o.key))) s.picked.clear(); else l.forEach((o) => s.picked.add(o.key)); s.result = null; return true; }
    else if (d.naOpen) { s.open = s.open === d.naOpen ? null : d.naOpen; return true; }
    else if (d.naSet) { s.set[d.key] = { ...s.set[d.key], [d.naSet]: d.v }; s.result = null; return true; }
    else if (d.naDel) {
      const f = s.files.find((x) => x.id === d.naDel);
      for (const o of f.outfits) { s.picked.delete(o.key); delete s.set[o.key]; for (const u of [o.iconUrl, s.looks[o.key]]) if (u && u !== 'wait') URL.revokeObjectURL(u); delete s.looks[o.key]; }
      s.files = s.files.filter((x) => x !== f);
      s.result = null;
      ctx.log('i', 'ui_drop', f.name);
      post({ type: 'forget', id: d.naDel });
      return true;
    }
    return false;
  }
  return { view, onChange, onClick, addFiles, onToggle: (el) => { if (el.id === 'na-how') s.howOpen = el.open; }, state: s };
}
