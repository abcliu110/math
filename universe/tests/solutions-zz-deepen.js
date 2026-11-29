/* 题目“变厚”的参考解（problems/zz-deepen.js）。
 * 记录仪题：把旋钮拧到要记的那几个值、记下来（图上的点用操作台自己算的值），点“全部试一遍”，两个追问都选对的。
 * 其余几道：直接设操作台上做完的样子（找全的分法、配掉的卡片、摆好的块、分一分的图和追问、试到的 n 和判断）。 */
'use strict';
const rec = (type, xs) => (h) => {
  const g = h.role('g'), cfg = JSON.parse(h.props(g).rcfg);
  h.set(g, cfg.knob, xs[xs.length - 1]);
  const st = h.U.Recorder.state(type, h.props(g), true);
  h.set(g, 'rclog', xs.map((x) => x + ',' + st.ys[x] + ',' + st.sig).join(';'));
  h.set(g, 'rcall', true);
  h.set(g, 'rcpick', cfg.asks.map((a) => a.split('|').slice(1).findIndex((o) => o[0] === '*') + 1).join(','));
};
const set = (list) => (h) => { const g = h.role('g'); for (const [k, v] of list) h.set(g, k, v); };
const r5 = (a) => [a, a + 1, a + 2, a + 3, a + 4];
module.exports = {
  // 一年级
  'dp-g1-back5': rec('numlinebench', r5(0)), 'dp-g1-teen': rec('blocksbench', r5(0)), 'dp-g1-tens3': rec('blocksbench', r5(0)), 'dp-g1-skip2': rec('numlinebench', r5(0)),
  'dp-g1-split10': set([['splits', '1,2,3,4,5,6,7,8,9']]), 'dp-g1-pairs10': set([['taken', '0,1,2,3'], ['taken', '0,1,2,3,4,5'], ['taken', '0,1,2,3,4,5,6,7,8,9']]),
  'dp-g1-count-ends': rec('numlinebench', r5(4)), 'dp-g1-place53': set([['t', 5], ['o', 3]]), 'dp-g1-odd-next': rec('numlinebench', r5(0)),
  // 二年级
  'dp-g2-times3': rec('areamodel', r5(1)), 'dp-g2-hundreds': rec('blocksbench', r5(0)), 'dp-g2-pencil': rec('rulerbench', r5(0)), 'dp-g2-add10': rec('numlinebench', r5(0)),
  'dp-g2-rem4': set([['rec', '5,4;6,4;7,4;8,4;9,4'], ['n', 9], ['all', true], ['pick', '2,3']]),
  'dp-g2-fold-sq': set([['found', '0,90'], ['found', '0,45,90,135']]),
  'dp-g2-rem-trap': set([['rec', '12,3;13,3;14,3;15,3;16,3'], ['n', 16], ['all', true], ['pick', '2,1']]),
  'dp-g2-305': set([['h', 3], ['o', 5]]),
  // 三年级
  'dp-g3-perim': rec('areamodel', r5(1)), 'dp-g3-fence22': rec('areabench', r5(1)), 'dp-g3-months': rec('calbench', r5(1)), 'dp-g3-times3': rec('ratiobench', r5(0)),
  'dp-g3-mul6': rec('areamodel', r5(10)), 'dp-g3-unit-frac': rec('ratiobench', r5(1)), 'dp-g3-fence-trap': rec('areabench', r5(1)),
  // 四年级
  'dp-g4-tri-third': rec('tribench', r5(1)), 'dp-g4-hundreds': rec('numlinebench', r5(0)), 'dp-g4-odd-sum': rec('gaussbench', r5(2)), 'dp-g4-meet': rec('travelbench', r5(0)),
  'dp-g4-shift': rec('decbench', [-2, -1, 0, 1, 2]), 'dp-g4-para-h': rec('areabench', r5(1)), 'dp-g4-big-trap': rec('numlinebench', r5(0)), 'dp-g4-angle-trap': rec('anglebench', r5(40)),
  'dp-g4-tri-trap': rec('tribench', r5(1)),
  // 五年级
  'dp-g5-gap-noends': rec('gapbench', r5(2)), 'dp-g5-eq-try': rec('numlinebench', r5(0)), 'dp-g5-tri-slide': rec('areabench', r5(0)), 'dp-g5-twelfths': rec('ratiobench', r5(2)),
  'dp-g5-dec-mul': rec('areamodel', r5(1)), 'dp-g5-eq-trap': rec('numlinebench', r5(0)), 'dp-g5-half-trap': rec('ratiobench', r5(0)),
  'dp-g5-2n1-trap': set([['n', 2], ['n', 3], ['n', 4], ['verdict', 2]]),
  // 六年级
  'dp-g6-circle-area': rec('circlebench', r5(1)), 'dp-g6-cone': rec('circlebench', r5(1)), 'dp-g6-proportion': rec('ratiobench', r5(0)), 'dp-g6-below0': rec('numlinebench', r5(0)),
  'dp-g6-box4': set([['rec1', '5,4;6,4;7,4;8,4;9,4'], ['n', 9], ['dealt', 9], ['all', true], ['pick', '2,1']]),
  'dp-g6-ratio-trap': rec('ratiobench', r5(0)),
  // 七年级
  'dp-g7-abs': rec('numlinebench', [-5, -4, -3, -2, -1]), 'dp-g7-sub': rec('numlinebench', r5(0)), 'dp-g7-eq-try': rec('numlinebench', r5(0)), 'dp-g7-parallel': rec('coordbench', [-2, -1, 0, 1, 2]),
  'dp-g7-linear-pair': rec('anglebench', r5(40)), 'dp-g7-eq-trap': rec('numlinebench', r5(0)), 'dp-g7-vert-trap': rec('anglebench', r5(30)), 'dp-g7-par-trap': rec('coordbench', [-2, -1, 0, 1, 2]),
  // 八年级
  'dp-g8-polygon': rec('anglebench', r5(3)), 'dp-g8-square': rec('areamodel', r5(0)), 'dp-g8-factor': rec('areamodel', r5(0)), 'dp-g8-pyth': rec('tribench', r5(2)),
  'dp-g8-linear': rec('coordbench', [-2, -1, 0, 1, 2]), 'dp-g8-prop': rec('coordbench', [-2, -1, 0, 1, 2]), 'dp-g8-poly-trap': rec('anglebench', r5(3)), 'dp-g8-square-trap': rec('areamodel', r5(0)),
  'dp-g8-factor-trap': rec('areamodel', r5(0)), 'dp-g8-para-trap': rec('areabench', r5(0)), 'dp-g8-intercept-trap': rec('coordbench', [-2, -1, 0, 1, 2]),
  // 九年级
  'dp-g9-x2c': rec('coordbench', [-2, -1, 0, 1, 2]), 'dp-g9-disc': rec('coordbench', [-2, -1, 0, 1, 2]), 'dp-g9-fence40': rec('areabench', r5(6)), 'dp-g9-tangent': rec('circlebench', r5(2)),
  'dp-g9-arc': rec('circlebench', r5(1)), 'dp-g9-shadow': rec('ratiobench', r5(0)), 'dp-g9-x2-trap': rec('coordbench', [-2, -1, 0, 1, 2]), 'dp-g9-shadow-trap': rec('ratiobench', r5(0)), 'dp-g9-fence-trap': rec('areabench', r5(6)),
};
