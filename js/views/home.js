App.register('home', {
  render(root) {
    const { h } = U;
    const p = Store.P();
    const hr = new Date().getHours();
    const greet = hr < 11 ? ['おはようございます', 'Chào buổi sáng'] : hr < 18 ? ['こんにちは', 'Chào buổi chiều'] : ['こんばんは', 'Chào buổi tối'];
    const due = D.dueCards(p).length;
    const cur = D.currentNode(p);
    const sv = Store.streakView(p);
    const today = Store.todayXP(p);
    const msgs = [
      'Mỗi ngày một chút, N3 sẽ tới thôi.',
      sv.today ? `Giữ lửa ${sv.n} ngày rồi, rất đều.` : 'Học 5 phút thôi là giữ được chuỗi ngày.',
      due ? `Có ${due} thẻ đang chờ ôn.` : 'Thẻ ôn đã sạch, học bài mới nhé.',
      'がんばりましょう！ Cùng cố gắng nào.'
    ];
    root.appendChild(h('div.hero',
      FX.mascot(today >= p.goal ? 'cheer' : sv.today ? 'happy' : 'think'),
      h('div.bubble.grow', h('div.jp', greet[0]), h('div', `${greet[1]}, ${U.short(p.name)}! ${U.pick(msgs)}`))));

    const goalPct = today / p.goal;
    root.appendChild(h('div.card.mt',
      h('div.row.between', h('b', '🎯 Mục tiêu hôm nay'), h('span.small.muted', { style: { fontWeight: 600 } }, `${today} / ${p.goal} XP`)),
      h('div.mt', UI.progress(goalPct, goalPct >= 1 ? '' : 'ao'))));

    const streak = UI.streakCard(p, true);
    streak.classList.add('card', 'mt');
    root.appendChild(streak);

    const qs = Store.quests(p);
    const qDone = qs.filter(q => q.done).length;
    root.appendChild(h('div.card.mt',
      h('div.row.between.mb', h('b', 'Nhiệm vụ hôm nay'), h('span.small.muted', { style: { fontWeight: 600 } }, `${qDone}/${qs.length} · mỗi nhiệm vụ +${qs[0] ? qs[0].xp : 10} XP`)),
      UI.questList(qs)));
    Store.save();

    const examDate = Store.settings().examDate || U.nextJlpt();
    if (examDate) {
      const left = U.daysBetween(U.dayKey(), examDate);
      const mine = !!Store.settings().examDate;
      if (left >= 0) root.appendChild(h('div.card.tint-gold.mt', { style: { background: 'linear-gradient(135deg,var(--card),var(--gold-l))' } }, h('div.row', h('span', { style: { fontSize: '34px' } }, '⏳'), h('div.grow',
        h('b', left === 0 ? 'Hôm nay là ngày thi JLPT. Bình tĩnh, tự tin nhé!' : `Còn ${left} ngày tới ${mine ? 'ngày thi của bạn' : 'kỳ thi JLPT gần nhất'}`),
        h('div.small.muted', { style: { fontWeight: 500 } }, 'Ngày ' + examDate.split('-').reverse().join('/') + (mine ? '' : ' · JLPT thi Chủ nhật đầu tiên của tháng 7 và tháng 12. Đặt ngày thi của bạn trong Cài đặt.'))))));
    }

    root.appendChild(h('div.sec-title', '✨ Hôm nay học gì?'));
    const lv = D.currentLevel(p);
    root.appendChild(h('div.col',
      h('button.action', { onclick: () => App.go('review') },
        h('span.ai.sky', '🃏'), h('div', h('b', 'Ôn thẻ đến hạn'), h('span.sub', due ? 'Từ vựng, kanji, kana đến lúc sắp quên' : 'Không có thẻ đến hạn')),
        due ? h('span.cnt', due) : h('span.pill.ok', 'Xong ✓')),
      cur ? h('button.action', { onclick: () => App.go('path', cur.id) },
        h('span.ai.ao.jp', cur.type === 'kanji' ? cur.kanji[0] : cur.emo || '📘'), h('div', h('b', 'Học tiếp: ' + cur.title), h('span.sub', nodeSub(cur))), h('span.go', Icon.svg('chevron'))) : null,
      lv === 0 ? h('button.action', { onclick: () => App.go('kana') },
        h('span.ai.leaf.jp', 'あ'), h('div', h('b', 'Bảng chữ cái và luyện nhanh'), h('span.sub', 'Xem thứ tự nét, nghe đọc, luyện cặp chữ dễ nhầm'))) : h('button.action', { onclick: () => App.go('drill', 'listen' + lv) },
        h('span.ai.leaf', '🎧'), h('div', h('b', 'Thử thách nghe 5 phút'), h('span.sub', `Hội thoại N${lv}, chấm ngay`))),
      h('button.action', { onclick: () => App.go('speak') },
        h('span.ai.clay', '🎤'), h('div', h('b', 'Luyện nói & shadowing'), h('span.sub', 'App nghe và chấm độ rõ từng âm'))),
      h('button.action', { onclick: () => App.go('exams') },
        h('span.ai.indigo', '📝'), h('div', h('b', 'Thi thử JLPT'), h('span.sub', 'Đề N5, N4, N3 theo cấu trúc đề thật, câu hỏi đổi mỗi lần')))));

    const tip = JA.tips[U.hash(U.dayKey()) % JA.tips.length];
    root.appendChild(h('div.sec-title', '💡 Mẹo học hôm nay'));
    root.appendChild(h('div.card.tint-clay', h('div.tip-card', h('span.te.jp', tip[0]), h('div', h('b', tip[1]), h('p', tip[2])))));

    const count = pre => Object.keys(p.cards).filter(id => pre === 'w' ? id.includes('|') : id.startsWith(pre)).length;
    const best = Math.max(0, ...p.exams.map(e => e.total || 0));
    root.appendChild(h('div.stat-row.mt2',
      h('div.stat.ao', h('b', count('w')), h('span', 'Từ đã học')),
      h('div.stat.indigo', h('b', count('k:')), h('span', 'Kanji đã học')),
      h('div.stat.leaf', h('b', lv === 0 ? count('a:') + '/' + D.kana.filter(k => !/^\(/.test(k.ro)).length : (best || '–')), h('span', lv === 0 ? 'Chữ kana' : 'Điểm thi thử cao nhất'))));

    function nodeSub(n) {
      if (n.type === 'unit') return `${n.words.length} từ mới · khoảng 8 phút`;
      if (n.type === 'kana') return `${D.groupById[n.gid].items.length} chữ mới · thứ tự nét, cách đọc, bài luyện`;
      if (n.type === 'kanji') return `${n.kanji.length} chữ kanji qua Hán Việt và từ ví dụ`;
      if (n.type === 'grammar') return 'Ngữ pháp · giải thích tiếng Việt + bài tập';
      if (n.type === 'check') return 'Bài kiểm tra nhỏ · 20 câu';
      return 'Bài thi cuối chặng · 30 câu';
    }
  }
});
