/* node tests/ui-h6-balloon.js —— 天平认减号：气球（2026-12-06，H6，docs/essence-forms.md 第十一节）：真实鼠标。
 *  1. 3(x − 2) = 9（ef4-brk-minus-9）：台上四块（天平也在），天平左盘 3 个袋子、每袋 1 个盒子 2 个气球，托盘里有气球；
 *     点天平的袋子 → 四块都是 3x − 6 = 9（步骤“去括号”）；从托盘拖一个砝码进左盘 → 一个气球被抵掉，四块 3x − 5 = 10（两边同时加 1）；
 *     从托盘拖一个气球进右盘 → 两边同时减 1，撤销；点“两边各放 5 个砝码” → 3x = 15；“两边都平分成 3 份” → 四块一起解出 x = 5。
 *  2. 袋子画小时：6 袋每袋 3 个盒子 30 个砝码、袋子旁边 25 个：袋子里的盒子在卡片上至少 12 像素；点在袋子外面、点击区里面（离袋子 1 像素多）也能打开。
 *  全程没打开属性面板；控制台 0 报错。SHOT_DIR 有值时存截图（h6-*.png）。需要 playwright（NODE_PATH 指向它的 node_modules）。 */
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const url = 'file:///' + path.join(__dirname, '..', 'index.html').split(path.sep).join('/');
const SP = process.env.SHOT_DIR;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ok   ' + m); } else { fail++; console.log('  FAIL ' + m); } };

(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url); await p.waitForTimeout(500);
  const closeDlg = () => p.evaluate(() => { if (UI.Panels.closeDialog) UI.Panels.closeDialog(); });
  const shot = async (n) => { if (SP) { await closeDlg(); await p.waitForTimeout(150); await p.screenshot({ path: path.join(SP, n) }); } };
  const open = async (id) => {
    await p.waitForTimeout(300); await closeDlg();
    await p.evaluate((id) => { UI.App.openProblem(id, 'practice'); }, id); await p.waitForTimeout(300);
    await p.evaluate(() => {
      document.querySelectorAll('button').forEach((x) => { if (/^(知道了|跳过|先不猜|开始)$/.test(x.textContent.trim())) x.click(); });
      for (const k of Object.keys(UI.S.help || {})) UI.S.help[k] = false;
      if (UI.S.run) UI.S.run.armed = true;
      UI.Stage.render();
    });
    await closeDlg(); await p.waitForTimeout(250);
  };
  const idOf = (role) => p.evaluate((r) => (Object.values(UI.S.scene.entities).find((x) => x.role === r) || {}).id, role);
  const balId = () => p.evaluate(() => (Object.values(UI.S.scene.entities).find((x) => x.type === 'balancebench') || {}).id);
  const out = async (role, port) => p.evaluate(([id, port]) => { const v = UI.S.D[id].out[port]; return v ? U.Q.show(v.data) : null; }, [await idOf(role), port]);
  const st = async (role) => p.evaluate((id) => { const e = UI.S.scene.entities[id], s = U.Forms.norm('lineq', U.Forms.adapterOf('lineq', e.type).toState(e.props, {})); return [s.k, s.a, s.b, s.e, s.m, s.c, s.d].join(','); }, await idOf(role));
  const sameAll = async (v) => { for (const r of ['b', 'e', 't', 'n']) if ((await st(r)) !== v) return false; return true; };
  const lastLog = () => p.evaluate(() => { const g = (UI.S.scene.groups || [])[0], l = g && g.log[g.log.length - 1]; return l ? { label: l.label, by: UI.S.scene.entities[l.by].role, n: g.log.length } : { n: 0 }; });
  const click = async (loc) => { await closeDlg(); try { await loc.click({ timeout: 2500 }); } catch (e) { await closeDlg(); await loc.click(); } await p.waitForTimeout(250); };
  const card = (id) => '.card[data-id="' + id + '"] svg.bdy';
  const press = async (id, label) => click(p.locator(card(id) + ' g[data-pick-set]').filter({ hasText: label }).first());
  const undo = async () => { await closeDlg(); await p.keyboard.press('Control+z'); await p.waitForTimeout(300); };
  // 卡片坐标 → 屏幕坐标
  const scr = (id, x, y) => p.evaluate(([id, x, y]) => { const sv = document.querySelector('.card[data-id="' + id + '"] svg.bdy'), r = sv.getBoundingClientRect(), k = r.width / +sv.getAttribute('width'); return { x: r.x + x * k, y: r.y + y * k, k }; }, [id, x, y]);
  const gripAt = (id, gid) => p.evaluate(([id, gid]) => { const g = document.querySelector('.card[data-id="' + id + '"] svg.bdy [data-grip="' + gid + '"]'); if (!g) return null; const r = g.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, [id, gid]);
  const dragTo = async (id, gid, cx, cy) => {
    await closeDlg();
    const g = await gripAt(id, gid); if (!g) return false;
    const t = await scr(id, cx, cy);
    await p.mouse.move(g.x, g.y); await p.mouse.down(); await p.mouse.move((g.x + t.x) / 2, (g.y + t.y) / 2, { steps: 6 }); await p.mouse.move(t.x, t.y, { steps: 6 });
    await p.waitForTimeout(120);
    const mid = await p.evaluate((id) => { const sv = document.querySelector('.card[data-id="' + id + '"] svg.bdy'); return sv ? sv.textContent : ''; }, id);
    await p.mouse.up(); await p.waitForTimeout(350);
    return mid;
  };
  const bp = async () => p.evaluate((id) => Object.assign({}, UI.S.scene.entities[id].props), await balId());

  console.log('1. 3(x − 2) = 9：天平用气球进组');
  await open('ef4-brk-minus-9');
  const B = await balId();
  ok(await p.locator('.card').count() === 4 && !!B, '台上四块：天平、式子、线段图、数轴');
  ok(await sameAll('3,1,-2,0,1,0,9'), '开场四块都是 3(x − 2) = 9');
  { const q = await bp(); ok(q.bags === 3 && q.bx === 1 && q.bc === -2 && q.ups === true, '天平左盘 3 个袋子，每袋 1 个盒子 2 个气球'); }
  ok(await p.locator(card(B) + ' [data-bag] [data-balloon]').count() === 6 && await p.locator(card(B) + ' [data-tray-balloon]').count() === 1, '袋子里画了 6 个气球，托盘里有一个气球');
  ok(await p.evaluate((id) => document.querySelector('.card[data-id="' + id + '"] svg.bdy').textContent.includes('3(x − 2) = 9'), B), '天平下面写着 3(x − 2) = 9');
  await shot('h6-balloon-start.png');
  await click(p.locator(card(B) + ' g[data-bag="1"]').first());
  ok(await sameAll('1,3,-6,0,1,0,9'), '点天平的袋子：四块都是 3x − 6 = 9');
  { const l = await lastLog(); ok(l.label === '去括号：3 乘括号里的每一项' && l.by === 'b', '步骤记“去括号”（在天平上做的）'); }
  ok(await p.locator(card(B) + ' [data-balloon]').count() === 7, '左盘倒出 6 个气球（加托盘里 1 个）');
  await shot('h6-balloon-open.png');
  // 从托盘拖一个砝码进左盘：两边各加 1，左盘的一个气球被抵掉
  const pan = await p.evaluate((id) => { const s = U.BalanceBench.st(UI.S.scene.entities[id].props), g = U.BalanceBench.geo(s); return { L: g.L, R: g.R }; }, B);
  const mid = await dragTo(B, 'sw', pan.L.x, pan.L.y - 40);
  ok(/一个砝码抵掉一个气球/.test(mid) && /3x − 6 \+ 1 = 9 \+ 1/.test(mid), '拖着砝码进盘时：写“3x − 6 + 1 = 9 + 1”“一个砝码抵掉一个气球”');
  ok(await sameAll('1,3,-5,0,1,0,10'), '松手：四块都是 3x − 5 = 10');
  { const l = await lastLog(); ok(l.label === '两边同时加 1' && l.by === 'b', '步骤记“两边同时加 1”'); }
  // 托盘里的气球拖进右盘：两边各挂一个（两边同时减 1），再撤销
  const mid2 = await dragTo(B, 'su', pan.R.x, pan.R.y - 40);
  ok(/挂上 1 个气球/.test(mid2), '拖着气球时：写“两边同时挂上 1 个气球”');
  ok(await sameAll('1,3,-6,0,1,0,9') && (await lastLog()).label === '两边同时减 1', '松手：两边同时减 1，四块 3x − 6 = 9');
  await undo();
  ok(await sameAll('1,3,-5,0,1,0,10'), '撤销：四块回到 3x − 5 = 10');
  await press(B, '两边各放 5 个砝码');
  ok(await sameAll('1,3,0,0,1,0,15') && (await lastLog()).label === '两边同时加 5', '“两边各放 5 个砝码”：气球都抵掉了，四块 3x = 15');
  ok(await p.locator(card(B) + ' [data-balloon]').count() === 1, '盘里没有气球了（托盘里还有一个）');
  await press(B, '两边都平分成 3 份');
  ok(await out('e', 'solved') === '5' && await out('b', 'solved') === '5', '“两边都平分成 3 份”：四块一起解出 x = 5');
  await shot('h6-balloon-done.png');

  console.log('2. 袋子画小时也点得到');
  await open('bb-3x45-165');
  await p.evaluate(() => { const e = Object.values(UI.S.scene.entities).find((x) => x.type === 'balancebench'); Object.assign(e.props, { lx: 0, rx: 0, steps: '', x0: 1, bags: 6, bx: 3, bc: 30, lc: 25, rc: 223 }); UI.S.D = U.World.evaluate(UI.S.scene); UI.Stage.render(); });
  await p.waitForTimeout(200);
  const B2 = await balId();
  const m = await p.evaluate((id) => {
    const sv = document.querySelector('.card[data-id="' + id + '"] svg.bdy'), k = sv.getBoundingClientRect().width / +sv.getAttribute('width');
    const boxes = [...sv.querySelectorAll('[data-bag] > rect')].filter((r) => r.getAttribute('fill') === '#f5c26b').map((r) => +r.getAttribute('width') * k);
    const bag = sv.querySelectorAll('[data-bag] > rect')[0], br = bag.getBoundingClientRect(), hit = sv.querySelector('[data-bag-hit] rect').getBoundingClientRect();
    return { box: Math.min(...boxes), k, bag: { x: br.x, y: br.y, w: br.width, h: br.height }, hit: { x: hit.x, y: hit.y, w: hit.width, h: hit.height } };
  }, B2);
  ok(m.box >= 12 * m.k - 0.5, '袋子里的盒子在卡片上 ' + (m.box / m.k).toFixed(0) + ' 像素（至少 12；以前最小 8）');
  ok(m.hit.w >= 44 * m.k - 0.5 && m.hit.h >= 44 * m.k - 0.5, '袋子的点击区 ' + Math.round(m.hit.w / m.k) + ' × ' + Math.round(m.hit.h / m.k) + '（至少 44 × 44）');
  await shot('h6-bags-small.png');
  // 点在袋子画出来的框外面、点击区里面
  const px = m.bag.x + m.bag.w / 2, py = m.hit.h > m.bag.h + 4 ? m.bag.y - 2 : m.bag.y + m.bag.h / 2;
  await closeDlg(); await p.mouse.click(px, py); await p.waitForTimeout(300);
  { const q = await bp(); ok(q.bags === 0 && q.lx === 18 && q.lc === 205, '点在袋子框外 2 像素（点击区里）：袋子打开了，18x + 205 = 223'); }

  ok(!(await p.evaluate(() => !!document.querySelector('.propPanel:not([hidden]), .props-panel.open'))), '全程没打开属性面板');
  ok(errs.length === 0, '控制台 0 报错' + (errs.length ? '：' + errs.slice(0, 3).join(' | ') : ''));
  await b.close();
  console.log('\n' + pass + ' 通过，' + fail + ' 失败');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
