const Strokes = (() => {
  const BASE = 'https://cdn.jsdelivr.net/gh/KanjiVG/kanjivg@r20260714/kanji/';
  const NS = 'http://www.w3.org/2000/svg';
  const cache = new Map();
  const code = ch => ch.codePointAt(0).toString(16).padStart(5, '0');
  function parse(text) {
    const paths = [...text.matchAll(/<path\b[^>]*?id="kvg:[0-9a-f]+-s(\d+)"[^>]*?\sd="([^"]+)"/g)].map(m => [+m[1], m[2]]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const nums = [...text.matchAll(/<text transform="matrix\(1 0 0 1 ([\d.]+) ([\d.]+)\)">(\d+)<\/text>/g)].map(m => [+m[1], +m[2], +m[3]]);
    return paths.length ? { paths, nums } : null;
  }
  function load(ch) {
    if (cache.has(ch)) return cache.get(ch);
    const p = fetch(BASE + code(ch) + '.svg').then(r => r.ok ? r.text() : null).then(t => t ? parse(t) : null).catch(() => null);
    p.then(v => { if (!v) cache.delete(ch); });
    cache.set(ch, p);
    return p;
  }
  const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v); return e; };
  async function mount(box, ch) {
    const data = await load(ch);
    if (!data) return null;
    U.clear(box);
    const svg = el('svg', { viewBox: '0 0 109 109', class: 'kvg', 'aria-label': 'Thứ tự nét chữ ' + ch, role: 'img' });
    svg.appendChild(el('path', { d: 'M54.5 2V107M2 54.5H107', class: 'kvg-grid' }));
    const ghost = el('g', { class: 'kvg-ghost' });
    const ink = el('g', { class: 'kvg-ink' });
    const nums = el('g', { class: 'kvg-num' });
    data.paths.forEach(d => { ghost.appendChild(el('path', { d })); ink.appendChild(el('path', { d })); });
    data.nums.forEach(([x, y, n]) => { const t = el('text', { x, y }); t.textContent = n; nums.appendChild(t); });
    svg.append(ghost, ink, nums);
    box.appendChild(svg);
    let token = 0;
    async function play() {
      const my = ++token;
      const list = [...ink.children];
      list.forEach(p => { const L = p.getTotalLength ? p.getTotalLength() : 100; p.style.transition = 'none'; p.style.strokeDasharray = L; p.style.strokeDashoffset = L; });
      nums.style.opacity = '0';
      await U.sleep(80);
      for (const p of list) {
        if (my !== token) return;
        const L = parseFloat(p.style.strokeDasharray) || 100;
        const dur = Math.max(260, Math.min(900, L * 9));
        p.style.transition = `stroke-dashoffset ${dur}ms ease-in-out`;
        p.style.strokeDashoffset = '0';
        await U.sleep(dur + 140);
      }
      if (my === token) nums.style.opacity = '1';
    }
    function trace() {
      token++;
      [...ink.children].forEach(p => { p.style.transition = 'none'; p.style.strokeDashoffset = p.style.strokeDasharray || 0; });
      nums.style.opacity = '1';
      let pad = box.querySelector('canvas.trace');
      if (!pad) {
        pad = document.createElement('canvas');
        pad.className = 'trace';
        box.appendChild(pad);
        const clearBtn = document.createElement('button');
        clearBtn.className = 'btn ghost sm trace-clear';
        clearBtn.type = 'button';
        clearBtn.textContent = 'Xóa nét';
        clearBtn.addEventListener('click', () => { const c = pad.getContext('2d'); c.clearRect(0, 0, pad.width, pad.height); });
        box.appendChild(clearBtn);
        const fit = () => { const r = box.getBoundingClientRect(); pad.width = r.width * devicePixelRatio; pad.height = r.height * devicePixelRatio; };
        fit();
        const ctx = pad.getContext('2d');
        let down = false, last = null;
        const pt = e => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * devicePixelRatio, (e.clientY - r.top) * devicePixelRatio]; };
        pad.addEventListener('pointerdown', e => { down = true; last = pt(e); pad.setPointerCapture(e.pointerId); });
        pad.addEventListener('pointermove', e => {
          if (!down) return;
          const p = pt(e);
          ctx.strokeStyle = getComputedStyle(box).getPropertyValue('--ao') || '#165E83';
          ctx.lineWidth = 7 * devicePixelRatio; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
          last = p;
        });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => pad.addEventListener(ev, () => { down = false; }));
      }
      FX.toast('Tô theo nét mờ, đúng thứ tự số');
    }
    setTimeout(play, 60);
    return { count: data.paths.length, play, trace };
  }
  return { load, mount, code };
})();
