/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */

export const GAME_TEXT = {
  th: {
    carried: '[ระบบเดิม]', onTop: '[เอาไว้เหนือแอดออนหัว/ชุด/ฟิก]', title: 'ตู้เสื้อผ้า', item: 'ตู้เสื้อผ้า', head: 'หัว', outfit: 'ชุด', settings: 'ตั้งค่า', off: 'ถอดออก', back: 'กลับ', offAll: 'ถอดทั้งหมด',
    choose: 'เลือกชุดที่ต้องการใส่', chooseCat: 'เลือกหมวดหมู่', chooseOff: 'เลือกชุดที่จะถอด', on: 'ใส่อยู่',
    stackLine: 'ใส่ซ้อนกัน: ', yes: 'เปิด', no: 'ปิด', modeLine: 'โหมด: ใส่ช่องเกราะ',
    stack: 'ใส่ซ้อนกันได้ (หลายชิ้นพร้อมกัน)', armor: 'โหมดใส่ช่องเกราะ\n§7ใช้ตอนชุดทับกับแอดออนอื่นจริง ๆ (ชุดไม่ขึ้นหรือแสดงผิด)\nโหมดนี้ซ่อนสกินไม่ได้',
    lockedOut: '{0} ใส่ได้เฉพาะบางคน', wore: 'ใส่ {0} แล้ว', took: 'ถอด {0} แล้ว', nothing: 'ตอนนี้ไม่ได้ใส่อะไรอยู่', armorOn: 'เปิดโหมดใส่ช่องเกราะแล้ว เลือกชุดในเมนู แล้วเลือกช่องที่จะใส่', armorOff: 'กลับมาใช้โหมดปกติแล้ว',
    slot: 'เลือกช่องที่จะใส่', slots: ['หัว', 'ตัว', 'ขา', 'เท้า'], busyTitle: 'ช่องนี้มีไอเทมอยู่แล้ว', busy: 'ช่อง{0}มี {1} อยู่แล้ว\nจะย้ายเข้ากระเป๋าให้ ใส่ชุดเลยไหม?', put: 'ใส่ชุด', cancel: 'ยกเลิก',
    full: 'กระเป๋าเต็ม ย้ายของในช่องนี้ออกไม่ได้ ยังไม่ได้ใส่ชุด', fail: 'ใส่ไม่สำเร็จ', madeWith: 'แปลงด้วย SleepyArmor Lite',
    desc: 'รวม {0} ชุด ใส่ได้โดยไม่ใช้ช่องเกราะ\nแปลงด้วย SleepyArmor Lite · โมเดลเป็นของผู้สร้างเดิม ขออนุญาตก่อนแจกต่อ',
  },
  en: {
    carried: '[Original]', onTop: '[Keep above head/outfit/physics add-ons]', title: 'Wardrobe', item: 'Wardrobe', head: 'Heads', outfit: 'Outfits', settings: 'Settings', off: 'Take off', back: 'Back', offAll: 'Take off everything',
    choose: 'Choose what to wear', chooseCat: 'Choose a category', chooseOff: 'Choose what to take off', on: 'Wearing',
    stackLine: 'Stacking: ', yes: 'on', no: 'off', modeLine: 'Mode: armor slots',
    stack: 'Allow stacking (several at once)', armor: 'Armor slot mode\n§7Only for when another add-on gets in the way (outfit missing or drawn wrong)\nThe skin cannot be hidden in this mode',
    lockedOut: 'Only certain players may wear {0}', wore: 'Wearing {0}', took: 'Took off {0}', nothing: 'You are not wearing anything', armorOn: 'Armor slot mode is on: choose an outfit, then the slot', armorOff: 'Back to normal mode',
    slot: 'Choose a slot', slots: ['Head', 'Chest', 'Legs', 'Feet'], busyTitle: 'This slot is taken', busy: 'The {0} slot holds {1}\nIt will be moved to your bag. Wear the outfit?', put: 'Wear it', cancel: 'Cancel',
    full: 'Your bag is full, so the item in this slot cannot be moved. Nothing was changed.', fail: 'Could not wear it', madeWith: 'Converted with SleepyArmor Lite',
    desc: '{0} outfits, worn without armor slots\nConverted with SleepyArmor Lite · models belong to their creators, ask before sharing',
  },
};
export const fill = (s, ...a) => s.replace(/\{(\d)\}/g, (_, i) => a[i]);

export const noticeText = (list, licenses = [], carried = []) => `[ภาษาไทย]
แพ็กนี้แปลงมาจากแอดออนที่ผู้ใช้เลือกเอง ด้วยเว็บ SleepyArmor Lite
- โมเดล รูป และอนิเมชันเป็นของผู้สร้างเดิม เว็บนี้ไม่ได้เป็นเจ้าของ
- ก่อนแจกหรือนำขึ้นเซิร์ฟเวอร์ ต้องได้รับอนุญาตจากเจ้าของเดิม
- ถ้าแอดออนเดิมมีเงื่อนไขการใช้งาน เงื่อนไขนั้นยังมีผลกับแพ็กนี้

[English]
This pack was converted by its user from add-ons they chose, with SleepyArmor Lite.
- Models, pictures and animations belong to their original creators.
- Get the creators' permission before you share it or put it on a server.
- Terms that came with the original add-ons still apply to this pack.

จาก / From:
${list.map((x) => '- ' + x).join('\n')}
${carried.length ? `
ระบบเดิมของแอดออน (สคริปต์ ฟังก์ชัน) มาเป็นแพ็กแยกในไฟล์นี้ ต้องเปิดใช้ทุกแพ็ก และเอาแอดออนต้นฉบับออก
The original systems (scripts, functions) come as separate packs in this file. Turn all of them on and remove the original add-on.
${carried.map((x) => '- ' + x).join('\n')}
` : ''}${licenses.length ? `
----------------------------------------------------------------
ไอเทมที่มี licence เดิมติดมา · Items that keep their own license
----------------------------------------------------------------
Licence เดิมยังมีผลเต็มกับไอเทมนั้น ห้ามลบไฟล์ licence ออก
ไอเทมที่เขียนว่า [All rights reserved] ใช้เล่นได้ แต่ห้ามแก้ไข แจก ขาย หรือหยิบบางส่วนไปใช้
The original license still fully applies to the item. Do not remove its license files.
Items marked [All rights reserved] may be played with, not edited, shared, sold or reused.

${licenses.map((x) => `- ${x.what}${x.closed ? ' [All rights reserved — SamSoSleepy]' : ''} → ${x.dir}`).join('\n')}
` : ''}
https://github.com/samsosleepy2007/Minecraft-bedrock-client-for-roleplay
`;
