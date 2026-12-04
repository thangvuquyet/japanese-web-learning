(() => {
  const { h, clear } = U;
  const ROWS = {
    h: ['あいうえお', 'かきくけこ', 'さしすせそ', 'たちつてと', 'なにぬねの', 'はひふへほ', 'まみむめも', 'や・ゆ・よ', 'らりるれろ', 'わ・・・を', 'ん'],
    k: ['アイウエオ', 'カキクケコ', 'サシスセソ', 'タチツテト', 'ナニヌネノ', 'ハヒフヘホ', 'マミムメモ', 'ヤ・ユ・ヨ', 'ラリルレロ', 'ワ・・・ヲ', 'ン']
  };
  const DAKU = { h: ['がぎぐげご', 'ざじずぜぞ', 'だぢづでど', 'ばびぶべぼ', 'ぱぴぷぺぽ'], k: ['ガギグゲゴ', 'ザジズゼゾ', 'ダヂヅデド', 'バビブベボ', 'パピプペポ'] };

  function kanaCard(k, opts = {}) {
    const box = h('div.writer-box.kana-box');
    const info = h('div.small.muted.center', '');
    const card = h('div.learn-card.kana-card',
      opts.head || null,
      box,
      h('div.row', { style: { justifyContent: 'center' } }, h('span.kana-ro', k.ro), UI.audioBtn(k.ch)),
      k.src ? h('div.hv', `Gốc chữ Hán: `, h('span.jp', k.src), ` (${k.hv})`) : null,
      k.tip ? h('div.kana-tip', k.tip) : null,
      info,
      h('div.row.wrap', { style: { justifyContent: 'center' } },
        h('button.btn.sky.sm', { onclick: () => ctl && ctl.play() }, '▶ Xem lại nét'),
        h('button.btn.ghost.sm', { onclick: () => ctl && ctl.trace() }, '✏️ Tô theo mẫu')),
      opts.foot || null);
    let ctl = null;
    const ch = [...k.ch];
    if (ch.length === 1) {
      setTimeout(async () => {
        ctl = await Strokes.mount(box, k.ch);
        if (!ctl) { box.appendChild(h('div.big-kana.jp', k.ch)); info.textContent = 'Cần Internet để xem thứ tự nét.'; }
        else info.textContent = `${ctl.count} nét`;
      }, 20);
    } else box.appendChild(h('div.big-kana.jp', k.ch));
    return card;
  }

  App.register('lesson', {
    render(root, params) {
      const p = Store.P();
      const node = D.nodeById[params[0]];
      if (!node || node.type !== 'kana') { root.appendChild(UI.empty('Không tìm thấy bài kana này.')); return; }
      const g = D.groupById[node.gid];
      const prevItems = D.kanaGroups.filter(x => x.s === g.s && x.idx < g.idx).flatMap(x => x.items);
      let k = -1;
      show();
      function show() {
        clear(root);
        const top = h('div.row', UI.backBtn('path', '✕ Thoát'), h('span.grow'), h('span.pill.info', g.title));
        if (k < 0) {
          root.append(top, h('div.card.center.page-enter',
            FX.mascot('happy', 'lg'),
            h('h2', g.title),
            h('div.kana-strip.jp', g.items.map(x => h('span', x.ch))),
            h('p', { style: { fontWeight: 500 } }, g.note),
            h('p.small.muted', 'Mỗi chữ: xem thứ tự nét, nghe cách đọc, đọc mẹo nhớ. Sau đó làm bài luyện.'),
            h('button.btn.block.mt', { onclick: () => { k = 0; show(); } }, 'Bắt đầu ➜')));
          return;
        }
        const it = g.items[k];
        root.append(top,
          h('div.learn-dots', g.items.map((_, i) => h('i' + (i < k ? '.done' : i === k ? '.on' : '')))),
          kanaCard(it, {
            foot: h('div.col.mt', { style: { width: '100%' } },
              h('button.btn.block', { onclick: () => { FX.sfx.flip(); if (k < g.items.length - 1) { k++; show(); } else words(); } }, k < g.items.length - 1 ? 'Tiếp theo ➜' : 'Đọc thử các từ ➜'),
              k > 0 ? h('button.btn.ghost.sm', { onclick: () => { k--; show(); } }, '← Trước') : null)
          }));
        if (Store.settings().autoplay) setTimeout(() => Speech.speak(it.ch), 350);
      }
      function words() {
        clear(root);
        root.append(h('div.row', UI.backBtn('path', '✕ Thoát'), h('span.grow')),
          h('div.card.page-enter',
            h('h2', 'Đọc thử những từ này'),
            h('p.small.muted', 'Che phần romaji, tự đọc rồi bấm loa để nghe lại.'),
            h('div.list', g.words.map(wd => h('div.li', h('span.lz.jp', wd.t), h('div.lm', h('b', wd.ro), h('span', wd.vi)), UI.audioBtn(wd.t.replace(/ /g, ''), { sm: true })))),
            h('button.btn.block.mt', { onclick: quiz }, '🎯 Làm bài luyện')));
      }
      function quiz() {
        clear(root);
        const run = R.runner(root, { questions: Q.kanaQuiz(g.items, g.words, Date.now(), prevItems), onFinish: finish, onExit: () => App.go('path') });
        root._cleanup = run.cleanup;
      }
      function finish(res) {
        const st = res.acc >= 0.9 ? 3 : res.acc >= 0.7 ? 2 : 1;
        const prev = p.nodes[node.id] || {};
        p.nodes[node.id] = { done: true, stars: Math.max(prev.stars || 0, st), best: Math.max(prev.best || 0, res.acc), at: Date.now() };
        p.stats.lessons++;
        const d = Store.dayRec(p);
        d.lessons = (d.lessons || 0) + 1;
        if (res.acc === 1) { p.stats.perfect++; d.perfect = (d.perfect || 0) + 1; }
        for (const it of g.items) {
          if (/^\(/.test(it.ro)) continue;
          const pw = res.perWord[it.id] || { ok: 1, bad: 0 };
          const gr = pw.bad === 0 ? 3 : pw.bad === 1 ? 2 : 1;
          if (!p.cards[it.id]) p.cards[it.id] = SRS.introduce(null, gr);
          else if (pw.bad) p.cards[it.id] = SRS.grade(p.cards[it.id], 1);
        }
        p.stats.kana = Object.keys(p.cards).filter(x => x.startsWith('a:')).length;
        const xp = 10 + Math.round(res.acc * 10) + (prev.done ? 0 : 5);
        Store.save(true);
        const ev = Store.addXP(xp);
        const nxt = D.nextNode(node);
        R.resultScreen(root, res, {
          xp,
          extra: h('div.card.tint-leaf', h('b', `📥 ${g.items.length} chữ đã vào bộ ôn tập`), h('div.small.muted', { style: { fontWeight: 500 } }, 'Ôn kana mỗi ngày vài phút cho tới khi nhìn là đọc được ngay.')),
          buttons: [
            nxt ? h('button.btn.block', { onclick: () => App.go('path', nxt.id) }, '▶️ Bài tiếp theo: ' + nxt.title) : null,
            h('button.btn.ghost.block', { onclick: () => App.go('lesson', node.id) }, '🔁 Học lại bài này'),
            h('button.btn.ghost.block', { onclick: () => App.go('kana') }, '🔤 Bảng chữ cái')
          ]
        });
        UI.celebrate(ev);
      }
    }
  });

  App.register('kana', {
    render(root) {
      const p = Store.P();
      let script = 'h';
      root.appendChild(UI.pageTitle('🔤', 'Hiragana & Katakana'));
      const tabs = h('div.tabs');
      const body = h('div');
      root.append(tabs, body);
      function paintTabs() {
        clear(tabs);
        [['h', 'あ Hiragana'], ['k', 'ア Katakana']].forEach(([v, l]) => tabs.appendChild(h('button' + (script === v ? '.on' : ''), { onclick: () => { script = v; paintTabs(); paint(); } }, l)));
      }
      const cell = ch => {
        if (ch === '・') return h('span.kcell.empty');
        const k = D.kanaById['a:' + ch];
        if (!k) return h('span.kcell.empty');
        const known = !!p.cards[k.id];
        return h('button.kcell' + (known ? '.known' : ''), { onclick: () => open(k), title: k.ro }, h('b.jp', ch), h('small', k.ro));
      };
      function open(k) {
        FX.modal(kanaCard(k, { head: h('h2.center', k.s === 'h' ? 'Hiragana' : 'Katakana') }));
        Speech.speak(k.ch);
      }
      function paint() {
        clear(body);
        const all = D.kana.filter(k => k.s === script && !/^\(/.test(k.ro));
        const known = all.filter(k => p.cards[k.id]).length;
        body.append(
          h('div.card.tint-ao', h('div.row', h('div.grow', h('b', `Đã học ${known}/${all.length} chữ`), h('div.small.muted', { style: { fontWeight: 500 } }, 'Bấm vào chữ để xem thứ tự nét và nghe đọc. Chữ đã học có nền xanh.')), UI.ring(all.length ? known / all.length : 0, '#165E83', Math.round(known / Math.max(1, all.length) * 100) + '%'))),
          h('div.sec-title', 'Âm cơ bản'),
          h('div.kana-grid', ROWS[script].map(r => h('div.krow', [...r].map(cell)))),
          h('div.sec-title', 'Âm đục ゛ và bán đục ゜'),
          h('div.kana-grid', DAKU[script].map(r => h('div.krow', [...r].map(cell)))),
          h('div.sec-title', 'Âm ghép'),
          h('div.kana-yoon', D.kana.filter(k => k.s === script && k.ch.length === 2 && /[ゃゅょャュョ]$/.test(k.ch)).map(k => h('button.kcell.wide' + (p.cards[k.id] ? '.known' : ''), { onclick: () => open(k) }, h('b.jp', k.ch), h('small', k.ro)))),
          h('div.sec-title', 'Luyện tập nhanh'),
          h('div.grid2',
            h('button.tile', { onclick: () => drill('read') }, h('span.te', 'あ'), 'Nhìn chữ, chọn cách đọc', h('span.sub', '20 câu')),
            h('button.tile', { onclick: () => drill('listen') }, h('span.te', '🎧'), 'Nghe, chọn chữ', h('span.sub', '20 câu')),
            h('button.tile', { onclick: () => drill('type') }, h('span.te', '⌨️'), 'Đọc từ, gõ romaji', h('span.sub', '10 câu')),
            h('button.tile', { onclick: () => drill('confuse') }, h('span.te', '⚖️'), 'Cặp chữ dễ nhầm', h('span.sub', '16 câu'))));
      }
      function drill(kind) {
        const rnd = U.rng(Date.now());
        const learned = D.kana.filter(k => k.s === script && !/^\(/.test(k.ro) && p.cards[k.id]);
        const pool = learned.length >= 8 ? learned : D.kana.filter(k => k.s === script && !/^\(/.test(k.ro) && k.ch.length === 1);
        let qs = [];
        if (kind === 'read') qs = U.sample(pool, 20, rnd).map(k => Q.kanaRo(k, rnd));
        else if (kind === 'listen') qs = U.sample(pool, 20, rnd).map(k => Q.kanaListen(k, rnd));
        else if (kind === 'type') qs = U.sample(D.kanaGroups.filter(g => g.s === script).flatMap(g => g.words), 10, rnd).map(Q.kanaType);
        else {
          const set = (JA.kanaConfuse || []).filter(g => g.some(c => (script === 'h' ? U.isHira(c) : U.isKata(c)))).flat();
          qs = U.sample(set.map(c => D.kanaById['a:' + c]).filter(Boolean), 16, rnd).map(k => rnd() < 0.5 ? Q.kanaRo(k, rnd) : Q.roKana(k, rnd));
        }
        clear(root);
        const run = R.runner(root, {
          questions: qs.filter(Boolean), onExit: () => App.go('kana'), onFinish: res => {
            for (const [id, r] of Object.entries(res.perWord)) if (r.bad && p.cards[id]) p.cards[id] = SRS.grade(p.cards[id], 1);
            const xp = 5 + Math.round(res.acc * 10);
            Store.save(true);
            const ev = Store.addXP(xp);
            R.resultScreen(root, res, { xp, buttons: [h('button.btn.block', { onclick: () => drill(kind) }, '🔁 Làm lượt khác'), h('button.btn.ghost.block', { onclick: () => App.go('kana') }, '🔤 Về bảng chữ')] });
            UI.celebrate(ev);
          }
        });
        root._cleanup = run.cleanup;
      }
      paintTabs(); paint();
    }
  });
})();
