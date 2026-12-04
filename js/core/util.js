const U = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  function h(tag, attrs, ...kids) {
    const m = tag.match(/^([a-z0-9]+)?((?:[.#][\w-]+)*)$/i);
    const el = document.createElement((m && m[1]) || 'div');
    if (m && m[2]) {
      m[2].replace(/([.#])([\w-]+)/g, (_, t, v) => {
        if (t === '.') el.classList.add(v); else el.id = v;
      });
    }
    if (attrs != null && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) {
      kids.unshift(attrs);
      attrs = null;
    }
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null || v === false) continue;
        if (k === 'class') el.className += (el.className ? ' ' : '') + v;
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'text') el.textContent = v;
        else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (k === 'dataset') Object.assign(el.dataset, v);
        else if (v === true) el.setAttribute(k, '');
        else el.setAttribute(k, v);
      }
    }
    append(el, kids);
    return el;
  }
  function append(el, kids) {
    for (const k of kids) {
      if (k == null || k === false) continue;
      if (Array.isArray(k)) append(el, k);
      else if (k instanceof Node) el.appendChild(k);
      else el.appendChild(document.createTextNode(String(k)));
    }
  }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }

  function hash(str) {
    let h1 = 0xdeadbeef ^ str.length, h2 = 0x41c6ce57 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 2654435761);
      h2 = Math.imul(h2 ^ c, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0) * 4096 + (h1 >>> 0) % 4096;
  }
  function rng(seed) {
    let a = (typeof seed === 'string' ? hash(seed) : seed) >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, r = Math.random) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const pick = (arr, r = Math.random) => arr[Math.floor(r() * arr.length)];
  const sample = (arr, n, r = Math.random) => shuffle(arr, r).slice(0, n);
  const uniq = arr => [...new Set(arr)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sleep = ms => new Promise(res => setTimeout(res, ms));

  const KANJI = /[㐀-鿿々〆ヶ]/;
  const isKanji = c => KANJI.test(c);
  const isHira = c => c >= 'ぁ' && c <= 'ゖ';
  const isKata = c => (c >= 'ァ' && c <= 'ヺ') || c === 'ー';
  const isKana = c => isHira(c) || isKata(c);
  const hasKanji = s => /[㐀-鿿々〆]/.test(s || '');
  const countKanji = s => ((s || '').match(/[㐀-鿿々〆]/g) || []).length;
  const toHira = s => String(s || '').replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
  const toKata = s => String(s || '').replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));

  const R1 = {
    あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o', か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko', さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so',
    た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to', な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no', は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
    ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo', や: 'ya', ゆ: 'yu', よ: 'yo', ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro', わ: 'wa', を: 'o', ん: 'n',
    が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go', ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo', だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do',
    ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo', ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po', ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o', ゔ: 'vu', ゎ: 'wa'
  };
  const R2 = {
    きゃ: 'kya', きゅ: 'kyu', きょ: 'kyo', しゃ: 'sha', しゅ: 'shu', しょ: 'sho', ちゃ: 'cha', ちゅ: 'chu', ちょ: 'cho', にゃ: 'nya', にゅ: 'nyu', にょ: 'nyo',
    ひゃ: 'hya', ひゅ: 'hyu', ひょ: 'hyo', みゃ: 'mya', みゅ: 'myu', みょ: 'myo', りゃ: 'rya', りゅ: 'ryu', りょ: 'ryo', ぎゃ: 'gya', ぎゅ: 'gyu', ぎょ: 'gyo',
    じゃ: 'ja', じゅ: 'ju', じょ: 'jo', ぢゃ: 'ja', ぢゅ: 'ju', ぢょ: 'jo', びゃ: 'bya', びゅ: 'byu', びょ: 'byo', ぴゃ: 'pya', ぴゅ: 'pyu', ぴょ: 'pyo',
    ふぁ: 'fa', ふぃ: 'fi', ふぇ: 'fe', ふぉ: 'fo', てぃ: 'ti', でぃ: 'di', とぅ: 'tu', どぅ: 'du', うぃ: 'wi', うぇ: 'we', うぉ: 'wo', しぇ: 'she', じぇ: 'je', ちぇ: 'che',
    ゔぁ: 'va', ゔぃ: 'vi', ゔぇ: 've', ゔぉ: 'vo', つぁ: 'tsa', つぇ: 'tse', つぉ: 'tso', いぇ: 'ye', くぁ: 'kwa', ぐぁ: 'gwa', てゅ: 'tyu', でゅ: 'dyu', ふゅ: 'fyu'
  };
  function romaji(kana) {
    const s = toHira(kana);
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === 'っ' || c === 'ッ') {
        const nx = R2[s.slice(i + 1, i + 3)] || R1[s[i + 1]] || '';
        out += nx ? (nx.startsWith('ch') ? 't' : nx[0]) : '';
        continue;
      }
      if (c === 'ー') { const m = out.match(/[aeiou]$/); out += m ? m[0] : '-'; continue; }
      const two = R2[s.slice(i, i + 2)];
      if (two) { out += two; i++; continue; }
      if (c === 'ん') { out += /^[aiueoy]/.test(R1[s[i + 1]] || (R2[s.slice(i + 1, i + 3)] || '')) ? "n'" : 'n'; continue; }
      out += R1[c] != null ? R1[c] : c;
    }
    return out;
  }

  const RK = {};
  for (const [k, v] of Object.entries(R1)) if (!(v in RK) && !'ぁぃぅぇぉゎ'.includes(k) && k !== 'を' && k !== 'ぢ' && k !== 'づ') RK[v] = k;
  for (const [k, v] of Object.entries(R2)) if (!(v in RK) && !/^ぢ/.test(k)) RK[v] = k;
  Object.assign(RK, {
    si: 'し', ti: 'ち', tu: 'つ', hu: 'ふ', zi: 'じ', di: 'ぢ', du: 'づ', wo: 'を', ji: 'じ', zu: 'ず', ja: 'じゃ', ju: 'じゅ', jo: 'じょ', jya: 'じゃ', jyu: 'じゅ', jyo: 'じょ',
    zya: 'じゃ', zyu: 'じゅ', zyo: 'じょ', sya: 'しゃ', syu: 'しゅ', syo: 'しょ', tya: 'ちゃ', tyu: 'ちゅ', tyo: 'ちょ', cya: 'ちゃ', cyu: 'ちゅ', cyo: 'ちょ',
    xa: 'ぁ', xi: 'ぃ', xu: 'ぅ', xe: 'ぇ', xo: 'ぉ', la: 'ぁ', li: 'ぃ', lu: 'ぅ', le: 'ぇ', lo: 'ぉ', xya: 'ゃ', xyu: 'ゅ', xyo: 'ょ', lya: 'ゃ', lyu: 'ゅ', lyo: 'ょ',
    xtu: 'っ', ltu: 'っ', xtsu: 'っ', ltsu: 'っ', nn: 'ん', "n'": 'ん', xn: 'ん', thi: 'てぃ', dhi: 'でぃ', twu: 'とぅ', dwu: 'どぅ', fa: 'ふぁ', fi: 'ふぃ', fe: 'ふぇ', fo: 'ふぉ',
    va: 'ゔぁ', vi: 'ゔぃ', vu: 'ゔ', ve: 'ゔぇ', vo: 'ゔぉ', wi: 'うぃ', we: 'うぇ', '-': 'ー'
  });
  const RKEYS = Object.keys(RK).sort((a, b) => b.length - a.length);
  function kanaFromRomaji(input, finalPass = false) {
    const s = String(input || '').toLowerCase();
    let out = '';
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (!/[a-z'\-]/.test(c)) { out += c; i++; continue; }
      if (c === 'n' && s[i + 1] && !/[aiueoyn']/.test(s[i + 1])) { out += 'ん'; i++; continue; }
      if (c === 'n' && !s[i + 1] && finalPass) { out += 'ん'; i++; continue; }
      if (/[bcdfghjklmpqrstvwxyz]/.test(c) && c !== 'n' && s[i + 1] === c) { out += 'っ'; i++; continue; }
      if (c === 't' && s[i + 1] === 'c' && s[i + 2] === 'h') { out += 'っ'; i++; continue; }
      let hit = null;
      for (const k of RKEYS) if (s.startsWith(k, i)) { hit = k; break; }
      if (hit) { out += RK[hit]; i += hit.length; continue; }
      out += s.slice(i);
      break;
    }
    return out;
  }
  const isRomajiDone = (input) => /^[ぁ-ゖー]*$/.test(kanaFromRomaji(input, true));

  function parse(src) {
    const s = String(src == null ? '' : src);
    const segs = [];
    let i = 0, buf = '';
    const flush = () => { if (buf) { segs.push({ t: buf, r: null }); buf = ''; } };
    while (i < s.length) {
      const c = s[i];
      if (c === '{') {
        const j = s.indexOf('}', i);
        const bar = s.indexOf('|', i);
        if (j > i && bar > i && bar < j) { flush(); segs.push({ t: s.slice(i + 1, bar), r: s.slice(bar + 1, j) }); i = j + 1; continue; }
      }
      if (c === '[') {
        const j = s.indexOf(']', i);
        if (j > i) {
          let k = buf.length;
          while (k > 0 && isKanji(buf[k - 1])) k--;
          const base = buf.slice(k);
          if (base) {
            buf = buf.slice(0, k);
            flush();
            segs.push({ t: base, r: s.slice(i + 1, j) });
            i = j + 1;
            continue;
          }
        }
      }
      if (c === ' ') { flush(); segs.push({ sp: true }); i++; continue; }
      buf += c; i++;
    }
    flush();
    return segs;
  }
  const plain = src => parse(src).filter(x => !x.sp).map(x => x.t).join('');
  const kanaOf = src => parse(src).filter(x => !x.sp).map(x => x.r != null ? x.r : x.t).join('');
  function chunks(src) {
    const parts = String(src || '').trim().split(/ +/).filter(Boolean);
    const out = [];
    for (const p of parts) {
      if (out.length && /^[、。！？!?」』）)・…ー]+$/.test(plain(p))) out[out.length - 1] += p;
      else out.push(p);
    }
    return out;
  }
  const RO_PUNCT = { '。': '.', '、': ',', '？': '?', '！': '!', '?': '?', '!': '!', '「': '“', '」': '”', '『': '“', '』': '”', '…': '...' };
  const PARTICLE = { は: 'wa', へ: 'e', を: 'o' };
  function romajiOf(src) {
    return chunks(src).map(c => kanaOf(c).split(/([、。！？!?「」『』…]+)/).map((part, i) => {
      if (i % 2) return [...part].map(x => RO_PUNCT[x] || '').join('');
      return part.length > 1 && PARTICLE[part.slice(-1)] ? romaji(part.slice(0, -1)) + ' ' + PARTICLE[part.slice(-1)] : romaji(part);
    }).join('').replace(/([,.?!”])(?=[a-z“])/g, '$1 ').replace(/([a-z])“/g, '$1 “')).join(' ');
  }
  function ruby(src, opts = {}) {
    const frag = document.createElement('span');
    frag.className = 'jp';
    const mode = opts.furi || (typeof Store !== 'undefined' ? Store.settings().furi : 'on') || 'on';
    for (const seg of parse(src)) {
      if (seg.sp) { if (opts.spaces) frag.appendChild(document.createTextNode(' ')); continue; }
      const known = mode === 'smart' && opts.known && seg.r && [...seg.t].every(ch => opts.known(ch));
      if (seg.r && mode !== 'off' && !known) {
        const r = document.createElement('ruby');
        r.appendChild(document.createTextNode(seg.t));
        const rt = document.createElement('rt');
        rt.textContent = seg.r;
        r.appendChild(rt);
        frag.appendChild(r);
      } else frag.appendChild(document.createTextNode(seg.t));
    }
    return frag;
  }
  function alignWord(jp, kana) {
    if (!kana || jp === kana || !hasKanji(jp)) return jp;
    const runs = jp.match(/[㐀-鿿々〆ヶ]+|[^㐀-鿿々〆ヶ]+/g) || [];
    const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp('^' + runs.map(r => isKanji(r[0]) ? '(.+?)' : esc(toHira(r))).join('') + '$');
    const m = toHira(kana).match(re);
    if (!m) return '{' + jp + '|' + kana + '}';
    let k = 1, out = '';
    for (const r of runs) {
      if (isKanji(r[0])) { out += '{' + r + '|' + m[k++] + '}'; }
      else out += r;
    }
    return out;
  }
  const PUNCT = /[、。！？!?「」『』（）()・…\s,.ー〜～:：;；"'“”‘’\-]/g;
  const normJa = s => toHira(String(s || '')).replace(PUNCT, '');

  function similarity(a, b) {
    a = normJa(a); b = normJa(b);
    if (!a.length && !b.length) return { score: 1, hit: [], target: a };
    const m = a.length, n = b.length;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
    const lcs = dp[m][n];
    const hit = new Array(m).fill(false);
    let i = m, j = n;
    while (i > 0 && j > 0) {
      if (a[i - 1] === b[j - 1]) { hit[i - 1] = true; i--; j--; }
      else if (dp[i - 1][j] >= dp[i][j - 1]) i--; else j--;
    }
    return { score: (2 * lcs) / (m + n || 1), hit, target: a };
  }

  const pad = n => String(n).padStart(2, '0');
  function dayKey(d = new Date()) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function daysBetween(a, b) {
    const da = new Date(a + 'T00:00:00'), db = new Date(b + 'T00:00:00');
    return Math.round((db - da) / 86400000);
  }
  function fmtDur(sec) {
    sec = Math.max(0, Math.round(sec));
    const m = Math.floor(sec / 60), s = sec % 60;
    return pad(m) + ':' + pad(s);
  }
  function fmtInterval(days) {
    if (days < 1 / 24) return Math.max(1, Math.round(days * 1440)) + ' ph';
    if (days < 1) return Math.round(days * 24) + ' giờ';
    if (days < 30) return Math.round(days) + ' ngày';
    if (days < 365) return Math.round(days / 30) + ' th';
    return (days / 365).toFixed(1) + ' năm';
  }
  function fmtDate(ts) {
    const d = new Date(ts);
    return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear();
  }
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const viBase = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const short = n => { const w = String(n || '').trim().split(/\s+/).filter(Boolean); return w.length >= 3 ? w.slice(0, -1).join(' ') : w.join(' '); };
  function nextJlpt(from = new Date()) {
    const firstSunday = (y, m) => { const d = new Date(y, m, 1); d.setDate(1 + (7 - d.getDay()) % 7); return d; };
    const today = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    for (let y = from.getFullYear(); y <= from.getFullYear() + 1; y++) for (const m of [6, 11]) {
      const d = firstSunday(y, m);
      if (d >= today) return dayKey(d);
    }
    return null;
  }

  return {
    short, $, $$, h, clear, hash, rng, shuffle, pick, sample, uniq, clamp, sleep,
    isKanji, isHira, isKata, isKana, hasKanji, countKanji, toHira, toKata, romaji, romajiOf, kanaFromRomaji, isRomajiDone,
    parse, plain, kanaOf, chunks, ruby, alignWord, normJa, similarity,
    dayKey, daysBetween, fmtDur, fmtInterval, fmtDate, debounce, viBase, nextJlpt
  };
})();
