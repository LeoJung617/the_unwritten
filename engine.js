// 《별이 적지 못한 길 (THE UNWRITTEN)》 — Pure Literary Multiverse Engine
// Portrait-free literary prose, 5 genuine multiverse forks, live SVG constellation map & Time-Jump!

(function () {
  'use strict';

  const SAVE_KEY = 'the_unwritten_novel_v2';
  const ACT_NAMES = {
    1: '제1부 · 별늑대의 겨울 (14세)',
    2: '제2부 · 다섯 해 뒤의 빚 (19세)',
    3: '제3부 · 울타리 밖의 사람들',
    4: '제4부 · 무너진 자리에서',
    5: '제5부 · 별이 적지 못한 길',
  };

  const DEFAULT_STATE = () => ({
    currentId: 'p1_snow_gate',
    history: ['p1_snow_gate'],
    flags: {
      wolf_choice: '',   // 'pierce' (은빛 흉터·정면 돌파) | 'cliff' (여백 감각·통찰)
      dawn_choice: '',   // 'hill' (루시안 동행선) | 'river' (마르타 연행 & 루시안 추격선)
      wedge_choice: '',  // 'shatter' (파쇄·혼란) | 'canyon' (협곡 우회·반동) | 'truce' (보류·리라 균열)
      rebirth_choice: '',// 'solkaria' (정면 돌격) | 'rescue' (구출·연대)
    },
  });

  const DEFAULT_META = () => ({
    discoveredNodes: ['p1_snow_gate'],
    discoveredEdges: [],
    snapshots: {},
    unlockedEndings: [],
    theme: 'starlight',
    font: 'md',
  });

  let runState = DEFAULT_STATE();
  let meta = DEFAULT_META();
  let mapFilterAct = 'all';
  let inspectedNodeId = null;

  const $ = (id) => document.getElementById(id);
  const STORY = () => window.PM_STORY || { nodes: {}, endings: {} };

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadStorage() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.runState && parsed.runState.currentId && STORY().nodes[parsed.runState.currentId]) {
        runState = Object.assign(DEFAULT_STATE(), parsed.runState);
        runState.flags = Object.assign(DEFAULT_STATE().flags, parsed.runState.flags || {});
      }
      if (parsed.meta) {
        meta = Object.assign(DEFAULT_META(), parsed.meta);
      }
    } catch (_) { /* ignore */ }
  }

  function saveStorage() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ runState, meta }));
    } catch (_) { /* ignore */ }
  }

  function recordVisit(nodeId, prevId) {
    if (!meta.discoveredNodes.includes(nodeId)) meta.discoveredNodes.push(nodeId);
    if (prevId) {
      const ek = prevId + '->' + nodeId;
      if (!meta.discoveredEdges.includes(ek)) meta.discoveredEdges.push(ek);
    }
    meta.snapshots[nodeId] = deepClone(runState);
    const node = STORY().nodes[nodeId];
    if (node && node.endingId && !meta.unlockedEndings.includes(node.endingId)) {
      meta.unlockedEndings.push(node.endingId);
    }
    saveStorage();
  }

  function computeBranchTag(node, st) {
    if (typeof node.branchLabel === 'function') return node.branchLabel(st);
    return node.branchLabel || '공통 서사';
  }

  function buildWorldSeals(st) {
    const f = st.flags;
    const seals = [];
    if (f.wolf_choice === 'pierce') seals.push({ text: '14세 · 은빛 발톱 흉터 (정면 돌파)', cls: 'gold' });
    else if (f.wolf_choice === 'cliff') seals.push({ text: '14세 · 얼음 협곡의 여백 감각', cls: 'gold' });

    if (f.dawn_choice === 'hill') seals.push({ text: '19세 새벽 · 루시안 동행 세계선', cls: 'good' });
    else if (f.dawn_choice === 'river') seals.push({ text: '19세 새벽 · 마르타 연행 / 루시안 추격선', cls: 'warn' });

    if (f.wedge_choice === 'shatter') seals.push({ text: '강철 요새 · 백금 쐐기 정면 파쇄', cls: 'warn' });
    else if (f.wedge_choice === 'canyon') seals.push({ text: '강철 요새 · 미지 협곡 교역로 개척', cls: 'gold' });
    else if (f.wedge_choice === 'truce') seals.push({ text: '강철 요새 · 가레스 경과 보류 협정', cls: '' });

    if (f.rebirth_choice === 'solkaria') seals.push({ text: '재기의 밤 · 솔카리아 정면 진격', cls: 'gold' });
    else if (f.rebirth_choice === 'rescue') seals.push({ text: '재기의 밤 · 사람 구출 & 연대 결집', cls: 'good' });

    return seals;
  }

  function setInlineEmphasis(el, text) {
    const str = String(text || '');
    const parts = str.split(/(\*\*[^*]+\*\*)/g);
    el.textContent = '';
    for (const part of parts) {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        const strong = document.createElement('strong');
        strong.textContent = part.slice(2, -2);
        el.appendChild(strong);
      } else if (part) {
        el.appendChild(document.createTextNode(part));
      }
    }
  }

  function renderProseBlock(block) {
    if (typeof block === 'string') {
      const p = document.createElement('p');
      setInlineEmphasis(p, block);
      return p;
    }
    if (block.type === 'lead') {
      const p = document.createElement('p');
      p.className = 'lead';
      setInlineEmphasis(p, block.text);
      return p;
    }
    if (block.type === 'epigraph') {
      const d = document.createElement('div');
      d.className = 'epigraph';
      setInlineEmphasis(d, block.text);
      return d;
    }
    if (block.type === 'echo') {
      const d = document.createElement('div');
      d.className = 'echo-note';
      setInlineEmphasis(d, '✦ ' + block.text);
      return d;
    }
    if (block.type === 'break') {
      const d = document.createElement('div');
      d.className = 'scene-break';
      d.textContent = '·   ·   ·';
      return d;
    }
    if (block.type === 'title') {
      const d = document.createElement('div');
      d.className = 'title-reveal';
      d.innerHTML = `<div class="tr-k">${block.kicker || 'THE UNWRITTEN'}</div><div class="tr-t">${block.title}</div><div class="tr-s">${block.sub || ''}</div>`;
      return d;
    }
    if (block.type === 'ending') {
      const d = document.createElement('div');
      d.className = 'ending-plaque';
      d.innerHTML = `<div class="ep-k">${block.kicker}</div><div class="ep-t">${block.title}</div><p class="ep-s">${block.sub}</p>`;
      return d;
    }
    return document.createElement('div');
  }

  function renderCurrentNode(scrollTop = true) {
    const nodes = STORY().nodes;
    const node = nodes[runState.currentId];
    if (!node) return;

    const totalCount = Object.keys(nodes).length;
    const branchTag = computeBranchTag(node, runState);
    const actTitle = ACT_NAMES[node.act] || '';

    document.body.dataset.mood = node.mood || 'default';

    $('discover-badge').textContent = `${meta.discoveredNodes.length} / ${totalCount}`;
    $('ending-count').textContent = `${meta.unlockedEndings.length}/4`;
    $('crumb-act').textContent = `제${node.act}부`;
    $('crumb-branch').textContent = `${node.title} · ${branchTag}`;

    $('bs-act').textContent = actTitle;
    $('bs-node').textContent = node.title;
    $('bs-tag').textContent = branchTag;
    $('bs-hint').textContent = node.summary || '';
    $('mbb-text').textContent = `${branchTag} · ${node.title}`;

    const seals = buildWorldSeals(runState);
    const sl = $('seals-list');
    sl.innerHTML = '';
    if (seals.length === 0) {
      sl.innerHTML = '<div class="seal-empty">아직 세상이 정한 길 밖의 흔적이 없습니다.</div>';
    } else {
      for (const s of seals) {
        const chip = document.createElement('span');
        chip.className = 'seal-chip ' + (s.cls || '');
        chip.textContent = s.text;
        sl.appendChild(chip);
      }
    }

    $('scene-act-pill').textContent = actTitle;
    $('scene-branch-pill').textContent = branchTag;
    $('scene-place').textContent = node.place || '';
    $('scene-title').textContent = node.title;

    const body = $('scene-body');
    body.innerHTML = '';
    const blocks = typeof node.body === 'function' ? node.body(runState) : (node.body || []);
    for (const blk of blocks) {
      if (!blk) continue;
      body.appendChild(renderProseBlock(blk));
    }

    const rawChoices = typeof node.choices === 'function' ? node.choices(runState) : (node.choices || []);
    const cList = $('choices-list');
    cList.innerHTML = '';
    $('choice-prompt').textContent = node.choicePrompt || (node.isFork ? '이 선택이 앞으로의 세계를 바꿉니다' : '이야기 이어 읽기');

    for (const ch of rawChoices) {
      if (ch.when && !ch.when(runState)) continue;
      const btn = document.createElement('button');
      const nextPreview = typeof ch.next === 'string' ? ch.next : null;
      const seenEdge = nextPreview && meta.discoveredEdges.includes(node.id + '->' + nextPreview);
      btn.className = 'choice-card' + (ch.urgent ? ' urgent' : '') + (seenEdge ? ' visited-choice' : '');

      let badgesHtml = '';
      if (ch.badge) badgesHtml += `<span class="ch-badge">${ch.badge}</span>`;
      if (nextPreview && !ch.hideSeenBadge && node.isFork) {
        badgesHtml += seenEdge
          ? `<span class="ch-badge seen">이미 걸은 세계선</span>`
          : `<span class="ch-badge unseen">✦ 미개척 분기</span>`;
      }

      btn.innerHTML = `
        <div class="ch-top">
          <span class="ch-title">${ch.text}</span>
          <span class="ch-badges">${badgesHtml}</span>
        </div>
        ${ch.sub ? `<div class="ch-sub">${ch.sub}</div>` : ''}
      `;
      btn.addEventListener('click', () => handleChoice(ch));
      cList.appendChild(btn);
    }

    $('btn-prev').disabled = runState.history.length <= 1;

    const card = $('chapter-card');
    card.style.animation = 'none';
    card.offsetHeight;
    card.style.animation = '';

    renderMiniMap(node);
    if (scrollTop) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleChoice(ch) {
    const prevId = runState.currentId;
    if (ch.action === 'restart') {
      runState = DEFAULT_STATE();
      recordVisit(runState.currentId, null);
      renderCurrentNode(true);
      return;
    }
    if (ch.action === 'open_map') {
      openFullMap('all', runState.currentId);
      return;
    }
    if (typeof ch.effect === 'function') ch.effect(runState);
    const nextId = typeof ch.next === 'function' ? ch.next(runState) : ch.next;
    if (!nextId || !STORY().nodes[nextId]) return;

    runState.currentId = nextId;
    runState.history.push(nextId);
    recordVisit(nextId, prevId);
    renderCurrentNode(true);
  }

  function stepBack() {
    if (runState.history.length <= 1) return;
    runState.history.pop();
    const targetId = runState.history[runState.history.length - 1];
    if (meta.snapshots[targetId]) {
      runState = deepClone(meta.snapshots[targetId]);
    } else {
      runState.currentId = targetId;
    }
    saveStorage();
    renderCurrentNode(true);
  }

  // ---- Interactive SVG Constellation Map ----
  function getNodeEdges(node) {
    if (Array.isArray(node.graphNext)) return node.graphNext;
    const out = [];
    if (Array.isArray(node.choices)) {
      for (const c of node.choices) {
        if (typeof c.next === 'string' && !out.includes(c.next)) out.push(c.next);
      }
    }
    return out;
  }

  function buildConstellationSVG(actFilter, compact) {
    const nodes = STORY().nodes;
    const list = Object.values(nodes).filter((n) => actFilter === 'all' || n.act === Number(actFilter));
    if (list.length === 0) return '';

    const colStep = compact ? 64 : 155;
    const rowStep = compact ? 52 : 84;
    const padX = compact ? 36 : 108;
    const padY = compact ? 28 : 54;

    const minRow = Math.min(...list.map((n) => n.row));
    const maxRow = Math.max(...list.map((n) => n.row));
    const minCol = Math.min(...list.map((n) => n.col));
    const maxCol = Math.max(...list.map((n) => n.col));

    const width = Math.max(compact ? 250 : 640, (maxCol - minCol) * colStep + padX * 2);
    const height = (maxRow - minRow) * rowStep + padY * 2;
    const pos = {};
    for (const n of list) {
      pos[n.id] = {
        x: padX + (n.col - minCol) * colStep,
        y: padY + (n.row - minRow) * rowStep,
      };
    }

    const curEdgeSet = new Set();
    for (let i = 0; i < runState.history.length - 1; i++) {
      curEdgeSet.add(runState.history[i] + '->' + runState.history[i + 1]);
    }

    let edgesSvg = '';
    for (const n of list) {
      const from = pos[n.id];
      for (const tid of getNodeEdges(n)) {
        const to = pos[tid];
        if (!to) continue;
        const ek = n.id + '->' + tid;
        const isCur = curEdgeSet.has(ek);
        const isDisc = meta.discoveredEdges.includes(ek);
        const stroke = isCur ? 'var(--gold-bright)' : (isDisc ? 'var(--silver)' : 'var(--muted)');
        const sw = isCur ? (compact ? 2.4 : 3.0) : (isDisc ? 1.8 : 1.3);
        const dash = isCur || isDisc ? '' : 'stroke-dasharray="4 4"';
        const op = isCur ? '1' : (isDisc ? '0.8' : '0.38');
        const midY = (from.y + to.y) * 0.5;
        edgesSvg += `<path d="M ${from.x} ${from.y} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${to.y}" fill="none" stroke="${stroke}" stroke-width="${sw}" ${dash} opacity="${op}" />`;
      }
    }

    let nodesSvg = '';
    for (const n of list) {
      const p = pos[n.id];
      const isCur = n.id === runState.currentId;
      const inHistory = runState.history.includes(n.id);
      const isDisc = meta.discoveredNodes.includes(n.id);
      const r = isCur ? (compact ? 7 : 11) : (n.isFork || n.endingId ? (compact ? 6 : 9.5) : (compact ? 4.8 : 7.5));
      const fill = isCur ? 'var(--gold-bright)' : (inHistory ? 'var(--gold)' : (isDisc ? 'var(--silver)' : 'var(--bg)'));
      const stroke = isCur ? '#ffffff' : (isDisc ? 'var(--gold)' : 'var(--muted)');
      const label = isDisc || isCur ? (n.shortTitle || n.title) : (n.endingId ? '??? (미개척 결말)' : '???');

      nodesSvg += `<g class="const-node" data-nid="${n.id}" transform="translate(${p.x}, ${p.y})">`;
      if (isCur) nodesSvg += `<circle class="pulse-ring" r="${r + 4}" fill="none" stroke="var(--gold-bright)" stroke-width="2" />`;
      nodesSvg += `<circle class="node-core" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${isCur ? 2.5 : 1.8}" />`;
      if (!compact) {
        const yOff = r + 16;
        const tCol = isCur ? 'var(--gold-bright)' : (isDisc ? 'var(--text)' : 'var(--muted)');
        const fw = isCur ? '700' : '500';
        nodesSvg += `<text y="${yOff}" text-anchor="middle" fill="${tCol}" stroke="var(--bg)" stroke-width="5" paint-order="stroke" stroke-linejoin="round" font-size="11.5" font-weight="${fw}" font-family="var(--sans)">${label}</text>`;
        if (isCur) {
          nodesSvg += `<text y="${-r - 9}" text-anchor="middle" fill="var(--gold-bright)" stroke="var(--bg)" stroke-width="5" paint-order="stroke" font-size="10.5" font-weight="800">★ 지금 여기</text>`;
        }
      } else if (isCur) {
        nodesSvg += `<text y="${-11}" text-anchor="middle" fill="var(--gold-bright)" stroke="var(--bg)" stroke-width="4" paint-order="stroke" font-size="9.5" font-weight="800">여기</text>`;
      }
      nodesSvg += `</g>`;
    }

    return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${edgesSvg}${nodesSvg}</svg>`;
  }

  function renderMiniMap(curNode) {
    const box = $('mini-map-svg');
    box.innerHTML = buildConstellationSVG(curNode.act, true);
    box.querySelectorAll('.const-node').forEach((g) => {
      g.addEventListener('click', () => openFullMap(curNode.act, g.getAttribute('data-nid')));
    });
  }

  function renderFullMap() {
    const box = $('full-map-container');
    box.innerHTML = buildConstellationSVG(mapFilterAct, false);
    box.querySelectorAll('.const-node').forEach((g) => {
      g.addEventListener('click', () => inspectMapNode(g.getAttribute('data-nid')));
    });
    const curEl = box.querySelector(`.const-node[data-nid="${runState.currentId}"]`);
    if (curEl && curEl.scrollIntoView) curEl.scrollIntoView({ block: 'center', inline: 'center' });
  }

  function inspectMapNode(nid) {
    const node = STORY().nodes[nid];
    if (!node) return;
    inspectedNodeId = nid;
    const isDisc = meta.discoveredNodes.includes(nid);
    const hasSnap = !!meta.snapshots[nid];
    const isCur = nid === runState.currentId;

    if (!isDisc) {
      $('mi-title').textContent = `미개척 세계선 (${ACT_NAMES[node.act]})`;
      $('mi-desc').textContent = '아직 발을 들이지 않은 평행세계입니다. 앞선 분기점으로 타임점프해 다른 선택을 골라 열어 보세요.';
      $('btn-timejump').classList.add('hidden');
      return;
    }
    const bLabel = computeBranchTag(node, meta.snapshots[nid] || runState);
    $('mi-title').textContent = `${node.title}  ·  [${bLabel}]`;
    $('mi-desc').textContent = node.summary || '';
    $('btn-timejump').classList.toggle('hidden', !(hasSnap && !isCur));
  }

  function openFullMap(filterAct, preselectId) {
    mapFilterAct = filterAct !== undefined ? String(filterAct) : 'all';
    document.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-act-filter') === mapFilterAct);
    });
    $('map-modal').classList.remove('hidden');
    renderFullMap();
    inspectMapNode(preselectId || runState.currentId);
  }

  function closeModals() {
    $('map-modal').classList.add('hidden');
    $('endings-modal').classList.add('hidden');
  }

  function openEndingsModal() {
    const grid = $('endings-grid');
    grid.innerHTML = '';
    const endings = STORY().endings || {};
    let idx = 1;
    for (const eid of Object.keys(endings)) {
      const e = endings[eid];
      const unlocked = meta.unlockedEndings.includes(eid);
      const card = document.createElement('div');
      card.className = 'ending-card' + (unlocked ? ' unlocked' : '');
      card.innerHTML = `
        <div class="ec-num">결말 ${idx} · ${unlocked ? '✦ 개척 완료' : '미개척 세계선'}</div>
        <div class="ec-title">${unlocked ? e.title : '???'}</div>
        <p class="ec-desc">${unlocked ? e.desc : '5부 마지막 별돌 앞의 다른 선택으로 이 세계선에 도달할 수 있습니다.'}</p>
      `;
      grid.appendChild(card);
      idx++;
    }
    $('endings-modal').classList.remove('hidden');
  }

  function applyPreferences() {
    document.body.dataset.theme = meta.theme || 'starlight';
    document.body.dataset.font = meta.font || 'md';
  }

  function bindUI() {
    $('btn-map').addEventListener('click', () => openFullMap('all', runState.currentId));
    $('btn-open-full-map').addEventListener('click', () => openFullMap('all', runState.currentId));
    $('btn-mobile-map').addEventListener('click', () => openFullMap(STORY().nodes[runState.currentId]?.act ?? 'all', runState.currentId));
    $('btn-foot-map').addEventListener('click', () => openFullMap('all', runState.currentId));
    $('btn-close-map').addEventListener('click', closeModals);
    $('map-backdrop').addEventListener('click', closeModals);

    $('btn-endings').addEventListener('click', openEndingsModal);
    $('btn-close-endings').addEventListener('click', closeModals);
    $('endings-backdrop').addEventListener('click', closeModals);

    $('btn-prev').addEventListener('click', stepBack);
    $('btn-reset').addEventListener('click', () => {
      if (confirm('현재 회차만 제1부 첫 장면으로 되돌릴까요? 개척한 분기 지도와 결말 기록은 유지됩니다.')) {
        runState = DEFAULT_STATE();
        recordVisit(runState.currentId, null);
        renderCurrentNode(true);
      }
    });

    $('btn-theme').addEventListener('click', () => {
      const order = ['starlight', 'paper', 'midnight'];
      meta.theme = order[(order.indexOf(meta.theme) + 1) % order.length];
      applyPreferences(); saveStorage();
    });

    $('btn-font').addEventListener('click', () => {
      const order = ['sm', 'md', 'lg'];
      meta.font = order[(order.indexOf(meta.font) + 1) % order.length];
      applyPreferences(); saveStorage();
    });

    document.querySelectorAll('.tab-btn').forEach((b) => {
      b.addEventListener('click', () => {
        mapFilterAct = b.getAttribute('data-act-filter');
        document.querySelectorAll('.tab-btn').forEach((x) => x.classList.toggle('active', x === b));
        renderFullMap();
      });
    });

    $('btn-timejump').addEventListener('click', () => {
      if (!inspectedNodeId || !meta.snapshots[inspectedNodeId]) return;
      runState = deepClone(meta.snapshots[inspectedNodeId]);
      saveStorage(); closeModals(); renderCurrentNode(true);
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModals();
    });
  }

  window.__PM_NOVEL = {
    getState: () => ({ runState, meta }),
    jump: (nid, flagPatch) => {
      if (!STORY().nodes[nid]) return false;
      if (flagPatch) Object.assign(runState.flags, flagPatch);
      runState.currentId = nid;
      runState.history.push(nid);
      recordVisit(nid, null);
      renderCurrentNode(false);
      return true;
    },
    openMap: (act) => openFullMap(act ?? 'all', runState.currentId),
    setTheme: (t) => { meta.theme = t; applyPreferences(); },
  };

  function boot() {
    loadStorage();
    applyPreferences();
    bindUI();
    recordVisit(runState.currentId, null);
    const params = new URLSearchParams(window.location.search);
    const qaNode = params.get('qa');
    if (qaNode && STORY().nodes[qaNode]) {
      if (params.get('wolf')) runState.flags.wolf_choice = params.get('wolf');
      if (params.get('dawn')) runState.flags.dawn_choice = params.get('dawn');
      if (params.get('wedge')) runState.flags.wedge_choice = params.get('wedge');
      if (params.get('theme')) { meta.theme = params.get('theme'); applyPreferences(); }
      const trail = params.get('trail');
      if (trail) {
        runState.history = [];
        let prev = null;
        for (const tid of trail.split(',')) {
          if (STORY().nodes[tid]) {
            runState.currentId = tid;
            runState.history.push(tid);
            recordVisit(tid, prev);
            prev = tid;
          }
        }
      } else {
        runState.currentId = qaNode;
        runState.history.push(qaNode);
        recordVisit(qaNode, null);
      }
      renderCurrentNode(false);
      if (params.get('map') === '1') openFullMap('all', runState.currentId);
      return;
    }
    renderCurrentNode(false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
