/* node tests/ui-h5-compare.js —— 补“没做到”H5（2026-12-06）：图鉴与题。真实鼠标。
 *  1. 图鉴第一页追问（100 个头）：先 +10 五下、+1 八下凑到一次；从头再来，停 3.5 秒再一路直接拖把手到 58：认出“一下换到，像是先算好的”（plan 1）；
 *     从头再来，马上拖、拖过头到 70 又拖回 58：认出“拖着试出来”（seen 5、plan 0）；选“先算差几只，一下换到”：说“你说用了……，台上看起来是……拖着试出来”；
 *  2. 第三页追问（天平 3x + 12 = 30）：解出来，选“线段图”：卡片下面有“▶ 在台上放一台线段图，用它再做一次”，点了台上多一台线段图；
 *     拖线段图一段的长到 6（一共正好 30）：天平的比一比说“这次台上也用它做出来了”，研究本记“这次用的是“线段图”……”（alt 1、same 1）；
 *     改选“两架天平”，点按钮放一台两架天平：把下面一架拖到上面（代入）、两边拿走一样的东西、平分：圆盒 6，研究本记“这次用的是“两架天平”……”；
 *  3. 春游：直接开第 2 站，开头如实说“第 1 站还没做完……先用第 1 站的正确结果”；第 2 站把每辆拖成 10 人、换题离开，
 *     第 3 站开头说“第 2 站台上是每辆 10 人、6 辆车……还没对上”；回第 2 站做对（每辆 20 人、9 时 15 分），再开第 3 站：“从第 2 站带来（你在台上做出来的）：3 辆车”。
 *  截图存到环境变量 H5_SHOTS 的目录（h5-*.png）；全程不开属性面板、控制台 0 报错。 */
'use strict';
const path = require('path');
(async () => {
  const H = await require('./bench-harness.js')('swapbench');
  const p = H.p, SHOTS = process.env.H5_SHOTS || '';
  const shot = async (n) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'h5-' + n + '.png') }); };
  const idOf = (type) => p.evaluate((type) => { const e = Object.values(UI.S.scene.entities).find((x) => x.type === type); return e ? e.id : null; }, type);
  const outOf = (type, port) => p.evaluate(([type, port]) => { const e = Object.values(UI.S.scene.entities).find((x) => x.type === type), v = UI.S.D[e.id].out[port]; return v ? U.Q.show(v.data) : null; }, [type, port]);
  const propsOf = (type) => p.evaluate((type) => Object.assign({}, Object.values(UI.S.scene.entities).find((x) => x.type === type).props), type);
  const sel = async (type) => '.card[data-id="' + (await idOf(type)) + '"] svg.bdy';
  const cardText = async (type) => p.evaluate((s) => Array.from(document.querySelectorAll(s + ' text')).map((t) => t.textContent).join(''), await sel(type));
  const scr = async (type, x, y) => p.evaluate(([s, x, y]) => { const svg = document.querySelector(s), pt = svg.createSVGPoint(); pt.x = x; pt.y = y; const q = pt.matrixTransform(svg.getScreenCTM()); return { x: q.x, y: q.y }; }, [await sel(type), x, y]);
  const gripXY = async (type, gid) => p.evaluate(([s, gid]) => { const g = document.querySelector(s + ' [data-grip="' + gid + '"]'); if (!g) return null; const r = g.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, [await sel(type), gid]);
  // 按着把手，沿卡片坐标里的一串点拖过去再松手（每段几小步，像手拖的）
  const dragPath = async (type, gid, pts) => { await H.settle(); const g = await gripXY(type, gid); await p.mouse.move(g.x, g.y); await p.mouse.down(); for (const q of pts) { const s = await scr(type, q[0], q[1]); await p.mouse.move(s.x, s.y, { steps: 4 }); } await p.mouse.up(); await p.waitForTimeout(250); };
  const clickIn = async (type, text, n) => { await H.click(p.locator((await sel(type)) + ' g[data-pick-set]').filter({ hasText: text }).nth(n || 0)); await p.waitForTimeout(160); };
  // 新放的器材会自动展开“怎么玩”（和从器材架拖出来一样）：读过了，收起来免得盖住旁边的卡片
  const noHelp = async () => { await p.evaluate(() => { for (const k of Object.keys(UI.S.help || {})) UI.S.help[k] = false; UI.Stage.render(); }); await p.waitForTimeout(150); };
  const pid = () => p.evaluate(() => UI.S.problem && UI.S.problem.id);
  const bodyHas = (re) => p.evaluate((src) => new RegExp(src).test(document.body.textContent), re.source);
  // 换一换 100 个头：乙 k 个的格子中心（一排 20 个、一格 19 宽、十个一组中间空 6；一排 30 高）
  const at = (k) => [24 + (k % 20) * 19 + (k % 20 >= 10 ? 6 : 0) + 9, 186 + Math.floor(k / 20) * 30 + 6];

  console.log('1. 换一换比一比：先算好再一下拖到、拖着试出来，从台上的证据认');
  await H.open('gal-cr-100');
  for (let i = 0; i < 5; i++) await H.byTitle('一次把 10 个鸡换成兔');
  for (let i = 0; i < 8; i++) await H.byTitle('一次把 1 个鸡换成兔');
  H.ok(await H.out('runs') === '1' && await H.out('seen') === '2', '第 1 次：+10 五下、+1 八下凑到（十只十只）');
  await H.press('从头再来'); await p.waitForTimeout(3500);
  await dragPath('swapbench', 'k', [at(20), at(40), at(58)]);
  H.ok(await H.out('b') === '58' && await H.out('runs') === '2' && await H.out('seen') === '3' && await H.out('plan') === '1', '停 3.5 秒再一路直接拖到 58：认出“一下换到”，像是先算好的（plan 1）');
  H.ok(/台上看：一下换到，像是先算好的/.test(await H.text()), '研究本写“台上看：一下换到，像是先算好的”');
  await H.press('从头再来');
  await dragPath('swapbench', 'k', [at(30), at(60), at(70), at(64), at(58)]);
  H.ok(await H.out('b') === '58' && await H.out('runs') === '3' && await H.out('seen') === '5' && await H.out('plan') === '0', '马上拖、拖过头到 70 又拖回 58：认出“拖着试出来”（plan 0）');
  H.ok(/第 3 次凑到：用了 1 步（台上看：拖着试出来）/.test(await H.text()), '研究本写“台上看：拖着试出来”');
  await H.click(p.locator('.card svg.bdy [data-cmp="cway3"] [data-pick-set]')); await H.click(p.locator('.card svg.bdy [data-cmp="cwhy1"] [data-pick-set]')); await p.waitForTimeout(200);
  const t1 = (await H.text()).replace(/\|/g, '');
  H.ok(await H.out('same') === '1' && /你选的“先算差几只，一下换到”，台上也看得出来：第 2 次就是这样凑到的：拖之前停下来想了一会儿/.test(t1), '选“先算差几只，一下换到”：第 2 次看得出是先算好的');
  await shot('swap-plan');
  // 只留拖着试的那一次：再从头、再拖过头凑一次，选“一只一只换”看对不上时怎么说
  await H.click(p.locator('.card svg.bdy [data-cmp="cway1"] [data-pick-set]')); await p.waitForTimeout(200);
  H.ok(await H.out('same') === '0' && /台上看起来是“十只十只换”和“先算差几只，一下换到”和“拖着试出来”/.test((await H.text()).replace(/\|/g, '')), '选“一只一只换”：说“你说用了……，台上看起来是……拖着试出来”');
  await shot('swap-try');

  console.log('2. 天平题选“线段图”“两架天平”：在台上放出那一台，真的用它再做一次');
  await H.open('gal-hc-3');
  for (let i = 0; i < 12; i++) await H.click(p.locator((await sel('balancebench')) + ' g[data-pick-set]').filter({ has: p.locator('title', { hasText: /^两边同时减 1($|：)/ }) }).first());
  await H.click(p.locator((await sel('balancebench')) + ' g[data-pick-set]').filter({ has: p.locator('title', { hasText: /^两边同时除以同一个数($|：)/ }) }).first()); await p.waitForTimeout(200);
  H.ok(await outOf('balancebench', 'solved') === '6', '天平上解出来：x = 6');
  await H.click(p.locator('.card svg.bdy [data-cmp="cway1"] [data-pick-set]')); await H.click(p.locator('.card svg.bdy [data-cmp="cwhy2"] [data-pick-set]')); await p.waitForTimeout(200);
  H.ok(await p.locator((await sel('balancebench')) + ' [data-add-card]').count() === 1 && /在台上放一台线段图，用它再做一次/.test(await cardText('balancebench')), '选“线段图”：卡片下面有“▶ 在台上放一台线段图，用它再做一次”');
  await H.click(p.locator((await sel('balancebench')) + ' [data-add-card]')); await p.waitForTimeout(300); await noHelp();
  H.ok(!!(await idOf('tapebench')) && (await propsOf('tapebench')).na === '甲和乙' && /台上有线段图了/.test(await cardText('balancebench')), '点了：台上多一台线段图（甲和乙、丙），按钮换成“台上有线段图了：……”');
  H.ok(await p.evaluate(() => { const r = (id) => document.querySelector('.card[data-id="' + id + '"]').getBoundingClientRect(), E = Object.values(UI.S.scene.entities), a = r(E.find((e) => e.type === 'balancebench').id), b = r(E.find((e) => e.type === 'tapebench').id); return b.left >= a.right - 1 || b.top >= a.bottom - 1; }), '线段图放在天平旁边，不盖住天平');
  // 拖第一段的右端，一点一点拖到一段是 6
  for (let i = 0; i < 8 && (await propsOf('tapebench')).u !== 6; i++) {
    const u = (await propsOf('tapebench')).u, sc = await p.evaluate(() => { const e = Object.values(UI.S.scene.entities).find((x) => x.type === 'tapebench'); return U.TapeBench.scaleOf(U.TapeBench.model(Object.assign(U.defaultProps(U.types.tapebench, {}), e.props))); });
    const g = await gripXY('tapebench', 'u'), s0 = await scr('tapebench', 0, 0), s1 = await scr('tapebench', 100, 0), k = (s1.x - s0.x) / 100;
    await H.settle(); await p.mouse.move(g.x, g.y); await p.mouse.down(); await p.mouse.move(g.x + (6 - u) * sc * k, g.y, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(250);
  }
  H.ok((await propsOf('tapebench')).u === 6 && await outOf('tapebench', 'hit') === '1', '拖线段图一段的长到 6：一共正好 30');
  const tb = await cardText('balancebench');
  H.ok(await outOf('balancebench', 'alt') === '1' && await outOf('balancebench', 'same') === '1' && /这次用的是“线段图”：一段（丙）是 6/.test(tb) && /你选的“线段图”，这次台上也用它做出来了/.test(tb), '天平的研究本记“这次用的是“线段图”……”，比一比说这次台上也用它做出来了');
  await shot('alt-tape');
  await H.click(p.locator('.card svg.bdy [data-cmp="cway3"] [data-pick-set]')); await p.waitForTimeout(200);
  await H.click(p.locator((await sel('balancebench')) + ' [data-add-card]')); await p.waitForTimeout(300); await noHelp();
  H.ok(!!(await idOf('systembench')), '改选“两架天平”，点按钮：台上多一台两架天平');
  { await H.settle(); const g = await gripXY('systembench', 'b1'), t = await gripXY('systembench', 'b0'); await p.mouse.move(g.x, g.y); await p.mouse.down(); await p.mouse.move((g.x + t.x) / 2 + 20, (g.y + t.y + 30) / 2, { steps: 6 }); await p.mouse.move(t.x + 20, t.y + 30, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(250); }
  H.ok((await propsOf('systembench')).e0 === '3,0,12,0,0,30', '把下面一架（乙 = 丙 + 3）拖到上面：上面变成 3x + 12 = 30（代入）');
  await clickIn('systembench', '两边拿走一样的东西'); await clickIn('systembench', '平分');
  H.ok(await outOf('systembench', 'x') === '6', '两边拿走 12、平分：圆盒（丙）= 6');
  const ts = await cardText('balancebench');
  H.ok(await outOf('balancebench', 'alt') === '3' && await outOf('balancebench', 'same') === '1' && /这次用的是“两架天平”：圆盒（丙）= 6/.test(ts), '研究本记“这次用的是“两架天平”：圆盒（丙）= 6”');
  await shot('alt-system');

  console.log('3. 春游：下一站开头读上一站台面上做出来的数');
  await p.evaluate(() => U.TripProject.reset());
  await H.open('pr-trip-bus');
  H.ok(await bodyHas(/第 1 站还没做完.*先用第 1 站的正确结果：48 个同学、星期五出发/), '直接开第 2 站：开头如实说第 1 站还没做完，先用正确的数');
  await shot('trip-not-done');
  await dragPath('groupbench', 'g', [[300, 340], [220, 340]]);   // 分一分的把手：每份多 1 个往右 20 像素（卡片坐标；ui-gallery-tail.js 拖到 420 是 20）
  H.ok((await propsOf('groupbench')).g === 10, '第 2 站把每辆拖成 10 人（错的）：' + (await propsOf('groupbench')).g);
  await H.open('pr-trip-lunch');
  H.ok(await bodyHas(/第 2 站台上是每辆 10 人、6 辆车，还没对上.*先用第 2 站的正确结果：3 辆车/), '换到第 3 站：开头说第 2 站台上是每辆 10 人、6 辆车，还没对上，先用正确的数');
  await shot('trip-wrong');
  await H.open('pr-trip-bus');
  await dragPath('groupbench', 'g', [[300, 340], [420, 340]]);
  const C = [170, 190], R = 115, on = (deg) => [C[0] + R * Math.sin(deg * Math.PI / 180), C[1] - R * Math.cos(deg * Math.PI / 180)], arc = []; for (let d = 135; d <= 450; d += 15) arc.push(on(d));
  await dragPath('clockbench', 'min', arc);
  H.ok(await H.done('bus') && await H.done('time'), '回第 2 站做对：每辆 20 人要 3 辆、9 时 15 分到');
  H.ok(await H.until(() => !!document.querySelector('#dlg.open #dlg-nextlvl')), '做完弹报告，有“下一关 ▶”');
  await p.locator('#dlg.open #dlg-nextlvl').click(); await p.waitForTimeout(400);
  H.ok(await pid() === 'pr-trip-lunch' && await bodyHas(/第 1 站还没做完.*从第 2 站带来（你在台上做出来的）：3 辆车/), '第 3 站：第 2 站做出来的 3 辆车带过来了（第 1 站照旧如实说没做完）');
  H.ok(await p.evaluate(() => { const e = Object.values(UI.S.scene.entities).find((x) => x.type === 'moneybench'); return e.props.price === 435; }), '钱币台从 43 元 5 角开始');
  await shot('trip-carried');
  await p.evaluate(() => U.TripProject.reset());
  await H.end('补“没做到”H5（图鉴与题）');
})();
