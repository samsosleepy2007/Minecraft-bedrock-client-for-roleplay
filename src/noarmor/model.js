/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */
// Models: the player's skeleton, which parts of the player a model covers, and the copy that hangs on the player.

/** The player's bones the game moves: name → [parent, pivot]. */
export const SKELETON = {
  root: [null, [0, 0, 0]],
  waist: ['root', [0, 12, 0]],
  body: ['waist', [0, 24, 0]],
  head: ['body', [0, 24, 0]],
  rightArm: ['body', [-5, 22, 0]],
  leftArm: ['body', [5, 22, 0]],
  rightLeg: ['root', [-1.9, 12, 0]],
  leftLeg: ['root', [1.9, 12, 0]],
  rightItem: ['rightArm', [-6, 15, 1]],
  leftItem: ['leftArm', [6, 15, 1]],
};
const FOLLOWS = { hat: 'head', helmet: 'head', jacket: 'body', bodyarmor: 'body', belt: 'body', cape: 'body' };
for (const k of Object.keys(SKELETON)) FOLLOWS[k.toLowerCase()] = k;
for (const s of ['right', 'left']) {
  for (const n of ['sleeve', 'armarmor']) FOLLOWS[s + n] = s + 'Arm';
  for (const n of ['pants', 'legging', 'boot', 'sock']) FOLLOWS[s + n] = s + 'Leg';
}
/** The player's bone an attachable's bone follows by its name, or null. */
export const followed = (name) => FOLLOWS[String(name).toLowerCase()] || null;

const num = (v, d = 0) => (Number.isFinite(Number(v)) && v !== '' && v !== null ? Number(v) : d);
const vec3 = (a) => [0, 1, 2].map((i) => num(Array.isArray(a) ? a[i] : 0));

/** Map id → {def, legacy, parent, fmt} of every geometry in a file. */
export function indexGeometries(json, map) {
  const fmt = String(json.format_version || '1.12.0');
  if (Array.isArray(json['minecraft:geometry'])) {
    for (const g of json['minecraft:geometry']) if (g?.description?.identifier) map.set(g.description.identifier, { def: g, fmt });
  }
  for (const [k, v] of Object.entries(json)) {
    if (!k.startsWith('geometry.') || !v || typeof v !== 'object') continue;
    const [id, parent] = k.split(':');
    map.set(id, { def: v, legacy: true, parent: parent || null, fmt: '1.12.0' });
  }
}

/** One plain model: old formats and inheritance resolved. Returns null when it is not in the pack. */
export function resolveGeometry(id, map, depth = 0) {
  const g = map.get(id);
  if (!g || depth > 20) return null;
  const d = g.def.description || {};
  const base = g.parent ? resolveGeometry(g.parent, map, depth + 1) : null;
  const size = (a, b, c) => num(d[a] ?? g.def[b], base ? base.description[a] : c);
  const bones = base ? base.bones : [];
  for (const raw of Array.isArray(g.def.bones) ? g.def.bones : []) {
    if (!raw || raw.name == null) continue;
    const b = structuredClone(raw);
    b.name = String(b.name);
    if (b.pivot || !base) b.pivot = vec3(b.pivot);
    if (b.rotation) b.rotation = vec3(b.rotation);
    if (b.neverRender || b.never_render) delete b.cubes;
    delete b.neverRender;
    delete b.reset;
    if (Array.isArray(b.cubes)) {
      for (const c of b.cubes) {
        c.origin = vec3(c.origin);
        c.size = vec3(c.size);
        if (c.pivot) c.pivot = vec3(c.pivot);
        if (c.rotation) c.rotation = vec3(c.rotation);
        if (c.inflate != null) c.inflate = num(c.inflate);
      }
    }
    const i = bones.findIndex((x) => x.name.toLowerCase() === b.name.toLowerCase());
    if (i >= 0) bones[i] = { ...bones[i], ...b };
    else bones.push(b);
  }
  for (const b of bones) b.pivot = b.pivot || [0, 0, 0];
  const description = { ...(base?.description || {}), ...d, texture_width: size('texture_width', 'texturewidth', 64), texture_height: size('texture_height', 'textureheight', 64) };
  return { description, bones, fmt: /^1\.8\b/.test(g.fmt) ? '1.12.0' : g.fmt, missingParent: !!g.parent && (!base || base.missingParent) };
}

/** Share (0–1) of a face's picture that is not see-through. */
function coverage(img, f, tw, th) {
  if (!f || !Array.isArray(f.uv)) return 0;
  const [u, v] = f.uv.map(Number);
  const [w, h] = (f.uv_size || [0, 0]).map(Number);
  const N = 16;
  let hit = 0;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const x = Math.floor(((u + (w * (i + 0.5)) / N) * img.width) / tw);
      const y = Math.floor(((v + (h * (j + 0.5)) / N) * img.height) / th);
      if (x >= 0 && y >= 0 && x < img.width && y < img.height && img.data[(y * img.width + x) * 4 + 3] > 8) hit++;
    }
  }
  return hit / (N * N);
}
function facesOf(c) {
  const [w, h, d] = c.size.map(Math.abs);
  if (!Array.isArray(c.uv)) return c.uv || {};
  const [u, v] = c.uv.map(Number);
  return {
    north: { uv: [u + d, v + d], uv_size: [w, h] }, south: { uv: [u + 2 * d + w, v + d], uv_size: [w, h] },
    east: { uv: [u, v + d], uv_size: [d, h] }, west: { uv: [u + d + w, v + d], uv_size: [d, h] },
    up: { uv: [u + d, v], uv_size: [w, d] }, down: { uv: [u + d + w, v], uv_size: [w, d] },
  };
}
/** Something to see on this cube? Without a readable picture every cube counts. */
export const painted = (c, img, D) => !img || Object.values(facesOf(c)).some((f) => coverage(img, f, D.texture_width, D.texture_height) > 0.02);
const solid = (c, img, D) => !img || ['north', 'south', 'east', 'west'].every((k) => coverage(img, facesOf(c)[k], D.texture_width, D.texture_height) > 0.7);

const LIMB_BOX = {
  head: [[-4, 24, -4], [4, 32, 4]], body: [[-4, 12, -2], [4, 24, 2]],
  rightArm: [[-7, 12, -2], [-4, 24, 2]], leftArm: [[4, 12, -2], [7, 24, 2]],
  rightLeg: [[-3.9, 0, -2], [0.1, 12, 2]], leftLeg: [[-0.1, 0, -2], [3.9, 12, 2]],
};
/** Which of the player's own limbs the model wraps completely. */
export function coveredLimbs(geo, img) {
  const by = new Map(geo.bones.map((b) => [b.name.toLowerCase(), b]));
  const turned = (b) => { for (let x = b, i = 0; x && i < 200; i++) { if (x.rotation?.some((r) => Math.abs(r) > 1)) return true; x = x.parent && by.get(String(x.parent).toLowerCase()); } return false; };
  const boxes = [];
  for (const b of geo.bones) {
    if (!b.cubes?.length || turned(b)) continue;
    for (const c of b.cubes) {
      if (c.rotation?.some((r) => r) || Math.min(...c.size) < 1.5 || !solid(c, img, geo.description)) continue;
      const g = (c.inflate || 0) + 0.35;
      boxes.push([c.origin.map((x) => x - g), c.origin.map((x, i) => x + c.size[i] + g)]);
    }
  }
  const inside = (p) => boxes.some(([a, b]) => p.every((x, i) => x >= a[i] && x <= b[i]));
  return Object.entries(LIMB_BOX).filter(([, [a, b]]) => {
    let n = 0, hit = 0;
    for (let i = 0; i <= 4; i++) for (let j = 0; j <= 8; j++) {
      const y = a[1] + ((b[1] - a[1]) * j) / 8, x = a[0] + ((b[0] - a[0]) * i) / 4, z = a[2] + ((b[2] - a[2]) * i) / 4;
      for (const p of [[x, y, a[2]], [x, y, b[2]], [a[0], y, z], [b[0], y, z]]) { n++; if (inside(p)) hit++; }
    }
    return hit / n > 0.9;
  }).map(([k]) => k);
}

/** 'head' = seen on the head only (long hair included), else 'outfit'. */
export function kindOf(geo, img) {
  // names may say nothing (protected packs): a box where the head is makes that bone, and what hangs on it, a head
  const headBox = (c) => c.origin?.[1] >= 23 && c.origin[1] <= 25 && c.size?.every((n) => n >= 7 && n <= 9.5);
  const by = new Map(geo.bones.map((b) => [b.name.toLowerCase(), b]));
  let high = 0, low = 0;
  for (const b of geo.bones) {
    const cubes = (b.cubes || []).filter((c) => painted(c, img, geo.description));
    if (!cubes.length && !b.poly_mesh) continue;
    let limb = null, headName = false;
    for (let x = b, i = 0; x && !limb && i < 200; i++) {
      limb = followed(x.name);
      if (!limb && (/head|hair|face|หัว|ผม/i.test(x.name) || (x.cubes || []).some(headBox))) headName = true;
      x = x.parent && by.get(String(x.parent).toLowerCase());
    }
    if (/Arm|Leg|Item/.test(limb || '')) return 'outfit';
    const parts = b.poly_mesh ? (b.poly_mesh.positions || []).slice(0, 5000).map((p) => [num(p[1]), 1]) : cubes.map((c) => { const [w, h, d] = c.size; return [c.origin[1] + h / 2, w * h + h * d + w * d]; });
    for (const [y, area] of parts) if (limb === 'head' || headName || y >= 20) high += area; else low += area;
  }
  return high > low * 3 ? 'head' : 'outfit';
}

/**
 * The model as it goes into the player: the player's bones stay empty, every bone of the outfit gets its own name and
 * hangs on the player's bone it used to follow. So the outfit's animations never move the skin or another outfit.
 */
export function hangOnPlayer(geo, id, prefix, textureKey = (k) => k) {
  const names = new Map(geo.bones.map((b) => [b.name.toLowerCase(), b.name]));
  const need = new Set(['root', 'waist', 'body', 'head', 'rightArm', 'leftArm', 'rightLeg', 'leftLeg']);
  const bones = geo.bones.map((b) => {
    const { binding, bind_pose_rotation: _r, parent, ...o } = structuredClone(b);
    const bound = typeof binding === 'string' ? followed((/'([^']+)'/.exec(binding) || [])[1] || '') : null;
    const f = followed(b.name) || bound;
    const up = !f && parent != null && names.get(String(parent).toLowerCase());
    o.name = prefix + b.name;
    o.parent = f || (up ? prefix + up : 'root');
    if (/Item$/.test(o.parent)) need.add(o.parent);
    for (const m of o.texture_meshes || []) if (m.texture) m.texture = textureKey(m.texture);
    return o;
  });
  const skeleton = Object.entries(SKELETON).filter(([k]) => need.has(k)).map(([name, [parent, pivot]]) => ({ name, ...(parent ? { parent } : {}), pivot: pivot.slice() }));
  return { description: { ...geo.description, identifier: id }, bones: skeleton.concat(bones) };
}

/** {rightArm:[bones], leftArm:[bones]} of a hung model that show something, for first person. */
export function armBones(geo, img) {
  const out = {};
  for (const arm of ['rightArm', 'leftArm']) {
    const sub = new Set([arm]);
    for (let grew = true; grew; ) { grew = false; for (const b of geo.bones) if (!sub.has(b.name) && sub.has(b.parent) && !SKELETON[b.name]) { sub.add(b.name); grew = true; } }
    const list = geo.bones.filter((b) => sub.has(b.name) && (b.poly_mesh || (b.cubes || []).some((c) => painted(c, img, geo.description))));
    if (list.length) out[arm] = { show: list.map((b) => b.name), all: [...sub] };
  }
  return out;
}
/** Model with the arms only (and the hand bones: held items hang on them). */
export function armsOnly(geo, arms, id) {
  const keep = new Set(['root', 'waist', 'body', ...Object.values(arms).flatMap((a) => a.all)]);
  const bones = geo.bones.filter((b) => keep.has(b.name));
  for (const arm of Object.keys(arms)) {
    const it = arm.replace('Arm', 'Item');
    if (!bones.some((b) => b.name === it)) bones.push({ name: it, parent: arm, pivot: SKELETON[it][1].slice() });
  }
  return { description: { ...geo.description, identifier: id }, bones };
}
