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
  // 画不画得了：先问这种样子自己的 reach（比如 lineq 新放开的写法，适配器没说认就画不了），再问适配器的 can
  const canOf = (form, A, s) => (FORMS[form].reach && FORMS[form].reach(A, s)) || A.can(s);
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
      const no = canOf(form, A, st); if (no) throw new Error(e.name + '：' + no);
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
      const e = E[id], A = adapterOf(g.form, e.type), no = canOf(g.form, A, st);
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
  // 2026-12-06 再放开四种（H3，docs/essence-forms.md 第十一节）：
  //   f：左边括号外面还有 x，k(ax + b) + fx + e（2(x + 3) + x；只在有括号时有，没有括号时并进 a）；
  //   h：右边括号外面再加几，m(cx + d) + h（只在 m > 1 时有）；d < 0：右边减几（m(x − 3)、3x − 4）；
  //   k < 0：括号前面是负数，写成 15 − 2(x − 1)（括号外面的数、x 写在前面）；a < 0、c < 0：括号里（或者去括号以后）x 前面是减号，5 − x。
  //   这几种天平都摆不出来：适配器没有写 wide（认这些写法）的器材，进组前 reach 说原因（天平如实不进组，见下面的 WIDE）。
  const isN = (v) => Number.isInteger(v) && v >= 0;
  const kOf = (s) => (s.k === undefined || s.k === null ? 1 : s.k);
  const eOf = (s) => (s.e === undefined || s.e === null ? 0 : s.e);
  const mOf = (s) => (s.m === undefined || s.m === null ? 1 : s.m);
  const fOf = (s) => (s.f === undefined || s.f === null ? 0 : s.f);
  const hOf = (s) => (s.h === undefined || s.h === null ? 0 : s.h);
  const plainOf = (s) => kOf(s) === 1 && mOf(s) === 1 && !eOf(s) && !fOf(s) && !hOf(s);
  const xs = (k) => (k === 1 ? 'x' : k + 'x');
  const neg = (v) => (v < 0 ? '−' + -v : String(v));
  // 一边写出来：x 的个数、数（都可以是负的：2x − 6、5 − x、15 − 3x）
  const sideText = (x, c) => {
    if (x < 0) { const X = xs(-x); return c > 0 ? c + ' − ' + X : c < 0 ? '−' + X + ' − ' + -c : '−' + X; }
    const a = []; if (x) a.push(xs(x)); if (c > 0 || (!x && c >= 0)) a.push(String(c)); let t = a.join(' + '); if (c < 0) t += (x ? ' − ' : '−') + -c; return t;
  };
  // 左边：k(ax + b) + fx + e；k < 0 时括号外面的写在前面：15 − 2(x − 1)、x + 15 − (x − 1)
  const leftText = (s) => {
    const k = kOf(s), f = fOf(s), e = eOf(s);
    if (k === 1) return sideText(s.a, s.b);
    const out = (f ? ' + ' + xs(f) : '') + (e ? ' + ' + e : '');
    if (k > 1) return k + '(' + sideText(s.a, s.b) + ')' + out;
    const pre = [f ? xs(f) : '', e ? String(e) : ''].filter(Boolean).join(' + '), br = (k === -1 ? '' : -k) + '(' + sideText(s.a, s.b) + ')';
    return pre ? pre + ' − ' + br : '−' + br;
  };
  const LQ = {
    lv: (s) => kOf(s) * (s.a * s.x0 + s.b) + fOf(s) * s.x0 + eOf(s),
    rv: (s) => mOf(s) * (s.c * s.x0 + s.d) + hOf(s),
    balanced: (s) => LQ.lv(s) === LQ.rv(s),
    // 解出来了：一边只剩一个 x，另一边只剩数，而且平（括号还没打开不算）
    solved: (s) => (!plainOf(s) || !LQ.balanced(s) ? null : s.a === 1 && s.b === 0 && s.c === 0 ? s.d : s.c === 1 && s.d === 0 && s.a === 0 ? s.b : null),
    left: leftText,
    right: (s) => (mOf(s) > 1 ? mOf(s) + '(' + sideText(s.c, s.d) + ')' + (hOf(s) ? ' + ' + hOf(s) : '') : sideText(s.c, s.d)),
    text: (s) => LQ.left(s) + (LQ.balanced(s) ? ' = ' : ' ≠ ') + LQ.right(s),
    side: sideText, plain: plainOf,
    // 展开以后：[左边几个 x, 左边的数, 右边几个 x, 右边的数]
    flat: (s) => [kOf(s) * s.a + fOf(s), kOf(s) * s.b + eOf(s), mOf(s) * s.c, mOf(s) * s.d + hOf(s)],
    // 这个状态用了 2026-12-06 放开的哪种写法（没写 wide 的器材画不出来）：返回原因，都没用到返回 null
    wideWhy: (s) => (kOf(s) < 0 ? '括号前面是减号（减去几组）' : fOf(s) ? '括号外面还有 x' : hOf(s) ? '右边括号外面还有一个数' : s.a < 0 || s.c < 0 ? 'x 前面是减号（减去几个 x）' : s.d < 0 ? '右边有“减几”' : null),
  };
  const what = (dx, dc) => { const a = []; if (dx) a.push((dx < 0 ? '减 ' : '加 ') + xs(Math.abs(dx))); if (dc) a.push((dc < 0 ? '减 ' : '加 ') + Math.abs(dc)); return a.join('、'); };
  // 有括号（前后有一边带括号，或者括号外面有数、有 x）时认步子。s0、s1 都已经补全了 k、e、m、f、h
  //   一边的“里面”：有括号时是 k、a、b（右边 m、c、d）；“外面”：有括号时是 f、e（右边只有 h），没有括号时是 a、b（c、d）
  function diffK(s0, s1) {
    const bk = s0.k !== 1, bm = s0.m !== 1;
    const Ls = s1.k === s0.k && s1.a === s0.a && s1.b === s0.b && s1.e === s0.e && s1.f === s0.f, Rs = s1.m === s0.m && s1.c === s0.c && s1.d === s0.d && s1.h === s0.h;
    // 去括号：左边（括号外面的 x、数不乘，并进去）
    //   漏乘：只乘了 x、数没乘（b 是漏乘的数）；或者括号里先写数（5 − x）时只乘了数、x 没乘（xs 是漏乘的 x 的个数）
    if (Rs && bk && s1.k === 1 && s1.e === 0 && s1.f === 0) {
      if (s1.a === s0.a * s0.k + s0.f && s1.b === s0.b * s0.k + s0.e) return { op: 'expand', side: 'L', k: s0.k, e: s0.e, f: s0.f };
      if (s1.a === s0.a * s0.k + s0.f && s1.b === s0.b + s0.e && s0.b) return { op: 'expand-bad', side: 'L', k: s0.k, b: s0.b };
      if (s1.a === s0.a + s0.f && s1.b === s0.b * s0.k + s0.e && s0.a && s0.b) return { op: 'expand-bad', side: 'L', k: s0.k, b: s0.b, xs: s0.a };
    }
    // 去括号：右边
    if (Ls && bm && s1.m === 1 && s1.h === 0) {
      if (s1.c === s0.c * s0.m && s1.d === s0.d * s0.m + s0.h) return { op: 'expand', side: 'R', k: s0.m, e: s0.h, f: 0 };
      if (s1.c === s0.c * s0.m && s1.d === s0.d + s0.h && s0.d) return { op: 'expand-bad', side: 'R', k: s0.m, b: s0.d };
      if (s1.c === s0.c && s1.d === s0.d * s0.m + s0.h && s0.c && s0.d) return { op: 'expand-bad', side: 'R', k: s0.m, b: s0.d, xs: s0.c };
    }
    // 两边同时除以 n：有括号的一边括号外面乘的数变小（括号外面的 x、数也除，乘的数除到 1 就并进括号里），没括号的一边每一项都变小
    const divL = (n) => {
      if (!bk) return s1.k === 1 && s1.e === 0 && s1.f === 0 && s1.a * n === s0.a && s1.b * n === s0.b;
      if (s0.k % n || s0.f % n || s0.e % n) return false;
      const k1 = s0.k / n;
      return k1 !== 1 ? s1.k === k1 && s1.a === s0.a && s1.b === s0.b && s1.f * n === s0.f && s1.e * n === s0.e
        : s1.k === 1 && s1.e === 0 && s1.f === 0 && s1.a === s0.a + s0.f / n && s1.b === s0.b + s0.e / n;
    };
    const divR = (n) => {
      if (!bm) return s1.m === 1 && s1.h === 0 && s1.c * n === s0.c && s1.d * n === s0.d;
      if (s0.m % n || s0.h % n) return false;
      const m1 = s0.m / n;
      return m1 > 1 ? s1.m === m1 && s1.c === s0.c && s1.d === s0.d && s1.h * n === s0.h : s1.m === 1 && s1.h === 0 && s1.c === s0.c && s1.d === s0.d + s0.h / n;
    };
    for (let n = 2; n <= 60; n++) if (divL(n) && divR(n)) return { op: 'div', n };
    // 括号里都不动，只动括号外面（没括号的一边就是整边）：两边同时减（加）、只动一边
    const inL = s1.k === s0.k && (!bk || (s1.a === s0.a && s1.b === s0.b)), inR = s1.m === s0.m && (!bm || (s1.c === s0.c && s1.d === s0.d));
    if (inL && inR) {
      const dL = bk ? [s1.f - s0.f, s1.e - s0.e] : [s1.a - s0.a, s1.b - s0.b], dR = bm ? [0, s1.h - s0.h] : [s1.c - s0.c, s1.d - s0.d];
      const zL = !dL[0] && !dL[1], zR = !dR[0] && !dR[1];
      if (!zL && dL[0] === dR[0] && dL[1] === dR[1]) {
        if (dL[0] && dL[1]) return { why: '一次做一步：先动 x，再动数' };
        return dL[0] ? { op: dL[0] < 0 ? 'sub' : 'add', what: 'x', k: Math.abs(dL[0]) } : { op: dL[1] < 0 ? 'sub' : 'add', what: 'c', k: Math.abs(dL[1]) };
      }
      if (!zL && zR) return { op: 'lone', side: 'L', dx: dL[0], dc: dL[1] };
      if (zL && !zR) return { op: 'lone', side: 'R', dx: dR[0], dc: dR[1] };
    }
    const kk = bk ? s0.k : s0.m, how = kk > 1 ? '先打开括号（去括号），或者两边同时除以 ' + kk : '先打开括号（去括号）';
    if ((bk && s1.k === s0.k && !inL) || (bm && s1.m === s0.m && !inR)) return { why: '括号还没打开：' + how };
    return { why: '一次做一步：' + (kk > 1 ? '先打开括号，或者两边同时除以 ' + kk : '先打开括号') };
  }
  const full = (s) => Object.assign({}, s, { k: kOf(s), e: eOf(s), m: mOf(s), f: fOf(s), h: hOf(s) });
  const miss = (v) => v === undefined || v === null;
  defineForm('lineq', {
    keys: ['a', 'b', 'c', 'd', 'k', 'e', 'm', 'f', 'h'],
    norm: (s) => (miss(s.k) || miss(s.e) || miss(s.m) || miss(s.f) || miss(s.h) ? full(s) : s),
    check: (s) => {
      if (!['a', 'b', 'c', 'd'].every((k) => Number.isInteger(s[k])) || !isN(s.x0) || (s.b < 0 && !s.a) || (s.d < 0 && !s.c)) return '这里只用 0 和正整数：不够减了';
      if (!(Number.isInteger(kOf(s)) && kOf(s) !== 0 && Number.isInteger(mOf(s)) && mOf(s) >= 1)) return '括号外面要乘一个正整数';
      if (!isN(eOf(s)) || !isN(fOf(s)) || !isN(hOf(s))) return '这里只用 0 和正整数：不够减了';
      if (kOf(s) === 1 && eOf(s)) return '没有括号时，左边的数要合起来';
      if (kOf(s) === 1 && fOf(s)) return '没有括号时，左边的 x 要合起来';
      if (mOf(s) === 1 && hOf(s)) return '没有括号时，右边的数要合起来';
      return null;
    },
    // 器材画不画得了：适配器没写 wide 的（比如天平），2026-12-06 放开的写法一律画不了，说清楚是哪一种
    reach: (A, s) => { const w = A.wide ? null : LQ.wideWhy(s); return w ? '这种写法（' + w + '）这一台还摆不出来' : null; },
    diff(s0, s1) {
      const da = s1.a - s0.a, db = s1.b - s0.b, dc = s1.c - s0.c, dd = s1.d - s0.d;
      if (!da && !db && !dc && !dd && kOf(s0) === kOf(s1) && eOf(s0) === eOf(s1) && mOf(s0) === mOf(s1) && fOf(s0) === fOf(s1) && hOf(s0) === hOf(s1)) return null;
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
      if (st.op === 'expand') { const out = [st.f ? xs(st.f) : '', st.e ? String(st.e) : ''].filter(Boolean).join('、'); return (st.side === 'R' ? '右边去括号：' : '去括号：') + neg(st.k) + ' 乘括号里的每一项' + (out ? '，再和 ' + out + ' 合起来' : ''); }
      if (st.op === 'expand-bad') return (st.side === 'R' ? '右边去括号只乘了 ' : '去括号只乘了 ') + (st.xs ? neg(st.b) + '，漏乘 ' + (st.xs < 0 ? '−' + xs(-st.xs) : xs(st.xs)) : 'x，漏乘 ' + neg(st.b));
      return '';
    },
    rule: (st) => (st.op === 'lone' || st.op === 'expand-bad' ? 'balance.lone' : st.op === 'move' ? 'balance.move' : st.op === 'expand' ? 'alg.expand' : 'eq.both-sides'),
  });

  U.Forms = { FORMS, defineForm, adapt, adapterOf, groupOf, join, settle, LQ, norm, canOf };
})(typeof globalThis !== 'undefined' ? globalThis : window);
