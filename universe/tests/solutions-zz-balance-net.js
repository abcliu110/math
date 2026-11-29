/* “平衡”这张网补上的题（problems/zz-balance-net.js）的参考解。学生在卡片上拖、点；这里按同样的顺序设属性。 */
'use strict';
const seq = (h, role, list) => { const id = h.role(role); for (const [k, v] of list) h.set(id, k, v); return id; };
const settle = (h, role, list) => { seq(h, role, list); h.act({ t: 'settle' }); };
module.exports = {
  'bn-bracket-bal'(h) { seq(h, 'b', [['bags', 0], ['lx', 2], ['lc', 6], ['lc', 0], ['rc', 8], ['lx', 1], ['rc', 4]]); },
  'bn-bracket-3'(h) { seq(h, 'b', [['bags', 1], ['rc', 7], ['bags', 0], ['lx', 1], ['lc', 2], ['lc', 0], ['rc', 5]]); },
  'bn-bracket-eq'(h) { seq(h, 'e', [['k', 1], ['a', 2], ['b', 6], ['b', 0], ['d', 8], ['a', 1], ['d', 4]]); },
  'bn-half'(h) { seq(h, 'b', [['lp', 0], ['lx', 1], ['lc', 2], ['rc', 8], ['lc', 0], ['rc', 6]]); },
  'bn-two-thirds'(h) { seq(h, 'b', [['lp', 0], ['lx', 2], ['rc', 12], ['lx', 1], ['rc', 6]]); },
  'bn-move-sign'(h) {
    settle(h, 'e', [['b', 0], ['d', 7]]);   // 式子上：5 移到右边（两边都减 5）
    const b = h.props(h.role('b')); if (b.lc !== 0 || b.rc !== 7) throw new Error('天平没跟着变：' + JSON.stringify(b));
  },
  'bn-move-x'(h) { settle(h, 'e', [['c', 0], ['a', 2]]); settle(h, 'e', [['b', 0], ['d', 6]]); settle(h, 'e', [['a', 1], ['d', 3]]); },
  'bn-neg-flip'(h) { seq(h, 'n', [['ops', 'p3'], ['ops', 'p3,n1']]); },
  'bn-neg-twice'(h) { seq(h, 'n', [['ops', 'n2'], ['ops', 'n2,n1']]); },
  'bn-ineq-sys'(h) { seq(h, 'n', [['e1', -2], ['c1', 0], ['e2', 3], ['c2', 1]]); },
  'bn-ineq-none'(h) { seq(h, 'n', [['e1', 2], ['e2', -1]]); },
  'bn-seesaw'(h) {
    const l = seq(h, 'l', [['nb', 0], ['pc', 4], ['nc', 3]]);
    seq(h, 'l', [['gk', h.U.LeverBench.key(h.props(l))], ['gv', 1], ['gn', 1], ['gr', 1]]);
  },
  'bn-fulcrum'(h) { seq(h, 'l', [['f', -3]]); },
  'bn-inverse'(h) { seq(h, 'l', [['rclog', '1,12,;2,6,;3,4,;4,3,;6,2,'], ['sp', 6], ['rcgtry', 2], ['rcgok', 2], ['rcall', true], ['rcpick', '1,1']]); },
  'bn-centroid'(h) { seq(h, 'l', [['f', 1]]); },
  'bn-expect'(h) { seq(h, 'l', [['pb', 5]]); },
  'bn-fair-ball'(h) { seq(h, 'c', [['red', 5], ['n', 100]]); },
  'bn-fair-spin'(h) { seq(h, 'c', [['deg', 180], ['n', 100]]); },
};
