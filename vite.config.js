/*! SleepyArmor Lite — Copyright (C) 2026 SamSoSleepy (SleepyShop)
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 — free for noncommercial use, see LICENSE. */
import { defineConfig } from 'vite';

export default defineConfig({
  root: 'web',
  base: './',
  worker: { format: 'es' },
  build: { outDir: '../dist', emptyOutDir: true, target: ['es2020', 'safari15'] },
});
