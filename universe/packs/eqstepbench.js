/* 器材包 eqstepbench：式子台（docs/essence-forms.md）。一个等式 a·x + b = c·x + d，一行一行往下写，每行旁边写这一步做了什么。
 * 全部在卡片上直接动手：
 *   - 点最下面一行里的一项（比如 3），下面出来按钮：“两边都减 3”“两边都减 1”“只这边减 3”；点 x 那一项同理（减几个 x）。
 *   - 四个数有公因数时，有“两边 ÷ n”的按钮。
 *   - 只动一边，这一行写成 ≠，标红；再去另一边做同样的事，又写成 =。
 * 一个人用时就是“解方程”的格式；和天平（以后还有线段图、数轴）连成一组时，在哪一台做一步，这里就往下写一行（U.Forms 的 lineq）。
 * 题目可带追问（ask / pick，和研究台同一套：U.kit.research）：写在最下面，做过一步才能答，选了第几个从 q1 输出。
 * 这一版的边界（如实写）：只有 0 和正整数（没有负数、没有分数系数）；不能“两边同时加”（用不上：没有负数就不用移回来）。
 * 括号（2026-11-28，docs/balance.md）：出题人设 k > 1，左边写成 k(ax + b)。点括号那一项：“去括号”（k 乘进去，乘括号里的每一项）、
 *   “去括号：只乘 x”（常见的错，漏乘：这一行写成 ≠，标红）、“两边 ÷ k”（右边能被 k 整除时）。联动组（lineq）2026-11-29 起也认括号：这三步别的台跟着做（天平开袋子、线段图和数轴把几组排在一起）。
 * 移项写法（2026-11-28，属性 mv，出题人开）：两边同时减去一项、正好把它从一边消掉时，这一行写成移项的样子“x = 12 − 5”（+5 移过去变成 −5）；
 *   天平上把砝码从一个盘挪到另一个盘（不变号），这一行写成“x ≠ 12 + 5”，标红。点一项时多一个按钮“移到右边（变号）”，做的就是两边都减。 */
(function (G) {
  'use strict';
  const U = G.U, Q = U.Q, K = U.kit;
  const num = (n) => U.val('num', Q(n), { dim: null });
  const W = 560, CX = 220, Y0 = 60, DY = 30, SHOW = 6, NMAX = 999, XMAX = 200;   // 2026-11-28 起数到 999（以前 60）、x 到 200：天平放大了，联动组里不再卡在式子台
  const LQ = () => U.Forms.LQ, FORM = () => U.Forms.FORMS.lineq, RS = () => K.research;
  const askY = (p) => 186 + DY * (Math.min(SHOW, rowsOf(p).length) - 1);   // 追问从这里往下画：最下面那句话的下面（跟着写了几行往下移）
  const asksOf = (p) => RS().parseAsk(p.ask, p.pick, rowsOf(p).length > 1);
  const st = (p) => ({ a: p.a, b: p.b, c: p.c, d: p.d, x0: p.x0, k: Math.max(1, Math.min(KMAX, +p.k || 1)) });
  const key = (s) => [s.a, s.b, s.c, s.d].concat(s.k > 1 ? [s.k] : []).join(',');
  const parseRows = (t) => String(t || '').split(';').filter(Boolean).map((r) => { const [n, label] = r.split('|'), a = n.split(',').map(Number); return (a.length === 4 || a.length === 5) && a.every((v) => Number.isInteger(v) && v >= 0) ? { a: a[0], b: a[1], c: a[2], d: a[3], k: a[4] || 1, label: label || '' } : null; }).filter(Boolean);
  // 括号 k(ax + b) 时自己算相等、写式子；没有括号时和联动组的 lineq 一样
  const KMAX = 9;
  const bal = (s) => (s.k > 1 ? s.k * (s.a * s.x0 + s.b) === s.c * s.x0 + s.d : LQ().balanced(s));
  const solvedOf = (s) => (s.k > 1 ? null : LQ().solved(s));
  const lhs = (s) => (s.k > 1 ? s.k + '(' + LQ().side(s.a, s.b) + ')' : LQ().side(s.a, s.b));
  const txt = (s) => lhs(s) + (bal(s) ? ' = ' : ' ≠ ') + LQ().side(s.c, s.d);
  // 括号这一步：直接写一行（不经过联动组的步子表）
  const rowTo = (p, n, label) => { const s = Object.assign(st(p), n); return { a: s.a, b: s.b, c: s.c, d: s.d, k: s.k, rows: append(p, s, label), sel: '' }; };
  // 移项写法（mv）：上一行 r0 到这一行 r1 是“两边都减去一项、正好消掉一边的这一项”，或者“挪过去”（不变号），写成移项的样子
  function mvOf(r0, r1) {
    if (!r0 || r0.k > 1 || r1.k > 1) return null;
    const S = LQ().side, xk = (k) => (k === 1 ? 'x' : k + 'x');
    const da = r1.a - r0.a, db = r1.b - r0.b, dc = r1.c - r0.c, dd = r1.d - r0.d;
    if (!da && !dc && db === dd && db < 0) {   // 两边都减 k（数）
      const k = -db;
      if (r1.b === 0 && r0.b === k) return { tx: S(r1.a, 0) + ' = ' + S(r0.c, r0.d) + ' − ' + k + (r0.c === 0 ? ' = ' + r1.d : ''), lab: '+' + k + ' 移到右边，变成 −' + k, say: '+' + k + ' 从左边移到右边，变成 −' + k + '：其实就是两边都减 ' + k };
      if (r1.d === 0 && r0.d === k) return { tx: S(r0.a, r0.b) + ' − ' + k + ' = ' + S(r1.c, 0) + (r0.a === 0 ? '，' + r1.b + ' = ' + S(r1.c, 0) : ''), lab: '+' + k + ' 移到左边，变成 −' + k, say: '+' + k + ' 从右边移到左边，变成 −' + k + '：其实就是两边都减 ' + k };
    }
    if (!db && !dd && da === dc && da < 0) {   // 两边都减 kx
      const k = -da;
      if (r1.c === 0 && r0.c === k) return { tx: xk(r0.a) + ' − ' + xk(k) + (r0.b ? ' + ' + r0.b : '') + ' = ' + S(0, r1.d), lab: '+' + xk(k) + ' 移到左边，变成 −' + xk(k), say: xk(k) + ' 从右边移到左边，变成 −' + xk(k) + '：其实就是两边都减 ' + xk(k) };
      if (r1.a === 0 && r0.a === k) return { tx: S(0, r1.b) + ' = ' + xk(r0.c) + ' − ' + xk(k) + (r0.d ? ' + ' + r0.d : ''), lab: '+' + xk(k) + ' 移到右边，变成 −' + xk(k), say: xk(k) + ' 从左边移到右边，变成 −' + xk(k) + '：其实就是两边都减 ' + xk(k) };
    }
    if (!da && !dc && db === -dd && db !== 0) {   // 挪过去，没变号
      const k = Math.abs(db), toR = db < 0;
      const tx = toR ? S(r1.a, r1.b) + ' ≠ ' + S(r0.c, r0.d) + ' + ' + k : S(r0.a, r0.b) + ' + ' + k + ' ≠ ' + S(r1.c, r1.d);
      return { tx, lab: '挪过去没变号：不相等了', bad: true, say: '+' + k + ' 挪过去还写成 +' + k + '：一边少了 ' + k + '，另一边多了 ' + k + '，差了 ' + 2 * k + '。移过去要变号' };
    }
    return null;
  }
  const rowsOf = (p) => { const r = parseRows(p.rows); return r.length ? r : [Object.assign(st(p), { label: '' })]; };
  // 写下新的一行（和上一行一样就不写）
  function append(p, s, label) {
    const r = rowsOf(p); if (key(r[r.length - 1]) === key(s)) return p.rows || '';
    r.push({ a: s.a, b: s.b, c: s.c, d: s.d, k: s.k || 1, label });
    return r.slice(-12).map((x) => key(x) + '|' + x.label).join(';');
  }
  // 做一步：新的状态 → 属性补丁（这一行写的话由 U.Forms 的步子表来，和联动组用的是同一句）
  function stepTo(p, n) {
    const s0 = st(p), s = Object.assign({}, s0, n), step = FORM().diff(s0, s);
    if (s0.k > 1) return {};
    if (!step || step.why) return {};
    return { a: s.a, b: s.b, c: s.c, d: s.d, rows: append(p, s, FORM().label(step)), sel: '' };
  }
  const xs = (k) => (k === 1 ? 'x' : k + 'x');
  // 一行式子拆成可点的几项：[{ id, tx }]，id 是 Lx/Lc/Rx/Rc（0 的项不出现，除非这一边什么都没有）
  function terms(s) {
    const side = (x, c, L) => { const t = []; if (x) t.push({ id: L + 'x', tx: xs(x) }); if (c || !x) t.push({ id: L + 'c', tx: String(c), zero: !c }); return t; };
    const out = [], l = side(s.a, s.b, 'L'), r = side(s.c, s.d, 'R');
    l.forEach((t, i) => { if (i) out.push({ tx: '+' }); out.push(t); });
    if (s.k > 1) { const o = [{ id: 'Lk', tx: lhs(s) }, { tx: bal(s) ? '=' : '≠', eq: true }]; r.forEach((t, i) => { if (i) o.push({ tx: '+' }); o.push({ tx: t.tx }); }); return o; }
    out.push({ tx: LQ().balanced(s) ? '=' : '≠', eq: true });
    r.forEach((t, i) => { if (i) out.push({ tx: '+' }); out.push(t); });
    return out;
  }
  const tw = (tx, size) => tx.length * size * 0.6 + (tx.length > 1 ? 4 : 8);
  const btn = (x, y, w, label, patch, on, tip, bad) => '<g' + (on ? ' data-pick-set="' + encodeURIComponent(JSON.stringify(patch)) + '" style="cursor:pointer"' : ' opacity="0.4"') + '><title>' + K.esc(tip) + '</title>' +
    K.rect(x, y, w, 26, { fill: '#fff', stroke: on ? (bad ? 'var(--bad)' : 'var(--blue)') : '#8a94a8', r: 8, w: 1.6 }) + K.text(x + w / 2, y + 17, label, { size: 12, weight: 700, fill: bad && on ? 'var(--bad)' : 'var(--ink)' }) + '</g>';

  function draw(c) {
    const p = c.props, s = st(p), rows = rowsOf(p), ok = bal(s), sol = solvedOf(s), mv = p.mv === true || p.mv === 1;
    let h = K.text(16, 26, '式子：一步一行往下写', { size: 12, anchor: 'start', fill: '#4a5568' });
    const shown = rows.slice(-SHOW), last = shown.length - 1;
    // 联动组里别的台刚做了一步（c.flash，见 js/ui/stage-forms.js）：新写的这一行底下亮一下
    h += K.flash(c.flash, last > 0 ? K.rect(10, Y0 + last * DY - 28, W - 20, 36, { fill: '#dcebfb', stroke: 'var(--blue)', r: 8, w: 2 }) : '');
    shown.forEach((r, i) => {
      const rs = Object.assign({ x0: s.x0 }, r), good = bal(rs), y = Y0 + i * DY, mo = mv ? mvOf(rows[rows.length - shown.length + i - 1], r) : null;
      // 移项写法：上面几行整行写成移项的样子，右边写“+5 移到右边，变成 −5”；最下面一行要能点，移项的样子写在右边那一栏
      if (mo) h += '<g data-mv="1">' + K.text(W - 112, y - 2, i < last ? mo.lab : mo.tx, { size: i < last ? 10 : 13, fill: mo.bad ? 'var(--bad)' : 'var(--blue)', weight: 700 }) + '</g>';
      else if (r.label) h += K.text(W - 112, y - 2, r.label, { size: 11, fill: good ? 'var(--blue)' : 'var(--bad)', weight: 700 });
      if (i < last) { h += K.text(CX, y, mo ? mo.tx : txt(rs), { size: 16, fill: mo && mo.bad ? 'var(--bad)' : good ? '#4a5568' : 'var(--bad)' }); return; }
      // 最下面一行：每一项都能点
      const size = 22, ts = terms(s), total = ts.reduce((t, k) => t + tw(k.tx, size) + 6, -6);
      let x = CX - total / 2;
      for (const t of ts) {
        const w = tw(t.tx, size), on = t.id && !t.zero, picked = on && p.sel === t.id;
        if (on) h += '<g data-pick-set="' + encodeURIComponent(JSON.stringify({ sel: picked ? '' : t.id })) + '" style="cursor:pointer"><title>点一下：对这一项做一步</title>' +
          K.rect(x - 2, y - 22, w + 4, 30, { fill: picked ? '#dcebfb' : '#fff', stroke: picked ? 'var(--blue)' : '#c9d2df', r: 6, w: picked ? 2 : 1 });
        h += K.text(x + w / 2, y, t.tx, { size, weight: 700, fill: t.eq && !good ? 'var(--bad)' : 'var(--ink)' });
        if (on) h += '</g>';
        x += w + 6;
      }
    });
    // 这一项能做的事
    const ay = Y0 + last * DY + 22;
    const sel = s.k > 1 ? (p.sel === 'Lk' ? 'Lk' : '') : p.sel && /^[LR][xc]$/.test(p.sel) ? p.sel : '', L = sel[0] === 'L', isX = sel[1] === 'x';
    const mine = sel && sel !== 'Lk' ? (L ? (isX ? s.a : s.b) : (isX ? s.c : s.d)) : 0, other = sel && sel !== 'Lk' ? (L ? (isX ? s.c : s.d) : (isX ? s.a : s.b)) : 0;
    if (sel === 'Lk') {
      const can = s.c % s.k === 0 && s.d % s.k === 0;
      h += btn(16, ay, 150, '去括号：' + s.k + ' 乘进去', rowTo(p, { a: s.k * s.a, b: s.k * s.b, k: 1 }, '去括号：' + s.k + ' 乘每一项'), true, s.k + ' 乘括号里的每一项：' + lhs(s) + ' = ' + LQ().side(s.k * s.a, s.k * s.b));
      h += btn(174, ay, 150, '去括号：只乘 x', rowTo(p, { a: s.k * s.a, k: 1 }, '只乘了 x，漏乘 ' + s.b), true, '只把 x 乘了 ' + s.k + '，后面的 ' + s.b + ' 没乘：两边不再相等', true);
      h += btn(332, ay, 120, '两边 ÷ ' + s.k, can ? rowTo(p, { c: s.c / s.k, d: s.d / s.k, k: 1 }, '两边同时除以 ' + s.k) : {}, can, can ? '两边同时除以 ' + s.k + '：括号外面的 ' + s.k + ' 没了' : '右边不能被 ' + s.k + ' 整除');
    } else if (sel && mine > 0) {
      const kx = isX ? 'a' : 'b', ky = isX ? 'c' : 'd', nm = (k) => (isX ? xs(k) : String(k));
      const both = (k) => stepTo(p, { [kx]: s[kx] - k, [ky]: s[ky] - k });
      const lone = (k) => stepTo(p, { [L ? kx : ky]: (L ? s[kx] : s[ky]) - k });
      let bx = 16;
      h += btn(bx, ay, 132, '两边都减 ' + nm(mine), both(mine), other >= mine, other >= mine ? '两边同时减去同一个：还相等' : '另一边不够减 ' + nm(mine) + '（这里没有负数）'); bx += 140;
      if (mine > 1) { h += btn(bx, ay, 116, '两边都减 ' + nm(1), both(1), other >= 1, other >= 1 ? '两边同时减去同一个：还相等' : '另一边没有可以减的'); bx += 124; }
      h += btn(bx, ay, 132, '只这边减 ' + nm(mine), lone(mine), true, '只动一边：两边不再相等', true); bx += 140;
      if (mv) h += btn(bx, ay, 130, '移到' + (L ? '右边' : '左边') + '（变号）', both(mine), other >= mine, '移项：' + nm(mine) + ' 移到另一边变成 −' + nm(mine) + '，就是两边都减 ' + nm(mine));
    } else h += K.text(16, ay + 17, s.k > 1 ? '点上面的括号，对它做一步' : '点上面一行里的一项，对它做一步', { size: 12, anchor: 'start', fill: '#4a5568' });
    // 两边 ÷ n
    const dy = ay + 34, divs = [];
    if (s.a + s.c > 0 && s.k === 1) for (let n = 2; n <= NMAX && divs.length < 3; n++) if ([s.a, s.b, s.c, s.d].every((v) => v % n === 0)) divs.push(n);
    divs.forEach((n, i) => { h += btn(16 + i * 112, dy, 104, '两边 ÷ ' + n, stepTo(p, { a: s.a / n, b: s.b / n, c: s.c / n, d: s.d / n }), true, '两边同时除以 ' + n + '：还相等'); });
    // 说一句
    const ny = dy + 52;
    if (!ok) h += K.text(16, ny, '两边不再相等：只动了一边。在另一边做同样的事，就又相等了。', { size: 13, anchor: 'start', weight: 700, fill: 'var(--bad)' });
    else if (sol !== null) h += K.text(16, ny, 'x = ' + sol + '，解出来了', { size: 14, anchor: 'start', weight: 700, fill: 'var(--good)' });
    const lm = mv && rows.length > 1 ? mvOf(rows[rows.length - 2], rows[rows.length - 1]) : null;
    if (lm) h += '<g data-read="1">' + K.text(16, ny + (ok && sol === null ? 0 : 20), lm.say, { size: 12, anchor: 'start', weight: 700, fill: lm.bad ? 'var(--bad)' : 'var(--blue)' }) + '</g>';
    const asks = asksOf(p);
    if (asks.length) h += RS().drawAsks(askY(p), asks, rowsOf(p).length > 1);
    return h;
  }

  const I = (lo, hi, d, label, o) => Object.assign({ type: 'int', label, default: d, min: lo, max: hi, write: true }, o || {});
  U.registerPack({
    id: 'eqstepbench', version: 1,
    types: {
      eqstepbench: {
        workspaceRole: 'none', handles: true, compactPorts: true, bench: true, essence: ['E4', 'E8'],
        label: '式子台', prefix: '式子', group: '关系', grades: [4, 9],
        alias: ['式子', '方程', '解方程', '等式的性质', '一步一步', '两边同时'],
        props: {
          // a、b、c、d 是出题人设的（或联动组摆的），孩子在卡片上点项做步子，不在属性面板里填：hidden
          a: I(0, NMAX, 2, '左边几个 x', { hidden: true }), b: I(0, NMAX, 3, '左边的数', { hidden: true }), c: I(0, NMAX, 0, '右边几个 x', { hidden: true }), d: I(0, NMAX, 11, '右边的数', { hidden: true }),
          x0: I(1, XMAX, 4, 'x 的真实值（出题人设）', { hidden: true }),
          sel: { type: 'text', label: '选中的项（自动）', default: '', write: true, hidden: true, view: true },   // view：只是界面上点中了哪一项，改它不进撤销（js/ui/app.js 的 tx）
          rows: { type: 'text', label: '每一行（自动记录）', default: '', write: true, hidden: true },
          ask: { type: 'text', label: '追问（题干|选项|*对的选项）', default: '', write: true, hidden: true },
          k: I(1, KMAX, 1, '左边括号外面乘几（1 是没有括号）', { hidden: true }),
          mv: { type: 'bool', label: '写成移项的样子（出题人开）', default: false, write: true, hidden: true },
          pick: { type: 'text', label: '追问选了第几个', default: '', write: true, hidden: true },
        },
        outputs: {
          solved: { dim: null, kind: 'num', label: 'x 是多少（解出来以后才有）' },
          stage: { dim: null, kind: 'num', label: '进度：0 还混着，1 x 和数分开了，2 解出来了' },
          okn: { dim: null, kind: 'num', label: '两边相等：1 是，0 否' },
          moves: { dim: null, kind: 'num', label: '写了几步' },
          xsides: { dim: null, kind: 'num', label: '几边有 x：2 两边都有，1 只在一边，0 没有' },
          eq: { dim: null, kind: 'eqn', label: '方程（左 = 右）' },
          q1: { dim: null, kind: 'num', label: '追问选了第几个' },
          brk: { dim: null, kind: 'num', label: '还有括号：1 是，0 否' },
        },
        icon: () => K.text(32, 22, '2x+3', { size: 13, weight: 700 }) + K.line(10, 28, 54, 28, { w: 1 }) + K.text(32, 44, '2x = 8', { size: 13, weight: 700, fill: 'var(--blue)' }),
        size: (e) => { const p = (e && e.props) || {}, asks = p.ask ? RS().parseAsk(p.ask, '', false) : []; return [W, (asks.length ? askY(p) + RS().asksH(asks) + 36 : askY(p) + 24) + (p.mv === true || p.mv === 1 ? 22 : 0)]; },   // 移项写法：最下面多一句“+5 移到右边，变成 −5”   // 按写了几行定高（最多 SHOW 行）：开场只有一行时不留大片空白；有追问时接在下面（+ 36：卡片标题栏 28 + 底下留 8）
        compute: (c) => {
          const s = st(c.props), ok = bal(s), sol = solvedOf(s), X = U.Poly.variable('x'), C = (n) => U.Poly.const(Q(n * s.k)), R = (n) => U.Poly.const(Q(n));
          const apart = s.k === 1 && ok && ((s.b === 0 && s.c === 0 && s.a > 0) || (s.d === 0 && s.a === 0 && s.c > 0));
          const o = { stage: num(sol !== null ? 2 : apart ? 1 : 0), okn: num(ok ? 1 : 0), moves: num(rowsOf(c.props).length - 1), xsides: num((s.a > 0 ? 1 : 0) + (s.c > 0 ? 1 : 0)),
            eq: U.val('eqn', U.Eqn.make(U.Poly.add(U.Poly.mul(C(s.a), X), C(s.b)), U.Poly.add(U.Poly.mul(R(s.c), X), R(s.d)), '=')), brk: num(s.k > 1 ? 1 : 0) };
          if (sol !== null) o.solved = num(sol);
          asksOf(c.props).forEach((a, i) => { if (a.pick) o['q' + (i + 1)] = num(a.pick); });
          return o;
        },
        badge: (c) => { const s = st(c.props), sol = solvedOf(s); return sol !== null ? 'x = ' + sol : bal(s) ? '相等' : '不相等'; },
        draw,
      },
    },
  });
  // 括号（2026-11-29）：联动组的 lineq 也认 k 了，k(ax + b) 原样进组；在这一台上点括号做的三步（去括号、只乘 x、两边 ÷ k）别的台跟着做
  U.Forms.adapt('lineq', 'eqstepbench', {
    toState: (p) => ({ k: Math.max(1, +p.k || 1), a: p.a, b: p.b, c: p.c, d: p.d }),
    fromState: (s, p, step) => { const k = s.k || 1; return step ? { a: s.a, b: s.b, c: s.c, d: s.d, x0: s.x0, k, rows: append(p, Object.assign({}, s, { k }), FORM().label(step)), sel: '' } : { a: s.a, b: s.b, c: s.c, d: s.d, x0: s.x0, k, rows: '', sel: '' }; },
    can: (s) => ((s.k || 1) > KMAX ? '式子台括号外面最多乘 ' + KMAX : [s.a, s.b, s.c, s.d].every((v) => v <= NMAX) && !(s.x0 > XMAX) ? null : '式子台里的数最多到 ' + NMAX),
  });
  U.EqStepBench = { st, rowsOf, append, stepTo, terms, mvOf, bal, txt };
})(typeof globalThis !== 'undefined' ? globalThis : window);
