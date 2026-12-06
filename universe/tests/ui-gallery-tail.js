/* node tests/ui-gallery-tail.js —— 收尾一轮 G5（2026-12-05）：图鉴的“比一比”认出实际做法、春游连成一个项目、老上限放开。真实鼠标。
 *  1. 图鉴第一页追问（100 个头）：“+10”5 下、“+1”8 下凑到，研究本写“台上看起来是‘十只十只换’”；从头再来，拖把手一下到 58（“一下换到”）；
 *     “我选”点“一只一只换”：台面说“你说用了……，台上看起来是……”；改选“先算差几只，一下换到”：说台上也看得出来；
 *  2. 第三页追问（天平 3x + 12 = 30）：拿走 12 个砝码、平分，比一比那一行写“台上看起来是‘方程（天平）’……也就是分步算式”；选“线段图”说“你说用了……”；
 *  3. 春游三站：第 1 站（盈亏、日历）做完，报告里点“下一关 ▶”到第 2 站；第 2 站真的拖分一分的把手到每辆 20 人、沿钟面拖分针 55 分钟：3 辆车、9 时 15 分；
 *     “下一关 ▶”到第 3 站：拖双数轴的点到 9 袋（36 元），钱币台点 5 角、1 元、5 元：找 6 元 5 角；开头写着从前两站带来的数；
 *  4. 老上限：连一连拖滑条一次改到 20 个；集合圈 30 个全拖进重叠的地方（10 个一块）；零对 −96 ÷ 12 点“每份发一个”8 下；
 *     因数公因数 96 和 72（点格子试）、标题不和标签页叠；摸球 6 种颜色每种摸 1 个卡住，选“摸 7 个”；换一换十个一条点一条是“换这一条”。
 *  截图存到环境变量 G5_SHOTS 的目录（g5-*.png）；全程不开属性面板、控制台 0 报错。 */
'use strict';
const path = require('path');
(async () => {
  const H = await require('./bench-harness.js')('swapbench');
  const p = H.p, SHOTS = process.env.G5_SHOTS || '';
  const shot = async (n) => { if (SHOTS) { await p.screenshot({ path: path.join(SHOTS, 'g5-' + n + '.png') }); } };
  const idOf = (type) => p.evaluate((type) => Object.values(UI.S.scene.entities).find((e) => e.type === type).id, type);
  const outOf = (type, port) => p.evaluate(([type, port]) => { const e = Object.values(UI.S.scene.entities).find((x) => x.type === type), v = UI.S.D[e.id].out[port]; return v ? U.Q.show(v.data) : null; }, [type, port]);
  const propsOf = (type) => p.evaluate((type) => Object.assign({}, Object.values(UI.S.scene.entities).find((x) => x.type === type).props), type);
  const cardText = async (type) => p.evaluate((id) => Array.from(document.querySelectorAll('.card[data-id="' + id + '"] svg.bdy text')).map((t) => t.textContent).join('|'), await idOf(type));
  const sel = async (type) => '.card[data-id="' + (await idOf(type)) + '"] svg.bdy';
  const scr = async (type, x, y) => p.evaluate(([s, x, y]) => { const svg = document.querySelector(s), pt = svg.createSVGPoint(); pt.x = x; pt.y = y; const q = pt.matrixTransform(svg.getScreenCTM()); return { x: q.x, y: q.y }; }, [await sel(type), x, y]);
  const gripXY = async (type, gid) => p.evaluate(([s, gid]) => { const g = document.querySelector(s + ' [data-grip="' + gid + '"]'); if (!g) return null; const r = g.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, [await sel(type), gid]);
  const dragGrip = async (type, gid, path2) => { await H.settle(); const g = await gripXY(type, gid); await p.mouse.move(g.x, g.y); await p.mouse.down(); for (const q of path2) { const s = await scr(type, q[0], q[1]); await p.mouse.move(s.x, s.y, { steps: 3 }); } await p.mouse.up(); await p.waitForTimeout(220); };
  const clickIn = async (type, title) => { await H.click(p.locator((await sel(type)) + ' g[data-pick-set]').filter({ has: p.locator('title', { hasText: new RegExp('^' + title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|：)') }) }).first()); await p.waitForTimeout(140); };
  const place = async (type, props) => { await H.settle(); await p.evaluate(([type, props]) => { UI.App.openFree(); UI.App.act({ t: 'clear' }); UI.App.act({ t: 'add', type, x: 60, y: 40, props }); for (const k of Object.keys(UI.S.help || {})) UI.S.help[k] = false; UI.Stage.fit(); UI.Stage.render(); }, [type, props]); await p.waitForTimeout(250); };
  const nextStop = async () => { const ok = await H.until(() => !!document.querySelector('#dlg.open #dlg-nextlvl')); if (!ok) return false; await p.locator('#dlg.open #dlg-nextlvl').click(); await p.waitForTimeout(400); await p.evaluate(() => { document.querySelectorAll('button').forEach((x) => { if (/^(知道了|跳过|先不猜|开始)$/.test(x.textContent.trim())) x.click(); }); for (const k of Object.keys(UI.S.help || {})) UI.S.help[k] = false; if (UI.S.run) UI.S.run.armed = true; UI.Stage.render(); }); await p.waitForTimeout(200); return true; };
  const pid = () => p.evaluate(() => UI.S.problem && UI.S.problem.id);

  console.log('1. 第一页追问：台面认出每次是怎么换的');
  await H.open('gal-cr-100');
  for (let i = 0; i < 5; i++) await H.byTitle('一次把 10 个鸡换成兔');
  for (let i = 0; i < 8; i++) await H.byTitle('一次把 1 个鸡换成兔');
  H.ok(await H.out('runs') === '1' && await H.out('seen') === '2' && /第 1 次凑到：用了 13 步（台上看：十只十只）/.test(await H.text()), '+10 五下、+1 八下：研究本写“台上看起来是‘十只十只换’”');
  await H.press('从头再来');
  H.ok((await H.props()).trail === '' && await H.out('b') === '0', '从头再来：这一次的每一下清掉');
  await H.drag([24, 185], [372, 250]);
  H.ok(await H.out('b') === '58' && await H.out('runs') === '2' && await H.out('seen') === '3' && /台上看：一下换到/.test(await H.text()), '拖把手一下到 58：认出是“一下换到”');
  await H.click(p.locator('.card svg.bdy [data-cmp="cway1"] [data-pick-set]')); await H.click(p.locator('.card svg.bdy [data-cmp="cwhy1"] [data-pick-set]')); await p.waitForTimeout(200);
  H.ok(await H.out('same') === '0' && await H.done('pick') && /你说用了“一只一只换”，台上看起来是“十只十只换”和“先算差几只，一下换到”/.test((await H.text()).replace(/\|/g, '')), '选“一只一只换”：说“你说用了……，台上看起来是……”（照样记进研究本）');
  await shot('compare-mismatch');
  await H.click(p.locator('.card svg.bdy [data-cmp="cway3"] [data-pick-set]')); await p.waitForTimeout(200);
  H.ok(await H.out('same') === '1' && /你选的“先算差几只，一下换到”：第 2 次是一下拖到的，可是台上看不出你是先算好的还是试出来的/.test((await H.text()).replace(/[|]/g, '')), '改选“一下换到”：对得上，可拖得快又没先算，如实说看不出先算好还是试的（2026-12-06）');

  console.log('2. 第三页追问：天平的步骤日志');
  await H.open('gal-hc-3');
  for (let i = 0; i < 12; i++) await clickIn('balancebench', '两边同时减 1');
  await clickIn('balancebench', '两边同时除以同一个数');
  H.ok(await outOf('balancebench', 'solved') === '6' && await outOf('balancebench', 'seen') === '2', '拿走 12 个、平分：x = 6，认出“方程（天平）”');
  H.ok(/台上看起来是“方程（天平）”：先两边拿走砝码，再平分成 3 份（也就是分步算式）/.test(await cardText('balancebench')), '比一比那一行写出台上看到的做法');
  await H.click(p.locator('.card svg.bdy [data-cmp="cway1"] [data-pick-set]')); await H.click(p.locator('.card svg.bdy [data-cmp="cwhy2"] [data-pick-set]')); await p.waitForTimeout(200);
  H.ok(await outOf('balancebench', 'same') === '0' && await H.done('pick') && /你说用了“线段图”，台上看起来是“方程（天平）”/.test(await cardText('balancebench')), '选“线段图”：温和地说一句，照样记进研究本');
  await H.click(p.locator('.card svg.bdy [data-cmp="cway4"] [data-pick-set]')); await p.waitForTimeout(200);
  H.ok(await outOf('balancebench', 'same') === '1' && /你选的“分步算式”，台上也看得出来/.test(await cardText('balancebench')), '选“分步算式”：台上也看得出来（先减再除）');
  await shot('balance-seen');

  console.log('3. 春游：三站一站接一站');
  await H.open('pr-trip-group');
  for (let i = 0; i < 8; i++) await H.byTitle('多一组');
  for (const t of ['过 7 天', '过 7 天', '过 1 天', '过 1 天']) { await H.click(p.locator((await sel('calbench')) + ' [data-pick-set]', { hasText: t }).first()); await p.waitForTimeout(140); }
  H.ok(await H.done('groups') && await H.done('day'), '第 1 站：9 组 48 人、星期五');
  H.ok(await nextStop() && await pid() === 'pr-trip-bus', '报告里点“下一关 ▶”：到第 2 站（租车）');
  H.ok(await p.evaluate(() => /从第 1 站带来（你在台上做出来的）：48 个同学/.test(document.body.textContent)), '第 2 站开头写着从第 1 站带来的 48 个同学');
  await dragGrip('groupbench', 'g', [[300, 340], [420, 340]]);
  H.ok((await propsOf('groupbench')).g === 20 && await outOf('groupbench', 'q') === '2' && await outOf('groupbench', 'r') === '12' && await H.done('bus'), '拖分一分的把手到每辆 20 人：52 ÷ 20 = 2 …… 12，要 3 辆');
  const C = [170, 190], R = 115, on = (deg) => [C[0] + R * Math.sin(deg * Math.PI / 180), C[1] - R * Math.cos(deg * Math.PI / 180)], arc = []; for (let d = 135; d <= 450; d += 15) arc.push(on(d));
  await dragGrip('clockbench', 'min', arc);
  H.ok(await outOf('clockbench', 'elapsed') === '55' && await H.done('time'), '沿钟面拖分针 55 分钟：9 时 15 分到');
  await shot('trip-bus');
  H.ok(await nextStop() && await pid() === 'pr-trip-lunch', '“下一关 ▶”：到第 3 站（午饭）');
  H.ok(await p.evaluate(() => /从第 1 站带来（你在台上做出来的）：9 组；从第 2 站带来（你在台上做出来的）：3 辆车/.test(document.body.textContent)), '第 3 站开头写着从前两站带来的 9 组、3 辆车');
  { const g = await gripXY('ratiobench', 't'), s0 = await scr('ratiobench', 0, 0), s1 = await scr('ratiobench', 506 * 0.9, 0); await H.settle(); await p.mouse.move(g.x, g.y); await p.mouse.down(); await p.mouse.move(g.x + (s1.x - s0.x) / 2, g.y, { steps: 4 }); await p.mouse.move(g.x + (s1.x - s0.x), g.y, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(220); }
  H.ok((await propsOf('ratiobench')).t === 9 && await outOf('ratiobench', 'b') === '36' && await H.done('fruit'), '拖双数轴的点到 9 袋：36 元');
  await clickIn('moneybench', '放一张 5 角'); await clickIn('moneybench', '放一张 1 元'); await clickIn('moneybench', '放一张 5 元');
  H.ok(await outOf('moneybench', 'change') === '13/2' && await H.done('change'), '从 43 元 5 角数上去 5 角、1 元、5 元：找 6 元 5 角');
  await shot('trip-lunch');
  H.ok(await H.until(() => !!document.querySelector('#dlg.open')) && !(await p.locator('#dlg.open #dlg-nextlvl').count()), '第 3 站是最后一站：没有“下一关”');

  console.log('4. 老上限放开');
  await place('pairbench', { mode: 0, na: 5, nb: 4 });
  await dragGrip('pairbench', 'n0', [[300, 346], [150 + 19 * 470 / 29, 346]]);
  H.ok((await propsOf('pairbench')).na === 20, '连一连：拖滑条一次改成 20 个');
  await dragGrip('pairbench', 'n1', [[200, 390], [150 + 470 / 29 * 2, 390]]);
  H.ok((await propsOf('pairbench')).nb === 3, '下面一排拖到 3 个');
  await shot('pair-slider');
  await place('vennbench', { n: 30 });
  for (let i = 0; i < 3; i++) await dragGrip('vennbench', 'ten', [[400, 196], [292, 196]]);
  H.ok(await outOf('vennbench', 'both') === '30' && await p.locator('.card svg.bdy [data-bundle="10"]').count() >= 1, '集合圈：30 个全拖进重叠的地方，放满了 10 个捆成一块');
  await shot('venn-bundle');
  await place('chipbench', { mode: 2, a: -96, k: 12, pos: 0, neg: 96 });
  for (let i = 0; i < 8; i++) await H.click(p.locator('.card svg.bdy g[data-pick-set]').filter({ hasText: '每份发一个' }).first());
  H.ok(await outOf('chipbench', 'each') === '-8' && await p.locator('.card svg.bdy [data-box]').count() === 12, '零对：−96 ÷ 12，每份发一个 8 下：每份 −8（12 个盒子）');
  await shot('chip-12');
  await place('factorbench', { mode: 1, a: 96, b: 72 });
  for (const k of [1, 2, 3, 4, 6, 8, 12, 24]) await H.click(p.locator('.card svg.bdy [data-cf="' + k + '"][data-pick-set]'));
  H.ok(await outOf('factorbench', 'gcd') === '24', '公因数 96 和 72：点格子试，最大公因数 24');
  H.ok(await p.evaluate(() => { const t = document.querySelector('.card svg.bdy [data-title]').getBoundingClientRect(); return Array.from(document.querySelectorAll('.card svg.bdy g[data-pick-set], .card svg.bdy g[data-off]')).slice(0, 5).every((b) => { const r = b.getBoundingClientRect(); return r.bottom <= t.top + 1 || r.right <= t.left || r.left >= t.right; }); }), '标题不和标签页叠在一起');
  await shot('factor-96-72');
  await place('pigeonbench', { c1: 3, c2: 3, c3: 3, c4: 3, c5: 3, c6: 3, want: 0, m: 2 });
  for (let i = 0; i < 6; i++) await H.click(p.locator('.card svg.bdy g[data-pick-set]').filter({ hasText: '摸一个' }).nth(i));
  await H.click(p.locator('.card svg.bdy g[data-pick-set]').filter({ hasText: '摸 7 个' }).first());
  H.ok(await outOf('pigeonbench', 'guar') === '7', '摸球 6 种颜色：每种摸 1 个卡住，保证要摸 7 个');
  await shot('pigeon-6');
  await place('swapbench', { n: 500, la: 3, lb: -12, target: 1425, k: 23, na: '好的', nb: '碎的', unit: '元' });
  await H.click(p.locator('.card svg.bdy [data-strip="7"]'));
  H.ok((await propsOf('swapbench')).k === 33, '换一换十个一条：点第 8 条，换这一条（碎的多 10 个）');
  await H.click(p.locator('.card svg.bdy [data-strip="0"]'));
  H.ok((await propsOf('swapbench')).k === 23, '点第 1 条（全是碎的）：整条换回好的');
  await H.end('收尾一轮 G5（图鉴与老上限）');
})();
