/* “平衡”这张网（docs/balance.md）补上的题：括号和分数系数、为什么移项要变号、乘负数不等号反向、不等式组、
 * 杠杆（跷跷板、挪支点、反比例、重心、期望）、游戏公平。全部在卡片上动手；判分看器材的输出，不规定先做哪一步。
 * 参考解在 tests/solutions-zz-balance-net.js。 */
(function (G) {
  'use strict';
  const U = G.U, W = U.World;
  const one = (type, role, props, x) => () => { const s = W.blank(); const id = W.add(s, type, x || 60, 50, props); s.entities[id].role = role; return s; };
  // 天平在左、式子在右，连成一组（U.Forms 的 lineq）；式子台写成移项的样子（mv）
  const pairMv = (a, b, c, d, x0) => () => {
    const s = W.blank(), bal = W.add(s, 'balancebench', 40, 40, { sync: false }), eq = W.add(s, 'eqstepbench', 720, 40, {});
    s.entities[bal].role = 'b'; s.entities[eq].role = 'e';
    U.Forms.join(s, 'lineq', [bal, eq], { a, b, c, d, x0 });
    s.entities[eq].props.mv = true; s.entities[bal].props.steps = '';   // 步骤栏从这道题的式子开始（不留默认台面那一行）
    return s;
  };
  const P = [];
  const add = (o) => P.push(Object.assign({ level: 'core', traps: [], predict: null }, o));
  const ms = (id, say, score, role, port, value, hints, op) => ({ id, say, score, when: { role, port, op: op || '=', value: String(value) }, hints });
  const lv = (e, w, k) => w.num(e, k);

  // ===================== 一、等式：括号（袋子）和分数系数（切开的盒子） =====================
  const bal = { domain: '关系', shelf: ['balancebench'] };
  add(Object.assign({}, bal, {
    id: 'bn-bracket-bal', essence: ['E4', 'E2'], title: '袋子里装着 x + 3： 2(x + 3) = 14', grade: 7, rung: 3, points: ['7.6', '7.5'],
    topics: ['去括号', '分配律', '解一元一次方程'], alias: ['括号', '去括号', '分配律', '方程'],
    hook: '左盘是两个一样的袋子，每袋装着 1 个盒子和 3 个砝码：2(x + 3)。袋子封着，里面的东西拿不出来。右盘 14 个砝码。点一个袋子就是把袋子打开（去括号），也可以先两边都平分。盒子有多重？',
    build: one('balancebench', 'b', { lx: 0, lc: 0, rx: 0, rc: 14, x0: 4, bags: 2, bx: 1, bc: 3 }),
    predict: { q: '两个袋子都打开，左盘一共有几个砝码？', options: [{ v: '3', label: '3 个' }, { v: '6', label: '6 个' }, { v: '5', label: '5 个' }], answer: '6' },
    milestones: [
      ms('open', '袋子打开了：2(x + 3) = 2x + 6', 3, 'b', 'bagn', 0, ['袋子封着，砝码拿不出来。先把袋子打开。', '点一个袋子，或者点“打开袋子（去括号）”。', '两袋都倒出来：2 个盒子、6 个砝码。']),
      ms('solve', '一个盒子 = 4', 6, 'b', 'solved', 4, ['让一个盒子单独留在一边。', '两边各拿走砝码，再两边平分。', '2x + 6 = 14 → 2x = 8 → x = 4。']),
    ],
    goal: ['open', 'solve'],
    why: '每个袋子里是 x + 3，两个袋子就是 2(x + 3)。打开袋子，里面的东西都倒出来：2 个盒子、2 × 3 = 6 个砝码，所以 2(x + 3) = 2x + 6。括号外面的 2 要乘括号里的每一项（x 和 3 都乘），这就是乘法分配律。也可以先两边都平分成 2 份：两袋只留一袋，x + 3 = 7，再拿走 3 个，x = 4。',
  }));
  add(Object.assign({}, bal, {
    id: 'bn-bracket-3', essence: ['E4', 'E2'], title: '先平分还是先打开？ 3(x + 2) = 21', grade: 7, rung: 3, points: ['7.6'],
    topics: ['去括号', '解一元一次方程'], alias: ['括号', '方程', '两种解法'],
    hook: '三个一样的袋子，每袋 1 个盒子 2 个砝码，和 21 个砝码一样重。这一回试试不打开袋子：先“两边都平分成 3 份”，看剩下什么。',
    build: one('balancebench', 'b', { lx: 0, lc: 0, rx: 0, rc: 21, x0: 5, bags: 3, bx: 1, bc: 2 }),
    predict: { q: '两边都平分成 3 份，只留一份，右盘还有几个砝码？', options: [{ v: '7', label: '7 个' }, { v: '18', label: '18 个' }, { v: '3', label: '3 个' }], answer: '7' },
    milestones: [
      ms('one', '只剩一个袋子：x + 2 = 7', 3, 'b', 'bagn', 1, ['三袋一样，右边 21 个也平分成 3 份。', '点“两边都平分成 3 份”。', '剩一袋对 7 个砝码。']),
      ms('solve', '一个盒子 = 5', 6, 'b', 'solved', 5, ['袋子里是 x + 2，对 7 个砝码。', '打开袋子，再两边各拿走 2 个砝码。', 'x = 7 − 2 = 5。']),
    ],
    goal: ['one', 'solve'],
    why: '3(x + 2) = 21：三袋一样重，两边同时除以 3，得 x + 2 = 7，括号不用拆；再两边减 2，x = 5。先打开也行：3x + 6 = 21，3x = 15，x = 5。两条路答案一样，先平分时数更小。',
  }));
  add({
    id: 'bn-bracket-eq', domain: '关系', shelf: ['eqstepbench'], essence: ['E4', 'E8'], title: '式子台去括号： 2(x + 3) = 14', grade: 7, rung: 3, points: ['7.6', '7.5'],
    topics: ['去括号', '分配律', '解一元一次方程'], alias: ['去括号', '分配律', '漏乘'],
    hook: '点式子里的括号 2(x + 3)，下面出来三个按钮。“只乘 x”是很多人会犯的错：可以先点它看看会怎样（点了以后用上面的“撤销”退回来），再用对的办法解出 x。',
    build: one('eqstepbench', 'e', { a: 1, b: 3, c: 0, d: 14, x0: 4, k: 2 }),
    predict: { q: '2(x + 3) 去掉括号是——', options: [{ v: 'a', label: '2x + 3' }, { v: 'b', label: '2x + 6' }, { v: 'c', label: 'x + 6' }], answer: 'b' },
    milestones: [
      ms('nobrk', '括号去掉了，两边还相等', 3, 'e', 'brk', 0, ['点括号那一项。', '“去括号：2 乘进去”或者“两边 ÷ 2”。', '2 要乘 x，也要乘 3。']),
      ms('solve', 'x = 4', 6, 'e', 'solved', 4, ['让 x 单独留在一边。', '2x + 6 = 14：两边都减 6，再两边 ÷ 2。', 'x = 4。']),
    ],
    traps: [{ id: 'miss', wrong: '只乘了 x，3 没乘：2(x + 3) 是两个 (x + 3)，里面的 3 也有两个，是 6。这一行写成了 ≠。', when: { role: 'e', port: 'okn', op: '=', value: '0' } }],
    goal: ['nobrk', 'solve'],
    why: '2(x + 3) 是两个 x + 3 加起来：x + 3 + x + 3 = 2x + 6。括号外的 2 要乘括号里的每一项。只乘 x 写成 2x + 3，就少了一个 3，左右不再相等。',
  });
  add(Object.assign({}, bal, {
    id: 'bn-half', essence: ['E4', 'E2'], title: '半个盒子： x/2 + 1 = 4', grade: 7, rung: 3, points: ['7.6'],
    topics: ['解一元一次方程', '去分母'], alias: ['分数系数', '去分母', '方程'],
    hook: '左盘是半个盒子（一个盒子切成 2 块里的 1 块）和 1 个砝码，右盘 4 个砝码。半个盒子不好平分。想办法让一个整盒子单独留在一边。',
    build: one('balancebench', 'b', { lx: 0, lc: 1, rx: 0, rc: 4, x0: 6, cut: 2, lp: 1 }),
    predict: { q: '一整个盒子有多重？', options: [{ v: '3', label: '3' }, { v: '6', label: '6' }, { v: '8', label: '8' }], answer: '6' },
    milestones: [
      ms('whole', '没有切开的盒子了', 3, 'b', 'pcs', 0, ['两块半个的才拼得成一个整的。', '两边都变成 2 倍。', '点“两边都 × 2”。']),
      ms('solve', '一个盒子 = 6', 6, 'b', 'solved', 6, ['先拿走砝码，或者先 × 2，都行。', 'x/2 + 1 = 4 → x/2 = 3 → x = 6。', '或者 x + 2 = 8 → x = 6。']),
    ],
    traps: [{ id: 'tilt', wrong: '只动了一边，天平歪了。两边要做同样的事。', when: { role: 'b', port: 'okn', op: '=', value: '0' } }],
    goal: ['whole', 'solve'],
    why: '半个盒子是 x/2。两边同时乘 2：两个半块拼成一个整盒子，x/2 + 1 = 4 变成 x + 2 = 8（左边的 1 也要乘 2），再两边减 2，x = 6。这就是“去分母”：两边同乘分母。也可以先两边减 1：x/2 = 3，再乘 2：x = 6。',
  }));
  add(Object.assign({}, bal, {
    id: 'bn-two-thirds', essence: ['E4', 'E2'], title: '切成三块，拿了两块： 2x/3 = 4', grade: 7, rung: 4, points: ['7.6'],
    topics: ['解一元一次方程', '去分母'], alias: ['分数系数', '去分母'],
    hook: '一个盒子切成 3 块，左盘放了其中 2 块，和 4 个砝码一样重。先让切开的拼回整盒子，再想办法。',
    build: one('balancebench', 'b', { lx: 0, lc: 0, rx: 0, rc: 4, x0: 6, cut: 3, lp: 2 }),
    predict: null,
    milestones: [
      ms('whole', '拼成整盒子了： 2x = 12', 3, 'b', 'pcs', 0, ['3 块才拼得成一个整盒子。', '两边都变成 3 倍。', '点“两边都 × 3”：6 块拼成 2 个盒子。']),
      ms('solve', '一个盒子 = 6', 6, 'b', 'solved', 6, ['2 个盒子对 12 个砝码。', '两边都平分成 2 份。', 'x = 6。']),
    ],
    goal: ['whole', 'solve'],
    why: '2x/3 = 4：两边同乘 3，三块一个，6 块拼成 2 个整盒子：2x = 12；再两边除以 2，x = 6。也可以先两边平分成 2 份：x/3 = 2，再乘 3：x = 6。',
  }));

  // ===================== 为什么移项要变号：天平和移项写法的式子连在一起 =====================
  const pair = { domain: '关系', shelf: ['balancebench', 'eqstepbench'] };
  add(Object.assign({}, pair, {
    id: 'bn-move-sign', essence: ['E4', 'E8'], title: '为什么移项要变号？ x + 5 = 12', grade: 7, rung: 3, points: ['7.6'],
    topics: ['移项', '等式的性质'], alias: ['移项', '变号', '天平', '两边同时减'],
    hook: '左边天平，右边式子，说的是同一件事。这一回天平两个盘没有连着。先试试把左盘的一个砝码拖到右盘（“挪过去”，不变号），看式子写成什么、天平怎样；用上面的“撤销”退回来，再在式子上点 5，点“移到右边（变号）”。',
    build: pairMv(1, 5, 0, 12, 7),
    predict: { q: 'x + 5 = 12，把 +5 移到等号右边，右边写成——', options: [{ v: 'p', label: '12 + 5' }, { v: 'm', label: '12 − 5' }, { v: 's', label: '5 − 12' }], answer: 'm' },
    milestones: [
      ms('solve', '两台都解出来了： x = 12 − 5 = 7', 8, 'e', 'solved', 7, ['让 x 单独留在一边。', '天平上两边各拿走 5 个砝码，就是式子上两边都减 5。', '式子上点 5，再点“移到右边（变号）”。']),
    ],
    traps: [{ id: 'nosign', wrong: '砝码挪到另一个盘里还是 +5：左边少了 5，右边多了 5，两边差了 10，天平歪了。移项其实是“两边都减 5”，所以到了右边写成 −5。', when: { role: 'e', port: 'okn', op: '=', value: '0' } }],
    goal: ['solve'],
    why: '“移项”是“两边同时减去同一个数”的简写：x + 5 = 12，两边都减 5，左边的 +5 没了，右边多了 −5：x = 12 − 5。看起来像把 5 搬过去变了号。真的把砝码从左盘搬到右盘（不变号），左边少 5、右边多 5，两边差 10，天平就歪了。',
  }));
  add(Object.assign({}, pair, {
    id: 'bn-move-x', essence: ['E4', 'E8'], title: '盒子也能移项： 3x + 2 = x + 8', grade: 7, rung: 3, points: ['7.6'],
    topics: ['移项', '合并同类项', '解一元一次方程'], alias: ['移项', '变号', '合并同类项'],
    hook: '右边那个 x 也想移到左边。在式子上点右边的 x，点“移到左边（变号）”；看天平上发生了什么。',
    build: pairMv(3, 2, 1, 8, 3),
    predict: { q: '把右边的 x 移到左边，左边写成——', options: [{ v: 'p', label: '3x + x + 2' }, { v: 'm', label: '3x − x + 2' }], answer: 'm' },
    milestones: [
      ms('apart', '盒子只在一边、砝码只在另一边： 2x = 6', 4, 'e', 'stage', 1, ['先把 x 都移到左边，数都移到右边。', '点右边的 x，“移到左边（变号）”；再点左边的 2，“移到右边（变号）”。', '3x − x = 8 − 2：2x = 6。']),
      ms('solve', 'x = 3', 5, 'e', 'solved', 3, ['2x = 6。', '两边 ÷ 2。', 'x = 3。']),
    ],
    traps: [{ id: 'nosign', wrong: '挪过去没变号：两边不再一样重。移过去要变号（就是两边同时减）。', when: { role: 'e', port: 'okn', op: '=', value: '0' } }],
    goal: ['apart', 'solve'],
    why: '把右边的 x 移到左边写成 −x，就是天平上两边各拿走一个盒子：3x + 2 − x = 8，合并成 2x + 2 = 8。再把 2 移到右边写成 −2：2x = 6，x = 3。每一次“移项变号”，天平上都是“两边拿走一样的东西”。',
  }));

  // ===================== 二、不等：乘负数反向、不等式组（数轴操作台） =====================
  const nl = { domain: '关系', shelf: ['numlinebench'] };
  add(Object.assign({}, nl, {
    id: 'bn-neg-flip', essence: ['E4', 'E1'], title: '3 < 5，两边都乘 −1 呢？', grade: 7, rung: 3, points: ['7.15'],
    topics: ['不等式的性质'], alias: ['不等式', '乘负数', '不等号反向'],
    hook: '数轴上甲是 3，乙是 5：3 < 5。先点“两边 + 3”“两边 × 2”看看谁大谁小变没变；再点“两边 × (−1)”，看两个点跑到哪里去了。',
    build: one('numlinebench', 'n', { mode: 5, from: -12, to: 12, ia: 3, ib: 5 }),
    predict: { q: '3 < 5，两边都乘 −1，得到 −3 和 −5。哪个大？', options: [{ v: 'a', label: '−3 大' }, { v: 'b', label: '−5 大' }, { v: 'c', label: '一样大' }], answer: 'a' },
    milestones: [
      { id: 'same', say: '加、乘正数：方向不变', score: 3, when: (w) => w.some('numlinebench', (e) => lv(e, w, 'jumps') >= 1 && lv(e, w, 'negs') === 0 && lv(e, w, 'flip') === 0), hints: ['先做一步不是乘负数的。', '点“两边 + 3”或“两边 × 2”。', '看下面那一行：方向不变。'] },
      ms('flip', '乘了负数：−3 > −5，方向反过来了', 5, 'n', 'flip', 1, ['点“两边 × (−1)”。', '两个点都绕 0 翻到另一边。', '原来在右边的 5 翻到了 −5，到了左边。']),
    ],
    goal: ['same', 'flip'],
    why: '两边加同一个数、乘同一个正数，两个点一起往同一边挪（或者一起放大），谁在右边还在右边，“<”不变。乘 −1 是绕 0 翻到另一边：原来在右边（大）的 5 翻到了 −5，跑到了左边，变小了，所以 3 < 5 变成 −3 > −5。不等式两边同乘（或除以）一个负数，不等号要反过来。',
  }));
  add(Object.assign({}, nl, {
    id: 'bn-neg-twice', essence: ['E4', 'E1'], title: '乘两次负数，方向又回来了吗？ −1 < 2', grade: 7, rung: 4, points: ['7.15'],
    topics: ['不等式的性质'], alias: ['不等式', '乘负数', '负负得正'],
    hook: '甲 −1，乙 2：−1 < 2。点“两边 × (−2)”，再点一次“两边 × (−1)”。每一步方向怎么变？',
    build: one('numlinebench', 'n', { mode: 5, from: -12, to: 12, ia: -1, ib: 2 }),
    predict: { q: '乘了两次负数以后，甲和乙谁大？', options: [{ v: 'a', label: '甲大' }, { v: 'b', label: '乙大，和开始一样' }], answer: 'b' },
    milestones: [
      ms('flip', '乘一次负数：方向反过来', 4, 'n', 'flip', 1, ['点“两边 × (−2)”。', '−1 × (−2) = 2，2 × (−2) = −4。', '2 > −4。']),
      { id: 'back', say: '再乘一次负数：方向又回来了', score: 4, when: (w) => w.some('numlinebench', (e) => lv(e, w, 'negs') === 2 && lv(e, w, 'flip') === 0), hints: ['再乘一次负数。', '点“两边 × (−1)”。', '翻两次，回到原来的方向。'] },
    ],
    goal: ['flip', 'back'],
    why: '乘一次负数，两个点绕 0 翻一次，左右换位置，不等号反向；再乘一次负数，又翻回来，方向和开始一样。这和“负负得正”是同一件事：乘两个负数等于乘一个正数（−2 × −1 = 2）。',
  }));
  add(Object.assign({}, nl, {
    id: 'bn-ineq-sys', essence: ['E4', 'E1'], title: '不等式组：x > −2 并且 x ≤ 3', grade: 7, rung: 3, points: ['7.15'],
    topics: ['一元一次不等式组', '解集'], alias: ['不等式组', '解集', '取交', '数轴'],
    hook: '上面两条线是两个不等式。拖蓝线的端点、点它的按钮，画出 x > −2；拖橙线的端点，画出 x ≤ 3。两个都要成立：数轴上绿色的（重叠的地方）就是解集。',
    build: one('numlinebench', 'n', { mode: 6, from: -6, to: 6, e1: 1, d1: 1, c1: 1, e2: 5, d2: 0, c2: 0 }),
    predict: { q: 'x > −2 并且 x ≤ 3，有几个整数？', options: [{ v: '5', label: '5 个' }, { v: '6', label: '6 个' }, { v: '4', label: '4 个' }], answer: '5' },
    milestones: [
      ms('lo', '左边从 −2 开始（不含 −2）', 2, 'n', 'lo', -2, ['蓝线是 x > −2：端点拖到 −2。', '−2 不算：点“不含端点”。', '空心圈在 −2。']),
      ms('hi', '右边到 3（含 3）', 2, 'n', 'hi', 3, ['橙线是 x ≤ 3：端点拖到 3。', '3 算：点成“含端点”。', '实心点在 3。']),
      { id: 'ints', say: '解集 −2 < x ≤ 3，有 5 个整数', score: 5, when: (w) => w.some('numlinebench', (e) => { const S = U.NumLineBench.sysModel(e.props); return lv(e, w, 'ints') === 5 && !!S.lo && !!S.hi && S.lo.e === -2 && !S.lo.c && S.hi.e === 3 && !!S.hi.c; }), hints: ['看绿色的那一段。', '左端不含（空心）、右端含（实心）。', '−1、0、1、2、3。'] },
    ],
    goal: ['lo', 'hi', 'ints'],
    why: '“并且”要两个都成立：x > −2 的点在 −2 的右边，x ≤ 3 的点在 3 和 3 的左边，两段重叠的地方 −2 < x ≤ 3 才同时满足两个。这就是不等式组的解集：两个解集的公共部分（取交）。里面的整数是 −1、0、1、2、3，5 个。',
  }));
  add(Object.assign({}, nl, {
    id: 'bn-ineq-none', essence: ['E4', 'E1'], title: '不等式组：x < −1 并且 x > 2，有解吗？', grade: 7, rung: 4, points: ['7.15'],
    topics: ['一元一次不等式组', '解集'], alias: ['不等式组', '无解', '取交'],
    hook: '一个不等式画成蓝线，一个画成橙线：x < −1 和 x > 2（哪一条画哪个都行，用按钮换方向）。两条线有没有重叠的地方？',
    build: one('numlinebench', 'n', { mode: 6, from: -6, to: 6, e1: 0, d1: 1, c1: 0, e2: 0, d2: 0, c2: 0 }),
    predict: { q: 'x < −1 并且 x > 2，有几个数满足？', options: [{ v: 'n', label: '一个也没有' }, { v: 'm', label: '−1 和 2 之间的都行' }, { v: 'a', label: '所有的数' }], answer: 'n' },
    milestones: [
      { id: 'none', say: '画好了：两条线没有重叠，无解', score: 8, when: (w) => w.some('numlinebench', (e) => { const p = e.props, R = [[+p.e1, +p.d1 ? 1 : 0, +p.c1 ? 1 : 0], [+p.e2, +p.d2 ? 1 : 0, +p.c2 ? 1 : 0]].map((r) => r.join()).sort().join(';'); return R === ['-1,0,0', '2,1,0'].sort().join(';') && lv(e, w, 'empty') === 1; }),
        hints: ['一条往左、端点 −1，不含；一条往右、端点 2，不含。', '拖端点，点“往右 / 往左”换方向。', '画好以后，数轴上没有绿色。'] },
    ],
    goal: ['none'],
    why: 'x < −1 的数都在 −1 的左边，x > 2 的数都在 2 的右边，一个数不可能同时在两边。两段没有公共部分，不等式组无解。',
  }));

  // ===================== 三、杠杆：力 × 距离 =====================
  const lever = { domain: '关系', shelf: ['leverbench'] };
  add(Object.assign({}, lever, {
    id: 'bn-seesaw', essence: ['E4', 'E2'], title: '跷跷板：爸爸重，要坐近一些', grade: 5, rung: 3, points: ['6.12'],
    topics: ['反比例', '杠杆'], alias: ['跷跷板', '杠杆', '力 × 距离'],
    hook: '左边是爸爸（6 个砝码那么重），坐在离支点 2 格；右边是小明（3 个砝码那么重）。木板先被手扶着：每挪一次，先猜松手以后哪边沉，再看。小明坐到哪一格，跷跷板才平？',
    build: one('leverbench', 'l', { len: 6, f: 0, pa: -2, na: 6, pb: 1, nb: 3, pc: 3, nc: 0, pd: 5, nd: 0, hold: true }),
    predict: { q: '小明要坐在离支点几格？', options: [{ v: '2', label: '2 格（和爸爸一样远）' }, { v: '4', label: '4 格' }, { v: '6', label: '6 格' }], answer: '4' },
    milestones: [
      ms('guess', '先猜再松手，猜过一次', 2, 'l', 'gtries', 1, ['点“左边沉下去”“平”“右边沉下去”里的一个。', '猜了，手才松开。', '猜错也没关系，看木板往哪边歪。'], '>='),
      ms('bal', '平了：6 × 2 = 3 × 4', 6, 'l', 'okn', 1, ['小明轻，要坐远一些。', '拖右边那摞最上面的砝码，挪到离支点 4 格的地方（一个一个挪）。', '6 × 2 = 12，3 × 4 = 12。挪好以后再猜一次“平”。']),
    ],
    goal: ['guess', 'bal'],
    why: '跷跷板平不平，不只看谁重，要看“重量 × 离支点的距离”。爸爸 6 × 2 = 12，小明 3 × 4 = 12，两边一样大，就平了。小明只有爸爸一半重，就要坐两倍远：重的坐近些，轻的坐远些。',
  }));
  add(Object.assign({}, lever, {
    id: 'bn-fulcrum', essence: ['E4', 'E2'], title: '挪支点：一头 4 个，一头 1 个', grade: 6, rung: 3, points: ['6.12'],
    topics: ['杠杆', '比例'], alias: ['支点', '杠杆', '平衡点'],
    hook: '木板左头挂 4 个砝码，右头挂 1 个。砝码不动，只拖下面的支点（三角）。支点挪到哪里，木板才平？',
    build: one('leverbench', 'l', { len: 5, f: 0, pa: -5, na: 4, pb: 5, nb: 1, pc: 0, nc: 0, pd: 1, nd: 0 }),
    predict: { q: '支点要往哪边挪？', options: [{ v: 'l', label: '往 4 个那边' }, { v: 'r', label: '往 1 个那边' }, { v: 'm', label: '就在中间' }], answer: 'l' },
    milestones: [
      { id: 'bal', say: '平了：4 × 2 = 1 × 8', score: 8, when: (w) => w.some('leverbench', (e) => lv(e, w, 'okn') === 1 && lv(e, w, 'fp') === -3 && lv(e, w, 'lm') === 8), hints: ['往重的那边挪。', '离 4 个那头 2 格，离 1 个那头 8 格。', '支点拖到 −3 那一格（从中间往左 3 格）。'] },
    ],
    goal: ['bal'],
    why: '支点离 4 个砝码 2 格、离 1 个砝码 8 格：4 × 2 = 8，1 × 8 = 8，平了。两头的距离是 2 : 8 = 1 : 4，正好和重量 4 : 1 反过来。支点（平衡点）总是靠近重的那一头。',
  }));
  add(Object.assign({}, lever, {
    id: 'bn-inverse', essence: ['E4', 'E9'], title: '画成图：测力计越远，用的力越小', grade: 9, rung: 6, points: ['9.11', '6.12'],
    topics: ['反比例', '反比例函数', '杠杆'], alias: ['反比例', '力 × 距离', '测力计', '记下来', '画成图'],
    hook: '左边离支点 3 格挂着 4 个砝码。右边的测力计往下拉，读数是“拉住木板、让它平”要用多大的力。点下面“测力计”旁边的 + 或拖测力计，换一格就点“记下来”。记了 3 个以后，先在图上猜，再看。',
    build: () => { const s = W.blank(); const id = W.add(s, 'leverbench', 40, 40, Object.assign({ len: 12, f: 0, pa: -3, na: 4, pb: 2, nb: 0, pc: 4, nc: 0, pd: 6, nd: 0, sk: true, sp: 1 },
      U.Recorder.props({ knob: 'sp', out: 'force', range: [1, 12], names: ['测力计离支点几格', '要拉多大的力'], line: true, guess: 1,   // 力有小数（12 ÷ 5 = 2.4）：按 1 一格猜，落在最近的一格算对
        asks: ['力 × 距离，每一个点算出来都是几？|*12：和左边 4 × 3 一样|越来越大|越来越小', '距离变成 2 倍，力变成多少？|*一半|也是 2 倍|不变'] }))); s.entities[id].role = 'l'; return s; },
    milestones: [
      ms('three', '图上记了 3 个距离', 2, 'l', 'pts', 3, ['点“记下来”。', '点测力计的 + ，再点“记下来”。', '一共记 3 次。'], '>='),
      ms('guess', '先猜再看，猜对 2 次', 3, 'l', 'gok', 2, ['看前面的点：距离变成 2 倍，力怎么变？', '力 × 距离 = 12。', '距离 4：力是 12 ÷ 4 = 3。'], '>='),
      ms('all', '全部试一遍：一条往下弯的曲线', 1, 'l', 'all', 1, ['图上有 5 个点以后，图右上角的按钮就能点了。', '点“全部试一遍”。', '越往右越低，越来越平，但不会碰到 0。']),
      ms('q1', '力 × 距离 总是 12', 2, 'l', 'q1', 1, ['算一算：12 × 1、6 × 2、4 × 3。', '都是 12。', '和左边 4 × 3 一样大。']),
      ms('q2', '距离 2 倍，力是一半', 2, 'l', 'q2', 1, ['比较距离 2 和 4、3 和 6。', '力从 6 变 3，从 4 变 2。', '一半。']),
    ],
    goal: ['three', 'guess', 'all', 'q1', 'q2'],
    why: '要平，右边的“力 × 距离”就要等于左边的 4 × 3 = 12。所以力 = 12 ÷ 距离：距离 1 要 12，距离 2 要 6，距离 3 要 4……距离变成 2 倍，力就变成一半。两个量的乘积不变，就是成反比例，画出来是一条往下弯、越来越平的曲线（不是直线）。',
  }));
  add(Object.assign({}, lever, {
    id: 'bn-centroid', essence: ['E4', 'E5'], title: '三角形的重心：用一个指尖顶住在哪里？', grade: 8, rung: 4, points: ['8.1'],
    topics: ['三角形的重心', '平均数'], alias: ['重心', '平衡点', '平均数', '三角形'],
    hook: '一块三角形木板，三个顶点在 −4、2、5 这三格的正上方。三角形板的重心横着看，和“三个顶点各挂一个一样重的砝码”平衡的地方一样。木板上已经挂好了这三个砝码：拖支点，找到平衡的地方。',
    build: one('leverbench', 'l', { len: 6, f: 0, pa: -4, na: 1, pb: 2, nb: 1, pc: 5, nc: 1, pd: 0, nd: 0 }),
    predict: { q: '支点放在哪一格能平？', options: [{ v: '0', label: '0（正中间）' }, { v: '1', label: '1' }, { v: '2', label: '2' }], answer: '1' },
    milestones: [
      { id: 'bal', say: '平了：支点在 1，正是 (−4 + 2 + 5) ÷ 3', score: 8, when: (w) => w.some('leverbench', (e) => lv(e, w, 'okn') === 1 && lv(e, w, 'fp') === 1 && lv(e, w, 'total') === 3), hints: ['现在右边重：支点往右挪。', '每挪一格，看两边的力 × 距离。', '支点在 1：左边 1 × 5 = 5，右边 1 × 1 + 1 × 4 = 5。'] },
    ],
    goal: ['bal'],
    why: '三个一样重的砝码，平衡点就是三个位置的平均数：(−4 + 2 + 5) ÷ 3 = 1。在 1 这一点，左边的“距离和”5 等于右边的 1 + 4 = 5。三角形木板的重心也是这样：它到三个顶点的“平均位置”，就是三条中线的交点，用一个指尖顶在那里，三角形不会倒。',
  }));
  add(Object.assign({}, lever, {
    id: 'bn-expect', essence: ['E11', 'E4'], title: '掷骰子游戏：赢多少才公平？', grade: 9, rung: 4, points: ['9.10'],
    topics: ['概率', '公平', '平均数'], alias: ['期望', '公平', '骰子', '平均'],
    hook: '掷一个骰子：掷到 1 到 5（5 种），小明输 1 元；掷到 6（1 种），小明赢。每一种可能挂一个砝码，钱数当距离：左边 1 格挂了 5 个（输 1 元），右边那 1 个挂在“赢几元”那一格。挪右边那个砝码，木板平了，游戏就公平。',
    build: one('leverbench', 'l', { len: 6, f: 0, pa: -1, na: 5, pb: 2, nb: 1, pc: 3, nc: 0, pd: 4, nd: 0 }),
    predict: { q: '掷到 6 要赢几元，这个游戏才公平？', options: [{ v: '1', label: '1 元' }, { v: '5', label: '5 元' }, { v: '6', label: '6 元' }], answer: '5' },
    milestones: [
      { id: 'bal', say: '平了：5 × 1 = 1 × 5，赢 5 元才公平', score: 8, when: (w) => w.some('leverbench', (e) => lv(e, w, 'okn') === 1 && lv(e, w, 'lm') === 5 && lv(e, w, 'total') === 6), hints: ['左边 5 × 1 = 5。', '右边只有 1 个砝码：要挂在离支点几格？', '挪到 5 那一格。'] },
    ],
    goal: ['bal'],
    why: '掷 6 次里，平均有 5 次输 1 元、1 次赢。要公平，赢的钱要补上输的钱：1 × 赢的钱 = 5 × 1，赢 5 元。木板上每种可能一个砝码，钱数是距离，平了就是“平均下来不输不赢”（期望是 0）。赌注和奖金的平衡，就是力 × 距离的平衡。',
  }));

  // ===================== 五、公平：可能性操作台 =====================
  const ch = { domain: '统计与概率', shelf: ['chancebench'] };
  add(Object.assign({}, ch, {
    id: 'bn-fair-ball', essence: ['E11', 'E4'], title: '摸球游戏公平吗？3 个红球、5 个白球', grade: 5, rung: 3, points: ['5.4'],
    topics: ['可能性', '游戏公平'], alias: ['公平', '可能性', '摸球'],
    hook: '摸到红球小明赢，摸到白球小红赢。袋子里 3 个红球、5 个白球。先猜公不公平；然后只往袋子里加红球（点“红”旁边的 +），让游戏公平，再“做 100 次”看看两种颜色是不是差不多一样多。',
    build: one('chancebench', 'c', { mode: 2, red: 3, white: 5, seed: 21 }),
    predict: { q: '3 个红球、5 个白球，这个游戏公平吗？', options: [{ v: 'y', label: '公平' }, { v: 'w', label: '不公平，小红赢的可能大' }, { v: 'r', label: '不公平，小明赢的可能大' }], answer: 'w' },
    milestones: [
      { id: 'fair', say: '红球白球一样多：5 个红、5 个白', score: 5, when: (w) => w.some('chancebench', (e) => +e.props.mode === 2 && +e.props.red === 5 && +e.props.white === 5), hints: ['白球多，摸到白球的可能大。', '红球要和白球一样多。', '再加 2 个红球。'] },
      { id: 'try', say: '公平的袋子做了 100 次以上', score: 3, when: (w) => w.some('chancebench', (e) => +e.props.red === 5 && +e.props.white === 5 && lv(e, w, 'n') >= 100), hints: ['点“做 100 次”。', '看两根柱子差不多高。', '做的次数越多，越接近一半一半。'] },
    ],
    goal: ['fair', 'try'],
    why: '摸到每个球的可能一样。3 红 5 白时，8 个球里 3 个让小明赢、5 个让小红赢，小红赢的可能大，不公平。红白一样多（都是 5 个），两人赢的可能都是一半，游戏才公平。公平就是两边的可能性“平衡”。',
  }));
  add(Object.assign({}, ch, {
    id: 'bn-fair-spin', essence: ['E11', 'E4'], title: '转盘游戏：红色占多大才公平？', grade: 5, rung: 3, points: ['5.4'],
    topics: ['可能性', '游戏公平'], alias: ['公平', '转盘', '可能性'],
    hook: '转到红色甲赢，转到蓝色乙赢。现在红色只占 90°。拖转盘上红色的分界线，让游戏公平；再“做 100 次”看看。',
    build: one('chancebench', 'c', { mode: 3, deg: 90, seed: 23 }),
    predict: { q: '红色要占多少度，游戏才公平？', options: [{ v: '90', label: '90°' }, { v: '180', label: '180°（一半）' }, { v: '360', label: '360°' }], answer: '180' },
    milestones: [
      { id: 'fair', say: '红色占 180°：一半对一半', score: 5, when: (w) => w.some('chancebench', (e) => +e.props.mode === 3 && +e.props.deg === 180), hints: ['红蓝要一样大。', '整个圆是 360°。', '红色拖到 180°。'] },
      { id: 'try', say: '公平的转盘转了 100 次以上', score: 3, when: (w) => w.some('chancebench', (e) => +e.props.deg === 180 && lv(e, w, 'n') >= 100), hints: ['点“做 100 次”。', '红、蓝差不多一样多。', '次数越多，越接近一半。'] },
    ],
    goal: ['fair', 'try'],
    why: '指针停在哪里的可能，看那一块占圆的多少。红色 90° 只占 1/4，甲赢的可能小。红蓝各 180°，各占一半，两人赢的可能一样，游戏公平。',
  }));

  U.problems.push(...P);
})(typeof globalThis !== 'undefined' ? globalThis : window);
