/* node tests/ui-tail-forms.js —— 联动组小尾巴（2026-11-29，docs/essence-forms.md 第九节）：真实鼠标。
 *  1. 两边都能切：ef4-3x2-x10 里拖线段图上面一条左端的把手往右 2 格 → 两条从左端一起剪掉 2，天平、式子、数轴跟着两边同时减 2；撤销一次四块一起退回；
 *     拖数轴上面一条起点的把手往右 1 格 → 两边都从起点少走 1，另外三块跟着减 1。
 *  2. 天平的“每一步”从题目的开场记起：几道联动组的题（ef4-x5-12、ef4-3x2-x10、ef4-bracket-14、bn-move-x）开题后第一行就是这道题的式子，不是默认台面 2x + 3 = 11；做一步后第二行是新的。
 *  3. 1024×768 的四种样子：四台一屏放下（不用滚），每个把手在屏幕上至少 14 像素，卡片都在台面里、步骤栏不挡卡片；在这个大小下真实鼠标拖一步，另外三块跟着变。
 *     更矮的窗口（1024×560）放不下：上下滚；把线段图滚到只露出上半截，在它上面做一步 → 线段图整个滚进来，和步骤栏同时看得见。
 *  4. 括号 2(x + 3) = 14（ef4-bracket-14）：天平是两个袋子、式子写括号、线段图两组、数轴两组；点天平“打开袋子（去括号）”→ 另外三块一起去括号；撤销；
 *     线段图“两条都平分成 2 份留一份”→ 四块都是 x + 3 = 7；撤销；式子上点括号、点“去括号：只乘 x”→ 四块一起不平、步骤栏标红；撤销；
 *     数轴“打开括号”→ 跟着去括号；线段图左端剪掉 6、式子“两边 ÷ 2”→ 解出来。
 *  全程没打开属性面板；控制台 0 报错。SHOT_DIR 有值时存截图（t2-*.png）。需要 playwright（NODE_PATH 指向它的 node_modules）。 */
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
  const idOf = (role) => p.evaluate((r) => Object.values(UI.S.scene.entities).find((x) => x.role === r).id, role);
  const props = async (role) => p.evaluate((id) => Object.assign({}, UI.S.scene.entities[id].props), await idOf(role));
  const out = async (role, port) => p.evaluate(([id, port]) => { const v = UI.S.D[id].out[port]; return v ? U.Q.show(v.data) : null; }, [await idOf(role), port]);
  // 四块各自的 k、a、b、c、d（括号 k：天平是袋子数（只有袋子时），式子 k，线段图 kq，数轴 qk）
  const st = async (role) => {
    const q = await props(role);
    if (role === 'b') return q.bags > 1 && !q.lx && !q.lc ? [q.bags, q.bx, q.bc, q.rx, q.rc].join(',') : [1, q.lx + (q.bags || 0) * q.bx, q.lc + (q.bags || 0) * q.bc, q.rx, q.rc].join(',');
    if (role === 't') return [q.kq || 1, q.ka, q.ea, q.kb, q.eb].join(',');
    if (role === 'n') return [q.qk || 1, q.qa, q.qb, q.qc, q.qd].join(',');
    return [q.k || 1, q.a, q.b, q.c, q.d].join(',');
  };
  const all4 = async () => [await st('b'), await st('e'), await st('t'), await st('n')];
  const same4 = async (v) => (await all4()).every((x) => x === v);
  const lastLog = () => p.evaluate(() => { const g = (UI.S.scene.groups || [])[0], l = g && g.log[g.log.length - 1]; return l ? { label: l.label, rule: l.rule, by: UI.S.scene.entities[l.by].role, n: g.log.length } : { n: 0 }; });
  const click = async (loc) => { await closeDlg(); try { await loc.click({ timeout: 2500 }); } catch (e) { await closeDlg(); await loc.click(); } await p.waitForTimeout(220); };
  const press = async (role, label) => click(p.locator('.card[data-id="' + (await idOf(role)) + '"] svg.bdy g[data-pick-set]').filter({ hasText: label }).first());
  const undo = async () => { await closeDlg(); await p.keyboard.press('Control+z'); await p.waitForTimeout(300); };
  const k = async (role) => p.evaluate((id) => { const sv = document.querySelector('.card[data-id="' + id + '"] svg.bdy'); return sv.getBoundingClientRect().width / +sv.getAttribute('width'); }, await idOf(role));
  const gripAt = async (role, gid) => p.evaluate(([id, gid]) => { const g = document.querySelector('.card[data-id="' + id + '"] svg.bdy [data-grip="' + gid + '"]'); if (!g) return null; const r = g.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, [await idOf(role), gid]);
  const cardText = async (role) => p.evaluate((id) => document.querySelector('.card[data-id="' + id + '"] svg.bdy').textContent, await idOf(role));
  // 按住把手往右挪 dx（卡片画布单位），中途停一下看“正在拖”的样子
  const dragGrip = async (role, gid, dx, mid) => {
    await closeDlg();
    const g = await gripAt(role, gid), s = await k(role), x1 = g.x + dx * s;
    await p.mouse.move(g.x, g.y); await p.mouse.down(); await p.mouse.move((g.x + x1) / 2, g.y, { steps: 6 }); await p.mouse.move(x1, g.y, { steps: 6 });
    if (mid) await mid();
    await p.mouse.up(); await p.waitForTimeout(300);
  };
  // 线段图一个单位多少画布像素（按下时的比例尺）
  const tapeSc = async () => p.evaluate((id) => U.TapeBench.scaleOf(U.TapeBench.model(UI.S.scene.entities[id].props)), await idOf('t'));
  const nlU = async () => p.evaluate((id) => U.NumLineBench.eqModel(UI.S.scene.entities[id].props).u, await idOf('n'));
  // 天平右边“每一步”那一栏：从“每一步”往下的式子
  const balRows = async () => p.evaluate((id) => {
    const ts = [...document.querySelectorAll('.card[data-id="' + id + '"] svg.bdy text')].map((t) => t.textContent.trim()), i = ts.indexOf('每一步');
    return i < 0 ? [] : ts.slice(i + 1).filter((x) => /[=≠]/.test(x));
  }, await idOf('b'));
  // 步骤栏和每张卡片（屏幕上看得到的部分）不重叠
  const barClear = () => p.evaluate(() => {
    const bar = document.querySelector('.stepbar'); if (!bar) return false;
    const br = bar.getBoundingClientRect();
    return [...document.querySelectorAll('.card')].every((c) => { const r = c.getBoundingClientRect(); return r.bottom <= br.top + 1 || r.top >= br.bottom - 1 || r.right <= br.left || r.left >= br.right; });
  });

  console.log('1. 两边都能切（ef4-3x2-x10，1440×900）');
  await open('ef4-3x2-x10');
  ok(await same4('1,3,2,1,10'), '开场四块都是 3x + 2 = x + 10');
  ok(!!(await gripAt('t', 'lb')) && !!(await gripAt('t', 'ld')) && !!(await gripAt('n', 'L0')) && !!(await gripAt('n', 'R0')), '线段图两条左端、数轴两条起点都有把手');
  let mid = '';
  await dragGrip('t', 'lb', 2 * (await tapeSc()), async () => { mid = await cardText('t'); });
  ok(/两条左端一起剪掉 2/.test(mid) && /剪掉 2/.test(mid), '拖的时候：写着“两条左端一起剪掉 2”，左端空出来的那截标“剪掉 2”');
  ok(await same4('1,3,0,1,8'), '线段图左端往右拖 2 格：四块一起变成 3x = x + 8');
  { const l = await lastLog(); ok(l.label === '两边同时减 2' && l.by === 't' && l.rule === 'eq.both-sides', '步骤记的是“两边同时减 2（在线段图上做的）”'); }
  await shot('t2-leftcut-tape.png');
  await undo();
  ok(await same4('1,3,2,1,10'), '撤销一次：四块一起退回');
  mid = '';
  await dragGrip('n', 'L0', await nlU(), async () => { mid = await cardText('n'); });
  ok(/两边都从起点少走 1/.test(mid), '数轴拖起点的时候：写着“两边都从起点少走 1”');
  ok(await same4('1,3,1,1,9'), '数轴起点往右拖 1 格：两边都少走 1，另外三块跟着两边同时减 1');
  ok((await out('n', 'meet')) !== null && (await lastLog()).by === 'n', '步骤记在数轴上');
  await shot('t2-leftcut-numline.png');

  console.log('2. 天平的“每一步”从题目的开场记起');
  const opening = { 'ef4-x5-12': 'x + 5 = 12', 'ef4-3x2-x10': '3x + 2 = x + 10', 'ef4-bracket-14': '2(x + 3) = 14', 'bn-move-x': '3x + 2 = x + 8' };
  for (const id of Object.keys(opening)) {
    await open(id);
    const rows = await balRows(), q = await props('b');
    ok(q.steps === '' && rows.length === 1 && rows[0] === opening[id], id + '：天平“每一步”第一行是 ' + opening[id] + (rows.length ? '（现在：' + rows.join(' / ') + '）' : ''));
  }
  await press('b', '两边各拿走 1 个砝码');
  { const rows = await balRows(); ok(rows.length === 2 && rows[0] === '3x + 2 = x + 8' && rows[1] === '3x + 1 = x + 7', 'bn-move-x 做一步：第一行还是开场，第二行是 3x + 1 = x + 7'); }

  console.log('3. 1024×768：四种样子一屏放下，放大一台');
  await p.setViewportSize({ width: 1024, height: 768 }); await p.waitForTimeout(300);
  for (const id of ['ef4-2x3-11', 'ef4-x5-12', 'ef4-3x2-x10', 'ef4-bracket-14']) {
    await open(id);
    const r = await p.evaluate(() => {
      const gl = UI.StageCtx.groupLayout, sr = UI.StageCtx.stageEl.getBoundingClientRect();
      const cards = [...document.querySelectorAll('.card')].map((c) => c.getBoundingClientRect());
      // 把手只量放大的那台（小图只能看，点一下换它放大）
      const grips = [...document.querySelectorAll('.card:not(.thumb) svg.bdy [data-grip]')].map((g) => { const r = g.getBoundingClientRect(); return Math.min(r.width, r.height); });
      return { fits: !!(gl && gl.fits), scroll: !!UI.StageCtx.groupScroll, n: cards.length, thumbs: document.querySelectorAll('.card.thumb').length, big: gl && gl.big, inside: cards.every((c) => c.left >= sr.left - 1 && c.right <= sr.right + 1 && c.top >= sr.top - 1 && c.bottom <= sr.bottom + 1), minGrip: grips.length ? Math.min.apply(null, grips) : 99, z: gl ? gl.z : 0 };
    });
    ok(r.fits && !r.scroll && r.n === 4 && r.inside, id + '：四台一屏放下，不用滚');
    // 2026-12：放大一台（约 0.9 倍），另外三台缩成小图排在右边
    ok(r.big && r.thumbs === 3 && r.z >= 0.75, id + '：放大一台（缩放 ' + r.z.toFixed(2) + ' ≥ 0.75），另外 ' + r.thumbs + ' 台是小图');
    ok(r.minGrip >= 14 - 0.5, id + '：放大那台最小的把手 ' + r.minGrip.toFixed(1) + ' 像素 ≥ 14');
    ok(await barClear(), id + '：步骤栏不挡卡片');
    if (id === 'ef4-3x2-x10') {
      // 点线段图的小图：换它放大，台面上什么都没变
      const n0 = await p.evaluate(() => UI.S.scene.groups[0].log.length), tid = await idOf('t');
      const c = await p.evaluate((id) => { const r = document.querySelector('.card[data-id="' + id + '"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, tid);
      await p.mouse.click(c.x, c.y); await p.waitForTimeout(300);
      const s = await p.evaluate((id) => ({ big: UI.StageCtx.groupLayout.big, thumb: document.querySelector('.card[data-id="' + id + '"]').classList.contains('thumb'), n: UI.S.scene.groups[0].log.length, z: UI.StageCtx.groupLayout.z }), tid);
      ok(s.big === tid && !s.thumb && s.n === n0 && s.z >= 0.75, '点线段图的小图：线段图放大（缩放 ' + s.z.toFixed(2) + '），没有多出步子');
      await shot('t2-1024-ef4-3x2-x10.png');
      await dragGrip('t', 'lb', 2 * (await tapeSc()));
      ok(await same4('1,3,0,1,8'), '1024×768：在放大的线段图上左端往右拖 2 格，另外三块（小图）跟着变');
    }
    if (id === 'ef4-bracket-14') await shot('t2-1024-bracket.png');
    // 1024 宽时左栏也自动收成窄条（写「› 步骤」），台面宽了才放得下“放大一台”
    const lr = await p.evaluate(() => ({ on: document.body.classList.contains('rail-l'), t: document.getElementById('lrail').textContent }));
    ok(lr.on && /步骤/.test(lr.t), id + '：左栏自动收成窄条「' + lr.t + '」');
  }
  {
    // 点窄条能展开步骤（记下偏好，之后不再自动收），再点收回去；这里清掉偏好，不影响后面
    await p.click('#lrail'); await p.waitForTimeout(300);
    const st = await p.evaluate(() => ({ on: document.body.classList.contains('rail-l'), steps: getComputedStyle(document.querySelector('#left')).width }));
    ok(!st.on && parseFloat(st.steps) > 200, '1024×768：点「› 步骤」窄条，左栏展开（宽 ' + st.steps + '）');
    await p.evaluate(() => { try { localStorage.removeItem('universe.chrome'); } catch (e) { /* */ } });
    await p.reload(); await p.waitForTimeout(500);
  }
  console.log('   更矮的窗口：放不下就上下滚，做的那台和步骤栏同时看得见');
  await p.setViewportSize({ width: 1024, height: 560 }); await p.waitForTimeout(300);
  await open('ef4-3x2-x10');
  ok(await p.evaluate(() => !!UI.StageCtx.groupScroll && !UI.StageCtx.groupLayout.fits), '1024×560：一屏放不下，改成上下滚');
  // 滚到线段图只露出上半截（它的把手在可用区域里，底边在步骤栏后面）
  const regionBottom = () => p.evaluate(() => document.querySelector('.stepbar').getBoundingClientRect().top);
  const cardRect = async (role) => p.evaluate((id) => { const r = document.querySelector('.card[data-id="' + id + '"]').getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; }, await idOf('t'));
  {
    const rb = await regionBottom(), cr = await cardRect('t'), want = rb - 130;
    await p.mouse.move(700, 300);
    for (let i = 0; i < 20; i++) { const c = await cardRect('t'); if (Math.abs(c.top - want) < 25) break; await p.mouse.wheel(0, c.top > want ? 40 : -40); await p.waitForTimeout(60); }
    const c = await cardRect('t');
    ok(c.top < rb && c.bottom > rb + 10, '线段图滚到只露出上半截（顶 ' + Math.round(c.top) + '，底 ' + Math.round(c.bottom) + '，步骤栏顶 ' + Math.round(rb) + '）' + (cr ? '' : ''));
  }
  await dragGrip('t', 'lb', 2 * (await tapeSc()));
  ok(await same4('1,3,0,1,8'), '在露出的半截上拖左端：四块一起两边同时减 2');
  {
    const rb = await regionBottom(), c = await cardRect('t'), top = await p.evaluate(() => UI.StageCtx.stageEl.getBoundingClientRect().top);
    const vis = await p.evaluate(() => { const s = document.querySelector('.stepbar'), r = s.getBoundingClientRect(); return getComputedStyle(document.querySelector('#stepbars')).display !== 'none' && r.height > 0 && r.bottom <= innerHeight + 1; });
    ok(c.bottom <= rb + 1 && c.top >= top && vis, '做完这一步：线段图整个滚进来（底 ' + Math.round(c.bottom) + ' ≤ 步骤栏顶 ' + Math.round(rb) + '），步骤栏也看得见');
    ok((await p.evaluate(() => document.querySelector('.stepbar').textContent)).includes('两边同时减 2'), '步骤栏写着这一步');
  }
  await shot('t2-1024x560-reveal.png');
  await p.setViewportSize({ width: 1440, height: 900 }); await p.waitForTimeout(300);

  console.log('4. 括号 2(x + 3) = 14 四种样子联动');
  await open('ef4-bracket-14');
  ok(await same4('2,1,3,0,14'), '开场四块都是 2(x + 3) = 14');
  ok((await cardText('e')).includes('2(x + 3)') && await p.evaluate(async (ids) => ids.every((id) => document.querySelectorAll('.card[data-id="' + id + '"] svg.bdy [data-bracket]').length === 2), [await idOf('t'), await idOf('n')]), '式子写括号；线段图、数轴各画两组（紫色括号）');
  ok(!(await gripAt('t', 'cb')) && !(await gripAt('n', 'L')), '括号没打开：线段图、数轴没有剪的把手');
  await shot('t2-bracket-open.png');
  await press('b', '打开袋子（去括号）');
  ok(await same4('1,2,6,0,14'), '天平点“打开袋子（去括号）”：四块一起变成 2x + 6 = 14');
  { const l = await lastLog(); ok(l.label === '去括号：2 乘括号里的每一项' && l.by === 'b' && l.rule === 'alg.expand', '步骤记“去括号：2 乘括号里的每一项（在天平上做的）”'); }
  ok(await p.evaluate((id) => [...document.querySelectorAll('.card[data-id="' + id + '"] svg.bdy text')].map((t) => t.textContent).join('').replace(/\s/g, '').includes('2(x+3)=14去括号：2乘括号里的每一项2x+6=14'), await idOf('e')), '式子往下写了一行 2x + 6 = 14，旁边写“去括号：2 乘括号里的每一项”');
  await shot('t2-bracket-expanded.png');
  await undo();
  ok(await same4('2,1,3,0,14'), '撤销一次：四块一起回到括号');
  await press('t', '两条都平分成 2 份留一份');
  ok(await same4('1,1,3,0,7'), '线段图“两条都平分成 2 份留一份”：四块都是 x + 3 = 7（天平留一袋打开）');
  ok((await lastLog()).label === '两边同时除以 2', '步骤记“两边同时除以 2”');
  await undo();
  await click(p.locator('.card[data-id="' + (await idOf('e')) + '"] svg.bdy g[data-pick-set]').filter({ hasText: '2(x + 3)' }).first());
  await press('e', '去括号：只乘 x');
  ok(await same4('1,2,3,0,14') && await out('e', 'okn') === '0' && await out('b', 'okn') === '0', '式子上“去括号：只乘 x”：四块一起不平（2x + 3 ≠ 14）');
  { const l = await lastLog(); ok(l.rule === 'balance.lone' && /漏乘 3/.test(l.label), '步骤记“去括号只乘了 x，漏乘 3”'); }
  ok(await p.evaluate(() => !!document.querySelector('.stepbar .sbr.now.lone')), '步骤栏这一步标红');
  await shot('t2-bracket-bad.png');
  await undo();
  ok(await same4('2,1,3,0,14'), '撤销：回到括号');
  await press('n', '打开括号：2 组排在一起');
  ok(await same4('1,2,6,0,14') && (await lastLog()).by === 'n', '数轴“打开括号”：另外三块跟着去括号');
  await dragGrip('t', 'lb', 6 * (await tapeSc()));
  ok(await same4('1,2,0,0,8'), '线段图左端剪掉 6：四块都是 2x = 8');
  await press('e', '两边 ÷ 2');
  ok(await same4('1,1,0,0,4') && await out('e', 'solved') === '4' && await out('b', 'solved') === '4', '式子“两边 ÷ 2”：四块一起解出来 x = 4');
  await shot('t2-bracket-solved.png');

  ok(await p.evaluate(() => !UI.S.inspOpen), '全程没有打开属性面板');
  ok(errs.length === 0, '控制台 0 报错' + (errs.length ? '：' + errs[0] : ''));
  console.log('\n联动组小尾巴测试：' + pass + ' 通过，' + fail + ' 失败');
  await b.close(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('FAIL 测试异常：' + e.message); process.exit(1); });
