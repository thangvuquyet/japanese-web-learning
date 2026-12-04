const R = (() => {
  const { h, clear } = U;
  const KEYS = ['A', 'B', 'C', 'D', 'E', 'F'];
  const jp = (t, furi) => U.ruby(t, { furi, known: furiKnown() });
  function furiKnown() {
    const p = Store.P();
    if (!p || Store.settings().furi !== 'smart') return null;
    const set = D.kanjiKnown(p);
    return ch => set.has(ch);
  }

  function optList(q, ctx) {
    const wrap = h('div.opts' + (q.opts.some(o => o.big) ? '.two' : ''));
    const btns = q.opts.map((o, i) => {
      const b = h('button.opt', { type: 'button' }, h('span.k', KEYS[i]), o.jp ? h('span.jp', jp(o.t, q.furi)) : h('span', o.t));
      b.addEventListener('click', () => choose(i));
      return b;
    });
    btns.forEach(b => wrap.appendChild(b));
    function paint() {
      btns.forEach((b, i) => {
        b.classList.remove('sel', 'right', 'wrong', 'dim');
        if (ctx.mode === 'exam' && ctx.value === i) b.classList.add('sel');
        if (ctx.mode === 'review' || ctx.locked) {
          if (i === q.ans) b.classList.add('right');
          else if (i === ctx.value) b.classList.add('wrong');
          else b.classList.add('dim');
          b.disabled = true;
        }
      });
    }
    function choose(i) {
      if (ctx.mode === 'review' || ctx.locked) return;
      if (ctx.mode === 'practice') { ctx.locked = true; ctx.value = i; paint(); ctx.onAnswer(i, i === q.ans); }
      else { ctx.value = i; paint(); FX.sfx.tap(); ctx.onAnswer(i); }
    }
    paint();
    wrap._choose = choose;
    return wrap;
  }

  function lineText(l) { return U.plain(l.text); }
  function playLines(q) {
    if (q.lines) {
      const lines = q.lines.map(l => ({ who: l.who, text: lineText(l) }));
      if (q.q && q.sayQ !== false) lines.push({ who: null, text: U.plain(q.q) });
      return lines;
    }
    return [{ who: null, text: q.audio }];
  }
  function listenBtn(q, ctx) {
    const limit = ctx.mode === 'exam' ? ctx.audioLimit || 0 : 0;
    let plays = ctx.plays || 0;
    const note = h('div.small.muted', limit ? `Còn ${Math.max(0, limit - plays)} lượt nghe` : '');
    const btn = UI.audioBtn(() => playLines(q), { big: true });
    btn.addEventListener('click', () => {
      if (limit && plays >= limit) return;
      plays++; ctx.plays = plays; ctx.onPlay && ctx.onPlay(plays);
      note.textContent = limit ? `Còn ${Math.max(0, limit - plays)} lượt nghe` : '';
      if (limit && plays >= limit) setTimeout(() => { btn.disabled = true; }, 50);
    }, true);
    if (limit && plays >= limit) btn.disabled = true;
    return h('div.col', { style: { alignItems: 'center', gap: '6px' } }, btn, note);
  }
  function transcript(q) {
    if (!q.lines) return null;
    return h('div.card.tint-indigo', { style: { padding: '12px', marginTop: '12px' } },
      h('div.small.muted', { style: { fontWeight: 700 } }, 'Lời thoại'),
      ...q.lines.map(l => h('div.dialog-line', l.who ? h('span.sp' + (l.who === '男' ? '.m' : ''), l.who) : null, h('span.jp', jp(l.text)))),
      q.q ? h('div.dialog-line', h('span.sp', '問'), h('span.jp', jp(q.q))) : null,
      q.vi ? h('div.trans', q.vi) : null);
  }
  function infoAfter(q) {
    const parts = [];
    if (q.lines) parts.push(transcript(q));
    else if (q.passage && q.vi) parts.push(h('div.trans', q.vi));
    else if (q.vi) parts.push(h('div.trans', q.vi));
    if (q.explain) parts.push(h('div.explain', U.plain(q.explain)));
    return parts;
  }

  function render(q, area, ctx) {
    clear(area);
    const box = h('div.page-enter');
    area.appendChild(box);
    const t = q.type;
    if (t === 'mc') {
      const main = q.main ? (q.jp ? h('div.' + (q.big ? 'qbig' : q.small ? 'qsent' : 'qmain') + '.jp', jp(q.main, q.furi)) : h('div.qmain.vi-main', q.main)) : null;
      const pr = h('div.q-prompt',
        h('div.qtitle', q.title),
        q.bigAudio ? UI.audioBtn(q.audio, { big: true }) : null,
        q.bigAudio ? null : main,
        q.sub ? h('div.qsub', q.sub) : null,
        !q.bigAudio && q.audio ? h('div.mt', UI.audioBtn(q.audio, { sm: true })) : null);
      box.append(pr, optList(q, ctx));
      if (q.autoplay && Store.settings().autoplay && ctx.mode !== 'review') setTimeout(() => Speech.speak(q.audio), 250);
    } else if (t === 'fill') {
      const blank = h('span.blank', ctx.value != null && q.opts[ctx.value] ? jp(q.opts[ctx.value].t) : '＿＿＿');
      const pr = h('div.q-prompt', h('div.qtitle', q.title), h('div.qsent.jp', jp(q.pre), blank, jp(q.post)));
      if (!ctx._base) ctx._base = ctx.onAnswer;
      ctx.onAnswer = (i, ok) => { clear(blank); blank.appendChild(jp(q.opts[i].t)); ctx._base && ctx._base(i, ok); };
      box.append(pr, optList(q, ctx));
    } else if (t === 'uline') {
      box.append(h('div.q-prompt', h('div.qtitle', q.title), h('div.qsent.jp', jp(q.pre), h('span.uline', jp(q.target, q.tfuri || 'off')), jp(q.post))), optList(q, ctx));
    } else if (t === 'star') {
      const sent = h('div.qsent.jp.star-sent', jp(q.pre), ...q.slots.map(s => h('span.star-slot' + (s ? '.star' : ''), s ? '★' : '')), jp(q.post));
      box.append(h('div.q-prompt', h('div.qtitle', q.title || 'Chọn phần đặt vào ô ★'), sent), optList(q, ctx));
    } else if (t === 'listen' || t === 'quick') {
      box.append(h('div.q-prompt',
        h('div.qtitle', q.title || (t === 'quick' ? 'Nghe câu nói, chọn câu đáp phù hợp' : 'Nghe rồi chọn đáp án đúng')),
        q.scene ? h('div.qsub', q.scene) : null,
        listenBtn(q, ctx),
        q.q && (ctx.mode !== 'exam' || ctx.showQ) ? h('div.qsent.jp.mt', { style: { fontSize: '19px' } }, jp(q.q)) : null),
        optList(q, ctx));
      if (ctx.mode !== 'review' && ctx.autoListen && !(ctx.plays > 0)) setTimeout(() => { const b = box.querySelector('.audio-btn'); b && b.click(); }, 350);
    } else if (t === 'read') {
      box.append(h('div.qtitle.mb', { style: { fontWeight: 700 } }, q.title || 'Đọc rồi trả lời'),
        h('div.passage.jp', ...String(q.passage).split('\n').map(p => h('p', jp(p)))),
        h('div.qsent.jp.mb', { style: { fontSize: '18px', fontWeight: 600 } }, jp(q.q)),
        optList(q, ctx));
    } else if (t === 'type' || t === 'romaji') {
      box.append(typeUI(q, ctx));
    } else if (t === 'order') {
      box.append(orderUI(q, ctx));
    } else if (t === 'match') {
      box.append(matchUI(q, ctx));
    } else if (t === 'speak') {
      box.append(speakUI(q, ctx));
    }
    if (ctx.mode === 'review') box.append(...infoAfter(q));
    return box;
  }

  function typeUI(q, ctx) {
    const kanaMode = q.type === 'type';
    const inp = h('input.input.type-in', { autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: kanaMode ? 'Gõ romaji, ví dụ: taberu' : 'Gõ romaji, ví dụ: sakura', 'aria-label': 'Câu trả lời' });
    const live = h('div.type-live.jp', '');
    const norm = s => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
    const alts = s => norm(s).replace(/shi/g, 'si').replace(/chi/g, 'ti').replace(/tsu/g, 'tu').replace(/fu/g, 'hu').replace(/ji/g, 'zi').replace(/sh/g, 'sy').replace(/ch/g, 'ty').replace(/j/g, 'zy').replace(/nn/g, 'n');
    const check = () => {
      const v = inp.value.trim();
      if (!v) return;
      let ok;
      if (kanaMode) ok = U.toHira(U.kanaFromRomaji(v, true)) === q.answer || U.toHira(v) === q.answer;
      else ok = alts(v) === alts(q.answer);
      inp.disabled = true;
      inp.classList.add(ok ? 'right' : 'wrong');
      btn.remove();
      ctx.locked = true; ctx.value = v;
      ctx.onAnswer(v, ok);
    };
    inp.addEventListener('input', () => { clear(live); if (kanaMode) live.appendChild(document.createTextNode(U.kanaFromRomaji(inp.value))); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); check(); } });
    const btn = h('button.btn.leaf.block.mt', { onclick: check }, 'Kiểm tra');
    setTimeout(() => inp.focus(), 80);
    return h('div',
      h('div.q-prompt', h('div.qtitle', q.title),
        q.main ? h('div.' + (q.main.length <= 2 ? 'qbig' : 'qmain') + '.jp', jp(q.main, q.furi)) : null,
        q.audio ? UI.audioBtn(q.audio, { big: !q.main }) : null,
        q.sub ? h('div.qsub', q.sub) : null),
      inp, kanaMode ? live : null, ctx.mode === 'practice' ? btn : null,
      ctx.mode === 'review' ? h('div.trans', 'Đáp án: ' + (q.shown || q.answer)) : null);
  }

  function orderUI(q, ctx) {
    const picked = Array.isArray(ctx.value) ? ctx.value.slice() : [];
    const area = h('div.order-area');
    const bank = h('div.order-bank');
    const practice = ctx.mode === 'practice';
    const wrap = h('div',
      h('div.q-prompt', h('div.qtitle', q.title || 'Sắp xếp thành câu đúng'),
        practice && q.listen ? UI.audioBtn(q.text, { big: true }) : null,
        practice && !q.listen && q.vi ? h('div.trans-prompt', h('span.pill.info', 'Dịch'), h('span', q.vi)) : null),
      area, bank);
    if (practice && q.listen && Store.settings().autoplay) setTimeout(() => Speech.speak(q.text), 300);
    const used = new Array(q.tokens.length).fill(false);
    const placedIdx = [];
    for (const t of picked) { const i = q.tokens.findIndex((x, k) => x === t && !used[k]); if (i >= 0) { used[i] = true; placedIdx.push(i); } }
    let checkBtn = null;
    const same = val => val.map(U.plain).join('') === q.answer.map(U.plain).join('');
    function paint() {
      clear(area); clear(bank);
      placedIdx.forEach((ti, pos) => area.appendChild(h('button.tok.jp', { onclick: () => { if (lockedNow()) return; used[ti] = false; placedIdx.splice(pos, 1); FX.sfx.tap(); changed(); } }, jp(q.tokens[ti]))));
      if (placedIdx.length === q.tokens.length) area.appendChild(h('span.jp', { style: { fontSize: '21px', alignSelf: 'center' } }, q.end || '。'));
      q.tokens.forEach((t, ti) => bank.appendChild(h('button.tok.jp' + (used[ti] ? '.used' : ''), { onclick: () => { if (lockedNow() || used[ti]) return; used[ti] = true; placedIdx.push(ti); FX.sfx.tap(); changed(); } }, jp(t))));
      if (ctx.mode === 'review') area.classList.add(same(placedIdx.map(i => q.tokens[i])) ? 'right' : 'wrong');
      if (checkBtn) checkBtn.disabled = placedIdx.length !== q.tokens.length;
    }
    const lockedNow = () => ctx.mode === 'review' || ctx.locked;
    function changed() {
      paint();
      const val = placedIdx.map(i => q.tokens[i]);
      if (ctx.mode === 'exam') { ctx.value = val; ctx.onAnswer(val); }
    }
    if (practice) {
      checkBtn = h('button.btn.leaf.block.mt', {
        disabled: true, onclick: () => {
          const val = placedIdx.map(i => q.tokens[i]);
          const ok = same(val);
          ctx.locked = true; ctx.value = val;
          area.classList.add(ok ? 'right' : 'wrong');
          checkBtn.remove();
          ctx.onAnswer(val, ok);
        }
      }, 'Kiểm tra');
      wrap.appendChild(checkBtn);
    }
    if (ctx.mode === 'review') wrap.appendChild(h('div.trans.jp', jp(q.answer.join('') + (q.end || '。')), q.vi ? '  ·  ' + q.vi : ''));
    paint();
    return wrap;
  }

  function matchUI(q, ctx) {
    const left = U.shuffle(q.pairs), right = U.shuffle(q.pairs);
    let selL = null, selR = null, done = 0, mistakes = 0;
    const grid = h('div.match-grid');
    const lb = left.map(p => h('button.match-item.jp', { onclick: () => pickSide('L', p, lb[left.indexOf(p)]) }, jp(p.a)));
    const rb = right.map(p => h('button.match-item', { onclick: () => pickSide('R', p, rb[right.indexOf(p)]) }, p.b));
    for (let i = 0; i < left.length; i++) { grid.appendChild(lb[i]); grid.appendChild(rb[i]); }
    function pickSide(side, p, el) {
      if (el.classList.contains('ok')) return;
      if (side === 'L') { lb.forEach(b => b.classList.remove('sel')); selL = { p, el }; if (p.say) Speech.speak(p.say); }
      else { rb.forEach(b => b.classList.remove('sel')); selR = { p, el }; }
      el.classList.add('sel');
      if (selL && selR) {
        const a = selL, b = selR; selL = selR = null;
        if (a.p.id === b.p.id) {
          a.el.classList.remove('sel'); b.el.classList.remove('sel');
          a.el.classList.add('ok'); b.el.classList.add('ok');
          FX.sfx.ok(); done++;
          if (done === q.pairs.length) setTimeout(() => ctx.onAnswer(null, mistakes === 0, { mistakes }), 350);
        } else {
          mistakes++; FX.sfx.bad();
          [a.el, b.el].forEach(x => { x.classList.remove('sel'); x.classList.add('no'); setTimeout(() => x.classList.remove('no'), 450); });
        }
      }
    }
    return h('div', h('div.q-prompt', h('div.qtitle', q.title)), grid);
  }

  function speakUI(q, ctx) {
    let tries = 0, best = null;
    const skip = h('button.btn.ghost.sm.speak-skip', {
      onclick: () => {
        if (ctx.locked) return;
        Store.settings().speakOff = Date.now() + 3600000; Store.save(true);
        Speech.stopListen();
        FX.toast('Đã tạm tắt bài nói trong 1 giờ');
        ctx.onSkip && ctx.onSkip();
      }
    }, 'Lúc này không nói được');
    const mic = Pron.mic({
      src: q.src || q.text, play: () => Speech.speak(q.audio || q.text), compact: true, hint: 'Bấm micro rồi đọc to câu trên',
      onResult: res => {
        tries++;
        if (!best || res.score > best.score) best = res;
        const ok = res.score >= 0.7;
        if (ok || tries >= 3) { ctx.locked = true; mic.lock(); skip.remove(); ctx.onAnswer(null, ok, { pron: best, tries }); }
        else FX.toast(`Được ${Math.round(res.score * 100)}%, cần 70%. Thử lại nhé (còn ${3 - tries} lượt)`);
      }
    });
    return h('div.q-speak',
      h('div.q-prompt',
        h('div.qtitle', q.title || 'Đọc to câu này'),
        UI.audioBtn(q.audio || q.text, { big: true }),
        h('div.qsent.jp', jp(q.src || q.text)),
        Store.settings().showRo ? h('div.pyl', q.src ? U.romajiOf(q.src) : U.romaji(q.kana || q.text)) : null,
        q.vi ? h('div.qsub', q.vi) : null),
      mic, skip);
  }

  function runner(root, opts) {
    const queue = opts.questions.filter(Boolean).map((q, i) => ({ q, i }));
    let total = queue.length;
    const firstRes = {};
    let doneN = 0, combo = 0, maxCombo = 0;
    const startAt = Date.now();
    clear(root);
    const bar = U.h('div.progress', U.h('i', { style: { width: '0%' } }));
    const comboEl = h('div.combo', '');
    const top = h('div.quiz-top',
      h('button.btn.ghost.icon.sm', { 'aria-label': 'Dừng bài', onclick: async () => { if (await FX.confirm('Dừng bài này?', 'Tiến độ bài đang làm sẽ không được lưu.', 'Dừng', 'Học tiếp')) { Speech.stop(); opts.onExit ? opts.onExit() : history.back(); } } }, '✕'),
      bar, comboEl);
    const area = h('div');
    const fb = h('div.feedback');
    root.append(top, area);
    document.body.appendChild(fb);
    const keyH = e => {
      if (fb.classList.contains('show') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); fb.querySelector('.btn').click(); return; }
      if (/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return;
      const n = parseInt(e.key, 10);
      const ol = area.querySelector('.opts');
      if (n >= 1 && n <= 6 && ol && ol._choose) ol._choose(n - 1);
    };
    document.addEventListener('keydown', keyH);
    const cleanup = () => { document.removeEventListener('keydown', keyH); fb.remove(); };
    root._cleanup = cleanup;

    function next() {
      fb.classList.remove('show', 'bad');
      if (!queue.length) return finish();
      const { q, i } = queue[0];
      const ctx = { mode: 'practice', autoListen: true };
      ctx.onAnswer = (val, ok, extra) => answered(q, i, ok, extra);
      ctx.onSkip = () => {
        const before = queue.length;
        for (let k = queue.length - 1; k >= 0; k--) if (queue[k].q.type === 'speak') queue.splice(k, 1);
        total -= before - queue.length;
        bar.firstChild.style.width = Math.round(doneN / Math.max(1, total) * 100) + '%';
        next();
      };
      render(q, area, ctx);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    function answered(q, i, ok, extra) {
      queue.shift();
      const first = !(i in firstRes);
      if (first) { firstRes[i] = ok; const id = q.word || q.item; if (id) Store.noteMiss(id, ok); }
      Store.countAnswer(ok);
      const retry = !ok && q.type !== 'speak';
      if (!retry) doneN++;
      if (ok) {
        combo++; maxCombo = Math.max(maxCombo, combo);
        if (combo >= 3) Store.bump('combo', combo, true);
        FX.sfx.ok();
        if (combo >= 3) { U.clear(comboEl); comboEl.append(Icon.svg('flame'), ' x' + combo); comboEl.classList.remove('hot'); void comboEl.offsetWidth; comboEl.classList.add('hot'); FX.sfx.combo(combo); }
        if (combo === 3 || combo === 5 || combo % 10 === 0) { FX.banner(combo + ' câu đúng liên tiếp', combo >= 10 ? 'Phong độ rất ổn định' : combo >= 5 ? 'Đang vào guồng' : 'Combo'); if (combo >= 5) FX.confetti({ n: 50, y: innerHeight * 0.22 }); }
        bar.classList.remove('glow'); void bar.offsetWidth; bar.classList.add('glow');
        setTimeout(() => { const el = area.querySelector('.opt.right, .order-area.right, .type-in.right, .match-grid'); if (el) FX.burstAt(el, 18); }, 40);
      } else {
        combo = 0; comboEl.textContent = '';
        FX.sfx.bad();
        if (retry) {
          const copy = Object.assign({}, q);
          if (copy.opts) {
            const r2 = U.rng(Math.random() * 1e9);
            const right = copy.opts[copy.ans];
            copy.opts = U.shuffle(copy.opts, r2); copy.ans = copy.opts.indexOf(right);
          }
          if (copy.tokens) copy.tokens = U.shuffle(copy.tokens);
          queue.splice(Math.min(queue.length, 2 + Math.floor(Math.random() * 3)), 0, { q: copy, i });
        }
      }
      bar.firstChild.style.width = Math.round(doneN / total * 100) + '%';
      showFeedback(q, ok, extra);
      if (q.audioAfter && ok) setTimeout(() => Speech.speak(q.audioAfter), 200);
    }
    function showFeedback(q, ok, extra) {
      clear(fb);
      const right = q.opts ? q.opts[q.ans] : null;
      let body = null;
      if (q.type === 'match') body = ok ? 'Ghép đúng hết rồi!' : `Hoàn thành (sai ${extra ? extra.mistakes : 0} lần ghép)`;
      else if (q.type === 'speak') body = h('div', `Độ chuẩn ${Math.round(((extra && extra.pron && extra.pron.score) || 0) * 100)}%` + (ok ? '' : ' sau 3 lần đọc. Luyện thêm ở mục Luyện nói nhé.'), h('div.jp', jp(q.src || q.text)));
      else if (q.type === 'order') body = h('span', h('span.jp', jp(q.answer.join('') + (q.end || '。'))), q.vi ? h('div', q.vi) : null);
      else if (q.type === 'type' || q.type === 'romaji') body = h('div', !ok ? h('div', 'Đáp án: ', h('b.jp', q.shown || q.answer)) : null, q.note ? h('div.jp', q.note) : null);
      else {
        body = h('div',
          !ok && right ? h('div', 'Đáp án đúng: ', right.jp ? h('b.jp', jp(right.t)) : h('b', right.t)) : null,
          q.note ? h('div.jp', jp(q.note)) : null,
          q.vi ? h('div', q.vi) : null,
          q.explain ? h('div', U.plain(q.explain)) : null);
      }
      const pool = ok ? JA.cheers : JA.comforts;
      fb.appendChild(h('div.fb-in',
        h('div.fb-cat', FX.mascot(ok ? 'happy' : 'think', 'xs')),
        h('div.grow', h('div.fb-title', U.pick(pool)), h('div.fb-body', body)),
        h('button.btn' + (ok ? '.leaf' : '.red'), { onclick: () => { FX.sfx.tap(); next(); } }, 'Tiếp tục')));
      fb.classList.toggle('bad', !ok);
      requestAnimationFrame(() => fb.classList.add('show'));
    }
    function finish() {
      cleanup();
      const n = Object.keys(firstRes).length;
      const right = Object.values(firstRes).filter(Boolean).length;
      const perWord = {};
      opts.questions.filter(Boolean).forEach((q, i) => {
        const id = q.word || q.item;
        if (!id) return;
        perWord[id] = perWord[id] || { ok: 0, bad: 0 };
        if (firstRes[i]) perWord[id].ok++; else perWord[id].bad++;
      });
      const mins = Math.max(1, Math.round((Date.now() - startAt) / 60000));
      Store.addMinutes(mins);
      opts.onFinish({ total: n, right, acc: n ? right / n : 0, maxCombo, perWord, secs: Math.round((Date.now() - startAt) / 1000), firstRes });
    }
    next();
    return { cleanup };
  }

  function resultScreen(root, res, opts = {}) {
    clear(root);
    const acc = res.acc;
    const st = acc >= 0.9 ? 3 : acc >= 0.7 ? 2 : 1;
    const mood = acc >= 0.7 ? 'wow' : 'happy';
    const seal = acc >= 0.9 ? ['優', ''] : acc >= 0.7 ? ['良', '.ao'] : ['可', '.gold'];
    const p = Store.P();
    const accEl = h('b', '0%'), xpEl = h('b', '+0');
    const title = opts.title || (acc >= 0.999 && (res.total || 0) >= 5 ? 'Hoàn hảo!' : acc >= 0.9 ? 'Xuất sắc!' : acc >= 0.7 ? 'Làm tốt lắm!' : 'Hoàn thành rồi!');
    const line = res.total ? res.right + '/' + res.total + ' câu đúng ngay lần đầu' + (res.secs ? ' · ' + U.fmtDur(res.secs) : '') : (p ? 'Tiếp tục giữ nhịp nhé, ' + U.short(p.name) + '.' : '');
    const box = h('div.result-wrap.page-enter',
      h('div.result-hero', FX.mascot(mood, 'lg'), h('span.seal.res-seal' + seal[1], seal[0])),
      h('h1.res-title', title),
      line ? h('p.res-line', line) : null,
      opts.hideStars ? null : h('div.result-stars', [0, 1, 2].map(i => h('span' + (i < st ? '' : '.off'), '⭐'))),
      h('div.stat-row.res-stats',
        h('div.stat.leaf', accEl, h('span', 'Chính xác')),
        h('div.stat.gold', xpEl, h('span', 'XP nhận được')),
        h('div.stat.ao', h('b', res.maxCombo != null ? 'x' + res.maxCombo : U.fmtDur(res.secs || 0)), h('span', res.maxCombo != null ? 'Combo cao nhất' : 'Thời gian'))),
      opts.extra || null,
      h('div.col.mt', ...(opts.buttons || [])));
    root.appendChild(box);
    FX.sfx.done();
    setTimeout(() => FX.sfx.stamp(), 620);
    FX.countUp(accEl, Math.round(acc * 100), { suffix: '%', dur: 900, delay: 700 });
    FX.countUp(xpEl, opts.xp || 0, { prefix: '+', dur: 900, delay: 850, ticks: true });
    setTimeout(() => FX.confetti({ n: acc >= 0.9 ? 180 : 100 }), 650);
    return st;
  }

  return { render, runner, resultScreen, optList, transcript, infoAfter, jp };
})();
