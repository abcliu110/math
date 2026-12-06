/* 台面（D4 拆分）：台面卡片：卡片、端口、药丸、连线、渲染总入口、专注模式。由 stage.js 拆出，只搬代码、不改逻辑；跨文件的名字经 UI.StageCtx（SG）访问。加载顺序见 index.html。 */
(function (G) {
  'use strict';
  const U = G.U, UI = (G.UI = G.UI || {}), W = U.World, K = U.kit, Q = U.Q;
  const $ = (s) => document.querySelector(s);
  const L = UI.LAYOUT, HD = L.HD, PORT_Y0 = L.PORT_Y0, PORT_DY = L.PORT_DY, PILL_DY = L.PILL_DY, PILL_W = L.PILL_W, MIN_W = L.MIN_W, MIN_H = L.MIN_H;
  const SG = UI.StageCtx;
  // 哪些属性口要画成药丸：被连线驱动的；正在拖线时再加上所有可写、没被驱动的
  function pillsOf(e, D) {
    if (UI.isBench(e.id)) return [];   // 操作台模式不画药丸
    const d = SG.def(e), driven = (D[e.id] && D[e.id].driven) || {};
    return UI.pillOrder(d, Object.keys(d.props).filter((k) => d.props[k].write && (driven[k] || SG.linking)));
  }
  function portPos(e, port, D, out) {
    const g = SG.geom(e), d = SG.def(e);
    if (out) { const i = Math.max(0, UI.outOrder(e.type, d).indexOf(port)); return { x: g.x + g.w, y: g.y + PORT_Y0 + i * PORT_DY }; }
    if (W.isProp(port)) { const k = port.slice(2), ps = pillsOf(e, D), i = Math.max(0, ps.indexOf(k)); return { x: g.x - L.PILL_GAP, y: g.y + PORT_Y0 + i * PILL_DY }; }
    const i = Math.max(0, Object.keys(d.inputs).indexOf(port)); return { x: g.x, y: g.y + PORT_Y0 + i * PORT_DY };
  }
  const bez = (a, b) => { const dx = Math.max(L.LINK_CURVE_MIN, Math.abs(b.x - a.x) / 2); return 'M' + a.x + ',' + a.y + ' C' + (a.x + dx) + ',' + a.y + ' ' + (b.x - dx) + ',' + b.y + ' ' + b.x + ',' + b.y; };

  // 数很大时文字会超出卡片：估一下每段文字的宽度，放不下就压窄到放得下（textLength），不改字号也不丢位
  function fitBody(body, w) {
    return body.replace(/<text ([^>]*)>([^<]*)<\/text>/g, (m, attrs, txt) => {
      if (/textLength|transform/.test(attrs)) return m;
      const x = Number((/ x="(-?[\d.]+)"/.exec(' ' + attrs) || [])[1]), fs = Number((/font-size="([\d.]+)"/.exec(attrs) || [])[1]) || 12, an = (/text-anchor="(\w+)"/.exec(attrs) || [])[1] || 'start';
      if (!Number.isFinite(x) || txt.length < 8) return m;
      let est = 0; for (const ch of txt.replace(/&amp;|&lt;|&gt;/g, '_')) est += (ch.charCodeAt(0) > 255 ? 1 : 0.58) * fs;
      const room = an === 'middle' ? 2 * Math.min(x, w - x) - 8 : an === 'end' ? x - 4 : w - x - 4;
      if (est <= room || room < 40) return m;
      return '<text ' + attrs + ' textLength="' + Math.floor(room) + '" lengthAdjust="spacingAndGlyphs">' + txt + '</text>';
    });
  }
  // 器材上可以直接拖的把手（docs/instrument-design.md 5.1）：器材声明 grips(c) → [{ id, x, y, r?, cursor?, tip?, shape?, drag(c, p) → 要改的属性 }]，
  // 坐标是卡片画布的像素。界面只按声明画把手、转发拖动，不认器材名；一次拖动是一步（见 stage-drag.js 的 grip）。
  function gripsOf(d, c) { try { return d.grips ? d.grips(c) || [] : []; } catch (x) { return []; } }
  function gripsSvg(d, c) {
    return gripsOf(d, c).map((g) => {
      const tip = g.tip ? '<title>' + K.esc(g.tip) + '</title>' : '', cur = g.cursor || 'grab', r = g.r || L.GRIP.r;
      const hit = '<circle cx="' + g.x + '" cy="' + g.y + '" r="' + (r + L.GRIP.pad) + '" fill="transparent"/>';
      const mark = g.shape === 'bar-v' ? '<rect x="' + (g.x - 4) + '" y="' + (g.y - r - 5) + '" width="8" height="' + (2 * r + 10) + '" rx="4" fill="#fff" stroke="var(--blue)" stroke-width="2.5"/>'
        : g.shape === 'bar-h' ? '<rect x="' + (g.x - r - 5) + '" y="' + (g.y - 4) + '" width="' + (2 * r + 10) + '" height="8" rx="4" fill="#fff" stroke="var(--blue)" stroke-width="2.5"/>'
        : '<circle cx="' + g.x + '" cy="' + g.y + '" r="' + r + '" fill="' + (g.ghost ? 'transparent' : '#fff') + '" stroke="var(--blue)" stroke-width="' + (g.ghost ? 2 : 2.5) + '"' + (g.ghost ? ' stroke-dasharray="3 2"' : '') + '/>';
      return '<g class="grip" data-grip="' + SG.escA(g.id) + '" style="cursor:' + cur + '">' + tip + hit + mark + (g.text ? '<text x="' + g.x + '" y="' + (g.y + 4) + '" text-anchor="middle" font-size="11" font-weight="700" fill="var(--blue)" style="pointer-events:none">' + K.esc(g.text) + '</text>' : '') + '</g>';
    }).join('');
  }
  function cardHtml(e, D, S) {
    const d = SG.def(e), g = SG.geom(e), dd = D[e.id], cH = g.h - HD;
    const bm = UI.isBench(e.id);   // 操作台模式：只画台面，不画连线用的口（stage-core.js 的 UI.benchMode）
    const c = { ent: e, props: dd.props || e.props, d: dd, out: dd.out, state: e.state, w: g.w, h: cH, t: S.scene.clock.t, n: S.scene.clock.n, scene: S.scene, bench: bm ? SG.BENCH_OPT : undefined };
    if (UI.YoungAid && UI.YoungAid.isLow(S.problem)) c.young = true;   // 1、2 年级的题（js/ui/young-aid.js 放大点击区）：器材可以把挤在一起的把手、按钮摆开一点
    c.masked = !!(d.guess && !d.guess.answered(c.props));   // 先猜后看：还没填猜测，被 guess.ports 遮住的读数在界面上不显示（内核里值照常流动）
    // 正在拖这张卡片上的把手：告诉器材拖的是哪个把手、鼠标在哪、按下时的属性，器材可以画出“这一下会带来什么”（比如天平两边一起动）
    const gd = SG.drag && SG.drag.kind === 'grip' && SG.drag.id === e.id && SG.drag.moved && SG.drag.q ? SG.drag : null;
    c.drag = gd ? { grip: gd.grip, x: gd.q.x, y: gd.q.y, p0: gd.fz || gd.p0 } : null;   // p0：比例尺冻结在哪（拖着图太大时 gripMove 重新冻结成 gd.fz）
    c.flash = gd ? null : SG.flashOf(e);   // 联动组里别的台刚做了一步：这一台把刚变的部分闪一下（见 flashOf）
    let body = '', badge = '';
    try { body = SG.isWsDef(e.type) ? SG.wsBody(e, g.w, cH) : fitBody(d.draw(c), g.w) + gripsSvg(d, c); } catch (x) { body = K.text(g.w / 2, cH / 2, '画不出来', { fill: 'var(--bad)' }); }
    // 拖过档换档时的过渡（2026-12-06 H2，stage-core.js 的 rescaleGeom）：图以把手为中心从原来的大小缩（放）到新的大小，g.k 是这一刻放大几倍
    if (g.k && g.k !== 1 && g.gc) body = '<g data-rescale-anim="1" transform="translate(' + g.gc.x + ' ' + g.gc.y + ') scale(' + g.k.toFixed(4) + ') translate(' + -g.gc.x + ' ' + -g.gc.y + ')">' + body + '</g>';
    // 工作区的标题步数只数学生做的步骤（和下面的步骤清单是同一批）
    try { badge = SG.isWsDef(e.type) ? (SG.wsSteps(e).length ? SG.wsSteps(e).length + ' 步' : '') : d.badge ? d.badge(c) : ''; } catch (x) { badge = ''; }
    // 联动组“放大一台”时的小图（stage-forms.js 的 thumbOf）：CSS 缩小，只能看，点一下换它放大
    const th = SG.thumbOf ? SG.thumbOf(e.id) : 0;
    let h = '<div class="card' + (S.sel === e.id ? ' sel' : '') + (th ? ' thumb' : '') + '" data-id="' + e.id + '"' + (th ? ' title="点一下放大这一台"' : '') + ' style="left:' + g.x + 'px;top:' + g.y + 'px;width:' + g.w + 'px;height:' + g.h + 'px' + (th ? ';transform:scale(' + th + ');transform-origin:0 0' : '') + '">';
    // 器材自己画交互、又有要填的属性（先猜、写例子）时，标题栏放一个入口，点一下打开属性面板（不用靠双击发现）
    const fillable = d.compactPorts && !d.grips && Object.keys(d.props).some((k) => d.props[k].write && !d.props[k].hidden && !(D[e.id] && D[e.id].driven[k]));
    const chip = fillable ? '<span class="gchip' + (c.masked ? ' ask' : '') + '" data-card-insp="' + e.id + '">' + (c.masked ? '✎ 先猜' : '✎ 填写') + '</span>' : '';
    // “怎么玩”：第一次出现时自动在卡片下方展开（3 步，不盖住器材），点“收起”；标题栏的“? 怎么玩”随时再开
    const HT = UI.Howto && UI.Howto[e.type];
    if (HT && S.help[e.id] === undefined) { S.help[e.id] = !!S.helpAuto && !S.helpSeen[e.type]; S.helpSeen[e.type] = true; }
    const hchip = HT ? '<span class="gchip hq" data-help="' + e.id + '">? 怎么玩 / 原理</span>' : '';
    // “换一种”：点一下切到下一种场景 / 模式（值在渲染时算好：当前 +1，到头回到第一个）
    const swK = UI.Switch && UI.Switch[e.type], swD = swK && d.props[swK];
    const swCur = swD && swD.choices ? Math.max(0, Number((e.props || {})[swK]) || 0) : 0;
    // 连在联动组里（js/core/forms.js）：这一台是同一个等式的一种样子，换成别的用法就不是了，所以“换一种”锁住，点了说为什么
    const locked = !!(U.Forms && U.Forms.groupOf(S.scene, e.id));
    const sw = swD && swD.choices && swD.choices.length > 1 ? locked ? '<span class="gchip sw off" data-sw-lock="' + e.id + '" title="连在联动组里：不能换用法">' + K.esc(String(swD.choices[Math.min(swCur, swD.choices.length - 1)]).slice(0, 8)) + ' 🔒</span>' : '<span class="gchip sw" data-pick-k="' + swK + '" data-pick-v="' + ((swCur + 1) % swD.choices.length) + '" title="点一下换成下一种：' + K.esc(swD.label || '') + '">' + K.esc(String(swD.choices[Math.min(swCur, swD.choices.length - 1)]).slice(0, 8)) + ' ▸</span>' : '';
    // “显示口 / 藏起口”：只在能进操作台模式的题里出现，不显眼（点了画出连线用的口，再点藏起来；会话状态 S.showPorts，换题也保留）
    const pchip = UI.benchModeCan(e.id) ? '<span class="gchip pt" data-ports="1" title="高级：' + (bm ? '显示' : '藏起') + '连线用的口（操作台的题默认藏起）">' + (bm ? '显示口' : '藏起口') + '</span>' : '';
    h += '<div class="hd" data-id="' + e.id + '"><span class="nm">' + K.esc(e.name) + '</span>' + sw + hchip + chip + pchip + '<span class="bd">' + K.esc(badge || '') + '</span></div>';
    const drawing = S.wsDraw && S.wsDraw.ws === e.id;   // 正在画线：指针变成十字（2.5）
    h += '<svg class="bdy' + (SG.isWsDef(e.type) ? ' wsbody' + (drawing ? ' drawing' : '') + '" data-wsid="' + e.id : '') + '" width="' + g.w + '" height="' + cH + '" viewBox="' + (g.ox ? -g.ox : 0) + ' ' + (g.oy ? -g.oy : 0) + ' ' + g.w + ' ' + cH + '">' + body + '</svg>';
    if (HT && S.help[e.id]) {
      // 两页：怎么玩（3 步）、原理（为什么这样做，数学上讲清楚）；原理可以随当前属性变（器材在 UI.Why 里给函数）
      const mode = S.help[e.id] === 'why' ? 'why' : 'how', DM = UI.Demo && UI.Demo[e.type], WY = UI.Why && UI.Why[e.type], wl = typeof WY === 'function' ? WY(e.props || {}) : WY;
      const has = !!(DM || wl);
      const tabs = '<span class="htab' + (mode === 'how' ? ' on' : '') + '" data-help-mode="how:' + e.id + '">怎么玩</span>' + (has ? '<span class="htab' + (mode === 'why' ? ' on' : '') + '" data-help-mode="why:' + e.id + '">' + (DM ? '看图：为什么这样' : '原理：为什么这样') + '</span>' : '');
      if (mode === 'why' && DM) {
        // 看图演示：几个画面，◀ ▶ 一步一步看；图上只有短句
        const n = DM.caps.length, st = Math.max(0, Math.min(S.demo[e.id] || 0, n - 1));
        const dots = DM.caps.map((_, i) => '<i class="' + (i === st ? 'on' : '') + '"></i>').join('');
        h += '<div class="howto demo"><div class="htabs">' + tabs + '</div><svg viewBox="0 0 360 180" preserveAspectRatio="xMidYMid meet">' + DM.draw(st) + '</svg><div class="dcap">' + K.esc(DM.caps[st]) + '</div><div class="dnav"><span class="dbtn' + (st > 0 ? '' : ' off') + '" data-demo="' + e.id + ':' + (st - 1) + ':' + n + '">◀</span><span class="dots">' + dots + '</span><span class="dbtn' + (st < n - 1 ? '' : ' off') + '" data-demo="' + e.id + ':' + (st + 1) + ':' + n + '">▶</span><span class="hbtn" data-help="' + e.id + '">看懂了</span></div></div>';
      } else {
        const body2 = mode === 'why' && wl ? wl.map((x) => '<p>' + K.esc(x) + '</p>').join('') : '<ol>' + HT.map((x) => '<li>' + K.esc(x) + '</li>').join('') + '</ol>';
        h += '<div class="howto"><div class="htabs">' + tabs + '</div>' + body2 + '<span class="hbtn" data-help="' + e.id + '">' + (mode === 'how' ? '知道了，收起' : '收起') + '</span></div>';
      }
    }
    if (!bm) Object.keys(d.inputs).forEach((k, i) => {
      h += '<i class="port in" data-id="' + e.id + '" data-port="' + k + '" title="' + K.esc(d.inputs[k].label) + '" style="left:0;top:' + (PORT_Y0 + i * PORT_DY) + 'px"></i>';
      h += '<span class="pl" style="left:' + L.PORT_LABEL_X + 'px;top:' + (PORT_Y0 + i * PORT_DY) + 'px">' + K.esc(U.shortLabel(d.inputs[k].label)) + '</span>';
    });
    const recOff = !(U.Recorder && U.Recorder.on(e.props));   // 记录仪的输出口（排在最后）只在开了记录仪时画
    if (!bm) UI.outOrder(e.type, d).forEach((k, i) => {
      if (d.outputs[k].rec && recOff) return;
      h += '<i class="port out" data-id="' + e.id + '" data-port="' + k + '"' + ' title="' + K.esc(d.outputs[k].label) + '"' + ' style="left:' + g.w + 'px;top:' + (PORT_Y0 + i * PORT_DY) + 'px;background:' + U.kindColor(d.outputs[k].kind) + '"></i>';
      if (!SG.isWsDef(e.type) && !d.compactPorts) h += '<span class="pl" style="right:' + L.PORT_LABEL_X + 'px;top:' + (PORT_Y0 + i * PORT_DY) + 'px">' + K.esc(U.shortLabel(d.outputs[k].label)) + '</span>';   // 工作区的步数标在标题栏里，这里不再写（会和画布里的把手叠在一起）
    });
    if (d.handles) h += '<i class="rz" data-rz="' + e.id + '" title="拖动改大小；双击恢复默认"></i>';   // 把手由器材声明（handles）
    h += '</div>';
    // 属性药丸（在卡片左边外侧）
    pillsOf(e, D).forEach((k, i) => {
      const drv = dd.driven[k];
      h += '<div class="pill' + (drv ? ' driven' : '') + '" data-id="' + e.id + '" data-port="p.' + k + '" style="left:' + (g.x - PILL_W - L.PILL_GAP) + 'px;top:' + (g.y + PORT_Y0 + i * PILL_DY) + 'px">' + K.esc(d.props[k].label) + '</div>';
    });
    // 信号条
    const sg = (dd.sig || []).slice().sort((a, b) => SG.SIGLV.indexOf(a.lv) - SG.SIGLV.indexOf(b.lv))[0];
    if (sg && S.showSig) h += '<div class="sig ' + sg.lv + '" style="left:' + g.x + 'px;top:' + (g.y + g.h + L.SIG_GAP) + 'px">' + K.esc(sg.tx) + '</div>';
    // 选中工具条
    if (S.sel === e.id && !(bm && UI.benchGroup())) {   // 联动组的卡片挨得近，选中工具条会压住旁边那台的标题栏：不画（这一页也不需要删、改属性）
      h += '<div class="tool" style="left:' + (g.x + g.w + L.TOOL_GAP) + 'px;top:' + g.y + 'px">' +
        '<button data-act="insp" title="属性" aria-label="属性">' + ico('gear') + '</button>' +
        (SG.def(e).stateful ? '<button data-act="resetstate" title="记忆归零" aria-label="记忆归零">' + ico('undo') + '</button>' : '') +
        (SG.roleOf(e) === 'piece' ? '<button data-act="turn" title="转 90°（R）" aria-label="转 90 度">' + ico('turn') + '</button><button data-act="flip" title="左右翻（F）" aria-label="左右翻">' + ico('flip') + '</button>' : '') +
        '<button data-act="del" title="删除" aria-label="删除">' + ico('trash') + '</button></div>';
    }
    if (SG.isWsDef(e.type)) { const ff = SG.figFloat(e, g.w, cH); if (ff) h += SG.floatHtml(e.id, ff, g.x, g.y + HD); }
    return h;
  }
  const ICO = {
    gear: '<path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zm8 3.5l-1.7-.6a6.6 6.6 0 0 0-.6-1.4l.8-1.6-1.9-1.9-1.6.8c-.4-.3-.9-.5-1.4-.6L12.4 4h-2.8l-.6 1.7c-.5.1-1 .3-1.4.6l-1.6-.8-1.9 1.9.8 1.6c-.3.4-.5.9-.6 1.4L4 12v2.8l1.7.6c.1.5.3 1 .6 1.4l-.8 1.6 1.9 1.9 1.6-.8c.4.3.9.5 1.4.6l.6 1.7h2.8l.6-1.7c.5-.1 1-.3 1.4-.6l1.6.8 1.9-1.9-.8-1.6c.3-.4.5-.9.6-1.4l1.7-.6z" transform="scale(.9) translate(1.3 -1)"/>',
    copy: '<path d="M8 8h10v12H8zM6 16H5V5h10v1" fill="none" stroke="currentColor" stroke-width="2"/>',
    trash: '<path d="M6 8h12M9 8V5h6v3M8 8l1 12h6l1-12" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    undo: '<path d="M7 9H4V6M4 9a8 8 0 1 1 1 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    turn: '<path d="M19 12a7 7 0 1 1-2.05-4.95M19 4v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    flip: '<path d="M12 3v18M4 7l5 5-5 5zM20 7l-5 5 5 5z" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  };
  const ico = (n) => '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">' + ICO[n] + '</svg>';
  UI.ico = ico;

  function linksHtml(S) {
    const D = S.D, E = S.scene.entities;
    let paths = '', lbl = '';
    for (const l of S.scene.links) {
      const F = E[l.from], T = E[l.to]; if (!F || !T || SG.inWs(F) || SG.inWs(T)) continue;
      const a = portPos(F, l.fromPort, D, true), b = portPos(T, l.toPort, D, false);
      const v = D[F.id] && D[F.id].out[l.fromPort], col = U.kindColor(SG.def(F).outputs[l.fromPort] ? SG.def(F).outputs[l.fromPort].kind : 'num');
      const sel = S.selLink === l.id, pd = bez(a, b);
      paths += '<path class="hit" data-link="' + l.id + '" d="' + pd + '"/><path class="ln' + (sel ? ' sel' : '') + '" stroke="' + col + '" d="' + pd + '"/>';
      if (S.scene.clock.running) paths += '<path class="flow" d="' + pd + '"/>';
      lbl += '<div class="lb' + (sel ? ' sel' : '') + '" data-link="' + l.id + '" style="left:' + ((a.x + b.x) / 2) + 'px;top:' + ((a.y + b.y) / 2) + 'px">' + K.esc(v ? U.briefVal(v) : '—') + (sel ? ' <button class="lbwhy" data-why="' + l.from + '|' + l.fromPort + '" title="这个数是怎么来的" aria-label="这个数是怎么来的">？</button><button class="lbdel" data-unlink="' + l.id + '" title="删除这根线" aria-label="删除这根线">✕</button>' : '') + '</div>';
    }
    if (SG.linking && SG.linking.cur) { const F = E[SG.linking.from]; paths += '<path class="ln" style="stroke:var(--flow)" stroke-dasharray="6 6" d="' + bez(portPos(F, SG.linking.fromPort, D, true), SG.linking.cur) + '" fill="none"/>'; }
    return { paths, lbl };
  }

  // 局部渲染（任务 J，§10.7）：台面分成若干段（连线、每台器材的卡片、连线的数值、每个工作区的面板），每段是 div.sec（display: contents）。
  // 每段的 HTML 每次都算；和上次一样、而且 DOM 没有被直接改过的段就不动；不一样的才换掉它那一段。
  // SG.redrawTotal 是累计换掉的段数（tests/ui-render.js 用它计数）。
  const dirtySec = (el) => !!el.querySelector('.card.droptarget,.port.ok,.port.no,.pill.ok,.pill.no,[data-prev]');   // 拖动、连线时直接改过 DOM 的段，要重画
  function syncSections(root, secs) {
    const cache = SG.secCache || (SG.secCache = new Map());
    for (const ch of [...root.children]) if (!ch.classList.contains('sec')) ch.remove();   // 不是段的（比如改名的输入框）跟着旧的 innerHTML 一起去掉
    const keep = new Set();
    let prev = null, n = 0;
    for (const [key, html, sig = ""] of secs) {
      keep.add(key);
      let c = cache.get(key), el = c && c.el;
      const attached = !!el && el.parentNode === root;
      if (!(attached && c.html === html && c.sig === sig && !dirtySec(el))) {
        const nel = document.createElement('div');
        nel.className = 'sec'; nel.dataset.sec = key; nel.innerHTML = html;
        if (attached) root.replaceChild(nel, el); else root.insertBefore(nel, prev ? prev.nextSibling : root.firstChild);
        el = nel; n++;
        cache.set(key, { html, sig, el });
      }
      const want = prev ? prev.nextSibling : root.firstChild;
      if (want !== el) root.insertBefore(el, want);   // 段的顺序和画的顺序一样（后面的盖住前面的）
      prev = el;
    }
    for (const [key, c] of [...cache]) if (!keep.has(key)) { if (c.el.parentNode === root) c.el.remove(); cache.delete(key); }
    SG.redrawTotal = (SG.redrawTotal || 0) + n;
    SG.lastRedraw = n;
  }

  function render() {
    const S = UI.S; if (!S) return;
    // 两侧栏跟着台面走（2026-11）：放上几何工作区、窗口不够宽时自动收起；收起或展开改变了台面宽度就重新适应
    const railChanged = UI.Chrome.apply();
    if (UI.Replay && UI.Replay.arrangeBars) UI.Replay.arrangeBars();   // 底下几条先排好（窄时时钟条收紧或上去一行），适应台面、步骤栏才按它让开（2026-12-05）
    if (railChanged && SG.fit && !UI.State.focusedId()) SG.fit();
    if (SG.keepFit) SG.keepFit();   // 卡片变高、底边钻到按钮栏后面：再适应一次（只在视图是适应出来的时候）
    SG.checkViews();
    const D = S.D, E = S.scene.entities;
    const lk = linksHtml(S);
    const secs = [['links', '<svg id="links" width="1" height="1">' + lk.paths + '</svg>']];
    // 工作区里的器材不画卡片；工作区的选中对象只保留还存在的名字
    const names = SG.wsNames(), known = new Set(Object.values(names));
    // '#' 开头的是“实体 id + 端口”，实体删了就不再保留（否则删除工作区后选中项会残留，P11）
    // 尺子、量角器的名字（mk:…）只要标记还在就保留（stage-measure.js）
    S.wsSel = (S.wsSel || []).filter((n) => known.has(n) || (n[0] === '#' && !!E[n.slice(1).split('.')[0]]) || SG.markExists(n));
    // 台面上已经没有工作区了，工作区的消息也一起清掉（否则新建的工作区会显示旧消息，P11）
    if (S.wsMsg && !Object.values(E).some((e) => SG.isWsDef(e.type))) S.wsMsg = '';
    for (const id of Object.keys(E)) if (!SG.inWs(E[id])) secs.push(['e:' + id, cardHtml(E[id], D, S)]);
    secs.push(['labels', lk.lbl]);
    for (const id of Object.keys(E)) if (SG.isWsDef(E[id].type)) secs.push(['p:' + id, SG.wsPanelHtml(E[id], names), String(UI.Layout.drawerOpen(id))]);   // 抽屉的展开状态不在 HTML 里（placePanels 量它的尺寸），所以放进签名
    syncSections(SG.worldEl, secs);
    if (UI.Guide) UI.Guide.check(Object.values(E).some((x) => SG.isWsDef(x.type)));   // 2.13：第一次看到几何工作区，弹一次引导
    SG.worldEl.style.transform = 'translate(' + S.view.x + 'px,' + S.view.y + 'px) scale(' + S.view.z + ')';
    UI.Layout.placePanels(SG.worldEl, SG.stageEl, S.view, (id) => { const e = S.scene.entities[id]; return e ? SG.geom(e) : null; });
    renderBars();
    SG.renderStepBars();   // 联动组的共用步骤栏（stage-forms.js）
    const z = $('#zv'); if (z) z.textContent = Math.round(S.view.z * 100) + '%';
    if (SG.focusEl) {
      SG.focusEl.innerHTML = focusHtml(); SG.focusEl.style.display = UI.State.focusedId() ? '' : 'none';
      // 标题栏放不下换了行（2026-11）：量一下实际的高度，和上次算画布用的不一样就再画一次（画布高度让出标题栏）
      const hd = UI.State.focusedId() && SG.focusEl.querySelector('.wsf-hd');
      if (hd && Math.abs(hd.offsetHeight - (SG.focusHdH || L.FOCUS.hdH)) > 2) { SG.focusHdH = hd.offsetHeight; SG.focusEl.innerHTML = focusHtml(); }
    }
    if (UI.App && UI.App.persistView) UI.App.persistView();   // 视图改过就存档（不进撤销）
  }

  // 浮动工具条（V2）：每个工作区一条，贴在画布上方（屏幕像素，不随台面缩放）；专注时不画，标题栏里有同样的按钮
  function renderBars() {
    if (!SG.barsEl) return;
    const S = UI.S, Sp = UI.Space;
    let h = '';
    if (!UI.State.focusedId()) for (const id of Object.keys(S.scene.entities)) {
      const e = S.scene.entities[id];
      if (!SG.isWsDef(e.type) || SG.inWs(e)) continue;
      const g = SG.geom(e), at = Sp.stageToLocal(S.view, { x: g.x, y: g.y });
      h += SG.barHtml(e, { x: at.x, y: at.y - L.BAR.h - L.BAR.gap });
    }
    SG.barsEl.innerHTML = h;
  }
  // ---- 专注模式（§10.5.8 A4，V2）：工作区放大成覆盖台面的浮层，双击标题、按 Esc 或再点“全屏”还原 ----
  // 画布占满台面（抽屉展开时让出右边一栏）；标题栏里有工具，抽屉（图层、步骤、范围）可以收起
  // 进出专注模式：两侧栏跟着收起或还原（专注时默认收起，台面宽了要重新适应）
  //   台面的缩放和平移不变（只是台面变宽或变窄），回到台面时还是原来的样子
  function setFocus(id) { UI.State.setFocusId(id || null); UI.Chrome.apply(); render(); }
  function focusHtml() {
    const S = UI.S, id = UI.State.focusedId(), e = id && S.scene.entities[id];
    if (!e || !SG.isWsDef(e.type)) { if (id) UI.State.setFocusId(null); return ''; }
    const r = SG.stageEl.getBoundingClientRect(), F = L.FOCUS, open = UI.Chrome.focusSideOpen();
    const W = Math.max(F.minW, Math.round(r.width - F.padX - (open ? F.side : 0))), H = Math.max(F.minH, Math.round(r.height - (SG.focusHdH || F.hdH) - F.padY));
    let h = '<div class="wsf-hd" title="双击标题，或按 Esc，还原"><b>' + K.esc(e.name) + '</b><span class="wsf-tip">双击标题或按 Esc 还原</span>' + SG.barTools(e) +
      '<button data-fbar="side" data-ws="' + e.id + '" title="展开或收起右边的抽屉（图层、步骤、范围）">' + (open ? '收起抽屉' : '展开抽屉') + '</button>' +
      '<button data-fbar="focus" data-ws="' + e.id + '" title="还原到台面">还原</button></div>';
    h += '<div class="wsf-main"><svg class="bdy wsbody" data-wsid="' + e.id + '" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' + SG.wsBody(e, W, H) + '</svg>';
    { const ff = SG.figFloat(e, W, H); if (ff) h += SG.floatHtml(e.id, ff, 0, 0); }   // 专注模式也有选中图形的浮动条（2026-11）
    if (open) h += '<div class="wsf-side">' + SG.wsPanelHtml(e, SG.wsNames(), { w: W, h: H }, true) + '</div>';
    return h + '</div>';
  }
  Object.assign(SG, { pillsOf, portPos, bez, cardHtml, ICO, ico, linksHtml, render, setFocus, focusHtml });
})(window);
