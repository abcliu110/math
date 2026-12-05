/* 台面（D4 拆分）：缩放与平移：工作区滚轮缩放、适应范围、台面适应、台面缩放。由 stage.js 拆出，只搬代码、不改逻辑；跨文件的名字经 UI.StageCtx（SG）访问。加载顺序见 index.html。 */
(function (G) {
  'use strict';
  const U = G.U, UI = (G.UI = G.UI || {}), W = U.World, K = U.kit, Q = U.Q;
  const $ = (s) => document.querySelector(s);
  const L = UI.LAYOUT, HD = L.HD, PORT_Y0 = L.PORT_Y0, PORT_DY = L.PORT_DY, PILL_DY = L.PILL_DY, PILL_W = L.PILL_W, MIN_W = L.MIN_W, MIN_H = L.MIN_H;
  const SG = UI.StageCtx;
  // 工作区里滚轮缩放：以指针为中心，只改这个工作区的坐标范围（台面不动）
  function wsZoomAt(wb, f, cx, cy) {
    const S = UI.S, id = wb.dataset.wsid, ws = S.scene.entities[id]; if (!ws) return;
    const cw = +wb.getAttribute('width'), ch = +wb.getAttribute('height'), Sp = UI.Space;
    const local = Sp.screenToCanvas({ clientX: cx, clientY: cy }, wb.getBoundingClientRect(), cw, ch);
    const v0 = SG.wsView(ws, cw, ch), p = Sp.canvasToWorkspace(local, cw, ch, v0);
    const span = UI.Space.zoomSpan(v0, f);
    // 指针下面的那一点缩放前后位置不变：算出新范围的中心，使新范围下这一点仍然是 p
    const q = Sp.canvasToWorkspace(local, cw, ch, { cx: 0, cy: 0, span });
    UI.State.setUi(ws, 'view', { cx: p.x - q.x, cy: p.y - q.y, span });
    SG.render();
  }
  // 适应：按内容选一个正好装下的坐标范围（之后拉大卡片不再变）
  // key 有值时只适应到这一个图形（超出范围的箭头用它）
  function wsFit(id, key) {
    const S = UI.S, ws = S.scene.entities[id]; if (!ws) return;
    const sv = UI.State.focusedId() === id && SG.focusEl ? SG.focusEl.querySelector('svg.wsbody') : null;
    let w, h;
    if (sv) { w = +sv.getAttribute('width'); h = +sv.getAttribute('height'); }
    else { const g = SG.geom(ws); w = g.w; h = g.h - HD; }
    const vals = key ? SG.wsVisible(ws).filter((v) => v.key === key) : SG.wsVisible(ws);
    UI.State.setUi(ws, 'view', SG.autoView(SG.wsBounds(vals), w, h));
    SG.render();
  }
  // 有工作区时的适应（V2，1.2）：画布要占台面的大部分（1024×768 下 ≥ 60%）。四周不留图形的边（FIT.wsPad），
  // 顶部留出浮动工具条的位置，底部留出浮动条（缩放、时钟）的位置；展开的抽屉占画布右边一栏，先给它让出位置。
  function fitWs(ids) {
    const S = UI.S, Sp = UI.Space, FS = L.FIT_SCREEN, BAR = L.BAR, r = SG.stageEl.getBoundingClientRect();
    const plain = ids.some((id) => !SG.isWsDef(S.scene.entities[id].type));
    const P = plain ? { l: L.FIT.padL, r: L.FIT.padR, b: L.FIT.padB } : { l: L.FIT.wsPad, r: L.FIT.wsPad, b: L.FIT.wsPad };
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    ids.forEach((id) => { const g = SG.geom(S.scene.entities[id]); x0 = Math.min(x0, g.x - P.l); y0 = Math.min(y0, g.y); x1 = Math.max(x1, g.x + g.w + P.r); y1 = Math.max(y1, g.y + g.h + P.b); });
    const reserve = ids.some((id) => SG.isWsDef(S.scene.entities[id].type) && UI.Layout.drawerOpen(id)) ? L.DRAWER.px + L.DRAWER.gap : 0;
    const top = BAR.top + BAR.h + BAR.gap, bottom = UI.Layout.bottomReserve(SG.stageEl, BAR.fabGap);
    const availW = r.width - 2 * FS.x - reserve, availH = r.height - top - bottom;
    const z = Math.max(L.ZOOM.fitMin, Math.min(L.ZOOM.wsMax, Math.min(availW / (x1 - x0), availH / (y1 - y0))));
    const left = FS.x + (availW - Sp.scaleLen(x1 - x0, z)) / 2, t = top + (availH - Sp.scaleLen(y1 - y0, z)) / 2;
    S.view = Sp.viewAt(z, { x: x0, y: y0 }, { x: left, y: t });
  }
  function fit() { fitView(); UI.S.viewAuto = true; }
  // 卡片做着做着变高了（研究本多一条、图下面多一行），底边钻到下面的按钮栏后面：视图是适应出来的、之后没手动缩放平移过，就再适应一次。
  // 只看“变高”，不看“挪位置”：孩子自己把卡片拖到下面，台面不跟着缩（不然手里正拖的东西会跳）。手动动过视图也不管。返回 true 表示视图变了
  let lastH = {};
  function keepFit() {
    // 正在拖器材的把手：卡片可能跟着长（拖过档，U.kit.big.grow），这时不重新适应（不然缩放一变，手里的把手就从鼠标下面跑开）；也不记高度，松手以后和拖以前比
    if (SG.drag && SG.drag.kind === 'grip' && SG.drag.moved) return false;
    if (UI.benchGroup()) return SG.keepGroup();   // 联动组：卡片尺寸变了就按 stage-forms.js 的规则再排一次
    const S = UI.S, E = S.scene.entities, ids = Object.keys(E).filter((id) => !SG.inWs(E[id]));
    const hs = {}; for (const id of ids) hs[id] = SG.geom(E[id]).h;
    const grew = ids.some((id) => lastH[id] !== undefined && hs[id] > lastH[id]); lastH = hs;
    if (!grew || !S.viewAuto || UI.State.focusedId()) return false;
    if (ids.some((id) => SG.isWsDef(E[id].type))) return false;
    const r = SG.stageEl.getBoundingClientRect(), limit = r.height - UI.Layout.bottomReserve(SG.stageEl, L.BAR.fabGap);
    const low = Math.max.apply(null, ids.map((id) => { const g = SG.geom(E[id]); return UI.Space.stageToLocal(S.view, { x: g.x, y: g.y + g.h }).y; }));
    if (low <= limit) return false;
    const z0 = S.view.z; fit(); return S.view.z !== z0;
  }
  function fitView() {
    UI.Chrome.apply();   // 栏收成窄条或展开会改变台面的宽度，先摆好两侧栏，再量台面
    const S = UI.S, r = SG.stageEl.getBoundingClientRect();
    let ids = Object.keys(S.scene.entities).filter((id) => !SG.inWs(S.scene.entities[id]));
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    if (!ids.length) { S.view = { x: r.width / 2 - L.EMPTY_VIEW.dx, y: r.height / 2 - L.EMPTY_VIEW.dy, z: 1 }; return; }
    if (ids.some((id) => SG.isWsDef(S.scene.entities[id].type))) { fitWs(ids); return; }
    SG.groupScroll = null;
    if (SG.fitGroup(UI.benchGroup() ? {} : null)) return;   // 联动组的操作台模式：卡片自动排版、定缩放（stage-forms.js）
    const bm = !!UI.benchMode(), padL = bm ? L.FIT.benchPad : L.FIT.padL, padR = bm ? L.FIT.benchPad : L.FIT.padR;   // 操作台模式：左边没有药丸、右边没有口，不留那么宽的边，台面放得更大
    ids.forEach((id) => {
      const e = S.scene.entities[id], g = SG.geom(e); x0 = Math.min(x0, g.x - padL); y0 = Math.min(y0, g.y); x1 = Math.max(x1, g.x + g.w + padR); y1 = Math.max(y1, g.y + g.h + L.FIT.padB);
      if (SG.isWsDef(e.type)) { const pr = UI.Layout.panelRect(id, g); y1 = Math.max(y1, pr.y + pr.h); }   // 工作区底下的面板：实测（或估计）的高度
    });
    if (bm) {
      // 操作台模式：上面只躲开提示条，下面只躲开按钮栏（实测），台面尽量大；左右居中，上下在空出来的地方居中
      const Sp = UI.Space, top = L.FIT_TOP_MIN + L.FIT_TOP_NUDGE, bottom = UI.Layout.bottomReserve(SG.stageEl, L.BAR.fabGap);
      const availW = r.width - 2 * L.FIT_SCREEN.x, availH = r.height - top - bottom;
      const z = Math.max(L.ZOOM.fitMin, Math.min(L.ZOOM.fitMax, Math.min(availW / (x1 - x0), availH / (y1 - y0))));
      S.view = Sp.viewAt(z, { x: x0, y: y0 }, { x: (r.width - Sp.scaleLen(x1 - x0, z)) / 2, y: top + Math.max(0, (availH - Sp.scaleLen(y1 - y0, z)) / 2) });
      return;
    }
    const FS = L.FIT_SCREEN, z = Math.max(L.ZOOM.fitMin, Math.min(L.ZOOM.fitMax, Math.min((r.width - 2 * FS.x) / (x1 - x0), (r.height - 2 * FS.y) / (y1 - y0))));
    const Sp = UI.Space;
    S.view = Sp.viewAt(z, { x: x0, y: y0 }, { x: (r.width - Sp.scaleLen(x1 - x0, z)) / 2, y: Math.max(L.FIT_TOP_MIN, (r.height - Sp.scaleLen(y1 - y0, z)) / 2) + L.FIT_TOP_NUDGE });
  }

  function zoomAt(f, cx, cy) {
    const S = UI.S, r = SG.stageEl.getBoundingClientRect();
    const local = cx === undefined ? { x: r.width / 2, y: r.height / 2 } : UI.Space.stageLocal({ clientX: cx, clientY: cy });
    S.view = UI.Space.zoomView(S.view, f, local, L.ZOOM); S.viewAuto = false; SG.groupScroll = null; SG.render();
  }
  // 平移夹紧：台面内容不能被推到顶部的标题栏（模式栏）下面。最高的顶层卡片的顶边不能比保留的顶部距离更靠上
  function clampPan(v) {
    const S = UI.S, BAR = L.BAR, T = BAR.top + BAR.h + BAR.gap;
    let minTop = null;
    for (const e of Object.values(S.scene.entities)) {
      if (e.parent) continue;
      const g = SG.geom(e); if (!g || !Number.isFinite(g.y)) continue;
      minTop = minTop === null ? g.y : Math.min(minTop, g.y);
    }
    if (minTop === null) return v;
    return Object.assign({}, v, { y: Math.max(v.y, T - UI.Space.scaleLen(minTop, v.z)) });
  }
  Object.assign(SG, { wsZoomAt, wsFit, fit, keepFit, zoomAt, clampPan });
})(window);
