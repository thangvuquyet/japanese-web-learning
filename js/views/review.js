App.register('review', {
  render(root) {
    const { h, clear } = U;
    const p = Store.P();
    let queue = [], stats = { 1: 0, 2: 0, 3: 0, 4: 0 }, startAt = 0, keyH = null, owed = 0;
    const kindOf = id => id.startsWith('k:') ? 'kanji' : id.startsWith('a:') ? 'kana' : 'word';
    overview();
    return () => { if (keyH) document.removeEventListener('keydown', keyH); settle(); };

    function settle() {
      if (!owed) return;
      Store.addMinutes(Math.max(1, Math.round((Date.now() - startAt) / 60000)));
      UI.award(owed);
      owed = 0;
    }
    function overview() {
      if (keyH) { document.removeEventListener('keydown', keyH); keyH = null; }
      settle();
      clear(root);
      const due = D.dueCards(p);
      const counts = { new: 0, learning: 0, young: 0, mature: 0 };
      const by = { word: 0, kanji: 0, kana: 0 };
      for (const [id, c] of Object.entries(p.cards)) { if (!D.item(id)) continue; counts[SRS.bucket(c)]++; by[kindOf(id)]++; }
      const dueBy = { word: 0, kanji: 0, kana: 0 };
      due.forEach(id => dueBy[kindOf(id)]++);
      const total = by.word + by.kanji + by.kana;
      const soon = Object.values(p.cards).filter(c => c.due > Date.now() && c.due < Date.now() + 86400000).length;
      const missN = Store.missList(p).length;
      root.append(
        UI.pageTitle('🃏', 'Ôn thẻ thông minh'),
        h('div.hero', FX.mascot(due.length ? 'think' : 'happy'), h('div.bubble.grow',
          due.length ? h('div', h('b', `${due.length} thẻ`), ' đang chờ ôn. Ôn đúng lúc sắp quên giúp nhớ lâu gấp nhiều lần.') : h('div', total ? 'Hết thẻ đến hạn rồi. Ngày mai quay lại nhé.' : 'Chưa có thẻ nào. Học bài đầu tiên trong Lộ trình để có thẻ ôn.'),
          due.length ? h('div.small.muted', `Từ vựng ${dueBy.word} · Kanji ${dueBy.kanji} · Kana ${dueBy.kana}`) : null,
          soon ? h('div.small.muted', `${soon} thẻ sẽ đến hạn trong 24 giờ tới`) : null)),
        h('div.stat-row.mt',
          h('div.stat.ao', h('b', counts.learning), h('span', 'Đang học')),
          h('div.stat.gold', h('b', counts.young), h('span', 'Đang nhớ')),
          h('div.stat.leaf', h('b', counts.mature), h('span', 'Nhớ chắc (≥21 ngày)'))),
        total ? h('div.card.mt', h('div.small', { style: { fontWeight: 600, marginBottom: '6px' } }, `Bộ ôn có ${by.word} từ, ${by.kanji} kanji, ${by.kana} chữ kana`), h('div.progress', h('i', { style: { width: (total ? counts.mature / total * 100 : 0) + '%' } })), h('div.small.muted', { style: { fontWeight: 500, marginTop: '6px' } }, 'Thanh xanh: tỷ lệ thẻ đã nhớ chắc')) : '',
        h('div.col.mt',
          due.length ? h('button.btn.block', { onclick: () => start(due) }, `▶️ Bắt đầu ôn ${Math.min(due.length, 150)} thẻ`) : null,
          missN >= 3 ? h('button.btn.ghost.block', { onclick: mistakes }, `🎯 Luyện ${Math.min(missN, 15)} mục hay làm sai`) : null,
          total >= 4 ? h('button.btn.ghost.block', { onclick: freePractice }, '🎲 Luyện ngẫu nhiên 15 mục đã học') : null,
          !total ? h('button.btn.block', { onclick: () => App.go('path') }, '🗺️ Đến lộ trình') : null),
        h('div.card.tint-indigo.mt', h('div.tip-card', h('span.te', '🧠'), h('div', h('b', 'Cách chấm thẻ'), h('p', '😵 Quên: không nhớ ra · 😅 Khó: nhớ nhưng chật vật · 🙂 Được: nhớ ra bình thường · 😎 Dễ: nhớ ngay. Hãy trung thực, thuật toán FSRS sẽ tự xếp lịch tối ưu.')))));
    }
    function split(ids) {
      const items = ids.map(D.item).filter(Boolean);
      return { words: items.filter(x => x.kind === 'word'), kanji: items.filter(x => x.kind === 'kanji'), kana: items.filter(x => x.kind === 'kana') };
    }
    function quizRun(ids, n, after) {
      clear(root);
      const sp = split(ids);
      const qs = Q.mixedQuiz(sp.words, [], n, Date.now(), { kanji: sp.kanji, kana: sp.kana, kanaWords: [] });
      const run = R.runner(root, { questions: qs, onExit: overview, onFinish: after });
      root._cleanup = run.cleanup;
    }
    function mistakes() {
      const ids = Store.missList(p).slice(0, 15);
      quizRun(ids, Math.max(8, Math.min(20, ids.length * 2)), res => {
        for (const [wid, r] of Object.entries(res.perWord)) if (r.bad && p.cards[wid]) p.cards[wid] = SRS.grade(p.cards[wid], 1);
        Store.save(true);
        const xp = 6 + Math.round(res.acc * 12);
        const ev = Store.addXP(xp);
        const left = Store.missList(p).length;
        R.resultScreen(root, res, { xp, title: res.acc >= 0.9 ? 'Sửa lỗi xong!' : 'Đã luyện lại lỗi sai', extra: h('div.card.tint-leaf', h('b', left ? `Còn ${left} mục trong danh sách hay sai` : 'Danh sách hay sai đã trống'), h('div.small.muted', { style: { fontWeight: 500 } }, 'Mỗi lần trả lời đúng ngay, mục đó được gỡ bớt khỏi danh sách.')), buttons: [h('button.btn.block', { onclick: overview }, '← Quay lại')] });
        UI.celebrate(ev);
      });
    }
    function freePractice() {
      const ids = U.sample(Object.keys(p.cards).filter(id => D.item(id)), 15);
      quizRun(ids, 15, res => {
        const xp = 5 + Math.round(res.acc * 10);
        const ev = Store.addXP(xp);
        R.resultScreen(root, res, { xp, buttons: [h('button.btn.block', { onclick: overview }, '← Quay lại')] });
        UI.celebrate(ev);
      });
    }
    function start(ids) {
      queue = ids.slice(0, 150);
      stats = { 1: 0, 2: 0, 3: 0, 4: 0 };
      startAt = Date.now();
      next();
    }
    function faces(id, it, reverse) {
      const kind = it.kind;
      if (kind === 'kana') {
        return [
          [h('div.big-kana.jp', it.ch), h('div.small.muted', { style: { fontWeight: 600 } }, 'Đọc chữ này thế nào?')],
          [h('div.big-kana.jp', it.ch), h('div.row', { style: { justifyContent: 'center' } }, h('span.kana-ro', it.ro), UI.audioBtn(it.ch, { sm: true })), it.tip ? h('div.small.muted', it.tip) : null],
          it.ch
        ];
      }
      if (kind === 'kanji') {
        const ws = D.wordsOfKanji(it.ch, 2);
        return [
          reverse ? [h('div.kanji-hv', it.hv.toUpperCase()), h('div.vi', it.vi), h('div.small.muted', { style: { fontWeight: 600 } }, 'Chữ kanji nào?')] : [h('div.big-kana.jp', it.ch), h('div.small.muted', { style: { fontWeight: 600 } }, 'Hán Việt, nghĩa và cách đọc?')],
          [h('div.big-kana.jp.sm', it.ch), h('div.kanji-hv', it.hv.toUpperCase()), h('div.vi', it.vi), h('div.kread', it.on.length ? h('div', h('span.pill.info', 'On'), h('span.jp', it.on.join('・'))) : null, it.kun.length ? h('div', h('span.pill', 'Kun'), h('span.jp', it.kun.join('・'))) : null), ...ws.map(w => h('div.small.jp', U.ruby(w.furi), ' · ', w.vi))],
          ws[0] ? ws[0].kana : null
        ];
      }
      const ex = D.examplesFor(it, 1)[0];
      return [
        reverse ? [it.emo ? h('div.emo', it.emo) : null, h('div.vi', { style: { fontSize: '26px' } }, it.vi), h('div.small.muted', { style: { fontWeight: 600 } }, 'Tiếng Nhật là gì?')] : [UI.hz(it.jp), U.hasKanji(it.jp) ? null : UI.audioBtn(it.kana), h('div.small.muted', { style: { fontWeight: 600 } }, U.hasKanji(it.jp) ? 'Đọc thế nào, nghĩa là gì?' : 'Nghĩa là gì?')],
        [it.emo ? h('div.emo', { style: { fontSize: '34px' } }, it.emo) : null, UI.hz(it.jp, it.jp.length > 3 ? 'sm' : 'md'),
          h('div.row', { style: { justifyContent: 'center' } }, it.kana !== it.jp ? h('span.py.jp', it.kana) : null, Store.settings().showRo ? h('span.ro', it.ro) : null, UI.audioBtn(it.kana, { sm: true })),
          it.hv && Store.settings().showHv ? h('div.hv', it.hv.toUpperCase()) : null,
          h('div.vi', it.vi),
          ex ? h('div.small.jp', { style: { fontSize: '17px' } }, U.ruby(ex.src)) : null,
          ex ? h('div.small.muted', { style: { fontWeight: 500 } }, ex.vi) : null],
        it.kana
      ];
    }
    function next() {
      if (keyH) { document.removeEventListener('keydown', keyH); keyH = null; }
      if (!queue.length) return done();
      const id = queue[0];
      const it = D.item(id);
      const card = p.cards[id];
      if (!it || !card) { queue.shift(); return next(); }
      clear(root);
      const reverse = it.kind !== 'kana' && card.reps >= 3 && U.hash(id + card.reps) % 10 < 3;
      const [frontKids, backKids, say] = faces(id, it, reverse);
      const totalLeft = queue.length;
      const flash = h('div.flash');
      flash.appendChild(h('div.flash-inner', h('div.flash-face.front', frontKids), h('div.flash-face.back', backKids)));
      const reveal = h('button.btn.block.mt', { style: { maxWidth: '460px', margin: '16px auto 0', display: 'flex' }, onclick: flip }, '👀 Hiện đáp án');
      const grades = h('div.grade-row.hidden');
      const pv = SRS.preview(card);
      [[1, '😵 Quên', 'g1'], [2, '😅 Khó', 'g2'], [3, '🙂 Được', 'g3'], [4, '😎 Dễ', 'g4']].forEach(([g, label, cls]) => {
        grades.appendChild(h('button.grade.' + cls, { onclick: () => rate(g) }, label, h('small', U.fmtInterval(pv[g]))));
      });
      const sayBox = h('div.review-say.hidden');
      if (it.kind === 'word' && Pron.enabled()) sayBox.appendChild(h('button.btn.ghost.sm', { onclick: () => { const m = Pron.mic({ src: it.furi, compact: true, hint: 'Đọc to từ này', play: () => Speech.speak(it.kana) }); sayBox.replaceChildren(m); m.start(); } }, '🎤 Đọc thử từ này'));
      root.append(
        h('div.quiz-top', h('button.btn.ghost.icon.sm', { onclick: overview, title: 'Dừng ôn, giữ kết quả các thẻ đã chấm', 'aria-label': 'Dừng ôn' }, '✕'), UI.progress(1 - totalLeft / (totalLeft + stats[1] + stats[2] + stats[3] + stats[4] || 1), 'indigo'), h('span.combo', `${totalLeft} thẻ`)),
        flash, reveal, grades, sayBox,
        h('p.center.small.muted', { style: { fontWeight: 500 } }, 'Phím tắt: ', h('span.kbd', 'Space'), ' lật · ', h('span.kbd', '1–4'), ' chấm'));
      let flipped = false;
      function flip() {
        if (flipped) return; flipped = true;
        flash.classList.add('flipped'); FX.sfx.flip();
        reveal.classList.add('hidden'); grades.classList.remove('hidden'); sayBox.classList.remove('hidden');
        if (say && Store.settings().autoplay) setTimeout(() => Speech.speak(say), 300);
      }
      function rate(g) {
        if (!flipped) return;
        const now = Date.now();
        p.cards[id] = SRS.grade(card, g, now);
        stats[g]++;
        p.stats.reviews++;
        const d = Store.dayRec(p);
        d.reviews = (d.reviews || 0) + 1;
        if (it.kind !== 'word') d.kreviews = (d.kreviews || 0) + 1;
        Store.noteMiss(id, g >= 3);
        queue.shift();
        if (p.cards[id].due - now < 20 * 60000) queue.splice(Math.min(queue.length, 3 + Math.floor(Math.random() * 4)), 0, id);
        owed++;
        Store.save();
        if (g >= 3) FX.sfx.ok(); else FX.sfx.tap();
        next();
      }
      keyH = e => {
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); }
        else if (/^[1-4]$/.test(e.key)) rate(+e.key);
      };
      document.addEventListener('keydown', keyH);
    }
    function done() {
      if (keyH) { document.removeEventListener('keydown', keyH); keyH = null; }
      const n = stats[1] + stats[2] + stats[3] + stats[4];
      Store.addMinutes(Math.max(1, Math.round((Date.now() - startAt) / 60000)));
      const ev = Store.addXP(owed + 5);
      owed = 0;
      clear(root);
      R.resultScreen(root, { acc: n ? (stats[3] + stats[4]) / n : 1, secs: Math.round((Date.now() - startAt) / 1000) }, {
        xp: n + 5, title: 'Ôn xong rồi!', hideStars: true,
        extra: h('div.grid4', [[1, '😵'], [2, '😅'], [3, '🙂'], [4, '😎']].map(([g, e]) => h('div.stat', h('b', e + ' ' + stats[g]), h('span', ['', 'Quên', 'Khó', 'Được', 'Dễ'][g])))),
        buttons: [h('button.btn.block', { onclick: () => App.go('path') }, '🗺️ Học bài mới'), h('button.btn.ghost.block', { onclick: () => App.go('home') }, '🏠 Trang chủ')]
      });
      UI.celebrate(ev);
    }
  }
});
