/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */

const INIT_RE = /^\s*\(\s*(v|variable)\.[\w.]+\s*\?\?\s*0\s*\)\s*==\s*0\s*\?\s*\{/i;

export function bracesBalanced(line) {
  let depth = 0;
  let inStr = false;
  for (const ch of line) {
    if (ch === "'") inStr = !inStr;
    else if (!inStr) {
      if (ch === '{') depth++;
      else if (ch === '}' && --depth < 0) return false;
    }
  }
  return depth === 0 && !inStr;
}

export function isInitLine(line) {
  return INIT_RE.test(line);
}

const endStmt = (s) => {
  const t = s.trim();
  if (!t) return '';
  return t.endsWith(';') ? t : t + ';';
};

export const GATES = {
  all: null,
  graphics: "q.graphics_mode_is_any('simple')",
};
export const gateExpr = (gate) => GATES[gate] || null;

const fmt = (n) => (Number.isInteger(n) ? `${n}.0` : String(n));

export function distanceExpr(thresholds) {
  if (!thresholds.length) return '0';
  let expr = String(thresholds.length);
  for (let i = thresholds.length - 1; i >= 0; i--) {
    const d = fmt(thresholds[i]);
    expr = i === 0 ? `v.sl_d < ${d} ? 0 : (${expr})` : `(v.sl_d < ${d} ? ${i} : (${expr}))`;
  }
  return expr;
}

export function lodLine(thresholds, gate = null) {
  const gated = gate ? ` v.sl_lod = v.sl_lod * (${gate});` : '';
  return `v.sl_d = q.distance_from_camera; v.sl_lod = ${distanceExpr(thresholds)};${gated}`;
}

export function lodLineGraphics(S, F) {
  const vis = (v, p) => (p.hide ? `(${v} < ${p.thresholds.length})` : '1');
  const phys = (v, p) => `(${v} <= ${p.physMax})`;
  return [
    'v.sl_d = q.distance_from_camera;',
    `v.sl_g = ${GATES.graphics};`,
    `v.sl_ls = ${distanceExpr(S.thresholds)};`,
    `v.sl_lf = ${distanceExpr(F.thresholds)};`,
    `v.sl_lod = v.sl_g * math.min(v.sl_ls, ${S.n}) + (1 - v.sl_g) * (math.min(v.sl_lf, ${F.n}) + ${S.n} * (v.sl_lf > 0));`,
    `v.sl_vis = v.sl_g * ${vis('v.sl_ls', S)} + (1 - v.sl_g) * ${vis('v.sl_lf', F)};`,
    `v.sl_phys = v.sl_g * ${phys('v.sl_ls', S)} + (1 - v.sl_g) * ${phys('v.sl_lf', F)};`,
  ].join(' ');
}

export function transformPreAnimation(lines, lodStmt, physCond) {
  if (Array.isArray(lodStmt)) {
    const [thr, physMax, gate] = [lodStmt, physCond, arguments[3]];
    return transformPreAnimation(lines, lodLine(thr, gate ?? null), physMax >= thr.length ? null : `v.sl_lod <= ${physMax}`);
  }
  const src = (lines || []).filter((l) => typeof l === 'string' && l.trim());
  const out = [];
  let rest = src;
  if (src.length && isInitLine(src[0])) {
    out.push(src[0]);
    rest = src.slice(1);
  }
  out.push(lodStmt);
  if (rest.length) {
    if (!physCond) out.push(...rest);
    else out.push(`${physCond} ? { ${rest.map(endStmt).filter(Boolean).join(' ')} };`);
  }
  for (const l of out) {
    if (!bracesBalanced(l)) throw new Error(`Unbalanced braces after transform: ${l}`);
  }
  return out;
}

export function transformAnimate(animate, physCond, maxLod) {
  if (!Array.isArray(animate)) return animate;
  if (typeof physCond === 'number') physCond = physCond >= maxLod ? null : `v.sl_lod <= ${physCond}`;
  if (!physCond) return animate;
  const cond = physCond;
  return animate.map((e) => {
    if (typeof e === 'string') return { [e]: cond };
    if (e && typeof e === 'object') {
      const o = {};
      for (const [k, v] of Object.entries(e)) {
        o[k] = typeof v === 'string' && v.trim() ? `(${v}) && ${cond}` : cond;
      }
      return o;
    }
    return e;
  });
}

export const countMolang = (lines) => (Array.isArray(lines) ? lines.filter((l) => typeof l === 'string' && l.trim()).length : 0);
