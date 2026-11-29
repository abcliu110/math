/* node tests/ui-deepen.js —— 题目“变厚”（收尾一轮 F1，problems/zz-deepen.js）：真实鼠标走三道题。
 *  1. 陷阱题“从 3 数到 8 一共几个数”（数轴跳步 + 记录仪；一年级不用区间、不写不等号）：步骤栏有“证据 ②”的标签；点 + 和“记下来”记 5 个点（第 4 个点“不猜，直接看”，第 5 个点在图上猜对）；
 *     全部试一遍；追问先选“5 个：跳了 5 步”→ 踩陷阱、说起点也要数；再选对的，两个追问答完；“做完了”里写着“证据走到了 ②”。
 *  2. 延伸题“12 个月哪几个月有 31 天”（日历 + 记录仪）：步骤栏有“🌱 延伸”“证据 ③”；记 5 个月、全部试一遍、两个追问；“做完了”里写着“证据走到了 ③”。
 *  3. 陷阱题“2n + 1 总是质数吗”（猜想与反例台）：点“下一个 n”试到 4 出现反例；先点“一定成立”→ 踩陷阱；再点“不一定”，做完。
 *  全程没有打开属性面板，控制台 0 报错。截图存到环境变量 F1_SHOTS 指的目录（f1- 开头）。 */
'use strict';
(async () => {
  const H = await require('./bench-harness.js')('numlinebench');
  const p = H.p, SP = process.env.F1_SHOTS;
  const left = () => p.evaluate(() => document.querySelector('#leftbody').innerText);
  const outOf = (type, port) => p.evaluate(([type, port]) => { const e = Object.values(UI.S.scene.entities).find((x) => x.type === type), v = UI.S.D[e.id].out[port]; return v ? U.Q.show(v.data) : null; }, [type, port]);
  const dlg = async () => { await p.waitForTimeout(1100); return p.evaluate(() => { const d = document.querySelector('#dlg'); return d && d.classList.contains('open') ? d.innerText : ''; }); };
  const trapHit = (id) => p.evaluate((id) => !!(UI.S.run && UI.S.run.trapsHit[id]), id);
  const shot = async (name) => { if (SP) await p.screenshot({ path: SP + '/' + name }); };

  console.log('1. 从 3 数到 8（陷阱，证据 ②；一年级用跳步，不用区间）');
  await H.open('dp-g1-count-ends');
  H.ok(await p.locator('#leftbody [data-ev="2"]').count() === 1 && /证据 ②：多试几个/.test(await left()), '步骤栏：证据 ② 的标签');
  const rec1 = () => H.byTitle('把这个跳几步记到图上'), plus1 = () => H.byTitle('跳几步多 1');
  await rec1(); await plus1(); await rec1(); await plus1(); await rec1();
  H.ok(await outOf('numlinebench', 'pts') === '3', '跳 0、1、2 步：记了 3 个点');
  await plus1();
  H.ok(await p.locator('.card svg.bdy g[data-rec-cover]').count() === 1, '跳 3 步：台面先盖上“先猜一猜”');
  await H.byTitle('不猜，直接看'); await rec1(); await plus1();
  await H.byTitle('猜落在 7');
  H.ok(/猜对了/.test(await H.text()), '跳 4 步先在图上猜落在 7：猜对了');
  await rec1();
  H.ok(await outOf('numlinebench', 'pts') === '5' && await H.done('pts'), '图上 5 个点（里程碑）');
  await H.byTitle('每个跳几步都画上');
  H.ok(await H.done('all'), '全部试一遍（里程碑）');
  await H.press('5 个：跳了 5 步');
  H.ok(await trapHit('q1w1') && !(await H.done('q1')), '选“5 个：跳了 5 步”：踩了陷阱，问题 1 没做到');
  H.ok(await p.evaluate(() => /起点 3 自己也要数/.test(document.body.innerText)), '界面上说清楚：起点 3 自己也要数');
  H.ok(!/≤|区间/.test(await H.text()), '一年级的台面上没有不等号、没有“区间”');
  await shot('f1-trap-hit.png');
  await H.press('6 个：3、4、5、6、7、8'); await H.press('12');
  H.ok(await H.done('q1') && await H.done('q2'), '两个追问都答对');
  const d1 = await dlg();
  H.ok(/做完了/.test(d1) && /证据走到了 ②/.test(d1), '“做完了”里写着证据走到了 ②');
  await shot('f1-done-ev2.png');

  console.log('2. 12 个月（延伸，证据 ③）');
  await H.open('dp-g3-months');
  const l2 = await left();
  H.ok(/🌱 延伸/.test(l2) && await p.locator('#leftbody [data-ev="3"]').count() === 1, '步骤栏：延伸、证据 ③ 的标签');
  await shot('f1-stretch-steps.png');
  const rec2 = () => H.byTitle('把这个月记到图上'), plus2 = () => H.byTitle('月多 1');
  await rec2(); await plus2(); await rec2(); await plus2(); await rec2();
  await plus2(); await H.byTitle('不猜，直接看'); await rec2();
  await plus2(); await H.byTitle('不猜，直接看'); await rec2();
  H.ok(await outOf('calbench', 'pts') === '5', '1 到 5 月记了 5 个点');
  await H.byTitle('每个月都画上');
  H.ok(await H.done('all') && await p.locator('.card svg.bdy circle[fill="#9cc3ee"]').count() === 12, '全部试一遍：12 个月都画上');
  await H.press('7 个：1、3、5、7、8、10、12'); await H.press('28 天');
  const d2 = await dlg();
  H.ok(/证据走到了 ③/.test(d2) && /一个不落/.test(d2), '“做完了”里写着证据走到了 ③');
  await shot('f1-done-ev3.png');

  console.log('3. 2n + 1 总是质数吗（陷阱）');
  await H.open('dp-g5-2n1-trap');
  await H.press('下一个 n'); await H.press('下一个 n'); await H.press('下一个 n');
  H.ok(await outOf('conjbench', 'cex') === '4', '试到 n = 4：反例 9 = 3 × 3');
  await H.press('一定成立');
  H.ok(await trapHit('sure'), '点“一定成立”：踩了陷阱');
  await H.press('不一定');
  H.ok(await H.done('cex') && await H.done('no'), '点“不一定”：做完');
  await H.end('题目变厚');
})();
