/* 器材包 numlinebench：数轴操作台（docs/instrument-design.md 第 4 节）。一条数轴，三种用法，全部在图上直接拖：
 *   跳步：  拖起点；拖落点——每跳一步是一个“步长”，落点只能停在跳得到的地方。弧线和算式跟着变：3 + 4 × 2 = 11。
 *           步长可以是负的（往左跳，就是减法）；数轴可以从负数开始，所以 2 − 5 = −3 看得见。
 *   找位置：把每一格切成 d 份，拖一个点。它的位置同时写成分数、带分数和小数：5/4 = 1 又 1/4 = 1.25。
 *   区间：  拖两个端点，点端点下面的按钮切换“含 / 不含”。写成不等式 −2 < x ≤ 3，并数出里面有几个整数。
 *   两边各走（联动组，docs/essence-forms.md 第二节）：等式 a·x + b = c·x + d 画成两条跳的路。拖上面的“试的数 g”：
 *           上面一条从 0 跳 a 下、每下 g，再跳 b，落在 L；下面一条跳 c 下 g、再跳 d，落在 R。两个落点重合，g 就是解。
 *           拖一个落点往左 k 格 = 两边都减 k（“两边一起动”开着时另一个落点同时动，差不变）；按钮：两边 ÷ n、两边都少跳一下 x。
 *           2026-11-29：起点也有把手（L0、R0），往右拖 k 格 = 从起点那头少走 k，和拖落点是同一步；括号（qk）：左边跳 qk 组一样的路，按钮“打开括号”“两边 ÷ qk”。
 *           2026-12-05：左边几组后面还能再跳一截 qe（k(ax + b) + e）；右边也能是 qm 组（m(cx + d)）；再跳的数 qb 可以是负的（往回跳：x − 3、2x − 6），
 *           按钮“打开右边的括号”“两边都少跳 qe”“两边都多跳 6”（把往回跳的补回来）。起点的把手画在数轴上面一点，不盖住刻度“0”。
 *           g 是这台自己的（不进联动组的状态，改 g 不算做一步）；g 从 0 拖到 G，G 和数轴长度只由 a、b、c、d 定（见 eqRange），拖 g 时不变。
 * 尺寸按数轴的范围（from…to）固定，拖动时不变，所以把手一直跟着鼠标。
 * 这一版的边界（如实写）：数轴范围是整数，最长 1000（2026-11-27 起；以前 40）：超过 40 一小格按 1、2、5、10、20、50……取，图上写“一小格 = 50”，
 *   拖起点、端点按一步至少 4 像素取整；步长最大 100（到了 10 以上一次加减 10）；“两边各走”再跳的数最多 999，数轴长了刻度换单位，
 *   试的数 g 那一条短得拖不动时单独放大画（不再画到下面的竖虚线）。找位置的分母最多 12，数轴长了细分的刻度不画；没有放大镜（不能一层层放大看更细的刻度）。
 * 2026-11-28 加两种用法（docs/balance.md 第二节“不等：天平歪了”）：
 *   两边同乘（mode 5）：数轴上两个数（蓝的甲、橙的乙），写成“3 < 5”。点按钮两边同时 +3、−3、×2、×(−1)、×(−2)：两个点一起动，
 *           大小关系跟着写；乘负数时两个点绕 0 翻到另一边，左右换了位置，“<”变成“>”（方向反过来）。下面一行一行记着每一步。还没做时可以拖两个点换数。
 *   不等式组（mode 6）：上面两条射线是两个不等式（拖端点、点按钮换方向“>”“<”、换含不含），重叠的部分画在数轴上，就是解集（取交），
 *           写成“−2 < x ≤ 3”，数出里面有几个整数；没有重叠就是无解。 */
(function (G) {
  'use strict';
  const U = G.U, Q = U.Q, K = U.kit;
  const num = (n) => U.val('num', typeof n === 'number' ? Q(n) : n, { dim: null });
  const MODES = ['跳步', '找位置', '区间', '最少跳几下', '两边各走', '两边同乘（比大小）', '不等式组'];
  const W = 620, X0 = 36, X1 = W - 36, AY = 150, NMAX = 12, SMAX = 100;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  // 数轴最长 SPANMAX（2026-11-27 起，以前 40）：长了换单位，一小格是 1、2、5、10、20、50……（mt），图上写“一小格 = 50”
  const SPANMAX = 1000;
  function model(p) {
    const from = clamp(p.from, -SPANMAX, 0), to = clamp(p.to, from + 4, from + SPANMAX), u = (X1 - X0) / (to - from);
    const X = (v) => X0 + (v - from) * u, inv = (x) => from + (x - X0) / u;
    const mt = to - from <= 40 ? 1 : K.big.nice((to - from) / 40), grain = mt > 1 ? K.big.grain(u, K.big.GRAIN_PX) : 1;   // grain：拖起点、端点时取整的步长
    const m = { mode: p.mode, from, to, u, X, inv, mt, grain };
    if (p.mode === 1) {
      m.d = clamp(p.d, 1, 12); m.k = clamp(p.k, 0, (to - from) * m.d); m.value = Q.add(Q(from), Q(m.k, m.d));
    } else if (p.mode === 2) {
      m.lo = clamp(p.lo, from, to); m.hi = clamp(p.hi, m.lo, to); m.lc = p.lc ? 1 : 0; m.hc = p.hc ? 1 : 0;
      m.ints = m.lo === m.hi ? (m.lc && m.hc ? 1 : 0) : m.hi - m.lo - 1 + m.lc + m.hc;   // 两端之间的整数，加上算在里面的端点
      m.len = m.hi - m.lo;
    } else {
      m.a = clamp(p.a, from, to); m.s = p.s === 0 ? 1 : clamp(p.s, -SMAX, SMAX);
      const room = m.s > 0 ? Math.floor((to - m.a) / m.s) : Math.floor((m.a - from) / -m.s);
      m.n = clamp(p.n, 0, Math.min(NMAX, room)); m.value = m.a + m.n * m.s;
    }
    return m;
  }
  const sgn = (n) => (n < 0 ? '−' + (-n) : String(n));
  // 分数的三种写法
  function forms(q) {
    const s = Q.show(q), f = Q.num(q), neg = f < 0, a = Q.abs(q), whole = Math.floor(Q.num(a)), rest = Q.sub(a, Q(whole));
    const out = [s.replace('-', '−')];
    if (whole > 0 && Q.num(rest) !== 0) out.push((neg ? '−' : '') + whole + ' 又 ' + Q.show(rest));
    const dec = Number(f.toFixed(6)); if (Math.abs(dec * 1000 - Math.round(dec * 1000)) < 1e-9 && String(dec) !== out[0]) out.push(String(dec).replace('-', '−'));
    return out;
  }

  // 写数的间隔：40 格以内和以前一样；更长时取 mt 的 1、2、5、10 倍里最小的、两个数之间至少 30 像素的
  const labEvery = (m) => { const span = m.to - m.from; if (span <= 40) return span <= 20 ? 1 : span <= 30 ? 2 : 5; for (const k of [1, 2, 5, 10, 20]) if (k * m.mt * m.u >= 30) return k * m.mt; return 20 * m.mt; };
  function axis(m) {
    const every = labEvery(m);
    let s = K.line(X0 - 14, AY, X1 + 14, AY, { w: 2.5 }) + '<path d="M' + (X1 + 20) + ' ' + AY + ' l-9 -5 v10 z" fill="var(--ink)"/>';
    for (let v = Math.ceil(m.from / m.mt) * m.mt; v <= m.to; v += m.mt) {
      const big = v % every === 0 || v === 0;
      s += K.line(m.X(v), AY - (big ? 8 : 5), m.X(v), AY + (big ? 8 : 5), { w: v === 0 ? 2.5 : 1.4 });
      if (big) s += K.text(m.X(v), AY + 26, sgn(v), { size: 13, weight: v === 0 ? 700 : 400 });
    }
    if (m.mt > 1) s += K.big.unitNote(W - 12, 18, '数轴长了：一小格 = ' + m.mt);
    return s;
  }
  const pickBtn = (x, y, w, tx, k, v, tip, on) => '<g data-pick-k="' + k + '" data-pick-v="' + v + '" style="cursor:pointer"><title>' + K.esc(tip) + '</title>' + K.rect(x, y, w, 22, { fill: on ? 'var(--blue)' : '#fff', stroke: on ? 'var(--blue)' : '#8a94a8', r: 6 }) + K.text(x + w / 2, y + 16, tx, { size: 13, weight: 700, fill: on ? '#fff' : 'var(--ink)' }) + '</g>';


  // ---------- 最少跳几下（mode 3）：steps 是能跳的步长（可以有负的），jt 是目标；path 是跳过的步长编号 ----------
  function jumpModel(p) {
    const steps = String(p.steps || '3,5').split(',').map(Number).filter((x) => Number.isInteger(x) && x !== 0 && Math.abs(x) <= 10).slice(0, 4);
    const from = Math.max(-10, Math.min(0, +p.from || 0)), to = Math.max(from + 10, Math.min(40, +p.to || 30)), jt = Math.max(from, Math.min(to, +p.jt || 23));
    const path = String(p.path || '').split(',').filter((x) => x !== '').map(Number).filter((i) => i >= 0 && i < steps.length);
    let pos = 0; const pts = [0]; for (const i of path) { pos += steps[i]; pts.push(pos); }
    // 最少几次：在 [from, to] 里一层一层往外找（广度优先）
    const dist = new Map([[0, 0]]); let q = [0];
    while (q.length && !dist.has(jt)) { const nq = []; for (const v of q) for (const s of steps) { const w = v + s; if (w >= from && w <= to && !dist.has(w)) { dist.set(w, dist.get(v) + 1); nq.push(w); } } q = nq; }
    const best = dist.has(jt) ? dist.get(jt) : -1, there = pos === jt && path.length > 0;
    return { steps, from, to, jt, path, pts, pos, best, there, out: pos < from || pos > to };
  }
  function drawJump(c) {
    const p = c.props, m = jumpModel(p); let s = '';
    const X = (v) => X0 + (X1 - X0) * (v - m.from) / (m.to - m.from);
    s += K.text(20, 26, '每次只能跳 ' + m.steps.map((x) => (x > 0 ? '+' : '−') + Math.abs(x)).join(' 或 ') + '：从 0 跳到 ' + m.jt + '，最少跳几下？', { size: 15, weight: 700, anchor: 'start' });
    s += K.line(X0, AY, X1, AY, { w: 2 });
    for (let v = m.from; v <= m.to; v++) s += K.line(X(v), AY - 5, X(v), AY + 5, { w: 1 }) + (v % 5 === 0 ? K.text(X(v), AY + 22, String(v), { size: 10, fill: '#5a6478' }) : '');
    s += K.circle(X(m.jt), AY, 9, { fill: '#f5c26b', stroke: '#8a5a00', w: 1.6 }) + K.text(X(m.jt), AY - 16, '目标 ' + m.jt, { size: 11, weight: 700, fill: '#8a5a00' });
    for (let k = 1; k < m.pts.length; k++) { const a = X(m.pts[k - 1]), b = X(m.pts[k]), h = 20 + Math.min(40, Math.abs(b - a) / 3); s += '<path d="M' + a + ' ' + AY + ' Q' + (a + b) / 2 + ' ' + (AY - h) + ' ' + b + ' ' + AY + '" fill="none" stroke="var(--blue)" stroke-width="2"/>'; }
    s += K.circle(X(Math.max(m.from, Math.min(m.to, m.pos))), AY, 6, { fill: 'var(--blue)' });
    m.steps.forEach((st, i) => { const x = 40 + i * 110; s += '<g data-pick-set="' + encodeURIComponent(JSON.stringify({ path: m.path.concat([i]).join(',') })) + '" style="cursor:pointer"><title>跳 ' + (st > 0 ? '+' : '−') + Math.abs(st) + '</title>' + K.rect(x, 184, 100, 30, { fill: '#fff', stroke: 'var(--blue)', r: 7, w: 1.4 }) + K.text(x + 50, 204, '跳 ' + (st > 0 ? '+' : '−') + Math.abs(st), { size: 13, weight: 700 }) + '</g>'; });
    s += '<g data-pick-set="' + encodeURIComponent(JSON.stringify({ path: m.path.slice(0, -1).join(',') })) + '" style="cursor:pointer"><title>退一步</title>' + K.rect(480, 184, 70, 30, { fill: '#fff', stroke: 'var(--blue)', r: 7, w: 1.4 }) + K.text(515, 204, '退一步', { size: 12, weight: 700 }) + '</g>';
    s += '<g data-pick-set="' + encodeURIComponent(JSON.stringify({ path: '' })) + '" style="cursor:pointer"><title>重跳</title>' + K.rect(556, 184, 56, 30, { fill: '#fff', stroke: 'var(--blue)', r: 7, w: 1.4 }) + K.text(584, 204, '重跳', { size: 12, weight: 700 }) + '</g>';
    s += K.text(20, 234, '跳了 ' + m.path.length + ' 下，现在在 ' + m.pos + (m.out ? '（跳出数轴了）' : ''), { size: 13, anchor: 'start' });
    if (m.there) s += '<g data-read="1">' + K.text(20, 256, '到了！跳了 ' + m.path.length + ' 下' + (m.path.length === m.best ? '：最少就是 ' + m.best + ' 下' : '：最少只要 ' + m.best + ' 下'), { size: 15, weight: 700, anchor: 'start', fill: m.path.length === m.best ? 'var(--blue)' : 'var(--bad)' }) + '</g>';
    return s;
  }
  // ---------- 两边各走（mode 4）：a·x + b = c·x + d，g 是孩子拖的“试的数” ----------
  // g 的范围 0…G、数轴 0…to 只由 a、b、c、d 定（不用藏着的 x0，不随 g 变）：
  //   a ≠ c 时解是 (d − b) / (a − c)，不会超过 max(b, d) / |a − c|，所以 G 取这个上界，至少 10、最多 20（题目的解都在 20 以内）；a = c 时 G = 10。
  //   数轴要放得下 g = G 时两个落点：to = max(a, c) × G + max(b, d)，至少 10。刻度：to ≤ 60 每 1 一格，再长每 5 一格；数字每 1、2、5、10 写一个。
  //   2026-11-27：再跳的数最多 999（以前 60），数轴最长 EQ_TO；长了刻度换单位（见 eqTicks），g 那一条短了单独放大画（见 eqModel 的 gs）。
  const EQ_TO = 1200, BMAX = 999, GMIN = 160;
  // 刻度：数轴到 200 以内和以前一样；再长按 nice 取一小格，写数的间隔至少 40 像素
  function eqTicks(m) {
    if (m.to <= 200) return { tick: m.to <= 60 ? 1 : 5, lab: m.to <= 12 ? 1 : m.to <= 30 ? 2 : m.to <= 60 ? 5 : 10 };
    const tick = K.big.nice(m.to / 40); let lab = tick * 10; for (const k of [2, 5, 10]) if (tick * k * m.u >= 40) { lab = tick * k; break; }
    return { tick, lab };
  }
  // 括号（qk，2026-11-29，联动组 lineq 的 k）：左边是 k 组一样的“跳 a 下 x、再跳 b”，k(ax + b)。算范围、落点、差都按 A = k·a、B = k·b
  //   2026-12-05：e（左边几组后面再跳）、m（右边几组）；B 可以是负的（往回跳）
  //   2026-12-06（H3）：f（左边几组后面再跳几下 x，2(x + 3) + x）、h（右边几组后面再跳，3(x − 1) + 4）、k < 0（先跳外面的，再往回跳几组：15 − 2(x − 1)）、
  //     a、c < 0（往回跳几下 x：5 − x、15 − 3x）、d < 0（右边往回跳）
  const lq = (p) => ({ a: p.qa, b: p.qb, c: p.qc, d: p.qd, k: Math.max(-6, Math.min(6, Math.round(+p.qk || 1))) || 1, e: Math.max(0, Math.round(+p.qe || 0)), m: Math.max(1, Math.round(+p.qm || 1)), f: Math.max(0, Math.round(+p.qf || 0)), h: Math.max(0, Math.round(+p.qh || 0)) });
  const kk = (s) => s.k || 1, mm = (s) => s.m || 1;
  // 一边跳的路：[{ v0, v1, tx, grp }]（grp：第几组，1 起；0 是不在括号里）。先往前跳、再往回跳：一组里先跳正的（x 或数），再跳负的；
  //   n < 0 时先跳外面的 x、数，再往回跳 |n| 组，每组一下（写“−(x − 1)”）
  function route(n, a, b, f, e, g) {
    const out = [], side = U.Forms.LQ.side; let x = 0;
    const jump = (d, tx, grp) => { out.push({ v0: x, v1: x + d, tx, grp }); x += d; };
    const one = (grp) => {
      for (let i = 0; i < a; i++) jump(g, 'x', grp);
      if (b > 0) jump(b, '+' + b, grp);
      if (b < 0) jump(b, '−' + -b, grp);
      for (let i = 0; i < -a; i++) jump(-g, '−x', grp);
    };
    if (n > 0) for (let i = 0; i < n; i++) one(n > 1 ? i + 1 : 0);
    for (let i = 0; i < f; i++) jump(g, 'x', 0);
    if (e > 0) jump(e, '+' + e, 0);
    for (let i = 0; i < -n; i++) jump(-(a * g + b), '−(' + side(a, b) + ')', i + 1);
    return out;
  }
  const routeL = (s, g) => route(kk(s), s.a, s.b, s.f || 0, s.e || 0, g), routeR = (s, g) => route(mm(s), s.c, s.d, 0, s.h || 0, g);
  const low = (rt) => rt.reduce((lo, j) => Math.min(lo, j.v1), 0), high = (rt) => rt.reduce((hi, j) => Math.max(hi, j.v1), 0);
  // g 能取哪一段：两条路都不跳到 0 的左边（每一点都是 g 的一次式，所以是连着的一段）；一个都不行返回 null
  function gSpan(s, G) {
    let lo = null, hi = null;
    for (let g = 0; g <= G; g++) if (low(routeL(s, g)) >= 0 && low(routeR(s, g)) >= 0) { if (lo === null) lo = g; hi = g; }
    return lo === null ? null : [lo, hi];
  }
  function eqRange(s) {
    const A = kk(s) * s.a + (s.f || 0), B = kk(s) * s.b + (s.e || 0), C = mm(s) * s.c, D = mm(s) * s.d + (s.h || 0);
    const G = A === C ? 10 : Math.min(20, Math.max(10, Math.ceil((B < 0 || D < 0 ? Math.abs(B) + Math.abs(D) : Math.max(B, D)) / Math.abs(A - C))));
    const top = Math.max(high(routeL(s, 0)), high(routeL(s, G)), high(routeR(s, 0)), high(routeR(s, G)));   // 路上最远到哪（往回跳以前）
    return { G, to: Math.max(10, Math.max(A, C) * G + Math.max(B, D), top) };
  }
  const linked = (p) => p.link !== false && p.link !== 0;
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  const AY1 = 134, AY2 = 222, GY = 58;
  // r：定范围用的属性（拖落点时用按下那一刻的，数轴不跟着缩）
  function eqModel(p, r) {
    // 往回跳时 g 要让路不跳到 0 的左边（2026-12-05 是 g ≥ −b / a；2026-12-06 起按整条路算，往回跳几下 x 时 g 还有上限）
    const s = lq(p), R0 = eqRange(lq(r || p)), u = (X1 - X0) / R0.to, sp = gSpan(s, R0.G) || [0, R0.G], g = clamp(Math.round(+p.g || 0), sp[0], sp[1]);
    // 试的数 g 的那一条：和下面数轴同一个比例；再跳的数大了（数轴很长），g 那一条短得拖不动（不到 GMIN 像素），就单独放大画（gs 是 g 那一条的比例）
    const gs = R0.to <= 200 || R0.G * u >= GMIN ? u : GMIN / R0.G;   // 到 200 以内和以前一样
    return { s, G: R0.G, to: R0.to, u, X: (v) => X0 + v * u, inv: (x) => (x - X0) / u, gs, gX: (v) => X0 + v * gs, ginv: (x) => (x - X0) / gs, gBig: gs !== u, g, gLo: sp[0], gHi: sp[1],
      L: kk(s) * (s.a * g + s.b) + (s.f || 0) * g + (s.e || 0), R: mm(s) * (s.c * g + s.d) + (s.h || 0) };
  }
  // 说一句：重合、差多少；a = c 时 g 是几都一样（两边一模一样，或者永远差 |b − d|）
  function eqSay(p) {
    const m = eqModel(p), s = Object.assign({}, m.s, { a: kk(m.s) * m.s.a + (m.s.f || 0), b: kk(m.s) * m.s.b + (m.s.e || 0), c: mm(m.s) * m.s.c, d: mm(m.s) * m.s.d + (m.s.h || 0) });
    if (s.a === s.c && s.b === s.d) return { tx: '两边一模一样：g 是几，两个落点都重合', good: true, meet: true };
    if (s.a === s.c) return { tx: '两边每下跳得一样多，只差 ' + Math.abs(s.b - s.d) + '：g 是几都差这么多，落不到一起', good: false, meet: false };
    if (m.L === m.R) return { tx: '落在同一点：x = ' + m.g + ' 时两边一样', good: true, meet: true };
    return { tx: '两个落点差 ' + Math.abs(m.L - m.R) + '：换一个 g 试试', good: false, meet: false };
  }
  // 拖一个落点往左 k 格：这一边少跳 k；两边一起动时另一边也少跳 k（另一边不够就到它的 0 为止）
  // 拖起点（L0、R0，2026-11-29）往右 k 格：从起点那头少走 k，落点也往左 k，和拖落点是同一步（两边同时减 k）
  function eqDrag(p0, gid, q) {
    const m0 = eqModel(p0), left = gid === 'L0' || gid === 'R0', top = gid === 'L' || gid === 'L0', me = top ? 'qb' : 'qd', ot = top ? 'qd' : 'qb', at = top ? m0.L : m0.R, both = linked(p0);
    let k = clamp(Math.round((left ? q.x - m0.X(0) : m0.X(at) - q.x) / m0.u), 0, p0[me]);
    if (both) k = Math.min(k, p0[ot]);
    const patch = { [me]: p0[me] - k }; if (both) patch[ot] = p0[ot] - k;
    return { patch, k, both, left, top };
  }
  const EQ_GRIPS = ['L', 'R', 'L0', 'R0'], START_UP = 8;
  // 两边 ÷ n（括号的样子，2026-12-05）：有括号的一边少几组（左边后面那一截也分），没括号的一边每一项都分；分不成整的返回 null
  function nlDiv(s, n) {
    const o = {}, k = kk(s), m = mm(s), e = s.e || 0, f = s.f || 0, h = s.h || 0;
    if (k > 1) { if (k % n || e % n || f % n) return null; if (k / n > 1) Object.assign(o, { qk: k / n, qe: e / n }, f ? { qf: f / n } : {}); else Object.assign(o, { qk: 1, qe: 0, qb: s.b + e / n }, f ? { qf: 0, qa: s.a + f / n } : {}); }
    else { if (s.a % n || s.b % n) return null; Object.assign(o, { qa: s.a / n, qb: s.b / n }); }
    if (m > 1) { if (m % n || h % n) return null; if (m / n > 1) Object.assign(o, { qm: m / n }, h ? { qh: h / n } : {}); else Object.assign(o, { qm: 1 }, h ? { qh: 0, qd: s.d + h / n } : {}); }
    else { if (s.c % n || s.d % n) return null; Object.assign(o, { qc: s.c / n, qd: s.d / n }); }
    return o;
  }
  const eqBtn = (x, y, w, label, patch, on, tip) => '<g' + (on ? ' data-pick-set="' + encodeURIComponent(JSON.stringify(patch)) + '" style="cursor:pointer"' : ' opacity="0.4"') + '><title>' + K.esc(tip) + '</title>' +
    K.rect(x, y, w, 26, { fill: '#fff', stroke: on ? 'var(--blue)' : '#8a94a8', r: 8, w: 1.6 }) + K.text(x + w / 2, y + 17, label, { size: 12, weight: 700 }) + '</g>';
  function drawEq(c) {
    const p = c.props, m = eqModel(p, c.drag ? c.drag.p0 : p), s = m.s, both = linked(p), say = eqSay(p);
    const dg = c.drag && EQ_GRIPS.includes(c.drag.grip) ? eqDrag(c.drag.p0, c.drag.grip, c.drag) : null, kq = kk(s);
    const { tick, lab } = eqTicks(m);
    const side = U.Forms.LQ.side, mq = mm(s), more = (f, e) => (f ? ' 再跳 ' + f + ' 下 x' : '') + (e ? ' 再跳 ' + e : '');
    const grp = (n, a, b, e, f) => (n > 1 ? n + ' 组（' + side(a, b) + '）' + more(f, e) : n < 0 ? (more(f, e).trim() || '不跳') + '，往回跳 ' + -n + ' 组（' + side(a, b) + '）' : side(a, b));
    let h = K.text(20, 24, '两边各走：' + grp(kq, s.a, s.b, s.e, s.f) + ' 和 ' + grp(mq, s.c, s.d, s.h, 0) + '，每一下 x 跳 g 那么远', { size: 14, weight: 700, anchor: 'start' });
    // 试的数 g：和下面两条数轴用同一个比例
    h += K.line(m.gX(0), GY, m.gX(m.G), GY, { w: 4, stroke: '#c9d2df' }) + K.text(m.gX(m.G) + 8, GY + 4, '试的数 g：0 到 ' + m.G + (m.gBig ? '（这一条放大画）' : ''), { size: 11, anchor: 'start', fill: '#4a5568' });
    h += K.text(m.gX(m.g), GY - 14, 'g = ' + m.g, { size: 12, weight: 700, fill: 'var(--blue)' }) + (m.gBig ? '' : K.line(m.X(m.g), GY + 10, m.X(m.g), AY2, { w: 1, dash: '2 4', stroke: '#8a94a8' }));
    const axis = (y, name) => {
      let a = K.text(14, y + 5, name, { size: 13, weight: 700 }) + K.line(X0 - 6, y, X1 + 14, y, { w: 2 }) + '<path d="M' + (X1 + 20) + ' ' + y + ' l-9 -5 v10 z" fill="var(--ink)"/>';
      for (let v = 0; v <= m.to; v += tick) { const big = v % lab === 0; a += K.line(m.X(v), y - (big ? 6 : 4), m.X(v), y + (big ? 6 : 4), { w: v === 0 ? 2.2 : 1.1 }); if (big) a += K.text(m.X(v), y + 19, String(v), { size: 11, fill: '#4a5568' }); }
      return a;
    };
    // off：从起点剪着（拖 L0、R0）时这一条的路往右挪 off 画，落点不动，起点空出来的那一截画成虚线；括号：k 组一样的路，每组下面画一个紫色的括号
    //   往回跳（−3、−x、−(x − 1)）画成红虚线弧（2026-12-05）。2026-12-06：往回跳的弧比这一条所有往前跳的弧都高一截（错开高度），
    //   往回跳的路叠在往前跳的弧上时线和字不挤在一起；第二条的弧矮一点，不碰上一条的刻度和括号
    const path = (y, rt, col, off) => {
      let a = '';
      const fh = (r) => Math.min(30, 8 + r * 0.5), sh = (v) => v + (off || 0);
      const fwdMax = rt.reduce((mx, j) => (j.v1 > j.v0 ? Math.max(mx, fh(Math.abs(m.X(j.v1) - m.X(j.v0)) / 2)) : mx), 0), cap = y === AY1 ? 48 : 40;
      const arc = (v0, v1, tx) => {
        const back = v1 < v0, x1 = m.X(sh(v0)), x2 = m.X(sh(v1)), r = Math.abs(x2 - x1) / 2;
        const hg = back ? Math.min(cap, Math.max(fwdMax + 12, 14) + Math.min(6, r * 0.1)) : fh(r);
        a += (back ? '<g data-back="1">' : '') + '<path d="M' + x1 + ' ' + (y - 4) + ' Q' + (x1 + x2) / 2 + ' ' + (y - 4 - hg * 2) + ' ' + x2 + ' ' + (y - 4) + '" fill="none" stroke="' + (back ? 'var(--bad)' : col) + '" stroke-width="2"' + (back ? ' stroke-dasharray="4 3"' : '') + '/>';
        if (r >= 7) a += K.text((x1 + x2) / 2, y - 8 - hg, tx, { size: 11, weight: 700, fill: back ? 'var(--bad)' : col });
        if (back) a += '</g>';
      };
      if (off) a += '<g data-cut="1">' + K.line(m.X(0), y - 3, m.X(off), y - 3, { w: 3, dash: '4 3', stroke: 'var(--blue)' }) + K.text((m.X(0) + m.X(off)) / 2, y - 10, '少走 ' + off, { size: 11, weight: 700, fill: 'var(--blue)' }) + '</g>';
      const span = {};
      for (const j of rt) {
        if (j.v1 !== j.v0) arc(j.v0, j.v1, j.tx);
        if (j.grp) { const q = span[j.grp] || (span[j.grp] = { lo: j.v0, hi: j.v0, neg: j.tx[0] === '−' && j.tx[1] === '(' }); q.lo = Math.min(q.lo, j.v0, j.v1); q.hi = Math.max(q.hi, j.v0, j.v1); }
      }
      // 每组下面一个括号（往回跳的组是红的）
      for (const g of Object.keys(span)) { const q = span[g], xa = m.X(sh(q.lo)), xb = m.X(sh(q.hi)); if (xb - xa >= 6) a += '<g data-bracket="' + g + '"><path d="M' + (xa + 2) + ' ' + (y + 24) + ' v5 H' + (xb - 2) + ' v-5" fill="none" stroke="' + (q.neg ? 'var(--bad)' : '#7a4fb5') + '" stroke-width="1.8"/></g>'; }
      return a;
    };
    const offL = dg && dg.left && dg.k && (dg.top || dg.both) ? dg.k : 0, offR = dg && dg.left && dg.k && (!dg.top || dg.both) ? dg.k : 0;
    h += axis(AY1, '左') + path(AY1, routeL(s, m.g), 'var(--blue)', offL) + axis(AY2, '右') + path(AY2, routeR(s, m.g), '#b86a00', offR);
    if (m.to > 200) h += K.big.unitNote(W - 12, 42, '数轴长了：一小格 = ' + tick);
    // 两个落点；不重合时两点之间标差
    const xl = m.X(m.L + offL), xr = m.X(m.R + offR);
    if (m.L !== m.R) { const by = AY2 + 34; h += K.line(xl, AY1, xl, by, { w: 1, dash: '3 3', stroke: 'var(--bad)' }) + K.line(xr, AY2, xr, by, { w: 1, dash: '3 3', stroke: 'var(--bad)' }) + '<g data-gap="1">' + K.line(xl, by, xr, by, { w: 2, stroke: 'var(--bad)' }) + K.text((xl + xr) / 2, by + 15, '差 ' + Math.abs(m.L - m.R), { size: 12, weight: 700, fill: 'var(--bad)' }) + '</g>'; }
    else h += K.line(xl, AY1, xl, AY2, { w: 2.5, stroke: 'var(--good)' });
    h += K.circle(xl, AY1, 7, { fill: 'var(--blue)', stroke: '#fff', w: 2 }) + K.circle(xr, AY2, 7, { fill: '#b86a00', stroke: '#fff', w: 2 });
    // 联动组里别的台刚做了一步（c.flash，见 js/ui/stage-forms.js）：两个落点从原来的位置移过去，画一段弧和原来的落点
    if (c.flash && !dg) {
      const o = c.flash.s0, cx = (v) => clamp(m.X(v), X0 - 6, X1 + 14);
      let f = '';
      for (const [y, v0, v1] of [[AY1, (o.k || 1) * (o.a * m.g + o.b) + (o.f || 0) * m.g + (o.e || 0), m.L], [AY2, (o.m || 1) * (o.c * m.g + o.d) + (o.h || 0), m.R]]) {
        if (v0 === v1) continue;
        const x0 = cx(v0), x1 = cx(v1), hg = Math.min(26, 8 + Math.abs(x1 - x0) / 4);
        f += K.circle(x0, y, 7, { stroke: 'var(--blue)', w: 2 }) + '<path d="M' + x0 + ' ' + (y + 6) + ' Q' + (x0 + x1) / 2 + ' ' + (y + 6 + hg) + ' ' + x1 + ' ' + (y + 6) + '" fill="none" stroke="var(--blue)" stroke-width="2.5" stroke-dasharray="5 3"/>';
      }
      h += K.flash(c.flash, f);
    }
    // 说一句
    let tx = say.tx, fill = say.good ? 'var(--good)' : 'var(--ink)';
    if (dg && dg.k) { tx = dg.both ? (dg.left ? '两边都从起点少走 ' + dg.k + '：和从落点那头少跳一样，差不变' : '两边都少跳 ' + dg.k + '：两个落点一起往左 ' + dg.k + '，差不变') : '只这一边少跳 ' + dg.k + '：另一个落点不动'; fill = dg.both ? 'var(--blue)' : 'var(--bad)'; }
    h += '<g data-read="1">' + K.text(20, 284, tx, { size: 13, weight: 700, anchor: 'start', fill }) + '</g>';
    // 两边一起动：开 / 关；两边 ÷ n；两边都少跳一下 x
    const by = 298, n = s.a + s.c > 0 ? [s.a, s.b, s.c, s.d].reduce((g, v) => gcd(g, v), 0) : 0;
    if (kq !== 1 || mq > 1) {   // 括号还没打开：打开括号（几组排在一起，落点不变）；两边 ÷ n（左边、右边各留一组）；两边都少跳括号外面那一截
      let bx = 20, ry = by;
      const add = (w, label, patch, on, tip) => { if (bx + w > W - 14) { bx = 20; ry += 32; } h += eqBtn(bx, ry, w, label, on ? patch : {}, on, tip); bx += w + 10; };
      const eL = s.e || 0, fL = s.f || 0, hR = s.h || 0, nb = s.b * kq + eL, na = s.a * kq + fL;
      if (kq !== 1) add(200, kq > 1 ? '打开括号：' + kq + ' 组排在一起' : '打开括号：拆开往回跳的组', Object.assign({ qk: 1, qa: na, qb: nb, qe: 0 }, fL ? { qf: 0 } : {}), Math.abs(na) <= 10 && Math.abs(nb) <= BMAX,
        '去括号：' + (kq < 0 ? '往回跳的 ' + -kq + ' 组拆开，' : '') + '先跳完所有的 x，再一起跳 ' + nb + (eL || fL ? '（和后面的' + [fL ? ' ' + fL + ' 下 x' : '', eL ? ' ' + eL : ''].join('、') + ' 合起来）' : '') + '，落点不变');
      if (mq > 1) add(150, '打开右边的括号', Object.assign({ qm: 1, qc: s.c * mq, qd: s.d * mq + hR }, hR ? { qh: 0 } : {}), Math.abs(s.c * mq) <= 10 && Math.abs(s.d * mq + hR) <= BMAX, '去括号：右边先跳完所有的 x，再一起跳 ' + (s.d * mq + hR) + (hR ? '（和后面的 ' + hR + ' 合起来）' : '') + '，落点不变');
      const n = [kq > 1 ? kq : 0, mq > 1 ? mq : 0].filter(Boolean).reduce((g, v) => gcd(g, v), 0), dv = n > 1 && kq > 0 ? nlDiv(s, n) : null;
      if (kq > 0) add(110, '两边 ÷ ' + (n > 1 ? n : 'n'), dv, !!dv, dv ? '两边同时除以 ' + n + '：' + (kq > 1 && mq > 1 ? '两边各少几组' : kq > 1 ? '左边留一组' : '右边留一组') : n > 1 ? (kq > 1 && (eL % n || fL % n) ? '左边后面那一截分不成 ' + n + ' 份整的' : '右边分不成 ' + n + ' 份整的') : '两边括号外面乘的数没有公因数');
      // 两边都少跳外面那一截：左边括号外面的数（右边是它的数，或者右边几组后面那一截）；或者右边几组后面那一截（左边是它的数）
      const lc = kq !== 1 ? 'qe' : 'qb', rc = mq > 1 ? 'qh' : 'qd', lv = kq !== 1 ? eL : s.b, rv = mq > 1 ? hR : s.d;
      if (kq !== 1 && eL > 0) add(140, '两边都少跳 ' + eL, { [lc]: 0, [rc]: rv - eL }, rv >= eL, rv >= eL ? '两边同时减 ' + eL + '：左边后面那一截不跳了，右边也少跳 ' + eL : '右边不够少跳 ' + eL);
      else if (mq > 1 && hR > 0) add(140, '两边都少跳 ' + hR, { [rc]: 0, [lc]: lv - hR }, lv >= hR, lv >= hR ? '两边同时减 ' + hR + '：右边后面那一截不跳了，左边也少跳 ' + hR : '左边不够少跳 ' + hR);
      const say2 = kq < 0 ? '左边先往前跳，再往回跳 ' + -kq + ' 组（括号前面是减号）：先打开括号。' : (kq > 1 && mq > 1 ? '两边都是几组一样的路（括号）' : (kq > 1 ? '左边' : '右边') + '是 ' + Math.max(kq, mq) + ' 组一样的路（括号）') + '：先打开括号，或者两边 ÷。';
      h += K.text(20, ry > by ? 372 : 346, say2 + '拖 g 试一个数。', { size: 12, anchor: 'start' });
      return h;
    }
    h += '<g data-pick-set="' + encodeURIComponent(JSON.stringify({ link: !both })) + '" style="cursor:pointer"><title>' + (both ? '现在两边一起动：拖一个落点，另一个同时走一样远。点一下关掉。' : '现在只动一边：两个落点会分开。点一下打开。') + '</title>' +
      K.rect(20, by, 150, 26, { fill: both ? 'var(--blue)' : '#fff', stroke: 'var(--blue)', r: 13, w: 1.6 }) + K.text(95, by + 17, both ? '两边一起动：开' : '两边一起动：关', { size: 12, weight: 700, fill: both ? '#fff' : 'var(--ink)' }) + '</g>';
    h += eqBtn(182, by, 116, n > 1 ? '两边 ÷ ' + n : '两边 ÷ n', n > 1 ? { qa: s.a / n, qb: s.b / n, qc: s.c / n, qd: s.d / n } : {}, n > 1, n > 1 ? '两边同时除以 ' + n + '：落点和每一下都变成 1/' + n : '四个数没有公因数');
    h += eqBtn(306, by, 170, '两边都少跳一下 x', { qa: s.a - 1, qc: s.c - 1 }, s.a >= 1 && s.c >= 1, '两边同时减 x：各少跳一下');
    // 往回跳的补回来（2026-12-06：右边减几、往回跳几下 x 也有）：先补 x，再补数
    if (s.a < 0 || s.c < 0) { const L = s.a < 0, v = -(L ? s.a : s.c); h += eqBtn(486, by, 120, '两边都多跳 ' + v + ' 下 x', L ? { qa: 0, qc: s.c + v } : { qc: 0, qa: s.a + v }, (L ? s.c : s.a) + v <= 10, '两边同时加 ' + (v === 1 ? '' : v) + 'x：' + (L ? '左边' : '右边') + '往回跳的 x 补回来，另一边也多跳 ' + v + ' 下 x'); }
    else if (s.b < 0) h += eqBtn(486, by, 120, '两边都多跳 ' + -s.b, { qb: 0, qd: s.d - s.b }, s.d - s.b <= BMAX, '两边同时加 ' + -s.b + '：左边往回跳的那一截补回来，右边也多跳 ' + -s.b);
    else if (s.d < 0) h += eqBtn(486, by, 120, '两边都多跳 ' + -s.d, { qd: 0, qb: s.b - s.d }, s.b - s.d <= BMAX, '两边同时加 ' + -s.d + '：右边往回跳的那一截补回来，左边也多跳 ' + -s.d);
    h += K.text(20, 346, '拖 g 试一个数；拖落点往左或起点往右：' + (both ? '两边一起少走（差不变）。' : '只这一边少走。'), { size: 12, anchor: 'start' });
    return h;
  }
  function gripsEq(c) {
    const p = c.props, m = eqModel(p), out = [];
    out.push({ id: 'g', x: m.gX(m.g), y: GY, r: 9, text: 'g', cursor: 'ew-resize', tip: '左右拖：试一个数 g',
      drag: (c0, q) => { const m0 = eqModel(c0.props); return { g: clamp(Math.round(m0.ginv(q.x)), 0, m0.G) }; }, say: (c1) => { const m1 = eqModel(c1.props); return 'g = ' + m1.g + '：左边落在 ' + m1.L + '，右边落在 ' + m1.R; } });
    const say = (c1) => { const m1 = eqModel(c1.props); return '左边落在 ' + m1.L + '，右边落在 ' + m1.R; }, tip = linked(p) ? '往左拖：两边一起少跳' : '往左拖：只这一边少跳';
    if (m.s.k !== 1 || m.s.m > 1) return out;   // 括号还没打开：落点不能拖（用按钮打开括号或两边 ÷ k）
    const dg = c.drag && (c.drag.grip === 'L0' || c.drag.grip === 'R0') ? eqDrag(c.drag.p0, c.drag.grip, c.drag) : null, tip0 = linked(p) ? '往右拖：两边都从起点少走' : '往右拖：只这一边从起点少走';
    // 起点的把手（竖条，在起点 0 上）：往右拖是从起点那头少走；拖着的时候跟着鼠标。先画，落点离起点很近时落点的把手在上面
    //   2026-12-05：竖条画在数轴上面一点（中心在数轴上方 START_UP 像素），下端不碰刻度下面的“0”（以前竖条盖住“0”的上半截）；竖条还是 28 像素高
    const start = (id, y, e) => { const on = dg && c.drag.grip === id; if (e > 0 || on) out.push({ id, x: m.X(on ? dg.k : 0), y: y - START_UP, r: 9, shape: 'bar-v', cursor: 'ew-resize', tip: tip0, drag: (c0, q) => eqDrag(c0.props, id, q).patch, say }); };
    start('L0', AY1, p.qb); start('R0', AY2, p.qd);
    // 从起点剪着的时候落点画在原来的地方（见 drawEq 的 off），不画落点的把手
    if (!dg && p.qb > 0) out.push({ id: 'L', x: m.X(m.L), y: AY1, r: 10, ghost: true, cursor: 'ew-resize', tip, drag: (c0, q) => eqDrag(c0.props, 'L', q).patch, say });
    if (!dg && p.qd > 0) out.push({ id: 'R', x: m.X(m.R), y: AY2, r: 10, ghost: true, cursor: 'ew-resize', tip, drag: (c0, q) => eqDrag(c0.props, 'R', q).patch, say });
    return out;
  }

  // ---------- 两边同乘（mode 5）：甲 ia、乙 ib 两个数，ops 是做过的步子（p3 加 3、m3 减 3、t2 乘 2、n1 乘 −1、n2 乘 −2） ----------
  const OPS5 = { p3: ['两边 + 3', (v) => v + 3], m3: ['两边 − 3', (v) => v - 3], t2: ['两边 × 2', (v) => v * 2], n1: ['两边 × (−1)', (v) => -v], n2: ['两边 × (−2)', (v) => -2 * v] };
  const relOf = (a, b) => (a < b ? -1 : a > b ? 1 : 0), RELTX = { '-1': ' < ', 0: ' = ', 1: ' > ' };
  function cmpModel(p) {
    const m = model(Object.assign({}, p, { mode: 0 }));
    const ops = String(p.ops || '').split(',').filter((k) => OPS5[k]);
    const rows = [{ a: clamp(Math.round(+p.ia || 0), m.from, m.to), b: clamp(Math.round(+p.ib || 0), m.from, m.to), op: '' }];
    for (const k of ops) { const r = rows[rows.length - 1]; rows.push({ a: OPS5[k][1](r.a), b: OPS5[k][1](r.b), op: k }); }
    const last = rows[rows.length - 1], r0 = relOf(rows[0].a, rows[0].b), r1 = relOf(last.a, last.b);
    return { m, ops, rows, last, r0, r1, flip: r0 !== 0 && r1 === -r0, negs: ops.filter((k) => k[0] === 'n').length };
  }
  function drawCmp(c) {
    const p = c.props, M = cmpModel(p), m = M.m, L = M.last, P = M.rows.length > 1 ? M.rows[M.rows.length - 2] : null;
    let s = axis(m);
    s += K.text(20, 22, '两边同时做一样的事：谁大谁小，变不变？', { size: 13, weight: 700, anchor: 'start' });
    s += K.text(W / 2, 56, sgn(L.a) + RELTX[M.r1] + sgn(L.b), { size: 26, weight: 700, fill: M.flip ? 'var(--bad)' : 'var(--ink)' });
    s += K.text(W / 2 - 60, 56, '甲', { size: 11, fill: 'var(--blue)', weight: 700, anchor: 'end' }) + K.text(W / 2 + 60, 56, '乙', { size: 11, fill: '#b86a00', weight: 700, anchor: 'start' });
    // 上一步的位置（空心）和挪过来的弧线
    if (P) for (const [v0, v1, col, y] of [[P.a, L.a, 'var(--blue)', AY - 8], [P.b, L.b, '#b86a00', AY + 8]]) {
      if (v0 === v1) continue;
      const x0 = m.X(v0), x1 = m.X(v1), hg = Math.min(40, 10 + Math.abs(x1 - x0) / 4), dn = y > AY ? 1 : -1;
      s += K.circle(x0, AY, 6, { stroke: col, w: 1.6 }) + '<path d="M' + x0 + ' ' + y + ' Q' + (x0 + x1) / 2 + ' ' + (y + dn * hg) + ' ' + x1 + ' ' + y + '" fill="none" stroke="' + col + '" stroke-width="1.8" stroke-dasharray="5 3"/>';
    }
    if (M.negs && M.ops[M.ops.length - 1][0] === 'n') s += K.line(m.X(0), AY - 46, m.X(0), AY + 46, { w: 1.2, dash: '3 3', stroke: '#7a4fb3' }) + K.text(m.X(0) + 4, AY - 50, '绕 0 翻过去', { size: 10, anchor: 'start', fill: '#7a4fb3', weight: 700 });
    s += K.circle(m.X(L.a), AY, 8, { fill: 'var(--blue)', stroke: '#fff', w: 2 }) + K.text(m.X(L.a), AY - 14, '甲', { size: 11, weight: 700, fill: 'var(--blue)' });
    s += K.circle(m.X(L.b), AY, 8, { fill: '#b86a00', stroke: '#fff', w: 2 }) + K.text(m.X(L.b), AY + 44, '乙', { size: 11, weight: 700, fill: '#b86a00' });
    // 按钮：算出来跑出数轴的不能点
    const keys = Object.keys(OPS5);
    keys.forEach((k, i) => { const a = OPS5[k][1](L.a), b = OPS5[k][1](L.b), okk = a >= m.from && a <= m.to && b >= m.from && b <= m.to; s += eqBtn(20 + i * 86, 200, 80, OPS5[k][0], okk ? { ops: M.ops.concat([k]).join(',') } : {}, okk, okk ? OPS5[k][0] + '：甲、乙都' + OPS5[k][0].slice(2) : '跑出数轴了'); });
    s += eqBtn(456, 200, 70, '退一步', { ops: M.ops.slice(0, -1).join(',') }, M.ops.length > 0, '退回上一步') + eqBtn(532, 200, 70, '重来', { ops: '' }, M.ops.length > 0, '回到开始的两个数');
    // 每一步
    const shown = M.rows.slice(-5), off = M.rows.length - shown.length;
    shown.forEach((r, i) => {
      const k = off + i, rel = relOf(r.a, r.b), flipped = M.r0 !== 0 && rel === -M.r0, y = 250 + i * 19;
      s += K.text(30, y, r.op ? OPS5[r.op][0] + '：' : '开始：', { size: 12, anchor: 'start', fill: '#4a5568' }) + K.text(130, y, sgn(r.a) + RELTX[rel] + sgn(r.b), { size: 14, weight: k === M.rows.length - 1 ? 700 : 400, anchor: 'start', fill: flipped ? 'var(--bad)' : 'var(--ink)' });
      if (r.op) { const prev = M.rows[k - 1], pr = relOf(prev.a, prev.b); s += K.text(250, y, pr !== 0 && rel === -pr ? '方向反过来了' : '方向不变', { size: 12, anchor: 'start', weight: 700, fill: pr !== 0 && rel === -pr ? 'var(--bad)' : 'var(--good)' }); }
    });
    if (M.ops.length) s += '<g data-read="1">' + K.text(W - 20, 262, M.flip ? '和开始比：方向反过来了' : '和开始比：方向没变', { size: 13, weight: 700, anchor: 'end', fill: M.flip ? 'var(--bad)' : 'var(--good)' }) + '</g>';
    else s += K.text(W - 20, 262, '还没做：可以拖甲、乙换数', { size: 12, anchor: 'end', fill: '#4a5568' });
    return s;
  }
  // ---------- 不等式组（mode 6）：两条射线 x > e 或 x < e（d 1 往右、0 往左；c 含不含端点），重叠的部分是解集 ----------
  const RY = [84, 116];
  function sysModel(p) {
    const m = model(Object.assign({}, p, { mode: 0 }));
    const R = [1, 2].map((i) => ({ e: clamp(Math.round(+p['e' + i] || 0), m.from, m.to), d: +p['d' + i] ? 1 : 0, c: +p['c' + i] ? 1 : 0 }));
    // 下界：往右的射线里端点最大的（一样大时不含的更严）；上界：往左的里最小的
    let lo = null, hi = null;
    for (const r of R) {
      if (r.d) { if (!lo || r.e > lo.e || (r.e === lo.e && !r.c)) lo = { e: r.e, c: r.c }; }
      else if (!hi || r.e < hi.e || (r.e === hi.e && !r.c)) hi = { e: r.e, c: r.c };
    }
    const empty = !!(lo && hi && (lo.e > hi.e || (lo.e === hi.e && !(lo.c && hi.c))));
    const ints = lo && hi && !empty ? (lo.e === hi.e ? 1 : hi.e - lo.e - 1 + lo.c + hi.c) : null;
    const ineq = (r) => 'x ' + (r.d ? (r.c ? '≥' : '>') : (r.c ? '≤' : '<')) + ' ' + sgn(r.e);
    let tx;
    if (empty) tx = '无解（两条线没有重叠的地方）';
    else if (lo && hi) tx = lo.e === hi.e ? 'x = ' + sgn(lo.e) : sgn(lo.e) + (lo.c ? ' ≤ ' : ' < ') + 'x' + (hi.c ? ' ≤ ' : ' < ') + sgn(hi.e);
    else if (lo) tx = 'x ' + (lo.c ? '≥' : '>') + ' ' + sgn(lo.e);
    else tx = 'x ' + (hi.c ? '≤' : '<') + ' ' + sgn(hi.e);
    return { m, R, lo, hi, empty, ints, tx, ineq };
  }
  function drawSys(c) {
    const p = c.props, S = sysModel(p), m = S.m, cols = ['var(--blue)', '#b86a00'];
    let s = axis(m);
    s += K.text(20, 22, '两个不等式都要成立：两条线重叠的地方', { size: 13, weight: 700, anchor: 'start' });
    S.R.forEach((r, i) => {
      const y = RY[i], x = m.X(r.e), end = r.d ? X1 + 10 : X0 - 10;
      s += K.line(x, y, end, y, { w: 4, stroke: cols[i] }) + '<path d="M' + end + ' ' + y + ' l' + (r.d ? -9 : 9) + ' -5 v10 z" fill="' + cols[i] + '"/>';
      s += K.line(x, y, x, AY, { w: 1, dash: '2 3', stroke: cols[i] });
      s += K.text(clamp(x + (r.d ? 12 : -12), 40, W - 40), y - 8, S.ineq(r), { size: 13, weight: 700, anchor: r.d ? 'start' : 'end', fill: cols[i] });
      s += K.circle(x, y, 6, { fill: r.c ? cols[i] : '#fff', stroke: cols[i], w: 2.5 });
    });
    // 重叠的部分：画在数轴上（绿）
    if (!S.empty) {
      const a = S.lo ? m.X(S.lo.e) : X0 - 10, b = S.hi ? m.X(S.hi.e) : X1 + 10;
      s += '<g data-overlap="1">' + K.line(a, AY, b, AY, { w: 8, stroke: 'var(--good)' }) + '</g>';
      if (S.lo) s += K.circle(m.X(S.lo.e), AY, 6, { fill: S.lo.c ? 'var(--good)' : '#fff', stroke: 'var(--good)', w: 2.5 });
      if (S.hi) s += K.circle(m.X(S.hi.e), AY, 6, { fill: S.hi.c ? 'var(--good)' : '#fff', stroke: 'var(--good)', w: 2.5 });
    }
    // 每个不等式的按钮：换方向、含不含
    S.R.forEach((r, i) => {
      const x = 20 + i * 300, y = 196;
      s += K.text(x, y + 17, '第 ' + (i + 1) + ' 个：', { size: 12, weight: 700, anchor: 'start', fill: cols[i] });
      s += eqBtn(x + 62, y, 104, r.d ? '往右（>）' : '往左（<）', { ['d' + (i + 1)]: r.d ? 0 : 1 }, true, '点一下：换方向');
      s += eqBtn(x + 174, y, 92, r.c ? '含端点' : '不含端点', { ['c' + (i + 1)]: r.c ? 0 : 1 }, true, '点一下：端点算不算在里面');
    });
    const say = '解集：' + S.tx + (S.ints !== null ? '，里面有 ' + S.ints + ' 个整数' : '');
    s += '<g data-read="1">' + K.text(20, 252, say, { size: 15, weight: 700, anchor: 'start', fill: S.empty ? 'var(--bad)' : 'var(--good)' }) + '</g>';
    return s;
  }

  function draw(c) {
    if (+c.props.mode === 6) return drawSys(c);
    if (+c.props.mode === 5) return drawCmp(c);
    if (+c.props.mode === 4) return drawEq(c);
    if (+c.props.mode === 3) return drawJump(c);
    const p = c.props, m = model(p); let s = axis(m);
    if (m.mode === 0) {
      for (let i = 0; i < m.n; i++) {
        const x1 = m.X(m.a + i * m.s), x2 = m.X(m.a + (i + 1) * m.s), r = Math.abs(x2 - x1) / 2, hgt = Math.min(46, 14 + r * 0.9);
        s += '<path d="M' + x1 + ' ' + (AY - 10) + ' Q' + (x1 + x2) / 2 + ' ' + (AY - 10 - hgt * 2) + ' ' + x2 + ' ' + (AY - 10) + '" fill="none" stroke="var(--blue)" stroke-width="2.2"/>';
        if (r >= 9) s += K.text((x1 + x2) / 2, AY - 14 - hgt, (m.s > 0 ? '+' : '−') + Math.abs(m.s), { size: 12, weight: 700, fill: 'var(--blue)' });
      }
      s += K.text(m.X(m.a), AY - 14, '起点', { size: 11 });
      const step = Math.abs(m.s), op = m.s > 0 ? ' + ' : ' − ';
      const eq = m.n === 0 ? sgn(m.a) + '（还没跳）' : m.n === 1 ? sgn(m.a) + op + step + ' = ' + sgn(m.value) : step === 1 ? sgn(m.a) + op + m.n + ' = ' + sgn(m.value) : sgn(m.a) + op + step + ' × ' + m.n + ' = ' + sgn(m.value);
      s += K.text(W / 2, 46, eq, { size: 20, weight: 700 });
      // 步长到了 10 以上，一次加减 10（2026-11-27 起步长最大 100）
      const sDn = m.s > 10 ? m.s - 10 : m.s - 1 === 0 ? -1 : m.s <= -10 ? Math.max(-SMAX, m.s - 10) : m.s - 1, sUp = m.s < -10 ? m.s + 10 : m.s + 1 === 0 ? 1 : m.s >= 10 ? Math.min(SMAX, m.s + 10) : m.s + 1;
      s += K.text(X0 + 30, 232, '每一步跳', { size: 12 }) + pickBtn(X0 + 62, 216, 24, '−', 's', sDn, '步长减 ' + Math.abs(sDn - m.s) + '（减到负数就是往左跳）') +
        K.text(X0 + 106, 232, sgn(m.s), { size: 15, weight: 700 }) + pickBtn(X0 + 126, 216, 24, '＋', 's', sUp, '步长加 ' + Math.abs(sUp - m.s)) +
        K.text(X0 + 300, 232, '跳了 ' + m.n + ' 步，落在 ' + sgn(m.value), { size: 13, weight: 700 });
    } else if (m.mode === 1) {
      if (m.d > 1 && m.u / m.d >= 3) for (let i = 0; i <= (m.to - m.from) * m.d; i++) if (i % m.d) s += K.line(m.X(m.from + i / m.d), AY - 4, m.X(m.from + i / m.d), AY + 4, { w: 0.9, stroke: 'var(--blue)' });
      const f = forms(m.value);
      s += K.text(W / 2, 46, c.masked ? '？' : f.join('  =  '), { size: 20, weight: 700 });
      s += K.text(X0 + 44, 232, '每一格切成', { size: 12 }) + pickBtn(X0 + 82, 216, 24, '−', 'd', Math.max(1, m.d - 1), '少切一份') + K.text(X0 + 124, 232, m.d + ' 份', { size: 15, weight: 700 }) + pickBtn(X0 + 150, 216, 24, '＋', 'd', Math.min(12, m.d + 1), '多切一份');
      s += K.text(X0 + 330, 232, '从 ' + sgn(m.from) + ' 往右数了 ' + m.k + ' 小格', { size: 13 });
    } else {
      s += K.line(m.X(m.lo), AY, m.X(m.hi), AY, { w: 7, stroke: 'var(--blue)' });
      const rel = sgn(m.lo) + (m.lc ? ' ≤ ' : ' < ') + 'x' + (m.hc ? ' ≤ ' : ' < ') + sgn(m.hi);
      s += K.text(W / 2, 46, rel, { size: 20, weight: 700 });
      s += pickBtn(clamp(m.X(m.lo) - 26, 4, W - 60), AY + 40, 52, m.lc ? '含' : '不含', 'lc', m.lc ? 0 : 1, '点一下切换：这个端点算不算在里面', !!m.lc) +
        pickBtn(clamp(m.X(m.hi) - 26 + (m.X(m.hi) - m.X(m.lo) < 56 ? 56 : 0), 4, W - 60), AY + 40, 52, m.hc ? '含' : '不含', 'hc', m.hc ? 0 : 1, '点一下切换：这个端点算不算在里面', !!m.hc);
      s += K.text(W / 2, 232, '长度 ' + m.len + '，里面有 ' + m.ints + ' 个整数', { size: 13, weight: 700 });
      // 空心 / 实心端点画在把手下面（把手是透明的一圈）
      s += K.circle(m.X(m.lo), AY, 6, { fill: m.lc ? 'var(--blue)' : '#fff', stroke: 'var(--blue)', w: 2.5 }) + K.circle(m.X(m.hi), AY, 6, { fill: m.hc ? 'var(--blue)' : '#fff', stroke: 'var(--blue)', w: 2.5 });
    }
    return s;
  }

  function grips(c) {
    if (+c.props.mode === 6) {
      const S = sysModel(c.props);
      return S.R.map((r, i) => ({ id: 'e' + (i + 1), x: S.m.X(r.e), y: RY[i], r: 10, ghost: true, cursor: 'ew-resize', tip: '左右拖：改第 ' + (i + 1) + ' 个不等式的端点',
        drag: (c0, q) => { const m0 = model(Object.assign({}, c0.props, { mode: 0 })); return { ['e' + (i + 1)]: clamp(K.big.snap(m0.inv(q.x), m0.grain), m0.from, m0.to) }; }, say: (c1) => sysModel(c1.props).ineq(sysModel(c1.props).R[i]) }));
    }
    if (+c.props.mode === 5) {
      const M = cmpModel(c.props); if (M.ops.length) return [];   // 做过步子以后不能拖（点“重来”再换数）
      const one = (id, v, y) => ({ id, x: M.m.X(v), y, r: 10, ghost: true, cursor: 'ew-resize', tip: '左右拖：换一个数',
        drag: (c0, q) => { const m0 = model(Object.assign({}, c0.props, { mode: 0 })); return { [id]: clamp(K.big.snap(m0.inv(q.x), m0.grain), m0.from, m0.to) }; }, say: (c1) => { const r = cmpModel(c1.props).last; return sgn(r.a) + RELTX[relOf(r.a, r.b)] + sgn(r.b); } });
      return [one('ia', M.last.a, AY - 14), one('ib', M.last.b, AY + 14)];
    }
    if (+c.props.mode === 4) return gripsEq(c);
    if (+c.props.mode === 3) return [];   // 最少跳几下：用按钮跳，没有把手
    const m = model(c.props), out = [];
    if (m.mode === 0) {
      out.push({ id: 'a', x: m.X(m.a), y: AY, r: 7, cursor: 'ew-resize', tip: '左右拖：改起点',
        drag: (c0, q) => { const m0 = model(c0.props); return { a: clamp(K.big.snap(m0.inv(q.x), m0.grain), m0.from, m0.to) }; }, say: (c1) => '起点 ' + sgn(model(c1.props).a) });
      out.push({ id: 'end', x: m.X(m.value), y: AY - 30, r: 9, text: '跳', cursor: 'ew-resize', tip: '拖我：多跳几步或少跳几步',
        drag: (c0, q) => { const m0 = model(c0.props); return { n: clamp(Math.round((m0.inv(q.x) - m0.a) / m0.s), 0, NMAX) }; },
        say: (c1) => { const m1 = model(c1.props); return '跳 ' + m1.n + ' 步，到 ' + sgn(m1.value); } });
    } else if (m.mode === 1) {
      out.push({ id: 'p', x: m.X(Q.num(m.value)), y: AY, r: 8, cursor: 'ew-resize', tip: '左右拖：把点放到一个刻度上',
        drag: (c0, q) => { const m0 = model(c0.props); return { k: clamp(Math.round((m0.inv(q.x) - m0.from) * m0.d), 0, (m0.to - m0.from) * m0.d) }; },
        say: (c1) => forms(model(c1.props).value)[0] });
    } else {
      out.push({ id: 'lo', x: m.X(m.lo), y: AY, r: 10, ghost: true, cursor: 'ew-resize', tip: '左右拖：左端点',
        drag: (c0, q) => { const m0 = model(c0.props); return { lo: clamp(K.big.snap(m0.inv(q.x), m0.grain), m0.from, m0.hi) }; }, say: (c1) => '左端 ' + sgn(model(c1.props).lo) });
      out.push({ id: 'hi', x: m.X(m.hi), y: AY, r: 10, ghost: true, cursor: 'ew-resize', tip: '左右拖：右端点',
        drag: (c0, q) => { const m0 = model(c0.props); return { hi: clamp(K.big.snap(m0.inv(q.x), m0.grain), m0.lo, m0.to) }; }, say: (c1) => '右端 ' + sgn(model(c1.props).hi) });
    }
    return out;
  }

  const I = (lo, hi, d, label, o) => Object.assign({ type: 'int', label, default: d, min: lo, max: hi, write: true }, o || {});
  U.registerPack({
    id: 'numlinebench', version: 1,
    types: {
      numlinebench: {
        workspaceRole: 'none', handles: true, compactPorts: true, bench: true, essence: ['E1', 'E2'],
        label: '数轴操作台', prefix: '数轴', group: '数与运算', grades: [1, 9],
        alias: ['数轴', '加法', '减法', '乘法', '跳步', '分数', '小数', '负数', '不等式', '区间', '解集'],
        props: {
          mode: { type: 'choice', label: '用来做什么', default: 0, choices: MODES, write: true },
          from: I(-SPANMAX, 0, 0, '数轴从几开始', { qmin: -20 }), to: I(4, SPANMAX, 20, '数轴到几', { qmax: 40 }),   // qmin、qmax：随机出题只试这么大（problems/zzz-quiz.js 的 derive）
          a: I(-SPANMAX, SPANMAX, 0, '起点', { qmin: -20, qmax: 40 }), s: I(-SMAX, SMAX, 1, '每一步跳几（负数往左）', { qmin: -10, qmax: 10 }), n: I(0, NMAX, 0, '跳了几步'),
          d: I(1, 12, 4, '每一格切成几份'), k: I(0, 480, 0, '从左端数第几小格'),
          steps: { type: 'text', label: '最少跳几下：能跳的步长（逗号分开）', default: '3,5', write: true }, jt: I(-10, 40, 23, '最少跳几下：目标'), path: { type: 'text', label: '最少跳几下：跳过的（自动）', default: '', write: true },
          qa: I(-10, 10, 2, '两边各走：左边几个 x（负的是往回跳几下）', { qmin: 0 }), qb: I(-BMAX, BMAX, 3, '两边各走：左边再跳几（负的是往回跳）', { qmin: 0, qmax: 60 }), qc: I(-10, 10, 0, '两边各走：右边几个 x（负的是往回跳几下）', { qmin: 0 }), qd: I(-BMAX, BMAX, 11, '两边各走：右边再跳几（负的是往回跳）', { qmin: 0, qmax: 60 }),
          g: I(0, 20, 0, '两边各走：试的数 g'), link: { type: 'bool', label: '两边各走：两边一起动', default: true, write: true, hidden: true },
          qk: I(-6, 6, 1, '两边各走：左边有几组一样的（括号外面乘几，负的是往回跳几组）', { hidden: true, qmin: 1 }),
          qe: I(0, BMAX, 0, '两边各走：左边几组后面再跳几（括号外面加几）', { hidden: true }), qm: I(1, 6, 1, '两边各走：右边有几组一样的（右边的括号）', { hidden: true }),
          qf: I(0, 10, 0, '两边各走：左边几组后面再跳几下 x（括号外面的 x）', { hidden: true }), qh: I(0, BMAX, 0, '两边各走：右边几组后面再跳几（右边括号外面加几）', { hidden: true }),
          lo: I(-SPANMAX, SPANMAX, 1, '区间左端', { qmin: -20, qmax: 40 }), hi: I(-SPANMAX, SPANMAX, 4, '区间右端', { qmin: -20, qmax: 40 }), lc: I(0, 1, 1, '左端含不含（1 含）'), hc: I(0, 1, 1, '右端含不含（1 含）'),
          ia: I(-SPANMAX, SPANMAX, 3, '两边同乘：甲', { qmin: -20, qmax: 20 }), ib: I(-SPANMAX, SPANMAX, 5, '两边同乘：乙', { qmin: -20, qmax: 20 }), ops: { type: 'text', label: '两边同乘：做过的步子（自动）', default: '', write: true, hidden: true },
          e1: I(-SPANMAX, SPANMAX, 0, '不等式组：第 1 个的端点', { qmin: -20, qmax: 20 }), d1: I(0, 1, 1, '不等式组：第 1 个往右（1）还是往左（0）'), c1: I(0, 1, 0, '不等式组：第 1 个含端点（1 含）'),
          e2: I(-SPANMAX, SPANMAX, 4, '不等式组：第 2 个的端点', { qmin: -20, qmax: 20 }), d2: I(0, 1, 0, '不等式组：第 2 个往右（1）还是往左（0）'), c2: I(0, 1, 0, '不等式组：第 2 个含端点（1 含）'),
        },
        outputs: {
          value: { dim: null, kind: 'num', label: '落点 / 点的位置' },
          start: { dim: null, kind: 'num', label: '起点' },
          step: { dim: null, kind: 'num', label: '步长' },
          jumps: { dim: null, kind: 'num', label: '跳了几步' },
          lo: { dim: null, kind: 'num', label: '区间左端' },
          hi: { dim: null, kind: 'num', label: '区间右端' },
          ints: { dim: null, kind: 'num', label: '区间里有几个整数' },
          len: { dim: null, kind: 'num', label: '区间的长度' },
          closed: { dim: null, kind: 'num', label: '含的端点个数（0、1、2）' }, arrived: { dim: null, kind: 'num', label: '最少跳几下：到了 1（到了才有）' }, fewest: { dim: null, kind: 'num', label: '最少跳几下：用的次数最少 1' },
          meet: { dim: null, kind: 'num', label: '两边各走：两个落点重合 1，分开 0' }, gv: { dim: null, kind: 'num', label: '两边各走：试的数 g' },
          va: { dim: null, kind: 'num', label: '两边同乘：甲现在是几' }, vb: { dim: null, kind: 'num', label: '两边同乘：乙现在是几' },
          rel: { dim: null, kind: 'num', label: '两边同乘：甲比乙 −1 小、0 一样、1 大' }, flip: { dim: null, kind: 'num', label: '两边同乘：和开始比方向反过来了 1，没有 0' }, negs: { dim: null, kind: 'num', label: '两边同乘：乘了几次负数' },
          empty: { dim: null, kind: 'num', label: '不等式组：无解 1，有解 0' },
        },
        icon: () => K.line(8, 26, 56, 26, { w: 2 }) + K.line(16, 21, 16, 31, {}) + K.line(32, 21, 32, 31, {}) + K.line(48, 21, 48, 31, {}) + K.circle(32, 26, 4, { fill: 'var(--blue)' }) + '<path d="M16 20 Q24 4 32 20" fill="none" stroke="var(--blue)" stroke-width="1.8"/>',
        size: (e) => [W, e && e.props && +e.props.mode === 4 ? 384 : e && e.props && +e.props.mode === 5 ? 378 : 290],
        grips,
        compute: (c) => {
          if (+c.props.mode === 6) { const S = sysModel(c.props), o = { empty: num(S.empty ? 1 : 0) }; if (!S.empty) { if (S.lo) o.lo = num(S.lo.e); if (S.hi) o.hi = num(S.hi.e); if (S.ints !== null) o.ints = num(S.ints); if (S.lo || S.hi) o.closed = num((S.lo ? S.lo.c : 0) + (S.hi ? S.hi.c : 0)); } return o; }
          if (+c.props.mode === 5) { const M = cmpModel(c.props); return { va: num(M.last.a), vb: num(M.last.b), rel: num(M.r1), flip: num(M.flip ? 1 : 0), negs: num(M.negs), jumps: num(M.ops.length) }; }
          if (+c.props.mode === 4) { const m = eqModel(c.props), z = num(0); return { value: num(m.L), start: z, step: num(m.g), jumps: num(m.s.a), lo: z, hi: z, ints: z, closed: z, len: z, meet: num(eqSay(c.props).meet ? 1 : 0), gv: num(m.g) }; }
          if (+c.props.mode === 3) { const j = jumpModel(c.props), o = { jumps: num(j.path.length), value: num(j.pos) }; if (j.there) { o.arrived = num(1); if (j.path.length === j.best) o.fewest = num(1); } return o; }
          const m = model(c.props), z = num(0);
          if (m.mode === 1) return { value: num(m.value), start: num(m.from), step: z, jumps: z, lo: z, hi: z, ints: z, closed: z, len: z };
          if (m.mode === 2) return { value: z, start: z, step: z, jumps: z, lo: num(m.lo), hi: num(m.hi), ints: num(m.ints), closed: num(m.lc + m.hc), len: num(m.len) };
          return { value: num(m.value), start: num(m.a), step: num(m.s), jumps: num(m.n), lo: z, hi: z, ints: z, closed: z, len: z };
        },
        badge: (c) => { if (+c.props.mode === 6) return sysModel(c.props).empty ? '无解' : ''; if (+c.props.mode === 5) { const M = cmpModel(c.props); return sgn(M.last.a) + RELTX[M.r1] + sgn(M.last.b); } if (+c.props.mode === 4) { const m = eqModel(c.props); return m.L === m.R ? '重合' : '差 ' + Math.abs(m.L - m.R); } if (+c.props.mode === 3) return ''; const m = model(c.props); return m.mode === 2 ? '' : c.masked ? '' : (m.mode === 1 ? forms(m.value)[0] : sgn(m.value)); },
        draw,
      },
    },
  });
  // 联动组（docs/essence-forms.md）：数轴的“两边各走”是等式 a·x + b = c·x + d 的一种样子。不用藏着的 x0（会泄露答案），用孩子拖的 g
  //   2026-12-06：f ↔ qf、h ↔ qh、k < 0、a、c、d < 0 也认（wide）；往回跳会跳到 0 的左边、g 一个都取不了时画不出
  if (U.Forms) U.Forms.adapt('lineq', 'numlinebench', {
    wide: true,
    toState: (p) => { const s = lq(p); if (s.k === 1) delete s.k; if (!s.e) delete s.e; if (s.m === 1) delete s.m; if (!s.f) delete s.f; if (!s.h) delete s.h; return s; },   // 没有括号时不写 k、e、m（联动组按 1、0、1 算）
    fromState: (s, p, step) => Object.assign({ mode: 4, qk: s.k || 1, qe: s.e || 0, qm: s.m || 1, qf: s.f || 0, qh: s.h || 0, qa: s.a, qb: s.b, qc: s.c, qd: s.d }, step ? {} : { g: 0 }),
    can: (s) => {
      const k = s.k || 1, m = s.m || 1;
      if (Math.abs(k) > 6 || m > 6) return '数轴上最多画 6 组括号';
      if (Math.abs(k * s.a) + (s.f || 0) > 10 || Math.abs(m * s.c) > 10 || Math.abs(s.a) > 10 || Math.abs(s.c) > 10) return '数轴上每边最多跳 10 下 x';
      if (Math.abs(s.b) > BMAX || Math.abs(s.d) > BMAX || (s.e || 0) > BMAX || (s.h || 0) > BMAX) return '数轴上再跳最多跳 ' + BMAX;
      const R0 = eqRange(s); if (R0.to > EQ_TO) return '数轴太长了（最多到 ' + EQ_TO + '）';
      return gSpan(s, R0.G) ? null : '数轴上往回跳会跳到 0 的左边，画不出来';
    },
  });
  U.NumLineBench = { model, forms, MODES, eqModel, eqRange, eqSay, eqDrag, cmpModel, sysModel, OPS5, route, gSpan };
})(typeof globalThis !== 'undefined' ? globalThis : window);
