/* Giao diện: Preact + htm. State nằm trong các biến dưới đây; sửa state rồi gọi draw() hoặc change(). */
{
  const { html, render, useLayoutEffect, useRef, useState } = htmPreact;
  const E = Engine, KEY = 'xuong-he-thong-1', W = 160, H = 84, { fmt, pct } = E;
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const ICON = {
    client: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c.8-4 3.700-6 7.500-6s6.700 2 7.500 6"/>',
    dns: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c5 5 5 12 0 17M12 3.500c-5 5-5 12 0 17"/>',
    cdn: '<circle cx="12" cy="12" r="2.500"/><circle cx="5" cy="5" r="1.800"/><circle cx="19" cy="5" r="1.800"/><circle cx="5" cy="19" r="1.800"/><circle cx="19" cy="19" r="1.800"/><path d="M6.500 6.500l3.500 3.500M17.500 6.500L14 10M6.500 17.500L10 14M17.500 17.500L14 14"/>',
    lb: '<path d="M3 12h6M9 12l6-7h6M9 12h12M9 12l6 7h6"/>',
    gateway: '<path d="M4 21V9a8 8 0 0116 0v12M9 21v-9a3 3 0 016 0v9M2 21h20"/>',
    limiter: '<path d="M4 17a8.500 8.500 0 1116 0M12 16l4-6"/><circle cx="12" cy="16" r="1.300"/>',
    service: '<rect x="4" y="4" width="16" height="6.500" rx="1.500"/><rect x="4" y="13.500" width="16" height="6.500" rx="1.500"/><path d="M7.500 7.200h.1M7.500 16.700h.1"/>',
    ws: '<path d="M3 9h15l-4-4M21 15H6l4 4"/>',
    worker: '<circle cx="12" cy="12" r="3.200"/><path d="M12 3v3.500M12 17.500V21M3 12h3.500M17.500 12H21M5.600 5.600l2.500 2.500M15.900 15.900l2.500 2.500M18.400 5.600l-2.500 2.500M8.100 15.900l-2.500 2.500"/>',
    stream: '<path d="M3 7c3-3 6 3 9 0s6 3 9 0M3 13c3-3 6 3 9 0s6 3 9 0M8 19h8"/>',
    scheduler: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
    external: '<path d="M13 4h7v7M20 4l-9 9M17 14v5H5V7h5"/>',
    sql: '<ellipse cx="12" cy="6" rx="7.500" ry="2.800"/><path d="M4.500 6v12c0 1.600 3.300 2.800 7.500 2.800s7.500-1.200 7.500-2.800V6M4.500 12c0 1.600 3.300 2.800 7.500 2.800s7.500-1.200 7.500-2.800"/>',
    nosql: '<rect x="3.500" y="3.500" width="7" height="7" rx="1.300"/><rect x="13.500" y="3.500" width="7" height="7" rx="1.300"/><rect x="3.500" y="13.500" width="7" height="7" rx="1.300"/><rect x="13.500" y="13.500" width="7" height="7" rx="1.300"/>',
    redis: '<path d="M13 3L5 13.500h6L10 21l9-11h-6.500z"/>',
    search: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>',
    blob: '<path d="M4 6l2 14h12l2-14"/><ellipse cx="12" cy="6" rx="8" ry="2.500"/>',
    lock: '<rect x="5" y="10.500" width="14" height="10" rx="2"/><path d="M8 10.500V7.500a4 4 0 018 0v3"/>',
    queue: '<rect x="2.500" y="8" width="4.500" height="8" rx="1"/><rect x="9.700" y="8" width="4.500" height="8" rx="1"/><path d="M17 12h5M19.500 9.500L22 12l-2.500 2.500"/>',
    kafka: '<path d="M3 6h13M3 12h18M3 18h9"/><path d="M18 4l2.500 2L18 8M14 16l2.500 2-2.500 2"/>',
    pubsub: '<circle cx="12" cy="12" r="2"/><path d="M8 8a5.700 5.700 0 000 8M16 8a5.700 5.700 0 010 8M5 5a10 10 0 000 14M19 5a10 10 0 010 14"/>',
    dlq: '<path d="M4 13l2.500-8h11L20 13v6H4zM4 13h5l1 2.500h4l1-2.500h5"/>',
    monitor: '<path d="M3 13h4l2.500-7 4.500 12 2.500-5H21"/>',
  };

  /* ---------- state ---------- */
  let st = { pid: 'bitly', d: {}, mul: 1, tab: 'brief', solved: {}, ran: {}, ctx: null }; // phần được lưu lại
  let sel = new Set(), edgeSel = null, marks = new Set(), view = { x: 40, y: 40, k: 1 }, touched = false;
  let tour = null; // đang xem từng bước: {title, steps, i, g}; g là lời giải mẫu tạm thay cho bài của bạn
  let hov = null; // ô hoặc dây đang rê chuột: chỉ chỗ đó hiện chi tiết
  let drag = null, pal = null, menu = false, dialog = null, toastMsg = '', dl = null, gw = 600, gh = 74;
  let rev = 0, dirty = true, memo = {};
  const hist = {}, fut = {}, heights = {}, root = document.getElementById('app');
  const P = () => { const p = ALL().find(p => p.id === st.pid) || PROBLEMS[0]; return p.id === 'free' && st.ctx ? { ...p, ctx: { ...p.ctx, ...st.ctx } } : p; };
  const G = () => tour && tour.g ? tour.g : st.d[st.pid] || (st.d[st.pid] = startOf(P()));
  /* bài tự tạo: st.mine lưu đề, thiết kế nằm trong st.d như mọi bài khác */
  const MINE = o => ({ ...o, g: 'M', custom: true, orig: 'Bài của tôi', lv: 0, u: '', extra: [], hints: [], why: [] });
  const ALL = () => [...PROBLEMS, ...(st.mine || []).map(MINE)];
  const graded = p => !!p.sol || !!p.custom, hasSol = p => !!(p.sol || p.solG);
  const startOf = p => p.custom ? { nodes: [{ id: 'u', type: 'client', x: 40, y: 168, name: E.TYPES.client.n, cfg: {}, off: false }], edges: [] } : E.build(p.start);
  const solOf = p => p.custom ? JSON.parse(JSON.stringify(p.solG)) : E.build(p.sol);
  const node = id => G().nodes.find(n => n.id === id), picked = () => G().nodes.find(n => sel.has(n.id));
  const uid = p => p + Math.random().toString(36).slice(2, 8), topic = k => TOPICS.find(t => t.k === k);

  /* tính một lần cho mỗi phiên bản thiết kế, kéo chuột không phải tính lại */
  const once = (k, key, f) => { const m = memo[k]; if (m && m.key === key) return m.v; const v = f(); memo[k] = { key, v }; return v; };
  const cur = () => once('sim', rev + '|' + st.mul, () => E.sim(G(), P().ctx, { mul: st.mul }));
  const grade = () => once('grade', rev, () => E.grade(G(), P()));
  const limits = () => once('limits', rev, () => E.limits(G(), P().ctx).filter(l => !l.async && l.at < 100));
  const avail = () => once('avail', rev, () => E.spofs(G(), P().ctx).avail);

  function clean(g) {
    const nodes = (g.nodes || []).filter(n => n && E.TYPES[n.type]).slice(0, 120).map(n => {
      const cfg = E.defaults(n.type);
      for (const f of E.TYPES[n.type].cfg) {
        const v = (n.cfg || {})[f.k];
        if (f.kind === 'num' && isFinite(v) && v != null) cfg[f.k] = Math.min(f.max, Math.max(f.min, Math.round(+v)));
        if (f.kind === 'bool' && typeof v === 'boolean') cfg[f.k] = v;
        if (f.kind === 'sel' && f.opts.some(o => o[0] === String(v))) cfg[f.k] = String(v);
      }
      return { id: String(n.id).replace(/[^\w-]/g, '_'), type: n.type, x: +n.x || 0, y: +n.y || 0, name: String(n.name || E.TYPES[n.type].n).slice(0, 40), cfg, off: !!n.off };
    });
    const ids = new Set(nodes.map(n => n.id));
    const edges = (g.edges || []).map(e => ({ id: uid('e'), a: String(e.a).replace(/[^\w-]/g, '_'), b: String(e.b).replace(/[^\w-]/g, '_'), t: ['read', 'write', 'all', 'none'].includes(e.t) ? e.t : 'auto' })).filter(e => ids.has(e.a) && ids.has(e.b) && e.a !== e.b);
    return { nodes, edges };
  }
  function cleanProblem(o) {
    const c = o.ctx || {}, s = o.sla || {}, n = (v, d, a, b) => clamp(isFinite(v) && v !== '' && v != null ? +v : d, a, b), t = (v, l) => String(v == null ? '' : v).trim().slice(0, l);
    const p = { id: /^my-[a-z0-9]+$/.test(o.id) ? o.id : uid('my-'), n: t(o.n, 60) || 'Bài chưa đặt tên', story: t(o.story, 1500), req: (Array.isArray(o.req) ? o.req : []).map(x => t(x, 200)).filter(Boolean).slice(0, 15),
      ctx: { rps: n(c.rps, 5000, 1, 1e7), read: n(c.read, .8, 0, 1), stat: n(c.stat, 0, 0, 1), spike: n(c.spike, 3, 1, 100), extCap: n(c.extCap, 5000, 1, 1e7), strong: !!c.strong },
      sla: { r: n(s.r, 100, 1, 60000), w: n(s.w, 200, 1, 60000), a: n(s.a, .999, .9, .9999) }, need: TOPICS.map(x => x.k).filter(k => (o.need || []).includes(k)), budget: Math.round(n(o.budget, 0, 0, 1e6)), solG: null };
    if (c.rpo === 'region') p.ctx.rpo = 'region';
    if (o.solG && Array.isArray(o.solG.nodes)) p.solG = clean(o.solG);
    return p;
  }
  function load(o) {
    if (!o || typeof o !== 'object') return;
    st = { ...st, ...o, d: {}, mine: (Array.isArray(o.mine) ? o.mine : []).map(cleanProblem) };
    for (const k in o.d || {}) if (ALL().some(p => p.id === k)) { try { st.d[k] = clean(o.d[k]); } catch (e) { /* bỏ bản lưu hỏng */ } }
    if (!ALL().some(p => p.id === st.pid)) st.pid = 'bitly';
    st.mul = Math.min(100, Math.max(.1, +st.mul || 1));
  }

  /* ---------- vẽ ---------- */
  function draw() {
    render(html`<${App} />`, root);
    if (!dirty) return;
    dirty = false; let moved = false;
    for (const el of root.querySelectorAll('.nd')) { const h = el.offsetHeight; if (heights[el.dataset.id] !== h) { heights[el.dataset.id] = h; moved = true; } }
    if (moved) render(html`<${App} />`, root);
  }
  /* thiết kế hoặc đề bài đã đổi: tính lại, lưu, vẽ */
  function change() {
    tour = null;
    rev++; dirty = true; const p = P(), r = grade();
    if (graded(p) && r.pass === r.total && !st.solved[p.id] && !(st.seen || {})[p.id]) { st.solved[p.id] = 1; toast('Đạt mọi tiêu chí. Làm tốt lắm.'); }
    save(); draw();
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* chế độ riêng tư */ } };
  const snap = () => { (hist[st.pid] || (hist[st.pid] = [])).push(JSON.stringify(G())); if (hist[st.pid].length > 100) hist[st.pid].shift(); fut[st.pid] = []; };
  const seen = v => { st.seen = { ...(st.seen || {}), [st.pid]: v }; };
  const locked = () => { if (tour && tour.g) { toast('Đang xem lời giải mẫu. Đóng phần từng bước rồi sửa bài của bạn.'); return true; } tour = null; };
  const edit = f => { if (locked()) return; touched = true; snap(); f(G()); marks = new Set(); change(); };
  function step(from, to) {
    if (locked()) return; const a = from[st.pid]; if (!a || !a.length) return;
    (to[st.pid] || (to[st.pid] = [])).push(JSON.stringify(G())); st.d[st.pid] = JSON.parse(a.pop()); rev++;
    if (from === hist && graded(P()) && grade().pass < grade().total) seen(false);
    prune(); change();
  }
  const undo = () => step(hist, fut), redo = () => step(fut, hist);
  const prune = () => { const ids = new Set(G().nodes.map(n => n.id)); sel = new Set([...sel].filter(i => ids.has(i))); if (!G().edges.some(e => e.id === edgeSel)) edgeSel = null; marks = new Set(); };
  const replace = g => { tour = null; sel = new Set(); edgeSel = null; touched = false; snap(); st.d[st.pid] = g; prune(); change(); fit(); };
  let tt; const toast = m => { toastMsg = m; draw(); clearTimeout(tt); tt = setTimeout(() => { toastMsg = ''; draw(); }, 2800); };
  const setTab = t => { st.tab = t; save(); draw(); };
  const setMul = m => { st.mul = Math.abs(m - 1) < .04 ? 1 : m; dirty = true; draw(); };
  function openProblem(pid) { tour = null; Object.assign(st, { pid, tab: 'brief', mul: 1 }); sel = new Set(); edgeSel = null; marks = new Set(); touched = false; dialog = null; change(); fit(); }

  /* ---------- khung nhìn ---------- */
  const rect = () => document.getElementById('cv').getBoundingClientRect();
  const toW = (cx, cy) => { const r = rect(); return { x: (cx - r.left - view.x) / view.k, y: (cy - r.top - view.y) / view.k }; };
  const mid = () => { const r = rect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  function fit() {
    const N = G().nodes, r = rect();
    if (!N.length || !r.width) view = { x: 40, y: 40, k: 1 };
    else {
      const x0 = Math.min(...N.map(n => n.x)), y0 = Math.min(...N.map(n => n.y)), x1 = Math.max(...N.map(n => n.x + W)), y1 = Math.max(...N.map(n => n.y + H)), p = r.width < 500 ? 16 : 34, bar = document.getElementById('tour'), foot = bar ? bar.offsetHeight + 8 : 30;
      const k = Math.max(.25, Math.min(1.15, (r.width - p * 2) / (x1 - x0), (r.height - p * 2 - foot) / (y1 - y0)));
      view = { k, x: (r.width - (x0 + x1) * k) / 2, y: (r.height - foot + 4 - (y0 + y1) * k) / 2 };
      if (tour && k < .85) { // sơ đồ lớn: phóng vào hai thành phần của bước hiện tại
        const ref = tour.steps[tour.i][0], F = (ref[0] === '@' ? [ref.slice(1)] : ref.split('>')).map(node), a0 = Math.min(...F.map(n => n.x)), a1 = Math.max(...F.map(n => n.x + W)), b0 = Math.min(...F.map(n => n.y)), b1 = Math.max(...F.map(n => n.y + H));
        const z = Math.max(k, Math.min(1, (r.width - 40) / (a1 - a0), (r.height - foot - 30) / (b1 - b0)));
        view = { k: z, x: (r.width - (a0 + a1) * z) / 2, y: (r.height - foot - (b0 + b1) * z) / 2 };
      }
    }
    draw();
  }
  function zoomAt(f, cx, cy) { const r = rect(), k = clamp(view.k * f, .2, 2.5), px = cx - r.left, py = cy - r.top; view = { k, x: px - (px - view.x) * k / view.k, y: py - (py - view.y) * k / view.k }; touched = true; draw(); }

  /* ---------- thao tác trên thiết kế ---------- */
  function addNode(type, x, y, near) {
    if (locked()) return;
    const id = uid('n'), X = Math.round((x - W / 2) / 10) * 10; let Y = Math.round((y - H / 2) / 10) * 10;
    while (near && G().nodes.some(n => Math.abs(n.x - X) < W + 10 && Math.abs(n.y - Y) < H + 10)) Y += 90; // thêm bằng cách bấm: tìm chỗ trống phía dưới
    sel = new Set([id]); edgeSel = null; st.tab = 'cfg';
    edit(g => g.nodes.push({ id, type, x: X, y: Y, name: E.TYPES[type].n, cfg: E.defaults(type) }));
  }
  function connect(a, b) {
    if (a === b || !node(b)) return;
    if (node(b).type === 'client') return toast('Người dùng chỉ phát request, không nhận dây vào.');
    if (G().edges.some(e => e.a === a && e.b === b)) return toast('Hai thành phần này đã nối rồi.');
    if (G().edges.some(e => e.a === b && e.b === a)) return toast(`${node(b).name} đã nối tới ${node(a).name} rồi. Kết quả tự trả về theo dây đó. Muốn đổi hướng thì bấm vào dây, chọn Đảo chiều.`);
    edit(g => g.edges.push({ id: uid('e'), a, b, t: 'auto' }));
  }
  const act = {
    del() { if (sel.size || edgeSel) edit(g => { g.nodes = g.nodes.filter(n => !sel.has(n.id)); g.edges = g.edges.filter(e => e.id !== edgeSel && !sel.has(e.a) && !sel.has(e.b)); sel = new Set(); edgeSel = null; }); },
    dup() { if (sel.size) edit(g => { const m = {}; for (const n of g.nodes.filter(n => sel.has(n.id))) { m[n.id] = uid('n'); g.nodes.push({ ...n, id: m[n.id], x: n.x + 40, y: n.y + 90, cfg: { ...n.cfg } }); } g.edges.filter(e => m[e.a] && m[e.b]).forEach(e => g.edges.push({ ...e, id: uid('e'), a: m[e.a], b: m[e.b] })); sel = new Set(Object.values(m)); }); },
    off() { edit(() => { const n = picked(); n.off = !n.off; }); },
    flip() { const e = G().edges.find(e => e.id === edgeSel); if (node(e.a).type === 'client') return toast('Người dùng chỉ phát request, không nhận dây vào.'); edit(() => { [e.a, e.b] = [e.b, e.a]; }); },
    clear() { replace({ nodes: [], edges: [] }); },
    reset() { seen(false); replace(startOf(P())); toast('Đã về bản đầu. Hoàn tác để lấy lại bài cũ.'); },
    sol() { seen(true); st.mul = 1; replace(solOf(P())); toast('Đây là một lời giải trong nhiều cách. Hoàn tác để về bài của bạn.'); },
    tidy() {
      const ix = E.index(G()), lv = {}; ix.order.forEach(id => { lv[id] = lv[id] || 0; ix.fwd[id].forEach(e => lv[e.b] = Math.max(lv[e.b] || 0, lv[id] + 1)); });
      edit(g => { const col = {}, mx = Math.max(0, ...Object.values(lv)); g.nodes.forEach(n => { const c = lv[n.id] ?? (n.type === 'monitor' ? 1 : mx); (col[c] = col[c] || []).push(n); }); const tall = Math.max(...Object.values(col).map(c => c.length)), gap = mx > 4 ? 214 : 252; for (const c in col) col[c].sort((a, b) => a.y - b.y).forEach((n, i) => { n.x = 40 + c * gap; n.y = 40 + (i + (tall - col[c].length) / 2) * 120; }); }); touched = false; fit();
    },
    json() { dialog = 'json'; draw(); },
    make() { if (!st.form || st.form.id) st.form = blankForm(); dialog = 'edit'; draw(); },
    makeFrom() { const c = P().ctx; st.form = { ...blankForm(), rps: c.rps, read: Math.round(c.read * 100), stat: Math.round(c.stat * 100), spike: c.spike, strong: c.strong, copy: true }; dialog = 'edit'; draw(); },
    editMine() { st.form = toForm(P()); dialog = 'edit'; draw(); },
    keepSol() { const g = JSON.parse(JSON.stringify(G())); st.mine = st.mine.map(p => p.id === st.pid ? { ...p, solG: g } : p); seen(true); change(); toast('Đã lưu thiết kế này làm lời giải mẫu.'); },
    removeMine() { const id = st.pid; st.mine = st.mine.filter(p => p.id !== id); for (const o of [st.d, st.solved, st.ran, hist, fut]) delete o[id]; openProblem('free'); toast('Đã xoá bài.'); },
    png,
  };
  function runTest(id) {
    const all = id === 'all', L = new Set(st.ran[st.pid] || []); (all ? E.TESTS.map(t => t.id) : [id]).forEach(x => L.add(x)); st.ran[st.pid] = [...L];
    if (!all) { const r = E.test(id, G(), P().ctx); if (r.mul) st.mul = r.mul; marks = new Set(r.bad || []); }
    dirty = true; save(); draw();
  }

  const many = c => c.auto ? `${c.n}–${c.n * 3}` : c.n;
  const SUB = {
    service: c => `${many(c)} máy cỡ ${c.size}`, worker: c => `${many(c)} máy cỡ ${c.size}`, ws: c => `${many(c)} máy`, gateway: c => `${c.n} máy`, limiter: c => `${c.n} máy`, stream: c => `${c.n} máy`,
    sql: c => `${c.sh > 1 ? c.sh + ' shard' : 'Máy'} cỡ ${c.size}${c.rep ? `, ${c.rep} bản sao` : ''}`, nosql: c => `${c.n} máy, ${c.rf} bản sao`, redis: c => ({ cache: `Có sẵn ${{ 10: 70, 60: 85, 600: 95 }[c.ttl]}%`, counter: 'Bộ đếm', store: 'Kho dựng sẵn' }[c.role]) + (c.n > 1 ? `, ${c.n} máy` : ''),
    kafka: c => `${c.part} partition`, queue: c => c.mode === 'fifo' ? 'Giữ thứ tự' : 'Không giữ thứ tự', lock: c => c.ttl === 'none' ? 'Không hết hạn' : 'Có TTL', cdn: c => `Có sẵn ${c.ttl}% file`, search: c => `${c.n} máy`, scheduler: c => c.ha ? 'Có dự phòng' : 'Một bản',
  };

  /* ---------- mảnh nhỏ ---------- */
  const Glyph = ({ t }) => html`<span class="gl" style=${{ '--c': `var(--${E.TYPES[t].hue || E.TYPES[t].cat})` }}><svg viewBox="0 0 24 24" dangerouslySetInnerHTML=${{ __html: ICON[t] }} /></span>`;
  const MK = { ok: 'M2 6.5l2.7 2.7L10 3', fail: 'M3 3l6 6M9 3l-6 6', warn: 'M6 2.5v4M6 9.5v.1', na: 'M3 6h6' }, MKN = { ok: 'Đạt', fail: 'Chưa đạt', warn: 'Cần xem', na: 'Chưa áp dụng' };
  const Mark = ({ s }) => html`<span class="st ${s}" role="img" aria-label=${MKN[s]}><svg viewBox="0 0 12 12"><path d=${MK[s]} /></svg></span>`;
  const Btn = ({ on, main, id, children }) => html`<button id=${id} class=${main ? 'btn main' : 'btn'} onClick=${on}>${children}</button>`;
  const Facts = ({ rows }) => html`<div class="facts">${rows.map(([a, b]) => html`<div><b>${b}</b><span>${a}</span></div>`)}</div>`;
  const Link = ({ u, children }) => html`<a href=${HI + u} target="_blank" rel="noopener">${children}</a>`;
  const Ic = ({ d }) => html`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d=${d} /></svg>`;

  /* ---------- thanh trên ---------- */
  function Top() {
    const p = P(), r = grade();
    return html`<header id="top">
      <h1>Xưởng thiết kế hệ thống</h1>
      <button id="pick" aria-haspopup="dialog" onClick=${() => { dialog = 'probs'; draw(); }}><span>${p.n}</span><svg width="10" height="7" viewBox="0 0 10 7" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M1 1l4 4 4-4" /></svg></button>
      <button class="ic" id="undo" aria-label="Hoàn tác" title="Hoàn tác (Ctrl Z)" disabled=${!(hist[st.pid] || []).length} onClick=${undo}><${Ic} d="M8 5L4 9l4 4M4 9h10a6 6 0 010 12h-3" /></button>
      <button class="ic" id="redo" aria-label="Làm lại" title="Làm lại (Ctrl Shift Z)" disabled=${!(fut[st.pid] || []).length} onClick=${redo}><${Ic} d="M16 5l4 4-4 4M20 9H10a6 6 0 000 12h3" /></button>
      <span class="sp"></span>
      ${hasSol(p) && html`<button id="solBtn" class="wide" onClick=${act.sol}>Lời giải mẫu</button>`}
      <button id="gradeBtn" onClick=${() => setTab('grade')}>Chấm bài ${r.pass}/${r.total}</button>
      <button class="ic" id="more" aria-label="Thêm lựa chọn" aria-haspopup="menu" onClick=${e => { e.stopPropagation(); menu = !menu; draw(); }}><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg></button>
      <claude-people></claude-people><claude-comment></claude-comment><claude-share></claude-share>
    </header>`;
  }
  function Menu() {
    const ref = useRef();
    useLayoutEffect(() => { const el = ref.current, r = document.getElementById('more').getBoundingClientRect(); el.style.top = r.bottom + 6 + 'px'; el.style.left = clamp(r.right - el.offsetWidth, 8, innerWidth - el.offsetWidth - 8) + 'px'; el.querySelector('button').focus(); }, []);
    const items = [['make', 'Tạo bài mới'], hasSol(P()) && ['sol', 'Lời giải mẫu'], ['tidy', 'Tự sắp xếp'], ['reset', 'Làm lại từ đầu'], ['json', 'Xuất / nhập JSON'], dl && ['png', 'Tải ảnh PNG']].filter(Boolean);
    return html`<div id="menu" ref=${ref}>${items.map(([k, n]) => html`<button data-m=${k} onClick=${() => { menu = false; act[k](); draw(); }}>${n}</button>`)}</div>`;
  }

  /* ---------- thư viện ---------- */
  let eat = false; // vừa kéo xong thì bỏ qua cú click theo sau
  const palDown = (t, ev) => { eat = false; if (ev.button === 0) pal = { t, x: ev.clientX, y: ev.clientY, id: ev.pointerId }; };
  const palClick = t => { if (eat) { eat = false; return; } const p = toW(...mid()); addNode(t, p.x, p.y, true); };
  const Palette = () => html`<nav id="pal" aria-label="Thư viện thành phần">${Object.entries(E.CATS).map(([c, n]) => html`<div><h2>${n}</h2>${Object.entries(E.TYPES).filter(([, t]) => t.cat === c).map(([k, t]) => html`
    <button data-type=${k} title=${t.n + ': ' + t.d} aria-label=${'Thêm ' + t.n} onPointerDown=${ev => palDown(k, ev)} onClick=${() => palClick(k)}><${Glyph} t=${k} /><span>${t.n}</span></button>`)}</div>`)}</nav>`;

  /* ---------- bảng vẽ ---------- */
  const hOf = id => heights[id] || H;
  function anchor(a, b) {
    const ah = hOf(a.id), bh = hOf(b.id), dx = b.x - a.x, dy = (b.y + bh / 2) - (a.y + ah / 2);
    if (Math.abs(dx) - W > 20) { const s = dx > 0; return [s ? a.x + W : a.x, a.y + ah / 2, s ? b.x : b.x + W, b.y + bh / 2, s ? 1 : -1, 0]; }
    const s = dy > 0; return [a.x + W / 2, s ? a.y + ah : a.y, b.x + W / 2, s ? b.y : b.y + bh, 0, s ? 1 : -1];
  }
  function curve([x1, y1, x2, y2, h, v]) {
    const c = h ? Math.max(24, Math.abs(x2 - x1) * .45) : Math.max(20, Math.abs(y2 - y1) * .45);
    return { d: `M${x1} ${y1}C${x1 + h * c} ${y1 + v * c} ${x2 - h * c} ${y2 - v * c} ${x2} ${y2}`, x: (x1 + x2) / 2, y: (y1 + y2) / 2,
      at: t => { const q = 1 - t, B = (p0, p1, p2, p3) => q * q * q * p0 + 3 * q * q * t * p1 + 3 * q * t * t * p2 + t * t * t * p3; return [B(x1, x1 + h * c, x2 - h * c, x2), B(y1, y1 + v * c, y2 - v * c, y2)]; } };
  }
  /* mỗi dây đang làm gì: [chữ ngắn trên dây, câu đầy đủ khi xem từng bước] */
  function say(a, b, e, f) {
    const r = f ? f.r + f.s : 0, w = f ? f.w : 0, A = a.name, B = b.name, bg = ['worker', 'stream', 'scheduler'].includes(a.type), db = ['sql', 'nosql'];
    const cached = G().edges.some(x => x.a === a.id && (n => n && n.type === 'redis' && n.cfg.role === 'cache')(node(x.b)));
    switch (b.type) {
      case 'cdn': return ['lấy file tĩnh', `Ảnh, CSS, video lấy từ ${B} ở gần người dùng, không chạm tới server.`];
      case 'dns': return ['hỏi địa chỉ', `${B} chỉ đường tới region gần nhất còn sống.`];
      case 'lb': return ['', `Request đi vào ${B}. Nó chọn một máy đang rảnh để giao việc.`];
      case 'gateway': return ['', `Request đi vào ${B}, nơi kiểm tra đăng nhập, hạn mức và chọn service phù hợp.`];
      case 'limiter': return ['xét hạn mức', `${B} kiểm tra người này có gọi quá nhiều không.`];
      case 'service': case 'ws': return a.type === 'lb' ? ['chia đều', `${A} giao request cho một máy của ${B}.`] : a.type === 'gateway' ? [r && !w ? 'lượt đọc' : w && !r ? 'lượt ghi' : 'chuyển tiếp', `${A} chuyển ${r && !w ? 'lượt đọc' : w && !r ? 'lượt ghi' : 'request'} cho ${B}.`] : a.type === 'client' ? ['gọi thẳng', `Người dùng gọi thẳng vào ${B}, không có gì chia tải ở giữa.`] : ['gọi', `${A} gọi ${B} và chờ kết quả.`];
      case 'redis': return ['limiter', 'gateway'].includes(a.type) ? ['trừ hạn mức', `${A} trừ hạn mức của người dùng trong ${B}. Mọi máy dùng chung con số này.`] : b.cfg.role === 'counter' ? ['cộng bộ đếm', `${A} tăng hoặc giảm bộ đếm trong ${B} bằng một lệnh không thể bị chen ngang.`] : b.cfg.role === 'store' ? bg ? ['ghi sẵn', `${A} ghi sẵn kết quả vào ${B} để lúc đọc không phải tính lại.`] : ['đọc bản dựng sẵn', `${A} đọc kết quả đã dựng sẵn trong ${B}.`] : ['tìm trong cache', `${A} tìm trong ${B} trước. Có sẵn thì trả lời ngay.`];
      case 'sql': case 'nosql': return a.type === 'redis' ? ['cache không có', `${A} không có dữ liệu thì đọc từ ${B}.`] : bg ? r && !w ? ['tra cứu', `${A} tra cứu trong ${B}.`] : ['ghi kết quả', `${A} ghi kết quả vào ${B}.`] : r && w ? [cached ? 'cache thiếu và lượt ghi' : 'đọc và ghi', cached ? `${A} đọc ${B} khi cache không có, và ghi mọi thay đổi vào đây.` : `${A} đọc và ghi trực tiếp vào ${B}.`] : r ? [cached ? 'không có trong cache' : 'đọc', cached ? `Cache không có thì ${A} mới đọc ${B}, rồi cất vào cache cho lần sau.` : `${A} đọc từ ${B}.`] : ['ghi', `${A} lưu thay đổi vào ${B}.`];
      case 'search': return bg || db.includes(a.type) ? ['cập nhật index', `${A} cập nhật dữ liệu tìm kiếm trong ${B}.`] : ['tìm kiếm', `${A} tìm theo từ khoá trong ${B}.`];
      case 'blob': return a.type === 'cdn' ? ['lấy bản gốc', `${A} chưa có file thì lấy từ ${B} một lần rồi giữ lại.`] : r && !w ? ['lấy file', `${A} lấy file từ ${B}.`] : ['lưu file', `${A} lưu file vào ${B}.`];
      case 'lock': return ['giữ khoá', `${A} xin khoá ở ${B} để không ai làm cùng việc này cùng lúc.`];
      case 'queue': case 'kafka': return db.includes(a.type) ? ['phát thay đổi', `Mỗi thay đổi trong ${A} được đọc ra và phát vào ${B} (CDC).`] : a.type === 'blob' ? ['báo có file', `${A} báo có file mới vào ${B}.`] : ['xếp hàng', `${A} đưa việc vào ${B} rồi trả lời ngay, không chờ làm xong.`];
      case 'pubsub': return ['chuyển tin', `${A} phát tin qua ${B} tới các server khác.`];
      case 'worker': case 'stream': return ['lấy việc', `${B} lấy từng việc từ ${A} theo tốc độ của nó.`];
      case 'scheduler': return ['việc đến hạn', `${B} lấy các việc sắp đến giờ từ ${A}.`];
      case 'external': return ['gọi ra ngoài', `${A} gọi ${B}. Bên này chậm hay sập là ngoài tầm kiểm soát.`];
      case 'dlq': return ['message hỏng', `Message thử nhiều lần vẫn lỗi được chuyển sang ${B}.`];
      case 'monitor': return ['số liệu', `${A} gửi số liệu và log về ${B}.`];
      default: return ['', `${A} gọi ${B}.`];
    }
  }
  const wrap = (t, n) => { const o = ['']; for (const w of t.split(' ')) { const l = o[o.length - 1]; if (l && (l + ' ' + w).length > n) o.push(w); else o[o.length - 1] = (l + ' ' + w).trim(); } return o.filter(Boolean); };
  function wirePath(e, a, b) {
    const pair = G().edges.some(x => x.a === b.id && x.b === a.id), an = anchor(a, b), off = pair ? a.id < b.id ? -11 : 11 : 0; // hai dây ngược chiều thì tách ra hai bên
    if (an[4]) { an[1] += off; an[3] += off; } else { an[0] += off; an[2] += off; }
    return { c: curve(an), pair };
  }
  /* xếp chữ cho mọi dây: tìm chỗ không đè lên ô và chữ khác, hết chỗ thì chỉ ghi số, vẫn không được thì ẩn */
  const focus = () => hov || (sel.size === 1 ? [...sel][0] : edgeSel);
  const lit = e => st.detail || [e.id, e.a, e.b].includes(focus());
  function layLabels(by) {
    const s = cur(), out = {}, taken = G().nodes.map(n => [n.x - 3, n.y - 3, n.x + W + 3, n.y + hOf(n.id) + 3]), free = q => !taken.some(t => q[0] < t[2] && q[2] > t[0] && q[1] < t[3] && q[3] > t[1]);
    const L = G().edges.filter(e => by[e.a] && by[e.b]).map(e => { const f = s.edge[e.id], a = by[e.a], b = by[e.b]; return { e, a, b, f, v: f ? f.s + f.r + f.w : 0, ...wirePath(e, a, b) }; }).sort((p, q) => q.v - p.v);
    for (const o of L) {
      const { e, a, b, f, v, c } = o, side = Math.abs(b.x - a.x) - W <= 20, wide = view.k >= .72 || !st.detail, res = out[e.id] = { c, v, words: [], side, lx: 0, ly: 0 };
      const num = v && b.type !== 'dlq' ? fmt(v) + (wide ? '/s' : '') : '', tag = wide ? '' : { read: 'đọc ', write: 'ghi ' }[e.t] || '', full = wide ? [...wrap(say(a, b, e, f)[0], 13), st.detail ? num : ''].filter(Boolean) : [];
      if (tour || (o.pair && !v) || !lit(e)) continue;
      const tries = [full, num ? [tag + num] : e.t === 'none' ? ['tắt'] : []].filter(w => w.length);
      find: for (const w of tries) for (const t of [.5, .4, .6, .3, .7]) for (const up of side ? [0] : Math.abs(b.y - a.y) < 30 ? [w.length * 8 + 4, -w.length * 8 - 8] : [0, w.length * 8 + 4, -w.length * 8 - 4]) {
        const [x, y] = c.at(t), wd = Math.max(...w.map(q => q.length)) * 7.6, ht = w.length * 16, lx = side ? x + 9 : x, cy = y - up, q = [side ? lx : lx - wd / 2, cy - ht / 2, side ? lx + wd : lx + wd / 2, cy + ht / 2];
        if (free(q)) { taken.push(q); Object.assign(res, { words: w, lx, ly: cy + 4.5 }); break find; }
      }
    }
    return out;
  }
  function Wire({ e, a, b, tr, lab }) {
    const { c, v, words, lx, ly, side } = lab, lg = Math.log10(v + 1), on = e.id === edgeSel, nb = cur().node[b.id];
    const as = ['queue', 'kafka', 'pubsub', 'dlq', 'monitor'].includes(b.type) || ['queue', 'kafka', 'pubsub'].includes(a.type), bad = nb && nb.u > 1.001;
    return html`<g class=${tr ? tr.on ? 't-on' : tr.n ? 't-past' : 't-dim' : ''}><path class=${`w${as ? ' async' : ''}${v ? '' : ' idle'}${!tr && !st.detail && lit(e) ? ' lit' : ''}${on ? ' sel' : ''}`} d=${c.d} stroke-width=${on || (tr && tr.on) ? 2.6 : 1.4} marker-end="url(#ar)" />
      ${(tr ? tr.on : v > 0 && (bad || lit(e))) && html`<path class=${bad ? 'dash bad' : 'dash'} d=${c.d} stroke-width=${(2.4 + lg * .55).toFixed(1)} style=${{ animationDuration: Math.max(.25, 1.9 - lg * .3).toFixed(2) + 's' }} />`}
      <path class="hit" data-e=${e.id} d=${c.d} />
      ${tr ? tr.n > 0 && html`<g class="num"><circle cx=${c.x} cy=${c.y} r="12" /><text x=${c.x} y=${c.y + 4.5} text-anchor="middle">${tr.n}</text></g>` : words.map((t, i) => html`<text class=${st.detail && i === words.length - 1 && v ? 'wl nb' : 'wl'} x=${lx} y=${ly + (i - (words.length - 1) / 2) * 16} style=${side ? 'text-anchor:start' : ''}>${t}</text>`)}</g>`;
  }
  function Node({ n, tr }) {
    const r = cur().node[n.id], bg = ['worker', 'stream'].includes(n.type), u = r ? r.u : 0, hot = u > 1.001 && !n.off, over = hot && !bg, lag = hot && bg;
    const sub = n.off ? 'Đang tắt' : over ? u >= 2 ? `Quá tải ${fmt(u)} lần` : `Quá tải, cần ${pct(u, 0)}` : lag ? `Tồn +${fmt(r.backlog)}/s` : n.type === 'client' ? fmt(r ? r.load : 0) + ' req/s' : SUB[n.type] ? SUB[n.type](n.cfg) : '';
    const alert = n.off || hot, bar = st.detail && r && r.load > 0 && r.cap !== Infinity && n.type !== 'client', drop = drag && drag.k === 'wire' && drag.over === n.id && n.id !== drag.a;
    const cls = ['nd', !st.detail && 'mini', sel.has(n.id) && 'sel', over && 'over', lag && 'lag', n.off && 'dead', marks.has(n.id) && 'mark', drop && 'drop', tr].filter(Boolean).join(' ');
    return html`<div class=${cls} tabindex="0" data-id=${n.id} aria-label=${n.name + ', ' + sub} style=${{ left: n.x + 'px', top: n.y + 'px' }}>
      <${Glyph} t=${n.type} /><div><b>${n.name}</b>${sub && (st.detail || alert) && html`<small>${sub}</small>`}</div>
      ${bar && html`<div class="use" title="Phần trăm công suất đang dùng"><div class="bar"><i style=${{ width: clamp(u * 100, 2, 100) + '%' }} /></div>${!hot && html`<em>${u > 0 && u < .01 ? '<1%' : pct(u, 0)}</em>`}</div>`}
      ${!['dlq', 'monitor'].includes(n.type) && html`<span class="port" data-port="1" />`}</div>`;
  }
  function Canvas() {
    const ref = useRef(), g = G(), by = Object.fromEntries(g.nodes.map(n => [n.id, n])), d = drag, T = tour && tourState(), labs = layLabels(by);
    useLayoutEffect(() => {
      const el = ref.current, ro = new ResizeObserver(() => { if (!touched) fit(); }); ro.observe(el);
      el.addEventListener('wheel', wheel, { passive: false }); return () => { ro.disconnect(); el.removeEventListener('wheel', wheel); };
    }, []);
    return html`<section id="cv" ref=${ref} aria-label="Bảng vẽ" class=${d && d.k === 'pan' ? 'pan' : ''} onPointerOver=${over} onPointerLeave=${() => { if (hov) { hov = null; draw(); } }} onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${up}
      style=${{ backgroundSize: `${22 * view.k}px ${22 * view.k}px`, backgroundPosition: `${view.x}px ${view.y}px` }}>
      <div id="world" class=${tour && !drag ? 'glide' : ''} style=${{ transform: `translate(${view.x}px,${view.y}px) scale(${view.k})` }}>
        <svg id="wires"><defs><marker id="ar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L8 4L0 8z" fill="context-stroke" /></marker></defs>
          <g>${g.edges.map(e => by[e.a] && by[e.b] && html`<${Wire} key=${e.id} e=${e} a=${by[e.a]} b=${by[e.b]} tr=${T && T.edge(e)} lab=${labs[e.id]} />`)}</g>
          ${d && d.k === 'wire' && d.p && html`<path class="w sel" d=${`M${d.x} ${d.y}L${d.p.x} ${d.p.y}`} stroke-width="2" marker-end="url(#ar)" />`}</svg>
        <div id="nodes">${g.nodes.map(n => html`<${Node} key=${st.pid + n.id} n=${n} tr=${T && T.node(n)} />`)}</div>
      </div>
      ${!g.nodes.length && html`<div id="empty"><p>Bảng đang trống.<br />Kéo "Người dùng" từ thư viện vào đây để bắt đầu.</p></div>`}
      ${d && d.k === 'rub' && html`<div id="rub" style=${d.box} />`}
      ${!tour && g.nodes.length > 1 && html`<button id="go" onClick=${() => tourList().some(t => startTour(t, true)) || toast('Nối Người dùng tới các thành phần trước đã.')}><svg width="13" height="13" viewBox="0 0 12 12" fill="currentColor"><path d="M2 1l9 5-9 5z" /></svg>Xem từng bước</button>`}
      ${tour ? html`<${Tour} />` : html`<p id="tip">Rê chuột vào một ô để xem nó làm gì. Kéo chấm tròn để nối dây.</p>`}
      <div id="zoom" hidden=${!!tour}><button aria-label="Thu nhỏ" onClick=${() => zoomAt(1 / 1.2, ...mid())}>−</button><button id="detail" aria-pressed=${String(!!st.detail)} onClick=${() => { st.detail = !st.detail; dirty = true; save(); draw(); }}>${st.detail ? 'Ẩn số liệu' : 'Hiện số liệu'}</button><button onClick=${act.tidy}>Sắp xếp</button><button onClick=${() => { touched = false; fit(); }}>Vừa khung</button><button aria-label="Phóng to" onClick=${() => zoomAt(1.2, ...mid())}>+</button></div>
    </section>`;
  }

  /* ---------- xem từng bước ---------- */
  function autoSteps(cls) {
    const s = cur(), by = s.ix.by, used = new Set(), out = [], rank = { limiter: 0, redis: 1, lock: 2, cdn: 3, sql: 5, nosql: 5, search: 4, external: 6, service: 6, queue: 8, kafka: 8, pubsub: 8, dlq: 11, monitor: 12 };
    const has = e => { const f = s.edge[e.id]; return f && (cls === 'r' ? f.r + f.s : f.w) > 0; };
    const walk = id => { for (const e of s.ix.fwd[id].filter(has).sort((a, b) => (rank[by[a.b].type] ?? 7) - (rank[by[b.b].type] ?? 7))) { if (used.has(e.id) || out.length > 24) continue; used.add(e.id); out.push([e.a + '>' + e.b, say(by[e.a], by[e.b], e, cls === 'r' ? { r: 1, s: 0, w: 0 } : { r: 0, s: 0, w: 1 })[1]]); walk(e.b); } };
    G().nodes.filter(n => n.type === 'client').forEach(n => walk(n.id)); return out;
  }
  const edgeAt = (g, ref) => g.edges.find(e => e.a + '>' + e.b === ref), fitsIn = (g, F) => F.s.every(([r]) => r[0] === '@' ? g.nodes.some(n => n.id === r.slice(1)) : edgeAt(g, r));
  /* kịch bản viết tay chạy trên bài của bạn nếu đủ dây, không thì mượn lời giải mẫu */
  function tourList() {
    const p = P(), mine = st.d[st.pid] || G(), L = (FLOWS[p.id] || []).map(F => ({ title: F.n, steps: F.s, sol: !fitsIn(mine, F) }));
    const own = [p.ctx.read > 0 && { title: 'Bài của bạn: một lượt đọc', auto: 'r' }, p.ctx.read < 1 && { title: 'Bài của bạn: một lượt ghi', auto: 'w' }].filter(Boolean);
    return L.length && !L[0].sol ? L : [...own, ...L];
  }
  function startTour(t, quiet) {
    const was = tour; tour = null; let g = null, steps = t.steps;
    if (t.sol) g = solOf(P());
    if (t.auto) { rev++; steps = autoSteps(t.auto); }
    if (!steps.length) { tour = was; rev++; return !quiet && toast(t.auto === 'r' ? 'Chưa có lượt đọc nào đi qua dây.' : 'Chưa có lượt ghi nào đi qua dây.'); }
    tour = { title: t.title, steps, i: 0, g }; sel = new Set(); edgeSel = null; marks = new Set(); st.mul = 1; rev++; dirty = true; touched = false; draw(); fit(); return true;
  }
  const stopTour = () => { tour = null; rev++; dirty = true; touched = false; draw(); fit(); };
  const goStep = d => { tour.i = clamp(tour.i + d, 0, tour.steps.length - 1); touched = false; draw(); fit(); };
  function tourState() {
    const g = G(), nth = {}, near = new Set(), past = new Set();
    tour.steps.slice(0, tour.i + 1).forEach(([r], i) => { const now = i === tour.i, ids = r[0] === '@' ? [r.slice(1)] : r.split('>'); ids.forEach(x => (now ? near : past).add(x)); if (r[0] !== '@' && (now || !(r in nth))) nth[r] = i + 1; });
    const at = tour.steps[tour.i][0];
    return { edge: e => { const r = e.a + '>' + e.b; return { on: r === at, n: nth[r] || 0 }; }, node: n => near.has(n.id) ? 't-on' : past.has(n.id) ? 't-past' : 't-dim', g };
  }
  function Tour() {
    const L = tourList(), t = tour, last = t.i === t.steps.length - 1;
    return html`<div id="tour" role="region" aria-label="Xem từng bước">
      <div class="th"><select id="tourPick" aria-label="Chọn luồng" value=${String(L.findIndex(x => x.title === t.title))} onChange=${e => startTour(L[+e.target.value])}>${L.map((x, i) => html`<option value=${String(i)}>${x.title}${x.sol ? ' (lời giải mẫu)' : ''}</option>`)}</select><button aria-label="Đóng" onClick=${stopTour}>×</button></div>
      <p aria-live="polite"><b>${t.i + 1}/${t.steps.length}</b> ${t.steps[t.i][1]}</p>
      <div class="tb"><button class="btn" id="tPrev" disabled=${t.i === 0} onClick=${() => goStep(-1)}>Lùi</button><button class="btn main" id="tNext" onClick=${() => last ? stopTour() : goStep(1)}>${last ? 'Xong' : 'Bước tiếp'}</button></div></div>`;
  }

  /* chuột và cảm ứng */
  const ptr = new Map();
  const two = () => { const [a, b] = [...ptr.values()]; return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), mx: (a.clientX + b.clientX) / 2, my: (a.clientY + b.clientY) / 2 }; };
  const under = ev => { const e = document.elementsFromPoint(ev.clientX, ev.clientY).find(e => e.closest('.nd')); return e && e.closest('.nd').dataset.id; };
  function over(ev) { // cảm ứng không có rê chuột, chạm vào ô là chọn ô đó
    if (drag || tour || ev.pointerType === 'touch') return; const n = ev.target.closest('.nd'), w = ev.target.closest('.hit'), h = n ? n.dataset.id : w ? w.dataset.e : null;
    if (h !== hov) { hov = h; draw(); }
  }
  function down(ev) {
    if (ev.target.closest('#zoom,#tour,#go')) return;
    ptr.set(ev.pointerId, ev); ev.currentTarget.setPointerCapture(ev.pointerId);
    if (ptr.size === 2) { if (drag && drag.k === 'node' && drag.moved) commitMove(drag); drag = { k: 'pinch', ...two() }; return draw(); }
    const nd = !tour && ev.target.closest('.nd'), he = !tour && ev.target.closest('.hit'), p = toW(ev.clientX, ev.clientY), at = { sx: ev.clientX, sy: ev.clientY };
    if (nd && ev.target.dataset.port) { const n = node(nd.dataset.id); drag = { k: 'wire', a: n.id, x: n.x + W, y: n.y + hOf(n.id) / 2 }; }
    else if (nd) {
      const id = nd.dataset.id; nd.focus({ preventScroll: true });
      if (ev.shiftKey) { sel = new Set(sel); sel.has(id) ? sel.delete(id) : sel.add(id); } else if (!sel.has(id)) sel = new Set([id]);
      edgeSel = null; drag = { k: 'node', p, was: JSON.stringify(G()), o: G().nodes.filter(n => sel.has(n.id)).map(n => [n, n.x, n.y]) };
    } else if (he) { edgeSel = he.dataset.e; sel = new Set(); st.tab = 'cfg'; }
    else drag = ev.shiftKey ? { k: 'rub', p, ...at, box: { left: 0, top: 0, width: 0, height: 0 } } : { k: 'pan', ...at, vx: view.x, vy: view.y };
    draw();
  }
  function move(ev) {
    if (!ptr.has(ev.pointerId)) return; ptr.set(ev.pointerId, ev); const d = drag; if (!d) return;
    if (d.k === 'pinch') { if (ptr.size < 2) return; const t = two(); view = { ...view, x: view.x + t.mx - d.mx, y: view.y + t.my - d.my }; zoomAt(t.d / d.d, t.mx, t.my); return void Object.assign(d, t); }
    const p = toW(ev.clientX, ev.clientY), far = Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) > 4;
    if (d.k === 'node') {
      const dx = p.x - d.p.x, dy = p.y - d.p.y; if (!d.moved && Math.hypot(dx, dy) * view.k < 4) return; d.moved = touched = true;
      for (const [n, x, y] of d.o) { n.x = Math.round((x + dx) / 10) * 10; n.y = Math.round((y + dy) / 10) * 10; }
      const lead = d.o[0][0], rest = G().nodes.filter(m => !d.o.some(o => o[0] === m)), mid = m => m.y + hOf(m.id) / 2; // gần thẳng hàng với ô khác thì hút vào
      const sx = rest.map(m => m.x - lead.x).filter(q => Math.abs(q) < 9)[0] || 0, sy = rest.map(m => mid(m) - mid(lead)).filter(q => Math.abs(q) < 9)[0] || 0; for (const [n] of d.o) { n.x += sx; n.y += sy; }
    }
    if (d.k === 'pan') { view = { ...view, x: d.vx + ev.clientX - d.sx, y: d.vy + ev.clientY - d.sy }; if (far) d.moved = touched = true; }
    if (d.k === 'wire') { d.p = p; d.over = under(ev); }
    if (d.k === 'rub') { const r = rect(); d.box = { left: Math.min(ev.clientX, d.sx) - r.left + 'px', top: Math.min(ev.clientY, d.sy) - r.top + 'px', width: Math.abs(ev.clientX - d.sx) + 'px', height: Math.abs(ev.clientY - d.sy) + 'px' }; }
    draw();
  }
  const commitMove = d => { (hist[st.pid] || (hist[st.pid] = [])).push(d.was); fut[st.pid] = []; save(); };
  function up(ev) {
    if (!ptr.delete(ev.pointerId)) return; const d = drag; if (!d || (d.k === 'pinch' && ptr.size)) return; drag = null;
    if (d.k === 'node') { if (d.moved) commitMove(d); else { st.tab = 'cfg'; marks = new Set(); } }
    if (d.k === 'pan' && !d.moved && !tour) { sel = new Set(); edgeSel = null; marks = new Set(); }
    if (d.k === 'rub') { const b = toW(ev.clientX, ev.clientY), [x0, x1] = [d.p.x, b.x].sort((m, n) => m - n), [y0, y1] = [d.p.y, b.y].sort((m, n) => m - n); sel = new Set(G().nodes.filter(n => n.x < x1 && n.x + W > x0 && n.y < y1 && n.y + H > y0).map(n => n.id)); edgeSel = null; if (sel.size) st.tab = 'cfg'; }
    draw();
    if (d.k === 'wire' && ev.type === 'pointerup') { const o = under(ev); o && o !== d.a ? connect(d.a, o) : toast('Kéo từ chấm tròn rồi thả lên một thành phần khác để nối.'); }
  }
  function wheel(ev) {
    ev.preventDefault();
    if (ev.ctrlKey || ev.metaKey || (!ev.deltaX && Math.abs(ev.deltaY) >= 80)) zoomAt(Math.exp(-ev.deltaY * (ev.ctrlKey ? .01 : .0015)), ev.clientX, ev.clientY);
    else { view = { ...view, x: view.x - ev.deltaX, y: view.y - ev.deltaY }; touched = true; draw(); }
  }

  /* ---------- bảng bên ---------- */
  const TABS = [['brief', 'Đề bài'], ['grade', 'Chấm'], ['tests', 'Sự cố'], ['topics', 'Kiến thức'], ['cfg', 'Cấu hình']];
  function Side() {
    const View = { brief: P().id === 'free' ? FreeBrief : P().custom ? MyBrief : Brief, grade: Grade, tests: Tests, topics: Topics, cfg: Config }[st.tab] || Brief;
    const key = st.pid + st.tab + (st.tab === 'cfg' ? [...sel] + edgeSel : ''); // đổi key thì cuộn về đầu
    return html`<aside id="side"><div id="tabs" role="tablist">${TABS.map(([k, n]) => html`<button role="tab" id=${'tab-' + k} aria-selected=${String(st.tab === k)} onClick=${() => setTab(k)}>${n}</button>`)}</div>
      <div id="body" role="tabpanel" key=${key}><${View} /></div></aside>`;
  }
  const Fold = ({ q, id, children }) => html`<details id=${id}><summary>${q}</summary><div>${children}</div></details>`;
  function Brief() {
    const p = P(), c = p.ctx;
    return html`<h2>${p.n}</h2><p class="mute" style="margin-bottom:12px">${p.orig.startsWith('Bài') ? html`${p.orig}. Đọc thêm: <${Link} u=${p.u}>Multi-step processes<//>` : html`Tham khảo: <${Link} u=${p.u}>${p.orig} trên Hello Interview<//>`}</p><p>${p.story}</p>
      <h3>Yêu cầu</h3><ul class="req">${p.req.map(r => html`<li>${r}</li>`)}</ul>
      <${Facts} rows=${[['Lượng truy cập', fmt(c.rps) + '/s'], ['Đọc / ghi', `${Math.round(c.read * 100)} / ${Math.round(100 - c.read * 100)}`], ['Cao điểm', c.spike + '×'], ['File tĩnh', pct(c.stat, 0)], ['Khả dụng', pct(p.sla.a, 1)], ['Nhất quán', c.strong ? 'Mạnh' : 'Sau cùng']]} />
      <h3>Kiến thức cần biết</h3><p class="mute" style="margin-bottom:8px">Bấm vào từng mục để đọc giải thích và ví dụ.</p><${Chips} of=${(KNOW[p.id] || []).map(k => ['kn-' + k, CONCEPTS.find(c => c.k === k).n])} />
      <h3>Phải giải được</h3><${Chips} of=${p.need.map(k => ['tp-' + k, topic(k).n])} />
      <div class="btns"><${Btn} main on=${() => setTab('grade')}>Xem còn thiếu gì<//><${Btn} on=${act.sol}>Lời giải mẫu<//><${Btn} on=${act.reset}>Làm lại từ đầu<//></div>
      <h3>Request đi thế nào</h3><p class="mute" style="margin-bottom:8px">Xem từng bước kèm giải thích. Phần này lộ lời giải, nên tự vẽ trước rồi hãy xem.</p><div class="chips">${tourList().filter(t => t.steps).map(t => html`<button class="chip" onClick=${() => startTour(t)}>${t.title}</button>`)}</div>
      <h3>Gợi ý</h3>${p.hints.map((h, i) => html`<${Fold} q=${'Gợi ý ' + (i + 1)}>${h}<//>`)}
      <h3>Người phỏng vấn sẽ hỏi tiếp</h3>${p.why.map(([q, a]) => html`<${Fold} q=${q}>${a}<//>`)}`;
  }
  const factRows = p => [['Lượng truy cập', fmt(p.ctx.rps) + '/s'], ['Đọc / ghi', `${Math.round(p.ctx.read * 100)} / ${Math.round(100 - p.ctx.read * 100)}`], ['Cao điểm', p.ctx.spike + '×'], ['File tĩnh', pct(p.ctx.stat, 0)], ['Khả dụng', pct(p.sla.a, 2)], ['Nhất quán', p.ctx.strong ? 'Mạnh' : 'Sau cùng']];
  function MyBrief() {
    const p = P(), [sure, setSure] = useState(false);
    return html`<h2>${p.n}</h2>${p.story && html`<p style="white-space:pre-line">${p.story}</p>`}
      ${p.req.length > 0 && html`<h3>Yêu cầu</h3><ul class="req">${p.req.map(r => html`<li>${r}</li>`)}</ul>`}
      <${Facts} rows=${factRows(p)} />
      <h3>Phải giải được</h3><p>${p.need.length ? p.need.map(k => topic(k).n).join(', ') + '.' : 'Chưa chọn chủ đề nào. App chỉ chấm luồng request, tải và độ trễ.'}</p>
      <div class="btns"><${Btn} main on=${() => setTab('grade')}>Xem còn thiếu gì<//><${Btn} id="editMine" on=${act.editMine}>Sửa đề<//><${Btn} on=${act.keepSol}>${p.solG ? 'Thay lời giải mẫu' : 'Lưu làm lời giải mẫu'}<//>${p.solG && html`<${Btn} on=${act.sol}>Xem lời giải mẫu<//>`}<${Btn} on=${act.reset}>Làm lại từ đầu<//><${Btn} on=${() => sure ? act.removeMine() : setSure(true)}>${sure ? 'Bấm lần nữa để xoá hẳn' : 'Xoá bài này'}<//></div>
      <p class="mute" style="margin-top:16px">Yêu cầu bằng chữ là để bạn tự đối chiếu, app không đọc hiểu được. App chấm theo lưu lượng, ngưỡng và các chủ đề bạn đã chọn. Gửi bài cho người khác bằng "Xuất / nhập JSON".</p>`;
  }
  function FreeBrief() {
    const p = P(), c = p.ctx, set = (k, v) => { st.ctx = { ...(st.ctx || {}), [k]: v }; change(); };
    const rows = [['rps', 'Request mỗi giây', c.rps, 1, 1e7, 1], ['read', 'Tỉ lệ đọc (%)', Math.round(c.read * 100), 0, 100, 100], ['stat', 'Tỉ lệ file tĩnh (%)', Math.round(c.stat * 100), 0, 100, 100], ['spike', 'Cao điểm gấp mấy lần', c.spike, 1, 100, 1]];
    return html`<h2>${p.n}</h2><p>${p.story}</p><h3>Lưu lượng</h3>
      ${rows.map(([k, l, v, a, z, div]) => html`<div class="f"><label for=${'cx-' + k}>${l}</label><input id=${'cx-' + k} type="number" inputmode="numeric" min=${a} max=${z} value=${v} onChange=${e => set(k, clamp(+e.target.value || 0, a, z) / div)} /></div>`)}
      <div class="f b"><label for="cx-strong">Cần nhất quán mạnh</label><input type="checkbox" id="cx-strong" checked=${c.strong} onChange=${e => set('strong', e.target.checked)} /></div>
      <div class="btns"><${Btn} main id="makeFrom" on=${act.makeFrom}>Tạo đề bài từ bảng này<//><${Btn} on=${act.clear}>Xoá hết bảng<//><${Btn} on=${act.reset}>Về bản đầu<//></div>`;
  }
  function Grade() {
    const p = P(), r = grade(), show = x => { marks = new Set(x.bad); marks.size ? draw() : toast('Mục này không gắn với riêng thành phần nào.'); };
    return html`${r.pass === r.total && graded(p) && html`<div class="won"><b>Thiết kế đạt mọi tiêu chí.</b>${p.sol && html`<br />Mở tab Đề bài và tự trả lời phần câu hỏi tiếp theo trước khi xem đáp án.`}</div>`}
      <div class="score"><b>${r.pass}</b><span>trên ${r.total} tiêu chí</span></div><div class="meter"><i style=${{ width: r.pass / r.total * 100 + '%' }} /></div>
      <p class="mute" style="margin-bottom:12px">Điểm cập nhật theo từng thay đổi. Bấm vào một dòng để tìm thành phần liên quan.</p>
      ${[...r.list.filter(x => !x.ok), ...r.list.filter(x => x.ok)].map(x => html`<button class="ck" key=${x.label || x.topic} onClick=${() => show(x)}><${Mark} s=${x.ok ? 'ok' : 'fail'} /><span><b>${x.label || topic(x.topic).n}</b><small>${x.got}</small></span></button>`)}
      <p class="mute" style="margin-top:18px">Công suất, độ trễ và chi phí là số ước lượng của mô hình, dùng để so sánh các phương án. Đừng dùng để mua máy thật.</p>`;
  }
  function Tests() {
    const p = P(), ran = st.ran[st.pid] || [], res = once('tests', rev + '|' + ran, () => Object.fromEntries(ran.map(id => [id, E.test(id, G(), p.ctx)])));
    return html`<h2>Thử sự cố</h2><p class="mute" style="margin-bottom:14px">Chạy một lần, sau đó kết quả tự cập nhật khi bạn sửa thiết kế.</p>
      <div style="margin-bottom:16px"><${Btn} main id="runAll" on=${() => runTest('all')}>Chạy tất cả<//></div>
      ${E.TESTS.map(t => {
        let r = res[t.id];
        if (r && r.st === 'fail' && t.id === 'order' && graded(p) && !p.need.includes('order')) r = { st: 'na', head: 'Thứ tự không được đảm bảo, đề này không cần', body: 'Phép xử lý ở đây không phụ thuộc thứ tự, nên đổi thứ tự lấy khả năng chạy song song là hợp lý.' };
        return html`<div class="xp" key=${t.id}><div><div><b>${t.n}</b><div class="mute">${t.d}</div></div><${Btn} id=${'t-' + t.id} on=${() => runTest(t.id)}>${r ? 'Chạy lại' : 'Chạy'}<//></div>
          ${r && html`<div class="out ${r.st}"><${Mark} s=${r.st} /><div><b>${r.head}</b><div style="margin-top:3px;font-size:14px">${r.body}</div></div></div>`}</div>`;
      })}`;
  }
  function Topics() {
    const p = P(), T = grade().T, need = KNOW[p.id] || [], more = CONCEPTS.filter(c => !need.includes(c.k));
    const card = c => html`<${Fold} id=${'kn-' + c.k} key=${c.k} q=${c.n}><p>${c.d}</p><p class="eg"><b>Ví dụ.</b> ${c.eg}</p><p><b>Cần nhớ.</b> ${c.r}</p>${c.u && html`<p style="margin-top:10px"><${Link} u=${c.u}>Đọc thêm trên Hello Interview<//></p>`}<//>`;
    return html`${need.length > 0 && html`<h2>Nền tảng cho bài này</h2><p class="mute" style="margin-bottom:10px">Đọc các mục này trước khi bắt tay vẽ.</p>${need.map(k => card(CONCEPTS.find(c => c.k === k)))}<div style="height:30px" />`}
      ${GROUPS.map((g, i) => html`<h2 style=${i ? 'margin-top:30px' : ''}>${g.n}</h2><p class="mute" style="margin-bottom:10px">${g.q}</p>
      ${TOPICS.filter(t => t.g === g.id).map(t => {
        const r = T[t.k], extra = graded(p) && !p.need.includes(t.k);
        return html`<${Fold} id=${'tp-' + t.k} key=${t.k} q=${html`<${Mark} s=${extra && r.st === 'fail' ? 'na' : r.st} /><span>${t.n}${extra && html` <span class="mute" style="font-weight:400">không bắt buộc</span>`}</span>`}>
          <p>${DEFS[t.k][0]}</p><p class="eg"><b>Ví dụ.</b> ${DEFS[t.k][1]}</p><h3 style="margin-top:12px">Trong thiết kế của bạn</h3><p>${r.why}</p><h3 style="margin-top:12px">Cách làm trong app</h3><p>${t.how}</p><h3 style="margin-top:12px">Đánh đổi</h3><p>${t.trade}</p><p style="margin-top:10px"><${Link} u=${t.u}>Đọc thêm trên Hello Interview<//></p><//>`;
      })}`)}
      <h2 style="margin-top:30px">Nền tảng khác</h2><p class="mute" style="margin-bottom:10px">Dùng cho các bài còn lại.</p>${more.map(card)}`;
  }
  const learn = id => { st.tab = 'topics'; save(); draw(); const d = document.getElementById(id); if (d) { d.open = true; d.scrollIntoView({ block: 'start' }); } };
  const Chips = ({ of }) => html`<div class="chips">${of.map(([id, n]) => html`<button class="chip" onClick=${() => learn(id)}>${n}</button>`)}</div>`;
  function Field({ f, n }) {
    const id = 'c-' + f.k, v = n.cfg[f.k], set = x => x === n.cfg[f.k] ? draw() : edit(() => { n.cfg[f.k] = x; }), help = f.help && html`<small>${f.help}</small>`;
    if (f.kind === 'bool') return html`<div class="f b"><label for=${id}>${f.label}</label><input type="checkbox" id=${id} checked=${v} onChange=${e => set(e.target.checked)} />${help}</div>`;
    if (f.kind === 'sel') return html`<div class="f"><label for=${id}>${f.label}</label><select id=${id} value=${v} onChange=${e => set(e.target.value)}>${f.opts.map(([a, b]) => html`<option value=${a}>${b}</option>`)}</select>${help}</div>`;
    const num = x => set(clamp(Math.round(+x) || f.min, f.min, f.max));
    return html`<div class="f"><label for=${id}>${f.label}</label><div class="step"><button id=${id + '-d'} aria-label="Giảm" onClick=${() => num(v - 1)}>−</button><input id=${id} type="number" inputmode="numeric" min=${f.min} max=${f.max} value=${v} onChange=${e => { num(e.target.value); e.target.value = n.cfg[f.k]; }} /><button id=${id + '-u'} aria-label="Tăng" onClick=${() => num(v + 1)}>+</button></div>${help}</div>`;
  }
  function Config() {
    const g = G(), e = g.edges.find(x => x.id === edgeSel), n = picked();
    if (e) {
      const f = cur().edge[e.id] || { r: 0, w: 0, s: 0 };
      return html`<h2>Dây nối</h2><p>${node(e.a).name} tới ${node(e.b).name}</p><${Facts} rows=${[['Đọc', fmt(f.r) + '/s'], ['Ghi', fmt(f.w) + '/s'], ['File tĩnh', fmt(f.s) + '/s']]} />
        <div class="f" style="margin-top:14px;border:0"><label for="et">Chở loại request nào</label><select id="et" value=${e.t} onChange=${ev => edit(() => { e.t = ev.target.value; })}>${[['auto', 'Tự suy ra'], ['read', 'Chỉ đọc'], ['write', 'Chỉ ghi'], ['all', 'Cả đọc và ghi'], ['none', 'Không chở (chỉ để vẽ)']].map(([v, l]) => html`<option value=${v}>${l}</option>`)}</select><small>Dùng "Chỉ đọc" và "Chỉ ghi" ở gateway để tách hai service.</small></div>
        <div class="btns"><${Btn} on=${act.flip}>Đảo chiều<//><${Btn} on=${act.del}>Xoá dây<//></div>`;
    }
    if (sel.size > 1) return html`<h2>${sel.size} thành phần</h2><p class="mute">Kéo để di chuyển cùng nhau.</p><div class="btns"><${Btn} on=${act.dup}>Nhân bản<//><${Btn} on=${act.del}>Xoá<//></div>`;
    if (!n) return html`<h2>Cấu hình</h2><p>Chọn một thành phần hoặc một dây nối trên bảng để chỉnh.</p><h3>Phím tắt</h3><ul class="req">${['Delete: xoá', 'Ctrl D: nhân bản', 'Ctrl Z, Ctrl Shift Z: hoàn tác, làm lại', 'Shift và kéo trên nền: chọn nhiều', 'Phím mũi tên: dịch thành phần'].map(x => html`<li>${x}</li>`)}</ul>`;
    const t = E.TYPES[n.type], r = cur().node[n.id], big = r && r.cap === Infinity, rest = g.nodes.filter(x => x.id !== n.id && x.type !== 'client' && !g.edges.some(e => e.a === n.id && e.b === x.id));
    return html`<div class="hd"><${Glyph} t=${n.type} /><h2>${t.n}</h2></div><p>${t.d}</p>
      ${r && r.load ? html`<${Facts} rows=${[['Đang nhận', fmt(r.load) + '/s'], ['Công suất', big ? 'Rất lớn' : fmt(r.cap) + '/s'], ['Đang dùng', big ? '–' : pct(r.u, 0)]]} />` : html`<p class="mute" style="margin-top:12px">Chưa có request nào tới đây. Kiểm tra dây nối từ Người dùng.</p>`}
      <div class="f" style="margin-top:14px;border:0"><label for="nm">Tên</label><input id="nm" maxlength="40" value=${n.name} onChange=${e => edit(() => { n.name = e.target.value.trim() || t.n; })} /></div>
      ${t.cfg.map(f => html`<${Field} key=${f.k} f=${f} n=${n} />`)}
      ${rest.length > 0 && !['dlq', 'monitor'].includes(n.type) && html`<div class="f"><label for="cn">Nối tới</label><select id="cn" value="" onChange=${e => { const v = e.target.value; e.target.value = ''; if (v) connect(n.id, v); }}><option value="">Chọn thành phần</option>${rest.map(x => html`<option value=${x.id}>${x.name}</option>`)}</select></div>`}
      <div class="btns">${n.type !== 'client' && html`<${Btn} on=${act.off}>${n.off ? 'Bật lại' : 'Tắt để thử'}<//>`}<${Btn} on=${act.dup}>Nhân bản<//><${Btn} on=${act.del}>Xoá<//></div>`;
  }

  /* ---------- thước tải ---------- */
  const posOf = m => (Math.log10(m) + 1) / 3;
  function Gauge() {
    const ref = useRef(), p = P(), s = cur(), a = avail(), c = E.cost(G()), base = gh - 32, x = m => 2.5 + posOf(m) * (gw - 5), sp = p.ctx.spike;
    useLayoutEffect(() => { const ro = new ResizeObserver(() => { gw = ref.current.clientWidth || 600; gh = ref.current.clientHeight || 74; draw(); }); ro.observe(ref.current); return () => ro.disconnect(); }, []);
    const read = [[fmt(p.ctx.rps * st.mul), 'request/giây'], [pct(s.ok.all, s.ok.all > .99 ? 1 : 0), 'thành công', s.ok.all < .99],
      [p.ctx.read > 0 ? Math.round(s.lat.r) + ' ms' : '–', 'trễ đọc', p.ctx.read > 0 && s.lat.r > p.sla.r], [p.ctx.read < 1 ? Math.round(s.lat.w) + ' ms' : '–', 'trễ ghi', s.lat.w > p.sla.w],
      [pct(a, 2), 'khả dụng', a < p.sla.a, 1], [c + (p.budget ? '/' + p.budget : ''), 'chi phí', p.budget && c > p.budget, 1]];
    const ticks = []; for (let d = -1; d < 2; d++) for (let i = 1; i < 10; i++) ticks.push([i * 10 ** d, i === 1 ? 14 : i === 5 ? 9 : 5, i === 1]); ticks.push([100, 14, true]);
    const used = [], breaks = limits().map((l, i) => {
      const at = Math.max(.1, l.at), X = x(at), name = node(l.id).name, t = i ? name : `${name} gãy ở ${l.at.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}×`, wd = t.length * 7 + 14;
      const x0 = clamp(X - wd / 2, 0, Math.max(0, gw - wd)), fits = used.length < 4 && wd < gw && !used.some(u => x0 < u[1] && x0 + wd > u[0]), on = at <= st.mul;
      if (fits) used.push([x0, x0 + wd]);
      return html`<path d=${`M${X} ${base}v-${fits ? 14 : 8}`} stroke=${on ? '#ff4f00' : '#f1f2f3'} stroke-width="2" />${fits && html`<text class=${on ? 'hot' : 'br'} x=${x0 + wd / 2} y=${base - 20} text-anchor="middle">${t}</text>`}`;
    });
    const room = Math.abs(posOf(sp) - posOf(10)) * gw > 58 && (posOf(sp) - posOf(1)) * gw > 50;
    return html`<footer id="gauge">
      <div id="read">${read.map(([v, t, b, o]) => html`<div class=${(b ? 'bad ' : '') + (o ? 'opt' : '')}><b>${v}</b><span>${t}</span></div>`)}</div>
      <div id="scale" ref=${ref}><svg aria-hidden="true"><path d=${`M0 ${base}H${gw}`} stroke="#5a5f67" />
        ${ticks.map(([m, h, big]) => html`<path d=${`M${x(m)} ${base}v${h}`} stroke=${big ? '#f1f2f3' : '#6b7078'} />`)}
        ${[[0, '0,1×', 'start'], [x(1), '1×', 'middle'], [x(10), '10×', 'middle'], [gw, '100×', 'end']].map(([X, t, an]) => html`<text x=${X} y=${gh - 2} text-anchor=${an}>${t}</text>`)}
        ${room && html`<text x=${x(sp)} y=${gh - 2} text-anchor="middle">cao điểm</text>`}<path d=${`M${x(sp)} ${base}v18`} stroke="#ff7a3d" stroke-width="2" />${breaks}</svg>
        <input id="mul" type="range" min="-1" max="2" step="0.01" value=${Math.log10(st.mul)} aria-label="Bội số tải" aria-valuetext=${st.mul.toFixed(1) + ' lần'} onInput=${e => setMul(10 ** +e.target.value)} onChange=${save} /></div>
    </footer>`;
  }

  /* ---------- hộp thoại ---------- */
  function Dialog({ id, title, children }) {
    const ref = useRef(), close = () => ref.current.close();
    useLayoutEffect(() => { ref.current.showModal(); }, []);
    return html`<dialog id=${id} aria-label=${title} ref=${ref} onClose=${() => { if (dialog === id) { dialog = null; draw(); } }} onClick=${e => { if (e.target === ref.current) close(); }}>
      <div class="dh"><h2>${title}</h2><button aria-label="Đóng" onClick=${close}>×</button></div>${children}${toastMsg && html`<div id="toast" role="status">${toastMsg}</div>`}</dialog>`;
  }
  const LEVEL = ['', '. Cơ bản', '. Trung bình', '. Khó'];
  const Problems = () => html`<${Dialog} id="probs" title="Chọn bài toán">${[{ id: 'M', n: 'Bài của tôi', q: 'Tự ra đề, tự đặt tiêu chí chấm.' }, ...GROUPS, { id: 'F', n: 'Tự do', q: 'Không có đề, tự đặt lưu lượng.' }].map(g => html`<div class="gr"><h3>${g.n}</h3><p>${g.q}</p><div class="pl">
    ${g.id === 'M' && html`<button id="newProblem" onClick=${() => { act.make(); }}><span class="st"><svg viewBox="0 0 12 12"><path d="M6 2v8M2 6h8" /></svg></span><span><b>Tạo bài mới</b><small>Đặt lưu lượng, ngưỡng và chủ đề</small></span></button>`}
    ${ALL().filter(p => p.g === g.id).map(p => html`<button data-p=${p.id} aria-current=${p.id === st.pid ? 'true' : undefined} onClick=${() => openProblem(p.id)}>${st.solved[p.id] ? html`<${Mark} s="ok" />` : html`<span class="st" />`}<span><b>${p.n}</b><small>${p.orig}${LEVEL[p.lv]}</small></span></button>`)}</div></div>`)}<div style="height:18px" /><//>`;
  function Json() {
    const ta = useRef();
    useLayoutEffect(() => { const p = P(), { solG, ...rest } = (st.mine || []).find(x => x.id === p.id) || {}; ta.current.value = JSON.stringify(p.custom ? { problem: solG ? { ...rest, solG } : rest, ...G() } : G(), null, 1); }, []);
    const copy = () => navigator.clipboard.writeText(ta.current.value).then(() => toast('Đã sao chép.'), () => { ta.current.select(); toast('Trình duyệt chặn sao chép. Nhấn Ctrl C.'); });
    const read = () => { let g, q; try { const o = JSON.parse(ta.current.value); g = clean(o); q = o.problem && cleanProblem({ ...o.problem, id: null }); } catch (e) { /* báo lỗi bên dưới */ } if (!g || !g.nodes.length) return toast('Không đọc được. Cần JSON có mảng "nodes" và "edges".'); if (q) { st.mine = [...(st.mine || []), q]; st.d[q.id] = g; openProblem(q.id); return toast('Đã thêm vào Bài của tôi.'); } dialog = null; replace(g); };
    return html`<${Dialog} id="json" title="Xuất / nhập JSON"><div id="js"><p class="mute" style="margin-bottom:10px">Sao chép để lưu hoặc gửi cho người khác. Dán bản khác vào ô rồi bấm Nạp để mở nó.</p><textarea id="jt" ref=${ta} spellcheck="false" aria-label="JSON của thiết kế" /><div class="btns"><${Btn} main on=${copy}>Sao chép<//><${Btn} id="ji" on=${read}>Nạp<//></div></div><//>`;
  }

  /* ---------- soạn đề ---------- */
  const blankForm = () => ({ n: '', story: '', req: '', rps: 5000, read: 80, stat: 0, spike: 3, r: 100, w: 200, a: '0.999', extCap: 5000, budget: 0, strong: false, region: false, need: ['lb', 'hscale', 'repl', 'detect'] });
  const toForm = p => ({ id: p.id, n: p.n, story: p.story, req: p.req.join('\n'), rps: p.ctx.rps, read: Math.round(p.ctx.read * 100), stat: Math.round(p.ctx.stat * 100), spike: p.ctx.spike, r: p.sla.r, w: p.sla.w, a: String(p.sla.a), extCap: p.ctx.extCap, budget: p.budget, strong: p.ctx.strong, region: p.ctx.rpo === 'region', need: [...p.need] });
  function saveForm() {
    const f = st.form; if (!f.n.trim()) { toast('Đặt tên cho bài trước đã.'); return document.getElementById('ed-n').focus(); }
    const old = (st.mine || []).find(p => p.id === f.id);
    const p = cleanProblem({ id: f.id, n: f.n, story: f.story, req: f.req.split('\n'), ctx: { rps: f.rps, read: f.read === '' ? '' : f.read / 100, stat: f.stat === '' ? '' : f.stat / 100, spike: f.spike, extCap: f.extCap, strong: f.strong, rpo: f.region ? 'region' : '' }, sla: { r: f.r, w: f.w, a: f.a }, need: f.need, budget: f.budget, solG: old && old.solG });
    const copy = f.copy && JSON.parse(JSON.stringify(G())); st.form = null;
    if (old) { st.mine = st.mine.map(x => x.id === p.id ? p : x); delete st.solved[p.id]; dialog = null; change(); return toast('Đã lưu đề.'); }
    st.mine = [...(st.mine || []), p]; if (copy) st.d[p.id] = copy; openProblem(p.id); toast(copy ? 'Đã tạo bài từ bảng của bạn.' : 'Đã tạo bài. Kéo thành phần vào để bắt đầu thiết kế.');
  }
  function Editor() {
    const f = st.form, set = (k, v) => { f[k] = v; save(); };
    const N = (k, l, a, z, h) => html`<div class="f"><label for=${'ed-' + k}>${l}</label><input id=${'ed-' + k} type="number" inputmode="decimal" min=${a} max=${z} value=${f[k]} onInput=${e => set(k, e.target.value)} />${h && html`<small>${h}</small>`}</div>`;
    const B = (k, l, h) => html`<div class="f b"><label for=${'ed-' + k}>${l}</label><input id=${'ed-' + k} type="checkbox" checked=${f[k]} onChange=${e => set(k, e.target.checked)} /><small>${h}</small></div>`;
    const T = (k, l, rows, ph) => html`<div class="f"><label for=${'ed-' + k}>${l}</label><textarea id=${'ed-' + k} rows=${rows} placeholder=${ph} value=${f[k]} onInput=${e => set(k, e.target.value)} /></div>`;
    return html`<${Dialog} id="edit" title=${f.id ? 'Sửa đề' : 'Tạo bài mới'}><div id="ed">
      <div class="f"><label for="ed-n">Tên bài</label><input id="ed-n" maxlength="60" placeholder="Ví dụ: Đặt xe công nghệ" value=${f.n} onInput=${e => set('n', e.target.value)} /></div>
      ${T('story', 'Bối cảnh', 3, 'Hệ thống làm gì, điểm khó nằm ở đâu')}
      ${T('req', 'Yêu cầu, mỗi dòng một ý', 4, 'Ghép tài xế gần nhất trong 5 giây\nMột tài xế không nhận hai cuốc cùng lúc')}
      <h3>Lưu lượng</h3><div class="ed4">${N('rps', 'Request mỗi giây', 1, 1e7)}${N('spike', 'Cao điểm gấp mấy lần', 1, 100)}${N('read', 'Tỉ lệ đọc (%)', 0, 100)}${N('stat', 'File tĩnh (%)', 0, 100)}</div>
      <h3>Ngưỡng phải đạt</h3><div class="ed4">${N('r', 'Trễ đọc tối đa (ms)', 1, 60000)}${N('w', 'Trễ ghi tối đa (ms)', 1, 60000)}
        <div class="f"><label for="ed-a">Khả dụng</label><select id="ed-a" value=${f.a} onChange=${e => set('a', e.target.value)}><option value="0.99">99%</option><option value="0.999">99,9%</option><option value="0.9995">99,95%</option></select></div>
        ${N('budget', 'Chi phí tối đa', 0, 1e6, '0 là không giới hạn')}</div>
      ${N('extCap', 'Dịch vụ ngoài chịu được (request/giây)', 1, 1e7, 'Chỉ có tác dụng khi thiết kế có "Dịch vụ ngoài".')}
      ${B('strong', 'Cần nhất quán mạnh', 'Đọc phải thấy ngay dữ liệu vừa ghi. Dùng cho tiền, vé, tồn kho.')}
      ${B('region', 'Phải sống sót khi mất cả region', 'Tiêu chí Disaster recovery sẽ đòi bản sao ở region khác.')}
      <h3>Chủ đề bắt buộc</h3><div class="ed3">${GROUPS.map(g => html`<fieldset><legend>${g.n}</legend>${TOPICS.filter(t => t.g === g.id).map(t => html`<label class="pickt"><input type="checkbox" id=${'ed-t-' + t.k} checked=${f.need.includes(t.k)} onChange=${e => set('need', e.target.checked ? [...f.need, t.k] : f.need.filter(k => k !== t.k))} /><span>${t.n}</span></label>`)}</fieldset>`)}</div>
      <div class="btns"><${Btn} main id="ed-save" on=${saveForm}>${f.id ? 'Lưu đề' : 'Tạo bài'}<//></div></div><//>`;
  }

  const App = () => html`<${Top} />${menu && html`<${Menu} />`}<main id="main"><${Palette} /><${Canvas} /><${Side} /></main><${Gauge} />
    ${pal && pal.on && html`<div class="ghost" style=${{ left: pal.x + 'px', top: pal.y + 'px' }}><${Glyph} t=${pal.t} />${E.TYPES[pal.t].n}</div>`}
    ${dialog === 'probs' && html`<${Problems} />`}${dialog === 'json' && html`<${Json} />`}${dialog === 'edit' && html`<${Editor} />`}
    ${toastMsg && !dialog && html`<div id="toast" role="status">${toastMsg}</div>`}`;

  function png() {
    const N = G().nodes; if (!N.length) return toast('Bảng đang trống.');
    const x0 = Math.min(...N.map(n => n.x)) - 40, y0 = Math.min(...N.map(n => n.y)) - 40, w = Math.max(...N.map(n => n.x + W)) + 40 - x0, h = Math.max(...N.map(n => n.y + H)) + 40 - y0, by = Object.fromEntries(N.map(n => [n.id, n]));
    const C = { edge: '#1f5fae', compute: '#0c0d0e', data: '#0a7568', async: '#7442b5', ops: '#77601a', cache: '#a3306f' };
    const wrap = t => { const o = ['']; t.split(' ').forEach(a => { (o[o.length - 1] + ' ' + a).length > 15 && o[o.length - 1] ? o.push(a) : o[o.length - 1] = (o[o.length - 1] + ' ' + a).trim(); }); return o.slice(0, 2); };
    let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="${x0} ${y0} ${w} ${h}" font-family="sans-serif"><defs><marker id="a" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L8 4L0 8z" fill="#565b63"/></marker></defs><rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#e9eaec"/>`;
    for (const e of G().edges) s += `<path d="${curve(anchor(by[e.a], by[e.b])).d}" fill="none" stroke="#565b63" stroke-width="1.6" marker-end="url(#a)"/>`;
    for (const n of N) { const L = wrap(n.name), hh = hOf(n.id), sub = SUB[n.type] ? SUB[n.type](n.cfg) : ''; s += `<g transform="translate(${n.x} ${n.y})"><rect width="${W}" height="${hh}" rx="9" fill="#fff" stroke="#cfd2d7"/><rect x="10" y="${hh / 2 - 14}" width="28" height="28" rx="6" fill="${C[E.TYPES[n.type].hue || E.TYPES[n.type].cat]}"/><g transform="translate(15 ${hh / 2 - 9}) scale(.75)" fill="none" stroke="#fff" stroke-width="1.7">${ICON[n.type]}</g>${[...L.map(t => [t, 14, '#0c0d0e']), ...(sub ? [[sub, 12, '#565b63']] : [])].map(([t, z, c], i, A) => `<text x="46" y="${hh / 2 + 5 + (i - (A.length - 1) / 2) * 17}" font-size="${z}" fill="${c}">${esc(t)}</text>`).join('')}</g>`; }
    const im = new Image(); im.onload = () => { const c = Object.assign(document.createElement('canvas'), { width: w * 2, height: h * 2 }); c.getContext('2d').drawImage(im, 0, 0); c.toBlob(b => dl.save({ filename: `thiet-ke-${st.pid}.png`, data: b }).catch(() => toast('Chưa lưu được ảnh.'))); };
    im.onerror = () => toast('Không tạo được ảnh.'); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s + '</svg>');
  }

  /* ---------- sự kiện toàn trang ---------- */
  addEventListener('pointermove', ev => { if (!pal || ev.pointerId !== pal.id) return; if (!pal.on && Math.hypot(ev.clientX - pal.x, ev.clientY - pal.y) < 6) return; Object.assign(pal, { on: true, x: ev.clientX, y: ev.clientY }); draw(); });
  const palUp = ev => {
    if (!pal || ev.pointerId !== pal.id) return; const d = pal; pal = null; if (!d.on) return; eat = true;
    const r = rect(), ok = ev.type === 'pointerup' && ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom;
    if (ok) { const p = toW(ev.clientX, ev.clientY); addNode(d.t, p.x, p.y); } else draw();
  };
  addEventListener('pointerup', palUp); addEventListener('pointercancel', palUp);
  addEventListener('click', ev => { if (menu && !ev.target.closest('#menu')) { menu = false; draw(); } });
  addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && menu) { menu = false; draw(); }
    if (/INPUT|TEXTAREA|SELECT/.test(ev.target.tagName) || dialog) return;
    const c = ev.ctrlKey || ev.metaKey, k = ev.key.toLowerCase(), go = f => { ev.preventDefault(); f(); };
    if (tour && ['arrowright', 'arrowleft', 'escape'].includes(k)) return go(() => k === 'escape' ? stopTour() : goStep(k === 'arrowright' ? 1 : -1));
    if (c && k === 'z') go(ev.shiftKey ? redo : undo);
    else if (c && k === 'y') go(redo);
    else if (c && k === 'd') go(act.dup);
    else if (c && k === 'a') go(() => { sel = new Set(G().nodes.map(n => n.id)); draw(); });
    else if (k === 'delete' || k === 'backspace') go(act.del);
    else if ((k === 'enter' || k === ' ') && ev.target.classList.contains('nd')) go(() => { sel = new Set([ev.target.dataset.id]); edgeSel = null; setTab('cfg'); });
    else if (k.startsWith('arrow') && sel.size && !ev.target.closest('#side')) go(() => { const dx = { arrowleft: -10, arrowright: 10 }[k] || 0, dy = { arrowup: -10, arrowdown: 10 }[k] || 0; edit(g => g.nodes.forEach(n => { if (sel.has(n.id)) { n.x += dx; n.y += dy; } })); });
  });

  /* ---------- khởi động ---------- */
  function start(d) {
    try { load(d && d.st ? d.st : JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { /* bản lưu hỏng, dùng mặc định */ }
    root.textContent = ''; change(); fit();
    if (document.fonts) document.fonts.ready.then(() => { dirty = true; draw(); });
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ st }));
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
  if (window.claude && window.claude.use) window.claude.use('downloads').then(d => { dl = d; }).catch(() => {});
}
