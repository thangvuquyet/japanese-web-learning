(() => {
  const { h, clear } = U;
  function kanjiCard(k, head, foot) {
    const box = h('div.writer-box.kana-box');
    const info = h('div.small.muted.center', '');
    const ws = D.wordsOfKanji(k.ch, 4);
    let ctl = null;
    setTimeout(async () => {
      ctl = await Strokes.mount(box, k.ch);
      if (!ctl) { box.appendChild(h('div.big-kana.jp', k.ch)); info.textContent = 'Cần Internet để xem thứ tự nét.'; }
      else info.textContent = `${ctl.count} nét`;
    }, 20);
    return h('div.learn-card.kana-card',
      head || null,
      box, info,
      h('div.kanji-hv', k.hv.toUpperCase()),
      h('div.vi', k.vi),
      h('div.kread',
        k.on.length ? h('div', h('span.pill.info', 'Âm On'), h('span.jp', k.on.join('・'))) : null,
        k.kun.length ? h('div', h('span.pill', 'Âm Kun'), h('span.jp', k.kun.join('・'))) : null),
      ws.length ? h('div.list', { style: { width: '100%', textAlign: 'left' } }, ws.map(w => h('div.li', h('span.lz.jp', U.ruby(w.furi)), h('div.lm', h('span', w.vi)), UI.audioBtn(w.kana, { sm: true })))) : null,
      h('div.row.wrap', { style: { justifyContent: 'center' } }, h('button.btn.sky.sm', { onclick: () => ctl && ctl.play() }, '▶ Xem lại nét'), h('button.btn.ghost.sm', { onclick: () => ctl && ctl.trace() }, '✏️ Tô theo mẫu')),
      foot || null);
  }

  App.register('klesson', {
    render(root, params) {
      const p = Store.P();
      const node = D.nodeById[params[0]];
      if (!node || node.type !== 'kanji') { root.appendChild(UI.empty('Không tìm thấy bài kanji này.')); return; }
      const ks = D.nodeKanji(node);
      let k = 0;
      show();
      function show() {
        clear(root);
        const it = ks[k];
        root.append(h('div.row', UI.backBtn('path', '✕ Thoát'), h('span.grow'), h('span.pill.info', node.title)),
          h('div.learn-dots', ks.map((_, i) => h('i' + (i < k ? '.done' : i === k ? '.on' : '')))),
          kanjiCard(it, null, h('div.col.mt', { style: { width: '100%' } },
            h('button.btn.block', { onclick: () => { FX.sfx.flip(); if (k < ks.length - 1) { k++; show(); } else quiz(); } }, k < ks.length - 1 ? 'Tiếp theo ➜' : '🎯 Bắt đầu luyện tập'),
            k > 0 ? h('button.btn.ghost.sm', { onclick: () => { k--; show(); } }, '← Trước') : null)));
      }
      function quiz() {
        clear(root);
        const run = R.runner(root, { questions: Q.kanjiQuiz(ks, Date.now()), onFinish: finish, onExit: () => App.go('path') });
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
        for (const it of ks) {
          const pw = res.perWord[it.id] || { ok: 1, bad: 0 };
          const gr = pw.bad === 0 ? 3 : pw.bad === 1 ? 2 : 1;
          if (!p.cards[it.id]) p.cards[it.id] = SRS.introduce(null, gr);
          else if (pw.bad) p.cards[it.id] = SRS.grade(p.cards[it.id], 1);
        }
        const xp = 10 + Math.round(res.acc * 10) + (prev.done ? 0 : 5);
        Store.save(true);
        const ev = Store.addXP(xp);
        const nxt = D.nextNode(node);
        R.resultScreen(root, res, {
          xp,
          extra: h('div.card.tint-leaf', h('b', `📥 ${ks.length} chữ kanji đã vào bộ ôn tập`), h('div.small.muted', { style: { fontWeight: 500 } }, 'Nhớ kanji qua Hán Việt và qua từ chứa nó sẽ lâu hơn học riêng lẻ.')),
          buttons: [
            nxt ? h('button.btn.block', { onclick: () => App.go('path', nxt.id) }, '▶️ Bài tiếp theo: ' + nxt.title) : null,
            h('button.btn.ghost.block', { onclick: () => App.go('klesson', node.id) }, '🔁 Học lại bài này'),
            h('button.btn.ghost.block', { onclick: () => App.go('kanji') }, '漢 Bảng kanji')
          ]
        });
        UI.celebrate(ev);
      }
    }
  });

  App.register('kanji', {
    render(root) {
      const p = Store.P();
      let lv = 5, q = '';
      root.appendChild(UI.pageTitle('漢', 'Kanji theo cấp độ'));
      const tabs = h('div.tabs');
      const search = h('input.input', { placeholder: 'Tìm theo chữ, Hán Việt, nghĩa hoặc cách đọc…', oninput: U.debounce(e => { q = e.target.value.trim(); paint(); }, 200) });
      const body = h('div.mt');
      root.append(
        h('div.card.tint-ao', h('div.tip-card', h('span.te', '💡'), h('div', h('b', 'Hán Việt là lợi thế của người Việt'), h('p', 'Âm On của kanji thường gần âm Hán Việt: 学 HỌC → ガク, 国 QUỐC → コク, 新 TÂN → シン. Học kanji qua Hán Việt và qua từ chứa nó, không cần học thuộc từng âm riêng lẻ.')))),
        tabs, h('div.search', Icon.svg('search'), search), body,
        h('p.small.muted.mt', 'Thứ tự nét chữ: dữ liệu KanjiVG (Ulrich Apel, giấy phép CC BY-SA 3.0).'));
      function paintTabs() {
        clear(tabs);
        D.LEVELS.forEach(v => tabs.appendChild(h('button' + (lv === v ? '.on' : ''), { onclick: () => { lv = v; paintTabs(); paint(); } }, `N${v} · ${D.kanji.filter(k => k.lv === v).length} chữ`)));
      }
      function match(k) {
        if (!q) return true;
        const qq = U.viBase(q), kh = U.toHira(q);
        return k.ch === q || U.viBase(k.hv).includes(qq) || U.viBase(k.vi).includes(qq) || k.on.some(o => U.toHira(o) === kh) || k.kun.some(o => o.replace(/[.-]/g, '').startsWith(kh));
      }
      function paint() {
        clear(body);
        const ks = D.kanji.filter(k => (q ? true : k.lv === lv) && match(k));
        const known = ks.filter(k => p.cards[k.id]).length;
        body.append(h('div.small.muted', { style: { fontWeight: 600 } }, `${ks.length} chữ · đã học ${known}` + (q ? ' (tìm trong mọi cấp)' : '')),
          h('div.kanji-grid.mt', ks.map(k => h('button.kgrid' + (p.cards[k.id] ? '.known' : ''), { onclick: () => FX.modal(kanjiCard(k, h('h2.center', 'Kanji N' + k.lv))), title: k.vi }, h('b.jp', k.ch), h('small', k.hv.toUpperCase())))));
        if (!ks.length) body.appendChild(UI.empty('Không tìm thấy chữ nào.'));
      }
      paintTabs(); paint();
    }
  });
})();
