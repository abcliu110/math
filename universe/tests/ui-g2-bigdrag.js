/* node tests/ui-g2-bigdrag.js —— 收尾 G2（2026-12-05）、补做 H2（2026-12-06）：大数拖动与低年级。真实鼠标：
 *  1. 圆：半径 3 一次拖到 30。拖的过程中每一帧：卡片不超过 U.kit.big.CARD_MAX、卡片在台面里、右边的算式在卡片里、把手在鼠标下面（图太大就整体缩一档，以把手为中心）；松手半径 30，面积 2826。
 *  2. 圆柱：高 3 一次往上拖到 40（往上缩），同样每一帧检查。
 *  3. 面积模型：13 × 7 拖到 30 × 20（每一帧同上），松手面积 600；再拖到 60 × 40（过了 30 × 20 以前把手落在鼠标后面），把手一直跟着鼠标。
 *  4. 低年级（2 年级 1 × 1 的题）：1 × 1、4 × 2、2 × 3 都有两把剪刀，每个能点的地方 ≥ 44 × 44；4 × 2 竖着切在 2、2 × 3 横着切在 1、4 × 2 再横着切在 1，结果对；1 × 1 拖剪刀切不开（长只有 1）。
 *  H2（2026-12-06）：卡片顶到台面边时不露出去（把手停在台面里，鼠标按住不动台面以卡片另一头为中心慢慢缩、数接着长；“把手跟手”只量没顶到边、不在动画里的帧），
 *    一次拖到（面积模型 30 × 20 → 60 × 40 不用松手再拖）；拖的时候标题不挪；换档有以把手为中心的缩放过渡（data-rescale-anim），鼠标停了也自己放完；
 *    1 × 1 拖剪刀提示“只有 1 格，切不开”；7 × 5、10 × 10、6 × 4 切满了每个把手 ≥ 44 × 44，10 × 10 真实鼠标挨着切在 3、4 再把 4 挪到 6。
 *  控制台 0 报错。设了环境变量 G2_SHOTS（一个目录）时把台面截图存进去（h2-*.png）。
 * 需要 playwright（NODE_PATH 指向它的 node_modules）。 */
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const url = 'file:///' + path.join(__dirname, '..', 'index.html').split(path.sep).join('/');
const SHOTS = process.env.G2_SHOTS || '';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ok   ' + m); } else { fail++; console.log('  FAIL ' + m); } };

(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url); await p.waitForTimeout(400);
  const closeDlg = () => p.evaluate(() => { if (UI.Panels.closeDialog) UI.Panels.closeDialog(); });
  const open = async (id) => {
    await p.waitForTimeout(300); await closeDlg();
    await p.evaluate((id) => { UI.App.openProblem(id, 'practice'); }, id); await p.waitForTimeout(300);
    await p.evaluate(() => {
      document.querySelectorAll('button').forEach((x) => { if (/^(知道了|跳过|先不猜|开始)$/.test(x.textContent.trim())) x.click(); });
      for (const k of Object.keys(UI.S.help || {})) UI.S.help[k] = false;
      if (UI.S.run) UI.S.run.armed = true;
      UI.Stage.render();
    });
    await p.waitForTimeout(300);
  };
  const setProps = async (type, props) => {
    await p.evaluate(([type, props]) => { const e = Object.values(UI.S.scene.entities).find((x) => x.type === type); Object.assign(e.props, props); UI.S.D = U.World.evaluate(UI.S.scene); UI.Stage.render(); }, [type, props]);
    await p.waitForTimeout(250);
  };
  const openWith = async (type, props) => {
    const id = await p.evaluate((type) => (U.problems.find((x) => { const E = Object.values(x.build().entities); return E.length === 1 && E[0].type === type && !(Number(x.grade) <= 2); }) || {}).id, type);
    await open(id); await setProps(type, props);
  };
  const ent = (type) => p.evaluate((type) => Object.assign({}, Object.values(UI.S.scene.entities).find((x) => x.type === type).props), type);
  const out = (type, port) => p.evaluate(([type, port]) => { const e = Object.values(UI.S.scene.entities).find((x) => x.type === type), v = UI.S.D[e.id].out[port]; return v ? U.Q.show(v.data) : null; }, [type, port]);
  const gripAt = (gid) => p.evaluate((gid) => { const g = document.querySelector('.card svg.bdy [data-grip="' + gid + '"]'); if (!g) return null; const r = g.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, gid);
  const shot = async (name) => { if (!SHOTS) return; await p.waitForTimeout(120); const st = await p.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }); await p.screenshot({ path: path.join(SHOTS, 'h2-' + name + '.png'), clip: st }); };   // 拍整个台面（拖着的时候卡片一直在重画，拍单张卡片拍不稳）
  // 这一帧：卡片多大（不算台面缩放）、在不在台面里、算式（data-lines，没有就是 svg 里所有文字）在不在卡片里；
  //   anim：正在换档动画（图以把手为中心缩放，2026-12-06 H2），k 是这一刻的倍数；edge：卡片顶到了台面边（离边不到 6 像素）；nm：标题在屏幕上的位置
  const frame = () => p.evaluate(() => {
    const c = document.querySelector('.card'), sv = c.querySelector('svg.bdy'), cr = c.getBoundingClientRect(), se = document.getElementById('stage'), st = se.getBoundingClientRect(), M = U.kit.big.CARD_MAX;
    const sb = st.bottom - UI.Layout.bottomReserve(se, UI.LAYOUT.BAR.fabGap);
    const k = sv.getBoundingClientRect().width / +sv.getAttribute('width');
    const texts = [...sv.querySelectorAll('[data-lines] text')].concat(sv.querySelector('[data-lines]') ? [] : [...sv.querySelectorAll('text')]);
    let outT = 0; for (const t of texts) { const r = t.getBoundingClientRect(); if (r.width && (r.left < cr.left - 1 || r.right > cr.right + 1 || r.top < cr.top - 1 || r.bottom > cr.bottom + 1)) outT++; }
    const an = sv.querySelector('[data-rescale-anim]'), ak = an ? +(/scale\(([\d.]+)\)/.exec(an.getAttribute('transform')) || [])[1] : 1, nm = c.querySelector('.hd .nm').getBoundingClientRect();
    const edge = cr.left < st.left + 6 || cr.right > st.right - 6 || cr.top < st.top + 6 || cr.bottom > sb - 6;
    const dg = UI.StageCtx.drag, held = !!(dg && dg.over > 1);   // held：界面这一下让把手停在鼠标后面（卡片再长就露出台面了，等台面缩）
    return { held, w: c.offsetWidth, h: c.offsetHeight, M, poke: Math.max(0, st.left - cr.left, cr.right - st.right, st.top - cr.top, cr.bottom - sb), inStage: cr.left >= st.left - 1 && cr.right <= st.right + 1 && cr.top >= st.top - 1 && cr.bottom <= sb + 1, outT, nT: texts.length, k, anim: !!an, ak, edge, nm: { x: nm.left, y: nm.top } };
  });
  // 按住把手往 (dx, dy) 一步一步挪，直到 key 过了 target。鼠标到了台面边上就停在那里等（2026-12-06 H2：卡片顶到台面边时把手停在台面里，台面以卡片另一头为中心慢慢缩小，
  //   数接着长），最多等 12 秒；每一帧量卡片、算式、把手离鼠标多远（卡片没顶到边、也不在换档动画里的帧才量）、标题挪了多少。
  //   然后一像素一像素回调到正好 target 再松手。一次拖不到就松手再拖，最多 tries 次（应该一次就到）
  const dragTo = async (type, gid, dx, dy, key, target, name, tries) => {
    const R = { worst: 0, maxW: 0, maxH: 0, outStage: 0, poke: 0, outT: 0, frames: 0, nT: 0, drags: 0, edgeFrames: 0, animFrames: 0, akMax: 1, akMin: 1, title: 0 };
    for (let t = 0; t < (tries || 1); t++) {
      const v0 = +(await ent(type))[key]; if (v0 === target) break;
      R.drags++;
      const sg = Math.sign(target - v0), ex = dx * sg, ey = dy * sg;
      const st = await p.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return { l: r.left + 6, r: r.right - 6, t: r.top + 6, b: r.bottom - UI.Layout.bottomReserve(document.getElementById('stage'), UI.LAYOUT.BAR.fabGap) - 6 }; });
      const g0 = await gripAt(gid); await p.mouse.move(g0.x, g0.y); await p.mouse.down();
      let mx = g0.x, my = g0.y, nm0 = null;
      const look = async () => {
        const f = await frame(), g = await gripAt(gid); R.frames++;
        if (!nm0) nm0 = f.nm; if (f.w < f.M[0] && f.h < f.M[1]) R.title = Math.max(R.title, Math.hypot(f.nm.x - nm0.x, f.nm.y - nm0.y));
        R.maxW = Math.max(R.maxW, f.w); R.maxH = Math.max(R.maxH, f.h); if (!f.inStage) R.outStage++; R.poke = Math.max(R.poke, f.poke); R.nT = Math.max(R.nT, f.nT);
        if (f.anim) { R.animFrames++; R.akMax = Math.max(R.akMax, f.ak); R.akMin = Math.min(R.akMin, f.ak); } else R.outT += f.outT;
        if (f.edge || f.held) R.edgeFrames++; if (!f.held && !f.anim) R.worst = Math.max(R.worst, dx ? Math.abs(g.x - mx) : Math.abs(g.y - my));
        if (process.env.G2_DEBUG) console.log('    ', key, (await ent(type))[key], Math.round(mx), Math.round(my), Math.round(g.x), Math.round(g.y), f.w, f.h, f.inStage, f.edge ? 'edge' : '', f.held ? 'held' : '', f.anim ? 'k=' + f.ak.toFixed(2) : '', await p.evaluate(() => { const c = document.querySelector('.card').getBoundingClientRect(), st = document.getElementById('stage').getBoundingClientRect(); return [UI.S.view.z.toFixed(3), Math.round(c.left), Math.round(c.right), Math.round(st.right)].join(' '); }));
      };
      const past = async () => sg * (+(await ent(type))[key] - target) >= 0;
      for (let i = 0, wait = 0; i < 400 && wait < 240 && !(await past()); i++) {
        const s = Math.min(1, ...[ex, ey].map((d, j) => (d ? Math.max(0, (d > 0 ? (j ? st.b - my : st.r - mx) : (j ? my - st.t : mx - st.l))) / Math.abs(d) : 1)));
        if (s <= 0) { wait++; await p.waitForTimeout(50); await look(); continue; }   // 鼠标到了台面边：按住不动，等台面缩、数接着长
        mx += ex * s; my += ey * s; await p.mouse.move(mx, my, { steps: 2 }); await p.waitForTimeout(40); await look();
      }
      // 到了：把手停在鼠标后面（顶着边）的话，先把鼠标挪回把手上（不然台面还在缩、数还在长），再一像素一像素回调
      if ((await frame()).held) { const g = await gripAt(gid); mx = dx ? g.x : mx; my = dy ? g.y : my; await p.mouse.move(mx, my, { steps: 3 }); await p.waitForTimeout(60); await look(); }
      for (let i = 0; i < 400; i++) { const v = +(await ent(type))[key]; if (v === target || !(await past())) break; mx -= Math.sign(ex); my -= Math.sign(ey); await p.mouse.move(mx, my); await p.waitForTimeout(30); await look(); }
      if (name && t === 0) await shot(name);
      await p.mouse.up(); await p.waitForTimeout(300);
    }
    R.M = await p.evaluate(() => U.kit.big.CARD_MAX); R.sizeOk = R.maxW <= R.M[0] && R.maxH <= R.M[1];
    return R;
  };
  const report = (r, m) => {
    ok(r.sizeOk, m + '：拖的 ' + r.frames + ' 帧里卡片最大 ' + r.maxW + '×' + r.maxH + '，不超过 ' + r.M.join('×'));
    ok(r.outStage === 0 && r.poke <= 1, m + '：卡片一直在台面里，顶到台面边也不露出去（出去了 ' + r.outStage + ' 帧，最多露 ' + Math.round(r.poke) + ' 像素）');
    ok(r.outT === 0 && r.nT > 0, m + '：算式一直在卡片里（' + r.nT + ' 行，出去 ' + r.outT + ' 次）');
    ok(r.worst <= 10, m + '：把手一直在鼠标下面（最多差 ' + r.worst.toFixed(1) + ' 像素；卡片顶到台面边、把手停在鼠标后面等台面缩的 ' + r.edgeFrames + ' 帧不算）');
  };

  console.log('1. 圆：半径 3 一次拖到 30');
  await openWith('circlebench', { mode: 0, r: 3 });
  let r = await dragTo('circlebench', 'r', 12, 0, 'r', 30, 'circle-drag', 3);
  report(r, '圆');
  ok(r.drags === 1, '圆：一次拖到（拖了 ' + r.drags + ' 次）');
  ok(r.title <= 6, '圆：拖的时候标题不跟着挪（卡片没长到 CARD_MAX 的帧里最多挪 ' + r.title.toFixed(1) + ' 像素）');
  const rc = r;
  let pr = await ent('circlebench');
  ok(pr.r === 30 && await out('circlebench', 'area') === '2826', '圆：松手半径 ' + pr.r + '，面积 ' + await out('circlebench', 'area') + '（3.14 × 30 × 30 = 2826）');
  const fz = await frame(); ok(fz.w <= fz.M[0] && fz.inStage, '圆：松手以后卡片 ' + fz.w + '×' + fz.h + '，在台面里'); await shot('circle-release');

  console.log('2. 圆柱：高 3 一次拖到 40');
  await openWith('circlebench', { mode: 2, r: 3, h: 3 });
  r = await dragTo('circlebench', 'h', 0, -12, 'h', 40, 'cylinder-drag', 3);
  report(r, '圆柱');
  // 换档的过渡（每 40 毫秒量一帧，200 毫秒的动画不一定每次都量到，圆和圆柱合起来看）
  ok(rc.animFrames + r.animFrames > 0 && Math.max(rc.akMax, r.akMax) > 1.05 && Math.max(rc.akMax, r.akMax) <= 2.001, '圆、圆柱：换档有过渡（' + (rc.animFrames + r.animFrames) + ' 帧在动画里，图最多从 ' + Math.max(rc.akMax, r.akMax).toFixed(2) + ' 倍缩回 1 倍）');
  ok(r.drags === 1, '圆柱：一次拖到（拖了 ' + r.drags + ' 次）');
  pr = await ent('circlebench'); ok(pr.h === 40 && await out('circlebench', 'vol') === '5652/5', '圆柱：松手高 ' + pr.h + '，体积 ' + await out('circlebench', 'vol') + '（3.14 × 3 × 3 × 40 = 1130.4）');

  console.log('3. 面积模型：13 × 7 拖到 30 × 20，再一次拖到 60 × 40');
  await openWith('areamodel', { mode: 0, w: 13, h: 7, vcuts: '', hcuts: '' });
  r = await dragTo('areamodel', 'w', 10, 0, 'w', 30, null, 3); report(r, '面积模型拖长');
  r = await dragTo('areamodel', 'h', 0, 10, 'h', 20, 'area-30x20', 3); report(r, '面积模型拖宽');
  pr = await ent('areamodel'); ok(pr.w === 30 && pr.h === 20 && await out('areamodel', 'area') === '600', '面积模型：松手 ' + pr.w + ' × ' + pr.h + ' = ' + await out('areamodel', 'area'));
  r = await dragTo('areamodel', 'w', 8, 0, 'w', 60, 'area-60', 3); report(r, '面积模型长拖过 30');
  ok(r.drags === 1, '面积模型：长 30 一次拖到 60，不用松手再拖（拖了 ' + r.drags + ' 次；顶到台面边 ' + r.edgeFrames + ' 帧，台面自己缩）');
  ok(r.title <= 6, '面积模型：拖的时候标题不跟着挪（卡片没长到 CARD_MAX 的帧里最多挪 ' + r.title.toFixed(1) + ' 像素）');
  r = await dragTo('areamodel', 'h', 0, 8, 'h', 40, null, 3); report(r, '面积模型宽拖过 20'); ok(r.drags === 1, '面积模型：宽 20 一次拖到 40（拖了 ' + r.drags + ' 次）');
  pr = await ent('areamodel'); ok(pr.w === 60 && pr.h === 40 && await out('areamodel', 'area') === '2400', '面积模型：松手 ' + pr.w + ' × ' + pr.h + ' = ' + await out('areamodel', 'area'));
  // 鼠标停下以后动画放得完（不靠鼠标动），大约 ANIM_MS 毫秒
  await setProps('areamodel', { w: 30, h: 20 });
  { const g = await gripAt('w'); await p.mouse.move(g.x, g.y); await p.mouse.down(); let x = g.x, seen = null;
    for (let i = 0; i < 30 && !seen; i++) { x += 6; await p.mouse.move(x, g.y); const f = await frame(); if (f.anim) seen = performance.now(); }
    let done = null; if (seen) for (let i = 0; i < 40; i++) { await p.waitForTimeout(25); if (!(await frame()).anim) { done = performance.now() - seen; break; } }
    await p.mouse.up(); await p.waitForTimeout(300);
    ok(seen && done !== null && done < 600, '面积模型：鼠标停下，换档动画自己放完（' + (done === null ? '没放完' : Math.round(done) + ' 毫秒') + '）'); }

  console.log('4. 低年级：小长方形也有剪刀');
  const reach = () => p.evaluate(() => {
    const out = [];
    document.querySelectorAll('.card svg.bdy .grip').forEach((el) => {
      const bb = el.getBoundingClientRect(), cx = bb.left + bb.width / 2, cy = bb.top + bb.height / 2;
      const mine = (x, y) => { const e = document.elementFromPoint(x, y); return !!e && (e === el || el.contains(e)); };
      const go = (dx, dy) => { let k = 0; while (k < 120 && mine(cx + dx * (k + 1), cy + dy * (k + 1))) k++; return k; };
      out.push({ id: el.getAttribute('data-grip'), w: go(-1, 0) + go(1, 0) + 1, h: go(0, -1) + go(0, 1) + 1 });
    });
    return out;
  });
  // 剪刀拖到长方形里第 k 格的线上（v：竖着，横坐标；h：横着，纵坐标），画布坐标 → 屏幕
  const cutTo = async (gid, k) => {
    const to = await p.evaluate(([gid, k]) => { const sv = document.querySelector('.card svg.bdy'), e = Object.values(UI.S.scene.entities).find((x) => x.type === 'areamodel'), w = U.types.areamodel.grips({ props: e.props, young: true }).find((g) => g.id === 'w'), cell = (w.x - 46) / e.props.w, r = sv.getBoundingClientRect(), s = r.width / +sv.getAttribute('width'); return gid[0] === 'v' ? { x: r.x + (46 + k * cell) * s, y: r.y + (44 + cell / 2) * s } : { x: r.x + (46 + cell / 2) * s, y: r.y + (44 + k * cell) * s }; }, [gid, k]);
    const g = await gripAt(gid); await p.mouse.move(g.x, g.y); await p.mouse.down(); await p.mouse.move((g.x + to.x) / 2, (g.y + to.y) / 2, { steps: 5 }); await p.mouse.move(to.x, to.y, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(250);
  };
  await open('g2-combo-multiply-core');
  for (const [w, h] of [[1, 1], [4, 2], [2, 3]]) {
    await setProps('areamodel', { w, h, vcuts: '', hcuts: '' });
    const rs = await reach(), ids = rs.map((x) => x.id), bad = rs.filter((x) => x.w < 44 || x.h < 44);
    ok(ids.includes('vnew') && ids.includes('hnew'), w + ' × ' + h + '：有两把剪刀（' + ids.join('、') + '）');
    ok(bad.length === 0, w + ' × ' + h + '：每个把手点得到的地方都 ≥ 44×44' + (bad.length ? '；不够：' + bad.map((x) => x.id + ' ' + x.w + '×' + x.h).join('、') : ''));
    if (w === 4) await shot('young-4x2');
  }
  await setProps('areamodel', { w: 1, h: 1, vcuts: '', hcuts: '' });
  await cutTo('vnew', 0.5); pr = await ent('areamodel');
  ok(pr.vcuts === '' && await out('areamodel', 'parts') === '1', '1 × 1：拖剪刀切不开（长只有 1），还是一块');
  await setProps('areamodel', { w: 4, h: 2, vcuts: '', hcuts: '' });
  await cutTo('vnew', 2); pr = await ent('areamodel');
  ok(pr.vcuts === '2' && await out('areamodel', 'parts') === '2' && await out('areamodel', 'area') === '8', '4 × 2：竖着切在 2，两块，面积 8（' + pr.vcuts + '）');
  await cutTo('hnew', 1); pr = await ent('areamodel');
  ok(pr.hcuts === '1' && await out('areamodel', 'parts') === '4', '4 × 2：再横着切在 1，四块（' + pr.hcuts + '）');
  const rs2 = (await reach()).filter((x) => x.w < 44 || x.h < 44); ok(rs2.length === 0, '4 × 2 切过以后：刀的把手、剪刀、长宽的把手都 ≥ 44×44' + (rs2.length ? '；不够：' + rs2.map((x) => x.id + ' ' + x.w + '×' + x.h).join('、') : ''));
  await shot('young-4x2-cut');
  await setProps('areamodel', { w: 2, h: 3, vcuts: '', hcuts: '' });
  await cutTo('hnew', 1); pr = await ent('areamodel');
  ok(pr.hcuts === '1' && await out('areamodel', 'parts') === '2' && await out('areamodel', 'area') === '6', '2 × 3：横着切在 1，两块，面积 6（' + pr.hcuts + '）');
  await cutTo('vnew', 1); pr = await ent('areamodel');
  ok(pr.vcuts === '1' && await out('areamodel', 'parts') === '4', '2 × 3：再竖着切在 1，四块（' + pr.vcuts + '）');
  // 2026-12-06（H2）：1 × 1 拖剪刀时说清楚为什么切不开
  await open('g2-combo-multiply-core');   // 上面切成四块题做完了，弹出的对话框会盖住卡片：重新打开
  await setProps('areamodel', { w: 1, h: 1, vcuts: '', hcuts: '' });
  for (const [gid, want] of [['vnew', '长只有 1 格，竖着切不开'], ['hnew', '宽只有 1 格，横着切不开']]) {
    const g = await gripAt(gid), to = await p.evaluate(() => { const sv = document.querySelector('.card svg.bdy'), r = sv.getBoundingClientRect(), s = r.width / +sv.getAttribute('width'); return { x: r.x + (46 + 22) * s, y: r.y + (44 + 22) * s }; });
    await p.mouse.move(g.x, g.y); await p.mouse.down(); await p.mouse.move((g.x + to.x) / 2, (g.y + to.y) / 2, { steps: 4 }); await p.mouse.move(to.x, to.y, { steps: 4 });
    const tip = await p.evaluate(() => { const t = document.getElementById('tip'); return t && t.style.display !== 'none' ? t.textContent : ''; });
    await p.mouse.up(); await p.waitForTimeout(250);
    ok(tip === want, '1 × 1：拖 ' + gid + ' 到长方形上，提示“' + tip + '”');
  }
  // 2026-12-06（H2）：长或宽 5 到 10 的低年级长方形也一格 44，相邻两刀的把手隔得开，真实鼠标每个都点得到
  for (const [w, h, vc, hc] of [[7, 5, '1,2,3,4,5,6', '1,2,3,4'], [10, 10, '1,2,3,4,5,6,7,8,9', '1,2,3,4,5,6,7,8,9'], [6, 4, '3,4', '1,2']]) {
    await setProps('areamodel', { w, h, vcuts: vc, hcuts: hc });
    const rs = await reach(), bad = rs.filter((x) => x.w < 44 || x.h < 44), f = await frame();
    ok(rs.length >= 4 && bad.length === 0, w + ' × ' + h + ' 切满（竖 ' + vc + '，横 ' + hc + '）：' + rs.length + ' 个把手每个点得到的地方都 ≥ 44×44' + (bad.length ? '；不够：' + bad.map((x) => x.id + ' ' + x.w + '×' + x.h).join('、') : ''));
    ok(f.inStage && f.w <= f.M[0] && f.h <= f.M[1], w + ' × ' + h + '：卡片 ' + f.w + '×' + f.h + ' 在台面里');
    if (w === 10) await shot('young-10x10-cuts');
  }
  await setProps('areamodel', { w: 10, h: 10, vcuts: '', hcuts: '' });
  await cutTo('vnew', 3); await cutTo('vnew', 4); pr = await ent('areamodel');
  ok(pr.vcuts === '3,4' && await out('areamodel', 'parts') === '3', '10 × 10：真实鼠标挨着切在 3、4，三块（' + pr.vcuts + '）');
  await cutTo('v1', 6); pr = await ent('areamodel');
  ok(pr.vcuts === '3,6', '10 × 10：拖着挪第二刀（4 → 6），没有拖错成第一刀（' + pr.vcuts + '）');

  ok(errs.length === 0, '控制台 0 报错' + (errs.length ? '：' + errs.slice(0, 3).join(' | ') : ''));
  await b.close();
  console.log('\n' + pass + ' 通过，' + fail + ' 失败');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
