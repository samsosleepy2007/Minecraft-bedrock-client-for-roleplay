/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */
import vm from 'node:vm';

const split = (s) => { const out = []; let d = 0, f = 0; for (let i = 0; i < s.length; i++) { if ('[{'.includes(s[i])) d++; else if (']}'.includes(s[i])) d--; else if (s[i] === ',' && !d) { out.push(s.slice(f, i)); f = i + 1; } } out.push(s.slice(f)); return out.map((x) => x.trim()); };

export function game(files, { major = 1, frozen = false } = {}) {
  const state = { players: [], effects: [], warnings: [], queue: [], ticks: [], packs: [], errors: [] };
  const newPlayer = (name) => { const p = { id: name, name, tags: new Set(), worn: {}, bag: [], V: {}, msgs: [] }; state.players.push(p); return p; };
  const matches = (p, sel) => split(/^@\w\[([\s\S]*)\]$/.exec(sel)?.[1] || '').filter(Boolean).every((a) => {
    const i = a.indexOf('='), k = a.slice(0, i), v = a.slice(i + 1);
    if (k === 'tag') return v[0] === '!' ? !p.tags.has(v.slice(1)) : p.tags.has(v);
    if (k === 'name') return v === p.name;
    if (k !== 'hasitem') throw new Error('selector ' + a);
    return (v[0] === '[' ? split(v.slice(1, -1)) : [v]).every((t) => { const f = Object.fromEntries(split(t.slice(1, -1)).map((x) => x.split('='))); const slot = f.location && { head: 'Head', chest: 'Chest', legs: 'Legs', feet: 'Feet' }[f.location.split('.').pop()]; const has = Object.entries(p.worn).some(([s, x]) => (!slot || s === slot) && x.typeId === f.item); return f.quantity === '0' ? !has : has; });
  });
  const command = (p, cmd) => {
    let m;
    if ((m = /^execute as (@\w(?:\[[\s\S]*?\])?) run ([\s\S]+)$/.exec(cmd))) { const who = m[1].startsWith('@s') ? [p] : state.players; let n = 0; for (const x of who) if (matches(x, m[1])) n += command(x, m[2]); return n; }
    if ((m = /^scriptevent (\S+) ?(.*)$/.exec(cmd))) { state.queue.push([p, m[1], m[2]]); return 1; }
    if ((m = /^effect (@\w(?:\[[\s\S]*\])?) (\S+)/.exec(cmd))) { const l = (m[1].startsWith('@s') ? [p] : state.players).filter((x) => matches(x, m[1])); l.forEach((x) => state.effects.push(x.name + ' ' + m[2])); return l.length; }
    if ((m = /^replaceitem entity @s slot\.armor\.(\w+) 0 (\S+)/.exec(cmd))) { const s = m[1][0].toUpperCase() + m[1].slice(1); if (/air$/.test(m[2])) delete p.worn[s]; else p.worn[s] = item(m[2]); return 1; }
    if (/^clear /.test(cmd)) return 0;
    throw new Error('command ' + cmd);
  };
  const known = new Set(Object.entries(files).filter(([p]) => /_BP\/items\//.test(p)).map(([, d]) => /"(?:identifier|\\u0069[^"]*)"\s*:\s*("(?:[^"\\]|\\.)*")/.exec(d)?.[1]).filter(Boolean).map((x) => JSON.parse(x)));
  const item = (typeId, more = {}) => { if (!known.has(typeId) && !typeId.startsWith('minecraft:')) throw new Error('no item ' + typeId); return { typeId, nameTag: undefined, lore: [], ...more }; };

  function start(dir) {
    const props = new Map(), on = { itemUse: [], playerSpawn: [], scriptEvent: [] }, wraps = new Map(), raw = new WeakMap();
    class ItemStack { constructor(id, amount = 1) { Object.assign(this, item(id), { amount }); } clone() { return Object.assign(Object.create(ItemStack.prototype), this, { lore: [...this.lore] }); } getLore() { return [...this.lore]; } setLore(l) { this.lore = l || []; } }
    const wrapItem = (x) => x && Object.assign(Object.create(ItemStack.prototype), x);
    class Component { get typeId() { return raw.get(this).id; } }
    class ContainerSlot { getItem() { const { p, s } = raw.get(this); return wrapItem(p.worn[s]); } setItem(x) { const { p, s } = raw.get(this); if (x) p.worn[s] = { ...x }; else delete p.worn[s]; } hasItem() { const { p, s } = raw.get(this); return !!p.worn[s]; } }
    if (major === 1) ContainerSlot.prototype.isValid = () => true; else Object.defineProperty(ContainerSlot.prototype, 'isValid', { get: () => true });
    class EntityEquippableComponent extends Component {
      getEquipment(s) { return wrapItem(raw.get(this).p.worn[s]); }
      setEquipment(s, x) { const p = raw.get(this).p; if (x) { if (!(x instanceof ItemStack)) throw new Error('not an ItemStack'); p.worn[s] = { ...x }; } else delete p.worn[s]; return true; }
      getEquipmentSlot(s) { const c = new ContainerSlot(); raw.set(c, { p: raw.get(this).p, s }); return c; }
    }
    if (major === 2) Object.defineProperty(EntityEquippableComponent.prototype, 'entity', { get() { return wrap(raw.get(this).p); } });
    class Entity {
      get typeId() { return 'minecraft:player'; } get id() { return raw.get(this).id; } get name() { return raw.get(this).name; } get location() { return { x: 0, y: 0, z: 0 }; }
      get dimension() { return { spawnItem() {} }; }
      getTags() { return [...raw.get(this).tags]; } hasTag(t) { return raw.get(this).tags.has(t); } addTag(t) { raw.get(this).tags.add(t); return true; } removeTag(t) { return raw.get(this).tags.delete(t); }
      getDynamicProperty(k) { return props.get(this.id + k); } setDynamicProperty(k, v) { if (v === undefined) props.delete(this.id + k); else props.set(this.id + k, v); }
      runCommand(c) { return { successCount: command(raw.get(this), c.replace(/^\//, '')) }; }
      getComponent(id) { const p = raw.get(this); if (/equippable$/.test(id)) { const c = new EntityEquippableComponent(); raw.set(c, { p, id: 'minecraft:equippable' }); return c; } if (/inventory$/.test(id)) return { typeId: 'minecraft:inventory', container: { get size() { return 36; }, get emptySlotsCount() { return 36 - p.bag.length; }, getItem: (i) => wrapItem(p.bag[i]), addItem: (x) => { p.bag.push({ ...x }); }, setItem: (i, x) => { if (x) p.bag[i] = { ...x }; else p.bag.splice(i, 1); } } }; return undefined; }
      getComponents() { return [this.getComponent('equippable')]; }
    }
    if (major === 1) Entity.prototype.runCommandAsync = async function (c) { return this.runCommand(c); };
    class Player extends Entity { sendMessage(m) { raw.get(this).msgs.push(m); } playAnimation(a, o) { for (const m of (o?.stopExpression || '').matchAll(/v\.(\w+) = (\d)/g)) raw.get(this).V[m[1]] = +m[2]; } playSound() {} }
    if (frozen) for (const C of [Entity, Player, EntityEquippableComponent, ContainerSlot]) Object.freeze(C.prototype);
    const wrap = (p) => { if (!wraps.has(p)) { const w = Object.create(Player.prototype); raw.set(w, p); wraps.set(p, w); } return wraps.get(p); };
    class Dimension { runCommand(c) { return { successCount: command({ name: 'server', tags: new Set(), worn: {} }, c) }; } }
    const signal = (l) => ({ subscribe: (f) => { l.push(f); return f; }, unsubscribe() {} }), none = new Proxy({}, { get: () => signal([]) });
    const pending = [];
    const mc = { ItemStack, ContainerSlot, EntityEquippableComponent, Entity, Player, Dimension, EquipmentSlot: { Head: 'Head', Chest: 'Chest', Legs: 'Legs', Feet: 'Feet', Mainhand: 'Mainhand', Offhand: 'Offhand' }, world: { getPlayers: () => state.players.map(wrap), getAllPlayers: () => state.players.map(wrap), sendMessage() {}, getDimension: () => new Dimension(), getDynamicProperty: (k) => props.get('w' + k), setDynamicProperty: (k, v) => props.set('w' + k, v), beforeEvents: none, afterEvents: new Proxy({ itemUse: signal(on.itemUse), playerSpawn: signal(on.playerSpawn) }, { get: (o, k) => o[k] || signal([]) }) }, system: { currentTick: 0, run: (f) => { pending.push(f); return 1; }, runInterval: (f, n = 1) => { state.ticks.push([f, n]); return 1; }, runTimeout: (f) => { pending.push(f); return 1; }, clearRun() {}, afterEvents: { scriptEventReceive: { subscribe: (f, o) => on.scriptEvent.push([f, o]) } }, beforeEvents: none } };
    const answers = [], forms = [];
    const Form = function () { const f = { b: [] }, a = new Proxy({}, { get: (_, k) => { if (k === 'then') return undefined; if (k === 'show') return async () => { forms.push(f); const x = answers.shift(); if (x === undefined) return { canceled: true }; if (Array.isArray(x)) return { canceled: false, formValues: x }; const i = f.b.findIndex((t) => t.replace(/§./g, '').includes(x)); if (i < 0) throw new Error(`no button ${x} in ${f.b}`); return { canceled: false, selection: i }; }; return (...v) => { if (/^button/.test(k)) f.b.push(String(v[0])); else f[k] = (f[k] || []).concat([v]); return a; }; } }); return a; };
    const ui = { ActionFormData: Form, MessageFormData: Form, ModalFormData: Form };
    const ctx = vm.createContext({ console: { warn: (m) => state.warnings.push(String(m)), log() {}, error: (m) => state.warnings.push(String(m)) }, __mc: mc, __ui: ui });
    const done = new Set();
    const load = (path) => {
      if (done.has(path)) return; done.add(path);
      if (files[path] === undefined) throw new Error('no module ' + path);
      const src = String(files[path]).replace(/^\s*import\s+([\s\S]*?)\s*from\s*(["'])((?:(?!\2).)+)\2;?/gm, (_, what, q, from) => { const spec = JSON.parse('"' + from + '"'), m = spec === '@minecraft/server' ? '__mc' : '__ui'; if (spec[0] === '.') throw new Error('import'); return what.startsWith('*') ? `const ${what.replace(/^\*\s*as\s*/, '')} = ${m};` : `const ${what.replace(/\bas\b/g, ':')} = ${m};`; }).replace(/^\s*import\s*(["'])((?:(?!\1).)+)\1;?/gm, (_, q, spec) => { load(new URL(spec, 'file:///' + path).pathname.slice(1)); return ''; });
      vm.runInContext(`(() => {\n${src}\n})()`, ctx, { filename: path });
    };
    const manifest = JSON.parse(files[dir + 'manifest.json'].replace(/^\s*\/\*[\s\S]*?\*\/\s*/, '')), entry = manifest.modules.find((m) => m.type === 'script')?.entry;
    if (entry) load(dir + entry);
    state.packs.push({ dir, on, wrap, pending, answers, forms, mc });
  }
  for (const p of Object.keys(files).sort()) if (/^[^/]*_BP\/manifest\.json$/.test(p)) start(p.slice(0, -'manifest.json'.length));
  const settle = async () => { for (let i = 0; i < 12; i++) { for (const k of state.packs) for (const f of k.pending.splice(0)) f(); for (const [p, id, msg] of state.queue.splice(0)) for (const k of state.packs) for (const [f, o] of k.on.scriptEvent) if (!o?.namespaces || o.namespaces.includes(id.split(':')[0])) f({ id, message: msg, sourceEntity: k.wrap(p) }); await new Promise((r) => setTimeout(r, 0)); } };
  return {
    state, newPlayer, command, settle, item,
    tick: async (n = 40) => { for (const [f, every] of state.ticks) if (n % every === 0 || every === 1) f(); await settle(); },
    use: async (pack, p, typeId, ...answers) => { const k = state.packs.find((x) => pack.test(x.dir)); k.answers.length = k.forms.length = 0; k.answers.push(...answers); for (const f of k.on.itemUse) f({ source: k.wrap(p), itemStack: { typeId } }); await settle(); return k.forms; },
    spawn: async (p) => { for (const k of state.packs) for (const f of k.on.playerSpawn) f({ initialSpawn: true, player: k.wrap(p) }); await settle(); },
    run: async (p, path) => { for (const line of String(files[path]).split('\n')) if (line.trim() && !line.startsWith('#')) command(p, line); await settle(); },
  };
}
