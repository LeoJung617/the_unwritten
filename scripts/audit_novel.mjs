#!/usr/bin/env node
// 《별이 적지 못한 길》 원고 점검 — 목차의 모든 장이 있는지, 금칙어가 없는지 확인한다.
// 사용법: node scripts/audit_novel.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const msDir = path.join(rootDir, 'manuscript');

const BANNED_RE = /사주|일간|십신|오행|천간|천지인|천·지|별길|아이언홀드|미스트미어|진엔딩|배드엔딩|로안|비안|토비/g;
const errors = [];

// 1. 목차에 적힌 장이 모두 있고, 번호가 1부터 빠짐없이 이어지는지
const toc = fs.readFileSync(path.join(msDir, 'README.md'), 'utf8');
const entries = [...toc.matchAll(/^(\d+)\.\s+\[(.+?)\]\((.+?)\)/gm)];
entries.forEach(([, no, title, file], i) => {
  if (Number(no) !== i + 1) errors.push(`목차 번호가 어긋남: ${no}. ${title} (기대값 ${i + 1})`);
  const full = path.join(msDir, file);
  if (!fs.existsSync(full)) { errors.push(`목차의 장 파일이 없음: ${file}`); return; }
  const head = fs.readFileSync(full, 'utf8').split('\n')[0];
  if (head !== `# ${title}`) errors.push(`${file} 첫 줄 제목이 목차와 다름: "${head}" ≠ "# ${title}"`);
});

// 2. 목차에 없는 원고 파일
const listed = new Set(entries.map((e) => path.normalize(e[3])));
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
  d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]);
const chapterFiles = walk(msDir).filter((f) => f.endsWith('.md') && path.basename(f) !== 'README.md');
for (const f of chapterFiles) {
  if (!listed.has(path.relative(msDir, f))) errors.push(`목차에 없는 원고: ${path.relative(rootDir, f)}`);
}

// 3. 금칙어 (원고 · 읽기 화면 · 바이블)
const scan = [...walk(msDir), 'index.html', 'reader.js', 'docs/STORY_BIBLE.md', 'docs/OUTLINE.md']
  .map((f) => path.resolve(rootDir, f));
for (const f of scan) {
  const m = fs.readFileSync(f, 'utf8').match(BANNED_RE);
  if (m) errors.push(`금칙어 ${[...new Set(m)].join(', ')}: ${path.relative(rootDir, f)}`);
}

const chars = chapterFiles.reduce((n, f) => n + fs.readFileSync(f, 'utf8').replace(/\s/g, '').length, 0);
console.log(`CHAPTERS=${entries.length} CHARS=${chars} ERRORS=${errors.length}`);
if (errors.length) {
  errors.forEach((e) => console.error('  [FAIL]', e));
  process.exit(1);
}
console.log('AUDIT_PASSED');
