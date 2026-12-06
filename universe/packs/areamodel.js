/* 器材包 areamodel：面积模型（docs/instrument-design.md 的样板操作台）。
 * 一块长方形，三种用法，全部在卡片上直接动手，不用开属性面板：
 *   整数乘法：拖右边和下边改长和宽；从左上角的 ✂ 拖出一刀，把长方形切成几块。每块的面积写在块里，
 *            下面的算式跟着变：13 × 7 = (10 + 3) × 7 = 70 + 21 = 91。这就是分配律，也是竖式乘法在做的事。
 *   分数乘法：整块是 1。竖着切 d1 份、涂 n1 份；横着切 d2 份、取 n2 份。重叠的格子就是积。拖涂色的边改分子，点 − ＋ 改分母。
 *   代数式：  边长是 x + a 和 x + b。拖边改 a、b，四块分别是 x²、ax、bx、ab，合起来就是展开式；反过来读就是因式分解。
 *   小数乘法（2026-11-26 加）：边长是一位小数（2.3 和 1.4），每个 1 画成大格，每个 0.1 画成细格。拖右边、下边改长和宽（一次 0.1）；
 *            点“✂ 拆成整数和小数”，两条边都在整数处切开：(2 + 0.3) × (1 + 0.4) = 2×1 + 0.3×1 + 2×0.4 + 0.3×0.4 = 2 + 0.3 + 0.8 + 0.12。
 *            最小的一块是 0.1 × 0.1 = 0.01 的小格，所以 0.3 × 0.4 是 12 个小格 = 0.12。
 * 三种用法是同一件事：长方形的面积 = 长 × 宽，把边拆开，面积就拆成几块的和。
 * 这一版的边界（如实写）：整数乘法长、宽最多 99（2026-11-27 起；以前 30、20）：长 30、宽 20 以内每格 17 像素，卡片跟着变大；再大就每格画小，
 *   长方形最多占 510 × 340 像素，格子小于 6 像素时细线不画、只画每 10 一条，图上说一句；切刀拖动时按 1、2、5 取整（一步至少 14 像素，刀的把手不挤在一起）。
 *   拖长、宽时把手一直跟着鼠标：拖过了 30 × 20 图以把手为中心跟着缩（2026-12-05，js/ui/stage-drag.js 的 rescale），卡片不会长得很大。小数乘法只有一位小数，长最多 3.5、宽最多 2.4；
 *   小数乘法只在整数处切一刀，不能随便切。
 * 把手（grips）用的是公共机制：器材声明把手在哪、拖到某处该把哪个属性改成什么；界面只负责画和转发（见 js/ui/stage-cards.js、stage-drag.js）。
 * 尺寸固定按格算（每格 CELL 像素），所以拖动时把手一直跟着鼠标。 */
(function (G) {
  'use strict';
  const U = G.U, Q = U.Q, K = U.kit;
  const num = (n) => U.val('num', typeof n === 'number' ? Q(n) : n, { dim: null });
  const MODES = ['整数乘法', '分数乘法', '代数式', '小数乘法'];
  const X0 = 46, Y0 = 44, CELL = 17, WMAX = 99, HMAX = 99, UNIT = 204, XLEN = 110, AMAX = 9;
  // 整数乘法的长方形最多占 BOXW × BOXH 像素（长 30、宽 20 时每格还是 CELL）；再大就每格画小（cellOf），最小也有 BOXH / 99 ≈ 3.4 像素
  const BASE = CELL, BOXW = 30 * CELL, BOXH = 20 * CELL, FINE = 6;
  // 低年级（young，1、2 年级的题，2026-12-05 G2）：小长方形格子画大，一格最多 YCELL = 44 像素（长方形最多 176 像素，比平时的卡片小，卡片大小不用变）：
  //   1 × 1、4 × 2 这样的也放得下剪刀，刀和刀、刀和长宽的把手隔得开（js/ui/young-aid.js 要每个把手 ≥ 44）；最长的边 10 以上和平时一样 17
  //   2026-12-06（H2）：长、宽都在 10 以内一律一格 44（以前 5 到 10 是 17–35，相邻两刀的把手挨得近，真实鼠标点不准）；10 × 10 是 440 像素，卡片跟着大一些（size 的 opt.young）
  const YCELL = 44;
  const cellOf = (m, young) => (young && m.w <= 10 && m.h <= 10 ? YCELL : Math.min(CELL, BOXW / m.w, BOXH / m.h));
  // 正在拖：比例尺冻结在按下那一刻的格子大小（2026-11-28 起；以前拖大了图跟着缩，把手落在鼠标后面）。卡片也按冻结的格子算大小（size 的 opt.drag），
  //   把手一直在鼠标下面；松手再按新的大小画（数大了格子变小，卡片缩回 CARD_MAX 以内）
  //   （按下那一刻的属性由 U.kit.big.frozen 取，圆、三角形、面积推导也用它，2026-11-29）
  const cellNow = (c, m) => { const p0 = K.big.frozen(c); return p0 && +p0.mode === 0 ? cellOf(model(p0), c.young) : cellOf(m, c.young); };
  const dragCell = (opt) => { const p0 = K.big.frozen(opt); return p0 && +p0.mode === 0 ? cellOf({ w: clamp(+p0.w || 13, 1, WMAX), h: clamp(+p0.h || 7, 1, HMAX) }, opt.drag.young) : null; };   // opt.drag.young：js/ui/stage-core.js 的 sizeOf 给
  // 切刀拖动时取整的步长：一步至少 14 像素（格子小了只能切在 2、5、10 的倍数上，刀和刀的把手不会挤在一起）
  const cutGrain = (cell) => K.big.grain(cell, K.big.MIN_HIT);
  const TEN = 10, DAMAX = 35, DBMAX = 24;   // 小数乘法：0.1 画成 10 像素，1 画成 100 像素
  // 几个 0.1（或 0.01）写成小数：dec(23, 1) = '2.3'，dec(322, 2) = '3.22'
  const dec = (n, k) => { const d = Math.pow(10, k), sgn = n < 0 ? '-' : ''; n = Math.abs(n); const i = Math.floor(n / d), r = n % d; return sgn + (r ? i + '.' + String(r).padStart(k, '0').replace(/0+$/, '') : String(i)); };
  const COL = ['#cfe3fb', '#fde2c4', '#d6f0d6', '#ead9f7', '#fbd5dc', '#fff3bf'];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  // "10,5" → 升序、去重、落在 (0, max) 里的整数
  function cuts(text, max) {
    const out = [];
    for (const s of String(text === undefined || text === null ? '' : text).split(/[,，\s]+/)) {
      const n = Number(s); if (s !== '' && Number.isInteger(n) && n > 0 && n < max && !out.includes(n)) out.push(n);
    }
    return out.sort((a, b) => a - b);
  }
  const segs = (cs, max) => { const e = [0].concat(cs, [max]); return e.slice(1).map((x, i) => x - e[i]); };
  // 一段“好算”：整十，或者不到十
  const easy = (n) => n < 10 || n % 10 === 0;

  function model(p) {
    if (p.mode === 1) {
      const d1 = clamp(p.d1, 1, 12), d2 = clamp(p.d2, 1, 12), n1 = clamp(p.n1, 0, d1), n2 = clamp(p.n2, 0, d2);
      return { mode: 1, d1, d2, n1, n2, cells: n1 * n2, total: d1 * d2, area: Q(n1 * n2, d1 * d2) };
    }
    if (p.mode === 3) {
      const da = clamp(p.da, 1, DAMAX), db = clamp(p.db, 1, DBMAX), split = p.split === true || p.split === 1;
      const parts = (n) => (split ? [Math.floor(n / 10) * 10, n % 10].filter((x) => x > 0) : [n]);
      const ws = parts(da), hs = parts(db);
      return { mode: 3, da, db, split, ws, hs, parts: ws.length * hs.length, cells: da * db, area: Q(da * db, 100) };
    }
    if (p.mode === 2) {
      const a = clamp(p.a, 0, AMAX), b = clamp(p.b, 0, AMAX);
      return { mode: 2, a, b, p1: a + b, p0: a * b, square: a === b ? 1 : 0 };
    }
    const w = clamp(p.w, 1, WMAX), h = clamp(p.h, 1, HMAX), vc = cuts(p.vcuts, w), hc = cuts(p.hcuts, h);
    const ws = segs(vc, w), hs = segs(hc, h), parts = ws.length * hs.length;
    return { mode: 0, w, h, vc, hc, ws, hs, parts, area: w * h, perim: 2 * (w + h), square: w === h ? 1 : 0,
      friendly: parts >= 2 && ws.every(easy) && hs.every(easy) ? 1 : 0 };
  }

  // 下面的算式：一行一行，从“整块”到“拆开”到“每块”到“总数”
  function lines(m) {
    if (m.mode === 0) {
      const side = (s) => (s.length > 1 ? '(' + s.join(' + ') + ')' : String(s[0]));
      const out = [m.w + ' × ' + m.h + ' = ' + m.area];
      if (m.parts > 1) {
        const terms = [], vals = [];
        for (const hh of m.hs) for (const ww of m.ws) { terms.push(ww + '×' + hh); vals.push(ww * hh); }
        out[0] = m.w + ' × ' + m.h + ' = ' + side(m.ws) + ' × ' + side(m.hs);
        out.push('= ' + terms.join(' + '));
        out.push('= ' + vals.join(' + ') + ' = ' + m.area);
      }
      return out;
    }
    if (m.mode === 1) return [m.n1 + '/' + m.d1 + ' × ' + m.n2 + '/' + m.d2 + ' = ' + m.cells + '/' + m.total + (Q.show(m.area) !== m.cells + '/' + m.total ? ' = ' + Q.show(m.area) : ''),
      '整块切成 ' + m.d1 + ' × ' + m.d2 + ' = ' + m.total + ' 小格，两种颜色重叠的有 ' + m.n1 + ' × ' + m.n2 + ' = ' + m.cells + ' 格'];
    if (m.mode === 3) {
      const A = dec(m.da, 1), B = dec(m.db, 1), R = dec(m.cells, 2), side = (s) => (s.length > 1 ? '(' + s.map((x) => dec(x, 1)).join(' + ') + ')' : dec(s[0], 1));
      if (m.parts === 1) return [A + ' × ' + B + ' = ' + R, '小格 0.1 × 0.1 = 0.01，有 ' + m.da + ' × ' + m.db + ' = ' + m.cells + ' 个'];
      const terms = [], vals = [];
      for (const hh of m.hs) for (const ww of m.ws) { terms.push(dec(ww, 1) + '×' + dec(hh, 1)); vals.push(dec(ww * hh, 2)); }
      return [A + ' × ' + B + ' = ' + side(m.ws) + ' × ' + side(m.hs), '= ' + terms.join(' + '), '= ' + vals.join(' + ') + ' = ' + R];
    }
    const t = (k, s) => (k === 0 ? '' : (k === 1 && s ? '' : k) + s);
    const sideA = 'x' + (m.a ? ' + ' + m.a : ''), sideB = 'x' + (m.b ? ' + ' + m.b : '');
    const exp = ['x²', t(m.a, 'x'), t(m.b, 'x'), m.p0 ? String(m.p0) : ''].filter(Boolean).join(' + ');
    const col = ['x²', t(m.p1, 'x'), m.p0 ? String(m.p0) : ''].filter(Boolean).join(' + ');
    return ['(' + sideA + ')(' + sideB + ') = ' + exp, exp === col ? '' : '= ' + col].filter(Boolean);
  }

  const rect = (x, y, w, h, fill, o) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '" stroke="' + ((o && o.stroke) || 'var(--ink)') + '" stroke-width="' + ((o && o.sw) || 1.2) + '"' + (o && o.op !== undefined ? ' fill-opacity="' + o.op + '"' : '') + '/>';
  const T = (x, y, s, o) => K.text(x, y, s, Object.assign({ size: 12, fill: 'var(--ink)' }, o || {}));
  const pickBtn = (x, y, tx, k, v, tip) => '<g data-pick-k="' + k + '" data-pick-v="' + v + '" style="cursor:pointer"><title>' + K.esc(tip) + '</title>' + K.rect(x, y, 22, 20, { fill: '#fff', stroke: '#8a94a8', r: 5 }) + T(x + 11, y + 15, tx, { size: 14, weight: 700 }) + '</g>';

  function drawInt(c, m, CELL) {
    let s = '';
    let y = 0, k = 0, blocks = '';
    for (const hh of m.hs) {
      let x = 0;
      for (const ww of m.ws) {
        const px = X0 + x * CELL, py = Y0 + y * CELL, pw = ww * CELL, ph = hh * CELL;
        blocks += rect(px, py, pw, ph, COL[k % COL.length], { op: 0.85 });
        if (m.parts > 1) {
          if (pw >= 50 && ph >= 34) blocks += T(px + pw / 2, py + ph / 2 - 2, ww + '×' + hh, { size: 12 }) + T(px + pw / 2, py + ph / 2 + 13, '= ' + ww * hh, { size: 13, weight: 700 });
          else if (pw >= 26 && ph >= 16) blocks += T(px + pw / 2, py + ph / 2 + 5, String(ww * hh), { size: 12, weight: 700 });
        }
        x += ww; k++;
      }
      y += hh;
    }
    // 格线：格子够大（≥ FINE 像素）每 1 一条；太密就只画每 10 一条，图上写“一个方块 = 10 × 10”。边长过了 20，每 10 一条画粗一点，好数
    let grid = '';
    const fine = CELL >= FINE, tens = fine && Math.max(m.w, m.h) > 20;
    for (let j = 1; j < m.h; j++) if (fine || j % 10 === 0) grid += K.line(X0, Y0 + j * CELL, X0 + m.w * CELL, Y0 + j * CELL, { stroke: '#8a94a8', w: j % 10 === 0 && (tens || !fine) ? 1 : 0.35 });
    for (let i = 1; i < m.w; i++) if (fine || i % 10 === 0) grid += K.line(X0 + i * CELL, Y0, X0 + i * CELL, Y0 + m.h * CELL, { stroke: '#8a94a8', w: i % 10 === 0 && (tens || !fine) ? 1 : 0.35 });
    s = blocks + grid + K.rect(X0, Y0, m.w * CELL, m.h * CELL, { stroke: 'var(--ink)', r: 0, w: 1.2 });
    for (const v of m.vc) s += K.line(X0 + v * CELL, Y0 - 4, X0 + v * CELL, Y0 + m.h * CELL, { stroke: 'var(--blue)', w: 2.5 });
    for (const v of m.hc) s += K.line(X0 - 4, Y0 + v * CELL, X0 + m.w * CELL, Y0 + v * CELL, { stroke: 'var(--blue)', w: 2.5 });
    // 边上的长度：每一段写一个数
    let x = 0; for (const ww of m.ws) { s += T(X0 + (x + ww / 2) * CELL, Y0 + m.h * CELL + 16, String(ww), { size: 13, weight: 700 }); x += ww; }
    let yy = 0; for (const hh of m.hs) { s += T(X0 + m.w * CELL + 26, Y0 + (yy + hh / 2) * CELL + 5, String(hh), { size: 13, weight: 700 }); yy += hh; }
    if (m.parts === 1 && c.props.show) s += T(X0 + m.w * CELL / 2, Y0 + m.h * CELL / 2 + 5, m.w + ' × ' + m.h, { size: 14, weight: 700 });
    // 低年级：长、宽的把手离开了长方形（见 grips），画一条虚线把把手和它管的那条边连起来
    if (c.young) s += K.line(X0 + m.w * CELL, Y0 - 28, X0 + m.w * CELL, Y0, { stroke: 'var(--blue)', w: 1.5, dash: '3 3' }) + K.line(X0 - 28, Y0 + m.h * CELL, X0, Y0 + m.h * CELL, { stroke: 'var(--blue)', w: 1.5, dash: '3 3' });
    return s;
  }
  function drawFrac(c, m) {
    let s = rect(X0, Y0, UNIT, UNIT, '#fff');
    const cw = UNIT / m.d1, ch = UNIT / m.d2;
    if (m.n1) s += rect(X0, Y0, m.n1 * cw, UNIT, '#f5a25d', { op: 0.55, stroke: 'none' });
    if (m.n2) s += rect(X0, Y0, UNIT, m.n2 * ch, '#5b9bd5', { op: 0.5, stroke: 'none' });
    if (m.cells) s += rect(X0, Y0, m.n1 * cw, m.n2 * ch, '#7a4fb3', { op: 0.55, stroke: '#4c2a85', sw: 2.5 });
    for (let i = 1; i < m.d1; i++) s += K.line(X0 + i * cw, Y0, X0 + i * cw, Y0 + UNIT, { stroke: 'var(--ink)', w: 1 });
    for (let j = 1; j < m.d2; j++) s += K.line(X0, Y0 + j * ch, X0 + UNIT, Y0 + j * ch, { stroke: 'var(--ink)', w: 1 });
    s += rect(X0, Y0, UNIT, UNIT, 'none', { sw: 2 });
    // 右边：两个分数和改分母的按钮
    const bx = X0 + UNIT + 34;
    s += T(bx + 44, Y0 + 14, '竖着切 ' + m.d1 + ' 份，涂 ' + m.n1 + ' 份', { size: 12, fill: '#a85410', weight: 700 });
    s += pickBtn(bx, Y0 + 22, '−', 'd1', Math.max(1, m.d1 - 1), '竖着少切一份') + pickBtn(bx + 28, Y0 + 22, '＋', 'd1', Math.min(12, m.d1 + 1), '竖着多切一份');
    s += T(bx + 80, Y0 + 38, m.n1 + '/' + m.d1, { size: 15, weight: 700, fill: '#a85410' });
    s += T(bx + 44, Y0 + 74, '横着切 ' + m.d2 + ' 份，取 ' + m.n2 + ' 份', { size: 12, fill: '#1d5fa8', weight: 700 });
    s += pickBtn(bx, Y0 + 82, '−', 'd2', Math.max(1, m.d2 - 1), '横着少切一份') + pickBtn(bx + 28, Y0 + 82, '＋', 'd2', Math.min(12, m.d2 + 1), '横着多切一份');
    s += T(bx + 80, Y0 + 98, m.n2 + '/' + m.d2, { size: 15, weight: 700, fill: '#1d5fa8' });
    s += T(bx + 44, Y0 + 138, '重叠（紫色）：', { size: 12, fill: '#4c2a85', weight: 700 });
    s += T(bx + 44, Y0 + 160, c.masked ? '？' : m.cells + '/' + m.total, { size: 18, weight: 700, fill: '#4c2a85' });
    return s;
  }
  function drawDec(c, m) {
    let s = '', y = 0, k = 0;
    for (const hh of m.hs) {
      let x = 0;
      for (const ww of m.ws) {
        const px = X0 + x * TEN, py = Y0 + y * TEN, pw = ww * TEN, ph = hh * TEN;
        s += rect(px, py, pw, ph, COL[k % COL.length], { op: 0.85 });
        if (m.parts > 1) {
          if (pw >= 56 && ph >= 34) s += T(px + pw / 2, py + ph / 2 - 2, dec(ww, 1) + '×' + dec(hh, 1), { size: 12 }) + T(px + pw / 2, py + ph / 2 + 13, '= ' + dec(ww * hh, 2), { size: 13, weight: 700 });
          else if (pw >= 30 && ph >= 16) s += T(px + pw / 2, py + ph / 2 + 5, dec(ww * hh, 2), { size: 11, weight: 700 });
        }
        x += ww; k++;
      }
      y += hh;
    }
    // 细线是 0.1，粗线是 1
    for (let i = 1; i < m.da; i++) s += K.line(X0 + i * TEN, Y0, X0 + i * TEN, Y0 + m.db * TEN, { stroke: '#8a94a8', w: i % 10 ? 0.3 : 1.4 });
    for (let j = 1; j < m.db; j++) s += K.line(X0, Y0 + j * TEN, X0 + m.da * TEN, Y0 + j * TEN, { stroke: '#8a94a8', w: j % 10 ? 0.3 : 1.4 });
    if (m.split) {
      if (m.ws.length > 1) s += K.line(X0 + m.ws[0] * TEN, Y0 - 4, X0 + m.ws[0] * TEN, Y0 + m.db * TEN, { stroke: 'var(--blue)', w: 2.5 });
      if (m.hs.length > 1) s += K.line(X0 - 4, Y0 + m.hs[0] * TEN, X0 + m.da * TEN, Y0 + m.hs[0] * TEN, { stroke: 'var(--blue)', w: 2.5 });
    }
    s += rect(X0, Y0, m.da * TEN, m.db * TEN, 'none', { sw: 2 });
    let x = 0; for (const ww of m.ws) { s += T(X0 + (x + ww / 2) * TEN, Y0 + m.db * TEN + 16, dec(ww, 1), { size: 13, weight: 700 }); x += ww; }
    let yy = 0; for (const hh of m.hs) { s += T(X0 + m.da * TEN + 24, Y0 + (yy + hh / 2) * TEN + 5, dec(hh, 1), { size: 13, weight: 700 }); yy += hh; }
    // 拆开 / 合起来的按钮
    const can = m.split || m.da >= 10 || m.db >= 10, lab = m.split ? '合起来' : '✂ 拆成整数和小数';
    s += '<g data-dsplit="' + (m.split ? 1 : 0) + '"' + (can ? ' data-pick-set="' + encodeURIComponent(JSON.stringify({ split: !m.split })) + '" style="cursor:pointer"' : ' opacity="0.38"') + '><title>' + K.esc(m.split ? '两条边合回去' : can ? '两条边都在整数处切开：整数部分和小数部分分开乘' : '两条边都不到 1，没有整数部分可拆') + '</title>' +
      K.rect(X0 + 20, Y0 - 36, 150, 24, { fill: '#fff', stroke: can ? 'var(--blue)' : '#8a94a8', r: 7, w: 1.5 }) + T(X0 + 95, Y0 - 19, lab, { size: 12, weight: 700 }) + '</g>';
    return s;
  }
  function drawAlg(c, m) {
    const aw = m.a * CELL, bh = m.b * CELL;
    let s = rect(X0, Y0, XLEN, XLEN, COL[0]) + T(X0 + XLEN / 2, Y0 + XLEN / 2 + 6, 'x²', { size: 17, weight: 700 });
    if (m.a) {
      s += rect(X0 + XLEN, Y0, aw, XLEN, COL[1]);
      for (let i = 1; i < m.a; i++) s += K.line(X0 + XLEN + i * CELL, Y0, X0 + XLEN + i * CELL, Y0 + XLEN, { stroke: '#8a94a8', w: 0.5 });
      if (aw >= 30) s += T(X0 + XLEN + aw / 2, Y0 + XLEN / 2 + 5, m.a + 'x', { size: 14, weight: 700 });
    }
    if (m.b) {
      s += rect(X0, Y0 + XLEN, XLEN, bh, COL[2]);
      for (let j = 1; j < m.b; j++) s += K.line(X0, Y0 + XLEN + j * CELL, X0 + XLEN, Y0 + XLEN + j * CELL, { stroke: '#8a94a8', w: 0.5 });
      if (bh >= 16) s += T(X0 + XLEN / 2, Y0 + XLEN + bh / 2 + 5, m.b + 'x', { size: 14, weight: 700 });
    }
    if (m.a && m.b) {
      s += rect(X0 + XLEN, Y0 + XLEN, aw, bh, COL[3]);
      for (let i = 1; i < m.a; i++) s += K.line(X0 + XLEN + i * CELL, Y0 + XLEN, X0 + XLEN + i * CELL, Y0 + XLEN + bh, { stroke: '#8a94a8', w: 0.5 });
      for (let j = 1; j < m.b; j++) s += K.line(X0 + XLEN, Y0 + XLEN + j * CELL, X0 + XLEN + aw, Y0 + XLEN + j * CELL, { stroke: '#8a94a8', w: 0.5 });
      if (aw >= 30 && bh >= 16) s += T(X0 + XLEN + aw / 2, Y0 + XLEN + bh / 2 + 5, String(m.p0), { size: 14, weight: 700 });
    }
    // 边上的长度
    s += T(X0 + XLEN / 2, Y0 - 8, 'x', { size: 14, weight: 700 }) + (m.a ? T(X0 + XLEN + aw / 2, Y0 - 8, String(m.a), { size: 14, weight: 700 }) : '');
    s += T(X0 - 14, Y0 + XLEN / 2 + 5, 'x', { size: 14, weight: 700 }) + (m.b ? T(X0 - 14, Y0 + XLEN + bh / 2 + 5, String(m.b), { size: 14, weight: 700 }) : '');
    return s;
  }
  // 画布里图形下面那几行算式从哪里开始
  const textTop = (m, cl) => (m.mode === 0 ? Y0 + Math.max(12 * CELL, m.h * (cl || cellOf(m))) + 34 : m.mode === 1 ? Y0 + UNIT + 40 : m.mode === 3 ? Y0 + DBMAX * TEN + 34 : Y0 + XLEN + AMAX * CELL + 30);

  // 把手：每个把手说明自己在哪、拖到 p（画布像素）时该把哪些属性改成什么
  function grips(c) {
    const p = c.props, m = model(p), out = [];
    if (m.mode === 0) {
      // 拖动的换算用按下那一刻（c0）的格子大小；切刀按 cutGrain 取整
      const cl0 = (c0) => cellOf(model(c0.props), c0.young), toX = (q, c0) => Math.round((q.x - X0) / cl0(c0)), toY = (q, c0) => Math.round((q.y - Y0) / cl0(c0));
      const cutX = (q, c0) => K.big.snap((q.x - X0) / cl0(c0), cutGrain(cl0(c0))), cutY = (q, c0) => K.big.snap((q.y - Y0) / cl0(c0), cutGrain(cl0(c0)));
      const CELL = cellNow(c, m);
      const txt = (list) => list.join(',');
      // 低年级（c.young，1、2 年级的题，2026-11-29）：长的把手放在右边那条边的上头、宽的把手放在下边那条边的左头（离开长方形 YG 像素，
      //   1 × 1 也不会挤在一起，js/ui/young-aid.js 能把两个都放大到 44）。长、宽都在 10 以内（格子画大了，见 cellOf）时两把 ✂ 放在长方形右上外面、长的把手右边 44 像素，
      //   一上一下隔开 44（上面那把离卡片顶 22，放大的点击区不被标题栏切掉）（2026-12-05 G2：以前长方形小就不放 ✂，1 × 1、4 × 2 要先拖大才能切）；更大的 ✂ 挪到 (X0 + 16, Y0 − 28) 和 (X0 − 28, Y0 + 16)，
      //   两个 ✂ 斜着隔开 44，和长、宽的把手也隔得开（随机出的两位数乘法题也是 1 年级，要能切）
      const yg = !!c.young, YG = 28;
      out.push({ id: 'w', x: X0 + m.w * CELL, y: yg ? Y0 - YG : Y0 + m.h * CELL / 2, shape: 'bar-v', cursor: 'ew-resize', tip: '左右拖：改长',
        drag: (c0, q) => { const w = clamp(toX(q, c0), 1, WMAX); return { w, vcuts: txt(cuts(c0.props.vcuts, w)) }; }, say: (c1) => '长 ' + c1.props.w });
      out.push({ id: 'h', x: yg ? X0 - YG : X0 + m.w * CELL / 2, y: Y0 + m.h * CELL, shape: 'bar-h', cursor: 'ns-resize', tip: '上下拖：改宽',
        drag: (c0, q) => { const h = clamp(toY(q, c0), 1, HMAX); return { h, hcuts: txt(cuts(c0.props.hcuts, h)) }; }, say: (c1) => '宽 ' + c1.props.h });
      const ys = yg && m.w <= 10 && m.h <= 10, SX = X0 + m.w * CELL + 44;   // ys：低年级小长方形，✂ 放在右上外面
      // 新切一刀：从角上的 ✂ 拖出来；已有的刀：拖着挪，拖到边上就是去掉
      out.push({ id: 'vnew', x: ys ? SX : yg ? X0 + 16 : X0, y: ys ? Y0 - 22 : yg ? Y0 - YG : Y0 - 18, r: 9, text: '✂', cursor: 'col-resize', tip: ys ? '拖到长方形上面：竖着切一刀' : '往右拖：竖着切一刀',
        drag: (c0, q) => { const x = cutX(q, c0), w = model(c0.props).w; return x > 0 && x < w ? { vcuts: txt(cuts(c0.props.vcuts + ',' + x, w)) } : { vcuts: txt(cuts(c0.props.vcuts, w)) }; },
        say: (c1) => (model(c1.props).w <= 1 ? '长只有 1 格，竖着切不开' : '竖着切在 ' + (cuts(c1.props.vcuts, WMAX + 1).join('、') || '（还没切）')) });   // 长只有 1（2026-12-06 H2）：拖着剪刀时说清楚为什么切不开
      m.vc.forEach((v, i) => out.push({ id: 'v' + i, x: X0 + v * CELL, y: Y0 - 18, r: 7, cursor: 'col-resize', tip: '拖着挪这一刀；拖到边上就去掉',
        drag: (c0, q) => { const m0 = model(c0.props), rest = m0.vc.filter((_, j) => j !== i), x = cutX(q, c0); return { vcuts: txt(cuts(rest.concat(x > 0 && x < m0.w ? [x] : []).join(','), m0.w)) }; },
        say: (c1) => '竖着切在 ' + (cuts(c1.props.vcuts, WMAX + 1).join('、') || '（去掉了）') }));
      out.push({ id: 'hnew', x: ys ? SX : yg ? X0 - YG : X0 - 18, y: ys ? Y0 + 22 : yg ? Y0 + 16 : Y0, r: 9, text: '✂', cursor: 'row-resize', tip: ys ? '拖到长方形旁边：横着切一刀' : '往下拖：横着切一刀',
        drag: (c0, q) => { const y = cutY(q, c0), h = model(c0.props).h; return y > 0 && y < h ? { hcuts: txt(cuts(c0.props.hcuts + ',' + y, h)) } : { hcuts: txt(cuts(c0.props.hcuts, h)) }; },
        say: (c1) => (model(c1.props).h <= 1 ? '宽只有 1 格，横着切不开' : '横着切在 ' + (cuts(c1.props.hcuts, HMAX + 1).join('、') || '（还没切）')) });
      m.hc.forEach((v, i) => out.push({ id: 'hc' + i, x: X0 - 18, y: Y0 + v * CELL, r: 7, cursor: 'row-resize', tip: '拖着挪这一刀；拖到边上就去掉',
        drag: (c0, q) => { const m0 = model(c0.props), rest = m0.hc.filter((_, j) => j !== i), y = cutY(q, c0); return { hcuts: txt(cuts(rest.concat(y > 0 && y < m0.h ? [y] : []).join(','), m0.h)) }; },
        say: (c1) => '横着切在 ' + (cuts(c1.props.hcuts, HMAX + 1).join('、') || '（去掉了）') }));
    } else if (m.mode === 3) {
      out.push({ id: 'da', x: X0 + m.da * TEN, y: Y0 + m.db * TEN / 2, shape: 'bar-v', cursor: 'ew-resize', tip: '左右拖：改长（一次 0.1）',
        drag: (c0, q) => ({ da: clamp(Math.round((q.x - X0) / TEN), 1, DAMAX) }), say: (c1) => '长 ' + dec(clamp(c1.props.da, 1, DAMAX), 1) });
      out.push({ id: 'db', x: X0 + m.da * TEN / 2, y: Y0 + m.db * TEN, shape: 'bar-h', cursor: 'ns-resize', tip: '上下拖：改宽（一次 0.1）',
        drag: (c0, q) => ({ db: clamp(Math.round((q.y - Y0) / TEN), 1, DBMAX) }), say: (c1) => '宽 ' + dec(clamp(c1.props.db, 1, DBMAX), 1) });
    } else if (m.mode === 1) {
      out.push({ id: 'n1', x: X0 + m.n1 * UNIT / m.d1, y: Y0 + UNIT + 12, shape: 'bar-v', cursor: 'ew-resize', tip: '左右拖：竖着涂几份',
        drag: (c0, q) => { const d = model(c0.props).d1; return { n1: clamp(Math.round((q.x - X0) / UNIT * d), 0, d) }; }, say: (c1) => '涂 ' + c1.props.n1 + '/' + c1.props.d1 });
      out.push({ id: 'n2', x: X0 - 12, y: Y0 + m.n2 * UNIT / m.d2, shape: 'bar-h', cursor: 'ns-resize', tip: '上下拖：横着取几份',
        drag: (c0, q) => { const d = model(c0.props).d2; return { n2: clamp(Math.round((q.y - Y0) / UNIT * d), 0, d) }; }, say: (c1) => '取 ' + c1.props.n2 + '/' + c1.props.d2 });
    } else {
      out.push({ id: 'a', x: X0 + XLEN + m.a * CELL, y: Y0 + XLEN / 2, shape: 'bar-v', cursor: 'ew-resize', tip: '左右拖：这条边是 x + 几',
        drag: (c0, q) => ({ a: clamp(Math.round((q.x - X0 - XLEN) / CELL), 0, AMAX) }), say: (c1) => 'x + ' + c1.props.a });
      out.push({ id: 'b', x: X0 + XLEN / 2, y: Y0 + XLEN + m.b * CELL, shape: 'bar-h', cursor: 'ns-resize', tip: '上下拖：这条边是 x + 几',
        drag: (c0, q) => ({ b: clamp(Math.round((q.y - Y0 - XLEN) / CELL), 0, AMAX) }), say: (c1) => 'x + ' + c1.props.b });
    }
    return out;
  }

  const I = (lo, hi, d, label, write) => ({ type: 'int', label, default: d, min: lo, max: hi, write: write !== false });
  U.registerPack({
    id: 'areamodel', version: 1,
    types: {
      areamodel: {
        workspaceRole: 'none', handles: true, compactPorts: true, bench: true, essence: ['E5', 'E2'],
        label: '面积模型', prefix: '面积模型', group: '数与运算', grades: [2, 9],
        alias: ['乘法', '分配律', '面积', '竖式乘法', '分数乘法', '多项式乘法', '因式分解', '完全平方', '点阵', '代数砖'],
        props: {
          mode: { type: 'choice', label: '用来做什么', default: 0, choices: MODES, write: true },
          w: Object.assign(I(1, WMAX, 13, '长'), { qmax: 30 }), h: Object.assign(I(1, HMAX, 7, '宽'), { qmax: 20 }),   // qmax：随机出题“找全”时一个一个试到几（problems/zzz-quiz.js 的 derive）
          vcuts: { type: 'text', label: '竖着切在（用逗号分开）', default: '', write: true },
          hcuts: { type: 'text', label: '横着切在（用逗号分开）', default: '', write: true },
          d1: I(1, 12, 2, '竖着切几份'), n1: I(0, 12, 1, '竖着涂几份'), d2: I(1, 12, 3, '横着切几份'), n2: I(0, 12, 1, '横着取几份'),
          a: I(0, AMAX, 2, '一条边是 x + 几'), b: I(0, AMAX, 3, '另一条边是 x + 几'),
          da: I(1, DAMAX, 23, '小数乘法：长是几个 0.1（23 就是 2.3）'), db: I(1, DBMAX, 14, '小数乘法：宽是几个 0.1（14 就是 1.4）'),
          split: { type: 'bool', label: '小数乘法：在整数处拆开', default: false, write: true },
          show: { type: 'bool', label: '显示算式', default: true, write: true },
        },
        outputs: {
          area: { dim: null, kind: 'num', label: '面积（积）' },
          parts: { dim: null, kind: 'num', label: '切成几块' },
          friendly: { dim: null, kind: 'num', label: '每段都好算（整十或不到十）：1 是，0 否' },
          perim: { dim: null, kind: 'num', label: '周长' },
          square: { dim: null, kind: 'num', label: '是正方形：1 是，0 否' },
          cells: { dim: null, kind: 'num', label: '重叠的格数（分数乘法的分子）' },
          total: { dim: null, kind: 'num', label: '总格数（分数乘法的分母）' },
          p1: { dim: null, kind: 'num', label: '展开后 x 的系数' },
          p0: { dim: null, kind: 'num', label: '展开后的常数' },
          cv: { dim: null, kind: 'num', label: '竖着第一刀切在第几格（没切是 0）' },
          ch: { dim: null, kind: 'num', label: '横着第一刀切在第几格（没切是 0）' },
        },
        icon: () => K.rect(10, 8, 30, 28, { fill: COL[0], stroke: 'var(--ink)', r: 0 }) + K.rect(40, 8, 14, 28, { fill: COL[1], stroke: 'var(--ink)', r: 0 }),
        // 整数乘法的长方形大了，卡片跟着变大（原点在左上角，所以拖的时候把手还是跟着鼠标）
        // opt.drag（js/ui/stage-core.js 的 geom：正在拖这张卡片的把手）：按按下那一刻的格子大小算，卡片跟着鼠标长
        size: (e, opt) => { const p = (e && e.props) || {}; if (+p.mode === 3) return [460, 420]; if (+p.mode !== 0 && p.mode !== undefined) return [430, 400]; const m = { w: clamp(+p.w || 13, 1, WMAX), h: clamp(+p.h || 7, 1, HMAX) }, yg = !!(opt && (opt.young || (opt.drag && opt.drag.young))), cl = dragCell(opt) || cellOf(m, yg); return [Math.max(cl < BASE ? 500 : 430, X0 + m.w * cl + 50 + (yg && cl > CELL ? 44 : 0)), Math.max(400, Y0 + Math.max(12 * CELL, m.h * cl) + 34 + 3 * 20 + 30 + (cl < BASE ? 20 : 0))]; },
        dragRescale: true,   // 拖过档时图以把手为中心缩一档（js/ui/stage-drag.js 的 rescale，2026-12-05）
        grips,
        compute: (c) => {
          const m = model(c.props);
          if (m.mode === 1) return { area: num(m.area), cells: num(m.cells), total: num(m.total), parts: num(m.total), friendly: num(0), perim: num(4), square: num(1), p1: num(0), p0: num(0), cv: num(0), ch: num(0) };
          if (m.mode === 3) return { area: num(m.area), parts: num(m.parts), cells: num(m.cells), total: num(100), friendly: num(0), perim: num(Q(2 * (m.da + m.db), 10)), square: num(m.da === m.db ? 1 : 0), p1: num(0), p0: num(0), cv: num(m.split && m.ws.length > 1 ? m.ws[0] / 10 : 0), ch: num(m.split && m.hs.length > 1 ? m.hs[0] / 10 : 0) };
          if (m.mode === 2) return { p1: num(m.p1), p0: num(m.p0), square: num(m.square), parts: num((m.a ? 2 : 1) * (m.b ? 2 : 1)), friendly: num(0), cells: num(0), total: num(0), cv: num(0), ch: num(0) };
          return { area: num(m.area), parts: num(m.parts), friendly: num(m.friendly), perim: num(m.perim), square: num(m.square), cells: num(0), total: num(0), p1: num(0), p0: num(0), cv: num(m.vc[0] || 0), ch: num(m.hc[0] || 0) };
        },
        badge: (c) => { const m = model(c.props); if (m.mode === 3) return dec(m.da, 1) + ' × ' + dec(m.db, 1) + (c.masked ? '' : ' = ' + dec(m.cells, 2)); return m.mode === 0 ? m.w + ' × ' + m.h + ' = ' + m.area : m.mode === 1 ? (c.masked ? '' : Q.show(m.area)) : ''; },
        draw: (c) => {
          const m = model(c.props);
          const cl = m.mode === 0 ? cellNow(c, m) : CELL;
          let s = m.mode === 0 ? drawInt(c, m, cl) : m.mode === 1 ? drawFrac(c, m) : m.mode === 3 ? drawDec(c, m) : drawAlg(c, m);
          if (c.props.show) { const ls = lines(m), y0 = textTop(m, m.mode === 0 ? cl : 0); ls.forEach((t, i) => { s += K.text(X0 - 20, y0 + i * 20, t, { size: 14, weight: i === 0 ? 700 : 400, anchor: 'start', fill: 'var(--ink)' }); }); }
          // 数大了格子画小了：在算式下面说一句一格是多少（按画出来的格子大小：拖的时候比例尺冻结，这句也不变）
          if (m.mode === 0 && cl < BASE) s += K.big.unitNote(X0 - 20, textTop(m, cl) + 3 * 20 + 2, cl >= FINE ? '数大了，格子画小了：一小格还是 1 × 1；粗线每 10 一条' : '格子太小，细线不画了：每个方块是 10 × 10 = 100 小格', 'start');
          return s;
        },
      },
    },
  });
  U.AreaModel = { model, cuts, lines, MODES, dec, WMAX, HMAX };
})(typeof globalThis !== 'undefined' ? globalThis : window);
