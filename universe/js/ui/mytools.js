/* 我的器材（2026-11-28，F4）：把台面上连在一起的几台打包成一个新器材，存在本机（U.MacroStore，js/core/macro.js），刷新以后还在；能改名、能删除。
 *   打包：菜单“📦 打包器材…”或器材架“我的器材”一组的“＋ 打包”。对话框里勾要打包的台（会自己记东西的不能打包，灰着），
 *         再勾“从外面接进来的口（进口）”“给出的结果（出口）”（已经按台面上的线勾好了），起个名字（点一个现成的名字也行），点“📦 打包”。
 *         打包好的器材出现在器材架“📦 我的器材”一组里，和别的器材一样拖到台面上用；分享台面时定义跟着走（U.Share）。
 *   管理：“我的器材…”列出打包过的器材：✏ 改名（点现成的名字或自己写）、🗑 删除（台面上还在用的不能删，先说清楚为什么）。
 *   换台（2026-12-05，G4）：打包好以后弹一张卡片“🔄 换成打包好的器材”：台面上被打包的几台和它们之间的线换成一台新器材，
 *         原来连到外面的线接到新器材对应的口上；一个事务做完，撤销一次就回到原来那几台。“先不换”就照旧留着。
 *   怎么玩（2026-12-05，G4）：打包器材的“? 怎么玩 / 原理”按孩子起的名字、进口出口自动写（U.MacroStore.howto / why），名字改了跟着变。
 * 全部鼠标操作：勾选框、按钮；名字可以不打字（点现成的名字）。 */
(function (G) {
  'use strict';
  const U = G.U, UI = (G.UI = G.UI || {}), esc = U.kit.esc, doc = G.document;
  if (!doc || !U.MacroStore) return;
  // 打包器材的“怎么玩”“原理”自动写进 UI.Howto / UI.Why（卡片标题栏的“? 怎么玩 / 原理”读它们）；登记器材时（打包、刷新、打开分享的台面）就写
  //   看图演示（2026-12-06，H4）：按盒子里真的连线自动画（js/ui/demos.js 的 UI.DemoMacro），写进 UI.Demo[id]
  const regHow = (id) => { if (!U.MACRO_SPECS[id] || !UI.Howto) return; const h = U.MacroStore.howto(id); if (h) UI.Howto[id] = h; UI.Why = UI.Why || {}; UI.Why[id] = () => U.MacroStore.why(id) || []; if (UI.Demo && UI.DemoMacro) { let dm = null; try { dm = UI.DemoMacro(id); } catch (e) { dm = null; } if (dm) UI.Demo[id] = dm; else delete UI.Demo[id]; } };
  U.onMacro = regHow;
  U.MacroStore.loadAll();   // 刷新以后先把打包过的器材登记好：自由台面、存档里用到它们才读得出来

  const MS = U.MacroStore, FREE_KEY = 'universe-free-v1';
  const NAMES = ['🧮 算数机', '✨ 魔法盒', '🚀 火箭机', '🍰 蛋糕机', '🎁 百宝箱', '🤖 小机器人'];
  let plan = null, renameId = null;
  const freeSaved = () => { try { return G.localStorage.getItem(FREE_KEY); } catch (e) { return null; } };
  const nameOf = (e) => e.name || (U.types[e.type] ? U.types[e.type].label : e.type);
  const nextName = () => '我的器材 ' + (MS.list().length + 1);

  // ---------- 器材架上的一组 ----------
  function shelfHtml(tiles) {
    return '<div class="grp mt-grp">📦 我的器材<span class="mt-acts"><button class="btn mt-mini" data-mt="pack" title="把台面上连在一起的几台打包成一个新器材">＋ 打包</button>' + (tiles ? '<button class="btn mt-mini" data-mt="manage" title="改名、删除">管理</button>' : '') + '</span></div>' +
      (tiles ? '<div class="tiles">' + tiles + '</div>' : '<div class="mt-empty">把台面上连好的几台打包，就成了你自己的器材。</div>');
  }

  // ---------- 打包 ----------
  function packHtml(msg) {
    const S = UI.S, ents = Object.values(S.scene.entities).filter((e) => U.types[e.type] && !U.types[e.type].hidden && !e.parent);
    if (!ents.length) return '<h3>📦 打包器材</h3><p>台面上还没有器材。先搭几台、连上线，再来打包。</p><div class="btnrow"><button class="btn" id="dlg-close">知道了</button></div>';
    let h = '<h3>📦 打包器材</h3><p class="pg-lead">① 勾上要打包的器材（连在一起的那几台）。</p><div class="mt-list">';
    for (const e of ents) {
      const st = U.World.isStateful(S.scene, e.id), on = plan && plan.ids.includes(e.id);
      h += '<label class="mt-it' + (st ? ' off' : '') + '"><input type="checkbox" data-mt-ent="' + esc(e.id) + '"' + (on ? ' checked' : '') + (st ? ' disabled' : '') + '> <svg viewBox="0 0 64 44" aria-hidden="true">' + U.types[e.type].icon() + '</svg> ' + esc(nameOf(e)) + (st ? '<small>（会自己记东西，不能打包）</small>' : '') + '</label>';
    }
    h += '</div>';
    if (plan && plan.ok) {
      const row = (x, kind, i) => '<label class="mt-port"><input type="checkbox" data-mt-' + kind + '="' + i + '"' + (x.on ? ' checked' : '') + '> ' + esc(x.name) + '</label>';
      h += '<p class="pg-lead">② 从外面接进来的口（进口）：</p><div class="mt-ports">' + (plan.ins.length ? plan.ins.map((x, i) => row(x, 'in', i)).join('') : '<small>没有：它自己就能算出结果</small>') + '</div>';
      h += '<p class="pg-lead">③ 给出的结果（出口）：</p><div class="mt-ports">' + plan.outs.map((x, i) => row(x, 'out', i)).join('') + '</div>';
      h += '<p class="pg-lead">④ 起个名字：</p><div class="mt-names">' + NAMES.map((n) => '<button class="btn mt-name" data-mt-name="' + esc(n.replace(/^\S+\s/, '')) + '">' + esc(n) + '</button>').join('') + '</div><input class="search" id="mt-label" maxlength="12" value="' + esc(plan.label || nextName()) + '">';
    } else if (plan && !plan.ok) h += '<div class="warnbox">' + esc(plan.why) + '</div>';
    h += '<div class="warnbox" id="mt-msg"' + (msg ? '' : ' style="display:none"') + '>' + esc(msg || '') + '</div>';
    return h + '<div class="btnrow"><button class="btn pri" data-mt="dopack"' + (plan && plan.ok ? '' : ' disabled') + '>📦 打包</button><button class="btn" id="dlg-close">取消</button></div>';
  }
  function openPack() {
    const S = UI.S, ids = Object.values(S.scene.entities).filter((e) => U.types[e.type] && !U.types[e.type].hidden && !e.parent && !U.World.isStateful(S.scene, e.id)).map((e) => e.id);
    plan = ids.length ? Object.assign(MS.plan(S.scene, ids), { label: '' }) : null;
    UI.Panels.dialog(packHtml());
  }
  function replan(ids) { const lab = doc.getElementById('mt-label'), label = lab ? lab.value : ''; plan = Object.assign(MS.plan(UI.S.scene, ids), { label }); UI.Panels.dialog(packHtml()); }
  function doPack() {
    if (!plan || !plan.ok) return;
    const lab = doc.getElementById('mt-label');
    let id; try { id = MS.add(MS.spec(UI.S.scene, plan, lab ? lab.value : '')); } catch (e) { UI.Panels.dialog(packHtml(e.message)); return; }
    plan = null; regHow(id); UI.Panels.renderShelf();
    const sw = MS.swap(UI.S.scene, id);
    if (!sw) { UI.Panels.closeDialog(); UI.App.say('📦 打包好了：「' + U.types[id].label + '」在右边器材架“我的器材”里，拖到台面上就能用', 'good', 4500); return; }
    UI.Panels.dialog(swapHtml(id, sw));
  }
  // 打包好以后的卡片：换不换成新器材
  function swapHtml(id, sw) {
    const lab = U.types[id].label;
    return '<h3>📦 打包好了：「' + esc(lab) + '」</h3><p>它已经在右边器材架“📦 我的器材”里。</p>' +
      '<p class="pg-lead">要不要把台面上这 ' + sw.del.length + ' 台换成一台「' + esc(lab) + '」？换了以后，原来接到外面的 ' + sw.links.length + ' 根线接到新器材对应的口上。换错了点上面的“撤销”一次就回来。</p>' +
      (sw.lost ? '<div class="warnbox" data-mt-lost="' + sw.lost + '">有 ' + sw.lost + ' 根线接不到新器材上（那个口打包时没勾成进口或出口），换了以后这几根线会拿掉。</div>' : '') +
      '<div class="btnrow"><button class="btn pri" data-mt-swap="' + id + '">🔄 换成打包好的器材</button><button class="btn" id="dlg-close">先不换，留着原来的</button></div>';
  }
  function doSwap(id) {
    const sw = MS.swap(UI.S.scene, id); UI.Panels.closeDialog();
    if (!sw) { UI.App.say('台面上已经没有打包的那几台了', 'warn', 3000); return; }
    let nid = null;
    const r = UI.App.build((A) => {
      nid = A({ t: 'add', type: id, x: sw.x, y: sw.y, props: {} }).id;
      for (const d of sw.del) A({ t: 'del', id: d });
      for (const l of sw.links) A({ t: 'link', from: l.from === '*' ? nid : l.from, fromPort: l.fromPort, to: l.to === '*' ? nid : l.to, toPort: l.toPort });
    }, '换成「' + U.types[id].label + '」');
    if (r && r.ok === false) return;   // 做不了：事务已经整个退回，并说了原因
    UI.App.say('🔄 换好了：' + sw.del.length + ' 台换成了「' + U.types[id].label + '」，线都接好了。想回去就点上面的“撤销”', 'good', 4500);
  }

  // ---------- 管理：改名、删除 ----------
  function manageHtml(msg) {
    const ids = MS.mine();
    let h = '<h3>📦 我的器材</h3>';
    if (!ids.length) h += '<p>还没有打包过器材。台面上连好几台，点“＋ 打包”。</p>';
    h += '<div class="mt-list">';
    for (const id of ids) {
      const t = U.types[id];
      h += '<div class="mt-it mt-row" data-mt-row="' + id + '"><svg viewBox="0 0 64 44" aria-hidden="true">' + t.icon() + '</svg><b class="mt-nm">' + esc(t.label) + '</b><small>进口 ' + Object.keys(t.inputs).length + ' 个，出口 ' + Object.keys(t.outputs).length + ' 个</small>' +
        '<button class="btn" data-mt-ren="' + id + '">✏ 改名</button><button class="btn" data-mt-del="' + id + '">🗑 删除</button></div>';
      if (renameId === id) h += '<div class="mt-ren"><div class="mt-names">' + NAMES.map((n) => '<button class="btn mt-name" data-mt-name="' + esc(n.replace(/^\S+\s/, '')) + '">' + esc(n) + '</button>').join('') + '</div><input class="search" id="mt-label" maxlength="12" value="' + esc(t.label) + '"><button class="btn pri" data-mt-renok="' + id + '">确定</button></div>';
    }
    h += '</div>' + (msg ? '<div class="warnbox" id="mt-msg">' + esc(msg) + '</div>' : '');
    return h + '<div class="btnrow"><button class="btn" data-mt="pack">＋ 打包新的</button><button class="btn" id="dlg-close">关上</button></div>';
  }
  function openManage(msg) { UI.Panels.dialog(manageHtml(msg)); }
  function del(id) {
    if (MS.usedIn(id, UI.S.scene, UI.S.freeScene, freeSaved())) { openManage('「' + U.types[id].label + '」还在台面上用着（或者在你的自由台面里），先把它从台面上拿掉，再删除。'); return; }
    const label = U.types[id].label;
    UI.Panels.dialog('<h3>删除「' + esc(label) + '」？</h3><p>删除以后器材架上就没有它了，不能撤销。</p><div class="btnrow"><button class="btn pri" data-mt-delok="' + id + '">删除</button><button class="btn" data-mt="manage">算了</button></div>');
  }

  function onClick(e) {
    const t = e.target, c = (s) => t.closest && t.closest(s), b = c('[data-mt]');
    if (b && b.dataset.mt === 'pack') { openPack(); return; }
    if (b && b.dataset.mt === 'manage') { renameId = null; openManage(); return; }
    if (b && b.dataset.mt === 'dopack') { doPack(); return; }
    const sp = c('[data-mt-swap]'); if (sp) { doSwap(sp.dataset.mtSwap); return; }
    const nm = c('[data-mt-name]'); if (nm) { const lab = doc.getElementById('mt-label'); if (lab) lab.value = nm.dataset.mtName; if (plan) plan.label = nm.dataset.mtName; return; }
    const rn = c('[data-mt-ren]'); if (rn) { renameId = renameId === rn.dataset.mtRen ? null : rn.dataset.mtRen; openManage(); return; }
    const ok = c('[data-mt-renok]'); if (ok) { const lab = doc.getElementById('mt-label'); if (MS.rename(ok.dataset.mtRenok, lab ? lab.value : '')) { regHow(ok.dataset.mtRenok); renameId = null; openManage(); UI.Panels.renderShelf(); UI.App.refresh(); } else openManage('名字不能是空的'); return; }
    const dl = c('[data-mt-del]'); if (dl) { del(dl.dataset.mtDel); return; }
    const dk = c('[data-mt-delok]'); if (dk) { MS.remove(dk.dataset.mtDelok); if (UI.Demo) delete UI.Demo[dk.dataset.mtDelok]; openManage(); UI.Panels.renderShelf(); return; }
  }
  function onChange(e) {
    const t = e.target; if (!plan) return;
    if (t.dataset.mtEnt !== undefined) { const ids = [...doc.querySelectorAll('[data-mt-ent]')].filter((x) => x.checked).map((x) => x.dataset.mtEnt); replan(ids); return; }
    if (t.dataset.mtIn !== undefined && plan.ins) { plan.ins[+t.dataset.mtIn].on = t.checked; return; }
    if (t.dataset.mtOut !== undefined && plan.outs) { plan.outs[+t.dataset.mtOut].on = t.checked; }
  }
  function bind() {
    Object.keys(U.MACRO_SPECS || {}).forEach(regHow);   // 页面上的脚本都读完了（UI.Howto 有了）：把已经登记的打包器材补上
    const d = doc.getElementById('dlg'); if (d) { d.addEventListener('click', onClick); d.addEventListener('change', onChange); }
    const sh = doc.getElementById('shelfbody'); if (sh) sh.addEventListener('click', onClick);
    const m = doc.getElementById('menu'); if (m) m.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-m]'); if (b && b.dataset.m === 'pack') openPack(); if (b && b.dataset.m === 'mytools') { renameId = null; openManage(); } });
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', bind); else bind();

  UI.MyTools = { shelfHtml, openPack, openManage, packHtml, doSwap, swapHtml };
})(typeof globalThis !== 'undefined' ? globalThis : window);
