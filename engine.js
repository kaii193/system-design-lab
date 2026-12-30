/* Mô hình thành phần, mô phỏng luồng và các bộ đánh giá.
   Đồ thị: {nodes:[{id,type,x,y,name,cfg,off}], edges:[{id,a,b,t}]}
   ctx (đề bài): {rps, read, stat, spike, strong, abuse, gate, hot, rpo, extCap}
   Lưu lượng chia 3 lớp: s (file tĩnh), r (đọc), w (ghi). */
const Engine = (() => {
  const num = (k, label, def, min, max, help) => ({ k, label, kind: 'num', def, min, max, help });
  const sel = (k, label, def, opts, help) => ({ k, label, kind: 'sel', def, opts, help });
  const yes = (k, label, def, help) => ({ k, label, kind: 'bool', def, help });
  const SIZE = sel('size', 'Cỡ máy (scale dọc)', 'M', [['S', 'S'], ['M', 'M'], ['L', 'L']]);
  const AUTO = yes('auto', 'Autoscaling (tối đa 3× số instance)', false, 'Tự thêm instance khi tải vượt 70%.');
  const IDEM = yes('idem', 'Idempotency key / khử trùng lặp', false, 'Gặp lại request hoặc message cùng khoá thì trả kết quả cũ, không xử lý lần hai.');
  const TMO = yes('timeout', 'Timeout khi gọi downstream', false, 'Không có timeout, một dịch vụ chậm sẽ giữ hết thread.');
  const RETRY = sel('retry', 'Retry', 'none', [['none', 'Không retry'], ['now', 'Retry ngay lập tức'], ['backoff', 'Exponential backoff + jitter']]);
  const BRK = yes('breaker', 'Circuit breaker', false, 'Downstream lỗi liên tục thì ngắt mạch, trả fallback ngay.');
  const OUTBOX = yes('outbox', 'Outbox / Saga cho nhiều nơi ghi', false, 'Ghi DB và phát event trong cùng một transaction, hoặc có bước bù trừ khi hỏng giữa chừng.');
  const BACKUP = sel('backup', 'Backup / DR', 'none', [['none', 'Không có'], ['daily', 'Snapshot hằng ngày'], ['pitr', 'PITR (khôi phục theo phút)'], ['region', 'Replica ở region khác']]);

  const TYPES = {
    client: { n: 'Người dùng', cat: 'edge', d: 'Nguồn phát request: web, mobile hoặc hệ thống khác.', cfg: [] },
    dns: { n: 'DNS / Geo routing', cat: 'edge', d: 'Đưa người dùng tới region gần nhất còn sống.', cfg: [] },
    cdn: { n: 'CDN', cat: 'edge', d: 'Trả file tĩnh từ điểm biên gần người dùng.', cfg: [sel('ttl', 'Tỉ lệ hit file tĩnh', '95', [['80', '80%'], ['95', '95%'], ['99', '99%']])] },
    lb: { n: 'Load balancer', cat: 'edge', d: 'Chia request cho nhiều instance, bỏ qua instance hỏng.', cfg: [
      sel('algo', 'Thuật toán', 'rr', [['rr', 'Round robin'], ['least', 'Least connections'], ['hash', 'Consistent hash']]),
      yes('health', 'Health check', false, 'Loại instance chết khỏi vòng chia tải.'), yes('ha', 'Chạy nhiều AZ', true)] },
    gateway: { n: 'API gateway', cat: 'edge', d: 'Cửa vào chung: định tuyến, xác thực, giới hạn tần suất.', cfg: [
      num('n', 'Số instance', 2, 1, 50), yes('rate', 'Rate limit theo user', false), yes('health', 'Health check', false)] },
    limiter: { n: 'Rate limiter', cat: 'edge', d: 'Chặn client gọi quá hạn mức, trả 429.', cfg: [
      num('n', 'Số instance', 2, 1, 50),
      sel('algo', 'Thuật toán', 'token', [['token', 'Token bucket'], ['slide', 'Sliding window'], ['fixed', 'Fixed window']])] },

    service: { n: 'Service', cat: 'compute', d: 'Server ứng dụng xử lý request đồng bộ.', cfg: [
      num('n', 'Số instance (scale ngang)', 1, 1, 200), SIZE, AUTO,
      yes('stateless', 'Stateless (session để ngoài)', true), IDEM, OUTBOX, TMO, RETRY, BRK] },
    ws: { n: 'WebSocket server', cat: 'compute', d: 'Giữ kết nối lâu dài để đẩy dữ liệu thời gian thực.', cfg: [
      num('n', 'Số instance (scale ngang)', 1, 1, 200), AUTO, IDEM, TMO, RETRY] },
    worker: { n: 'Worker', cat: 'compute', d: 'Lấy việc từ queue và xử lý nền.', cfg: [
      num('n', 'Số instance', 1, 1, 200), SIZE, AUTO, yes('batch', 'Ghi theo lô (batch)', false, 'Gom nhiều message thành một lần ghi: năng suất ×5, số lần ghi DB ÷10.'),
      IDEM, OUTBOX, TMO, RETRY, BRK] },
    stream: { n: 'Stream processor', cat: 'compute', d: 'Tổng hợp dòng sự kiện theo cửa sổ thời gian (Flink, Spark).', cfg: [
      num('n', 'Số instance', 2, 1, 50), yes('idem', 'Checkpoint + exactly-once', false)] },
    scheduler: { n: 'Scheduler', cat: 'compute', d: 'Quét việc đến hạn và đẩy vào queue.', cfg: [yes('ha', 'Leader election (có bản dự phòng)', false)] },
    external: { n: 'Dịch vụ ngoài', cat: 'compute', d: 'Cổng thanh toán, SMS, push… Bạn không kiểm soát được độ ổn định.', cfg: [] },

    sql: { n: 'SQL database', cat: 'data', d: 'PostgreSQL, MySQL: transaction ACID, quan hệ.', cfg: [
      SIZE, num('rep', 'Read replica', 0, 0, 15), num('sh', 'Số shard', 1, 1, 64),
      sel('key', 'Shard key', 'hash', [['hash', 'Hash theo entity'], ['time', 'Theo thời gian']]),
      sel('cc', 'Chống ghi đè đồng thời', 'none', [['none', 'Không (đọc rồi ghi)'], ['opt', 'Optimistic (cột version)'], ['pes', 'Pessimistic (SELECT … FOR UPDATE)']]),
      sel('iso', 'Isolation level', 'rc', [['rc', 'Read committed'], ['rr', 'Repeatable read'], ['ser', 'Serializable']]),
      sel('sync', 'Replication', 'async', [['async', 'Bất đồng bộ'], ['sync', 'Đồng bộ / quorum']]),
      yes('fo', 'Failover tự động', false), BACKUP] },
    nosql: { n: 'NoSQL database', cat: 'data', d: 'DynamoDB, Cassandra: scale ghi ngang theo partition key.', cfg: [
      num('n', 'Số node', 3, 1, 200), num('rf', 'Replication factor', 3, 1, 5),
      sel('key', 'Partition key', 'hash', [['hash', 'Hash theo entity'], ['time', 'Theo thời gian']]),
      sel('cc', 'Chống ghi đè đồng thời', 'none', [['none', 'Không (last write wins)'], ['opt', 'Conditional write']]),
      sel('con', 'Mức nhất quán', 'one', [['one', 'Eventual (ONE)'], ['quorum', 'Quorum (R+W>N)']]), BACKUP] },
    redis: { n: 'Redis', cat: 'data', hue: 'cache', d: 'Bộ nhớ trong RAM, khoảng 1 ms. Làm cache, bộ đếm hoặc kho đọc nhanh.', cfg: [
      sel('role', 'Vai trò', 'cache', [['cache', 'Cache'], ['counter', 'Bộ đếm / tồn kho (INCR, Lua)'], ['store', 'Kho đọc dựng sẵn (feed, vị trí)']]),
      sel('ttl', 'TTL', '60', [['10', '10 giây (hit 70%)'], ['60', '60 giây (hit 85%)'], ['600', '10 phút (hit 95%)']]),
      sel('inv', 'Khi dữ liệu gốc đổi', 'ttl', [['ttl', 'Chờ hết TTL'], ['del', 'Xoá key sau khi ghi DB'], ['thru', 'Write-through']]),
      num('n', 'Số node cluster', 1, 1, 50), num('rep', 'Replica mỗi node', 0, 0, 3)] },
    search: { n: 'Search engine', cat: 'data', d: 'Elasticsearch: tìm full-text, lọc theo nhiều trường.', cfg: [num('n', 'Số node', 3, 1, 50)] },
    blob: { n: 'Object storage', cat: 'data', d: 'S3: ảnh, video, file lớn. Gần như không giới hạn dung lượng.', cfg: [] },
    lock: { n: 'Distributed lock', cat: 'data', d: 'Redis lock, ZooKeeper, etcd: mỗi lúc chỉ một nơi giữ khoá.', cfg: [
      sel('ttl', 'Hết hạn khoá', 'none', [['none', 'Không hết hạn'], ['ttl', 'Có TTL'], ['renew', 'TTL + tự gia hạn']]),
      yes('fence', 'Fencing token', false, 'Số tăng dần giúp DB từ chối lệnh ghi từ kẻ giữ khoá đã hết hạn.'),
      sel('n', 'Số node', '1', [['1', '1 node'], ['3', '3 node (quorum)']])] },

    queue: { n: 'Message queue', cat: 'async', d: 'SQS, RabbitMQ: mỗi message giao cho một consumer.', cfg: [
      sel('mode', 'Thứ tự', 'std', [['std', 'Standard (không đảm bảo thứ tự)'], ['fifo', 'FIFO theo message group']]),
      yes('ack', 'Ack sau khi xử lý xong', false, 'Worker chết giữa chừng thì message được giao lại.')] },
    kafka: { n: 'Kafka', cat: 'async', d: 'Log phân vùng, giữ lại message, nhiều nhóm consumer đọc độc lập.', cfg: [
      num('part', 'Số partition', 4, 1, 500),
      sel('key', 'Partition key', 'none', [['none', 'Không key (rải đều)'], ['entity', 'Theo entity (orderId, chatId)'], ['salt', 'Entity + salt (chống hot key)']]),
      sel('rf', 'Replication factor', '3', [['1', '1'], ['3', '3']]),
      yes('ack', 'Commit offset sau khi xử lý', false, 'Consumer chết giữa chừng thì đọc lại từ offset cũ.')] },
    pubsub: { n: 'Pub/Sub', cat: 'async', d: 'Phát tin tới mọi server đang lắng nghe. Không lưu lại.', cfg: [] },
    dlq: { n: 'Dead letter queue', cat: 'async', d: 'Nơi chứa message hỏng sau nhiều lần thử để xem lại.', cfg: [] },
    monitor: { n: 'Observability', cat: 'ops', d: 'Metrics, log và trace của toàn hệ thống.', cfg: [
      yes('alert', 'Cảnh báo theo SLO', false), yes('trace', 'Distributed tracing', false)] },
  };
  const CATS = { edge: 'Cửa vào', compute: 'Xử lý', data: 'Dữ liệu', async: 'Bất đồng bộ', ops: 'Vận hành' };

  const ROUTER = new Set(['client', 'dns', 'cdn', 'gateway', 'lb', 'limiter']);
  const PROC = new Set(['service', 'ws', 'worker', 'stream', 'scheduler']);
  const DB = new Set(['sql', 'nosql']);
  const Q = new Set(['queue', 'kafka', 'pubsub']);
  const SRV = { S: 1000, M: 3000, L: 8000 }, WRK = { S: 200, M: 1000, L: 3000 };
  const SQLR = { S: 10000, M: 25000, L: 50000 }, SQLW = { S: 2000, M: 5000, L: 10000 };
  const HIT = { 10: .7, 60: .85, 600: .95 };

  const defaults = type => Object.fromEntries(TYPES[type].cfg.map(f => [f.k, f.def]));
  const fmt = v => {
    if (v == null || !isFinite(v)) return '0';
    const a = Math.abs(v);
    const s = (x, d) => x.toLocaleString('vi-VN', { maximumFractionDigits: d });
    return a >= 1e6 ? s(v / 1e6, 1) + ' triệu' : a >= 1e4 ? s(v / 1e3, 0) + 'k' : a >= 1e3 ? s(v / 1e3, 1) + 'k' : s(v, a < 10 ? 1 : 0);
  };
  const pct = (v, d = 1) => (v * 100).toLocaleString('vi-VN', { maximumFractionDigits: d }) + '%';

  /* ---------- chỉ mục đồ thị ---------- */
  function index(g) {
    const by = {}, out = {}, inn = {};
    for (const n of g.nodes) { by[n.id] = n; out[n.id] = []; inn[n.id] = []; }
    for (const e of g.edges) if (by[e.a] && by[e.b]) { out[e.a].push(e); inn[e.b].push(e); }
    const back = new Set(), seen = {}, order = [];
    const dfs = id => {
      seen[id] = 1;
      for (const e of out[id]) { if (seen[e.b] === 1) back.add(e.id); else if (!seen[e.b]) dfs(e.b); }
      seen[id] = 2; order.unshift(id);
    };
    for (const n of g.nodes) if (n.type === 'client') { if (!seen[n.id]) dfs(n.id); }
    const fwd = {};
    for (const id in out) fwd[id] = out[id].filter(e => !back.has(e.id) && by[e.b].type !== 'monitor' && by[e.b].type !== 'client');
    return { g, by, out, inn, fwd, order, reach: new Set(order), of: t => g.nodes.filter(n => n.type === t),
      name: id => by[id].name || TYPES[by[id].type].n };
  }

  /* mất một instance thì sao: ok | part | dead */
  function lossOne(n) {
    const c = n.cfg;
    switch (n.type) {
      case 'service': case 'ws': case 'worker': case 'gateway': case 'limiter': case 'search': case 'stream': return c.n > 1 ? 'part' : 'dead';
      case 'lb': return c.ha ? 'ok' : 'dead';
      case 'scheduler': return c.ha ? 'ok' : 'dead';
      case 'sql': return c.rep > 0 && c.fo ? 'ok' : 'dead';
      case 'nosql': return c.rf > 1 && c.n > 1 ? 'ok' : 'dead';
      case 'redis': return c.rep > 0 ? 'ok' : 'dead';
      case 'kafka': return +c.rf > 1 ? 'ok' : 'dead';
      case 'lock': return +c.n >= 3 ? 'ok' : 'dead';
      default: return 'ok';
    }
  }

  /* ---------- mô phỏng ---------- */
  function sim(g, ctx, opt = {}) {
    const ix = opt.ix || index(g), { by, inn, fwd } = ix, mul = opt.mul ?? 1;
    const fl = {}, res = {}, efl = {};
    for (const n of g.nodes) fl[n.id] = { s: 0, r: 0, w: 0, f: false };
    const dead = id => !!by[id].off || (opt.kill === id && lossOne(by[id]) === 'dead');
    const cl = g.nodes.filter(n => n.type === 'client');
    const tot = ctx.rps * mul / Math.max(1, cl.length);
    for (const c of cl) { const s = tot * (ctx.stat || 0), d = tot - s; fl[c.id] = { s, r: d * ctx.read, w: d * (1 - ctx.read), f: false }; }

    const instances = (n, load, per) => {
      let k = n.cfg.n || 1;
      if (opt.kill === n.id) k -= 1;
      if (n.type !== 'gateway' && n.type !== 'limiter' && inn[n.id].some(e => by[e.a].type === 'client')) k = Math.min(k, 1);
      const src = inn[n.id].map(e => by[e.a]).find(x => x.type === 'kafka');
      const max = src ? src.cfg.part : Infinity;
      const hi = Math.min(n.cfg.auto ? k * 3 : k, max);
      return { now: Math.min(max, n.cfg.auto ? Math.max(k, Math.min(hi, Math.ceil(load / (per * .7)))) : k), hi };
    };

    for (const id of ix.order) {
      const n = by[id], c = n.cfg, f = fl[id];
      if ((n.type === 'limiter' || (n.type === 'gateway' && c.rate)) && ctx.abuse && !f.f) {
        const shared = fwd[id].some(e => by[e.b].type === 'redis' && !by[e.b].off) || c.n === 1;
        f.cut = (f.r + f.w) * ctx.abuse * (shared ? 1 : 1 / c.n);
      }
      const L = f.s + f.r + f.w;
      let cap = Infinity, hi = Infinity, inst = c.n || 1, u = 0;
      const lin = (per, k = inst) => { cap = hi = per * k; u = L / cap; };
      switch (n.type) {
        case 'gateway': case 'limiter': inst = opt.kill === id ? c.n - 1 : c.n; lin(50000, Math.max(inst, 0) || 1e-9); break;
        case 'lb': lin(1e6, 1); break;
        case 'service': { const k = instances(n, L, SRV[c.size]); inst = k.now; lin(SRV[c.size]); hi = k.hi * SRV[c.size]; break; }
        case 'ws': { const k = instances(n, L, 10000); inst = k.now; lin(10000); hi = k.hi * 10000; break; }
        case 'worker': { const per = WRK[c.size] * (c.batch ? 5 : 1), k = instances(n, L, per); inst = k.now; lin(per); hi = k.hi * per; break; }
        case 'stream': { const k = instances(n, L, 50000); inst = k.now; lin(50000); break; }
        case 'external': lin(ctx.extCap || 5000, 1); break;
        case 'sql': {
          const sh = c.key === 'time' ? 1 : c.sh, R = SQLR[c.size], W = SQLW[c.size];
          u = c.rep > 0 ? Math.max((f.r + f.s) / (R * (1 + c.rep) * sh), f.w / (W * sh)) : ((f.r + f.s) / R + f.w / W) / sh;
          cap = hi = u > 0 ? L / u : R * sh * (1 + c.rep); inst = sh * (1 + c.rep); break;
        }
        case 'nosql': { const k = c.key === 'time' ? 1 : c.n; u = ((f.r + f.s) / 20000 + f.w / 10000) / k; cap = hi = u > 0 ? L / u : 20000 * k; break; }
        case 'redis': lin(100000); break;
        case 'search': lin(5000); break;
        case 'lock': lin(50000, 1); break;
        case 'queue': lin(c.mode === 'fifo' ? 30000 : 200000, 1); break;
        case 'kafka': { cap = hi = ctx.hot && c.key === 'entity' ? Math.min(c.part * 10000, 10000 / .3) : c.part * 10000; u = L / cap; inst = c.part; break; }
      }
      const isDead = dead(id);
      let ok = isDead ? 0 : u > 1 ? 1 / u : 1;
      if (!isDead && opt.kill === id && lossOne(n) === 'part') {
        const noHealth = inn[id].some(e => (by[e.a].type === 'lb' || by[e.a].type === 'gateway') && !by[e.a].cfg.health);
        if (noHealth) ok *= (c.n - 1) / c.n;
      }
      const backlog = n.type === 'worker' || n.type === 'stream' ? (isDead ? L : u > 1 ? L - cap : 0) : 0;
      res[id] = { s: f.s, r: f.r, w: f.w, load: L, cap, hi, u: isDead ? 0 : u, ok, inst, dead: isDead, backlog, cut: f.cut || 0 };
      route(n, f, opt.nodrop ? (isDead ? 0 : 1) : ok);
    }

    function route(n, f, ok) {
      const E = fwd[n.id]; if (!E.length) return;
      const k = ok * (f.cut ? 1 - f.cut / (f.r + f.w) : 1);
      const o = { s: f.s * ok, r: f.r * k, w: f.w * k };
      const send = (e, s, r, w) => {
        const t = fl[e.b]; t.s += s; t.r += r; t.w += w; t.f = t.f || f.f || !!f.cut;
        const x = efl[e.id] || (efl[e.id] = { s: 0, r: 0, w: 0 }); x.s += s; x.r += r; x.w += w;
      };
      const ty = e => by[e.b].type, T = e => e.t || 'auto';
      if (ROUTER.has(n.type)) {
        const side = E.filter(e => ty(e) === 'redis' && (n.type === 'limiter' || n.type === 'gateway'));
        side.forEach(e => send(e, 0, o.r, o.w));
        let M = E.filter(e => !side.includes(e) && T(e) !== 'none' && ty(e) !== 'dlq');
        if ((n.type === 'lb' || n.type === 'gateway') && n.cfg.health) { const live = M.filter(e => !dead(e.b)); if (live.length) M = live; }
        if (n.type === 'cdn') o.s *= 1 - n.cfg.ttl / 100;
        const give = (v, L, put) => L.forEach(e => put(e, v / L.length));
        const stat = M.filter(e => T(e) === 'auto' || T(e) === 'all' || T(e) === 'read');
        const cdn = stat.filter(e => ty(e) === 'cdn'), blob = stat.filter(e => ty(e) === 'blob');
        give(o.s, cdn.length ? cdn : blob.length ? blob : stat, (e, v) => send(e, v, 0, 0));
        for (const [cls, i] of [['read', 1], ['write', 2]]) {
          const exp = M.filter(e => T(e) === cls || T(e) === 'all');
          let L = exp.length ? exp : M.filter(e => T(e) === 'auto' && ty(e) !== 'blob');
          if (!exp.length) { const x = L.filter(e => ty(e) !== 'cdn'); if (x.length) L = x; }
          give(i === 1 ? o.r : o.w, L, (e, v) => i === 1 ? send(e, 0, v, 0) : send(e, 0, 0, v));
        }
        return;
      }
      const deps = E.filter(e => T(e) !== 'none');
      const live = (t, role) => deps.filter(e => ty(e) === t && !dead(e.b) && (!role || by[e.b].cfg.role === role));
      let miss = 1;
      for (const e of live('redis')) { const c = by[e.b].cfg; if (T(e) !== 'write') miss *= c.role === 'cache' ? 1 - HIT[c.ttl] : c.role === 'store' ? 0 : 1; }
      const srch = live('search').length ? .2 : 1;
      const gate = ctx.gate && live('redis', 'counter').length ? ctx.gate : 1;
      const hasBlob = deps.some(e => ty(e) === 'blob');
      if (PROC.has(n.type)) {
        const small = n.type === 'stream' ? .01 : n.type === 'worker' && n.cfg.batch ? .1 : 1;
        for (const e of deps) {
          const m = T(e), t = ty(e), R = m !== 'write', W = m !== 'read';
          const rr = !R ? 0 : m === 'read' && n.type !== 'service' && n.type !== 'ws' ? o.w : o.r, ww = W ? o.w : 0; // worker có dây "chỉ đọc": mỗi message tra cứu một lần
          if (t === 'redis') send(e, 0, rr, ww * small);
          else if (DB.has(t)) send(e, hasBlob || !R ? 0 : o.s, rr * miss * srch, ww * gate * small);
          else if (t === 'search') send(e, 0, rr, m === 'auto' && n.type !== 'worker' && n.type !== 'stream' ? 0 : ww * small);
          else if (t === 'blob') send(e, R ? o.s : 0, 0, ww);
          else if (Q.has(t)) send(e, 0, 0, ww * gate);
          else if (t === 'lock') send(e, 0, 0, ww);
          else if (t === 'external') send(e, 0, m === 'read' || m === 'all' ? rr : 0, ww * gate);
          else if (t === 'dlq') send(e, 0, 0, o.w * .001);
          else if (t === 'worker' || t === 'stream') send(e, 0, 0, ww);
          else send(e, R ? o.s : 0, rr, ww * gate);
        }
        return;
      }
      if (n.type === 'queue') {
        const C = deps.filter(e => ty(e) !== 'dlq');
        C.forEach(e => send(e, 0, 0, o.w / C.length));
        deps.filter(e => ty(e) === 'dlq').forEach(e => send(e, 0, 0, o.w * .001));
      } else if (n.type === 'kafka' || n.type === 'pubsub') deps.forEach(e => send(e, 0, 0, ty(e) === 'dlq' ? o.w * .001 : o.w));
      else if (n.type === 'redis') { const h = n.cfg.role === 'cache' ? 1 - HIT[n.cfg.ttl] : n.cfg.role === 'store' ? 0 : 1; deps.forEach(e => send(e, 0, o.r * h, o.w)); }
      else if (DB.has(n.type)) deps.forEach(e => send(e, 0, 0, o.w));
      else if (n.type === 'blob') deps.forEach(e => send(e, 0, 0, o.w));
      else deps.forEach(e => send(e, 0, 0, o.w));
    }

    /* tỉ lệ thành công và độ trễ trên đường đồng bộ */
    const BASE = { client: 20, dns: 1, cdn: 5, lb: 1, gateway: 3, limiter: 2, service: 10, ws: 5, worker: 10, stream: 10, scheduler: 5, external: 300, sql: 8, nosql: 6, redis: 1, search: 25, blob: 40, lock: 3, queue: 8, kafka: 5, pubsub: 1 };
    const memoS = {}, memoL = {};
    const share = (e, c) => (efl[e.id] || {})[c] || 0;
    const missOf = (id, c) => {
      if (c !== 'r') return 1;
      let m = 1;
      for (const e of fwd[id]) { const t = by[e.b]; if (t.type === 'redis' && !dead(t.id) && (e.t || 'auto') !== 'write') m *= t.cfg.role === 'cache' ? 1 - HIT[t.cfg.ttl] : t.cfg.role === 'store' ? 0 : 1; }
      return m;
    };
    function S(id, c) {
      const key = id + c; if (key in memoS) return memoS[key];
      memoS[key] = 1;
      const n = by[id], R = res[id]; if (!R) return memoS[key] = 0;
      let p = R.ok;
      if (p > 0 && ROUTER.has(n.type)) {
        const E = fwd[id].filter(e => !(by[e.b].type === 'redis' && n.type !== 'client'));
        let sum = 0, acc = 0;
        for (const e of E) { const v = share(e, c); sum += v; acc += v * S(e.b, c); }
        const h = n.type === 'cdn' && c === 's' ? n.cfg.ttl / 100 : 0;
        p *= sum > 0 ? h + (1 - h) * acc / sum : R[c] > 0 ? (h ? 1 : 0) : 1; // CDN không nối origin: coi như file đã nằm sẵn ở biên
      } else if (p > 0 && PROC.has(n.type)) {
        const m = missOf(id, c), hasDb = fwd[id].some(e => DB.has(by[e.b].type)), reads = fwd[id].filter(e => e.t !== 'none' && e.t !== 'write');
        const backed = e => fwd[e.b].some(x => DB.has(by[x.b].type));
        const src = reads.some(e => DB.has(by[e.b].type) || by[e.b].type === 'search' || (by[e.b].type === 'redis' && (by[e.b].cfg.role === 'store' || backed(e))));
        // chỉ có cache mà không có nguồn dữ liệu phía sau: lượt miss không có gì để trả
        const lone = c === 'r' && !src && reads.find(e => by[e.b].type === 'redis' && by[e.b].cfg.role === 'cache');
        if (lone) p *= dead(lone.b) ? 0 : HIT[by[lone.b].cfg.ttl];
        for (const e of fwd[id]) {
          const t = by[e.b], x = e.t || 'auto';
          if (x === 'none' || (c === 'r' && x === 'write') || (c === 'w' && x === 'read')) continue;
          if (t.type === 'redis' && !hasDb && backed(e)) p *= S(t.id, c);
          else if (t.type === 'redis') { if (t.cfg.role !== 'cache' && (c === 'w' ? t.cfg.role === 'counter' : t.cfg.role === 'store')) p *= hasDb && c === 'r' && dead(t.id) ? 1 : S(t.id, c); }
          else if (DB.has(t.type)) { if (c !== 's' || share(e, 's') > 0) p *= 1 - m + m * S(t.id, c); }
          else if (Q.has(t.type)) { if (c === 'w' && !(n.cfg.outbox && hasDb)) p *= res[t.id] ? res[t.id].ok : 0; }
          else if (t.type === 'external') { if (c === 'w' || x === 'all' || x === 'read') { const v = S(t.id, c); p *= n.cfg.breaker ? Math.max(v, .995) : v; } }
          else if (t.type === 'lock') { if (c === 'w') p *= S(t.id, c); }
          else if (t.type === 'search') { if (c === 'r') p *= S(t.id, c); }
          else if (t.type === 'blob' || t.type === 'dlq' || t.type === 'worker' || t.type === 'stream' || t.type === 'scheduler') continue;
          else { const v = S(t.id, c); p *= n.cfg.breaker ? Math.max(v, .9) : v; }
        }
      }
      if (p > 0 && n.type === 'redis') {
        const miss = c === 'w' ? 1 : n.cfg.role === 'cache' ? 1 - HIT[n.cfg.ttl] : n.cfg.role === 'store' ? 0 : 1;
        for (const e of fwd[id]) if (DB.has(by[e.b].type)) p *= 1 - miss + miss * S(e.b, c);
      }
      return memoS[key] = p;
    }
    function Lt(id, c) {
      const key = id + c; if (key in memoL) return memoL[key];
      memoL[key] = 0;
      const n = by[id], R = res[id]; if (!R) return 0;
      const u = R.u, q = u < .9 ? 1 / (1 - u * u) : 5.3 + Math.min(1, Math.max(0, u - 1)) * 20;
      let own = (BASE[n.type] || 5) * q + (u > 1 ? 400 * Math.min(1, u - 1) : 0);
      if (n.type === 'sql' && c === 'w') own += 4 + (n.cfg.sync === 'sync' && n.cfg.rep > 0 ? 6 : 0) + (n.cfg.cc === 'pes' ? 4 : 0) + (n.cfg.iso === 'ser' ? 5 : 0);
      if (n.type === 'nosql' && n.cfg.con === 'quorum') own += 4;
      if (ROUTER.has(n.type)) {
        let sum = 0, acc = 0;
        for (const e of fwd[id]) { if (by[e.b].type === 'redis' && n.type !== 'client') { own += 1; continue; } const v = share(e, c); sum += v; acc += v * Lt(e.b, c); }
        const h = n.type === 'cdn' && c === 's' ? n.cfg.ttl / 100 : 0;
        if (sum > 0) own += (1 - h) * acc / sum;
      } else if (PROC.has(n.type)) {
        const m = missOf(id, c);
        for (const e of fwd[id]) {
          const t = by[e.b], v = share(e, c), x = e.t || 'auto'; if (x === 'none') continue;
          if (Q.has(t.type)) { if (c === 'w' && v > 0) own += (BASE[t.type]) * (res[t.id].u > 1 ? 20 : 1); }
          else if (v <= 0 || ['dlq', 'worker', 'stream', 'scheduler'].includes(t.type) || (t.type === 'blob' && c === 'w')) continue;
          else own += (DB.has(t.type) ? m : 1) * Lt(t.id, c);
        }
      }
      if (n.type === 'redis') {
        const miss = c === 'w' ? 1 : n.cfg.role === 'cache' ? 1 - HIT[n.cfg.ttl] : n.cfg.role === 'store' ? 0 : 1;
        for (const e of fwd[id]) if (DB.has(by[e.b].type)) own += miss * Lt(e.b, c);
      }
      return memoL[key] = own;
    }
    const agg = (F, d) => {
      const o = {}; let W = 0, A = 0;
      for (const c of ['s', 'r', 'w']) {
        let sum = 0, acc = 0;
        for (const n of cl) { const v = res[n.id][c]; sum += v; acc += v * F(n.id, c); }
        o[c] = sum ? acc / sum : d; W += sum; A += acc; o[c + 'v'] = sum;
      }
      o.all = W ? A / W : d; return o;
    };
    const ok = cl.length ? agg(S, 1) : { s: 0, r: 0, w: 0, all: 0 }, lat = agg(Lt, 0);
    return { node: res, edge: efl, ok, lat, ix, backlog: Object.values(res).reduce((a, x) => a + x.backlog, 0), cut: Object.values(res).reduce((a, x) => a + x.cut, 0) };
  }

  /* bội số tải mà từng node chạm trần, nếu các node khác không cản */
  function limits(g, ctx) {
    const s = sim(g, ctx, { nodrop: true, mul: 1 }), { by, fwd } = s.ix, sync = new Set();
    const walk = id => { if (sync.has(id)) return; sync.add(id); if (!Q.has(by[id].type)) fwd[id].forEach(e => { if (!['worker', 'stream', 'scheduler', 'dlq'].includes(by[e.b].type) && !(DB.has(by[id].type))) walk(e.b); }); };
    g.nodes.forEach(n => { if (n.type === 'client') walk(n.id); });
    return Object.entries(s.node).filter(([, r]) => isFinite(r.hi) && r.load > 0 && !r.dead)
      .map(([id, r]) => ({ id, at: r.hi / r.load, async: !sync.has(id) })).sort((a, b) => a.at - b.at);
  }

  function spofs(g, ctx) {
    const ix = index(g), base = sim(g, ctx, { ix }), min = o => Math.min(...['s', 'r', 'w'].map(c => o[c + 'v'] > 0 ? o[c] : 1));
    const b = min(base.ok), list = [];
    let av = b > 0 ? 1 : 0;
    for (const id of ix.order) {
      const n = ix.by[id]; if (n.type === 'client') continue;
      if (n.type === 'external') {
        const syncBy = ix.inn[id].filter(e => ['service', 'ws'].includes(ix.by[e.a].type) && base.edge[e.id] && base.edge[e.id].w + base.edge[e.id].r > 0);
        if (syncBy.length) av *= syncBy.every(e => ix.by[e.a].cfg.breaker) ? .9998 : .99;
        continue;
      }
      if (lossOne(n) === 'ok') { av *= .99998; continue; }
      const k = min(sim(g, ctx, { ix, kill: id }).ok), left = b ? k / b : 0;
      if (left < .5) { av *= .995; list.push({ id, left }); }
      else if (left < .98) { av *= .9995; list.push({ id, left }); }
      else av *= .99998;
    }
    return { list, avail: av };
  }

  function cost(g) {
    let t = 0;
    for (const n of g.nodes) {
      const c = n.cfg, z = { S: 1, M: 2.5, L: 6 }[c.size] || 1;
      t += { client: 0, dns: 1, cdn: 5, lb: 2, gateway: 2 * c.n, limiter: c.n, service: z * c.n * (c.auto ? 1.2 : 1), ws: 2 * c.n, worker: z * .6 * c.n * (c.auto ? 1.2 : 1),
        stream: 3 * c.n, scheduler: c.ha ? 2 : 1, external: 0, sql: ({ S: 3, M: 8, L: 18 }[c.size] || 0) * (1 + c.rep) * c.sh * (c.backup === 'region' ? 1.6 : 1),
        nosql: 3 * c.n * (c.backup === 'region' ? 1.6 : 1), redis: 3 * c.n * (1 + c.rep), search: 4 * c.n, blob: 2, lock: +c.n, queue: 2, kafka: 3 + .2 * c.part, pubsub: 2, dlq: .5, monitor: 4 }[n.type] || 0;
    }
    return Math.round(t);
  }

  /* ---------- thí nghiệm số ---------- */
  const rng = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
  function raceDemo(safe, stock = 10, reqs = 200) {
    if (safe) return { sold: stock, stock };
    const r = rng(11), ev = [];
    for (let i = 0; i < reqs; i++) { const t = r() * 100; ev.push({ t, read: 1, i }, { t: t + 5 + r() * 15, i }); }
    ev.sort((a, b) => a.t - b.t);
    let v = stock, sold = 0; const seen = {};
    for (const e of ev) { if (e.read) seen[e.i] = v; else if (seen[e.i] > 0) { v = seen[e.i] - 1; sold++; } }
    return { sold, stock };
  }

  /* ---------- 20 chủ đề: ok | warn | fail | na ---------- */
  function topics(g, ctx) {
    const ix = index(g), { by, out, inn, of, name } = ix, R = {};
    const live = n => ix.reach.has(n.id);
    const nodes = g.nodes.filter(live);
    const pick = (...t) => nodes.filter(n => t.includes(n.type));
    const S1 = sim(g, ctx, { ix }), Sp = sim(g, ctx, { ix, mul: ctx.spike || 1 });
    const names = L => [...new Set(L.map(n => name(n.id)))].join(', ');
    const set = (k, st, why, bad = []) => { R[k] = { st, why, bad: bad.map(n => n.id) }; };
    const targets = n => ix.fwd[n.id].filter(e => e.t !== 'none').map(e => by[e.b]);
    const wEdge = e => S1.edge[e.id] && S1.edge[e.id].w > 0;
    const stores = pick('sql', 'nosql'), queues = pick('queue', 'kafka'), locks = pick('lock');
    const consumers = pick('worker', 'stream').filter(n => inn[n.id].some(e => ['queue', 'kafka'].includes(by[e.a].type)));
    const caches = pick('redis').filter(n => n.cfg.role === 'cache');
    const calls = pick('service', 'ws', 'worker').map(n => ({ n, remote: targets(n).filter(t => ['external', 'service', 'ws', 'gateway', 'lb'].includes(t.type)), store: targets(n).filter(t => DB.has(t.type)) }));

    /* A. Đồng thời và nhất quán */
    {
      const counter = pick('redis').some(n => n.cfg.role === 'counter');
      const bad = stores.filter(s => {
        const W = inn[s.id].filter(e => wEdge(e) && (PROC.has(by[e.a].type) || by[e.a].type === 'redis')).map(e => by[e.a]);
        if (!W.length || s.cfg.cc !== 'none' || s.cfg.iso === 'ser') return false;
        return !W.every(w => targets(w).some(t => t.type === 'lock') || w.type === 'stream' ||
          (w.type === 'worker' && inn[w.id].length && inn[w.id].every(e => (by[e.a].type === 'kafka' && by[e.a].cfg.key === 'entity') || (by[e.a].type === 'queue' && by[e.a].cfg.mode === 'fifo'))));
      });
      const written = stores.some(s => inn[s.id].some(wEdge));
      if (bad.length) set('race', 'fail', `${names(bad)} đang đọc rồi ghi mà không khoá. Hai request cùng đọc một giá trị sẽ ghi đè lên nhau. Bật optimistic hoặc pessimistic lock, hoặc dồn ghi của một entity về một partition.`, bad);
      else if (written || counter) set('race', 'ok', counter ? 'Bộ đếm nguyên tử trên Redis hoặc khoá ở DB giữ cho mỗi entity chỉ có một lần ghi thắng.' : 'Mọi nơi ghi đều có khoá hoặc ghi tuần tự theo entity.');
      else set('race', 'na', 'Chưa có luồng ghi nào tới database.');
    }
    {
      const L = locks.filter(l => inn[l.id].length);
      if (!L.length) set('lock', 'na', 'Chưa dùng. Nếu dữ liệu nằm trong một DB, khoá của DB là đủ. Cần distributed lock khi phải giữ chỗ lâu, hoặc khi nhiều process phải bầu ra một.');
      else if (L.some(l => l.cfg.ttl === 'none')) set('lock', 'fail', 'Khoá không hết hạn. Process giữ khoá mà chết thì mọi nơi khác chờ mãi.', L);
      else if (L.some(l => !l.cfg.fence)) set('lock', 'warn', 'Có TTL nhưng thiếu fencing token. Process bị GC pause quá TTL vẫn tưởng mình giữ khoá và ghi đè dữ liệu mới.', L);
      else set('lock', 'ok', 'Khoá có TTL và fencing token, kẻ giữ khoá cũ không ghi đè được.');
    }
    {
      const entry = pick('service', 'ws').filter(n => inn[n.id].some(e => ROUTER.has(by[e.a].type) && wEdge(e)) && targets(n).some(t => DB.has(t.type) || Q.has(t.type) || t.type === 'external' || (t.type === 'redis' && t.cfg.role === 'counter') || t.type === 'service'));
      const all = [...entry, ...consumers], bad = all.filter(n => !n.cfg.idem);
      if (!all.length) set('idem', 'na', 'Chưa có nơi nào nhận lệnh ghi.');
      else if (bad.length) set('idem', 'fail', `${names(bad)} xử lý lại khi nhận trùng. Client bấm hai lần, timeout rồi retry, hoặc queue giao lại đều tạo bản ghi đôi.`, bad);
      else set('idem', 'ok', 'Mọi nơi nhận ghi đều khử trùng lặp theo khoá.');
    }
    {
      const multi = pick('service', 'worker', 'ws').map(n => ({ n, k: new Set(ix.fwd[n.id].filter(e => wEdge(e) && ['sql', 'nosql', 'queue', 'kafka', 'external'].includes(by[e.b].type)).map(e => e.b)) })).filter(x => x.k.size > 1).map(x => x.n);
      const bad = multi.filter(n => !n.cfg.outbox && n.type !== 'ws');
      if (bad.length) set('txn', 'fail', `${names(bad)} ghi vào nhiều nơi không chung transaction (dual write). Chết ở giữa là dữ liệu lệch nhau. Dùng outbox, CDC từ DB sang Kafka, hoặc saga.`, bad);
      else if (stores.some(s => inn[s.id].some(wEdge))) set('txn', 'ok', multi.length ? 'Các lần ghi nhiều nơi đi qua outbox hoặc saga.' : 'Mỗi thao tác chỉ ghi một nơi nên một transaction cục bộ là đủ.');
      else set('txn', 'na', 'Chưa có luồng ghi nào tới database.');
    }
    {
      const p = [], bad = [];
      for (const s of stores) {
        if (s.type === 'sql' && s.cfg.rep > 0 && s.cfg.sync === 'async') { p.push(`${name(s.id)} đọc từ replica bất đồng bộ, trễ vài chục ms tới vài giây`); bad.push(s); }
        if (s.type === 'nosql' && s.cfg.con === 'one') { p.push(`${name(s.id)} đọc ở mức eventual`); bad.push(s); }
      }
      for (const c of caches) if (c.cfg.inv === 'ttl') { p.push(`${name(c.id)} giữ dữ liệu cũ tới ${c.cfg.ttl} giây`); bad.push(c); }
      if (!stores.length) set('cons', 'na', 'Chưa có database.');
      else if (p.length && ctx.strong) set('cons', 'fail', `Đề yêu cầu nhất quán mạnh nhưng ${p.join('; ')}.`, bad);
      else if (p.length) set('cons', 'ok', `Eventual consistency, chấp nhận được với đề này: ${p.join('; ')}.`);
      else set('cons', 'ok', 'Đọc sau ghi luôn thấy dữ liệu mới.');
    }
    {
      const L = queues.filter(q => targets(q).some(t => ['worker', 'stream', 'ws', 'service'].includes(t.type)));
      const bad = L.filter(q => q.type === 'kafka' ? q.cfg.key !== 'entity' : q.cfg.mode !== 'fifo');
      if (!L.length) set('order', 'na', 'Chưa có queue nào có consumer.');
      else if (bad.length) set('order', 'fail', `${names(bad)} không giữ thứ tự trong cùng một entity. "Huỷ đơn" có thể được xử lý trước "Tạo đơn".`, bad);
      else set('order', 'ok', 'Message cùng entity vào cùng partition hoặc group nên giữ đúng thứ tự.');
    }

    /* B. Mở rộng và hiệu năng */
    {
      const L = pick('service', 'ws', 'worker'), one = L.filter(n => n.cfg.n < 2 && !n.cfg.auto), st = L.filter(n => n.type === 'service' && !n.cfg.stateless);
      const iso = pick('ws').filter(n => n.cfg.n > 1 && !out[n.id].some(e => ['pubsub', 'redis'].includes(by[e.b].type)) && !inn[n.id].some(e => ['pubsub', 'redis', 'kafka', 'queue'].includes(by[e.a].type)));
      const few = pick('worker').filter(n => inn[n.id].some(e => by[e.a].type === 'kafka' && by[e.a].cfg.part < n.cfg.n));
      if (!L.length) set('hscale', 'na', 'Chưa có service nào.');
      else if (st.length) set('hscale', 'fail', `${names(st)} giữ session trong RAM. Request sau rơi vào instance khác là mất đăng nhập.`, st);
      else if (iso.length) set('hscale', 'fail', `${names(iso)} có nhiều instance nhưng không có kênh chung. Hai người ở hai server khác nhau không nhắn được cho nhau. Nối thêm Pub/Sub.`, iso);
      else if (few.length) set('hscale', 'fail', `${names(few)} có nhiều instance hơn số partition của Kafka. Phần dư ngồi không.`, few);
      else if (one.length) set('hscale', 'fail', `${names(one)} chỉ có 1 instance: vừa là trần hiệu năng vừa là điểm chết.`, one);
      else set('hscale', 'ok', 'Mọi service đều stateless và chạy từ 2 instance.');
    }
    {
      const direct = pick('service', 'ws').filter(n => inn[n.id].some(e => by[e.a].type === 'client'));
      const has = pick('lb', 'gateway');
      if (direct.length) set('lb', 'fail', `Người dùng gọi thẳng vào ${names(direct)}. Thêm instance cũng không ai gọi tới. Đặt load balancer hoặc API gateway ở giữa.`, direct);
      else if (has.length) set('lb', 'ok', 'Mọi request vào đều qua load balancer hoặc gateway.');
      else set('lb', 'na', 'Chưa có load balancer hay gateway.');
    }
    {
      const c = [...caches, ...pick('cdn'), ...pick('redis').filter(n => n.cfg.role === 'store')];
      if (c.length) {
        const fastDb = stores.every(s => S1.node[s.id].u < .8);
        const statMiss = ctx.stat > .1 && !pick('cdn').length;
        if (statMiss) set('cache', 'warn', 'Có cache dữ liệu nhưng file tĩnh vẫn chạy qua server. Thêm CDN.');
        else set('cache', fastDb ? 'ok' : 'warn', fastDb ? 'Phần lớn lượt đọc dừng ở cache, database còn dư tải.' : 'Có cache nhưng database vẫn gần trần. Kiểm tra TTL hoặc dây nối giữa service và cache.');
      } else if (ctx.read < .5 && !ctx.stat) set('cache', 'na', 'Hệ thống thiên về ghi, cache không giúp nhiều.');
      else set('cache', 'fail', `${pct(ctx.read, 0)} request là đọc nhưng lượt nào cũng xuống tận database.`, stores);
    }
    {
      const hot = stores.filter(s => Sp.node[s.id].u > .85);
      if (!stores.length) set('dbscale', 'na', 'Chưa có database.');
      else if (hot.length) {
        const s = hot[0], x = Sp.node[s.id], w = s.type === 'sql' ? x.w / SQLW[s.cfg.size] > x.r / SQLR[s.cfg.size] : x.w * 2 > x.r;
        set('dbscale', 'fail', `${name(s.id)} dùng ${pct(x.u, 0)} công suất ở giờ cao điểm. ${w ? 'Nghẽn ở ghi: sharding, thêm node hoặc gom ghi qua queue. Read replica không giúp được.' : 'Nghẽn ở đọc: thêm cache hoặc read replica trước khi nghĩ tới sharding.'}`, hot);
      } else set('dbscale', 'ok', `Giờ cao điểm database cao nhất dùng ${pct(Math.max(...stores.map(s => Sp.node[s.id].u)), 0)} công suất.`);
    }
    {
      const direct = pick('service').filter(n => targets(n).some(t => t.type === 'worker'));
      if (consumers.length) set('async', 'ok', 'Việc nặng được đẩy vào queue, người dùng không phải chờ.');
      else if (queues.length) set('async', 'fail', `${names(queues)} không có consumer nào. Message vào rồi nằm đó.`, queues);
      else if (direct.length) set('async', 'fail', `${names(direct)} gọi thẳng worker. Đặt queue ở giữa để san tải.`, direct);
      else set('async', 'na', 'Chưa có queue. Mọi việc đều chạy trong lúc người dùng chờ.');
    }
    {
      const timeKey = stores.filter(s => s.cfg.key === 'time' && (s.type === 'nosql' || s.cfg.sh > 1));
      const over = stores.filter(s => { const x = Sp.node[s.id]; return (s.type === 'sql' ? x.w / (SQLW[s.cfg.size] * s.cfg.sh) : x.u) > .9; });
      const hotK = pick('kafka').filter(k => ctx.hot && k.cfg.key === 'entity'), full = pick('kafka').filter(k => Sp.node[k.id].u > 1);
      if (!stores.length && !pick('kafka').length) set('shard', 'na', 'Chưa có gì để chia.');
      else if (timeKey.length) set('shard', 'fail', `${names(timeKey)} chia theo thời gian nên mọi lần ghi hiện tại dồn vào một shard.`, timeKey);
      else if (hotK.length) set('shard', 'fail', `${names(hotK)}: một entity hot chiếm khoảng 30% lưu lượng và nằm trọn trong một partition. Thêm salt vào key.`, hotK);
      else if (over.length || full.length) set('shard', 'fail', `${names([...over, ...full])} hết công suất ghi ở giờ cao điểm. Tăng shard, node hoặc partition.`, [...over, ...full]);
      else set('shard', 'ok', stores.some(s => s.cfg.sh > 1 || s.type === 'nosql') || pick('kafka').length ? 'Tải ghi được chia đều theo key.' : 'Một primary vẫn thừa sức ghi, chưa cần sharding.');
    }
    {
      const lag = consumers.filter(n => S1.node[n.id].backlog > 0), burst = nodes.filter(n => !['worker', 'stream', 'external', 'client'].includes(n.type) && Sp.node[n.id].u > 1);
      const gate = pick('limiter').length || pick('gateway').some(n => n.cfg.rate);
      if (lag.length) set('bp', 'fail', `${names(lag)} xử lý chậm hơn tốc độ vào, hàng đợi dài mãi (+${fmt(S1.backlog)} msg/giây) và không bao giờ cạn.`, lag);
      else if (burst.length) set('bp', 'fail', `Khi tải tăng ${ctx.spike}×, ${names(burst)} quá tải.`, burst);
      else if (!gate) set('bp', 'fail', 'Không có rate limit ở cửa vào. Một client lỗi vòng lặp có thể chiếm hết tài nguyên.');
      else set('bp', 'ok', `Cửa vào có giới hạn, và hệ thống chịu được mức tăng ${ctx.spike}×.`);
    }

    /* C. Chịu lỗi */
    {
      const L = pick('lb', 'gateway'), bad = L.filter(n => !n.cfg.health), noAck = queues.filter(q => targets(q).some(t => t.type === 'worker' || t.type === 'stream') && !q.cfg.ack), sch = pick('scheduler').filter(n => !n.cfg.ha);
      if (!L.length && !queues.length) set('detect', 'na', 'Chưa có thành phần nào biết phát hiện instance hỏng.');
      else if (bad.length) set('detect', 'fail', `${names(bad)} không health check nên vẫn gửi request vào instance đã chết.`, bad);
      else if (noAck.length) set('detect', 'fail', `${names(noAck)} coi như xong ngay khi giao message. Worker chết giữa chừng là mất việc.`, noAck);
      else if (sch.length) set('detect', 'fail', `${names(sch)} chỉ có một bản, chết là không việc nào được phát.`, sch);
      else set('detect', 'ok', 'Instance chết bị loại khỏi vòng chia tải, việc dang dở được giao lại.');
    }
    {
      const rel = calls.filter(c => c.remote.length || c.store.length), noT = rel.filter(c => !c.n.cfg.timeout).map(c => c.n);
      const now = rel.filter(c => c.n.cfg.retry === 'now').map(c => c.n), none = calls.filter(c => (c.remote.length || c.n.type === 'worker') && c.n.cfg.retry === 'none').map(c => c.n);
      if (!rel.length) set('retry', 'na', 'Chưa có lời gọi nào sang thành phần khác.');
      else if (now.length) set('retry', 'fail', `${names(now)} retry ngay lập tức. Dịch vụ vừa ngã sẽ bị đánh thêm một đợt nữa (retry storm).`, now);
      else if (noT.length) set('retry', 'fail', `${names(noT)} gọi downstream không có timeout.`, noT);
      else if (none.length) set('retry', 'fail', `${names(none)} bỏ cuộc ngay lần lỗi đầu. Lỗi mạng thoáng qua thường tự hết sau vài trăm ms.`, none);
      else set('retry', 'ok', 'Có timeout, retry giãn dần kèm jitter.');
    }
    {
      const rel = calls.filter(c => c.remote.some(t => t.type === 'external' || t.type === 'service')), bad = rel.filter(c => !c.n.cfg.breaker).map(c => c.n);
      if (!rel.length) set('breaker', 'na', 'Chưa gọi dịch vụ ngoài hoặc service khác.');
      else if (bad.length) set('breaker', 'fail', `${names(bad)} vẫn gọi tiếp khi downstream đã chết, kéo theo chính nó.`, bad);
      else set('breaker', 'ok', 'Downstream lỗi thì ngắt mạch, phần còn lại vẫn chạy.');
    }
    {
      const st = pick('sql', 'nosql', 'kafka', 'lock', 'redis').filter(n => !(n.type === 'redis' && n.cfg.role === 'cache'));
      const bad = st.filter(n => lossOne(n) === 'dead');
      if (!st.length) set('repl', 'na', 'Chưa có thành phần lưu dữ liệu.');
      else if (bad.length) set('repl', 'fail', `Mất một máy của ${names(bad)} là mất dịch vụ. Với SQL cần cả replica lẫn failover tự động.`, bad);
      else set('repl', 'ok', 'Mọi nơi lưu dữ liệu đều có bản sao và tự chuyển đổi.');
    }
    {
      const L = queues.filter(q => targets(q).some(t => t.type === 'worker'));
      const bad = L.filter(q => !targets(q).some(t => t.type === 'dlq') && !targets(q).filter(t => t.type === 'worker').every(w => targets(w).some(t => t.type === 'dlq')));
      if (!L.length) set('dlq', 'na', 'Chưa có queue với worker.');
      else if (bad.length) set('dlq', 'fail', `${names(bad)} không có DLQ. Một message hỏng sẽ bị thử lại mãi và chặn các message sau.`, bad);
      else set('dlq', 'ok', 'Message hỏng được tách ra DLQ sau vài lần thử.');
    }
    {
      const need = ctx.rpo === 'region' ? ['region'] : ['pitr', 'region'], bad = stores.filter(s => !need.includes(s.cfg.backup));
      if (!stores.length) set('dr', 'na', 'Chưa có database.');
      else if (bad.length) set('dr', bad.some(s => s.cfg.backup === 'none') || ctx.rpo === 'region' ? 'fail' : 'warn', ctx.rpo === 'region' ? `Đề yêu cầu sống sót khi mất cả region, ${names(bad)} chưa có bản sao ở region khác.` : `${names(bad)} ${bad.some(s => s.cfg.backup === 'none') ? 'không có backup. Xoá nhầm một bảng là hết.' : 'chỉ snapshot hằng ngày, có thể mất tới 24 giờ dữ liệu.'}`, bad);
      else set('dr', 'ok', 'Khôi phục được sau khi mất dữ liệu hoặc mất region.');
    }
    {
      const m = of('monitor');
      if (!m.length) set('obs', 'fail', 'Không có metrics, log hay trace. Bạn biết hệ thống sập khi khách hàng gọi điện.');
      else if (!m.some(x => inn[x.id].length)) set('obs', 'fail', 'Observability chưa nối với service nào nên không nhận được số liệu.', m);
      else if (!m.some(x => x.cfg.alert)) set('obs', 'warn', 'Có số liệu nhưng không có cảnh báo, phải có người ngồi nhìn.', m);
      else set('obs', 'ok', 'Có số liệu và cảnh báo theo SLO.');
    }
    return R;
  }

  /* ---------- thử sự cố ---------- */
  const TESTS = [
    { id: 'spike', n: 'Tăng tải đột ngột', d: 'Đẩy lưu lượng lên mức cao điểm của đề.' },
    { id: 'kill', n: 'Rút từng máy', d: 'Lần lượt tắt một instance của mỗi thành phần.' },
    { id: 'race', n: '200 người tranh 10 suất', d: 'Mọi request cùng ghi vào một bản ghi.' },
    { id: 'dup', n: 'Gửi trùng request', d: 'Client timeout rồi retry, queue giao lại message.' },
    { id: 'order', n: 'Đảo thứ tự message', d: 'Nhiều consumer xử lý song song các sự kiện của một entity.' },
    { id: 'slow', n: 'Downstream treo 30 giây', d: 'Dịch vụ được gọi vẫn nhận kết nối nhưng không trả lời.' },
    { id: 'poison', n: 'Message hỏng', d: 'Một message luôn làm worker văng lỗi.' },
    { id: 'region', n: 'Mất cả region', d: 'Toàn bộ data center chính ngừng hoạt động.' },
  ];
  function test(id, g, ctx) {
    const T = topics(g, ctx), ix = index(g), nm = ix.name, t = k => T[k];
    const from = (k, okHead, badHead) => ({ st: t(k).st === 'na' ? 'na' : t(k).st === 'fail' ? 'fail' : 'ok', head: t(k).st === 'na' ? 'Chưa áp dụng' : t(k).st === 'fail' ? badHead : okHead, body: t(k).why, bad: t(k).bad });
    if (id === 'spike') {
      const m = ctx.spike || 5, s = sim(g, ctx, { mul: m, ix }), err = 1 - s.ok.all, over = Object.entries(s.node).filter(([, r]) => r.u > 1).map(([i]) => i);
      const sync = over.filter(i => !['worker', 'stream'].includes(ix.by[i].type));
      return { st: err < .01 ? 'ok' : 'fail', mul: m, bad: over, head: err < .01 ? `Chịu được ${fmt(ctx.rps * m)} request/giây` : `${pct(err, 0)} request thất bại ở ${fmt(ctx.rps * m)} request/giây`,
        body: over.length ? `${sync.length ? 'Quá tải: ' + sync.map(nm).join(', ') + '. ' : ''}${s.backlog ? `Hàng đợi dài thêm ${fmt(s.backlog)} message/giây trong lúc cao điểm rồi cạn dần khi tải hạ.` : ''}` : 'Không thành phần nào vượt trần.' };
    }
    if (id === 'kill') {
      const p = spofs(g, ctx), d = p.list.filter(x => x.left < .5), q = p.list.filter(x => x.left >= .5);
      return { st: p.list.length ? 'fail' : p.avail ? 'ok' : 'na', bad: p.list.map(x => x.id), head: d.length ? `${d.length} điểm chết duy nhất` : q.length ? 'Không sập nhưng có suy giảm' : p.avail ? 'Không có điểm chết duy nhất' : 'Chưa có luồng nào chạy',
        body: p.list.length ? p.list.map(x => `${nm(x.id)}: còn ${pct(Math.max(0, x.left), 0)} request thành công`).join('. ') + '.' : p.avail ? 'Rút bất kỳ máy nào, phần còn lại vẫn gánh được.' : 'Nối Người dùng tới các thành phần trước đã.' };
    }
    if (id === 'race') {
      if (t('race').st === 'na') return from('race');
      const r = raceDemo(t('race').st === 'ok');
      return { ...from('race'), head: r.sold > r.stock ? `Kho có ${r.stock} suất, bán ra ${r.sold}` : `Kho có ${r.stock} suất, bán đúng ${r.sold}` };
    }
    if (id === 'dup') return from('idem', '1.000 lệnh, 30 lần gửi lại, ghi nhận đúng 1.000', '1.000 lệnh, 30 lần gửi lại, ghi nhận 1.030');
    if (id === 'order') return from('order', 'Tạo, thanh toán, huỷ được xử lý đúng thứ tự', 'Huỷ, tạo, thanh toán: trạng thái cuối bị sai');
    if (id === 'poison') return from('dlq', 'Thử lại 5 lần, chuyển vào DLQ, các message sau chạy tiếp', 'Worker kẹt ở một message, hàng đợi phía sau đứng yên');
    if (id === 'region') return { ...from('dr', '', ''), ...(() => {
      const st = ix.g.nodes.filter(n => DB.has(n.type)); if (!st.length) return { st: 'na', head: 'Chưa áp dụng' };
      const lv = ['none', 'daily', 'pitr', 'region'], w = Math.min(...st.map(s => lv.indexOf(s.cfg.backup)));
      return { st: w > 1 && !(ctx.rpo === 'region' && w < 3) ? 'ok' : 'fail', head: ['Mất toàn bộ dữ liệu', 'Mất tới 24 giờ dữ liệu, dựng lại nhiều giờ', 'Mất vài phút dữ liệu, dựng lại khoảng một giờ', 'Chuyển region trong vài phút, mất vài giây dữ liệu'][w],
        body: st.filter(s => lv.indexOf(s.cfg.backup) === w).map(s => nm(s.id)).join(', ') + ' quyết định mức này.', bad: w > 1 && !(ctx.rpo === 'region' && w < 3) ? [] : st.map(s => s.id) };
    })() };
    if (id === 'slow') {
      const s = sim(g, ctx, { ix }), rows = [];
      for (const n of g.nodes) {
        if (!['service', 'ws', 'worker'].includes(n.type) || !s.node[n.id]) continue;
        const dep = ix.fwd[n.id].filter(e => e.t !== 'none' && ['external', 'service'].includes(ix.by[e.b].type)); if (!dep.length) continue;
        const L = s.node[n.id].load, cap = s.node[n.id].inst * 200 / (n.cfg.timeout ? 1 : 30);
        rows.push({ n, keep: n.cfg.breaker ? 1 : Math.min(1, cap / L), dep: nm(dep[0].b) });
      }
      if (!rows.length) return { st: 'na', head: 'Chưa áp dụng', body: 'Chưa có service nào gọi dịch vụ ngoài hoặc service khác.', bad: [] };
      const bad = rows.filter(r => r.keep < .95);
      return { st: bad.length ? 'fail' : 'ok', bad: bad.map(r => r.n.id), head: bad.length ? 'Lỗi lan ngược lên trên' : 'Lỗi được cô lập',
        body: rows.map(r => r.n.cfg.breaker ? `${nm(r.n.id)} ngắt mạch tới ${r.dep} và trả fallback ngay.` : `${nm(r.n.id)} có 200 thread mỗi máy, ${r.n.cfg.timeout ? 'mỗi thread kẹt 1 giây' : 'mỗi thread kẹt 30 giây'}: chỉ còn xử lý được ${pct(r.keep, r.keep < .1 ? 1 : 0)} lưu lượng.`).join(' ') };
    }
  }

  /* ---------- chấm bài ---------- */
  function grade(g, P) {
    const ctx = P.ctx, s = sim(g, ctx), pk = sim(g, ctx, { mul: ctx.spike }), sp = spofs(g, ctx), T = topics(g, ctx), c = cost(g), out = [];
    const add = (label, ok, got, topic, bad) => out.push({ label, ok, got, topic, bad: bad || [] });
    const stores = g.nodes.filter(n => ['sql', 'nosql', 'blob', 'search'].includes(n.type)), wr = stores.some(n => s.node[n.id] && s.node[n.id].w > 0);
    const rd = ctx.read === 0 || g.nodes.some(n => (stores.includes(n) || n.type === 'redis') && s.node[n.id] && s.node[n.id].r > 0);
    const by = s.ix.by, to = (n, L) => s.ix.fwd[n.id].some(e => e.t !== 'none' && L.includes(by[e.b].type)), pass = ['service', 'ws', 'lb', 'gateway', 'external'];
    const lost = g.nodes.filter(n => ['service', 'ws'].includes(n.type) && s.node[n.id] && ((s.node[n.id].r > 0 && !to(n, ['sql', 'nosql', 'search', 'blob', ...pass]) && !s.ix.fwd[n.id].some(e => by[e.b].type === 'redis' && (by[e.b].cfg.role !== 'cache' || s.ix.fwd[e.b].length))) ||
      (s.node[n.id].w > 0 && !to(n, ['redis', 'sql', 'nosql', 'blob', 'queue', 'kafka', ...pass]))));
    add('Request đi trọn luồng tới nơi lưu trữ', wr && rd && !lost.length, !wr ? 'Chưa có lệnh ghi nào tới database' : !rd ? 'Lượt đọc chưa tới nơi có dữ liệu' : lost.length ? `${lost.map(n => n.name).join(', ')} nhận request nhưng không nối tới nơi nào có dữ liệu` : 'Đọc và ghi đều tới nơi', null, lost.map(n => n.id));
    const off = g.nodes.filter(n => n.off);
    if (off.length) add('Mọi thành phần đang bật', false, `Đang tắt: ${off.map(n => n.name).join(', ')}`, null, off.map(n => n.id));
    const err = 1 - pk.ok.all;
    add(`Lỗi dưới 1% khi tải tăng ${ctx.spike}×`, wr && err < .01, pct(err));
    if (ctx.read > 0) add(`Độ trễ đọc dưới ${P.sla.r} ms`, rd && s.lat.r <= P.sla.r, Math.round(s.lat.r) + ' ms');
    if (ctx.read < 1) add(`Độ trễ ghi dưới ${P.sla.w} ms`, wr && s.lat.w <= P.sla.w, Math.round(s.lat.w) + ' ms');
    add(`Khả dụng từ ${pct(P.sla.a, 2)}`, wr && sp.avail >= P.sla.a, pct(sp.avail, 2), null, sp.list.map(x => x.id));
    for (const x of P.extra || []) { const r = x.f({ g, ix: s.ix, s, pk }); add(x.t, !!r, r ? 'Đã có' : x.h); }
    for (const k of P.need) add(null, T[k].st === 'ok', T[k].why, k, T[k].bad);
    if (P.budget) add(`Chi phí không quá ${P.budget} điểm`, c <= P.budget && wr, c + ' điểm');
    return { list: out, pass: out.filter(x => x.ok).length, total: out.length, T };
  }

  /* dựng đồ thị từ khai báo ngắn: nodes {id:[type,col,row,cfg,name]}, edges 'a>b a>c:read' */
  function build(d) {
    const step = Math.max(...Object.values(d.n).map(x => x[1])) > 4 ? 214 : 252; // sơ đồ ngắn thì giãn ra để có chỗ ghi chữ trên dây
    const nodes = Object.entries(d.n).map(([id, [type, c, r, cfg, name]]) => ({ id, type, x: Math.round((40 + c * step) / 2) * 2, y: Math.round((40 + r * 132) / 2) * 2, name: name || TYPES[type].n, cfg: { ...defaults(type), ...(cfg || {}) } }));
    const edges = d.e.trim().split(/\s+/).map((s, i) => { const [p, t] = s.split(':'), [a, b] = p.split('>'); return { id: 'e' + i, a, b, t: t || 'auto' }; });
    return { nodes, edges };
  }
  return { TYPES, CATS, TESTS, defaults, index, sim, limits, spofs, cost, topics, test, grade, build, fmt, pct, lossOne };
})();
if (typeof module !== 'undefined') module.exports = Engine;
