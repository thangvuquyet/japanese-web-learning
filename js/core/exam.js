const Exam = (() => {
  const COUNT = 10;
  const T = {
    kread: 'Cách đọc của từ gạch chân', ortho: 'Cách viết bằng kanji của từ gạch chân', ctx: 'Chọn từ điền vào chỗ trống', para: 'Chọn cách nói gần nghĩa nhất với phần gạch chân', usage: 'Câu nào dùng từ này đúng nhất',
    gform: 'Chọn cách nói điền vào chỗ trống', star: 'Chọn phần đặt vào ô ★', gtext: 'Đọc đoạn văn, chọn từ điền vào chỗ trống',
    rshort: 'Đọc đoạn văn ngắn', rmid: 'Đọc đoạn văn trung bình', rlong: 'Đọc đoạn văn dài', rinfo: 'Tìm thông tin',
    task: 'Nghe và chọn việc cần làm', point: 'Nghe và chọn ý chính được hỏi', gist: 'Nghe và chọn nội dung chính', utter: 'Chọn câu nói phù hợp với tình huống', quick: 'Nghe câu nói, chọn câu đáp phù hợp'
  };
  const CONF = {
    5: { name: 'N5', pass: 80, mins: [38, 19], score: [['LR', 'Kiến thức ngôn ngữ · Đọc hiểu', 120, ['V', 'G', 'R']], ['L', 'Nghe hiểu', 60, ['L']]], time: [20, 40, 30],
      parts: { V: [['kread', 7], ['ortho', 5], ['ctx', 6], ['para', 3]], G: [['gform', 9], ['star', 4], ['gtext', 4]], R: [['rshort', 2], ['rmid', 2], ['rinfo', 1]], L: [['task', 7], ['point', 6], ['utter', 5], ['quick', 6]] } },
    4: { name: 'N4', pass: 90, mins: [38, 19], score: [['LR', 'Kiến thức ngôn ngữ · Đọc hiểu', 120, ['V', 'G', 'R']], ['L', 'Nghe hiểu', 60, ['L']]], time: [25, 55, 35],
      parts: { V: [['kread', 7], ['ortho', 5], ['ctx', 8], ['para', 4], ['usage', 4]], G: [['gform', 13], ['star', 4], ['gtext', 4]], R: [['rshort', 3], ['rmid', 3], ['rinfo', 2]], L: [['task', 8], ['point', 7], ['utter', 5], ['quick', 8]] } },
    3: { name: 'N3', pass: 95, mins: [19, 19, 19], score: [['V', 'Kiến thức ngôn ngữ', 60, ['V', 'G']], ['R', 'Đọc hiểu', 60, ['R']], ['L', 'Nghe hiểu', 60, ['L']]], time: [30, 70, 40],
      parts: { V: [['kread', 8], ['ortho', 6], ['ctx', 11], ['para', 5], ['usage', 5]], G: [['gform', 13], ['star', 5], ['gtext', 5]], R: [['rshort', 4], ['rmid', 6], ['rlong', 4], ['rinfo', 2]], L: [['task', 6], ['point', 6], ['gist', 3], ['utter', 4], ['quick', 9]] } }
  };
  const SEC = [['V', 'Từ vựng & chữ', '文字・語彙'], ['G', 'Ngữ pháp', '文法'], ['R', 'Đọc hiểu', '読解'], ['L', 'Nghe hiểu', '聴解']];

  function wordsFor(lv) { return D.words.filter(w => w.lv >= lv && w.lv <= lv + 1); }
  function targetWords(lv) { return D.words.filter(w => w.lv === lv || (lv === 3 && w.lv === 4) || (lv === 5 && w.lv === 5)); }
  function kreadQ(w, rnd, ortho) {
    const s = U.shuffle(D.sentencesWith(w).filter(x => x.text.split(w.jp).length === 2), rnd)[0];
    let pre = '', post = '';
    if (s) { const sp = Q.splitSrc(s.src, w.jp); if (sp[0] != null) { pre = sp[0]; post = sp[1]; } }
    if (ortho) {
      const vars = orthoVariants(w, rnd);
      if (vars.length < 2) return null;
      const { opts, ans } = Q.mkOpts({ t: w.jp, jp: true }, vars.map(v => ({ t: v, jp: true })), rnd);
      return { type: 'uline', pre, target: w.kana, post, tfuri: 'off', furi: 'off', opts, ans, vi: s ? s.vi : w.vi, explain: `${w.kana} viết là ${w.jp} (${w.hv.toUpperCase()}): ${w.vi}` };
    }
    const vars = Q.readingVariants(w.kana, 3, rnd);
    if (vars.length < 2) return null;
    const { opts, ans } = Q.mkOpts({ t: w.kana, jp: true }, vars.map(v => ({ t: v, jp: true })), rnd);
    return { type: 'uline', pre, target: w.jp, post, tfuri: 'off', opts, ans, vi: s ? s.vi : w.vi, explain: `${w.jp} đọc là ${w.kana}: ${w.vi}` };
  }
  const ON = {};
  for (const k of D.kanji) for (const o of k.on) (ON[U.toHira(o)] = ON[U.toHira(o)] || []).push(k.ch);
  function orthoVariants(w, rnd) {
    const out = new Set();
    const chars = [...w.jp];
    chars.forEach((c, i) => {
      const k = D.kanjiByCh[c];
      if (!k) return;
      const same = U.uniq(k.on.flatMap(o => ON[U.toHira(o)] || [])).filter(x => x !== c);
      const near = same.length ? same : D.kanji.filter(x => x.lv === k.lv && x.ch !== c).map(x => x.ch);
      for (const alt of U.sample(near, 3, rnd)) { const v = chars.slice(); v[i] = alt; out.add(v.join('')); }
    });
    out.delete(w.jp);
    return U.sample([...out], 3, rnd);
  }
  function starQ(s, rnd) {
    const c = s.chunks.map(x => x.replace(/[。！？]$/, ''));
    if (c.length < 5) return null;
    const start = Math.max(0, Math.min(c.length - 5, Math.floor(rnd() * (c.length - 4))));
    const win = c.slice(start, start + 4);
    if (new Set(win.map(U.plain)).size < 4) return null;
    const starAt = 2;
    const pre = c.slice(0, start).join('');
    const post = c.slice(start + 4).join('') + (s.text.match(/[。！？]$/) || ['。'])[0];
    const { opts, ans } = Q.mkOpts({ t: win[starAt], jp: true }, win.filter((_, i) => i !== starAt).map(t => ({ t, jp: true })), rnd);
    return { type: 'star', pre, post, slots: [false, false, true, false], opts, ans, vi: s.vi, explain: 'Câu đúng: ' + U.plain(s.src) };
  }
  function readQ(it, qq, rnd, group) {
    const { opts, ans } = Q.mkOpts({ t: qq[1][0], jp: true }, qq[1].slice(1).map(t => ({ t, jp: true })), rnd);
    return { type: 'read', title: T[it.k ? 'r' + it.k : 'rshort'] || 'Đọc rồi trả lời', passage: it.t, q: qq[0], opts, ans, vi: it.vi, explain: qq[2] || '', group };
  }
  function listenQ(it, rnd) {
    const { opts, ans } = Q.mkOpts({ t: it.o[0], jp: true }, it.o.slice(1).map(t => ({ t, jp: true })), rnd);
    const lines = it.k === 'utter' ? opts.map((o, i) => ({ who: null, text: 'ABCD'[i] + '、' + U.plain(o.t) })) : Speech.parseDialog(it.d);
    return { type: it.k === 'quick' ? 'quick' : 'listen', title: T[it.k], scene: it.s || '', lines, q: it.q || '', opts, ans, vi: it.vi, explain: it.x || '', sayQ: it.k !== 'quick' && it.k !== 'utter' };
  }

  function take(bank, n, rnd, used, key) {
    used[key] = used[key] || new Set();
    const out = [];
    for (const i of U.shuffle([...bank.keys()], rnd)) {
      if (out.length >= n) break;
      if (used[key].has(i)) continue;
      used[key].add(i); out.push(bank[i]);
    }
    return out;
  }
  function build(level, no, attempt = 0, mini = false) {
    const conf = CONF[level];
    const rnd = U.rng(`jlpt-${level}-${no}-${attempt}-${mini ? 'm' : 'f'}`);
    const used = {};
    const tw = U.shuffle(targetWords(level).filter(w => U.hasKanji(w.jp)), rnd);
    const allw = wordsFor(level);
    let wi = 0;
    const nextWord = pred => { for (let g = 0; g < tw.length; g++) { const w = tw[(wi++) % tw.length]; if (!pred || pred(w)) return w; } return null; };
    const gq = D.grammar.filter(g => g.lv >= level && g.lv <= level + 1).flatMap(g => (g.ex || []).map(ex => [g, ex]));
    const gsent = D.sentences.filter(s => s.lv >= level && s.lv <= level + 1 && s.chunks.length >= 5);
    const reads = (JA.read && JA.read[level]) || [];
    const listens = (JA.listen && JA.listen[level]) || [];
    const sections = [];
    let num = 1;
    for (const [key, name, jp] of SEC) {
      const sec = { key, name, jp, parts: [], items: [] };
      for (let [kind, n] of conf.parts[key]) {
        if (mini) n = Math.max(1, Math.round(n / 2));
        let qs = [];
        if (kind === 'kread' || kind === 'ortho') {
          for (let i = 0; i < n * 3 && qs.length < n; i++) { const w = nextWord(); const q = w && kreadQ(w, rnd, kind === 'ortho'); if (q) qs.push(q); }
        } else if (kind === 'ctx' || kind === 'para' || kind === 'usage') {
          const bank = kind === 'para' ? ((JA.para && JA.para[level]) || []) : kind === 'usage' ? ((JA.usage && JA.usage[level]) || []) : [];
          for (const it of take(bank, n, rnd, used, kind)) {
            if (kind === 'para') { const { opts, ans } = Q.mkOpts({ t: it[2][0], jp: true }, it[2].slice(1).map(t => ({ t, jp: true })), rnd); qs.push({ type: 'uline', title: T.para, pre: it[0].split('__')[0], target: it[1], tfuri: 'on', post: it[0].split('__')[1] || '', opts, ans, vi: it[3], kind }); }
            else { const { opts, ans } = Q.mkOpts({ t: it[1][0], jp: true }, it[1].slice(1).map(t => ({ t, jp: true })), rnd); qs.push({ type: 'mc', main: it[0], jp: true, title: T.usage, opts, ans, vi: it[2], small: true }); }
          }
          const pool = U.shuffle(allw.filter(w => w.lv === level || w.lv === level + 1), rnd);
          for (const w of pool) {
            if (qs.length >= n) break;
            const s = U.shuffle(D.sentencesWith(w), rnd)[0];
            const q = s && Q.fill(s, w, rnd);
            if (q && !qs.some(x => x.word === q.word)) qs.push(Object.assign(q, { title: T.ctx }));
          }
        } else if (kind === 'gform' || kind === 'gtext') {
          for (const [g, ex] of take(gq, n, rnd, used, 'g')) qs.push(Object.assign(Q.grammarEx(g, ex, rnd), { title: T.gform, gid: g.id }));
        } else if (kind === 'star') {
          for (const s of take(gsent, n * 2, rnd, used, 'star')) { if (qs.length >= n) break; const q = starQ(s, rnd); if (q) qs.push(q); }
        } else if (kind[0] === 'r' && kind.length > 2) {
          const want = kind.slice(1);
          const bank = reads.filter(r => r.k === want);
          let left = n;
          for (const it of take(bank.length ? bank : reads, n, rnd, used, 'read' + want)) {
            for (const qq of it.qs) { if (left <= 0) break; qs.push(readQ(it, qq, rnd, it.t.slice(0, 12))); left--; }
            if (left <= 0) break;
          }
        } else {
          const bank = listens.filter(x => x.k === kind);
          qs = take(bank, n, rnd, used, 'l' + kind).map(it => listenQ(it, rnd));
        }
        if (!qs.length) continue;
        sec.parts.push({ kind, label: T[kind], from: num, to: num + qs.length - 1 });
        for (const q of qs) { q.num = num++; q.sec = key; q.part = T[kind]; q.kind = kind; sec.items.push(q); }
      }
      if (sec.items.length) sections.push(sec);
    }
    const items = sections.flatMap(s => s.items);
    const time = Math.round((conf.time[0] + conf.time[1] + conf.time[2]) * (mini ? 0.5 : 1)) * 60;
    return { level, no, attempt, mini, sections, items, time, conf };
  }
  function isRight(q, a) { return a != null && a === q.ans; }
  function score(exam, answers) {
    const conf = CONF[exam.level];
    const per = {};
    const bySec = {};
    exam.items.forEach((q, i) => {
      const ok = isRight(q, answers[i]);
      per[i] = ok;
      const b = bySec[q.sec] = bySec[q.sec] || [0, 0];
      b[1]++; if (ok) b[0]++;
    });
    const parts = conf.score.map(([key, label, max, secs]) => {
      const [ok, n] = secs.reduce((acc, s) => { const b = bySec[s] || [0, 0]; return [acc[0] + b[0], acc[1] + b[1]]; }, [0, 0]);
      return { key, label, max, ok, n, pts: n ? Math.round(ok / n * max) : 0 };
    });
    const total = parts.reduce((a, x) => a + x.pts, 0);
    const minOk = parts.every((x, i) => x.pts >= conf.mins[i]);
    const right = Object.values(per).filter(Boolean).length;
    return { parts, total, pass: total >= conf.pass && minOk, minOk, per, right, count: exam.items.length, bySec };
  }
  function drill(kind, n = 8) {
    const rnd = U.rng(Math.random() * 1e9);
    const lv = +kind.slice(-1) || 5;
    if (kind.startsWith('listen')) return U.sample(((JA.listen && JA.listen[lv]) || []), n, rnd).map(it => listenQ(it, rnd));
    if (kind.startsWith('read')) {
      const out = [];
      for (const it of U.shuffle(((JA.read && JA.read[lv]) || []), rnd)) { for (const qq of it.qs) out.push(readQ(it, qq, rnd)); if (out.length >= n) break; }
      return out.slice(0, n);
    }
    if (kind.startsWith('kanji')) return U.sample(targetWords(lv).filter(w => U.hasKanji(w.jp)), n * 2, rnd).map(w => kreadQ(w, rnd, rnd() < 0.4)).filter(Boolean).slice(0, n);
    if (kind.startsWith('star')) return U.sample(D.sentences.filter(s => s.lv === lv && s.chunks.length >= 5), n * 2, rnd).map(s => starQ(s, rnd)).filter(Boolean).slice(0, n).map(q => Object.assign(q, { title: T.star }));
    const gq = D.grammar.filter(g => g.lv === lv).flatMap(g => (g.ex || []).map(ex => [g, ex]));
    return U.sample(gq, n, rnd).map(([g, ex]) => Q.grammarEx(g, ex, rnd));
  }
  return { COUNT, CONF, SEC, T, build, score, isRight, drill, kreadQ, starQ, orthoVariants };
})();
