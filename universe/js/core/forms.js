/* 联动组（docs/essence-forms.md）：同一个数学对象摆成几种样子（几台操作台），在任何一台上做一步，其他台当场做同一步。
 *
 * 台面上：scene.groups = [{ id, form, state, members: [器材 id], log: [{ step, label, rule, by }] }]
 *   form：一类共享状态（第一个是 lineq：a·x + b = c·x + d，外加藏着的 x0）。
 *   state：这一组现在的状态，只存一份；器材的属性是它的影子。存档、撤销、重放都跟着台面走。
 *
 * 每种 form（defineForm）：keys（状态里会变的数）、check(state) → null | 为什么不行、diff(s0, s1) → 步子 | { why }、label(step)、rule(step)。
 * 每台器材对每种 form 写一个适配器（adapt）：
 *   toState(props, state) → 从这台器材的属性读出状态（只需给 keys）；
 *   fromState(state, props, step) → 状态变了，这台器材的属性补丁；
 *   can(state) → null | 这台器材为什么画不了这个状态。
 *
 * 内核动作 { t: 'settle' }（world.js）：一个手势做完以后调用（界面的事务在最后自动加上）。
 *   看哪一台的状态变了 → 认出是哪一步 → 问其他台画不画得了 → 都行就一起改，记进 log；
 *   有一台画不了、一次改了好几台、认不出是哪一步，都整个不做，说出原因（事务回滚整个手势）。 */
(function (G) {
  'use strict';
  const U = G.U;
  const FORMS = {}, ADAPT = {};
  const defineForm = (id, def) => { FORMS[id] = Object.assign({ id }, def); return FORMS[id]; };
  const adapt = (form, type, a) => { (ADAPT[form] = ADAPT[form] || {})[type] = a; };
  const adapterOf = (form, type) => (ADAPT[form] && ADAPT[form][type]) || null;
  // norm：补上省略的键（lineq 的括号 k 省略就是 1），老存档、老题目、只认一部分键的器材读出来的状态都先过一遍
  const norm = (form, s) => (FORMS[form].norm ? FORMS[form].norm(s) : s);
  const same = (form, a, b) => { const A = norm(form, a), B = norm(form, b); return FORMS[form].keys.every((k) => A[k] === B[k]); };
  const groupOf = (scene, id) => ((scene && scene.groups) || []).find((g) => g.members.includes(id)) || null;
  const pick = (form, s) => { const o = {}; for (const k of FORMS[form].keys) o[k] = s[k]; return o; };

  // 出题时用：把几台器材连成一组，按 state 把每台摆好。不合法直接抛错（出题的错，测试会发现）
  function join(scene, form, ids, state) {
    const F = FORMS[form]; if (!F) throw new Error('没有这种样子：' + form);
    if (!ids || ids.length < 2) throw new Error('联动组至少要两台器材');
    const st = norm(form, Object.assign({}, state)), bad = F.check ? F.check(st) : null;
    if (bad) throw new Error(bad);
    for (const id of ids) {
      const e = scene.entities[id];
      if (!e) throw new Error('找不到器材：' + id);
      const A = adapterOf(form, e.type); if (!A) throw new Error(e.type + ' 不能摆成 ' + form);
      if (groupOf(scene, id)) throw new Error(e.name + ' 已经在别的联动组里');
      const no = A.can(st); if (no) throw new Error(e.name + '：' + no);
      Object.assign(e.props, A.fromState(st, e.props, null));
    }
    scene.groups = scene.groups || [];
    let n = 1; while (scene.groups.some((g) => g.id === 'g' + n)) n++;
    const g = { id: 'g' + n, form, state: st, members: ids.slice(), log: [] };
    scene.groups.push(g);
    return g.id;
  }

  // 先把每一组要做的事算出来（不改台面），全部能做才一起改
  function plan(scene, g) {
    const F = FORMS[g.form], E = scene.entities, members = g.members.filter((id) => E[id]);
    if (members.length < 2) return null;
    const changed = [], s0 = norm(g.form, Object.assign({}, g.state));
    for (const id of members) {
      const e = E[id], A = adapterOf(g.form, e.type); if (!A) continue;
      const s = norm(g.form, A.toState(e.props, s0));
      if (!same(g.form, s, s0)) changed.push({ id, s });
    }
    if (!changed.length) return null;
    const s1 = changed[0].s;
    if (changed.some((c) => !same(g.form, c.s, s1))) return { why: '一次只在一块上做一步' };
    const st = Object.assign({}, s0, pick(g.form, s1));
    const bad = F.check ? F.check(st) : null; if (bad) return { why: bad };
    const step = F.diff(s0, st);
    if (!step) return null;
    if (step.why) return { why: step.why };
    const by = changed.map((c) => c.id), patches = [];
    for (const id of members) {
      if (by.includes(id)) continue;
      const e = E[id], A = adapterOf(g.form, e.type), no = A.can(st);
      if (no) return { why: e.name + '画不出来：' + no };
      patches.push({ id, patch: A.fromState(st, e.props, step) });
    }
    return { g, st, step, by: by[0], patches, members };
  }

  function settle(scene) {
    const plans = [];
    for (const g of scene.groups || []) { const p = plan(scene, g); if (!p) continue; if (p.why) return { ok: false, why: p.why }; plans.push(p); }
    const done = [];
    for (const p of plans) {
      const F = FORMS[p.g.form];
      for (const x of p.patches) Object.assign(scene.entities[x.id].props, x.patch);
      p.g.members = p.members; p.g.state = p.st;
      const rec = { step: p.step, label: F.label(p.step), rule: F.rule(p.step), by: p.by };
      p.g.log.push(rec); if (p.g.log.length > 40) p.g.log.shift();
      done.push(Object.assign({ group: p.g.id }, rec));
    }
    // 器材删掉以后只剩一台的组不再联动
    if (scene.groups) scene.groups = scene.groups.filter((g) => g.members.filter((id) => scene.entities[id]).length >= 2);
    if (scene.groups && !scene.groups.length) delete scene.groups;
    return { ok: true, steps: done };
  }

  // ---------- 第一种样子：一元一次等式 k·(a·x + b) + e = m·(c·x + d)（x0 是藏着的真实值）----------
  // 括号 k（2026-11-29 加）：k = 1 就是没有括号（老题目、老存档没有 k，按 1 算）。
  //   天平上是 k 个一样的袋子（每袋 a 个盒子 b 个砝码），式子台写 k(ax + b)，线段图上面一条是 k 组一样的“a 段 x 和一截 b”，数轴上面一条跳 k 组。
  // 2026-12-05 再放开三种（docs/essence-forms.md 第十节）：
  //   e：左边括号外面还有一个数 k(ax + b) + e（天平：袋子旁边放 e 个砝码；只在 k > 1 时有，k = 1 时并进 b）；
  //   m：右边也有括号 m(cx + d)（天平右盘也放袋子）；m = 1 就是没有；
  //   b < 0：左边减几，括号里的减号 k(x − 3) 和去括号以后的 2x − 6（天平画不了“少 3”，不进组，见 balancebench 的 can）。
  //   括号还没打开时能做的步子：打开括号（去括号，k 乘进去，括号外面的 e 跟着合起来）、只乘了 x（漏乘）、两边同时除以同一个数、
  //   两边同时减（加）括号外面的数、只动一边。
  const isN = (v) => Number.isInteger(v) && v >= 0;
  const kOf = (s) => (s.k === undefined || s.k === null ? 1 : s.k);
  const eOf = (s) => (s.e === undefined || s.e === null ? 0 : s.e);
  const mOf = (s) => (s.m === undefined || s.m === null ? 1 : s.m);
  const plainOf = (s) => kOf(s) === 1 && mOf(s) === 1 && !eOf(s);
  // 一边写出来：x 的个数、数（数可以是负的：2x − 6）
  const sideText = (x, c) => { const a = []; if (x) a.push((x === 1 ? '' : x) + 'x'); if (c > 0 || (!x && c >= 0)) a.push(String(c)); let t = a.join(' + '); if (c < 0) t += (x ? ' − ' : '−') + -c; return t; };
  const LQ = {
    lv: (s) => kOf(s) * (s.a * s.x0 + s.b) + eOf(s),
    rv: (s) => mOf(s) * (s.c * s.x0 + s.d),
    balanced: (s) => LQ.lv(s) === LQ.rv(s),
    // 解出来了：一边只剩一个 x，另一边只剩数，而且平（括号还没打开不算）
    solved: (s) => (!plainOf(s) || !LQ.balanced(s) ? null : s.a === 1 && s.b === 0 && s.c === 0 ? s.d : s.c === 1 && s.d === 0 && s.a === 0 ? s.b : null),
    left: (s) => (kOf(s) > 1 ? kOf(s) + '(' + sideText(s.a, s.b) + ')' + (eOf(s) ? ' + ' + eOf(s) : '') : sideText(s.a, s.b)),
    right: (s) => (mOf(s) > 1 ? mOf(s) + '(' + sideText(s.c, s.d) + ')' : sideText(s.c, s.d)),
    text: (s) => LQ.left(s) + (LQ.balanced(s) ? ' = ' : ' ≠ ') + LQ.right(s),
    side: sideText, plain: plainOf,
    // 展开以后：[左边几个 x, 左边的数, 右边几个 x, 右边的数]
    flat: (s) => [kOf(s) * s.a, kOf(s) * s.b + eOf(s), mOf(s) * s.c, mOf(s) * s.d],
  };
  const xs = (k) => (k === 1 ? 'x' : k + 'x');
  const what = (dx, dc) => { const a = []; if (dx) a.push((dx < 0 ? '减 ' : '加 ') + xs(Math.abs(dx))); if (dc) a.push((dc < 0 ? '减 ' : '加 ') + Math.abs(dc)); return a.join('、'); };
  // 有括号（前后有一边带括号，或者括号外面有数）时认步子。s0、s1 都已经补全了 k、e、m
  function diffK(s0, s1) {
    const Ls = s1.k === s0.k && s1.a === s0.a && s1.b === s0.b && s1.e === s0.e, Rs = s1.m === s0.m && s1.c === s0.c && s1.d === s0.d;
    const inL = s1.k === s0.k && s1.a === s0.a && s1.b === s0.b, inR = s1.m === s0.m && s1.c === s0.c;
    // 去括号：左边
    if (Rs && s0.k > 1 && s1.k === 1 && s1.e === 0 && s1.a === s0.a * s0.k) {
      if (s1.b === s0.b * s0.k + s0.e) return { op: 'expand', side: 'L', k: s0.k, e: s0.e };
      if (s1.b === s0.b + s0.e && s0.b) return { op: 'expand-bad', side: 'L', k: s0.k, b: s0.b };
    }
    // 去括号：右边
    if (Ls && s0.m > 1 && s1.m === 1 && s1.c === s0.c * s0.m) {
      if (s1.d === s0.d * s0.m) return { op: 'expand', side: 'R', k: s0.m };
      if (s1.d === s0.d && s0.d) return { op: 'expand-bad', side: 'R', k: s0.m, b: s0.d };
    }
    // 两边同时除以 n：每一边要么括号外面的数变小（括号里不动），要么括号里每一项都变小
    const divL = (n) => (s0.k > 1
      ? (s1.k * n === s0.k && s1.a === s0.a && (s1.k > 1 ? s1.b === s0.b && s1.e * n === s0.e : s0.e % n === 0 && s1.e === 0 && s1.b === s0.b + s0.e / n))
      : s1.k === 1 && s1.e === 0 && s1.a * n === s0.a && s1.b * n === s0.b);
    const divR = (n) => (s0.m > 1 ? s1.m * n === s0.m && s1.c === s0.c && s1.d === s0.d : s1.m === 1 && s1.c * n === s0.c && s1.d * n === s0.d);
    for (let n = 2; n <= 60; n++) if (divL(n) && divR(n)) return { op: 'div', n };
    // 括号外面的数、右边的数：两边同时减（加）、只动一边（括号里不动）
    if (inL && inR && s0.k > 1) {
      const de = s1.e - s0.e, dd = s1.d - s0.d;
      if (s0.m === 1 && de === dd && de) return { op: de < 0 ? 'sub' : 'add', what: 'c', k: Math.abs(de) };
      if (de && !dd) return { op: 'lone', side: 'L', dx: 0, dc: de };
      if (!de && dd && s0.m === 1) return { op: 'lone', side: 'R', dx: 0, dc: dd };
    }
    if (Ls && s0.m === 1 && s1.m === 1 && s0.k > 1) {   // 左边有括号、右边没有：右边的 x 只能“只动右边”
      return { op: 'lone', side: 'R', dx: s1.c - s0.c, dc: s1.d - s0.d };
    }
    if (Rs && s0.k === 1 && s1.k === 1 && s1.e === 0 && s0.m > 1) {   // 右边有括号、左边没有：左边的变化只能“只动左边”
      return { op: 'lone', side: 'L', dx: s1.a - s0.a, dc: s1.b - s0.b };
    }
    const kk = s0.k > 1 ? s0.k : s0.m;
    if ((s0.k > 1 && s1.k === s0.k && !inL) || (s0.m > 1 && s1.m === s0.m && !(inR && s1.d === s0.d))) return { why: '括号还没打开：先打开括号（去括号），或者两边同时除以 ' + kk };
    return { why: '一次做一步：先打开括号，或者两边同时除以 ' + kk };
  }
  const full = (s) => Object.assign({}, s, { k: kOf(s), e: eOf(s), m: mOf(s) });
  defineForm('lineq', {
    keys: ['a', 'b', 'c', 'd', 'k', 'e', 'm'],
    norm: (s) => (s.k === undefined || s.k === null || s.e === undefined || s.e === null || s.m === undefined || s.m === null ? full(s) : s),
    check: (s) => {
      if (!['a', 'c', 'd', 'x0'].every((k) => isN(s[k])) || !Number.isInteger(s.b) || (s.b < 0 && !s.a)) return '这里只用 0 和正整数：不够减了';
      if (!(Number.isInteger(kOf(s)) && kOf(s) >= 1 && Number.isInteger(mOf(s)) && mOf(s) >= 1)) return '括号外面要乘一个正整数';
      if (!isN(eOf(s))) return '这里只用 0 和正整数：不够减了';
      if (kOf(s) === 1 && eOf(s)) return '没有括号时，左边的数要合起来';
      return null;
    },
    diff(s0, s1) {
      const da = s1.a - s0.a, db = s1.b - s0.b, dc = s1.c - s0.c, dd = s1.d - s0.d;
      if (!da && !db && !dc && !dd && kOf(s0) === kOf(s1) && eOf(s0) === eOf(s1) && mOf(s0) === mOf(s1)) return null;
      if (!plainOf(s0) || !plainOf(s1)) return diffK(full(s0), full(s1));
      const K = ['a', 'b', 'c', 'd'];
      for (let n = 2; n <= 60; n++) {
        if (K.every((k) => s1[k] * n === s0[k])) return { op: 'div', n };
        if (K.every((k) => s0[k] * n === s1[k])) return { op: 'mul', n };
      }
      if (da === dc && db === dd) {
        if (da && db) return { why: '一次做一步：先动 x，再动数' };
        return da ? { op: da < 0 ? 'sub' : 'add', what: 'x', k: Math.abs(da) } : { op: db < 0 ? 'sub' : 'add', what: 'c', k: Math.abs(db) };
      }
      if (!dc && !dd) return { op: 'lone', side: 'L', dx: da, dc: db };
      if (!da && !db) return { op: 'lone', side: 'R', dx: dc, dc: dd };
      if (da === -dc && db === -dd && (!da || !db)) {
        const k = Math.abs(da || db), from = (da || db) < 0 ? 'L' : 'R';
        return { op: 'move', from, what: da ? 'x' : 'c', k };
      }
      return { why: '一次做一步' };
    },
    label(st) {
      if (st.op === 'div') return '两边同时除以 ' + st.n;
      if (st.op === 'mul') return '两边同时乘 ' + st.n;
      if (st.op === 'sub' || st.op === 'add') return '两边同时' + (st.op === 'sub' ? '减 ' : '加 ') + (st.what === 'x' ? xs(st.k) : st.k);
      if (st.op === 'lone') return '只在' + (st.side === 'L' ? '左边' : '右边') + what(st.dx, st.dc);
      if (st.op === 'move') return '把 ' + (st.what === 'x' ? xs(st.k) : st.k) + ' 从' + (st.from === 'L' ? '左边挪到右边' : '右边挪到左边');
      if (st.op === 'expand') return (st.side === 'R' ? '右边去括号：' : '去括号：') + st.k + ' 乘括号里的每一项' + (st.e ? '，再和 ' + st.e + ' 合起来' : '');
      if (st.op === 'expand-bad') return (st.side === 'R' ? '右边去括号只乘了 x，漏乘 ' : '去括号只乘了 x，漏乘 ') + (st.b < 0 ? '−' + -st.b : st.b);
      return '';
    },
    rule: (st) => (st.op === 'lone' || st.op === 'expand-bad' ? 'balance.lone' : st.op === 'move' ? 'balance.move' : st.op === 'expand' ? 'alg.expand' : 'eq.both-sides'),
  });

  U.Forms = { FORMS, defineForm, adapt, adapterOf, groupOf, join, settle, LQ, norm };
})(typeof globalThis !== 'undefined' ? globalThis : window);
