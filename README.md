# SleepyArmor Lite

โดย **SamSoSleepy** (ร้าน SleepyShop) — เปิดซอร์สโค้ด ใช้ฟรี แก้ไขและแจกต่อได้ แต่ห้ามนำไปหารายได้ (PolyForm Noncommercial 1.0.0)

🌐 **เว็บ:** https://samsosleepy2007.github.io/Minecraft-bedrock-client-for-roleplay/

เว็บมี 2 หน้า
- **ลดภาระเกราะ** — ลดภาระการเรนเดอร์เกราะแอดออนตามระยะ
- **แปลงให้ไม่ใช้เกราะ** — แปลงแอดออนชุดให้ใส่ได้โดยไม่ใช้ช่องเกราะ

ทำงานในเบราว์เซอร์ทั้งหมด **ไม่อัปโหลดไฟล์ใด ๆ**

# หน้า ลดภาระเกราะ

หน้านี้สร้าง Resource Pack (`.mcpack`) ที่ช่วยลดภาระการเรนเดอร์เกราะแอดออน (custom armor attachables) ใน Minecraft Bedrock ตามระยะห่างจากกล้อง:
ลดความละเอียด texture / ลด cube / ปิดฟิสิกส์ / ซ่อนเกราะเมื่ออยู่ไกล
**ไม่แก้ตัวเกม** และ **ไม่อัปโหลดไฟล์ใด ๆ** — ทุกอย่างประมวลผลในเบราว์เซอร์ของคุณ

## วิธีใช้
1. เปิดเว็บ → เลือกไฟล์แอดออนเกราะ (`.mcaddon` / `.mcpack` / `.zip`) ได้หลายไฟล์
2. ติ๊กเกราะที่ต้องการ (ถ้ามีชื่อซ้ำข้ามแอดออน ให้เลือกอันเดียว)
3. เลือก preset (ประหยัดสุด / สมดุล / สวยสุด) หรือปรับเอง — ปรับแยกรายชุดได้
4. กด **สร้าง pack** → ดาวน์โหลด `SleepyArmorLite.mcpack`
5. Import เข้าเกม
   - **Android:** แตะไฟล์ที่ดาวน์โหลด → เปิดด้วย Minecraft
   - **iOS:** กด "ส่งเข้า Minecraft" → เลือก Minecraft (หรือแอป Files → Share → Minecraft)
6. วาง pack ให้อยู่ **เหนือ** แอดออนเกราะ:
   - **ในโลก** → แก้ไขโลก → Resource Packs → เพิ่ม SleepyArmor Lite ไว้เหนือแอดออน
   - **ในเซิร์ฟเวอร์** → เจ้าของเซิร์ฟใส่ SleepyArmor Lite ใน resource packs ของเซิร์ฟ ไว้เหนือแอดออน
   - pack นี้มีโมเดล/texture/animation ต้นฉบับในตัว จึงไม่ขึ้น `geometry not found`

สร้างใหม่ซ้ำได้ — pack จะเป็นเวอร์ชันใหม่ของ pack เดิม (UUID เดิม, version เพิ่มขึ้น)

## ทดสอบด้วยโหมด DEBUG (สำคัญ)
ทดสอบในเกมแล้วว่าระบบตามระยะ (`q.distance_from_camera`) ใช้ใน attachable ได้ — ใช้โหมด DEBUG เพื่อดูขั้น LOD เป็นสี
1. ติ๊ก **โหมด DEBUG** → สร้าง → ได้ `SleepyArmorLite_DEBUG.mcpack`
2. ใส่เกราะให้ Armor Stand (หรือเพื่อน) แล้วเดินออกห่าง
3. เกราะควรเปลี่ยนสีตามขั้น: ขั้น 1 ฟ้า → ขั้น 2 แดง → ขั้น 3 เขียว → ขั้น 4 เหลือง → หายไป (ถ้าเปิดซ่อน)
4. ถ้าสีไม่เปลี่ยน ให้ตรวจว่าวาง pack ไว้เหนือแอดออนเกราะแล้ว
5. ทดสอบเสร็จ ปิด DEBUG แล้วสร้างใหม่เพื่อใช้งานจริง

## เปิด/ปิดรายบุคคล (เหมาะกับ pack ของเซิร์ฟ)
ตั้ง "เปิดระบบลดเมื่อ" = **ผู้เล่นตั้งกราฟิกเป็น Simple** → แต่ละคนเลือกเองในเกม: Video → Graphics Mode
**Simple** = ใช้ระบบลด, **Fancy** = เห็นเต็ม (ทดสอบในเกมแล้วว่า `q.graphics_mode_is_any` ใช้ใน attachable ได้;
`q.client_max_render_distance` และ `q.client_memory_tier` ทดสอบแล้วไม่ทำงาน)

# หน้า แปลงให้ไม่ใช้เกราะ

ใส่แอดออนชุดได้หลายไฟล์ ได้แพ็กเดียว (`.mcaddon`) ที่เลือกชุดจากเมนูในเกม ช่องเกราะว่างไว้ใส่เกราะจริง

1. ใส่ไฟล์ `.mcaddon` / `.mcpack` / `.zip` (หลายไฟล์ได้)
2. ติ๊กชุดที่ต้องการ ปรับชื่อ หมวด (หัว / ชุด) และการซ่อนสกินได้รายชุด
3. ดูผลตรวจ: รวมได้ / อาจเพี้ยน / รวมไม่ได้ พร้อมเหตุผล แล้วกด **แปลงชุด**
4. เปิดไฟล์ด้วย Minecraft → เปิดทั้ง Behavior Pack และ Resource Pack ในโลก → กดใช้ไอเทมไม้แขวนเสื้อ

ข้อควรรู้
- แพ็กนี้ต้องอยู่ **บนสุด** ในรายการ Resource Pack เพราะมีไฟล์ `player.entity.json`
- แอดออนอื่นที่แก้ `player.entity.json` ให้ใส่มาในหน้านี้ด้วย เว็บจะรวมให้ แล้วลงแอดออนนั้นไว้ใต้แพ็กนี้
- ถ้ายังทับกันอยู่ เปิด "โหมดใส่ช่องเกราะ" ในตั้งค่าของเมนู
- สคริปต์เดิม (สกิล เมนู) เอฟเฟกต์ และเสียงไม่ได้ย้ายมาด้วย
- ไม่เปิดไฟล์ที่เข้ารหัส
- licence เดิมของแอดออนติดไปกับไอเทมนั้นเสมอ (โฟลเดอร์ `licenses/`, หัวไฟล์ และรายชื่อใน `README.txt`)
- ไอเทมใต้ licence ของ SamSoSleepy แปลงไว้เล่นได้ แต่ห้ามแก้ไข แจก หรือขายเหมือนเดิม
- โมเดลเป็นของผู้สร้างเดิม **ขออนุญาตก่อนแจกหรือนำขึ้นเซิร์ฟเวอร์**

# อื่น ๆ

## เปิด GitHub Pages (ทำครั้งเดียว ทำบนมือถือได้)
1. เปิด repo ใน browser มือถือ (ถ้าแอป GitHub ไม่มีเมนูนี้ ให้กด "Desktop site" ในเมนู browser)
2. **Settings** → **Pages**
3. ช่อง **Source** เลือก **GitHub Actions**
4. ทุกครั้งที่ push ไป `main` ระบบจะรัน test → build → deploy อัตโนมัติ (ถ้า test ไม่ผ่านจะไม่ deploy)
5. ดูสถานะได้ที่แท็บ **Actions** — เสร็จแล้วเว็บอยู่ที่ลิงก์ด้านบน

## สำหรับนักพัฒนา
```bash
npm ci
npm test      # unit tests (Vitest)
npm run dev   # dev server
npm run build # -> dist/
npm run pages # build + copy to repo root (index.html, assets/) — run before every push
```
- `web/index.html` ซอร์สหน้าเว็บ · `index.html` + `assets/` ที่ root = เว็บที่ build แล้ว (ใช้ได้ทั้ง Source แบบ GitHub Actions และ Deploy from branch)
- `src/core/` ตัวประมวลผล pack (scanner, molang, geometry, texture, builder, settings)
- `src/noarmor/` หน้าแปลงให้ไม่ใช้เกราะ (read อ่านไฟล์, convert แปลงชุด, player รวม player.entity.json, script เมนูในเกม, pack, page หน้าเว็บ)
- `src/worker.js` ประมวลผลใน Web Worker · `src/main.js` UI · `test/` unit test + fixture เกราะตัวอย่าง

## License
Copyright (C) 2026 SamSoSleepy — [PolyForm Noncommercial 1.0.0](LICENSE) ดู [NOTICE.txt](NOTICE.txt)
- ใช้ แก้ไข และแจกต่อได้ฟรี โดยคงชื่อผู้สร้างและไฟล์ licence ไว้
- ห้ามนำไปหารายได้
- เวอร์ชันก่อนหน้านี้ที่เผยแพร่ภายใต้ GPL-3.0 ยังใช้ตาม GPL-3.0 ได้เหมือนเดิม
