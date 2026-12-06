/* node tests/ui-h1-bars.js —— 补“没做到”一轮 H1（2026-12-06）：台面底下几条在别的器材、别的模式下逐个量，真实鼠标测试。
 *  上一轮（G1，tests/ui-g1-bars.js）只量了行程和联动组两种题。这一轮逐个量：
 *    普通题（统计、分数条）、低年级大按钮（统计、行程）、几何题（工作区抽屉收着）、工作区抽屉打开、低年级的几何题抽屉打开，
 *    各在 1024×768、1280×800、760×700 下：缩放条、时钟条、“为什么 / 我的发现”（联动组还有步骤栏）都在台面里、互不重叠，
 *    几何题的工作区抽屉也不和它们重叠；真实鼠标点“+”再点“适应”点得到、能回到原来的大小。
 *  很窄的台面（400×700：缩放条和“为什么”一行都放不下）：“为什么”上到第二行（在缩放条上面）、时钟条再上一行，
 *    互不重叠、都在台面里；联动组的步骤栏也让开；低年级大按钮在 440×700 时同样；真实鼠标点得到“适应”和“为什么”。
 * 需要 playwright（NODE_PATH 指向它的 node_modules）。截图存到 SHOT_DIR（不设就不存）。 */
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const url = 'file:///' + path.join(__dirname, '..', 'index.html').split(path.sep).join('/');
const SP = process.env.SHOT_DIR;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ok   ' + m); } else { fail++; console.log('  FAIL ' + m); } };

(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1024, height: 768 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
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
      UI.Stage.render();
    });
    await closeDlg(); await p.waitForTimeout(250);
  };
  const setYoung = async (on) => { if ((await p.evaluate(() => UI.Young.get())) !== on) { await p.evaluate(() => UI.Young.toggle()); await p.waitForTimeout(150); } };
  // 工作区抽屉：want = true 展开、false 收起（真实鼠标点抽屉上的“工作区 / 收起”）
  const setDrawer = async (want) => {
    const folded = () => p.evaluate(() => { const d = document.querySelector('.wsx'); return d ? d.classList.contains('wsx-folded') : null; });
    const f = await folded(); if (f === null) return false;
    if (f === want) { await p.click('.wsx .wsx-fold'); await p.waitForTimeout(350); }
    return (await folded()) === !want;
  };
  const bars = () => p.evaluate(() => {
    const R = (e, n) => { if (!e) return null; const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).display !== 'none' ? { n, l: r.left, t: r.top, r: r.right, b: r.bottom } : null; };
    return { wrap: R(document.querySelector('#stagewrap'), '台面'), list: [R(document.querySelector('#zoom'), '缩放条'), R(document.querySelector('#clockbar'), '时钟条'), R(document.querySelector('#fabr'), '为什么'), R(document.querySelector('#stepbars .stepbar'), '步骤栏')].filter(Boolean),
      drawer: [...document.querySelectorAll('.wsx')].map((e) => R(e, e.classList.contains('wsx-folded') ? '抽屉（收着）' : '抽屉（展开）')).filter(Boolean) };
  });
  const clashOf = (list) => { for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i], c = list[j]; if (a.l < c.r - 0.5 && c.l < a.r - 0.5 && a.t < c.b - 0.5 && c.t < a.b - 0.5) return a.n + ' 和 ' + c.n; } return ''; };
  const hitOk = (sel) => p.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!e && !!e.closest(sel); }, sel);
  const check = async (tag) => {
    const { wrap, list, drawer } = await bars();
    const out = list.filter((x) => x.l < wrap.l - 0.5 || x.r > wrap.r + 0.5 || x.t < wrap.t - 0.5 || x.b > wrap.b + 0.5).map((x) => x.n);
    const clash = clashOf(list.concat(drawer));
    ok(list.length >= 3 && !out.length && !clash, tag + '：' + list.map((x) => x.n).join('、') + (drawer.length ? '（还有' + drawer.map((x) => x.n).join('') + '）' : '') + ' 都在台面里、互不重叠' + (clash ? '（' + clash + ' 重叠）' : '') + (out.length ? '（' + out.join('、') + ' 出了台面）' : ''));
    // 真实鼠标：点两下“+”，再点“适应”（playwright 的 click 会查按钮有没有被别的东西盖住）
    const z0 = await p.evaluate(() => document.getElementById('zv').textContent);
    await p.click('#zin'); await p.click('#zin'); await p.waitForTimeout(150);
    const z1 = await p.evaluate(() => document.getElementById('zv').textContent);
    let clicked = true; await p.click('#zfit', { timeout: 3000 }).catch(() => { clicked = false; });
    await p.waitForTimeout(250);
    const z2 = await p.evaluate(() => document.getElementById('zv').textContent);
    ok(clicked && z1 !== z0 && z2 === z0 && await hitOk('#zfit'), tag + '：真实鼠标点得到“适应”（' + z0 + ' → ' + z1 + ' → ' + z2 + '）');
    return { wrap, list };
  };
  const CASES = [
    { id: 'g8-median-core', tag: '普通题（统计）' },
    { id: 'fa-add', tag: '普通题（分数条）' },
    { id: 'g2-data-mode-core', young: true, tag: '低年级大按钮（统计）' },
    { id: 'tv-meet', young: true, tag: '低年级大按钮（行程）' },
    { id: 'geo-pgram-cut', drawer: false, tag: '几何题（抽屉收着）' },
    { id: 'geo-pgram-cut', drawer: true, tag: '几何题（工作区抽屉打开）' },
    { id: 'geo-pgram-cut', drawer: true, young: true, tag: '低年级几何题（抽屉打开）' },
  ];

  console.log('1. 别的器材、别的模式：三种窗口大小逐个量');
  for (const [w, h] of [[1024, 768], [1280, 800], [760, 700]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(300);
    for (const cs of CASES) {
      await setYoung(!!cs.young);
      await open(cs.id);
      const tag = w + '×' + h + ' ' + cs.tag;
      if (cs.drawer !== undefined) ok(await setDrawer(cs.drawer), tag + '：真实鼠标把抽屉' + (cs.drawer ? '打开' : '收起'));
      await check(tag);
      if (w === 1024 && cs.drawer === true && !cs.young) await shot('h1-bars-1024-drawer.png');
      if (w === 760 && cs.young && cs.id === 'tv-meet') await shot('h1-bars-760-young.png');
    }
  }
  await setYoung(false);

  console.log('2. 很窄的台面：缩放条和“为什么”一行放不下');
  const narrow = async (w, h, id, young, tag) => {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(300);
    await setYoung(young); await open(id);
    const { wrap, list } = await check(w + '×' + h + ' ' + tag);
    const by = (n) => list.find((x) => x.n === n);
    const z = by('缩放条'), f = by('为什么'), c = by('时钟条'), st = by('步骤栏');
    ok(z.r - z.l + 8 + (f.r - f.l) > wrap.r - wrap.l - 24, tag + '：台面 ' + Math.round(wrap.r - wrap.l) + ' 宽，缩放条和“为什么”一行确实放不下');
    ok(f.b <= z.t + 0.5 && c.b <= f.t + 0.5, tag + '：“为什么”上到第二行（在缩放条上面），时钟条在它上面一行');
    if (st) ok(st.b <= c.t + 0.5, tag + '：联动组的步骤栏在时钟条上面，没被盖住');
    // 真实鼠标点“为什么”：打开“为什么”对话框（没被别的条盖住）
    let clicked = true; await p.click('#why', { timeout: 3000 }).catch(() => { clicked = false; });
    await p.waitForTimeout(300);
    ok(clicked && await p.evaluate(() => document.getElementById('dlg').classList.contains('open')), tag + '：真实鼠标点得到“为什么”（对话框打开了）');
    await closeDlg(); await p.waitForTimeout(150);
  };
  await narrow(400, 700, 'tv-meet', false, '行程');
  await shot('h1-bars-400-narrow.png');
  await narrow(400, 700, 'ef4-3x2-x10', false, '联动组');
  await shot('h1-bars-400-group.png');
  await narrow(440, 700, 'g2-data-mode-core', true, '低年级大按钮');
  await shot('h1-bars-440-young.png');
  await setYoung(false);

  ok(errs.length === 0, '控制台 0 报错' + (errs.length ? '：' + errs[0] : ''));
  console.log('\nH1 台面底下几条测试：' + pass + ' 通过，' + fail + ' 失败');
  await b.close(); process.exit(fail ? 1 : 0);
})();
