#!/usr/bin/env node
// 《별이 적지 못한 길 (THE UNWRITTEN)》 — Zero-Dependency Story Graph & Canon Auditor
// Usage: node scripts/audit_novel.mjs

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const PART_FILES = ['part1.js', 'part2.js', 'part3.js', 'part4.js', 'part5.js'];
const SCAN_FILES = ['index.html', 'engine.js', ...PART_FILES.map((f) => 'story/' + f)];

// Canon banned terms (zero fortune-telling terminology, old names, banned places, true/bad ending labels)
const BANNED_RE = /사주|일간|십신|오행|천간|천지인|천·지|별길|아이언홀드|미스트미어|진엔딩|배드엔딩|로안|비안|토비/g;

const ctx = { window: { PM_STORY: { nodes: {}, endings: {} } } };
for (const f of PART_FILES) {
  const code = fs.readFileSync(path.join(rootDir, 'story', f), 'utf8');
  vm.runInNewContext(code, ctx, { filename: f });
}

const { nodes, endings } = ctx.window.PM_STORY;
const allIds = Object.keys(nodes);
const startId = 'p1_snow_gate';
const errors = [];

if (!nodes[startId]) errors.push(`Missing start node: ${startId}`);

// 1. BFS reachability & broken target check
const visited = new Set();
const queue = nodes[startId] ? [startId] : [];
const sampleFlags = [
  { wolf_choice: 'pierce', dawn_choice: 'hill', wedge_choice: 'shatter', rebirth_choice: 'solkaria' },
  { wolf_choice: 'cliff', dawn_choice: 'river', wedge_choice: 'canyon', rebirth_choice: 'rescue' },
  { wolf_choice: 'pierce', dawn_choice: 'hill', wedge_choice: 'truce', rebirth_choice: 'solkaria' },
];

while (queue.length) {
  const id = queue.shift();
  if (visited.has(id)) continue;
  visited.add(id);
  const node = nodes[id];

  const nexts = new Set();
  if (Array.isArray(node.graphNext)) node.graphNext.forEach((n) => nexts.add(n));
  for (const flags of sampleFlags) {
    const st = { currentId: id, history: [id], flags };
    if (typeof node.body === 'function') {
      try { node.body(st); } catch (e) { errors.push(`${id}.body threw: ${e.message}`); }
    }
    const chs = typeof node.choices === 'function' ? node.choices(st) : (node.choices || []);
    for (const c of chs) {
      if (typeof c.next === 'string') nexts.add(c.next);
      else if (typeof c.next === 'function') {
        const res = c.next(st);
        if (res) nexts.add(res);
      }
    }
  }

  for (const nxt of nexts) {
    if (!nodes[nxt]) errors.push(`Broken target from ${id} -> ${nxt}`);
    else if (!visited.has(nxt)) queue.push(nxt);
  }
}

const unreachable = allIds.filter((id) => !visited.has(id));
if (unreachable.length) errors.push(`Unreachable nodes: ${unreachable.join(', ')}`);

// 2. Ending check
const endingIds = Object.keys(endings);
for (const eid of endingIds) {
  if (!nodes[eid]) errors.push(`Ending ${eid} has no matching node`);
}

// 3. Canon banned terms check
for (const rel of SCAN_FILES) {
  const txt = fs.readFileSync(path.join(rootDir, rel), 'utf8');
  const m = txt.match(BANNED_RE);
  if (m) errors.push(`Banned term(s) in ${rel}: ${[...new Set(m)].join(', ')}`);
}

// 4. Portrait asset check (must remain portrait-free!)
const portraitsDir = path.join(rootDir, 'assets', 'portraits');
if (fs.existsSync(portraitsDir) && fs.readdirSync(portraitsDir).length > 0) {
  errors.push(`Portraits directory should be empty/absent: ${portraitsDir}`);
}

console.log(`NODES=${allIds.length} REACHABLE=${visited.size} ENDINGS=${endingIds.length} ERRORS=${errors.length}`);
if (errors.length) {
  errors.forEach((e) => console.error('  [FAIL]', e));
  process.exit(1);
}
console.log('AUDIT_PASSED');
