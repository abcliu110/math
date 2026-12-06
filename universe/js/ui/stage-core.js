/* 台面（D4 拆分）：台面共用部分：共用的可变状态、几何、工作区的基础判断（不画、不改）。由 stage.js 拆出，只搬代码、不改逻辑；跨文件的名字经 UI.StageCtx（SG）访问。加载顺序见 index.html。 */
(function (G) {
  'use strict';
  const U = G.U, UI = (G.UI = G.UI || {}), W = U.World, K = U.kit, Q = U.Q;
  const $ = (s) => document.querySelector(s);
  const L = UI.LAYOUT, HD = L.HD, PORT_Y0 = L.PORT_Y0, PORT_DY = L.PORT_DY, PILL_DY = L.PILL_DY, PILL_W = L.PILL_W, MIN_W = L.MIN_W, MIN_H = L.MIN_H;
  const SG = UI.StageCtx = { stageEl: null, worldEl: null, focusEl: null, drag: null, linking: null, lastClick: { id: null, t: 0 }, dblKey: null, dblT: 0, wsPress: null, wsCyc: null, msgTimer: 0 };   // 台面各模块共用的可变状态，用 SG.xxx 读写

  const def = (e) => U.types[e.type];
  // 操作台模式（js/core/registry.js 的 U.benchModeOf）：在做题、台面上只有一台操作台（或者几台操作台连成一个联动组）、没有连线、没点“显示口”时，
  // 返回这几台操作台的 id 列表，否则 null。这时卡片不画连线用的口（输入口、输出口、属性药丸、记录仪的口），台面适应时也不给口留边。只是不画：UI.S.D 里的输出照常算。
  // UI.isBench(id)：这一台现在是不是操作台模式。benchModeCan(id)：不管“显示口”开没开，这一台能不能进操作台模式（决定标题栏上有没有“显示口”的开关）
  // UI.benchGroup()：操作台模式而且是一个联动组（两台以上）时，返回那个组，否则 null（排版、步骤栏用，见 stage-forms.js 的 fitGroup）
  const BENCH_OPT = Object.freeze({ bench: true });
  UI.benchMode = () => { const S = UI.S; return S ? U.benchModeOf(S.scene, { problem: S.problem, mode: S.mode, showPorts: S.showPorts }) : null; };
  UI.isBench = (id) => U.inBench(UI.benchMode(), id);
  UI.benchModeCan = (id) => { const S = UI.S; return !!S && U.inBench(U.benchModeOf(S.scene, { problem: S.problem, mode: S.mode }), id); };
  UI.benchGroup = () => { const S = UI.S, ids = S ? U.benchModeOf(S.scene, { problem: S.problem, mode: S.mode }) : null; return ids && ids.length > 1 && U.Forms ? U.Forms.groupOf(S.scene, ids[0]) : null; };
  // 大小：实体上的 e.w、e.h（拖柄改的）优先，没有才用器材的 size()（§10.5.8 A1）
  // 操作台模式（UI.benchMode）：那台操作台按台面算大小，不给口留位置
  // 正在拖这张卡片上的把手（stage-drag.js 的 grip）：opt.drag = { p0 按下那一刻的属性, grip }，器材可以按按下时的比例尺算大小（面积模型拖动时冻结比例尺，把手跟着鼠标）
  //   opt.drag.young：1、2 年级的题（和 c.young 同一个判断），面积模型低年级小长方形格子画大，拖着时卡片要按它算
  //   sizeOf(e, p0)：按冻结的属性 p0 算卡片大小（p0 为空就是平时的大小）
  const gripDragOf = (e) => (SG.drag && SG.drag.kind === 'grip' && SG.drag.id === e.id && SG.drag.moved ? SG.drag : null);
  //   opt.young（2026-12-06 H2）：不在拖的时候也给（面积模型低年级一格 44，卡片按它算大小）；高年级的题不给，和以前一样
  const sizeOf = (e, p0) => {
    const bo = UI.isBench && UI.isBench(e.id) ? BENCH_OPT : undefined, gd = gripDragOf(e), young = !!(UI.YoungAid && UI.S && UI.YoungAid.isLow(UI.S.problem)) || undefined;
    return def(e).size(e, p0 ? Object.assign({}, bo, { drag: { p0, grip: gd && gd.grip, young } }) : young ? Object.assign({}, bo, { young }) : bo);
  };
  // 拖着图太大了（2026-12-05 G2）：stage-drag.js 的 gripMove 把比例尺按现在的值重新冻结（SG.drag.fz），图整体缩一档；为了把手不从鼠标下面跑开，
  //   画的东西在屏幕上挪 (dx, dy)（缩的时候以把手为中心）。往右、往下挪：卡片左上角不动，往右、往下长（最多长到 CARD_MAX，再多就整张卡片挪）；往左、往上挪：整张卡片挪
  // 2026-12-06（H2）：声明了 dragRescale 的器材拖着时换一种算法（rescaleGeom）：标题栏、按钮留在按下时的位置（卡片左上角不往把手那边挪），
  //   换档时图以把手为中心从原来的大小在 ANIM_MS 毫秒里缩（放）到新的大小（gd.anim，见 stage-drag.js 的 rescale），卡片框按新的大小（图由小变大时跟着动画长）
  const ANIM_MS = 200;
  const animK = (gd) => { const a = gd && gd.anim; if (!a) return 1; const t = Math.min(1, (performance.now() - a.t0) / ANIM_MS); if (t >= 1) { gd.anim = null; return 1; } const u = 1 - Math.pow(1 - t, 3); return a.k0 + (1 - a.k0) * u; };
  // 拖着（dragRescale）：画的东西（画布原点在 (e.x + dx, e.y + dy + HD)）占 [bx0, bx1] × [by0, by1]；动画中以把手 gd.gc 为中心放大 k 倍；
  //   卡片左上角取按下时的位置 (e.x, e.y) 和图的左上角里靠左上的那个（图往左上长才跟着挪），右下角就是图的右下角
  const rescaleGeom = (e, gd, sz) => {
    const k = animK(gd), dx = +gd.dx || 0, dy = +gd.dy || 0;
    const [sw, sh, sox, soy] = sz;
    let bx0 = e.x + dx - (+sox || 0), by0 = e.y + dy - (+soy || 0) + HD, bx1 = bx0 + sw, by1 = by0 + sh - HD;
    // 卡片框只在图由小变大时跟着动画变（不会超出松手那一档的框）；图由大变小时框直接是新的大小，多出来的那一点被卡片裁掉，卡片不会一下子大出去、露出台面
    if (k < 1 && gd.gc) { const gx = e.x + dx + gd.gc.x, gy = e.y + dy + HD + gd.gc.y, S = (v, c) => c + k * (v - c); bx0 = S(bx0, gx); bx1 = S(bx1, gx); by0 = S(by0, gy); by1 = S(by1, gy); }
    //   只有图缩了以后左上空出来的地方加上图超过 CARD_MAX 时（顶着台面边拖了很远），卡片左上角才往右下挪，卡片不超过 CARD_MAX
    const M = K.big.CARD_MAX, x = Math.max(Math.min(e.x, Math.floor(bx0)), Math.min(Math.floor(bx0), Math.ceil(bx1 - M[0]))), y = Math.max(Math.min(e.y, Math.floor(by0 - HD)), Math.min(Math.floor(by0 - HD), Math.ceil(by1 - M[1])));
    return { x, y, w: Math.ceil(bx1 - x), h: Math.ceil(by1 - y), ox: e.x + dx - x, oy: e.y + dy - y, k, gc: gd.gc };
  };
  const geom = (e) => {
    const gd = gripDragOf(e), sz = sizeOf(e, gd ? gd.fz || gd.p0 : null), fw = !(e.w > 0), fh = !(e.h > 0), M = K.big.CARD_MAX;
    if (gd && fw && fh && def(e).dragRescale) return rescaleGeom(e, gd, sz);
    // 拖着的时候器材可以往左、往上长（size 的第 3、4 个数，U.kit.big.grow 给出）：卡片往左上挪这么多，画布原点跟着挪（viewBox 从负数开始），画的东西在屏幕上不动
    const dx = gd && fw ? +gd.dx || 0 : 0, dy = gd && fh ? +gd.dy || 0 : 0, px = Math.max(0, Math.min(dx, M[0] - sz[0])), py = Math.max(0, Math.min(dy, M[1] - sz[1]));
    const ox = gd && fw ? (+sz[2] || 0) + px : 0, oy = gd && fh ? (+sz[3] || 0) + py : 0;
    return { x: e.x - ox + dx, y: e.y - oy + dy, w: fw ? sz[0] + px : e.w, h: fh ? sz[1] + py : e.h, ox, oy };
  };
  // 同一个东西 400 毫秒内按两次：返回 true，并忘掉这一次，免得第三下又算一次
  function dbl(key) { const now = Date.now(); if (SG.dblKey === key && now - SG.dblT < 400) { SG.dblKey = null; return true; } SG.dblKey = key; SG.dblT = now; return false; }
  const SIGLV = ['err', 'reject', 'warn', 'ok', 'info'];

  // ---------- 几何工作区（任务 H1，§10.5）----------
  // 工作区里的器材不显示成卡片；它们输出的 fig / figs 画在工作区的画布里，带名字，可以选、可以拖（自由点）。
  // 器材在工作区里是什么角色、叫什么、剪开要不要画块，都由器材定义声明（workspaceRole、stepLabel、splitsPieces…，见 js/core/registry.js）。
  // 界面不认具体器材名：加一种新器材，只写它自己的声明。
  const defOf = (e) => (e && U.types[e.type]) || {};
  const roleOf = (e) => U.roleOf(e);
  // 点名与图形配色：深色一组，白底（卡片）上文字对比度都 >= 4.5:1（V1，tools/contrast.js）
  const WS_COL = ['#1d4ed8', '#c2410c', '#047857', '#7e22ce', '#b91c1c'];
  // 线型（V10，2.6b）：颜色之外的第二种区分手段。颜色按序号 i % 5 轮换，线型也按 i % 5 轮换，所以颜色不同的线线型一定不同。
  //   “线”（实线家族）和“辅助线”（虚线家族，f.dash）两组的线型互不相同，两种线也分得开。
  //   线条好看一些（2026-11）：第一个图形一定是实线；其余的线型拉长、配圆头（stroke-linecap round），点线画成圆点而不是碎线；
  //   颜色和线型的序号只在“线和多边形”里数（点不占序号），所以工作区里只有一个图形时它就是实线。
  const LINE_DASH = {
    line: ['', '10 6', '0.1 6', '14 5 0.1 5', '6 4 6 10'],    // 实线、长虚线、圆点线、点划线、双划线
    aux: ['5 5', '8 6', '0.1 4', '12 4 0.1 4', '3 7'],         // 虚线家族（辅助线）
  };
  // 颜色序号：点在点里数，线和多边形在线和多边形里数（不让 4 个顶点把多边形挤到第 5 种颜色、稀点线上去）
  const colIdx = (vals, i) => { const isPt = (v) => !!(v && v.fig && v.fig.type === 'point'), me = isPt(vals[i]); let k = 0; for (let j = 0; j < i; j++) if (vals[j] && vals[j].fig && isPt(vals[j]) === me) k++; return k; };
  const escA = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const numOf = (id) => +String(id).slice(1);
  // 容器：workspaceRole 为 container 的器材。它的显示和工具写在 workspace 配置里，没写的按默认（显示图形、没有工具）
  const isWsDef = (type) => !!(U.types[type] && U.types[type].workspaceRole === 'container');
  const wsCfg = (type) => U.types[type].workspace || { shows: ['fig', 'figs'], tools: [] };
  // 器材是不是放在某个工作区里面（是的话不画卡片，也不画连线）
  const inWs = (e) => { const p = e.parent && UI.S.scene.entities[e.parent]; return !!(p && isWsDef(p.type)); };
  const wsKids = (ws) => Object.values(UI.S.scene.entities).filter((x) => x.parent === ws.id).sort((a, b) => numOf(a.id) - numOf(b.id));
  const wsNames = () => { const m = {}; for (const x of U.Names.list(UI.S.scene)) m[x.id + '.' + x.port] = x.name; return m; };
  // 选中用的名字：有稳定名字的用名字；没有的（自由点围成的图形）用 '#' 加上它的输出口的键，选中以后照样能拖、能翻、能放缩
  const pickOf = (v) => v.name || '#' + v.key;
  // 找回选中的对象：'#' 开头的按键找（实体 id 和口），其余按稳定名字找。返回和 U.Names.resolve 一样的形状
  const resolvePick = (name) => { if (name[0] !== '#') return U.Names.resolve(UI.S.scene, name); const [id, port] = name.slice(1).split('.'); const e = UI.S.scene.entities[id]; if (!e) return 'missing: ' + name; const node = (UI.S.D || {})[id]; return { name, id, port, ent: e, value: (node && node.out[port]) || null }; };
  Object.assign(SG, { def, BENCH_OPT, geom, animK, ANIM_MS, sizeOf, dbl, SIGLV, defOf, roleOf, WS_COL, LINE_DASH, colIdx, escA, numOf, isWsDef, wsCfg, inWs, wsKids, wsNames, pickOf, resolvePick });
})(window);
