#!/usr/bin/env node
// The bundle's budget (docs/PORT_WEB_V4.md, §6): the page's first load —
// every script the entry pulls, three.js included — under a ceiling,
// measured gzipped on what Vite just built. Run after `vite build`;
// the CI runs it as its last step.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = fileURLToPath(new URL('..', import.meta.url));
const budget = JSON.parse(readFileSync(join(root, 'budget.json'), 'utf8'));
const ceiling = budget.initialGzipBytes;
const dist = join(root, 'dist');

function scriptsIn(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      out.push(...scriptsIn(path));
    } else if (name.endsWith('.js') || name.endsWith('.mjs')) {
      out.push(path);
    }
  }
  return out;
}

const files = scriptsIn(dist);
if (files.length === 0) {
  console.error(`budget: nothing built in ${dist} — run the build first.`);
  process.exit(2);
}

// Phase 0: every script is a first-load script. When routes split the
// rest, the entry's imports alone will count.
let total = 0;
const lines = [];
for (const path of files.sort()) {
  const gz = gzipSync(readFileSync(path), { level: 9 }).byteLength;
  total += gz;
  lines.push(`  ${(gz / 1000).toFixed(1).padStart(7)} Ko gz  ${path.slice(dist.length + 1)}`);
}
console.log(lines.join('\n'));

const load = (total / 1000).toFixed(1);
const limit = (ceiling / 1000).toFixed(1);
if (total > ceiling) {
  console.error(`budget: first load ${load} Ko gz > ${limit} Ko gz — over by ${(load - limit).toFixed(1)} Ko.`);
  process.exit(1);
}
console.log(`budget: first load ${load} Ko gz ≤ ${limit} Ko gz — held.`);
