/* node tests/ui-gallery3.js —— 解法图鉴第一页的方程格和追问、第三页（和差）、6.14 春游小项目：真实鼠标。
 *  1. 实验库里图鉴有三页；第一页的“追问”锁着，点它说要先点亮 3 种做法；
 *  2. 第一页“方程”格：点“两边各拿走 1 个砝码”16 次、“两边都平分成 2 份”：x = 5，回到图鉴点亮了；
 *     再算上面积图、假设全是鸡两格（3 格），追问打开；
 *  3. 追问（100 个头、316 条腿）：点“+10”5 次、“+1”8 次凑到（13 步）；“从头再来”，拖把手一下到 58（1 步）；
 *     研究本里两条，比一比写“最少 1 步，最多 13 步”；“我选”点“先算差几只，一下换到”、“因为”点“步数最少”：记进研究本，三个里程碑都完成；
 *  4. 第三页“和差”：0 / 5 种做法、两座桥锁着；打开“方程”格，拿走 6 个砝码、平分：x = 12，点亮；
 *     再当作“线段图：先去掉多的”也做对了，“去掉多的 ↔ 方程”的桥开了；点桥进去，是那道桥题；
 *  5. 6.14 春游“分几组、哪天去”：台面上两台操作台；盈亏台点“多一组”8 次：9 组 48 人；日历点“过 7 天”2 次、“过 1 天”2 次：星期五；两个里程碑都完成；
 *  6. 另外两道春游题（租车和到站时间、午饭和找零）两台操作台不叠在一起；截图（tests/shots/gallery3-*.png），全程没开属性面板，没有报错。 */
'use strict';
const path = require('path');
(async () => {
  const H = await require('./bench-harness.js')('swapbench');
  const p = H.p, shot = (n) => p.screenshot({ path: path.join(__dirname, 'shots', 'gallery3-' + n + '.png') });
  const lab = () => p.evaluate(() => { UI.Panels.closeDialog(); UI.S.tab = 'lab'; UI.Panels.renderLeft(); });
  const quiet = async () => { await p.waitForTimeout(300); await p.evaluate(() => { document.querySelectorAll('button').forEach((x) => { if (/^(知道了|跳过|先不猜|开始)$/.test(x.textContent.trim())) x.click(); }); for (const k of Object.keys(UI.S.help || {})) UI.S.help[k] = false; if (UI.S.run) UI.S.run.armed = true; UI.Stage.render(); }); await p.waitForTimeout(200); };
  const pid = () => p.evaluate(() => UI.S.problem && UI.S.problem.id);
  const outOf = (type, port) => p.evaluate(([type, port]) => { const e = Object.values(UI.S.scene.entities).find((x) => x.type === type), v = UI.S.D[e.id].out[port]; return v ? U.Q.show(v.data) : null; }, [type, port]);
  const btn = async (text, n) => { for (let i = 0; i < (n || 1); i++) { await p.evaluate(() => { if (UI.Panels.closeDialog) UI.Panels.closeDialog(); }); await p.locator('.card svg.bdy [data-pick-set]', { hasText: text }).first().click(); await p.waitForTimeout(120); } };
  const fin = (id) => p.evaluate((id) => { U.Events.ctx = { pid: id, mode: 'practice' }; U.Events.push('finish', { stars: { n: 2 } }); U.Events.ctx = {}; UI.Panels.renderLeft(); }, id);
  const galOpen = async (id) => { await p.waitForSelector('#dlg.open', { timeout: 1500 }).catch(() => {}); await lab(); await p.evaluate((id) => { UI.S.galOpen = id; UI.Panels.renderLeft(); }, id); await p.waitForTimeout(150); };

  console.log('1. 图鉴三页，第一页的追问锁着');
  await H.open('am-13x7'); await lab();
  H.ok(await p.locator('#left [data-gal]').count() === 3 && (await p.locator('#left [data-gal="sum-diff"]').textContent()).includes('0 / 5 种做法'), '三页：第三页“和差”0 / 5 种做法');
  await p.locator('#left [data-gal="chick-rabbit"]').click(); await p.waitForTimeout(200);
  H.ok(await p.locator('#left .lock[data-galask]').count() === 1, '第一页的追问锁着');
  await p.locator('#left .lock[data-galask]').click(); await p.waitForTimeout(150);
  H.ok(/先点亮 3 种做法（现在 0 种）/.test(await p.locator('body').textContent()), '点锁着的追问：说要先点亮 3 种做法');

  console.log('2. 第一页“方程”格');
  await p.locator('#left [data-way="eq"]').click(); await quiet();
  H.ok(await pid() === 'gal-cr-eq', '打开的是方程这一格');
  await btn('两边各拿走 1 个砝码', 16); await btn('两边都平分成 2 份');
  H.ok(await outOf('balancebench', 'solved') === '5' && await H.done('solve'), '拿走 16 个砝码、平分：x = 5（里程碑）');
  await galOpen('chick-rabbit');
  H.ok((await p.locator('#left [data-way="eq"]').textContent()).includes('✅') && (await p.locator('#left [data-gal="chick-rabbit"]').textContent()).includes('1 / 7 种做法'), '方程点亮了：1 / 7');
  await fin('gal-cr-area');
  H.ok(await p.locator('#left .lock[data-galask]').count() === 1, '2 格：追问还锁着');
  await fin('sw-8-26');
  H.ok(await p.locator('#left .lock[data-galask]').count() === 0 && await p.locator('#left [data-galask][data-pid="gal-cr-100"]').count() === 1, '3 格：追问打开了');

  console.log('3. 追问：100 个头、316 条腿');
  await p.locator('#left [data-galask][data-pid="gal-cr-100"]').click(); await quiet();
  H.ok(await pid() === 'gal-cr-100', '打开的是追问题');
  H.ok(/先用一种做法凑到/.test(await H.text()), '比一比先说：凑到一次，从头再来换一种');
  for (let i = 0; i < 5; i++) await H.byTitle('一次把 10 个鸡换成兔');
  for (let i = 0; i < 8; i++) await H.byTitle('一次把 1 个鸡换成兔');
  H.ok(await H.out('b') === '58' && await H.out('runs') === '1' && await H.out('fewest') === '13' && await H.done('one'), '+10 五次、+1 八次：兔 58，凑到一次，用了 13 步（里程碑）');
  H.ok(/第 1 次凑到：用了 13 步/.test(await H.text()), '研究本记着：第 1 次 13 步');
  await btn('从头再来');
  H.ok(await H.out('b') === '0', '从头再来：全是鸡');
  await H.drag([24, 185], [372, 250]);
  H.ok(await H.out('b') === '58' && await H.out('runs') === '2' && await H.out('fewest') === '1' && await H.out('most') === '13' && await H.done('two'), '拖把手一下到 58：第二次 1 步（里程碑）');
  H.ok(/最少 1 步，最多 13 步/.test(await H.text()), '比一比：最少 1 步，最多 13 步');
  await p.locator('.card svg.bdy [data-cmp="cway3"] [data-pick-set]').click(); await p.waitForTimeout(150);
  H.ok(await H.out('chose') === '0', '只选了做法，还没说理由');
  await p.locator('.card svg.bdy [data-cmp="cwhy1"] [data-pick-set]').click(); await p.waitForTimeout(200);
  H.ok(await H.out('chose') === '1' && await H.done('pick') && /我选“先算差几只，一下换到”，因为步数最少/.test(await H.text()), '选做法、选理由：记进研究本（里程碑）');
  await shot('compare-100');

  console.log('4. 第三页：和差');
  await galOpen(null); await p.locator('#left [data-gal="sum-diff"]').click(); await p.waitForTimeout(200);
  H.ok(await p.locator('#left [data-way]').count() === 5 && await p.locator('#left .lock[data-bridge]').count() === 2, '5 种做法、2 座桥锁着');
  await p.locator('#left [data-way="eq"]').click(); await quiet();
  H.ok(await pid() === 'gal-hc-eq', '打开的是“方程：设乙 x”');
  await btn('两边各拿走 1 个砝码', 6); await btn('两边都平分成 2 份');
  H.ok(await outOf('balancebench', 'solved') === '12' && await H.done('solve'), '拿走 6 个砝码、平分：x = 12（里程碑）');
  await galOpen('sum-diff');
  H.ok((await p.locator('#left [data-gal="sum-diff"]').textContent()).includes('1 / 5 种做法'), '和差这一页：1 / 5');
  await fin('tp-sum-diff');
  H.ok(await p.locator('#left [data-bridge][data-pid="gal-hc-br-eq"]').count() === 1 && await p.locator('#left .lock[data-bridge]').count() === 1, '去掉多的也点亮：“去掉多的 ↔ 方程”的桥开了');
  await p.locator('#left [data-gal="sum-diff"]').scrollIntoViewIfNeeded(); await p.waitForTimeout(100); await shot('page3');
  await p.locator('#left [data-bridge][data-pid="gal-hc-br-eq"]').click(); await quiet();
  H.ok(await pid() === 'gal-hc-br-eq', '点桥：进的是“左盘的 6 是线段图上的什么”');

  console.log('4b. 第三页的追问：三个人，哪种做法最容易接着用？');
  await galOpen('sum-diff');
  H.ok(await p.locator('#left .lock[data-galask]').count() === 1 && /三个人/.test(await p.locator('#left .lock[data-galask]').textContent()), '第三页有追问，点亮 2 格时锁着');
  await p.locator('#left .lock[data-galask]').click(); await p.waitForTimeout(150);
  H.ok(/先点亮 3 种做法（现在 2 种）/.test(await p.locator('body').textContent()), '点锁着的追问：说要先点亮 3 种做法（现在 2 种）');
  await fin('gal-hc-fill');
  H.ok(await p.locator('#left .lock[data-galask]').count() === 0 && await p.locator('#left [data-galask][data-pid="gal-hc-3"]').count() === 1, '点亮 3 格：追问打开了');
  await p.locator('#left [data-galask][data-pid="gal-hc-3"]').click(); await quiet();
  H.ok(await pid() === 'gal-hc-3', '打开的是追问题（三个人）');
  const cmpBtn = (k) => p.locator('.card svg.bdy [data-cmp="' + k + '"] > g');
  H.ok(/先在天平上解出来/.test(await H.text()) && await cmpBtn('cway1').getAttribute('data-off') === '1', '卡片最下面“比一比”：先解出来才能选（按钮是灰的）');
  await btn('两边各拿走 1 个砝码', 12); await btn('两边都平分成 3 份');
  H.ok(await outOf('balancebench', 'solved') === '6' && await H.done('solve'), '拿走 12 个砝码、平分成 3 份：x = 6（丙 6、乙 9、甲 15）');
  H.ok(/研究本/.test(await H.text()) && /解出来了：x = 6/.test(await H.text()), '研究本记一条：解出来了 x = 6');
  await H.click(p.locator('.card svg.bdy [data-cmp="cway2"] [data-pick-set]')); await p.waitForTimeout(150);
  H.ok(await outOf('balancebench', 'chose') === '0', '只选了做法，还没说理由');
  await H.click(p.locator('.card svg.bdy [data-cmp="cwhy1"] [data-pick-set]')); await p.waitForTimeout(200);
  H.ok(await outOf('balancebench', 'chose') === '1' && await H.done('pick') && /我选“方程（天平）”，因为只设一个 x，几个人都一样写/.test(await H.text()), '选做法、选理由：记进研究本（里程碑）');
  await H.click(p.locator('.card svg.bdy [data-cmp="cway1"] [data-pick-set]')); await H.click(p.locator('.card svg.bdy [data-cmp="cwhy2"] [data-pick-set]')); await p.waitForTimeout(200);
  H.ok(/我选“线段图”，因为画得出来，看得见/.test(await H.text()), '换一个做法、理由也可以：研究本跟着改（没有标准答案）');
  await p.locator('.card').first().scrollIntoViewIfNeeded(); await shot('ask-three');

  console.log('5. 6.14 春游：分几组、哪天去');
  await H.open('pr-trip-group');
  H.ok(await p.locator('.card').count() >= 2 && await p.evaluate(() => new Set(Object.values(UI.S.scene.entities).map((e) => e.type)).size) === 2, '台面上两台操作台');
  for (let i = 0; i < 8; i++) await H.byTitle('多一组');
  H.ok(await outOf('surplusbench', 'total') === '48' && await H.done('groups'), '多一组 8 次：9 组 48 人（里程碑）');
  await btn('过 7 天', 2); await btn('过 1 天', 2);
  H.ok(await outOf('calbench', 'weekday') === '5' && await H.done('day'), '过 7 天 2 次、过 1 天 2 次：星期五（里程碑）');
  await shot('trip-group');
  // 另外两道：两台操作台不叠在一起
  const apart = () => p.evaluate(() => { const r = Array.from(document.querySelectorAll('.card')).map((c) => c.getBoundingClientRect()); return r.length >= 2 && r.every((a, i) => r.every((b, j) => i >= j || a.bottom <= b.top || b.bottom <= a.top || a.right <= b.left || b.right <= a.left)); });
  for (const id of ['pr-trip-bus', 'pr-trip-lunch']) { await H.open(id); await p.evaluate(() => UI.Stage.fit && UI.Stage.fit()); await p.waitForTimeout(200); H.ok(await apart(), id + '：两台操作台不叠在一起'); await shot(id.replace('pr-', '')); }
  await H.end('图鉴第三页、追问、春游');
})();
