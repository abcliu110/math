/* node tests/ui-g2-bigdrag.js —— 收尾 G2（2026-12-05）：大数拖动与低年级。真实鼠标：
 *  1. 圆：半径 3 一次拖到 30。拖的过程中每一帧：卡片不超过 U.kit.big.CARD_MAX、卡片在台面里、右边的算式在卡片里、把手在鼠标下面（图太大就整体缩一档，以把手为中心）；松手半径 30，面积 2826。
 *  2. 圆柱：高 3 一次往上拖到 40（往上缩），同样每一帧检查。
 *  3. 面积模型：13 × 7 拖到 30 × 20（每一帧同上），松手面积 600；再拖到 60 × 40（过了 30 × 20 以前把手落在鼠标后面），把手一直跟着鼠标。
 *  4. 低年级（2 年级 1 × 1 的题）：1 × 1、4 × 2、2 × 3 都有两把剪刀，每个能点的地方 ≥ 44 × 44；4 × 2 竖着切在 2、2 × 3 横着切在 1、4 × 2 再横着切在 1，结果对；1 × 1 拖剪刀切不开（长只有 1）。
 *  控制台 0 报错。设了环境变量 G2_SHOTS（一个目录）时把卡片截图存进去（g2-*.png）。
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
  const shot = async (name) => { if (!SHOTS) return; await p.waitForTimeout(120); await p.locator('.card').first().screenshot({ path: path.join(SHOTS, 'g2-' + name + '.png') }); };
  // 这一帧：卡片多大（不算台面缩放）、在不在台面里、算式（data-lines，没有就是 svg 里所有文字）在不在卡片里
  const frame = () => p.evaluate(() => {
    const c = document.querySelector('.card'), sv = c.querySelector('svg.bdy'), cr = c.getBoundingClientRect(), st = document.getElementById('stage').getBoundingClientRect(), M = U.kit.big.CARD_MAX;
    const k = sv.getBoundingClientRect().width / +sv.getAttribute('width');
    const texts = [...sv.querySelectorAll('[data-lines] text')].concat(sv.querySelector('[data-lines]') ? [] : [...sv.querySelectorAll('text')]);
    let outT = 0; for (const t of texts) { const r = t.getBoundingClientRect(); if (r.width && (r.left < cr.left - 1 || r.right > cr.right + 1 || r.top < cr.top - 1 || r.bottom > cr.bottom + 1)) outT++; }
    return { w: c.offsetWidth, h: c.offsetHeight, M, poke: Math.max(0, st.left - cr.left, cr.right - st.right, st.top - cr.top, cr.bottom - st.bottom), inStage: cr.left >= st.left - 1 && cr.right <= st.right + 1 && cr.top >= st.top - 1 && cr.bottom <= st.bottom + 1, outT, nT: texts.length, k };
  });
  // 按住把手往 (dx, dy) 一步一步挪，直到 key 过了 target（鼠标到台面边上就停）。鼠标离台面边不到 60 像素时（把手外侧还有一截图和卡片边，台面一次拖动最多缩到 0.6 倍）只记卡片露出去多少，不算“出了台面”；每一帧量卡片、算式、把手离鼠标多远。
  //   然后一像素一像素回调到正好 target 再松手。一次拖不到（鼠标到了台面边上）就松手再拖，最多 tries 次（松手后台面重新适应）
  const dragTo = async (type, gid, dx, dy, key, target, name, tries) => {
    const R = { worst: 0, maxW: 0, maxH: 0, outStage: 0, outT: 0, frames: 0, nT: 0, drags: 0 };
    for (let t = 0; t < (tries || 1); t++) {
      const v0 = +(await ent(type))[key]; if (v0 === target) break;
      R.drags++;
      const sg = Math.sign(target - v0), ex = dx * sg, ey = dy * sg;
      const st = await p.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return { l: r.left + 6, r: r.right - 6, t: r.top + 6, b: r.bottom - UI.Layout.bottomReserve(document.getElementById('stage'), UI.LAYOUT.BAR.fabGap) - 6 }; });
      const inside = (x, y) => x >= st.l && x <= st.r && y >= st.t && y <= st.b;
      const g0 = await gripAt(gid); await p.mouse.move(g0.x, g0.y); await p.mouse.down();
      let mx = g0.x, my = g0.y;
      const look = async () => {
        const f = await frame(), g = await gripAt(gid); R.frames++;
        R.maxW = Math.max(R.maxW, f.w); R.maxH = Math.max(R.maxH, f.h); const near = mx < st.l + 54 || mx > st.r - 54 || my < st.t + 54 || my > st.b - 54; if (!f.inStage && !near) R.outStage++; if (near) R.poke = Math.max(R.poke || 0, f.poke); R.outT += f.outT; R.nT = Math.max(R.nT, f.nT);
        R.worst = Math.max(R.worst, dx ? Math.abs(g.x - mx) : Math.abs(g.y - my));
        if (process.env.G2_DEBUG) console.log('    ', key, (await ent(type))[key], Math.round(mx), Math.round(my), Math.round(g.x), Math.round(g.y), f.w, f.h, f.inStage, await p.evaluate(() => { const c = document.querySelector('.card').getBoundingClientRect(), st = document.getElementById('stage').getBoundingClientRect(); return [UI.S.view.z.toFixed(3), Math.round(c.left), Math.round(c.right), Math.round(st.right)].join(' '); }));
      };
      const past = async () => sg * (+(await ent(type))[key] - target) >= 0;
      for (let i = 0; i < 200 && !(await past()); i++) { const s = Math.min(1, ...[ex, ey].map((d, j) => (d ? Math.max(0, (d > 0 ? (j ? st.b - my : st.r - mx) : (j ? my - st.t : mx - st.l))) / Math.abs(d) : 1))); if (s <= 0) break; mx += ex * s; my += ey * s; await p.mouse.move(mx, my, { steps: 2 }); await p.waitForTimeout(40); await look(); }
      for (let i = 0; i < 80; i++) { const v = +(await ent(type))[key]; if (v === target || !(await past())) break; const nx = mx - Math.sign(ex), ny = my - Math.sign(ey); mx = nx; my = ny; await p.mouse.move(mx, my); await p.waitForTimeout(30); await look(); }
      if (name && t === 0) await shot(name);
      await p.mouse.up(); await p.waitForTimeout(300);
    }
    R.M = await p.evaluate(() => U.kit.big.CARD_MAX); R.sizeOk = R.maxW <= R.M[0] && R.maxH <= R.M[1];
    return R;
  };
  const report = (r, m) => {
    ok(r.sizeOk, m + '：拖的 ' + r.frames + ' 帧里卡片最大 ' + r.maxW + '×' + r.maxH + '，不超过 ' + r.M.join('×'));
    ok(r.outStage === 0, m + '：卡片一直在台面里（出去了 ' + r.outStage + ' 帧）');
    ok(!(r.poke > 60), m + '：鼠标顶到台面边上时卡片最多露出去 ' + Math.round(r.poke || 0) + ' 像素（≤ 60，松手就回来）');
    ok(r.outT === 0 && r.nT > 0, m + '：算式一直在卡片里（' + r.nT + ' 行，出去 ' + r.outT + ' 次）');
  };

  console.log('1. 圆：半径 3 一次拖到 30');
  await openWith('circlebench', { mode: 0, r: 3 });
  let r = await dragTo('circlebench', 'r', 12, 0, 'r', 30, 'circle-drag', 3);
  report(r, '圆');
  ok(r.worst <= 10, '圆：把手一直在鼠标下面（最多差 ' + r.worst.toFixed(1) + ' 像素）');
  let pr = await ent('circlebench');
  ok(pr.r === 30 && await out('circlebench', 'area') === '2826', '圆：松手半径 ' + pr.r + '，面积 ' + await out('circlebench', 'area') + '（3.14 × 30 × 30 = 2826）');
  const fz = await frame(); ok(fz.w <= fz.M[0] && fz.inStage, '圆：松手以后卡片 ' + fz.w + '×' + fz.h + '，在台面里'); await shot('circle-release');

  console.log('2. 圆柱：高 3 一次拖到 40');
  await openWith('circlebench', { mode: 2, r: 3, h: 3 });
  r = await dragTo('circlebench', 'h', 0, -12, 'h', 40, 'cylinder-drag', 3);
  report(r, '圆柱'); ok(r.worst <= 10, '圆柱：把手一直在鼠标下面（最多差 ' + r.worst.toFixed(1) + '）');
  pr = await ent('circlebench'); ok(pr.h === 40 && await out('circlebench', 'vol') === '5652/5', '圆柱：松手高 ' + pr.h + '，体积 ' + await out('circlebench', 'vol') + '（3.14 × 3 × 3 × 40 = 1130.4）');

  console.log('3. 面积模型：13 × 7 拖到 30 × 20，再到 60 × 40');
  await openWith('areamodel', { mode: 0, w: 13, h: 7, vcuts: '', hcuts: '' });
  r = await dragTo('areamodel', 'w', 10, 0, 'w', 30, null, 3); report(r, '面积模型拖长'); ok(r.worst <= 10, '面积模型拖长：把手跟着鼠标（最多差 ' + r.worst.toFixed(1) + '）');
  r = await dragTo('areamodel', 'h', 0, 10, 'h', 20, 'area-30x20', 3); report(r, '面积模型拖宽'); ok(r.worst <= 10, '面积模型拖宽：把手跟着鼠标（最多差 ' + r.worst.toFixed(1) + '）');
  pr = await ent('areamodel'); ok(pr.w === 30 && pr.h === 20 && await out('areamodel', 'area') === '600', '面积模型：松手 ' + pr.w + ' × ' + pr.h + ' = ' + await out('areamodel', 'area'));
  r = await dragTo('areamodel', 'w', 8, 0, 'w', 60, 'area-60', 5); report(r, '面积模型拖过 30（拖了 ' + r.drags + ' 次）');
  ok(r.worst <= 10, '面积模型：长拖过 30 把手不落在鼠标后面（最多差 ' + r.worst.toFixed(1) + '，以前图跟着缩）');
  r = await dragTo('areamodel', 'h', 0, 8, 'h', 40, null, 5); report(r, '面积模型宽拖过 20'); ok(r.worst <= 10, '面积模型：宽拖过 20 把手跟着鼠标（最多差 ' + r.worst.toFixed(1) + '）');
  pr = await ent('areamodel'); ok(pr.w === 60 && pr.h === 40 && await out('areamodel', 'area') === '2400', '面积模型：松手 ' + pr.w + ' × ' + pr.h + ' = ' + await out('areamodel', 'area'));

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
    const to = await p.evaluate(([gid, k]) => { const sv = document.querySelector('.card svg.bdy'), e = Object.values(UI.S.scene.entities).find((x) => x.type === 'areamodel'), w = U.types.areamodel.grips({ props: e.props, young: true }).find((g) => g.id === 'w'), cell = (w.x - 46) / e.props.w, r = sv.getBoundingClientRect(), s = r.width / +sv.getAttribute('width'); return gid === 'vnew' ? { x: r.x + (46 + k * cell) * s, y: r.y + (44 + cell / 2) * s } : { x: r.x + (46 + cell / 2) * s, y: r.y + (44 + k * cell) * s }; }, [gid, k]);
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

  ok(errs.length === 0, '控制台 0 报错' + (errs.length ? '：' + errs.slice(0, 3).join(' | ') : ''));
  await b.close();
  console.log('\n' + pass + ' 通过，' + fail + ' 失败');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
