/* Mọi lời giải mẫu phải đạt đủ tiêu chí, mọi thiết kế ban đầu phải còn lỗi. */
global.Engine = require('../engine.js');
const { PROBLEMS } = require('../problems.js');

let bad = 0;
for (const p of PROBLEMS.filter(p => p.sol)) {
  const sol = Engine.grade(Engine.build(p.sol), p), start = Engine.grade(Engine.build(p.start), p);
  const ok = sol.pass === sol.total && start.pass < start.total;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${p.id}: lời giải ${sol.pass}/${sol.total}, ban đầu ${start.pass}/${start.total}`);
  sol.list.filter(x => !x.ok).forEach(x => console.log('     thiếu:', x.label || x.topic, '-', x.got));
}
/* Thiết kế hỏng không được điểm tuyệt đối. */
const without = (p, { node, edge, off }) => {
  const g = Engine.build(p.sol);
  if (off) g.nodes.find(n => n.id === off).off = true;
  if (node) { g.nodes = g.nodes.filter(n => n.id !== node); g.edges = g.edges.filter(e => e.a !== node && e.b !== node); }
  if (edge) g.edges = g.edges.filter(e => e.a + '>' + e.b !== edge);
  return g;
};
const must = (name, ok) => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`); };
for (const p of PROBLEMS.filter(p => p.sol)) {
  const pass = Object.keys(p.sol.n).filter(id => { const r = Engine.grade(without(p, { off: id }), p); return r.pass === r.total; });
  must(`${p.id}: tắt bất kỳ thành phần nào cũng mất điểm ${pass}`, !pass.length);
}
const P = id => PROBLEMS.find(p => p.id === id), fails = (id, x) => { const r = Engine.grade(without(P(id), x), P(id)); return r.pass < r.total; };
{
  const g = without(P('bitly'), { node: 'k' }); g.nodes.find(n => n.id === 'd').cfg.cc = 'none';
  const r = Engine.grade(g, P('bitly')); must('bitly: không có gì chống trùng mã', r.pass < r.total);
}
must('chat: thiếu Pub/Sub', fails('chat', { node: 'p' }));
must('adclick: báo cáo chỉ có cache', fails('adclick', { edge: 'a>d' }));
must('checkout: thiếu cổng thanh toán', fails('checkout', { node: 'p' }));
must('checkout: thiếu Inventory service', fails('checkout', { node: 'i' }));
must('crawler: link mới không quay lại queue', fails('crawler', { edge: 'p>q' }));
must('noti: Observability không nối dây', fails('noti', { edge: 's>m' }));
{
  const ctx = { rps: 1000, read: .8, stat: 0, spike: 2 };
  const g = Engine.build({ n: { u: ['client', 0, 0], l: ['lb', 1, 0], s: ['service', 2, 0, { n: 2 }], c: ['redis', 3, 0], d: ['sql', 4, 0] }, e: 'u>l l>s s>c c>d' });
  must('service > Redis > SQL chạy được', Engine.sim(g, ctx).ok.all > .99);
  g.nodes.find(n => n.id === 'd').off = true;
  must('SQL sau Redis chết thì ghi thất bại', Engine.sim(g, ctx).ok.w === 0);
}
/* Kịch bản từng bước và kiến thức phải trỏ tới thứ có thật. */
const { DEFS, CONCEPTS, KNOW, FLOWS } = require('../knowledge.js'), { TOPICS } = require('../problems.js');
must('mọi chủ đề đều có giải thích', TOPICS.every(t => DEFS[t.k]));
for (const p of PROBLEMS.filter(p => p.sol)) {
  const g = Engine.build(p.sol), wrong = (FLOWS[p.id] || []).flatMap(f => f.s).map(s => s[0]).filter(r => r[0] === '@' ? !g.nodes.some(n => n.id === r.slice(1)) : !g.edges.some(e => e.a + '>' + e.b === r));
  must(`${p.id}: có kịch bản và kiến thức hợp lệ ${wrong}`, FLOWS[p.id] && !wrong.length && KNOW[p.id].every(k => CONCEPTS.some(c => c.k === k)));
}
process.exit(bad ? 1 : 0);
