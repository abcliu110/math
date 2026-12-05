/* 操作台真实鼠标测试的公共部分：开浏览器、开题、读输出、按按钮上的字或 title 点、拖把手（卡片坐标）。
 * 用法：const H = await require('./bench-harness.js')('anglebench'); …… await H.end('量角器与角'); */
'use strict';
const { chromium } = require('playwright');
const path = require('path');
// 等条件而不是等固定时间（机器忙时固定的 waitForTimeout 不够长）。不用整套 H 的测试也能拿来用：
//   const Wt = require('./bench-harness.js').waits(p);
//   await Wt.settle()          做完一题，“做完了！”报告 700 毫秒后才弹：等它弹出来（或者没有要弹的），再关掉
//   await Wt.click(locator)    先 settle，再点（点击前 playwright 自己会等元素出现、能点）
//   await Wt.until(() => 页面里的条件, arg, 毫秒)     在页面里轮询到条件为真；超时返回 false，不抛错
//   await Wt.poll(async () => node 这边的条件, 毫秒)  在 node 这边轮询（比如读输出口）；超时返回最后一次的值
const waits = (p) => {
  const closeDlg = () => p.evaluate(() => { if (UI.Panels.closeDialog) UI.Panels.closeDialog(); });
  const until = (fn, arg, ms) => p.waitForFunction(fn, arg, { timeout: ms || 15000, polling: 50 }).then(() => true, () => false);
  const settle = async () => { await until(() => !(UI.App.reportPending && UI.App.reportPending())); await closeDlg(); };
  const click = async (loc, opt) => { await settle(); await loc.click(opt); };
  const poll = async (fn, ms) => { const t0 = Date.now(); let v; for (;;) { v = await fn(); if (v || Date.now() - t0 > (ms || 10000)) return v; await p.waitForTimeout(50); } };
  return { closeDlg, until, settle, click, poll };
};
module.exports = async (type) => {
  const url = 'file:///' + path.join(__dirname, '..', 'index.html').split(path.sep).join('/');
  let pass = 0, fail = 0;
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url); await p.waitForTimeout(400);
  // 做完一个目标，“做完了！”对话框 700 毫秒后才弹出来：先等它弹完（UI.App.reportPending）再关掉、再点，不靠碰运气
  const Wt = waits(p), closeDlg = Wt.closeDlg, click = Wt.click;
  const H = {
    p, settle: Wt.settle, until: Wt.until, poll: Wt.poll, click,
    ok: (c, m) => { if (c) { pass++; console.log('  ok   ' + m); } else { fail++; console.log('  FAIL ' + m); } },
    open: async (id) => {
      await Wt.settle();
      await p.evaluate((id) => { UI.App.openProblem(id, 'practice'); }, id); await p.waitForTimeout(300);
      await p.evaluate(() => {
        document.querySelectorAll('button').forEach((x) => { if (/^(知道了|跳过|先不猜|开始)$/.test(x.textContent.trim())) x.click(); });
        for (const k of Object.keys(UI.S.help || {})) UI.S.help[k] = false;
        if (UI.S.run) UI.S.run.armed = true;
        UI.Stage.render();
      });
      await p.waitForTimeout(200);
    },
    out: (port) => p.evaluate(([type, port]) => { const e = Object.values(UI.S.scene.entities).find((x) => x.type === type), v = UI.S.D[e.id].out[port]; return v ? U.Q.show(v.data) : null; }, [type, port]),
    props: () => p.evaluate((type) => Object.assign({}, Object.values(UI.S.scene.entities).find((x) => x.type === type).props), type),
    press: async (label, n) => { await click(p.locator('.card svg.bdy g[data-pick-set]').filter({ hasText: label }).nth(n || 0)); await p.waitForTimeout(140); },
    byTitle: async (title, n) => { await click(p.locator('.card svg.bdy g[data-pick-set]').filter({ has: p.locator('title', { hasText: new RegExp('^' + title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }) }).nth(n || 0)); await p.waitForTimeout(140); },
    read: (sel) => p.evaluate((sel) => { const g = document.querySelector('.card svg.bdy ' + (sel || '[data-read]')); return g ? g.textContent : ''; }, sel),
    text: () => p.evaluate(() => Array.from(document.querySelectorAll('.card svg.bdy text')).map((t) => t.textContent).join('|')),
    done: (id) => p.evaluate((id) => !!(UI.S.run && UI.S.run.ms[id] && UI.S.run.ms[id].done), id),
    // 卡片坐标里从 from 拖到 to（真实鼠标）
    drag: async (from, to) => {
      await Wt.settle();
      const sc = (x, y) => p.evaluate(([x, y]) => { const svg = document.querySelector('.card svg.bdy'), pt = svg.createSVGPoint(); pt.x = x; pt.y = y; const q = pt.matrixTransform(svg.getScreenCTM()); return [q.x, q.y]; }, [x, y]);
      const [x0, y0] = await sc(...from), [x1, y1] = await sc(...to);
      await p.mouse.move(x0, y0); await p.mouse.down(); await p.mouse.move((x0 + x1) / 2, (y0 + y1) / 2, { steps: 5 }); await p.mouse.move(x1, y1, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(200);
    },
    end: async (name) => {
      H.ok(await p.evaluate(() => !UI.S.inspOpen), '全程没有打开属性面板');
      H.ok(errs.length === 0, '控制台 0 报错' + (errs.length ? '：' + errs[0] : ''));
      console.log('\n' + name + '测试：' + pass + ' 通过，' + fail + ' 失败');
      await b.close(); process.exit(fail ? 1 : 0);
    },
  };
  return H;
};
module.exports.waits = waits;
