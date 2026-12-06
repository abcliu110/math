/* node tests/ui-tail-drag.js —— 小尾巴 T1（2026-11-29）：拖动与画法。真实鼠标：
 *  1. 拖过档：圆（半径 8 一直拖到 20 以上）、三角形（小棒 18 一直拖到 40 以上）、面积推导（高 6 一直拖到 14 以上）一次拖完，
 *     拖着的时候把手一直在鼠标下面（卡片跟着长，往上、往左长的卡片往上、往左挪）；松手换档，卡片回到 CARD_MAX 以内。篱笆：拖圆点时圆点上下跟着鼠标。
 *  2. 天平：20 个盒子 999 个砝码、19 个盒子 998 个砝码，盘里的东西都在横梁下面、都在卡片里；6 个盒子 30 个砝码也一样；拖一块“100”出来，两边各少 100。
 *  3. 低年级：面积模型（1 × 1、长方形周长）、折纸、统计、积木、配对、推理表、枚举树，每个能点的地方真正点得到的范围 ≥ 44×44；面积模型真拖长、宽的把手。
 *  4. 盈亏：拖最后一人右边的把手，往右拖过三列多三人，对上了；拖着时把手跟着鼠标。
 *  5. 行程：时间条半小时一格，拖到 2.5 小时相遇（90 千米，每小时 20 和 16）。
 *  控制台 0 报错。设了环境变量 T1_SHOTS（一个目录）时把卡片截图存进去（t1-*.png）。
 * 需要 playwright（NODE_PATH 指向它的 node_modules）。 */
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const url = 'file:///' + path.join(__dirname, '..', 'index.html').split(path.sep).join('/');
const SHOTS = process.env.T1_SHOTS || '';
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
  const openWith = async (type, props) => {
    const id = await p.evaluate((type) => (U.problems.find((x) => { const E = Object.values(x.build().entities); return E.length === 1 && E[0].type === type && !(Number(x.grade) <= 2); }) || {}).id, type);
    await open(id);
    await p.evaluate(([type, props]) => { const e = Object.values(UI.S.scene.entities).find((x) => x.type === type); Object.assign(e.props, props); UI.S.D = U.World.evaluate(UI.S.scene); UI.Stage.render(); }, [type, props]);
    await p.waitForTimeout(250);
  };
  const ent = (type) => p.evaluate((type) => { const e = Object.values(UI.S.scene.entities).find((x) => x.type === type); return e ? Object.assign({}, e.props) : null; }, type);
  const out = (type, port) => p.evaluate(([type, port]) => { const e = Object.values(UI.S.scene.entities).find((x) => x.type === type), v = UI.S.D[e.id].out[port]; return v ? U.Q.show(v.data) : null; }, [type, port]);
  const text = () => p.evaluate(() => document.querySelector('.card svg.bdy').textContent);
  const gripAt = (gid) => p.evaluate((gid) => { const g = document.querySelector('.card svg.bdy [data-grip="' + gid + '"]'); if (!g) return null; const r = g.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, gid);
  const toScreen = (cx, cy) => p.evaluate(([cx, cy]) => { const sv = document.querySelector('.card svg.bdy'), r = sv.getBoundingClientRect(), k = r.width / +sv.getAttribute('width'); return { x: r.x + cx * k, y: r.y + cy * k }; }, [cx, cy]);
  const cardOk = async (m) => { const r = await p.evaluate(() => { const c = document.querySelector('.card'), M = U.kit.big.CARD_MAX; return { w: c.offsetWidth, h: c.offsetHeight, M }; }); ok(r.w <= r.M[0] && r.h <= r.M[1], m + '：卡片 ' + r.w + '×' + r.h + ' 不超过 ' + r.M.join('×')); };
  const shot = async (name) => { if (!SHOTS) return; await p.waitForTimeout(120); await p.locator('.card').first().screenshot({ path: path.join(SHOTS, 't1-' + name + '.png') }); };
  // 按住把手，一步一步挪 n 次（每次 dx、dy 屏幕像素），每一步量把手离鼠标多远；返回最远的那一次和中途卡片有没有长
  const follow = async (gid, dx, dy, n, name, axis, stop) => {   // stop = [器材, 属性, 值]：属性到了这个值就不再挪（2026-12-05 起过档时图缩一档，鼠标走得少，不停就拖到上限、鼠标跑到把手前面）
    const g0 = await gripAt(gid); await p.mouse.move(g0.x, g0.y); await p.mouse.down();
    let worst = 0, grew = false;
    const c0 = await p.evaluate(() => document.querySelector('.card').getBoundingClientRect().height);
    for (let i = 1; i <= n; i++) {
      const mx = g0.x + i * dx, my = g0.y + i * dy; await p.mouse.move(mx, my, { steps: 4 }); await p.waitForTimeout(60);
      // 2026-12-06（H2）：卡片再长就露出台面时界面让把手停在鼠标后面、等台面缩（UI.StageCtx.drag.over），这样的帧不量
      const held = await p.evaluate(() => { const d = UI.StageCtx.drag; return !!(d && d.over > 1); });
      const g = await gripAt(gid); if (!held) worst = Math.max(worst, axis === 'y' ? Math.abs(g.y - my) : axis === 'x' ? Math.abs(g.x - mx) : Math.hypot(g.x - mx, g.y - my));
      if (await p.evaluate((h) => document.querySelector('.card').getBoundingClientRect().height > h + 1, c0)) grew = true;
      if (stop && +(await ent(stop[0]))[stop[1]] >= stop[2]) break;
    }
    if (name) await shot(name);
    await p.mouse.up(); await p.waitForTimeout(250);
    return { worst, grew };
  };
  // 能点的地方真正点得到的范围（从中心往四边，elementFromPoint）
  const reachAll = () => p.evaluate(() => {
    const out = [];
    document.querySelectorAll('.card svg.bdy').forEach((svg) => svg.querySelectorAll('[data-pick-set],[data-pick-k],.grip').forEach((el) => {
      if (el.parentElement.closest('[data-pick-set],[data-pick-k],.grip')) return;
      const bb = el.getBoundingClientRect(), cx = bb.left + bb.width / 2, cy = bb.top + bb.height / 2;
      const mine = (x, y) => { const e = document.elementFromPoint(x, y); return !!e && (e === el || el.contains(e)); };
      const go = (dx, dy) => { let k = 0; while (k < 120 && mine(cx + dx * (k + 1), cy + dy * (k + 1))) k++; return k; };
      out.push({ w: go(-1, 0) + go(1, 0) + 1, h: go(0, -1) + go(0, 1) + 1, tip: ((el.querySelector('title') || {}).textContent || el.getAttribute('data-grip') || '').slice(0, 20) });
    }));
    return out;
  });

  console.log('1. 拖过档：一次拖完，把手跟着鼠标');
  await openWith('circlebench', { mode: 0, r: 8 });
  let f = await follow('r', 15, 0, 40, 'circle-drag', 'x', ['circlebench', 'r', 22]);
  let cp = await ent('circlebench');
  ok(cp.r > 20, '圆：半径 8 一次拖到 ' + cp.r + '（过了 10、20 两档）');
  ok(f.worst <= 8, '圆：拖着的时候把手一直在鼠标下面（最多差 ' + f.worst.toFixed(1) + ' 像素；2026-12-05 起过档时图以把手为中心缩一档，卡片不再跟着长）');
  ok(/数大了，图缩小画/.test(await text()), '圆：松手按新的档画（写着“数大了，图缩小画”）'); await cardOk('圆松手以后'); await shot('circle-release');
  await openWith('circlebench', { mode: 2, r: 3, h: 8 });
  f = await follow('h', 0, -15, 40, null, 'y', ['circlebench', 'h', 22]); cp = await ent('circlebench');
  ok(cp.h > 20 && f.worst <= 10, '圆柱：高 8 一次往上拖到 ' + cp.h + '，把手跟着鼠标（最多差 ' + f.worst.toFixed(1) + '）'); await cardOk('圆柱松手以后');

  await openWith('tribench', { mode: 0, a: 3, b: 4, c: 18 });
  f = await follow('c', 15, 0, 40, 'tri-drag', 'x', ['tribench', 'c', 40]); const tp = await ent('tribench');
  ok(tp.c >= 40, '三角形：小棒 c 从 18 一次拖到 ' + tp.c + '（以前最多拖到卡片右边 36）');
  ok(f.worst <= 10, '三角形：把手一直在鼠标下面（最多差 ' + f.worst.toFixed(1) + '）'); await cardOk('三角形松手以后');

  await openWith('areabench', { shape: 0, b: 10, h: 6, s: 2, step: 0 });
  f = await follow('h', 0, -15, 40, 'area-drag', 'y', ['areabench', 'h', 14]); const ap = await ent('areabench');
  ok(ap.h >= 14, '面积推导：高 6 一次拖到 ' + ap.h + '（以前最多 10，要松手再拖）');
  ok(f.worst <= 13, '面积推导（差的是取整：一步 24 像素，最多差半步）：把手一直在鼠标下面（最多差 ' + f.worst.toFixed(1) + '；2026-12-05 起过档时图缩一档，卡片不再往上长）');
  ok(/格子画小了/.test(await text()), '面积推导：松手换小一号的格子'); await cardOk('面积推导松手以后');
  await openWith('areabench', { shape: 3, P: 28, w: 4, tried: '' });
  f = await follow('w', 30, 0, 5, null, 'y'); const fp = await ent('areabench');
  ok(fp.w > 4 && f.worst <= 2, '篱笆：长拖到 ' + fp.w + '，圆点上下一直跟着鼠标（差 ' + f.worst.toFixed(1) + '）');

  console.log('2. 天平：砝码摞不过横梁');
  const panCheck = () => p.evaluate(() => {
    const sv = document.querySelector('.card svg.bdy');
    const beam = [...sv.querySelectorAll('line')].find((l) => l.getAttribute('stroke-width') === '6' && Math.min(+l.getAttribute('y1'), +l.getAttribute('y2')) < 120);
    const bx1 = +beam.getAttribute('x1'), by1 = +beam.getAttribute('y1'), bx2 = +beam.getAttribute('x2'), by2 = +beam.getAttribute('y2'), cx = (bx1 + bx2) / 2;
    const vb = sv.viewBox.baseVal, things = [...sv.querySelectorAll('[data-hund],[data-ten]')].concat([...sv.querySelectorAll('rect')].filter((r) => { const y = +r.getAttribute('y'); return y > 20 && y < 230 && !r.closest('[data-hund],[data-ten]') && !r.closest('.grip'); }));
    let worst = 1e9, outside = 0;
    for (const t of things) {
      const bb = t.getBBox(), beamY = bb.x + bb.width / 2 < cx ? by1 : by2;
      worst = Math.min(worst, bb.y - beamY);
      if (bb.x < vb.x || bb.y < vb.y || bb.x + bb.width > vb.x + vb.width || bb.y + bb.height > vb.y + vb.height) outside++;
    }
    return { worst, outside, n: things.length };
  });
  await openWith('balancebench', { lx: 20, lc: 999, rx: 19, rc: 998, x0: 0, steps: '', sync: true });
  let pc = await panCheck();
  ok(pc.n > 20 && pc.worst > 0 && pc.outside === 0, '20 个盒子 999 个砝码：' + pc.n + ' 样东西都在横梁下面（最近的离横梁 ' + pc.worst.toFixed(1) + '）、都在卡片里');
  await shot('balance-max'); await cardOk('天平 999');
  const lh = await gripAt('lh'), outB = await toScreen(600, 230);
  await p.mouse.move(lh.x, lh.y); await p.mouse.down(); await p.mouse.move((lh.x + outB.x) / 2, (lh.y + outB.y) / 2, { steps: 6 }); await p.mouse.move(outB.x, outB.y, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(250);
  const bp = await ent('balancebench');
  ok(bp.lc === 899 && bp.rc === 898, '拖一块“100”出来：两边各少 100（' + bp.lc + '、' + bp.rc + '）');
  await openWith('balancebench', { lx: 6, lc: 30, rx: 0, rc: 29, x0: 0, steps: '' });
  pc = await panCheck();
  ok(pc.worst > 0 && pc.outside === 0, '6 个盒子 30 个砝码：一个一个画的砝码也不过横梁（离横梁 ' + pc.worst.toFixed(1) + '）'); await shot('balance-30');

  console.log('3. 低年级：点击区都 ≥ 44×44');
  for (const id of ['g2-combo-multiply-core', 'g1-rect-perimeter-core', 'g2-fold-offset-trap', 'g2-data-mode-core', 'g1-solid-edges-core', 'match-pairs', 'deduce-who', 'enum-L1']) {
    await open(id);
    const rs = await reachAll(), bad = rs.filter((r) => r.w < 44 || r.h < 44);
    ok(rs.length > 0 && bad.length === 0, id + '：' + rs.length + ' 个能点的地方都 ≥ 44×44' + (bad.length ? '；不够的：' + bad.map((r) => r.tip + ' ' + r.w + '×' + r.h).join('、') : ''));
    if (id === 'g2-combo-multiply-core') await shot('young-areamodel');
  }
  await open('g2-combo-multiply-core');
  ok(await p.locator('.card svg.bdy [data-grip="vnew"]').count() === 1, '2 年级 1 × 1 的小长方形：格子画大，剪刀放在右上外面（2026-12-05 起；以前不放）');
  await open('g1-rect-perimeter-core');
  ok(await p.locator('.card svg.bdy [data-grip="vnew"]').count() === 1, '1 年级 6 × 4 的长方形：剪刀挪开了照样有');
  const ty = await p.evaluate(() => Object.values(UI.S.scene.entities).find((x) => x.type === 'areamodel').props);
  const gw = await gripAt('w'); await p.mouse.move(gw.x, gw.y); await p.mouse.down(); await p.mouse.move(gw.x + 60, gw.y, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(250);
  const gh = await gripAt('h'); await p.mouse.move(gh.x, gh.y); await p.mouse.down(); await p.mouse.move(gh.x, gh.y + 40, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(250);
  const ty2 = await ent('areamodel');
  ok(ty2.w > ty.w && ty2.h > ty.h, '1 年级长方形：真拖长的把手（右上）和宽的把手（左下），长 ' + ty.w + ' → ' + ty2.w + '，宽 ' + ty.h + ' → ' + ty2.h);

  console.log('4. 盈亏：拖人数');
  await openWith('surplusbench', { a: 5, r1: 3, b: 7, r2: -5, n: 1 });
  const cw = 44 * (await p.evaluate(() => { const sv = document.querySelector('.card svg.bdy'); return sv.getBoundingClientRect().width / +sv.getAttribute('width'); }));
  f = await follow('n', cw, 0, 3, 'surplus-drag', 'x');
  const sp = await ent('surplusbench');
  ok(sp.n === 4 && await out('surplusbench', 'match') === '1', '往右拖过三列：1 人 → ' + sp.n + ' 人，两种分法对上了');
  ok(f.worst <= 3, '拖着的时候把手跟着鼠标（差 ' + f.worst.toFixed(1) + '）');
  f = await follow('n', -cw, 0, 2, null, 'x');
  ok((await ent('surplusbench')).n === 2, '往左拖两列：少两人');

  console.log('5. 行程：半小时');
  await openWith('travelbench', { len: 90, pa: 0, va: 20, da: 0, pb: 90, vb: 16, db: 1, t: 0, tmax: 10, solo: false, lock: false, tu: '小时', half: false });
  ok(/半小时一格/.test(await text()), '时间条写着“半小时一格”');
  const tg = await gripAt('t'), t25 = await toScreen(50 + 2.5 * 29, 240);
  await p.mouse.move(tg.x, tg.y); await p.mouse.down(); await p.mouse.move(t25.x, t25.y, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(250);
  const vp = await ent('travelbench');
  ok(vp.t === 2 && vp.half === true && await out('travelbench', 't') === '5/2' && await out('travelbench', 'gap') === '0', '拖到 2.5 小时：t = 2 再加半小时，两人相距 0（碰上了）');
  ok(/时间：2\.5 小时/.test(await text()), '图上写“时间：2.5 小时”'); await shot('travel-half');
  const t3 = await toScreen(50 + 3 * 29, 240), tg2 = await gripAt('t');
  await p.mouse.move(tg2.x, tg2.y); await p.mouse.down(); await p.mouse.move(t3.x, t3.y, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(250);
  const vp3 = await ent('travelbench');
  ok(vp3.t === 3 && vp3.half === false, '再拖到 3 小时：整数，不加半小时');

  ok(errs.length === 0, '控制台 0 报错' + (errs.length ? '：' + errs[0] : ''));
  console.log('\n小尾巴 T1：' + pass + ' 通过，' + fail + ' 失败');
  await b.close(); process.exit(fail ? 1 : 0);
})();
