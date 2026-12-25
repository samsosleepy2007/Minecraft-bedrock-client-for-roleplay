/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */
import { NA_STR } from './noarmor/page.js';
import { WHY } from './debug-why.js';
import { crashAt } from './core/crash.js';

export const LOG_STR = {
  th: {
    file: 'ไฟล์', line: 'บรรทัด', col: 'ตัวที่', path: 'ตำแหน่ง', text: 'ที่เขียนไว้', more: 'เกี่ยวกับไฟล์', why: 'เหตุผล', fix: 'วิธีแก้', raw: 'ข้อความระบบ', copyOne: 'คัดลอกข้อนี้',
    title: 'Debug', lead: 'บันทึกว่าเว็บทำอะไรไปบ้าง อยู่ในเครื่องคุณเท่านั้น', all: 'ทั้งหมด', i: 'ทั่วไป', w: 'ไม่แน่ใจ', e: 'พัง', copy: 'คัดลอก', copied: 'คัดลอกแล้ว', clear: 'ล้าง', close: 'ปิด', empty: 'ยังไม่มีข้อความ ใส่ไฟล์แล้วกลับมาดูที่นี่',
    open: 'เปิดเว็บ หน้า {0} · {1}', ui_files: 'ใส่ไฟล์ {0} ไฟล์', ui_drop: 'เอาไฟล์ออก: {0}', crash: 'เว็บพัง: {0}', worker: 'ตัวแปลงหยุดทำงาน: {0}', failed: 'ทำไม่สำเร็จ: {0}', no_preview: 'วาดภาพตัวอย่างไม่ได้: {0}',
    refused_locked: 'ไฟล์เข้ารหัสไว้ เปิดไม่ได้: {0}', refused_bad_zip: 'ไฟล์เสียหรือไม่ใช่แอดออน: {0}',
    r_file: 'อ่านไฟล์ {0} · {1} · ข้างในมี {2} ไฟล์', r_pack: 'เจอแพ็ก {0} "{1}"', r_found: 'เจอไอเทมสวมใส่ {0} · โมเดล {1} · แอนิเมชัน {2}', r_outfit: 'เจอชุด "{0}" ({1}) จากไอเทม {2}', r_player: 'มีไฟล์แก้ตัวผู้เล่น จะรวมให้: {0}',
    r_bad_json: 'อ่านไฟล์ไม่ออก: {0}', r_formula: 'สูตรเสียในท่า {0} ตรง {1}: {2} · เกมจะไม่เล่นท่านี้', r_formula_more: 'มีสูตรเสียอีก {0} จุดใน {1}',
    r_system: 'มีระบบเดิม: {0}', r_menu: 'สคริปต์เดิมมีเมนูใส่ชุดของตัวเอง', r_no_menu: 'สคริปต์เดิมไม่มีเมนูใส่ชุด', r_lock: 'ล็อกไว้ให้เฉพาะ {0} ชื่อผู้เล่น จะล็อกต่อหลังแปลง',
    b_start: 'เริ่มแปลง {0} ชุด · แพ็ก "{1}" · รหัส {2} · เวอร์ชัน 1.0.{3}', b_outfit: 'แปลงชุด "{0}" เป็น {1} ไฟล์', b_own: '"{0}" ใช้เมนูและการแจกของสคริปต์เดิม', b_menu: 'ทำเมนู "{0}" ({1}) มี {2} ชุด', b_one: 'รวมทุกชุดไว้ในเมนูเดียว ({0})', b_item: '"{0}" มีชุดเดียว ไม่ทำเมนู ทำไอเทมกดใส่ {1}', b_reuse: '"{0}" ใช้ไอเทมเดิม {1} กดใส่ ไม่ทำไอเทมเพิ่ม',
    b_slot: 'ไอเทม {0} ไม่ใส่ช่องเกราะแล้ว เปลี่ยนเป็นกดใช้', b_hand: 'ไม่แสดงโมเดลตอนถือ {0}', b_player: 'รวมไฟล์ตัวผู้เล่นจาก {0}', b_carried: 'เอาระบบเดิมมาเป็นแพ็กแยก: {0}', b_license: 'เก็บ licence เดิมไว้กับ "{0}"', b_done: 'เสร็จแล้ว {0} · {1} · {2} วินาที',
    l_armor: 'เจอเกราะ {0} · {1}', l_skip: 'ข้ามไฟล์ {0}: {1}', l_no_geo: 'ไม่พบโมเดล: {0}', l_no_tex: 'ไม่พบรูป: {0}', l_tex_format: 'ย่อรูปนี้ไม่ได้: {0}', l_no_rc: 'ไม่พบตัววาด: {0}', l_dup: 'ไอเทมซ้ำกันหลายไฟล์: {0}', l_build: 'เริ่มสร้างแพ็กลดภาระจาก {0} ชิ้น', l_done: 'เสร็จแล้ว {0} · {1}',
  },
  en: {
    file: 'File', line: 'Line', col: 'character', path: 'Place', text: 'Written', more: 'Related file', why: 'Reason', fix: 'Fix', raw: 'System message', copyOne: 'Copy this entry',
    title: 'Debug', lead: 'What the site has done. It stays on your device', all: 'All', i: 'General', w: 'Not sure', e: 'Broken', copy: 'Copy', copied: 'Copied', clear: 'Clear', close: 'Close', empty: 'Nothing yet. Add a file and look here again',
    open: 'Site opened, page {0} · {1}', ui_files: 'Added {0} file(s)', ui_drop: 'Removed file: {0}', crash: 'The site broke: {0}', worker: 'The converter stopped: {0}', failed: 'Did not work: {0}', no_preview: 'Could not draw the preview: {0}',
    refused_locked: 'Encrypted file, cannot be opened: {0}', refused_bad_zip: 'Broken file or not an add-on: {0}',
    r_file: 'Read {0} · {1} · {2} files inside', r_pack: 'Found pack {0} "{1}"', r_found: 'Found {0} wearable item(s) · {1} model(s) · {2} animation(s)', r_outfit: 'Found outfit "{0}" ({1}) from {2}', r_player: 'Changes the player, will be merged: {0}',
    r_bad_json: 'Cannot read file: {0}', r_formula: 'Broken formula in {0} at {1}: {2} · the game will not play this animation', r_formula_more: '{0} more broken formula(s) in {1}',
    r_system: 'Has its own systems: {0}', r_menu: 'Its script has a dressing menu', r_no_menu: 'Its script has no dressing menu', r_lock: 'Locked to {0} player name(s), stays locked after converting',
    b_start: 'Converting {0} outfit(s) · pack "{1}" · code {2} · version 1.0.{3}', b_outfit: 'Converted "{0}" into {1} files', b_own: '"{0}" keeps the menu and handing out of its script', b_menu: 'Made menu "{0}" ({1}) with {2} outfits', b_one: 'Every outfit in one menu ({0})', b_item: '"{0}" is a single outfit: no menu, made item {1}', b_reuse: '"{0}" is put on with its original item {1}, no new item',
    b_slot: 'Item {0} no longer goes in an armor slot, it is used instead', b_hand: 'No model in the hand for {0}', b_player: 'Merged the player file of {0}', b_carried: 'Original systems as a separate pack: {0}', b_license: 'Kept the original license with "{0}"', b_done: 'Done: {0} · {1} · {2} s',
    l_armor: 'Found armor {0} · {1}', l_skip: 'Skipped {0}: {1}', l_no_geo: 'Model missing: {0}', l_no_tex: 'Picture missing: {0}', l_tex_format: 'Cannot shrink picture: {0}', l_no_rc: 'Render controller missing: {0}', l_dup: 'Same item in several files: {0}', l_build: 'Building a lighter pack from {0} piece(s)', l_done: 'Done: {0} · {1}',
  },
};
export const logText = (lang, code, ...a) => (LOG_STR[lang][code] || NA_STR[lang][code] || code).replace(/\{(\d)\}/g, (_, i) => (typeof a[i] === 'object' ? '' : a[i] ?? ''));
export function logDetail(lang, code, a) {
  const w = a.findLast((x) => x && typeof x === 'object'), S = LOG_STR[lang];
  if (!w) return [];
  const [why, fix] = WHY[lang][w.why] || WHY[lang][code] || [];
  return [['file', w.file], ['line', w.line && `${w.line} ${S.col} ${w.col}`], ['path', w.path], ['text', w.text], ['more', w.more], ['why', why], ['fix', fix], ['raw', w.raw]].filter(([, v]) => v).map(([k, v]) => [k, S[k], String(v)]);
}

export function createDebug({ lang, esc, icon, onCount }) {
  const list = [], LIMIT = 3000, app = document.getElementById('app');
  let box = null, only = null, waiting = false, total = 0;
  const count = (l) => list.reduce((n, x) => n + (x.l === l), 0), t = (k) => LOG_STR[lang()][k];
  const time = (d) => d.toTimeString().slice(0, 8), line = (x) => logText(lang(), x.c, ...x.a), detail = (x) => logDetail(lang(), x.c, x.a);
  const plain = (x) => [`${time(x.d)} [${{ i: 'INFO', w: 'WARN', e: 'ERROR' }[x.l]}] ${line(x)}`, ...detail(x).map(([, name, v]) => `    ${name}: ${v.replace(/\n/g, '\n      ')}`)].join('\n');
  const copy = (l, done) => navigator.clipboard?.writeText(l.map(plain).join('\n')).then(done, () => {});
  const shown = () => list.filter((x) => !only || x.l === only);

  function log(l, c, ...a) {
    list.push({ l, c, a, d: new Date(), n: ++total });
    if (list.length > LIMIT) list.splice(0, list.length - LIMIT);
    if (waiting) return;
    waiting = true;
    setTimeout(() => { waiting = false; onCount(); if (box) draw(); }, 60);
  }
  function draw(first) {
    const old = box.querySelector('.logs'), end = !old || old.scrollTop + old.clientHeight > old.scrollHeight - 30, top = old?.scrollTop || 0, focus = document.activeElement?.dataset?.g;
    box.innerHTML = `<div class="policy debug" role="dialog" aria-modal="true" aria-labelledby="dtitle">
      <div class="phead"><div><h2 id="dtitle" tabindex="-1">${t('title')}</h2><p>${t('lead')}</p></div><button type="button" class="icon x" data-g="close" aria-label="${t('close')}">${icon.close}</button></div>
      <div class="logtabs" role="group">${[null, 'i', 'w', 'e'].map((l) => `<button type="button" class="${l || 'all'} ${only === l ? 'on' : ''}" aria-pressed="${only === l}" data-g="${l || 'all'}">${t(l || 'all')} <b>${l ? count(l) : list.length}</b></button>`).join('')}</div>
      <ol class="logs" tabindex="0">${shown().map((x) => { const l = detail(x); return `<li class="${x.l}"><time>${time(x.d)}</time><div><span>${esc(line(x))}</span>${l.length ? `<dl>${l.map(([k, name, v]) => `<div class="${k}"><dt>${name}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}</div>${l.length ? `<button type="button" class="icon" data-g="one" data-n="${x.n}" aria-label="${t('copyOne')}" title="${t('copyOne')}">${icon.copy}</button>` : ''}</li>`; }).join('') || `<li class="i"><span>${t('empty')}</span></li>`}</ol>
      <div class="pfoot"><button type="button" class="btn" data-g="copy">${icon.copy}<span>${t('copy')}</span></button><button type="button" class="btn" data-g="clear">${t('clear')}</button></div>
    </div>`;
    const now = box.querySelector('.logs');
    now.scrollTop = end ? now.scrollHeight : top;
    if (first) box.querySelector('#dtitle').focus(); else if (focus) box.querySelector(`[data-g="${focus}"]`)?.focus();
  }
  function close() { box.remove(); box = null; app.inert = false; document.body.classList.remove('locked'); document.getElementById('debug')?.focus(); }
  function open() {
    if (box) return;
    box = document.createElement('div');
    box.className = 'modal-wrap';
    box.addEventListener('click', (e) => {
      const g = e.target.closest('button')?.dataset.g;
      if (g === 'close' || e.target === box) return close();
      if (g === 'copy') { const say = box.querySelector('[data-g=copy] span'); copy(shown(), () => { say.textContent = t('copied'); }); return; }
      if (g === 'one') { const b = e.target.closest('button'); copy(list.filter((x) => x.n === +b.dataset.n), () => { b.innerHTML = icon.ok; b.setAttribute('aria-label', t('copied')); }); return; }
      if (g === 'clear') list.length = 0; else if (g) only = g === 'all' ? null : g; else return;
      onCount();
      draw();
    });
    app.inert = true;
    document.body.classList.add('locked');
    document.body.append(box);
    draw(true);
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && box) close(); });
  window.addEventListener('error', (e) => log('e', 'crash', e.message || e.type, crashAt(e)));
  window.addEventListener('unhandledrejection', (e) => log('e', 'crash', String(e.reason?.message || e.reason), crashAt(e)));
  return { log, open, isOpen: () => !!box, worst: () => (count('e') ? 'e' : count('w') ? 'w' : '') };
}
