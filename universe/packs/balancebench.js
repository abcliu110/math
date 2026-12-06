/* 器材包 balancebench：天平与方程（docs/instrument-design.md 第 4 节的第二个操作台）。
 * 两个盘里放着“盒子”（重量藏起来了，都一样重，就是 x）和砝码（每个重 1）。全部在卡片上直接动手：
 *   - 从盘里把一个砝码或盒子拖出来：拿走；拖到另一个盘里：挪过去；从下面的托盘往盘里拖：加一个。
 *   - 两个盘可以“连起来”（两边一起动，默认开着）：拖走一个砝码，另一个盘里的一个砝码跟着一起走；往一个盘里加，另一个盘也加。
 *     拖的时候就能看见两边同时少、同时多，式子写成“x + 5 − 1 = 12 − 1”。另一个盘里没有同样的东西，就只能拿这一边，天平会歪。
 *   - 把“两边一起动”关掉：只动一边，天平马上歪（看得见的错）；再去另一边做同样的事，天平才回来。
 *   - 下面三个按钮是“两边一起做”的快捷方式：各拿走一个砝码、各拿走一个盒子、两边都平分成几份只留一份。
 *   - 天平下面的式子跟着变；右边记下每一步的式子，平衡的打 ✓，歪了的打 ✗。
 * 目标：把一个盒子单独留在一边，另一边的砝码数就是盒子的重量。
 * 这一版的边界（如实写）：只有正整数个盒子和砝码，没有负数、没有减法；盒子的重量是整数。
 * 括号和分数系数（2026-11-28，docs/balance.md）：左盘可以放“袋子”和“切开的盒子”（属性 bags、bx、bc、cut、lp，出题人摆）。
 *   袋子：2(x + 3) 是两个一样的袋子，每袋 1 个盒子 3 个砝码；袋子封着，里面的拿不出来。点袋子或“打开袋子（去括号）”：东西都倒进盘里，2(x + 3) → 2x + 6（分配律）。
 *     也可以先“两边都平分成 2 份”：两袋只留一袋，x + 3 = 7（两条路都对）。
 *   切开的盒子：x/2 是一个盒子的一半。“两边都 × 2”：两块拼回一个整盒子，x/2 + 1 = 4 → x + 2 = 8。
 *   联动组（lineq）不认切开的盒子；袋子（2026-11-29 起）：左盘只有 k 个袋子时就是 k(ax + b)，打开袋子 = 别的台去括号（见文件末尾的适配器）。
 * 大数（2026-11-28，docs/instrument-design.md 增强 7 第二轮）：每盘最多 20 个盒子、999 个砝码，盒子重量到 200。
 *   砝码多于 30 个（任何一盘）就像计数块那样画：100 一块、10 一条、1 一个；拖一条是两边各拿走 10，拖一块是 100；托盘里多一条“10”。
 *   盒子多于 6 个折叠：画头 4 个、“…”、最后 1 个，上面写一共几个。
 *   摞不过横梁（2026-11-29）：盘里的东西最高摞到横梁下面 3 像素（ROOM）。计数块摞不下就按比例画小（BIGK：0.85、0.7……，20 个盒子 999 个砝码是 0.7）；
 *   一个一个画的砝码（30 个以内）摞不下就画成 10 像素一个、不写“1”（以前 6 个盒子 30 个砝码会摞过横梁）。
 * 比一比（cmp，2026-11-29，解法图鉴第三页的追问“三个人，哪种做法最容易接着用”）：卡片下面接一块，解出来以后“我选”点一种做法、“因为”点一个理由，
 *   没有标准答案，两个都选了就记进研究本（卡片上的📒）。台面不认孩子用的是哪种做法。属性 cmp、cways、cwhys、cway、cwhy（都藏着），输出 chose。
 * 右盘的袋子和袋子旁边的砝码（2026-12-05，联动组 lineq 的 m、e）：右盘也能放袋子（属性 rbags、rbx、rbc），3(x + 2) = 2(x + 5) 两边都是袋子；
 *   左盘袋子旁边放着的砝码就是括号外面的数：2(x + 3) + 1。点哪个盘的袋子就打开哪边；按钮先打开左边的。
 *   袋子很多、每袋砝码很多（6 袋每袋 30 个）时：袋子里 10 个砝码画成一条（像计数块），左盘摆不下就整盘按比例画小（BAGK），袋子旁边的砝码摆不下就摞在袋子上面。
 * 气球（2026-12-06，括号里的减号 k(x − 3)、去括号以后的 2x − 6）：气球往上拉，一个气球抵一个砝码（−1）。盘里的砝码数 lc、rc 和每袋的砝码数 bc、rbc 可以是负的：负几就是几个气球。
 *   一个盘里不会同时有砝码和气球：往有气球的盘里放一个砝码，就抵掉一个气球（两样一起没了）；往有砝码的盘里挂一个气球，就抵掉一个砝码。
 *   托盘里多一个气球（题目里有气球时，属性 ups）：往盘里拖是两边各挂一个（两边同时减 1）；把盘里的气球拖出来是拿走（两边同时加 1，另一个盘里也要有气球）。
 *   2x − 6 = 8 两边同时加 6：两边各放 6 个砝码，左盘的 6 个气球被抵掉，2x = 14（按钮“两边各放 6 个砝码”一下做完）。
 *   气球多了（一个盘多于 30 个）10 个一串；每盘最多 UMAX 个。袋子里也能装气球：2(x − 3) 是两袋，每袋 1 个盒子 3 个气球。
 * 袋子按比例画小（2026-12-06）：每袋砝码不多于 9 个时也试一行 5 个（矮一点），袋子里的盒子至少 12 像素；袋子画得再小，点击区也至少 44 × 44（透明的一块，比袋子大）。
 * 和旧的“解方程天平”（eqscale）的差别：那一台只能在属性面板里改四个数；这一台直接拖。旧的先保留，题目没搬完。 */
(function (G) {
  'use strict';
  const U = G.U, Q = U.Q, K = U.kit;
  const num = (n) => U.val('num', Q(n), { dim: null });
  const BMAX = 20, WMAX = 999, XMAX = 200, OLDW = 30, BSHOW = 6;   // OLDW：砝码不超过这么多还一个一个画（和以前一样）；BSHOW：盒子超过这么多折叠
  const AMT = { b: 1, w: 1, t: 10, h: 100, u: 1, v: 10 };   // 把手 id 的第二个字母：b 盒子，w 一个砝码，t 十个一条，h 一百一块，u 一个气球，v 十个气球一串
  const UMAX = 99, UBAG = 30;   // 一个盘里最多几个气球；每袋最多几个气球
  const bigOf = (s) => Math.max(s.lc, s.rc) > OLDW;
  const TEN_X = 199, UTRAY_X = 264;   // 大数时托盘里“10”那一条放在哪；有气球的题托盘里的气球放在哪
  const W = 640, CX = 220, BEAM_Y = 54, ARM = 120, PAN_DROP = 96, PAN_W = 180, TRAY_Y = 268;
  const BOX = 30, WT = 17, HB = 20, TW = 6, TH = 28, OW = 10;   // 大数时：一百一块 HB × HB，十个一条 TW × TH，一个 OW × OW
  const ROOM = PAN_DROP - 3, BIGK = [1, 0.85, 0.7, 0.6, 0.5, 0.4];   // 盘里的东西最高摞到横梁下面 3 像素；计数块摞不下时按这几档缩小
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  // 袋子（括号）和切开的盒子（分数系数），2026-11-28 加（docs/balance.md）：只放在左盘。
  //   bags 个一样的袋子，每袋装 bx 个盒子、bc 个砝码：2(x + 3) 就是 2 袋、每袋 1 个盒子 3 个砝码。袋子封着，里面的东西拿不出来；点袋子“打开”就是去括号（分配律）。
  //   lp 块“切开的盒子”，每块是一个盒子的 1/cut：x/2 就是 cut = 2、lp = 1。两边都 × cut，cut 块拼回一个整盒子。
  const BAGMAX = 6, PMAX = 12, CUTMAX = 6;
  // lc、rc、bc、rbc 是负的：那么多个气球（2026-12-06）
  const st = (p) => ({ lx: clamp(p.lx, 0, BMAX), lc: clamp(p.lc, -UMAX, WMAX), rx: clamp(p.rx, 0, BMAX), rc: clamp(p.rc, -UMAX, WMAX), x0: p.x0,
    bags: clamp(+p.bags || 0, 0, BAGMAX), bx: clamp(+p.bx || 0, 0, 3), bc: clamp(+p.bc || 0, -UBAG, 30), cut: clamp(+p.cut || 1, 1, CUTMAX), lp: clamp(+p.lp || 0, 0, PMAX),
    rbags: clamp(+p.rbags || 0, 0, BAGMAX), rbx: clamp(+p.rbx || 0, 0, 3), rbc: clamp(+p.rbc || 0, -UBAG, 30) });
  // 这一台上有没有气球（托盘里放不放气球）：题目摆了气球（ups），或者现在盘里、袋子里有气球
  const upsOf = (p, s) => !!p.ups || s.lc < 0 || s.rc < 0 || (s.bags && s.bc < 0) || (s.rbags && s.rbc < 0);
  // 重量都乘 cut 算（切开的一块是 x0 / cut，乘了以后都是整数）
  const weigh = (s) => { const k = s.cut || 1; return { l: (s.lx * s.x0 + s.lc + (s.bags || 0) * ((s.bx || 0) * s.x0 + (s.bc || 0))) * k + (s.lp || 0) * s.x0, r: (s.rx * s.x0 + s.rc + (s.rbags || 0) * ((s.rbx || 0) * s.x0 + (s.rbc || 0))) * k, k }; };
  const balanced = (s) => { const w = weigh(s); return w.l === w.r; };
  const plain = (s) => !s.bags && !s.lp && !s.rbags;   // 没有袋子、没有切开的盒子
  // 解出来了：一边只有一个盒子，另一边只有砝码，而且平衡
  const solvedOf = (s) => (!balanced(s) || !plain(s) ? null : s.lx === 1 && s.lc === 0 && s.rx === 0 ? s.rc : s.rx === 1 && s.rc === 0 && s.lx === 0 ? s.lc : null);
  // 进度：0 两边都还混着；1 盒子只在一边、砝码只在另一边（平衡）；2 解出来了
  const stageOf = (s) => (solvedOf(s) !== null ? 2 : plain(s) && balanced(s) && ((s.lc === 0 && s.rx === 0 && s.lx > 0) || (s.rc === 0 && s.lx === 0 && s.rx > 0)) ? 1 : 0);
  // 一边写出来；数是负的（气球）写成减：2x − 6、x − 3
  const side = (x, c) => { let t = x ? (x === 1 ? '' : x) + 'x' : ''; if (c > 0) t += (t ? ' + ' : '') + c; else if (c < 0) t += (t ? ' − ' : '−') + -c; else if (!x) t = '0'; return t; };
  const joinT = (a) => a.join(' + ').replace(/ \+ −/g, ' − ');
  // 左边：袋子写成括号 2(x + 3)，切开的写成 x/2、3x/4
  const leftText = (s) => {
    const a = [];
    if (s.bags) a.push((s.bags === 1 ? '' : s.bags) + '(' + side(s.bx, s.bc) + ')');
    if (s.lp) a.push((s.lp === 1 ? '' : s.lp) + 'x/' + s.cut);
    if (s.lx || s.lc || !a.length) a.push(side(s.lx, s.lc));
    return joinT(a).replace(/ \+ 0$/, '');
  };
  const rightText = (s) => (s.rbags ? joinT([(s.rbags === 1 ? '' : s.rbags) + '(' + side(s.rbx, s.rbc) + ')'].concat(s.rx || s.rc ? [side(s.rx, s.rc)] : [])) : side(s.rx, s.rc));
  const eqText = (s) => leftText(s) + (balanced(s) ? ' = ' : ' ≠ ') + rightText(s);
  const key = (s) => [s.lx, s.lc, s.rx, s.rc].concat(plain(s) ? [] : [s.bags || 0, s.lp || 0]).concat(s.rbags ? [s.rbags] : []).join(',');
  const parseLog = (t) => String(t || '').split(';').filter(Boolean).map((r) => { const a = r.split(',').map(Number); return (a.length === 4 || a.length === 6 || a.length === 7) && a.every((n, i) => Number.isInteger(n) && (n >= 0 || i === 1 || i === 3)) ? { lx: a[0], lc: a[1], rx: a[2], rc: a[3], bags: a[4] || 0, lp: a[5] || 0, rbags: a[6] || 0 } : null; }).filter(Boolean);
  // 改成新的状态，并把它记进步骤里（和上一步一样就不记）
  function to(p0, n) {
    const s0 = st(p0), s = st(Object.assign({}, p0, n));
    if (key(s) === key(s0)) return {};
    const log = parseLog(p0.steps).map((r) => key(Object.assign({}, s0, r))); if (!log.length) log.push(key(s0));
    if (log[log.length - 1] !== key(s)) log.push(key(s));
    const o = { lx: s.lx, lc: s.lc, rx: s.rx, rc: s.rc, steps: log.slice(-12).join(';') };
    if (s0.bags || s.bags) o.bags = s.bags;
    if (s0.lp || s.lp) o.lp = s.lp;
    if (s0.rbags || s.rbags) o.rbags = s.rbags;
    return o;
  }
  // 打开袋子（去括号）：每袋里的盒子、砝码都倒进盘里。R：打开右盘的袋子（2026-12-05）
  const openBags = (p, R) => { const s = st(p); return R ? (s.rbags ? to(p, { rbags: 0, rx: s.rx + s.rbags * s.rbx, rc: s.rc + s.rbags * s.rbc }) : {}) : s.bags ? to(p, { bags: 0, lx: s.lx + s.bags * s.bx, lc: s.lc + s.bags * s.bc }) : {}; };
  // 两边都 × k；切开的盒子凑够 cut 块拼成一个整盒子
  const timesOf = (p, k) => {
    const s = st(p), lp = s.lp * k, n = { lx: s.lx * k + Math.floor(lp / s.cut), lp: lp % s.cut, lc: s.lc * k, rx: s.rx * k, rc: s.rc * k, bags: s.bags * k, rbags: s.rbags * k };
    return n.lx > BMAX || n.rx > BMAX || n.lc > WMAX || n.rc > WMAX || n.lc < -UMAX || n.rc < -UMAX || n.bags > BAGMAX || n.rbags > BAGMAX ? null : to(p, n);
  };

  const synced = (p) => p.sync !== false && p.sync !== 0;
  // 两边都平分成几份：先找 6 以内最大的（和以前一样），没有再找 7 到 BMAX 的
  const splitOf = (s) => { if (s.lx + s.rx + (s.bags || 0) + (s.lp || 0) + (s.rbags || 0) === 0) return 0; const all = (k) => [s.lx, s.lc, s.rx, s.rc, s.bags || 0, s.lp || 0, s.rbags || 0].every((v) => v % k === 0); for (let k = 6; k >= 2; k--) if (all(k)) return k; for (let k = BMAX; k > 6; k--) if (all(k)) return k; return 0; };
  const NAME = { x: '盒子', 1: '砝码', u: '气球' };
  // 这一下拖动会做什么。返回 { n: 要改的数, fx: 画面上要表现的事 }
  //   fx.both：两边一起（sign −1 拿走、+1 加上）；fx.lone：只动了这一边；fx.move：从一个盘挪到另一个盘
  //   气球（kind 'u'，2026-12-06）：一个气球是 −1。盘里的数是砝码减气球（lc 负几就是几个气球），所以挂上一个气球 = 数减 1、拿走一个 = 数加 1；
  //   往有气球的盘里放砝码就抵掉气球（数照样加 1），往有砝码的盘里挂气球就抵掉砝码。拿走时另一个盘里要有同样的东西（砝码要有砝码、气球要有气球）。
  function plan(p0, gid, q) {
    const s0 = st(p0), at = where(q, geo(s0)), sync = synced(p0), n = {};
    const kind = gid[1] === 'b' ? 'x' : gid[1] === 'u' || gid[1] === 'v' ? 'u' : '1', suf = kind === 'x' ? 'x' : 'c', k = AMT[gid[1]] || 1;
    const val = kind === 'u' ? -k : k, lo = kind === 'x' ? 0 : -UMAX, hi = kind === 'x' ? BMAX : WMAX, okv = (v) => v >= lo && v <= hi;
    const has = (key) => (kind === 'u' ? s0[key] <= -k : s0[key] >= k);
    if (gid[0] === 's') {
      if (at === 'out') return { n, fx: null, kind, k };
      const me = (at === 'L' ? 'l' : 'r') + suf, ot = (at === 'L' ? 'r' : 'l') + suf;
      if (!okv(s0[me] + val) || (sync && !okv(s0[ot] + val))) return { n, fx: { full: true, kind, k }, kind, k };
      n[me] = s0[me] + val; if (sync) n[ot] = s0[ot] + val;
      return { n, fx: sync ? { both: true, sign: 1, kind, k } : { lone: true, sign: 1, kind, side: at, k }, kind, k };
    }
    const from = gid[0] === 'l' ? 'L' : 'R';
    const me = (from === 'L' ? 'l' : 'r') + suf, ot = (from === 'L' ? 'r' : 'l') + suf;
    if (at === from) return { n, fx: null, kind, k };
    if (at !== 'out') { if (!okv(s0[ot] + val)) return { n, fx: { full: true, kind, k }, kind, k }; n[me] = s0[me] - val; n[ot] = s0[ot] + val; return { n, fx: { move: true, kind, side: from, k }, kind, k }; }
    n[me] = s0[me] - val;
    if (sync && has(ot)) { n[ot] = s0[ot] - val; return { n, fx: { both: true, sign: -1, kind, k }, kind, k }; }
    return { n, fx: { lone: true, sign: -1, kind, side: from, noTwin: sync, k }, kind, k };
  }
  // 两步之间做了什么（步骤栏里写在式子后面）
  function opOf(a, b) {
    const d = [b.lx - a.lx, b.lc - a.lc, b.rx - a.rx, b.rc - a.rc];
    const part = (v, x) => (v ? (v > 0 ? '+' : '−') + (x && Math.abs(v) === 1 ? '' : Math.abs(v)) + x : '');
    const ab = a.bags || 0, bb = b.bags || 0, ap = a.lp || 0, bp = b.lp || 0;
    const ar = a.rbags || 0, br = b.rbags || 0;
    if (ab && !bb && d[2] === 0 && d[3] === 0 && ar === br) return '打开袋子';
    if (ar && !br && d[0] === 0 && d[1] === 0 && ab === bb) return '打开袋子';
    if (d[0] === d[2] && d[1] === d[3] && ab === bb && ap === bp && ar === br) return '两边' + part(d[0], 'x') + part(d[1], '');
    for (let k = 2; k <= BMAX; k++) if (b.lx * k === a.lx && b.lc * k === a.lc && b.rx * k === a.rx && b.rc * k === a.rc && bb * k === ab && bp * k === ap && br * k === ar) return '两边÷' + k;
    if (ap && a.rc && b.rc > a.rc && b.rc % a.rc === 0) return '两边×' + b.rc / a.rc;
    if (b.lx + b.rx === a.lx + a.rx && b.lc + b.rc === a.lc + a.rc) return '挪过去';
    return '只动一边';
  }

  // ---- 画面的几何：天平歪多少、两个盘在哪、盘里每样东西放在哪 ----
  function geo(s) {
    const w = weigh(s), d = w.l - w.r, ang = clamp(d / (Math.abs(d) + 5), -1, 1) * 13 * Math.PI / 180;
    const dy = Math.sin(ang) * ARM, dx = Math.cos(ang) * ARM;
    const L = { x: CX - dx, y: BEAM_Y + dy + PAN_DROP }, R = { x: CX + dx, y: BEAM_Y - dy + PAN_DROP };
    return { ang, L, R, beamL: { x: CX - dx, y: BEAM_Y + dy }, beamR: { x: CX + dx, y: BEAM_Y - dy }, d };
  }
  // 盘里的东西：盒子排在盘底左边（每行 3 个，多于 6 个折叠：头 4 个、“…”、最后 1 个），砝码在右边一摞一摞
  //   big（任何一盘砝码多于 OLDW）：砝码像计数块那样画，从下往上：100 一块（hunds）、10 一条（tens）、1 一个（weights，小一点）
  //   nc 是负的：盘里是 −nc 个气球（2026-12-06），放在砝码的位置（一个盘不会同时有砝码和气球），out.up；多于 OLDW 个就 10 个一串（tens）
  function items(pan, nx, nc, big, off, room) {
    const RM = room === undefined ? ROOM : room, up = nc < 0;
    if (up) { nc = -nc; big = nc > OLDW; }
    const out = { boxes: [], weights: [], tens: [], hunds: [], dots: null, boxLabel: null, big: !!big, up }, x0 = pan.x - PAN_W / 2 + 8 + (off || 0);
    const F = K.big.fold(nx, BSHOW, 4, 1), slot = (i) => ({ x: x0 + (i % 3) * (BOX + 3), y: pan.y - BOX - Math.floor(i / 3) * (BOX + 3) });
    F.idx.forEach((k, i) => { if (k === null) out.dots = slot(i); else out.boxes.push(slot(i)); });
    if (F.omitted) out.boxLabel = { x: x0 + (3 * (BOX + 3) - 3) / 2, y: pan.y - 2 * (BOX + 3) - 6, n: nx };
    const wx = x0 + Math.min(F.idx.length, 3) * (BOX + 3) + (nx ? 4 : 0), A = pan.x + PAN_W / 2 - 6 - wx;
    // 砝码摞起来最高到横梁下面 ROOM 像素以内（2026-11-29：以前 6 个盒子 30 个砝码、20 个盒子 999 个砝码会摞过横梁、摞出卡片）
    out.ws = WT; out.hb = HB; out.tw = TW; out.th = TH;
    if (!big) {
      // 一个一个画：放得下还是 17 像素、写着“1”（和以前一样）；摞得比横梁高就画小一点（10 像素一个，不写字），还是一个一个的
      const cols = Math.max(1, Math.floor(A / (WT + 2)));
      if (nc && WT + (Math.ceil(nc / cols) - 1) * (WT + 2) > RM) {
        const oc = Math.max(1, Math.floor((A + 2) / (OW + 2)));
        if (!up || OW + (Math.ceil(nc / oc) - 1) * (OW + 2) <= RM) {
          out.ws = OW; out.small = true;
          for (let i = 0; i < nc; i++) out.weights.push({ x: wx + (i % oc) * (OW + 2), y: pan.y - OW - Math.floor(i / oc) * (OW + 2) });
          return out;
        }
        out.big = true;   // 气球画小了还摞不下：10 个一串（下面的计数块画法）
      } else {
        for (let i = 0; i < nc; i++) out.weights.push({ x: wx + (i % cols) * (WT + 2), y: pan.y - WT - Math.floor(i / cols) * (WT + 2) });
        return out;
      }
    }
    // 计数块：100 一块、10 一条、1 一个，从下往上，每样横着排、一行放不下换行；摞得比横梁高就按比例画小（BIGK 一档一档试），平时和以前一样大
    const h = Math.floor(nc / 100), t = Math.floor(nc / 10) % 10, o = nc % 10;
    for (const k of BIGK) {
      const hb = Math.round(HB * k), tw = Math.max(3, Math.round(TW * k)), th = Math.round(TH * k), ow = Math.max(5, Math.round(OW * k)), L = { hunds: [], tens: [], weights: [] };
      let y = pan.y;
      const hc = Math.max(1, Math.floor((A + 1) / (hb + 1)));
      for (let i = 0; i < h; i++) L.hunds.push({ x: wx + (i % hc) * (hb + 1), y: pan.y - hb - Math.floor(i / hc) * (hb + 1) });
      if (h) y -= Math.ceil(h / hc) * (hb + 1) + 2;
      const tc = Math.max(1, Math.floor((A + 1) / (tw + 1)));
      for (let i = 0; i < t; i++) L.tens.push({ x: wx + (i % tc) * (tw + 1), y: y - th - Math.floor(i / tc) * (th + 2) });
      if (t) y -= Math.ceil(t / tc) * (th + 2) + 2;
      const oc = Math.max(1, Math.floor((A + 2) / (ow + 2)));
      for (let i = 0; i < o; i++) L.weights.push({ x: wx + (i % oc) * (ow + 2), y: y - ow - Math.floor(i / oc) * (ow + 2) });
      const top = Math.min(pan.y, ...L.hunds.map((q) => q.y), ...L.tens.map((q) => q.y), ...L.weights.map((q) => q.y));
      if (pan.y - top <= RM || k === BIGK[BIGK.length - 1]) { Object.assign(out, L, { ws: ow, hb, tw, th, k }); return out; }
    }
    return out;
  }
  // 盘里的袋子和切开的盒子（2026-11-28）：袋子从左往右排（一行放得下几个放几个，多了往上摞），切开的盒子接在后面（一行 4 块）；返回每样的位置和一共占了多宽、多高
  // 2026-12-05：右盘也能放袋子（R）；每袋砝码多于 9 个时 10 个画成一条（像计数块），剩下的一个一个画；摞得比横梁高就整盘按 BAGK 一档一档画小
  // 2026-12-06：最小一档 0.6（袋子里的盒子 12 像素；以前最小 0.42，盒子只有 8 像素）；每袋砝码不多于 9 个时，3 个一行放不下就试 5 个、9 个一行（矮一点，少缩一档）。
  //   bc 是负的：袋子里是 −bc 个气球（画在砝码的位置，o.up）
  const SB = 20, SW = 10, PCW = 16, BAGK = [1, 0.85, 0.7, 0.6, 0.5, 0.42], BAGHIT = 44;   // 袋子里的盒子、砝码画小一点；切开的一块宽 PCW；袋子的点击区至少 BAGHIT × BAGHIT
  function bagDims(f, bx, bc0, per0) {
    const bc = Math.abs(bc0), sb = Math.round(SB * f), sw = Math.max(5, Math.round(SW * f)), pad = Math.max(3, Math.round(5 * f)), o = { f, sb, sw, pad, blk: bc > 9, up: bc0 < 0, per: per0 || 3 };
    if (!o.blk) { const per = Math.min(o.per, Math.max(1, bc)); o.wW = bc ? per * (sw + 2) : 0; o.wH = Math.ceil(bc / o.per) * (sw + 2); }
    else { o.tw = Math.max(4, Math.round(6 * f)); o.os = Math.max(4, Math.round(7 * f)); const t = Math.floor(bc / 10), u = bc % 10; o.wW = t * (o.tw + 2) + (u ? 1 + Math.min(3, u) * (o.os + 1) : 0); o.wH = Math.max(sb, Math.ceil(u / 3) * (o.os + 1)); }
    o.bw = 2 * pad - 2 + bx * (sb + 2) + o.wW + 2; o.bh = Math.max(sb, o.wH) + 2 * pad;
    return o;
  }
  function extras(pan, s, R, room) {
    const n = R ? s.rbags : s.bags, bx = R ? s.rbx : s.bx, bc = R ? s.rbc : s.bc, lp = R ? 0 : s.lp, rm = room === undefined ? ROOM : room;
    const out = { bags: [], pieces: [], w: 0, h: 0, R: !!R, bx, bc };
    if (!n && !lp) return out;
    const avail = PAN_W - 8, x0 = pan.x - PAN_W / 2 + 4;
    let D = null, cols = 1;
    const pers = Math.abs(bc) > 3 && Math.abs(bc) <= 9 ? [3, 5, 9] : [3];
    fit: for (const f of BAGK) for (const per of pers) { D = bagDims(f, bx, bc, per); cols = Math.max(1, Math.min(n || 1, Math.floor((avail + 4) / (D.bw + 4)))); if (D.bw <= avail && Math.ceil(n / cols) * (D.bh + 4) - 4 <= rm) break fit; }
    out.d = D;
    for (let i = 0; i < n; i++) out.bags.push({ x: x0 + (i % cols) * (D.bw + 4), y: pan.y - D.bh - Math.floor(i / cols) * (D.bh + 4), w: D.bw, h: D.bh });
    let x1 = x0 + (n ? Math.min(n, cols) * (D.bw + 4) : 0);
    for (let i = 0; i < lp; i++) out.pieces.push({ x: x1 + (i % 4) * (PCW + 3), y: pan.y - BOX - Math.floor(i / 4) * (BOX + 3) });
    if (lp) x1 += Math.min(lp, 4) * (PCW + 3);
    out.w = x1 - x0; out.h = n ? Math.ceil(n / cols) * (D.bh + 4) - 4 : 0;
    return out;
  }
  // 两个盘里的东西放在哪（画、把手、闪都用这一份）：袋子先放，盘里散着的盒子和砝码接在袋子右边；右边放不下（不到两个砝码宽）就摞在袋子上面
  function panLay(s, g, big) {
    const lay = (pan, R, nx, nc) => {
      let ex = extras(pan, s, R);
      if (!ex.bags.length && !ex.pieces.length) return { ex, it: items(pan, nx, nc, big) };
      if ((nx || nc) && PAN_W - 8 - ex.w < 2 * (WT + 2)) {   // 散着的摞在袋子上面：袋子少占一点高度
        // 2026-12-06：先按整盘宽量一量散着的东西有多高（以前只留一个盒子或一个砝码高，计数块的一条比它高，会摞过横梁）
        //   袋子因此要画到 0.6 以下时，先让散着的东西画小（计数块按 BIGK 缩），袋子少缩
        const hOf = (rm) => { const t = items({ x: pan.x, y: 0 }, nx, nc, big, 0, rm); return 3 - Math.min(-(nx ? BOX : WT), ...t.boxes.map((q) => q.y), ...t.weights.map((q) => q.y), ...t.tens.map((q) => q.y), ...t.hunds.map((q) => q.y)); };
        ex = extras(pan, s, R, ROOM - hOf());
        if (ex.d && ex.d.f < 0.6) { const ex2 = extras(pan, s, R, ROOM - hOf(1)); if (ex2.d.f > ex.d.f) ex = ex2; }
        return { ex, it: items({ x: pan.x, y: pan.y - ex.h - 3 }, nx, nc, big, 0, ROOM - ex.h - 3) };
      }
      return { ex, it: items(pan, nx, nc, big, ex.w) };
    };
    const L = lay(g.L, false, s.lx, s.lc), Rr = lay(g.R, true, s.rx, s.rc);
    return { exL: L.ex, li: L.it, exR: Rr.ex, ri: Rr.it };
  }
  function extrasSvg(ex, s, p) {
    let h = '';
    const open = encodeURIComponent(JSON.stringify(openBags(p, ex.R))), D = ex.d;
    ex.bags.forEach((b) => {
      // 点击区（2026-12-06）：袋子画得再小，透明的一块至少 BAGHIT × BAGHIT（同一个盘的袋子点哪个都一样，叠着也没关系）
      const hw = Math.max(BAGHIT, b.w), hh = Math.max(BAGHIT, b.h);
      h += '<g data-bag="' + (ex.R ? 'R' : '1') + '" data-pick-set="' + open + '" style="cursor:pointer"><title>点一下：打开' + (ex.R ? '右盘的' : '') + '袋子（去括号），每袋里的东西都倒进盘里</title>' +
        '<g data-bag-hit="1">' + K.rect(b.x + b.w / 2 - hw / 2, b.y + b.h / 2 - hh / 2, hw, hh, { fill: 'transparent', r: 6, w: 0 }) + '</g>' +
        K.rect(b.x, b.y, b.w, b.h, { fill: '#fdf3e1', stroke: '#8a5a00', r: Math.max(4, 8 * D.f), w: 1.6, dash: '5 3' });
      let x = b.x + D.pad;
      const bot = b.y + b.h - D.pad, nb = Math.abs(ex.bc), one = (x1, y1, w1) => (D.up ? balloonSvg(x1, y1, w1) : K.rect(x1, y1, w1, w1, { fill: '#9fb7d9', stroke: '#2f4a73', r: 2, w: 1 }));
      for (let j = 0; j < ex.bx; j++) { h += K.rect(x, bot - D.sb, D.sb, D.sb, { fill: '#f5c26b', stroke: '#8a5a00', r: 3, w: 1.2 }) + K.text(x + D.sb / 2, bot - D.sb / 2 + Math.round(4 * D.f), 'x', { size: Math.max(8, Math.round(11 * D.f)), weight: 700, fill: '#5a3a00' }); x += D.sb + 2; }
      if (!D.blk) for (let j = 0; j < nb; j++) h += one(x + (j % D.per) * (D.sw + 2), bot - D.sw - Math.floor(j / D.per) * (D.sw + 2), D.sw);
      else {
        const t = Math.floor(nb / 10), u = nb % 10;
        for (let j = 0; j < t; j++) h += D.up ? bunchSvg(x + j * (D.tw + 2), bot - D.sb, D.tw, D.sb) : tenSvg(x + j * (D.tw + 2), bot - D.sb, D.tw, D.sb);
        const ux = x + t * (D.tw + 2) + 1;
        for (let j = 0; j < u; j++) h += D.up ? balloonSvg(ux + (j % 3) * (D.os + 1), bot - D.os - Math.floor(j / 3) * (D.os + 1), D.os) : oneSvg(ux + (j % 3) * (D.os + 1), bot - D.os - Math.floor(j / 3) * (D.os + 1), D.os);
      }
      h += '</g>';
    });
    ex.pieces.forEach((q) => {
      h += '<g data-piece="1">' + K.rect(q.x, q.y, PCW, BOX, { fill: '#f5c26b', stroke: '#8a5a00', r: 3, w: 1.4 }) + K.line(q.x + PCW, q.y + 2, q.x + PCW, q.y + BOX - 2, { stroke: '#8a5a00', w: 1.4, dash: '3 2' }) +
        K.text(q.x + PCW / 2, q.y + BOX / 2 - 1, 'x', { size: 10, weight: 700, fill: '#5a3a00' }) + K.line(q.x + 3, q.y + BOX / 2 + 2, q.x + PCW - 3, q.y + BOX / 2 + 2, { stroke: '#5a3a00', w: 1 }) +
        K.text(q.x + PCW / 2, q.y + BOX / 2 + 12, String(s.cut), { size: 10, weight: 700, fill: '#5a3a00' }) + '</g>';
    });
    return h;
  }
  // 鼠标在哪：左盘上方、右盘上方，还是外面
  function where(q, g) {
    const inPan = (pan) => Math.abs(q.x - pan.x) <= PAN_W / 2 + 14 && q.y <= pan.y + 22 && q.y >= pan.y - 150;
    return inPan(g.L) ? 'L' : inPan(g.R) ? 'R' : 'out';
  }

  const boxSvg = (x, y, shown, x0) => K.rect(x, y, BOX, BOX, { fill: '#f5c26b', stroke: '#8a5a00', r: 5, w: 1.8 }) + K.text(x + BOX / 2, y + BOX / 2 + 6, shown ? String(x0) : 'x', { size: 16, weight: 700, fill: '#5a3a00' });
  const wtSvg = (x, y) => K.rect(x, y, WT, WT, { fill: '#9fb7d9', stroke: '#2f4a73', r: 3, w: 1.4 }) + K.text(x + WT / 2, y + WT / 2 + 4, '1', { size: 11, weight: 700, fill: '#16284a' });
  // 计数块的大小可以给（摞不下时画小，见 items 的 BIGK），不给就是平时的大小
  const oneSvg = (x, y, s) => K.rect(x, y, s || OW, s || OW, { fill: '#9fb7d9', stroke: '#2f4a73', r: 2, w: 1.1 });
  const tenSvg = (x, y, tw, th) => { const W1 = tw || TW, H1 = th || TH; let s = K.rect(x, y, W1, H1, { fill: '#9fb7d9', stroke: '#2f4a73', r: 1.5, w: 1.1 }); for (let j = 1; j < 10; j++) s += K.line(x, y + j * H1 / 10, x + W1, y + j * H1 / 10, { stroke: '#2f4a73', w: 0.4 }); return '<g data-ten="1">' + s + '</g>'; };
  const hundSvg = (x, y, hb) => { const B1 = hb || HB; let s = K.rect(x, y, B1, B1, { fill: '#9fb7d9', stroke: '#2f4a73', r: 1.5, w: 1.2 }); for (let j = 1; j < 10; j++) s += K.line(x, y + j * B1 / 10, x + B1, y + j * B1 / 10, { stroke: '#2f4a73', w: 0.3 }) + K.line(x + j * B1 / 10, y, x + j * B1 / 10, y + B1, { stroke: '#2f4a73', w: 0.3 }); return '<g data-hund="1">' + s + '</g>'; };
  // 气球（2026-12-06）：红色的圆、下面一小段绳子，大的里面写“↑”（往上拉）；占一个 s × s 的格子（和一个砝码一样大）
  const balloonSvg = (x, y, s) => {
    const r = s * 0.46, cx = x + s / 2, cy = y + r + 0.5;
    return '<g data-balloon="1">' + K.line(cx, cy + r, cx, y + s + Math.max(2, s * 0.25), { stroke: '#8a2a2a', w: 1 }) + K.circle(cx, cy, r, { fill: '#f28b82', stroke: '#a33a32', w: 1.2 }) +
      (s >= 14 ? K.text(cx, cy + 4, '↑', { size: 11, weight: 700, fill: '#5a1010' }) : '') + '</g>';
  };
  // 十个气球一串：和“十个一条”一样大，红色，一个一个隔开
  const bunchSvg = (x, y, tw, th) => { const W1 = tw || TW, H1 = th || TH; let s = K.rect(x, y, W1, H1, { fill: '#f28b82', stroke: '#a33a32', r: W1 / 2, w: 1.1 }); for (let j = 1; j < 10; j++) s += K.line(x + 1, y + j * H1 / 10, x + W1 - 1, y + j * H1 / 10, { stroke: '#a33a32', w: 0.4 }); return '<g data-bunch="1">' + s + '</g>'; };
  const itemsSvg = (it, shown, x0) => {
    let h = '';
    it.boxes.forEach((b) => { h += boxSvg(b.x, b.y, shown, x0); });
    if (it.dots) h += K.text(it.dots.x + BOX / 2, it.dots.y + BOX / 2 + 5, '…', { size: 18, weight: 700, fill: '#8a5a00' });
    if (it.boxLabel) h += '<g data-box-fold="' + it.boxLabel.n + '">' + K.text(it.boxLabel.x, it.boxLabel.y, it.boxLabel.n + ' 个盒子', { size: 11, weight: 700, fill: '#8a5a00' }) + '</g>';
    it.hunds.forEach((w) => { h += hundSvg(w.x, w.y, it.hb); }); it.tens.forEach((w) => { h += it.up ? bunchSvg(w.x, w.y, it.tw, it.th) : tenSvg(w.x, w.y, it.tw, it.th); });
    it.weights.forEach((w) => { h += it.up ? balloonSvg(w.x, w.y, it.ws) : it.big || it.small ? oneSvg(w.x, w.y, it.ws) : wtSvg(w.x, w.y); });
    return h;
  };
  const setBtn = (x, y, w, label, patch, on, tip) => '<g' + (on ? ' data-pick-set="' + encodeURIComponent(JSON.stringify(patch)) + '" style="cursor:pointer"' : ' opacity="0.4"') + '><title>' + K.esc(tip) + '</title>' +
    K.rect(x, y, w, 26, { fill: '#fff', stroke: on ? 'var(--blue)' : '#8a94a8', r: 8, w: 1.6 }) + K.text(x + w / 2, y + 17, label, { size: 12, weight: 700 }) + '</g>';

  // ---- 比一比（cmp）：解出来以后选一种做法、一个理由，记进研究本（没有标准答案）----
  const RS = K.research, CARD_H = 412, CMP_Y = CARD_H - 28;   // 卡片 412 高，里面画图的地方少一个 28 高的标题栏：比一比画在原来的图下面
  const CWAYS = '线段图|方程（天平）|两架天平|分步算式', CWHYS = '只设一个 x，几个人都一样写|画得出来，看得见|步数最少|不用先想谁多谁少';
  function cmpOf(p) {
    if (!p.cmp) return null;
    const s = st(p), sol = solvedOf(s), ways = String(p.cways || CWAYS).split('|').slice(0, 5), whys = String(p.cwhys || CWHYS).split('|').slice(0, 5), can = sol !== null;
    const way = can ? clamp(+p.cway || 0, 0, ways.length) : 0, why = can ? clamp(+p.cwhy || 0, 0, whys.length) : 0, chose = way > 0 && why > 0;
    const book = (can ? [{ say: '解出来了：x = ' + sol }] : []).concat(chose ? [{ say: '我选“' + ways[way - 1] + '”，因为' + whys[why - 1] }] : []);
    return { sol, ways, whys, can, way, why, chose, book, q: String(p.cq || '哪种做法最容易接着用？') };
  }
  // 一排按钮放不下就换行：返回 [[选项, x, 第几行], …] 和行数
  const lay = (opts) => { let x = 0, r = 0; const out = opts.map((o) => { const w = RS.tw(o) + 22; if (x && 48 + x + w > W - 10) { x = 0; r++; } const it = [o, 48 + x, r, w]; x += w + 6; return it; }); return { out, rows: r + 1 }; };
  const cmpH = (C) => 44 + (lay(C.ways).rows + lay(C.whys).rows) * 32 + RS.bookH(C.book) + 8;
  function drawCmp(C, y) {
    let h = K.line(10, y + 2, W - 10, y + 2, { w: 1, stroke: '#c9d3e3' }) + K.text(16, y + 20, '⚖️ 比一比：' + C.q, { size: 13, weight: 700, anchor: 'start' });
    const say = !C.can ? '先在天平上解出来，再选：你觉得哪种做法最容易接着用？' : C.chose ? '记进研究本了。选哪种都行，换一个也可以。' : '你选哪种？为什么？选哪种都行，说出理由。';
    h += '<g data-cmp-say="1">' + K.text(16, y + 38, say, { size: 12, anchor: 'start', fill: 'var(--blue)', weight: 700 }) + '</g>';
    let yy = y + 48;
    [['我选', C.ways, 'cway', C.way], ['因为', C.whys, 'cwhy', C.why]].forEach(([lab, opts, key, cur]) => {
      const L = lay(opts);
      h += K.text(16, yy + 17, lab, { size: 12, weight: 700, anchor: 'start' });
      L.out.forEach(([o, x, r, w], i) => { h += '<g data-cmp="' + key + (i + 1) + '">' + RS.btn(x, yy + r * 32, w, o, { [key]: i + 1 }, C.can, C.can ? o : '先在天平上解出来才能选', cur === i + 1) + '</g>'; });
      yy += L.rows * 32;
    });
    return h + RS.drawBook(yy + 6, C.book, '研究本（解出来、选了做法和理由，就记一条）');
  }

  function draw(c) {
    const p = c.props, s = st(p), g = geo(s), ok = balanced(s), sol = solvedOf(s);
    let h = '';
    // 支架、横梁、吊线、盘
    h += K.line(CX, BEAM_Y, CX, 230, { w: 5 }) + K.line(CX - 46, 232, CX + 46, 232, { w: 6 });
    h += K.line(g.beamL.x, g.beamL.y, g.beamR.x, g.beamR.y, { w: 6, stroke: ok ? 'var(--good)' : 'var(--bad)' }) + K.circle(CX, BEAM_Y, 6, { fill: 'var(--ink)' });
    for (const [b, pan] of [[g.beamL, g.L], [g.beamR, g.R]]) {
      h += K.line(b.x, b.y, pan.x - PAN_W / 2 + 6, pan.y, { w: 1.2 }) + K.line(b.x, b.y, pan.x + PAN_W / 2 - 6, pan.y, { w: 1.2 });
      h += K.rect(pan.x - PAN_W / 2, pan.y, PAN_W, 7, { fill: 'var(--ink)', r: 3 });
    }
    const big = bigOf(s), PL = panLay(s, g, big), li = PL.li, ri = PL.ri;
    for (const it of [li, ri]) h += itemsSvg(it, sol !== null && p.reveal, s.x0);
    h += extrasSvg(PL.exL, s, p) + extrasSvg(PL.exR, s, p);
    if (big) h += K.big.unitNote(CX, 18, '砝码多了：100 一块、10 一条', 'middle');
    h += K.flash(c.flash, c.flash ? flashSvg(c.flash, g, s) : '');   // 联动组里别的台刚做了一步：少掉的砝码、盒子在原来的位置画虚线框，多出来的画亮框
    // 式子：和天平是同一件事
    // 正在拖：画出被拖的那一个；两边连着时，另一边的那一个跟着一起动，式子写成“两边同时 − 1”
    const dg = c.drag ? plan(c.drag.p0, c.drag.grip, c.drag) : null, fx = dg && dg.fx;
    let eq = eqText(s), eqFill = ok ? 'var(--ink)' : 'var(--bad)', note = '', noteFill = 'var(--bad)';   // 式子：右边有袋子时写成 2(x + 5)
    if (!ok) note = '天平歪了：两边要做同样的事';
    else if (sol !== null) { note = '一个盒子 = ' + sol + '，解出来了'; noteFill = 'var(--good)'; }
    const hasU = upsOf(p, s);
    if (!note && (s.lc < 0 || s.rc < 0 || (s.bags && s.bc < 0) || (s.rbags && s.rbc < 0))) { note = '气球往上拉：一个气球抵掉一个砝码'; noteFill = 'var(--blue)'; }
    if (dg) {
      const s0 = st(c.drag.p0), kx = dg.kind === 'x', ku = dg.kind === 'u', k = dg.k || 1, half = kx ? BOX / 2 : WT / 2;
      const one = (x, y) => (kx ? boxSvg(x - half, y - half, false, 0) : ku ? (k === 10 ? bunchSvg(x - TW / 2, y - TH / 2) : balloonSvg(x - half, y - half, WT)) : k === 100 ? hundSvg(x - HB / 2, y - HB / 2) : k === 10 ? tenSvg(x - TW / 2, y - TH / 2) : wtSvg(x - half, y - half));
      // 气球往上拉：拿走一个气球是 + 1，挂上一个是 − 1
      const eff = (v) => (ku ? -v : v), pm = (v) => (eff(v) > 0 ? '+ ' : '− ') + (kx ? 'x' : k);
      const sg = (v) => ' ' + pm(v), L0 = leftText(s0), R0 = rightText(s0), what = kx ? '1 个盒子' : k + (ku ? ' 个气球' : ' 个砝码');
      h += one(c.drag.x, c.drag.y);
      if (fx && fx.both) {
        const mx = 2 * CX - c.drag.x;
        h += '<g data-twin="1" opacity="0.75">' + one(mx, c.drag.y) + '</g>' + K.line(c.drag.x, c.drag.y, mx, c.drag.y, { w: 1.5, stroke: 'var(--blue)', dash: '5 4' });
        for (const pan of [g.L, g.R]) h += K.text(pan.x, pan.y + 26, pm(fx.sign), { size: 16, weight: 700, fill: 'var(--blue)' });
        eq = L0 + sg(fx.sign) + ' = ' + R0 + sg(fx.sign); eqFill = 'var(--blue)';
        const pop = fx.sign > 0 && (ku ? s0.lc > 0 || s0.rc > 0 : !kx && (s0.lc < 0 || s0.rc < 0));   // 放进去的和盘里原来的抵掉了
        note = '两边同时' + (fx.sign > 0 ? (ku ? '挂上 ' : '加上 ') : '拿走 ') + what + (pop ? (ku ? '：一个气球抵掉一个砝码' : '：一个砝码抵掉一个气球') + '，还是平的' : '：还是平的'); noteFill = 'var(--blue)';
      } else if (fx && fx.lone) {
        const pan = fx.side === 'L' ? g.L : g.R;
        h += K.text(pan.x, pan.y + 26, pm(fx.sign), { size: 16, weight: 700, fill: 'var(--bad)' });
        eq = (fx.side === 'L' ? L0 + sg(fx.sign) : L0) + (ok ? ' = ' : ' ≠ ') + (fx.side === 'R' ? R0 + sg(fx.sign) : R0);
        note = fx.noTwin ? '另一个盘里没有' + (k > 1 ? ' ' + what : NAME[dg.kind]) + '可以一起拿走：只拿这一边，天平会歪' : '只动了一边：天平歪了';
      } else if (fx && fx.full) { note = '盘里放不下了'; }
    }
    h += K.text(CX, 256, eq, { size: 20, weight: 700, fill: eqFill });
    if (note) h += K.text(CX, 276, note, { size: note.length > 22 ? 12 : 13, fill: noteFill, weight: 700 });
    // 托盘：往盘里拖是加
    const ty = TRAY_Y + 22;
    h += K.rect(40, ty, 360, 44, { fill: 'none', stroke: '#8a94a8', r: 10, w: 1.2 }) + K.text(92, ty + 27, '往盘里拖：', { size: 12 });
    h += boxSvg(150, ty + 7, false, 0) + wtSvg(232, ty + 14) + K.text(hasU ? 342 : 322, ty + 27, hasU ? '拖出来：拿走' : '从盘里拖出来：拿走', { size: 12 });
    if (hasU) h += '<g data-tray-balloon="1">' + balloonSvg(UTRAY_X, ty + 12, WT) + '</g>';   // 有气球的题，托盘里也有气球：往盘里拖是挂上一个
    if (big) h += tenSvg(TEN_X, ty + 8);
    // 两边连不连：连着时拖一个，另一边跟着走
    const sy = synced(p);
    h += '<g data-pick-set="' + encodeURIComponent(JSON.stringify({ sync: !sy })) + '" style="cursor:pointer"><title>' + (sy ? '现在两个盘连着：拖一个，另一个盘里同样的东西跟着走。点一下关掉。' : '现在只动一边：天平会歪。点一下把两个盘连起来。') + '</title>' +
      K.rect(412, ty + 9, 168, 26, { fill: sy ? 'var(--blue)' : '#fff', stroke: 'var(--blue)', r: 13, w: 1.6 }) + K.text(496, ty + 26, sy ? '两边一起动：开' : '两边一起动：关', { size: 12, weight: 700, fill: sy ? '#fff' : 'var(--ink)' }) + '</g>';
    if (sy && !dg) h += K.line(g.L.x, g.L.y + 12, g.R.x, g.R.y + 12, { w: 1.2, stroke: 'var(--blue)', dash: '2 5' });
    // 两边一起做
    const by = ty + 54, both = Math.min(s.lc, s.rc) > 0, bothX = Math.min(s.lx, s.rx) > 0;
    const n = splitOf(s);
    h += setBtn(40, by, 136, '两边各拿走 1 个砝码', to(p, { lc: s.lc - 1, rc: s.rc - 1 }), both, '两边同时减 1：天平还平衡');
    h += setBtn(184, by, 136, '两边各拿走 1 个盒子', to(p, { lx: s.lx - 1, rx: s.rx - 1 }), bothX, '两边同时减去一个 x：天平还平衡');
    h += setBtn(328, by, 150, n ? '两边都平分成 ' + n + ' 份' : '两边平分', n ? to(p, { lx: s.lx / n, lc: s.lc / n, rx: s.rx / n, rc: s.rc / n, bags: s.bags / n, lp: s.lp / n, rbags: s.rbags / n }) : {}, !!n, '两边同时除以同一个数：每边分成几份，只留一份');
    if (s.bags) h += setBtn(486, by, 146, '打开袋子（去括号）', openBags(p), true, '每袋里的盒子和砝码都倒进盘里：' + leftText(s) + ' = ' + leftText(Object.assign({}, s, { bags: 0, lx: s.lx + s.bags * s.bx, lc: s.lc + s.bags * s.bc })));
    else if (s.rbags) h += setBtn(486, by, 146, '打开右盘的袋子', openBags(p, true), true, '每袋里的盒子和砝码都倒进盘里：' + rightText(s) + ' = ' + rightText(Object.assign({}, s, { rbags: 0, rx: s.rx + s.rbags * s.rbx, rc: s.rc + s.rbags * s.rbc })));
    else if (s.lp) { const tp = timesOf(p, s.cut); h += setBtn(486, by, 146, '两边都 × ' + s.cut, tp || {}, !!tp, '两边同时乘 ' + s.cut + '：每 ' + s.cut + ' 块切开的拼回一个整盒子'); }
    // 盘里有气球（2026-12-06）：一下两边各放上够抵掉气球的砝码（2x − 6 = 8 → 两边同时加 6）
    const nu = Math.max(-s.lc, -s.rc, 0);
    if (nu && !s.bags && !s.rbags && !s.lp) { const pu = to(p, { lc: s.lc + nu, rc: s.rc + nu }), okU = s.lc + nu <= WMAX && s.rc + nu <= WMAX; h += '<g data-pop="1">' + setBtn(486, by, 146, '两边各放 ' + nu + ' 个砝码', okU ? pu : {}, okU, '两边同时加 ' + nu + '：每个砝码抵掉一个气球，天平还平衡') + '</g>'; }
    else if (big && !s.bags && !s.rbags && !s.lp) h += setBtn(486, by, 146, '两边各拿走 10 个砝码', to(p, { lc: s.lc - 10, rc: s.rc - 10 }), Math.min(s.lc, s.rc) >= 10, '两边同时减 10：天平还平衡');
    // 每一步的式子
    const log = parseLog(p.steps); if (!log.length) log.push(s);
    h += K.text(W - 140, 30, '每一步', { size: 12, weight: 700 });
    const shown = log.slice(-8), off = log.length - shown.length;
    shown.forEach((r, i) => {
      const rs = Object.assign({ x0: s.x0, bx: s.bx, bc: s.bc, cut: s.cut, rbx: s.rbx, rbc: s.rbc }, r), good = balanced(rs), prev = log[off + i - 1];
      if (prev) h += K.text(W - 44, 52 + i * 22, opOf(prev, r), { size: 10, fill: good ? 'var(--blue)' : 'var(--bad)' });
      h += K.text(W - 140, 52 + i * 22, eqText(rs), { size: eqText(rs).length > 18 ? 9 : eqText(rs).length > 15 ? 10 : 12, weight: i === Math.min(log.length, 8) - 1 ? 700 : 400, fill: good ? 'var(--ink)' : 'var(--bad)' }) +
        K.text(W - 82, 52 + i * 22, good ? '✓' : '✗', { size: 12, weight: 700, fill: good ? 'var(--good)' : 'var(--bad)' });
    });
    const C = cmpOf(p); if (C) h += drawCmp(C, CMP_Y);
    return h;
  }

  // 闪一下（联动组，c.flash 见 js/ui/stage-forms.js）：fl.s0 是上一步的等式 a·x + b = c·x + d，s 是现在的天平
  function flashSvg(fl, g, s) {
    const o = fl.s0, sg = (v) => (v > 0 ? '+ ' : '− ') + Math.abs(v);
    let h = '';
    if ((o.k || 1) > 1 || (o.m || 1) > 1 || o.e || !plain(s)) return '';   // 袋子（括号）前后不一个一个闪（盘里的东西不是一一对应的）
    // 大数（按块画）时只闪盒子和写出的数；有气球（2026-12-06）时砝码、气球不一个一个闪（抵掉的不是一一对应的），只写出两边变了多少
    const big = bigOf(s) || Math.max(o.b, o.d) > OLDW || o.b < 0 || o.d < 0 || s.lc < 0 || s.rc < 0;
    for (const [pan, x0, c0, x1, c1] of [[g.L, o.a, o.b, s.lx, s.lc], [g.R, o.c, o.d, s.rx, s.rc]]) {
      const was = items(pan, Math.min(x0, BSHOW), big ? 0 : Math.min(c0, WMAX)), now = items(pan, Math.min(x1, BSHOW), big ? 0 : c1);
      was.boxes.slice(x1).forEach((b) => { h += K.rect(b.x, b.y, BOX, BOX, { stroke: 'var(--blue)', r: 5, w: 2, dash: '4 3' }); });
      was.weights.slice(c1).forEach((w) => { h += K.rect(w.x, w.y, was.ws, was.ws, { stroke: 'var(--blue)', r: 3, w: 1.6, dash: '3 2' }); });
      now.boxes.slice(x0).forEach((b) => { h += K.rect(b.x - 2, b.y - 2, BOX + 4, BOX + 4, { stroke: 'var(--blue)', r: 6, w: 3 }); });
      now.weights.slice(c0).forEach((w) => { h += K.rect(w.x - 2, w.y - 2, now.ws + 4, now.ws + 4, { stroke: 'var(--blue)', r: 4, w: 2.5 }); });
      const d = [x1 - x0 ? (Math.abs(x1 - x0) === 1 ? sg(x1 - x0).slice(0, 2) : sg(x1 - x0)) + 'x' : '', c1 - c0 ? sg(c1 - c0) : ''].filter(Boolean).join(' ');
      if (d) h += K.text(pan.x, pan.y + 26, d, { size: 15, weight: 700, fill: 'var(--blue)' });
    }
    return h;
  }

  // 把手：每个盘里最上面的那个砝码、最后一个盒子可以拖走；托盘里的两样可以拖进盘里
  function grips(c) {
    const p = c.props, s = st(p), g = geo(s), out = [], big = bigOf(s);
    const PL = panLay(s, g, big), li = PL.li, ri = PL.ri;
    const take = (id, it, kind, from, pan) => {
      if (!it) return;
      const k = AMT[id[1]], hw = kind === 'x' ? BOX / 2 : k === 100 ? pan.hb / 2 : k === 10 ? pan.tw / 2 : pan.ws / 2, hh = k === 10 ? pan.th / 2 : hw;
      const what = kind === 'x' || k === 1 ? (kind === 'u' ? '一个气球' : '一个') : ' ' + k + (kind === 'u' ? ' 个气球' : ' 个砝码');
      out.push({ id, x: it.x + hw, y: it.y + hh, r: Math.max(7, Math.min(hw, hh) + 3), ghost: true, cursor: 'grab', tip: synced(p) ? '拖出来：两边各拿走' + what : '拖出来：拿走' + what + '；拖到另一个盘：挪过去',
        drag: (c0, q) => to(c0.props, plan(c0.props, id, q).n),
        say: (c1) => eqText(st(c1.props)) });
    };
    // 盘里是气球时（it.up），砝码的位置上是气球：把手 lu / ru（一个）、lv / rv（十个一串）
    for (const [sd, it] of [['l', li], ['r', ri]]) {
      take(sd + (it.up ? 'u' : 'w'), it.weights[it.weights.length - 1], it.up ? 'u' : '1', sd, it); take(sd + 'b', it.boxes[it.boxes.length - 1], 'x', sd, it);
    }
    for (const [sd, it] of [['l', li], ['r', ri]]) {
      if (it.up) take(sd + 'v', it.tens[it.tens.length - 1], 'u', sd, it);
      else if (big) { take(sd + 't', it.tens[it.tens.length - 1], '1', sd, it); take(sd + 'h', it.hunds[it.hunds.length - 1], '1', sd, it); }
    }
    const ty = TRAY_Y + 22;
    const give = (id, x, y, r) => out.push({ id, x, y, r: r + 4, ghost: true, cursor: 'grab', tip: id === 'su' ? (synced(p) ? '拖到一个盘里：两边各挂一个气球（各减 1）' : '拖到一个盘里：挂一个气球') : synced(p) ? '拖到一个盘里：两边各加一个' : '拖到一个盘里：加一个',
      drag: (c0, q) => to(c0.props, plan(c0.props, id, q).n),
      say: (c1) => eqText(st(c1.props)) });
    give('sb', 150 + BOX / 2, ty + 7 + BOX / 2, BOX / 2 - 1); give('sw', 232 + WT / 2, ty + 14 + WT / 2, WT / 2 - 1);
    if (upsOf(p, s)) give('su', UTRAY_X + WT / 2, ty + 12 + WT / 2, WT / 2 - 1);
    if (big) give('st', TEN_X + TW / 2, ty + 8 + TH / 2, 6);
    return out;
  }

  const I = (lo, hi, d, label, o) => Object.assign({ type: 'int', label, default: d, min: lo, max: hi, write: true }, o || {});
  U.registerPack({
    id: 'balancebench', version: 1,
    types: {
      balancebench: {
        workspaceRole: 'none', handles: true, compactPorts: true, bench: true, essence: ['E4', 'E2'],
        label: '天平与方程', prefix: '天平', group: '关系', grades: [3, 9],
        alias: ['方程', '等式', '等式的性质', '解方程', '未知数', '移项', '天平', '平衡'],
        props: {
          // qmax：随机出题“找全、倒推”只试到以前的上限（problems/zzz-quiz.js 的 derive），原来的题不变
          lx: I(0, BMAX, 2, '左盘：几个盒子', { qmax: 6 }), lc: I(-UMAX, WMAX, 3, '左盘：几个砝码（负的是气球）', { qmin: 0, qmax: 30 }),
          rx: I(0, BMAX, 0, '右盘：几个盒子', { qmax: 6 }), rc: I(-UMAX, WMAX, 11, '右盘：几个砝码（负的是气球）', { qmin: 0, qmax: 30 }),
          x0: I(0, XMAX, 4, '盒子的真实重量（出题人设）', { hidden: true }),
          sync: { type: 'bool', label: '两边一起动（拖一个，另一个盘里同样的东西跟着走）', default: true, write: true },
          reveal: { type: 'bool', label: '解出来以后，盒子上显示重量', default: true, write: true },
          steps: { type: 'text', label: '每一步（自动记录）', default: '', write: true, hidden: true },
          // 袋子（括号）和切开的盒子（分数系数）：出题人摆，孩子在卡片上点袋子打开、点“两边都 × 几”
          bags: I(0, BAGMAX, 0, '左盘：几个袋子（括号）', { hidden: true }), bx: I(0, 3, 1, '每袋里几个盒子', { hidden: true }), bc: I(-UBAG, 30, 0, '每袋里几个砝码（负的是气球）', { hidden: true, qmin: 0 }),
          rbags: I(0, BAGMAX, 0, '右盘：几个袋子（括号）', { hidden: true }), rbx: I(0, 3, 1, '右盘每袋里几个盒子', { hidden: true }), rbc: I(-UBAG, 30, 0, '右盘每袋里几个砝码（负的是气球）', { hidden: true, qmin: 0 }),
          ups: { type: 'bool', label: '托盘里有气球（题目里有气球时自动打开）', default: false, write: true, hidden: true },
          cut: I(1, CUTMAX, 1, '切开的盒子：一个盒子切成几块', { hidden: true }), lp: I(0, PMAX, 0, '左盘：几块切开的盒子', { hidden: true }),
          // 比一比（解法图鉴的追问）：出题人打开；孩子在卡片上点“我选”“因为”
          cmp: { type: 'bool', label: '比一比：解出来以后选一种做法、说理由（记进研究本）', default: false, write: true, hidden: true },
          cq: { type: 'text', label: '比一比：问的是什么', default: '', write: true, hidden: true },
          cways: { type: 'text', label: '比一比：能选的做法（|隔开，空着用默认）', default: '', write: true, hidden: true }, cwhys: { type: 'text', label: '比一比：能选的理由（|隔开，空着用默认）', default: '', write: true, hidden: true },
          cway: I(0, 5, 0, '比一比：选了第几种做法', { hidden: true }), cwhy: I(0, 5, 0, '比一比：选了第几个理由', { hidden: true }),
        },
        outputs: {
          solved: { dim: null, kind: 'num', label: '盒子的重量（解出来以后才有）' },
          stage: { dim: null, kind: 'num', label: '进度：0 还混着，1 盒子和砝码分开了，2 解出来了' },
          okn: { dim: null, kind: 'num', label: '平衡：1 是，0 否' },
          moves: { dim: null, kind: 'num', label: '做了几步' },
          lbal: { dim: null, kind: 'num', label: '平衡时左盘有几个盒子（歪了就是 0）' },
          eq: { dim: null, kind: 'eqn', label: '方程（左 = 右）' },
          bagn: { dim: null, kind: 'num', label: '左盘还有几个袋子（括号）' },
          pcs: { dim: null, kind: 'num', label: '左盘还有几块切开的盒子' },
          chose: { dim: null, kind: 'num', label: '比一比：选了做法和理由（1 是，0 否）' }, cway: { dim: null, kind: 'num', label: '比一比：选了第几种做法' },
        },
        icon: () => K.line(10, 14, 54, 14, { w: 2.5 }) + K.line(32, 14, 32, 36, { w: 2 }) + K.rect(12, 16, 12, 10, { fill: '#f5c26b', stroke: 'var(--ink)', w: 1.5 }) + K.rect(42, 18, 8, 8, { fill: '#9fb7d9', stroke: 'var(--ink)', w: 1.2 }) + K.line(16, 36, 48, 36, { w: 3 }),
        size: (e) => { const C = e && e.props ? cmpOf(Object.assign(U.defaultProps(U.types.balancebench, {}), e.props)) : null; return [W, CARD_H + (C ? cmpH(C) : 0)]; },
        grips,
        compute: (c) => {
          const s = st(c.props), sol = solvedOf(s), X = U.Poly.variable('x'), C = (n) => U.Poly.const(Q(n));
          const o = { stage: num(stageOf(s)), okn: num(balanced(s) ? 1 : 0), lbal: num(balanced(s) ? s.lx : 0), moves: num(Math.max(0, parseLog(c.props.steps).length - 1)),
            eq: U.val('eqn', U.Eqn.make(U.Poly.add(U.Poly.mul(U.Poly.const(Q.add(Q(s.lx + s.bags * s.bx), Q(s.lp, s.cut))), X), C(s.lc + s.bags * s.bc)), U.Poly.add(U.Poly.mul(C(s.rx + s.rbags * s.rbx), X), C(s.rc + s.rbags * s.rbc)), '=')),
            bagn: num(s.bags), pcs: num(s.lp) };
          const cm = cmpOf(c.props); if (cm) { o.chose = num(cm.chose ? 1 : 0); o.cway = num(cm.way); }
          if (sol !== null) o.solved = num(sol);
          return o;
        },
        badge: (c) => { const s = st(c.props), sol = solvedOf(s); return sol !== null ? 'x = ' + sol : balanced(s) ? '平衡' : '歪了'; },
        draw,
      },
    },
  });
  // 联动组（docs/essence-forms.md）：天平是等式 a·x + b = c·x + d 的一种样子。左盘 lx 个盒子 lc 个砝码 = a、b；右盘 = c、d
  // 括号（lineq 的 k，2026-11-29）：左盘只有 k 个袋子、袋子外面没有东西时是 k(ax + b)（k ≥ 2；只剩 1 个袋子就和打开一样，按 x + 3 算）；
  //   袋子外面还有盒子（袋子封着又往左盘加了盒子）按打开以后算，联动组认不出这一步，整步不做。
  // 2026-12-05：左盘袋子旁边的砝码是括号外面的数 e（2(x + 3) + 1）；右盘只有袋子时是右边的括号 m(cx + d)；
  // 2026-12-06：括号里的减号、去括号以后的减号（b < 0）用气球摆：k(x − 3) 是 k 个袋子、每袋 1 个盒子 3 个气球（bc = −3），2x − 6 是 2 个盒子 6 个气球（lc = −6）；
  //   右边的数是负的（d < 0）就是右盘的气球。进组时托盘里放上气球（ups）。
  //   天平摆不出的（can 说原因，如实不进组）：盒子是负的（a < 0、c < 0）、括号外面乘的不是正整数、别的台新加的写法（状态里不认识的键不是 0，比如括号外面还带 x）。
  // 进组时（step 为空）“每一步”从这道题的开场记起：清掉步骤记录（不然第一行是默认台面 2x + 3 = 11）
  const KNOWN = ['a', 'b', 'c', 'd', 'k', 'e', 'm', 'x0'];
  if (U.Forms) U.Forms.adapt('lineq', 'balancebench', {
    toState: (p) => {
      const bags = +p.bags || 0, bx = +p.bx || 0, bc = +p.bc || 0, rb = +p.rbags || 0, rbx = +p.rbx || 0, rbc = +p.rbc || 0;
      const R = rb > 1 && !p.rx && !p.rc ? { m: rb, c: rbx, d: rbc } : { c: p.rx + rb * rbx, d: p.rc + rb * rbc };   // 只剩 1 个袋子就和打开一样
      if (bags > 1 && !p.lx) return Object.assign({ k: bags, a: bx, b: bc }, p.lc ? { e: p.lc } : {}, R);
      return Object.assign({ k: 1, a: p.lx + bags * bx, b: p.lc + bags * bc }, R);   // 切开的盒子联动组画不了（题目里不把它们放进联动组）
    },
    fromState: (s, p, step) => {
      const k = s.k || 1, m = s.m || 1, n = k > 1 ? { lx: 0, lc: s.e || 0, bags: k, lp: 0 } : { lx: s.a, lc: s.b, bags: 0, lp: 0 };
      Object.assign(n, m > 1 ? { rx: 0, rc: 0, rbags: m } : { rx: s.c, rc: s.d, rbags: 0 });
      const q = step ? p : Object.assign({}, p, { steps: '' }), o = Object.assign({ x0: s.x0 }, to(q, n));
      if (k > 1) Object.assign(o, { bx: s.a, bc: s.b, bags: k });
      if (m > 1) Object.assign(o, { rbx: s.c, rbc: s.d, rbags: m });
      if (!step) { o.steps = ''; o.ups = s.b < 0 || s.d < 0 || (s.e || 0) < 0; }   // 开场有减号：托盘里放上气球
      return o;
    },
    can: (s) => {
      const k = s.k === undefined || s.k === null ? 1 : s.k, m = s.m === undefined || s.m === null ? 1 : s.m, e = s.e || 0;
      const odd = Object.keys(s).find((key) => !KNOWN.includes(key) && s[key] !== undefined && s[key] !== null && s[key] !== 0 && s[key] !== false && s[key] !== '');
      if (odd) return '天平只摆得出“盒子、袋子、砝码、气球”这样的式子，这种写法摆不出来';
      if (!(s.a >= 0 && s.c >= 0)) return '天平上没有“负几个盒子”：盒子只能放进盘里';
      if (!(Number.isInteger(k) && k >= 1 && Number.isInteger(m) && m >= 1)) return '天平上袋子只能是 1 个、2 个……：括号外面要乘一个正整数';
      if (k > 1 && (k > BAGMAX || s.a > 3 || s.b > 30 || s.b < -UBAG) || m > 1 && (m > BAGMAX || s.c > 3 || s.d > 30 || s.d < -UBAG)) return '天平最多 ' + BAGMAX + ' 个袋子，每袋最多 3 个盒子、30 个砝码（或 ' + UBAG + ' 个气球）';
      const lc = k > 1 ? e : s.b, rc = m > 1 ? 0 : s.d;
      if (lc < -UMAX || rc < -UMAX) return '天平每盘最多挂 ' + UMAX + ' 个气球';
      return s.a <= BMAX && s.c <= BMAX && lc <= WMAX && rc <= WMAX && s.x0 <= XMAX ? null : '天平每盘最多放 ' + BMAX + ' 个盒子、' + WMAX + ' 个砝码';
    },
  });
  U.BalanceBench = { st, balanced, solvedOf, stageOf, eqText, to, parseLog, plan, opOf, items, bigOf, splitOf, extras, panLay, geo, openBags, upsOf, BMAX, WMAX, XMAX, UMAX, ROOM };
})(typeof globalThis !== 'undefined' ? globalThis : window);
