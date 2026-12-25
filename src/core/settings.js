/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */
import { textureMB } from './texture.js';

export const RESOLUTIONS = [1, 0.5, 0.25, 0.125];
export const MAX_LODS = 4;

const L = (distance, resolution, minCubeSize = 0, dedupePlanes = false) => ({ distance, resolution, minCubeSize, dedupePlanes });

export const PRESETS = {
  saver: {
    lodCount: 3,
    levels: [L(8, 1), L(16, 0.25, 1), L(32, 0.125, 2), L(48, 0.125, 3), L(64, 0.125, 3)],
    physicsOffFrom: 1,
    hide: { enabled: true, distance: 48 },
    memoryMode: 'full',
    armorStand: true,
    debug: false,
  },
  balanced: {
    lodCount: 2,
    levels: [L(8, 1), L(20, 0.5, 0.5), L(40, 0.25, 1), L(56, 0.125, 2), L(72, 0.125, 2)],
    physicsOffFrom: 1,
    hide: { enabled: true, distance: 64 },
    memoryMode: 'full',
    armorStand: true,
    debug: false,
  },
  quality: {
    lodCount: 1,
    levels: [L(8, 1), L(32, 0.5, 0), L(48, 0.25, 0.5), L(64, 0.125, 1), L(80, 0.125, 1)],
    physicsOffFrom: 2,
    hide: { enabled: false, distance: 96 },
    memoryMode: 'full',
    armorStand: true,
    debug: false,
  },
};

export const defaultSettings = () => structuredClone(PRESETS.balanced);

function normLevels(src, base) {
  const lv = [];
  for (let i = 0; i <= MAX_LODS; i++) {
    const l = { ...base.levels[i], ...((src || [])[i] || {}) };
    lv.push({
      distance: Math.max(1, Number(l.distance) || base.levels[i].distance),
      resolution: RESOLUTIONS.includes(Number(l.resolution)) ? Number(l.resolution) : base.levels[i].resolution,
      minCubeSize: Math.max(0, Number(l.minCubeSize) || 0),
      dedupePlanes: false,
    });
  }
  return lv;
}

function normProfile(o, base, minCount) {
  o.lodCount = Math.min(MAX_LODS, Math.max(minCount, Math.round(Number(o.lodCount ?? minCount) || 0)));
  o.levels = normLevels(o.levels, base);
  o.physicsOffFrom = Math.min(o.lodCount + 1, Math.max(0, Math.round(Number(o.physicsOffFrom ?? 1))));
  o.hide = { enabled: !!o.hide?.enabled, distance: Math.max(1, Number(o.hide?.distance) || 64) };
  return o;
}

export const defaultFancy = () => ({ lodCount: 0, levels: structuredClone(PRESETS.quality.levels), physicsOffFrom: 1, hide: { enabled: false, distance: 96 } });

export function normalizeSettings(s) {
  const base = defaultSettings();
  const o = normProfile({ ...base, ...(s || {}) }, base, 1);
  o.memoryMode = ['full', 'minimal', 'none'].includes(o.memoryMode) ? o.memoryMode : 'full';
  o.armorStand = o.armorStand !== false;
  o.debug = !!o.debug;
  o.glowOff = o.glowOff !== false;
  o.gate = o.gate === 'graphics' ? 'graphics' : 'all';
  delete o.gateRender;
  const f = { ...defaultFancy(), ...(s?.fancy || {}) };
  o.fancy = normProfile({ lodCount: f.lodCount, levels: f.levels, physicsOffFrom: f.physicsOffFrom, hide: { ...f.hide } }, base, 0);
  return o;
}

export function fancyProfile(s) {
  return { ...s, ...s.fancy, levels: s.fancy.levels, hide: s.fancy.hide, gate: 'all', fancy: undefined };
}

export function validateSettings(s) {
  const errs = [];
  if (s.gate === 'graphics' && s.fancy) errs.push(...validateSettings(fancyProfile(s)).map((e) => 'fancy:' + e));
  const t = thresholds(s, false);
  for (let i = 1; i < t.length; i++) if (!(t[i] > t[i - 1])) errs.push(`distance_order:${i}`);
  if (s.hide.enabled && t.length && !(s.hide.distance > t[t.length - 1])) errs.push('hide_distance');
  return errs;
}

export function thresholds(s, withHide = true) {
  const t = s.levels.slice(0, s.lodCount).map((l) => l.distance);
  if (withHide && s.hide.enabled) t.push(s.hide.distance);
  return t;
}

export function textureLevels(s) {
  const res = [];
  for (let i = 1; i <= s.lodCount; i++) {
    let r = s.levels[i].resolution;
    if (s.memoryMode === 'none') r = null;
    else if (s.memoryMode === 'minimal' && i < s.lodCount) r = null;
    if (r === 1 && !s.debug) r = null;
    if (r === null && s.debug) r = 1;
    res.push(r);
  }
  return res;
}

export function estimateExtraMB(armors, s) {
  const all = [...textureLevels(s), ...(s.gate === 'graphics' && s.fancy ? textureLevels(fancyProfile(s)) : [])];
  const lv = s.debug ? all : [...new Set(all)];
  let mb = 0;
  for (const a of armors) {
    if (!a.texW || !a.texH) continue;
    for (const r of lv) if (r) mb += textureMB(Math.max(1, Math.round(a.texW * r)), Math.max(1, Math.round(a.texH * r)));
  }
  return mb;
}

export function settingsFor(global, overrides) {
  if (!overrides) return global;
  return normalizeSettings({ ...global, ...overrides, levels: (global.levels || []).map((l, i) => ({ ...l, ...((overrides.levels || [])[i] || {}) })), hide: { ...global.hide, ...(overrides.hide || {}) } });
}
