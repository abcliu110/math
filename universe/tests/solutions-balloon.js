/* 参考解：天平认减号（气球，problems/zz-balloon.js，2026-12-06）。h 的用法见 tests/run.js 的参考解一节。 */
'use strict';
module.exports = {
  'ef4-brk-minus-9'(h) {
    const b = h.role('b'), e = h.role('e'), t = h.role('t'), n = h.role('n');
    if (h.props(b).bags !== 3 || h.props(b).bx !== 1 || h.props(b).bc !== -2 || h.props(e).b !== -2 || h.props(t).ea !== -2 || h.props(n).qb !== -2) throw new Error('开场没摆成 3(x − 2)：天平 3 袋、每袋 1 个盒子 2 个气球');
    h.set(b, 'bags', 0); h.set(b, 'lx', 3); h.set(b, 'lc', -6); h.act({ t: 'settle' });   // 天平：打开袋子，3 个盒子 6 个气球
    if (h.props(e).k !== 1 || h.props(e).a !== 3 || h.props(e).b !== -6 || h.props(t).ea !== -6 || h.props(n).qb !== -6) throw new Error('另外三块没跟着去括号');
    h.set(b, 'lc', 0); h.set(b, 'rc', 15); h.act({ t: 'settle' });   // 天平：两边各放 6 个砝码，气球被抵掉
    if (h.props(e).b !== 0 || h.props(e).d !== 15 || h.props(t).eb !== 15) throw new Error('另外三块没跟着两边加 6');
    h.set(e, 'a', 1); h.set(e, 'd', 5); h.act({ t: 'settle' });   // 式子：两边 ÷ 3
    if (h.props(b).lx !== 1 || h.props(b).rc !== 5) throw new Error('天平没跟着 ÷ 3');
    h.set(e, 'pick', '1');
  },
};
