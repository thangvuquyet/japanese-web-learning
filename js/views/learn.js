App.register('learn', {
  render(root, params) {
    const { h, clear } = U;
    const p = Store.P();
    let node = D.nodeById[params[0]];
    if (params[0] === 'custom') {
      const ids = D.words.filter(w => w.lv === 0 && !p.cards[w.id]).slice(0, 10).map(w => w.id);
      if (!ids.length) { root.appendChild(UI.empty('Tất cả từ của bạn đã vào bộ ôn rồi.', 'wow')); return; }
      node = { id: 'custom', type: 'unit', stage: 1, title: 'Từ của tôi', emo: '⭐', words: ids, custom: true };
    }
    if (!node || node.type !== 'unit') { root.appendChild(UI.empty('Không tìm thấy bài học này.')); return; }
    const words = node.custom ? node.words.map(id => D.byId[id]) : D.nodeWords(node);
    let k = 0;
    showCard();

    function showCard() {
      clear(root);
      const w = words[k];
      const s = Store.settings();
      const ex = D.examplesFor(w, 1)[0];
      const ff = (JA.falseFriends || []).find(x => x[0] === w.jp);
      const ks = w.kanjiChars.map(c => D.kanjiByCh[c]).filter(Boolean);
      const card = h('div.learn-card',
        h('div.row', { style: { width: '100%' } }, h('span.pill', `${k + 1}/${words.length}`), h('span.grow'), h('span.pill.info', node.title)),
        w.emo ? h('div.emo', w.emo) : null,
        UI.hz(w.jp),
        h('div.row', { style: { justifyContent: 'center' } }, w.kana !== w.jp ? h('span.py.jp', w.kana) : null, s.showRo ? h('span.ro', w.ro) : null, UI.audioBtn(w.kana)),
        s.showHv && w.hv ? h('div.hv', 'Hán Việt: ' + w.hv.toUpperCase()) : null,
        h('div.vi', w.vi),
        h('span.pos', D.POS[w.pos] || w.pos),
        ff ? h('div.tone-hint.warn', `⚠️ Bẫy Hán Việt: "${ff[1]}" nhưng nghĩa là "${ff[2]}"`) : null,
        ks.length ? h('div.row.wrap', { style: { justifyContent: 'center' } }, ks.map(kj => h('button.kchip', { onclick: () => UI.openKanji(kj) }, h('b.jp', kj.ch), h('span', kj.hv.toUpperCase())))) : null,
        ex ? UI.exampleBox(ex) : null,
        h('div.row.wrap', { style: { justifyContent: 'center', marginTop: '6px' } },
          U.hasKanji(w.jp) ? h('button.btn.ghost.sm', { onclick: () => UI.strokeModal(w.jp) }, '✍️ Cách viết') : null,
          k > 0 ? h('button.btn.ghost.sm', { onclick: () => { k--; showCard(); } }, '← Trước') : null),
        h('button.btn.block.mt', { onclick: () => { FX.sfx.flip(); if (k < words.length - 1) { k++; showCard(); } else startQuiz(); } }, k < words.length - 1 ? 'Tiếp theo ➜' : '🎯 Bắt đầu luyện tập'));
      root.append(h('div.row', UI.backBtn('path', '✕ Thoát'), h('span.grow')), h('div.learn-dots', words.map((_, i) => h('i' + (i < k ? '.done' : i === k ? '.on' : '')))), card);
      if (s.autoplay) setTimeout(() => Speech.speak(w.kana), 300);
    }
    function startQuiz() {
      clear(root);
      const run = R.runner(root, { questions: Q.lessonQuiz(words, Date.now()), onFinish: finish, onExit: () => App.go('path') });
      root._cleanup = run.cleanup;
    }
    function finish(res) {
      const st = res.acc >= 0.9 ? 3 : res.acc >= 0.7 ? 2 : 1;
      const prev = node.custom ? { done: true } : (p.nodes[node.id] || {});
      if (!node.custom) p.nodes[node.id] = { done: true, stars: Math.max(prev.stars || 0, st), best: Math.max(prev.best || 0, res.acc), at: Date.now() };
      p.stats.lessons++;
      const d = Store.dayRec(p);
      d.lessons = (d.lessons || 0) + 1;
      if (res.acc === 1) { p.stats.perfect++; d.perfect = (d.perfect || 0) + 1; }
      for (const w of words) {
        const pw = res.perWord[w.id] || { ok: 1, bad: 0 };
        const g = pw.bad === 0 ? 3 : pw.bad === 1 ? 2 : 1;
        if (!p.cards[w.id]) p.cards[w.id] = SRS.introduce(null, g);
        else if (pw.bad) p.cards[w.id] = SRS.grade(p.cards[w.id], 1);
      }
      const xp = 10 + Math.round(res.acc * 10) + (prev.done ? 0 : 5);
      Store.save(true);
      const ev = Store.addXP(xp);
      const nxt = node.custom ? null : D.nextNode(node);
      R.resultScreen(root, res, {
        xp,
        extra: h('div.card.tint-leaf', h('b', `📥 Đã thêm ${words.length} từ vào bộ ôn tập`), h('div.small.muted', { style: { fontWeight: 500 } }, 'App sẽ nhắc ôn lại đúng lúc bạn sắp quên.')),
        buttons: [
          nxt ? h('button.btn.block', { onclick: () => App.go('path', nxt.id) }, '▶️ Bài tiếp theo: ' + nxt.title) : null,
          h('button.btn.ghost.block', { onclick: () => App.go('learn', node.id) }, '🔁 Học lại bài này'),
          h('button.btn.ghost.block', { onclick: () => App.go('path') }, '🗺️ Về lộ trình')
        ]
      });
      UI.celebrate(ev);
    }
  }
});

App.register('check', {
  render(root, params) {
    const { h, clear } = U;
    const p = Store.P();
    const id = params[0] || '';
    let words = [], grammars = [], kanji = [], kana = [], kanaWords = [], n, pass, title, node = null, stageKey = null, stage = null;
    if (id.startsWith('testout-')) {
      stageKey = id.slice(8);
      stage = D.STAGES.find(s => s.key === stageKey);
      if (!stage) { root.appendChild(UI.empty('Không tìm thấy bài kiểm tra.')); return; }
      if (stage.lv === 0) { kana = D.kana; kanaWords = D.kanaGroups.flatMap(g => g.words); }
      else { words = D.words.filter(w => w.lv === stage.lv); grammars = D.grammar.filter(g => g.lv === stage.lv); kanji = D.kanji.filter(k => k.lv === stage.lv); }
      n = 30; pass = 0.85; title = 'Kiểm tra vượt cấp · ' + stage.title;
    } else {
      node = D.nodeById[id];
      if (!node || (node.type !== 'check' && node.type !== 'final')) { root.appendChild(UI.empty('Không tìm thấy bài kiểm tra.')); return; }
      stage = D.STAGES[node.stage];
      words = D.nodeWords(node); grammars = D.nodeGrammar(node); kanji = D.nodeKanji(node); kana = D.nodeKana(node); kanaWords = D.nodeKanaWords(node);
      n = node.type === 'final' ? 30 : 20; pass = stage.lv === 0 ? 0.8 : 0.7; title = node.title;
    }
    intro();
    function intro() {
      clear(root);
      root.appendChild(h('div.card.center.page-enter',
        FX.mascot('think', 'lg'),
        h('h2', title),
        h('p', { style: { fontWeight: 500 } }, kana.length ? `${n} câu: đọc kana, nghe chọn chữ, đọc từ và gõ romaji.` : `${n} câu trộn từ vựng, nghe, kanji, điền câu${grammars.length ? ' và ngữ pháp' : ''}.`),
        h('div.row', { style: { justifyContent: 'center' } }, h('span.pill.info', `Đạt: từ ${Math.round(pass * 100)}%`), kana.length ? h('span.pill', `${kana.length} chữ kana`) : h('span.pill', `${words.length} từ`), kanji.length ? h('span.pill', `${kanji.length} kanji`) : null, grammars.length ? h('span.pill', `${grammars.length} điểm ngữ pháp`) : null),
        stageKey ? h('p.small.muted', { style: { fontWeight: 500 } }, 'Qua bài này, cả chặng được đánh dấu hoàn thành và nội dung được đưa vào ôn tập với lịch giãn dài.') : null,
        h('div.col.mt', h('button.btn.block', { onclick: start }, '📝 Bắt đầu'), UI.backBtn('path'))));
    }
    function start() {
      clear(root);
      const qs = Q.mixedQuiz(words, grammars, n, Date.now(), { kanji, kana, kanaWords });
      const run = R.runner(root, { questions: qs, onFinish: finish, onExit: () => App.go('path') });
      root._cleanup = run.cleanup;
    }
    function finish(res) {
      const ok = res.acc >= pass;
      const st = res.acc >= 0.95 ? 3 : res.acc >= 0.85 ? 2 : 1;
      let xp = ok ? (n >= 30 ? 40 : 20) : 5;
      for (const [wid, r] of Object.entries(res.perWord)) if (r.bad && p.cards[wid]) p.cards[wid] = SRS.grade(p.cards[wid], 1);
      if (ok && node) {
        const prev = p.nodes[node.id] || {};
        p.nodes[node.id] = { done: true, stars: Math.max(prev.stars || 0, st), best: Math.max(prev.best || 0, res.acc), at: Date.now() };
      }
      if (ok && stageKey) {
        p.testOut[stageKey] = Date.now();
        for (const nd of stage.nodes) if (!D.isDone(p, nd.id)) p.nodes[nd.id] = { done: true, stars: 1, best: res.acc, at: Date.now(), skipped: true };
        let added = 0;
        for (const it of [...words, ...kanji, ...kana]) if (!p.cards[it.id]) { p.cards[it.id] = SRS.known(); added++; }
        xp += 30;
        FX.toast(`⚡ Đã vượt cấp! Thêm ${added} mục vào ôn tập giãn dài.`);
      }
      p.checks[id] = Math.max(p.checks[id] || 0, res.acc);
      if (ok) { const d = Store.dayRec(p); d.lessons = (d.lessons || 0) + 1; if (res.acc === 1) d.perfect = (d.perfect || 0) + 1; }
      Store.save(true);
      const ev = Store.addXP(xp);
      R.resultScreen(root, res, {
        xp,
        title: ok ? 'Qua bài kiểm tra!' : 'Chưa đạt, ôn thêm chút nhé',
        hideStars: !ok,
        extra: h('div.card' + (ok ? '.tint-leaf' : '.tint-ao'), h('b', ok ? `Đạt ${Math.round(res.acc * 100)}% (yêu cầu ${Math.round(pass * 100)}%)` : `Được ${Math.round(res.acc * 100)}%, cần ${Math.round(pass * 100)}% để qua`), h('div.small.muted', { style: { fontWeight: 500 } }, ok ? 'Mục làm sai đã được đưa vào ôn lại hôm nay.' : 'Ôn lại thẻ và xem lại bài, rồi thử lại.')),
        buttons: [
          ok && node && D.nextNode(node) ? h('button.btn.block', { onclick: () => App.go('path', D.nextNode(node).id) }, '▶️ Tiếp tục lộ trình') : null,
          !ok ? h('button.btn.block', { onclick: intro }, '🔁 Làm lại') : null,
          h('button.btn.ghost.block', { onclick: () => App.go('review') }, '🃏 Ôn thẻ'),
          h('button.btn.ghost.block', { onclick: () => App.go('path') }, '🗺️ Về lộ trình')
        ]
      });
      UI.celebrate(ev);
    }
  }
});
