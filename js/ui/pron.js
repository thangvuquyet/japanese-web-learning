const Pron = (() => {
  const { h, clear } = U;
  const { kanjiNum, normNum } = Mora;

  function srcOf(target, kana) {
    const t = String(target || '');
    if (/[\[{]/.test(t) || !kana || !U.hasKanji(t)) return t;
    return '{' + t + '|' + kana + '}';
  }
  function check(src, heard, kana) {
    return Mora.check(kana ? srcOf(src, kana) : src, heard);
  }
  const uniq = a => [...new Set(a)];
  const jpList = (xs, n = 4) => uniq(xs).slice(0, n).map(x => '「' + x + '」').join(' ');
  function tips(res) {
    const out = [];
    if (res.score < .45) {
      out.push(['miss', h('span', 'App nghe ra một câu khác khá xa câu mẫu. Nghe mẫu chậm (nút rùa), đọc từng cụm rồi mới ghép cả câu.')]);
      return out;
    }
    const by = {};
    for (const x of res.issues) (by[x.cls] = by[x.cls] || []).push(x);
    const units = cls => jpList((by[cls] || []).map(x => x.unit));
    const pairs = cls => uniq((by[cls] || []).map(x => `「${x.t}」→「${x.h || '…'}」`)).slice(0, 3).join(', ');
    if (by.long) out.push(['near', h('span', 'Thiếu trường âm ở ', h('b.jp', units('long')), ': kéo dài đủ hai nhịp. おばあさん (bà) khác おばさん (cô), とおり khác とり.')]);
    if (by['long+']) out.push(['near', h('span', 'Kéo dài thừa ở ', h('b.jp', units('long+')), ': chỉ đọc một nhịp. おばさん (cô) khác おばあさん (bà).')]);
    if (by.sokuon) out.push(['near', h('span', 'Thiếu âm ngắt っ ở ', h('b.jp', units('sokuon')), ': nín một nhịp trước phụ âm sau. きって (con tem) khác きて (đến).')]);
    if (by['sokuon+']) out.push(['near', h('span', 'Ngắt thừa ở ', h('b.jp', units('sokuon+')), ': đọc liền, không nín. きて khác きって.')]);
    if (by.n) out.push(['near', h('span', 'ん ở ', h('b.jp', units('n')), ' là một nhịp riêng, giữ đủ nhịp, đừng nuốt hay đổi thành む/ぬ. にほん = ni-ho-n.')]);
    if (by.yoon) out.push(['near', h('span', 'Âm ghép ゃ ゅ ょ ở ', h('b.jp', units('yoon')), ' phải gọn trong một nhịp. びょういん (bệnh viện) khác びよういん (tiệm làm tóc).')]);
    if (by.voice) out.push(['near', h('span', 'Âm trong/âm đục: app nghe ', h('b.jp', pairs('voice')), '. か さ た は đọc nhẹ, が ざ だ ば rung cổ họng; ぱ bật môi.')]);
    if (by.tsu) out.push(['near', h('span', 'Âm つ: app nghe ', h('b.jp', pairs('tsu')), '. Đặt đầu lưỡi sau răng trên, bật “ts” rồi mới ra “u”, không phải “xu” hay “chu”.')]);
    if (by.zj) out.push(['near', h('span', 'Âm ざ/じゃ: app nghe ', h('b.jp', pairs('zj')), '. ざ ず ぞ là “dz” (đầu lưỡi chạm chân răng), じゃ じゅ じょ là “j” (lưỡi lùi vào trong).')]);
    if (by.shi) out.push(['near', h('span', 'Âm し/す/ち: app nghe ', h('b.jp', pairs('shi')), '. し là “shi” (lưỡi cong nhẹ), す là “su” môi không tròn, ち là “chi”.')]);
    if (by.fu) out.push(['near', h('span', 'Âm ふ/ひ: app nghe ', h('b.jp', pairs('fu')), '. ふ thổi hơi qua hai môi khép hờ, không cắn môi như “ph”.')]);
    if (by.r) out.push(['near', h('span', 'Âm hàng ら: app nghe ', h('b.jp', pairs('r')), '. Đầu lưỡi búng nhẹ một lần vào lợi trên, giữa “r” và “l”.')]);
    const other = [...(by.miss || []), ...(by.cons || []), ...(by.vowel || [])];
    if (other.length) out.push(['miss', h('span', 'Chưa rõ ', h('b.jp', jpList(other.map(x => x.unit), 5)), '. Nghe mẫu chậm rồi đọc lại riêng phần này.')]);
    if (res.extra > 2) out.push(['miss', h('span', `App nghe thừa khoảng ${res.extra} nhịp. Đọc đúng câu mẫu, không thêm bớt nhé.`)]);
    return out.slice(0, 4);
  }
  function label(res) {
    const s = res.score;
    return s >= 0.92 ? ['Rất chuẩn', 'ok'] : s >= 0.8 ? ['Khá chuẩn', 'ok'] : s >= 0.55 ? ['Cần luyện thêm', 'mid'] : ['Chưa rõ', 'bad'];
  }
  function view(res, opts = {}) {
    const pct = Math.round(res.score * 100);
    const [lb, cls] = label(res);
    const chars = h('div.pron-chars', res.units.map(u => h('span.pc.' + u.st, h('i', u.r || ' '), h('b.jp', u.t), h('small.jp', u.st === 'ok' ? ' ' : (u.heard || '—')))));
    const list = tips(res);
    const cmp = opts.audio && opts.play ? h('button.btn.ghost.sm', { onclick: async () => { Speech.stop(); await opts.play(); await U.sleep(300); playBlob(opts.audio); } }, Icon.svg('volume'), ' So mẫu với giọng mình') : null;
    return h('div.pron' + (opts.compact ? '.compact' : ''),
      h('div.pron-head',
        h('div.pron-score.' + cls, h('b', pct + '%'), h('span', lb)),
        h('div.pron-meta',
          h('span', h('i.dot.ok'), `Đúng ${res.okm}/${res.nm} nhịp`),
          opts.audio ? h('button.btn.ghost.sm', { onclick: () => playBlob(opts.audio) }, Icon.svg('volume'), ' Nghe lại giọng mình') : null,
          cmp)),
      chars,
      list.length ? h('ul.pron-tips', list.map(([k, el]) => h('li.' + k, el))) : h('div.pron-good', 'App nghe rõ toàn bộ câu.'),
      opts.compact ? null : h('div.pron-heard', 'App nghe được: ', h('span.jp', res.heardText || '…'), res.heardKana && res.heardKana !== res.heardText ? h('span.small.muted', ' (' + res.heardKana + ')') : null));
  }
  let player = null;
  function playBlob(url) {
    Speech.stop();
    if (player) player.pause();
    player = new Audio(url);
    return new Promise(res => { player.onended = res; player.onerror = res; player.play().catch(res); });
  }
  const enabled = () => Speech.canListen() && Store.settings().speakEx !== false && !(Store.settings().speakOff > Date.now());

  function mic(opts) {
    const out = h('div.pron-out');
    const btn = h('button.mic-btn', { type: 'button', 'aria-label': 'Bấm để nói' }, Icon.svg('mic'));
    const hint = h('div.mic-hint', Speech.canListen() ? (opts.hint || 'Bấm micro rồi đọc to') : 'Trình duyệt này chưa nhận dạng được giọng nói. Hãy mở bằng Chrome hoặc Edge.');
    let busy = false;
    const srcNow = () => {
      if (opts.src) return typeof opts.src === 'function' ? opts.src() : opts.src;
      const target = typeof opts.target === 'function' ? opts.target() : opts.target;
      const kana = typeof opts.kana === 'function' ? opts.kana() : opts.kana;
      return srcOf(target, kana);
    };
    btn.addEventListener('click', async () => {
      if (!Speech.canListen()) { FX.toast('Cần Chrome hoặc Edge để chấm phát âm'); return; }
      if (busy) { Speech.stopListen(); return; }
      if (btn.disabled) return;
      busy = true;
      Speech.stop();
      btn.classList.add('rec');
      hint.textContent = opts.continuous ? 'Đang nghe… nói xong bấm micro lần nữa' : 'Đang nghe… đọc hết câu, ngừng một chút app sẽ tự chấm';
      clear(out);
      opts.onStart && opts.onStart();
      const src = opts.custom ? '' : srcNow();
      const nm = src ? Mora.target(src).ms.length : 0;
      try {
        const r = await Speech.listen({
          continuous: !!opts.continuous, auto: !opts.continuous, record: true,
          maxMs: opts.continuous ? 0 : Math.min(30000, 6000 + nm * 450),
          enough: src ? t => Mora.covers(src, t) : null,
          onInterim: t => { hint.textContent = t; }
        });
        btn.classList.remove('rec'); busy = false;
        hint.textContent = opts.again || 'Bấm micro để thử lại';
        if (!r.text) { out.appendChild(h('div.pron-none', 'Chưa nghe thấy gì. Kiểm tra micro, nói to và gần hơn một chút.')); opts.onNone && opts.onNone(); return; }
        if (opts.custom) { opts.custom(r, out); return; }
        const res = Mora.check(src, r.text);
        res.audio = r.audio;
        out.appendChild(view(res, { audio: r.audio, compact: opts.compact, play: opts.play }));
        Store.P().stats.speak++;
        if (res.score >= 0.8) Store.bump('speakOk'); else Store.save();
        if (res.score >= 0.8) { FX.sfx.ok(); FX.burstAt(out.querySelector('.pron-score'), 22); } else FX.sfx.tap();
        opts.onResult && opts.onResult(res);
      } catch (e) {
        btn.classList.remove('rec'); busy = false;
        hint.textContent = e.message === 'not-allowed' || e.message === 'service-not-allowed' ? 'Hãy cho phép trang này dùng micro (biểu tượng ổ khóa cạnh thanh địa chỉ).' : e.message === 'network' ? 'Nhận dạng giọng nói cần Internet. Kiểm tra mạng rồi thử lại.' : e.message === 'no-speech' ? 'Chưa nghe thấy gì, thử lại nhé.' : 'Lỗi nhận dạng: ' + e.message;
        opts.onNone && opts.onNone();
      }
    });
    const el = h('div.mic-block', btn, hint, out);
    el.lock = () => { btn.disabled = true; btn.classList.add('off'); };
    el.start = () => btn.click();
    return el;
  }

  function answerCheck(task, text, secs) {
    const n = Mora.count(text);
    const heardKana = Mora.read(text, null);
    const polite = /(です|ます|でした|ました|ません|でしょう)/.test(text);
    const keys = (task.keys || []).filter(k => text.includes(U.plain(k)) || heardKana.includes(Mora.kana(k)));
    const speed = secs > 3 ? Math.round(n / secs * 60) : 0;
    const min = task.min || 30;
    const crit = [
      ['len', n >= min, `Độ dài: ${n} nhịp`, n >= min ? 'đủ ý' : `còn ngắn, nói thêm một hai câu (khoảng ${min} nhịp trở lên)`],
      ['polite', polite, 'Thể lịch sự です/ます', polite ? 'dùng đúng thể lịch sự' : 'kết câu bằng です hoặc ます cho lịch sự'],
      ['topic', !(task.keys && task.keys.length) || keys.length > 0, 'Đúng chủ đề', !(task.keys && task.keys.length) || keys.length ? 'có nhắc tới ý chính' : 'chưa nhắc tới ý chính (' + task.keys.slice(0, 3).map(U.plain).join('、') + ')'],
      ['speed', speed >= 140, speed ? `Tốc độ: khoảng ${speed} nhịp/phút` : 'Tốc độ', speed >= 140 ? 'nói khá trôi chảy' : 'còn ngắt quãng, luyện nói liền mạch hơn (người Nhật nói khoảng 300–400 nhịp/phút)']
    ];
    return { n, crit, passed: crit.filter(c => c[1]).length };
  }
  function answerView(res, r) {
    return h('div.pron',
      h('div.pron-head',
        h('div.pron-score.' + (res.passed >= 3 ? 'ok' : res.passed >= 2 ? 'mid' : 'bad'), h('b', res.passed + '/4'), h('span', 'tiêu chí đạt')),
        h('div.pron-meta', r.audio ? h('button.btn.ghost.sm', { onclick: () => playBlob(r.audio) }, Icon.svg('volume'), ' Nghe lại giọng mình') : null)),
      h('ul.crit', res.crit.map(([k, ok, t, d]) => h('li.' + (ok ? 'ok' : 'no'), h('span.ck', Icon.svg(ok ? 'check' : 'x')), h('div', h('b', t), h('span', d))))),
      h('div.pron-heard', 'App nghe được: ', h('span.jp', r.text)));
  }

  return { check, view, mic, enabled, answerCheck, answerView, playBlob, kanjiNum, normNum, srcOf };
})();
