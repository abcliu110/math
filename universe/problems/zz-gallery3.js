/* 解法图鉴第三页、第一页的追问，和 6.14“综合与实践 / 整理和复习”的跨台小项目（2026-11-28，docs/knob-graph-and-gallery.md 第二节）。
 * 这个文件排在 zzzzz-gallery.js 前面加载：图鉴的页写进 U.galleryMore，zzzzz-gallery.js 接在前两页后面。
 * 第一页的追问（gal-cr-100）：100 个头、316 条腿，在换一换台上用几种做法凑，台面记下每次用了几步（换一换的“比一比”），
 *   凑到两次以后，在卡片上选一种做法、选一个理由，记进研究本。没有标准答案。
 * 第三页：和差问题，甲乙一共 30，甲比乙多 6（甲 18、乙 12）。五格：线段图去掉多的（已有的 tp-sum-diff）、线段图补上少的、
 *   方程（天平）、两架天平（代入）、分步算式；两座桥（线段图 ↔ 方程、线段图 ↔ 两架天平）。选和差是因为已有的操作台凑得出五种做法：
 *   植树只有一两台，盈亏只有盈亏台和方程，行程相遇的几种做法都在行程台上。
 * 第三页的追问（gal-hc-3，2026-11-29）：三个人，一共 30，甲比乙多 6、乙比丙多 3。在天平上解 3x + 12 = 30（设丙是 x），
 *   解出来以后在卡片最下面“比一比”：选一种最容易接着用的做法、选一个理由，记进研究本（天平的 cmp，packs/balancebench.js）。没有标准答案。
 * 6.14 三个春游小项目：每道题台面上有两台操作台，一台做一件事（分车和排时间、算钱、分组和定日子）。 */
(function (G) {
  'use strict';
  const U = G.U, W = U.World;
  const one = (type, props, role) => () => { const s = W.blank(); const id = W.add(s, type, 60, 50, props); s.entities[id].role = role; return s; };
  const on = (role, port, value, op) => ({ role, port, op: op || '=', value: String(value) });

  // ======== 第一页的追问：100 个头、316 条腿，哪种做法最省事？ ========
  U.problems.push({
    id: 'gal-cr-100', way: null, followup: true, family: 'chick-rabbit', chain: false,
    domain: '关系', level: 'core', traps: [], grade: 5, rung: 6, points: ['4.16'], essence: ['E7', 'E4'], topics: ['鸡兔同笼', '假设法'], alias: ['鸡兔同笼', '解法图鉴', '哪种做法最省事'],
    title: '鸡兔同笼 · 追问：100 个头、316 条腿，哪种做法最省事？', shelf: ['swapbench'],
    hook: '换成 100 个头、316 条腿。用几种做法凑一凑：一只一只换、十只十只换、先算出差几只一下换到、写成两架天平……每次凑到，台面记下用了几步。凑到一次就点“从头再来”换一种做法。凑到两次以后，在卡片最下面选你最喜欢的做法和理由。',
    build: one('swapbench', { n: 100, k: 0, target: 316, la: 2, lb: 4, adj: 'R', cmp: true }, 's'),
    predict: { q: '要是一只一只换（每点一下换一只），要点几下才凑到 316？', options: [{ v: '58', label: '58 下' }, { v: '100', label: '100 下' }, { v: '116', label: '116 下' }], answer: '58' },
    milestones: [
      { id: 'one', say: '凑到了：兔 58 只、鸡 42 只', score: 3, when: on('s', 'runs', 1, '>='), hints: ['全是鸡有 200 条腿，还差 116 条。', '每换一只多 2 条：要换 116 ÷ 2 = 58 只。', '点“+10”五下、“+1”八下；或者直接拖把手到 58。'] },
      { id: 'two', say: '换一种做法又凑到一次：比一比两次的步数', score: 3, when: on('s', 'runs', 2, '>='), hints: ['点“从头再来”。', '这回换一种做法：比如先算好 58，再一下拖到。', '或者点“写成两架天平”，在天平上解出来再回来。'] },
      { id: 'pick', say: '选了一种做法、说了理由：记进研究本', score: 2, when: on('s', 'chose', 1), hints: ['卡片最下面“比一比”那一块。', '“我选”点一种做法，“因为”点一个理由。', '选哪种都行：看看你记下的步数。'] },
    ],
    goal: ['one', 'two', 'pick'],
    why: '全是鸡 200 条腿，差 116 条，每只兔多 2 条，所以兔 58 只。一只一只换要 58 步，十只十只换要 13 步，先算好再一下换到只要 1 步。数越大，越值得先算：假设法的那一步除法（116 ÷ 2），就是把 58 步缩成 1 步。',
  });

  // ======== 第三页：和差问题，一共 30，甲比乙多 6 ========
  const hbase = { domain: '关系', level: 'core', traps: [], predict: null, grade: 4, rung: 6, points: ['3.4'], essence: ['E4', 'E7'], topics: ['和差问题'], family: 'sum-diff', chain: false };
  const hadd = (o) => U.problems.push(Object.assign({}, hbase, o, { alias: ['和差', '解法图鉴'].concat(o.alias || []) }));
  hadd({
    id: 'gal-hc-fill', way: 'fill', title: '和差 · 线段图：先补上少的（一共 30，甲比乙多 6）', shelf: ['tapebench'], alias: ['线段图'],
    hook: '甲和乙一共 30，甲比乙多 6。这回乙那条最后剪掉了 6（虚线框）：先把少的 6 补上，两条就一样长了。拖把手，让“一共”正好是 30。一段是谁？',
    build: one('tapebench', { ka: 1, kb: 1, ea: 0, eb: -6, u: 5, tk: 0, tv: 30, lock: true }, 't'),
    predict: { q: '把乙少的 6 补上，两段一共是多少？', options: [{ v: '36', label: '36' }, { v: '30', label: '30' }, { v: '24', label: '24' }], answer: '36' },
    milestones: [
      { id: 'hit', say: '一共正好 30', score: 4, when: on('t', 'hit', 1), hints: ['补上少的 6：两段一共 30 + 6 = 36。', '一段是 36 ÷ 2。', '拖把手到 18。'] },
      { id: 'a', say: '一段是甲：甲 18、乙 12', score: 4, when: { all: [on('t', 'a', 18), on('t', 'b', 12)] }, hints: ['补上以后，两段都和甲一样长。', '一段 18 就是甲。', '乙是 18 − 6 = 12。'] },
    ],
    goal: ['hit', 'a'],
    why: '把乙少的 6 补上，两条一样长，一共 30 + 6 = 36，一段 18 就是甲；乙 18 − 6 = 12。去掉多的，一段是小的那个数；补上少的，一段是大的那个数。',
  });
  hadd({
    id: 'gal-hc-eq', way: 'eq', title: '和差 · 方程：设乙是 x（一共 30，甲比乙多 6）', grade: 5, points: ['5.5'], shelf: ['balancebench'], topics: ['和差问题', '解简易方程'],
    hook: '一共 30，甲比乙多 6。设乙是 x，甲就是 x + 6，加起来 x + x + 6 = 30，也就是 2x + 6 = 30：左盘 2 个盒子和 6 个砝码，右盘 30 个砝码。盒子有多重？',
    build: one('balancebench', { lx: 2, lc: 6, rx: 0, rc: 30, x0: 12 }, 'b'),
    milestones: [{ id: 'solve', say: '盒子单独在一边：x = 12，乙 12、甲 18', score: 8, when: on('b', 'solved', 12), hints: ['先让左盘只剩盒子：两边各拿走 6 个砝码。', '剩下 2x = 24。', '两边都平分成 2 份：x = 12。'] }],
    traps: [{ id: 'tilt', wrong: '只动一边，天平就歪了。等式两边要做同样的事。', when: on('b', 'okn', 0) }],
    goal: ['solve'],
    why: '2x + 6 = 30，两边减 6 得 2x = 24，再平分得 x = 12，乙 12，甲 12 + 6 = 18。左盘的 6 就是线段图上甲多出来的那一截，“两边各拿走 6”就是“去掉多的”。',
  });
  hadd({
    id: 'gal-hc-sys', way: 'system', title: '和差 · 两架天平：x + y = 30，x = y + 6', grade: 5, points: ['5.5'], shelf: ['systembench'], topics: ['和差问题', '等量代换'], alias: ['代入'],
    hook: '圆盒是甲，方盒是乙。上面一架：x + y = 30（一共 30）；下面一架：x = y + 6（甲比乙多 6）。下面那架的圆盒单独在一边：把它拖到上面去，圆盒就换成“一个方盒和 6 个砝码”。',
    build: one('systembench', { e0: '1,1,0,0,0,30', e1: '1,0,0,0,1,6', x0: 18, y0: 12 }, 'y'),
    milestones: [
      { id: 'y', say: '乙（方盒）= 12', score: 5, when: on('y', 'y', 12), hints: ['把下面的天平拖到上面：代入。', '上面变成 2y + 6 = 30，两边各拿走 6。', '2y = 24，平分：y = 12。'] },
      { id: 'x', say: '甲（圆盒）= 18', score: 3, when: on('y', 'x', 18), hints: ['把“方盒 = 12”拖到下面那架上。', 'x = 12 + 6。', 'x = 18。'] },
    ],
    goal: ['y', 'x'],
    why: '把 x = y + 6 代进 x + y = 30，得 2y + 6 = 30：这正是线段图上“两段乙再加多出来的 6”。拿走 6、平分，乙 12；再代回去，甲 18。',
  });
  hadd({
    id: 'gal-hc-steps', way: 'steps', title: '和差 · 分步算式：(30 − 6) ÷ 2', shelf: ['num', 'op'], alias: ['分步算式'],
    hook: '一共 30，甲比乙多 6。用运算器一步一步算：先去掉多的 6，再分成一样的两份，就是乙；乙再加 6，就是甲。',
    build() { const s = W.blank(); const r = (id, role) => { s.entities[id].role = role; }; r(W.add(s, 'num', 60, 40, { n: 30 }), 'sum'); r(W.add(s, 'num', 60, 160, { n: 6 }), 'diff'); r(W.add(s, 'num', 60, 280, { n: 2 }), 'two'); return s; },
    milestones: [
      { id: 'cut', say: '去掉多的：30 − 6 = 24', score: 2, when: { type: 'op', port: 'r', op: '=', value: '24' }, hints: ['甲比乙多 6，先把这 6 拿走。', '30 − 6。', '放一台运算器，甲接 30，乙接 6，运算选 −。'] },
      { id: 'b', say: '分成两份：乙 12', score: 3, when: { type: 'op', port: 'r', op: '=', value: '12' }, hints: ['拿走以后两个一样多。', '24 ÷ 2。', '再放一台运算器，甲接上一台的结果，乙接 2，运算选 ÷。'] },
      { id: 'a', say: '乙再加 6：甲 18', score: 3, when: { type: 'op', port: 'r', op: '=', value: '18' }, hints: ['甲比乙多 6。', '12 + 6。', '再放一台运算器，运算选 +。'] },
    ],
    goal: ['a'],
    why: '(30 − 6) ÷ 2 = 12 是乙，12 + 6 = 18 是甲。三步算式，就是线段图上“去掉多的、平分、再加回去”。',
  });
  hadd({
    id: 'gal-hc-br-eq', way: null, bridge: true, title: '桥 · 线段图和方程：左盘的 6 是线段图上的什么？', grade: 5, points: ['5.5'], shelf: ['balancebench'], topics: ['和差问题', '解简易方程'],
    hook: '还是一共 30，甲比乙多 6，写成 2x + 6 = 30。先回答上面的问题。然后两边各拿走 6：剩下的 2x = 24，是线段图上的哪一步？',
    build: one('balancebench', { lx: 2, lc: 6, rx: 0, rc: 30, x0: 12 }, 'b'),
    predict: { q: '左盘的 6 个砝码，在线段图上是什么？', options: [{ v: 'a', label: '甲比乙多出来的那一截' }, { v: 'b', label: '乙' }, { v: 'c', label: '一共的 30' }], answer: 'a' },
    milestones: [
      { id: 'cut', say: '两边各拿走 6：剩 2x = 24，就是“去掉多的，剩两段一样长”', score: 3, when: { all: [on('b', 'stage', 1), on('b', 'lbal', 2)] }, hints: ['两边各拿走 6 个砝码。', '左盘只剩 2 个盒子。', '右盘剩 24：两段一样长的。'] },
      { id: 'solve', say: 'x = 12：一段就是乙', score: 5, when: on('b', 'solved', 12), hints: ['2x = 24。', '两边都平分成 2 份。', 'x = 12。'] },
    ],
    goal: ['solve'],
    why: '左盘的 6 是甲多出来的那一截；两边各拿走 6，就是线段图上去掉多的；2x = 24 是两段一样长的一共 24；x = 12 是一段，也就是乙。',
  });
  hadd({
    id: 'gal-hc-br-sys', way: null, bridge: true, title: '桥 · 线段图和两架天平：代进去以后是什么？', grade: 5, points: ['5.5'], shelf: ['systembench'], topics: ['和差问题', '等量代换'],
    hook: '还是 x + y = 30、x = y + 6。先回答上面的问题，再把下面的天平拖到上面，看上面那架变成了什么样子，接着解出来。',
    build: one('systembench', { e0: '1,1,0,0,0,30', e1: '1,0,0,0,1,6', x0: 18, y0: 12 }, 'y'),
    predict: { q: '把 x = y + 6 代进 x + y = 30，上面那架变成 2y + 6 = 30。它在线段图上是什么？', options: [{ v: 'a', label: '两段乙，再加甲多出来的 6' }, { v: 'b', label: '两段甲' }, { v: 'c', label: '一段甲、一段乙' }], answer: 'a' },
    milestones: [
      { id: 'y', say: '乙 = 12：两段乙是 24', score: 5, when: on('y', 'y', 12), hints: ['下面的拖到上面：2y + 6 = 30。', '两边拿走 6：2y = 24。', '平分：y = 12。'] },
      { id: 'x', say: '甲 = 18', score: 3, when: on('y', 'x', 18), hints: ['把“方盒 = 12”拖回下面。', 'x = 12 + 6。', 'x = 18。'] },
    ],
    goal: ['y', 'x'],
    why: '代入以后，上面那架就是线段图：乙两段，甲多出来的 6 单独一截，一共 30。拿走 6 是“去掉多的”，平分是“一段是乙”。',
  });

  // ---- 第三页的追问：三个人，哪种做法最容易接着用？点亮 3 格以后才能走（U.Gallery.ASK_AT） ----
  hadd({
    id: 'gal-hc-3', way: null, followup: true, title: '和差 · 追问：三个人，哪种做法最容易接着用？', grade: 5, points: ['5.5'], shelf: ['balancebench'],
    topics: ['和差问题', '解简易方程'], alias: ['三个人', '哪种做法最容易接着用'],
    hook: '换成三个人：甲、乙、丙一共 30，甲比乙多 6，乙比丙多 3。设丙是 x：乙是 x + 3，甲比乙再多 6，是 x + 9。三个加起来 3x + 12 = 30：左盘 3 个盒子和 12 个砝码，右盘 30 个砝码。先在天平上解出来。再想一想：线段图要画几条？两架天平够不够用？分步算式要先去掉哪几截？在卡片最下面选你觉得最容易接着用的做法，说一个理由。',
    build: one('balancebench', { lx: 3, lc: 12, rx: 0, rc: 30, x0: 6, cmp: true, cq: '三个人的时候，哪种做法最容易接着用？' }, 'b'),
    predict: { q: '设丙是 x，乙是 x + 3。甲比乙多 6，甲是几？', options: [{ v: 'a', label: 'x + 9' }, { v: 'b', label: 'x + 6' }, { v: 'c', label: 'x + 3' }], answer: 'a' },
    milestones: [
      { id: 'solve', say: '解出来：x = 6，丙 6、乙 9、甲 15', score: 5, when: on('b', 'solved', 6), hints: ['先让左盘只剩盒子：两边各拿走 12 个砝码。', '剩下 3x = 18。', '两边都平分成 3 份：x = 6。丙 6，乙 6 + 3 = 9，甲 9 + 6 = 15。'] },
      { id: 'pick', say: '选了一种做法、说了理由：记进研究本', score: 3, when: on('b', 'chose', 1), hints: ['卡片最下面“比一比”那一块。', '“我选”点一种做法，“因为”点一个理由。', '选哪种都行：想一想三个人时，线段图要画三条，两架天平只有两架。'] },
    ],
    traps: [{ id: 'tilt', wrong: '只动一边，天平就歪了。等式两边要做同样的事。', when: on('b', 'okn', 0) }],
    goal: ['solve', 'pick'],
    why: '设丙是 x，乙 x + 3，甲 x + 9，3x + 12 = 30，拿走 12、平分成 3 份，x = 6：丙 6、乙 9、甲 15。方程多一个人只是多写一项；线段图要多画一条、多比一次；两架天平只装得下两个未知数，三个人要三架；分步算式要先把多的 3 和 9 都去掉：(30 − 3 − 9) ÷ 3 = 6。哪种最容易接着用，说得出理由就好。',
  });

  U.galleryMore = (U.galleryMore || []).concat([{
    id: 'sum-diff', icon: '⚖️', title: '和差', q: '甲和乙一共 30，甲比乙多 6，各是几？', ans: '甲 18，乙 12',
    ways: [
      { id: 'cut', name: '线段图：先去掉多的', pid: 'tp-sum-diff' },
      { id: 'fill', name: '线段图：先补上少的', pid: 'gal-hc-fill' },
      { id: 'eq', name: '方程：设乙 x', pid: 'gal-hc-eq' },
      { id: 'system', name: '两架天平', pid: 'gal-hc-sys' },
      { id: 'steps', name: '分步算式', pid: 'gal-hc-steps' },
    ],
    bridges: [
      { a: 'cut', b: 'eq', pid: 'gal-hc-br-eq' },
      { a: 'cut', b: 'system', pid: 'gal-hc-br-sys' },
    ],
    deeper: [{ pid: 'tp-sum-times', name: '换成和倍：一共 48，甲是乙的 3 倍' }],
    // 追问（2026-11-29）：点亮 3 格以后才能走；在天平上解出来，选一种做法、说理由，记进研究本
    asks: [{ pid: 'gal-hc-3', name: '三个人：一共 30，甲比乙多 6、乙比丙多 3，哪种做法最容易接着用？' }],
    more: '同一组数，五种做法，答案都是甲 18、乙 12。去掉多的先得到小的，补上少的先得到大的：两种线段图正好对着。',
    after: '要是三个人：一共 30，甲比乙多 6、乙比丙多 3，哪种做法最容易接着用？去上面的“追问”试一试。',
  }]);

  // ======== 6.14 综合与实践 / 整理和复习：春游小项目（每道两台操作台） ========
  const pbase = { domain: '数与运算', level: 'core', traps: [], grade: 6, rung: 5, points: ['6.14'], essence: ['E12', 'E2'], topics: ['综合与实践', '整理和复习'], chain: false };
  const padd = (o) => U.problems.push(Object.assign({}, pbase, o, { alias: ['春游', '综合与实践', '整理和复习', '小项目'].concat(o.alias || []) }));
  const two = (a, b) => () => { const s = W.blank(); for (const [type, x, y, props, role] of [a, b]) { const id = W.add(s, type, x, y, props); s.entities[id].role = role; } return s; };
  padd({
    id: 'pr-trip-bus', title: '春游 · 小项目：租几辆车、几点到？', shelf: ['groupbench', 'clockbench'], topics: ['综合与实践', '有余数的除法', '经过的时间'], alias: ['租车', '进一法', '时间'],
    hook: '六年级一班 48 个同学、4 位老师去春游，一辆车坐 20 人。左边的“分一分”：一共 52 个，拖把手把每份改成 20，看要分几份、剩几个。剩下的人也要坐车！右边的钟：8 时 20 分出发，路上要 55 分钟，拖分针，看几点到。',
    build: two(['groupbench', 40, 40, { mode: 0, n: 52, g: 5, unit: '人', gname: '辆车' }, 'grp'], ['clockbench', 40, 520, { t: 500, start: 500, timing: true }, 'clk']),
    predict: { q: '52 人，一辆车坐 20 人，要租几辆车？', options: [{ v: '2', label: '2 辆' }, { v: '3', label: '3 辆' }, { v: '2.6', label: '2.6 辆' }], answer: '3' },
    milestones: [
      { id: 'bus', say: '每辆 20 人：坐满 2 辆，还剩 12 人，要租 3 辆', score: 4, when: { all: [on('grp', 'g', 20), on('grp', 'q', 2), on('grp', 'r', 12)] }, hints: ['一共 52 人，每份就是一辆车。', '拖下面的把手，把每份改成 20。', '52 ÷ 20 = 2 …… 12：剩下 12 人还要一辆，一共 3 辆。'] },
      { id: 'time', say: '路上 55 分钟：9 时 15 分到', score: 4, when: { all: [on('clk', 'elapsed', 55), on('clk', 't', 555)] }, hints: ['从 8 时 20 分开始计时了。', '拖分针（长针）往前转：转到 12 是 40 分钟。', '再转 15 分钟：9 时 15 分。'] },
    ],
    goal: ['bus', 'time'],
    why: '52 ÷ 20 = 2 …… 12，坐满 2 辆还剩 12 人，他们也要坐车，所以租 3 辆（进一法）。8 时 20 分过 40 分钟是 9 时，再过 15 分钟是 9 时 15 分。余数怎么处理，要回到事情里去想。',
  });
  padd({
    id: 'pr-trip-lunch', title: '春游 · 小项目：一组的午饭花多少、找多少？', shelf: ['ratiobench', 'moneybench'], topics: ['综合与实践', '正比例', '找零'], alias: ['买东西', '单价', '找零'],
    hook: '一组 5 个人，每人一个面包。上面的双数轴：3 个面包 12 元，把点拖到 5，看 5 个多少钱。再买 3 瓶水一共 7 元 5 角，面包加水一共 27 元 5 角。组长付了 50 元：下面的钱币台从 27 元 5 角往上数，数到 50 元，找多少？',
    build: two(['ratiobench', 40, 40, { mode: 1, pa: 3, pb: 12, tmax: 10, tstep: 1, t: 0, ua: '个', ub: '元' }, 'rb'], ['moneybench', 40, 360, { mode: 1, price: 275, paid: 500 }, 'mny']),
    predict: { q: '3 个面包 12 元，5 个面包多少元？', options: [{ v: '20', label: '20 元' }, { v: '15', label: '15 元' }, { v: '60', label: '60 元' }], answer: '20' },
    milestones: [
      { id: 'bread', say: '5 个面包 20 元', score: 4, when: on('rb', 'b', 20), hints: ['先看 1 个面包几元：12 ÷ 3。', '1 个 4 元。', '把上面的点拖到 5：下面对着 20。'] },
      { id: 'change', say: '找零 22 元 5 角', score: 4, when: on('mny', 'change', '45/2'), hints: ['从 27 元 5 角往上数：先数 5 角到 28 元。', '再数 1 元、1 元到 30 元，再数 20 元到 50 元。', '5 角 + 2 元 + 20 元 = 22 元 5 角。'] },
    ],
    goal: ['bread', 'change'],
    why: '3 个 12 元，1 个 4 元，5 个 20 元（正比例：个数乘几，钱也乘几）。20 元 + 7 元 5 角 = 27 元 5 角，50 元减去它，往上数：5 角、2 元、20 元，一共找 22 元 5 角。',
  });
  padd({
    id: 'pr-trip-group', title: '春游 · 小项目：分几组、哪天去？', shelf: ['surplusbench', 'calbench'], topics: ['综合与实践', '盈亏问题', '几天后是星期几'], alias: ['分组', '盈亏', '星期'],
    hook: '48 个同学分组做游戏，可老师只记得：每组 5 人，多 3 人；每组 6 人，少 6 人。上面的盈亏台：点 + −（或 +10）改组数，两种分法要的人数对上了，就是几组、几个人。下面的日历：今天星期三，春游在 16 天后，是星期几？点“过 7 天”“过 1 天”数过去。',
    build: two(['surplusbench', 40, 40, { a: 5, r1: 3, b: 6, r2: -6, n: 1, item: '人', who: '组' }, 'sp'], ['calbench', 40, 470, { mode: 1, start: 3, N: 16, go: 0 }, 'cal']),
    predict: { q: '每组 5 人多 3 人，每组 6 人少 6 人：分几组？', options: [{ v: '9', label: '9 组' }, { v: '3', label: '3 组' }, { v: '8', label: '8 组' }], answer: '9' },
    milestones: [
      { id: 'groups', say: '9 组，一共 48 人', score: 4, when: { all: [on('sp', 'n', 9), on('sp', 'total', 48)] }, hints: ['每组多 1 人，一共要多出 3 + 6 = 9 人。', '9 里有几个 1？', '点 + 改到 9 组：5 × 9 + 3 = 48。'] },
      { id: 'day', say: '16 天后是星期五', score: 4, when: on('cal', 'weekday', 5), hints: ['过 7 天星期几不变。', '点两次“过 7 天”：14 天，还是星期三。', '再点两次“过 1 天”：星期五。'] },
    ],
    goal: ['groups', 'day'],
    why: '两种分法每组差 1 人，一共差 3 + 6 = 9 人，所以 9 组，5 × 9 + 3 = 48 人（6 × 9 − 6 也是 48）。16 = 7 + 7 + 2，过两个整星期还是星期三，再过 2 天是星期五。',
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
