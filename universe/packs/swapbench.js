/* 器材包 swapbench：换一换（鸡兔同笼的假设法）。docs/instrument-design.md 第 10 节之后加的操作台。
 * 一共 n 个（头），每个要么是甲（鸡，每个 la 条腿），要么是乙（兔，每个 lb 条腿），总数要凑到 T。
 * 全部在图上直接动手：
 *   - 点一个甲，它变成乙（多 lb − la）；点一个乙，它变回甲。
 *   - 乙排在前面，甲排在后面，中间有一个把手：拖它，一次换好几个。
 *   - 上面一直写着现在的总数、离目标差多少、每换一个变多少；超过目标会标红。
 *   - 上面有一架天平：左盘是“现在的总数”，右盘是“目标”。不够就往右歪，多了就往左歪，换一个就正一点，正好就平了。
 *   - 天平下面把“还差的”切成一段一段，每段就是“换一个补上的数”：差 10、每换一只补 2，就是 5 段。段数自己数，这就是假设法的那一步除法。
 *   - “每个都少算”按钮：每只都少算 2 条腿（天平两边同时减去 8 × 2）。鸡剩 0 条、兔剩 2 条，天平歪的样子不变——差的全是兔多出来的腿。
 *   - 拖把手的时候，被换掉的每一个头上写着 +2，一眼看出这一下一共变了多少。
 *   - “写成两架天平”：同一道题换一种写法。上面一架是个数（x + y = 8），下面一架是总数（2x + 4y = 26），圆盒 x 是甲的个数、方盒 y 是乙的个数。
 *     这时卡片上就是“两架天平”操作台（同一套画法和拖法），解出来以后点“回到换一换”，乙的个数带回来。数太大（每盘超过 30 个砝码或 6 个盒子）摆不下，按钮是灰的。
 *   - 右边的表记下试过的每一种：乙几个、甲几个、总数多少。表里相邻两行总是差同一个数——这就是假设法的依据。
 * 同一个台面可以换皮：大船小船、2 分球 3 分球、5 元 10 元、三轮车自行车。出题人改名字和每个的数就行。
 *   研究本（book）：凑对了、或者正确地说出“凑不出来”，自动记一条（换了一组也不丢）。
 *   换情况（adj，逗号隔开）：set 换一组（sets 里的几组“头数,甲,乙,总数|…”，si 第几组）、T 目标多 1 / 少 1。有 adj 就有“从头再来”和“凑不出来”两个按钮。
 *   from：从头再来时回到全是甲（0）还是全是乙（1）。题目可带追问（ask / pick）。
 *   甲的数可以是负数（答错倒扣分）；这时没有“每个都少算”，也不能写成两架天平。
 *   记下来（graph = 1，docs/knob-graph-and-gallery.md 第一节）：研究本里个数和每个的数都一样的那几条，画成一张图：横着是总数，竖着是乙的个数；
 *     凑出来的是实心点，说对“凑不出来”的画在下面一排的 ✕。不另外记数据：孩子做出一条，图上才多一个点。
 *     图上有 3 个点以后，换到一个新目标时可以先猜：点竖线上的一格（或“凑不出来”那一格），再去换；凑到了或说对凑不出来，就算猜没猜对。
 *     有 5 个点以后可以“全部试一遍”：每个总数都画上（浅色），看出是一条隔一个缺一个的直线。
 * 大数（2026-11-28，docs/instrument-design.md 的“补旧上限的台”）：头数放到 999、目标 ±99999（35 头 94 足、100 头、运 500 只玻璃瓶打碎倒扣这类题）。
 *   40 个以内和以前一样一个一个大大地画；41–100 个画小一点（一排 20 个，十个一组中间空一点），每个还是点一下换一个；
 *   再多就十个一条（一排 20 条），点一条“换到这里”，把手拖着按 5 取整。多于 40 个时卡片上有“−10 −1 +1 +10”，一次换 10 个或 1 个。
 *   “还差的”段数多了中间折成“……”；头数多于 40 不在图上先猜，图的横轴跨度超过 1200 不画图（写一句）。
 * 比一比（cmp = 1，2026-11-28，解法图鉴第一页的追问“哪种做法最省事”）：每换一下算一步，每次凑到研究本记“第几次凑到：用了几步”；
 *   凑到两次以后卡片最下面“我选”一种做法、“因为”一个理由（没有标准答案），两个都选了记进研究本。
 *   认出实际做法（2026-12-05）：这一次的每一下记在 trail（1 一只、t 十只、j 一下好几只、L 每个都少算、s 两架天平），凑到时交给
 *   U.Process.METHOD.swap 认出是哪种做法，记在这一次后面（研究本写“台上看：十只十只”这样的短话）；选了做法以后，和认出来的对不上就温和地说“你说用了……，台上看起来是……”。
 *   拖把手一下拖到的那一次（2026-12-06，H5）：界面把这一次拖动的过程交给把手的 drag（c0.gest：按下前停了多久、路上的每一点、台上别处写着的数），
 *   U.Process.METHOD.drag 认出先算好（W 台上先算出来、P 停下来想过又一路直奔）、拖着试（O 拖过头又拖回来、中途往回拖，记成第 5 种“拖着试出来”）或看不出（U），
 *   字母跟在 trail 的 j 后面、记进 runs（“步数,k,3P”）；研究本写“台上看：一下换到，像是先算好的”，看不出就如实说看不出。输出 plan（1 先算好、0 试出来，看不出没有）。
 * 十个一条（2026-12-05）：点一条是“换这一条”——这一条里还有甲就把这一条的甲都换成乙，全是乙就整条换回甲（以前是“换到这里为止”）。
 * 这一版的边界（如实写）：两种东西。图只有“总数 → 乙的个数”这一种（头数不变）。 */
(function (G) {
  'use strict';
  const U = G.U, Q = U.Q, K = U.kit, RS = K.research;
  const num = (n) => U.val('num', Q(n), { dim: null });
  const W = 640, GX = 24, GY = 186, PX = 205, PYV = 78, AR = 118, CW = 38, CH = 46, COLS = 10, NMAX = 999, TMAX = 99999;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  // 怎么摆（大数）：40 个以内一排 10 个大大地画（和以前一样）；41–100 个一排 20 个画小一点，十个一组中间空 6 像素；
  //   再多十个一条（per = 10：一个格子是一条 10 个），一排 20 条。cells 是格子数，cellAt 是第 i 个格子的左上角
  const TIER2 = 40, TIER3 = 100;
  const grid = (n) => (n <= TIER2 ? { t: 1, per: 1, cols: COLS, cw: CW, ch: CH, gap: 0, cells: n } : n <= TIER3 ? { t: 2, per: 1, cols: 20, cw: 19, ch: 30, gap: 6, cells: n } : { t: 3, per: 10, cols: 20, cw: 19, ch: 36, gap: 6, cells: Math.ceil(n / 10) });
  const rowsOf = (g) => Math.ceil(g.cells / g.cols), gridW = (g) => g.cols * g.cw + g.gap;
  const cellAt = (g, i) => { const c = i % g.cols; return { x: GX + c * g.cw + (c >= g.cols / 2 ? g.gap : 0), y: GY + Math.floor(i / g.cols) * g.ch }; };
  function model(p) {
    const n = clamp(p.n, 1, NMAX), la = clamp(p.la, -99, 99), lb = clamp(p.lb, -99, 99), k = clamp(p.k, 0, n), T = p.target;
    const total = k * lb + (n - k) * la, tried = String(p.tried || '').split(',').filter((s) => s !== '').map(Number).filter((x) => Number.isInteger(x) && x >= 0 && x <= n);
    const lo = Math.min(la, lb), base = p.lift ? n * lo : 0;   // “每个都少算”：两边同时减去 n × 较小的那个数
    // 真正的答案：(总数 − 头数 × 甲) ÷ (乙 − 甲)，要是整数、在 0 到头数之间；不然凑不出来（ans 是 null）
    const q = lb !== la ? (T - n * la) / (lb - la) : NaN, ans = Number.isInteger(q) && q >= 0 && q <= n ? q : null;
    const sets = String(p.sets || '').split('|').map((s) => s.split(',').map(Number)).filter((a) => a.length === 4 && a.every(Number.isInteger) && a[0] >= 1 && a[0] <= NMAX && a[1] !== a[2]);
    const si = clamp(p.si, 0, Math.max(0, sets.length - 1)), af = String(p.adj || '').split(',').filter(Boolean);
    const book = String(p.book || '').split(';').filter((e) => /^\d+,-?\d+,-?\d+,-?\d+:(\d+|x)$/.test(e)).filter((e, i, a) => a.indexOf(e) === i).slice(-30);
    const canAsk = book.length > 0, asks = RS.parseAsk(p.ask, p.pick, canAsk);
    return { n, la, lb, k, T, total, diff: T - total, step: lb - la, tried, ok: total === T ? 1 : 0, lo, base, lift: !!p.lift && lo > 0, ans,
      key: n + ',' + la + ',' + lb + ',' + T, sets, si, adj: { any: af.length > 0, set: af.includes('set') && sets.length > 1, T: af.includes('T') }, from: p.from ? 1 : 0,
      claim: !!p.claim, book, canAsk, asks, graph: !!p.graph, guess: Number.isInteger(+p.guess) && +p.guess >= 0 ? +p.guess : -1, gok: clamp(+p.gok || 0, 0, 99), gtry: clamp(+p.gtry || 0, 0, 99), all: !!p.all,
      pts: ptsOf(book, n + ',' + la + ',' + lb + ','), cmp: cmpOf(p) };
  }
  // 比一比（cmp，2026-11-28，解法图鉴第一页的追问）：每次凑到记下这一次用了几步（runs：“步数,做法;…”，做法 s 是写成两架天平、k 是在换一换上换的），
  //   凑到两次以后，选一种做法（way）、选一个理由（why）：没有标准答案，选了就记进研究本。moves 是这一次换了几下，via 是这一次走过两架天平，rok 是这一次已经记过
  const CWAYS = '一只一只换|十只十只换|先算差几只，一下换到|写成两架天平', CWHYS = '步数最少|不用先算，跟着点就行|数再大也一样快|最不容易错';
  function cmpOf(p) {
    if (!p.cmp) return null;
    // 一次是“步数,s/k[,做法[拖的证据]]”：做法 1–5（5 是拖着试出来），证据一个字母（W P O U，见 U.Process.METHOD.drag）
    const runs = String(p.runs || '').split(';').filter((e) => /^\d+,[sk](,[1-5][WPOU]?)?$/.test(e)).slice(-8).map((e) => { const a = e.split(','); return { n: +a[0], s: a[1] === 's', w: parseInt(a[2], 10) || 0, e: a[2] ? a[2].slice(1) : '' }; });
    const ways = String(p.cways || CWAYS).split('|').slice(0, 5), whys = String(p.cwhys || CWHYS).split('|').slice(0, 5), steps = runs.map((r) => r.n);
    const can = runs.length >= 2, way = can ? clamp(+p.cway || 0, 0, ways.length) : 0, why = can ? clamp(+p.cwhy || 0, 0, whys.length) : 0;
    const own = !p.cways, PM = U.Process && U.Process.METHOD;   // 自己写了做法选项的题不认（认的是默认的四种）
    // 认出来的每一次：那一大下是拖的，就把拖的证据也说出来；拖得看不出先算好还是试的（U），unsure（选了它也不说“台上也看得出来”）
    const seen = own && PM ? runs.map((r, i) => (r.w ? { way: r.w, name: PM.SWAP_SEEN[r.w - 1], plan: r.e === 'W' || r.e === 'P' ? 1 : r.e === 'O' ? 0 : null, unsure: r.e === 'U',
      say: r.e === 'U' ? '第 ' + (i + 1) + ' 次是一下拖到的，可是' + PM.DRAG_SAY.U : '第 ' + (i + 1) + ' 次就是这样凑到的' + (r.e ? '：' + PM.DRAG_SAY[r.e] : '') } : null)).filter(Boolean) : [];
    const match = own && PM && way > 0 ? PM.say({ way, name: ways[way - 1] }, seen) : null;
    return { runs, ways, whys, can, way, why, chose: way > 0 && why > 0, own, seen, match, moves: clamp(+p.moves || 0, 0, 9999), via: !!p.via, rok: !!p.rok, best: steps.length ? Math.min(...steps) : null, most: steps.length ? Math.max(...steps) : null };
  }
  // 研究本里同一个“个数、甲、乙”的几条：[{ T, k }]，k 是 null 就是凑不出来；同一个总数只留一个
  const HOLE = 99;
  function ptsOf(book, pre) {
    const o = {}; for (const e of book) if (e.startsWith(pre)) { const [h, r] = e.split(':'), T = +h.split(',')[3]; o[T] = r === 'x' ? null : +r; }
    return Object.keys(o).map(Number).sort((a, b) => a - b).map((T) => ({ T, k: o[T] }));
  }
  // 猜了的话，凑到（或说对凑不出来）时算一次：猜对没有
  const scored = (m, got) => (m.graph && m.guess >= 0 ? { gtry: m.gtry + 1, gok: m.gok + (m.guess === got ? 1 : 0), guess: -1 } : {});
  const addBook = (m, e) => m.book.concat(m.book.includes(e) ? [] : [e]).join(';');
  // 从头：全是甲或全是乙，试过的清空
  const fresh = (m, n) => Object.assign({ k: m.from ? n : 0, tried: '', claim: false, lift: false }, m.cmp ? { moves: 0, via: false, rok: false, steps: 0, trail: '' } : {});
  // 比一比：这一下记进 trail（最多记 200 下，够认做法）
  const mark = (p, ch) => (String(p.trail || '') + ch).slice(0, 200);
  // 换成 k 个乙，并把它记进“试过的”里。ev：拖把手时这一下的证据（一个字母，跟在 trail 的 j 后面）
  function to(p, k, ev) {
    const m = model(p), kk = clamp(k, 0, m.n); if (kk === m.k) return {};
    const tr = m.tried.length ? m.tried.slice() : [m.k]; if (tr[tr.length - 1] !== kk) tr.push(kk);
    const o = { k: kk, tried: tr.slice(-12).join(','), claim: false }, hit = kk * m.lb + (m.n - kk) * m.la === m.T;
    if (hit) Object.assign(o, { book: addBook(m, m.key + ':' + kk) }, scored(m, kk));
    // 比一比：换一下算一步；这一次第一次凑到，记下一共几步（走过两架天平的，加上天平上做的几步）
    if (m.cmp) {
      o.moves = m.cmp.moves + 1; const d = Math.abs(kk - m.k); o.trail = mark(p, d === 1 ? '1' : d === 10 ? 't' : 'j' + (ev && /^[WPOU]$/.test(ev) ? ev : ''));
      if (hit && !m.cmp.rok) {
        const n = o.moves + (m.cmp.via ? clamp(+p.steps || 0, 0, 99) : 0), PM = U.Process && U.Process.METHOD, w = PM ? PM.swap(o.trail + (m.cmp.via ? 's' : '')) : null;
        o.runs = m.cmp.runs.map((r) => r.n + ',' + (r.s ? 's' : 'k') + (r.w ? ',' + r.w + r.e : '')).concat([n + ',' + (m.cmp.via ? 's' : 'k') + (w ? ',' + w.way + (w.ev || '') : '')]).slice(-8).join(';'); o.rok = true;
      }
    }
    return o;
  }
  const cell = (i) => ({ x: GX + (i % COLS) * CW, y: GY + Math.floor(i / COLS) * CH });
  // 41–100 个：小一点的头（圆圈半径 8），腿写成数；还是点一下换一个
  function small(i, isB, m, p, g) {
    const c = cellAt(g, i), cx = c.x + g.cw / 2, cy = c.y + 10, legs = (isB ? m.lb : m.la) - (m.lift ? m.lo : 0), col = isB ? '#f5a25d' : '#9fb7d9', nm = String((isB ? p.nb : p.na) || '').slice(0, 1);
    const s = K.circle(cx, cy, 8, { fill: col, stroke: 'var(--ink)', w: 1 }) + K.text(cx, cy + 3.5, nm, { size: 9, weight: 700 }) + K.text(cx, c.y + 27, String(legs).replace('-', '−'), { size: 9, fill: '#3a4a63' });
    return '<g data-pick-set="' + encodeURIComponent(JSON.stringify(to(p, isB ? m.k - 1 : m.k + 1))) + '" style="cursor:pointer"><title>点一下：' + (isB ? '换回' + p.na : '换成' + p.nb) + '</title>' +
      '<rect x="' + c.x + '" y="' + c.y + '" width="' + g.cw + '" height="' + g.ch + '" fill="transparent"/>' + s + '</g>';
  }
  // 100 个以上：十个一条。一条里 10 小格，上面的是乙、下面的是甲；点一条“换到这里”
  function strip(i, m, p, g) {
    // 换这一条：这一条里还有甲，就把这几只甲都换成乙（乙一直排在前面，所以是乙多了这么几只）；全是乙，就整条换回甲
    const c = cellAt(g, i), a = i * 10, b = Math.min(m.n, a + 10), nB = Math.max(0, Math.min(b, m.k) - a), nA = b - a - nB, allA = nA > 0, kk = allA ? m.k + nA : m.k - nB;
    let s = K.rect(c.x + 2, c.y + 2, g.cw - 4, g.ch - 4, { fill: '#fff', stroke: '#8a94a8', r: 3, w: 0.8 });
    for (let j = a; j < b; j++) s += K.rect(c.x + 4, c.y + 4 + (j - a) * 2.9, g.cw - 8, 2.2, { fill: j < m.k ? '#f5a25d' : '#9fb7d9', stroke: 'none', r: 1 });
    return '<g data-strip="' + i + '" data-pick-set="' + encodeURIComponent(JSON.stringify(to(p, kk))) + '" style="cursor:pointer"><title>第 ' + (a + 1) + '–' + b + ' 个。点一下：' + (allA ? '这一条的 ' + nA + ' 个' + K.esc(p.na) + '换成' + K.esc(p.nb) + '（' + K.esc(p.nb) + '一共 ' + kk + ' 个）' : '这一条的 ' + nB + ' 个' + K.esc(p.nb) + '换回' + K.esc(p.na) + '（' + K.esc(p.nb) + '一共 ' + kk + ' 个）') + '</title>' +
      '<rect x="' + c.x + '" y="' + c.y + '" width="' + g.cw + '" height="' + g.ch + '" fill="transparent"/>' + s + '</g>';
  }
  // 一个头：圆圈里写名字的第一个字，下面画腿（不超过 8 条就画线，多了就写数）
  function one(i, isB, m, p) {
    const c = cell(i), cx = c.x + CW / 2, cy = c.y + 14, legs = (isB ? m.lb : m.la) - (m.lift ? m.lo : 0), col = isB ? '#f5a25d' : '#9fb7d9', nm = String((isB ? p.nb : p.na) || '').slice(0, 1);
    let s = K.circle(cx, cy, 12, { fill: col, stroke: 'var(--ink)', w: 1.4 }) + K.text(cx, cy + 5, nm, { size: 12, weight: 700 });
    if (p.style === 0 && legs >= 0 && legs <= 8) for (let j = 0; j < legs; j++) { const lx = cx - (legs - 1) * 2.4 + j * 4.8; s += K.line(lx, cy + 12, lx, cy + 26, { w: 1.8 }); }
    else s += K.text(cx, cy + 27, String(legs).replace('-', '−'), { size: 12, weight: 700 });
    return '<g data-pick-set="' + encodeURIComponent(JSON.stringify(to(p, isB ? m.k - 1 : m.k + 1))) + '" style="cursor:pointer"><title>点一下：' + (isB ? '换回' + p.na : '换成' + p.nb) + '</title>' +
      '<rect x="' + c.x + '" y="' + c.y + '" width="' + CW + '" height="' + CH + '" fill="transparent"/>' + s + '</g>';
  }
  // ---- 写成两架天平：同一道题的方程组写法，画法和拖法都借“两架天平”操作台的 ----
  const SYS_TOP = 50;
  const sysOk = (m) => { const S = U.SystemBench; return !!S && m.la >= 1 && m.lb >= 1 && m.n <= S.CMAX && m.T <= S.CMAX && m.T >= 0 && m.la <= S.BMAX && m.lb <= S.BMAX; };
  const sysCtx = (c) => Object.assign({}, c, { drag: c.drag ? Object.assign({}, c.drag, { y: c.drag.y - SYS_TOP }) : null });
  function drawSys(c) {
    const p = c.props, m = model(p), S = U.SystemBench, sm = S.model(p), u = p.unit || '';
    const back = { view: 0, msg: '' }; if (sm.y !== null) Object.assign(back, to(p, sm.y));
    let s = K.text(16, 20, '圆盒 x：' + p.na + '的个数　方盒 y：' + p.nb + '的个数', { size: 13, weight: 700, anchor: 'start' });
    s += K.text(16, 40, '上面一架：一共 ' + m.n + ' 个。下面一架：一共 ' + m.T + ' ' + u + '（每个' + p.na + ' ' + m.la + '、每个' + p.nb + ' ' + m.lb + '）。把上面的拖到下面，就是“假设全是' + p.na + '”。', { size: 12, anchor: 'start' });
    s += '<g data-pick-set="' + encodeURIComponent(JSON.stringify(back)) + '" style="cursor:pointer"><title>回到一个一个换的样子' + (sm.y !== null ? '，并把' + K.esc(p.nb) + '换成 ' + sm.y + ' 个' : '') + '</title>' +
      K.rect(S.W - 176, 2, 160, 24, { fill: '#fff', stroke: 'var(--blue)', r: 8, w: 1.5 }) + K.text(S.W - 96, 18, sm.y !== null ? '回到换一换：' + p.nb + ' ' + sm.y + ' 个' : '回到换一换', { size: 12, weight: 700 }) + '</g>';
    return s + '<g data-sys="1" transform="translate(0,' + SYS_TOP + ')">' + S.draw(sysCtx(c)) + '</g>';
  }
  const bookSay = (e, p) => { const [h, r] = e.split(':'), [n, la, lb, T] = h.split(','); return n + ' 个（' + p.na + ' ' + la + '、' + p.nb + ' ' + lb + '）一共 ' + T + '：' + (r === 'x' ? '凑不出来' : p.nb + ' ' + r + ' 个'); };
  const items = (m, p) => m.book.map((e) => ({ say: bookSay(e, p).replace(/-/g, '−'), no: e.endsWith(':x') }))
    .concat(m.cmp ? m.cmp.runs.map((r, i) => ({ say: '第 ' + (i + 1) + ' 次凑到：用了 ' + r.n + ' 步' + (r.s ? '（写成两架天平）' : r.w && m.cmp.own ? '（台上看：' + ['一只一只', '十只十只', '一下换到', '两架天平', '拖着试出来'][r.w - 1] + (r.w === 3 && (r.e === 'W' || r.e === 'P') ? '，像是先算好的' : r.w === 3 && r.e === 'U' ? '，看不出是先算好的还是试的' : '') + '）' : '') })) : [])
    .concat(m.cmp && m.cmp.chose ? [{ say: '我选“' + m.cmp.ways[m.cmp.way - 1] + '”，因为' + m.cmp.whys[m.cmp.why - 1] }] : []);
  const CMPH = 156;   // 2026-12-05：多两行“台上看起来是……”
  const lay = (m, p) => {
    const g = grid(m.n), by = GY + rowsOf(g) * g.ch + 18, yc = by + 48, yf = yc + (m.adj.any ? 34 : 0), yg = yf + (m.adj.any && m.claim ? 24 : 0) + (m.adj.any ? 14 : 0), yb = yg + (m.graph ? GH : 0);
    const ya = yb + RS.bookH(items(m, p)), yk = ya + RS.asksH(m.asks); return { by, yc, yf, yg, yb, ya, yk, end: yk + (m.cmp ? CMPH : 0) };
  };
  // 比一比：凑到几次、最少几步最多几步；凑到两次以后选一种做法、选一个理由（没有标准答案，选了就记进研究本）
  function drawCmp(m, y) {
    const C = m.cmp; let s = K.text(GX, y + 14, '⚖️ 比一比：哪种做法最省事？', { size: 13, weight: 700, anchor: 'start' });
    const say = !C.runs.length ? '先用一种做法凑到，点“从头再来”，换一种做法再凑一次。换一下算一步。'
      : C.runs.length < 2 ? '凑到 1 次，用了 ' + C.runs[0].n + ' 步。点“从头再来”，换一种做法再凑一次。'
        : '凑到 ' + C.runs.length + ' 次：最少 ' + C.best + ' 步，最多 ' + C.most + ' 步。' + (C.chose ? '记进研究本了。' : '你选哪种？为什么？选哪种都行，说出理由。');
    s += '<g data-cmp-say="1">' + K.text(GX, y + 34, say, { size: 12, anchor: 'start', fill: 'var(--blue)', weight: 700 }) + '</g>';
    // 选了做法以后：和台上认出来的对得上吗（写在两排按钮下面，最多两行）
    if (C.match) { const t = C.match.say, cut = t.length > 46 ? Math.max(t.lastIndexOf('，', 46), t.lastIndexOf('。', 46)) + 1 || 46 : t.length;
      s += '<g data-cmp-seen="' + C.match.same + '">' + K.text(GX, y + 126, t.slice(0, cut), { size: 12, anchor: 'start', weight: 700, fill: C.match.same ? '#2f7d3a' : '#8a5a00' }) + (cut < t.length ? K.text(GX, y + 144, t.slice(cut), { size: 12, anchor: 'start', weight: 700, fill: C.match.same ? '#2f7d3a' : '#8a5a00' }) : '') + '</g>'; }
    [['我选', C.ways, 'cway', C.way], ['因为', C.whys, 'cwhy', C.why]].forEach(([lab, opts, key, cur], r) => {
      const yy = y + 46 + r * 32; let x = GX + 40;
      s += K.text(GX, yy + 17, lab, { size: 12, weight: 700, anchor: 'start' });
      opts.forEach((o, i) => { const w = RS.tw(o) + 22; s += '<g data-cmp="' + key + (i + 1) + '">' + RS.btn(x, yy, w, o, { [key]: i + 1 }, C.can, C.can ? o : '凑到两次以后才能选', cur === i + 1) + '</g>'; x += w + 6; });
    });
    return s;
  }
  // ---- 记下来：研究本画成图 ----
  const GH = 214, GSPAN = 1200;
  function drawGraph(m, p, y0, masked) {
    const u = p.unit || '', lo = m.n * Math.min(m.la, m.lb), hi = m.n * Math.max(m.la, m.lb);
    const xa = Math.min(lo, m.T, ...m.pts.map((q) => q.T)), xb = Math.max(hi, m.T, ...m.pts.map((q) => q.T));
    // 大数：横轴跨度太大（一格一格的刻度画不下），不画图，说一句
    if (xb - xa > GSPAN) return K.rect(GX - 6, y0, 600, GH - 12, { fill: '#fbfcfe', stroke: '#c9d3e3', r: 8, w: 1 }) + K.text(GX + 4, y0 + 24, '📈 记下来：总数从 ' + xa + ' 到 ' + xb + '，跨度太大，图上画不下', { size: 12, weight: 700, anchor: 'start' }) +
      K.text(GX + 4, y0 + 46, '研究本照样记。把每个的数改小一点（或个数少一点），就能画成图。', { size: 11, anchor: 'start', fill: '#5a6478' });
    const P = RS.plot({ fx: GX - 6, fy: y0, fw: 600, fh: GH - 12, xa, xb, ya: 0, yb: m.n, title: '📈 记下来：横着是一共多少' + u + '，竖着是' + p.nb + '几个（研究本里的每一条就是一个点）' });
    const { X, Y, X0, X1, Y0, ys } = P, YH = y0 + 186; let s = P.s;
    s += K.text(X0 - 8, YH + 4, '凑不出', { size: 9, anchor: 'end', fill: '#c0392b' }) + K.line(X0, YH, X1, YH, { w: 0.6, stroke: '#f0c9c2' });
    // 全部试一遍：每个总数都画上，浅色
    if (m.all) for (let T = xa; T <= xb; T++) { const q = (T - m.n * m.la) / (m.lb - m.la), ok = Number.isInteger(q) && q >= 0 && q <= m.n; s += ok ? K.circle(X(T), Y(q), 3, { fill: '#c9d3e3', stroke: 'none' }) : K.text(X(T), YH + 4, '×', { size: 10, fill: '#e6b4ab' }); }
    // 孩子做出来的点
    for (const q of m.pts) s += q.k === null ? K.text(X(q.T), YH + 5, '✕', { size: 13, weight: 700, fill: '#c0392b' }) : K.circle(X(q.T), Y(q.k), 5, { fill: '#f5a25d', stroke: 'var(--ink)', w: 1.2 });
    // 现在的目标：一条竖线；有 3 个点、这个总数还没做过，就可以先猜
    const done = m.pts.some((q) => q.T === m.T), canGuess = m.pts.length >= 3 && !done && !m.ok && !masked && m.n <= TIER2;   // 头数多了，竖线上一格太矮点不着：不先猜
    if (m.T >= xa && m.T <= xb) s += K.line(X(m.T), Y0 - 4, X(m.T), YH + 6, { w: 1.4, stroke: 'var(--blue)', dash: '4 3' });
    let say = m.pts.length < 3 ? '再做 ' + (3 - m.pts.length) + ' 个，就可以先猜再换（改目标，凑到了或说对凑不出来，图上就多一个点）' : done ? '这个总数图上已经有了：改一下目标' : m.guess >= 0 ? '你猜' + (m.guess === HOLE ? '凑不出来' : p.nb + ' ' + m.guess + ' 个') + '。去换换看！' : canGuess ? '先猜：一共 ' + m.T + ' 时，' + p.nb + '几个？点蓝线上的一格' : '';
    if (canGuess) {
      for (let k = 0; k <= m.n; k++) s += '<g data-pick-set="' + encodeURIComponent(JSON.stringify({ guess: k })) + '" style="cursor:pointer"><title>猜' + K.esc(p.nb) + ' ' + k + ' 个</title><rect x="' + (X(m.T) - 9) + '" y="' + (Y(k) - ys / 2) + '" width="18" height="' + ys + '" fill="transparent"/></g>';
      s += '<g data-pick-set="' + encodeURIComponent(JSON.stringify({ guess: HOLE })) + '" style="cursor:pointer"><title>猜凑不出来</title><rect x="' + (X(m.T) - 9) + '" y="' + (YH - 9) + '" width="18" height="18" fill="transparent"/></g>';
    }
    if (m.guess >= 0 && !done) s += m.guess === HOLE ? K.circle(X(m.T), YH, 7, { fill: 'none', stroke: 'var(--blue)', w: 1.6, dash: '3 2' }) : K.circle(X(m.T), Y(m.guess), 6, { fill: 'none', stroke: 'var(--blue)', w: 1.8, dash: '3 2' });
    if (m.gtry) say += (say ? '　' : '') + '猜了 ' + m.gtry + ' 次，猜对 ' + m.gok + ' 次';
    s += K.text(GX + 4, y0 + 34, say, { size: 11, anchor: 'start', fill: 'var(--blue)', weight: 700 });
    s += RS.btn(GX + 470, y0 + 4, 116, '全部试一遍', { all: !m.all }, m.pts.length >= 5 || m.all, m.pts.length >= 5 ? (m.all ? '收起全部' : '每个总数都画上') : '图上有 5 个点以后才能全部试一遍', m.all);
    return s;
  }
  function draw(c) {
    if (c.props.view === 1 && U.SystemBench) return drawSys(c);
    const p = c.props, m = model(p), u = p.unit || ''; let s = '';
    const over = m.step > 0 ? m.total > m.T : m.total < m.T;
    const g = grid(m.n);
    s += K.text(GX, 26, m.n + ' 个，' + p.nb + ' ' + m.k + ' 个、' + p.na + ' ' + (m.n - m.k) + ' 个' + (g.t === 2 ? '（十个一组）' : g.t === 3 ? '（十个一条）' : ''), { size: 15, weight: 700, anchor: 'start' });
    s += K.text(GX, 50, (c.masked ? '一共 ？' : '一共 ' + m.total + ' ' + u) + '　目标 ' + m.T + ' ' + u + (m.ok ? '　正好！' : c.masked ? '' : over ? '　多了 ' + Math.abs(m.diff) : '　还差 ' + Math.abs(m.diff)), { size: 15, weight: 700, anchor: 'start', fill: m.ok ? 'var(--good)' : over && !c.masked ? 'var(--bad)' : 'var(--ink)' });
    // 天平：左盘是现在的总数，右盘是目标。差得越多歪得越厉害；正好就平了
    const Lw = m.total - m.base, Rw = m.T - m.base, d = c.masked ? 0 : Lw - Rw, ang = (d / (Math.abs(d) + Math.max(4, Math.abs(Rw) * 0.2))) * 9 * Math.PI / 180;
    const dx = Math.cos(ang) * AR, dy = Math.sin(ang) * AR, ends = [{ x: PX - dx, y: PYV + dy }, { x: PX + dx, y: PYV - dy }];
    s += K.line(PX, PYV, PX, PYV + 50, { w: 4 }) + K.line(PX - 30, PYV + 52, PX + 30, PYV + 52, { w: 5 }) + K.line(ends[0].x, ends[0].y, ends[1].x, ends[1].y, { w: 5, stroke: m.ok && !c.masked ? 'var(--good)' : 'var(--ink)' }) + K.circle(PX, PYV, 5, { fill: 'var(--ink)' });
    ends.forEach((e, a) => {
      const tx = a === 0 ? '现在 ' + (c.masked ? '？' : Lw) : '目标 ' + Rw;
      s += K.line(e.x, e.y, e.x, e.y + 12, { w: 1.2 }) + K.rect(e.x - 50, e.y + 12, 100, 24, { fill: a === 0 ? '#fde9d2' : '#e3ecf8', stroke: 'var(--ink)', r: 6, w: 1.4 }) + K.text(e.x, e.y + 29, tx, { size: 13, weight: 700 });
    });
    if (m.lift) s += K.text(PX, PYV + 68, '两边同时减去 ' + m.n + ' × ' + m.lo + ' = ' + m.base + '：歪的样子不变', { size: 11, fill: 'var(--blue)', weight: 700 });
    // 还差的，切成一段一段：每段是“换一个”补上的数
    const gy = GY - 30;
    if (!c.masked && m.step !== 0) {
      const ad = Math.abs(m.diff), st = Math.abs(m.step), q = Math.floor(ad / st), r = ad % st, x0 = GX + 62;
      if (m.ok) s += K.text(GX, gy + 13, '两边一样重：正好', { size: 12, weight: 700, anchor: 'start', fill: 'var(--good)' });
      else {
        // 段数多了（大数，多于 40 段；40 段以内和以前一样一段一段画）：头 8 段、“…中间 几 段…”、尾 2 段
        const F = K.big.fold(q, q > TIER2 ? 11 : q, 8, 2), EW = F.omitted ? 64 : 0, segs = F.idx.length - (F.omitted ? 1 : 0) + (r ? 1 : 0);
        const sw = Math.min(30, (COLS * CW - 62 - EW) / Math.max(segs, 1)), col = over ? 'var(--bad)' : 'var(--blue)';
        s += K.text(GX, gy + 13, (over ? '多了 ' : '还差 ') + ad, { size: 12, weight: 700, anchor: 'start', fill: over ? 'var(--bad)' : 'var(--ink)' });
        let gs = '', x = x0;
        for (const ix of F.idx) {
          if (ix === null) { gs += '<g data-fold="' + F.omitted + '">' + K.text(x + EW / 2, gy + 13, '…中间 ' + F.omitted + ' 段…', { size: 10, weight: 700, fill: col }) + '</g>'; x += EW; continue; }
          gs += K.rect(x + 1, gy, sw - 2, 18, { fill: over ? '#fbe3e3' : '#e3ecf8', stroke: col, r: 3, w: 1.2 }) + (sw >= 20 ? K.text(x + sw / 2, gy + 13, String(st), { size: 10, weight: 700 }) : ''); x += sw;
        }
        if (r) gs += K.rect(x + 1, gy, Math.max(8, (sw - 2) * r / st), 18, { fill: '#fbe3e3', stroke: 'var(--bad)', r: 3, w: 1.2 });
        s += '<g data-gap="' + q + '"><title>每一段是换一个' + (over ? '少掉' : '补上') + '的 ' + st + ' ' + K.esc(u) + (F.omitted ? '；一共 ' + q + ' 段，中间 ' + F.omitted + ' 段没画' : '') + (r ? '；最后剩下的 ' + r + ' 不够一段' : '') + '</title>' + gs + '</g>';
      }
    }
    // 正在拖把手：被换掉的每一个头上写着变了多少
    const k0 = c.drag ? clamp(c.drag.p0.k, 0, m.n) : m.k, chg = m.k - k0;
    if (g.t === 1) {
      for (let i = 0; i < m.n; i++) s += one(i, i < m.k, m, p);
      for (let i = Math.min(k0, m.k); i < Math.max(k0, m.k); i++) { const q = cell(i), v = chg > 0 ? m.step : -m.step; s += '<g data-chg="1">' + K.rect(q.x + 5, q.y - 9, CW - 10, 13, { fill: '#fff', stroke: 'var(--blue)', r: 4, w: 1 }) + K.text(q.x + CW / 2, q.y + 1, (v >= 0 ? '+' : '−') + Math.abs(v), { size: 10, weight: 700, fill: 'var(--blue)' }) + '</g>'; }
    } else if (g.t === 2) {
      for (let i = 0; i < m.n; i++) s += small(i, i < m.k, m, p, g);
      // 正在拖：被换掉的那几个框起来（每个变多少写在下面那一行）
      for (let i = Math.min(k0, m.k); i < Math.max(k0, m.k); i++) { const q = cellAt(g, i); s += '<g data-chg="1">' + K.rect(q.x + 1, q.y, g.cw - 2, g.ch - 2, { fill: 'none', stroke: 'var(--blue)', r: 4, w: 1.6 }) + '</g>'; }
    } else for (let i = 0; i < g.cells; i++) s += strip(i, m, p, g);
    const by = GY + rowsOf(g) * g.ch + 18;
    if (chg) s += K.text(GX, by, '这一下换了 ' + Math.abs(chg) + ' 个：总数' + (chg * m.step >= 0 ? '多 ' : '少 ') + Math.abs(chg * m.step) + ' ' + u + '（' + Math.abs(chg) + ' × ' + Math.abs(m.step) + '）', { size: 12, anchor: 'start', weight: 700, fill: 'var(--blue)' });
    else s += K.text(GX, by, '把一个' + p.na + '换成' + p.nb + '：' + (m.step >= 0 ? '多 ' : '少 ') + Math.abs(m.step) + ' ' + u + (g.t === 3 ? '。点一条就换这一条（10 个）；拖把手，一次换好几个。' : '。点一个就换一个；拖中间的把手，一次换好几个。'), { size: 12, anchor: 'start' });
    // 每个都少算：天平两边同时减去同样多（甲是负数或 0 时没有）
    if (m.lo > 0) s += '<g data-pick-set="' + encodeURIComponent(JSON.stringify(Object.assign({ lift: !m.lift }, m.cmp ? { trail: mark(p, 'L') } : {}))) + '" style="cursor:pointer"><title>' + (m.lift ? '把少算的加回来：两边同时加上 ' + m.n * m.lo : '每个都少算 ' + m.lo + ' ' + K.esc(u) + '：天平两边同时减去 ' + m.n + ' × ' + m.lo) + '</title>' +
      K.rect(GX, by + 10, 250, 26, { fill: m.lift ? 'var(--blue)' : '#fff', stroke: 'var(--blue)', r: 8, w: 1.5 }) + K.text(GX + 125, by + 27, m.lift ? '把少算的加回来（两边同时加）' : '每个都少算 ' + m.lo + '（两边同时减 ' + m.n * m.lo + '）', { size: 12, weight: 700, fill: m.lift ? '#fff' : 'var(--ink)' }) + '</g>';
    // 写成两架天平：同一道题的方程组写法
    const sx = m.lo > 0 ? GX + 262 : GX, can = sysOk(m), go = Object.assign({ view: 1, e0: '1,1,0,0,0,' + m.n, e1: m.la + ',' + m.lb + ',0,0,0,' + m.T, steps: 0, refused: 0, msg: '' }, m.cmp ? { via: true, trail: mark(p, 's') } : {});
    s += '<g' + (can ? ' data-pick-set="' + encodeURIComponent(JSON.stringify(go)) + '" style="cursor:pointer"' : ' opacity="0.4"') + '><title>' + (can ? '同一道题写成两个式子：个数一架，总数一架' : '数太大，天平上摆不下（每个盘最多 30 个砝码、6 个盒子）') + '</title>' +
      K.rect(sx, by + 10, 140, 26, { fill: '#fff', stroke: can ? 'var(--blue)' : '#8a94a8', r: 8, w: 1.5 }) + K.text(sx + 70, by + 27, '写成两架天平', { size: 12, weight: 700 }) + '</g>';
    // 多于 40 个：一次换 10 个、换 1 个（微调）
    if (g.t > 1) {
      const bx = sx + 180, nb = String(p.nb || '').slice(0, 2);
      s += K.text(bx - 4, by + 27, nb + '：', { size: 12, weight: 700, anchor: 'end' });
      [[-10, '−10'], [-1, '−1'], [1, '+1'], [10, '+10']].forEach(([d, lab], i) => {
        const kk = clamp(m.k + d, 0, m.n);
        s += RS.btn(bx + i * 40, by + 10, 36, lab, to(p, kk), kk !== m.k, d > 0 ? '一次把 ' + Math.abs(d) + ' 个' + p.na + '换成' + p.nb : '一次把 ' + Math.abs(d) + ' 个' + p.nb + '换回' + p.na);
      });
    }
    // 换情况、从头再来、凑不出来
    const L = lay(m, p), sg = (v) => (v < 0 ? '−' + -v : String(v));
    if (m.adj.any) {
      let x = GX;
      if (m.adj.set) { const nx = (m.si + 1) % m.sets.length, a = m.sets[nx]; s += RS.btn(x, L.yc, 170, '换一组（第 ' + (m.si + 1) + ' / ' + m.sets.length + ' 组）', Object.assign({ si: nx, n: a[0], la: a[1], lb: a[2], target: a[3] }, fresh(m, a[0])), true, '换一组'); x += 180; }
      if (m.adj.T) {
        s += K.text(x, L.yc + 17, '目标', { size: 12, weight: 700, anchor: 'start' }) + RS.btn(x + 34, L.yc, 26, '−', Object.assign({ target: m.T - 1 }, fresh(m, m.n), { guess: -1 }), true, '目标少 1') + K.text(x + 84, L.yc + 17, sg(m.T), { size: 14, weight: 700 }) + RS.btn(x + 108, L.yc, 26, '+', Object.assign({ target: m.T + 1 }, fresh(m, m.n), { guess: -1 }), true, '目标多 1');
        x += 146;
      }
      s += RS.btn(x, L.yc, 90, '从头再来', fresh(m, m.n), m.tried.length > 0 || m.claim || m.k !== (m.from ? m.n : 0), m.from ? '从头再来：全部换回' + p.nb : '从头再来：全部换回' + p.na); x += 100;
      const cl = { claim: true }; if (m.ans === null) Object.assign(cl, { book: addBook(m, m.key + ':x') }, scored(m, HOLE));
      s += RS.btn(x, L.yc, 120, '凑不出来', cl, !m.ok, '怎么换都凑不出 ' + sg(m.T), m.claim);
      if (m.claim) s += K.text(GX, L.yf + 16, m.ans === null ? '对：怎么换都凑不出 ' + sg(m.T) + '。记进研究本了。' : '其实凑得出来，再换换看。', { size: 13, weight: 700, anchor: 'start', fill: m.ans === null ? '#2f7d3a' : 'var(--bad)' });
    }
    if (m.graph) s += drawGraph(m, p, L.yg, c.masked);
    s += RS.drawBook(L.yb, items(m, p), '研究本（凑对了、或说对凑不出来，就记一条）');
    s += RS.drawAsks(L.ya, m.asks, m.canAsk);
    if (m.cmp) s += drawCmp(m, L.yk);
    // 试过的
    const tx = GX + COLS * CW + 26;
    s += K.text(tx, 26, p.nb, { size: 12, weight: 700, anchor: 'start' }) + K.text(tx + 50, 26, p.na, { size: 12, weight: 700, anchor: 'start' }) + K.text(tx + 100, 26, '一共', { size: 12, weight: 700, anchor: 'start' });
    const tr = m.tried.length ? m.tried : [m.k];
    tr.slice(-9).forEach((k, i) => {
      const tot = k * m.lb + (m.n - k) * m.la, hit = tot === m.T, y = 46 + i * 20;
      s += K.text(tx, y, String(k), { size: 13, anchor: 'start' }) + K.text(tx + 50, y, String(m.n - k), { size: 13, anchor: 'start' }) + K.text(tx + 100, y, c.masked ? '？' : String(tot), { size: 13, anchor: 'start', weight: hit ? 700 : 400, fill: hit ? 'var(--good)' : 'var(--ink)' });
    });
    return s;
  }
  // 把手在哪：第 k 个的左边（一排的头上换到上一排的末尾）；十个一条时按 k 在那一条里的几分之几往右挪
  function gripAt(m, g) {
    const ci = Math.floor(m.k / g.per), fr = (m.k % g.per) / g.per;
    let x, y;
    if (m.k >= m.n) { const at = cellAt(g, g.cells - 1); x = at.x + g.cw; y = at.y; }
    else if (fr === 0 && ci > 0 && ci % g.cols === 0) { const at = cellAt(g, ci - 1); x = at.x + g.cw; y = at.y; }
    else { const at = cellAt(g, ci); x = at.x + fr * g.cw; y = at.y; }
    // 小格子（41 个以上）：把手放在这一排的上边沿，不盖住旁边格子的中间（点一个、点一条的地方）
    return { gx: x, gy: g.t === 1 ? y + g.ch / 2 - 2 : y - 1 };
  }
  // 把手拖到卡片画布上的 q 点，乙是几个（没取整到范围）
  function kAt(m0, g0, q) {
    const row = clamp(Math.floor((q.y - GY + (g0.t === 1 ? 0 : 8)) / g0.ch), 0, rowsOf(g0) - 1);   // 小格子的把手在上边沿：往上 8 像素也算这一排
    // 一排里第几格（十个一组中间空的那一点要扣掉）；十个一条时一格是 10 个，按 grain（5）取整
    const xr = q.x - GX, half = (g0.cols / 2) * g0.cw, u = clamp((xr > half + g0.gap / 2 ? xr - g0.gap : Math.min(xr, half)) / g0.cw, 0, g0.cols);
    return g0.per === 1 ? row * g0.cols + Math.round(u) : K.big.snap((row * g0.cols + u) * g0.per, K.big.grain(g0.cw / g0.per, K.big.GRAIN_PX));
  }
  function grips(c) {
    if (c.props.view === 1 && U.SystemBench) return U.SystemBench.grips(c).map((g) => Object.assign({}, g, { y: g.y + SYS_TOP, drag: (c0, q) => g.drag(c0, { x: q.x, y: q.y - SYS_TOP }) }));
    const m = model(c.props), g = grid(m.n), { gx, gy } = gripAt(m, g);
    return [{ id: 'k', x: gx, y: gy, shape: 'bar-v', cursor: 'ew-resize', tip: g.t === 3 ? '拖我：上面一条一条里，橙色的是' + c.props.nb + '、蓝色的是' + c.props.na + '（按 5 个一拖）' : '拖我：把手左边的都是' + c.props.nb + '，右边的都是' + c.props.na,
      drag: (c0, q) => {
        const m0 = model(c0.props), g0 = grid(m0.n), k = clamp(kAt(m0, g0, q), 0, m0.n);
        // 比一比（2026-12-06）：界面把这一次拖动的过程交过来（c0.gest：按下之前停了多久、路上的每一点、台上别处写着的数），认出是先算好的还是拖着试的
        const G0 = c0.gest, ev = m0.cmp && G0 && U.Process && U.Process.METHOD ? U.Process.METHOD.drag({ from: m0.k, to: k, path: (G0.path || []).map((pt) => clamp(kAt(m0, g0, pt), 0, m0.n)), idle: G0.idle, wrote: (G0.nums || []).includes(k) }) : null;
        return to(c0.props, k, ev ? ev.code : '');
      },
      say: (c1) => { const m1 = model(c1.props); return c1.props.nb + ' ' + m1.k + '，' + c1.props.na + ' ' + (m1.n - m1.k) + '：' + m1.total; } }];
  }
  const I = (lo, hi, d, label, o) => Object.assign({ type: 'int', label, default: d, min: lo, max: hi, write: true }, o || {});
  const T = (d, label, o) => Object.assign({ type: 'text', label, default: d, write: true }, o || {});
  U.registerPack({
    id: 'swapbench', version: 2,
    types: {
      swapbench: {
        workspaceRole: 'none', handles: true, compactPorts: true, bench: true, essence: ['E7', 'E4'],
        label: '换一换（鸡兔同笼）', prefix: '换一换', group: '关系', grades: [3, 7],
        alias: ['鸡兔同笼', '假设法', '列表法', '大船小船', '二元一次方程组', '替换'],
        props: {
          n: I(1, NMAX, 8, '一共几个', { qmax: TIER2 }), k: I(0, NMAX, 0, '现在有几个是乙', { qmax: TIER2 }), target: I(-TMAX, TMAX, 26, '总数要凑到', { qmin: -9999, qmax: 9999 }),
          la: I(-99, 99, 2, '每个甲是几'), lb: I(-99, 99, 4, '每个乙是几'),
          na: T('鸡', '甲叫什么'), nb: T('兔', '乙叫什么'), unit: T('条腿', '数的是什么'),
          style: { type: 'choice', label: '画法', default: 0, choices: ['画腿', '写数'], write: true },
          view: { type: 'choice', label: '写法', default: 0, choices: ['换一换', '两架天平'], write: true, hidden: true },
          e0: T('1,1,0,0,0,8', '两架天平写法：上面一架（自动）', { hidden: true }), e1: T('2,4,0,0,0,26', '两架天平写法：下面一架（自动）', { hidden: true }),
          steps: I(0, 99, 0, '两架天平写法：做了几步（自动）', { hidden: true }), refused: I(0, 99, 0, '两架天平写法：被拦住几次（自动）', { hidden: true }), msg: T('', '两架天平写法：提示（自动）', { hidden: true }),
          lift: { type: 'bool', label: '每个都少算（两边同时减去“个数 × 较小的数”）', default: false, write: true },
          tried: T('', '试过的（自动记录）', { hidden: true }),
          sets: T('', '能换的几组（头数,甲,乙,总数|…）'), si: I(0, 9, 0, '第几组'), adj: T('', '台面上能换什么（set,T）'),
          from: { type: 'choice', label: '从头再来回到', default: 0, choices: ['全是甲', '全是乙'], write: true },
          claim: { type: 'bool', label: '说了“凑不出来”', default: false, write: true },
          graph: { type: 'bool', label: '记下来：研究本画成图（总数 → 乙的个数）', default: false, write: true },
          guess: I(-1, 99, -1, '图上猜的乙的个数（-1 没猜，99 猜凑不出来）', { hidden: true }), gok: I(0, 99, 0, '猜对几次（自动）', { hidden: true }), gtry: I(0, 99, 0, '猜了几次（自动）', { hidden: true }),
          all: { type: 'bool', label: '图上全部试一遍', default: false, write: true },
          book: T('', '研究本'), ask: T('', '追问（题干|选项|*对的选项~…）'), pick: T('', '追问选了第几个'),
          cmp: { type: 'bool', label: '比一比：哪种做法最省事（每次凑到记下几步，凑到两次以后选一种、说理由）', default: false, write: true },
          moves: I(0, 9999, 0, '比一比：这一次换了几下（自动）', { hidden: true }), via: { type: 'bool', label: '比一比：这一次走过两架天平（自动）', default: false, write: true, hidden: true }, rok: { type: 'bool', label: '比一比：这一次记过了（自动）', default: false, write: true, hidden: true },
          runs: T('', '比一比：每次凑到用了几步（步数,做法;…，自动）', { hidden: true }), cways: T('', '比一比：能选的做法（|隔开，空着用默认）', { hidden: true }), cwhys: T('', '比一比：能选的理由（|隔开，空着用默认）', { hidden: true }),
          trail: T('', '比一比：这一次的每一下（自动）', { hidden: true }), cway: I(0, 5, 0, '比一比：选了第几种做法', { hidden: true }), cwhy: I(0, 5, 0, '比一比：选了第几个理由', { hidden: true }),
        },
        outputs: {
          b: { dim: null, kind: 'num', label: '乙（兔）有几个' }, a: { dim: null, kind: 'num', label: '甲（鸡）有几个' },
          total: { dim: null, kind: 'num', label: '现在的总数' }, gap: { dim: null, kind: 'num', label: '离目标还差多少（多了是负数）' }, lifted: { dim: null, kind: 'num', label: '每个都少算了：1 是，0 否' },
          sys: { dim: null, kind: 'num', label: '写成两架天平了：1 是，0 否' }, sy: { dim: null, kind: 'num', label: '两架天平上解出来的乙的个数（解出来才有）' }, sx: { dim: null, kind: 'num', label: '两架天平上解出来的甲的个数（解出来才有）' }, ok: { dim: null, kind: 'num', label: '正好凑到：1 是，0 否' },
          tries: { dim: null, kind: 'num', label: '试了几种' },
          no: { dim: null, kind: 'num', label: '说对了凑不出来：1 是，0 否' }, si: { dim: null, kind: 'num', label: '第几组' },
          cases: { dim: null, kind: 'num', label: '研究本里有几条' }, pts: { dim: null, kind: 'num', label: '图上有几个点（这一组头数、甲、乙的）' }, gok: { dim: null, kind: 'num', label: '先猜再换，猜对几次' }, gtry: { dim: null, kind: 'num', label: '先猜再换，猜了几次' }, all: { dim: null, kind: 'num', label: '全部试一遍了：1 是，0 否' }, q1: { dim: null, kind: 'num', label: '追问 1 选了第几个' }, q2: { dim: null, kind: 'num', label: '追问 2 选了第几个' },
          // 比一比的四个口只给里程碑读，和记录仪的口一样写 rec: true：不画口、不撑大卡片（这台不包记录仪，所以一直不画）
          runs: { dim: null, kind: 'num', label: '比一比：凑到了几次', rec: true }, fewest: { dim: null, kind: 'num', label: '比一比：最少的一次几步', rec: true }, most: { dim: null, kind: 'num', label: '比一比：最多的一次几步', rec: true }, chose: { dim: null, kind: 'num', label: '比一比：选了做法和理由，记进研究本：1 是', rec: true },
          seen: { dim: null, kind: 'num', label: '比一比：台上认出来最后一次用的做法（1 一只一只、2 十只十只、3 一下换到、4 两架天平、5 拖着试出来）', rec: true }, same: { dim: null, kind: 'num', label: '比一比：选的做法台上看得出来用过：1 是，0 不是', rec: true },
          plan: { dim: null, kind: 'num', label: '比一比：最后一次一下拖到，台上看得出是先算好的（1）还是试出来的（0）；看不出就没有', rec: true },
        },
        icon: () => K.circle(20, 16, 9, { fill: '#9fb7d9', stroke: 'var(--ink)' }) + K.line(17, 25, 17, 36, {}) + K.line(23, 25, 23, 36, {}) + K.circle(44, 16, 9, { fill: '#f5a25d', stroke: 'var(--ink)' }) + K.line(38, 25, 38, 36, {}) + K.line(42, 25, 42, 36, {}) + K.line(46, 25, 46, 36, {}) + K.line(50, 25, 50, 36, {}),
        size: (e) => (e && e.props && e.props.view === 1 && U.SystemBench ? [U.SystemBench.W, U.SystemBench.H + SYS_TOP] : [W, Math.max(296 + ((g) => rowsOf(g) * g.ch)(grid(clamp(((e && e.props && e.props.n) || 8), 1, NMAX))), (lay(model((e && e.props) || {}), (e && e.props) || {}).end + 50) || 0)]),
        grips,
        compute: (c) => { const m = model(c.props), o = { b: num(m.k), a: num(m.n - m.k), total: num(m.total), gap: num(m.diff), lifted: num(m.lift ? 1 : 0), ok: num(m.ok), tries: num(Math.max(1, m.tried.length)), no: num(m.claim && m.ans === null ? 1 : 0), si: num(m.si + 1), cases: num(m.book.length), pts: num(m.pts.length), gok: num(m.gok), gtry: num(m.gtry), all: num(m.all ? 1 : 0) }; m.asks.forEach((a, i) => { if (a.pick) o['q' + (i + 1)] = num(a.pick); }); if (m.cmp) { o.runs = num(m.cmp.runs.length); if (m.cmp.best !== null) { o.fewest = num(m.cmp.best); o.most = num(m.cmp.most); } o.chose = num(m.cmp.chose ? 1 : 0); if (m.cmp.seen.length) { const ls = m.cmp.seen[m.cmp.seen.length - 1]; o.seen = num(ls.way); if (ls.plan === 0 || ls.plan === 1) o.plan = num(ls.plan); } if (m.cmp.match) o.same = num(m.cmp.match.same); } o.sys = num(c.props.view === 1 ? 1 : 0); if (c.props.view === 1 && U.SystemBench) { const sm = U.SystemBench.model(c.props); if (sm.x !== null) o.sx = num(sm.x); if (sm.y !== null) o.sy = num(sm.y); } return o; },
        badge: () => '',
        draw,
      },
    },
  });
  U.SwapBench = { model, to };
})(typeof globalThis !== 'undefined' ? globalThis : window);
