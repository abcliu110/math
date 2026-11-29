/* 器材包 leverbench：杠杆 / 跷跷板（docs/balance.md 第三节“杠杆：力 × 距离的平衡”）。
 * 一块很轻的木板（不算它的重量）架在一个支点上，木板上每一格可以摞砝码（每个重 1）。全部在卡片上直接动手：
 *   - 从下面的托盘往木板上拖一个砝码：挂在松手的那一格；从木板上拖一摞最上面的那个：拖到别的格是挪过去，拖到木板外面是拿走。
 *   - 拖支点（木板下面的三角）：支点左右挪，按格对齐。
 *   - 每一摞的“力 × 距离”写在下面：左边加起来、右边加起来，哪边大哪边沉下去，一样大就平。
 *   - 测力计（出题人开，sk）：挂在某一格往下拉，读数就是“拉住木板、让它平”要用多大的力（几个砝码那么重）。
 *     拖测力计换一格：离支点越远，用的力越小；力 × 距离 不变（反比例）。配上通用记录仪（js/core/recorder.js）画出这条曲线。
 *   - 先猜（出题人开，hold）：木板先被“手扶着”不动，点“左边沉 / 平 / 右边沉”猜了才松手；再挪砝码、挪支点，手又扶住，要重新猜。
 * 这一版的边界（如实写）：木板最长左右各 12 格，砝码只挂在整格上；最多挂 4 处（a、b、c、d 四摞），每摞最多 12 个；
 *   木板自己的重量不算（真的跷跷板木板有重量，支点不在中间时它也会让木板歪）；测力计只往下拉，只有一个。 */
(function (G) {
  'use strict';
  const U = G.U, Q = U.Q, K = U.kit;
  const num = (n) => U.val('num', typeof n === 'number' ? Q(n) : n, { dim: null });
  const W = 640, CX = 320, HALF = 270, PIV = 236, PT = 8, WS = 14, GAP = 1, NMAX = 12, LMAX = 12, TILT = 8, TRAY_Y = 352;
  const SL = ['a', 'b', 'c', 'd'];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const on = (v) => v === true || v === 1;
  const sgn = (n) => (n < 0 ? '−' + -n : String(n));
  // 现在的样子：木板长 L（左右各 L 格），支点 f，四摞砝码（位置 p、个数 n），测力计
  function model(p) {
    const L = clamp(Math.round(+p.len || 6), 2, LMAX), f = clamp(Math.round(+p.f || 0), -L + 1, L - 1);
    const st = SL.map((k) => ({ k, p: clamp(Math.round(+p['p' + k] || 0), -L, L), n: clamp(Math.round(+p['n' + k] || 0), 0, NMAX) })).filter((s) => s.n > 0);
    let lm = 0, rm = 0; const lt = [], rt = [];
    for (const s of st) { const d = s.p - f; if (d < 0) { lm += s.n * -d; lt.push([s.n, -d]); } else if (d > 0) { rm += s.n * d; rt.push([s.n, d]); } }
    const net = rm - lm, sk = on(p.sk), sp = clamp(Math.round(+p.sp || 0), -L, L), sd = sp - f;
    // 测力计往下拉：要 F × |sd| 正好补上轻的那一边。拉的那边是轻的才用得上（读数 > 0）
    const force = sk && sd !== 0 ? Q(-net, sd) : null, pull = !!force && Q.num(force) > 0;
    const tilt = pull || net === 0 ? 0 : net > 0 ? 1 : -1;
    return { L, f, st, lm, rm, lt, rt, net, tilt, sk, sp, sd, force, pull, s: HALF / L, total: st.reduce((t, s) => t + s.n, 0) };
  }
  const key = (p) => [p.f, ...SL.map((k) => (+p['n' + k] ? p['p' + k] + ':' + p['n' + k] : '')), on(p.sk) ? p.sp : ''].join(',');
  const held = (p) => on(p.hold) && !(+p.gv >= 0 && p.gk === key(p));
  const ang = (m, hold) => (hold || m.tilt === 0 ? 0 : m.tilt * TILT * Math.min(1, Math.abs(m.net) / (Math.abs(m.net) + 2) * 1.6));
  const X = (m, u) => CX + u * m.s;
  // 木板上一点（第 u 格，离木板底面高 h）转过 a 度以后在哪里：绕支点（支点格 f、木板底面）转
  function rot(m, a, u, h) {
    const r = a * Math.PI / 180, lx = (u - m.f) * m.s, ly = -h;
    return { x: X(m, m.f) + lx * Math.cos(r) - ly * Math.sin(r), y: PIV + lx * Math.sin(r) + ly * Math.cos(r) };
  }
  // 鼠标在木板的哪一格（转回去算）；离木板太远（下面、托盘那里）算“木板外面”
  function cellAt(m, a, q) {
    const r = a * Math.PI / 180, dx = q.x - X(m, m.f), dy = q.y - PIV, lx = dx * Math.cos(r) + dy * Math.sin(r), ly = -dx * Math.sin(r) + dy * Math.cos(r);
    const u = Math.round(lx / m.s + m.f);
    if (ly > 24 || ly < -(PT + NMAX * (WS + GAP) + 40) || u < -m.L || u > m.L) return null;
    return u;
  }
  // 往第 u 格加 k 个（有这一摞就加在上面，没有就占一个空的摞）；返回补丁，放不下返回 null
  function addAt(p, u, k) {
    const sl = SL.find((s) => +p['n' + s] > 0 && +p['p' + s] === u);
    if (sl) return +p['n' + sl] + k > NMAX ? null : { ['n' + sl]: +p['n' + sl] + k };
    const fr = SL.find((s) => !(+p['n' + s] > 0)); if (!fr) return null;
    return { ['p' + fr]: u, ['n' + fr]: k };
  }
  // 拖一摞最上面那个（sl）到 q：挪到别的格、拿走（木板外面）。fx：画面要说的
  function plan(p0, sl, q) {
    const m = model(p0), a = ang(m, held(p0)), u = cellAt(m, a, q), from = +p0['p' + sl];
    if (u === from) return { n: {}, fx: { stay: true } };
    if (u === null) return { n: { ['n' + sl]: +p0['n' + sl] - 1 }, fx: { off: true } };
    const rest = { ['n' + sl]: +p0['n' + sl] - 1 }, p1 = Object.assign({}, p0, rest);
    // 只剩这一个：整摞挪过去（占的摞不变）
    if (+p0['n' + sl] === 1 && !SL.some((s) => s !== sl && +p0['n' + s] > 0 && +p0['p' + s] === u)) return { n: { ['p' + sl]: u }, fx: { move: true, u } };
    const add = addAt(p1, u, 1);
    return add ? { n: Object.assign(rest, add), fx: { move: true, u } } : { n: {}, fx: { full: true } };
  }
  function planAdd(p0, q) {
    const m = model(p0), u = cellAt(m, ang(m, held(p0)), q);
    if (u === null) return { n: {}, fx: null };
    const add = addAt(p0, u, 1);
    return add ? { n: add, fx: { add: true, u } } : { n: {}, fx: { full: true } };
  }
  // 力 × 距离 一边的式子：“3 × 2 + 1 × 4 = 10”
  const sideTx = (t, sum) => (t.length ? t.map(([n, d]) => n + ' × ' + d).join(' + ') + (t.length > 1 ? ' = ' + sum : '') : '0');
  const frac = (q) => (q.d === 1n ? String(q.n) : Q.show(q) + '（' + String(Math.round(Q.num(q) * 100) / 100) + '）');
  const btn = (x, y, w, label, patch, active, tip) => '<g data-pick-set="' + encodeURIComponent(JSON.stringify(patch)) + '" style="cursor:pointer"><title>' + K.esc(tip) + '</title>' +
    K.rect(x, y, w, 26, { fill: active ? 'var(--blue)' : '#fff', stroke: 'var(--blue)', r: 8, w: 1.6 }) + K.text(x + w / 2, y + 17, label, { size: 12, weight: 700, fill: active ? '#fff' : 'var(--ink)' }) + '</g>';
  const wtLocal = (x, y) => K.rect(x - WS / 2, y - WS / 2, WS, WS, { fill: '#9fb7d9', stroke: '#2f4a73', r: 2, w: 1.2 });
  const GUESS = ['左边沉下去', '平', '右边沉下去'];

  function draw(c) {
    const p = c.props, m = model(p), hold = held(p), a = ang(m, hold), fx = X(m, m.f);
    let h = K.text(16, 20, '力 × 距离：两边一样大就平', { size: 12, anchor: 'start', fill: '#4a5568' });
    // 地面、支点
    h += K.line(30, PIV + 44, W - 30, PIV + 44, { w: 2, stroke: '#8a94a8' });
    h += '<polygon points="' + fx + ',' + PIV + ' ' + (fx - 18) + ',' + (PIV + 44) + ' ' + (fx + 18) + ',' + (PIV + 44) + '" fill="#c9a36b" stroke="#6b4a1a" stroke-width="1.6"/>';
    // 木板和上面的东西：在没转的样子里画，整组绕支点转
    let g = K.rect(X(m, -m.L) - 12, PIV - PT, 2 * HALF + 24, PT, { fill: '#e2c48f', stroke: '#6b4a1a', r: 2, w: 1.4 });
    for (let u = -m.L; u <= m.L; u++) {
      const d = Math.abs(u - m.f), x = X(m, u);
      g += K.line(x, PIV - PT, x, PIV - PT + 4, { w: 1, stroke: '#6b4a1a' });
      if (d && (m.L <= 8 || d % 2 === 0 || d === 1)) g += K.text(x, PIV + 13, String(d), { size: 10, fill: '#6b4a1a' });
    }
    const dg = c.drag || null, dsl = dg && /^w[abcd]$/.test(dg.grip) ? dg.grip[1] : null;
    for (const s of m.st) {
      const x = X(m, s.p);
      for (let i = 0; i < s.n; i++) g += wtLocal(x, PIV - PT - WS / 2 - i * (WS + GAP));
      g += K.text(x, PIV - PT - s.n * (WS + GAP) - 5, String(s.n), { size: 11, weight: 700, fill: '#2f4a73' });
    }
    // 测力计：挂在木板下面往下拉
    if (m.sk) {
      const x = X(m, m.sp);
      g += '<g data-scale="1">' + K.line(x, PIV, x, PIV + 8, { w: 1.6 }) + K.rect(x - 9, PIV + 8, 18, 26, { fill: '#fff', stroke: '#7a4fb3', r: 4, w: 1.8 }) +
        K.line(x - 5, PIV + 15, x + 5, PIV + 15, { w: 1, stroke: '#7a4fb3' }) + K.line(x - 5, PIV + 21, x + 5, PIV + 21, { w: 1, stroke: '#7a4fb3' }) + K.line(x - 5, PIV + 27, x + 5, PIV + 27, { w: 1, stroke: '#7a4fb3' }) +
        '<path d="M' + x + ' ' + (PIV + 34) + ' l0 8 l-4 -4 m4 4 l4 -4" fill="none" stroke="#7a4fb3" stroke-width="1.6"/></g>';
    }
    h += '<g data-plank="1" transform="rotate(' + a.toFixed(2) + ' ' + fx + ' ' + PIV + ')">' + g + '</g>';
    if (hold) {   // 手扶着：两头各一只“手”
      for (const u of [-m.L, m.L]) { const x = X(m, u); h += K.text(x + (u < 0 ? 4 : -4), PIV + 30, '✋', { size: 18 }); }
    }
    // 正在拖：被拖的砝码画在鼠标那里；拖到木板外面写“拿走”
    if (dg && (dsl || dg.grip === 'add')) {
      const pl = dsl ? plan(dg.p0, dsl, dg) : planAdd(dg.p0, dg);
      h += K.rect(dg.x - WS / 2, dg.y - WS / 2, WS, WS, { fill: '#9fb7d9', stroke: 'var(--blue)', r: 2, w: 2 });
      if (pl.fx && pl.fx.off) h += K.text(dg.x, dg.y - 14, '拿走', { size: 12, weight: 700, fill: 'var(--bad)' });
      if (pl.fx && pl.fx.full) h += K.text(dg.x, dg.y - 14, '放不下了', { size: 12, weight: 700, fill: 'var(--bad)' });
    }
    // 力 × 距离
    const y1 = PIV + 66;
    if (hold) h += K.text(20, y1, '左边：力 × 距离 = ？', { size: 14, weight: 700, anchor: 'start' }) + K.text(W - 20, y1, '右边：力 × 距离 = ？', { size: 14, weight: 700, anchor: 'end' });
    else {
      h += K.text(20, y1, '左边：' + sideTx(m.lt, m.lm), { size: m.lt.length > 2 ? 12 : 14, weight: 700, anchor: 'start', fill: m.tilt < 0 ? 'var(--bad)' : 'var(--ink)' });
      h += K.text(W - 20, y1, '右边：' + sideTx(m.rt, m.rm), { size: m.rt.length > 2 ? 12 : 14, weight: 700, anchor: 'end', fill: m.tilt > 0 ? 'var(--bad)' : 'var(--ink)' });
    }
    // 说一句 / 先猜
    const y2 = y1 + 24;
    if (hold) {
      h += K.text(20, y2 + 4, '手扶着木板。先猜：松手以后——', { size: 13, weight: 700, anchor: 'start', fill: 'var(--blue)' });
      GUESS.forEach((tx, i) => { h += btn(250 + i * 128, y2 - 13, 120, tx, { gv: i, gk: key(p), gn: (+p.gn || 0) + 1, gr: (+p.gr || 0) + (i === m.tilt + 1 ? 1 : 0) }, false, '猜：' + tx); });
    } else {
      let tx;
      if (m.sk && m.pull) tx = '测力计往下拉 ' + frac(m.force) + ' 个砝码那么大的力，木板才平：' + frac(m.force) + ' × ' + Math.abs(m.sd) + ' = ' + Math.max(m.lm, m.rm);
      else if (m.sk && m.sd === 0) tx = '测力计挂在支点上：拉多大的力都没用（距离是 0）';
      else if (m.sk && m.net !== 0) tx = '测力计在重的那一边：往下拉只会更歪。把它挪到另一边去';
      else if (m.net === 0) tx = m.total ? '两边一样大：' + m.lm + ' = ' + m.rm + '，平了' : '木板上还没有砝码';
      else tx = (m.net < 0 ? '左边大：' + m.lm + ' > ' + m.rm + '，左边沉下去' : '右边大：' + m.rm + ' > ' + m.lm + '，右边沉下去');
      if (on(p.hold) && +p.gv >= 0) tx = (+p.gv === m.tilt + 1 ? '✓ 猜对了。' : '✗ 你猜' + GUESS[+p.gv] + '。') + tx;
      h += '<g data-read="1">' + K.text(20, y2 + 4, tx, { size: tx.length > 40 ? 12 : 13, weight: 700, anchor: 'start', fill: m.net === 0 || m.pull ? 'var(--good)' : 'var(--ink)' }) + '</g>';
    }
    // 托盘
    const ty = TRAY_Y;
    h += K.rect(20, ty, 400, 40, { fill: 'none', stroke: '#8a94a8', r: 10, w: 1.2 }) + K.text(86, ty + 25, '往木板上拖：', { size: 12 });
    h += K.rect(150 - WS / 2, ty + 20 - WS / 2, WS, WS, { fill: '#9fb7d9', stroke: '#2f4a73', r: 2, w: 1.2 }) + K.text(290, ty + 25, '从木板上拖下来：拿走', { size: 12 });
    h += K.text(W - 20, ty + 18, '木板下面的数：离支点几格', { size: 11, anchor: 'end', fill: '#6b4a1a' });
    if (on(p.hold) && +p.gn) h += K.text(W - 20, ty + 36, '猜了 ' + p.gn + ' 次，猜对 ' + (+p.gr || 0) + ' 次', { size: 11, anchor: 'end', fill: 'var(--blue)', weight: 700 });
    return h;
  }

  function grips(c) {
    const p = c.props, m = model(p), a = ang(m, held(p)), out = [];
    for (const s of m.st) {
      const pt = rot(m, a, s.p, PT + WS / 2 + (s.n - 1) * (WS + GAP));
      out.push({ id: 'w' + s.k, x: pt.x, y: pt.y, r: 8, ghost: true, cursor: 'grab', tip: '拖到别的格：挪过去；拖到木板外面：拿走',
        drag: (c0, q) => plan(c0.props, s.k, q).n, say: (c1) => { const m1 = model(c1.props); return '左边 ' + m1.lm + '，右边 ' + m1.rm; } });
    }
    const fp = rot(m, 0, m.f, -36);
    out.push({ id: 'f', x: fp.x, y: fp.y, r: 10, ghost: true, cursor: 'ew-resize', tip: '左右拖：挪支点',
      drag: (c0, q) => { const m0 = model(c0.props); return { f: clamp(Math.round((q.x - CX) / m0.s), -m0.L + 1, m0.L - 1) }; },
      say: (c1) => { const m1 = model(c1.props); return '左边 ' + m1.lm + '，右边 ' + m1.rm; } });
    if (m.sk) {
      const sp = rot(m, a, m.sp, -18);
      out.push({ id: 's', x: sp.x, y: sp.y, r: 10, ghost: true, cursor: 'ew-resize', tip: '左右拖：测力计换一格',
        drag: (c0, q) => { const m0 = model(c0.props); return { sp: clamp(Math.round((q.x - CX) / m0.s), -m0.L, m0.L) }; },
        say: (c1) => { const m1 = model(c1.props); return m1.pull ? '离支点 ' + Math.abs(m1.sd) + ' 格：拉 ' + frac(m1.force) : '离支点 ' + Math.abs(m1.sd) + ' 格'; } });
    }
    out.push({ id: 'add', x: 150, y: TRAY_Y + 20, r: 10, ghost: true, cursor: 'grab', tip: '拖到木板上：挂一个砝码',
      drag: (c0, q) => planAdd(c0.props, q).n, say: (c1) => { const m1 = model(c1.props); return '左边 ' + m1.lm + '，右边 ' + m1.rm; } });
    return out;
  }

  const I = (lo, hi, d, label, o) => Object.assign({ type: 'int', label, default: d, min: lo, max: hi, write: true }, o || {});
  const props = {
    len: I(2, LMAX, 6, '木板左右各几格（出题人设）', { hidden: true }),
    f: I(-LMAX + 1, LMAX - 1, 0, '支点在第几格（0 是木板中间）', { qmin: -5, qmax: 5 }),
    sk: { type: 'bool', label: '挂测力计（出题人设）', default: false, write: true, hidden: true },
    sp: I(-LMAX, LMAX, 3, '测力计挂在第几格', { qmin: -6, qmax: 6 }),
    hold: { type: 'bool', label: '先扶着木板，猜了再松手（出题人设）', default: false, write: true, hidden: true },
    gv: I(-1, 2, -1, '猜的：0 左边沉，1 平，2 右边沉', { hidden: true }), gk: { type: 'text', label: '猜的时候木板上的样子（自动）', default: '', write: true, hidden: true },
    gn: I(0, 999, 0, '猜了几次', { hidden: true }), gr: I(0, 999, 0, '猜对几次', { hidden: true }),
  };
  SL.forEach((k, i) => {
    props['p' + k] = I(-LMAX, LMAX, [-3, 2, 4, -1][i], '第 ' + (i + 1) + ' 摞挂在第几格（负的在左边）', { qmin: -6, qmax: 6 });
    props['n' + k] = I(0, NMAX, [2, 3, 0, 0][i], '第 ' + (i + 1) + ' 摞几个砝码', { qmax: 6 });
  });
  U.registerPack({
    id: 'leverbench', version: 1,
    types: {
      leverbench: {
        workspaceRole: 'none', handles: true, compactPorts: true, bench: true, essence: ['E4', 'E2'],
        label: '杠杆 / 跷跷板', prefix: '杠杆', group: '关系', grades: [4, 9],
        alias: ['杠杆', '跷跷板', '力 × 距离', '力臂', '支点', '反比例', '重心', '平衡', '期望'],
        props,
        outputs: {
          okn: { dim: null, kind: 'num', label: '平了：1 是，0 否（手扶着时没有）' },
          tilt: { dim: null, kind: 'num', label: '哪边沉：1 右边沉，0 平，−1 左边沉（手扶着时没有）' },
          lm: { dim: null, kind: 'num', label: '左边的力 × 距离' },
          rm: { dim: null, kind: 'num', label: '右边的力 × 距离' },
          fp: { dim: null, kind: 'num', label: '支点在第几格' },
          total: { dim: null, kind: 'num', label: '一共几个砝码' },
          force: { dim: null, kind: 'num', label: '测力计：要拉多大的力（用得上才有）' },
          sdist: { dim: null, kind: 'num', label: '测力计离支点几格' },
          gright: { dim: null, kind: 'num', label: '先猜：猜对几次' },
          gtries: { dim: null, kind: 'num', label: '先猜：猜了几次' },
        },
        icon: () => '<polygon points="32,30 25,42 39,42" fill="#c9a36b" stroke="var(--ink)" stroke-width="1.2"/>' + K.line(8, 25, 56, 33, { w: 3, stroke: '#6b4a1a' }) + K.rect(12, 15, 8, 8, { fill: '#9fb7d9', stroke: 'var(--ink)', w: 1 }) + K.rect(12, 7, 8, 8, { fill: '#9fb7d9', stroke: 'var(--ink)', w: 1 }) + K.rect(46, 22, 8, 8, { fill: '#9fb7d9', stroke: 'var(--ink)', w: 1 }),
        size: () => [W, 428],
        grips,
        compute: (c) => {
          const p = c.props, m = model(p), o = { lm: num(m.lm), rm: num(m.rm), fp: num(m.f), total: num(m.total), gright: num(+p.gr || 0), gtries: num(+p.gn || 0) };
          if (!held(p)) { o.okn = num(m.net === 0 || m.pull ? 1 : 0); o.tilt = num(m.tilt); }
          if (m.sk) { o.sdist = num(Math.abs(m.sd)); if (m.pull) o.force = num(m.force); }
          return o;
        },
        badge: (c) => { const m = model(c.props); return held(c.props) ? '？' : m.tilt === 0 ? '平' : m.tilt < 0 ? '左边沉' : '右边沉'; },
        draw,
      },
    },
  });
  U.LeverBench = { model, key, held, plan, planAdd, cellAt, rot, ang, X, PIV, PT, WS, GAP, TRAY_Y, NMAX };
})(typeof globalThis !== 'undefined' ? globalThis : window);
