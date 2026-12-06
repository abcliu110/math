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
  // 2026-12-05：括号外面的数 e（k(ax + b) + e）、右边的括号 m（m(cx + d)）、左边的数可以是负的（括号里的减号 k(x − 3)，去括号以后 2x − 6）
  // 2026-12-06（H3）：括号外面的 x（f：2(x + 3) + x）、右边括号外面的数（h：3(x − 1) + 4）、括号前面是负数（k < 0：15 − 2(x − 1)）、x 前面是减号（a、c < 0：5 − x）、右边减几（d < 0）
  const kOf = (p) => { const k = Math.max(-KMAX, Math.min(KMAX, Math.round(+p.k || 1))); return k || 1; };
  const st = (p) => ({ a: p.a, b: p.b, c: p.c, d: p.d, x0: p.x0, k: kOf(p), e: Math.max(0, +p.e || 0), m: Math.max(1, Math.min(KMAX, +p.m || 1)), f: Math.max(0, +p.f || 0), h: Math.max(0, +p.h || 0) });
  const key = (s) => [s.a, s.b, s.c, s.d].concat(s.k !== 1 || s.e || s.m > 1 || s.f || s.h ? [s.k] : []).concat(s.e || s.m > 1 || s.f || s.h ? [s.e || 0, s.m || 1] : []).concat(s.f || s.h ? [s.f || 0, s.h || 0] : []).join(',');
  const parseRows = (t) => String(t || '').split(';').filter(Boolean).map((r) => { const [n, label] = r.split('|'), a = n.split(',').map(Number); return [4, 5, 7, 9].includes(a.length) && a.every((v) => Number.isInteger(v)) ? { a: a[0], b: a[1], c: a[2], d: a[3], k: a[4] || 1, e: a[5] || 0, m: a[6] || 1, f: a[7] || 0, h: a[8] || 0, label: label || '' } : null; }).filter(Boolean);
  // 括号 k(ax + b) 时自己算相等、写式子；没有括号时和联动组的 lineq 一样
  const KMAX = 9;
  const bal = (s) => LQ().balanced(s);
  const solvedOf = (s) => LQ().solved(s);
  const lhs = (s) => LQ().left(s);
  const txt = (s) => LQ().text(s);
  // 移项写法（mv）：上一行 r0 到这一行 r1 是“两边都减去一项、正好消掉一边的这一项”，或者“挪过去”（不变号），写成移项的样子
  function mvOf(r0, r1) {
    if (!r0 || !LQ().plain(r0) || !LQ().plain(r1)) return null;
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
    r.push({ a: s.a, b: s.b, c: s.c, d: s.d, k: s.k || 1, e: s.e || 0, m: s.m || 1, f: s.f || 0, h: s.h || 0, label });
    return r.slice(-12).map((x) => key(x) + '|' + x.label).join(';');
  }
  // 做一步：新的状态 → 属性补丁（这一行写的话由 U.Forms 的步子表来，和联动组用的是同一句）。认不出、不合规矩的步子返回 {}（按钮是灰的）
  //   2026-12-05 起括号的几步（去括号、只乘 x、两边 ÷ k）也走这里，和联动组里别的台做的写法一样
  function stepTo(p, n) {
    const s0 = st(p), s = Object.assign({}, s0, n);
    if (FORM().check(s)) return {};
    const step = FORM().diff(s0, s);
    if (!step || step.why) return {};
    return { a: s.a, b: s.b, c: s.c, d: s.d, k: s.k, e: s.e, m: s.m, f: s.f, h: s.h, rows: append(p, s, FORM().label(step)), sel: '' };
  }
  // 两边同时除以 n：括号外面乘的数能除就除它（括号里不动，括号外面的 x、数也除），没有括号的一边每一项都除；乘的数除到 1 时外面的并进括号里
  function divBy(s, n) {
    const o = {};
    if (s.k !== 1) { if (s.k % n || s.e % n || s.f % n) return null; if (s.k / n !== 1) Object.assign(o, { k: s.k / n, e: s.e / n, f: s.f / n }); else Object.assign(o, { k: 1, e: 0, f: 0, a: s.a + s.f / n, b: s.b + s.e / n }); }
    else { if (s.a % n || s.b % n) return null; Object.assign(o, { a: s.a / n, b: s.b / n }); }
    if (s.m > 1) { if (s.m % n || s.h % n) return null; if (s.m / n > 1) Object.assign(o, { m: s.m / n, h: s.h / n }); else Object.assign(o, { m: 1, h: 0, d: s.d + s.h / n }); }
    else { if (s.c % n || s.d % n) return null; Object.assign(o, { c: s.c / n, d: s.d / n }); }
    return o;
  }
  const has = (o) => Object.keys(o).length > 0;
  const xs = (k) => (k === 1 ? 'x' : k + 'x');
  // 一行式子拆成可点的几项：[{ id, tx }]，id 是 Lx/Lc/Rx/Rc（0 的项不出现，除非这一边什么都没有）
  //   括号是一整项（Lk、Rk），括号外面的数是 Le；左边的数是负的时前面写“−”，这一项是 Lc（neg）
  //   2026-12-06：括号外面的 x 是 Lf、右边括号外面的数是 Rh；x 前面是减号（5 − x）时这一项是 Lx（neg），写在数的后面；括号前面是负数时写成 15 − 2(x − 1)
  function terms(s) {
    const side = (x, c, L) => {
      if (x < 0) {   // 5 − x、−2x − 6、−x
        const t = c > 0 ? [{ id: L + 'c', tx: String(c) }] : [];
        t.push({ tx: '−' }, { id: L + 'x', tx: xs(-x), neg: true });
        if (c < 0) t.push({ tx: '−' }, { id: L + 'c', tx: String(-c), neg: true });
        return t;
      }
      const t = []; if (x) t.push({ id: L + 'x', tx: xs(x) }); if (c > 0 || (!x && c >= 0)) t.push({ tx: '+' }, { id: L + 'c', tx: String(c), zero: !c }); if (c < 0) t.push({ tx: '−' }, { id: L + 'c', tx: String(-c), neg: true }); return t[0] && t[0].tx === '+' && !t[0].id ? t.slice(1) : t;
    };
    const S = LQ().side, out = [], br = (k, x, c) => (k === 1 || k === -1 ? '' : Math.abs(k)) + '(' + S(x, c) + ')';
    if (s.k > 1) { out.push({ id: 'Lk', tx: br(s.k, s.a, s.b) }); if (s.f) out.push({ tx: '+' }, { id: 'Lf', tx: xs(s.f) }); if (s.e) out.push({ tx: '+' }, { id: 'Le', tx: String(s.e) }); }
    else if (s.k < 0) {   // 括号外面的写在前面：x + 15 − 2(x − 1)；前面什么都没有时括号写成 −2(x − 1)
      if (s.f) out.push({ id: 'Lf', tx: xs(s.f) });
      if (s.e) { if (s.f) out.push({ tx: '+' }); out.push({ id: 'Le', tx: String(s.e) }); }
      if (out.length) out.push({ tx: '−' }, { id: 'Lk', tx: br(s.k, s.a, s.b) }); else out.push({ id: 'Lk', tx: '−' + br(s.k, s.a, s.b) });
    } else out.push(...side(s.a, s.b, 'L'));
    out.push({ tx: bal(s) ? '=' : '≠', eq: true });
    if (s.m > 1) { out.push({ id: 'Rk', tx: br(s.m, s.c, s.d) }); if (s.h) out.push({ tx: '+' }, { id: 'Rh', tx: String(s.h) }); }
    else out.push(...side(s.c, s.d, 'R').map((t) => (s.k !== 1 && t.id ? { tx: t.tx } : t)));   // 左边有括号时右边的项不能点（和以前一样）
    return out;
  }
  // 括号外面（没有括号的一边就是整边）的一项对应哪个数，另一边同一类（x 或数）的是哪个（右边有括号时右边没有 x 这一项：null）
  const outer = (s, id) => {
    const isX = id === 'Lx' || id === 'Lf' || id === 'Rx', L = id[0] === 'L';
    const me = { Lx: 'a', Lc: 'b', Lf: 'f', Le: 'e', Rx: 'c', Rc: 'd', Rh: 'h' }[id];
    const lk = isX ? (s.k !== 1 ? 'f' : 'a') : (s.k !== 1 ? 'e' : 'b'), rk = isX ? (s.m > 1 ? null : 'c') : (s.m > 1 ? 'h' : 'd');
    return { me, ot: L ? rk : lk, isX, L };
  };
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
    const ids = terms(s).filter((t) => t.id && !t.zero).map((t) => t.id), sel = ids.includes(p.sel) ? p.sel : '';
    const S = LQ().side, neg = (v) => (v < 0 ? '−' + -v : String(v));
    const O = sel && sel[1] !== 'k' ? outer(s, sel) : null, mine = O ? s[O.me] : 0, other = O && O.ot ? s[O.ot] : 0;
    if (sel === 'Lk' || sel === 'Rk') {
      // 去括号：k 乘括号里的每一项，括号外面的 x、数不乘、并进去；只乘 x（漏乘）；两边 ÷ k（k 是负数时不给：这里不除以负数）
      const R = sel === 'Rk', k = R ? s.m : s.k, ia = R ? s.c : s.a, ib = R ? s.d : s.b;
      const ex = stepTo(p, R ? { m: 1, h: 0, c: k * ia, d: k * ib + s.h } : { k: 1, e: 0, f: 0, a: k * ia + s.f, b: k * ib + s.e });
      // 漏乘：括号里先写 x 的（x − 3）只乘了 x；先写数的（5 − x）只乘了数
      const nx = ia < 0, bad = stepTo(p, R ? (nx ? { m: 1, h: 0, c: ia, d: k * ib + s.h } : { m: 1, h: 0, c: k * ia, d: ib + s.h }) : (nx ? { k: 1, e: 0, f: 0, a: ia + s.f, b: k * ib + s.e } : { k: 1, e: 0, f: 0, a: k * ia + s.f, b: ib + s.e }));
      h += btn(16, ay, 150, '去括号：' + neg(k) + ' 乘进去', ex, has(ex), neg(k) + ' 乘括号里的每一项：' + (k === -1 ? '−' : neg(k)) + '(' + S(ia, ib) + ') = ' + S(k * ia, k * ib));
      if (ib && nx) h += btn(174, ay, 150, '去括号：只乘 ' + ib, bad, has(bad), '只把 ' + ib + ' 乘了 ' + neg(k) + '，后面的 −' + xs(-ia) + ' 没乘：两边不再相等', true);
      else if (ib) h += btn(174, ay, 150, '去括号：只乘 x', bad, has(bad), '只把 x 乘了 ' + neg(k) + '，后面的 ' + neg(ib) + ' 没乘：两边不再相等', true);
      if (k > 1) { const dv = divBy(s, k), dp = dv ? stepTo(p, dv) : {}; h += btn(332, ay, 120, '两边 ÷ ' + k, dp, has(dp), has(dp) ? '两边同时除以 ' + k + '：括号外面的 ' + k + ' 没了' : (R ? '左边' : '右边') + '不能被 ' + k + ' 整除'); }
    } else if (O && mine < 0) {   // 减几、减几个 x（2x − 6、15 − 3x）：两边都加回来
      const v = -mine, nm = O.isX ? xs(v) : String(v), both = O.ot ? stepTo(p, { [O.me]: 0, [O.ot]: s[O.ot] + v }) : {}, lone = stepTo(p, { [O.me]: 0 });
      h += btn(16, ay, 132, '两边都加 ' + nm, both, has(both), has(both) ? '两边同时加上同一个：还相等，' + (O.L ? '左边' : '右边') + '的 −' + nm + ' 没了' : (O.L ? '右边' : '左边') + '还有括号：先去括号');
      h += btn(156, ay, 132, '只这边加 ' + nm, lone, has(lone), '只动一边：两边不再相等', true);
    } else if (O && mine > 0) {   // 两边都减、只这边减（括号外面的 x、数也一样）
      const nm = (k) => (O.isX ? xs(k) : String(k));
      const both = (k) => (O.ot ? stepTo(p, { [O.me]: mine - k, [O.ot]: other - k }) : {});
      const lone = (k) => stepTo(p, { [O.me]: mine - k });
      let bx = 16;
      const b1 = both(mine), b2 = both(1), why = !O.ot ? (O.L ? '右边' : '左边') + '还有括号：先去括号' : '另一边不够减 ' + nm(mine) + '（这里没有负数）';
      h += btn(bx, ay, 132, '两边都减 ' + nm(mine), b1, other >= mine && has(b1), other >= mine && has(b1) ? '两边同时减去同一个：还相等' : why); bx += 140;
      if (mine > 1) { h += btn(bx, ay, 116, '两边都减 ' + nm(1), b2, other >= 1 && has(b2), other >= 1 && has(b2) ? '两边同时减去同一个：还相等' : !O.ot ? why : '另一边没有可以减的'); bx += 124; }
      h += btn(bx, ay, 132, '只这边减 ' + nm(mine), lone(mine), true, '只动一边：两边不再相等', true); bx += 140;
      if (mv && LQ().plain(s)) h += btn(bx, ay, 130, '移到' + (O.L ? '右边' : '左边') + '（变号）', b1, other >= mine, '移项：' + nm(mine) + ' 移到另一边变成 −' + nm(mine) + '，就是两边都减 ' + nm(mine));
    } else h += K.text(16, ay + 17, s.k !== 1 || s.m > 1 ? '点上面的括号，对它做一步' : '点上面一行里的一项，对它做一步', { size: 12, anchor: 'start', fill: '#4a5568' });
    // 两边 ÷ n
    const dy = ay + 34, divs = [];
    if ((s.a || s.c) && LQ().plain(s) && s.b >= 0 && s.d >= 0) for (let n = 2; n <= NMAX && divs.length < 3; n++) if ([s.a, s.b, s.c, s.d].every((v) => v % n === 0)) divs.push(n);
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
          a: I(-NMAX, NMAX, 2, '左边几个 x（负的是减几个 x）', { hidden: true, qmin: 0 }), b: I(-NMAX, NMAX, 3, '左边的数（负的是减几）', { hidden: true, qmin: 0 }), c: I(-NMAX, NMAX, 0, '右边几个 x（负的是减几个 x）', { hidden: true, qmin: 0 }), d: I(-NMAX, NMAX, 11, '右边的数（负的是减几）', { hidden: true, qmin: 0 }),
          x0: I(1, XMAX, 4, 'x 的真实值（出题人设）', { hidden: true }),
          sel: { type: 'text', label: '选中的项（自动）', default: '', write: true, hidden: true, view: true },   // view：只是界面上点中了哪一项，改它不进撤销（js/ui/app.js 的 tx）
          rows: { type: 'text', label: '每一行（自动记录）', default: '', write: true, hidden: true },
          ask: { type: 'text', label: '追问（题干|选项|*对的选项）', default: '', write: true, hidden: true },
          k: I(-KMAX, KMAX, 1, '左边括号外面乘几（1 是没有括号，负的是减去几组）', { hidden: true, qmin: 1 }),
          e: I(0, NMAX, 0, '左边括号外面再加几', { hidden: true }), m: I(1, KMAX, 1, '右边括号外面乘几（1 是没有括号）', { hidden: true }),
          f: I(0, NMAX, 0, '左边括号外面还有几个 x', { hidden: true }), h: I(0, NMAX, 0, '右边括号外面再加几', { hidden: true }),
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
          const s = st(c.props), ok = bal(s), sol = solvedOf(s), X = U.Poly.variable('x'), C = (n) => U.Poly.const(Q(n)), f = LQ().flat(s);
          const apart = LQ().plain(s) && ok && ((s.b === 0 && s.c === 0 && s.a > 0) || (s.d === 0 && s.a === 0 && s.c > 0));
          const o = { stage: num(sol !== null ? 2 : apart ? 1 : 0), okn: num(ok ? 1 : 0), moves: num(rowsOf(c.props).length - 1), xsides: num((f[0] ? 1 : 0) + (f[2] ? 1 : 0)),
            eq: U.val('eqn', U.Eqn.make(U.Poly.add(U.Poly.mul(C(f[0]), X), C(f[1])), U.Poly.add(U.Poly.mul(C(f[2]), X), C(f[3])), '=')), brk: num(s.k !== 1 || s.m > 1 ? 1 : 0) };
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
    // 2026-12-05：括号外面的数 e、右边的括号 m、左边减几也原样进组（e、m 是默认值时不写，和以前读出来的一样）
    //   2026-12-06：括号外面的 x（f）、右边括号外面的数（h）、k 是负数、x 前面是减号也原样进组（wide：认这些写法）
    wide: true,
    toState: (p) => Object.assign({ k: kOf(p), a: p.a, b: p.b, c: p.c, d: p.d }, +p.e ? { e: +p.e } : {}, +p.m > 1 ? { m: +p.m } : {}, +p.f ? { f: +p.f } : {}, +p.h ? { h: +p.h } : {}),
    fromState: (s, p, step) => { const k = s.k || 1, e = s.e || 0, m = s.m || 1, f = s.f || 0, h = s.h || 0; return step ? { a: s.a, b: s.b, c: s.c, d: s.d, x0: s.x0, k, e, m, f, h, rows: append(p, Object.assign({}, s, { k, e, m, f, h }), FORM().label(step)), sel: '' } : { a: s.a, b: s.b, c: s.c, d: s.d, x0: s.x0, k, e, m, f, h, rows: '', sel: '' }; },
    can: (s) => (Math.abs(s.k || 1) > KMAX || (s.m || 1) > KMAX ? '式子台括号外面最多乘 ' + KMAX : [s.a, s.b, s.c, s.d, s.e || 0, s.f || 0, s.h || 0].every((v) => Math.abs(v) <= NMAX) && !(s.x0 > XMAX) ? null : '式子台里的数最多到 ' + NMAX),
  });
  U.EqStepBench = { st, rowsOf, append, stepTo, terms, mvOf, bal, txt };
})(typeof globalThis !== 'undefined' ? globalThis : window);
