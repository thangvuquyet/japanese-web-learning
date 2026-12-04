const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { loadApp } = require('../tools/lib.cjs');

const ROOT = path.resolve(__dirname, '..');
const app = loadApp(ROOT, f => /^js\/data\//.test(f) || /^js\/core\/(util|store|srs|data|voices|qgen|speech|clips|exam)\.js$/.test(f));
const { SRS, U, D, JA, Exam } = Object.fromEntries(['SRS', 'U', 'D', 'JA', 'Exam'].map(n => [n, app.get(n)]));
const plainOf = x => JSON.parse(JSON.stringify(x));
const DAY = 86400000;

test('SRS: first good review schedules days ahead, again returns within minutes', () => {
  const now = 1e12;
  const good = SRS.grade(SRS.newCard(), 3, now, false);
  assert.equal(good.st, 2);
  assert.ok(good.due - now >= DAY);
  const again = SRS.grade(SRS.newCard(), 1, now, false);
  assert.equal(again.st, 1);
  assert.ok(again.due - now <= 10 * 60000);
});

test('SRS: intervals grow with each successful review', () => {
  let card = SRS.grade(SRS.newCard(), 3, 1e12, false);
  let t = card.due;
  let prev = 0;
  for (let i = 0; i < 6; i++) {
    const next = SRS.grade(card, 3, t, false);
    const ivl = next.due - t;
    assert.ok(ivl > prev, 'interval ' + i + ' did not grow');
    prev = ivl;
    card = next;
    t = next.due;
  }
});

test('SRS: recall at the due date is close to the 90 percent target', () => {
  const card = SRS.grade(SRS.newCard(), 3, 1e12, false);
  const r = SRS.retrievability(card, card.due);
  assert.ok(r > 0.85 && r < 0.95, 'retrievability ' + r);
});

test('SRS: a lapse enters relearning and lowers stability', () => {
  let card = SRS.grade(SRS.newCard(), 3, 1e12, false);
  let t = card.due;
  for (let i = 0; i < 3; i++) { card = SRS.grade(card, 3, t, false); t = card.due; }
  const lapsed = SRS.grade(card, 1, t, false);
  assert.equal(lapsed.st, 3);
  assert.equal(lapsed.lapses, card.lapses + 1);
  assert.ok(lapsed.s < card.s);
});

test('Furigana: both markups give the same plain text and reading', () => {
  assert.equal(U.plain('一人暮[ひとりぐ]らし'), '一人暮らし');
  assert.equal(U.kanaOf('一人暮[ひとりぐ]らし'), 'ひとりぐらし');
  assert.equal(U.kanaOf('{時々|ときどき} {雨|あめ}'), 'ときどきあめ');
  assert.equal(U.alignWord('食べる', 'たべる'), '{食|た}べる');
  assert.equal(U.alignWord('お茶', 'おちゃ'), 'お{茶|ちゃ}');
});

test('Romaji: Hepburn spelling handles small tsu, long vowels and ん', () => {
  assert.deepEqual(['しんぶん', 'がっこう', 'きょう', 'ちょっと', 'コーヒー', 'きって'].map(U.romaji), ['shinbun', 'gakkou', 'kyou', 'chotto', 'koohii', 'kitte']);
});

test('Romaji: sentences keep word breaks and read the particles は, へ and を as spoken', () => {
  assert.equal(U.romajiOf('朝[あさ]ご飯[はん]を 食[た]べずに 学校[がっこう]へ 行[い]った。'), 'asagohan o tabezuni gakkou e itta.');
  assert.equal(U.romajiOf('「いってきます」と 言[い]うと、母[はは]は 出[で]かけた。'), '“ittekimasu” to iuto, haha wa dekaketa.');
});

test('Kana: both scripts are complete and every character has romaji and a memory tip', () => {
  for (const s of ['h', 'k']) assert.ok(D.kana.filter(k => k.s === s).length >= 100, 'script ' + s);
  assert.equal(new Set(D.kana.map(k => k.id)).size, D.kana.length);
  const bad = D.kana.filter(k => !k.ro || !k.tip);
  assert.equal(bad.length, 0, 'incomplete: ' + bad.slice(0, 5).map(k => k.ch).join(''));
});

test('Vocabulary: ids are unique and every word has a reading in kana and a meaning', () => {
  assert.ok(D.words.length > 2000);
  assert.equal(new Set(D.words.map(w => w.id)).size, D.words.length);
  const bad = D.words.filter(w => !w.jp || !w.vi || !/^[ぁ-ゖァ-ヺー〜・]+$/.test(w.kana.replace(/\s/g, '')));
  assert.equal(bad.length, 0, 'incomplete: ' + bad.slice(0, 5).map(w => w.jp).join(', '));
});

test('Vocabulary: Han-Viet has one syllable per kanji and matches the kanji list', () => {
  const bad = [];
  for (const w of D.words) {
    if (!w.hv) continue;
    const ks = [...w.jp].filter(c => U.isKanji(c) && c !== 'ヶ');
    const hv = w.hv.split(/\s+/);
    if (hv.length !== ks.length) { bad.push(w.jp + ' count'); continue; }
    ks.forEach((c, i) => {
      const k = D.kanjiByCh[c];
      if (k && k.hv && !k.hv.toLowerCase().split('/').includes(hv[i])) bad.push(w.jp + ' ' + c + '=' + hv[i]);
    });
  }
  assert.equal(bad.length, 0, bad.slice(0, 8).join(', '));
});

test('Kanji: every entry has Han-Viet, a meaning and at least one reading', () => {
  assert.ok(D.kanji.length > 1000);
  assert.equal(new Set(D.kanji.map(k => k.ch)).size, D.kanji.length);
  const bad = D.kanji.filter(k => !k.hv || !k.vi || !(k.on.length + k.kun.length));
  assert.equal(bad.length, 0, 'incomplete: ' + bad.slice(0, 8).map(k => k.ch).join(''));
});

test('Sentences: plain text has no markup or spaces and every kanji carries furigana', () => {
  assert.ok(D.sentences.length > 1500);
  for (const s of D.sentences) {
    assert.ok(!/[\s\[\]{}|]/.test(s.text), 'markup in ' + s.text);
    assert.ok(s.vi && [3, 4, 5].includes(s.lv), 'level or meaning in ' + s.text);
    assert.ok(!U.parse(s.src).some(g => !g.sp && !g.r && U.hasKanji(g.t)), 'kanji without reading in ' + s.src);
  }
});

test('Sentences: almost every word has an example to learn it in context', () => {
  for (const lv of D.LEVELS) {
    const ws = D.words.filter(w => w.lv === lv);
    const missing = ws.filter(w => !D.sentencesWith(w).length);
    assert.ok(missing.length <= ws.length * 0.02, 'N' + lv + ' missing ' + missing.length + ': ' + missing.slice(0, 6).map(w => w.jp).join(', '));
  }
});

test('Grammar: ids are unique and every exercise has a blank and four distinct options with the answer first', () => {
  assert.equal(new Set(D.grammar.map(g => g.id)).size, D.grammar.length);
  for (const g of D.grammar) {
    assert.ok(g.examples && g.examples.length >= 2, 'examples in ' + g.id);
    for (const ex of g.ex || []) {
      assert.ok(ex[0].includes('___'), 'blank in ' + g.id);
      assert.equal(new Set(ex[1]).size, 4, 'options in ' + g.id + ': ' + ex[1].join('/'));
      assert.equal(ex[2], 0, 'answer index in ' + g.id);
    }
  }
});

test('Listening data: lines name a speaker, dialogues have two turns and options are distinct', () => {
  for (const lv of D.LEVELS) {
    for (const it of JA.listen[lv]) {
      assert.equal(new Set(it.o).size, it.o.length, 'options in ' + it.q);
      assert.ok(it.o.length >= 3);
      if (it.k === 'task' || it.k === 'point' || it.k === 'gist') {
        const lines = String(it.d).split(/\|(?![^{}]*\})/);
        assert.ok(lines.every(l => /^(男|女)：/.test(l)), 'speaker in ' + it.d.slice(0, 20));
        if (it.k !== 'gist') assert.ok(lines.length >= 2, 'dialogue too short in ' + it.d.slice(0, 20));
      }
      if (it.k === 'utter') assert.ok(it.s, 'scene in utter item');
    }
  }
});

test('Exams: every part of a full and a mini mock test is filled for each level', () => {
  for (const lv of D.LEVELS) {
    for (const mini of [false, true]) {
      const ex = Exam.build(lv, 1, 0, mini);
      const got = {};
      for (const q of ex.items) got[q.kind] = (got[q.kind] || 0) + 1;
      for (const sec of Object.values(Exam.CONF[lv].parts)) for (const [kind, n] of sec) {
        const want = mini ? Math.max(1, Math.round(n / 2)) : n;
        assert.ok((got[kind] || 0) >= want, 'N' + lv + (mini ? ' mini ' : ' ') + kind + ' ' + (got[kind] || 0) + '/' + want);
      }
      for (const q of ex.items) assert.ok(q.opts.length >= 3 && q.ans >= 0 && q.ans < q.opts.length, 'question ' + q.num);
    }
  }
});

test('Exams: paraphrase and usage parts come from their own banks', () => {
  for (const lv of D.LEVELS) {
    const ex = Exam.build(lv, 2, 0, false);
    for (const q of ex.items.filter(q => q.kind === 'para' || q.kind === 'usage')) assert.equal(q.title, Exam.T[q.kind], 'N' + lv + ' ' + q.kind);
  }
});

test('Exams: scoring follows the JLPT pass mark and section minimums', () => {
  const ex = Exam.build(3, 1, 0, false);
  const all = ex.items.map(q => q.ans);
  const full = Exam.score(ex, all);
  assert.equal(full.total, 180);
  assert.ok(full.pass);
  const none = Exam.score(ex, ex.items.map(() => -1));
  assert.equal(none.total, 0);
  assert.ok(!none.pass);
});
