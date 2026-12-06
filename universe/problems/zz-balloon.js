/* 天平认减号：气球（2026-12-06，docs/essence-forms.md 第十一节）。气球往上拉，一个气球抵掉一个砝码（−1），天平也能摆括号里的减号了。
 *   ef4-brk-minus-9：3(x − 2) = 9，四种样子一起做。天平左盘 3 个袋子，每袋 1 个盒子、2 个气球；打开袋子是 3 个盒子 6 个气球（3x − 6）；
 *     两边各放 6 个砝码，左盘的 6 个气球被抵掉（两边同时加 6），3x = 15。
 * 参考解在 tests/solutions-balloon.js。 */
(function (G) {
  'use strict';
  const U = G.U, W = U.World;
  const quad = (st, ask) => () => {
    const s = W.blank(), bal = W.add(s, 'balancebench', 40, 40, {}), eq = W.add(s, 'eqstepbench', 780, 40, { ask });
    const tp = W.add(s, 'tapebench', 40, 520, {}), nl = W.add(s, 'numlinebench', 780, 560, {});
    s.entities[bal].role = 'b'; s.entities[eq].role = 'e'; s.entities[tp].role = 't'; s.entities[nl].role = 'n';
    U.Forms.join(s, 'lineq', [bal, eq, tp, nl], st);
    return s;
  };
  const ms = (id, say, score, role, port, value, hints) => ({ id, say, score, when: { role, port, op: '=', value: String(value) }, hints });
  U.problems.push({
    id: 'ef4-brk-minus-9', essence: ['E4', 'E2'], title: '四种样子一起做： 3(x − 2) = 9（天平上的气球）',
    domain: '关系', level: 'core', grade: 7, rung: 3, points: ['7.6', '7.5'], chain: false, topics: ['去括号', '分配律', '解一元一次方程'],
    shelf: ['balancebench', 'eqstepbench', 'tapebench', 'numlinebench'],
    alias: ['括号', '去括号', '减号', '括号里的减号', '气球', '分配律', '漏乘', '四种样子', '天平', '式子', '线段图', '数轴'],
    hook: '3(x − 2) = 9：括号里是减号。天平上用气球摆：气球往上拉，一个气球抵掉一个砝码。左盘 3 个袋子，每袋 1 个盒子、2 个气球；线段图是三段“x − 2”；数轴每组先跳 x、再往回跳 2。在哪一块上做，另外三块跟着做。',
    build: quad({ k: 3, a: 1, b: -2, c: 0, d: 9, x0: 5 }, '天平上的一个气球是什么意思？|*往上拉，抵掉一个砝码：就是 − 1|很轻，可以不管它|和一个砝码一样，是 + 1'),
    predict: { q: '打开天平左盘的 3 个袋子，左盘有什么？', options: [{ v: 'a', label: '3 个盒子、6 个气球（3x − 6）' }, { v: 'b', label: '3 个盒子、2 个气球（3x − 2）' }, { v: 'c', label: '1 个盒子、6 个气球（x − 6）' }], answer: 'a' },
    milestones: [
      ms('nobrk', '括号没了：去括号，或者两边同时除以 3', 3, 'e', 'brk', 0, ['袋子就是括号：先打开它，或者先两边平分。', '打开袋子：3 个袋子里的盒子、气球都倒出来；或者两边都平分成 3 份。', '天平上点袋子（“打开袋子（去括号）”），或者点“两边都平分成 3 份”。']),
      ms('solve', '四块一起解出来了： x = 5', 5, 'e', 'solved', 5, ['气球往上拉：要让盒子单独留下，先把气球抵掉。', '两边各放上和气球一样多的砝码（两边同时加 6，或者平分以后加 2）。', '天平上点“两边各放 6 个砝码”，再“两边都平分成 3 份”。']),
      ms('why', '说清楚了：一个气球就是 − 1', 3, 'e', 'q1', 1, ['气球往上拉，让那一边轻了 1。', '一个砝码放上去，正好抵掉一个气球。', '选“往上拉，抵掉一个砝码：就是 − 1”。']),
    ],
    traps: [{ id: 'tilt', wrong: '四块一起“不平”了：只动了一边，或者去括号时只乘了 x、漏乘了 −2（3x − 2 ≠ 9）。撤销回来，−2 也要乘 3：每个袋子里的 2 个气球都要倒出来。', when: { role: 'e', port: 'okn', op: '=', value: '0' } }],
    goal: ['nobrk', 'solve', 'why'],
    why: '3(x − 2) 是 3 袋，每袋 1 个盒子、2 个气球。气球往上拉，一个气球就是 − 1，所以每袋是 x − 2。打开袋子，3 个盒子、6 个气球：3(x − 2) = 3x − 6（−2 也要乘 3）。两边各放 6 个砝码，左边的 6 个气球被抵掉：3x = 15，再两边平分成 3 份，x = 5。也可以先平分成 3 份：x − 2 = 3，再两边各放 2 个砝码，x = 5。',
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
