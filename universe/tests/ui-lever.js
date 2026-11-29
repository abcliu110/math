/* node tests/ui-lever.js —— “平衡”这张网（docs/balance.md，2026-11-28）：真实鼠标测试。
 *  1. 杠杆跷跷板：扶着木板先猜；把小明（3 个砝码）一个一个拖到 4 格，猜“平”，平了；
 *  2. 杠杆挪支点：拖支点到 −3，平了；
 *  3. 杠杆测力计 + 记录仪：记下 3 个距离，力 × 距离都是 12；
 *  4. 天平袋子 2(x + 3) = 14：点袋子打开，拖砝码、平分，解出 4；切开的盒子 x/2 + 1 = 4：两边 × 2；
 *  5. 移项变号：式子台点 5、“移到右边（变号）”，天平跟着两边各少 5；
 *  6. 数轴：3 < 5 乘 −1 方向反过来；不等式组拖端点、点含不含，5 个整数；
 *  7. 全程没有打开属性面板、没有报错。截图存到环境变量 SP（没有就不存）。 */
'use strict';
const path = require('path');
(async () => {
  const H = await require('./bench-harness.js')('leverbench'), p = H.p, SP = process.env.SP;
  const shot = async (name) => { if (SP) await p.screenshot({ path: path.join(SP, 'f3-' + name + '.png') }); };
  const outOf = (type, port) => p.evaluate(([type, port]) => { const e = Object.values(UI.S.scene.entities).find((x) => x.type === type), v = UI.S.D[e.id].out[port]; return v ? U.Q.show(v.data) : null; }, [type, port]);
  const propOf = (type, k) => p.evaluate(([type, k]) => Object.values(UI.S.scene.entities).find((x) => x.type === type).props[k], [type, k]);
  const clickIn = async (type, re, n) => {
    const id = await p.evaluate((type) => Object.values(UI.S.scene.entities).find((x) => x.type === type).id, type);
    await p.evaluate(() => { if (UI.Panels.closeDialog) UI.Panels.closeDialog(); });
    await p.locator('.card[data-id="' + id + '"] svg.bdy g[data-pick-set]').filter({ hasText: re }).nth(n || 0).click(); await p.waitForTimeout(160);
  };

  console.log('1. 跷跷板：先猜再松手');
  await H.open('bn-seesaw');
  H.ok((await H.read()) === '' && (await H.text()).includes('手扶着木板'), '开场：手扶着木板，不说平不平');
  await H.byTitle('猜：左边沉下去');
  H.ok(await H.out('tilt') === '-1' && (await H.read()).includes('猜对了'), '猜“左边沉”：松手，左边沉下去，猜对了');
  for (const y of [191, 206, 221]) await H.drag([365, y], [500, 200]);
  H.ok(await H.out('okn') === null && (await H.props()).nb === 0, '三个砝码都挪到 4 格：手又扶住了');
  await shot('seesaw-hold');
  await H.byTitle('猜：平');
  H.ok(await H.out('okn') === '1' && await H.out('rm') === '12' && await H.done('bal'), '猜“平”：6 × 2 = 3 × 4，平了');
  await shot('seesaw');

  console.log('2. 挪支点');
  await H.open('bn-fulcrum');
  await H.drag([320, 272], [158, 272]);
  H.ok(await H.out('fp') === '-3' && await H.out('okn') === '1' && await H.done('bal'), '支点拖到 −3：4 × 2 = 1 × 8，平了');
  await shot('fulcrum');

  console.log('3. 测力计和记录仪');
  await H.open('bn-inverse');
  H.ok(await H.out('force') === '12', '测力计在 1 格：要拉 12');
  await H.press('记下来');
  for (let i = 0; i < 2; i++) { await H.byTitle('测力计离支点几格多 1'); await H.press('记下来'); }
  H.ok(await H.out('pts') === '3' && await H.out('force') === '4', '记下 1、2、3 格：12、6、4');
  await H.byTitle('测力计离支点几格多 1');
  await shot('inverse');
  H.ok((await H.text()).includes('先猜一猜'), '第 4 个先盖起来猜');

  console.log('4. 天平：袋子和切开的盒子');
  await H.open('bn-bracket-bal');
  await p.evaluate(() => { if (UI.Panels.closeDialog) UI.Panels.closeDialog(); });
  await shot('bags');
  await p.locator('.card svg.bdy g[data-bag]').first().click(); await p.waitForTimeout(160);
  H.ok(await outOf('balancebench', 'bagn') === '0' && await propOf('balancebench', 'lc') === 6, '点袋子：打开，2 个盒子 6 个砝码');
  for (let i = 0; i < 6; i++) await clickIn('balancebench', /两边各拿走 1 个砝码/);
  await clickIn('balancebench', /两边都平分成 2 份/);
  H.ok(await outOf('balancebench', 'solved') === '4', '再两边拿走 6 个、平分：x = 4');
  await H.open('bn-half');
  await clickIn('balancebench', /两边都 × 2/);
  H.ok(await outOf('balancebench', 'pcs') === '0' && await propOf('balancebench', 'lx') === 1, '两边都 × 2：两块拼成一个盒子');
  await clickIn('balancebench', /两边各拿走 1 个砝码/); await clickIn('balancebench', /两边各拿走 1 个砝码/);
  H.ok(await outOf('balancebench', 'solved') === '6', 'x = 6');
  await shot('half');

  console.log('5. 移项变号');
  await H.open('bn-move-sign');
  await clickIn('eqstepbench', /做一步5$/);   // 一项的 g 里先是 title，再是这一项的字
  await clickIn('eqstepbench', /移到右边（变号）/);
  H.ok(await outOf('eqstepbench', 'solved') === '7' && await propOf('balancebench', 'rc') === 7 && (await H.text()).includes('x = 12 − 5 = 7'), '点 5、移到右边：式子写成 x = 12 − 5 = 7，天平两边各少 5');
  await shot('move-sign');

  console.log('6. 数轴：乘负数、不等式组');
  await H.open('bn-neg-flip');
  await clickIn('numlinebench', /两边 \+ 3/); await clickIn('numlinebench', /两边 × \(−1\)/);
  H.ok(await outOf('numlinebench', 'flip') === '1' && (await H.text()).includes('−6 &gt; −8') === false && (await H.text()).includes('方向反过来了'), '+3 再 ×(−1)：−6 > −8，方向反过来了');
  await shot('neg-flip');
  await H.open('bn-ineq-sys');
  const X = (v) => 36 + (v + 6) * 548 / 12;
  await H.drag([X(1), 84], [X(-2), 84]); await clickIn('numlinebench', /端点/, 0);   // 第 1 个：含 → 不含
  await H.drag([X(5), 116], [X(3), 116]); await clickIn('numlinebench', /端点/, 1);   // 第 2 个：不含 → 含
  const c = await p.evaluate(() => { const e = Object.values(UI.S.scene.entities).find((x) => x.type === 'numlinebench'); return [e.props.e1, e.props.c1, e.props.e2, e.props.c2].join(); });
  H.ok(await outOf('numlinebench', 'ints') === '5' && c === '-2,0,3,1', '拖成 x > −2、x ≤ 3：解集 −2 < x ≤ 3，5 个整数（' + c + '）');
  await shot('ineq-sys');
  await H.end('平衡这张网');
})();
