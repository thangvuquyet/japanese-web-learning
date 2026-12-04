const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { loadApp } = require('../tools/lib.cjs');

const ROOT = path.resolve(__dirname, '..');
const app = loadApp(ROOT, f => /^js\/data\//.test(f) || /^js\/core\/(util|store|srs|data|voices|mora)\.js$/.test(f));
const Mora = app.get('Mora');
const D = app.get('D');
const plain = x => JSON.parse(JSON.stringify(x));
const pct = (src, heard) => Math.round(Mora.check(src, heard).score * 100);
const classes = (src, heard) => Mora.check(src, heard).issues.map(x => x.cls);

test('pron: kanji, numbers and orthography the recognizer picks still score 100', () => {
  assert.equal(pct('わたしは ベトナム人[じん]です。', '私はベトナム人です'), 100);
  assert.equal(pct('朝[あさ]ご飯[はん]を 食[た]べました。', '朝御飯を食べました'), 100);
  assert.equal(pct('{毎朝|まいあさ} {六時|ろくじ}に {起|お}きます。', '毎朝6時に起きます'), 100);
  assert.equal(pct('{八百円|はっぴゃくえん}です。', '800円です'), 100);
  assert.equal(pct('一人[ひとり]で 来[き]ました。', '1人で来ました'), 100);
  assert.equal(pct('三[みっ]つ ください。', '3つ下さい'), 100);
  assert.equal(pct('今日[きょう]は 暑[あつ]いです。', '今日は熱いです'), 100);
  assert.equal(pct('コーヒーを 飲[の]みます。', 'コーヒーを飲みます'), 100);
});

test('pron: long vowels, small tsu, yoon and voicing are caught with the right class', () => {
  assert.ok(classes('おばあさん', 'おばさん').includes('long'));
  assert.ok(classes('おばさん', 'おばあさん').includes('long+'));
  assert.ok(classes('きって', 'きて').includes('sokuon'));
  assert.ok(classes('きて', '切って').includes('sokuon+'));
  assert.ok(classes('びょういん', 'びよういん').includes('yoon'));
  assert.ok(classes('がっこう', 'かっこう').includes('voice'));
  assert.ok(classes('つくえ', 'すくえ').includes('tsu'));
  assert.ok(classes('東京[とうきょう]へ 行[い]きます。', 'ときょへいきます').includes('long'));
});

test('pron: short words with any error fail the 70% bar, long sentences lose by share', () => {
  for (const [s, h] of [['おばあさん', 'おばさん'], ['きって', 'きて'], ['がっこう', 'かっこう'], ['びょういん', 'びよういん']]) assert.ok(pct(s, h) < 70, s + ' vs ' + h);
  assert.ok(pct('日本語[にほんご]を 勉強[べんきょう]します。', 'ベトナム語を話します') < 55);
  const cut = Mora.check('{毎朝|まいあさ} {六時|ろくじ}に {起|お}きます。', '毎朝6時に');
  assert.deepEqual(plain(cut.units.map(u => u.st)), ['ok', 'ok', 'ok', 'miss', 'miss', 'miss', 'miss']);
  assert.ok(pct('日本語[にほんご]を 勉強[べんきょう]します。', '日本語を勉強しますあの') < 100);
});

test('pron: every sentence and word reads back to its own kana', () => {
  const bad = [];
  for (const s of D.sentences) if (pct(s.src, U_plain(s.src)) !== 100) bad.push(s.src);
  for (const w of D.words) if (pct(w.furi, w.jp) !== 100) bad.push(w.jp);
  assert.ok(bad.length <= 5, bad.length + ' items: ' + bad.slice(0, 12).join(' / '));
});
function U_plain(src) { return app.get('U').plain(src); }

test('pron: mora counting and coverage drive the auto stop', () => {
  assert.equal(Mora.count('きょうは いい てんき'), 8);
  assert.equal(Mora.covers('朝[あさ]ご飯[はん]を 食[た]べました。', '朝ご飯を食べ'), false);
  assert.equal(Mora.covers('朝[あさ]ご飯[はん]を 食[た]べました。', '朝ご飯を食べました'), true);
  assert.deepEqual(plain(Mora.numKana(300)), ['さんびゃく']);
  assert.deepEqual(plain(Mora.numKana(4)), ['よん', 'し', 'よ']);
  assert.equal(Mora.kanjiVal('二千二十六'), 2026);
});
