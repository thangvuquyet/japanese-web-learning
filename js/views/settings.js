App.register('more', {
  render(root) {
    const { h } = U;
    root.appendChild(UI.pageTitle('🌟', 'Khám phá'));
    const tiles = [
      ['kana', 'あ', 'Hiragana & Katakana', 'Bảng chữ, thứ tự nét, luyện nhanh'],
      ['kanji', '漢', 'Kanji', D.kanji.length + ' chữ qua Hán Việt'],
      ['grammar', '🧩', 'Ngữ pháp', D.grammar.length + ' điểm N5–N3'],
      ['words', '📚', 'Kho từ vựng', 'Tìm kiếm, nhập thêm từ'],
      ['speak', '🎤', 'Luyện nói', 'Shadowing, tự giới thiệu'],
      ['stats', '📊', 'Tiến độ', 'Biểu đồ, huy hiệu'],
      ['tips', '💡', 'Phương pháp học', 'Mẹo có cơ sở khoa học'],
      ['settings', '⚙️', 'Cài đặt', 'Giọng đọc, sao lưu']
    ];
    root.appendChild(h('div.grid2', tiles.map(([r, e, t, s]) => h('button.tile', { onclick: () => App.go(r) }, h('span.te.jp', e), t, h('span.sub', s)))));
    root.appendChild(h('div.card.tint-sky.mt2.center', FX.mascot('happy', 'sm'), h('b', 'Shiba N3'), h('div.small.muted', { style: { fontWeight: 500 } }, D.words.length.toLocaleString('vi-VN') + ' từ N5–N3 · ' + D.kanji.length + ' kanji · ' + D.grammar.length + ' điểm ngữ pháp · đề thi thử JLPT · thuật toán ôn FSRS-4.5'), h('div.small.muted', { style: { fontWeight: 500 } }, 'Mỗi ngày một chút, tiến bộ mỗi ngày')));
  }
});

App.register('tips', {
  render(root) {
    const { h } = U;
    root.appendChild(UI.pageTitle('💡', 'Phương pháp & mẹo học'));
    root.appendChild(h('div.card.tint-indigo', h('b', '7 nguyên tắc vàng'), h('ol', { style: { margin: '8px 0 0', paddingLeft: '20px', fontWeight: 500, lineHeight: 1.7 } },
      ['Tự kiểm tra thay vì đọc lại (Roediger & Karpicke, 2006).', 'Ôn ngắt quãng đúng lúc sắp quên (Cepeda và cộng sự, 2006) · app dùng FSRS.', 'Học ít mà đều: 30–45 phút mỗi ngày tốt hơn dồn cuối tuần.', 'Thuộc kana trước, bỏ romaji càng sớm càng tốt.', 'Nghe, đọc thứ mình hiểu được khoảng 95–98% (Hu & Nation, 2000).', 'Tận dụng Hán Việt để nhớ kanji, nhưng cảnh giác bẫy Hán Việt.', 'Động lực đến từ tự chủ và cảm giác giỏi lên từng ngày (Deci & Ryan, 2000).'].map(t => h('li', t)))));
    root.appendChild(h('div.col.mt', JA.tips.map(([e, t, d]) => h('div.card', h('div.tip-card', h('span.te.jp', e), h('div', h('b', t), h('p', d)))))));
    root.appendChild(h('div.card.tint-clay.mt', h('b', '📖 Tài liệu nghiên cứu đầy đủ'), h('p.small', { style: { fontWeight: 500 } }, 'Xem file TAI-LIEU-NGHIEN-CUU.md: lộ trình tiếng Nhật 0 → N3, định dạng đề JLPT, cách dùng app và danh sách nguồn tham khảo.')));
  }
});

App.register('settings', {
  render(root) {
    const { h, clear } = U;
    const p = Store.P();
    const s = Store.settings();
    root.appendChild(UI.pageTitle('⚙️', 'Cài đặt'));
    let offSync = null;
    if (Sync.enabled) {
      const box = h('div.card.sync-card');
      const draw = () => {
        const st = Sync.state;
        const label = { loading: 'Đang kết nối', signedOut: 'Chưa đăng nhập', syncing: 'Đang đồng bộ', synced: 'Đã đồng bộ', error: 'Lỗi đồng bộ' }[st.status] || '';
        const when = st.at ? ' · cập nhật lúc ' + new Date(st.at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '';
        clear(box);
        box.append(...[
          h('div.row.between.wrap', h('b', 'Đồng bộ nhiều máy'), h('span.pill' + (st.status === 'synced' ? '.ok' : st.status === 'error' ? '.bad' : ''), { role: 'status' }, label)),
          h('p.small.muted', { style: { fontWeight: 500 } }, st.user ? st.user.email + when : 'Đăng nhập cùng một tài khoản Google trên mỗi máy để tiến độ tự cập nhật.'),
          st.error ? h('p.small.sync-err', { role: 'alert' }, st.error) : null,
          h('div.row.wrap', st.user ? [h('button.btn.sm', { onclick: () => Sync.push() }, '🔄 Đồng bộ ngay'), h('button.btn.ghost.sm', { onclick: () => Sync.signOut() }, 'Đăng xuất')] : h('button.btn.sm', { onclick: () => Sync.signIn() }, 'Đăng nhập Google'))
        ].filter(Boolean));
      };
      draw();
      offSync = Sync.on(draw);
      root.appendChild(h('div.sec-title', '☁️ Đồng bộ'));
      root.appendChild(box);
    }
    root.appendChild(h('div.card',
      h('div.row', UI.avatarEl(p, 'lg'), h('div.grow', h('b', { style: { fontSize: '18px' } }, p.name), h('div.small.muted', { style: { fontWeight: 500 } }, 'Hồ sơ đang dùng')),
        h('button.btn.ghost.sm', { onclick: () => UI.profileEditor(p) }, '✏️ Sửa'), Store.all().length > 1 ? h('button.btn.ghost.sm', { onclick: UI.profileSwitcher }, '🔄 Đổi') : null)));

    root.appendChild(h('div.sec-title', '🎨 Giao diện'));
    const themeRow = h('div.row.wrap');
    const paintTheme = () => { clear(themeRow); [['auto', 'Tự động'], ['light', 'Sáng'], ['dark', 'Tối']].forEach(([k, l]) => themeRow.appendChild(h('button.btn.sm' + ((s.theme || 'auto') === k ? '' : '.ghost'), { onclick: () => { s.theme = k; Store.save(true); App.applyTheme(); UI.topbar(); paintTheme(); } }, l))); };
    paintTheme();
    root.appendChild(h('div.card', h('div.small', { style: { fontWeight: 600, marginBottom: '8px' } }, 'Chế độ màu: tự động theo máy, hoặc chọn sáng, tối'), themeRow));

    root.appendChild(h('div.sec-title', '🎯 Mục tiêu'));
    const goalRow = h('div.row.wrap');
    const paintGoal = () => { clear(goalRow); [[20, 'Nhẹ nhàng'], [40, 'Đều đặn'], [70, 'Chăm chỉ'], [110, 'Tăng tốc']].forEach(([v, l]) => goalRow.appendChild(h('button.btn.sm' + (p.goal === v ? '' : '.ghost'), { onclick: () => { p.goal = v; p.edited = Date.now(); Store.save(true); paintGoal(); UI.topbar(); } }, `${l} · ${v} XP`))); };
    paintGoal();
    const dateIn = h('input.input', { type: 'date', value: s.examDate || '', onchange: e => { s.examDate = e.target.value; s.examAt = Date.now(); Store.save(true); FX.toast('Đã lưu ngày thi 📅'); } });
    root.appendChild(h('div.card', h('div.small', { style: { fontWeight: 600, marginBottom: '8px' } }, 'XP mỗi ngày (khoảng 1 XP ≈ 1 câu/1 thẻ)'), goalRow,
      h('div.field', h('label', '📅 Ngày thi dự kiến (hiện đếm ngược ở Trang chủ)'), dateIn),
      h('div.small.muted', { style: { fontWeight: 500 } }, 'JLPT tổ chức hai lần mỗi năm vào Chủ nhật đầu tiên của tháng 7 và tháng 12. Lịch và nơi đăng ký ở Việt Nam xem trên jlpt.jp.')));

    root.appendChild(h('div.sec-title', '🔊 Giọng đọc tiếng Nhật'));
    const voiceSel = h('select.input');
    const fillVoices = () => {
      clear(voiceSel);
      const vs = Speech.jaVoices();
      voiceSel.appendChild(h('option', { value: '' }, vs.length ? 'Tự động (khuyên dùng)' : 'Chưa tìm thấy giọng tiếng Nhật'));
      vs.forEach(v => { const o = h('option', { value: v.name }, `${v.name} (${v.lang})`); if (v.name === s.voice) o.selected = true; voiceSel.appendChild(o); });
    };
    fillVoices(); setTimeout(fillVoices, 800);
    voiceSel.addEventListener('change', () => { s.voice = voiceSel.value; Store.save(true); Speech.speak('こんにちは。シバです。'); });
    const rateVal = h('b', s.rate.toFixed(2) + 'x');
    const rate = h('input', { type: 'range', min: '0.5', max: '1.3', step: '0.05', value: s.rate, oninput: e => { s.rate = +e.target.value; rateVal.textContent = s.rate.toFixed(2) + 'x'; }, onchange: () => { Store.save(true); Speech.speak('きょうは いい てんきですね。'); } });
    root.appendChild(h('div.card', h('div.field', h('label', 'Giọng'), voiceSel), h('div.field', h('label', h('span', 'Tốc độ đọc: '), rateVal), rate),
      h('button.btn.sky.sm', { onclick: () => Speech.speak('日本語の勉強、がんばりましょう。') }, '▶️ Nghe thử'),
      h('details.mt', h('summary', { style: { fontWeight: 600, cursor: 'pointer' } }, 'Không có tiếng? Cách cài giọng tiếng Nhật'),
        h('ul.small', { style: { fontWeight: 500, lineHeight: 1.7 } },
          h('li', 'Khuyên dùng Microsoft Edge: có sẵn giọng tự nhiên "Nanami/Keita Online (Natural)".'),
          h('li', 'Windows: Cài đặt → Thời gian & ngôn ngữ → Giọng nói → Thêm giọng nói → Tiếng Nhật.'),
          h('li', 'Android (Chrome): Cài đặt → Hệ thống → Ngôn ngữ → Chuyển văn bản thành lời nói → Công cụ của Google → tải Tiếng Nhật.'),
          h('li', 'iPhone/iPad (Safari): Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói → Tiếng Nhật → tải giọng.'),
          h('li', 'Nhận dạng giọng nói (Luyện nói) cần Chrome hoặc Edge, có Internet và cho phép micro.')))));

    root.appendChild(h('div.sec-title', '振 Furigana'));
    const furiRow = h('div.row.wrap');
    const paintFuri = () => { clear(furiRow); [['on', 'Luôn hiện'], ['smart', 'Ẩn với kanji đã học'], ['off', 'Ẩn hết']].forEach(([k, l]) => furiRow.appendChild(h('button.btn.sm' + ((s.furi || 'on') === k ? '' : '.ghost'), { onclick: () => { s.furi = k; Store.save(true); paintFuri(); } }, l))); };
    paintFuri();
    root.appendChild(h('div.card', h('div.small', { style: { fontWeight: 600, marginBottom: '8px' } }, 'Chữ kana nhỏ ghi cách đọc trên kanji. Khi đã học được nhiều kanji, chọn "Ẩn với kanji đã học" để tự luyện đọc.'), furiRow));

    root.appendChild(h('div.sec-title', '🎛️ Tùy chọn'));
    const toggles = [
      ...(Clips.size ? [['clips', '🎙️ Dùng giọng chuẩn có sẵn (giống nhau trên mọi máy)']] : []),
      ['sound', '🔔 Âm thanh hiệu ứng'], ['motion', '✨ Hoạt hình & pháo giấy'], ['autoplay', '🔊 Tự đọc từ khi hiện thẻ'],
      ['showRo', '🔤 Hiện romaji (nên tắt khi đã thuộc kana)'], ['showHv', '📜 Hiện âm Hán Việt'], ['speakEx', '🎤 Có bài đọc to trong mỗi bài học'], ['unlockAll', '🔓 Mở khóa tất cả bài (học tự do)']
    ];
    root.appendChild(h('div.card', toggles.map(([k, l]) => {
      const inp = h('input', { type: 'checkbox' }); inp.checked = !!s[k];
      inp.addEventListener('change', () => { s[k] = inp.checked; if (k === 'speakEx') s.speakOff = 0; Store.save(true); if (k === 'motion') document.body.classList.toggle('reduce-motion', !s.motion); });
      return h('label.row.between', { style: { padding: '10px 0', borderBottom: '1px solid var(--line)', cursor: 'pointer' } }, h('b', l), h('span.switch', inp, h('span')));
    })));

    root.appendChild(h('div.sec-title', '💾 Sao lưu & chuyển máy'));
    const file = h('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' } });
    file.addEventListener('change', () => {
      const f = file.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = async () => {
        if (!(await FX.confirm('Nhập tiến độ?', 'Dữ liệu hiện tại trên máy này sẽ được thay bằng dữ liệu trong file.', 'Nhập', 'Thôi'))) return;
        try { Store.importJSON(rd.result); FX.toast('✅ Đã nhập tiến độ'); App.refresh(); } catch (e) { FX.toast('❌ ' + e.message); }
      };
      rd.readAsText(f);
    });
    root.appendChild(h('div.card',
      h('p.small', { style: { fontWeight: 500, marginTop: 0 } }, Sync.enabled ? 'Tiến độ lưu trên máy này và đồng bộ qua Google khi đăng nhập. Vẫn nên xuất file định kỳ để sao lưu.' : 'Tiến độ lưu trong trình duyệt của máy này. Hãy xuất file định kỳ để sao lưu, hoặc để chuyển sang điện thoại/máy khác.'),
      h('div.row.wrap',
        h('button.btn.leaf.sm', {
          onclick: () => {
            const blob = new Blob([Store.exportJSON()], { type: 'application/json' });
            const a = h('a', { href: URL.createObjectURL(blob), download: `shiba-n3-${U.dayKey()}.json` });
            document.body.appendChild(a); a.click(); a.remove();
            FX.toast('Đã tải file sao lưu 💾');
          }
        }, '⬇️ Xuất tiến độ'),
        h('button.btn.sky.sm', { onclick: () => file.click() }, '⬆️ Nhập tiến độ'), file)));

    root.appendChild(h('div.sec-title', '🧹 Khác'));
    root.appendChild(h('div.card',
      h('div.row.wrap',
        h('button.btn.ghost.sm', { onclick: async () => { if (await FX.confirm(`Xóa tiến độ của ${p.name}?`, 'Toàn bộ thẻ, điểm, huy hiệu của hồ sơ này sẽ về 0. ' + (Sync.state.user ? 'Áp dụng cho mọi máy đang đồng bộ, không thể hoàn tác.' : Sync.enabled ? 'Chỉ xóa trên máy này: khi đăng nhập đồng bộ, tiến độ trên Google sẽ được tải về lại.' : 'Không thể hoàn tác (trừ khi có file sao lưu).'), 'Xóa tiến độ', 'Thôi')) { Store.resetProfileProgress(p.id); FX.toast('Đã đặt lại tiến độ'); App.refresh(); } } }, '♻️ Đặt lại tiến độ hồ sơ này'),
        Store.all().length > 1 ? h('button.btn.red.sm', { onclick: async () => { if (await FX.confirm(`Xóa hồ sơ ${p.name}?`, Sync.state.user ? 'Hồ sơ và toàn bộ tiến độ sẽ bị xóa trên mọi máy đang đồng bộ.' : 'Hồ sơ và toàn bộ tiến độ sẽ bị xóa khỏi máy này.', 'Xóa hồ sơ', 'Thôi')) { Store.removeProfile(p.id); App.go('home'); } } }, '🗑️ Xóa hồ sơ') : null),
      h('p.small.muted', { style: { fontWeight: 500 } }, 'Nguồn: cấu trúc đề theo trang chính thức jlpt.jp; JLPT không công bố danh sách từ và kanji từ năm 2010, nên danh sách trong app được biên soạn theo các giáo trình và danh sách luyện thi phổ biến; nét chữ: KanjiVG (Ulrich Apel, CC BY-SA 3.0); thuật toán ôn: FSRS-4.5 (open-spaced-repetition). Câu hỏi, bài đọc, bài nghe do app biên soạn theo định dạng chính thức, không phải đề thi gốc.')));
    return offSync;
  }
});
