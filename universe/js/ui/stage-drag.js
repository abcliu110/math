/* 台面（D4 拆分）：拖动与手势：按下、移动、松手，双击循环选中，拖线和拖卡片。由 stage.js 拆出，只搬代码、不改逻辑；跨文件的名字经 UI.StageCtx（SG）访问。加载顺序见 index.html。 */
(function (G) {
  'use strict';
  const U = G.U, UI = (G.UI = G.UI || {}), W = U.World, K = U.kit, Q = U.Q;
  const $ = (s) => document.querySelector(s);
  const L = UI.LAYOUT, HD = L.HD, PORT_Y0 = L.PORT_Y0, PORT_DY = L.PORT_DY, PILL_DY = L.PILL_DY, PILL_W = L.PILL_W, MIN_W = L.MIN_W, MIN_H = L.MIN_H;
  const SG = UI.StageCtx;
  // 开始拖柄改大小：工作区先把现在看到的坐标范围存下来，之后拉大只是把图画大
  function startResize(id, ev) {
    const S = UI.S, e = S.scene.entities[id]; if (!e) return;
    ev.preventDefault(); ev.stopPropagation();
    const g = SG.geom(e);
    if (SG.isWsDef(e.type) && !UI.State.viewOf(e)) UI.State.setUi(e, 'view', SG.wsView(e, g.w, g.h - HD));
    S.sel = id; S.selLink = null;
    SG.drag = { kind: 'rz', id, sx: ev.clientX, sy: ev.clientY, w0: g.w, h0: g.h, zoom: S.view.z, moved: false };
  }
  // ---- 拖线时的提示 ----
  const tip = () => $('#tip');
  function showTip(x, y, txt, good) { const t = tip(); if (!txt) { t.style.display = 'none'; return; } t.textContent = txt; t.className = good ? 'good' : ''; t.style.display = 'block'; t.style.left = x + L.TIP_OFFSET + 'px'; t.style.top = y + L.TIP_OFFSET + 'px'; }
  // 工作区双击循环选中（V3，§1.5）。pointer 事件拿不到点击次数，所以自己配对：同一位置（4 像素内）500 毫秒内的两下点击是一次双击。
  // 双击的第一下照常选最上面的；第二下（wsCyc 记着上一次循环到哪里了）依次换到鼠标下面的下一个图形，栈顶在前，2 秒内连续双击有效。
  const WS_DBL_PX = 4;   // 两下点击离得不超过这么多像素才算同一位置
  // 同一位置的图形（V3，1.5 第 4 条）：从页面的命中结果读出（只看这个工作区），按优先级稳定排序：
  // 点（把手）0 > 线段、边 1 > 填充区域 2；同一优先级按栈的顺序（上面的在前）。第一个就是单击选中的。
  function pickStack(wb, x, y) {
    const seen = [], out = [];
    for (const el of document.elementsFromPoint(x, y)) {
      const pk = el.closest ? el.closest('[data-pick]') : null;
      if (!pk || pk.closest('.wsbody') !== wb || seen.includes(pk.dataset.pick)) continue;
      seen.push(pk.dataset.pick);
      out.push({ name: pk.dataset.pick, el: pk, pri: +(pk.dataset.pri || 2), i: out.length });
    }
    return out.sort((a, b) => a.pri - b.pri || a.i - b.i);
  }
  function wsCycPick(ev, wb, stack) {
    const now = Date.now(), last = SG.wsPress, same = (a) => Math.abs(a.x - ev.clientX) <= WS_DBL_PX && Math.abs(a.y - ev.clientY) <= WS_DBL_PX;
    SG.wsPress = { x: ev.clientX, y: ev.clientY, t: now, second: false };
    if (!last || last.second || !same(last) || now - last.t >= 500) return null;   // 第一下（或者已经配对过的）：照常选最上面的
    SG.wsPress.second = true;
    const names = stack.map((s) => s.name);
    if (!names.length) return null;
    const c = SG.wsCyc, near = !!c && c.wsid === wb.dataset.wsid && same(c) && now - c.t < 2000;
    const idx = near ? (c.idx + 1) % names.length : 0;
    SG.wsCyc = { wsid: wb.dataset.wsid, x: ev.clientX, y: ev.clientY, t: now, idx };
    return names[idx];
  }
  // ---- 公共的拖动预览（操作台的把手、几何工作区的图形拖动都用它）----
  // 拖动中直接改实体的属性做预览；松手先全部还原，再把真正改了的属性记成一步（一次 params 意图，撤销一次回去）。
  // begin 记下这些实体按下那一刻的属性；reset 回到那一刻（再套新的预览）；end 还原并返回改动 [{ id, k, v }]。
  const Preview = {
    begin(ids) { const E = UI.S.scene.entities, p0 = {}; for (const id of ids) if (E[id] && !p0[id]) p0[id] = Object.assign({}, E[id].props); return { p0 }; },
    reset(pv) { const E = UI.S.scene.entities; for (const id of Object.keys(pv.p0)) { const e = E[id]; if (!e) continue; for (const k of Object.keys(e.props)) if (!(k in pv.p0[id])) delete e.props[k]; Object.assign(e.props, pv.p0[id]); } },
    end(pv) {
      const E = UI.S.scene.entities, ops = [];
      for (const id of Object.keys(pv.p0)) { const e = E[id]; if (!e) continue; for (const k of Object.keys(e.props)) if (e.props[k] !== pv.p0[id][k]) ops.push({ id, k, v: e.props[k] }); }
      Preview.reset(pv); return ops;
    },
    commit(ops) { if (ops.length) { UI.Intent.run('params', { ops }); return true; } UI.S.D = W.evaluate(UI.S.scene); return false; },
  };
  // ---- 器材上的把手（grips）----
  // 拖动时用的是按下那一刻的属性（p0）去问器材“拖到这里该是什么值”，所以换算不随预览漂移；预览直接改实体属性，松手先还原再提交
  function gripCtx(e, props) {
    const S = UI.S, g = SG.geom(e), dd = S.D[e.id] || {};
    return { ent: e, props, d: dd, out: dd.out || {}, state: e.state, w: g.w, h: g.h - HD, scene: S.scene, young: !!(UI.YoungAid && UI.YoungAid.isLow(S.problem)) || undefined };   // young：和画卡片时一样（stage-cards.js），把手的摆法一致
  }
  function gripDown(e, el, ev) {
    const svg = el.closest('svg'); if (!svg) return;
    const pv = Preview.begin([e.id]);
    SG.drag = { kind: 'grip', id: e.id, grip: el.dataset.grip, svg, p0: pv.p0[e.id], pv, sx: ev.clientX, sy: ev.clientY, moved: false, gest: gestOf(e.id) };
    SG.render();
  }
  // 这一次拖动的过程（2026-12-06，H5，“比一比”认先算好还是拖着试）：按下之前停了多久（离上一次改台面、开题，U.Events 的最后一条）、
  //   台上别处（别的器材的读数、式子工作台）已经写着哪些整数；拖的路上每一点（卡片画布坐标）在 gripMove 里接着记。器材的 drag 从 c0.gest 读，用不用随它
  const GEST_MAX = 600;   // 一次拖动最多记这么多个点（够认来回拖了）
  function gestOf(id) {
    const S = UI.S, log = (U.Events && U.Events.log) || [], last = log.length ? log[log.length - 1].ts : 0, nums = [];
    for (const k of Object.keys(S.D || {})) {
      if (k === id) continue;
      for (const v of Object.values((S.D[k] && S.D[k].out) || {})) if (v && v.kind === 'num' && v.data) { const n = U.Q.num(v.data); if (Number.isInteger(n)) nums.push(n); }
    }
    if (S.scene.workbench) for (const t of JSON.stringify(S.scene.workbench.steps || []).match(/\d+/g) || []) nums.push(+t);
    return { idle: last ? Math.max(0, Date.now() - last) : 0, nums: [...new Set(nums)], path: [] };
  }
  // 在卡片 e 右边放一台新器材（data-add-card）：走“添加”手势（带属性、找不重叠的空位，一步）；放好以后台面重新适应，新卡片选中
  const BESIDE_GAP = 40;   // 新卡片离原来那张的空（台面单位）
  function addBeside(e, o) {
    const g = SG.geom(e), n0 = Object.keys(UI.S.scene.entities).length;
    UI.Intent.run('add', { type: o.type, props: o.props || {}, x: Math.round(e.x + g.w + BESIDE_GAP), y: Math.round(e.y), free: true, select: true });
    if (Object.keys(UI.S.scene.entities).length <= n0) return;
    SG.fit(); SG.render();
    if (o.say) UI.App.say(o.say, 'good', 5000);
  }
  function gripMove(ev) {
    const S = UI.S, d = SG.drag, e = S.scene.entities[d.id]; if (!e) return;
    if (!d.moved && Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) < L.DRAG_SLOP) return;
    d.moved = true;
    const def = SG.def(e), c0 = gripCtx(e, d.fz || d.p0), gr = (def.grips(c0) || []).find((x) => x.id === d.grip); if (!gr || !gr.drag) return;
    const svg = [...document.querySelectorAll('.card[data-id="' + d.id + '"] svg.bdy')][0] || d.svg, r = svg.getBoundingClientRect();
    const p = UI.Space.screenToCanvas(ev, r, c0.w, c0.h), g = SG.geom(e);
    if (g.ox || g.oy) { p.x -= g.ox; p.y -= g.oy; }   // 拖着时卡片往左上长了（viewBox 从负数开始）：换回器材的画布坐标
    d.q = { x: p.x, y: p.y };   // 鼠标现在在卡片画布的哪里：器材画“正在拖”的样子时要用（见 stage-cards.js 的 c.drag）
    if (d.gest) { if (d.gest.path.length < GEST_MAX) d.gest.path.push({ x: p.x, y: p.y }); c0.gest = d.gest; }   // 拖的路上每一点（见 gestOf）
    let patch = null; try { patch = gr.drag(c0, p); } catch (x) { patch = null; }
    if (!patch) return;
    const clean = {};
    for (const k of Object.keys(patch)) { const P = def.props[k]; if (!P) continue; const cv = U.coerceProp(P, patch[k]); if (cv.ok) clean[k] = cv.v; }
    Preview.reset(d.pv); Object.assign(e.props, clean);
    S.D = W.evaluate(S.scene); if (def.dragRescale) rescale(e, def, d, clean); SG.render(); if (def.dragRescale) keepInStage(e, ev, d);   // 只对声明了 dragRescale 的器材（圆、三角形、面积推导、面积模型）
    if (gr.say) { let s = ''; try { s = gr.say(gripCtx(e, e.props)); } catch (x) { s = ''; } if (s) showTip(ev.clientX, ev.clientY, s, true); }
  }
  // 拖过档时图整体缩一档、以把手为中心（2026-12-05 G2，U.kit.big）：比例尺冻结在 d.fz（起先是按下那一刻的属性 p0）。每拖一下，看按现在的值换档以后
  //   这个把手画在哪：和按冻结的比例尺画的位置不一样（换档了），就把比例尺重新冻结成现在的值（只换这一下改了的数，切刀这类文字属性还用按下时的），
  //   把手前后的位置差记进 d.dx、d.dy（stage-core.js 的 geom 把画的东西挪这么多）：把手还在鼠标下面，换算也接着用新的比例尺。
  //   这样拖着的时候图总是按松手以后的那一档画，卡片不会长得很大（以前圆半径拖到 30 还按 17 像素一格画，卡片 1100 多像素宽），右边的算式一直在卡片里；
  //   往回拖也一样换回大一档。器材声明 dragRescale: true 才这样做（比例尺靠 U.kit.big.frozen 的那几台）。换了返回 true
  function rescale(e, def, d, clean) {
    if (e.w > 0 || e.h > 0 || !def.grips) return false;
    const z = d.fz || d.p0, fz = Object.assign({}, z);
    for (const k of Object.keys(clean)) if (typeof clean[k] === 'number') fz[k] = clean[k];
    const at = (p0) => { const c = gripCtx(e, e.props); c.drag = { grip: d.grip, x: d.q ? d.q.x : 0, y: d.q ? d.q.y : 0, p0 }; let g = null; try { g = (def.grips(c) || []).find((x) => x.id === d.grip); } catch (x) { g = null; } return g; };
    const g1 = at(z), g2 = at(fz); if (!g1 || !g2) return false;
    const ddx = g1.x - g2.x, ddy = g1.y - g2.y; if (Math.abs(ddx) < 0.5 && Math.abs(ddy) < 0.5) return false;
    d.fz = fz; d.dx = (d.dx || 0) + ddx; d.dy = (d.dy || 0) + ddy;
    if (d.q) d.q = { x: d.q.x - ddx, y: d.q.y - ddy };   // 鼠标在挪过的画布上的位置
    return true;
  }
  // 拖着卡片长出了台面（2026-12-05 G2）：台面以鼠标为中心缩小一点（鼠标下面的把手不动），卡片整张回到台面里；松手后台面重新适应（d.viewMoved）
  function keepInStage(e, ev, d) {
    const S = UI.S, Sp = UI.Space; if (!SG.stageEl || !S.view) return false;
    const r = SG.stageEl.getBoundingClientRect(), g = SG.geom(e), a = Sp.stageToLocal(S.view, { x: g.x, y: g.y }), b = Sp.stageToLocal(S.view, { x: g.x + g.w, y: g.y + g.h }), m = Sp.stageLocal(ev);
    const x0 = 2, y0 = 2, x1 = r.width - 2, y1 = r.height - UI.Layout.bottomReserve(SG.stageEl, L.BAR.fabGap);
    let f = 1;
    if (a.x < x0 && m.x > x0) f = Math.min(f, (m.x - x0) / (m.x - a.x));
    if (b.x > x1 && m.x < x1) f = Math.min(f, (x1 - m.x) / (b.x - m.x));
    if (a.y < y0 && m.y > y0) f = Math.min(f, (m.y - y0) / (m.y - a.y));
    if (b.y > y1 && m.y < y1) f = Math.min(f, (y1 - m.y) / (b.y - m.y));
    if (f >= 0.999) return false;
    // 一次拖动台面最多缩到按下时的 0.6 倍：鼠标顶到台面边上时不一下子缩得很小（那时卡片在鼠标外侧的那一点可能露出台面，松手就回来）
    if (!d.z0) d.z0 = S.view.z;
    const lim = { min: Math.max(L.ZOOM.min, 0.6 * d.z0), max: L.ZOOM.max }; if (S.view.z <= lim.min + 1e-6) return false;
    S.view = Sp.zoomView(S.view, f * 0.99, m, lim); d.viewMoved = true; SG.render();
    return true;
  }
  function gripUp(d) {
    const S = UI.S, e = S.scene.entities[d.id]; showTip(0, 0, '');
    if (!e) return SG.render();
    if (!Preview.commit(Preview.end(d.pv))) SG.render();
    if (d.viewMoved && S.viewAuto) { SG.fit(); SG.render(); }   // 拖的时候台面缩小过：松手按新的卡片重新适应
    UI.Panels.renderInsp();
  }
  function onDown(ev) {
    const S = UI.S;
    if (ev.target.closest('.ctxmenu')) return;   // 长按菜单自己处理（V8）
    if (SG.ctxId) SG.closeCtx();
    let t = ev.target;
    if (ev.pointerType === 'touch') {   // 触屏（V8，2.7）：第二个触点是双指缩放；第一个触点的点击范围放大到 24 像素，并开始计长按
      if (SG.touchDown(ev)) return;
      t = SG.touchPick(ev) || t;
      SG.lpStart(ev, t);
    }
    // 联动组的小图（放大一台时）：只能看，点一下换它放大（stage-forms.js 的 pickBig）
    const thc = t.closest('.card.thumb');
    if (thc) { ev.preventDefault(); ev.stopPropagation(); SG.pickBig(thc.dataset.id); return; }
    if (t.closest('.tool') || t.closest('.wsx') || t.closest('.wsx-float') || t.closest('.fbar') || t.closest('.wsmini')) return;   // 工作区底下的面板和浮动工具条（.fbar，也带 .wsmini）：让浏览器照常处理按钮和输入框
    // 超出范围的图形的箭头：点一下，范围调到它
    const arr = t.closest('[data-fit-key]');
    if (arr) { ev.preventDefault(); ev.stopPropagation(); SG.wsFit(arr.dataset.fitWs, arr.dataset.fitKey); return; }
    // 专注浮层：标题双击还原；浮层里的画布和台面没有关系，照常往下处理
    const fo = t.closest('#wsfocus');
    if (fo && !t.closest('.wsbody')) { if (t.closest('.wsf-hd') && !t.closest('button') && SG.dbl('focus-hd')) SG.setFocus(null); return; }
    // 工作区里画线（点两下）；把手：边、角、旋转
    const wbd = t.closest('.wsbody');
    if (wbd) SG.hotWs = wbd.dataset.wsid;
    // Shift + 拖：不用点「连线」，直接拖出一条线（起点、终点都吸附）。按下后先不动手：不拖就还是原来的 Shift 点选（松手时处理）
    if (ev.shiftKey && wbd && !S.wsDraw && !t.closest('[data-hdl]') && !t.closest('.rz') && !t.closest('[data-fit-key]')) {
      const pk0 = t.closest('[data-pick]');
      ev.preventDefault(); ev.stopPropagation();
      SG.shiftLine = { wb: wbd, x: ev.clientX, y: ev.clientY, pick: pk0 ? pk0.dataset.pick : null };
      return;
    }
    if (S.wsDraw && wbd && wbd.dataset.wsid === S.wsDraw.ws) {
      // 剪的模式：没有在画线的时候，点图形的线是选图形（方便先选好要剪的那一块）
      if (S.wsDraw.tool === 'cut' && !S.wsDraw.pend && /^(path|line)$/i.test(t.tagName) && t.closest('[data-pick]')) { SG.wsPick(t.closest('[data-pick]').dataset.pick, ev.shiftKey); return SG.render(); }
      ev.preventDefault(); ev.stopPropagation(); SG.drawClick(wbd, ev); return;
    }
    // 尺子、量角器的把手（§10.5.9 第 6 条）：拖动挪它的一个点，松手提交一步
    const mh = t.closest('[data-mhdl]');
    if (mh && wbd) { ev.preventDefault(); ev.stopPropagation(); SG.markDown(mh, ev); return; }
    const hd = t.closest('[data-hdl]');
    if (hd && wbd) { ev.preventDefault(); ev.stopPropagation(); SG.startHandle(hd, ev); return; }
    // 卡片右下角的拖柄：拖动改大小；双击恢复默认大小（一次 act，可以撤销）
    const rz = t.closest('.rz');
    if (rz) {
      if (SG.dbl('rz:' + rz.dataset.rz)) { S.sel = rz.dataset.rz; UI.Intent.run('resize', { id: rz.dataset.rz, w: null, h: null }); return; }
      startResize(rz.dataset.rz, ev); return;
    }
    // 双击线段的长度（§10.5.9 第 2 条）：标签不是图形，点它不改选中；第二下开输入框，直接输入长度
    const dm = t.closest('[data-dim]');
    if (dm && wbd) { ev.preventDefault(); ev.stopPropagation(); if (SG.dbl('dim:' + dm.dataset.dim)) SG.startDim(dm.dataset.dim); return; }
    // 双击点的标签：改名（2.6）。第一下照常（标签不是选中的对象），第二下开输入框
    const rn = t.closest('[data-ren]');
    if (rn && wbd && SG.dbl('ren:' + rn.dataset.ren)) { ev.preventDefault(); ev.stopPropagation(); SG.startRename(rn.dataset.ren); return; }
    // 工作区里选中对象（点、线、图形）：Shift 点是加选
    let pk = t.closest('[data-pick]');
    // 复制、旋转、翻转、删除在等「点一下要操作的图形」：点到图形就做；点到别处取消
    if (S.wsArm && wbd && wbd.dataset.wsid === S.wsArm.ws) {
      const a = S.wsArm; S.wsArm = null;
      if (pk && pk.closest('.wsbody') === wbd) { ev.preventDefault(); ev.stopPropagation(); SG.wsAct(a.ws, a.act, pk.dataset.pick); return; }
      SG.setMsg('', true);
    }
    // 同一位置的图形：单击选栈顶（优先级最高的）；双击的第二下换到下一个（V3，原有）；Alt 点击选第二个（V3，1.5 第 2 条）
    const stack = pk && wbd ? pickStack(wbd, ev.clientX, ev.clientY) : [];
    const cyc = pk && wbd && !ev.shiftKey && !ev.altKey ? wsCycPick(ev, wbd, stack) : null;
    // 自由点（工作区里的点、多边形的顶点）：直接拖动（把手优先，Alt 也一样：按住 Alt 拖动是“拖动时暂时不吸附”）
    const gh = cyc ? null : t.closest('[data-drag]');
    // Alt 按下时：点在自由点的把手上照常拖（按住 Alt 拖动 = 暂时不吸附）；点在别的图形（包括块）上就是 Alt 点击，选第二个
    const ghEnt = gh ? S.scene.entities[gh.dataset.drag] : null, ghPoint = !!ghEnt && SG.roleOf(ghEnt) === 'point';
    const altPick = !!pk && !!wbd && ev.altKey && !ev.shiftKey && !ghPoint && stack.length > 1;
    let pick = stack.length ? stack[0].name : (pk ? pk.dataset.pick : null);
    if (cyc) pick = cyc;
    if (altPick) pick = stack[1].name;
    if (pick && pk) pk = (stack.find((s) => s.name === pick) || { el: pk }).el;
    if (altPick) { SG.wsPick(pick, false); SG.render(); return; }
    // 尺子、量角器本身（直接按在它上面）：整把挪动。优先于压在它下面的点（点的优先级比线高，但这里要的是尺子）
    const mkT = t.closest('[data-pick]');
    if (mkT && wbd && !ev.shiftKey && String(mkT.dataset.pick).indexOf('mk:') === 0 && SG.markBody(mkT, ev)) { ev.preventDefault(); ev.stopPropagation(); SG.render(); return; }
    if (pick) SG.wsPick(pick, ev.shiftKey);
    if (gh) {
      const pe = S.scene.entities[gh.dataset.drag]; if (!pe) return;
      if (SG.roleOf(pe) === 'piece') {
        // 编了组的块：拖动一起动（§10.5.9 第 3 条）；没编组就是原来的块拖动
        const gw = gh.closest('.wsbody'), pfi = gw && pk ? SG.figByName(gw.dataset.wsid, pk.dataset.pick) : null;
        if (pfi && pfi.ent.group && SG.groupDrag(ev, gw, gw.dataset.wsid, pfi)) { ev.preventDefault(); ev.stopPropagation(); SG.render(); return; }
        SG.pieceDown(pe, gh, pk, ev); return;
      }
      const gwb = gh.closest('.wsbody'); if (!gwb) return;
      ev.preventDefault(); ev.stopPropagation();
      // 拖动的是自由点（pt）：松手时可以吸附到构造点（V4，1.3 第 5、6 条）
      SG.startShape(ev, gwb, gwb.dataset.wsid, 'tr', [SG.tgt(pe.id, gh.dataset.kx || 'x', gh.dataset.ky || 'y')], { align: SG.buildAlign(UI.S.scene.entities[gwb.dataset.wsid], [SG.gptPt(pe.id)], [], [pe.id], null), pt: SG.roleOf(pe) === 'point' ? pe.id : null });
      if (pk) SG.render();   // 选中状态变了，重画（拖动数据已经记下来了）
      return;
    }
    if (pk) {
      // 整个图形可以直接拖：自由点围成的图形整体平移（每个顶点各改一次 x、y，记成一步）；摆放出来的图形改 dx、dy
      const pwb = pk.closest('.wsbody'), fi = pwb && !ev.shiftKey ? SG.figByName(pwb.dataset.wsid, pk.dataset.pick) : null;
      if (fi && (fi.kind === 'pts' || fi.kind === 'place')) { ev.preventDefault(); ev.stopPropagation(); if (!SG.groupDrag(ev, pwb, pwb.dataset.wsid, fi)) SG.startShape(ev, pwb, pwb.dataset.wsid, 'tr', SG.moveTargets(fi), { align: SG.alignOfFig(pwb.dataset.wsid, fi) }); }
      SG.render(); return;
    }
    // 工作区的画布：点空白处取消选中，不移动工作区，也不平移台面
    // 工作区空白处拖动：平移这个工作区的坐标范围（不平移台面）；没有拖动就只是取消选中
    const wb = t.closest('.wsbody');
    if (wb) {
      const wid = wb.dataset.wsid, ws = S.scene.entities[wid], cw = +wb.getAttribute('width'), ch = +wb.getAttribute('height');
      if ((S.wsSel || []).length) { S.wsSel = []; SG.render(); }
      if (ws) { const v0 = SG.wsView(ws, cw, ch); SG.drag = { kind: 'wspan', id: wid, sc: UI.Space.canvasOf(wb.getBoundingClientRect(), v0.span), sx: ev.clientX, sy: ev.clientY, moved: false, v0 }; }
      return;
    }
    const outp = t.closest('.port.out');
    if (outp) {
      ev.preventDefault();
      SG.linking = { from: outp.dataset.id, fromPort: outp.dataset.port, cur: UI.Space.screenToStage(ev) };
      SG.stageEl.setPointerCapture && 0; SG.render(); return;
    }
    const ub = t.closest('[data-unlink]');
    if (ub) { S.selLink = null; UI.Intent.run('unlink', { id: ub.dataset.unlink }); return; }
    if (t.closest('[data-why]')) return;
    const lb = t.closest('[data-link]');
    if (lb) { S.selLink = lb.dataset.link; S.sel = null; UI.Panels.renderInsp(); SG.render(); return; }
    const card = t.closest('.card');
    if (card) {
      const id = card.dataset.id; if (t.closest('.port')) return;
      const e = S.scene.entities[id];
      // 器材自己画的可点区域（先猜后看、找错台等）：svg 元素带 data-pick-k（属性名）和 data-pick-v（点一下设成这个整数），点一下就是一次“设属性”的意图
      const dm = t.closest('[data-demo]'); if (dm) { const [i, v, n] = dm.dataset.demo.split(':'); S.demo[i] = Math.max(0, Math.min(+v, +n - 1)); SG.render(); return; }
      const hm = t.closest('[data-help-mode]'); if (hm) { const [m, i] = hm.dataset.helpMode.split(':'); S.help[i] = m; SG.render(); return; }
      const hp = t.closest('[data-help]'); if (hp) { S.help[hp.dataset.help] = !S.help[hp.dataset.help]; SG.render(); return; }   // “怎么玩”：开 / 关
      if (t.closest('[data-sw-lock]')) { UI.App.say(e.name + '连在联动组里，是同一个等式的一种样子：不能换成别的用法', 'warn', 3200); return; }   // 联动组里“换一种”锁住（stage-cards.js）
      if (t.closest('[data-ports]')) { S.showPorts = !S.showPorts; SG.fit(); SG.render(); return; }   // 操作台模式的“显示口 / 藏起口”：口出来或藏起，卡片和留边都变了，重新适应
      if (t.closest('[data-card-insp]')) { S.sel = id; S.selLink = null; S.inspOpen = true; UI.Panels.renderInsp(); SG.render(); return; }   // 标题栏的“先猜 / 填写”：直接打开属性面板
      // 器材上的把手：按下开始拖（改的是器材声明里这个把手对应的属性；拖动中只是预览，松手记成一步）
      const gp = t.closest('[data-grip]');
      if (gp && card.contains(gp) && !SG.isWsDef(e.type)) { ev.preventDefault(); ev.stopPropagation(); S.sel = id; S.selLink = null; SG.gripDown(e, gp, ev); return; }
      // 器材画的按钮一次改几个属性：data-pick-set 是 encodeURIComponent(JSON) 的 { 属性: 值 }；整串是一步
      const ps = t.closest('[data-pick-set]');
      if (ps && card.contains(ps)) {
        let o = null; try { o = JSON.parse(decodeURIComponent(ps.dataset.pickSet)); } catch (x) { o = null; }
        S.sel = id; S.selLink = null;
        if (o && Object.keys(o).length) UI.Intent.run('params', { ops: Object.keys(o).map((k) => ({ id, k, v: o[k] })) });
        UI.Panels.renderInsp(); return;
      }
      // 器材画的“在台上放一台……”按钮（2026-12-06，H5）：data-add-card 是 encodeURIComponent(JSON) 的 { type, props, say }，放在这张卡片右边的空位（一步，撤销一次拿掉）
      const ac = t.closest('[data-add-card]');
      if (ac && card.contains(ac)) { let o = null; try { o = JSON.parse(decodeURIComponent(ac.dataset.addCard)); } catch (x) { o = null; } if (o && U.types[o.type]) addBeside(e, o); return; }
      const pk = t.closest('[data-pick-k]');
      if (pk && card.contains(pk)) { S.sel = id; S.selLink = null; UI.Intent.run('set', { id, k: pk.dataset.pickK, v: Number(pk.dataset.pickV) }); UI.Panels.renderInsp(); return; }
      if (SG.isWsDef(e.type)) {
        // 工作区：双击标题是专注模式（不开属性面板）
        if (t.closest('.hd') && SG.dbl('hd:' + id)) { SG.setFocus(id); return; }
      } else {
        const now = Date.now();
        if (SG.lastClick.id === id && now - SG.lastClick.t < 400) { S.inspOpen = true; SG.lastClick = { id: null, t: 0 }; } else SG.lastClick = { id, t: now };
      }
      S.sel = id; S.selLink = null;
      const w = UI.Space.screenToStage(ev);
      SG.drag = { kind: 'move', id, dx: w.x - e.x, dy: w.y - e.y, moved: false, sx: ev.clientX, sy: ev.clientY };
      UI.Panels.renderInsp(); SG.render(); return;
    }
    if (t.closest('.pill')) return;
    S.sel = null; S.selLink = null; UI.Panels.renderInsp();
    SG.drag = { kind: 'pan', sx: ev.clientX, sy: ev.clientY, vx: S.view.x, vy: S.view.y };
    SG.stageEl.classList.add('panning'); SG.render();
  }
  function onMove(ev) {
    const S = UI.S;
    if (ev.pointerType === 'touch' && SG.touchMove(ev)) return;   // 双指缩放中（V8）
    if (SG.linking) {
      SG.linking.cur = UI.Space.screenToStage(ev);
      document.querySelectorAll('.port.ok,.port.no,.pill.ok,.pill.no').forEach((n) => n.classList.remove('ok', 'no'));
      const h = SG.hoverTarget(ev);
      if (h && h.id !== SG.linking.from || (h && h.port)) {
        const r = W.dryLink(S.scene, { from: SG.linking.from, fromPort: SG.linking.fromPort, to: h.id, toPort: h.port || undefined });
        if (h.el.classList.contains('port') || h.el.classList.contains('pill')) h.el.classList.add(r.ok ? 'ok' : 'no');
        showTip(ev.clientX, ev.clientY, r.ok ? '松手连上' : r.why, r.ok);
      } else showTip(0, 0, '');
      // 只重画拖线那一条，避免整块重绘打断悬停状态
      const lp = SG.worldEl.querySelector('#links path[stroke-dasharray]');
      const F = S.scene.entities[SG.linking.from], a = SG.portPos(F, SG.linking.fromPort, S.D, true);
      if (lp) lp.setAttribute('d', SG.bez(a, SG.linking.cur)); else { const sv = SG.worldEl.querySelector('#links'); sv.insertAdjacentHTML('beforeend', '<path data-prev="1" class="ln" style="stroke:var(--flow)" stroke-dasharray="6 6" fill="none" d="' + SG.bez(a, SG.linking.cur) + '"/>'); }
      return;
    }
    const hw = ev.target.closest && ev.target.closest('.wsbody'); if (hw) SG.hotWs = hw.dataset.wsid;   // 快捷键作用在鼠标最后停过的工作区
    // Shift 按下后拖过一小段：变成画线（起点是按下的位置）
    if (SG.shiftLine) {
      const sl = SG.shiftLine;
      if (Math.hypot(ev.clientX - sl.x, ev.clientY - sl.y) >= SG.DRAG_LINE_PX) {
        SG.shiftLine = null;
        if (SG.lineDragStart(sl.wb, { clientX: sl.x, clientY: sl.y }, 'seg')) SG.drawHover(ev);
      }
      return;
    }
    if (S.wsDraw && S.wsDraw.pend) SG.drawHover(ev);
    if (!SG.drag) return;
    const hk = KINDS()[SG.drag.kind]; if (hk) { hk.move(ev); return; }
    if (SG.drag.kind === 'rz') {
      const dx = ev.clientX - SG.drag.sx, dy = ev.clientY - SG.drag.sy;
      if (!SG.drag.moved && Math.hypot(dx, dy) < 3) return;
      if (!SG.drag.moved) { SG.drag.moved = true; SG.drag.before = UI.App.snapshot(); }
      const w = Math.max(MIN_W, Math.round(SG.drag.w0 + UI.Space.stageDelta(dx, SG.drag.zoom))), h = Math.max(MIN_H, Math.round(SG.drag.h0 + UI.Space.stageDelta(dy, SG.drag.zoom)));
      SG.drag.w1 = w; SG.drag.h1 = h;
      UI.Intent.preview('resize', { id: SG.drag.id, w, h }); SG.render();
      showTip(ev.clientX, ev.clientY, w + ' × ' + h, true);
      return;
    }
    if (SG.drag.kind === 'wspan') {
      const dx = ev.clientX - SG.drag.sx, dy = ev.clientY - SG.drag.sy;
      if (!SG.drag.moved && Math.hypot(dx, dy) < 4) return;
      SG.drag.moved = true;
      UI.State.setUi(S.scene.entities[SG.drag.id], 'view', { cx: SG.drag.v0.cx - UI.Space.pxToUnits(dx, SG.drag.sc.unit), cy: SG.drag.v0.cy + UI.Space.pxToUnits(dy, SG.drag.sc.unit), span: SG.drag.v0.span });
      SG.render(); return;
    }
    if (SG.drag.kind === 'pan') { S.viewAuto = false; S.view = SG.clampPan(Object.assign({}, S.view, { x: SG.drag.vx + ev.clientX - SG.drag.sx, y: SG.drag.vy + ev.clientY - SG.drag.sy })); SG.render(); return; }
    if (SG.drag.kind === 'move') {
      if (!SG.drag.moved && Math.hypot(ev.clientX - SG.drag.sx, ev.clientY - SG.drag.sy) < L.DRAG_SLOP) return;
      const w = UI.Space.screenToStage(ev);
      if (!SG.drag.moved) { SG.drag.moved = true; SG.drag.before = UI.App.snapshot(); }
      SG.drag.x1 = w.x - SG.drag.dx; SG.drag.y1 = w.y - SG.drag.dy;
      // 卡片靠近工作区里的顶点、线段中点时吸过去（V4 剩余，1.3），松手按吸到的位置放
      const sn = SG.cardSnap(ev, SG.drag.id, SG.drag.x1, SG.drag.y1);
      if (sn) { SG.drag.x1 = sn.x; SG.drag.y1 = sn.y; showTip(ev.clientX, ev.clientY, '吸附到 ' + sn.label, true); } else showTip(0, 0, '');
      UI.Intent.preview('move', { id: SG.drag.id, x: SG.drag.x1, y: SG.drag.y1 }); SG.render();
      // 拖到容器上时，给容器加虚线框提示“松手放进去”
      const hov = SG.cardUnder(ev, SG.drag.id, SG.isContainer);
      document.querySelectorAll('.card.droptarget').forEach((c) => c.classList.remove('droptarget'));
      if (hov) { const c = SG.worldEl.querySelector('.card[data-id="' + hov.id + '"]'); if (c) c.classList.add('droptarget'); }
    }
  }

  function onUp(ev) {
    const S = UI.S;
    if (ev.pointerType === 'touch' && SG.touchEnd(ev)) return;   // 双指缩放中抬起的手指（V8）
    if (SG.shiftLine) {   // Shift 按下后没拖：就是 Shift 点选（加选 / 去掉）
      const sl = SG.shiftLine; SG.shiftLine = null;
      if (sl.pick) SG.wsPick(sl.pick, true);
      SG.render(); return;
    }
    if (S.wsDraw && S.wsDraw.pend && SG.lineDragEnd(ev)) return;
    if (SG.linking) {
      const h = SG.hoverTarget(ev), L = SG.linking; SG.linking = null; showTip(0, 0, '');
      if (h && (h.id !== L.from || h.port)) UI.Intent.run('link', { from: L.from, fromPort: L.fromPort, to: h.id, toPort: h.port || undefined }); else SG.render();
      SG.render(); return;
    }
    if (SG.drag) {
      const d = SG.drag; SG.drag = null; SG.stageEl.classList.remove('panning');
      if (d.moved) SG.dblKey = null;   // 拖动过的不算点击：下一次按不能被当成双击
      document.querySelectorAll('.card.droptarget').forEach((c) => c.classList.remove('droptarget'));
      const hk = KINDS()[d.kind]; if (hk) { hk.up(d, ev); return; }
      if (d.kind === 'rz') {
        showTip(0, 0, '');
        if (d.moved) UI.Intent.run('resize', { id: d.id, w: d.w1, h: d.h1, before: d.before });
        UI.Panels.renderInsp(); SG.render(); if (d.moved) UI.App.afterMove(); return;
      }
      // 移动（和松手放进容器）是一个事务：一次拖动只一个撤销项
      if (d.kind === 'move' && d.moved) {
        UI.Intent.run('move', { id: d.id, x: d.x1, y: d.y1, ev, before: d.before });
        UI.App.afterMove();
      }
    }
  }
  // 直接操作的拖动种类：按下时各自建 SG.drag（kind），移动和松手按这张表分派。操作台的把手（grip）和几何工作区的图形、块、尺子是同一条路
  const KINDS = () => ({
    grip: { move: gripMove, up: gripUp },
    shape: { move: SG.shapeMove, up: SG.shapeUp },
    piece: { move: SG.pieceMove, up: SG.pieceUp },
    mark: { move: SG.markMove, up: (d) => { SG.markUp(d); SG.render(); } },
    markbody: { move: SG.markMove, up: (d) => { SG.markUp(d); SG.render(); } },
  });
  Object.assign(SG, { Preview, gripDown, startResize, tip, showTip, WS_DBL_PX, wsCycPick, onDown, onMove, onUp });
})(window);
