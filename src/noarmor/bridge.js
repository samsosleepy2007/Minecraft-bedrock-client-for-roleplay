/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */

export function expandCommand(cmd, items, ns) {
  const skip = (s, i) => {
    let depth = 0;
    for (; i < s.length; i++) {
      if (s[i] === '"') { for (i++; i < s.length && s[i] !== '"'; i++) if (s[i] === '\\') i++; } else if ('[{'.includes(s[i])) depth++;
      else if (']}'.includes(s[i]) && --depth === 0) return i + 1;
    }
    return -1;
  };
  const split = (s) => {
    const out = [];
    let depth = 0, quoted = false, from = 0;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '"' && s[i - 1] !== '\\') quoted = !quoted;
      else if (quoted) continue;
      else if ('[{'.includes(s[i])) depth++;
      else if (']}'.includes(s[i])) depth--;
      else if (s[i] === ',' && !depth) { out.push(s.slice(from, i)); from = i + 1; }
    }
    out.push(s.slice(from));
    return out.map((x) => x.trim()).filter(Boolean);
  };
  const find = (id) => { const s = String(id || '').trim().replace(/^"|"$/g, ''); return Object.prototype.hasOwnProperty.call(items, s) ? items[s] : null; };
  const turn = (text, virtual) => {
    let out = '', at = 0, worn = false;
    const re = /@[a-z]\[/gi;
    for (let m; (m = re.exec(text)); ) {
      const open = m.index + 2, end = skip(text, open);
      if (end < 0) break;
      const args = [];
      let first = true;
      for (const a of split(text.slice(open + 1, end - 1))) {
        const h = /^hasitem\s*=\s*([\s\S]*)$/.exec(a);
        if (!h) { args.push(a); continue; }
        const v = h[1].trim(), keep = [];
        for (const test of v[0] === '[' ? split(v.slice(1, -1)) : [v]) {
          const f = {};
          for (const kv of split(test.slice(1, -1))) { const e = kv.indexOf('='); f[kv.slice(0, e).trim()] = kv.slice(e + 1).trim(); }
          const it = find(f.item);
          if (!it || (f.location && f.location !== 'slot.armor.' + it.slot)) keep.push(test);
          else if (/^(0|\.\.0|!1\.\.)$/.test(f.quantity || '')) { keep.push(test); args.push('tag=!' + it.tag); }
          else {
            worn = true;
            if (virtual) args.push('tag=' + it.tag);
            else { keep.push(test); if (first) args.push('tag=!' + it.tag); first = false; }
          }
        }
        if (keep.length) args.push('hasitem=' + (keep.length > 1 ? '[' + keep.join(',') + ']' : keep[0]));
      }
      out += text.slice(at, open + 1) + args.join(',') + ']';
      at = re.lastIndex = end;
    }
    return { text: out + text.slice(at), worn };
  };
  const both = (text) => { if (!/hasitem/.test(text)) return [text]; const a = turn(text, false); return a.worn ? [a.text, turn(text, true).text] : [a.text]; };
  const r = /\breplaceitem\s+entity\s+/i.exec(cmd);
  if (r && !/\bexecute\s+(@|")/i.test(cmd)) {
    const from = r.index + r[0].length, tail = cmd.slice(from);
    const end = /^@[a-z]\[/i.test(tail) ? skip(tail, 2) : /^"/.test(tail) ? tail.indexOf('"', 1) + 1 : tail.search(/\s/);
    const w = end > 0 && /^\s+slot\.armor\.(head|chest|legs|feet)\s+\d+\s+(?:(?:destroy|keep)\s+)?([\w:.-]+)/i.exec(tail.slice(end));
    if (w) {
      const run = (what) => `${cmd.slice(0, r.index)}execute as ${tail.slice(0, end)} run scriptevent ${ns}:${what}`, slot = w[1].toLowerCase(), it = find(w[2]);
      if (it && it.slot === slot) return both(run('wear ' + it.id));
      if (/^(minecraft:)?air$/i.test(w[2]) && Object.values(items).some((x) => x.slot === slot)) return both(run('off ' + slot)).concat(both(cmd));
    }
  }
  return both(cmd);
}

export const suitTag = (token, id) => `${token}_${id}`;
export function linkedItems(suits, token) {
  const items = {};
  for (const s of suits) for (const [item, slot] of Object.entries(s.items)) items[item] = { id: s.id, slot, tag: suitTag(token, s.id) };
  return items;
}

export function bridgeScript(suits, token) {
  return `import * as mc from "@minecraft/server";

const NS = ${JSON.stringify(token)};
const SUITS = ${JSON.stringify(suits.map((s) => ({ id: s.id, tag: suitTag(token, s.id), slots: s.old, items: s.items })), null, 2)};
const ITEMS = ${JSON.stringify(linkedItems(suits, token))};
const suitOf = new Map(SUITS.flatMap((s) => Object.keys(s.items).map((id) => [id, s])));
const ARMOR = ["head", "chest", "legs", "feet"];
const expandCommand = ${expandCommand.toString()};
const failed = [];
const owner = new WeakMap(), place = new WeakMap(), held = new Map();
let run = null, getWorn = null;

function patch(cls, name, make) {
  const proto = cls && cls.prototype;
  if (!proto || !Object.prototype.hasOwnProperty.call(proto, name)) return;
  const next = make(proto[name]);
  try { Object.defineProperty(proto, name, { value: next, writable: true, configurable: true, enumerable: false }); } catch (e) { try { proto[name] = next; } catch (e2) {} }
  if (proto[name] !== next) failed.push(name);
}
const isPlayer = (p) => { try { return !!p && p.typeId === "minecraft:player"; } catch (e) { return false; } };
const ownerOf = (c) => { const p = owner.get(c) || c.entity; return isPlayer(p) ? p : null; };
const key = (slot) => String(slot).toLowerCase();
function suitAt(p, slot) {
  if (!ARMOR.includes(slot)) return undefined;
  const tags = p.getTags();
  return SUITS.find((s) => s.slots[slot] && tags.includes(s.tag));
}
function tell(p, what) { mc.system.run(() => { try { run.call(p, "scriptevent " + NS + ":" + what); } catch (e) { console.warn("[SleepyArmor] " + e); } }); }
function wear(p, s) { p.addTag(s.tag); tell(p, "wear " + s.id); }
function takeOff(p, s) { p.removeTag(s.tag); tell(p, "off " + s.id); }
function itemAt(p, slot, s) {
  const k = p.id + "|" + slot;
  let item = held.get(k);
  if (!item || s.items[item.typeId] !== slot) held.set(k, (item = new mc.ItemStack(s.slots[slot], 1)));
  return item;
}
function put(native, self, p, slotName, item) {
  const slot = key(slotName);
  if (!p || !ARMOR.includes(slot)) return native();
  const now = suitAt(p, slot), next = item ? suitOf.get(item.typeId) : undefined, fits = next && next.items[item.typeId] === slot;
  if (now && now !== next) takeOff(p, now);
  if (fits) {
    held.set(p.id + "|" + slot, item.clone());
    if (now !== next) wear(p, next);
    return true;
  }
  if (!item && now) {
    const real = getWorn.call(self, slotName);
    if (!real || !suitOf.has(real.typeId)) return true;
  }
  return native();
}
function slotView(p, slot, s, real) {
  const item = () => itemAt(p, slot, s);
  return new Proxy({}, {
    get(_, k) {
      if (k === "getItem") return () => item().clone();
      if (k === "hasItem") return () => true;
      if (k === "setItem") return (x) => { put(() => real.setItem(x), owner.get(real), p, slot, x); };
      if (k === "isValid") return typeof real.isValid === "function" ? () => true : true;
      const v = item()[k];
      return typeof v === "function" ? (...a) => item()[k](...a) : v;
    },
    set(_, k, v) { item()[k] = v; return true; },
    has: (_, k) => k in item(),
  });
}

try {
  run = mc.Entity.prototype.runCommand;
  for (const C of [mc.Entity, mc.Player]) {
    patch(C, "getComponent", (native) => function (id) { const c = native.apply(this, arguments); if (c && /equippable$/.test(String(c.typeId || id))) owner.set(c, this); return c; });
    patch(C, "getComponents", (native) => function () { const list = native.apply(this, arguments); for (const c of list) if (c && /equippable$/.test(String(c.typeId))) owner.set(c, this); return list; });
  }
  const E = mc.EntityEquippableComponent;
  getWorn = E && E.prototype.getEquipment;
  patch(E, "getEquipment", (native) => function (slot) {
    const p = ownerOf(this), s = p && suitAt(p, key(slot));
    return s ? itemAt(p, key(slot), s).clone() : native.apply(this, arguments);
  });
  patch(E, "setEquipment", (native) => function (slot, item) { return put(() => native.apply(this, arguments), this, ownerOf(this), slot, item); });
  patch(E, "getEquipmentSlot", (native) => function (slot) {
    const real = native.apply(this, arguments), p = ownerOf(this), s = p && suitAt(p, key(slot));
    if (!p) return real;
    owner.set(real, this);
    place.set(real, { p, slot });
    return s ? slotView(p, key(slot), s, real) : real;
  });
  patch(mc.ContainerSlot, "setItem", (native) => function (item) { const at = place.get(this); return at ? void put(() => native.apply(this, arguments), owner.get(this), at.p, at.slot, item) : native.apply(this, arguments); });
  const changed = (cmd) => { if (typeof cmd !== "string" || !/hasitem|replaceitem/i.test(cmd)) return null; const list = expandCommand(cmd, ITEMS, NS); return list.length === 1 && list[0] === cmd ? null : list; };
  for (const C of [mc.Entity, mc.Player, mc.Dimension]) {
    patch(C, "runCommand", (native) => function (cmd) {
      const list = changed(cmd);
      if (!list) return native.apply(this, arguments);
      let best, error;
      for (const c of list) { try { const r = native.call(this, c); if (!best || r.successCount > 0) best = r; } catch (e) { error = e; } }
      if (!best) throw error;
      return best;
    });
    patch(C, "runCommandAsync", (native) => async function (cmd) {
      const list = changed(cmd);
      if (!list) return native.apply(this, arguments);
      let best, error;
      for (const c of list) { try { const r = await native.call(this, c); if (!best || r.successCount > 0) best = r; } catch (e) { error = e; } }
      if (!best) throw error;
      return best;
    });
  }
} catch (e) { failed.push(String(e)); }
if (failed.length) console.warn("[SleepyArmor] the original scripts cannot see outfits worn without armor slots: " + failed.join(", "));
`;
}
