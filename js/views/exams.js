(() => {
  const { h, clear } = U;
  const PKEY = 'shiba-n3-exam-v1';
  const getProg = () => { try { return JSON.parse(localStorage.getItem(PKEY)); } catch (e) { return null; } };
  const setProg = v => { try { v ? localStorage.setItem(PKEY, JSON.stringify(v)) : localStorage.removeItem(PKEY); } catch (e) {} };

  App.register('exams', {
    render(root, params) {
      const p = Store.P();
      let lv = +(params[0] || Math.max(3, D.currentLevel(p) || 5));
      root.appendChild(UI.pageTitle('📝', 'Thi thử JLPT'));
      const prog = getProg();
      if (prog && prog.pid === p.id) root.appendChild(h('div.card.tint-gold.mb', { style: { background: 'linear-gradient(135deg,var(--card),var(--gold-l))' } },
        h('div.row', h('span', { style: { fontSize: '30px' } }, '⏸️'), h('div.grow', h('b', `Đang làm dở: N${prog.level} · Đề ${prog.no}${prog.mini ? ' (rút gọn)' : ''}`), h('div.small.muted', { style: { fontWeight: 500 } }, `Đã trả lời ${Object.keys(prog.answers || {}).length} câu · còn ${U.fmtDur(prog.left)}`)),
          h('button.btn.sm', { onclick: () => App.go('exam', prog.level, prog.no) }, 'Làm tiếp'))));
      const tabs = h('div.tabs');
      const body = h('div');
      root.append(tabs, body);
      function paintTabs() {
        clear(tabs);
        D.LEVELS.forEach(v => tabs.appendChild(h('button' + (v === lv ? '.on' : ''), { onclick: () => { lv = v; paintTabs(); paint(); } }, `N${v} · ${Exam.COUNT} đề`)));
      }
      function paint() {
        clear(body);
        const conf = Exam.CONF[lv];
        const mine = p.exams.filter(e => e.level === lv);
        const best = mine.length ? Math.max(...mine.map(e => e.total)) : 0;
        const passN = U.uniq(mine.filter(e => e.pass).map(e => e.no)).length;
        const nQ = Object.values(conf.parts).flat().reduce((a, x) => a + x[1], 0);
        body.append(
          h('div.card.tint-ao', h('div.tip-card', h('span.te.jp', 'N' + lv), h('div',
            h('b', `${conf.name}: khoảng ${nQ} câu, ${conf.time.reduce((a, b) => a + b, 0)} phút (từ vựng ${conf.time[0]}′, ngữ pháp + đọc ${conf.time[1]}′, nghe ${conf.time[2]}′).`),
            h('p', `Đỗ khi tổng từ ${conf.pass}/180 và mỗi phần đạt điểm sàn (${conf.score.map((s, i) => s[1] + ' ≥ ' + conf.mins[i]).join(', ')}). Mỗi lần làm lại, câu hỏi được thay và xáo trộn. Bản rút gọn bằng khoảng một nửa đề.`)))),
          h('div.stat-row', h('div.stat.ao', h('b', mine.length), h('span', 'Lượt đã làm')), h('div.stat.leaf', h('b', best || '–'), h('span', 'Điểm cao nhất /180')), h('div.stat.gold', h('b', `${passN}/${Exam.COUNT}`), h('span', 'Đề đã đỗ'))),
          h('div.exam-grid', Array.from({ length: Exam.COUNT }, (_, i) => {
            const no = i + 1;
            const at = mine.filter(e => e.no === no);
            const b = at.length ? Math.max(...at.map(e => e.total)) : null;
            const ok = at.some(e => e.pass);
            return h('button.exam-card' + (ok ? '.pass' : b != null ? '.tried' : ''), { onclick: () => App.go('exam', lv, no) },
              h('span.en', 'Đề'), h('span.eno', no), h('span.es', b != null ? `${b}/180 · ${at.length} lần` : 'Chưa làm'));
          })),
          h('div.sec-title', '⚡ Luyện nhanh theo dạng bài'),
          h('div.grid2', [
            ['listen' + lv, '🎧', 'Nghe hiểu'], ['read' + lv, '📖', 'Đọc hiểu'],
            ['kanji' + lv, '漢', 'Đọc và viết kanji'], ['gram' + lv, '🧩', 'Ngữ pháp'], ['star' + lv, '★', 'Sắp xếp câu ★']
          ].map(([k, e, t]) => h('button.tile', { onclick: () => App.go('drill', k) }, h('span.te.jp', e), t, h('span.sub', '8 câu · chấm ngay')))),
          mine.length ? h('div.sec-title', '🗂️ Lịch sử làm bài') : null,
          mine.length ? h('div.card', h('table.simple', h('tr', ...['Ngày', 'Đề', ...conf.score.map(s => s[0] === 'LR' ? 'Ngôn ngữ+Đọc' : s[0] === 'V' ? 'Ngôn ngữ' : s[0] === 'R' ? 'Đọc' : 'Nghe'), 'Tổng', ''].map(t => h('th', t))),
            ...mine.slice().reverse().slice(0, 15).map(e => h('tr', h('td', U.fmtDate(e.date)), h('td', e.no + (e.mini ? '′' : '')), ...e.parts.map(x => h('td', x.pts)), h('td', h('b', { style: { color: e.pass ? 'var(--leaf-d)' : 'var(--ao-d)' } }, e.total)),
              h('td', h('button.btn.ghost.sm', { onclick: () => App.go('examreview', p.exams.indexOf(e)) }, 'Xem')))))) : null);
      }
      paintTabs(); paint();
    }
  });

  App.register('exam', {
    render(root, params) {
      const p = Store.P();
      const level = +params[0], no = +params[1];
      if (!Exam.CONF[level] || !(no >= 1 && no <= Exam.COUNT)) { root.appendChild(UI.empty('Không tìm thấy đề.')); return; }
      const prog = getProg();
      const resume = prog && prog.pid === p.id && prog.level === level && prog.no === no ? prog : null;
      let mini = resume ? !!resume.mini : false;
      let attempt = resume ? resume.attempt : p.exams.filter(e => e.level === level && e.no === no).length;
      let exam = Exam.build(level, no, attempt, mini);
      let answers = resume ? resume.answers : {};
      let plays = resume ? (resume.plays || {}) : {};
      let idx = resume ? resume.idx || 0 : 0;
      let left = resume ? resume.left : exam.time;
      let realMode = resume ? resume.real : true;
      let timer = null, saveTick = 0;
      if (resume) run(); else intro();
      return () => { clearInterval(timer); Speech.stop(); };

      function intro() {
        clear(root);
        const opts = h('div.col');
        const paintOpts = () => {
          clear(opts);
          [[true, '🎯 Thi thật', 'Có giờ, mỗi bài nghe tối đa 2 lượt, câu hỏi nghe chỉ có trong audio'], [false, '🌱 Luyện tập', 'Vẫn tính giờ nhưng nghe không giới hạn, hiện câu hỏi nghe']].forEach(([v, t, d]) =>
            opts.appendChild(h('button.opt' + (realMode === v ? '.sel' : ''), { onclick: () => { realMode = v; paintOpts(); } }, h('span.k', v ? 'A' : 'B'), h('div', h('b', t), h('div.small.muted', d)))));
          [[false, '📘 Đề đầy đủ', 'Đúng số câu và thời gian của đề thật'], [true, '⚡ Đề rút gọn', 'Khoảng một nửa số câu và thời gian']].forEach(([v, t, d]) =>
            opts.appendChild(h('button.opt' + (mini === v ? '.sel' : ''), { onclick: () => { mini = v; exam = Exam.build(level, no, attempt, mini); paintOpts(); } }, h('span.k', v ? 'D' : 'C'), h('div', h('b', t), h('div.small.muted', d)))));
        };
        paintOpts();
        root.append(
          h('div.row', UI.backBtn(() => App.go('exams', level)), h('span.grow')),
          h('div.card.center.mt.page-enter',
            FX.mascot('think', 'lg'),
            h('h2', `JLPT N${level} · Đề số ${no}` + (attempt ? ` · lần ${attempt + 1}` : '')),
            h('div.col', { style: { textAlign: 'left' } }, exam.sections.map(s => h('div.card', { style: { padding: '12px' } }, h('b', `${s.name} (${s.jp}) · ${s.items.length} câu`), h('ul.small', { style: { margin: '6px 0 0', paddingLeft: '18px', fontWeight: 500 } }, s.parts.map(pt => h('li', `Câu ${pt.from}–${pt.to}: ${pt.label}`)))))),
            h('div.sec-title', 'Chế độ làm bài'), opts,
            h('p.small.muted', { style: { fontWeight: 500 } }, '💡 Đeo tai nghe, chọn nơi yên tĩnh. Bài làm tự lưu, thoát giữa chừng vẫn làm tiếp được.'),
            h('button.btn.block.mt', { onclick: () => { left = exam.time; answers = {}; plays = {}; idx = 0; run(); } }, '⏱️ Bắt đầu')));
      }
      function persist() { setProg({ pid: p.id, level, no, attempt, mini, answers, plays, idx, left, real: realMode }); }
      function run() {
        clear(root);
        window.scrollTo(0, 0);
        const timerEl = h('span.timer', U.fmtDur(left));
        const secPills = h('div.row.wrap');
        const qnav = h('div.qnav');
        const head = h('div.exam-head',
          h('div.row', h('b', `N${level} · Đề ${no}${mini ? ' (rút gọn)' : ''}`), h('span.grow'), timerEl, h('button.btn.sm.leaf', { onclick: submitAsk }, 'Nộp bài')),
          h('div.mt', secPills), qnav);
        const area = h('div');
        const nav = h('div.row.mt2', h('button.btn.ghost', { onclick: () => goTo(idx - 1) }, '← Câu trước'), h('span.grow'), h('button.btn.sky', { onclick: () => goTo(idx + 1) }, 'Câu sau →'));
        root.append(head, area, nav);
        clearInterval(timer);
        timer = setInterval(() => {
          left--;
          timerEl.textContent = U.fmtDur(left);
          timerEl.classList.toggle('warn', left <= 300);
          if (++saveTick % 10 === 0) persist();
          if (left <= 0) { clearInterval(timer); FX.toast('⏰ Hết giờ! Tự động nộp bài.'); submit(); }
        }, 1000);
        function paintNav() {
          clear(secPills); clear(qnav);
          const cq = exam.items[idx];
          exam.sections.forEach(s => secPills.appendChild(h('button.btn.sm' + (cq.sec === s.key ? '.indigo' : '.ghost'), { onclick: () => goTo(exam.items.indexOf(s.items[0])) }, s.name)));
          exam.items.forEach((q, i) => {
            if (q.sec !== cq.sec) return;
            qnav.appendChild(h('button' + (i === idx ? '.cur' : answers[i] != null ? '.ans' : ''), { onclick: () => goTo(i) }, q.num));
          });
        }
        function goTo(i) {
          if (i < 0) return;
          if (i >= exam.items.length) { submitAsk(); return; }
          Speech.stop();
          idx = i; persist(); paint();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        function paint() {
          paintNav();
          const q = exam.items[idx];
          clear(area);
          area.appendChild(h('div.row.mb', h('span.sec-pill', `Câu ${q.num}/${exam.items.length}`), h('span.small.muted', { style: { fontWeight: 600 } }, q.part)));
          const holder = h('div');
          area.appendChild(holder);
          R.render(q, holder, {
            mode: 'exam', value: answers[idx], audioLimit: realMode ? 2 : 0, plays: plays[idx] || 0, showQ: !realMode,
            autoListen: !(plays[idx] > 0),
            onPlay: n => { plays[idx] = n; persist(); },
            onAnswer: v => { answers[idx] = v; persist(); paintNav(); }
          });
        }
        paint();
      }
      async function submitAsk() {
        const unanswered = exam.items.filter((q, i) => answers[i] == null).length;
        if (await FX.confirm('Nộp bài?', unanswered ? `Còn ${unanswered} câu chưa trả lời.` : 'Bạn đã trả lời tất cả câu hỏi.', 'Nộp bài', 'Làm tiếp')) submit();
      }
      function submit() {
        clearInterval(timer);
        Speech.stop();
        const sc = Exam.score(exam, answers);
        const answered = Object.keys(answers).length;
        const counted = answered * 2 >= exam.items.length;
        const rec = { level, no, attempt, mini, date: Date.now(), dur: exam.time - left, parts: sc.parts.map(x => ({ key: x.key, pts: x.pts, max: x.max })), total: sc.total, pass: counted && sc.pass, right: sc.right, count: sc.count, answers, real: realMode, counted };
        setProg(null);
        Store.addMinutes(Math.max(1, Math.round(rec.dur / 60)));
        let ev = null;
        if (counted) {
          p.exams.push(rec);
          Store.save(true);
          ev = Store.addXP(40 + (rec.pass ? 30 : 0));
        } else Store.save(true);
        showResult(root, p, rec, sc, counted ? p.exams.length - 1 : -1, exam);
        if (rec.pass) setTimeout(() => FX.cele({ kind: 'pass', title: `Đỗ đề thi thử N${level}`, sub: `Đề ${no} · ${sc.total}/180 điểm`, hero: h('div.seal.pass-seal', '合格'), sound: () => { FX.sfx.stamp(); setTimeout(() => FX.sfx.level(), 250); }, confetti: { n: 200 } }), 900);
        if (ev) UI.celebrate(ev);
      }
    }
  });

  function showResult(root, p, rec, sc, index, exam) {
    clear(root);
    const conf = Exam.CONF[rec.level];
    const gauge = h('div.score-gauge');
    const R2 = 74, C = 2 * Math.PI * R2;
    gauge.innerHTML = `<svg viewBox="0 0 180 180"><circle cx="90" cy="90" r="${R2}" stroke="#E5E1D7" stroke-width="12" fill="none"/><circle class="sg-arc" cx="90" cy="90" r="${R2}" stroke="#165E83" stroke-width="12" fill="none" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}" transform="rotate(-90 90 90)" data-to="${C * (1 - Math.min(rec.total, 180) / 180)}"/></svg>`;
    gauge.appendChild(h('div.sg-c', h('b.sg-n', '0'), h('small', '/ 180 điểm')));
    const weak = [];
    for (const sec of exam.sections) for (const pt of sec.parts) {
      const ids = exam.items.map((q, i) => q.kind === pt.kind ? i : -1).filter(i => i >= 0);
      const right = ids.filter(i => sc.per[i]).length;
      weak.push({ sec: sec.name, label: pt.label, right, total: ids.length, ratio: ids.length ? right / ids.length : 1 });
    }
    root.append(h('div.exam-result.page-enter',
      h('div.er-hero',
        h('div.er-gauge', gauge, rec.pass ? h('span.seal.er-seal', '合格') : null),
        h('div.er-info',
          h('div.er-kicker', `JLPT N${rec.level} · Đề ${rec.no}${rec.mini ? ' rút gọn' : ''} · ${rec.real ? 'thi thật' : 'luyện tập'}`),
          h('h1.er-title', !rec.counted ? 'Chưa đủ câu để tính điểm' : rec.pass ? 'Đỗ đề thi thử!' : sc.total >= conf.pass && !sc.minOk ? 'Đủ tổng điểm nhưng có phần dưới sàn' : 'Đã hoàn thành bài thi'),
          h('div.row.wrap', { style: { gap: '6px' } }, h('span.pill.' + (rec.pass ? 'ok' : 'warn'), rec.pass ? `Đạt mốc ${conf.pass}` : `Mốc đỗ ${conf.pass}/180`)),
          h('div.er-meta', `Đúng ${sc.right}/${sc.count} câu · ${U.fmtDur(rec.dur)}`))),
      h('div.sec-cards', sc.parts.map((x, i) => h('div.sec-card', h('div.row.between', h('span.sc-name', x.label), h('span.pill.' + (x.pts >= conf.mins[i] ? 'ok' : 'bad'), x.pts >= conf.mins[i] ? 'Trên sàn' : `Dưới sàn ${conf.mins[i]}`)), h('div.sc-num', h('b', x.pts), h('small', '/' + x.max)), UI.progress(x.pts / x.max, x.pts >= conf.mins[i] ? 'leaf' : '')))),
      h('div.card.mt.er-parts', h('b', '📊 Kết quả từng dạng câu'),
        h('div.part-list', weak.map(x => h('div.part-row' + (x.ratio < 0.6 ? '.weak' : ''), h('span.pr-sec', x.sec), h('div.pr-main', h('div.pr-label', x.label), UI.progress(x.ratio, x.ratio >= 0.7 ? 'leaf' : x.ratio >= 0.5 ? 'gold' : '')), h('span.pr-score', `${x.right}/${x.total}`))))),
      h('div.card.tint-indigo.mt', h('b', '🧭 Gợi ý ôn tập'), h('ul.er-advice', advice(rec, sc, weak).map(t => h('li', t)))),
      h('div.col.mt',
        index >= 0 ? h('button.btn.block', { onclick: () => App.go('examreview', index) }, '🔍 Xem lại đáp án và lời dịch') : null,
        h('button.btn.indigo.block', { onclick: () => App.go('exam', rec.level, rec.no) }, '🔁 Làm lại đề này (câu hỏi mới)'),
        h('button.btn.ghost.block', { onclick: () => App.go('exams', rec.level) }, '📝 Danh sách đề'))));
    const arc = gauge.querySelector('.sg-arc');
    setTimeout(() => { arc.style.strokeDashoffset = arc.dataset.to; }, 150);
    FX.countUp(gauge.querySelector('.sg-n'), rec.total, { dur: 1300, delay: 150, ticks: true });
    FX.sfx.done();
    setTimeout(() => FX.confetti({ n: rec.pass ? 160 : 70 }), 1300);
  }
  function advice(rec, sc, weak) {
    const out = [];
    const low = weak.filter(x => x.total && x.ratio < 0.6).sort((a, b) => a.ratio - b.ratio).slice(0, 3);
    low.forEach(x => out.push(`Dạng "${x.label}" mới đúng ${x.right}/${x.total}: luyện thêm trong mục Luyện nhanh.`));
    if (!rec.counted) out.push('Cần trả lời ít nhất một nửa số câu thì bài mới được tính điểm và lưu vào lịch sử.');
    else if (!rec.pass) out.push('Làm 1–2 đề mỗi tuần, xem lại kỹ từng câu sai và đưa từ mới vào bộ ôn.');
    else out.push('Đã đạt mốc đỗ. Hãy nhắm cao hơn mốc khoảng 20 điểm để an toàn khi thi thật.');
    out.push('Điểm trong app quy đổi tuyến tính từ số câu đúng; điểm JLPT thật dùng thang chuẩn hóa nên có thể chênh vài điểm. Một tháng trước kỳ thi, làm thêm đề mẫu chính thức trên jlpt.jp.');
    return out;
  }

  App.register('examreview', {
    render(root, params) {
      const p = Store.P();
      const rec = p.exams[+params[0]];
      if (!rec) { root.appendChild(UI.empty('Không tìm thấy lượt thi.')); return; }
      const exam = Exam.build(rec.level, rec.no, rec.attempt, rec.mini);
      const sc = Exam.score(exam, rec.answers);
      let onlyWrong = false;
      const box = h('div');
      root.append(
        h('div.row', UI.backBtn(() => App.go('exams', rec.level)), h('span.grow'), h('b', `N${rec.level} · Đề ${rec.no} · ${rec.total}/180`)),
        h('div.row.mt', h('label.row', h('span.switch', h('input', { type: 'checkbox', onchange: e => { onlyWrong = e.target.checked; paint(); } }), h('span')), h('b', 'Chỉ xem câu sai'))),
        box);
      function paint() {
        clear(box);
        for (const s of exam.sections) {
          box.appendChild(h('div.sec-title', `${s.name} (${s.jp})`));
          for (const q of s.items) {
            const i = exam.items.indexOf(q);
            const ok = sc.per[i];
            if (onlyWrong && ok) continue;
            const holder = h('div');
            box.appendChild(h('div.card.mt',
              h('div.row.mb', h('span.sec-pill', `Câu ${q.num}`), h('span.small.muted.grow', { style: { fontWeight: 600 } }, q.part), h('span.pill' + (ok ? '.ok' : '.bad'), ok ? '✓ Đúng' : rec.answers[i] == null ? '– Bỏ trống' : '✗ Sai')),
              holder));
            R.render(q, holder, { mode: 'review', value: rec.answers[i] });
          }
        }
        if (!box.querySelector('.card')) box.appendChild(UI.empty('Không có câu sai nào.', 'wow'));
      }
      paint();
    }
  });

  App.register('drill', {
    render(root, params) {
      const kind = params[0] || 'gram5';
      const lv = +kind.slice(-1) || 5;
      const names = { listen: 'Nghe hiểu', read: 'Đọc hiểu', kanji: 'Đọc và viết kanji', gram: 'Ngữ pháp', star: 'Sắp xếp câu ★' };
      const qs = Exam.drill(kind, 8);
      if (!qs.length) { root.appendChild(UI.empty('Chưa có câu luyện cho dạng này ở cấp N' + lv + '.')); return; }
      root.appendChild(h('div.small.muted.mb', { style: { fontWeight: 600 } }, `⚡ ${names[kind.replace(/\d$/, '')] || 'Luyện nhanh'} · N${lv}`));
      const holder = h('div');
      root.appendChild(holder);
      const run = R.runner(holder, {
        questions: qs, onExit: () => App.go('exams', lv), onFinish: res => {
          const xp = 8 + Math.round(res.acc * 12);
          const d = Store.dayRec();
          if (kind.startsWith('listen')) d.listen = (d.listen || 0) + 1;
          if (res.acc === 1) d.perfect = (d.perfect || 0) + 1;
          const ev = Store.addXP(xp);
          R.resultScreen(holder, res, { xp, buttons: [h('button.btn.block', { onclick: () => App.go('drill', kind) }, '🔁 Làm 8 câu khác'), h('button.btn.ghost.block', { onclick: () => App.go('exams', lv) }, '📝 Về trang thi thử')] });
          UI.celebrate(ev);
        }
      });
      root._cleanup = run.cleanup;
    }
  });
})();
