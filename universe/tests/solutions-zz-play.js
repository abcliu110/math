/* 孩子自己拼公式的题的参考解（problems/zz-play.js）：在卡片上点“✏ 我自己拼”、一块一块点积木，再试 n。 */
'use strict';
// 一块一块拼积木（和点卡片上的积木一样：每块一步）
const blocks = (h, e, list) => { let s = ''; for (const b of list) { s = b === '⌫' ? s.split(' ').slice(0, -1).join(' ') : (s ? s + ' ' : '') + b; h.set(e, 'mine', s); } };
module.exports = {
  'own-formula-squares'(h) { const e = h.role('j'); h.set(e, 'pick', 9); blocks(h, e, ['n', '×', '3', '+', '1']); for (let n = 2; n <= 10; n++) h.set(e, 'n', n); },
  'own-formula-fix'(h) {
    const e = h.role('j'); h.set(e, 'n', 2);
    h.set(e, 'mine', 'n × 2 +'); h.set(e, 'mine', 'n × 2'); h.set(e, 'mine', 'n ×'); h.set(e, 'mine', 'n × 3'); h.set(e, 'mine', 'n × 3 +'); h.set(e, 'mine', 'n × 3 + 1');
    for (let n = 3; n <= 10; n++) h.set(e, 'n', n);
  },
};
