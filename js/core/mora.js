const Mora = (() => {
  const P = /[、。，．！？!?「」『』（）()［］\[\]・…\s,.〜～:：;；"'“”‘’\-—–]/g;
  const SMALL = 'ぁぃぅぇぉゃゅょゎァィゥェォャュョヮ';
  const VOW = { あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o' };
  const DAK = {
    が: 'か', ぎ: 'き', ぐ: 'く', げ: 'け', ご: 'こ', ざ: 'さ', じ: 'し', ず: 'す', ぜ: 'せ', ぞ: 'そ', だ: 'た', ぢ: 'ち', づ: 'つ', で: 'て', ど: 'と',
    ば: 'は', び: 'ひ', ぶ: 'ふ', べ: 'へ', ぼ: 'ほ', ぱ: 'は', ぴ: 'ひ', ぷ: 'ふ', ぺ: 'へ', ぽ: 'ほ', ゔ: 'う'
  };
  const SAME = { 'づ|ず': 1, 'ぢ|じ': 1, 'を|お': 1, 'ぢゃ|じゃ': 1, 'ぢゅ|じゅ': 1, 'ぢょ|じょ': 1 };
  const PAIRS = {
    'つ|す': 'tsu', 'つ|ちゅ': 'tsu', 'つ|ち': 'tsu', 'つ|ず': 'tsu', 'つ|ぬ': 'tsu',
    'ざ|じゃ': 'zj', 'ず|じゅ': 'zj', 'ぞ|じょ': 'zj', 'ぜ|じぇ': 'zj', 'じ|ず': 'zj',
    'し|す': 'shi', 'し|ち': 'shi', 'しゃ|さ': 'shi', 'しょ|そ': 'shi', 'しゅ|す': 'shi',
    'ふ|ほ': 'fu', 'ふ|ふぁ': 'fu', 'ひ|し': 'fu',
    'ら|な': 'r', 'り|に': 'r', 'る|ぬ': 'r', 'れ|ね': 'r', 'ろ|の': 'r'
  };
  const LATIN = { A: 'えー', B: 'びー', C: 'しー', D: 'でぃー', E: 'いー', F: 'えふ', G: 'じー', H: 'えいち', I: 'あい', J: 'じぇー', K: 'けー', L: 'える', M: 'えむ', N: 'えぬ', O: 'おー', P: 'ぴー', Q: 'きゅー', R: 'あーる', S: 'えす', T: 'てぃー', U: 'ゆー', V: 'ぶい', W: 'だぶりゅー', X: 'えっくす', Y: 'わい', Z: 'ぜっと' };
  const BIG = { ゃ: 'や', ゅ: 'ゆ', ょ: 'よ' };
  const EXTRA = `御飯:ごはん 御:ご:お 下さい:ください 頂きます:いただきます 頂く:いただく 致します:いたします 御座います:ございます 有難う:ありがとう 有り難う:ありがとう
    宜しく:よろしく 御願い:おねがい お早う:おはよう 出来る:できる 出来ます:できます 出来ません:できません 出来ない:できない 出来た:できた
    事:こと 物:もの 所:ところ 時:とき:じ 為:ため 様:さま:よう 迄:まで 位:くらい:ぐらい 程:ほど 又:また 未だ:まだ 色々:いろいろ 沢山:たくさん
    一寸:ちょっと 何:なに:なん 何処:どこ 此処:ここ 其処:そこ 是非:ぜひ 有る:ある 居る:いる 無い:ない 良い:いい:よい 良く:よく 頂戴:ちょうだい
    一人:ひとり 二人:ふたり 一日:いちにち:ついたち 二日:ふつか 三日:みっか 四日:よっか 五日:いつか 六日:むいか 七日:なのか 八日:ようか 九日:ここのか
    十日:とおか 二十日:はつか 二十歳:はたち ヶ月:かげつ ヶ所:かしょ ヶ国:かこく 何時:なんじ 何人:なんにん 何回:なんかい 何日:なんにち 何歳:なんさい
    四時:よじ 七時:しちじ 九時:くじ 四人:よにん 七人:しちにん:ななにん 一分:いっぷん 三分:さんぷん 四分:よんぷん 六分:ろっぷん 八分:はっぷん
    十分:じゅっぷん:じっぷん:じゅうぶん 一回:いっかい 六回:ろっかい 八回:はっかい 十回:じゅっかい 一本:いっぽん 三本:さんぼん 六本:ろっぽん
    八本:はっぽん 十本:じゅっぽん 一杯:いっぱい 三杯:さんばい 六杯:ろっぱい 八杯:はっぱい 一匹:いっぴき 三匹:さんびき 六匹:ろっぴき
    八匹:はっぴき 十匹:じゅっぴき 一階:いっかい 三階:さんがい 一歳:いっさい 八歳:はっさい 十歳:じゅっさい 一個:いっこ 六個:ろっこ 八個:はっこ
    十個:じゅっこ 一冊:いっさつ 八冊:はっさつ 十冊:じゅっさつ 一枚:いちまい 一つ:ひとつ 二つ:ふたつ 三つ:みっつ 四つ:よっつ 五つ:いつつ
    六つ:むっつ 七つ:ななつ 八つ:やっつ 九つ:ここのつ 十:じゅう:とお 半:はん 円:えん 月:つき:がつ:げつ 年:ねん:とし 週:しゅう 曜日:ようび`;
  const DIG = '〇一二三四五六七八九';
  const DK = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
  const hira = s => U.toHira(String(s || ''));

  function kanjiNum(n) {
    n = +n;
    if (!n) return '〇';
    if (n >= 100000000) return String(n).split('').map(d => DIG[d]).join('');
    let out = '';
    const unit = [[10000, '万'], [1000, '千'], [100, '百'], [10, '十']];
    for (const [v, u] of unit) {
      const q = Math.floor(n / v);
      if (q) { out += (q === 1 && v !== 10000 ? '' : kanjiNum(q)) + u; n %= v; }
    }
    if (n) out += DIG[n];
    return out;
  }
  const normNum = s => String(s || '')
    .replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .replace(/(\d)[,，](?=\d{3})/g, '$1')
    .replace(/\d+/g, kanjiNum);
  function kanjiVal(s) {
    if (/^[〇一二三四五六七八九]{2,}$/.test(s)) return +[...s].map(c => DIG.indexOf(c)).join('');
    let total = 0, sec = 0, cur = 0;
    for (const c of s) {
      const d = DIG.indexOf(c);
      if (d >= 0) cur = d;
      else if (c === '十') { sec += (cur || 1) * 10; cur = 0; }
      else if (c === '百') { sec += (cur || 1) * 100; cur = 0; }
      else if (c === '千') { sec += (cur || 1) * 1000; cur = 0; }
      else if (c === '万') { total += ((sec + cur) || 1) * 10000; sec = 0; cur = 0; }
    }
    return total + sec + cur;
  }
  function under(n) {
    let s = '';
    const th = Math.floor(n / 1000), hu = Math.floor(n % 1000 / 100), te = Math.floor(n % 100 / 10), on = n % 10;
    if (th) s += th === 1 ? 'せん' : th === 3 ? 'さんぜん' : th === 8 ? 'はっせん' : DK[th] + 'せん';
    if (hu) s += hu === 1 ? 'ひゃく' : hu === 3 ? 'さんびゃく' : hu === 6 ? 'ろっぴゃく' : hu === 8 ? 'はっぴゃく' : DK[hu] + 'ひゃく';
    if (te) s += te === 1 ? 'じゅう' : DK[te] + 'じゅう';
    if (on) s += DK[on];
    return s;
  }
  function numKana(n) {
    if (!n) return ['ぜろ', 'れい'];
    const man = Math.floor(n / 10000);
    const main = (man ? under(man) + 'まん' : '') + under(n % 10000);
    const alt = { 4: ['し', 'よ'], 7: ['しち'], 9: ['く'] }[n];
    return alt ? [main, ...alt] : [main];
  }

  function split(s) {
    const out = [];
    for (const c of String(s || '')) {
      const last = out[out.length - 1];
      if (SMALL.includes(c) && last && !/[っッんンー]$/.test(last) && last.length < 2) out[out.length - 1] += c;
      else out.push(c);
    }
    return out;
  }
  function vowel(m) {
    const h = hira(m);
    if (h === 'ん' || h === 'っ' || h === 'ー') return '';
    const r = U.romaji(h);
    return /[aiueo]$/.test(r) ? r.slice(-1) : '';
  }
  const cons = m => U.romaji(hira(m)).replace(/[aiueo]$/, '');
  function keys(ms) {
    let pv = '';
    return ms.map(m => {
      const h = hira(m);
      let k = h, v = vowel(h);
      if (pv && (h === 'ー' || VOW[h] === pv || (h === 'う' && pv === 'o') || (h === 'い' && pv === 'e'))) { k = '~' + pv; v = pv; }
      pv = v;
      return k;
    });
  }
  const base = k => [...k].map(c => DAK[c] || c).join('');
  function rel(a, b) {
    if (a === b || SAME[a + '|' + b] || SAME[b + '|' + a]) return ['ok', 1];
    const ea = a[0] === '~', eb = b[0] === '~';
    if (ea || eb) return ea && eb ? ['ok', 1] : ['long', 0];
    if (a === 'っ' || b === 'っ') return ['sokuon', 0];
    if (a === 'ん' || b === 'ん') return /^[むぬの]$/.test(a === 'ん' ? b : a) ? ['n', .3] : ['miss', 0];
    if (base(a) === base(b)) return ['voice', .5];
    const pr = PAIRS[a + '|' + b] || PAIRS[b + '|' + a];
    if (pr) return [pr, .5];
    const va = vowel(a), vb = vowel(b);
    const ya = /[ゃゅょ]/.test(a), yb = /[ゃゅょ]/.test(b);
    if (ya !== yb && va === vb && cons(a)[0] === cons(b)[0]) return ['yoon', .5];
    if (va && va === vb && cons(a) && cons(b)) return ['cons', .3];
    if (cons(a) && cons(a) === cons(b)) return ['vowel', .3];
    return ['miss', 0];
  }

  function align(A, B) {
    const m = A.length, n = B.length, DEL = 1, INS = .8;
    const memo = new Map();
    const R = (i, j) => { const k = i * 4096 + j; if (!memo.has(k)) memo.set(k, rel(A[i], B[j])); return memo.get(k); };
    const cost = r => r[1] >= 1 ? 0 : r[1] > 0 ? 1 - r[1] : 1.2;
    const yo = k => k && k.length === 2 && BIG[k[1]] ? k[0] + BIG[k[1]] : '';
    const dp = Array.from({ length: m + 1 }, () => new Float64Array(n + 1));
    const bk = Array.from({ length: m + 1 }, () => new Uint8Array(n + 1));
    for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) {
      if (!i && !j) continue;
      let best = Infinity, op = 0;
      if (i) { const v = dp[i - 1][j] + DEL; if (v < best) { best = v; op = 1; } }
      if (i && j) { const v = dp[i - 1][j - 1] + cost(R(i - 1, j - 1)); if (v < best - 1e-9) { best = v; op = 2; } }
      if (j) { const v = dp[i][j - 1] + INS; if (v < best - 1e-9) { best = v; op = 3; } }
      if (i && j > 1 && yo(A[i - 1]) && yo(A[i - 1]) === B[j - 2] + B[j - 1]) { const v = dp[i - 1][j - 2] + .5; if (v < best - 1e-9) { best = v; op = 4; } }
      if (i > 1 && j && yo(B[j - 1]) && yo(B[j - 1]) === A[i - 2] + A[i - 1]) { const v = dp[i - 2][j - 1] + 1; if (v < best - 1e-9) { best = v; op = 5; } }
      dp[i][j] = best; bk[i][j] = op;
    }
    const ops = [];
    let i = m, j = n;
    while (i || j) {
      const op = bk[i][j];
      if (op === 1) { ops.push({ op: 'del', i: i - 1 }); i--; }
      else if (op === 2) { ops.push({ op: 'sub', i: i - 1, j: j - 1, r: R(i - 1, j - 1) }); i--; j--; }
      else if (op === 4) { ops.push({ op: 'm12', i: i - 1, j: j - 2 }); i--; j -= 2; }
      else if (op === 5) { ops.push({ op: 'm21', i: i - 2, j: j - 1 }); i -= 2; j--; }
      else { ops.push({ op: 'ins', i, j: j - 1 }); j--; }
    }
    return ops.reverse();
  }

  function addLex(map, t, r) {
    t = normNum(String(t || '')).replace(P, '');
    r = hira(r).replace(P, '');
    if (!t || !r || !/[㐀-鿿々〆ヶ]/.test(t) || !/^[ぁ-ゖー]+$/.test(r)) return;
    const a = map.get(t);
    if (!a) map.set(t, [r]);
    else if (!a.includes(r)) a.push(r);
  }
  let LEX = null;
  function lexicon() {
    if (LEX) return LEX;
    LEX = new Map();
    for (const item of EXTRA.split(/\s+/).filter(Boolean)) {
      const [t, ...rs] = item.split(':');
      rs.forEach(r => addLex(LEX, t, r));
    }
    if (typeof D !== 'undefined') {
      for (const w of D.words) addLex(LEX, w.jp, w.kana);
      for (const s of D.sentences) {
        const g = s.segs;
        for (let a = 0; a < g.length; a++) {
          if (g[a].r) addLex(LEX, g[a].t, g[a].r);
          for (let b = a + 1; b < Math.min(g.length, a + 3); b++) {
            const sl = g.slice(a, b + 1);
            if (sl.some(x => x.r)) addLex(LEX, sl.map(x => x.t).join(''), sl.map(x => x.r != null ? x.r : x.t).join(''));
          }
        }
      }
      for (const k of D.kanji) {
        for (const o of k.on) addLex(LEX, k.ch, o.replace(/[.\-]/g, ''));
        for (const kun of k.kun) {
          const [st, ok] = kun.replace(/-/g, '').split('.');
          addLex(LEX, k.ch, st);
          if (ok) addLex(LEX, k.ch + ok, st + ok);
        }
      }
    }
    return LEX;
  }
  const isK = c => !!c && (U.isKanji(c) || c === '〇');
  const NUMRUN = /^[〇一二三四五六七八九十百千万]+$/;

  function cands(span, T, L) {
    const out = [];
    const push = a => (a || []).forEach(r => { if (!out.includes(r)) out.push(r); });
    if (T) push(T.lex.get(span));
    push(L.get(span));
    if (NUMRUN.test(span)) push(numKana(kanjiVal(span)));
    return out;
  }
  function read(text, T) {
    const s = normNum(text).replace(P, '');
    const tk = T ? T.kana : '';
    const L = lexicon();
    let out = '', i = 0, pos = 0;
    const near = r => {
      if (!tk) return -1;
      const k = tk.indexOf(r, Math.max(0, pos - 4));
      return k >= 0 && k <= pos + 10 ? k : -1;
    };
    while (i < s.length) {
      const c = s[i];
      const lexical = isK(c) || ('おご'.includes(c) && isK(s[i + 1]));
      if (lexical) {
        let hit = null, fall = null;
        for (let len = Math.min(10, s.length - i); len >= 1; len--) {
          const span = s.slice(i, i + len);
          if (!isK(span[0]) && !isK(span[1])) continue;
          const cs = cands(span, T, L);
          if (!cs.length) continue;
          if (!fall) fall = { r: cs[0], len };
          let bk = -1, br = null;
          for (const r of cs) {
            const k = near(r);
            if (k >= 0 && (bk < 0 || Math.abs(k - pos) < Math.abs(bk - pos))) { bk = k; br = r; }
          }
          if (br) { hit = { r: br, len, k: bk }; break; }
        }
        if (hit) { out += hit.r; pos = hit.k + hit.r.length; i += hit.len; continue; }
        if (fall && isK(c)) { out += fall.r; pos += fall.r.length; i += fall.len; continue; }
        if (isK(c)) { out += c === 'ヶ' ? 'か' : c; pos++; i++; continue; }
      }
      if (U.isKana(c)) {
        const k = c === 'ヶ' ? 'か' : hira(c);
        out += k;
        if (tk[pos] === k) pos++;
        else {
          const k2 = tk ? tk.indexOf(k, Math.max(0, pos - 2)) : -1;
          pos = k2 >= 0 && k2 <= pos + 3 ? k2 + 1 : pos + 1;
        }
      } else if (/[a-zA-Z]/.test(c)) {
        const r = LATIN[c.toUpperCase()];
        out += r; pos += r.length;
      } else out += c;
      i++;
    }
    return out;
  }

  function target(src) {
    const segs = U.parse(normNum(String(src || ''))).filter(x => !x.sp);
    const units = [], ms = [], lex = new Map();
    const pushUnit = (t, r, list) => {
      if (!list.length) return;
      units.push({ t, r, a: ms.length, b: ms.length + list.length });
      list.forEach(x => ms.push(x));
    };
    segs.forEach(g => {
      if (g.r != null) {
        addLex(lex, g.t, g.r);
        pushUnit(g.t, g.r, split(hira(g.r).replace(P, '')));
        return;
      }
      const t = g.t.replace(P, '');
      for (const run of t.match(/[㐀-鿿々〆ヶ〇]+|[a-zA-Z]+|[^㐀-鿿々〆ヶ〇a-zA-Z]+/g) || []) {
        if (isK(run[0]) || /[a-zA-Z]/.test(run[0])) {
          const r = read(run, null);
          pushUnit(run, r, split(r));
        } else split(run).forEach(m => pushUnit(m, null, [m]));
      }
    });
    for (let a = 0; a < segs.length; a++) for (let b = a + 1; b < Math.min(segs.length, a + 4); b++) {
      const sl = segs.slice(a, b + 1);
      if (sl.some(x => x.r)) addLex(lex, sl.map(x => x.t).join(''), sl.map(x => x.r != null ? x.r : x.t).join(''));
    }
    return { units, ms, keys: keys(ms), kana: ms.map(hira).join(''), lex };
  }
  const kanaOfSrc = src => target(src).kana;

  function check(src, heard) {
    const T = target(src);
    const hk = read(heard || '', T);
    const HM = split(hk);
    const HK = keys(HM);
    const ops = align(T.keys, HK);
    const per = T.ms.map((m, i) => ({ m, key: T.keys[i], st: 'miss', cls: '', credit: 0, heard: '', pre: '', plus: '', ins: '' }));
    let ins = 0, pen = 0;
    for (const o of ops) {
      if (o.op === 'sub') {
        const [cls, cr] = o.r;
        const p = per[o.i];
        p.credit = cr; p.heard = HM[o.j];
        p.st = cr >= 1 ? 'ok' : cr > 0 ? 'near' : 'miss';
        p.cls = cr >= 1 ? '' : cls;
      } else if (o.op === 'm12') {
        Object.assign(per[o.i], { credit: .5, st: 'near', cls: 'yoon', heard: HM[o.j] + HM[o.j + 1] });
      } else if (o.op === 'm21') {
        Object.assign(per[o.i], { credit: .5, st: 'near', cls: 'yoon', heard: HM[o.j] });
        Object.assign(per[o.i + 1], { credit: .5, st: 'near', cls: '' });
      } else if (o.op === 'del') {
        const k = T.keys[o.i];
        per[o.i].cls = k[0] === '~' ? 'long' : k === 'っ' ? 'sokuon' : k === 'ん' ? 'n' : 'miss';
      } else {
        ins++;
        const k = HK[o.j];
        pen += k[0] === '~' || k === 'っ' ? 1 : .5;
        const p = per[Math.max(0, o.i - 1)];
        if (p) {
          if (o.i === 0) p.pre += HM[o.j]; else p.plus += HM[o.j];
          if (k[0] === '~') p.ins = 'long+';
          else if (k === 'っ') p.ins = 'sokuon+';
          else if (!p.ins) p.ins = 'extra';
        }
      }
    }
    const units = T.units.map(u => {
      const ps = per.slice(u.a, u.b);
      const cr = ps.reduce((s, p) => s + p.credit, 0) / ps.length;
      const flag = ps.some(p => p.ins === 'long+' || p.ins === 'sokuon+');
      const st = cr >= .999 && !flag ? 'ok' : cr >= .5 ? 'near' : 'miss';
      return { t: u.t, r: u.r, st, heard: ps.map(p => p.pre + p.heard + p.plus).join(''), credit: cr };
    });
    const unitOf = i => T.units.find(u => i >= u.a && i < u.b);
    const issues = [];
    per.forEach((p, i) => {
      const u = unitOf(i);
      if (p.cls) issues.push({ cls: p.cls, t: p.m, h: p.heard, unit: u ? u.t : p.m });
      if (p.ins && p.ins !== 'extra') issues.push({ cls: p.ins, t: p.m, h: p.plus, unit: u ? u.t : p.m });
    });
    const m = T.ms.length;
    const sum = per.reduce((s, p) => s + p.credit, 0);
    let score = m ? Math.max(0, Math.min(1, sum / (m + pen))) : 0;
    if (m <= 6 && issues.length) score = Math.min(score, .65);
    return {
      score, units, items: units, n: units.length, ok: units.filter(u => u.st === 'ok').length,
      nm: m, okm: per.filter(p => p.st === 'ok').length, extra: ins, heardText: heard || '', heardKana: hk, issues, kana: T.kana
    };
  }
  const covers = (src, heard) => {
    const T = target(src);
    return split(read(heard || '', T)).length >= T.ms.length;
  };
  const count = text => split(read(text || '', null).replace(/[^ぁ-ゖー]/g, '')).length;

  return { kanjiNum, normNum, kanjiVal, numKana, split, keys, rel, align, lexicon, read, target, check, covers, count, kana: kanaOfSrc };
})();
