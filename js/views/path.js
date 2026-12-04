App.register('path', {
  render(root, params) {
    const { h } = U;
    const p = Store.P();
    const cur = D.currentNode(p);
    root.appendChild(UI.pageTitle('🗺️', 'Lộ trình: Kana → N5 → N4 → N3'));
    root.appendChild(h('div.legend', h('span', h('i.k'), 'Kana'), h('span', h('i.u'), 'Từ vựng'), h('span', h('i.j'), 'Kanji'), h('span', h('i.g'), 'Ngữ pháp'), h('span', h('i.c'), 'Kiểm tra'), h('span', h('i.f'), 'Thi cuối chặng')));
    root.appendChild(h('p.small.muted', { style: { marginTop: '6px' } }, 'Đi lần lượt từng bài. Bài sau mở khi xong bài trước. Đã biết sẵn một chặng thì làm bài kiểm tra vượt cấp để bỏ qua.'));
    let curEl = null;
    for (const st of D.STAGES) {
      if (!st.nodes.length) continue;
      const pr = D.stageProgress(p, st);
      const unlocked = D.stageUnlocked(p, st);
      root.appendChild(h('div.stage-head.' + st.cls,
        h('span.deco', st.deco),
        h('h2', st.title + (unlocked ? '' : ' 🔒')),
        h('p', st.sub),
        UI.progress(pr.pct),
        h('div.small', { style: { marginTop: '6px', fontWeight: 600 } }, `${pr.done}/${pr.total} bài`),
        h('div.stage-actions',
          st.id < 3 && !p.testOut[st.key] && !D.isDone(p, 'f' + st.id) ? h('button.btn.sm', { onclick: () => App.go('check', 'testout-' + st.key) }, '⚡ Kiểm tra vượt cấp') : null,
          p.testOut[st.key] ? h('span.pill.ok', '✓ Đã vượt cấp') : null)));
      const path = h('div.path');
      st.nodes.forEach((n, i) => {
        const done = D.isDone(p, n.id);
        const open = D.nodeUnlocked(p, n);
        const isCur = cur && cur.id === n.id;
        const x = Math.round(Math.sin(i * 0.9) * 80);
        const rec = p.nodes[n.id];
        const btn = h('button.node.' + n.type + (done ? '.done' : '') + (!open ? '.locked' : '') + (isCur ? '.current' : ''),
          { style: `--x:${x}px`, onclick: () => openNode(n), title: n.title, 'aria-label': n.title },
          glyph(n), done ? h('span.done-b', Icon.svg('check')) : null, !open ? h('span.lock', Icon.svg('lock')) : null);
        const wrapEl = h('div.node-wrap',
          isCur ? h('div.here', { style: `--x:${x}px` }, 'Học ở đây!') : null,
          btn,
          rec && rec.stars ? h('div.node-stars', { style: `--x:${x}px` }, '⭐'.repeat(rec.stars)) : h('div.node-label', { style: `--x:${x}px` }, short(n.title)));
        if (isCur) {
          curEl = wrapEl;
          const m = FX.mascot('happy', 'sm');
          m.classList.add('path-mascot');
          m.style.left = `calc(50% + ${x > 0 ? x - 128 : x + 62}px)`;
          wrapEl.appendChild(m);
        }
        path.appendChild(wrapEl);
      });
      root.appendChild(path);
    }
    const focus = params[0] ? D.nodeById[params[0]] : null;
    setTimeout(() => {
      if (focus) openNode(focus);
      if (curEl) curEl.scrollIntoView({ behavior: FX.motionOk() ? 'smooth' : 'auto', block: 'center' });
    }, 120);

    function glyph(n) {
      if (n.type === 'unit') { const w = D.byId[n.words[0]]; return h('span.jp', w ? [...w.jp.replace(/^〜/, '')][0] : '字'); }
      if (n.type === 'kana') return h('span.jp', n.emo);
      if (n.type === 'kanji') return h('span.jp', n.kanji[0]);
      if (n.type === 'grammar') return Icon.svg('blocks');
      if (n.type === 'check') return Icon.svg('exam');
      return h('span.jp', '試');
    }
    function short(t) { return t.length > 24 ? t.slice(0, 23) + '…' : t; }
    function preview(n) {
      if (n.type === 'unit') return h('div.row.wrap', { style: { justifyContent: 'center' } }, D.nodeWords(n).map(w => h('span.pill', { style: { fontSize: '15px' } }, h('span.jp', U.ruby(w.furi)), ' ', w.vi.split(/[,;]/)[0])));
      if (n.type === 'kana') { const g = D.groupById[n.gid]; return h('div', h('div.row.wrap', { style: { justifyContent: 'center' } }, g.items.map(k => h('span.pill', { style: { fontSize: '17px' } }, h('b.jp', k.ch), ' ', k.ro))), h('p.small.muted.center', g.note)); }
      if (n.type === 'kanji') return h('div.row.wrap', { style: { justifyContent: 'center' } }, D.nodeKanji(n).map(k => h('span.pill', { style: { fontSize: '16px' } }, h('b.jp', k.ch), ' ', k.hv.toUpperCase())));
      if (n.type === 'grammar') return h('p.center', { style: { fontWeight: 600 } }, h('span.jp', D.gById[n.gid].pattern));
      const ws = D.nodeWords(n), ks = D.nodeKanji(n), gs = D.nodeGrammar(n), kn = D.nodeKana(n);
      return h('p.center.muted', { style: { fontWeight: 500 } }, kn.length ? `Ôn lại ${kn.length} chữ kana và các từ đã đọc. Đạt từ 80% để qua.` : `Ôn lại ${ws.length} từ, ${ks.length} kanji và ${gs.length} điểm ngữ pháp. Đạt từ 70% để qua.`);
    }
    function openNode(n) {
      const open = D.nodeUnlocked(p, n);
      const rec = p.nodes[n.id];
      const kind = { unit: 'Từ vựng', kana: 'Bảng chữ cái', kanji: 'Kanji', grammar: 'Ngữ pháp', check: 'Kiểm tra nhỏ', final: 'Thi cuối chặng' }[n.type];
      FX.modal(close => h('div',
        h('div.center', h('div.jp', { style: { fontSize: '52px', animation: 'pop-in .4s' } }, n.type === 'kanji' ? n.kanji[0] : n.emo)),
        h('h2.center', n.title),
        h('div.center.mb', h('span.pill.info', kind), ' ', rec && rec.stars ? h('span.pill.ok', '⭐'.repeat(rec.stars) + (rec.best != null ? ` · ${Math.round(rec.best * 100)}%` : '')) : null),
        preview(n),
        !open ? h('p.center', { style: { fontWeight: 600, color: 'var(--ao-d)' } }, '🔒 Hoàn thành bài trước để mở khóa (hoặc bật "Mở khóa tất cả" trong Cài đặt).') : null,
        h('div.col.mt',
          open ? h('button.btn.block', {
            onclick: () => {
              close();
              if (n.type === 'unit') App.go('learn', n.id);
              else if (n.type === 'kana') App.go('lesson', n.id);
              else if (n.type === 'kanji') App.go('klesson', n.id);
              else if (n.type === 'grammar') App.go('grammar', n.gid);
              else App.go('check', n.id);
            }
          }, rec && rec.done ? '🔁 Học lại' : n.type === 'grammar' ? '📖 Học ngữ pháp' : n.type === 'check' || n.type === 'final' ? '📝 Làm bài kiểm tra' : '🚀 Bắt đầu học') : null)));
    }
  }
});
