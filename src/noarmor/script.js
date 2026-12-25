/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */
import { GROUP } from './player.js';

export function menuScript(outfits, { token, menuItem, cats, text, bridge, give = true }) {
  const J = (x) => JSON.stringify(x), lock = outfits.some((o) => o.allowed), own = outfits.some((o) => o.own), test = [own && '!o.own', lock && 'may(player, o)'].filter(Boolean).join(' && '), mine = test ? `OUTFITS.filter((o) => ${test})` : 'OUTFITS';
  return `import { world, system, EquipmentSlot, ItemStack } from "@minecraft/server";
import { ActionFormData, MessageFormData, ModalFormData } from "@minecraft/server-ui";

const MENU_ITEM = ${J(menuItem)};
const T = ${JSON.stringify(text, null, 2)};
const CATS = ${J(cats)};
// n = number of the outfit in the player definition · places = outfits that share one replace each other · slots = the same outfit as armor
const OUTFITS = [
${outfits.map((o) => '  ' + J(o)).join(',\n')}
];
const SLOTS = ["head", "chest", "legs", "feet"].map((key, i) => ({ key, label: T.slots[i], eq: EquipmentSlot[["Head", "Chest", "Legs", "Feet"][i]] }));
const WORN = "${token}_worn", ARMOR = "${token}_armor", STACK = "${token}_stack";
const fill = (s, ...a) => s.replace(/\\{(\\d)\\}/g, (m, i) => a[i]);
const slotItems = new Map(OUTFITS.flatMap((o) => Object.values(o.slots).map((id) => [id, o])));

${lock ? 'const may = (player, o) => !o.allowed || o.allowed.includes(player.name.toLowerCase().trim());\n' : ''}function flag(player, key) { try { return player.getDynamicProperty(key) === true; } catch (e) { return false; } }
const armorMode = (player) => flag(player, ARMOR);
const canStack = (player) => flag(player, STACK);

// what is chosen, kept for each player · in armor mode nothing is drawn on the player itself
function chosen(player) { try { const ids = String(player.getDynamicProperty(WORN) || "").split(","); return OUTFITS.filter((o) => ids.includes(o.id)${lock ? ' && may(player, o)' : ''}); } catch (e) { return []; } }
const shown = (player) => (armorMode(player) ? [] : chosen(player));

// player.id -> how often "nothing on" is still repeated after the last outfit came off; then this player costs nothing
const offLeft = new Map();
${bridge ? `const LINKED = OUTFITS.filter((o) => o.old), tagOf = (o) => "${token}_" + o.id;
function mark(player) {
  try {
    const tags = player.getTags(), on = armorMode(player) ? wornSlots(player).map((w) => slotItems.get(w.item.typeId)) : chosen(player);
    for (const o of LINKED) { const want = on.includes(o); if (want !== tags.includes(tagOf(o))) { if (want) player.addTag(tagOf(o)); else player.removeTag(tagOf(o)); } }
  } catch (e) {}
}
` : ''}function send(player) {
  const on = shown(player);
  if (on.length) offLeft.set(player.id, 3);
${bridge ? '  mark(player);\n' : ''}  for (let g = 0; g * ${GROUP} < OUTFITS.length; g++) {
    let bits = 0, set = "";
    OUTFITS.slice(g * ${GROUP}, (g + 1) * ${GROUP}).forEach((o, i) => { const v = on.includes(o) ? 1 : 0; bits += v << i; set += "v.${token}_show" + o.n + " = " + v + "; "; });
    try { player.playAnimation("animation.${token}.set_" + g + "_" + bits, { controller: "${token}_set_" + g, stopExpression: set + "return q.any_animation_finished;" }); } catch (e) {}
  }
}
function save(player, list) { player.setDynamicProperty(WORN, list.length ? list.map((o) => o.id).join(",") : undefined); if (!list.length) offLeft.set(player.id, 3); send(player); }

function toggle(player, o) {
  const cur = chosen(player);
  if (cur.includes(o)) { save(player, cur.filter((x) => x !== o)); return player.sendMessage("§e" + fill(T.took, o.name)); }
  save(player, cur.filter((x) => canStack(player) || !x.places.some((p) => o.places.includes(p))).concat(o));
  player.sendMessage("§a" + fill(T.wore, o.name));
}

// ---- armor mode: the same outfits as normal armor
const equipment = (player) => player.getComponent("minecraft:equippable");
function equipped(player, slot) { try { return equipment(player).getEquipment(slot.eq); } catch (e) { return undefined; } }
function equip(player, slot, id) { try { equipment(player).setEquipment(slot.eq, id ? new ItemStack(id, 1) : undefined); return true; } catch (e) { return false; } }
const wornSlots = (player) => SLOTS.map((slot) => ({ slot, item: equipped(player, slot) })).filter((w) => w.item && slotItems.has(w.item.typeId));

async function wearSlot(player, o) {
  const f = new ActionFormData().title(o.name).body(T.slot);
  for (const s of SLOTS) f.button(s.label);
  const r = await f.show(player);
  if (r.canceled || r.selection === undefined) return;
  const slot = SLOTS[r.selection], before = equipped(player, slot);
  if (before && !slotItems.has(before.typeId)) {
    const q = await new MessageFormData().title(T.busyTitle).body(fill(T.busy, slot.label, before.nameTag || before.typeId)).button1(T.put).button2(T.cancel).show(player);
    if (q.canceled || q.selection !== 0) return;
    const now = equipped(player, slot); // what is there after the question was answered
    if (now && !slotItems.has(now.typeId)) {
      let moved = false;
      try { const bag = player.getComponent("minecraft:inventory").container; if (bag.emptySlotsCount > 0) { bag.addItem(now); moved = true; } } catch (e) {}
      if (!moved) return player.sendMessage("§c" + T.full);
    }
  }
  if (!canStack(player)) for (const w of wornSlots(player)) if (w.slot !== slot) equip(player, w.slot, null);
  player.sendMessage(equip(player, slot, o.slots[slot.key]) ? "§a" + fill(T.wore, o.name) : "§c" + T.fail);
${bridge ? '  mark(player);\n' : ''}}

function setArmorMode(player, on) {
  player.setDynamicProperty(ARMOR, on ? true : undefined);
  if (!on) for (const w of wornSlots(player)) equip(player, w.slot, null);
  offLeft.set(player.id, 3);
  send(player);
  player.sendMessage(on ? "§a" + T.armorOn : "§e" + T.armorOff);
}

// ---- menus · each row keeps its own action, so labels and presses cannot drift apart
async function page(player, title, body, rows) {
  const f = new ActionFormData().title(title).body(body);
  for (const r of rows) { if (r.icon) f.button(r.text, r.icon); else f.button(r.text); }
  const r = await f.show(player);
  if (r.canceled || r.selection === undefined) return;
  const row = rows[r.selection];
  if (row) await row.run();
}
const status = (player) => "§7" + T.stackLine + (canStack(player) ? "§a" + T.yes : "§c" + T.no) + (armorMode(player) ? "\\n§b" + T.modeLine : "");
const row = (player, o) => ({ text: o.name + (shown(player).includes(o) ? "\\n§2" + T.on : ""), icon: o.icon, run: () => (armorMode(player) ? wearSlot(player, o) : toggle(player, o)) });

async function category(player, c) {
  await page(player, CATS[c], "§e" + T.choose + "\\n" + status(player), [{ text: T.back, run: () => menu(player) }].concat(${mine}.filter((o) => o.cat === c).map((o) => row(player, o))));
}

async function takeOff(player) {
  const list = armorMode(player)
    ? wornSlots(player).map((w) => ({ name: slotItems.get(w.item.typeId).name + " (" + w.slot.label + ")", run: () => equip(player, w.slot, null) }))
    : shown(player).map((o) => ({ name: o.name, run: () => save(player, chosen(player).filter((x) => x !== o)) }));
  if (!list.length) return player.sendMessage("§e" + T.nothing);
  const off = (w) => { w.run();${bridge ? " mark(player);" : ""} player.sendMessage("§e" + fill(T.took, w.name)); };
  if (list.length === 1) return off(list[0]);
  await page(player, T.off, T.chooseOff, [{ text: "§c" + T.offAll, run: () => list.forEach(off) }].concat(list.map((w) => ({ text: "§c" + w.name, run: () => off(w) }))));
}

async function settings(player) {
  const armor = armorMode(player);
  const r = await new ModalFormData().title(T.settings).toggle(T.stack, canStack(player)).toggle(T.armor, armor).show(player);
  if (!r.canceled && r.formValues) {
    player.setDynamicProperty(STACK, r.formValues[0] ? true : undefined);
    if (!!r.formValues[1] !== armor) setArmorMode(player, !armor);
  }
  await menu(player);
}

async function menu(player) {
  const rows = [{ text: T.settings, run: () => settings(player) }, { text: "§c" + T.off, run: () => takeOff(player) }];
  if (CATS.length) CATS.forEach((name, c) => ${test ? '{ const first = ' + mine + '.find((o) => o.cat === c); if (first) rows.push({ text: name, icon: first.icon, run: () => category(player, c) }); }' : 'rows.push({ text: name, icon: OUTFITS.find((o) => o.cat === c).icon, run: () => category(player, c) })'});
  else for (const o of ${mine}) rows.push(row(player, o));
  await page(player, T.title, "§e" + (CATS.length ? T.chooseCat : T.choose) + "\\n" + status(player) + "\\n\\n§8" + T.madeWith, rows);
}

world.afterEvents.itemUse.subscribe((ev) => {
  const player = ev.source;
  if (ev.itemStack?.typeId === MENU_ITEM) system.run(() => { menu(player).catch(() => {}); });
});

${bridge ? `system.afterEvents.scriptEventReceive.subscribe((ev) => {
  const player = ev.sourceEntity, msg = String(ev.message).trim();
  if (!player || player.typeId !== "minecraft:player") return;
  if (ev.id === "${token}:wear") {
    const o = LINKED.find((x) => x.id === msg), cur = chosen(player);
    if (!o${lock ? ' || !may(player, o)' : ''}) return;
    if (armorMode(player)) { const slot = SLOTS.find((x) => o.old[x.key]); if (!wornSlots(player).some((w) => slotItems.get(w.item.typeId) === o)) equip(player, slot, o.slots[slot.key]); mark(player); }
    else if (!cur.includes(o)) save(player, cur.filter((x) => canStack(player) || !x.places.some((p) => o.places.includes(p))).concat(o));
    else mark(player);
  } else if (ev.id === "${token}:off") {
    const gone = (o) => o.id === msg || (!!o.old && !!o.old[msg]);
    if (armorMode(player)) { for (const w of wornSlots(player)) if (gone(slotItems.get(w.item.typeId))) equip(player, w.slot, null); mark(player); }
    else if (chosen(player).some(gone)) save(player, chosen(player).filter((o) => !gone(o)));
    else mark(player);
  }
}, { namespaces: ["${token}"] });

` : ''}// repeated for players who just joined or came into view · only for those wearing an outfit
system.runInterval(() => {
  for (const player of world.getPlayers()) {
${lock ? '    for (const w of wornSlots(player)) if (!may(player, slotItems.get(w.item.typeId))) equip(player, w.slot, null);\n' : ''}${bridge ? '    if (armorMode(player)) mark(player);\n' : ''}    if (!shown(player).length) { const n = offLeft.get(player.id); if (!n) continue; if (n > 1) offLeft.set(player.id, n - 1); else offLeft.delete(player.id); }
    send(player);
  }
}, 40);

${give || bridge ? `world.afterEvents.playerSpawn.subscribe((ev) => {
  if (!ev.initialSpawn) return;
  const player = ev.player;
  system.runTimeout(() => {
${bridge ? '    mark(player);\n' : ''}${give ? `${lock ? '    if (!' + mine + '.length) return;\n' : ''}    try {
      const bag = player.getComponent("minecraft:inventory").container;
      for (let i = 0; i < bag.size; i++) if (bag.getItem(i)?.typeId === MENU_ITEM) return;
      if (bag.addItem(new ItemStack(MENU_ITEM, 1))) player.dimension.spawnItem(new ItemStack(MENU_ITEM, 1), player.location);
    } catch (e) {}
` : ''}  }, 40);
});
` : ''}`;
}
