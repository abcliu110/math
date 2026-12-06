/* 器材包 conjbench：猜想与反例。一个说法（或者一个要猜的公式），n 一个一个试：对的打 ✓，第一个不对的就是反例。
 * 全部在图上直接动手：
 *   - 猜公式的题：下面有几个候选公式，点一个，表里每一行都比一比“真的是多少”和“公式算出来是多少”。
 *   - 拖 n 的把手，或者点“下一个 n”，一个一个试；点“一直试到 100”：一路试下去，碰到第一个反例就停在那里。
 *   - 右边画“为什么”：奇数的和是一圈一圈的拐角拼成正方形；多边形从一个顶点切成三角形。
 *   - 最后自己判断：点“一定成立”或“不一定”。试了 100 个都对也只是证据，不是证明；一个反例就能推翻。
 *   - 自己拼公式（2026-11-28，孩子创作）：猜公式的题里点“✏ 我自己拼”，在卡片下面用积木（n、0–9、+ − × ÷、括号）一块一块拼出自己的公式，
 *     不用键盘打字；拼好就和真实的规律一行一行对照，第一个对不上的就是反例。拼出来的公式记在属性 mine 里（积木之间用空格隔开）。
 *     积木的拼法、算法在 U.Blocks（下面），操场的“找规律”目标也用它。
 *   - 爬楼梯（2026-12-06，H4）：每次走 1 级或 2 级，走 n 级有几种走法（1、2、3、5、8……）。前 3 个和“n”一样，第 4 个是反例；
 *     对的是“前两个相加”。自己拼时积木多两块“前一个”“再前一个”（U.Blocks 的 PREV、PREV2：代真的上一格、上上一格）。读数口 v 是“真的是多少”，操场的找规律用它。
 * 这一版的边界（如实写）：说法是出题人给的几种；n 最多试到 100；积木最多 15 块，数最多 3 位。 */
(function (G) {
  'use strict';
  const U = G.U, Q = U.Q, K = U.kit;
  const num = (n) => U.val('num', Q(n), { dim: null });
  const W = 700, NMAX = 100, SX = 40, SX1 = 400, SY = 330, OWN = 9, H0 = 432, H1 = 530;

  // ---------- 积木公式（U.Blocks）：一块一块拼出来的式子 ----------
  // 积木：'n'（要代进去的数）、数字（连着点几个数字是一个多位数）、'+' '−' '×' '÷' '(' ')'。存成用空格隔开的一串。
  // compile 返回 { fn, why }：拼完整了 fn(n) 算出一个数；没拼完整 fn 是 null，why 说缺什么。乘号可以省：3n、2(n + 1)。
  const OPS = ['+', '−', '×', '÷'], PREV = '前一个', PREV2 = '再前一个';
  const Blocks = {
    MAX: 15,
    split: (s) => String(s || '').split(' ').filter(Boolean),
    join: (ts) => ts.join(' '),
    // 加一块：数字接在前一个数后面（最多 3 位，开头的 0 换掉）
    push(s, t) {
      const ts = Blocks.split(s), last = ts[ts.length - 1];
      if (/^\d$/.test(t) && last && /^\d+$/.test(last)) { if (last.length >= 3) return Blocks.join(ts); ts[ts.length - 1] = last === '0' ? t : last + t; return Blocks.join(ts); }
      if (ts.length >= Blocks.MAX) return Blocks.join(ts);
      ts.push(t); return Blocks.join(ts);
    },
    // 退一格：多位数先去掉最后一位
    pop(s) { const ts = Blocks.split(s), last = ts.pop(); if (last && /^\d\d+$/.test(last)) ts.push(last.slice(0, -1)); return Blocks.join(ts); },
    show: (s, v) => Blocks.split(s).map((t) => (t === 'n' ? (v || 'n') : t)).join(' '),
    compile(s) {
      const ts = Blocks.split(s); let i = 0;
      if (!ts.length) return { fn: null, why: '还没有拼' };
      const fail = (why) => { throw { why }; };
      const atomStart = (t) => t === 'n' || t === PREV || t === PREV2 || t === '(' || /^\d+$/.test(t);
      // 前一个、再前一个（2026-12-06，H4，斐波那契式的规律用）：上一格、上上一格的结果。fn(n, c) 的 c = { a1: 前一个, a2: 再前一个 }，没给就是 NaN（算不出）
      function factor() {
        const t = ts[i];
        if (t === undefined) fail('最后还差一块：数或 n');
        if (t === 'n') { i++; return (n) => n; }
        if (t === PREV) { i++; return (n, c) => (c && Number.isFinite(c.a1) ? c.a1 : NaN); }
        if (t === PREV2) { i++; return (n, c) => (c && Number.isFinite(c.a2) ? c.a2 : NaN); }
        if (/^\d+$/.test(t)) { i++; const v = +t; return () => v; }
        if (t === '(') { i++; const e = expr(); if (ts[i] !== ')') fail('括号还没有关上'); i++; return e; }
        if (t === '−') { i++; const f = power(); return (n, c) => -f(n, c); }
        fail('“' + t + '”前面还差一块：数或 n');
      }
      // 几次方（2026-12-05，G4，操场找规律的等比用）：2 ^ n 是 n 个 2 连乘；比乘除先算，从右往左（2 ^ 3 ^ 2 = 2 ^ 9）
      function power() { const b = factor(); if (ts[i] !== '^') return b; i++; const e = power(); return (n, c) => Math.pow(b(n, c), e(n, c)); }
      function term() {
        let f = power();
        for (;;) {
          const t = ts[i];
          if (t === '×' || t === '÷') { i++; const g = power(), a = f; f = t === '×' ? (n, c) => a(n, c) * g(n, c) : (n, c) => a(n, c) / g(n, c); }
          else if (t !== undefined && atomStart(t)) { const g = power(), a = f; f = (n, c) => a(n, c) * g(n, c); }   // 3n、2(n + 1)：乘号省掉了
          else return f;
        }
      }
      function expr() {
        let f = term();
        while (ts[i] === '+' || ts[i] === '−') { const op = ts[i]; i++; const g = term(), a = f; f = op === '+' ? (n, c) => a(n, c) + g(n, c) : (n, c) => a(n, c) - g(n, c); }
        return f;
      }
      try { const f = expr(); if (i < ts.length) fail(ts[i] === ')' ? '多了一个“)”' : '“' + ts[i] + '”放得不对'); return { fn: f, why: '' }; } catch (e) { if (e && e.why) return { fn: null, why: e.why }; throw e; }
    },
    // 算出来的数：整数照写，不是整数保留两位小数；除以 0 是 null
    eval(fn, n, c) { const v = fn(n, c); return Number.isFinite(v) ? (Number.isInteger(v) ? v : Math.round(v * 1e9) / 1e9) : null; },   // 整数照原样（大数乘 1e9 会丢精度：爬楼梯第 48 级）
    PREV, PREV2,
    // 用到了“前一个”“再前一个”没有：要往前看几格（0、1、2）
    back: (s) => { const ts = Blocks.split(s); return ts.includes(PREV2) ? 2 : ts.includes(PREV) ? 1 : 0; },
    same: (a, b) => a !== null && b !== null && Math.abs(a - b) < 1e-9,
    fmt: (v) => (v === null ? '算不出（除以 0）' : Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100)),
    // 积木条：两行按钮的数据（label、给 push 的块；'⌫' 退一格、'∅' 清空）
    rows: (vName) => [[[vName || 'n', 'n']].concat('1234567890'.split('').map((d) => [d, d])), OPS.map((o) => [o, o]).concat([['(', '('], [')', ')'], ['⌫ 退一格', '⌫'], ['清空', '∅']])],
    apply(s, b) { return b === '⌫' ? Blocks.pop(s) : b === '∅' ? '' : Blocks.push(s, b); },
  };
  U.Blocks = Blocks;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(+v) ? +v : lo));
  const isPrime = (x) => { if (x < 2) return false; for (let d = 2; d * d <= x; d++) if (x % d === 0) return false; return true; };
  const nthPrime = (() => { const ps = []; for (let x = 2; ps.length < NMAX + 1; x++) if (isPrime(x)) ps.push(x); return (n) => ps[n - 1]; })();
  // 爬楼梯：走 n 级有几种走法（走 0 级算 1 种：站着不动；−1 级算 0 种），n 最多 100（大了不是精确整数，读数口就不给）
  const stairs = (() => { const f = [0, 1]; for (let k = 1; k <= NMAX; k++) f.push(f[k] + f[k - 1]); return (n) => (n < -1 ? 0 : f[Math.min(n, NMAX) + 1]); })();
  const factorText = (x) => { for (let d = 2; d * d <= x; d++) if (x % d === 0) return x + ' = ' + d + ' × ' + (x / d); return String(x); };
  // 说法：formula 类给“真值”和候选公式；always 类给每个 n 的检验
  const CLAIMS = [
    { id: 'odd', title: '前 n 个奇数的和', n0: 1, show: (n) => Array.from({ length: Math.min(n, 4) }, (_, i) => 2 * i + 1).join(' + ') + (n > 4 ? ' + … + ' + (2 * n - 1) : ''), val: (n) => n * n, pic: 'odd',
      cands: [['2n − 1', (n) => 2 * n - 1], ['2n', (n) => 2 * n], ['n + 1', (n) => n + 1], ['n²', (n) => n * n], ['n × (n + 1)', (n) => n * (n + 1)]] },
    { id: 'poly', title: 'n 边形的内角和（度）', n0: 3, show: (n) => n + ' 边形', val: (n) => (n - 2) * 180, pic: 'poly',
      cands: [['180 × n', (n) => 180 * n], ['180 × (n − 1)', (n) => 180 * (n - 1)], ['180 × (n − 2)', (n) => 180 * (n - 2)], ['360 × (n − 2)', (n) => 360 * (n - 2)]] },
    { id: 'sum3', title: '连续三个整数 n、n + 1、n + 2 的和', n0: 1, show: (n) => n + ' + ' + (n + 1) + ' + ' + (n + 2), val: (n) => 3 * n + 3,
      cands: [['3n', (n) => 3 * n], ['n + 3', (n) => n + 3], ['3n + 3', (n) => 3 * n + 3], ['3 × (n + 1)', (n) => 3 * (n + 1)]] },
    { id: 'euler', title: 'n × n + n + 41 总是质数', n0: 1, test: (n) => { const v = n * n + n + 41; return { v, ok: isPrime(v), tx: v + (isPrime(v) ? ' 是质数' : '：' + factorText(v)) }; } },
    { id: '2n1', title: '2n + 1 总是质数', n0: 1, test: (n) => { const v = 2 * n + 1; return { v, ok: isPrime(v), tx: v + (isPrime(v) ? ' 是质数' : '：' + factorText(v)) }; } },
    { id: 'primeodd', title: '质数都是奇数（第 n 个质数）', n0: 1, test: (n) => { const v = nthPrime(n); return { v, ok: v % 2 === 1, tx: v + (v % 2 ? ' 是奇数' : ' 是偶数！') }; } },
    { id: 'halfeven', title: '偶数的一半也是偶数（第 n 个偶数 2n）', n0: 1, test: (n) => { const v = 2 * n, h = n; return { v, ok: h % 2 === 0, tx: v + ' 的一半是 ' + h + (h % 2 ? '，不是偶数！' : '') }; } },
    // 小棒摆正方形（一排）：1 个 4 根，2 个 7 根，3 个 10 根……（孩子自己拼公式的题用它）
    { id: 'squares', title: '小棒摆一排正方形，n 个要几根', n0: 1, show: (n) => n + ' 个正方形', val: (n) => 3 * n + 1, pic: 'sq', fmt: (n, v) => n + ' 个正方形用 ' + v + ' 根',
      cands: [['4n', (n) => 4 * n], ['n + 3', (n) => n + 3], ['3n + 1', (n) => 3 * n + 1], ['4n − 1', (n) => 4 * n - 1]] },
    // 爬楼梯（2026-12-06，H4，斐波那契式）：每次走 1 级或 2 级，走 n 级有几种走法：1、2、3、5、8……
    //   最后一步要么走 1 级（前面走完 n − 1 级：“前一个”那么多种），要么走 2 级（前面走完 n − 2 级：“再前一个”那么多种），所以 = 前一个 + 再前一个。
    //   前 3 个 1、2、3 和“n”一样，第 4 个就不一样了：正好是一个反例。rec：积木条多两块“前一个”“再前一个”。
    { id: 'stairs', title: '爬楼梯：每次走 1 级或 2 级，走 n 级有几种走法', n0: 1, show: (n) => n + ' 级楼梯', val: (n) => stairs(n), pic: 'stairs', rec: true, fmt: (n, v) => n + ' 级楼梯有 ' + v + ' 种走法',
      cands: [['n', (n) => n], ['2n − 1', (n) => 2 * n - 1], ['n × n', (n) => n * n], ['前两个相加', (n) => stairs(n - 1) + stairs(n - 2)]] },
  ];
  // 自己拼的公式（pick = OWN）当成一个候选：[显示的样子, 函数]；没拼完整是 null
  //   “前一个”“再前一个”是真的上一格、上上一格（2026-12-06，H4）
  function ownCand(mine, cl) { const c = Blocks.compile(mine); return c.fn ? [Blocks.show(mine), (n) => Blocks.eval(c.fn, n, cl && cl.val ? { a1: cl.val(n - 1), a2: cl.val(n - 2) } : null)] : null; }
  function check(cl, pick, n, mine) {
    if (cl.test) return cl.test(n);
    const real = cl.val(n), cd = pick === OWN ? ownCand(mine, cl) : cl.cands[pick], head = cl.fmt ? cl.fmt(n, real) : cl.show(n) + ' = ' + real;
    if (!cd) return { v: real, ok: null, tx: head };
    const f = cd[1](n), same = Blocks.same(f, real); return { v: real, f, ok: same, tx: head + (same ? '，公式也是 ' + Blocks.fmt(f) : '，公式算出 ' + Blocks.fmt(f)) };
  }
  function model(p) {
    const cl = CLAIMS[clamp(p.claim, 0, CLAIMS.length - 1)], own = !!cl.cands && +p.pick === OWN, pick = own ? OWN : cl.cands ? clamp(p.pick, -1, cl.cands.length - 1) : -1, mine = String(p.mine || '');
    const n = clamp(p.n, cl.n0, NMAX), upto = clamp(p.upto, 0, NMAX), tested = Math.max(n, upto), from = Math.min(n, p.from > 0 ? clamp(p.from, cl.n0, NMAX) : cl.n0);   // from：从第几个开始试过（出题人可以让学生先看到“好看”的例子）
    const comp = own ? Blocks.compile(mine) : null;
    const formulaReady = !cl.cands || (own ? !!comp.fn : pick >= 0);
    let cex = null; if (formulaReady) for (let k = from; k <= tested; k++) { const r = check(cl, pick, k, mine); if (r.ok === false) { cex = k; break; } }
    return { cl, pick, own, mine, why: comp && !comp.fn ? comp.why : '', n, upto, tested, from, cex, cur: check(cl, pick, n, mine), formulaReady, good: formulaReady && cex === null && tested - from + 1 >= 5 ? 1 : 0 };
  }
  // 一直试下去：从头试到 100，碰到第一个反例就停
  function scan(p) { const m = model(p); for (let k = m.cl.n0; k <= NMAX; k++) if (check(m.cl, m.pick, k, m.mine).ok === false) return { n: k, upto: k, from: m.cl.n0 }; return { n: NMAX, upto: NMAX, from: m.cl.n0 }; }
  const btn = (x, y, w, label, patch, active, enabled, tip) => '<g' + (enabled ? ' data-pick-set="' + encodeURIComponent(JSON.stringify(patch)) + '" style="cursor:pointer"' : ' data-off="1"') + '><title>' + K.esc(tip) + '</title>' +
    K.rect(x, y, w, 26, { fill: active ? 'var(--blue)' : enabled ? '#fff' : '#f1f3f6', stroke: enabled ? 'var(--blue)' : '#b8c0cc', r: 8, w: 1.5 }) + K.text(x + w / 2, y + 17, label, { size: 12, weight: 700, fill: active ? '#fff' : enabled ? 'var(--ink)' : '#5f6773' }) + '</g>';
  // “为什么”的图
  function picture(m) {
    const n = m.n; let s = '';
    if (m.cl.pic === 'odd') {
      const k = Math.min(n, 8), c = Math.min(18, 150 / k), x0 = 540, y0 = 70, cols = ['#9fb7d9', '#f5c26b', '#9fd5ad', '#f7a8a8'];
      for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) s += K.rect(x0 + j * c, y0 + i * c, c - 1, c - 1, { fill: cols[Math.max(i, j) % 4], stroke: 'var(--ink)', r: 0, w: 0.6 });
      s += K.text(x0 + k * c / 2, y0 + k * c + 18, '一圈一圈的拐角拼成 ' + k + ' × ' + k, { size: 11 });
    } else if (m.cl.pic === 'poly') {
      const k = Math.min(n, 12), cx = 580, cy = 150, r = 70, pts = Array.from({ length: k }, (_, i) => [cx + r * Math.sin(2 * Math.PI * i / k), cy - r * Math.cos(2 * Math.PI * i / k)]);
      s += '<polygon points="' + pts.map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' ') + '" fill="#eef3fb" stroke="var(--ink)" stroke-width="1.5"/>';
      for (let i = 2; i < k - 1; i++) s += K.line(pts[0][0], pts[0][1], pts[i][0], pts[i][1], { w: 1.2, stroke: 'var(--blue)', dash: '4 3' });
      s += K.text(cx, cy + r + 22, '从一个顶点切成 ' + (k - 2) + ' 个三角形', { size: 11 });
    } else if (m.cl.pic === 'sq') {
      // 一排正方形：第一个 4 根，后面每个借用左边那根，只多 3 根（新加的 3 根画成橙色）
      const k = Math.min(n, 8), c = Math.min(40, 150 / k), x0 = 520, y0 = 110, st = (x1, y1, x2, y2, hot) => K.line(x1, y1, x2, y2, { w: 3, stroke: hot ? '#d9822b' : '#8a6d3b' });
      for (let i = 0; i < k; i++) { const x = x0 + i * c, hot = i > 0; s += st(x, y0, x + c, y0, hot) + st(x, y0 + c, x + c, y0 + c, hot) + st(x + c, y0, x + c, y0 + c, hot) + (i === 0 ? st(x, y0, x, y0 + c, false) : ''); }
      s += K.text(x0 + 75, y0 + c + 24, m.good ? k + ' 个：先 1 根，每个再加 3 根（橙色）' : k + ' 个正方形：数一数用了几根', { size: 11 });
    } else if (m.cl.pic === 'stairs') {
      // 楼梯：最上面一级是第 n 级；最后一步走 1 级（蓝，从第 n − 1 级上来）或者走 2 级（橙，从第 n − 2 级上来）
      const k = Math.min(n, 8), c = Math.min(22, 160 / k), x0 = 520, yb = 220;
      for (let i = 1; i <= k; i++) s += K.rect(x0 + (i - 1) * c, yb - i * c, c, i * c, { fill: '#eef3fb', stroke: '#8a94a8', r: 0, w: 1 });
      const top = (i) => [x0 + (i - 0.5) * c, yb - i * c - 4];
      if (k >= 2) { const [ax, ay] = top(k - 1), [bx, by] = top(k); s += '<path d="M' + ax + ' ' + ay + ' Q' + ((ax + bx) / 2) + ' ' + (by - 18) + ' ' + bx + ' ' + by + '" fill="none" stroke="var(--blue)" stroke-width="2.5"/>'; }
      if (k >= 3) { const [ax, ay] = top(k - 2), [bx, by] = top(k); s += '<path d="M' + ax + ' ' + ay + ' Q' + ((ax + bx) / 2) + ' ' + (by - 34) + ' ' + bx + ' ' + by + '" fill="none" stroke="#d9822b" stroke-width="2.5"/>'; }
      s += K.text(x0 + 80, yb + 20, '最后一步：走 1 级（蓝）或 2 级（橙）', { size: 11 });
      if (n >= 3) s += K.text(x0 + 80, yb + 36, stairs(n) + ' = ' + stairs(n - 1) + ' + ' + stairs(n - 2) + '（前一个 + 再前一个）', { size: 11, weight: 700 });
    }
    return s;
  }

  // 积木条（自己拼公式时画在卡片下面）：上面一行写出拼好的公式，下面两行积木；点一块就是一步（撤销一次退回去）
  function ownBar(m) {
    let s = '<g data-own-bar="1">' + K.rect(12, 408, W - 24, 92, { fill: '#f6f8fc', stroke: '#c5ccda', r: 10, w: 1 });
    s += '<g data-own-show="1">' + K.text(24, 427, '我拼的公式：' + (m.mine ? Blocks.show(m.mine) : '（点下面的积木，一块一块拼）') + (m.mine && m.why ? '　—— ' + m.why : ''), { size: 14, weight: 700, anchor: 'start', fill: m.mine && m.why ? 'var(--bad)' : 'var(--ink)' }) + '</g>';
    const rows = Blocks.rows('n'); if (m.cl.rec) rows[1] = rows[1].concat([[PREV, PREV], [PREV2, PREV2]]);   // 爬楼梯：多两块“前一个”“再前一个”（放在第二行后面）
    rows.forEach((row, r) => {
      let x = 24;
      row.forEach(([label, b]) => {
        const w = label.length > 3 ? 86 : label.length > 2 ? 64 : 44, can = b === '⌫' || b === '∅' ? !!m.mine : true;
        s += '<g data-block="' + K.esc(b) + '">' + btn(x, 436 + r * 32, w, label, { mine: Blocks.apply(m.mine, b) }, false, can, b === '⌫' ? '去掉最后一块' : b === '∅' ? '全部拿掉，重新拼' : '加一块“' + label + '”') + '</g>';
        x += w + 6;
      });
    });
    return s + '</g>';
  }
  function draw(c) {
    const p = c.props, m = model(p), cl = m.cl; let s = '';
    s += K.text(20, 26, (cl.cands ? '猜一个公式：' : '这个说法对吗？') + cl.title, { size: 15, weight: 700, anchor: 'start' });
    if (cl.cands) {
      cl.cands.forEach(([t], i) => { s += btn(20 + i * 92, 38, 86, t, { pick: i }, m.pick === i, true, '用这个公式试'); });
      s += '<g data-own-btn="1">' + btn(20 + cl.cands.length * 92, 38, 104, '✏ 我自己拼', { pick: OWN }, m.own, true, '用积木拼出你自己的公式') + '</g>';
    }
    if (m.own) s += ownBar(m);
    // 表：从头几个 n 和现在的 n
    const rows = []; for (let k = m.from; k <= Math.min(m.tested, m.from + 5); k++) rows.push(k);
    if (m.cex !== null && !rows.includes(m.cex)) rows.push(m.cex);
    if (!rows.includes(m.n)) rows.push(m.n);
    rows.sort((a, b) => a - b).slice(-8).forEach((k, i) => {
      const r = check(cl, m.pick, k, m.mine), y = 92 + i * 24, hot = k === m.n;
      s += '<g data-row="' + k + '">' + K.text(20, y, 'n = ' + k, { size: 12, weight: hot ? 700 : 400, anchor: 'start' }) + K.text(78, y, r.tx, { size: 12, weight: hot ? 700 : 400, anchor: 'start' }) +
        (r.ok === null ? '' : K.text(452, y, r.ok ? '✓' : '✗ 反例', { size: 13, weight: 700, anchor: 'start', fill: r.ok ? 'var(--good)' : 'var(--bad)' })) + '</g>';
    });
    s += picture(m);
    // 试一试
    const sx = (k) => SX + (k - 1) * (SX1 - SX) / (NMAX - 1);
    s += K.line(SX, SY, SX1, SY, { w: 3, stroke: '#c5ccda' }) + K.text(SX, SY - 12, 'n = ' + m.n + '（拖蓝色把手试别的 n）', { size: 12, anchor: 'start', fill: '#5a6478' });
    if (m.cex !== null) s += K.circle(sx(m.cex), SY, 5, { fill: 'var(--bad)', stroke: 'none' });
    s += btn(420, SY - 30, 96, '下一个 n', { n: Math.min(NMAX, m.n + 1) }, false, (m.formulaReady) && m.n < NMAX, 'n 加 1，再试一个');
    s += btn(522, SY - 30, 120, '一直试到 100', scan(p), false, m.formulaReady, '一路试下去，碰到第一个反例就停');
    // 结论和判断
    let msg = '';
    if (!m.formulaReady) msg = m.own ? '先拼完你的公式：' + (m.why || '点下面的积木') : '先点一个公式';
    else if (m.cex !== null) msg = '找到反例：n = ' + m.cex + '。一个反例就能推翻“总是”。';
    else if (m.tested >= NMAX) msg = '从 ' + m.from + ' 试到 100 都成立。这是很强的证据，但还不是证明。';
    else msg = '试到 n = ' + m.tested + ' 都成立。';
    s += '<g data-msg="1">' + K.text(20, 372, msg, { size: 13, weight: 700, anchor: 'start', fill: m.cex !== null ? 'var(--bad)' : 'var(--ink)' }) + '</g>';
    s += K.text(420, 392, '你的判断：', { size: 12, anchor: 'start' }) + btn(486, 376, 80, '一定成立', { verdict: 1 }, p.verdict === 1, true, '对所有的 n 都成立') + btn(572, 376, 70, '不一定', { verdict: 2 }, p.verdict === 2, true, '有的 n 不成立');
    return s;
  }
  function grips(c) {
    const m = model(c.props); if (!m.formulaReady) return [];
    const sx = (k) => SX + (k - 1) * (SX1 - SX) / (NMAX - 1);
    return [{ id: 'n', x: sx(m.n), y: SY, r: 10, shape: 'bar-v', cursor: 'ew-resize', tip: '拖我：换一个 n 试',
      drag: (c0, q) => ({ n: clamp(Math.round((q.x - SX) / ((SX1 - SX) / (NMAX - 1))) + 1, model(c0.props).cl.n0, NMAX) }),
      say: (c1) => { const m1 = model(c1.props); return 'n = ' + m1.n + '：' + (m1.cur.ok === false ? '不成立' : '成立'); } }];
  }
  const I = (lo, hi, d, label, o) => Object.assign({ type: 'int', label, default: d, min: lo, max: hi, write: true }, o || {});
  U.registerPack({
    id: 'conjbench', version: 1,
    types: {
      conjbench: {
        workspaceRole: 'none', handles: true, compactPorts: true, bench: true, essence: ['E10', 'E7'],
        label: '猜想与反例', prefix: '猜想', group: '关系', grades: [4, 9],
        alias: ['猜想', '反例', '规律', '证明', '总是', '一定', '找规律', '归纳'],
        props: {
          claim: { type: 'choice', label: '哪个说法', default: 0, choices: CLAIMS.map((x) => x.title), write: true },
          pick: I(-1, OWN, -1, '选了哪个公式（−1 是还没选，9 是自己拼的）'), mine: { type: 'text', label: '自己拼的公式（积木，用空格隔开）', default: '', hidden: true, write: true }, n: I(1, NMAX, 1, '现在试的 n'), upto: I(0, NMAX, 0, '一直试到了几（自动）', { hidden: true }), from: I(0, NMAX, 0, '从第几个开始试（0 是从头）', { hidden: true }),
          verdict: I(0, 2, 0, '你的判断：1 一定成立，2 不一定'),
        },
        outputs: {
          n: { dim: null, kind: 'num', label: '现在试的 n' }, tested: { dim: null, kind: 'num', label: '试到了几' }, ok: { dim: null, kind: 'num', label: '现在这个 n 成立：1 是，0 否' },
          cex: { dim: null, kind: 'num', label: '第一个反例的 n（找到了才有）' }, cexv: { dim: null, kind: 'num', label: '第一个反例那个数（找到了才有）' },
          v: { dim: null, kind: 'num', label: '真的是多少（按说法算出来的，有公式要猜的才有）' },
          good: { dim: null, kind: 'num', label: '公式试过的都对、至少试了 5 个：1 是，0 否' }, pick: { dim: null, kind: 'num', label: '选了哪个公式' }, own: { dim: null, kind: 'num', label: '用的是自己拼好的公式：1 是，0 否' }, verdict: { dim: null, kind: 'num', label: '你的判断' },
        },
        icon: () => K.text(32, 22, 'n = ?', { size: 12, weight: 700 }) + K.text(20, 38, '✓✓', { size: 11, weight: 700, fill: '#1f6a34' }) + K.text(42, 38, '✗', { size: 12, weight: 700, fill: '#a12a1f' }),
        size: (e) => [W, e && e.props && e.props.pick === OWN && CLAIMS[clamp(e.props.claim, 0, CLAIMS.length - 1)].cands ? H1 : H0],
        grips,
        compute: (c) => {
          const m = model(c.props), o = { n: num(m.n), tested: num(m.tested), good: num(m.good), pick: num(m.pick), own: num(m.own && m.formulaReady ? 1 : 0), verdict: num(c.props.verdict || 0) };
          if (m.cl.val && Number.isSafeInteger(m.cl.val(m.n))) o.v = num(m.cl.val(m.n));   // 2026-12-06（H4）：真的是多少（操场“找规律”用：爬楼梯的走法 1、2、3、5、8……）
          if (m.cur.ok !== null) o.ok = num(m.cur.ok ? 1 : 0);
          if (m.cex !== null) { o.cex = num(m.cex); o.cexv = num(check(m.cl, m.pick, m.cex).v); }
          return o;
        },
        badge: () => '',
        draw,
      },
    },
  });
  U.ConjBench = { model, scan, CLAIMS, isPrime };
})(typeof globalThis !== 'undefined' ? globalThis : window);
