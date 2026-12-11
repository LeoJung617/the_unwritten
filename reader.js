// 《별이 적지 못한 길》 원고 읽기 화면
// manuscript/README.md(목차)와 각 장의 .md 원고를 읽어 책처럼 보여 준다.
(function () {
  'use strict';

  const ROOT = 'manuscript/';
  const PREFS_KEY = 'the_unwritten_reader';
  const $ = (id) => document.getElementById(id);

  const prefs = Object.assign({ theme: 'paper', font: 'md', chapter: 0 },
    (() => { try { return JSON.parse(localStorage.getItem(PREFS_KEY) || '{}'); } catch (e) { return {}; } })());
  const savePrefs = () => { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) { /* 저장 불가 환경 */ } };

  let chapters = []; // { no, title, file, part }
  let current = -1;

  const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const inline = (s) => escapeHtml(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');

  // 목차: "## 제N부 · 제목" 아래의 "N. [장 제목](경로)" 목록
  function parseToc(md) {
    const list = [];
    let part = '';
    for (const line of md.split('\n')) {
      const h = line.match(/^##\s+(.+)/);
      if (h) { part = h[1].trim(); continue; }
      const c = line.match(/^(\d+)\.\s+\[(.+?)\]\((.+?)\)/);
      if (c) list.push({ no: Number(c[1]), title: c[2], file: c[3], part });
    }
    return list;
  }

  // 원고: 빈 줄로 나뉜 문단, "> " 인용(제사), "* * *" 장면 전환, "# " 장 제목
  function renderChapter(md) {
    const blocks = md.replace(/\r/g, '').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
    return blocks.map((b) => {
      if (/^#\s/.test(b)) return '';
      if (/^(\*\s*){3}$/.test(b)) return '<div class="scene-break" aria-hidden="true">· · ·</div>';
      if (b.startsWith('>')) return `<blockquote>${inline(b.replace(/^>\s?/gm, ''))}</blockquote>`;
      return `<p>${inline(b.replace(/\n/g, ' '))}</p>`;
    }).join('');
  }

  function buildToc() {
    let html = '';
    let lastPart = '';
    for (const [i, ch] of chapters.entries()) {
      if (ch.part !== lastPart) {
        if (lastPart) html += '</ol>';
        html += `<h2>${escapeHtml(ch.part)}</h2><ol start="${ch.no}">`;
        lastPart = ch.part;
      }
      html += `<li><a href="#${ch.no}" data-index="${i}">${escapeHtml(ch.title)}</a></li>`;
    }
    $('toc').innerHTML = html + '</ol>';
  }

  async function show(index, keepScroll) {
    if (index < 0 || index >= chapters.length) return;
    const ch = chapters[index];
    const res = await fetch(ROOT + ch.file, { cache: 'no-store' });
    if (!res.ok) throw new Error(ch.file);
    const md = await res.text();
    current = index;
    $('chapter').innerHTML =
      `<p class="part-label">${escapeHtml(ch.part)}</p>` +
      `<h1><span class="ch-no">${ch.no}</span>${escapeHtml(ch.title)}</h1>` +
      renderChapter(md);
    document.title = `${ch.title} — 별이 적지 못한 길`;
    $('btn-prev').disabled = index === 0;
    $('btn-next').disabled = index === chapters.length - 1;
    for (const a of $('toc').querySelectorAll('a')) a.classList.toggle('current', Number(a.dataset.index) === index);
    if (location.hash !== '#' + ch.no) history.replaceState(null, '', '#' + ch.no);
    prefs.chapter = index;
    savePrefs();
    if (!keepScroll) window.scrollTo(0, 0);
  }

  function indexFromHash() {
    const no = Number(location.hash.slice(1));
    const i = chapters.findIndex((c) => c.no === no);
    return i >= 0 ? i : null;
  }

  function toggleToc(open) {
    const toc = $('toc');
    const next = open ?? toc.hidden;
    toc.hidden = !next;
    $('btn-toc').setAttribute('aria-expanded', String(next));
  }

  function applyPrefs() {
    document.body.dataset.theme = prefs.theme;
    document.body.dataset.font = prefs.font;
    $('btn-theme').textContent = prefs.theme === 'paper' ? '밤' : '낮';
  }

  function bind() {
    $('btn-toc').addEventListener('click', () => toggleToc());
    $('toc').addEventListener('click', (e) => {
      const a = e.target.closest('a[data-index]');
      if (!a) return;
      e.preventDefault();
      toggleToc(false);
      show(Number(a.dataset.index));
    });
    $('btn-prev').addEventListener('click', () => show(current - 1));
    $('btn-next').addEventListener('click', () => show(current + 1));
    $('btn-theme').addEventListener('click', () => {
      const order = ['paper', 'night'];
      prefs.theme = order[(order.indexOf(prefs.theme) + 1) % order.length];
      applyPrefs(); savePrefs();
    });
    $('btn-font').addEventListener('click', () => {
      const order = ['sm', 'md', 'lg'];
      prefs.font = order[(order.indexOf(prefs.font) + 1) % order.length];
      applyPrefs(); savePrefs();
    });
    window.addEventListener('hashchange', () => {
      const i = indexFromHash();
      if (i !== null && i !== current) show(i);
    });
    document.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowLeft') show(current - 1);
      if (e.key === 'ArrowRight') show(current + 1);
      if (e.key === 'Escape') toggleToc(false);
    });
  }

  async function boot() {
    applyPrefs();
    bind();
    try {
      const res = await fetch(ROOT + 'README.md', { cache: 'no-store' });
      if (!res.ok) throw new Error('README.md');
      chapters = parseToc(await res.text());
      buildToc();
      const start = indexFromHash() ?? Math.min(prefs.chapter || 0, chapters.length - 1);
      await show(start);
    } catch (err) {
      $('chapter').innerHTML =
        '<p class="notice">원고를 불러오지 못했습니다. 이 화면은 로컬 서버에서 열어야 합니다.<br>' +
        '<code>node scripts/serve_novel.mjs</code> 실행 후 http://localhost:8120 으로 접속하세요.</p>';
      document.querySelector('.pager').hidden = true;
    }
  }

  boot();
})();
