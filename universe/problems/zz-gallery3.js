/* 解法图鉴第三页、第一页的追问，和 6.14“综合与实践 / 整理和复习”的跨台小项目（2026-11-28，docs/knob-graph-and-gallery.md 第二节）。
 * 这个文件排在 zzzzz-gallery.js 前面加载：图鉴的页写进 U.galleryMore，zzzzz-gallery.js 接在前两页后面。
 * 第一页的追问（gal-cr-100）：100 个头、316 条腿，在换一换台上用几种做法凑，台面记下每次用了几步（换一换的“比一比”），
 *   凑到两次以后，在卡片上选一种做法、选一个理由，记进研究本。没有标准答案。
 * 第三页：和差问题，甲乙一共 30，甲比乙多 6（甲 18、乙 12）。五格：线段图去掉多的（已有的 tp-sum-diff）、线段图补上少的、
 *   方程（天平）、两架天平（代入）、分步算式；两座桥（线段图 ↔ 方程、线段图 ↔ 两架天平）。选和差是因为已有的操作台凑得出五种做法：
 *   植树只有一两台，盈亏只有盈亏台和方程，行程相遇的几种做法都在行程台上。
 * 第三页的追问（gal-hc-3，2026-11-29）：三个人，一共 30，甲比乙多 6、乙比丙多 3。在天平上解 3x + 12 = 30（设丙是 x），
 *   解出来以后在卡片最下面“比一比”：选一种最容易接着用的做法、选一个理由，记进研究本（天平的 cmp，packs/balancebench.js）。没有标准答案。
 * 6.14 春游小项目（2026-12-05 起连成一个大项目，三站一站接一站，U.TripProject）：
 *   第 1 站 分几组、哪天去（盈亏 + 日历）：48 个同学、9 组、星期五；
 *   第 2 站 租几辆车、几点到（分一分 + 钟面）：第 1 站的 48 个同学再加 4 位老师 = 52 人，每辆 20 人要 3 辆；星期五 8 时 20 分出发，9 时 15 分到；
 *   第 3 站 午饭花多少、找多少（双数轴 + 钱币）：第 1 站的 9 组每组一袋水果（3 袋 12 元，9 袋 36 元），第 2 站的 3 辆车的司机每人一瓶水（3 瓶 7 元 5 角），
 *     一共 43 元 5 角，付 50 元找 6 元 5 角。
 *   上一站的结果写进下一站的开头（“🧳 从第 1 站带来”），台面就从这些数开始；做完一站，报告里“下一关 ▶”就是下一站（zzzzz-gallery.js 接在 U.Chain.next 上）。
 * 第三页追问的“比一比”认出实际做法（2026-12-05）：天平的步骤日志交给 U.Process.METHOD.balance，认出是“方程（天平）”，先拿砝码再平分的也就是分步算式；
 *   和孩子选的对不上时，比一比那一行说“你说用了……，台上看起来是……”（下面的 wrapBalanceSeen，不改天平本身的文件）。
 * 2026-12-06（H5）：选了“线段图”“两架天平”，卡片下面出“▶ 在台上放一台……，用它再做一次”（data-add-card，界面放在天平右边），
 *   台上那一台做出来以后研究本记“这次用的是……”（属性 calt 选 ALTS 里的摆法，输出 alt）；
 *   春游下一站开头的数从上一站台面上孩子做出来的数读（U.TripProject 的 take / keep / carry，界面在做完、换题时调题目的 keep）。 */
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
    hook: '换成 100 个头、316 条腿。用几种做法凑一凑：一只一只换、十只十只换、先算出差几只一下换到、写成两架天平……每次凑到，台面记下用了几步。凑到一次就点“从头再来”换一种做法。凑到两次以后，在卡片最下面选你最喜欢的做法和理由。台面看得出你每次实际是怎么换的，研究本里会写“台上看起来是……”。',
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
    build: one('balancebench', { lx: 3, lc: 12, rx: 0, rc: 30, x0: 6, cmp: true, cq: '三个人的时候，哪种做法最容易接着用？', calt: 'hc3' }, 'b'),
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
  // ---- 春游三站连成一个项目（U.TripProject）。2026-12-06（H5）起，下一站开头的数从上一站台面上孩子实际做出来的数读 ----
  //   做完一站（报告弹出时）、离开一站（换题时）界面调题目的 keep(scene, D)（js/ui/app.js）：take 从台面读出这一站做出来的数，和正确的数比；
  //   对了才往下带（got[i].ok），没做完、做错了下一站开头如实说“第 1 站还没做完 / 台上是……还没对上”，先用正确的数。带的数存在 localStorage（换题、刷新都在）。
  //   这一站的题只有一个正确答案，所以下一站的数不管带来的还是先用的都一样；读台面是为了说清楚这些数是不是孩子自己做出来的。
  const TRIP_KEY = 'universe-trip-v1', DAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  const tripStore = (() => { try { return G.localStorage || null; } catch (x) { return null; } })();
  const RIGHT = { 1: { groups: 9, people: 48, day: 5 }, 2: { per: 20, buses: 3, arrive: 555 } };
  const hm = (t) => Math.floor(t / 60) + ' 时' + (t % 60 ? ' ' + (t % 60) + ' 分' : '');
  const yuan = (j) => [Math.floor(j / 10) ? Math.floor(j / 10) + ' 元' : '', j % 10 ? (j % 10) + ' 角' : ''].filter(Boolean).join(' ') || '0 元';   // 几角 → “43 元 5 角”
  const roleOut = (scene, D, role, port) => { const e = Object.values(scene.entities).find((x) => x.role === role), v = e && D[e.id] && D[e.id].out && D[e.id].out[port]; if (!v || v.kind !== 'num') return null; const n = U.Q.num(v.data); return Number.isFinite(n) ? n : null; };
  const TP = U.TripProject = { id: 'trip', name: '春游小项目', steps: ['pr-trip-group', 'pr-trip-bus', 'pr-trip-lunch'], RIGHT, got: {} };
  // 读第 i 站的台面：{ vals, ok, bad: 做出来却不对的, miss: 还没做出来的 }。第 1 站：几组、几人（两种分法对上了才有）、星期几；第 2 站：几辆车（每辆 20 人时坐满几辆、剩下的再要一辆）、几点到（走了 55 分钟才算）
  TP.take = (i, scene, D) => {
    let vals;
    if (i === 1) { const total = roleOut(scene, D, 'sp', 'total'); vals = { groups: total !== null ? roleOut(scene, D, 'sp', 'n') : null, people: total, day: roleOut(scene, D, 'cal', 'weekday') }; }
    else if (i === 2) {
      // 每份几个还是开场的 5（没动过）算没做；动过了，按台上的每份几个算要几辆车（坐满几辆、剩下的再要一辆）；钟开始走了（经过的分钟大于 0）就读到了几点
      const g = roleOut(scene, D, 'grp', 'g'), q = roleOut(scene, D, 'grp', 'q'), r = roleOut(scene, D, 'grp', 'r'), el = roleOut(scene, D, 'clk', 'elapsed'), per = g !== null && g !== 5 && q !== null && r !== null ? g : null;
      vals = { per, buses: per !== null ? q + (r > 0 ? 1 : 0) : null, arrive: el !== null && el > 0 ? roleOut(scene, D, 'clk', 't') : null };
    }
    else return null;
    const R = RIGHT[i], ks = Object.keys(R), bad = ks.filter((k) => vals[k] !== null && vals[k] !== R[k]), miss = ks.filter((k) => vals[k] === null);
    return { i, vals, ok: !bad.length && !miss.length, bad, miss };
  };
  TP.load = () => { try { TP.got = (tripStore && JSON.parse(tripStore.getItem(TRIP_KEY))) || {}; } catch (x) { TP.got = {}; } return TP.got; };
  TP.save = () => { try { if (tripStore) tripStore.setItem(TRIP_KEY, JSON.stringify(TP.got)); } catch (x) { /* 存不下就只在这次打开里记着 */ } };
  TP.reset = () => { TP.got = {}; TP.save(); };
  // 记下第 i 站做出来的数：对了就记；不对的只在以前没对过时记（以前做对过，回去随便动一动不把带过的数弄丢）
  TP.keep = (i, scene, D) => { const r = TP.take(i, scene, D); if (!r) return null; const old = TP.got[i]; if (r.ok || !(old && old.ok)) { TP.got[i] = { vals: r.vals, ok: r.ok, bad: r.bad, miss: r.miss }; TP.save(); } return TP.got[i]; };
  const SAY = { 1: (v) => v.people + ' 个同学、' + DAYS[v.day] + '出发', g: (v) => v.groups + ' 组', b: (v) => v.buses + ' 辆车' };
  const badSay = (j, v) => (j === 1 ? [v.groups !== null && v.people !== null ? v.groups + ' 组、' + v.people + ' 人' : null, v.day !== null ? DAYS[v.day] : null] : [v.per !== null ? (v.per !== 20 ? '每辆 ' + v.per + ' 人、' : '') + v.buses + ' 辆车' : null, v.arrive !== null ? hm(v.arrive) + '到' : null]).filter(Boolean).join('、');
  // 从第 j 站带来的：{ ok, vals, say }。没对上时 vals 是正确的数，say 说清楚
  TP.from = (j, phrase) => {
    const g = TP.got[j];
    if (g && g.ok) return { ok: 1, vals: g.vals, say: '从第 ' + j + ' 站带来（你在台上做出来的）：' + phrase(g.vals) };
    const pre = g && g.bad && g.bad.length ? '第 ' + j + ' 站台上是' + badSay(j, g.vals) + '，还没对上（回第 ' + j + ' 站改一改，对了就带过来）' : '第 ' + j + ' 站还没做完（回第 ' + j + ' 站做完，算出来的数就带过来）';
    return { ok: 0, vals: RIGHT[j], say: pre + '；这一站先用第 ' + j + ' 站的正确结果：' + phrase(RIGHT[j]) };
  };
  // 第 i 站开头：v1 是第 1 站的数、v2 是第 2 站的数，say 是“🧳 ……。”那一句
  TP.carry = (i) => {
    if (i === 2) { const a = TP.from(1, SAY[1]); return { v1: a.vals, ok: a.ok, say: '🧳 ' + a.say + '。' }; }
    if (i === 3) { const a = TP.from(1, SAY.g), b = TP.from(2, SAY.b); return { v1: a.vals, v2: b.vals, ok: a.ok && b.ok, say: '🧳 ' + a.say + '；' + b.say + '。' }; }
    return null;
  };
  TP.load();
  padd({
    id: 'pr-trip-group', trip: 1, title: '春游 · 第 1 站：分几组、哪天去？', shelf: ['surplusbench', 'calbench'], topics: ['综合与实践', '盈亏问题', '几天后是星期几'], alias: ['分组', '盈亏', '星期'],
    hook: '48 个同学分组做游戏，可老师只记得：每组 5 人，多 3 人；每组 6 人，少 6 人。上面的盈亏台：点 + −（或 +10）改组数，两种分法要的人数对上了，就是几组、几个人。下面的日历：今天星期三，春游在 16 天后，是星期几？点“过 7 天”“过 1 天”数过去。算出来的人数、组数、星期几都记好：第 2 站租车、第 3 站买午饭都要用。',
    build: two(['surplusbench', 40, 40, { a: 5, r1: 3, b: 6, r2: -6, n: 1, item: '人', who: '组' }, 'sp'], ['calbench', 40, 470, { mode: 1, start: 3, N: 16, go: 0 }, 'cal']),
    predict: { q: '每组 5 人多 3 人，每组 6 人少 6 人：分几组？', options: [{ v: '9', label: '9 组' }, { v: '3', label: '3 组' }, { v: '8', label: '8 组' }], answer: '9' },
    milestones: [
      { id: 'groups', say: '9 组，一共 48 人', score: 4, when: { all: [on('sp', 'n', 9), on('sp', 'total', 48)] }, hints: ['每组多 1 人，一共要多出 3 + 6 = 9 人。', '9 里有几个 1？', '点 + 改到 9 组：5 × 9 + 3 = 48。'] },
      { id: 'day', say: '16 天后是星期五', score: 4, when: on('cal', 'weekday', 5), hints: ['过 7 天星期几不变。', '点两次“过 7 天”：14 天，还是星期三。', '再点两次“过 1 天”：星期五。'] },
    ],
    goal: ['groups', 'day'],
    why: '两种分法每组差 1 人，一共差 3 + 6 = 9 人，所以 9 组，5 × 9 + 3 = 48 人（6 × 9 − 6 也是 48）。16 = 7 + 7 + 2，过两个整星期还是星期三，再过 2 天是星期五。',
  });
  padd({
    id: 'pr-trip-bus', trip: 2, title: '春游 · 第 2 站：租几辆车、几点到？', shelf: ['groupbench', 'clockbench'], topics: ['综合与实践', '有余数的除法', '经过的时间'], alias: ['租车', '进一法', '时间'],
    hook: '（开头从第 1 站带来，见下面的 tripHook）',
    build: () => two(['groupbench', 40, 40, { mode: 0, n: TP.carry(2).v1.people + 4, g: 5, unit: '人', gname: '辆车' }, 'grp'], ['clockbench', 40, 520, { t: 500, start: 500, timing: true }, 'clk'])(),
    predict: { q: '52 人，一辆车坐 20 人，要租几辆车？', options: [{ v: '2', label: '2 辆' }, { v: '3', label: '3 辆' }, { v: '2.6', label: '2.6 辆' }], answer: '3' },
    milestones: [
      { id: 'bus', say: '每辆 20 人：坐满 2 辆，还剩 12 人，要租 3 辆', score: 4, when: { all: [on('grp', 'g', 20), on('grp', 'q', 2), on('grp', 'r', 12)] }, hints: ['一共 52 人，每份就是一辆车。', '拖下面的把手，把每份改成 20。', '52 ÷ 20 = 2 …… 12：剩下 12 人还要一辆，一共 3 辆。'] },
      { id: 'time', say: '路上 55 分钟：9 时 15 分到', score: 4, when: { all: [on('clk', 'elapsed', 55), on('clk', 't', 555)] }, hints: ['从 8 时 20 分开始计时了。', '拖分针（长针）往前转：转到 12 是 40 分钟。', '再转 15 分钟：9 时 15 分。'] },
    ],
    goal: ['bus', 'time'],
    why: '52 ÷ 20 = 2 …… 12，坐满 2 辆还剩 12 人，他们也要坐车，所以租 3 辆（进一法）。8 时 20 分过 40 分钟是 9 时，再过 15 分钟是 9 时 15 分。余数怎么处理，要回到事情里去想。3 辆车带到第 3 站：3 位司机。',
  });
  padd({
    id: 'pr-trip-lunch', trip: 3, title: '春游 · 第 3 站：午饭花多少、找多少？', shelf: ['ratiobench', 'moneybench'], topics: ['综合与实践', '正比例', '找零'], alias: ['买东西', '单价', '找零'],
    hook: '（开头从第 1、2 站带来，见下面的 tripHook）',
    build: () => { const c = TP.carry(3); return two(['ratiobench', 40, 40, { mode: 1, pa: 3, pb: 12, tmax: 10, tstep: 1, t: 0, ua: '袋', ub: '元' }, 'rb'], ['moneybench', 40, 360, { mode: 1, price: c.v1.groups * 40 + c.v2.buses * 25, paid: 500 }, 'mny'])(); },
    predict: { q: '3 袋水果 12 元，9 袋多少元？', options: [{ v: '36', label: '36 元' }, { v: '27', label: '27 元' }, { v: '108', label: '108 元' }], answer: '36' },
    milestones: [
      { id: 'fruit', say: '9 袋水果 36 元', score: 4, when: on('rb', 'b', 36), hints: ['先看 1 袋几元：12 ÷ 3。', '1 袋 4 元；9 组就是 9 袋。', '把上面的点拖到 9：下面对着 36。'] },
      { id: 'change', say: '36 元 + 7 元 5 角 = 43 元 5 角，付 50 元找 6 元 5 角', score: 4, when: on('mny', 'change', '13/2'), hints: ['水果 36 元加水 7 元 5 角：43 元 5 角。', '从 43 元 5 角往上数：先数 5 角到 44 元，再数 1 元到 45 元。', '再数 5 元到 50 元：5 角 + 1 元 + 5 元 = 6 元 5 角。'] },
    ],
    goal: ['fruit', 'change'],
    why: '3 袋 12 元，1 袋 4 元，9 袋 36 元（正比例：袋数乘几，钱也乘几）。36 元 + 7 元 5 角 = 43 元 5 角，50 元减去它，往上数：5 角、1 元、5 元，一共找 6 元 5 角。9 组来自第 1 站的分组，3 位司机来自第 2 站租的 3 辆车：前面算出来的数，后面接着用。',
  });
  // 春游三站连成一个项目：按顺序；做完一站，报告里的“下一关 ▶”是下一站（zzzzz-gallery.js 接到 U.Chain.next）。
  //   开头那一句跟着带来的数变（hook 是 getter，每次读都按 TP.got 现写）；每站的 keep 给界面调（做完、离开时读台面）
  const tripHook = {
    'pr-trip-bus': () => { const c = TP.carry(2), n = c.v1.people + 4, d = DAYS[c.v1.day]; return c.say + '再加 4 位老师，一共 ' + n + ' 人，一辆车坐 20 人。左边的“分一分”：一共 ' + n + ' 个，拖把手把每份改成 20，看要分几份、剩几个。剩下的人也要坐车！右边的钟：' + d + ' 8 时 20 分出发，路上要 55 分钟，拖分针，看几点到。租了几辆车记好：第 3 站要给每位司机买一瓶水。'; },
    'pr-trip-lunch': () => { const c = TP.carry(3), g = c.v1.groups, b = c.v2.buses, w = b * 25, all = g * 40 + w; return c.say + '每组买一袋水果：3 袋 12 元，上面的双数轴把点拖到 ' + g + '，看 ' + g + ' 袋多少钱。再给 ' + b + ' 位司机每人一瓶水，' + b + ' 瓶一共 ' + yuan(w) + '。水果加水一共多少？班长付了 50 元：下面的钱币台从 ' + yuan(all) + ' 往上数，数到 50 元，找多少？'; },
  };
  TP.steps.forEach((id, k) => {
    const p = U.problemById(id); if (!p) return;
    if (tripHook[id]) Object.defineProperty(p, 'hook', { get: tripHook[id], enumerable: true, configurable: true });
    if (k + 1 < TP.steps.length) p.keep = (scene, D) => TP.keep(k + 1, scene, D);
  });

  // ---- 第三页追问的“比一比”：从天平的步骤日志认出实际做法，和选的对不上时温和地说一句（不改 packs/balancebench.js，包在它外面） ----
  (function wrapBalanceSeen() {
    const T = U.types && U.types.balancebench, PM = U.Process && U.Process.METHOD;
    if (!T || !PM || T.seenWrapped) return;
    T.seenWrapped = true;
    const WAYS = '线段图|方程（天平）|两架天平|分步算式';
    const look = (p) => {
      const B = U.BalanceBench; if (!p || !p.cmp || !B || B.solvedOf(B.st(p)) === null) return null;
      const ways = String(p.cways || WAYS).split('|'), seen = PM.balance(p.steps, ways); if (!seen) return null;
      const way = +p.cway || 0, match = way > 0 && way <= ways.length ? PM.say({ way, name: ways[way - 1] }, [seen]) : null;
      return { seen, match, say: match ? match.say : '台上看起来是“' + seen.name + '”：' + seen.say + '。你选哪种？' };
    };
    // 选了“线段图”“两架天平”（2026-12-06，H5）：天平上认不出这两种，那就在台上放出那一台，让孩子真的用它再做一次；
    //   台上认出来（线段图一共正好 30、一段是丙；两架天平圆盒丙解出来）以后，比一比那一行说“这次台上也用它做出来了”，下面的研究本记“这次用的是……”。
    //   放哪一台、怎么摆由题目给（属性 calt 是 ALTS 里的名字，gal-hc-3 是 hc3）；放出来的器材读的是台面（readsScene），每次都重算。
    const tapeOk = (p) => { const TB = U.TapeBench; return TB ? TB.model(Object.assign(U.defaultProps(U.types.tapebench, {}), p)) : null; };
    const ALTS = {
      hc3: {
        1: { type: 'tapebench', name: '线段图', props: { ka: 2, kb: 1, ea: 12, eb: 0, u: 1, tk: 0, tv: 30, lock: true, na: '甲和乙', nb: '丙' },
          how: '上面一条是甲和乙接在一起（两段丙，再多 3 和 9），下面是丙：拖第一段的右端，让一共正好 30',
          got: (p) => { const m = tapeOk(p); return m && m.hit && m.ka === 2 && m.kb === 1 && m.ea === 12 && m.eb === 0 ? '一段（丙）是 ' + m.u + '，三段一样长的再加 12，一共正好 30' : null; } },
        3: { type: 'systembench', name: '两架天平', props: { e0: '1,2,6,0,0,30', e1: '0,1,0,1,0,3', x0: 6, y0: 9 },
          how: '圆盒 x 是丙、方盒 y 是乙。上面一架：丙 + 乙 + 甲（乙 + 6）= 30；下面一架：乙 = 丙 + 3。把下面的拖到上面',
          got: (p) => { const S = U.SystemBench; if (!S) return null; const m = S.model(p); return m.x !== null ? '圆盒（丙）= ' + m.x + (m.y !== null ? '，方盒（乙）= ' + m.y : '') : null; } },
      },
    };
    // 台上那一台做到哪了：{ on: 台上有没有, got: 认出来的那句（做出来了才有） }
    const altOf = (p, way, scene) => {
      const A = ALTS[p && p.calt], cfg = A && A[way]; if (!cfg) return null;
      let on = false, got = null;
      for (const e of Object.values((scene && scene.entities) || {})) { if (e.type !== cfg.type) continue; on = true; const g = cfg.got(e.props); if (g) { got = g; break; } }
      return { cfg, way, on, got };
    };
    const RSK = U.kit.research, ALT_BOOK = (A) => [{ say: '这次用的是“' + A.cfg.name + '”：' + A.got }], ALT_H = 40 + RSK.bookH([{ say: '这次用的是' }]) + 6;
    const altShown = (p) => { const A = ALTS[p && p.calt], B = U.BalanceBench; return !!(A && p.cmp && A[+p.cway] && B && B.solvedOf(B.st(p)) !== null); };
    // 选的那一种台上做出来了：比一比那一行跟着说
    const lookAlt = (p, scene) => { const L = look(p); if (!L || !altShown(p)) return L; const A = altOf(p, +p.cway, scene); if (!A || !A.got) return L;
      return Object.assign({}, L, { alt: A, match: { same: 1, say: '你选的“' + A.cfg.name + '”，这次台上也用它做出来了：' + A.got + '。' }, say: '你选的“' + A.cfg.name + '”，这次台上也用它做出来了。' }); };
    const draw0 = T.draw, compute0 = T.compute, size0 = T.size;
    T.draw = function (c) {
      const h0 = draw0.apply(this, arguments), p = c && c.props, L = lookAlt(p, c && c.scene);
      let h = !L ? h0 : h0.replace(/<g data-cmp-say="1">(<text[^>]*>)[^<]*(<\/text>)/, (m0, a, b) => '<g data-cmp-say="1" data-cmp-seen="' + (L.match ? L.match.same : '') + '">' + a + U.kit.esc(L.say) + b);
      if (!altShown(p)) return h;
      // 卡片最下面多一条：放一台那种器材的按钮 / 台上已经有了怎么做 / 做出来了，研究本记一条
      const A = altOf(p, +p.cway, c.scene), K = U.kit, y = c.h - ALT_H + 4;
      h += '<g data-alt="' + A.way + '" data-alt-got="' + (A.got ? 1 : 0) + '">' + K.line(10, y, 630, y, { w: 1, stroke: '#c9d3e3' });
      if (!A.on) {
        const label = '▶ 在台上放一台' + A.cfg.name + '，用它再做一次', w = RSK.tw(label) + 24;
        h += '<g data-add-card="' + encodeURIComponent(JSON.stringify({ type: A.cfg.type, props: A.cfg.props, say: '放好了一台' + A.cfg.name + '：' + A.cfg.how + '。' })) + '" style="cursor:pointer"><title>在天平右边放一台' + K.esc(A.cfg.name) + '：' + K.esc(A.cfg.how) + '</title>' +
          K.rect(16, y + 6, w, 28, { fill: '#fff', stroke: 'var(--blue)', r: 8, w: 1.8 }) + K.text(16 + w / 2, y + 25, label, { size: 12, weight: 700 }) + '</g>';
      } else h += K.text(16, y + 24, A.got ? '✓ 台上的' + A.cfg.name + '做出来了。' : '台上有' + A.cfg.name + '了：' + A.cfg.how + '。', { size: 12, anchor: 'start', weight: 700, fill: A.got ? '#2f7d3a' : 'var(--blue)' });
      if (A.got) h += RSK.drawBook(y + 46, ALT_BOOK(A), '研究本（用选的做法真的再做一次，就记一条）');
      return h + '</g>';
    };
    T.size = function (e) { const s = size0.apply(this, arguments), p = e && e.props ? Object.assign(U.defaultProps(T, {}), e.props) : null; return p && altShown(p) ? [s[0], s[1] + ALT_H] : s; };
    T.compute = function (c) {
      const o = compute0.apply(this, arguments), L = lookAlt(c && c.props, c && c.scene); if (!L || !o) return o;
      o.seen = U.val('num', U.Q(L.seen.way), { dim: null }); if (L.match) o.same = U.val('num', U.Q(L.match.same), { dim: null });
      if (L.alt) o.alt = U.val('num', U.Q(L.alt.way), { dim: null });
      return o;
    };
    T.readsScene = true;   // 放出来的线段图、两架天平改了，天平这台也要重算（World.affected）
    T.props.calt = { type: 'text', label: '比一比：选了线段图、两架天平时台上放哪一台（题目给，hc3）', default: '', write: true, hidden: true };
    T.outputs.seen = { dim: null, kind: 'num', label: '比一比：台上认出来的做法是第几种', rec: true };
    T.outputs.same = { dim: null, kind: 'num', label: '比一比：选的做法台上看得出来用过：1 是，0 不是', rec: true };
    T.outputs.alt = { dim: null, kind: 'num', label: '比一比：选的那种做法在台上放出来的那一台也做出来了（1 线段图、3 两架天平）', rec: true };
    U.BalanceAlt = { ALTS, altOf };
  })();
})(typeof globalThis !== 'undefined' ? globalThis : window);
