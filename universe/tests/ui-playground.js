/* node tests/ui-playground.js —— 孩子自己动手创作、操场（试验台增强 8，2026-11-28）：真实鼠标测试。
 *  1. 自己拼公式：“猜想与反例”上点“✏ 我自己拼”，一块一块点积木拼出 n × 3 + 1，点“下一个 n”试到 10，做完；撤销一次退一步。
 *     同学拼的 n × 2 + 2：点“下一个 n”找到反例 n = 2，点“⌫ 退一格”改成 n × 3 + 1，“一直试到 100”。
 *  2. 我还想问：做完的报告里点“实验报告”，点一句现成的问句、点“存下来”；刷新页面再打开同一题的报告，还在。
 *  3. 打包器材：台面上 x → ×3 → +1，菜单“打包器材…”里把 x 的勾去掉、点一个现成的名字、点“打包”；器材架“我的器材”里有它，点一下放到台面上；
 *     刷新以后器材架和台面上都还在；“我的器材…”里改名；台面上还在用时不让删，清空台面以后能删，刷新后不回来。
 *  4. 操场：实验库最上面的“🛝 去操场玩”→ 挑操作台 → 三张目标卡（每张有 🔊，打桩的语音读出来）。
 *     🎯 让结果等于几（猜想与反例，n 等于 4）：点读数、点 +1，开始，点“下一个 n”做到；⭐ 存进我的发现（“我的发现”里看得到）；📤 出给同学拿到分享码。
 *     📈 找规律（线段图：甲有几段 → 一共）：先猜，点 + 两次，用左边的积木拼 n × 5 + 5，两步都亮；
 *     🔍 找出所有（线段图：一共 = 25，找 2 种）：甲 + 一段是一种，退回去乙 + 一段是第二种。
 *  5. 同学打开分享链接（另一个浏览器、干净的存储）：直接就是这道有步骤的题，第三层提示是出题人的做法；也能在操场里贴分享码打开。
 *  6. 我的器材与操场（2026-12-05，G4）：打包好点“🔄 换成打包好的器材”，四台换成一台、外面的线接好、结果不变，撤销一次回到原来，重做；
 *     打包器材的“? 怎么玩”自动写（拖进 1 个数 → 出来……，比如接上 2 → 出来 7）；可能性台的“找出所有”灰着、点了说为什么；
 *     分一分“让余数等于 15”先说做不到、硬点开始不开题，换成 5 就做得到；“找出所有”说全部数过了；小数点挪位用积木“^ 几次方”拼出 1 ÷ 4 × 10 ^ n。
 *  全程控制台 0 报错；截图存到 $SP（文件名 f4- 开头，第 6 段 g4- 开头），没有 SP 就存到 tests/shots。
 * 需要 playwright（NODE_PATH 指向它的 node_modules）。 */
'use strict';
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file:///' + path.join(__dirname, '..', 'index.html').split(path.sep).join('/');
const SHOTS = process.env.SP || path.join(__dirname, 'shots');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ok   ' + m); } else { fail++; console.log('  FAIL ' + m); } };
const STUB = () => {
  window.__said = [];
  class Ut { constructor(t) { this.text = t; this.lang = ''; this.voice = null; this.rate = 1; } }
  const s = { getVoices: () => [{ lang: 'zh-CN', name: 'stub-zh' }], speak: (u) => window.__said.push(u.text), cancel: () => {}, addEventListener: () => {} };
  Object.defineProperty(window, 'speechSynthesis', { value: s, configurable: true });
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Ut, configurable: true });
};

(async () => {
  if (!fs.existsSync(SHOTS)) fs.mkdirSync(SHOTS, { recursive: true });
  const shot = (p, name) => p.screenshot({ path: path.join(SHOTS, 'f4-' + name + '.png') });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); await ctx.addInitScript(STUB);
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url); await p.waitForTimeout(500);
  await p.evaluate(() => { try { localStorage.clear(); } catch (e) { /* */ } }); await p.reload(); await p.waitForTimeout(600);
  const closeDlg = () => p.evaluate(() => UI.Panels.closeDialog());
  const quiet = () => p.evaluate(() => { for (const k of Object.keys(UI.S.help || {})) UI.S.help[k] = false; UI.Stage.render(); });
  const open = async (id) => {
    await closeDlg(); await p.evaluate((id) => UI.App.openProblem(id, 'practice'), id); await p.waitForTimeout(250);
    await p.evaluate(() => { document.querySelectorAll('#leftbody [data-pred="skip"]').forEach((x) => x.click()); });
    await quiet(); await p.waitForTimeout(150);
  };
  const props = () => p.evaluate(() => { const e = Object.values(UI.S.scene.entities).find((x) => x.type === 'conjbench'); return Object.assign({}, e.props); });
  const done = (id) => p.evaluate((id) => !!(UI.S.run && UI.S.run.ms[id] && UI.S.run.ms[id].done), id);
  const cardBtn = (text) => p.locator('.card svg.bdy [data-pick-set]', { hasText: text }).first();
  const blk = (b) => p.locator('.card svg.bdy g[data-block="' + b + '"] > g[data-pick-set]');
  const waitDone = () => p.waitForFunction(() => document.querySelector('#dlg.open') && /做完了/.test(document.querySelector('#dlg .box').textContent), null, { timeout: 4000 }).then(() => true, () => false);

  console.log('1. 自己拼公式');
  await open('own-formula-squares');
  ok(await p.locator('.card svg.bdy [data-own-btn]').count() === 1, '卡片上有“✏ 我自己拼”');
  await p.locator('.card svg.bdy [data-own-btn] [data-pick-set]').click(); await p.waitForTimeout(200);
  ok((await props()).pick === 9 && await p.locator('.card svg.bdy [data-own-bar]').count() === 1, '点一下：卡片下面出来积木条');
  for (const x of ['n', '×', '3', '+', '1']) { await blk(x).click(); await p.waitForTimeout(120); }
  ok((await props()).mine === 'n × 3 + 1' && /我拼的公式：n × 3 \+ 1/.test(await p.locator('.card svg.bdy [data-own-show]').textContent()), '一块一块点积木：拼出 n × 3 + 1');
  ok(await done('own'), '第 1 步亮：用积木拼好一个公式');
  await shot(p, 'own-formula');
  for (let i = 0; i < 9; i++) { await cardBtn('下一个 n').click(); await p.waitForTimeout(90); }
  ok((await props()).n === 10 && await done('good'), '点“下一个 n”试到 10：都对，做完');
  ok(await waitDone(), '弹出“做完了”');
  await closeDlg(); await p.keyboard.press('Control+z'); await p.waitForTimeout(200);
  ok((await props()).n === 9, '撤销一次：退回 n = 9');

  await open('own-formula-fix');
  ok(/n × 2 \+ 2/.test(await p.locator('.card svg.bdy [data-own-show]').textContent()), '同学拼的公式写在卡片上：n × 2 + 2');
  await cardBtn('下一个 n').click(); await p.waitForTimeout(150);
  ok(await done('cex') && /反例：n = 2/.test(await p.locator('.card svg.bdy [data-msg]').textContent()), '点“下一个 n”：n = 2 是反例');
  for (let i = 0; i < 3; i++) { await blk('⌫').click(); await p.waitForTimeout(100); }
  ok((await props()).mine === 'n ×', '“⌫ 退一格”三次：剩下 n ×');
  ok(/还差一块/.test(await p.locator('.card svg.bdy [data-own-show]').textContent()), '没拼完：卡片上说还差一块');
  for (const x of ['3', '+', '1']) { await blk(x).click(); await p.waitForTimeout(100); }
  await cardBtn('一直试到 100').click(); await p.waitForTimeout(200);
  ok((await props()).mine === 'n × 3 + 1' && await done('good'), '改成 n × 3 + 1，一直试到 100：都对，做完');
  ok(await p.evaluate(() => !UI.S.inspOpen), '全程没有打开属性面板');

  console.log('2. 我还想问');
  ok(await waitDone(), '弹出“做完了”');
  await p.click('#dlg-inquiry'); await p.waitForTimeout(200);
  await p.locator('#dlg [data-ask-add]', { hasText: '总是这样吗' }).click();
  await p.locator('#dlg [data-ask-add]', { hasText: '数再大一点呢' }).click();
  await p.click('#dlg-ask'); await p.waitForTimeout(150);
  ok(/存好了/.test(await p.locator('#ask-saved').textContent()), '点两句现成的问句、点“存下来”');
  await shot(p, 'ask-saved');
  await p.reload(); await p.waitForTimeout(700); await closeDlg();
  const askNow = await p.evaluate(() => { const r = U.Inquiry.report(U.Events.log, 'own-formula-fix', U.problems); UI.Panels.dialog(UI.Panels.inquiryHtml(r, U.problemById('own-formula-fix'))); return document.getElementById('asks').value; });
  ok(askNow === '总是这样吗？\n数再大一点呢？', '刷新以后再打开报告：“我还想问”还在');
  await closeDlg();

  console.log('3. 打包器材');
  await p.evaluate(() => {
    UI.App.openFree(); UI.Intent.run('clear');
    UI.App.build((A) => {
      const x = A({ t: 'add', type: 'num', x: 60, y: 60, props: { n: 2 } }).id, k3 = A({ t: 'add', type: 'num', x: 60, y: 260, props: { n: 3 } }).id, k1 = A({ t: 'add', type: 'num', x: 360, y: 260, props: { n: 1 } }).id;
      const m = A({ t: 'add', type: 'op', x: 300, y: 60, props: { op: 2 } }).id, a = A({ t: 'add', type: 'op', x: 560, y: 60, props: { op: 0 } }).id;
      A({ t: 'link', from: x, fromPort: 'v', to: m, toPort: 'a' }); A({ t: 'link', from: k3, fromPort: 'v', to: m, toPort: 'b' });
      A({ t: 'link', from: m, fromPort: 'r', to: a, toPort: 'a' }); A({ t: 'link', from: k1, fromPort: 'v', to: a, toPort: 'b' });
    }, '搭一个 ×3+1');
    UI.Panels.closeDialog();
  });
  await p.waitForTimeout(200);
  const xid = await p.evaluate(() => Object.values(UI.S.scene.entities).find((e) => e.type === 'num' && e.props.n === 2).id);
  await p.click('#menubtn'); await p.click('#menu [data-m="pack"]'); await p.waitForTimeout(200);
  ok(await p.locator('#dlg [data-mt-ent]').count() === 5, '打包对话框：台面上 5 台都列出来，默认都勾上');
  await p.locator('#dlg [data-mt-ent="' + xid + '"]').click(); await p.waitForTimeout(200);
  const ports = await p.evaluate(() => ({ ins: [...document.querySelectorAll('#dlg [data-mt-in]')].filter((x) => x.checked).map((x) => x.parentElement.textContent.trim()), outs: [...document.querySelectorAll('#dlg [data-mt-out]')].filter((x) => x.checked).map((x) => x.parentElement.textContent.trim()) }));
  ok(ports.ins.length === 1 && ports.outs.length === 1, '去掉 x 的勾：进口是接 x 的那个口，出口是最后一台的结果（' + ports.ins.join('、') + ' → ' + ports.outs.join('、') + '）');
  await p.locator('#dlg [data-mt-name]', { hasText: '魔法盒' }).click();
  await shot(p, 'pack-dialog');
  await p.locator('#dlg [data-mt="dopack"]').click(); await p.waitForTimeout(300);
  ok(await p.locator('#dlg [data-mt-swap]').count() === 1, '打包好：问要不要换成新器材（2026-12-05 G4），这里点“先不换”');
  await p.click('#dlg-close'); await p.waitForTimeout(150);
  const mid = await p.evaluate(() => U.MacroStore.mine()[0]);
  ok(!!mid && await p.locator('#shelfbody .tile[data-type="' + mid + '"]').count() >= 1 && /魔法盒/.test(await p.locator('#shelfbody .tile[data-type="' + mid + '"]').last().textContent()), '打包好：器材架“我的器材”里有「魔法盒」');
  ok(await p.evaluate((mid) => { const W = U.World, s = W.blank(), n = W.add(s, 'num', 0, 0, { n: 5 }), m = W.add(s, mid, 0, 0, {}); s.links.push({ id: 'l', from: n, fromPort: 'v', to: m, toPort: Object.keys(U.types[mid].inputs)[0] }); const D = W.evaluate(s); return U.Q.show(Object.values(D[m].out)[0].data); }, mid) === '16', '「魔法盒」接 5 得 16（5 × 3 + 1）');
  await p.locator('#shelfbody .tile[data-type="' + mid + '"]').last().click(); await p.waitForTimeout(300);
  ok(await p.evaluate((mid) => Object.values(UI.S.scene.entities).some((e) => e.type === mid), mid), '点一下：放到台面上');
  await shot(p, 'pack-shelf');
  await p.reload(); await p.waitForTimeout(700); await closeDlg();
  ok(await p.locator('#shelfbody .tile[data-type="' + mid + '"]').count() >= 1 && await p.evaluate((mid) => Object.values(UI.S.scene.entities).some((e) => e.type === mid), mid), '刷新以后：器材架和台面上都还在');
  await p.click('#menubtn'); await p.click('#menu [data-m="mytools"]'); await p.waitForTimeout(200);
  await p.locator('#dlg [data-mt-ren="' + mid + '"]').click(); await p.locator('#dlg [data-mt-name]', { hasText: '火箭机' }).click(); await p.locator('#dlg [data-mt-renok]').click(); await p.waitForTimeout(200);
  ok(/火箭机/.test(await p.locator('#shelfbody .tile[data-type="' + mid + '"]').last().textContent()) && /火箭机/.test(await p.locator('#dlg .mt-nm').textContent()), '改名：点“火箭机”，器材架上跟着变');
  await p.locator('#dlg [data-mt-del="' + mid + '"]').click(); await p.waitForTimeout(200);
  ok(/还在台面上用着/.test(await p.locator('#dlg').textContent()) && !!(await p.evaluate((mid) => U.types[mid], mid)), '台面上还在用：不让删，说清楚为什么');
  await closeDlg(); await p.click('#clear'); await p.waitForTimeout(150); await p.click('#dlg-confirm'); await p.waitForTimeout(200);
  await p.click('#menubtn'); await p.click('#menu [data-m="mytools"]'); await p.waitForTimeout(200);
  await p.locator('#dlg [data-mt-del="' + mid + '"]').click(); await p.waitForTimeout(150); await p.locator('#dlg [data-mt-delok]').click(); await p.waitForTimeout(200);
  ok(await p.locator('#shelfbody .tile[data-type="' + mid + '"]').count() === 0, '清空台面以后：删除了，器材架上没有了');
  await p.reload(); await p.waitForTimeout(700); await closeDlg();
  ok(await p.evaluate((mid) => !U.types[mid] && U.MacroStore.list().length === 0, mid), '刷新以后也没有了');

  console.log('4. 操场');
  await p.click('#ltabs [data-tab="lab"]'); await p.waitForTimeout(150);
  ok(await p.locator('#leftbody [data-play-open]').isVisible(), '实验库里有“🛝 去操场玩”');
  await p.locator('#leftbody [data-play-open]').click(); await p.waitForTimeout(250);
  ok(await p.locator('#dlg [data-pg-type]').count() > 30, '第一步：挑操作台（图标 + 名字）');
  await shot(p, 'play-benches');
  await p.locator('#dlg [data-pg-type="conjbench"]').click(); await p.waitForTimeout(200);
  ok(await p.locator('#dlg [data-pg-kind]').count() === 3, '第二步：三张目标卡');
  await p.locator('#dlg [data-pg-kind="rule"] [data-pg-say]').click();
  ok(await p.evaluate(() => window.__said.some((t) => /找规律/.test(t))), '目标卡上的 🔊：读出“找规律……”');
  await p.locator('#dlg [data-pg-kind="hit"]').click(); await p.waitForTimeout(150);
  await p.locator('#dlg [data-pg-port="n"]').click(); await p.waitForTimeout(150);
  ok(await p.locator('#dlg [data-pg-value]').getAttribute('data-pg-value') === '4', '点读数“现在试的 n”：目标先定成 4（现在 1，多 3）');
  await p.locator('#dlg [data-pg-num="1"]').click(); await p.locator('#dlg [data-pg-num="-1"]').click(); await p.waitForTimeout(100);
  ok(await p.locator('#dlg [data-pg-value]').getAttribute('data-pg-value') === '4', '点 +1、−1：还是 4');
  await shot(p, 'play-goal');
  await p.locator('#dlg [data-pg-go]').click(); await p.waitForTimeout(400); await quiet();
  ok(await p.evaluate(() => !!(UI.S.problem && UI.S.problem.play && UI.S.mode === 'practice')), '开始：成了一道练习题');
  ok(/让「现在试的 n」等于 4/.test(await p.locator('#leftbody').textContent()), '左边步骤：让「现在试的 n」等于 4');
  await cardBtn('n²').click(); await p.waitForTimeout(120);
  for (let i = 0; i < 3; i++) { await cardBtn('下一个 n').click(); await p.waitForTimeout(100); }
  ok(await done('hit') && await waitDone(), '先点一个公式（n²），再点“下一个 n”三次：做到了，弹出“做完了”');
  await p.locator('#dlg [data-pg-find]').click(); await p.waitForTimeout(150);
  ok(await p.evaluate(() => U.Events.log.some((e) => e.type === 'find' && /等于 4/.test(e.data.title))), '⭐ 存进我的发现');
  await p.locator('#dlg [data-pg-share]').click(); await p.waitForTimeout(150);
  const code = await p.locator('#sharetext').inputValue(), link = await p.locator('#pg-link').inputValue();
  ok(code.length > 20 && link.includes('#play=' + code), '📤 出给同学：分享码和链接');
  await shot(p, 'play-share');
  await closeDlg(); await p.click('#found'); await p.waitForTimeout(150);
  ok(await p.locator('#dlg .pg-find').count() === 1 && /等于 4/.test(await p.locator('#dlg .pg-finds').textContent()), '“我的发现”里看得到操场的发现');
  await shot(p, 'play-found');
  await closeDlg();

  // 找规律：线段图，甲有几段 → 一共
  await p.click('#ltabs [data-tab="lab"]'); await p.locator('#leftbody [data-play-open]').click(); await p.waitForTimeout(200);
  await p.locator('#dlg [data-pg-type="tapebench"]').click(); await p.locator('#dlg [data-pg-kind="rule"]').click(); await p.waitForTimeout(150);
  ok(await p.locator('#dlg [data-pg-pair="ka|ka"]').count() === 0, '找规律：不列“改甲有几段看甲有几段”这种一样的');
  await p.locator('#dlg [data-pg-pair="ka|sum"]').click(); await p.locator('#dlg [data-pg-go]').click(); await p.waitForTimeout(350); await quiet();
  ok(/动手之前先猜/.test(await p.locator('#leftbody').textContent()), '先猜：「甲有几段」多 1，「一共」会怎样？');
  await p.locator('#leftbody [data-pred]', { hasText: '跟着变大' }).click(); await p.waitForTimeout(150);
  for (let i = 0; i < 2; i++) { await cardBtn('甲：加一段').click(); await p.waitForTimeout(150); }
  ok(await done('try'), '点两次“甲：加一段”：试了 3 个不同的数');
  for (const x of ['n', '×', '4']) { await p.locator('#leftbody [data-pg-blk="' + x + '"]').click(); await p.waitForTimeout(100); }
  ok(/反例/.test(await p.locator('#leftbody .pg-check').textContent()) && !(await done('rule')), '先拼 n × 4：左边说出反例，这一步不亮');
  await p.locator('#leftbody [data-pg-blk="⌫"]').click(); await p.waitForTimeout(100);
  for (const x of ['5', '+', '5']) { await p.locator('#leftbody [data-pg-blk="' + x + '"]').click(); await p.waitForTimeout(100); }
  ok(await done('rule') && /都对上了/.test(await p.locator('#leftbody .pg-check').textContent()), '改成 n × 5 + 5：代进去都对，做完');
  await shot(p, 'play-rule');
  ok(await waitDone(), '弹出“做完了”');
  ok(/跟着变大/.test(await p.locator('#dlg .cmp').textContent()), '报告里：你的猜想和实际结果并排（跟着变大）');
  await closeDlg();

  // 找出所有：线段图，一共 = 25，找 2 种
  await p.click('#ltabs [data-tab="lab"]'); await p.locator('#leftbody [data-play-open]').click(); await p.waitForTimeout(200);
  await p.locator('#dlg [data-pg-type="tapebench"]').click(); await p.locator('#dlg [data-pg-kind="all"]').click(); await p.waitForTimeout(150);
  await p.locator('#dlg [data-pg-port="sum"]').click(); await p.waitForTimeout(100);
  await p.locator('#dlg [data-pg-num="1"]').click(); await p.locator('#dlg [data-pg-num="1"]').click(); await p.locator('#dlg [data-pg-k="-1"]').click(); await p.waitForTimeout(100);
  ok(await p.locator('#dlg [data-pg-value]').getAttribute('data-pg-value') === '35' && await p.locator('#dlg [data-pg-kv]').getAttribute('data-pg-kv') === '2', '找出所有（台面接着上一题，一共 30）：「一共」等于 35，找 2 种');
  const total = +(await p.locator('#dlg [data-pg-total]').getAttribute('data-pg-total'));
  ok(total >= 2 && new RegExp('一共有 ' + total + ' 种').test(await p.locator('#dlg [data-pg-total]').textContent()), '定目标时就写出：在这台上（范围写清楚）一共有 ' + total + ' 种');
  await p.locator('#dlg [data-pg-go]').click(); await p.waitForTimeout(350); await quiet();
  const allBox = () => p.locator('#leftbody [data-pg-all]');
  ok(await allBox().getAttribute('data-pg-all') === 'left' && (await allBox().textContent()).includes('找到 0 种，一共 ' + total + ' 种，还差 ' + total + ' 种'), '左边：找到 0 种，一共 ' + total + ' 种，还差 ' + total + ' 种');
  await cardBtn('甲：加一段').click(); await p.waitForTimeout(150);
  ok(await done('w1') && (await allBox().textContent()).includes('还差 ' + (total - 1) + ' 种'), '甲加一段：第 1 种；左边说还差 ' + (total - 1) + ' 种');
  await cardBtn('甲：去掉一段').click(); await p.waitForTimeout(150); await cardBtn('乙：加一段').click(); await p.waitForTimeout(150);
  ok(await done('w2') && await waitDone(), '退回去、乙加一段：第 2 种，做完');
  ok((await allBox().textContent()).includes('还差 ' + (total - 2) + ' 种') && !/找全了/.test(await p.locator('#leftbody').textContent()), '做完了 2 种，可是没找全：左边还写着还差 ' + (total - 2) + ' 种，不说“找全了”');
  await shot(p, 'play-all');
  await closeDlg();

  // 找出所有，找全：分一分，17 个每份几个，余数是 3 —— 一共只有 2 种（每份 7 个、每份 14 个）
  await p.click('#ltabs [data-tab="lab"]'); await p.locator('#leftbody [data-play-open]').click(); await p.waitForTimeout(200);
  await p.locator('#dlg [data-pg-type="groupbench"]').click(); await p.locator('#dlg [data-pg-kind="all"]').click(); await p.waitForTimeout(150);
  await p.locator('#dlg [data-pg-port="r"]').click(); await p.waitForTimeout(150);
  for (let i = 0; i < 2; i++) { await p.locator('#dlg [data-pg-num="-1"]').click(); await p.waitForTimeout(80); }
  ok(await p.locator('#dlg [data-pg-value]').getAttribute('data-pg-value') === '3', '分一分：「余数」等于 3');
  ok(/一共有 2 种。找不到 3 种/.test(await p.locator('#dlg [data-pg-total]').textContent()), '要找 3 种：先说一共只有 2 种，找不到 3 种');
  await p.locator('#dlg [data-pg-go]').click(); await p.waitForTimeout(200);
  ok(/一共只有 2 种/.test(await p.locator('#pg-gmsg').textContent()) && await p.locator('#dlg [data-pg-go]').count() === 1, '硬点“开始”：不开题，说一共只有 2 种');
  await p.locator('#dlg [data-pg-k="-1"]').click(); await p.waitForTimeout(100);
  await p.locator('#dlg [data-pg-go]').click(); await p.waitForTimeout(350); await quiet();
  const gdrag = async (g) => {
    const a = await p.evaluate(() => { const r = document.querySelector('.card svg.bdy [data-grip="g"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    const k = await p.evaluate(() => { const sv = document.querySelector('.card svg.bdy'); return sv.getBoundingClientRect().width / +sv.getAttribute('width'); });
    const cur = await p.evaluate(() => Object.values(UI.S.scene.entities).find((x) => x.type === 'groupbench').props.g), x1 = a.x + (g - cur) * (380 / 19) * k;
    await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move((a.x + x1) / 2, a.y, { steps: 5 }); await p.mouse.move(x1, a.y, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(250);
  };
  await gdrag(7);
  ok(await done('w1') && await allBox().getAttribute('data-pg-left') === '1' && /找到 1 种，一共 2 种，还差 1 种/.test(await allBox().textContent()), '把手拖到每份 7 个：找到 1 种，一共 2 种，还差 1 种');
  await gdrag(14);
  ok(await done('w2') && await allBox().getAttribute('data-pg-all') === 'done' && /找全了！一共 2 种/.test(await allBox().textContent()), '再拖到每份 14 个：左边明确写“找全了！一共 2 种”');
  await shot(p, 'play-all-done');
  ok(await waitDone(), '弹出“做完了”');
  await closeDlg();
  ok(errs.length === 0, '控制台 0 报错' + (errs.length ? '：' + errs[0] : ''));

  console.log('5. 同学打开分享链接');
  const ctx2 = await b.newContext({ viewport: { width: 1280, height: 860 } }); await ctx2.addInitScript(STUB);
  const q = await ctx2.newPage(); const errs2 = []; q.on('pageerror', (e) => errs2.push(e.message)); q.on('console', (m) => { if (m.type() === 'error') errs2.push(m.text()); });
  await q.goto(url + '#play=' + code); await q.waitForTimeout(800);
  ok(await q.evaluate(() => !!(UI.S.problem && UI.S.problem.play && UI.S.problem.milestones.length === 1)), '打开链接：直接是这道有步骤的题');
  ok(/让「现在试的 n」等于 4/.test(await q.locator('#leftbody').textContent()), '步骤栏写着目标');
  const h3 = await q.evaluate(() => UI.S.problem.milestones[0].hints[2]);
  ok(/出题的同学是这样做到的：.*「现在试的 n」是 4/.test(h3), '第三层提示是出题人的做法：' + h3);
  await shot(q, 'play-classmate');
  await q.evaluate(() => { UI.App.openFree(); }); await q.waitForTimeout(150);
  await q.click('#ltabs [data-tab="lab"]'); await q.locator('#leftbody [data-play-open]').click(); await q.waitForTimeout(200);
  await q.locator('#dlg .pg-import summary').click();
  await q.fill('#pg-code', link); await q.locator('#dlg [data-pg-import]').click(); await q.waitForTimeout(300);
  ok(await q.evaluate(() => !!(UI.S.problem && UI.S.problem.play)), '在操场里贴分享码（链接也行）：打开同一道题');
  await q.locator('#dlg').evaluate(() => {});
  ok(errs2.length === 0, '同学那边控制台 0 报错' + (errs2.length ? '：' + errs2[0] : ''));
  await q.close();

  console.log('6. 我的器材与操场（G4）');
  const g4shot = (name) => p.screenshot({ path: path.join(SHOTS, 'g4-' + name + '.png') });
  await closeDlg();
  await p.evaluate(() => {
    UI.App.openFree(); UI.Intent.run('clear');
    UI.App.build((A) => {
      const x = A({ t: 'add', type: 'num', x: 40, y: 60, props: { n: 2 } }).id, k3 = A({ t: 'add', type: 'num', x: 40, y: 260, props: { n: 3 } }).id, k1 = A({ t: 'add', type: 'num', x: 300, y: 260, props: { n: 1 } }).id;
      const m = A({ t: 'add', type: 'op', x: 260, y: 60, props: { op: 2 } }).id, a = A({ t: 'add', type: 'op', x: 480, y: 60, props: { op: 0 } }).id;
      const k10 = A({ t: 'add', type: 'num', x: 560, y: 260, props: { n: 10 } }).id, z = A({ t: 'add', type: 'op', x: 720, y: 60, props: { op: 0 } }).id;
      A({ t: 'link', from: x, fromPort: 'v', to: m, toPort: 'a' }); A({ t: 'link', from: k3, fromPort: 'v', to: m, toPort: 'b' });
      A({ t: 'link', from: m, fromPort: 'r', to: a, toPort: 'a' }); A({ t: 'link', from: k1, fromPort: 'v', to: a, toPort: 'b' });
      A({ t: 'link', from: a, fromPort: 'r', to: z, toPort: 'a' }); A({ t: 'link', from: k10, fromPort: 'v', to: z, toPort: 'b' });
    }, '搭一个 ×3+1，再 +10');
    UI.Panels.closeDialog();
  });
  await p.waitForTimeout(200);
  const ids6 = await p.evaluate(() => { const E = Object.values(UI.S.scene.entities); return { x: E.find((e) => e.type === 'num' && e.props.n === 2).id, k10: E.find((e) => e.type === 'num' && e.props.n === 10).id, z: E.filter((e) => e.type === 'op').sort((a, b) => b.x - a.x)[0].id }; });
  const zval = () => p.evaluate((z) => { const o = UI.S.D[z] && UI.S.D[z].out.r; return o ? U.Q.show(o.data) : null; }, ids6.z);
  ok(await zval() === '17', '台面：2 → ×3 → +1 → +10，最后是 17');
  await p.click('#menubtn'); await p.click('#menu [data-m="pack"]'); await p.waitForTimeout(200);
  for (const k of [ids6.x, ids6.k10, ids6.z]) { await p.locator('#dlg [data-mt-ent="' + k + '"]').click(); await p.waitForTimeout(150); }
  await p.locator('#dlg [data-mt-name]', { hasText: '魔法盒' }).click();
  await p.locator('#dlg [data-mt="dopack"]').click(); await p.waitForTimeout(300);
  ok(await p.locator('#dlg [data-mt-swap]').count() === 1 && /要不要把台面上这 4 台换成一台「魔法盒」/.test(await p.locator('#dlg').textContent()), '打包好：卡片问要不要把这 4 台换成一台「魔法盒」');
  await g4shot('swap-ask');
  const n0 = await p.evaluate(() => Object.keys(UI.S.scene.entities).length);
  await p.locator('#dlg [data-mt-swap]').click(); await p.waitForTimeout(300);
  const mid6 = await p.evaluate(() => U.MacroStore.mine().slice(-1)[0]);
  const after = await p.evaluate((mid) => { const E = Object.values(UI.S.scene.entities), m = E.find((e) => e.type === mid); return { n: E.length, m: m && m.id, links: m ? UI.S.scene.links.filter((l) => l.from === m.id || l.to === m.id).length : 0 }; }, mid6);
  ok(n0 === 7 && after.n === 4 && after.m && after.links === 2, '点“🔄 换成打包好的器材”：7 台变成 4 台，「魔法盒」两头的线都接好了');
  ok(await zval() === '17', '换了以后最后还是 17');
  await g4shot('swap-done');
  await p.click('#undo'); await p.waitForTimeout(250);
  ok(await p.evaluate(() => Object.keys(UI.S.scene.entities).length) === 7 && await zval() === '17', '点一次“撤销”：回到原来的 7 台');
  await p.click('#redo'); await p.waitForTimeout(250);
  const mcard = await p.evaluate((mid) => Object.values(UI.S.scene.entities).find((e) => e.type === mid).id, mid6);
  const hchip = await p.locator('.card[data-id="' + mcard + '"] .hd [data-help]').count();
  ok(hchip === 1, '打包器材的标题栏有“? 怎么玩 / 原理”');
  if (!(await p.locator('.card[data-id="' + mcard + '"] .howto').count())) { await p.locator('.card[data-id="' + mcard + '"] .hd [data-help]').click(); await p.waitForTimeout(200); }
  const how = await p.locator('.card[data-id="' + mcard + '"] .howto').textContent();
  ok(/「魔法盒」是你自己打包的器材/.test(how) && /拖进 1 个数/.test(how) && /比如接上 2 → 出来 7/.test(how), '打包器材的“? 怎么玩”：按名字和进口出口写好了（拖进 1 个数 → 出来……，比如接上 2 → 出来 7）');
  await g4shot('macro-howto');
  await p.locator('.card[data-id="' + mcard + '"] [data-help-mode^="why:"]').click(); await p.waitForTimeout(150);
  ok(/打开盒子看里面/.test(await p.locator('.card[data-id="' + mcard + '"] .howto').textContent()), '“原理”：写出盒子里面的线');

  // 操场：可能性台不出“找出所有”
  await p.click('#ltabs [data-tab="lab"]'); await p.locator('#leftbody [data-play-open]').click(); await p.waitForTimeout(200);
  await p.locator('#dlg [data-pg-type="chancebench"]').click(); await p.waitForTimeout(200);
  ok(await p.locator('#dlg [data-pg-kindoff="all"]').count() === 1 && await p.locator('#dlg [data-pg-kind="all"]').count() === 0, '可能性：“找出所有”这张卡灰着');
  await p.locator('#dlg [data-pg-kindoff="all"]').click(); await p.waitForTimeout(150);
  ok(/没有能一格一格改的整数/.test(await p.locator('#dlg [data-pg-noall]').textContent()), '点它：说清楚为什么（没有能一格一格改的整数）');
  await g4shot('play-noall');

  // 让结果等于几：先查做不做得到
  await p.locator('#dlg [data-pg-back]').click(); await p.waitForTimeout(150);
  await p.locator('#dlg [data-pg-type="groupbench"]').click(); await p.locator('#dlg [data-pg-kind="hit"]').click(); await p.waitForTimeout(150);
  await p.locator('#dlg [data-pg-port="r"]').click(); await p.waitForTimeout(150);
  const v0 = +(await p.locator('#dlg [data-pg-value]').getAttribute('data-pg-value'));
  ok(await p.locator('#dlg [data-pg-can]').getAttribute('data-pg-can') === 'yes', '「余数」等于 ' + v0 + '：写着“做得到”');
  await p.locator('#dlg [data-pg-num="10"]').click(); await p.waitForTimeout(200);
  const cant = await p.locator('#dlg [data-pg-can]').textContent();
  ok(await p.locator('#dlg [data-pg-can]').getAttribute('data-pg-can') === 'no' && /全部试过了.*凑不出 15：换一个目标吧（比如/.test(cant), '点 +10 变成 15：马上说全部试过了、凑不出，换一个目标（给出做得到的数）');
  await g4shot('play-cant');
  await p.locator('#dlg [data-pg-go]').click(); await p.waitForTimeout(200);
  ok(/换一个目标/.test(await p.locator('#pg-gmsg').textContent()) && await p.locator('#dlg [data-pg-go]').count() === 1, '硬点“开始”：不开题，请孩子换个目标');
  await p.locator('#dlg [data-pg-num="-10"]').click(); await p.waitForTimeout(150);
  await p.locator('#dlg [data-pg-kind="all"]').click(); await p.locator('#dlg [data-pg-port="r"]').click(); await p.waitForTimeout(200);
  ok(/只能是 1 到 99，全部数过了：这台上一共有/.test(await p.locator('#dlg [data-pg-total]').textContent()), '找出所有：「每份几个」只能是 1 到 99，全部数过了，一共几种');
  await closeDlg();

  // 找规律：小数点挪位（每挪一位 × 10），用积木“^ 几次方”拼
  await p.evaluate(() => UI.Play.start({ v: 1, type: 'decbench', props: Object.assign(U.Play.defaults('decbench'), { mode: 3 }), goal: { kind: 'rule', port: 'shifted', x: 'shift' } }, false));
  await p.waitForTimeout(350); await p.evaluate(() => { document.querySelectorAll('#leftbody [data-pred="skip"]').forEach((x) => x.click()); }); await quiet();
  ok(await p.locator('#leftbody [data-pg-blk="^"]').count() === 1, '找规律的积木多一块“^ 几次方”');
  await cardBtn('小数点 →').click(); await p.waitForTimeout(150); await cardBtn('小数点 →').click(); await p.waitForTimeout(150);
  ok(await done('try'), '在卡片上点两次“小数点 →”：试了 3 个不同的数');
  for (const x of ['1', '÷', '4', '×', '1', '0', '^', 'n']) { await p.locator('#leftbody [data-pg-blk="' + x + '"]').click(); await p.waitForTimeout(90); }
  ok(/都对上了/.test(await p.locator('#leftbody .pg-check').textContent()) && await done('rule'), '拼 1 ÷ 4 × 10 ^ n：代进去都对，这一步亮');
  await g4shot('play-geo');
  ok(await waitDone(), '弹出“做完了”'); await closeDlg(); await p.waitForTimeout(150);
  await p.locator('#leftbody [data-pg-regoal]').first().click(); await p.waitForTimeout(250);
  await p.locator('#dlg [data-pg-kind="rule"]').click(); await p.waitForTimeout(200);
  ok(await p.locator('#dlg [data-pg-pair="shift|shifted"]').count() === 1, '再定目标：找规律列出“改「小数点挪了几位」看「挪了以后」”（等比也认）');
  await closeDlg();
  ok(errs.length === 0, '第 6 段控制台 0 报错' + (errs.length ? '：' + errs[0] : ''));

  console.log('7. 补“没做到”（H4）：打包器材的看图演示、爬楼梯找规律、证明范围外面没有、只搜一段先问出题人');
  const h4shot = (name) => p.screenshot({ path: path.join(SHOTS, 'h4-' + name + '.png') });
  await closeDlg();
  await p.evaluate((mid) => {
    UI.App.openFree(); UI.Intent.run('clear');
    UI.App.build((A) => { const n = A({ t: 'add', type: 'num', x: 40, y: 620, props: { n: 2 } }).id, m = A({ t: 'add', type: mid, x: 340, y: 620, props: {} }).id; A({ t: 'link', from: n, fromPort: 'v', to: m, toPort: Object.keys(U.types[mid].inputs)[0] }); }, '放一台魔法盒');
    UI.Panels.closeDialog();
  }, mid6);
  await p.waitForTimeout(250);
  const mc7 = await p.evaluate((mid) => Object.values(UI.S.scene.entities).find((e) => e.type === mid).id, mid6);
  if (!(await p.locator('.card[data-id="' + mc7 + '"] .howto').count())) { await p.locator('.card[data-id="' + mc7 + '"] .hd [data-help]').click(); await p.waitForTimeout(200); }
  const whyTab = p.locator('.card[data-id="' + mc7 + '"] [data-help-mode^="why:"]');
  ok(/看图/.test(await whyTab.textContent()), '打包器材的第二页是“看图：为什么这样”');
  await whyTab.click(); await p.waitForTimeout(200);
  const cap = () => p.locator('.card[data-id="' + mc7 + '"] .howto.demo .dcap').textContent();
  ok(/打开盒子看里面：4 台、3 根线/.test(await cap()) && await p.locator('.card[data-id="' + mc7 + '"] .howto.demo svg').count() === 1, '看图演示第 1 页：打开盒子看里面，4 台、3 根线（画出里面的台和线）');
  await h4shot('macro-demo-1');
  const caps7 = [await cap()];
  for (let i = 0; i < 8; i++) { const nx = p.locator('.card[data-id="' + mc7 + '"] .howto.demo .dbtn:not(.off)', { hasText: '▶' }); if (!(await nx.count())) break; await nx.click(); await p.waitForTimeout(150); caps7.push(await cap()); if (i === 2) await h4shot('macro-demo-flow'); }
  ok(caps7.some((c) => /进口接上 2/.test(c)) && caps7.some((c) => /算出 6/.test(c)) && /出来 7/.test(caps7[caps7.length - 1]), '点 ▶ 一页一页：进口接上 2 → 算出 6 → 出口出来 7（' + caps7.join(' / ') + '）');
  await h4shot('macro-demo-end');

  // 操场：🪜 爬楼梯，找规律拼“前一个 + 再前一个”
  await p.click('#ltabs [data-tab="lab"]'); await p.locator('#leftbody [data-play-open]').click(); await p.waitForTimeout(200);
  ok(await p.locator('#dlg [data-pg-preset="stairs"]').count() === 1, '操场第一步多一块“🪜 爬楼梯”');
  await p.locator('#dlg [data-pg-preset="stairs"]').click(); await p.waitForTimeout(200);
  await p.locator('#dlg [data-pg-kind="rule"]').click(); await p.waitForTimeout(300);
  ok(await p.locator('#dlg [data-pg-pair="n|v"]').count() === 1, '找规律列出“改「现在试的 n」看「真的是多少」”（斐波那契式也认）');
  await p.locator('#dlg [data-pg-pair="n|v"]').click(); await p.waitForTimeout(150);
  await p.locator('#dlg [data-pg-go]').click(); await p.waitForTimeout(400);
  await p.evaluate(() => { document.querySelectorAll('#leftbody [data-pred]').forEach((x) => { if (x.dataset.pred === 'up') x.click(); }); document.querySelectorAll('#leftbody [data-pred="skip"]').forEach((x) => x.click()); }); await quiet();
  ok(await p.locator('#leftbody [data-pg-blk="前一个"]').count() === 1 && await p.locator('#leftbody [data-pg-blk="再前一个"]').count() === 1, '积木多两块“前一个”“再前一个”');
  for (let i = 0; i < 3; i++) { await cardBtn('下一个 n').click(); await p.waitForTimeout(150); }
  ok(await done('try'), '在卡片上点“下一个 n”：试了 3 个不同的数');
  for (const x of ['n']) { await p.locator('#leftbody [data-pg-blk="' + x + '"]').click(); await p.waitForTimeout(120); }
  ok(/反例：n = 4 时结果是 5/.test(await p.locator('#leftbody .pg-check').textContent()), '先拼“n”：1、2、3 都对，n = 4 是反例（5 种走法）');
  await p.locator('#leftbody [data-pg-blk="∅"]').click(); await p.waitForTimeout(120);
  for (const x of ['前一个', '+', '再前一个']) { await p.locator('#leftbody [data-pg-blk="' + x + '"]').click(); await p.waitForTimeout(120); }
  ok(/都对上了.*照抄/.test(await p.locator('#leftbody .pg-check').textContent()) && await done('rule'), '拼“前一个 + 再前一个”：从第 3 个起都对上了（开头两个照抄），这一步亮');
  await h4shot('play-fib');
  await waitDone(); await closeDlg();

  // 找出所有：线段图“一共 = 25”——一段的长能到 9999，数不完，可是能证明外面没有
  await p.click('#ltabs [data-tab="lab"]'); await p.locator('#leftbody [data-play-open]').click(); await p.waitForTimeout(200);
  await p.locator('#dlg [data-pg-type="tapebench"]').click(); await p.locator('#dlg [data-pg-kind="all"]').click(); await p.waitForTimeout(150);
  await p.locator('#dlg [data-pg-port="sum"]').click(); await p.waitForTimeout(200);
  for (let v = +(await p.locator('#dlg [data-pg-value]').getAttribute('data-pg-value')); v < 25; v++) { await p.locator('#dlg [data-pg-num="1"]').click(); await p.waitForTimeout(120); }
  const tot = p.locator('#dlg [data-pg-total]');
  ok(await tot.getAttribute('data-pg-proof') === '1' && /1 到 9999/.test(await tot.textContent()) && /只会越大/.test(await tot.textContent()) && /全部找到了：这台上一共有 8 种/.test(await tot.textContent()), '一共 = 25：一段的长能到 9999 数不完，写出为什么外面没有，全部找到了：一共 8 种');
  await h4shot('play-proof');

  // 让结果等于几：线段图“相差 = 1003”——只搜了一段、再搜大一点也没找到：问孩子要不要定，点“确定”才开题
  await p.locator('#dlg [data-pg-kind="hit"]').click(); await p.locator('#dlg [data-pg-port="diff"]').click(); await p.waitForTimeout(200);
  let dv = +(await p.locator('#dlg [data-pg-value]').getAttribute('data-pg-value'));
  while (dv + 10 <= 1003) { await p.locator('#dlg [data-pg-num="10"]').click(); dv += 10; }
  while (dv < 1003) { await p.locator('#dlg [data-pg-num="1"]').click(); dv++; }
  await p.waitForTimeout(200);
  ok(+(await p.locator('#dlg [data-pg-value]').getAttribute('data-pg-value')) === 1003, '用 +10、+1 调到 1003');
  await p.locator('#dlg [data-pg-go]').click(); await p.waitForTimeout(600);
  const askTx = await p.locator('#dlg [data-pg-ask]').textContent().catch(() => '');
  ok(/只在 .*1 到 305.* 里找过，没找到/.test(askTx) && /确定要定这个目标吗/.test(askTx) && !(await p.evaluate(() => !!(UI.S.problem && UI.S.problem.play && UI.S.problem.play.goal.value === 1003))), '点“开始”：再搜大一点也没找到，先问“只在 …… 里找过，没找到；确定要定这个目标吗？”，不默默开题');
  await h4shot('play-ask');
  await p.locator('#dlg [data-pg-sure]').click(); await p.waitForTimeout(400);
  ok(await p.evaluate(() => !!(UI.S.problem && UI.S.problem.play && UI.S.problem.play.goal.value === 1003)), '点“确定，就定这个”：开题');
  // 出给同学：出题人没做到（sol 不是）：一样先问，点“确定要出”才给分享码
  await p.evaluate(() => UI.Play.share(UI.S.problem.play, UI.S.problem.title)); await p.waitForTimeout(500);
  ok(/确定要出吗/.test(await p.locator('#dlg [data-pg-ask]').textContent()) && await p.locator('#dlg [data-pg-code]').count() === 0, '出给同学之前：先问“确定要出吗？”，还没给分享码');
  await p.locator('#dlg [data-pg-sure]').click(); await p.waitForTimeout(200);
  ok(await p.locator('#dlg [data-pg-code]').count() === 1, '点“确定要出”：给分享码');
  await closeDlg();
  ok(errs.length === 0, '第 7 段控制台 0 报错' + (errs.length ? '：' + errs[0] : ''));
  console.log('\n孩子创作和操场测试：' + pass + ' 通过，' + fail + ' 失败');
  await b.close(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('  FAIL 异常：' + e.message); process.exit(1); });
