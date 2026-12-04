const fs = require('fs');
const path = require('path');
const { loadApp } = require('./lib.cjs');

const ROOT = path.resolve(__dirname, '..');
const pick = f => /^js\/data\//.test(f) || /^js\/core\/(util|store|srs|data|voices)\.js$/.test(f);
const JP = /[ぁ-ゖァ-ヺ一-鿿々]/;
const KANJI = /[一-鿿々]/g;
const LETTERS = ['A', 'B', 'C', 'D'];

function dialogLines(str) {
  return String(str || '').split(/\|(?![^{}]*\})/).map(s => {
    const m = s.match(/^(男|女)：(.*)$/);
    return m ? { who: m[1], text: m[2] } : { who: null, text: s };
  }).filter(l => l.text.trim());
}

function buildPlan(root = ROOT) {
  const app = loadApp(root, pick);
  const [Voices, D, U, JA] = ['Voices', 'D', 'U', 'JA'].map(app.get);
  const out = new Map();
  const F = Voices.key('f');

  function segsOf(src) {
    const segs = U.parse(src).filter(s => !s.sp).map(s => [s.t, s.r != null ? s.r : null]);
    return segs.some(s => s[1]) ? segs : null;
  }
  function cost(text, segs) {
    if (!segs) return text.length + (text.match(KANJI) || []).length;
    return segs.reduce((n, [t, r]) => n + (r ? t.length * 2 + r.length : t.length + (t.match(KANJI) || []).length), 0);
  }
  function add(key, src, tier) {
    const text = Voices.norm(U.plain(src));
    if (!text || !JP.test(text)) return;
    const id = Voices.clipId(key, text);
    const segs = segsOf(src);
    const cur = out.get(id);
    if (!cur) out.set(id, { id, key, text, segs, cost: cost(text, segs), tier });
    else if (cur.key !== key || cur.text !== text) throw new Error('clip id collision: ' + id);
    else {
      if (tier < cur.tier) cur.tier = tier;
      if (!cur.segs && segs) { cur.segs = segs; cur.cost = cost(text, segs); }
    }
  }
  const say = (who, src, tier) => add(Voices.key(who === '男' ? 'm' : 'f'), src, tier);

  for (const k of D.kana) add(F, k.ch, 1);
  for (const g of D.kanaGroups) for (const wd of g.words) add(F, wd.t.replace(/ /g, ''), 1);
  for (const w of D.words) add(F, w.kana, 1);
  for (const s of D.sentences) add(F, s.src, 1);

  for (const lv of D.LEVELS) {
    for (const it of (JA.listen && JA.listen[lv]) || []) {
      if (it.k === 'utter') {
        it.o.forEach(o => LETTERS.slice(0, it.o.length).forEach(l => say(null, l + '、' + o, 1)));
        continue;
      }
      for (const l of dialogLines(it.d)) say(l.who, l.text, 1);
      if (it.q && it.k !== 'quick') say(null, it.q, 1);
    }
  }

  for (const g of D.grammar) {
    for (const ex of g.examples || []) add(F, ex[0], 1);
    for (const ex of g.ex || []) { const parts = ex[0].split('___'); if (parts.length === 2) add(F, parts[0] + ex[1][0] + parts[1], 2); }
  }
  for (const t of JA.speakTasks || []) if (t.model) add(F, t.model, 2);

  add(F, 'こんにちは。シバです。', 3);
  add(F, '日本語[にほんご]の 勉強[べんきょう]、がんばりましょう。', 3);

  return [...out.values()].sort((x, y) => x.tier - y.tier || x.id.localeCompare(y.id));
}

function summarize(list) {
  const by = {};
  for (const c of list) {
    const t = by[c.tier] || (by[c.tier] = { clips: 0, chars: 0 });
    t.clips++;
    t.chars += c.cost;
  }
  return by;
}

module.exports = { buildPlan, summarize, ROOT, dialogLines };
