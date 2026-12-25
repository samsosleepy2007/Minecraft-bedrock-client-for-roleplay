/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */

export function listGeometries(file) {
  const res = [];
  if (!file || typeof file !== 'object') return res;
  if (Array.isArray(file['minecraft:geometry'])) {
    for (const g of file['minecraft:geometry']) {
      const id = g?.description?.identifier;
      if (id) res.push({ id, def: g, format: 'new' });
    }
  }
  for (const [k, v] of Object.entries(file)) {
    if (k.startsWith('geometry.') && v && typeof v === 'object') {
      res.push({ id: k.split(':')[0], def: v, format: 'legacy', key: k });
    }
  }
  return res;
}

export function countCubes(def) {
  let n = 0;
  for (const b of def?.bones || []) n += Array.isArray(b.cubes) ? b.cubes.length : 0;
  return n;
}

export function countPolys(def) {
  let n = 0;
  for (const b of def?.bones || []) {
    const p = b.poly_mesh?.polys;
    if (Array.isArray(p)) n += p.length;
  }
  return n;
}

const planeAxis = (size) => (Array.isArray(size) ? size.findIndex((s) => Number(s) === 0) : -1);
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

function isDuplicatePlane(a, b) {
  const ax = planeAxis(a.size);
  if (ax < 0 || ax !== planeAxis(b.size)) return false;
  if (!same(a.rotation, b.rotation) || !same(a.pivot, b.pivot)) return false;
  const oa = a.origin || [0, 0, 0];
  const ob = b.origin || [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const d = Math.abs(Number(oa[i]) - Number(ob[i]));
    if (i === ax) {
      if (d > 1.0001) return false;
    } else if (d > 1.5001 || Math.abs(Number(a.size[i]) - Number(b.size[i])) > 2.0001) return false;
  }
  return true;
}

export function reduceGeometryDef(def, opt = {}) {
  const min = Number(opt.minCubeSize) || 0;
  const out = structuredClone(def);
  for (const bone of out.bones || []) {
    if (!Array.isArray(bone.cubes)) continue;
    let cubes = bone.cubes;
    if (min > 0) {
      cubes = cubes.filter((c) => {
        const s = (c.size || [0, 0, 0]).map((x) => Math.abs(Number(x) || 0));
        return Math.max(...s) >= min;
      });
    }
    if (opt.dedupePlanes) {
      const kept = [];
      for (const c of cubes) {
        const i = kept.findIndex((k) => isDuplicatePlane(k, c));
        if (i < 0) kept.push(c);
        else if (planeAxis(c.size) === 2 && Number(c.origin?.[2]) < Number(kept[i].origin?.[2])) kept[i] = c;
      }
      cubes = kept;
    }
    bone.cubes = cubes;
  }
  return out;
}

export function makeGeometryFile(newId, def, srcFormat, srcKey) {
  const g = structuredClone(def);
  if (srcFormat === 'legacy') {
    const parent = typeof srcKey === 'string' && srcKey.includes(':') ? ':' + srcKey.split(':').slice(1).join(':') : '';
    return { format_version: '1.8.0', [newId + parent]: g };
  }
  g.description = { ...g.description, identifier: newId };
  return { format_version: '1.12.0', 'minecraft:geometry': [g] };
}
