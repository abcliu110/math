/* 器材包 tapebench：线段图（和差倍）。两条线段，上面是甲，下面是乙。
 * 每条线段由“一样长的段”和“多出来的一截”拼成：甲是乙的 3 倍，就是甲 3 段、乙 1 段；甲比乙多 6，就是甲 1 段加一截 6、乙 1 段。
 * 全部在图上直接动手：
 *   - 点线段旁边的 + 和 −：加一段、去一段（搭出“几倍”）。
 *   - 拖第一段的右端：改一段有多长。所有的段一起变长变短，因为它们一样长。
 *   - 右上角写着目标（一共要多少，或者相差要多少）和现在是多少；对上了就标绿。
 *   - 下面“合起来看”把同样长的段排成一排：4 段 = 48，或者 2 段 + 6 = 30。这一行只摆出关系，不替你算。
 * 能做的题：和倍、差倍、和差、年龄问题、“几倍多几”。
 * 和天平、式子连成一组时（等式模式，U.Forms 的 lineq，docs/essence-forms.md）：上面一条是等式左边 a 段 x + 一截 b，下面一条是右边 c 段 x + 一截 d。
 *   一段 x 按藏着的真实值画（真实长短，平的时候两条右端对齐），段上只写 x；没有目标那一行，一段的长不能拖。
 *   拖每条右端那一截的把手往左 k 格：剪掉 k。“两条一起剪：开”时另一条同时剪 k；关掉就只剪这一条（两条对不齐）。
 *   下面的按钮是快捷方式：两条都剪掉 1、两条都剪掉一段 x、两条都平分成 n 份留一份。
 *   2026-11-29：左端也有把手，往右拖 k 格 = 从左端剪掉 k（剪着时那条往右挪画，右端不动；和从右端剪是同一步：两边同时减 k）。
 *   括号（属性 kq，联动组 lineq 的 k）：上面一条是 kq 组一样的“ka 段 x 和一截 ea”，每组套紫色虚线框；没有剪的把手，按钮是“打开括号：几组排在一起”“两条都平分成 kq 份留一份”。
 *   2026-12-05：括号外面还有一截 eo（k(ax + b) + e，接在几组后面）；下面一条也能是 kr 组（右边的括号 m(cx + d)）；
 *     括号里的减号 k(x − 3)：每组画成一段“x − 3”（比 x 短 3）；去括号以后 2x − 6 是两段 x、最后剪掉 6（红虚线框），按钮“两条都接上 6”。
 * 这一版的边界（如实写）：只有两条线段；每条最多 12 段；一段的长是 1 到 9999 的整数，多出来的一截 −9999 到 9999（2026-11-27 起；以前 8 段、40、60）；
 *   按真实比例画：最长的一条占满 440 像素，有目标时比例尺也放得下对上目标的线段；一段不到 4 像素也画 4 像素宽，段里写不下的数写在线段上面；
 *   一像素不到一个单位时，拖一段的长度按 2、5、10……取整，旁边出 ±1、±10 微调按钮。多出来的一截由出题人给，学生不能拖；“几倍少几”的少的那一截画成从最后一段里剪掉的虚线框。 */
(function (G) {
  'use strict';
  const U = G.U, Q = U.Q, K = U.kit;
  const num = (n) => U.val('num', Q(n), { dim: null });
  const W = 700, X0 = 84, SPAN = 440, YA = 92, YB = 152, BH = 28, KMAX = 12, UMAX = 9999, EMAX = 9999, MINSEG = 4, KQMAX = 6;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  function model(p) {
    const q = eqm(p), kmin = q ? -KMAX : 0;   // 等式模式里段数可以是负的（2026-12-06：15 − 3x，剪掉几段 x）
    const ka = clamp(p.ka, kmin, KMAX) - (q ? clamp(Math.round(+p.xa || 0), 0, KMAX) : 0), kb = clamp(p.kb, kmin, KMAX) - (q ? clamp(Math.round(+p.xb || 0), 0, KMAX) : 0), u = clamp(p.u, 1, UMAX), ea = clamp(p.ea, -EMAX, EMAX), eb = clamp(p.eb, -EMAX, EMAX);
    const kq = q ? clamp(Math.round(+p.kq || 1), -KQMAX, KQMAX) || 1 : 1;   // 等式模式的括号：上面一条是 kq 组一样的“ka 段 x 和一截 ea”（负的：剪掉几组，2026-12-06）
    const eo = q ? clamp(Math.round(+p.eo || 0), 0, EMAX) : 0, kr = q ? clamp(Math.round(+p.kr || 1), 1, KQMAX) : 1;   // 括号外面的一截、下面一条几组（2026-12-05）
    const fo = q ? clamp(Math.round(+p.fo || 0), 0, KMAX) : 0, ho = q ? clamp(Math.round(+p.ho || 0), 0, EMAX) : 0;   // 上面括号外面还有几段 x、下面几组后面再接一截（2026-12-06）
    const a = kq * (ka * u + ea) + fo * u + eo, b = kr * (kb * u + eb) + ho, sum = a + b, diff = Math.abs(a - b), tk = p.tk, tv = p.tv;
    const cur = tk === 0 ? sum : tk === 1 ? diff : null, hit = cur !== null && cur === tv ? 1 : 0;
    return { ka, kb, u, ea, eb, kq, eo, kr, fo, ho, a, b, sum, diff, tk, tv, cur, hit };
  }
  // 按真实比例画（2026-11-27）：长短和数成比例；一段太短（不到 MINSEG 像素）也画 MINSEG 宽，数写在上面。
  // 有目标（一共 / 相差）时，比例尺也要放得下“对上目标”时的线段，所以拖一段的长度时比例尺不变、拖得到（不露答案：只影响比例尺）
  const pw = (v, sc) => (v > 0 ? Math.max(v * sc, MINSEG) : 0);
  const barPx = (m, sc, k, e) => Math.max(k, 0) * pw(m.u, sc) + pw(Math.max(e, 0), sc);
  // 一条画完以后右端在哪（剪掉的一截、剪掉的几段 x 都算上）
  const endPx = (m, sc, k, e) => Math.max(0, barPx(m, sc, k, e) - (e < 0 ? -e * sc : 0) - (k < 0 ? -k * pw(m.u, sc) : 0));
  function need(m) {
    let u = 0;
    if (m.tk === 0 && m.ka + m.kb > 0) u = (m.tv - m.ea - m.eb) / (m.ka + m.kb);
    else if (m.tk === 1 && m.ka !== m.kb) { const D = m.ka - m.kb, e = m.ea - m.eb; u = Math.max((m.tv - e) / D, (-m.tv - e) / D); }
    return u > 0 ? Math.max(m.ka * u + Math.max(m.ea, 0), m.kb * u + Math.max(m.eb, 0)) : 0;
  }
  function scaleOf(m) {   // 少的一截是从整段里剪掉的，整段要画得下
    let sc = Math.min(14, SPAN / Math.max(Math.max(m.ka, 0) * m.u + Math.max(m.ea, 0), Math.max(m.kb, 0) * m.u + Math.max(m.eb, 0), m.a, m.b, need(m) * 1.1, 1));
    for (let i = 0; i < 6; i++) { const px = Math.max(barPx(m, sc, m.ka, m.ea), barPx(m, sc, m.kb, m.eb)); if (px <= SPAN + 0.5) break; sc *= Math.max(0.5, (SPAN - 2 * MINSEG) / px); }
    return sc;
  }
  // 拖一段的长度时取整的步长：比例尺小于 1 像素一个单位时，按 2、5、10……取整（再用旁边的 ±1、±10 微调）
  const grainOf = (sc) => (sc >= 1 ? 1 : K.big.grain(sc, 3));
  const eqm = (p) => p.eqm === true || p.eqm === 1;
  const cut2 = (p) => p.cut2 !== false && p.cut2 !== 0;
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  function plan(p0, gid, q) {
    const m0 = model(p0), sc = scaleOf(m0);
    if (gid === 'u') return { patch: { u: clamp(K.big.snap((q.x - X0) / sc, grainOf(sc)), 1, UMAX) }, sc };
    // 等式模式：拖一条右端那一截往左 k 格 = 剪掉 k（两条一起剪时另一条也剪 k，另一条不够剪就剪到它没有为止）
    if (gid === 'cb' || gid === 'cd') {
      const top = gid === 'cb', k0 = top ? m0.ka : m0.kb, e = top ? m0.ea : m0.eb, o = top ? m0.eb : m0.ea, both = cut2(p0);
      let k = clamp(Math.round((X0 + barPx(m0, sc, k0, e) - q.x) / sc), 0, Math.max(0, e));
      if (both) k = Math.min(k, Math.max(0, o));
      const patch = top ? { ea: e - k } : { eb: e - k };
      if (both) Object.assign(patch, top ? { eb: o - k } : { ea: o - k });
      return { patch, sc, k, both };
    }
    // 等式模式：拖一条左端的把手往右 k 格 = 从左端剪掉 k（2026-11-29）。剪掉的长度一样，所以和从右端剪是同一步：两边同时减 k
    if (gid === 'lb' || gid === 'ld') {
      const top = gid === 'lb', e = top ? m0.ea : m0.eb, o = top ? m0.eb : m0.ea, both = cut2(p0);
      let k = clamp(Math.round((q.x - X0) / sc), 0, Math.max(0, e));
      if (both) k = Math.min(k, Math.max(0, o));
      const patch = top ? { ea: e - k } : { eb: e - k };
      if (both) Object.assign(patch, top ? { eb: o - k } : { ea: o - k });
      return { patch, sc, k, both, left: true, top };
    }
    return { patch: {}, sc };
  }
  const fitW = (tx) => Math.max(20, String(tx).length * 7 + 4);   // 段里写得下这个数要多宽
  const seg = (x, y, w, tx, kind) => K.rect(x, y, w, BH, { fill: kind === 'x' ? '#fde9d2' : '#cfe0f5', stroke: 'var(--ink)', r: 2, w: 1.4 }) + (w >= fitW(tx) && tx ? K.text(x + w / 2, y + BH / 2 + 5, tx, { size: 12, weight: 700 }) : '');
  const pm = (x, y, label, patch, on, tip) => '<g' + (on ? ' data-pick-set="' + encodeURIComponent(JSON.stringify(patch)) + '" style="cursor:pointer"' : ' opacity="0.35"') + '><title>' + K.esc(tip) + '</title>' +
    K.circle(x, y, 10, { fill: '#fff', stroke: on ? 'var(--blue)' : '#8a94a8', w: 1.5 }) + K.text(x, y + 5, label, { size: 15, weight: 700 }) + '</g>';

  const btn = (x, y, w, label, patch, on, tip) => '<g' + (on ? ' data-pick-set="' + encodeURIComponent(JSON.stringify(patch)) + '" style="cursor:pointer"' : ' opacity="0.4"') + '><title>' + K.esc(tip) + '</title>' +
    K.rect(x, y, w, 26, { fill: '#fff', stroke: on ? 'var(--blue)' : '#8a94a8', r: 8, w: 1.6 }) + K.text(x + w / 2, y + 17, label, { size: 12, weight: 700 }) + '</g>';
  // 剪掉的几段 x 存在 xa、xb（属性 ka、kb 只能是 0 以上：操场找规律按 ka 的范围扫，不能有负的）；按钮的补丁里 ka、kb 是负的就改写成 xa、xb
  const kx = (m, o) => { if (!o) return o; const r = Object.assign({}, o); for (const [k, x, cur] of [['ka', 'xa', m.ka], ['kb', 'xb', m.kb]]) if (k in r) { if (r[k] < 0) { r[x] = -r[k]; r[k] = 0; } else if (cur < 0) r[x] = 0; } return r; };
  const lqOf = (m) => ({ k: m.kq, a: m.ka, b: m.ea, c: m.kb, d: m.eb, x0: m.u, e: m.eo, m: m.kr, f: m.fo, h: m.ho });
  const sideTx = (k, e) => (k > 0 ? k + ' 段 x' : '') + (e > 0 ? (k > 0 ? ' 和一截 ' : '一截 ') + e : e < 0 ? '、剪掉 ' + -e : '') + (k < 0 ? '、剪掉 ' + -k + ' 段 x' : '') + (!k && !e ? '0' : '');
  // 剪掉的一截（红虚线框）：从 x 往左画 w 宽，写 tx
  const cutBox = (x, y, w, tx, tag) => '<g data-minus="' + (tag || 1) + '"><rect x="' + x + '" y="' + (y - 3) + '" width="' + w + '" height="' + (BH + 6) + '" fill="#fde2e0" fill-opacity="0.85" stroke="var(--bad)" stroke-dasharray="4 3" stroke-width="1.4"/>' + (w >= fitW(tx) ? K.text(x + w / 2, y + BH / 2 + 5, tx, { size: 12, weight: 700, fill: 'var(--bad)' }) : '') + '</g>';
  // 等式模式（联动组里）：段上写 x 不写数；没有目标那一行；一段的长不能拖；拖右端剪掉一截
  function drawEq(c) {
    if (model(c.props).kq !== 1 || model(c.props).kr > 1 || model(c.props).ho) return drawEqK(c);
    const p = c.props, m = model(p), na = p.na || '左边', nb = p.nb || '右边', both = cut2(p);
    const dg = c.drag ? plan(c.drag.p0, c.drag.grip, c.drag) : null, sc = dg ? dg.sc : scaleOf(m), m0 = c.drag ? model(c.drag.p0) : null;
    const ok = m.a === m.b, sol = U.Forms.LQ.solved(lqOf(m));
    // 从左端剪（拖左端的把手）：剪着的那条往右挪 k 格画，右端不动，左边空出来的那一截画成虚线框
    const lcut = (top) => (dg && dg.left && dg.k && (dg.top === top || dg.both) ? dg.k : 0);
    let s = '';
    const btn2 = (x, y, w, l, patch, on, tip) => btn(x, y, w, l, kx(m, patch), on, tip);
    const bar = (y, k, e, k0, e0, name, lk) => {
      let x = X0 + lk * sc, h = K.text(X0 - 12, y + BH / 2 + 5, name, { size: 14, weight: 700, anchor: 'end' });
      if (lk) h += '<rect data-cut="1" x="' + X0 + '" y="' + (y - 3) + '" width="' + lk * sc + '" height="' + (BH + 6) + '" fill="none" stroke="var(--blue)" stroke-dasharray="4 3" stroke-width="1.6"/>' + K.text(X0 + lk * sc / 2, y - 7, '剪掉 ' + lk, { size: 11, weight: 700, fill: 'var(--blue)' });
      for (let i = 0; i < k; i++) { h += seg(x, y, pw(m.u, sc), 'x', 'u'); x += pw(m.u, sc); }
      if (e > 0) { h += seg(x, y, pw(e, sc), String(e), 'x'); x += pw(e, sc); }
      if (e < 0) { const w = Math.min(-e * sc, x - X0); x -= w; h += '<g data-minus="1"><rect x="' + x + '" y="' + (y - 3) + '" width="' + w + '" height="' + (BH + 6) + '" fill="#fde2e0" fill-opacity="0.85" stroke="var(--bad)" stroke-dasharray="4 3" stroke-width="1.4"/>' + (w >= 20 ? K.text(x + w / 2, y + BH / 2 + 5, '−' + -e, { size: 12, weight: 700, fill: 'var(--bad)' }) : '') + '</g>'; }   // 减几（2026-12-05）：从最后一段 x 里剪掉
      for (let i = 0; i < -k; i++) { const w = Math.min(pw(m.u, sc), x - X0); x -= w; h += cutBox(x, y, w, '−x', 'x'); }   // 减几段 x（2026-12-06，15 − 3x）：从右端一段一段剪掉
      if (!k && e <= 0) h += K.text(X0 + 6, y + BH / 2 + 5, '0', { size: 12, anchor: 'start', fill: '#8a94a8' });
      if (m0 && !(dg && dg.left)) {   // 正在拖：剪掉的那一截画成虚线框，看得见变短了多少
        const end0 = X0 + barPx(m0, sc, k0, e0);
        if (end0 > x + 0.5) h += '<rect data-cut="1" x="' + x + '" y="' + (y - 3) + '" width="' + (end0 - x) + '" height="' + (BH + 6) + '" fill="none" stroke="var(--blue)" stroke-dasharray="4 3" stroke-width="1.6"/>' + K.text((x + end0) / 2, y - 7, '剪掉 ' + Math.round((end0 - x) / sc), { size: 11, weight: 700, fill: 'var(--blue)' });
      }
      return { h, end: x };
    };
    const A = bar(YA, m.ka, m.ea, m0 ? m0.ka : 0, m0 ? m0.ea : 0, na, lcut(true)), B = bar(YB, m.kb, m.eb, m0 ? m0.kb : 0, m0 ? m0.eb : 0, nb, lcut(false));
    s += A.h + B.h;
    // 联动组里别的台刚做了一步（c.flash，见 js/ui/stage-forms.js）：剪掉的那一截画虚线框，接上的那一截画亮框
    if (c.flash && !m0) {
      const o = c.flash.s0, end0 = (k, e) => Math.min(W - 6, X0 + endPx(m, sc, k, e));
      let f = '';
      for (const [y, x1, x0] of [[YA, A.end, end0(o.a, o.b)], [YB, B.end, end0(o.c, o.d)]]) {
        if (x0 > x1 + 0.5) f += K.rect(x1, y - 3, x0 - x1, BH + 6, { stroke: 'var(--blue)', r: 2, w: 1.8, dash: '4 3' }) + K.text((x1 + x0) / 2, y - 7, '剪掉', { size: 11, weight: 700, fill: 'var(--blue)' });
        else if (x1 > x0 + 0.5) f += K.rect(x0, y - 3, x1 - x0, BH + 6, { stroke: 'var(--blue)', r: 2, w: 3 });
      }
      s += K.flash(c.flash, f);
    }
    // 对不齐：差的那一截。两边 x 的段数一样时差多少看得出来；不一样时差多少要用到 x 的真实值，不写数（不泄露答案）
    if (!ok) { const lo = Math.min(A.end, B.end), hi = Math.max(A.end, B.end), y = m.a > m.b ? YB : YA; s += '<g data-gap="1">' + '<rect x="' + lo + '" y="' + (y + 4) + '" width="' + (hi - lo) + '" height="' + (BH - 8) + '" fill="#fde2e0" fill-opacity="0.6" stroke="var(--bad)" stroke-dasharray="4 3"/>' + K.text(hi - lo >= 34 ? (lo + hi) / 2 : hi + 4, y + BH / 2 + 4, m.ka === m.kb ? '差 ' + m.diff : '差一截', { size: 11, weight: 700, fill: 'var(--bad)', anchor: hi - lo >= 34 ? 'middle' : 'start' }) + '</g>'; }
    s += K.text(20, 28, na + '：' + sideTx(m.ka, m.ea) + '　' + nb + '：' + sideTx(m.kb, m.eb) + '　每一段 x 一样长', { size: 14, weight: 700, anchor: 'start' });
    let say = '两条一样长：左边 = 右边', fill = 'var(--good)';
    if (dg && dg.k) { say = dg.both ? (dg.left ? '两条左端一起剪掉 ' + dg.k + '：还是一样长（和从右端剪一样）' : '两条一起剪掉 ' + dg.k + '：还是一样长') : '只剪这一条：两条要对不齐了'; fill = dg.both ? 'var(--blue)' : 'var(--bad)'; }
    else if (!ok) { say = '两条不一样长了：只剪了一条。另一条也剪掉同样长，就又对齐了'; fill = 'var(--bad)'; }
    else if (sol !== null) say = '一段 x 和 ' + sol + ' 一样长：x = ' + sol + '，解出来了';
    s += '<g data-read="1">' + K.text(20, 54, say, { size: 13, weight: 700, anchor: 'start', fill }) + '</g>';
    // 两条一起剪：开 / 关；两条一起做的快捷按钮
    const by = 204, n = m.ka + m.kb > 0 ? [m.ka, m.ea, m.kb, m.eb].reduce((g, v) => gcd(g, v), 0) : 0;
    s += '<g data-pick-set="' + encodeURIComponent(JSON.stringify({ cut2: !both })) + '" style="cursor:pointer"><title>' + (both ? '现在两条一起剪：拖一条的右端，另一条同时剪掉一样长。点一下关掉。' : '现在只剪一条：两条会对不齐。点一下打开。') + '</title>' +
      K.rect(20, by, 150, 26, { fill: both ? 'var(--blue)' : '#fff', stroke: 'var(--blue)', r: 13, w: 1.6 }) + K.text(95, by + 17, both ? '两条一起剪：开' : '两条一起剪：关', { size: 12, weight: 700, fill: both ? '#fff' : 'var(--ink)' }) + '</g>';
    if (m.ea < 0) s += btn2(182, by, 116, '两条都接上 ' + -m.ea, { ea: 0, eb: m.eb - m.ea }, m.eb - m.ea <= EMAX, '两条右端各接上 ' + -m.ea + '：上面剪掉的补回来，还一样长');
    else if (m.eb < 0) s += btn2(182, by, 116, '两条都接上 ' + -m.eb, { eb: 0, ea: m.ea - m.eb }, m.ea - m.eb <= EMAX, '两条右端各接上 ' + -m.eb + '：下面剪掉的补回来，还一样长');
    else s += btn2(182, by, 116, '两条都剪掉 1', { ea: m.ea - 1, eb: m.eb - 1 }, m.ea >= 1 && m.eb >= 1, '两条右端各剪掉 1：还一样长');
    if (m.ka < 0 || m.kb < 0) { const v = -Math.min(m.ka, m.kb), top = m.ka < 0; s += btn2(306, by, 150, '两条都接上 ' + v + ' 段 x', top ? { ka: 0, kb: m.kb + v } : { kb: 0, ka: m.ka + v }, (top ? m.kb : m.ka) + v <= KMAX, '两条右端各接上 ' + v + ' 段 x：' + (top ? '上面' : '下面') + '剪掉的 x 补回来，还一样长'); }   // 2026-12-06
    else s += btn2(306, by, 150, '两条都剪掉一段 x', { ka: m.ka - 1, kb: m.kb - 1 }, m.ka >= 1 && m.kb >= 1, '两条各剪掉一段 x：还一样长');
    s += btn2(464, by, 216, n > 1 ? '两条都平分成 ' + n + ' 份留一份' : '两条都平分成几份留一份', n > 1 ? { ka: m.ka / n, ea: m.ea / n, kb: m.kb / n, eb: m.eb / n } : {}, n > 1 && m.ka % n === 0 && m.kb % n === 0, n > 1 ? '两条都平分成 ' + n + ' 份，各留一份：还一样长' : '段数和那一截没有公因数，平分不成整数');
    s += K.text(20, 256, '拖右端的把手往左、左端的把手往右：剪掉一截。' + (both ? '两条一起剪开着：另一条同时剪掉一样长。' : '两条一起剪关着：只剪这一条。'), { size: 12, anchor: 'start' });
    return s;
  }
  // 等式模式的括号（lineq 的 k > 1，2026-11-29）：上面一条是 kq 组一样的“ka 段 x 和一截 ea”，每组套一个紫色虚线框、上面写 (x + 3)。
  //   能做的：打开括号（几组排在一起：x 段放前面，数并成一截，长度不变）；两条都平分成 kq 份留一份（下面一条要分得开）。括号没打开时不能剪（没有把手）。
  //   2026-12-05：下面一条也能是几组（kr，右边的括号）；上面几组后面还能接一截 eo（括号外面的数）；括号里是减号（ea < 0）时每组画成一段“x − 3”。
  //   按钮：打开上面的括号、打开下面的括号、两条都平分成 n 份留一份（n 是两边括号外面的数都能分的）、两条都剪掉外面那一截 eo。
  // 两条都平分成 n 份：有括号的一条少几组（外面那一截也分），没括号的一条段数和那一截都分；分不成整的返回 null
  //   2026-12-06：上面几组后面还能有几段 x（fo，2(x + 3) + x）、下面几组后面再接一截（ho，3(x − 1) + 4）；括号前面是负数（kq < 0，15 − 2(x − 1)）：
  //     上面先画外面的 x 和那一截，再从右端剪掉 |kq| 组（红虚线框套紫色括号）；括号里 x 前面是减号（5 − x）时每组画成一段“5 − x”。
  function divK(m, n) {
    const o = {};
    if (m.kq !== 1) { if (m.kq % n || m.eo % n || m.fo % n) return null; if (m.kq / n !== 1) Object.assign(o, { kq: m.kq / n, eo: m.eo / n }, m.fo ? { fo: m.fo / n } : {}); else Object.assign(o, { kq: 1, eo: 0, ea: m.ea + m.eo / n }, m.fo ? { fo: 0, ka: m.ka + m.fo / n } : {}); }
    else { if (m.ka % n || m.ea % n) return null; Object.assign(o, { ka: m.ka / n, ea: m.ea / n }); }
    if (m.kr > 1) { if (m.kr % n || m.ho % n) return null; if (m.kr / n > 1) Object.assign(o, { kr: m.kr / n }, m.ho ? { ho: m.ho / n } : {}); else Object.assign(o, { kr: 1 }, m.ho ? { ho: 0, eb: m.eb + m.ho / n } : {}); }
    else { if (m.kb % n || m.eb % n) return null; Object.assign(o, { kb: m.kb / n, eb: m.eb / n }); }
    return o;
  }
  function drawEqK(c) {
    const p = c.props, m = model(p), na = p.na || '左边', nb = p.nb || '右边', kq = m.kq, kr = m.kr, LQ = U.Forms.LQ;
    // 比例尺：两条画出来最长的部分（剪掉以前）都放得下
    const ext = (n, k, e, fx, tail) => (n > 0 ? n * Math.max(k * m.u + e, Math.max(k, 0) * m.u + Math.max(e, 0)) : n < 0 ? 0 : Math.max(k, 0) * m.u + Math.max(e, 0)) + fx * m.u + tail;
    const sc = Math.min(14, SPAN / Math.max(m.a, m.b, m.kq * m.ka * m.u, m.kr * m.kb * m.u, ext(kq, m.ka, m.ea, m.fo, m.eo), ext(kr, m.kb, m.eb, 0, m.ho), 1)), ok = m.a === m.b;
    let s = K.text(X0 - 12, YA + BH / 2 + 5, na, { size: 14, weight: 700, anchor: 'end' }) + K.text(X0 - 12, YB + BH / 2 + 5, nb, { size: 14, weight: 700, anchor: 'end' });
    const box = (gx, x, y, tag, tx, col) => '<g data-bracket="' + tag + '">' + K.rect(gx + 1, y - 5, x - gx - 2, BH + 10, { stroke: col || '#7a4fb5', r: 6, w: 1.8, dash: '5 3' }) + (x - gx >= 40 ? K.text((gx + x) / 2, y - 9, tx, { size: 11, weight: 700, fill: col || '#7a4fb5' }) : '') + '</g>';
    // 一条：n 组一样的“k 段 x 和一截 e”（n = 1 不画框）；一组里有减号（x − 3、5 − x）时画成一段，写“x − 3”；再接 fx 段 x、一截 tail
    //   n < 0：先画 fx 段 x 和一截 tail，再从右端剪掉 |n| 组（每组一个红虚线框，套紫色括号，写“−(x − 1)”）
    const bar = (y, n, k, e, fx, tail) => {
      let x = X0, h = '';
      const R = y === YA ? '' : 'R';
      if (n === 1) {   // 这一条没有括号：x 段、那一截，再剪掉减的
        for (let i = 0; i < k; i++) { h += seg(x, y, pw(m.u, sc), 'x', 'u'); x += pw(m.u, sc); }
        if (e > 0) { h += seg(x, y, pw(e, sc), String(e), 'x'); x += pw(e, sc); }
        if (e < 0) { const w = Math.min(-e * sc, x - X0); x -= w; h += cutBox(x, y, w, '−' + -e); }
        for (let i = 0; i < -k; i++) { const w = Math.min(pw(m.u, sc), x - X0); x -= w; h += cutBox(x, y, w, '−x', 'x'); }
        return { h, end: x };
      }
      if (n > 0) for (let g = 0; g < n; g++) {
        const gx = x;
        if (e < 0 || k < 0) { const w = pw(k * m.u + e, sc); h += '<g data-minus="1">' + seg(x, y, w, LQ.side(k, e), 'u') + '</g>'; x += w; }
        else { for (let i = 0; i < k; i++) { h += seg(x, y, pw(m.u, sc), 'x', 'u'); x += pw(m.u, sc); } if (e > 0) { h += seg(x, y, pw(e, sc), String(e), 'x'); x += pw(e, sc); } }
        h += box(gx, x, y, R + (g + 1), '(' + LQ.side(k, e) + ')');
      }
      if (fx > 0) { h += '<g data-fx="1">'; for (let i = 0; i < fx; i++) { h += seg(x, y, pw(m.u, sc), 'x', 'u'); x += pw(m.u, sc); } h += '</g>'; }
      const t0 = x;   // 剪掉几组时那一截的右边会被红框盖住：数写在剪剩下的那部分里
      if (tail > 0) { h += '<g data-tail="1">' + seg(x, y, pw(tail, sc), n < 0 ? '' : String(tail), 'x') + '</g>'; x += pw(tail, sc); }
      for (let g = 0; g < -n; g++) {   // 剪掉几组
        const w = Math.min(Math.max(0, (k * m.u + e) * sc), x - X0); x -= w;
        h += cutBox(x, y, w, LQ.side(k, e), 'g') + box(x, x + w, y, R + (g + 1), '−(' + LQ.side(k, e) + ')', 'var(--bad)');
      }
      if (n < 0 && tail > 0) { const vis = x - t0; h += K.text(vis >= fitW(String(tail)) ? t0 + vis / 2 : t0 + 4, vis >= fitW(String(tail)) ? y + BH / 2 + 5 : y + BH + 13, String(tail), { size: 12, weight: 700, anchor: vis >= fitW(String(tail)) ? 'middle' : 'start' }); }
      return { h, end: x };
    };
    const A = bar(YA, kq, m.ka, m.ea, m.fo, m.eo), B = bar(YB, kr, m.kb, m.eb, 0, m.ho), endA = A.end, endB = B.end;
    s += A.h + B.h;
    if (!ok) { const lo = Math.min(endA, endB), hi = Math.max(endA, endB), y = m.a > m.b ? YB : YA; s += '<g data-gap="1"><rect x="' + lo + '" y="' + (y + 4) + '" width="' + (hi - lo) + '" height="' + (BH - 8) + '" fill="#fde2e0" fill-opacity="0.6" stroke="var(--bad)" stroke-dasharray="4 3"/></g>'; }
    const desc = (n, k, e, fx, tail) => {
      const out = [fx ? fx + ' 段 x' : '', tail ? '一截 ' + tail : ''].filter(Boolean).join('和');
      if (n > 1) return n + ' 组一样的（' + (e < 0 || k < 0 ? LQ.side(k, e) : sideTx(k, e)) + '）' + (out ? '，再接' + out : '');
      if (n < 0) return (out || '0') + '，剪掉 ' + -n + ' 组（' + LQ.side(k, e) + '）';
      return sideTx(k, e);
    };
    s += K.text(20, 28, na + '：' + desc(kq, m.ka, m.ea, m.fo, m.eo) + '　' + nb + '：' + desc(kr, m.kb, m.eb, 0, m.ho), { size: 14, weight: 700, anchor: 'start' });
    s += '<g data-read="1">' + K.text(20, 54, ok ? '两条一样长：' + LQ.text(lqOf(m)) : '两条不一样长了', { size: 13, weight: 700, anchor: 'start', fill: ok ? 'var(--good)' : 'var(--bad)' }) + '</g>';
    // 按钮：一行放不下就换到第二行
    let bx = 20, by = 204;
    const add = (w, label, patch, on, tip) => { if (bx + w > W - 10) { bx = 20; by += 32; } s += btn(bx, by, w, label, on ? kx(m, patch) : {}, on, tip); bx += w + 10; };
    if (kq !== 1) {
      const na2 = m.ka * kq + m.fo, nb2 = m.ea * kq + m.eo, pt = Object.assign({ kq: 1, ka: na2, ea: nb2, eo: 0 }, m.fo ? { fo: 0 } : {});
      if (kq > 1) add(kr > 1 ? 196 : 230, '打开括号：' + kq + ' 组排在一起', pt, Math.abs(na2) <= KMAX, '去括号：' + kq + ' 组里的 x 段放在一起、数并成一截' + (m.eo || m.fo ? '（再和外面的' + [m.fo ? ' ' + m.fo + ' 段 x' : '', m.eo ? ' ' + m.eo : ''].join('、') + ' 合起来）' : '') + '，长度不变');
      else add(196, '打开括号：拆开剪掉的组', pt, Math.abs(na2) <= KMAX, '去括号：剪掉的 ' + -kq + ' 组拆开，一段一段剪（' + LQ.side(na2, nb2) + '），长度不变');
    }
    if (kr > 1) add(196, '打开下面的括号', Object.assign({ kr: 1, kb: m.kb * kr, eb: m.eb * kr + m.ho }, m.ho ? { ho: 0 } : {}), Math.abs(m.kb * kr) <= KMAX, '去括号：下面 ' + kr + ' 组里的 x 段放在一起、数并成一截' + (m.ho ? '（再和后面的 ' + m.ho + ' 合起来）' : '') + '，长度不变');
    const n = [kq > 1 ? kq : 0, kr > 1 ? kr : 0].filter(Boolean).reduce((g, v) => gcd(g, v), 0), dv = n > 1 ? divK(m, n) : null;
    if (kq > 0) add(kr > 1 ? 196 : 236, '两条都平分成 ' + (n > 1 ? n : '几') + ' 份留一份', dv, !!dv, dv ? '两条都分成 ' + n + ' 份，各留一份：还一样长' : n > 1 ? (kq > 1 && (m.eo % n || m.fo % n) ? '上面外面那一截分不成 ' + n + ' 份整的' : '下面一条分不成 ' + n + ' 份整的') : '两边括号外面乘的数没有公因数');
    // 两条都剪掉外面那一截：上面括号外面的一截（eo），或者下面几组后面的一截（ho）；另一条剪它的那一截
    const topC = kq !== 1 ? 'eo' : 'ea', botC = kr > 1 ? 'ho' : 'eb';
    if (m.eo > 0 && kq !== 1) add(150, '两条都剪掉 ' + m.eo, { eo: 0, [botC]: m[botC] - m.eo }, m[botC] >= m.eo, m[botC] >= m.eo ? '两条右端各剪掉 ' + m.eo + '：上面括号外面那一截没了，还一样长' : '下面一条不够剪 ' + m.eo);
    else if (m.ho > 0) add(150, '两条都剪掉 ' + m.ho, { ho: 0, [topC]: m[topC] - m.ho }, m[topC] >= m.ho, m[topC] >= m.ho ? '两条右端各剪掉 ' + m.ho + '：下面几组后面那一截没了，还一样长' : '上面一条不够剪 ' + m.ho);
    const tip = kq < 0 ? '上面一条剪掉了几组（括号前面是减号）：先打开括号。' : (kq !== 1 && kr > 1 ? '两条都是几组一样的（括号）' : (kq !== 1 ? '上面' : '下面') + '一条是 ' + Math.max(kq, kr) + ' 组一样的（括号）') + '：先打开括号，或者两条都平分。';
    s += K.text(20, by > 204 ? 290 : 256, tip, { size: 12, anchor: 'start' });
    return s;
  }

  function draw(c) {
    if (eqm(c.props)) return drawEq(c);
    const p = c.props, m = model(p), un = p.unit || '', na = p.na || '甲', nb = p.nb || '乙';
    const sc = c.drag ? plan(c.drag.p0, c.drag.grip, c.drag).sc : scaleOf(m);   // 拖的时候比例尺不变，线段才是真的在变长
    let s = '';
    const bar = (y, k, e, tot, name, key) => {
      let x = X0, h = K.text(X0 - 12, y + BH / 2 + 5, name, { size: 14, weight: 700, anchor: 'end' });
      const wu = pw(m.u, sc);
      for (let i = 0; i < k; i++) { h += seg(x, y, wu, c.masked ? '' : String(m.u), 'u'); x += wu; }
      // 段太窄写不下数：数写在线段上面（一条只写一次）
      if (k && !c.masked && wu < fitW(String(m.u))) h += K.text(X0 + wu / 2, y - 5, '每段 ' + m.u, { size: 11, weight: 700, anchor: 'start', fill: '#3b6fb0' });
      if (e > 0) { const we = pw(e, sc); h += seg(x, y, we, String(e), 'x'); if (we < fitW(String(e))) h += K.text(x + we / 2, y + BH + 13, '+' + e, { size: 11, weight: 700, fill: '#a85410' }); x += we; }
      if (e < 0) { const w = Math.min(-e * sc, x - X0); x -= w; h += '<rect x="' + x + '" y="' + (y - 3) + '" width="' + w + '" height="' + (BH + 6) + '" fill="#fde2e0" fill-opacity="0.85" stroke="var(--bad)" stroke-dasharray="4 3" stroke-width="1.4"/>' + (w >= 20 ? K.text(x + w / 2, y + BH / 2 + 5, '−' + (-e), { size: 12, weight: 700, fill: 'var(--bad)' }) : ''); }   // 少的那一截：从最后一段里剪掉
      if (!k && !e) h += K.text(X0 + 6, y + BH / 2 + 5, '（空）', { size: 12, anchor: 'start', fill: '#8a94a8' });
      h += K.text(X0 + SPAN + 16, y + BH / 2 + 5, c.masked ? '？' : tot + ' ' + un, { size: 14, weight: 700, anchor: 'start' });
      if (!p.lock) h += pm(W - 62, y + BH / 2, '−', { [key]: k - 1 }, k > 0, name + '：去掉一段') + pm(W - 34, y + BH / 2, '+', { [key]: k + 1 }, k < KMAX, name + '：加一段（和别的段一样长）');
      return { h, end: x };
    };
    const A = bar(YA, m.ka, m.ea, m.a, na, 'ka'), B = bar(YB, m.kb, m.eb, m.b, nb, 'kb');
    s += A.h + B.h;
    // 相差的那一截：两条线段右端之间
    if (m.a !== m.b) { const lo = Math.min(A.end, B.end), hi = Math.max(A.end, B.end), y = m.a > m.b ? YB : YA; s += K.line(lo, y + 4, lo, y + BH - 4, { w: 1, dash: '3 3' }) + '<rect x="' + lo + '" y="' + (y + 4) + '" width="' + (hi - lo) + '" height="' + (BH - 8) + '" fill="none" stroke="#8a94a8" stroke-dasharray="4 3"/>' + (hi - lo >= 34 && !c.masked ? K.text((lo + hi) / 2, y + BH / 2 + 4, '差 ' + m.diff, { size: 11, fill: '#5a6478' }) : ''); }
    // 目标和现在
    s += K.text(20, 28, na + ' ' + (m.ka ? m.ka + ' 段' : '') + (m.ea > 0 ? (m.ka ? ' + ' : '') + m.ea : m.ea < 0 ? ' − ' + (-m.ea) : '') + (!m.ka && !m.ea ? '0' : '') + '，' + nb + ' ' + (m.kb ? m.kb + ' 段' : '') + (m.eb > 0 ? (m.kb ? ' + ' : '') + m.eb : m.eb < 0 ? ' − ' + (-m.eb) : '') + (!m.kb && !m.eb ? '0' : '') + '　每一段一样长', { size: 14, weight: 700, anchor: 'start' });
    if (m.tk === 0 || m.tk === 1) {
      const nm = m.tk === 0 ? '一共' : '相差';
      s += K.text(20, 52, nm + '要 ' + m.tv + ' ' + un + '　现在' + nm + ' ' + (c.masked ? '？' : m.cur) + (m.hit ? '　对上了！' : ''), { size: 14, weight: 700, anchor: 'start', fill: m.hit ? 'var(--good)' : 'var(--ink)' });
    }
    // 合起来看：同样长的段排成一排
    const kk = m.tk === 1 ? Math.abs(m.ka - m.kb) : m.ka + m.kb, ee = m.tk === 1 ? (m.ka >= m.kb ? m.ea - m.eb : m.eb - m.ea) : m.ea + m.eb, y = 214;
    if (m.tk === 0 || m.tk === 1) {
      s += K.text(20, y + 19, m.tk === 0 ? '合起来看：' : '多出来的：', { size: 13, weight: 700, anchor: 'start' });
      const n = kk + (ee ? 1 : 0), w = n ? Math.min(46, 380 / n) : 0; let x = 100;
      for (let i = 0; i < kk; i++) { s += K.rect(x, y, w - 2, 26, { fill: '#cfe0f5', stroke: 'var(--ink)', r: 2, w: 1.2 }) + K.text(x + w / 2 - 1, y + 18, '段', { size: 11 }); x += w; }
      if (ee) { s += K.rect(x, y, w - 2, 26, { fill: '#fde9d2', stroke: 'var(--ink)', r: 2, w: 1.2 }) + K.text(x + w / 2 - 1, y + 18, (ee < 0 ? '−' : '') + Math.abs(ee), { size: 11, weight: 700 }); x += w; }
      const eq = (kk ? kk + ' 段' : '') + (ee > 0 ? (kk ? ' + ' : '') + ee : ee < 0 ? ' − ' + (-ee) : '') + (!kk && !ee ? '0' : '') + ' = ' + m.tv;
      s += '<g data-rel="1">' + K.text(Math.max(x + 14, 120), y + 19, eq, { size: 15, weight: 700, anchor: 'start', fill: 'var(--blue)' }) + '</g>';
    }
    s += K.text(20, 268, '拖蓝色把手：改一段有多长，所有的段一起变。' + (p.lock ? '' : '点右边的 + 和 −：加一段、去一段。'), { size: 12, anchor: 'start' });
    // 数大了，一像素不到一个单位：拖的时候按 2、5、10……取整，旁边给 ±1、±10 微调
    const gr = grainOf(sc);
    if (gr > 1 && (m.ka || m.kb)) {
      s += K.big.unitNote(20, 290, '数大了，按比例缩小画：拖一下变 ' + gr + '，再点 ±1、±10 微调', 'start');
      s += K.text(W - 226, 291, '一段', { size: 12, weight: 700, anchor: 'start' });
      [['−10', -10], ['−1', -1], ['+1', 1], ['+10', 10]].forEach(([tx, d], i) => { s += btn(W - 192 + i * 38, 272, 34, tx, { u: m.u + d }, m.u + d >= 1 && m.u + d <= UMAX, '一段' + (d > 0 ? '多 ' : '少 ') + Math.abs(d)); });
    }
    return s;
  }
  function grips(c) {
    const p = c.props, m = model(p), sc = scaleOf(m);
    if (eqm(p)) {   // 等式模式：每条右端那一截一个把手，往左拖是剪掉；左端也一个把手，往右拖是从左端剪掉（括号没打开时没有把手）
      if (m.kq !== 1 || m.kr > 1 || m.ka < 0 || m.kb < 0) return [];   // 2026-12-06：剪掉几段 x（15 − 3x）时也不给把手，用按钮
      const out = [], say = (c1) => U.Forms.LQ.text(lqOf(model(c1.props)));
      const one = (id, y, k, e) => { if (e > 0) out.push({ id, x: X0 + barPx(m, sc, k, e), y: y + BH / 2, shape: 'bar-v', cursor: 'ew-resize', tip: cut2(p) ? '往左拖：两条一起剪掉一截' : '往左拖：只剪这一条', drag: (c0, q) => plan(c0.props, id, q).patch, say }); };
      one('cb', YA, m.ka, m.ea); one('cd', YB, m.kb, m.eb);
      // 左端的把手：拖着的时候跟着鼠标往右走（剪掉的那条画成往右挪），松手以后回到左端
      const dg = c.drag && (c.drag.grip === 'lb' || c.drag.grip === 'ld') ? plan(c.drag.p0, c.drag.grip, c.drag) : null;
      const left = (id, y, e) => { if (e > 0 || (dg && c.drag.grip === id)) out.push({ id, x: X0 + (dg && c.drag.grip === id ? dg.k * dg.sc : 0), y: y + BH / 2, shape: 'bar-v', cursor: 'ew-resize', tip: cut2(p) ? '往右拖：两条从左端一起剪掉一截' : '往右拖：只从这一条的左端剪', drag: (c0, q) => plan(c0.props, id, q).patch, say }); };
      left('lb', YA, m.ea); left('ld', YB, m.eb);
      return out;
    }
    if (!m.ka && !m.kb) return [];
    const y = (m.kb ? YB : YA) + BH / 2;
    return [{ id: 'u', x: X0 + pw(m.u, sc), y, shape: 'bar-v', cursor: 'ew-resize', tip: '拖我：改一段有多长',
      drag: (c0, q) => plan(c0.props, 'u', q).patch,
      say: (c1) => { const m1 = model(c1.props); return '一段 ' + m1.u + '：' + (c1.props.na || '甲') + ' ' + m1.a + '，' + (c1.props.nb || '乙') + ' ' + m1.b; } }];
  }
  const I = (lo, hi, d, label, o) => Object.assign({ type: 'int', label, default: d, min: lo, max: hi, write: true }, o || {});
  const T = (d, label, o) => Object.assign({ type: 'text', label, default: d, write: true }, o || {});
  U.registerPack({
    id: 'tapebench', version: 1,
    types: {
      tapebench: {
        workspaceRole: 'none', handles: true, compactPorts: true, bench: true, essence: ['E4', 'E7'],
        label: '线段图（和差倍）', prefix: '线段图', group: '关系', grades: [3, 7],
        alias: ['线段图', '和倍', '差倍', '和差', '倍数', '年龄问题', '几倍多几', '画图'],
        props: {
          ka: I(0, KMAX, 3, '甲有几段'), kb: I(0, KMAX, 1, '乙有几段'), u: I(1, UMAX, 5, '一段有多长'),
          ea: I(-EMAX, EMAX, 0, '甲多出来的一截（负数是少的一截）'), eb: I(-EMAX, EMAX, 0, '乙多出来的一截（负数是少的一截）'),
          tk: { type: 'choice', label: '目标是什么', default: 0, choices: ['一共（和）', '相差（差）', '没有目标'], write: true }, tv: I(0, 99999, 48, '目标是多少'),
          na: T('甲', '上面那条叫什么'), nb: T('乙', '下面那条叫什么'), unit: T('', '单位'),
          lock: { type: 'bool', label: '段数已经给好（不显示 + 和 −）', default: false, write: true },
          eqm: { type: 'bool', label: '等式模式（和天平、式子连成一组时自动打开）', default: false, write: true, hidden: true },
          cut2: { type: 'bool', label: '等式模式：两条一起剪', default: true, write: true, hidden: true },
          kq: I(-KQMAX, KQMAX, 1, '等式模式：上面一条有几组一样的（括号外面乘几，负的是剪掉几组）', { hidden: true, qmin: 1 }),
          eo: I(0, EMAX, 0, '等式模式：上面几组后面再接一截（括号外面加几）', { hidden: true }), kr: I(1, KQMAX, 1, '等式模式：下面一条有几组一样的（右边的括号）', { hidden: true }),
          fo: I(0, KMAX, 0, '等式模式：上面几组后面还有几段 x（括号外面的 x）', { hidden: true }), xa: I(0, KMAX, 0, '等式模式：上面剪掉几段 x', { hidden: true }), xb: I(0, KMAX, 0, '等式模式：下面剪掉几段 x', { hidden: true }), ho: I(0, EMAX, 0, '等式模式：下面几组后面再接一截（右边括号外面加几）', { hidden: true }),
        },
        outputs: {
          a: { dim: null, kind: 'num', label: '甲是多少' }, b: { dim: null, kind: 'num', label: '乙是多少' }, sum: { dim: null, kind: 'num', label: '一共' }, diff: { dim: null, kind: 'num', label: '相差' },
          u: { dim: null, kind: 'num', label: '一段有多长' }, ka: { dim: null, kind: 'num', label: '甲有几段' }, kb: { dim: null, kind: 'num', label: '乙有几段' },
          hit: { dim: null, kind: 'num', label: '和目标对上了：1 是，0 否' },
        },
        icon: () => K.rect(8, 12, 46, 9, { fill: '#cfe0f5', stroke: 'var(--ink)', w: 1.2, r: 1 }) + K.line(23, 12, 23, 21, { w: 1 }) + K.line(38, 12, 38, 21, { w: 1 }) + K.rect(8, 28, 15, 9, { fill: '#cfe0f5', stroke: 'var(--ink)', w: 1.2, r: 1 }),
        size: (e) => { const p = (e && e.props) || {}; let big = false; try { big = !eqm(p) && grainOf(scaleOf(model(p))) > 1; } catch (x) { big = false; } return [W, big ? 334 : 320]; },
        grips,
        compute: (c) => { const m = model(c.props); return { a: num(m.a), b: num(m.b), sum: num(m.sum), diff: num(m.diff), u: num(m.u), ka: num(m.ka), kb: num(m.kb), hit: num(m.hit) }; },
        badge: (c) => (eqm(c.props) ? (model(c.props).a === model(c.props).b ? '一样长' : '对不齐') : ''),
        draw,
      },
    },
  });
  // 联动组（docs/essence-forms.md）：线段图是等式 a·x + b = c·x + d 的一种样子。上面一条 = a 段 x + 一截 b，下面一条 = c 段 x + 一截 d；一段 x 的长 = 藏着的 x0
  if (U.Forms) U.Forms.adapt('lineq', 'tapebench', {
  //   2026-12-05：括号外面的一截（e ↔ eo）、下面一条的组数（m ↔ kr）、减号（b < 0：每组 / 最后一段 x 剪掉一截）
    //   2026-12-06：上面括号外面的 x（f ↔ fo）、下面几组后面的一截（h ↔ ho）、剪掉几组（k < 0）、剪掉几段 x（a、c < 0）、下面减几（d < 0）
    wide: true,
    toState: (p) => { const q = eqm(p), k = q ? Math.max(-KQMAX, Math.min(KQMAX, Math.round(+p.kq || 1))) || 1 : 1, e = q ? Math.max(0, Math.round(+p.eo || 0)) : 0, m = q ? Math.max(1, Math.round(+p.kr || 1)) : 1, f = q ? Math.max(0, Math.round(+p.fo || 0)) : 0, h = q ? Math.max(0, Math.round(+p.ho || 0)) : 0; return Object.assign(k !== 1 ? { k } : {}, { a: p.ka - (q ? +p.xa || 0 : 0), b: p.ea, c: p.kb - (q ? +p.xb || 0 : 0), d: p.eb }, e ? { e } : {}, m > 1 ? { m } : {}, f ? { f } : {}, h ? { h } : {}); },   // 没有括号时不写 k（联动组按 1 算）
    fromState: (s) => ({ kq: s.k || 1, eo: s.e || 0, kr: s.m || 1, fo: s.f || 0, ho: s.h || 0, ka: Math.max(s.a, 0), xa: Math.max(-s.a, 0), ea: s.b, kb: Math.max(s.c, 0), xb: Math.max(-s.c, 0), eb: s.d, u: s.x0, eqm: true, tk: 2, na: '左边', nb: '右边' }),
    can: (s) => {
      const k = s.k || 1, m = s.m || 1, f = s.f || 0, e = s.e || 0, h = s.h || 0, LQ = U.Forms.LQ;
      if (Math.abs(k) > KQMAX || m > KQMAX) return '线段图最多画 ' + KQMAX + ' 组括号';
      if (Math.abs(k * s.a) + f > KMAX || Math.abs(m * s.c) > KMAX || Math.abs(s.a) > KMAX || Math.abs(s.c) > KMAX) return '线段图每条最多 ' + KMAX + ' 段 x';
      if (Math.abs(s.b) > EMAX || Math.abs(s.d) > EMAX || e > EMAX || h > EMAX) return '线段图多出来的一截最多 ' + EMAX;
      if (s.x0 < 1 || s.x0 > UMAX) return '线段图一段 x 的长要在 1 到 ' + UMAX + ' 之间';
      // 一组（括号里）要比 0 长才画得出来；整条剪完不能比 0 还短
      if (k !== 1 && s.a * s.x0 + s.b < 0) return '线段图上一组（' + LQ.side(s.a, s.b) + '）比 0 还短，画不出来';
      if (m > 1 && s.c * s.x0 + s.d < 0) return '线段图上一组（' + LQ.side(s.c, s.d) + '）比 0 还短，画不出来';
      if (LQ.lv(Object.assign({}, s, { k, e, f })) < 0 || LQ.rv(Object.assign({}, s, { m, h })) < 0) return '线段图剪不出比 0 还短的线段';
      return null;
    },
  });
  U.TapeBench = { model, plan, scaleOf };
})(typeof globalThis !== 'undefined' ? globalThis : window);
