/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */
export const crashAt = (e) => ({
  file: String(e?.filename || '').split('/').pop(),
  ...(e?.lineno ? { line: e.lineno, col: e.colno } : {}),
  raw: String((e?.error || e?.reason)?.stack || e?.message || e?.reason || e?.type || e).split('\n').slice(0, 8).join('\n'),
});
