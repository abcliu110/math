/* 解法图鉴第三页、第一页追问、6.14 春游小项目的参考解（problems/zz-gallery3.js）。按学生在卡片上会做的顺序设属性、连线。 */
'use strict';
const bal = (h, states) => { const b = h.role('b'); for (const [lx, lc, rx, rc] of states) { h.set(b, 'lx', lx); h.set(b, 'rx', rx); h.set(b, 'lc', lc); h.set(b, 'rc', rc); } };
const sys = (h, list) => { const y = h.role('y'); for (const [k, v] of list) h.set(y, k, v); };
// 换一换台按卡片上点的样子走：每一下都是台面算出来的那个改动（U.SwapBench.to），和点格子、点 ±10、拖把手一样
const swap = (h, k) => { const s = h.role('s'), patch = h.U.SwapBench.to(h.props(s), k); for (const key of Object.keys(patch)) h.set(s, key, patch[key]); };
module.exports = {
  // 第一次十只十只换（5 下 +10、8 下 +1：13 步）；从头再来，先算好 58，一下拖到（1 步）；再选“先算差几只，一下换到”，因为“步数最少”
  'gal-cr-100'(h) {
    const s = h.role('s');
    for (let k = 10; k <= 50; k += 10) swap(h, k);
    for (let k = 51; k <= 58; k++) swap(h, k);
    for (const [key, v] of Object.entries({ k: 0, tried: '', claim: false, lift: false, moves: 0, via: false, rok: false, steps: 0 })) h.set(s, key, v);
    swap(h, 58);
    h.set(s, 'cway', 3); h.set(s, 'cwhy', 1);
  },
  'gal-hc-fill'(h) { h.set(h.role('t'), 'u', 18); },
  'gal-hc-eq'(h) { bal(h, [[2, 0, 0, 24], [1, 0, 0, 12]]); },
  'gal-hc-br-eq'(h) { bal(h, [[2, 0, 0, 24], [1, 0, 0, 12]]); },
  'gal-hc-sys'(h) { sys(h, [['e0', '0,2,6,0,0,30'], ['e0', '0,2,0,0,0,24'], ['e0', '0,1,0,0,0,12'], ['e1', '1,0,0,0,0,18']]); },
  'gal-hc-br-sys'(h) { sys(h, [['e0', '0,2,6,0,0,30'], ['e0', '0,2,0,0,0,24'], ['e0', '0,1,0,0,0,12'], ['e1', '1,0,0,0,0,18']]); },
  // 第三页的追问：三个人，3x + 12 = 30；两边拿走 12、平分成 3 份，x = 6；再选“方程（天平）”，因为“只设一个 x，几个人都一样写”
  'gal-hc-3'(h) { bal(h, [[3, 0, 0, 18], [1, 0, 0, 6]]); const b = h.role('b'); h.set(b, 'cway', 2); h.set(b, 'cwhy', 1); },
  'gal-hc-steps'(h) {
    const o1 = h.add('op', { op: 1 }); h.link(h.role('sum'), o1, 'a'); h.link(h.role('diff'), o1, 'b');
    const o2 = h.add('op', { op: 3 }); h.link(o1, o2, 'a'); h.link(h.role('two'), o2, 'b');
    const o3 = h.add('op', { op: 0 }); h.link(o2, o3, 'a'); h.link(h.role('diff'), o3, 'b');
  },
  // 春游：拖把手把每份改成 20；分针往前转 55 分钟
  'pr-trip-bus'(h) { h.set(h.role('grp'), 'g', 20); h.set(h.role('clk'), 't', 555); },
  // 双数轴拖到 9（第 1 站的 9 组）；从 43 元 5 角往上数：5 角、1 元、5 元
  'pr-trip-lunch'(h) { h.set(h.role('rb'), 't', 9); h.set(h.role('mny'), 'tray', '0,1,1,1,0,0,0'); },
  // 组数点到 9；过 7 天两次、过 1 天两次
  'pr-trip-group'(h) { h.set(h.role('sp'), 'n', 9); h.set(h.role('cal'), 'go', 16); },
};
