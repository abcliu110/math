/* 应用：状态、唯一改动入口 act（包一层：撤销、判分、事件）、世界时钟循环、各种按钮。 */
(function (G) {
  'use strict';
  const U = G.U, UI = (G.UI = G.UI || {}), W = U.World, J = U.Judge, Ev = U.Events, L = UI.LAYOUT;
  const $ = (s) => document.querySelector(s);
  const FREE_KEY = 'universe-free-v1', NOTE_KEY = 'universe-notes-v1', SESS_KEY = 'universe-session-v1';
  const lsGet = (k) => { try { return G.localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { G.localStorage.setItem(k, v); } catch (e) { /* 存不下就算了 */ } };

  const S = (UI.S = {
    scene: W.blank(), D: null, sel: null, selLink: null, view: { x: 0, y: 0, z: 1 }, mode: 'free', problem: null, run: null,
    undo: [], redo: [], tab: 'lab', inspOpen: false, help: {}, demo: {}, helpSeen: {}, helpAuto: true, glow: [], showSig: true, showPorts: false, q1: '', freeScene: null, example: null,
    // 几何工作区（§10.5）：选中的对象（稳定名字）、移动工具的参数、面板消息
    // 工作区的坐标范围、图层开关、专注都是视图状态，放在工作区实体的 ui 字段里（见 js/ui/state.js）
    wsSel: [], wsArgs: { dx: '0', dy: '0' }, wsMsg: '',
    // 工作区里两下画线的状态（§10.5.8 B11）：{ ws, tool:'seg'|'cut', pend, cur }
    wsDraw: null,
  });

  // ---------- 提示条 ----------
  let bannerTimer = 0;
  function say(text, kind, ms) {
    const b = $('#banner'); if (!text) { b.style.display = 'none'; return; }
    b.textContent = text; b.className = kind || ''; b.style.display = 'block'; b.style.opacity = 1;
    clearTimeout(bannerTimer); if (ms !== 0) bannerTimer = setTimeout(() => { b.style.opacity = 0; setTimeout(() => { if (b.style.opacity === '0') b.style.display = 'none'; }, 300); }, ms || 3000);
  }

  // ---------- 刷新 ----------
  function refresh(full) {
    // 增量求值（任务 J）：只重算改过的器材和它们的下游，其余沿用上次的结果
    S.D = W.evaluateCached(S.scene, S.evalCache || (S.evalCache = {}));
    judgeNow();
    UI.Stage.render(); UI.Panels.renderClock();
    if (full !== false) { UI.Panels.renderTop(); UI.Panels.renderLeft(); UI.Panels.renderInsp(); UI.Panels.shelfMaybe(); }
  }

  function glowOf() {
    if (!S.problem || S.mode !== 'practice') return [];
    const m = S.problem.milestones.find((x) => !S.run.ms[x.id].done);
    return (m && m.glow) || [];
  }

  function judgeNow() {
    if (!S.problem || !S.run || S.replay) return;   // 回放中只看不改：不判分、不弹“做完了”（js/ui/replay.js）
    const p = S.problem, run = S.run;
    const res = J.check(p, run, S.scene, S.D);
    if (S.mode === 'practice') {
      res.newly.forEach((m) => { Ev.push('milestone', { id: m.id, score: m.score, op: run.ops }); say('✓ ' + m.say + '　+' + m.score + ' 分', 'good', 2600); });
      // 自动先猜：答案来自的那个里程碑做到了，揭晓：记一条 guess 事件（猜错不扣分，只记差多少）
      const apr = U.Predict.of(p);
      if (apr && apr.auto && run.pred !== undefined && !run.guessLogged && res.newly.some((m) => m.id === apr.ms)) { run.guessLogged = true; Ev.push('guess', Object.assign({ ent: 'predict' }, U.Predict.gap(apr, run.pred))); }
      res.traps.forEach((t) => { Ev.push('trap', { id: t.id }); say('⚠ ' + t.wrong, 'warn', 6000); });
      const g = glowOf();
      if (g.join() !== S.glow.join()) { S.glow = g; UI.Panels.renderShelf(); }
      if (res.newly.length) UI.Panels.renderLeft();
      if (run.finished && !run.reported) { run.reported = true; finish(); }
    } else if (res.newly.length || res.traps.length) { /* 考试：只记，不提示 */ res.traps.forEach((t) => Ev.push('trap', { id: t.id })); }
  }

  // ---------- 断点续做（U.Session）----------
  // 未做完的题存进 localStorage；刷新或关页后，开页时问「接着做 / 重新开始」
  const unfinished = () => !!(S.session && S.run && !S.run.reported && !S.run.submitted);
  function saveSession() {
    if (!unfinished()) return;
    S.session.pred = { done: !!S.run.pred_done, v: S.run.pred };
    if (S.run.playMine) S.session.playMine = S.run.playMine;   // 操场“找规律”拼的积木（js/ui/play.js）：接着做时还在
    lsSet(SESS_KEY, U.JSON.stringify(S.session));
  }
  function clearSession() { S.session = null; lsSet(SESS_KEY, ''); }
  function loadSession() {
    try { const o = U.JSON.parse(lsGet(SESS_KEY) || 'null'); return o && o.pid && o.startScene && U.problemById(o.pid) ? o : null; } catch (e) { return null; }
  }
  // 改动了整张台面（撤销、重做、载入文件）：之后的重放从这个台面开始
  function rebaseSession() { if (S.session) { S.session.startScene = U.JSON.parse(full()); S.session.acts = []; } }
  function recordSession(a, n) { if (S.session) for (let i = 0; i < (n || 1); i++) U.Session.record(S.session, a); }
  function offerResume() {
    const sv = loadSession(); if (!sv) return;
    const p = U.problemById(sv.pid);
    UI.Panels.dialog('<h3>接着做？</h3><p>上次「' + U.kit.esc(p.title) + '」（' + (sv.mode === 'exam' ? '考试' : '练习') + '）还没做完。</p>' +
      '<div class="btnrow"><button class="btn pri" id="dlg-resume">接着做</button><button class="btn" id="dlg-fresh">重新开始</button></div>');
  }
  function resumeSession() {
    const sv = loadSession(); if (!sv) return;
    dropReplay();
    const p = U.problemById(sv.pid), run = J.start(p, sv.mode);
    if (!U.Predict.of(p)) run.pred_done = true;
    if (sv.pred && sv.pred.done) { run.pred_done = true; if (sv.pred.v !== undefined) run.pred = sv.pred.v; }
    if (sv.playMine) run.playMine = sv.playMine;
    let sc;
    try { sc = U.Session.replay(sv, (cur) => { J.check(p, run, cur, W.evaluate(cur)); }); } catch (e) { clearSession(); say('上次的台面读不出来，已重新开始', 'warn', 3000); return; }
    if (S.mode === 'free') S.freeScene = full();
    const r = U.Session.resume(sv);
    S.problem = p; S.mode = sv.mode; S.run = run; S.session = sv; S.scene = sc;
    S.undo = []; S.redo = []; S.flash = null; S.sel = null; S.selLink = null; S.inspOpen = false; S.tab = 'steps'; S.glow = [];
    Ev.ctx = { pid: p.id, mode: S.mode }; Ev.push('resume', r.event.data);
    S.D = W.evaluate(S.scene); UI.Stage.fit(); S.glow = glowOf();
    refresh(); UI.Panels.renderShelf();
    say('接着做「' + p.title + '」', 'good', 3000);
  }

  let reportDue = null;   // 做完了、报告还没弹出来（测试用 UI.App.reportPending() 等它弹完再点）
  // 题目要从台面上记下做出来的数（春游三站：下一站开头读上一站做出来的数，problems/zz-gallery3.js 的 U.TripProject）：做完、换题离开时各记一次
  function keepStage() { const p = S.problem; if (p && typeof p.keep === 'function' && S.mode === 'practice' && S.D && !S.replay) { try { p.keep(S.scene, S.D); } catch (x) { /* 记不下不影响做题 */ } } }
  function finish() {
    keepStage();
    const rep = J.report(S.problem, S.run, S.scene, S.D);
    Ev.push('finish', rep); S.scene.clock.running = false; clearSession();
    // 题目在 700 毫秒后才弹报告：先把题目记下来，免得这段时间里换了题（S.problem 变成 null）就读空
    // 这 700 毫秒里换了题（S.run 换了），就不弹了：免得上一题的报告盖住刚打开的题，报告上“再做一次”“下一题”也会对着新题
    const done = S.problem, run = S.run;
    clearTimeout(reportDue);
    reportDue = setTimeout(() => { reportDue = null; if (S.run === run) UI.Panels.dialog(UI.Panels.reportHtml(rep, done, 'practice')); UI.Panels.renderLeft(); }, 700);
  }

  // ---------- 改动入口 ----------
  // 撤销快照不带视图（实体的 ui）：撤销、重做、失败回滚都不把视图回退（U4，见 js/ui/state.js）
  const snap = () => U.JSON.stringify(UI.State.stripView(S.scene));
  // 完整的台面（带视图）：自由台面存档、断点续做的起点用它，切换模式回来、刷新后视图还在
  const full = () => U.JSON.stringify(S.scene);
  // 载入撤销快照：台面换成快照的，视图保留现在的（同一个实体 id）
  function loadKeepView(str) {
    const sc = W.load(str), cur = (S.scene && S.scene.entities) || {};
    for (const id of Object.keys(sc.entities)) { const e = cur[id]; if (e && e.ui) sc.entities[id].ui = e.ui; }
    return sc;
  }
  // 视图改了（缩放、平移、图层、专注）：不进撤销，但要存档；界面每次渲染时调用
  function persistView() { if (UI.State.flush()) saveFree(); }
  function pushUndo(s) { S.undo.push(s || snap()); if (S.undo.length > 120) S.undo.shift(); S.redo = []; }

  // ---------- 事务（U2）----------
  // tx(label, fn, o)：fn(A) 里用 A(动作) 依次执行；任何一步不成立，整个回滚到开头（或 o.from，拖动用），并就地提示原因。
  // 成功：一个撤销项、一条事件（带 label）、一次存档、一次渲染。
  // o.from：拖动时先把台面退回拖动开始前的样子（拖动中的预览不进撤销），再整体提交。
  // o.after(r)：成功后、渲染之前调用（用来设置选中项）。返回：成功时最后一个动作的结果；失败时 { ok:false, why }。
  // 联动组（js/core/forms.js）：手势做完以后内核 settle 一次；认出了一步，就记下这一步前后组的状态（S.flash），其他台渲染时把刚变的部分闪一下（js/ui/stage-forms.js）。
  // 只改了“视图类”的属性（器材声明里 view: true 的，比如式子台点一项选中）：照常改、照常存档，但不进撤销、不算一步——撤销一次就退回上一步。
  const viewOnly = (rec) => rec.some((a) => a.t === 'set') && rec.every((a) => a.t === 'settle' || (a.t === 'set' && isViewProp(a.id, a.k)));
  const isViewProp = (id, k) => { const e = S.scene.entities[id], d = e && U.types[e.type]; return !!(d && d.props[k] && d.props[k].view === true); };
  const groupStates = () => { const m = {}; for (const g of S.scene.groups || []) m[g.id] = Object.assign({}, g.state); return m; };
  function tx(label, fn, o) {
    o = o || {};
    if (S.replay) { say('正在回放：只能看，不能改。点「✕ 退出回放」回到现在的台面', 'warn', 2600); return { ok: false, why: '正在回放' }; }   // 回放只看不改（js/ui/replay.js）
    const before = o.from !== undefined ? o.from : snap(), rec = [];
    let last = { ok: true }, settled = null;
    const A = (a) => { const r = W.act(S.scene, a); if (!r.ok) throw { why: r.why }; rec.push(a); last = r; return r; };
    if (o.from !== undefined) S.scene = loadKeepView(before);
    const g0 = S.scene.groups ? groupStates() : null;
    try { fn(A); if (rec.length && S.scene.groups) settled = A({ t: 'settle' }); } catch (x) {
      S.scene = loadKeepView(before);
      const why = (x && x.why) || '这一步做不了';
      if (S.sel && !S.scene.entities[S.sel]) S.sel = null;
      say(why, 'bad', 3800); if (S.run) S.run.errors++;
      refresh();
      return { ok: false, why };
    }
    if (!rec.length) { refresh(); return last; }
    if (viewOnly(rec)) { saveFree(); refresh(); return last; }
    const st = settled && settled.steps && settled.steps[settled.steps.length - 1], sg = st && (S.scene.groups || []).find((g) => g.id === st.group);
    if (sg && g0 && g0[st.group]) S.flash = { gid: st.group, by: st.by, step: st.step, s0: g0[st.group], s1: Object.assign({}, sg.state), t0: Date.now() };
    pushUndo(before);
    for (const a of rec) recordSession(a);
    Ev.push('edit', { label: label || '', n: rec.length });
    if (S.run) { S.run.ops += rec.length; S.run.armed = true; }
    if (o.after) o.after(last);
    saveFree(); refresh();
    return last;
  }
  // 式子工作台的步骤写在台面上（一个动作，撤销一次回到上一步；U.ExprBench.saveAction）
  function wbSave(id, eq, st) { act(U.ExprBench.saveAction(id, eq, st)); }
  // 竖式工作台（任务 H 第 4 步）的步骤也写在台面上（scene.workbench）：一次点击一个动作
  function arSave(id, props, st) { act(U.ArithBench.saveAction(id, props, st)); }
  // 单个动作：老接口，失败时返回 { ok:false, why }（调用方照旧看 r.ok）
  function act(a, o) {
    o = o || {};
    return tx(a.t, (A) => A(a), {
      after: (r) => {
        if (o.select && r.id) { S.sel = r.id; S.selLink = null; }
        if (a.t === 'del' && S.sel === a.id) S.sel = null;
        if (a.t === 'link' && r.replaced) say('这个口只能接一根线，旧的线换掉了', 'warn', 2200);
      },
    });
  }
  // 一串动作记成一步（撤销一次全部撤掉）；有一条不成立，整串都不做（块的拖出、旋转、翻转用）
  function actMany(list, label) {
    return tx(label || (list[0] && list[0].t) || '', (A) => { for (const a of list) A(a); });
  }
  // 一串动作，其中有的要用前一个动作新建的器材的 id（画线：先建两个点，再建线段）。fn(A) 同 tx。
  function build(fn, label) { return tx(label || '', fn); }
  // 拖动预览：只改台面，不进撤销、不记事件、不存档（松手时用 tx 提交）
  function preview(a) { return W.act(S.scene, a); }
  // 拖动开始时的台面（字符串），松手时交给 tx 的 o.from
  function snapshot() { return snap(); }
  // 1.10：删容器时若里面有东西，先问：连里面的一起删，还是倒到台面上（UI.Intent.run('delete') 在里面有东西时调用）
  let pendingDel = null;
  function askDelete(id, n) {
    pendingDel = id;
    UI.Panels.dialog('<h3>删除「' + U.kit.esc(S.scene.entities[id].name) + '」</h3><p>里面有 ' + n + ' 个东西。</p>' +
      '<div class="btnrow"><button class="btn" id="dlg-delout">只删容器，东西倒到台面上</button><button class="btn pri" id="dlg-delall">连里面的一起删</button><button class="btn" id="dlg-close">算了</button></div>');
  }
  // V5：确认框（删除有依赖的器材、清空台面）。confirm 是确认后要做的事（一个函数，里面调用 UI.Intent.run）；取消或关闭就丢掉
  let pendingConfirm = null;
  function askConfirm(html, label, confirm) {
    pendingConfirm = confirm;
    UI.Panels.dialog(html + '<div class="btnrow"><button class="btn pri" id="dlg-confirm">' + U.kit.esc(label) + '</button><button class="btn" id="dlg-close">取消</button></div>');
  }
  // 台面上一个器材的名字（和卡片标题一致：器材的名字；没有就用稳定名字或种类名）
  function nameOf(id) {
    const e = S.scene.entities[id]; if (!e) return id;
    const n = U.Names.list(S.scene).find((x) => x.id === id);
    return e.name || (n && n.name) || (U.types[e.type] && U.types[e.type].label) || id;
  }
  // 删除一个被依赖的器材：列出受影响的器材（deps 是 id 的列表），确认后执行 confirm（删除依赖一起删）
  function askDeps(id, deps, confirm) {
    const who = deps.map((d) => '<li>' + U.kit.esc(nameOf(d)) + '</li>').join('');
    askConfirm('<h3>删除「' + U.kit.esc(nameOf(id)) + '」？</h3><p>有 ' + deps.length + ' 个器材用到它，删除后它们会一起被删除：</p><ul>' + who + '</ul>' +
      '<p class="note-hint">撤销可以找回。</p>', '删除并同时删除依赖', confirm);
  }
  // 清空台面：说明会删几个器材，确认后清空（撤销可以找回）
  function askClear(n, confirm) {
    askConfirm('<h3>清空台面？</h3><p>会删除 ' + n + ' 个器材，以及它们之间的线。</p><p class="note-hint">撤销可以找回。</p>', '清空台面', confirm);
  }
  // 删除的所有入口都走这里（UI.Intent.run('delete')）；保留这个名字是给旧调用方用的
  function removeEntity(id) { return UI.Intent.run('delete', { id }); }
  function afterMove() { saveFree(); UI.Panels.renderTop(); }

  // 回放（js/ui/replay.js）：一帧一份台面快照，就是撤销栈里的那些，再加上现在的台面。换题、载入时先放下回放
  const frames = () => S.undo.concat([snap()]);
  function dropReplay() { if (S.replay && UI.Replay) UI.Replay.drop(); }
  function restore(str) { S.scene = loadKeepView(str); S.flash = null; S.sel = null; S.selLink = null; rebaseSession(); refresh(); }
  function undo() { if (!S.undo.length || S.replay) return; if (S.run) S.run.undos = (S.run.undos || 0) + 1; S.redo.push(snap()); restore(S.undo.pop()); saveFree(); }
  function redo() { if (!S.redo.length || S.replay) return; S.undo.push(snap()); restore(S.redo.pop()); saveFree(); }

  function saveFree() { if (S.mode === 'free' && !S.example) lsSet(FREE_KEY, W.save(S.scene)); }   // 打开示例时不覆盖学生自己的自由台面

  // ---------- 开题 / 切模式 ----------
  function openProblem(id, mode) {
    const p = U.problemById(id); if (!p) return;
    dropReplay();
    keepStage();
    UI.Panels.closeDialog();
    if (S.mode === 'free' && !S.example) S.freeScene = full();
    S.example = null;
    S.problem = p; S.mode = mode || 'practice'; S.scene = p.build(); S.run = J.start(p, S.mode);
    S.session = U.Session.start(p, S.mode, S.scene);
    // 联动组的题：“怎么玩”不自动展开（说明卡在卡片下方，会盖住自动排好的下面一排卡片；标题栏的“? 怎么玩”照样能开）。
    // 也顺手清掉上一道题同名器材 id 留下的开着的说明卡
    if (S.scene.groups) Object.keys(S.scene.entities).forEach((eid) => { S.help[eid] = false; });
    S.undo = []; S.redo = []; S.flash = null; S.sel = null; S.selLink = null; S.inspOpen = false; S.tab = 'steps'; S.glow = [];
    S.wsSel = []; S.wsMsg = ''; S.wsDraw = null;
    // 工作台题（D8）：台面上有竖式或数据图表台，打开题目就进入它（属性面板自动打开）
    const bench = Object.values(S.scene.entities).find((x) => U.types[x.type] && U.types[x.type].wbUI);
    if (bench) { S.sel = bench.id; S.inspOpen = true; }
    if (!U.Predict.of(p)) S.run.pred_done = true;
    Ev.ctx = { pid: p.id, mode: S.mode }; Ev.push('start', {});
    S.D = W.evaluate(S.scene); UI.Stage.fit(); S.glow = glowOf();
    refresh(); UI.Panels.renderShelf();
    say(S.mode === 'exam' ? '考试：没有提示，搭好后点「交卷」' : (G.document.body.classList.contains('rail-l') ? '练习：点左边的「› 步骤」看每一步，下一步要的器材会发光' : '练习：跟着左边的步骤做，下一步要的器材会发光'), '', 4200);
  }
  // 随机出题：在这个操作台上现出一道（种子每次不一样）
  function openQuiz(type, level) {
    if (!U.Quiz || !U.Quiz.has(type)) return;
    // 通用任务层（找全、推广……）不是每个种子都出得来：换几个种子再试，别让按钮点了没反应
    for (let i = 0; i < 6; i++) {
      const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0, id = U.Quiz.id(type, seed % 1000000000, level || 1);
      if (i === 5 || U.problemById(id)) { openProblem(id, 'practice'); return; }
    }
  }
  // 题目给的图形的 id（§10.5.9 第 10 条）：题目 build 出来的器材，按题目缓存；自由探究里没有
  let givenCache = { pid: null, ids: new Set() };
  function givenIds() {
    const p = S.problem;
    if (!p) return new Set();
    if (givenCache.pid !== p.id) givenCache = { pid: p.id, ids: U.problemGivenIds(p) };
    return givenCache.ids;
  }
  function openFree() {
    dropReplay();
    S.example = null;
    S.mode = 'free'; S.problem = null; S.run = null; S.session = null; Ev.ctx = {};
    let sc = null; try { sc = S.freeScene ? U.JSON.parse(S.freeScene) : U.JSON.parse(lsGet(FREE_KEY)); } catch (e) { sc = null; }
    try { S.scene = sc ? W.load(sc) : W.blank(); } catch (e) { S.scene = W.blank(); }
    S.undo = []; S.redo = []; S.flash = null; S.sel = null; S.selLink = null; S.glow = []; S.tab = 'lab'; S.wsDraw = null;
    S.D = W.evaluate(S.scene); UI.Stage.fit(); refresh(); UI.Panels.renderShelf();
    say('自由探究：从右边拖器材到台面，拖蓝点连线，点 ▶ 让世界动起来', '', 4200);
  }
  // 示例菜单：打开一个做好的综合示例（接好线、读数已经出来）。场景来自 problems/examples-data.js（tools/gen-examples.js 生成）。
  // 示例按自由模式显示（可以直接改），但不存进学生的自由台面：打开前先把学生自己的自由台面留好。
  function openExample(id) {
    const ex = (U.EXAMPLES || []).find((e) => e.id === id); if (!ex) return;
    dropReplay();
    UI.Panels.closeDialog();
    if (S.mode === 'free' && !S.example) S.freeScene = full();
    S.example = ex.id; S.mode = 'free'; S.problem = null; S.run = null; S.session = null; Ev.ctx = {};
    try { S.scene = W.load(U.JSON.parse(ex.scene)); } catch (e) { S.scene = W.blank(); }
    S.undo = []; S.redo = []; S.flash = null; S.sel = null; S.selLink = null; S.glow = []; S.tab = 'lab'; S.wsDraw = null; S.wsSel = [];
    Object.keys(S.scene.entities).forEach((eid) => { S.help[eid] = false; });   // 示例里不弹“怎么玩”的说明卡，免得盖住布局
    if (UI.Guide && UI.Guide.suppress) UI.Guide.suppress();   // 也不弹几何工作区的新手引导
    S.D = W.evaluate(S.scene); UI.Stage.fit(); refresh(); UI.Panels.renderShelf();
    say('示例：' + ex.title, '', 4000);   // 一行就够：台面适应时上面留了位置，提示条不盖卡片（做好的结果可以直接看、动手改；“自由探究”回到自己的台面）
  }
  function setMode(m) {
    if (m === 'free') return openFree();
    if (!S.problem) { S.tab = 'lab'; UI.Panels.renderLeft(); UI.Panels.renderTop(); say('先在左边「实验库」选一道题', 'warn', 3000); return; }
    if (S.mode === m) return;
    openProblem(S.problem.id, m);
  }

  // ---------- 式子工作台（任务 H 第 3b 步；任务 I：每一步记在台面上；D7：几何来的 S）----------
  // 工作台的步骤写在台面上（scene.workbench，U.ExprBench）：状态从它重算；每次变动是一个动作，撤销一次就回到上一步。
  function wbEqn(id) { const dd = S.D && S.D[id]; return dd ? U.ExprBench.workEqnIn(dd.inp) : null; }
  function wbNow(id, eq) { return U.ExprBench.currentOf(S.scene, id, eq); }
  // 选中项：dr.sel 里是 'lhs:0' 这样的键；按边取下标
  function wbSelOf(id, side) {
    return (UI.Panels.wbDraft(id).sel || []).filter((k) => k.indexOf(side + ':') === 0).map((k) => +k.slice(side.length + 1));
  }
  function wbMsg(id, text) { UI.Panels.wbDraft(id).msg = text; refresh(); }
  function wbToggle(id, key) {
    const dr = UI.Panels.wbDraft(id), sel = dr.sel || [];
    dr.sel = sel.indexOf(key) >= 0 ? sel.filter((k) => k !== key) : sel.concat([key]);
    dr.msg = '';
    refresh();
  }
  // 按一个工具（或拖过等号的移项）执行一步：内核判断能不能做，不能做就说明原因、步骤不变
  function wbDo(id, tool, ref, args) {
    const eq = wbEqn(id), dr = UI.Panels.wbDraft(id);
    if (!eq) return;
    const st = wbNow(id, eq);
    const ns = U.Workbench.step(st, tool, ref, args);
    if (ns.lastError) dr.msg = ns.lastError;
    else { wbSave(id, eq, ns); dr.msg = ''; dr.ref = ''; dr.sub = ''; dr.sel = []; dr.tl = undefined; dr.tlSet = false; }
    refresh();
  }
  function wbStep(id, tool) {
    const eq = wbEqn(id), dr = UI.Panels.wbDraft(id);
    if (!eq) return;
    const raw = (dr.ref || '').trim();
    const L = wbSelOf(id, 'lhs'), R = wbSelOf(id, 'rhs');
    // 移项：选中了左边的一项就移它；否则序号从 1 数（左边的第几项）；标签照原样交给内核
    let ref = null, args = {};
    if (tool === 'move-term') {
      if (R.length) return wbMsg(id, '移项只能移左边的项');
      ref = L.length === 1 ? L[0] : (/^\d+$/.test(raw) ? +raw - 1 : (raw || null));
    } else if (tool === 'divide' || tool === 'multiply') {
      args = { by: dr.by };
    } else if (tool === 'substitute') {
      // 代入：输入框写「字母 = 数」，例如 a=6；字母和数交给内核判断
      const m = /^\s*([a-zA-Z])\s*=\s*(\S+)\s*$/.exec(dr.sub || '');
      if (!m) return wbMsg(id, '请在「代入」框里写成「字母 = 数」，例如 a=6');
      args = { var: m[1], val: m[2] };
    } else if (tool === 'collect' && (L.length || R.length)) {
      // 合并：选中的几项必须在同一边，至少两项；合并的结果留在原来的位置
      if (L.length && R.length) return wbMsg(id, '合并只能选同一边的项');
      if (L.length + R.length < 2) return wbMsg(id, '再选一项才能合并');
      ref = [L.length ? 'lhs' : 'rhs'];
      args = { pick: L.length ? L : R };
    } else {
      ref = raw || [dr.side];   // 合并、去括号、约分：没写标签就作用在选的那一边上
    }
    wbDo(id, tool, ref, args);
  }
  // 因式分解（任务 I）：作用在选的那一边上；两个根由输入框给（r1、r2）。内核按规则 id 执行，检查相乘是不是原式。
  // ---------- 竖式工作台（任务 H 第 4 步，§10.5.6）----------
  // 状态从台面上的步骤重算（U.ArithBench）；每次点击是一个动作，撤销一次就回到上一步。
  function arDo(id, tool, args) {
    const e = S.scene.entities[id]; if (!e) return;
    const dr = UI.Panels.wbDraft(id);
    const ns = U.ArithBench.step(U.ArithBench.currentOf(S.scene, id, e.props), tool, args);
    if (ns.lastError) dr.msg = ns.lastError;
    else { arSave(id, e.props, ns); dr.msg = ''; dr.arTerm = null; }
    refresh();
  }
  function arUndo(id, k) {
    const e = S.scene.entities[id]; if (!e) return;
    arSave(id, e.props, U.ArithBench.undo(U.ArithBench.currentOf(S.scene, id, e.props), k));
    refresh();
  }
  // 点的是哪个按钮：选中要拆、凑整的数（再点取消）、拆、凑十、凑整、算这一列、算一个部分积、相加、撤销
  function arClick(id, el) {
    const dr = UI.Panels.wbDraft(id);
    if (el.dataset.arTerm !== undefined) { const k = +el.dataset.arTerm; dr.arTerm = dr.arTerm === k ? null : k; dr.msg = ''; refresh(); return; }
    if (el.dataset.arTool !== undefined) return arDo(id, el.dataset.arTool, { term: dr.arTerm === undefined ? null : dr.arTerm });
    if (el.dataset.arCol !== undefined) return arDo(id, 'col', { col: +el.dataset.arCol });
    if (el.dataset.arPart !== undefined) return arDo(id, 'part', { digit: +el.dataset.arPart });
    arUndo(id, +el.dataset.arUndo);
  }
  function wbFactor(id) {
    const eq = wbEqn(id), dr = UI.Panels.wbDraft(id);
    if (!eq) return;
    const ns = U.Workbench.stepRule(wbNow(id, eq), 'alg.factor', [dr.side], { r1: (dr.r1 || '').trim(), r2: (dr.r2 || '').trim() });
    if (ns.lastError) dr.msg = ns.lastError;
    else { wbSave(id, eq, ns); dr.msg = ''; dr.ref = ''; dr.sel = []; dr.tl = undefined; dr.tlSet = false; }
    refresh();
  }
  // 「两边同除以 k」：k 是左边 kx 的系数，界面直接给出，不用打字
  function wbDivideCoef(id) {
    const eq = wbEqn(id); if (!eq) return;
    const k = U.Workbench.coef(wbNow(id, eq));
    if (k) wbDo(id, 'divide', null, { by: U.Q.show(k) });
  }
  // 拖过等号移项（D5）：在左边的项上按下，拖到右边那一块上松手，就是一步「移项」；没有拖到右边什么都不做。
  // 按下后移动超过 WB_DRAG_PX 才算拖；拖过之后的那次点击不算选中。
  let wbDrag = null, wbJust = false;
  const WB_DRAG_PX = 6;
  const wbZoneAt = (e) => { const hit = document.elementFromPoint(e.clientX, e.clientY); return hit && hit.closest ? hit.closest('[data-wb-side="rhs"]') : null; };
  document.addEventListener('pointerdown', (e) => {
    wbJust = false;
    const c = e.target.closest && e.target.closest('#insp [data-wb-term]');
    if (!c || c.dataset.wbSide !== 'lhs' || e.button !== 0) return;
    wbDrag = { id: S.sel, i: +c.dataset.wbI, el: c, x0: e.clientX, y0: e.clientY, on: false };
  });
  window.addEventListener('pointermove', (e) => {
    const d = wbDrag;
    if (!d) return;
    const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    if (!d.on) { if (Math.hypot(dx, dy) <= WB_DRAG_PX) return; d.on = true; d.el.classList.add('wb-drag'); }
    const z = wbZoneAt(e);
    document.querySelectorAll('[data-wb-side="rhs"]').forEach((el) => el.classList.toggle('wb-over', el === z));
  });
  window.addEventListener('pointerup', (e) => {
    const d = wbDrag;
    wbDrag = null;
    if (!d || !d.on) return;
    wbJust = true;
    const z = wbZoneAt(e);
    if (z && d.id === S.sel) wbDo(d.id, 'move-term', d.i, {});
    else wbMsg(d.id, '把左边的项拖到等号右边松手，就是移项');
  });
  function wbUndo(id, k) {
    const eq = wbEqn(id); if (!eq) return;
    const ns = U.Workbench.undo(wbNow(id, eq), k);
    if (ns.lastError) { UI.Panels.wbDraft(id).msg = ns.lastError; refresh(); return; }   // 拆开了定型过的步骤：不动，说明原因
    wbSave(id, eq, ns);
    UI.Panels.wbDraft(id).msg = '';
    refresh();
  }
  // 定型（§10.5.6 第 5 步）：经 UI.Intent；没有新步骤时内核拒绝，原因由事务提示
  function wbBake(id) {
    const eq = wbEqn(id); if (!eq) return;
    UI.Intent.run('wbbake', { id, eq, st: wbNow(id, eq) });
    UI.Panels.wbDraft(id).msg = '';
    refresh();
  }

  // ---------- 时钟 ----------
  function clockAct(a) { W.act(S.scene, a); recordSession(a); refresh(false); }   // 时钟不是编辑：不进撤销（经 UI.Intent.clock 调用）
  let last = 0, acc = 0;
  function frame(ts) {
    const ck = S.scene.clock;
    if (!last) last = ts; const dt = Math.min(0.25, (ts - last) / 1000); last = ts;
    if (ck.running) {
      acc += dt * ck.rate * ck.hz; const n = Math.min(Math.floor(acc), 60); acc -= Math.floor(acc);
      for (let i = 0; i < n; i++) { S.D = W.tick(S.scene); judgeNow(); }
      if (n) { recordSession({ tick: true }, n); UI.Stage.render(); UI.Panels.renderClock(); }
    }
    G.requestAnimationFrame(frame);
  }
  function stepOnce() { S.D = W.tick(S.scene); judgeNow(); recordSession({ tick: true }); UI.Stage.render(); UI.Panels.renderClock(); }

  // ---------- 文件 ----------
  function download(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
  function loadFile() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = () => { const f = inp.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { dropReplay(); pushUndo(); S.scene = W.load(r.result); S.sel = null; rebaseSession(); refresh(); UI.Stage.fit(); UI.Stage.render(); say('台面已载入', 'good'); } catch (e) { say('这个文件不是数学小宇宙的台面：' + e.message, 'bad', 4000); } }; r.readAsText(f); };
    inp.click();
  }

  // ---------- 事件绑定 ----------
  function bind() {
    $('#modes').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setMode(b.dataset.mode); });
    $('#undo').onclick = undo; $('#redo').onclick = redo;
    $('#tidy').onclick = () => UI.Intent.run('tidy'); $('#clear').onclick = () => { if (Object.keys(S.scene.entities).length) UI.Intent.run('clear'); };
    $('#burger').onclick = () => $('#left').classList.toggle('open');
    $('#shelfbtn').onclick = () => $('#right').classList.toggle('open');
    // 左右栏收成窄条（V2）：收起或展开会改变台面宽度，所以重新适应
    $('#lrail').onclick = () => { UI.Chrome.toggleRail('left'); UI.Stage.fit(); UI.Stage.render(); };
    $('#rrail').onclick = () => { UI.Chrome.toggleRail('right'); UI.Stage.fit(); UI.Stage.render(); };
    $('#menubtn').onclick = (e) => { e.stopPropagation(); $('#menu').classList.toggle('open'); };
    document.addEventListener('click', () => $('#menu').classList.remove('open'));
    $('#menu').addEventListener('click', (e) => {
      const m = e.target.closest('button'); if (!m) return;
      if (m.dataset.m === 'save') download('台面-' + new Date().toISOString().slice(0, 10) + '.json', W.save(S.scene));
      if (m.dataset.m === 'load') loadFile();
      if (m.dataset.m === 'share') UI.Panels.shareDialog();
      if (m.dataset.m === 'student') UI.Panels.studentDialog();
      if (m.dataset.m === 'board') UI.Panels.boardDialog();
      if (m.dataset.m === 'examples') UI.Panels.examplesDialog();
      if (m.dataset.m === 'author') UI.Panels.authorDialog();
      if (m.dataset.m === 'myexport') download('我的题.json', U.Author.exportJson());
      if (m.dataset.m === 'myimport') { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json'; i.onchange = () => { const r = new FileReader(); r.onload = () => { try { const n = U.Author.importJson(r.result); UI.Panels.renderLeft(); say('导入了 ' + n + ' 道题，在「实验库 → 我的题」里', 'good'); } catch (e) { say('导入失败：' + e.message, 'bad', 4000); } }; r.readAsText(i.files[0]); }; i.click(); }
      if (m.dataset.m === 'report') UI.Panels.reportDialog();
      if (m.dataset.m === 'wrong') UI.Panels.wrongDialog();
      if (m.dataset.m === 'parent') UI.Panels.parentDialog();
      if (m.dataset.m === 'improve') UI.Panels.improveDialog();
      if (m.dataset.m === 'health') UI.Panels.healthDialog();
      if (m.dataset.m === 'guide') UI.Guide.open();
      if (m.dataset.m === 'export') download('学习记录.json', JSON.stringify(Ev.log, null, 1));
      if (m.dataset.m === 'clearlog') { Ev.clear(); UI.Panels.renderLeft(); say('学习记录已清除', '', 2000); }
    });
    $('#zin').onclick = () => UI.Stage.zoomAt(1.2); $('#zout').onclick = () => UI.Stage.zoomAt(1 / 1.2);
    $('#zfit').onclick = () => { UI.Stage.fit(); UI.Stage.render(); };
    // 时钟
    $('#go').onclick = () => UI.Intent.clock({ running: !S.scene.clock.running });
    $('#step1').onclick = () => { if (S.scene.clock.running) UI.Intent.clock({ running: false }); stepOnce(); };
    $('#rew').onclick = () => UI.Intent.clock({ rewind: true });
    document.querySelector('#clockbar .rate').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) UI.Intent.clock({ rate: +b.dataset.rate }); });
    // 左栏
    $('#ltabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { S.tab = b.dataset.tab; UI.Panels.renderLeft(); } });
    const lb = $('#leftbody');
    lb.addEventListener('click', (e) => {
      const t = e.target;
      const dl = t.closest('[data-del]');
      if (dl) { if (S.problem && S.problem.id === dl.dataset.del) openFree(); U.Author.remove(dl.dataset.del); if (U.Play) U.Play.remove(dl.dataset.del); UI.Panels.renderLeft(); return; }
      if (t.closest('[data-daoli]')) { UI.Daoli.open(); return; }
      if (t.closest('[data-play-open]') && UI.Play) { UI.Play.open(); return; }   // 操场（js/ui/play.js）
      const gl = t.closest('[data-gal]'); if (gl) { S.galOpen = S.galOpen === gl.dataset.gal ? null : gl.dataset.gal; UI.Panels.renderLeft(); return; }
      const mc = t.closest('[data-mchain]'); if (mc) { const c = mc.dataset.mchain; S.mchainOpen = c === '__list' ? (S.mchainOpen == null ? '__list' : null) : (S.mchainOpen === c ? '__list' : c); UI.Panels.renderLeft(); return; }
      const ch = t.closest('[data-chain]'); if (ch) { const c = ch.dataset.chain; S.chainOpen = c === '__list' ? (S.chainOpen == null ? '__list' : null) : (S.chainOpen === c ? '__list' : c); UI.Panels.renderLeft(); return; }
      const it = t.closest('.it');
      if (it && it.classList.contains('lock')) { say(it.dataset.lockwhy || '先拿到上一关的星星，这一关才解锁', 'warn', 2500); return; }
      if (it) { if (it.dataset.free) openFree(); else openProblem(it.dataset.pid, 'practice'); $('#left').classList.remove('open'); return; }
      const pr = t.closest('[data-pred]');
      if (pr && S.run) {
        const v = pr.dataset.pred, pd = U.Predict.of(S.problem) || {}, form = pd.form || 'pick';
        const commit = (val) => { S.run.pred_done = true; S.run.pred = val; Ev.push('predict', { v: val }); };
        if (v === 'skip') S.run.pred_done = true;
        else if (v === 'submit') {
          const inp = $('#predin'), s = inp ? inp.value.trim() : '';
          if (!s) return;
          if (form === 'number') { try { U.Q.parse(s); } catch (e) { say('请写成整数、小数或分数，比如 12、0.5、3/4', 'warn', 3000); return; } }
          commit(s);
        }
        else if (form === 'place') commit(+pr.dataset.slot);
        else if (form === 'more-less') commit(pr.dataset.cmp);
        else commit(pd.options[+v].v);
        UI.Panels.renderLeft(); return;
      }
      if (t.closest('#hintbtn') && S.run) {
        // 看台面说话（js/core/process.js 的 hintNow）：台面变了、有新的话，先说这一句；说过了再点，才是原来的三层提示。不算“看了提示”的分
        const m = U.Process.curMilestone(S.problem, S.run), now = m && !S.replay ? U.Process.hintNow(S.problem, S.run, S.scene, S.D) : null;
        if (now && (S.run.nowSaid || {})[m.id] !== now) { (S.run.nowSaid = S.run.nowSaid || {})[m.id] = now; S.run.nowOn = m.id; Ev.push('hint', { id: m.id, level: 0, now: true }); say('👀 看台面：' + now, '', 7000); UI.Panels.renderLeft(); return; }
        const h = J.nextHint(S.problem, S.run); if (h) { Ev.push('hint', { id: h.m.id, level: h.level }); say('提示 ' + h.level + '/3：' + h.text, '', 7000); UI.Panels.renderLeft(); } else say('已经全部完成啦', 'good'); return; }
      if (t.closest('#restart') && S.problem) openProblem(S.problem.id, S.mode);
      const qb = t.closest('[data-quiz]'); if (qb && S.problem) { S.quizLevel = +qb.dataset.quiz; openQuiz(S.problem.quiz ? S.problem.quiz.type : S.problem.shelf[0], S.quizLevel); return; }
      const ql = t.closest('[data-quiz-lv]'); if (ql) { S.quizLevel = +ql.dataset.quizLv; UI.Panels.renderLeft(); return; }
      const qt = t.closest('[data-quiz-type]'); if (qt) { openQuiz(qt.dataset.quizType, S.quizLevel || 1); $('#left').classList.remove('open'); return; }
    });
    lb.addEventListener('keydown', (e) => { if (e.target.id === 'predin' && e.key === 'Enter') { const b = lb.querySelector('[data-pred="submit"]'); if (b) b.click(); } });
    lb.addEventListener('input', (e) => { if (e.target.id === 'q1') { S.q1 = e.target.value; UI.Panels.renderLeft(); const q = $('#q1'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); } });
    $('#q2').addEventListener('input', () => UI.Panels.renderShelf());
    // 属性面板
    const insp = $('#insp');
    UI.WBKit.bind(insp);   // 竖式、数据图表台（D8）的鼠标和键盘
    // 式子工作台的输入框：只记草稿，不重画（免得输入框失去焦点）
    insp.addEventListener('input', (e) => {
      if (e.target.dataset.wbField && S.sel) UI.Panels.wbDraft(S.sel)[e.target.dataset.wbField] = e.target.value;
      // 拖动时间条：只读预览（不改历史），松手前不出现选择
      if (e.target.dataset.wbTl !== undefined && S.sel) UI.Panels.wbTl(S.sel, +e.target.value, false);
    });
    insp.addEventListener('change', (e) => {
      const t = e.target, id = S.sel; if (!id) return;
      if (t.dataset.wbTl !== undefined) { UI.Panels.wbTl(id, +t.value, true); return; }
      if (t.dataset.wbField) { UI.Panels.wbDraft(id)[t.dataset.wbField] = t.value; return; }
      if (t.id === 'nm') {
        // 块：名字同时写到器材名和「名字」属性上（台面卡片的标题和工作区的标签各用一个），一步改完
        const en = S.scene.entities[id];
        if (U.roleOf(en) === 'piece') { const n = t.value.trim().slice(0, 12); if (!n) { UI.Panels.renderInsp(); return; } UI.Intent.run('rename', { id, name: n, alsoProp: 'name' }); return; }
        UI.Intent.run('rename', { id, name: t.value }); return;
      }
      if (t.dataset.gridK !== undefined) {
        // 表格式编辑：把所有格子按行收回文字，整体写回属性
        const gk = t.dataset.gridK, rows = [];
        insp.querySelectorAll('input[data-grid-k="' + gk + '"]').forEach((c) => { const r = +c.dataset.r; (rows[r] = rows[r] || [])[+c.dataset.c] = c.value; });
        const r = UI.Intent.run('set', { id, k: gk, v: U.Table.gridText(rows.filter(Boolean)) }); if (!r.ok) UI.Panels.renderInsp();
        return;
      }
      const k = t.dataset.k || t.dataset.fact; if (!k) return;
      let v = t.type === 'checkbox' ? t.checked : t.dataset.fact !== undefined ? t.value : t.tagName === 'SELECT' ? +t.value : t.value;
      if (t.type === 'number' && v === '') { UI.Panels.renderInsp(); return; }
      const r = UI.Intent.run('set', { id, k, v }); if (!r.ok) UI.Panels.renderInsp();
    });
    insp.addEventListener('click', (e) => {
      const t = e.target, id = S.sel;
      const afterDrag = wbJust; wbJust = false;   // 拖过之后浏览器可能补一次点击：不算选中
      // 时间条（§10.5.9 第 7 条）：回到当前步只改草稿；停在第 k 步就是撤销到第 k 步（和「撤销到这一步」一样，进历史）
      if (t.closest && t.closest('[data-wb-tl-back]')) { UI.Panels.wbTl(id, undefined, false); return; }
      const tlStop = t.closest && t.closest('[data-wb-tl-stop]');
      if (tlStop) { UI.Panels.wbDraft(id).tl = undefined; wbUndo(id, +tlStop.dataset.wbTlStop); return; }
      const chip = t.closest && t.closest('[data-wb-term]');
      if (chip) { if (!afterDrag) wbToggle(id, chip.dataset.wbTerm); return; }
      const wbAct = t.closest && t.closest('[data-wb-act]');
      if (wbAct) { wbDivideCoef(id); return; }
      if (t.closest && t.closest('[data-wb-bake]')) { wbBake(id); return; }
      // 看背后的连线（D6）：只读；点哪一步，历史就回到哪一步
      if (t.closest && t.closest('[data-wb-graph]')) {
        const eq = wbEqn(id); if (eq) UI.StepGraph.openExpr(wbNow(id, eq), (k) => wbUndo(id, k));
        return;
      }
      const ar = t.closest && t.closest('[data-ar-term],[data-ar-tool],[data-ar-col],[data-ar-part],[data-ar-undo]');
      if (ar) { arClick(id, ar); return; }
      const wb = t.closest && t.closest('[data-wb-tool],[data-wb-rule],[data-wb-undo]');
      if (wb) {
        if (wb.dataset.wbTool !== undefined) wbStep(id, wb.dataset.wbTool);
        else if (wb.dataset.wbRule !== undefined) wbFactor(id);
        else wbUndo(id, +wb.dataset.wbUndo);
        return;
      }
      if (t.dataset.gridDel !== undefined) {
        // 删除表格的一行（行号就是显示的行号，空行不在文字里）
        const cur = U.Table.gridRows(S.scene.entities[id].props[t.dataset.target]);
        cur.splice(+t.dataset.gridDel, 1);
        UI.Intent.run('set', { id, k: t.dataset.target, v: U.Table.gridText(cur) });
        return;
      }
      if (t.dataset.close) { S.inspOpen = false; UI.Panels.renderInsp(); UI.Stage.render(); }
      else if (t.dataset.seg !== undefined) UI.Intent.run('set', { id, k: t.dataset.k, v: +t.dataset.seg });
      else if (t.dataset.ins !== undefined) {
        const inp = insp.querySelector('input[data-k="' + t.dataset.target + '"]'); if (!inp) return;
        // 光标在文本框里就插在光标处；否则（点按钮时焦点已离开）插在末尾
        const at = (document.activeElement === inp && inp.selectionStart != null) ? inp.selectionStart : inp.value.length, ins = t.dataset.ins;
        inp.value = inp.value.slice(0, at) + ins + inp.value.slice(at);
        UI.Intent.run('set', { id, k: t.dataset.target, v: inp.value });
      }
      else if (t.dataset.unlink) UI.Intent.run('unlink', { id: t.dataset.unlink });
      else if (t.dataset.reset) UI.Intent.run('reset', { id });
      else if (t.dataset.step) { const inp = insp.querySelector('input[type="number"][data-k="' + t.dataset.k + '"]'); const P = U.types[S.scene.entities[id].type].props[t.dataset.k]; UI.Intent.run('set', { id, k: t.dataset.k, v: Math.round((+inp.value + (+t.dataset.step) * (P.step || 1)) * 1e6) / 1e6 }); }
    });
    // 为什么 / 我的发现 / 交卷
    $('#why').onclick = () => {
      if (!S.problem) UI.Panels.dialog('<h3>为什么？</h3><p>选一道题之后，这里会讲“背后的道理”。自由探究里没有标准答案——你搭出来的就是你的发现。</p><div class="btnrow"><button class="btn" id="dlg-close">知道了</button></div>');
      else UI.Panels.dialog('<h3>为什么？</h3><div class="whybox">' + U.kit.esc(S.problem.why) + '</div><div class="btnrow"><button class="btn" id="dlg-close">知道了</button></div>');
    };
    $('#found').onclick = () => {
      const fin = Ev.where((e) => e.type === 'finish' || e.type === 'submit'), seen = {};
      fin.forEach((e) => { const p = U.problemById(e.pid); if (p) seen[p.id] = (seen[p.id] || 0) + 1; });
      const list = Object.keys(seen).map((id) => '<div class="it" style="cursor:default"><span class="tt">' + U.kit.esc(U.problemById(id).title) + '</span><span class="chip ok">' + seen[id] + ' 次</span></div>').join('') || '<div class="empty">还没有做完的题。</div>';
      UI.Panels.dialog('<h3>我的发现</h3><div class="plist">' + list + '</div>' + (UI.Play ? UI.Play.foundHtml() : '') + '<p class="note-hint">我的笔记（只存在这台设备上）</p><textarea id="notes">' + U.kit.esc(lsGet(NOTE_KEY) || '') + '</textarea><div class="btnrow"><button class="btn pri" id="dlg-note">保存</button><button class="btn" id="dlg-close">关闭</button></div>');
    };
    $('#submit').onclick = () => {
      if (!S.run || S.run.submitted) return;
      S.run.submitted = true; S.run.finished = true; clearSession();
      const rep = J.report(S.problem, S.run, S.scene, S.D); Ev.push('submit', rep);
      UI.Panels.dialog(UI.Panels.reportHtml(rep, S.problem, 'exam')); UI.Panels.renderTop();
    };
    $('#dlg').addEventListener('change', (e) => { const t = e.target; if (t.dataset && t.dataset.reason && t.value) Ev.push('reason', { id: t.dataset.reason, label: t.value }); });
    $('#dlg').addEventListener('click', (e) => {
      const t = e.target;
      const exb = t.closest && t.closest('[data-ex]'); if (exb) { openExample(exb.dataset.ex); return; }
      if (t.id === 'au-ok') {
        const givens = $('#au-givens').value.split(/[,，\s]+/).filter(Boolean).map((x) => { try { const q = U.Q.parse(x); return { n: Number(q.n), d: Number(q.d) }; } catch (e) { return null; } });
        const msg = $('#au-msg'); const show = (w) => { msg.textContent = w; msg.style.display = 'block'; };
        if (givens.some((g) => !g)) return show('「给的数」里有写不对的：只能是整数、小数或 3/4 这样的分数');
        const spec = { title: $('#au-title').value, hook: $('#au-hook').value, target: $('#au-target').value, givens };
        const v = U.Author.validate(spec); if (!v.ok) return show(v.why);
        const p = U.Author.add(spec); Ev.ctx = {}; Ev.push('author', { pid: p.id });
        UI.Panels.closeDialog(); S.q1 = ''; UI.Panels.renderLeft(); say('已发布：' + p.title + '（可以在「实验库 → 我的题」里做，也能导出给同学）', 'good', 4500); return;
      }
      const di = t.closest('.it[data-pid]');
      if (di) { UI.Panels.closeDialog(); openProblem(di.dataset.pid, 'practice'); return; }
      if (t.id === 'dlg-inquiry' && S.problem) {
        const r = U.Inquiry.report(U.Events.log, S.problem.id, U.problems);
        UI.Panels.dialog(UI.Panels.inquiryHtml(r, S.problem));
        return;
      }
      if (t.id === 'hp-go') { UI.Panels.healthOut((document.getElementById('hp-point') || {}).value || ''); return; }
      if (t.id === 'cb-go') { UI.Panels.boardOut($('#cb-codes').value); return; }
      if (t.id === 'st-check') {
        const msg = $('#st-msg'), show = (w) => { msg.textContent = w; msg.style.display = 'block'; };
        const desc = $('#st-desc').value.trim(), type = $('#st-type').value.trim(), val = $('#st-value').value.trim();
        if (!desc) return show('先写一句题目描述');
        if (!U.types[type]) return show('没有这个器材：' + type + '（试试 num：数字卡）');
        try { U.Q.parse(val); } catch (e) { return show('目标数值写不对：只能是整数、小数或 3/4 这样的分数'); }
        const goal = { type, port: $('#st-port').value.trim(), op: $('#st-op').value, value: val };
        let r; try { r = U.Share.selfCheck([goal], S.scene); } catch (e) { return show('自检没跑通：' + e.message); }
        return show(r.ok ? '自检通过：台面满足目标，空台面不满足。' : '自检没通过：' + r.why);
      }
      if (t.id === 'dlg-copy') {
        const ta = $('#sharetext'); ta.select();
        const done = () => say('已复制到剪贴板', 'good', 1800);
        const fallback = () => { try { document.execCommand('copy') ? done() : say('复制不了，请手动选中文字复制', 'warn', 3000); } catch (e) { say('复制不了，请手动选中文字复制', 'warn', 3000); } };
        if (G.navigator && G.navigator.clipboard) G.navigator.clipboard.writeText(ta.value).then(done, fallback); else fallback();
        return;
      }
      if (t.id === 'dlg-resume') { UI.Panels.closeDialog(); resumeSession(); return; }
      if (t.id === 'dlg-fresh') { UI.Panels.closeDialog(); clearSession(); say('已重新开始，上次没做完的题已放下', '', 2400); return; }
      if (t.id === 'dlg-delout' || t.id === 'dlg-delall') {
        const id = pendingDel; pendingDel = null; UI.Panels.closeDialog();
        if (id && S.scene.entities[id]) { S.sel = null; UI.Intent.run('delete', { id, keep: t.id === 'dlg-delall' ? 'all' : 'out' }); }
        return;
      }
      if (t.id === 'dlg-confirm') { const go = pendingConfirm; pendingConfirm = null; UI.Panels.closeDialog(); if (go) go(); return; }
      if (t.id === 'dlg' || t.id === 'dlg-close') { pendingDel = null; pendingConfirm = null; UI.Panels.closeDialog(); }
      else if (t.id === 'dlg-back') { const miss = (S.run && S.problem) ? S.problem.milestones.find((m) => S.run.ms[m.id] && !S.run.ms[m.id].done) : null; UI.Panels.closeDialog(); if (miss) say('回到这一步：' + miss.say, 'info', 5000); }
      else if (t.id === 'dlg-again') { UI.Panels.closeDialog(); openProblem(S.problem.id, S.mode); }
      else if (t.id === 'dlg-nextlvl' && S.problem) { const nx = U.Chain.next(S.problem.id, S.mchainOpen); UI.Panels.closeDialog(); if (nx) { if (String(nx.type).startsWith('m:')) S.mchainOpen = nx.type; else S.chainOpen = nx.type; openProblem(nx.id, 'practice'); say('第 ' + nx.n + ' / ' + nx.of + ' 关', 'good', 2500); } }
      else if (t.id === 'dlg-quiz' && S.problem && S.problem.quiz) { UI.Panels.closeDialog(); openQuiz(S.problem.quiz.type, S.problem.quiz.level); }
      else if (t.id === 'dlg-next') { UI.Panels.closeDialog(); const i = U.problems.findIndex((p) => p.id === S.problem.id); openProblem(U.problems[(i + 1) % U.problems.length].id, 'practice'); }
      else if (t.id === 'dlg-note') { lsSet(NOTE_KEY, $('#notes').value); UI.Panels.closeDialog(); say('笔记已保存', 'good', 1800); }
    });
    // 键盘
    document.addEventListener('keydown', (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (e.key === 'Escape' && S.wsArm) { S.wsArm = null; UI.Stage.render(); return; }   // 取消「点一下要操作的图形」
      if ((e.ctrlKey || e.metaKey) && (e.key === 'd' || e.key === 'D')) {   // Ctrl+D：复制选中的图形
        const ws = UI.Stage.activeWs(); if (ws && (S.wsSel || []).length) { e.preventDefault(); UI.Stage.wsAct(ws, 'copy'); return; }
      }
      if (UI.Stage.keyNav(e)) return;   // 工作区的键盘操作：Tab、Enter、方向键、Delete、Esc（V8，2.8），和鼠标共用意图层
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); }
      else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'Z'))) { e.preventDefault(); redo(); }
      else if (e.key === 'Delete' || e.key === 'Backspace') { if (S.selLink) { const id = S.selLink; S.selLink = null; UI.Intent.run('delete', { link: id }); } else if (S.sel) UI.Intent.run('delete', { id: S.sel }); }
      else if (e.key === ' ') { e.preventDefault(); UI.Intent.clock({ running: !S.scene.clock.running }); }
      else if ((e.key === 'r' || e.key === 'R' || e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        // 块（§10.5.10）：R 转 90°，F 左右翻，作用在选中的块上；没有选中块就什么也不做
        const ids = UI.Stage.selPieceIds();
        if (!ids.length) {   // 不是块：自由点围成的图形，R 转 90°、F 左右翻
          const ws = UI.Stage.activeWs();
          if (ws && (S.wsSel || []).length) { e.preventDefault(); UI.Stage.wsAct(ws, e.key === 'r' || e.key === 'R' ? 'rot' : 'flip'); }
          return;
        }
        e.preventDefault();
        const what = e.key === 'r' || e.key === 'R' ? 'turn' : 'flip';
        UI.Intent.run('piece', { ids, what, value: 1 });
      }
      else if (/^[lcvLCV]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        // 几何工作区的快捷键：L 连线、C 剪、V 回到选择；作用在鼠标最后停过的工作区（台面上只有一个就是它）
        const ws = UI.Stage.activeWs(); if (!ws) return;
        e.preventDefault();
        const k = e.key.toLowerCase();
        if (k === 'v') UI.Stage.endDraw(); else UI.Stage.drawMode(ws, k === 'l' ? 'seg' : 'cut');
      }
      else if (e.key === 'Escape' && S.wsDraw) UI.Stage.endDraw();
      else if (e.key === 'Escape' && UI.State.focusedId()) UI.Stage.setFocus(null);
      else if (e.key === 'Escape') { S.sel = null; S.selLink = null; UI.Panels.renderInsp(); UI.Stage.render(); }
    });
    G.addEventListener('resize', () => { const nar = G.innerWidth <= L.NARROW_BP; $('#shelfbtn').style.display = nar ? '' : 'none'; const ch = UI.Chrome.apply(); if (UI.Replay.arrangeBars) UI.Replay.arrangeBars(); if (ch || UI.benchGroup()) UI.Stage.fit(); UI.Stage.render(); });   // 窗口变了（联动组的卡片按窗口重新排，stage-forms.js）：栏收不收、面板重新摆（实测尺寸，不溢出）
    $('#shelfbtn').style.display = G.innerWidth <= L.NARROW_BP ? '' : 'none';
  }

  function start() {
    Ev.load(); U.Author.loadAll(); UI.Stage.init(); UI.Panels.initShelfDrag(); bind(); UI.Panels.renderShelf();
    openFree(); G.requestAnimationFrame(frame);
    setInterval(saveSession, 2000); G.addEventListener('pagehide', saveSession);
    offerResume();
  }
  UI.App = { tx, act, actMany, build, preview, snapshot, frames, loadKeepView, afterMove, removeEntity, askDelete, askDeps, askClear, clockAct, openProblem, openQuiz, openFree, openExample, setMode, say, undo, redo, stepOnce, refresh, persistView, givenIds, reportPending: () => !!reportDue };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})(window);
