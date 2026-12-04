App.register('speak', {
  render(root) {
    const { h, clear } = U;
    const p = Store.P();
    let tab = 'read', lv = Math.max(3, D.currentLevel(p) || 5);
    root.appendChild(UI.pageTitle('🎤', 'Luyện nói'));
    if (!Speech.canListen()) root.appendChild(h('div.card.tint-gold', h('b', 'Trình duyệt này chưa nhận dạng được giọng nói.'), h('div.small', 'Hãy mở bằng Chrome hoặc Edge trên máy tính, cho phép micro. Bạn vẫn nghe mẫu và tự đọc theo được.')));
    const tabs = h('div.tabs');
    const lvRow = h('div.row.wrap.mt');
    const body = h('div.mt');
    root.append(tabs, lvRow, body);
    function paintTabs() {
      clear(tabs);
      [['read', '🗣️ Đọc to'], ['shadow', '🎧 Shadowing'], ['talk', '💬 Tự nói']].forEach(([v, l]) => tabs.appendChild(h('button' + (tab === v ? '.on' : ''), { onclick: () => { tab = v; Speech.stop(); paintTabs(); paint(); } }, l)));
      clear(lvRow);
      D.LEVELS.forEach(v => lvRow.appendChild(h('button.btn.sm' + (lv === v ? '.indigo' : '.ghost'), { onclick: () => { lv = v; paintTabs(); paint(); } }, 'N' + v)));
    }
    function paint() {
      clear(body);
      if (tab === 'read') readTab();
      else if (tab === 'shadow') shadowTab();
      else talkTab();
    }
    function readTab() {
      const pool = D.sentences.filter(s => s.lv === lv && s.text.length >= 5 && s.text.length <= 30);
      if (!pool.length) { body.appendChild(UI.empty('Chưa có câu luyện cho cấp này.')); return; }
      let s = U.pick(pool), paid = false;
      const card = h('div');
      body.append(h('p.small.muted', 'Nghe mẫu, đọc to theo, app đổi câu bạn đọc ra kana và chấm từng nhịp (mora): trường âm, âm ngắt っ, ん, âm đục. Đạt từ 70% được thưởng XP.'), card);
      const draw = () => {
        clear(card);
        paid = false;
        card.append(h('div.card.center',
          UI.audioBtn(s.text, { big: true }),
          h('div.row', { style: { justifyContent: 'center' } }, UI.audioBtn(s.text, { sm: true, rate: 0.7 }), h('span.small.muted', 'nghe chậm')),
          h('div.qsent.jp', U.ruby(s.src)),
          Store.settings().showRo ? h('div.pyl', U.romajiOf(s.src)) : null,
          h('div.qsub', s.vi),
          Pron.mic({ src: s.src, play: () => Speech.speak(s.text), onResult: res => { if (res.score >= 0.7 && !paid) { paid = true; UI.award(3); } } }),
          h('button.btn.ghost.block.mt', { onclick: () => { s = U.pick(pool); draw(); } }, 'Câu khác ➜')));
      };
      draw();
    }
    function shadowTab() {
      const items = ((JA.listen && JA.listen[lv]) || []).filter(x => x.d && Speech.parseDialog(x.d).length > 1);
      if (!items.length) { body.appendChild(UI.empty('Chưa có hội thoại cho cấp này.')); return; }
      let it = U.pick(items), i = 0;
      const card = h('div');
      body.append(h('p.small.muted', 'Nghe từng câu trong hội thoại, nói đè theo đúng nhịp và ngữ điệu. Lặp lại cả đoạn 3 lượt.'), card);
      const draw = () => {
        clear(card);
        const lines = Speech.parseDialog(it.d);
        const ln = lines[i];
        card.append(h('div.card',
          h('div.row', h('b', `Câu ${i + 1}/${lines.length}`), h('span.grow'), ln.who ? h('span.pill', ln.who === '男' ? 'Giọng nam' : 'Giọng nữ') : null),
          h('div.center', UI.audioBtn(() => [{ who: ln.who, text: U.plain(ln.text) }], { big: true })),
          h('div.qsent.jp.center', U.ruby(ln.text)),
          Pron.mic({ src: ln.text, play: () => Speech.speakLines([{ who: ln.who, text: U.plain(ln.text) }]), compact: true }),
          h('div.row.mt', i > 0 ? h('button.btn.ghost', { onclick: () => { i--; draw(); } }, '← Câu trước') : null, h('span.grow'),
            i < lines.length - 1 ? h('button.btn', { onclick: () => { i++; draw(); } }, 'Câu sau →') : h('button.btn', { onclick: () => { UI.award(4); it = U.pick(items); i = 0; draw(); } }, 'Xong đoạn này ✓')),
          it.vi ? h('details.mt', h('summary', 'Xem nghĩa cả đoạn'), h('p.small', it.vi)) : null));
        setTimeout(() => Speech.speakLines([{ who: ln.who, text: U.plain(ln.text) }]), 250);
      };
      draw();
    }
    function talkTab() {
      const tasks = (JA.speakTasks || []).filter(t => t.lv >= lv);
      if (!tasks.length) { body.appendChild(UI.empty('Chưa có đề nói cho cấp này.')); return; }
      tasks.forEach(t => {
        const out = h('div');
        const t0 = { at: 0 };
        body.appendChild(h('div.card',
          h('div.qsent.jp', U.ruby(t.q)), h('div.qsub', t.vi),
          Pron.mic({ continuous: true, hint: 'Bấm micro, nói 3–4 câu, bấm lần nữa để dừng', onStart: () => { t0.at = Date.now(); },
            custom: (r, box) => {
              const res = Pron.answerCheck({ keys: t.keys || [], min: t.min }, r.text, r.secs || (Date.now() - t0.at) / 1000);
              box.appendChild(Pron.answerView(res, r));
              if (res.passed >= 3) UI.award(5);
            } }),
          out,
          h('details.mt', h('summary', 'Câu trả lời mẫu'), h('p.jp', U.ruby(t.model)), h('div.row', UI.audioBtn(U.plain(t.model), { sm: true }), h('span.small.muted', 'Nghe câu mẫu')))));
      });
    }
    paintTabs(); paint();
    return () => Speech.stop();
  }
});
