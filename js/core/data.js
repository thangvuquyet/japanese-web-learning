const D = (() => {
  const POS = { n: 'danh từ', v5: 'động từ nhóm 1', v1: 'động từ nhóm 2', v3: 'động từ bất quy tắc', vs: 'danh từ + する', ai: 'tính từ い', ana: 'tính từ な', adv: 'phó từ', pr: 'đại từ, chỉ thị', q: 'từ để hỏi', cnt: 'số đếm, trợ số từ', num: 'số từ', cj: 'liên từ', in: 'câu chào, cảm thán', ex: 'cụm từ', pt: 'trợ từ', suf: 'hậu tố', pre: 'tiền tố' };
  const LEVELS = [5, 4, 3];
  const LV_NAME = { 0: 'Kana', 5: 'N5', 4: 'N4', 3: 'N3' };

  const kana = [];
  const kanaById = {};
  const kanaGroups = (JA.kana || []).map(g => {
    const items = g.items.map(([ch, ro, src, hv, tip]) => {
      const o = { id: 'a:' + ch, kind: 'kana', ch, ro, src, hv, tip, s: g.s, gid: g.id };
      kana.push(o); kanaById[o.id] = o;
      return o;
    });
    return Object.assign({}, g, { items, words: (g.words || []).map(([t, vi]) => ({ t, vi, ro: U.romaji(t.replace(/ /g, '')) })) });
  });
  const groupById = {};
  kanaGroups.forEach((g, i) => { g.idx = i; groupById[g.id] = g; });

  const words = [];
  const byId = {};
  const byJp = {};
  const groups = [];
  function parseLine(line) {
    const p = line.split('|').map(s => s.trim());
    const jp = p[0], kana2 = p[1] || '';
    return { jp, kana: kana2 || jp, hv: (p[2] || '').toLowerCase(), vi: p[3] || '', pos: p[4] || 'n', emo: p[5] || '' };
  }
  function addWord(w, lv, gi, gt, ge) {
    const id = w.jp + '|' + w.kana;
    if (byId[id]) return null;
    const furi = U.alignWord(w.jp, w.kana);
    const o = Object.assign(w, { id, kind: 'word', lv, g: gi, gt, ge, furi, kanjiChars: [...w.jp].filter(c => U.isKanji(c) && c !== 'ヶ'), ro: U.romaji(w.kana) });
    words.push(o); byId[id] = o;
    (byJp[w.jp] = byJp[w.jp] || []).push(o);
    return o;
  }
  for (const lv of LEVELS) {
    (JA.vocab && JA.vocab[lv] || []).forEach((grp, gi) => {
      const list = [];
      for (const line of grp.w.split('\n').map(s => s.trim()).filter(Boolean)) {
        const o = addWord(parseLine(line), lv, gi, grp.t, grp.e);
        if (o) list.push(o.id);
      }
      groups.push({ lv, gi, title: grp.t, emo: grp.e, ids: list });
    });
  }
  function loadCustom() {
    for (const w of ((typeof Store !== 'undefined' && Store.db.custom) || [])) {
      const jp = w.jp || w.hz, kn = w.kana || w.py || jp;
      if (jp && !byId[jp + '|' + kn]) addWord({ jp, kana: kn, hv: (w.hv || '').toLowerCase(), vi: w.vi, pos: w.pos || 'n', emo: '' }, 0, 0, 'Từ của tôi', '⭐');
    }
  }
  loadCustom();

  const kanji = [];
  const kanjiByCh = {};
  for (const lv of LEVELS) {
    for (const line of String(JA.kanji && JA.kanji[lv] || '').split('\n').map(s => s.trim()).filter(Boolean)) {
      const [ch, on, kun, hv, vi] = line.split('|').map(s => (s || '').trim());
      if (!ch || kanjiByCh[ch]) continue;
      const o = { id: 'k:' + ch, kind: 'kanji', ch, on: on ? on.split(/\s+/) : [], kun: kun ? kun.split(/\s+/) : [], hv: hv.toLowerCase(), vi, lv };
      kanji.push(o); kanjiByCh[ch] = o;
    }
  }
  kanji.forEach((k, i) => { k.idx = i; });
  const kanjiWords = {};
  for (const w of words) for (const c of new Set(w.kanjiChars)) (kanjiWords[c] = kanjiWords[c] || []).push(w);
  const wordsOfKanji = (ch, max = 6) => (kanjiWords[ch] || []).slice().sort((a, b) => (b.lv - a.lv) || a.jp.length - b.jp.length).slice(0, max);
  const hvOf = ch => (kanjiByCh[ch] && kanjiByCh[ch].hv) || '';

  const grammar = (JA.grammar || []).slice();
  const gById = {};
  grammar.forEach(g => { gById[g.id] = g; });

  const sentences = [];
  const sentBySrc = {};
  function addSent(src, vi, lv, from) {
    const key = U.plain(src);
    if (!key || sentBySrc[key]) return sentBySrc[key] || null;
    const segs = U.parse(src).filter(x => !x.sp);
    const s = { i: sentences.length, src, text: key, kana: U.kanaOf(src), vi, lv, from, segs, chunks: U.chunks(src) };
    sentences.push(s); sentBySrc[key] = s;
    return s;
  }
  for (const g of grammar) for (const [src, vi] of g.examples || []) addSent(src, vi, g.lv, g.id);
  for (const lv of LEVELS) for (const line of String(JA.sentences && JA.sentences[lv] || '').split('\n').map(s => s.trim()).filter(Boolean)) {
    const [src, vi] = line.split('|');
    addSent(src, vi, lv, 'bank');
  }
  const segIndex = {};
  sentences.forEach(s => s.segs.forEach((g, k) => { if (g.r) (segIndex[g.t + '|' + g.r] = segIndex[g.t + '|' + g.r] || []).push([s.i, k]); }));

  function wordSegs(w) {
    if (w._segs) return w._segs;
    const segs = U.parse(w.furi);
    let need = segs.map(x => ({ t: x.t, r: x.r }));
    const last = need[need.length - 1];
    if (need.length > 1 && last && !last.r && /^(v5|v1|v3|ai)$/.test(w.pos)) {
      const cut = last.t.slice(0, -1);
      if (cut) last.t = cut; else need = need.slice(0, -1);
      w._open = true;
    }
    w._segs = need;
    return need;
  }
  function matchAt(s, k, need, open) {
    let pos = k, off = 0;
    for (let n = 0; n < need.length; n++) {
      const g = need[n];
      if (g.r) {
        if (off) return false;
        const sg = s.segs[pos];
        if (!sg || sg.t !== g.t || sg.r !== g.r) return false;
        pos++;
      } else {
        const rest = (s.segs[pos] ? s.segs[pos].t.slice(off) : '') + s.segs.slice(pos + 1).map(x => x.t).join('');
        if (!rest.startsWith(g.t)) return false;
        const sg = s.segs[pos];
        if (!sg || sg.r) return false;
        if (sg.t.length - off >= g.t.length) off += g.t.length; else return false;
        if (off === sg.t.length) { pos++; off = 0; }
      }
    }
    return true;
  }
  const exCache = {};
  function sentencesWith(w) {
    if (exCache[w.id]) return exCache[w.id];
    const need = wordSegs(w);
    let out = [];
    if (need.some(g => g.r)) {
      const first = need.findIndex(g => g.r);
      const lead = need.slice(0, first).map(g => g.t).join('').replace(/^〜/, '');
      const g0 = need[first];
      for (const [si, k] of segIndex[g0.t + '|' + g0.r] || []) {
        const s = sentences[si];
        if (lead && !(s.segs[k - 1] && !s.segs[k - 1].r && s.segs[k - 1].t.endsWith(lead))) continue;
        if (matchAt(s, k, need.slice(first), w._open)) out.push(s);
      }
    } else if (/^(v5|v1|v3)$/.test(w.pos) && w.jp.length >= 3) {
      const stem = w.jp.slice(0, -1);
      for (const s of sentences) if (s.chunks.some(c => U.plain(c).startsWith(stem))) out.push(s);
    } else if (w.jp.length >= 2 && !/^(v5|v1|v3)$/.test(w.pos)) {
      for (const s of sentences) {
        if (!s.text.includes(w.jp)) continue;
        if (w.jp.length >= 3 || s.chunks.some(c => U.plain(c).startsWith(w.jp))) out.push(s);
      }
    }
    out = [...new Set(out)];
    exCache[w.id] = out;
    return out;
  }
  function examplesFor(w, n = 2) {
    return sentencesWith(w).slice().sort((a, b) => Math.abs(a.lv - w.lv) - Math.abs(b.lv - w.lv) || a.text.length - b.text.length).slice(0, n);
  }
  function kanjiKnown(p) {
    const set = new Set();
    if (!p) return set;
    for (const id of Object.keys(p.cards)) if (id.startsWith('k:')) set.add(id.slice(2));
    return set;
  }

  const STAGES = [
    { id: 0, key: 'kana', title: 'Chặng 0 · Hiragana & Katakana', sub: 'Đọc, viết, nghe hai bảng chữ cái. Nền móng cho mọi bài sau.', lv: 0, cls: 'st-0', deco: 'あ' },
    { id: 1, key: 'n5', title: 'Chặng 1 · N5', sub: 'Khoảng 700 từ, 100 kanji, mẫu câu cơ bản です/ます', lv: 5, cls: 'st-1', deco: '五' },
    { id: 2, key: 'n4', title: 'Chặng 2 · N4', sub: 'Thể て, た, ない, thể khả năng, kính ngữ cơ bản', lv: 4, cls: 'st-2', deco: '四' },
    { id: 3, key: 'n3', title: 'Chặng 3 · N3', sub: 'Ngữ pháp trung cấp, đọc hiểu đoạn văn, sẵn sàng thi N3', lv: 3, cls: 'st-3', deco: '三' }
  ];
  function chunk(arr, size) {
    const n = Math.max(1, Math.ceil(arr.length / size));
    const base = Math.floor(arr.length / n), extra = arr.length % n;
    const out = []; let i = 0;
    for (let k = 0; k < n; k++) { const len = base + (k < extra ? 1 : 0); out.push(arr.slice(i, i + len)); i += len; }
    return out;
  }
  function spread(lists) {
    const all = [];
    lists.forEach((list, li) => list.forEach((n, i) => all.push({ n, f: (i + 0.5) / list.length, li })));
    all.sort((a, b) => a.f - b.f || a.li - b.li);
    return all.map(x => x.n);
  }
  const nodes = [];
  const nodeById = {};
  for (const st of STAGES) {
    let seq = [];
    const out = [];
    if (st.lv === 0) {
      kanaGroups.forEach(g => seq.push({ id: 'kn:' + g.id, type: 'kana', stage: 0, title: g.title, gid: g.id, emo: g.items[0].ch }));
      const marks = { h10: 'Kiểm tra hiragana cơ bản', h14: 'Kiểm tra hiragana đầy đủ', k5: 'Kiểm tra katakana cơ bản' };
      let from = 0, ck = 0;
      seq.forEach((n, i) => {
        out.push(n);
        if (marks[n.gid]) { out.push({ id: 'c0-' + ck, type: 'check', stage: 0, title: marks[n.gid], emo: '📋', covers: seq.slice(from, i + 1).map(x => x.id) }); ck++; from = n.gid === 'h14' ? i + 1 : from; }
      });
      out.push({ id: 'f0', type: 'final', stage: 0, title: 'Bài thi cuối chặng kana', emo: '👑', covers: seq.map(x => x.id) });
    } else {
      const units = [];
      groups.filter(g => g.lv === st.lv).forEach(g => chunk(g.ids, 10).forEach((ids, k, all) => {
        units.push({ id: `u${g.lv}-${g.gi}-${k}`, type: 'unit', stage: st.id, title: g.title + (all.length > 1 ? ` (${k + 1}/${all.length})` : ''), emo: g.emo, words: ids, lv: g.lv });
      }));
      const kl = chunk(kanji.filter(k => k.lv === st.lv), 6).filter(x => x.length).map((ks, i) => ({ id: `k${st.lv}-${i}`, type: 'kanji', stage: st.id, title: `Kanji ${LV_NAME[st.lv]} · ${ks.map(k => k.ch).join(' ')}`, emo: ks[0].ch, kanji: ks.map(k => k.ch), lv: st.lv }));
      const gl = grammar.filter(g => g.lv === st.lv).map(g => ({ id: 'g:' + g.id, type: 'grammar', stage: st.id, title: g.title, emo: g.icon || '🧩', gid: g.id, lv: g.lv }));
      seq = spread([units, kl, gl]);
      let bucket = [], ck = 0;
      seq.forEach((n, i) => {
        out.push(n); bucket.push(n.id);
        if (bucket.length >= 9 && i < seq.length - 1) { out.push({ id: `c${st.id}-${ck}`, type: 'check', stage: st.id, title: `Kiểm tra nhỏ ${ck + 1}`, emo: '📋', covers: bucket.slice() }); bucket = []; ck++; }
      });
      if (bucket.length >= 4) out.push({ id: `c${st.id}-${ck}`, type: 'check', stage: st.id, title: `Kiểm tra nhỏ ${ck + 1}`, emo: '📋', covers: bucket.slice() });
      if (seq.length) out.push({ id: `f${st.id}`, type: 'final', stage: st.id, title: `Bài thi cuối ${LV_NAME[st.lv]}`, emo: '👑', covers: seq.map(n => n.id) });
    }
    st.nodes = out;
    out.forEach((n, i) => { n.idx = i; nodes.push(n); nodeById[n.id] = n; });
  }
  function covered(node, type) {
    const ids = node.covers ? node.covers : [node.id];
    return ids.map(id => nodeById[id]).filter(n => n && n.type === type);
  }
  const nodeWords = node => (node.type === 'unit' ? [node] : covered(node, 'unit')).flatMap(n => n.words).map(id => byId[id]).filter(Boolean);
  const nodeKanji = node => (node.type === 'kanji' ? [node] : covered(node, 'kanji')).flatMap(n => n.kanji).map(c => kanjiByCh[c]).filter(Boolean);
  const nodeGrammar = node => (node.type === 'grammar' ? [node] : covered(node, 'grammar')).map(n => gById[n.gid]).filter(Boolean);
  const nodeKana = node => (node.type === 'kana' ? [node] : covered(node, 'kana')).flatMap(n => groupById[n.gid].items);
  const nodeKanaWords = node => (node.type === 'kana' ? [node] : covered(node, 'kana')).flatMap(n => groupById[n.gid].words);

  function isDone(p, nodeId) { return !!(p.nodes[nodeId] && p.nodes[nodeId].done); }
  function stageUnlocked(p, st) {
    if (Store.settings().unlockAll) return true;
    if (st.id === 0) return true;
    const prev = STAGES[st.id - 1];
    return isDone(p, `f${prev.id}`) || !!p.testOut[prev.key] || prev.nodes.length === 0;
  }
  function nodeUnlocked(p, node) {
    if (Store.settings().unlockAll) return true;
    const st = STAGES[node.stage];
    if (!stageUnlocked(p, st)) return false;
    if (p.testOut[st.key]) return true;
    if (node.idx === 0) return true;
    return isDone(p, st.nodes[node.idx - 1].id);
  }
  function currentNode(p) {
    for (const st of STAGES) {
      if (!stageUnlocked(p, st) || p.testOut[st.key]) continue;
      for (const n of st.nodes) if (!isDone(p, n.id) && nodeUnlocked(p, n)) return n;
    }
    for (const st of STAGES) for (const n of st.nodes) if (!isDone(p, n.id) && nodeUnlocked(p, n)) return n;
    return null;
  }
  function stageProgress(p, st) {
    const total = st.nodes.length;
    const done = st.nodes.filter(n => isDone(p, n.id)).length;
    return { done, total, pct: total ? done / total : 0 };
  }
  function nextNode(node) {
    const st = STAGES[node.stage];
    return st.nodes[node.idx + 1] || (STAGES[st.id + 1] && STAGES[st.id + 1].nodes[0]) || null;
  }
  function currentLevel(p) {
    for (const st of STAGES) if (!(isDone(p, 'f' + st.id) || p.testOut[st.key])) return st.lv;
    return 3;
  }
  const item = id => byId[id] || kanjiByCh[String(id).slice(2)] && id.startsWith('k:') && kanjiByCh[id.slice(2)] || kanaById[id] || null;
  function dueCards(p, now = Date.now()) {
    return Object.entries(p.cards).filter(([id, c]) => c.due <= now && item(id)).sort((a, b) => a[1].due - b[1].due).map(([id]) => id);
  }
  const wordPool = lv => words.filter(w => w.lv === lv);

  return {
    POS, LEVELS, LV_NAME, kana, kanaById, kanaGroups, groupById, words, byId, byJp, groups, kanji, kanjiByCh, wordsOfKanji, hvOf,
    grammar, gById, sentences, sentBySrc, addSent, examplesFor, sentencesWith, kanjiKnown,
    STAGES, nodes, nodeById, nodeWords, nodeKanji, nodeGrammar, nodeKana, nodeKanaWords, isDone, nodeUnlocked, stageUnlocked, currentNode, currentLevel, stageProgress, nextNode,
    item, dueCards, wordPool, loadCustom, addWord
  };
})();
