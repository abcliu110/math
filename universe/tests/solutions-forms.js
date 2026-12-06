/* 一个道理，几种样子（problems/forms.js）的参考解：一步在天平上做，一步在式子上做，每一步都靠联动组同步到另一台。 */
'use strict';
module.exports = {
  'ef-2x3-11'(h) {
    const b = h.role('b'), e = h.role('e');
    for (let i = 0; i < 3; i++) { h.set(b, 'lc', 3 - i - 1); h.set(b, 'rc', 11 - i - 1); h.act({ t: 'settle' }); }   // 天平：两边各拿走 1 个砝码，做三次
    if (h.props(e).b !== 0 || h.props(e).d !== 8) throw new Error('式子没跟着变：' + JSON.stringify(h.props(e)));
    h.set(e, 'a', 1); h.set(e, 'd', 4); h.act({ t: 'settle' });   // 式子：两边 ÷ 2
    if (h.props(b).lx !== 1 || h.props(b).rc !== 4) throw new Error('天平没跟着变：' + JSON.stringify(h.props(b)));
  },
  'ef-3x2-x10'(h) {
    const t = h.role('t'), e = h.role('e');
    h.set(t, 'ka', 2); h.set(t, 'kb', 0); h.act({ t: 'settle' });   // 线段图：两条都剪掉一段 x（两边同时减 x）
    if (h.props(e).a !== 2 || h.props(e).c !== 0 || h.props(e).d !== 10) throw new Error('式子没跟着变：' + JSON.stringify(h.props(e)));
    if (!/两边同时减 x/.test(h.props(e).rows)) throw new Error('式子没写“两边同时减 x”：' + h.props(e).rows);
    h.set(t, 'ea', 0); h.set(t, 'eb', 8); h.act({ t: 'settle' });   // 线段图：两条右端各剪掉 2
    h.set(e, 'a', 1); h.set(e, 'd', 4); h.act({ t: 'settle' });   // 式子：两边 ÷ 2
    if (h.props(t).ka !== 1 || h.props(t).eb !== 4) throw new Error('线段图没跟着变：' + JSON.stringify(h.props(t)));
  },
  'ef-x5-12'(h) {
    const n = h.role('n'), e = h.role('e');
    h.set(n, 'g', 7); h.act({ t: 'settle' });   // 数轴：g 拖到 7，两个落点重合（改 g 不算一步）
    if (h.props(e).rows) throw new Error('改 g 不该让式子写一行');
    h.set(n, 'qb', 0); h.set(n, 'qd', 7); h.act({ t: 'settle' });   // 数轴：两个落点一起往左 5（两边同时减 5）
    if (h.props(e).b !== 0 || h.props(e).d !== 7) throw new Error('式子没跟着变：' + JSON.stringify(h.props(e)));
  },
  // 四种样子一起做：四块各做一步，每一步另外三块都跟着变；最后答追问（式子台的 pick）
  'ef4-2x3-11'(h) {
    const b = h.role('b'), e = h.role('e'), t = h.role('t'), n = h.role('n');
    h.set(b, 'lc', 2); h.set(b, 'rc', 10); h.act({ t: 'settle' });   // 天平：两边各拿走 1 个砝码
    h.set(t, 'ea', 1); h.set(t, 'eb', 9); h.act({ t: 'settle' });   // 线段图：两条右端各剪掉 1
    h.set(n, 'qb', 0); h.set(n, 'qd', 8); h.act({ t: 'settle' });   // 数轴：两个落点一起往左 1
    if ([h.props(b).lc, h.props(t).ea, h.props(e).b].join() !== '0,0,0') throw new Error('四块没有一起变成 2x = 8');
    h.set(e, 'a', 1); h.set(e, 'd', 4); h.act({ t: 'settle' });   // 式子：两边 ÷ 2
    if (h.props(b).lx !== 1 || h.props(t).ka !== 1 || h.props(n).qa !== 1 || h.props(n).qd !== 4) throw new Error('三块没跟着 ÷ 2');
    h.set(e, 'pick', '1');
  },
  'ef4-x5-12'(h) {
    const e = h.role('e'), n = h.role('n'), b = h.role('b');
    h.set(n, 'g', 7); h.act({ t: 'settle' });   // 数轴：先试 g = 7（不算一步）
    h.set(b, 'lc', 0); h.set(b, 'rc', 7); h.act({ t: 'settle' });   // 天平：两边各拿走 5 个砝码（式子跟着写一行，才能答追问）
    if (h.props(e).b !== 0 || h.props(e).d !== 7) throw new Error('式子没跟着变');
    h.set(e, 'pick', '2');
  },
  'ef4-3x2-x10'(h) {
    const b = h.role('b'), e = h.role('e'), t = h.role('t'), n = h.role('n');
    h.set(t, 'ka', 2); h.set(t, 'kb', 0); h.act({ t: 'settle' });   // 线段图：两条都剪掉一段 x
    if (h.props(b).lx !== 2 || h.props(b).rx !== 0 || h.props(n).qc !== 0) throw new Error('天平、数轴没跟着减 x');
    h.set(b, 'lc', 1); h.set(b, 'rc', 9); h.act({ t: 'settle' });   // 天平：两边各拿走 1 个砝码
    h.set(n, 'qb', 0); h.set(n, 'qd', 8); h.act({ t: 'settle' });   // 数轴：两个落点一起往左 1
    h.set(e, 'a', 1); h.set(e, 'd', 4); h.act({ t: 'settle' });   // 式子：两边 ÷ 2
    if (h.props(t).ka !== 1 || h.props(t).eb !== 4) throw new Error('线段图没跟着变');
    h.set(e, 'pick', '3');
  },
  // 括号：天平上打开两个袋子（去括号）→ 另外三块跟着去括号；数轴两边少跳 6；式子两边 ÷ 2
  'ef4-bracket-14'(h) {
    const b = h.role('b'), e = h.role('e'), t = h.role('t'), n = h.role('n');
    if (h.props(e).k !== 2 || h.props(t).kq !== 2 || h.props(n).qk !== 2) throw new Error('开场三块没摆成括号');
    h.set(b, 'bags', 0); h.set(b, 'lx', 2); h.set(b, 'lc', 6); h.act({ t: 'settle' });   // 天平：打开两个袋子
    if (h.props(e).k !== 1 || h.props(e).a !== 2 || h.props(e).b !== 6 || h.props(t).kq !== 1 || h.props(t).ka !== 2 || h.props(n).qb !== 6) throw new Error('另外三块没跟着去括号');
    h.set(n, 'qb', 0); h.set(n, 'qd', 8); h.act({ t: 'settle' });   // 数轴：两边都少跳 6
    h.set(e, 'a', 1); h.set(e, 'd', 4); h.act({ t: 'settle' });   // 式子：两边 ÷ 2
    if (h.props(b).lx !== 1 || h.props(b).rc !== 4 || h.props(t).eb !== 4) throw new Error('三块没跟着 ÷ 2');
    h.set(e, 'pick', '1');
  },
  // 括号的更多写法（problems/zz-bracket2.js，2026-12-05）：括号外面的数、两边都有括号、括号里的减号
  'ef4-brk-out-15'(h) {
    const b = h.role('b'), e = h.role('e'), t = h.role('t'), n = h.role('n');
    if (h.props(e).e !== 1 || h.props(t).eo !== 1 || h.props(n).qe !== 1 || h.props(b).lc !== 1 || h.props(b).bags !== 2) throw new Error('开场四块没摆成 2(x + 3) + 1');
    h.set(b, 'lc', 0); h.set(b, 'rc', 14); h.act({ t: 'settle' });   // 天平：两个盘各拿走 1 个砝码（袋子外面那一个）
    if (h.props(e).e !== 0 || h.props(e).k !== 2 || h.props(e).d !== 14 || h.props(t).eo !== 0 || h.props(n).qd !== 14) throw new Error('另外三块没跟着两边减 1');
    h.set(t, 'kq', 1); h.set(t, 'eb', 7); h.act({ t: 'settle' });   // 线段图：两条都平分成 2 份留一份
    if (h.props(e).k !== 1 || h.props(e).d !== 7 || h.props(b).bags !== 0 || h.props(b).lx !== 1 || h.props(b).lc !== 3) throw new Error('另外三块没跟着 ÷ 2');
    h.set(n, 'qb', 0); h.set(n, 'qd', 4); h.act({ t: 'settle' });   // 数轴：两边都少跳 3
    h.set(e, 'pick', '1');
  },
  'ef4-brk-both'(h) {
    const b = h.role('b'), e = h.role('e'), t = h.role('t'), n = h.role('n');
    if (h.props(b).rbags !== 2 || h.props(e).m !== 2 || h.props(t).kr !== 2 || h.props(n).qm !== 2) throw new Error('开场右边没摆成括号');
    h.set(b, 'bags', 0); h.set(b, 'lx', 3); h.set(b, 'lc', 6); h.act({ t: 'settle' });   // 天平：打开左盘的袋子
    if (h.props(e).k !== 1 || h.props(e).a !== 3 || h.props(e).b !== 6 || h.props(t).kq !== 1 || h.props(n).qa !== 3) throw new Error('另外三块没跟着去左边的括号');
    h.set(e, 'm', 1); h.set(e, 'c', 2); h.set(e, 'd', 10); h.act({ t: 'settle' });   // 式子：右边去括号
    if (h.props(b).rbags !== 0 || h.props(b).rx !== 2 || h.props(b).rc !== 10 || h.props(t).kr !== 1 || h.props(t).eb !== 10) throw new Error('另外三块没跟着去右边的括号');
    h.set(t, 'ka', 1); h.set(t, 'kb', 0); h.act({ t: 'settle' });   // 线段图：两条各剪掉两段 x
    h.set(n, 'qb', 0); h.set(n, 'qd', 4); h.act({ t: 'settle' });   // 数轴：两边都少跳 6
    if (h.props(b).lx !== 1 || h.props(b).rc !== 4) throw new Error('天平没跟着解出来');
    h.set(e, 'pick', '1');
  },
  'ef3-brk-minus'(h) {
    const e = h.role('e'), t = h.role('t'), n = h.role('n');
    if (h.props(t).ea !== -3 || h.props(n).qb !== -3 || h.props(e).b !== -3) throw new Error('开场没摆成 2(x − 3)');
    h.set(e, 'k', 1); h.set(e, 'a', 2); h.set(e, 'b', -6); h.act({ t: 'settle' });   // 式子：去括号，−3 也乘 2
    if (h.props(t).kq !== 1 || h.props(t).ka !== 2 || h.props(t).ea !== -6 || h.props(n).qb !== -6) throw new Error('线段图、数轴没跟着去括号');
    h.set(t, 'ea', 0); h.set(t, 'eb', 14); h.act({ t: 'settle' });   // 线段图：两条都接上 6
    h.set(n, 'qa', 1); h.set(n, 'qd', 7); h.act({ t: 'settle' });   // 数轴：两边 ÷ 2
    if (h.props(e).a !== 1 || h.props(e).d !== 7) throw new Error('式子没跟着 ÷ 2');
    h.set(e, 'pick', '1');
  },
  // 括号的再多几种写法（problems/zz-bracket3.js，2026-12-06，H3）：括号外面的 x、右边括号外面的数、右边括号里的减号、括号前面是负数、括号里 −x
  'ef3-brk-outx'(h) {
    const e = h.role('e'), t = h.role('t'), n = h.role('n');
    if (h.props(t).fo !== 1 || h.props(n).qf !== 1 || h.props(e).f !== 1) throw new Error('开场没摆成 2(x + 3) + x');
    h.set(t, 'kq', 1); h.set(t, 'ka', 3); h.set(t, 'ea', 6); h.set(t, 'fo', 0); h.act({ t: 'settle' });   // 线段图：打开括号（外面那段 x 合进来）
    if (h.props(e).k !== 1 || h.props(e).a !== 3 || h.props(e).b !== 6 || h.props(n).qa !== 3) throw new Error('式子、数轴没跟着去括号');
    h.set(e, 'b', 0); h.set(e, 'd', 9); h.act({ t: 'settle' });   // 式子：两边都减 6
    h.set(n, 'qa', 1); h.set(n, 'qd', 3); h.act({ t: 'settle' });   // 数轴：两边 ÷ 3
    h.set(e, 'pick', '1');
  },
  'ef3-brk-rout'(h) {
    const e = h.role('e'), t = h.role('t'), n = h.role('n');
    if (h.props(t).ho !== 4 || h.props(n).qh !== 4 || h.props(e).h !== 4 || h.props(e).d !== -1) throw new Error('开场没摆成 3(x − 1) + 4');
    h.set(e, 'm', 1); h.set(e, 'h', 0); h.set(e, 'c', 3); h.set(e, 'd', 1); h.act({ t: 'settle' });   // 式子：右边去括号，−3 和 4 合起来
    if (h.props(t).kr !== 1 || h.props(t).kb !== 3 || h.props(t).eb !== 1 || h.props(n).qd !== 1) throw new Error('线段图、数轴没跟着去括号');
    h.set(t, 'ka', 0); h.set(t, 'kb', 1); h.act({ t: 'settle' });   // 线段图：两条都剪掉两段 x
    h.set(n, 'qb', 4); h.set(n, 'qd', 0); h.act({ t: 'settle' });   // 数轴：两边都少跳 1
    h.set(e, 'pick', '1');
  },
  'ef3-brk-rminus'(h) {
    const e = h.role('e'), t = h.role('t'), n = h.role('n');
    h.set(n, 'qm', 1); h.set(n, 'qc', 2); h.set(n, 'qd', -2); h.act({ t: 'settle' });   // 数轴：打开右边的括号
    if (h.props(e).m !== 1 || h.props(e).c !== 2 || h.props(e).d !== -2 || h.props(t).eb !== -2) throw new Error('式子、线段图没跟着去括号');
    h.set(t, 'eb', 0); h.set(t, 'ea', 6); h.act({ t: 'settle' });   // 线段图：两条都接上 2
    h.set(e, 'a', 0); h.set(e, 'c', 1); h.act({ t: 'settle' });   // 式子：两边都减 x
    h.set(e, 'pick', '1');
  },
  'ef3-brk-negk'(h) {
    const e = h.role('e'), t = h.role('t'), n = h.role('n');
    if (h.props(t).kq !== -2 || h.props(n).qk !== -2 || h.props(e).k !== -2) throw new Error('开场没摆成 15 − 2(x − 1)');
    h.set(t, 'kq', 1); h.set(t, 'ka', 0); h.set(t, 'xa', 2); h.set(t, 'ea', 17); h.set(t, 'eo', 0); h.act({ t: 'settle' });   // 线段图：打开括号，17 − 2x
    if (h.props(e).k !== 1 || h.props(e).a !== -2 || h.props(e).b !== 17 || h.props(n).qa !== -2) throw new Error('式子、数轴没跟着去括号');
    h.set(n, 'qa', 0); h.set(n, 'qc', 2); h.act({ t: 'settle' });   // 数轴：两边都多跳 2 下 x
    h.set(e, 'b', 12); h.set(e, 'd', 0); h.act({ t: 'settle' });   // 式子：两边都减 5
    h.set(t, 'ea', 6); h.set(t, 'kb', 1); h.act({ t: 'settle' });   // 线段图：两条都平分成 2 份
    h.set(e, 'pick', '1');
  },
  'ef3-brk-negx'(h) {
    const e = h.role('e'), t = h.role('t'), n = h.role('n');
    h.set(e, 'k', 1); h.set(e, 'a', -3); h.set(e, 'b', 15); h.act({ t: 'settle' });   // 式子：去括号 15 − 3x
    if (h.props(t).kq !== 1 || h.props(t).xa !== 3 || h.props(t).ea !== 15 || h.props(n).qa !== -3) throw new Error('线段图、数轴没跟着去括号');
    h.set(t, 'xa', 0); h.set(t, 'kb', 4); h.act({ t: 'settle' });   // 线段图：两条都接上 3 段 x
    h.set(n, 'qb', 12); h.set(n, 'qd', 0); h.act({ t: 'settle' });   // 数轴：两边都少跳 3
    h.set(e, 'b', 3); h.set(e, 'c', 1); h.act({ t: 'settle' });   // 式子：两边 ÷ 4
    h.set(e, 'pick', '1');
  },
};
