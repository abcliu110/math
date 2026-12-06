/* node tests/ui-h1-picnum.js —— 补“没做到”一轮 H1（2026-12-06）：卡片图里写的数也按输出口的声明写，真实鼠标测试。
 *  上一轮（G1）只管了走 U.showVal 的读数（台面上现在、怎么来的、连线气泡）；各器材 draw 里自己拼的数还是各写各的：
 *  统计台点“平均数”写“平均 56/5”、平均数台四舍五入成 3.33、小数台小数点左移两位写成 0.003。
 *  现在 draw 统一调 U.kit.portNum(器材, 口, 数)：口标了 show: 'decimal' 的写有限小数（写不成的 1/3 照旧写分数），和左边读数一个写法。
 *  图里的字：卡片是 SVG，读 <text>；另外拦截 canvas 的 fillText（卡片上现在没有用 canvas 画字的，拦到的也一起查）。
 *  1. 行程：拖时间条到 2.5 小时 → 图里“× 2.5 =”“时间：2.5 小时”，没有“5/2”。
 *  2. 统计：点“平均数”→“平均 11.2”（以前 56/5）；点“加一个数”→ 平均 79/6 写不成有限小数，照读数写分数；排队后点“中位数”→ 4.5。
 *  3. 平均数台：加一人、拖一块进来 → 平均 25/4 写“平均 6.25”，平均线的记号也是 6.25。
 *  4. 小数台：0.25 的小数点点两下“← 小数点”→ 写 0.0025（以前四舍五入成 0.003），和读数一样。
 *  5. 钱：图里写“13.5 元”，点一张 5 角 →“数到了 14 元”。
 *  6. 分数课的分数条照旧写分数（1/2、1/3），不写 0.5。
 * 需要 playwright（NODE_PATH 指向它的 node_modules）。截图存到 SHOT_DIR（不设就不存）。 */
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
  // canvas 上写的字：拦截 fillText 记下来
  await p.addInitScript(() => {
    window.__ft = [];
    const C = window.CanvasRenderingContext2D && window.CanvasRenderingContext2D.prototype;
    if (C && C.fillText) { const f = C.fillText; C.fillText = function (t) { window.__ft.push(String(t)); return f.apply(this, arguments); }; }
  });
  await p.goto(url); await p.waitForTimeout(500);
  const closeDlg = () => p.evaluate(() => { if (UI.Panels.closeDialog) UI.Panels.closeDialog(); });
  const shot = async (n) => { if (SP) await p.screenshot({ path: path.join(SP, n) }); };
  const open = async (id) => {
    await p.waitForTimeout(200); await closeDlg();
    await p.evaluate((id) => { UI.App.openProblem(id, 'practice'); }, id); await p.waitForTimeout(300);
    await p.evaluate(() => {
      document.querySelectorAll('button').forEach((x) => { if (/^(知道了|跳过|先不猜|开始)$/.test(x.textContent.trim())) x.click(); });
      for (const k of Object.keys(UI.S.help || {})) UI.S.help[k] = false;
      if (UI.S.run) UI.S.run.armed = true;
      UI.Stage.render(); window.__ft = [];
    });
    await closeDlg(); await p.waitForTimeout(250);
  };
  // 卡片图里的字：SVG 的每个 <text>，加上 canvas 的 fillText
  const pic = () => p.evaluate(() => [...document.querySelectorAll('.card svg.bdy text')].map((t) => t.textContent).concat(window.__ft || []).join('\n'));
  const outOf = (type, port) => p.evaluate(({ type, port }) => { const e = Object.values(UI.S.scene.entities).find((x) => x.type === type), v = UI.S.D[e.id].out[port]; return v ? U.showVal(v) : null; }, { type, port });
  const btn = async (text) => { await closeDlg(); await p.locator('.card svg.bdy [data-pick-set]', { hasText: text }).first().click(); await p.waitForTimeout(220); };
  const grip = (id) => p.evaluate((id) => { const g = document.querySelector('.card svg.bdy [data-grip="' + id + '"]'); if (!g) return null; const r = g.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, id);
  const drag = async (a, c) => { await closeDlg(); await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move((a.x + c.x) / 2, (a.y + c.y) / 2, { steps: 5 }); await p.mouse.move(c.x, c.y, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(250); };
  const HALF = /\b\d+\s*\/\s*(2|4|5|10|20|25|100)\b/;   // 有限小数写成了分数（5/2、56/5、25/4……）

  console.log('1. 行程：拖到 2.5 小时，图里写小数');
  await open('tv-meet');
  {
    const g = await p.evaluate(() => { const g = document.querySelector('.card svg.bdy [data-grip="t"]'), r = g.getBoundingClientRect(), sv = document.querySelector('.card svg.bdy'); return { x: r.x + r.width / 2, y: r.y + r.height / 2, z: sv.getBoundingClientRect().width / +sv.getAttribute('width') }; });
    const q = await p.evaluate(() => Object.values(UI.S.scene.entities).find((x) => x.type === 'travelbench').props);
    await drag(g, { x: g.x + 2.5 * 290 / q.tmax * g.z, y: g.y });
  }
  let t = await pic();
  ok(t.includes('× 2.5 = 25') && t.includes('时间：2.5 小时') && t.includes('两人相距 52.5'), '图里写“10 × 2.5 = 25”“时间：2.5 小时”“两人相距 52.5”');
  ok(!HALF.test(t), '图里没有“5/2”这类分数' + (HALF.test(t) ? '：' + t.match(HALF)[0] : ''));
  ok(t.includes('两人相距 ' + await outOf('travelbench', 'gap')), '图里的相距和左边读数一个写法（' + await outOf('travelbench', 'gap') + '）');

  console.log('2. 统计：平均数、中位数');
  await open('mean-vs-median');
  await btn('平均数');
  t = await pic();
  ok(t.includes('平均 11.2') && t.includes('平均数 = 56 ÷ 5 = 11.2') && !t.includes('56/5'), '点“平均数”：图里写“平均 11.2”“56 ÷ 5 = 11.2”（以前写 56/5）');
  ok(await outOf('statbench', 'mean') === '11.2', '左边读数也是 11.2');
  await shot('h1-stat-mean.png');
  await btn('加一个数');
  t = await pic();
  const m6 = await outOf('statbench', 'mean');
  ok(m6 === '79/6' && t.includes('平均 79/6') && t.includes('= 79/6'), '点“加一个数”（23）：平均 79 ÷ 6 写不成有限小数，图里和读数一样写 79/6');
  await btn('从小到大排队'); await btn('中位数');
  t = await pic();
  ok(t.includes('中位数 = 4.5') && !t.includes('9/2') && await outOf('statbench', 'median') === '4.5', '排队后点“中位数”：3、4、4、5、23、40 的中位数图里写 4.5（不写 9/2），读数也是 4.5');

  console.log('3. 平均数台：平均 25/4 写 6.25');
  await open('mn-add-zero');
  await btn('加一人');
  {
    const a = await grip('tray'), c = await p.evaluate(() => { const sv = document.querySelector('.card svg.bdy'), r = sv.getBoundingClientRect(), z = r.width / +sv.getAttribute('width'); return { x: r.x + (44 + 3 * 54 + 20) * z, y: r.y + 240 * z }; });
    await drag(a, c);
  }
  const mp = await p.evaluate(() => Object.values(UI.S.scene.entities).find((x) => x.type === 'meanbench').props.vals);
  t = await pic();
  const ml = await p.evaluate(() => { const g = document.querySelector('.card svg.bdy [data-meanline]'); return g ? g.dataset.meanline : null; });
  ok(mp === '8,8,8,1' && t.includes('平均 6.25') && ml === '6.25' && await outOf('meanbench', 'mean') === '6.25', '真实鼠标拖一块到第四堆（8、8、8、1）：平均线写“平均 6.25”，和读数一样' + (mp !== '8,8,8,1' ? '（现在 ' + mp + '）' : ''));
  await shot('h1-mean-625.png');

  console.log('4. 小数台：小数点左移两位');
  await open('g4-decimal-shift-trap');
  await btn('← 小数点'); await btn('← 小数点');
  t = await pic();
  ok(t.includes('0.25 的小数点向左移 2 位 = 0.0025') && !t.includes('0.003'), '点两下“← 小数点”：图里写 0.0025（以前四舍五入成 0.003）');
  ok(await outOf('decbench', 'shifted') === '0.0025', '读数也是 0.0025');
  await shot('h1-dec-shift.png');

  console.log('5. 钱');
  await open('mn-change-20');
  t = await pic();
  ok(t.includes('从 13.5 元 往上数'), '图里写“从 13.5 元 往上数”');
  await btn('放一张 5 角');
  t = await pic();
  ok(t.includes('数到了 14 元') && !HALF.test(t), '点一张 5 角：图里写“数到了 14 元”，没有分数');

  console.log('6. 分数条照旧写分数');
  await open('fa-add');
  t = await pic();
  ok(/\b1\/2\b/.test(t) && /\b1\/3\b/.test(t) && !t.includes('0.5'), '分数条图里写 1/2、1/3（分数课不改成小数）');
  ok(await p.evaluate(() => U.kit.portNum('fracbench', 'nope', U.Q(1, 2)) === '1/2' && U.kit.portNum('travelbench', 't', 2.5) === '2.5' && U.kit.portNum('statbench', 'mean', U.Q(1, 3)) === '1/3'), 'U.kit.portNum：没声明的口写分数，标了小数的口写有限小数，写不成的写分数');
  ok(await p.evaluate(() => (window.__ft || []).every((s) => !/\b\d+\/(2|4|5|10)\b/.test(s))), 'canvas 上写的字（拦 fillText）也没有有限小数写成分数的（这几台没有用 canvas 写字）');

  ok(errs.length === 0, '控制台 0 报错' + (errs.length ? '：' + errs[0] : ''));
  console.log('\nH1 图里的数测试：' + pass + ' 通过，' + fail + ' 失败');
  await b.close(); process.exit(fail ? 1 : 0);
})();
