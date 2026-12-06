/* node tests/ui-g1-bars.js —— 收尾一轮 G1（2026-12-05）：读数与外框，真实鼠标测试。
 *  1. 行程用了半小时：真实鼠标把时间条拖到 2.5 小时，卡片上写 2.5，左边“台面上现在”、“怎么来的？”对话框、显示口以后，
 *     界面上任何地方（文字、图里的字、提示）都不出现“5/2”这类分数，读数写 52.5；分数台的读数照旧写分数（不一刀切）。
 *  2. 台面底下的四条（缩放、时钟、为什么 / 我的发现、联动组步骤栏）：1024×768（左栏展开、收起）、1280×800、1440×900、760×700，
 *     普通的题和联动组的题都互不重叠、都在台面里；1024×768 左栏展开时真实鼠标点得到“适应”（以前被时钟条盖住）。
 *  3. 时钟条收紧时（四个倍速只剩一个按钮）：真实鼠标点一下换下一档。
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
  await p.goto(url); await p.waitForTimeout(500);
  const closeDlg = () => p.evaluate(() => { if (UI.Panels.closeDialog) UI.Panels.closeDialog(); });
  const shot = async (n) => { if (SP) await p.screenshot({ path: path.join(SP, n) }); };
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
  // 页面上看得见的所有字：正文、图里的字、提示（title、aria-label）
  const allText = () => p.evaluate(() => document.body.innerText + '\n' + [...document.querySelectorAll('svg')].map((s) => s.textContent).join('\n') + '\n' +
    [...document.querySelectorAll('[title],[aria-label]')].map((e) => (e.getAttribute('title') || '') + ' ' + (e.getAttribute('aria-label') || '')).join('\n'));
  const FRAC = /\d+\s*\/\s*2\b/;

  console.log('1. 行程用了半小时：读数写小数');
  await open('tv-meet');
  {
    const g = await p.evaluate(() => { const g = document.querySelector('.card svg.bdy [data-grip="t"]'), r = g.getBoundingClientRect(), sv = document.querySelector('.card svg.bdy'); return { x: r.x + r.width / 2, y: r.y + r.height / 2, z: sv.getBoundingClientRect().width / +sv.getAttribute('width') }; });
    const q = await p.evaluate(() => Object.values(UI.S.scene.entities).find((x) => x.type === 'travelbench').props);
    const x1 = g.x + 2.5 * 290 / q.tmax * g.z;
    await p.mouse.move(g.x, g.y); await p.mouse.down(); await p.mouse.move((g.x + x1) / 2, g.y, { steps: 5 }); await p.mouse.move(x1, g.y, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(300);
  }
  const tp = await p.evaluate(() => Object.values(UI.S.scene.entities).find((x) => x.type === 'travelbench').props);
  ok(tp.t === 2 && tp.half === true, '真实鼠标把时间条拖到 2.5 小时');
  let txt = await allText();
  ok(txt.includes('10 × 2.5 = 25') && txt.includes('两人相距 52.5'), '卡片上写 10 × 2.5 = 25、两人相距 52.5');
  ok(/两人相距多少\s*52\.5/.test(txt), '左边“台面上现在”写 52.5（以前写 105/2）');
  ok(!FRAC.test(txt), '界面上没有“5/2”“105/2”这类分数' + (FRAC.test(txt) ? '：' + txt.match(FRAC)[0] : ''));
  await p.click('.nowbox .nowwhy'); await p.waitForTimeout(300);
  txt = await allText();
  ok(await p.evaluate(() => document.getElementById('dlg').classList.contains('open')) && txt.includes('52.5') && !FRAC.test(txt), '点“怎么来的？”：对话框里写 52.5，也没有分数');
  await shot('g1-travel-half.png');
  await closeDlg();
  const pt = p.locator('.card .hd .gchip.pt').first();
  if (await pt.count()) { await pt.click(); await p.waitForTimeout(250); }
  txt = await allText();
  ok(!FRAC.test(txt), '点“显示口”以后也没有分数');
  ok(await p.evaluate(() => { const e = Object.values(UI.S.scene.entities).find((x) => x.type === 'travelbench'), D = UI.S.D[e.id].out; return U.showVal(D.t) === '2.5' && U.showVal(D.sb) === '12.5' && U.Q.show(D.t.data) === '5/2'; }), '读数按输出口的声明写小数（2.5、12.5），值本身还是精确的 5/2');
  ok(await p.evaluate(() => U.showVal(U.val('num', U.Q(5, 2))) === '5/2' && U.showVal(U.val('num', U.Q(1, 3), { dim: null })) === '1/3'), '没声明的读数（分数台）照旧写分数');

  console.log('2. 台面底下的几条互不重叠、都在台面里');
  const bars = () => p.evaluate(() => {
    const R = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? { n: s, l: r.left, t: r.top, r: r.right, b: r.bottom } : null; };
    return { wrap: R('#stagewrap'), list: [R('#zoom'), R('#clockbar'), R('#fabr'), R('#stepbars .stepbar')].filter(Boolean) };
  });
  const check = async (tag) => {
    const { wrap, list } = await bars();
    const inside = list.every((x) => x.l >= wrap.l - 0.5 && x.r <= wrap.r + 0.5 && x.t >= wrap.t - 0.5 && x.b <= wrap.b + 0.5);
    let clash = '';
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i], c = list[j]; if (a.l < c.r - 0.5 && c.l < a.r - 0.5 && a.t < c.b - 0.5 && c.t < a.b - 0.5) clash = a.n + ' 和 ' + c.n; }
    ok(inside && !clash && list.length >= 3, tag + '：' + list.length + ' 条都在台面里、互不重叠' + (clash ? '（' + clash + ' 重叠）' : '') + (inside ? '' : '（有一条出了台面）'));
    // “适应”按钮正中间点得到（最上面的就是它）
    ok(await p.evaluate(() => { const r = document.getElementById('zfit').getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!e && e.closest('#zfit') !== null; }), tag + '：“适应”没被盖住');
  };
  const sizes = [[1024, 768, 'open'], [1024, 768, 'rail'], [1280, 800], [1440, 900], [760, 700]];
  for (const [w, h, left] of sizes) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(300);
    for (const id of ['tv-meet', 'ef4-3x2-x10']) {
      await open(id);
      const tag = w + '×' + h + (left ? (left === 'open' ? ' 左栏展开' : ' 左栏收起') : '') + ' ' + (id === 'tv-meet' ? '行程' : '联动组');
      if (left) {
        const isRail = () => p.evaluate(() => document.body.classList.contains('rail-l'));
        if ((await isRail()) !== (left === 'rail')) { await p.click('#lrail'); await p.waitForTimeout(350); }
        if ((await isRail()) !== (left === 'rail')) { ok(false, tag + '：左栏没切过去'); continue; }
      }
      await check(tag);
      if (w === 1024 && left === 'open' && id === 'tv-meet') {
        await shot('g1-bars-1024-left-open.png');
        // 真实鼠标点“适应”：以前点到的是时钟条
        // 先点两下“+”放大，再点“适应”回来（playwright 的 click 会查按钮有没有被别的东西盖住，盖住了就点不成）
        const zf = await p.evaluate(() => document.getElementById('zv').textContent);
        await p.click('#zin'); await p.click('#zin'); await p.waitForTimeout(200);
        const z0 = await p.evaluate(() => document.getElementById('zv').textContent);
        let clicked = true; await p.click('#zfit', { timeout: 3000 }).catch(() => { clicked = false; });
        await p.waitForTimeout(300);
        const z1 = await p.evaluate(() => document.getElementById('zv').textContent);
        ok(clicked && z0 !== zf && z1 === zf, '1024×768 左栏展开：真实鼠标点得到“适应”（' + zf + ' → 放大 ' + z0 + ' → 适应 ' + z1 + '）');
      }
      if (w === 760 && id === 'ef4-3x2-x10') await shot('g1-bars-760-group.png');
      if (w === 1024 && left === 'rail' && id === 'ef4-3x2-x10') await shot('g1-bars-1024-group.png');
      if (left === 'rail' && id === 'ef4-3x2-x10') { await open('tv-meet'); if (await p.evaluate(() => document.body.classList.contains('rail-l'))) { await p.click('#lrail'); await p.waitForTimeout(300); } }   // 收起是记住的偏好：量完再展开，后面的大小照平时（左栏展开）量
    }
  }

  console.log('3. 时钟条收紧：一个倍速按钮，点一下换下一档');
  await p.setViewportSize({ width: 1280, height: 800 }); await p.waitForTimeout(300);
  await open('tv-meet');
  if (!(await p.evaluate(() => document.getElementById('clockbar').classList.contains('compact')))) {
    await p.setViewportSize({ width: 1180, height: 800 }); await p.waitForTimeout(300); await open('tv-meet');
  }
  ok(await p.evaluate(() => document.getElementById('clockbar').classList.contains('compact') && [...document.querySelectorAll('#clockbar .rate button')].filter((x) => x.offsetWidth).length === 1), '窄一点的台面：时钟条收紧，倍速只剩一个按钮');
  const r0 = await p.evaluate(() => UI.S.scene.clock.rate);
  await p.click('#clockbar .rate button.on'); await p.waitForTimeout(200);
  const r1 = await p.evaluate(() => UI.S.scene.clock.rate);
  await p.click('#clockbar .rate button.on'); await p.waitForTimeout(200);
  const r2 = await p.evaluate(() => UI.S.scene.clock.rate);
  ok(r0 === 1 && r1 === 4 && r2 === 20, '点一下换下一档：' + r0 + '× → ' + r1 + '× → ' + r2 + '×');
  await check('1280×800 收紧以后');
  await shot('g1-bars-compact.png');

  ok(errs.length === 0, '控制台 0 报错' + (errs.length ? '：' + errs[0] : ''));
  console.log('\nG1 读数与外框测试：' + pass + ' 通过，' + fail + ' 失败');
  await b.close(); process.exit(fail ? 1 : 0);
})();
