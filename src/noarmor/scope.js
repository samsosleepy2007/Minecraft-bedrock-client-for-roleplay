/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */
// Molang helpers: give every variable of an outfit its own name, so it can live inside the player entity.

/** Variables the game itself fills in on the player; an outfit that only reads them keeps reading the real ones. */
const GAME_VARS = new Set([
  'is_first_person', 'is_paperdoll', 'map_face_icon', 'attack_time', 'bob_animation', 'swim_amount', 'gliding_speed_value',
  'player_x_rotation', 'player_arm_height', 'is_brandishing_spear', 'is_holding_left', 'is_holding_right', 'is_sneaking',
  'short_arm_offset_left', 'short_arm_offset_right', 'use_item_startup_progress', 'use_item_interval_progress',
  'damage_nearby_mobs', 'charge_amount', 'is_using_vr', 'is_horizontal_splitscreen', 'is_vertical_splitscreen',
]);

const VAR = /\b(?:v|variable)\.(\w+)/gi;
/** Run fn on the parts of a Molang text that are not inside quotes. */
const outside = (s, fn) => String(s).split(/('[^']*')/).map((x, i) => (i % 2 ? x : fn(x))).join('');

/** Every string inside a value (object keys are not included). */
export function stringsOf(o, out = []) {
  if (typeof o === 'string') out.push(o);
  else if (o && typeof o === 'object') for (const v of Object.values(o)) stringsOf(v, out);
  return out;
}

/** Copy of a value with fn applied to every string. */
export function mapStrings(o, fn) {
  if (typeof o === 'string') return fn(o);
  if (Array.isArray(o)) return o.map((x) => mapStrings(x, fn));
  if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, mapStrings(v, fn)]));
  return o;
}

/**
 * Names for one outfit.
 * @param {string[]} texts all Molang of the outfit
 * @param {string} prefix put in front of its variable names
 * @param {{slot?:string, extra?:string[]}} opt slot = the armor slot it was made for · extra = variables set without a Molang assignment
 */
export function makeScope(texts, prefix, opt = {}) {
  const set = new Set((opt.extra || []).map((x) => x.toLowerCase()));
  const used = new Set();
  const optional = new Set(); // read with ?? : the outfit handles "not set" itself
  for (const s of texts) {
    outside(s, (x) => {
      const y = x.replace(/\b(?:c|context)\.owning_entity\s*->\s*(?:v|variable)\.\w+/gi, '');
      for (const m of y.matchAll(/\b(?:v|variable)\.(\w+)(?:\.\w+)*\s*=(?!=)/gi)) set.add(m[1].toLowerCase());
      for (const m of y.matchAll(VAR)) used.add(m[1].toLowerCase());
      for (const m of y.matchAll(/\b(?:v|variable)\.(\w+)(?:\.\w+)*\s*\?\?/gi)) optional.add(m[1].toLowerCase());
      return x;
    });
  }
  const own = (n) => set.has(n) || !GAME_VARS.has(n);
  const slot = opt.slot || 'chest';
  const rename = (s) =>
    outside(s, (x) =>
      x
        .replace(/\b(?:c|context)\.owning_entity\s*->\s*(?:v|variable)\.(\w+)/gi, '\u0001$1') // the player's own variable
        .replace(/\b(?:c|context)\.owning_entity\s*->\s*/gi, '')
        .replace(/\b(?:c|context)\.is_first_person\b/gi, '\u0001is_first_person')
        .replace(/\b(?:c|context)\.item_slot\b/gi, `'${slot}'`)
        .replace(/\b(?:c|context)\.\w+/gi, '0')
        .replace(/\b(?:q|query)\.owner_identifier\b/gi, "'minecraft:player'")
        .replace(/\b(?:v|variable)\.is_enchanted\b/gi, (m) => (set.has('is_enchanted') ? m : '0'))
        .replace(VAR, (m, n) => (own(n.toLowerCase()) ? `v.${prefix}${n.toLowerCase()}` : `v.${n}`))
        .replace(/\u0001/g, 'v.')
    ).replace(/\b(?:q|query)\.is_owner_identifier_any\(([^)]*)\)/gi, (m, a) => (/minecraft:player/.test(a) ? '1' : '0'));
  // read but never set: 0, as the game would answer, without filling its error log
  const defaults = [...used].filter((n) => own(n) && !set.has(n) && !optional.has(n) && n !== 'is_enchanted').map((n) => `v.${prefix}${n} = 0;`);
  return { rename, defaults, name: (n) => (own(n.toLowerCase()) ? prefix + n.toLowerCase() : n) };
}

/** One Molang statement per entry, each closed, without anything that would stop the player's own script. */
export function statements(list) {
  const out = [];
  for (const raw of [].concat(list || [])) {
    if (typeof raw !== 'string') continue;
    const s = raw.trim();
    if (!s || /^return\b[^{}]*$/i.test(s)) continue;
    out.push(/[;{]$/.test(s) ? s : s + ';');
  }
  return out;
}

/** Commands and events can stand between Molang in timelines; they belong to the original add-on. */
export const molangOnly = (v) => {
  const list = [].concat(v || []).filter((s) => typeof s === 'string' && !/^\s*[/@]/.test(s));
  return Array.isArray(v) ? list : list[0];
};
