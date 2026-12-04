const Q = (() => {
  const showRo = () => !!Store.settings().showRo;

  function mkOpts(correct, wrongs, rnd) {
    const all = U.shuffle([{ ...correct, ok: true }, ...wrongs.map(o => ({ ...o, ok: false }))], rnd);
    return { opts: all, ans: all.findIndex(o => o.ok) };
  }
  function overlap(a, b) {
    const sa = String(a).split(/[,;()]/).map(s => s.trim()).filter(Boolean);
    const sb = String(b).split(/[,;()]/).map(s => s.trim()).filter(Boolean);
    return sa.some(x => sb.includes(x));
  }
  const POS_FAMILY = { v5: 'v', v1: 'v', v3: 'v', vs: 'n', n: 'n', pr: 'n', q: 'q', ai: 'ai', ana: 'ana', adv: 'adv', cnt: 'cnt', num: 'cnt', in: 'in', ex: 'in', cj: 'cj', pt: 'pt', suf: 'cnt', pre: 'cnt' };
  function pool(w, rnd, field = 'vi', n = 3, opts = {}) {
    const near = [w.lv, w.lv + 1, w.lv - 1, w.lv + 2, w.lv - 2];
    const fam = POS_FAMILY[w.pos] || 'n';
    let cand = D.words.filter(x => x.id !== w.id && x.jp !== w.jp && x[field] !== w[field] && near.includes(x.lv || 5));
    if (opts.kanjiOnly) cand = cand.filter(x => U.hasKanji(x.jp) === U.hasKanji(w.jp));
    const same = cand.filter(x => (POS_FAMILY[x.pos] || 'n') === fam);
    let base = same.length >= n * 3 ? same : cand;
    if (opts.sameLen) { const sl = base.filter(x => Math.abs(x.kana.length - w.kana.length) <= 1); if (sl.length >= n * 2) base = sl; }
    const out = [];
    const seen = new Set([w[field]]);
    for (const x of U.shuffle(base, rnd)) {
      if (seen.has(x[field])) continue;
      if (field === 'vi' && overlap(x.vi, w.vi)) continue;
      seen.add(x[field]); out.push(x);
      if (out.length >= n) break;
    }
    return out;
  }

  const DAK = { か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご', さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ', た: 'だ', ち: 'ぢ', つ: 'づ', て: 'で', と: 'ど', は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ' };
  const UNDAK = {};
  Object.entries(DAK).forEach(([a, b]) => { UNDAK[b] = a; });
  const HANDAK = { は: 'ぱ', ひ: 'ぴ', ふ: 'ぷ', へ: 'ぺ', ほ: 'ぽ', ば: 'ぱ', び: 'ぴ', ぶ: 'ぷ', べ: 'ぺ', ぼ: 'ぽ' };
  const SMALL = { ゃ: 'や', ゅ: 'ゆ', ょ: 'よ' };
  const O_ROW = /[おこそとのほもよろごぞどぼぽょ]$/;
  const E_ROW = /[えけせてねへめれげぜでべぺ]$/;
  function readingVariants(kana, n, rnd) {
    const s = U.toHira(kana);
    const out = new Set();
    const tries = [
      x => { const m = [...x.matchAll(/([おこそとのほもよろごぞどぼぽょゅ])う/g)]; if (!m.length) return null; const t = U.pick(m, rnd); return x.slice(0, t.index + 1) + x.slice(t.index + 2); },
      x => { const idx = [...x].map((c, i) => (O_ROW.test(c) || /[ゅ]$/.test(c)) && x[i + 1] !== 'う' && x[i + 1] !== 'ゃ' ? i : -1).filter(i => i >= 0); if (!idx.length) return null; const i = U.pick(idx, rnd); return x.slice(0, i + 1) + 'う' + x.slice(i + 1); },
      x => { const idx = [...x].map((c, i) => E_ROW.test(c) && x[i + 1] !== 'い' ? i : -1).filter(i => i >= 0); if (!idx.length) return null; const i = U.pick(idx, rnd); return x.slice(0, i + 1) + 'い' + x.slice(i + 1); },
      x => x.includes('っ') ? x.replace('っ', '') : null,
      x => { const idx = [...x].map((c, i) => i > 0 && /[かきくけこさしすせそたちつてとぱぴぷぺぽ]/.test(c) && x[i - 1] !== 'っ' && x[i - 1] !== 'ん' ? i : -1).filter(i => i >= 0); if (!idx.length) return null; const i = U.pick(idx, rnd); return x.slice(0, i) + 'っ' + x.slice(i); },
      x => { const idx = [...x].map((c, i) => DAK[c] || UNDAK[c] ? i : -1).filter(i => i >= 0); if (!idx.length) return null; const i = U.pick(idx, rnd); const c = x[i]; return x.slice(0, i) + (DAK[c] || UNDAK[c]) + x.slice(i + 1); },
      x => { const idx = [...x].map((c, i) => HANDAK[c] ? i : -1).filter(i => i >= 0); if (!idx.length) return null; const i = U.pick(idx, rnd); return x.slice(0, i) + HANDAK[x[i]] + x.slice(i + 1); },
      x => { const idx = [...x].map((c, i) => SMALL[c] ? i : -1).filter(i => i >= 0); if (!idx.length) return null; const i = U.pick(idx, rnd); return x.slice(0, i) + SMALL[x[i]] + x.slice(i + 1); },
      x => x.includes('ん') ? x.replace('ん', '') : null
    ];
    let guard = 0;
    while (out.size < n && guard++ < 120) {
      let v = U.pick(tries, rnd)(s);
      if (v && guard > 40 && rnd() < 0.5) { const v2 = U.pick(tries, rnd)(v); if (v2) v = v2; }
      if (v && v !== s && v.length > 0) out.add(v);
    }
    let res = [...out];
    if (res.length < n) {
      const extra = D.words.filter(x => x.kana !== kana && Math.abs(x.kana.length - kana.length) <= 1 && U.hasKanji(x.jp)).map(x => x.kana);
      res = res.concat(U.sample(extra, n - res.length, rnd));
    }
    return res.slice(0, n);
  }

  const wordAudio = w => w.kana;
  function meaning(w, rnd) {
    const ds = pool(w, rnd, 'vi');
    if (ds.length < 2) return null;
    const { opts, ans } = mkOpts({ t: w.vi }, ds.map(d => ({ t: d.vi })), rnd);
    return { type: 'mc', kind: 'meaning', word: w.id, title: 'Từ này nghĩa là gì?', main: w.furi, jp: true, sub: showRo() ? w.ro : '', audio: wordAudio(w), autoplay: true, opts, ans, note: noteOf(w) };
  }
  function listen(w, rnd) {
    const ds = pool(w, rnd, 'jp', 3, { sameLen: true });
    if (ds.length < 2) return null;
    const { opts, ans } = mkOpts({ t: w.furi, jp: true }, ds.map(d => ({ t: d.furi, jp: true })), rnd);
    return { type: 'mc', kind: 'listen', word: w.id, title: 'Nghe và chọn từ đúng', bigAudio: true, audio: wordAudio(w), autoplay: true, opts, ans, note: noteOf(w) };
  }
  function reading(w, rnd) {
    if (!U.hasKanji(w.jp)) return null;
    const vars = readingVariants(w.kana, 3, rnd);
    if (vars.length < 2) return null;
    const { opts, ans } = mkOpts({ t: w.kana, jp: true }, vars.map(v => ({ t: v, jp: true })), rnd);
    return { type: 'mc', kind: 'reading', word: w.id, title: 'Chọn cách đọc đúng', main: w.jp, jp: true, furi: 'off', sub: w.vi, opts, ans, audioAfter: wordAudio(w), note: noteOf(w) };
  }
  function fromVi(w, rnd) {
    const ds = pool(w, rnd, 'jp', 3);
    if (ds.length < 2) return null;
    const { opts, ans } = mkOpts({ t: w.furi, jp: true }, ds.map(d => ({ t: d.furi, jp: true })), rnd);
    return { type: 'mc', kind: 'fromvi', word: w.id, title: 'Chọn từ tiếng Nhật đúng', main: w.vi, sub: w.emo || '', opts, ans, audioAfter: wordAudio(w), note: noteOf(w) };
  }
  function typeReading(w) {
    const k = U.hasKanji(w.jp);
    return { type: 'type', kind: 'type', word: w.id, title: k ? 'Gõ cách đọc của từ này' : 'Nghe rồi gõ lại từ này', main: k ? w.jp : '', jp: true, furi: 'off', sub: w.vi, audio: k ? null : wordAudio(w), answer: U.toHira(w.kana), shown: w.kana, note: noteOf(w) };
  }
  function noteOf(w) { return `${w.jp}${w.kana !== w.jp ? ' · ' + w.kana : ''}${w.hv ? ' · ' + w.hv.toUpperCase() : ''} = ${w.vi}`; }

  function fill(s, w, rnd) {
    if (!s.text.includes(w.jp) || s.text.split(w.jp).length !== 2) return null;
    const ds = pool(w, rnd, 'jp', 3).filter(d => !s.text.includes(d.jp));
    if (ds.length < 2) return null;
    const [pre, post] = splitSrc(s.src, w.jp);
    if (pre == null) return null;
    const { opts, ans } = mkOpts({ t: w.furi, jp: true }, ds.map(d => ({ t: d.furi, jp: true })), rnd);
    return { type: 'fill', kind: 'fill', word: w.id, title: 'Chọn từ điền vào chỗ trống', pre, post, opts, ans, vi: s.vi, audioAfter: s.text, note: s.src };
  }
  function splitSrc(src, target) {
    const segs = U.parse(src).filter(x => !x.sp);
    const text = segs.map(x => x.t).join('');
    const at = text.indexOf(target);
    if (at < 0) return [null, null];
    let pos = 0, pre = '', post = '', state = 0;
    for (const g of segs) {
      const a = pos, b = pos + g.t.length;
      pos = b;
      const mk = g.r ? (t => '{' + t + '|' + g.r + '}') : (t => t);
      if (b <= at) { pre += mk(g.t); continue; }
      if (a >= at + target.length) { post += mk(g.t); continue; }
      if (g.r && (a < at || b > at + target.length)) return [null, null];
      if (a < at) pre += g.t.slice(0, at - a);
      if (b > at + target.length) post += g.t.slice(at + target.length - a);
    }
    return [pre, post];
  }
  function orderable(s) {
    const c = s.chunks;
    return c.length >= 3 && c.length <= 8 && new Set(c.map(U.plain)).size === c.length;
  }
  function order(s, rnd, extra = {}) {
    if (!orderable(s)) return null;
    const answer = s.chunks.map(c => c.replace(/[。！？]$/, ''));
    const end = (s.text.match(/[。！？]$/) || ['。'])[0];
    let toks = U.shuffle(answer, rnd), g = 0;
    while (toks.join('') === answer.join('') && g++ < 10) toks = U.shuffle(answer, rnd);
    return Object.assign({ type: 'order', kind: 'order', title: 'Sắp xếp thành câu đúng', tokens: toks, answer, end, vi: s.vi, audioAfter: s.text, text: s.text, src: s.src }, extra);
  }
  function match(ws, rnd) {
    const list = U.sample(ws, Math.min(5, ws.length), rnd);
    if (list.length < 3) return null;
    return { type: 'match', kind: 'match', title: 'Ghép từ với nghĩa', pairs: list.map(w => ({ id: w.id, a: w.furi, b: w.vi, say: w.kana })) };
  }

  function kanaPool(k, rnd, n = 3) {
    const conf = (JA.kanaConfuse || []).filter(g => g.includes(k.ch)).flat().filter(c => c !== k.ch);
    const out = [];
    for (const c of U.shuffle(conf, rnd)) { const o = D.kanaById['a:' + c]; if (o && !out.includes(o) && o.ro !== k.ro) out.push(o); }
    const same = D.kana.filter(x => x.s === k.s && x.ch !== k.ch && x.ro !== k.ro && x.ch.length === k.ch.length && !out.includes(x) && !/^\(/.test(x.ro));
    for (const x of U.shuffle(same, rnd)) { if (out.length >= n) break; if (!out.some(o => o.ro === x.ro)) out.push(x); }
    return out.slice(0, n);
  }
  function kanaRo(k, rnd) {
    if (/^\(/.test(k.ro)) return null;
    const ds = kanaPool(k, rnd);
    const { opts, ans } = mkOpts({ t: k.ro }, ds.map(d => ({ t: d.ro })), rnd);
    return { type: 'mc', kind: 'kanaro', item: k.id, title: 'Chữ này đọc là gì?', main: k.ch, jp: true, big: true, opts, ans, audioAfter: k.ch, note: `${k.ch} = ${k.ro}` };
  }
  function roKana(k, rnd) {
    if (/^\(/.test(k.ro)) return null;
    const ds = kanaPool(k, rnd);
    const { opts, ans } = mkOpts({ t: k.ch, jp: true }, ds.map(d => ({ t: d.ch, jp: true })), rnd);
    return { type: 'mc', kind: 'rokana', item: k.id, title: `Chọn chữ ${k.s === 'h' ? 'hiragana' : 'katakana'} đọc là "${k.ro}"`, main: k.ro, opts, ans, audioAfter: k.ch, note: `${k.ro} = ${k.ch}` };
  }
  function kanaListen(k, rnd) {
    if (/^\(/.test(k.ro)) return null;
    const ds = kanaPool(k, rnd);
    const { opts, ans } = mkOpts({ t: k.ch, jp: true }, ds.map(d => ({ t: d.ch, jp: true })), rnd);
    return { type: 'mc', kind: 'kanalisten', item: k.id, title: 'Nghe và chọn chữ đúng', bigAudio: true, audio: k.ch, autoplay: true, opts, ans, note: `${k.ch} = ${k.ro}` };
  }
  function kanaWord(wd, all, rnd) {
    const others = U.shuffle(all.filter(x => x.t !== wd.t && x.vi !== wd.vi), rnd).slice(0, 3);
    if (others.length < 2) return null;
    const { opts, ans } = mkOpts({ t: wd.vi }, others.map(o => ({ t: o.vi })), rnd);
    return { type: 'mc', kind: 'kanaword', title: 'Đọc từ này rồi chọn nghĩa', main: wd.t, jp: true, sub: '', opts, ans, audioAfter: wd.t.replace(/ /g, ''), note: `${wd.t} · ${wd.ro} = ${wd.vi}` };
  }
  function kanaType(wd) {
    return { type: 'romaji', kind: 'kanatype', title: 'Gõ romaji cho từ này', main: wd.t, jp: true, answer: wd.ro.replace(/'/g, ''), audioAfter: wd.t.replace(/ /g, ''), note: `${wd.t} · ${wd.ro} = ${wd.vi}` };
  }

  function kanjiLabel(k) { return k.hv.toUpperCase() + ' · ' + k.vi.split(/[;,]/)[0]; }
  function kanjiPool(k, rnd, n = 3) {
    const near = D.kanji.filter(x => x.ch !== k.ch && x.hv !== k.hv && Math.abs(x.lv - k.lv) <= 1);
    return U.sample(near.length >= n ? near : D.kanji.filter(x => x.ch !== k.ch), n, rnd);
  }
  function kanjiMeaning(k, rnd) {
    const ds = kanjiPool(k, rnd);
    if (ds.length < 2) return null;
    const { opts, ans } = mkOpts({ t: kanjiLabel(k) }, ds.map(d => ({ t: kanjiLabel(d) })), rnd);
    return { type: 'mc', kind: 'kanjimean', item: k.id, title: 'Chữ kanji này là gì?', main: k.ch, jp: true, big: true, opts, ans, note: `${k.ch} · ${k.hv.toUpperCase()} · ${k.vi}` };
  }
  function kanjiFromVi(k, rnd) {
    const ds = kanjiPool(k, rnd);
    if (ds.length < 2) return null;
    const { opts, ans } = mkOpts({ t: k.ch, jp: true }, ds.map(d => ({ t: d.ch, jp: true })), rnd);
    return { type: 'mc', kind: 'kanjifrom', item: k.id, title: 'Chọn chữ kanji đúng', main: kanjiLabel(k), opts, ans, note: `${k.ch} · ${k.hv.toUpperCase()} · ${k.vi}` };
  }
  function kanjiWord(k, rnd, maxLv) {
    const ws = D.wordsOfKanji(k.ch, 12).filter(w => w.lv >= (maxLv || k.lv));
    if (!ws.length) return null;
    const q = reading(U.pick(ws, rnd), rnd);
    return q ? Object.assign(q, { item: k.id, kind: 'kanjiword', title: `Đọc từ có chữ ${k.ch}` }) : null;
  }

  function grammarEx(g, ex, rnd) {
    const [q, options, , explain] = ex;
    const { opts, ans } = mkOpts({ t: options[0], jp: true }, options.slice(1).map(o => ({ t: o, jp: true })), rnd);
    const parts = q.split('___');
    if (parts.length === 2) return { type: 'fill', kind: 'grammar', gid: g.id, title: g.title, pre: parts[0], post: parts[1], opts, ans, explain, audioAfter: U.plain(parts[0] + options[0] + parts[1]) };
    return { type: 'mc', kind: 'grammar', gid: g.id, title: g.title, main: q, jp: true, small: true, opts, ans, explain };
  }

  function speakItem(words, rnd) {
    for (const w of U.shuffle(words, rnd)) {
      const s = D.examplesFor(w, 3).find(x => x.text.length >= 5 && x.text.length <= 22);
      if (s) return { type: 'speak', kind: 'speak', title: 'Đọc to câu này', text: s.text, src: s.src, kana: s.kana, vi: s.vi, sw: w.id };
    }
    const w = words.find(x => x.kana.length >= 3);
    return w ? { type: 'speak', kind: 'speak', title: 'Đọc to từ này', text: w.jp, src: w.furi, kana: w.kana, audio: w.kana, vi: w.vi, sw: w.id } : null;
  }

  function lessonQuiz(words, seed) {
    const rnd = U.rng(seed || Math.random() * 1e9);
    const out = [];
    for (const w of U.shuffle(words, rnd)) {
      const f = (rnd() < 0.55 ? meaning : listen)(w, rnd) || meaning(w, rnd);
      if (f) out.push(f);
    }
    const second = [reading, fromVi, listen, meaning, reading];
    for (const w of U.sample(words, Math.ceil(words.length * 0.6), rnd)) {
      for (const fn of U.shuffle(second, rnd)) { const q = fn(w, rnd); if (q && !out.some(o => o.word === w.id && o.kind === q.kind)) { out.push(q); break; } }
    }
    const kw = U.shuffle(words.filter(w => U.hasKanji(w.jp)), rnd).slice(0, 2);
    kw.forEach(w => out.push(typeReading(w)));
    let sentQ = 0;
    const used = new Set();
    for (const w of U.shuffle(words, rnd)) {
      if (sentQ >= 3) break;
      const ss = D.examplesFor(w, 4).filter(s => s.lv >= w.lv - 0 && !used.has(s.i));
      if (!ss.length) continue;
      const s = U.pick(ss, rnd);
      let q = sentQ % 2 === 0 ? fill(s, w, rnd) : order(s, rnd, { word: w.id, title: 'Xếp thành câu tiếng Nhật' });
      if (!q) q = order(s, rnd, { word: w.id, title: 'Xếp thành câu tiếng Nhật' }) || fill(s, w, rnd);
      if (q) { out.push(q); sentQ++; used.add(s.i); }
    }
    const mixed = U.shuffle(out, rnd);
    const m = match(words, rnd);
    if (m) mixed.splice(Math.min(mixed.length, 4 + Math.floor(rnd() * 4)), 0, m);
    const sp = typeof Pron !== 'undefined' && Pron.enabled() ? speakItem(words, rnd) : null;
    if (sp) mixed.splice(Math.max(3, mixed.length - 3 - Math.floor(rnd() * 3)), 0, sp);
    return mixed;
  }
  function kanaQuiz(items, kwords, seed, prevItems = []) {
    const rnd = U.rng(seed || Math.random() * 1e9);
    const out = [];
    const real = items.filter(k => !/^\(/.test(k.ro));
    for (const k of U.shuffle(real, rnd)) { const q = (rnd() < 0.6 ? kanaRo : kanaListen)(k, rnd); if (q) out.push(q); }
    for (const k of U.sample(real, Math.ceil(real.length * 0.7), rnd)) { const q = roKana(k, rnd); if (q) out.push(q); }
    const old = U.sample(prevItems.filter(k => !/^\(/.test(k.ro)), Math.min(4, prevItems.length), rnd);
    for (const k of old) { const q = kanaRo(k, rnd); if (q) out.push(q); }
    const ws = U.shuffle(kwords, rnd);
    ws.slice(0, 4).forEach(wd => { const q = kanaWord(wd, kwords.concat(D.kanaGroups.flatMap(g => g.words)), rnd); if (q) out.push(q); });
    ws.slice(0, 2).forEach(wd => out.push(kanaType(wd)));
    return U.shuffle(out, rnd);
  }
  function kanjiQuiz(ks, seed) {
    const rnd = U.rng(seed || Math.random() * 1e9);
    const out = [];
    for (const k of U.shuffle(ks, rnd)) { const q = kanjiMeaning(k, rnd); if (q) out.push(q); }
    for (const k of U.shuffle(ks, rnd)) { const q = (rnd() < 0.5 ? kanjiFromVi(k, rnd) : kanjiWord(k, rnd)) || kanjiFromVi(k, rnd); if (q) out.push(q); }
    for (const k of U.sample(ks, Math.ceil(ks.length / 2), rnd)) { const q = kanjiWord(k, rnd); if (q && !out.some(o => o.word === q.word)) out.push(q); }
    return U.shuffle(out, rnd);
  }
  function grammarQuiz(g, seed) {
    const rnd = U.rng(seed || Math.random() * 1e9);
    const out = (g.ex || []).map(ex => grammarEx(g, ex, rnd));
    for (const [src] of U.shuffle(g.examples || [], rnd).slice(0, 2)) {
      const s = D.sentBySrc[U.plain(src)];
      const q = s && order(s, rnd, { gid: g.id, title: 'Xếp thành câu tiếng Nhật' });
      if (q) out.push(q);
    }
    return U.shuffle(out, rnd);
  }
  function mixedQuiz(words, grammars, n, seed, extra = {}) {
    const rnd = U.rng(seed || Math.random() * 1e9);
    const out = [];
    const gq = [];
    for (const g of grammars) for (const ex of g.ex || []) gq.push([g, ex]);
    const nG = Math.min(gq.length, Math.round(n * 0.3));
    for (const [g, ex] of U.sample(gq, nG, rnd)) out.push(grammarEx(g, ex, rnd));
    const ks = extra.kanji || [];
    for (const k of U.sample(ks, Math.min(ks.length, Math.round(n * 0.2)), rnd)) { const q = (rnd() < 0.5 ? kanjiMeaning : kanjiWord)(k, rnd) || kanjiMeaning(k, rnd); if (q) out.push(q); }
    const kn = extra.kana || [];
    if (kn.length) {
      for (const k of U.sample(kn, Math.min(kn.length, Math.round(n * 0.6)), rnd)) { const q = [kanaRo, roKana, kanaListen][Math.floor(rnd() * 3)](k, rnd); if (q) out.push(q); }
      const kw = extra.kanaWords || [];
      for (const wd of U.sample(kw, Math.min(kw.length, Math.round(n * 0.3)), rnd)) { const q = rnd() < 0.7 ? kanaWord(wd, kw, rnd) : kanaType(wd); if (q) out.push(q); }
    }
    const fns = [meaning, listen, reading, fromVi, meaning, listen];
    const ws = U.sample(words, Math.min(words.length, n), rnd);
    let i = 0, sent = 0;
    while (out.length < n && i < ws.length * 3 && ws.length) {
      const w = ws[i % ws.length]; i++;
      let q = null;
      if (sent < Math.round(n * 0.15) && rnd() < 0.35) {
        const ss = D.examplesFor(w, 3);
        if (ss.length) { const s = U.pick(ss, rnd); q = rnd() < 0.5 ? fill(s, w, rnd) : order(s, rnd, { word: w.id }); if (q) sent++; }
      }
      if (!q) q = fns[Math.floor(rnd() * fns.length)](w, rnd);
      if (q && !out.some(o => o.word === q.word && o.kind === q.kind)) out.push(q);
    }
    return U.shuffle(out, rnd).slice(0, n);
  }

  return { mkOpts, pool, readingVariants, meaning, listen, reading, fromVi, typeReading, fill, splitSrc, order, orderable, match, kanaRo, roKana, kanaListen, kanaWord, kanaType, kanjiMeaning, kanjiFromVi, kanjiWord, kanjiLabel, grammarEx, speakItem, lessonQuiz, kanaQuiz, kanjiQuiz, grammarQuiz, mixedQuiz };
})();
