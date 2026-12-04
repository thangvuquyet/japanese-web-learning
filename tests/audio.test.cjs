const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { loadApp } = require('../tools/lib.cjs');
const { buildPlan, summarize, ROOT, dialogLines } = require('../tools/plan.cjs');
const az = require('../tools/azure.cjs');
const mock = require('../tools/mock-azure.cjs');
const { run } = require('../tools/make-audio.cjs');

const app = loadApp(ROOT, f => /^js\/data\//.test(f) || /^js\/core\/(util|store|srs|data|voices)\.js$/.test(f));
const Voices = app.get('Voices');
const D = app.get('D');
const U = app.get('U');
const JA = app.get('JA');
const plan = buildPlan(ROOT);
const byId = new Map(plan.map(c => [c.id, c]));

test('Voices: gender decides the voice and unknown speakers get the female voice', () => {
  assert.equal(Voices.key('m'), 'JA-M');
  assert.equal(Voices.key('男'), 'JA-M');
  assert.equal(Voices.key('f'), 'JA-F');
  assert.equal(Voices.key('女'), 'JA-F');
  assert.equal(Voices.key(null), 'JA-F');
  assert.equal(Voices.key(undefined), 'JA-F');
});

test('Voices: ids ignore spacing and differ by voice and text', () => {
  assert.equal(Voices.clipId('JA-F', 'わたしは ベトナム人です。'), Voices.clipId('JA-F', 'わたしはベトナム人です。'));
  assert.notEqual(Voices.clipId('JA-F', 'はい'), Voices.clipId('JA-M', 'はい'));
  assert.notEqual(Voices.clipId('JA-F', 'はし'), Voices.clipId('JA-F', 'はしご'));
});

test('Plan: no two different clips share an id and the plan stays far below the free allowance', () => {
  assert.equal(byId.size, plan.length);
  const sum = summarize(plan);
  assert.ok(sum[1].clips > 4000);
  const total = Object.values(sum).reduce((n, x) => n + x.chars, 0);
  assert.ok(total < 150000, 'plan needs ' + total + ' characters');
});

test('Plan: every kana, word, sentence and dialogue line a learner can hear has a clip', () => {
  const need = (key, text) => assert.ok(byId.has(Voices.clipId(key, text)), 'missing ' + key + ' ' + text);
  D.kana.filter(k => /[ぁ-ゖァ-ヺ]/.test(k.ch)).forEach(k => need('JA-F', k.ch));
  D.words.forEach(w => need('JA-F', w.kana));
  D.sentences.forEach(s => need('JA-F', s.text));
  D.grammar.forEach(g => g.examples.forEach(ex => need('JA-F', U.plain(ex[0]))));
  for (const lv of D.LEVELS) {
    for (const it of JA.listen[lv]) {
      if (it.k === 'utter') { it.o.forEach(o => need('JA-F', 'A、' + U.plain(o))); continue; }
      for (const l of dialogLines(it.d)) need(l.who === '男' ? 'JA-M' : 'JA-F', U.plain(l.text));
      if (it.q && it.k !== 'quick') need('JA-F', U.plain(it.q));
    }
  }
});

test('Plan: kanji are sent with their furigana so the voice reads them right', () => {
  const c = byId.get(Voices.clipId('JA-F', '一人暮らしは楽しいです。')) || plan.find(x => x.segs && x.segs.some(s => s[0] === '今日'));
  assert.ok(c && c.segs, 'no clip with readings');
  for (const x of plan.filter(x => x.segs)) assert.equal(x.segs.map(s => s[0]).join(''), x.text, 'segments of ' + x.text);
  const kanjiNoReading = plan.filter(x => x.segs && x.segs.some(([t, r]) => !r && U.hasKanji(t)));
  assert.equal(kanjiNoReading.length, 0, kanjiNoReading.slice(0, 3).map(x => x.text).join(', '));
});

test('Plan: dialogues use both voices', () => {
  const it = JA.listen[5].find(x => x.k === 'task');
  const keys = new Set(dialogLines(it.d).map(l => Voices.key(l.who === '男' ? 'm' : 'f')));
  assert.equal(keys.size, 2);
});

test('Azure client: SSML escapes markup, sets Japanese and reads kanji by their furigana', () => {
  const x = az.ssml('ja-JP-NanamiNeural', 'はい <ね> & "よし"');
  assert.match(x, /はい &lt;ね&gt; &amp; &quot;よし&quot;/);
  assert.match(x, /xml:lang="ja-JP"/);
  assert.match(x, /<voice name="ja-JP-NanamiNeural">/);
  const y = az.ssml('ja-JP-KeitaNeural', '今日は雨', [['今日', 'きょう'], ['は', null], ['雨', 'あめ']]);
  assert.ok(y.includes('<sub alias="きょう">今日</sub>は<sub alias="あめ">雨</sub>'), y);
});

function sandbox() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clips-'));
  const keyFile = path.join(dir, 'key.json');
  fs.writeFileSync(keyFile, JSON.stringify({ key: 'test-key', region: 'local' }));
  return { dir, keyFile, out: path.join(dir, 'audio'), usageFile: path.join(dir, 'usage.json') };
}
const quiet = () => {};
const base = (s, srv, extra) => Object.assign({ tiers: [1], rpm: 100000, maxChars: 400000, concurrency: 1, keyFile: s.keyFile, endpoint: srv.url, out: s.out, usageFile: s.usageFile, backoff: 0 }, extra);

test('Generator: writes clips, manifest and resumes without repeating work', async () => {
  const s = sandbox();
  const srv = await mock.start();
  try {
    const opts = base(s, srv, { concurrency: 2, limit: 60 });
    const first = await run(opts, quiet);
    assert.equal(first.done, 60);
    assert.equal(first.failed.length, 0);
    const manifest = JSON.parse(fs.readFileSync(path.join(s.out, 'manifest.json'), 'utf8'));
    assert.equal(manifest.ids.length, 60);
    for (const id of manifest.ids) assert.ok(fs.existsSync(path.join(s.out, id + '.mp3')));
    assert.equal(srv.log.requests.length, 60);
    srv.log.requests.forEach(r => { assert.equal(r.format, az.FORMAT); assert.equal(r.type, 'application/ssml+xml'); });
    const second = await run(opts, quiet);
    assert.equal(second.done, 0);
    assert.equal(srv.log.requests.length, 60);
  } finally { await srv.close(); fs.rmSync(s.dir, { recursive: true, force: true }); }
});

test('Generator: each clip is requested with its planned voice', async () => {
  const s = sandbox();
  const srv = await mock.start();
  try {
    await run(base(s, srv, { limit: 80 }), quiet);
    const planned = plan.filter(c => c.tier === 1).slice(0, 80);
    const voices = new Set(srv.log.requests.map(r => r.voice));
    for (const c of planned) assert.ok(voices.has(az.VOICES[c.key]));
  } finally { await srv.close(); fs.rmSync(s.dir, { recursive: true, force: true }); }
});

test('Generator: rate limit responses are retried and not counted as failures', async () => {
  const s = sandbox();
  const srv = await mock.start({ rateLimitFirst: 3 });
  try {
    const r = await run(base(s, srv, { limit: 5 }), quiet);
    assert.equal(r.done, 5);
    assert.equal(r.failed.length, 0);
    assert.ok(srv.log.requests.length > 5);
  } finally { await srv.close(); fs.rmSync(s.dir, { recursive: true, force: true }); }
});

test('Generator: a rejected key stops the run at once and writes nothing', async () => {
  const s = sandbox();
  fs.writeFileSync(s.keyFile, JSON.stringify({ key: 'wrong', region: 'local' }));
  const srv = await mock.start();
  try {
    await assert.rejects(run(base(s, srv, { limit: 5 }), quiet), /auth rejected/);
    assert.equal(srv.log.requests.length, 0);
    assert.equal(fs.readdirSync(s.out).filter(f => f.endsWith('.mp3')).length, 0);
  } finally { await srv.close(); fs.rmSync(s.dir, { recursive: true, force: true }); }
});

test('Generator: the character budget caps a run and is remembered', async () => {
  const s = sandbox();
  const srv = await mock.start();
  try {
    const r = await run(base(s, srv, { maxChars: 40, limit: 200 }), quiet);
    assert.ok(r.done > 0 && r.done < 200);
    const counted = Object.values(JSON.parse(fs.readFileSync(s.usageFile, 'utf8')))[0];
    assert.ok(counted > 0 && counted <= 40, 'counted ' + counted);
  } finally { await srv.close(); fs.rmSync(s.dir, { recursive: true, force: true }); }
});

test('Generator: plan mode makes no requests and reports the cost', async () => {
  const s = sandbox();
  const srv = await mock.start();
  try {
    const r = await run({ plan: true, tiers: [1, 2, 3], keyFile: s.keyFile, endpoint: srv.url, out: s.out, usageFile: s.usageFile }, quiet);
    assert.equal(r.planned, plan.length);
    assert.equal(r.done, 0);
    assert.equal(srv.log.requests.length, 0);
    assert.ok(r.chars > 10000);
  } finally { await srv.close(); fs.rmSync(s.dir, { recursive: true, force: true }); }
});
