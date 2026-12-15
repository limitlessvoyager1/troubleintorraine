#!/usr/bin/env node
// Copy every current Reina sprite into art-reference/reina/<form>/ so an artist (or art AI)
// can see each form's outfit, colours and the poses the game uses today.
// Usage: node tools/export-reina-reference.cjs        (art-reference/ is ignored by git)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), dist = path.join(root, 'dist');
const FORMS = ['normal', 'fire', 'ice', 'storm', 'magnetic', 'earth'];
const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');

// 1. The embedded sprite data, in the order index.html loads it.
const context = vm.createContext({});
for (const m of html.matchAll(/<script src="(assets\/playtest-[^"]+\.js)"><\/script>/g))
  vm.runInContext(fs.readFileSync(path.join(dist, m[1]), 'utf8'), context);

// 2. The sprite table: the ASSETS literal, then every one-line ASSETS.<form>.<key>= assignment.
function literalAfter(marker) {
  const start = html.indexOf(marker);
  if (start < 0) return null;
  let i = html.indexOf('{', start), depth = 0, quote = null;
  for (let j = i; j < html.length; j++) {
    const ch = html[j];
    if (quote) { if (ch === '\\') j++; else if (ch === quote) quote = null; continue; }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0) return html.slice(i, j + 1);
  }
  return null;
}
vm.runInContext(`var ASSETS=${literalAfter('const ASSETS=')};`, context);
const earth = literalAfter('const EARTH_NEW_ART=');
if (earth) vm.runInContext(`ASSETS.earth=Object.assign(ASSETS.earth||{},${earth});`, context);
for (const line of html.split('\n')) {
  const t = line.trim();
  if (/^ASSETS\.(normal|fire|ice|storm|magnetic|earth)\.[A-Za-z0-9]+=\{.*\};?$/.test(t)) {
    try { vm.runInContext(t, context); } catch { /* skips entries that need runtime values */ }
  }
}

// 3. Write each sprite out.
const out = path.join(root, 'art-reference', 'reina');
let written = 0;
for (const form of FORMS) {
  const dir = path.join(out, form);
  fs.mkdirSync(dir, { recursive: true });
  for (const [key, entry] of Object.entries(context.ASSETS[form] || {})) {
    const src = entry && entry.src;
    if (typeof src !== 'string') continue;
    const data = src.match(/^data:image\/(\w+);base64,(.*)$/);
    if (data) fs.writeFileSync(path.join(dir, `${key}.${data[1]}`), Buffer.from(data[2], 'base64'));
    else {
      const file = path.join(dist, src.replace(/^\.\//, ''));
      if (!fs.existsSync(file)) continue;
      fs.copyFileSync(file, path.join(dir, key + path.extname(file)));
    }
    written++;
  }
}
console.log(`Wrote ${written} Reina sprites to ${path.relative(root, out)}/<form>/`);
