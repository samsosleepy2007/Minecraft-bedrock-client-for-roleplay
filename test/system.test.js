/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */
import { describe, it, expect } from 'vitest';
import JSZip from 'jszip';
import { readAddon } from '../src/noarmor/read.js';
import { buildOutfitPack } from '../src/noarmor/pack.js';
import { expandCommand } from '../src/noarmor/bridge.js';
import { zipOf, coatFiles, hairFiles } from './fixtures/outfitAddon.js';
import { game } from './fixtures/game.js';

const SKILL = `import { world, system, ItemStack, EquipmentSlot } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
const eq = (p) => p.getComponent("minecraft:equippable");
system.runInterval(() => {
  for (const p of world.getPlayers()) {
    const it = eq(p).getEquipment(EquipmentSlot.Chest);
    if (it?.typeId === "t:coat_chest") p.runCommand("effect @s speed");
    p.runCommand("effect @s[hasitem={item=t:coat_head,location=slot.armor.head}] jump");
    const s = eq(p).getEquipmentSlot(EquipmentSlot.Legs);
    if (s.hasItem() && s.typeId === "t:coat_legs") { s.nameTag = "legs " + ((s.nameTag ? +s.nameTag.split(" ")[1] : 0) + 1); p.setDynamicProperty("legs", s.getItem().nameTag); }
  }
}, 20);
world.afterEvents.itemUse.subscribe(async (ev) => {
  if (ev.itemStack.typeId !== "t:skill") return;
  const p = ev.source, r = await new ActionFormData().title("Skill").button("Wear").button("Off").button("Swap").show(p);
  if (r.canceled) return;
  if (r.selection === 0) for (const k of ["Head", "Chest", "Legs", "Feet"]) eq(p).setEquipment(k, new ItemStack("t:coat_" + k.toLowerCase(), 1));
  if (r.selection === 1) for (const k of ["Head", "Chest", "Legs", "Feet"]) eq(p).setEquipment(k, undefined);
  if (r.selection === 2) eq(p).setEquipment("Chest", new ItemStack("minecraft:diamond_chestplate", 1));
});
`;
const uuids = ['11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222'];
const addon = () => {
  const f = coatFiles();
  f['BP/manifest.json'] = '/*\nKEEP THIS NOTICE\n*/\n' + JSON.stringify({ format_version: 2, header: { name: 'pack.name', description: 'x', uuid: uuids[0], version: [2, 3, 4], min_engine_version: [1, 21, 0] }, modules: [{ type: 'data', uuid: '33333333-3333-4333-8333-333333333333', version: [1, 0, 0] }, { type: 'script', language: 'javascript', uuid: '44444444-4444-4444-8444-444444444444', version: [1, 0, 0], entry: 'scripts/main.js' }], dependencies: [{ uuid: uuids[1], version: [2, 3, 4] }, { module_name: '@minecraft/server', version: '1.15.0' }, { module_name: '@minecraft/server-ui', version: '1.3.0' }] });
  f['RP/manifest.json'] = { format_version: 2, header: { name: 'pack.name', description: 'x', uuid: uuids[1], version: [2, 3, 4], min_engine_version: [1, 21, 0] }, modules: [{ type: 'resources', uuid: '55555555-5555-4555-8555-555555555555', version: [1, 0, 0] }], dependencies: [{ uuid: uuids[0], version: [2, 3, 4] }] };
  f['RP/texts/en_US.lang'] = 'pack.name=Coat Skills\n';
  f['BP/scripts/main.js'] = SKILL;
  f['BP/functions/coat.mcfunction'] = '# skills\neffect @a[hasitem={item=t:coat_head,location=slot.armor.head}] glow\r\neffect @a[hasitem={item=t:coat_head,location=slot.armor.head,quantity=0}] plain\nreplaceitem entity @s slot.armor.head 0 t:coat_head 1 0\n';
  f['BP/functions/off.mcfunction'] = 'replaceitem entity @s slot.armor.head 0 air';
  f['BP/entities/pet.json'] = { format_version: '1.21.0', 'minecraft:entity': { description: { identifier: 't:pet' }, events: { 't:go': { queue_command: { command: 'effect @a[hasitem={item=t:coat_chest}] pet' } } } } };
  f['RP/sleepy_project.json'] = '{"data":"SECRET"}';
  f['RP/sounds/skill.ogg'] = 'sound';
  return f;
};
async function make({ system = true, state, more = [], moreKind = 'outfit', files = addon(), oneMenu } = {}) {
  const r = await readAddon('coat.mcaddon', await zipOf(files));
  const picks = r.outfits.map((outfit) => ({ outfit, name: outfit.name, kind: outfit.kind, hide: outfit.hide, system }));
  for (const f of more) for (const outfit of (await readAddon('hair.mcpack', await zipOf(f))).outfits) picks.push({ outfit, name: 'Hair', kind: moreKind, hide: 'none', system });
  const b = await buildOutfitPack(picks, [], { packName: 'Test', lang: 'en', state, oneMenu }), out = {};
  for (const f of Object.values((await JSZip.loadAsync(b.bytes)).files)) if (!f.dir) out[f.name] = /\.(json|js|txt|mcfunction|lang)$/.test(f.name) ? await f.async('string') : await f.async('uint8array');
  return { ...b, r, files: out, t: b.state.token };
}
const J = (s) => JSON.parse(s.replace(/^\s*\/\*[\s\S]*?\*\/\s*/, ''));

describe('commands that look for armor', () => {
  const items = { 't:head': { id: 'o1', slot: 'head', tag: 'x_o1' }, 't:chest': { id: 'o1', slot: 'chest', tag: 'x_o1' } }, ex = (c) => expandCommand(c, items, 'x');
  it('worn as armor or without it, never both at once', () => expect(ex('effect @a[r=5,hasitem={item=t:head,location=slot.armor.head}] speed 1')).toEqual(['effect @a[r=5,tag=!x_o1,hasitem={item=t:head,location=slot.armor.head}] speed 1', 'effect @a[r=5,tag=x_o1] speed 1']));
  it('a set of pieces, other items stay', () => expect(ex('say @a[hasitem=[{item=t:head,location=slot.armor.head},{item=t:chest},{item=minecraft:stick}]]')[1]).toBe('say @a[tag=x_o1,tag=x_o1,hasitem={item=minecraft:stick}]'));
  it('not wearing it', () => expect(ex('say @a[hasitem={item=t:head,quantity=0}]')).toEqual(['say @a[tag=!x_o1,hasitem={item=t:head,quantity=0}]']));
  it('what has nothing to do with it stays letter by letter', () => { for (const c of ['say hi', 'effect @a[hasitem={item=minecraft:stick}] speed', 'say @a[hasitem={item=t:head,location=slot.weapon.mainhand}]', 'replaceitem entity @s slot.armor.head 0 minecraft:stone 1 0', 'execute @a ~~~ replaceitem entity @s slot.armor.head 0 t:head', 'say @a[hasitem={item=t:head', 'say @a[name="a,[b"]']) expect(ex(c)).toEqual([c]); });
  it('putting it on and off by command', () => {
    expect(ex('execute as @a at @s run replaceitem entity @s[tag=a] slot.armor.head 0 destroy t:head 1 0')).toEqual(['execute as @a at @s run execute as @s[tag=a] run scriptevent x:wear o1']);
    expect(ex('replaceitem entity @a[hasitem={item=t:head}] slot.armor.head 0 air')).toEqual(['execute as @a[tag=!x_o1,hasitem={item=t:head}] run scriptevent x:off head', 'execute as @a[tag=x_o1] run scriptevent x:off head', 'replaceitem entity @a[tag=!x_o1,hasitem={item=t:head}] slot.armor.head 0 air', 'replaceitem entity @a[tag=x_o1] slot.armor.head 0 air']);
  });
});

const handed = async (m) => { const g = game(m.files, { major: 1 }), p = g.newPlayer('Ann'); await g.spawn(p); for (let i = 0; i < 3; i++) await g.tick(); return p.bag.map((i) => i.typeId.replace(m.t, 'x')); };
const listed = (m) => Object.entries(m.files).filter(([p]) => p.startsWith(`${m.t}_BP/items/`)).map(([, d]) => J(d)['minecraft:item'].description).filter((d) => d.menu_category.category !== 'none').map((d) => d.identifier.replace(m.t, 'x')).sort();
const items = (m) => m.items.map((x) => [x.menu, x.name, x.id.replace(m.t, 'x')]);
const QUIET = `import { world } from "@minecraft/server";
world.afterEvents.playerSpawn.subscribe(() => {});
`;
const GIVES = `import { world, system, ItemStack } from "@minecraft/server";
world.afterEvents.playerSpawn.subscribe((ev) => { if (ev.player.name === "Ann") system.runTimeout(() => ev.player.getComponent("minecraft:inventory").container.addItem(new ItemStack("t:coat_head", 1)), 40); });
system.runInterval(() => { for (const p of world.getPlayers()) if (p.getComponent("minecraft:equippable").getEquipment("Head")?.typeId === "t:coat_head") p.runCommand("effect @s speed"); }, 10);
`;
const twoLooks = () => { const f = coatFiles(), d = structuredClone(f['RP/attachables/coat_head.json'] || Object.entries(f).find(([p]) => /attachables\//.test(p))[1]); d['minecraft:attachable'].description.identifier = 't:cape'; d['minecraft:attachable'].description.textures.default = 'textures/t/alt'; f['RP/attachables/cape.json'] = d; f['BP/items/cape.json'] = { format_version: '1.20.50', 'minecraft:item': { description: { identifier: 't:cape' }, components: { 'minecraft:display_name': { value: 'Cape' }, 'minecraft:wearable': { slot: 'slot.armor.chest' } } } }; return f; };

describe('what a player holds to get dressed', () => {
  it('one outfit without a menu: an item that puts it on and takes it off, no menu', async () => {
    const m = await make({ files: hairFiles(), more: [] }), g = game(m.files, { major: 1 }), p = g.newPlayer('Ann'), it = m.items[0].id, on = () => Object.keys(p.V).filter((k) => p.V[k]).length;
    expect([m.items.length, m.items[0].menu, listed(m), await handed(m)]).toEqual([1, false, [it.replace(m.t, 'x')], []]);
    expect(await g.use(/^na[^_]+_BP/, p, it)).toEqual([]); expect(on()).toBe(1);
    await g.use(/^na[^_]+_BP/, p, it); expect(on()).toBe(0);
  });
  it('two add-ons with one outfit each: two items, wearing one takes the other off', async () => {
    const m = await make({ files: coatFiles(), more: [hairFiles()] }), g = game(m.files, { major: 1 }), p = g.newPlayer('Ann'), on = () => Object.keys(p.V).filter((k) => p.V[k]).map((k) => k.split('_').pop()).join();
    expect([m.items.map((x) => [x.menu, x.name]), listed(m), await handed(m)]).toEqual([[[false, 'Coat'], [false, 'Hair']], [m.items[1].id.replace(m.t, 'x')], []]);
    await g.use(/^na[^_]+_BP/, p, m.items[0].id); expect(on()).toBe('show1');
    await g.use(/^na[^_]+_BP/, p, m.items[1].id); expect(on()).toBe('show2');
  });
  it('several outfits in one add-on: a menu of its own with only those, handed to nobody', async () => {
    const m = await make({ files: twoLooks(), more: [hairFiles()] }), g = game(m.files, { major: 1 }), p = g.newPlayer('Ann');
    expect([m.items.map((x) => [x.menu, x.name]), listed(m).length, await handed(m)]).toEqual([[[true, 'coat'], [false, 'Hair']], 2, []]);
    expect((await g.use(/^na[^_]+_BP/, p, m.items[0].id, 'x'))[0].b).toEqual(['Settings', '§cTake off', 'Coat', 'Cape']);
    expect((await g.use(/^na[^_]+_BP/, p, `${m.t}:menu`, 'x'))[0].b).toEqual(['Settings', '§cTake off', 'Coat', 'Cape', 'Hair']);
  });
  it('an add-on with its own menu gets nothing new', async () => {
    const m = await make();
    expect([m.r.system.menu, m.items, listed(m), await handed(m)]).toEqual([true, [], [], []]);
  });
  it('one menu for everything only when asked for, and nobody is handed it', async () => {
    const m = await make({ more: [hairFiles()], oneMenu: true });
    expect([items(m), listed(m), await handed(m)]).toEqual([[[true, 'Test', 'x:menu']], ['x:menu'], []]);
  });
  it('scripts that do not dress anyone, or show no menu, are not a menu', async () => {
    const a = addon(), b = addon();
    a['BP/scripts/main.js'] = SKILL.replace(/setEquipment/g, 'getEquipment');
    b['BP/manifest.json'] = b['BP/manifest.json'].replace(/,\{"module_name":"@minecraft\/server-ui"[^}]*\}/, '');
    for (const files of [a, b]) { const m = await make({ files }); expect([m.r.system.menu, items(m)]).toEqual([false, [[false, 'Coat', 't:coat_head']]]); }
  });
  it('a script that hands out the armor itself: only its people get it, and using it dresses without an armor slot', async () => {
    const files = addon(); files['BP/scripts/main.js'] = GIVES;
    const m = await make({ files }), g = game(m.files, { major: 1 }), ann = g.newPlayer('Ann'), bob = g.newPlayer('Bob');
    await g.spawn(ann); await g.spawn(bob);
    expect([ann.bag.map((i) => i.typeId), bob.bag, listed(m)]).toEqual([['t:coat_head'], [], []]);
    expect(J(m.files[`${m.t}_1_BP/items/coat_head.json`])['minecraft:item'].components['minecraft:wearable']).toBeUndefined();
    await g.use(/^na[^_]+_BP/, ann, 't:coat_head'); g.state.effects.length = 0; await g.tick();
    expect([Object.values(ann.V).filter(Boolean).length, ann.worn, g.state.effects.includes('Ann speed')]).toEqual([1, {}, true]);
    await g.use(/^na[^_]+_BP/, ann, 't:coat_head'); expect(Object.values(ann.V).filter(Boolean).length).toBe(0);
  });
  it('a script that hands out nothing: still nothing', async () => {
    const files = addon(); files['BP/scripts/main.js'] = QUIET;
    expect(await handed(await make({ files }))).toEqual([]);
  });
});

const hex = (s) => s.replace(/[^\x20-\x7e]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')).replace(/ann/g, '\\x61\\x6e\\x6e');
const dresser = (item = {}, extra = '') => `/* LICENSE */
import { world, system, EquipmentSlot, ItemStack } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
const MENU_ITEM="t:ui";
const ITEMS=${hex(JSON.stringify([{ name: 'โค้ต [1]', icon: 'a', slots: { head: 't:coat_head', chest: 't:coat_chest', legs: 't:coat_legs', feet: 't:coat_feet' }, ng: {}, tw: {}, lock: true, allowed: ['ann'], give: true, effects: [], ...item }]))};
world.afterEvents.itemUse.subscribe((ev)=>{ if(ev.itemStack.typeId===MENU_ITEM) ev.source.getComponent("minecraft:equippable").setEquipment(EquipmentSlot.Head,new ItemStack(ITEMS[0].slots.head,1)); });
system.runInterval(()=>{},10);
world.afterEvents.playerSpawn.subscribe(()=>{});${extra}
`;
const locked = (item, extra) => { const f = addon(); for (const k of Object.keys(f)) if (/^BP\/(functions|entities|blocks|animation_controllers|dialogue)\//.test(k)) delete f[k]; f['BP/scripts/main.js'] = dresser(item, extra); return f; };

describe('an add-on whose script is only a dressing menu', () => {
  const dirs = (m) => [...new Set(Object.keys(m.files).map((p) => p.split('/')[0]))].length;
  const world = async (m) => { const g = game(m.files, { major: 1 }), menu = `${m.t}:menu`, p = {}; for (const n of ['Ann', 'Bob']) { p[n] = g.newPlayer(n); await g.spawn(p[n]); } return { g, menu, ...p, use: (who, ...a) => g.use(/^na[^_]+_BP/, who, menu, ...a), on: (who) => Object.keys(who.V).filter((k) => who.V[k]).map((k) => k.split('_').pop()).join(), given: (who) => who.bag.filter((i) => i.typeId === menu).length }; };
  it('alone: its own menu stays', async () => {
    const m = await make({ files: locked() });
    expect([m.r.system.only, m.items, dirs(m)]).toEqual([true, [], 4]);
  });
  it('with others: every add-on keeps its own way of dressing', async () => {
    const m = await make({ files: locked(), more: [hairFiles()] }), w = await world(m), hair = m.items[0].id;
    expect([m.items.map((x) => [x.menu, x.name]), m.carried.length, dirs(m), w.given(w.Ann), w.given(w.Bob)]).toEqual([[[false, 'Hair']], 2, 4, 0, 0]);
    await w.g.use(/_1_BP/, w.Ann, 't:ui'); expect(w.on(w.Ann)).toBe('show1');
    await w.g.use(/^na[^_]+_BP/, w.Ann, hair); expect(w.on(w.Ann)).toBe('show2');
    await w.g.use(/_1_BP/, w.Ann, 't:ui'); expect(w.on(w.Ann)).toBe('show1');
    await w.g.use(/_1_BP/, w.Bob, 't:ui'); expect(w.on(w.Bob)).toBe('');
  });
  it('left behind: its item works for its people only, and says so to others', async () => {
    const m = await make({ files: locked(), system: false }), w = await world(m), it = m.items[0].id;
    await w.g.use(/_BP/, w.Ann, it); await w.g.use(/_BP/, w.Bob, it);
    expect([w.on(w.Ann), w.on(w.Bob), w.Bob.msgs]).toEqual(['show1', '', ['§cOnly certain players may wear Coat']]);
  });
  it('asked to be one menu: one pair of packs, and only its people may wear it', async () => {
    const m = await make({ files: locked(), more: [hairFiles()], oneMenu: true }), w = await world(m);
    expect([m.carried, dirs(m), w.given(w.Ann), w.given(w.Bob)]).toEqual([[], 2, 0, 0]);
    await w.use(w.Ann, 'Coat'); expect(w.on(w.Ann)).toBe('show1');
    expect([(await w.use(w.Bob, 'Coat')).map((f) => f.b), w.on(w.Bob)]).toEqual([[['Settings', '§cTake off', 'Hair']], '']);
    await w.use(w.Bob, 'Hair'); expect(w.on(w.Bob)).toBe('show2');
  });
  it('the people list holds in armor slot mode too', async () => {
    const m = await make({ files: locked(), more: [hairFiles()], oneMenu: true }), w = await world(m), id = Object.keys(m.files).map((p) => /_BP\/items\/(o\w+)_head\.json$/.exec(p)?.[1]).filter(Boolean).find((x) => m.r.outfits[0].id === x);
    w.Bob.worn.Head = w.g.item(`${m.t}:${id}_head`); w.Ann.worn.Head = w.g.item(`${m.t}:${id}_head`);
    for (let i = 0; i < 4; i++) await w.g.tick();
    expect([!!w.Bob.worn.Head, !!w.Ann.worn.Head]).toEqual([false, true]);
  });
  it('anything more than dressing comes along whole', async () => {
    for (const files of [locked({ effects: [{ id: 'speed' }] }), locked({ ng: { head: 't:x' } }), locked({}, '\nworld.afterEvents.entityHitEntity.subscribe(()=>{});'), locked({}, '\nconst WEAPONS=[];'), { ...locked(), 'BP/scripts/skill.js': 'export {};' }]) {
      const m = await make({ files, more: [hairFiles()], oneMenu: true });
      expect([m.r.system.only, dirs(m)]).toEqual([false, 4]);
      expect(m.files[`${m.t}_BP/scripts/main.js`]).toContain('"allowed":["ann"]');
    }
  });
  it('a category with nothing for this player is not shown', async () => {
    const m = await make({ files: locked(), more: [hairFiles()], oneMenu: true, moreKind: 'head' }), w = await world(m), first = async (who) => (await w.use(who, 'x'))[0].b;
    expect([await first(w.Ann), await first(w.Bob)]).toEqual([['Settings', '§cTake off', 'Heads', 'Outfits'], ['Settings', '§cTake off', 'Hair']]);
  });
  it('no list, nothing about it in the menu', async () => {
    const m = await make({ files: locked({ lock: false }), more: [hairFiles()], oneMenu: true });
    expect(m.files[`${m.t}_BP/scripts/main.js`]).not.toMatch(/"allowed"|may\(/);
  });
});

describe('the original packs come along', () => {
  it('whole, under new ids, tied to each other, scripts untouched', async () => {
    const { files: f, t, r, carried } = await make(), bp = J(f[`${t}_1_BP/manifest.json`]), rp = J(f[`${t}_1_RP/manifest.json`]);
    expect([r.system.has, r.notes]).toEqual([['script', 'functions', 'world'], []]);
    expect(carried).toEqual(['[Original] Coat Skills BP (coat.mcaddon)', '[Original] Coat Skills RP (coat.mcaddon)']);
    expect([bp.header.name, bp.dependencies[0].uuid, rp.dependencies[0].uuid]).toEqual(['[Original] Coat Skills', rp.header.uuid, bp.header.uuid]);
    const ids = [bp, rp].flatMap((m) => [m.header.uuid, ...m.modules.map((x) => x.uuid)]);
    expect(new Set(ids).size).toBe(5);
    expect(ids.some((x) => /^(\d)\1{7}-/.test(x))).toBe(false);
    expect(f[`${t}_1_BP/manifest.json`].startsWith('/*\nKEEP THIS NOTICE\n*/')).toBe(true);
    expect(f[`${t}_1_BP/scripts/main.js`]).toBe(SKILL);
    expect(bp.dependencies.slice(1)).toEqual([{ module_name: '@minecraft/server', version: '1.15.0' }, { module_name: '@minecraft/server-ui', version: '1.3.0' }]);
    expect(f[`${t}_1_RP/sounds/skill.ogg`]).toBeTruthy();
    expect(Object.keys(f).filter((p) => /sleepy_project/.test(p))).toEqual([]);
    expect(JSON.stringify(Object.values(f))).not.toContain('SECRET');
    expect(f[`${t}_BP/README.txt`]).toContain('[Original] Coat Skills BP');
  });
  it('the player file is only in the converted pack, whatever it is called', async () => {
    const files = addon(), sealed = JSON.stringify({ format_version: '1.10.0', 'minecraft:client_entity': { description: { identifier: 'minecraft:player', textures: { aura: 'textures/x/aura' } } } }).replace('minecraft:player', '\\u006dinecraft:player');
    files['RP/entity/hero/custom.json'] = '/* mine */\n' + sealed;
    files['RP/entity/pet.entity.json'] = { format_version: '1.10.0', 'minecraft:client_entity': { description: { identifier: 't:pet' } } };
    const { files: f, t, r } = await make({ files });
    expect(r.player).toBeTruthy();
    expect(Object.keys(f).filter((p) => /_RP\/entity\//.test(p)).sort()).toEqual([`${t}_1_RP/entity/pet.entity.json`, `${t}_RP/entity/player.entity.json`]);
  });
  it('the ids stay when the pack is built again', async () => {
    const a = await make(), b = await make({ state: a.state }), m = (x) => J(x.files[`${x.t}_1_BP/manifest.json`]);
    expect(m(b).header.uuid).toBe(m(a).header.uuid);
    expect(m(b).modules.map((x) => x.uuid)).toEqual(m(a).modules.map((x) => x.uuid));
    expect(m(b).header.version[2]).toBe(m(a).header.version[2] + 1);
  });
  it('turned off: one pair of packs, nothing about it inside', async () => {
    const { files: f, t, state } = await make({ system: false });
    expect([...new Set(Object.keys(f).map((p) => p.split('/')[0]))].sort()).toEqual([`${t}_BP`, `${t}_RP`]);
    expect(f[`${t}_BP/scripts/main.js`]).not.toMatch(/scriptEventReceive|mark\(|"old"/);
    expect(state.old).toBeUndefined();
  });
  it('an add-on without systems adds no pack', async () => {
    const { files: f } = await make({ files: hairFiles() });
    expect(new Set(Object.keys(f).map((p) => p.split('/')[0])).size).toBe(2);
  });
});

describe.each([1, 2])('the original scripts in the game, api %i', (major) => {
  const start = async (o) => { const m = await make(o), g = game(m.files, { major }), ann = g.newPlayer('Ann'), bob = g.newPlayer('Bob'); await g.spawn(ann); await g.spawn(bob); g.state.effects.length = 0; const menu = `${m.t}:menu`; return { ...m, g, ann, bob, on: () => Object.keys(ann.V).filter((k) => ann.V[k]).map((k) => k.split('_').pop()).join(), our: (...a) => g.use(/^na[^_]+_BP/, ann, menu, ...a), old: (...a) => g.use(/_1_BP/, ann, 't:skill', ...a), fx: async () => { g.state.effects.length = 0; await g.tick(); return [...g.state.effects].sort(); } }; };
  it('see an outfit chosen in the new menu as worn armor', async () => {
    const w = await start();
    expect(w.g.state.warnings).toEqual([]);
    expect(await w.fx()).toEqual([]);
    await w.our('Coat');
    expect([w.on(), w.ann.worn]).toEqual(['show1', {}]);
    expect(await w.fx()).toEqual(['Ann jump', 'Ann speed']);
    await w.our('Take off');
    expect([w.on(), await w.fx(), [...w.ann.tags]]).toEqual(['', [], []]);
  });
  it('their own menu dresses without armor slots and undresses', async () => {
    const w = await start();
    w.ann.worn.Chest = w.g.item('minecraft:iron_chestplate');
    await w.old('Wear');
    expect([w.on(), w.ann.worn.Chest.typeId, Object.keys(w.ann.worn)]).toEqual(['show1', 'minecraft:iron_chestplate', ['Chest']]);
    expect(await w.fx()).toEqual(['Ann jump', 'Ann speed']);
    await w.old('Off');
    expect([w.on(), w.ann.worn.Chest?.typeId, [...w.ann.tags]]).toEqual(['', undefined, []]);
    await w.old('Wear'); await w.old('Swap');
    expect([w.on(), w.ann.worn.Chest.typeId]).toEqual(['', 'minecraft:diamond_chestplate']);
  });
  it('what they write on the piece stays while it is worn', async () => {
    const w = await start();
    await w.our('Coat'); await w.g.tick(); await w.g.tick(); await w.g.tick();
    expect(w.g.state.packs.find((k) => /_1_BP/.test(k.dir)).wrap(w.ann).getDynamicProperty('legs')).toBe('legs 3');
  });
  it('the piece really worn as armor still works', async () => {
    const w = await start();
    w.ann.worn.Chest = w.g.item('t:coat_chest'); w.ann.worn.Head = w.g.item('t:coat_head');
    expect(await w.fx()).toEqual(['Ann jump', 'Ann speed']);
    await w.our('Coat');
    expect(await w.fx()).toEqual(['Ann jump', 'Ann speed']);
  });
  it('functions and events of the add-on', async () => {
    const w = await start(), fn = `${w.t}_1_BP/functions/`;
    await w.g.run(w.ann, fn + 'coat.mcfunction');
    expect([w.on(), w.ann.worn, w.g.state.effects]).toEqual(['show1', {}, ['Ann plain', 'Bob plain']]);
    w.g.state.effects.length = 0;
    await w.g.run(w.bob, fn + 'coat.mcfunction');
    expect(w.g.state.effects).toEqual(['Ann glow', 'Bob plain']);
    expect(J(w.files[`${w.t}_1_BP/entities/pet.json`])['minecraft:entity'].events['t:go'].queue_command.command).toEqual([expect.stringContaining('tag=!'), expect.stringMatching(/^effect @a\[tag=\w+\] pet$/)]);
    await w.g.run(w.ann, fn + 'off.mcfunction');
    expect(w.on()).toBe('');
  });
  it('armor slot mode: the same, and noticed when the armor is taken off by hand', async () => {
    const w = await start();
    await w.our('Settings', [false, true]);
    await w.our('Coat', 'Head');
    expect([w.on(), w.ann.worn.Head.typeId]).toEqual(['', expect.stringMatching(/_head$/)]);
    expect(await w.fx()).toEqual(['Ann jump', 'Ann speed']);
    delete w.ann.worn.Head;
    await w.g.tick();
    expect(await w.fx()).toEqual([]);
    await w.old('Wear');
    expect(Object.values(w.ann.worn).map((x) => x.typeId)).toEqual([expect.stringMatching(new RegExp(`^${w.t}:o`))]);
    await w.old('Off');
    expect(w.ann.worn).toEqual({});
  });
  it('someone else and other items are left alone', async () => {
    const w = await start({ more: [hairFiles()] });
    await w.our('Hair');
    expect([await w.fx(), [...w.ann.tags]]).toEqual([[], []]);
    await w.old('Swap');
    expect([w.ann.worn.Chest.typeId, w.on()]).toEqual(['minecraft:diamond_chestplate', 'show2']);
  });
  it('a game that does not allow it: scripts still run, and the log says so', async () => {
    const m = await make(), g = game(m.files, { major, frozen: true }), ann = g.newPlayer('Ann');
    expect(g.state.warnings.join()).toMatch(/cannot see outfits/);
    ann.worn.Chest = g.item('t:coat_chest');
    await g.tick();
    expect(g.state.effects).toContain('Ann speed');
  });
});
