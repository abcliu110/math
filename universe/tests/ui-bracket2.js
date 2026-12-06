/* node tests/ui-bracket2.js —— 括号的更多写法、数轴起点的把手、天平袋子多、两架天平砝码放大（2026-12-05，G3，docs/essence-forms.md 第十节）：真实鼠标。
 *  1. 2(x + 3) + 1 = 15（ef4-brk-out-15）：四块开场一致；天平上把袋子旁边那 1 个砝码拖出来（两边一起动）→ 另外三块都是 2(x + 3) = 14；
 *     线段图“两条都平分成 2 份留一份”→ 四块 x + 3 = 7；数轴拖上面的落点往左 3 格 → 四块一起解出 x = 4。
 *  2. 3(x + 2) = 2(x + 5)（ef4-brk-both）：点天平右盘的袋子 → 另外三块右边去括号；式子上点左边的括号、“去括号：只乘 x”→ 四块一起不平、步骤栏写“漏乘”；撤销；
 *     “去括号：3 乘进去”→ 四块 3x + 6 = 2x + 10；线段图两次“两条都剪掉一段 x”、数轴落点往左 6 格 → 解出 x = 4，天平也是。
 *  3. 2(x − 3) = 8（ef3-brk-minus）：台上只有三块（没有天平）；式子“去括号：2 乘进去”→ 线段图画出剪掉的一截、数轴画出往回跳；线段图“两条都接上 6”、数轴“两边 ÷ 2”→ 解出 x = 7。
 *  4. 天平左盘 6 袋、每袋 30 个砝码（还有袋子旁边放 25 个、每袋 3 个盒子的）：袋子和砝码都在盘的上方、不高过横梁、不出卡片；点一个袋子打开以后也一样。
 *  5. 两架天平按块画：一个砝码在卡片上 10 像素（以前 7）。
 *  6. 数轴“两边各走”起点的竖条把手不盖住刻度“0”；1024 × 768 四种样子时竖条在屏幕上至少 14 像素；当成低年级的题时点击区至少 44 像素。
 *  全程没打开属性面板；控制台 0 报错。SHOT_DIR 有值时存截图（g3-*.png）。需要 playwright（NODE_PATH 指向它的 node_modules）。 */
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
  const props = async (role) => p.evaluate((id) => Object.assign({}, UI.S.scene.entities[id].props), await idOf(role));
  const out = async (role, port) => p.evaluate(([id, port]) => { const v = UI.S.D[id].out[port]; return v ? U.Q.show(v.data) : null; }, [await idOf(role), port]);
  // 每一块读出来的等式（联动组的适配器），写成 k,a,b,e,m,c,d
  const st = async (role) => p.evaluate((id) => { const e = UI.S.scene.entities[id], s = U.Forms.norm('lineq', U.Forms.adapterOf('lineq', e.type).toState(e.props, {})); return [s.k, s.a, s.b, s.e, s.m, s.c, s.d].join(','); }, await idOf(role));
  const sameAll = async (roles, v) => { for (const r of roles) if ((await st(r)) !== v) return false; return true; };
  const lastLog = () => p.evaluate(() => { const g = (UI.S.scene.groups || [])[0], l = g && g.log[g.log.length - 1]; return l ? { label: l.label, rule: l.rule, by: UI.S.scene.entities[l.by].role, n: g.log.length } : { n: 0 }; });
  const click = async (loc) => { await closeDlg(); try { await loc.click({ timeout: 2500 }); } catch (e) { await closeDlg(); await loc.click(); } await p.waitForTimeout(220); };
  const press = async (role, label) => click(p.locator('.card[data-id="' + (await idOf(role)) + '"] svg.bdy g[data-pick-set]').filter({ hasText: label }).first());
  // 点式子里的一项（已经点中、按钮已经出来了就不再点：再点一下是取消）
  const pickTerm = async (role, term, btn) => { const id = await idOf(role); if (!(await p.locator('.card[data-id="' + id + '"] svg.bdy g[data-pick-set]').filter({ hasText: btn }).count())) await press(role, term); };
  const undo = async () => { await closeDlg(); await p.keyboard.press('Control+z'); await p.waitForTimeout(300); };
  const k = async (role) => p.evaluate((id) => { const sv = document.querySelector('.card[data-id="' + id + '"] svg.bdy'); return sv.getBoundingClientRect().width / +sv.getAttribute('width'); }, await idOf(role));
  const gripAt = async (role, gid) => p.evaluate(([id, gid]) => { const g = document.querySelector('.card[data-id="' + id + '"] svg.bdy [data-grip="' + gid + '"]'); if (!g) return null; const r = g.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, [await idOf(role), gid]);
  const dragGrip = async (role, gid, dx, dy) => {
    await closeDlg();
    const g = await gripAt(role, gid), s = await k(role), x1 = g.x + dx * s, y1 = g.y + (dy || 0) * s;
    await p.mouse.move(g.x, g.y); await p.mouse.down(); await p.mouse.move((g.x + x1) / 2, (g.y + y1) / 2, { steps: 6 }); await p.mouse.move(x1, y1, { steps: 6 });
    await p.mouse.up(); await p.waitForTimeout(300);
  };
  const nlU = async () => p.evaluate((id) => U.NumLineBench.eqModel(UI.S.scene.entities[id].props).u, await idOf('n'));
  const has = async (role, sel) => p.evaluate(([id, sel]) => !!document.querySelector('.card[data-id="' + id + '"] svg.bdy ' + sel), [await idOf(role), sel]);
  const four = ['b', 'e', 't', 'n'];

  console.log('1. 2(x + 3) + 1 = 15：括号外面还有一个数');
  await open('ef4-brk-out-15');
  ok(await sameAll(four, '2,1,3,1,1,0,15'), '开场四块都是 2(x + 3) + 1 = 15');
  ok(await has('t', '[data-tail]') && await has('b', '[data-bag]'), '线段图几组后面接了一截 1，天平画了袋子');
  await shot('g3-out15-start.png');
  await dragGrip('b', 'lw', 0, 120);   // 把袋子旁边那 1 个砝码往下拖出盘（两边一起动：右盘也拿走 1 个）
  ok(await sameAll(four, '2,1,3,0,1,0,14'), '天平拖走袋子旁边的砝码：四块都是 2(x + 3) = 14');
  { const l = await lastLog(); ok(l.label === '两边同时减 1' && l.by === 'b', '步骤记“两边同时减 1（在天平上做的）”'); }
  await press('t', '两条都平分成 2 份留一份');
  ok(await sameAll(four, '1,1,3,0,1,0,7'), '线段图两条都平分成 2 份：四块都是 x + 3 = 7');
  await dragGrip('n', 'L', -3 * (await nlU()));
  ok(await out('e', 'solved') === '4' && await out('b', 'solved') === '4', '数轴落点往左 3 格：四块一起解出 x = 4');
  await shot('g3-out15-done.png');

  console.log('2. 3(x + 2) = 2(x + 5)：两边都有括号');
  await open('ef4-brk-both');
  ok(await sameAll(four, '3,1,2,0,2,1,5'), '开场四块都是 3(x + 2) = 2(x + 5)');
  ok(await has('b', '[data-bag="R"]') && await has('t', '[data-bracket="R2"]'), '天平右盘有袋子，线段图下面一条是两组');
  await shot('g3-both-start.png');
  await click(p.locator('.card[data-id="' + (await idOf('b')) + '"] svg.bdy g[data-bag="R"]').first());
  ok(await sameAll(four, '3,1,2,0,1,2,10'), '点天平右盘的袋子：四块右边都去括号，3(x + 2) = 2x + 10');
  { const l = await lastLog(); ok(l.label === '右边去括号：2 乘括号里的每一项' && l.rule === 'alg.expand' && l.by === 'b', '步骤记“右边去括号”（在天平上做的）'); }
  await press('e', '3(x + 2)'); await press('e', '去括号：只乘 x');
  ok(await out('e', 'okn') === '0' && await out('b', 'okn') === '0' && (await lastLog()).rule === 'balance.lone', '式子上“去括号：只乘 x”：四块一起不平');
  ok(await p.evaluate(() => /漏乘 2/.test((document.querySelector('.stepbar') || {}).textContent || '')), '步骤栏写“漏乘 2”');
  await shot('g3-both-bad.png');
  await undo();
  ok(await sameAll(four, '3,1,2,0,1,2,10'), '撤销：四块一起回来');
  await pickTerm('e', '3(x + 2)', '去括号：3 乘进去'); await press('e', '去括号：3 乘进去');
  ok(await sameAll(four, '1,3,6,0,1,2,10'), '“去括号：3 乘进去”：四块都是 3x + 6 = 2x + 10');
  await press('t', '两条都剪掉一段 x'); await press('t', '两条都剪掉一段 x');
  ok(await sameAll(four, '1,1,6,0,1,0,10'), '线段图两次“两条都剪掉一段 x”：x + 6 = 10');
  await dragGrip('n', 'L', -6 * (await nlU()));
  ok(await out('e', 'solved') === '4' && await out('b', 'solved') === '4', '数轴落点往左 6 格：解出 x = 4，天平也是');
  await shot('g3-both-done.png');

  console.log('3. 2(x − 3) = 8：括号里是减号（没有天平）');
  await open('ef3-brk-minus');
  ok(await p.locator('.card').count() === 3 && !(await idOf('b')), '台上三块：式子、线段图、数轴（天平放不出“少 3 个砝码”）');
  ok(await sameAll(['e', 't', 'n'], '2,1,-3,0,1,0,8'), '开场三块都是 2(x − 3) = 8');
  await press('e', '2(x − 3)'); await press('e', '去括号：只乘 x');
  ok(await out('e', 'okn') === '0' && (await lastLog()).label === '去括号只乘了 x，漏乘 −3', '“只乘 x”：2x − 3 ≠ 8，步骤记“漏乘 −3”');
  await undo();
  await pickTerm('e', '2(x − 3)', '去括号：2 乘进去'); await press('e', '去括号：2 乘进去');
  ok(await sameAll(['e', 't', 'n'], '1,2,-6,0,1,0,8'), '去括号：三块都是 2x − 6 = 8');
  ok(await has('t', '[data-minus]') && await has('n', '[data-back]'), '线段图画出剪掉的那一截，数轴画出往回跳');
  await shot('g3-minus-open.png');
  await press('t', '两条都接上 6');
  ok(await sameAll(['e', 't', 'n'], '1,2,0,0,1,0,14'), '线段图“两条都接上 6”：2x = 14');
  await press('n', '两边 ÷ 2');
  ok(await out('e', 'solved') === '7', '数轴“两边 ÷ 2”：解出 x = 7');
  await shot('g3-minus-done.png');

  console.log('4. 天平：袋子很多');
  const openBal = async (pr) => {
    await open('bb-3x45-165');
    await p.evaluate((pr) => { const e = Object.values(UI.S.scene.entities).find((x) => x.type === 'balancebench'); Object.assign(e.props, { lx: 0, rx: 0, steps: '', x0: 1 }, pr); UI.S.D = U.World.evaluate(UI.S.scene); UI.Stage.render(); }, pr);
    await p.waitForTimeout(200);
  };
  // 盘里每样东西（卡片坐标）：不高过那一头的横梁、不出盘；屏幕上都在卡片里
  const fits = () => p.evaluate(() => {
    const e = Object.values(UI.S.scene.entities).find((x) => x.type === 'balancebench'), B = U.BalanceBench, s = B.st(e.props), g = B.geo(s);
    const sv = document.querySelector('.card[data-id="' + e.id + '"] svg.bdy'), card = sv.closest('.card').getBoundingClientRect(), k = sv.getBoundingClientRect().width / +sv.getAttribute('width');
    const rs = [...sv.querySelectorAll('[data-bag] > rect, [data-ten] > rect, [data-hund] > rect')].map((r) => ({ x: +r.getAttribute('x'), y: +r.getAttribute('y'), w: +r.getAttribute('width'), sr: r.getBoundingClientRect() }));
    const bad = rs.filter((r) => r.y < g.L.y + 20).filter((r) => { const pan = r.x < 220 ? g.L : g.R, beam = r.x < 220 ? g.beamL.y : g.beamR.y; return r.y < beam + 2 || r.x < pan.x - 91 || r.x + r.w > pan.x + 91 || r.sr.left < card.left || r.sr.right > card.right || r.sr.top < card.top; });
    const bags = [...sv.querySelectorAll('[data-bag] > rect')].map((r) => +r.getAttribute('height'));
    return { n: rs.length, bad: bad.length, bagH: bags.length ? Math.min(...bags) * k : 0 };
  });
  for (const [pr, nm] of [[{ bags: 6, bx: 1, bc: 30, lc: 0, rc: 186 }, '6 袋每袋 1 个盒子 30 个砝码'], [{ bags: 6, bx: 3, bc: 30, lc: 0, rc: 198 }, '6 袋每袋 3 个盒子 30 个砝码'], [{ bags: 6, bx: 1, bc: 30, lc: 25, rc: 211 }, '6 袋每袋 30 个，袋子旁边还有 25 个']]) {
    await openBal(pr);
    const f = await fits();
    ok(f.n > 6 && f.bad === 0, nm + '：' + f.n + ' 样东西都在盘上方、不高过横梁、不出卡片');
    if (pr.lc === 0 && pr.bx === 1) {
      await shot('g3-bags-6x30.png');
      await click(p.locator('.card svg.bdy g[data-bag="1"]').first());
      const q = await props('b').catch(() => null) || await p.evaluate(() => Object.assign({}, Object.values(UI.S.scene.entities).find((x) => x.type === 'balancebench').props));
      const f2 = await fits();
      ok(q.bags === 0 && q.lx === 6 && q.lc === 180 && f2.bad === 0, '点一个袋子打开：6x + 180 = 186，盘里的东西还都放得下');
      await shot('g3-bags-open.png');
    }
  }

  console.log('5. 两架天平按块画');
  await open('bb-3x45-165');
  const sysId = await p.evaluate(() => (U.problems.find((x) => { const E = Object.values(x.build().entities); return E.length === 1 && E[0].type === 'systembench'; }) || {}).id);
  await open(sysId);
  await p.evaluate(() => { const e = Object.values(UI.S.scene.entities).find((x) => x.type === 'systembench'); Object.assign(e.props, { e0: '1,1,0,0,0,35', e1: '2,4,10,0,0,104', x0: 23, y0: 12, steps: 0, refused: 0, msg: '' }); UI.S.D = U.World.evaluate(UI.S.scene); UI.Stage.render(); });
  await p.waitForTimeout(200);
  const ones = await p.evaluate(() => { const sv = document.querySelector('.card svg.bdy'); return [...sv.querySelectorAll('rect')].filter((r) => r.getAttribute('fill') === '#9fb7d9' && !r.closest('[data-ten],[data-hund]') && r.getAttribute('width') === r.getAttribute('height') && +r.getAttribute('y') < 360).map((r) => +r.getAttribute('width')); });
  const tens = await p.evaluate(() => [...document.querySelectorAll('.card svg.bdy [data-ten] > rect')].map((r) => [+r.getAttribute('width'), +r.getAttribute('height')]));
  ok(ones.length > 0 && Math.min(...ones) >= 10, '一个砝码 ' + Math.min(...ones) + ' 像素（以前 7）');
  ok(tens.length > 0 && tens.every(([w, h]) => w >= 6 && h >= 20), '10 个一条画成 6 × 20');
  await p.locator('.card').first().screenshot({ path: SP ? path.join(SP, 'g3-system-big.png') : path.join(require('os').tmpdir(), 'g3-system-big.png') });

  console.log('6. 数轴起点的把手不盖住“0”');
  await p.setViewportSize({ width: 1024, height: 768 }); await p.waitForTimeout(300);
  await open('ef4-x5-12');
  const g0 = async () => p.evaluate((id) => {
    const sv = document.querySelector('.card[data-id="' + id + '"] svg.bdy'), g = sv.querySelector('[data-grip="L0"]'); if (!g) return null;
    const mark = g.querySelector('rect:not(.yg-hit)').getBoundingClientRect(), hit = g.querySelector('.yg-hit');
    const zero = [...sv.querySelectorAll('text')].filter((t) => t.textContent === '0').map((t) => t.getBoundingClientRect()).find((r) => Math.abs(r.left + r.width / 2 - (mark.left + mark.width / 2)) < 12 && r.top > mark.top);
    const ov = zero ? !(mark.bottom <= zero.top || mark.top >= zero.bottom || mark.right <= zero.left || mark.left >= zero.right) : null;
    const hr = hit ? hit.getBoundingClientRect() : null;
    return { h: mark.height, ov, zero: !!zero, hw: hr ? Math.round(hr.width) : 0, hh: hr ? Math.round(hr.height) : 0 };
  }, await idOf('n'));
  // 1024 × 768 时数轴可能是缩成小图的那一台：点它放大，看得见把手
  await click(p.locator('.card[data-id="' + (await idOf('n')) + '"]').first()); await p.waitForTimeout(300);
  const r0 = await g0();
  ok(r0 && r0.zero && r0.ov === false, '起点的竖条不盖住刻度“0”');
  ok(r0 && r0.h >= 14, '1024 × 768：竖条在屏幕上 ' + (r0 && Math.round(r0.h)) + ' 像素（至少 14）');
  await shot('g3-numline-start.png');
  await p.evaluate(() => { UI.S.problem = Object.assign({}, UI.S.problem, { grade: 2 }); UI.Stage.render(); }); await p.setViewportSize({ width: 1024, height: 767 }); await p.waitForTimeout(500);   // 台面一变（窗口大小）低年级帮手就重新加点击区
  const r1 = await g0();
  ok(r1 && r1.ov === false && Math.min(r1.hw, r1.hh) >= 44, '当成低年级的题：起点把手的点击区 ' + (r1 && r1.hw + '×' + r1.hh) + '（至少 44），竖条还是不盖住“0”');

  ok(!(await p.evaluate(() => !!document.querySelector('.propPanel:not([hidden]), .props-panel.open'))), '全程没打开属性面板');
  ok(errs.length === 0, '控制台 0 报错' + (errs.length ? '：' + errs.slice(0, 3).join(' | ') : ''));
  await b.close();
  console.log('\n' + pass + ' 通过，' + fail + ' 失败');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
