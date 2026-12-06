/* node tests/ui-h3-bracket3.js —— 括号的再多几种写法（2026-12-06，H3，docs/essence-forms.md 第十一节）：真实鼠标，在台上把五道新题做出来。
 *  1. 2(x + 3) + x = 15：式子“只乘 x”标红、撤销，“去括号”（外面的 x 合进来），两边减 6，数轴两边 ÷ 3 → x = 3。
 *  2. 2x + 5 = 3(x − 1) + 4：右边“只乘 x”漏乘 −1、撤销；线段图“打开下面的括号”、两次剪掉一段 x、数轴拖落点 → x = 4。
 *  3. x + 4 = 2(x − 1)：数轴“打开右边的括号”、线段图“两条都接上 2”、式子“两边都减 x” → x = 6。
 *  4. 15 − 2(x − 1) = 5：漏乘、撤销；线段图“打开括号”、数轴“两边都多跳 2 下 x”、式子两边减 5、÷ 2 → x = 6。
 *  5. 3(5 − x) = x + 3：数轴往回跳的红字不和往前跳的字叠在一起；“只乘 5”漏乘 −x、撤销；去括号、线段图接上 3 段 x、数轴拖落点、式子 ÷ 4 → x = 3。
 *  五道都只有三块（没有天平）。全程没打开属性面板；控制台 0 报错。SHOT_DIR 有值时存截图（h3-*.png）。需要 playwright（NODE_PATH 指向它的 node_modules）。 */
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
  const three = ['e', 't', 'n'];
  // 三块读出来的 k,a,b,e,m,c,d,f,h 都一样，返回那一串（不一样返回 null）
  const all = async () => { const v = []; for (const r of three) v.push(await p.evaluate((id) => { const e = UI.S.scene.entities[id], s = U.Forms.norm('lineq', U.Forms.adapterOf('lineq', e.type).toState(e.props, {})); return [s.k, s.a, s.b, s.e, s.m, s.c, s.d, s.f, s.h].join(','); }, await idOf(r))); return v.every((x) => x === v[0]) ? v[0] : 'x:' + v.join('|'); };
  const bar = () => p.evaluate(() => (document.querySelector('.stepbar') || {}).textContent || '');
  const noBal = async () => (await p.locator('.card').count()) === 3 && !(await p.evaluate(() => Object.values(UI.S.scene.entities).some((x) => x.type === 'balancebench')));
  // 拖上面的 g 到 v（试一个数；不算一步）
  const gTo = async (v) => { const m = await p.evaluate((id) => { const q = U.NumLineBench.eqModel(UI.S.scene.entities[id].props); return { g: q.g, gs: q.gs }; }, await idOf('n')); await dragGrip('n', 'g', (v - m.g) * m.gs); return p.evaluate((id) => U.NumLineBench.eqModel(UI.S.scene.entities[id].props).g, await idOf('n')); };
  const say = async (m, v) => { if (!v) console.log('       现在：' + (await all()) + ' 步骤栏：' + (await bar()).slice(-80)); ok(v, m); };

  console.log('1. 2(x + 3) + x = 15：括号外面还有 x');
  await open('ef3-brk-outx');
  await say('台上三块（没有天平），开场都是 2(x + 3) + x = 15', await noBal() && await all() === '2,1,3,0,1,0,15,1,0');
  await say('线段图两组后面接了一段 x；台面上写着为什么没有天平', await has('t', '[data-fx]') && await p.evaluate(() => /没有天平/.test(document.body.textContent)));
  await shot('h3-outx-start.png');
  await press('e', '2(x + 3)'); await press('e', '去括号：只乘 x');
  await say('“只乘 x”：3x + 3 ≠ 15，三块一起不平，步骤栏写“漏乘 3”', await out('e', 'okn') === '0' && /漏乘 3/.test(await bar()));
  await undo();
  await pickTerm('e', '2(x + 3)', '去括号：2 乘进去'); await press('e', '去括号：2 乘进去');
  await say('去括号：三块都是 3x + 6 = 15（外面的 x 合进来）', await all() === '1,3,6,0,1,0,15,0,0' && /再和 x 合起来/.test(await bar()));
  await press('e', '6'); await press('e', '两边都减 6');
  await press('n', '两边 ÷ 3');
  await say('式子两边减 6、数轴两边 ÷ 3：三块一起解出 x = 3', await out('e', 'solved') === '3' && await all() === '1,1,0,0,1,0,3,0,0');
  await shot('h3-outx-done.png');

  console.log('2. 2x + 5 = 3(x − 1) + 4：右边括号外面再加 4');
  await open('ef3-brk-rout');
  await say('开场三块都是 2x + 5 = 3(x − 1) + 4', await noBal() && await all() === '1,2,5,0,3,1,-1,0,4');
  await say('线段图下面三组再接一截 4，数轴右边往回跳', await has('t', '[data-tail]') && await has('t', '[data-bracket="R3"]') && await has('n', '[data-back]'));
  await shot('h3-rout-start.png');
  await press('e', '3(x − 1)'); await press('e', '去括号：只乘 x');
  await say('右边“只乘 x”：三块一起不平，步骤栏写“漏乘 −1”', await out('e', 'okn') === '0' && /漏乘 −1/.test(await bar()));
  await undo();
  await press('t', '打开下面的括号');
  await say('线段图“打开下面的括号”：三块都是 2x + 5 = 3x + 1', await all() === '1,2,5,0,1,3,1,0,0' && /再和 4 合起来/.test(await bar()));
  await press('t', '两条都剪掉一段 x'); await press('t', '两条都剪掉一段 x');
  await dragGrip('n', 'L', -1 * (await nlU()));
  await say('线段图两次剪掉一段 x、数轴落点往左 1 格：解出 x = 4', await out('e', 'solved') === '4');
  await shot('h3-rout-done.png');

  console.log('3. x + 4 = 2(x − 1)：右边括号里的减号');
  await open('ef3-brk-rminus');
  await say('开场三块都是 x + 4 = 2(x − 1)', await noBal() && await all() === '1,1,4,0,2,1,-1,0,0');
  await press('n', '打开右边的括号');
  await say('数轴“打开右边的括号”：三块都是 x + 4 = 2x − 2，线段图最后剪掉 2', await all() === '1,1,4,0,1,2,-2,0,0' && await has('t', '[data-minus]'));
  await press('t', '两条都接上 2');
  await press('e', 'x'); await press('e', '两边都减 x');
  await say('线段图“两条都接上 2”、式子“两边都减 x”：解出 x = 6', await out('e', 'solved') === '6');
  await shot('h3-rminus-done.png');

  console.log('4. 15 − 2(x − 1) = 5：括号前面是负数');
  await open('ef3-brk-negk');
  await say('开场三块都是 15 − 2(x − 1) = 5', await noBal() && await all() === '-2,1,-1,15,1,0,5,0,0');
  ok(await gTo(4) === 4, '数轴拖 g 到 4');
  await say('线段图从 15 里剪掉两组，数轴往回跳两组', await has('t', '[data-minus="g"]') && await has('n', '[data-back]'));
  await shot('h3-negk-start.png');
  await press('e', '2(x − 1)'); await press('e', '去括号：只乘 x');
  await say('“只乘 x”：14 − 2x ≠ 5，三块一起不平', await out('e', 'okn') === '0' && /漏乘 −1/.test(await bar()));
  await undo();
  await press('t', '打开括号：拆开剪掉的组');
  await say('线段图“打开括号”：三块都是 17 − 2x = 5', await all() === '1,-2,17,0,1,0,5,0,0');
  await press('n', '两边都多跳 2 下 x');
  await say('数轴“两边都多跳 2 下 x”：17 = 2x + 5', await all() === '1,0,17,0,1,2,5,0,0');
  await press('e', '5'); await press('e', '两边都减 5');
  await press('e', '两边 ÷ 2');
  await say('式子两边减 5、两边 ÷ 2：解出 x = 6', await out('e', 'solved') === '6');
  await shot('h3-negk-done.png');

  console.log('5. 3(5 − x) = x + 3：括号里 x 前面是减号');
  await open('ef3-brk-negx');
  await say('开场三块都是 3(5 − x) = x + 3', await noBal() && await all() === '3,-1,5,0,1,1,3,0,0');
  ok(await gTo(2) === 2, '数轴拖 g 到 2：每组先跳 5、再往回跳 2');
  // 数轴往回跳的弧比往前跳的弧高（错开）：红字不和往前跳的字叠在一起
  const crowd = await p.evaluate((id) => {
    const sv = document.querySelector('.card[data-id="' + id + '"] svg.bdy'), box = (t) => t.getBoundingClientRect();
    const back = [...sv.querySelectorAll('[data-back] text')].map(box), fwd = [...sv.querySelectorAll('text')].filter((t) => !t.closest('[data-back]') && /^(x|\+\d+)$/.test(t.textContent)).map(box);
    const hit = back.some((a) => fwd.some((b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom)));
    return { nb: back.length, nf: fwd.length, hit };
  }, await idOf('n'));
  ok(crowd.nb > 0 && crowd.nf > 0 && !crowd.hit, '数轴：往回跳的 ' + crowd.nb + ' 个红字和往前跳的 ' + crowd.nf + ' 个字不叠在一起');
  if (SP) await p.locator('.card[data-id="' + (await idOf('n')) + '"]').screenshot({ path: path.join(SP, 'h3-negx-numline.png') });
  await press('e', '3(5 − x)'); await press('e', '去括号：只乘 5');
  await say('“只乘 5”：15 − x ≠ x + 3，步骤栏写“漏乘 −x”', await out('e', 'okn') === '0' && /漏乘 −x/.test(await bar()));
  await undo();
  await pickTerm('e', '3(5 − x)', '去括号：3 乘进去'); await press('e', '去括号：3 乘进去');
  await say('去括号：三块都是 15 − 3x = x + 3', await all() === '1,-3,15,0,1,1,3,0,0');
  await press('t', '两条都接上 3 段 x');
  await say('线段图“两条都接上 3 段 x”：15 = 4x + 3', await all() === '1,0,15,0,1,4,3,0,0');
  await dragGrip('n', 'L', -3 * (await nlU()));
  await press('e', '两边 ÷ 4');
  await say('数轴落点往左 3 格、式子两边 ÷ 4：解出 x = 3', await out('e', 'solved') === '3');
  await shot('h3-negx-done.png');

  ok(!(await p.evaluate(() => !!document.querySelector('.propPanel:not([hidden]), .props-panel.open'))), '全程没打开属性面板');
  ok(errs.length === 0, '控制台 0 报错' + (errs.length ? '：' + errs.slice(0, 3).join(' | ') : ''));
  await b.close();
  console.log('\n' + pass + ' 通过，' + fail + ' 失败');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
