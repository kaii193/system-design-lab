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
process.exit(bad ? 1 : 0);
