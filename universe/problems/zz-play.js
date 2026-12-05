/* 孩子自己动手创作（2026-11-28，F4）：
 *  1. 两道“自己拼公式”的题：在“猜想与反例”上点“✏ 我自己拼”，用积木拼出自己的公式（packs/conjbench.js 的 U.Blocks），系统一行一行对照、找反例。
 *  2. 操场（试验台增强 8）的数据部分 U.Play：孩子挑一个操作台、定一个小目标（让结果等于几 / 找出所有 / 找规律），
 *     目标写成数据 spec = { v:1, type, props, goal:{ kind, port, value, k, x }, sol }，U.Play.make(spec) 做成一道和内置题同构的题
 *     （里程碑、提示、为什么都有），所以自己玩、存进“我的发现”、分享给同学（U.Share.playCode）走的是同一条路。
 *     界面在 js/ui/play.js。
 * 判分：
 *   - 让结果等于几：数据形式的条件 { role:'pg', port, op:'=', value }。
 *   - 找出所有：每次判分时，结果等于目标就把这台的“做法”（不藏起来的属性）记进 run.playSeen；开场那一种不算；第 i 个里程碑 = 找到了 i 种。
 *     一共有几种（2026-11-29）：U.Play.allWays 用随机题“找全”的同一套（U.Quiz.findAll：台上改得到的数，在一段范围里全部真算一遍）数出来，
 *     左边写“找到几种，一共几种，还差几种”，找全了写“找全了”；数不过来（范围太大、算得太慢）就如实说数不过来。
 *   - 找规律：改 x 这个属性试过 3 个不同的数（run.playXs）；左边用积木拼出“结果 = …”（run.playMine，n 代表 x），
 *     系统把 x 从一段范围里一个一个代进去，和这台真算出来的结果对照，全对才算（U.Play.checkRule）。 */
(function (G) {
  'use strict';
  const U = G.U, W = U.World;
  const ROLE = 'pg', KEY = 'universe-play-v1', CAP = 40;

  // ---------- 两道自己拼公式的题（猜想与反例） ----------
  const cj = (props) => () => { const s = W.blank(); const id = W.add(s, 'conjbench', 40, 50, props); s.entities[id].role = 'j'; return s; };
  const ownGood = (min) => (w) => w.some('conjbench', (e) => w.num(e, 'own') === 1 && w.num(e, 'good') === 1 && w.num(e, 'tested') >= min);
  const P = [];
  P.push({
    id: 'own-formula-squares', essence: ['E10', 'E7'], title: '自己拼公式：摆一排正方形要几根小棒', grade: 5, rung: 2, domain: '数与运算', level: 'core', points: ['5.5', '6.7b'],
    topics: ['找规律', '用字母表示数'], alias: ['公式', '自己写', '积木', '小棒', '正方形', '规律'], shelf: ['conjbench'], traps: [], predict: null,
    hook: '1 个正方形 4 根，2 个 7 根，3 个 10 根……先别看上面的公式，点“✏ 我自己拼”，用下面的积木拼出你的公式（n 是正方形的个数），再一个一个试 n。',
    build: cj({ claim: 7, pick: -1, n: 1 }),
    milestones: [
      { id: 'own', say: '用积木拼好一个公式', score: 2, when: (w) => w.some('conjbench', (e) => w.num(e, 'own') === 1), hints: ['点“✏ 我自己拼”。', '先点积木“n”，再点“×”和数。', '比如 n × 4，先试试看。'] },
      { id: 'good', say: '自己拼的公式，试到 10 都对', score: 6, when: ownGood(10), hints: ['看表：每多 1 个正方形，多几根？', '多 3 根；第 1 个是 4 根，比 3 多 1。', '拼 n × 3 + 1，再拖把手试到 10。'] },
    ],
    goal: ['good'],
    why: '第一个正方形要 4 根；后面每一个借用左边那根，只要再加 3 根。所以 n 个正方形是 1 + 3 × n 根，写成 n × 3 + 1。别的写法（3n + 1、1 + n × 3）都是同一个规律。试了 10 个都对是证据，“每个再加 3 根”才是为什么。',
  });
  P.push({
    id: 'own-formula-fix', essence: ['E10', 'E7'], title: '同学拼的公式有反例吗？', grade: 5, rung: 3, domain: '数与运算', level: 'core', points: ['5.5', '6.7b'],
    topics: ['找规律', '反例'], alias: ['公式', '反例', '积木', '小棒'], shelf: ['conjbench'], traps: [], predict: null,
    hook: '同学用积木拼了 n × 2 + 2：1 个正方形 4 根，对了！它总是对吗？点“下一个 n”找反例，再把积木改对。',
    build: cj({ claim: 7, pick: 9, mine: 'n × 2 + 2', n: 1 }),
    milestones: [
      { id: 'cex', say: '找到反例：n = 2 时要 7 根，公式算出 6', score: 3, when: { role: 'j', port: 'cex', op: '=', value: '2' }, hints: ['点“下一个 n”。', 'n = 2：数一数要几根。', '7 根，公式算出 6。'] },
      { id: 'good', say: '改对积木，试到 10 都对', score: 5, when: ownGood(10), hints: ['点“⌫ 退一格”拿掉积木。', '每多一个正方形多 3 根。', '拼成 n × 3 + 1，试到 10。'] },
    ],
    goal: ['good'],
    why: 'n × 2 + 2 在 n = 1 时碰巧对（都是 4），n = 2 就不对了：一个反例就推翻它。每多一个正方形多 3 根，公式里 n 要乘 3：n × 3 + 1。',
  });
  U.problems.push.apply(U.problems, P);

  // ---------- 操场：spec → 题 ----------
  const short = (s) => String(s || '').split(/[（(：:，,]/)[0].trim() || String(s || '');
  // 读数：数的口，不要“1 是，0 否”的开关、先猜、追问这些（不是台上的量）
  const NOISE = /1 是|追问|先猜|猜对|猜了|选了|判断|第几个/;
  const numOuts = (d) => Object.keys(d.outputs || {}).filter((k) => d.outputs[k].kind === 'num' && !NOISE.test(d.outputs[k].label || ''));
  // 短名字：括号、冒号前面那一段；一组里短名字撞了就用全名
  const named = (list) => { const n = {}; list.forEach((x) => { n[x.label] = (n[x.label] || 0) + 1; }); return list.map((x) => (n[x.label] > 1 ? Object.assign(x, { label: x.full }) : x)); };
  const one = (type, props) => { const s = W.blank(); const id = W.add(s, type, 40, 50, props); s.entities[id].role = ROLE; return { s, id }; };
  // 这台在这些属性下，某个口的值（数；没有是 null）
  function read(type, props, port) {
    try { const { s, id } = one(type, props), D = W.evaluate(s), v = D[id] && D[id].out[port]; return v && v.kind === 'num' ? U.Q.num(v.data) : null; } catch (e) { return null; }
  }
  // “做法”的指纹：不藏起来、学生能改的属性
  function wayKey(type, props) {
    const d = U.types[type], o = {};
    for (const k of Object.keys(d.props).sort()) if (!d.props[k].hidden && d.props[k].write !== false && !d.props[k].view) o[k] = props[k];
    return JSON.stringify(o);
  }
  // 找规律：x 从一段范围里取（当前值附近最多 21 个），每个都真算一遍
  function samples(type, props, x, port) {
    const P0 = U.types[type].props[x], lo0 = Number.isFinite(+P0.min) ? +P0.min : 0, hi0 = Number.isFinite(+P0.max) ? +P0.max : lo0 + 20;
    const cur = Number.isFinite(+props[x]) ? +props[x] : lo0, lo = Math.max(lo0, Math.min(cur - 10, hi0 - 20)), hi = Math.min(hi0, lo + 20), out = [];
    for (let v = lo; v <= hi; v++) { const y = read(type, Object.assign({}, props, { [x]: v }), port); if (y !== null) out.push([v, y]); }
    return out;
  }
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  const frac = (v) => { for (let q = 1; q <= 12; q++) { const p = Math.round(v * q); if (near(p / q, v)) return [p, q]; } return null; };
  // 参考规律：y 是 x 的一次或二次式（逐差），写成积木（n 代表 x）；看不出来是 null
  function refRule(pts) {
    if (pts.length < 5) return null;
    const ys = pts.map((p) => p[1]), x0 = pts[0][0];
    if (pts.some((p, i) => p[0] !== x0 + i)) return null;
    if (ys.every((y) => near(y, ys[0]))) return null;   // 不变：没有规律可找
    const d1 = ys.slice(1).map((y, i) => y - ys[i]), d2 = d1.slice(1).map((y, i) => y - d1[i]);
    if (!d2.every((v) => near(v, d2[0]))) return null;
    const a = d2[0] / 2, b = d1[0] - a * (2 * x0 + 1), c = ys[0] - a * x0 * x0 - b * x0;
    const fa = frac(a), fb = frac(b), fc = frac(c); if (!fa || !fb || !fc) return null;
    const term = ([p, q], body) => { const m = Math.abs(p); if (!m) return null; let s = body ? (m === 1 ? body : body + ' × ' + m) : String(m); if (q !== 1) s += ' ÷ ' + q; return [p < 0 ? '−' : '+', s]; };
    const parts = [term(fa, 'n × n'), term(fb, 'n'), term(fc, '')].filter(Boolean);
    let s = parts.map(([sg, t], i) => (i === 0 ? (sg === '−' ? '− ' : '') + t : sg + ' ' + t)).join(' ');
    return s;
  }
  // 孩子拼的规律对不对：所有取样都对才算；第一个对不上的就是反例
  function checkRule(type, props, x, port, mine) {
    const c = U.Blocks.compile(mine); if (!c.fn) return { ok: false, why: c.why };
    const pts = samples(type, props, x, port); if (pts.length < 3) return { ok: false, why: '这台算不出几个结果' };
    for (const [v, y] of pts) { const f = U.Blocks.eval(c.fn, v); if (!U.Blocks.same(f, y)) return { ok: false, cex: { x: v, y, f }, why: 'n = ' + v + ' 时结果是 ' + U.Blocks.fmt(y) + '，你的公式算出 ' + U.Blocks.fmt(f) }; }
    return { ok: true, n: pts.length, from: pts[0][0], to: pts[pts.length - 1][0] };
  }

  const ALLC = {};   // allWays 算过的记下来（同一个目标只算一次）
  const Play = {
    ROLE, KEY,
    KINDS: [
      { id: 'hit', icon: '🎯', name: '让结果等于几', say: '挑一个读数，定一个数，动手让它变成这个数' },
      { id: 'all', icon: '🔍', name: '找出所有', say: '同一个结果，找出好几种不同的做法' },
      { id: 'rule', icon: '📈', name: '找规律', say: '改一个数，看结果怎么跟着变，用积木拼出规律' },
    ],
    // 能在操场玩的操作台：直接在图上动手、至少有一个数的读数
    benches: () => Object.values(U.types).filter((t) => t.bench && !t.hidden && numOuts(t).length).sort((a, b) => (a.grades || [1])[0] - (b.grades || [1])[0] || a.label.localeCompare(b.label)),
    outputs: (type) => named(numOuts(U.types[type]).map((port) => ({ port, label: short(U.types[type].outputs[port].label), full: U.types[type].outputs[port].label }))),
    // 找规律能改的数：整数属性、不藏起来、有范围
    xProps: (type) => { const d = U.types[type]; return named(Object.keys(d.props).filter((k) => { const P = d.props[k]; return P.type === 'int' && !P.hidden && P.write !== false && Number.isFinite(+P.min) && Number.isFinite(+P.max) && +P.max > +P.min; }).map((k) => ({ k, label: short(d.props[k].label), full: d.props[k].label }))); },
    defaults: (type) => U.defaultProps(U.types[type], {}),
    read, wayKey, samples, refRule, checkRule,
    // 找出所有：范围里一共有几种做法 { n, keys（做法的指纹）, range（写给孩子看的范围）}；开场那一种不算（和判分一样）；数不过来是 null
    allWays(spec) {
      const g = spec && spec.goal; if (!g || g.kind !== 'all' || !U.types[spec.type] || !U.Quiz || !U.Quiz.findAll) return null;
      const id = Play.id(spec); if (id in ALLC) return ALLC[id];
      const base = U.defaultProps(U.types[spec.type], spec.props || {}), startKey = wayKey(spec.type, base);
      let r = null; try { r = U.Quiz.findAll(spec.type, base, g.port, g.value); } catch (e) { r = null; }
      let out = null;
      if (r) {
        const keys = {}; for (const h of r.hits) { const k = wayKey(spec.type, Object.assign({}, base, h)); if (k !== startKey) keys[k] = 1; }
        out = { n: Object.keys(keys).length, keys, range: r.keys.map((x) => '「' + short(x.name) + '」' + x.lo + ' 到 ' + x.hi).join('、') };
      }
      return (ALLC[id] = out);
    },
    // 已经找到的（run.playSeen）里，有几种在范围里：找全看这个
    allFound(spec, seen) { const A = Play.allWays(spec), ks = Object.keys(seen || {}); return { A, got: A ? ks.filter((k) => A.keys[k]).length : ks.length, all: ks.length }; },
    // 找规律：这两个之间有没有积木拼得出的规律（一次或二次）
    ruleFor: (type, props, x, port) => refRule(samples(type, props, x, port)),
    outLabel: (type, port) => short(((U.types[type] || {}).outputs || {})[port] ? U.types[type].outputs[port].label : port),
    propLabel: (type, k) => short(((U.types[type] || {}).props || {})[k] ? U.types[type].props[k].label : k),
    title(spec) {
      const g = spec.goal, t = U.types[spec.type], y = Play.outLabel(spec.type, g.port);
      const body = g.kind === 'hit' ? '让「' + y + '」等于 ' + g.value : g.kind === 'all' ? '找出 ' + g.k + ' 种办法，让「' + y + '」等于 ' + g.value : '找规律：「' + Play.propLabel(spec.type, g.x) + '」和「' + y + '」';
      return (spec.title ? spec.title + '：' : '') + body + '（' + (t ? t.label : spec.type) + '）';
    },
    // 检查一个 spec 能不能做成题（分享码打开时也查）
    valid(spec) {
      if (!spec || spec.v !== 1 || !U.types[spec.type] || !spec.goal) return '不是操场的题';
      const g = spec.goal, outs = numOuts(U.types[spec.type]);
      if (!outs.includes(g.port)) return '这台没有这个读数';
      if (g.kind === 'hit' || g.kind === 'all') { if (!Number.isFinite(+g.value)) return '目标不是一个数'; if (g.kind === 'all' && !(g.k >= 2 && g.k <= 6)) return '“找出所有”要找 2 到 6 种'; return ''; }
      if (g.kind === 'rule') { if (!Play.xProps(spec.type).some((p) => p.k === g.x)) return '这台没有这个能改的数'; return ''; }
      return '不认识的目标';
    },
    id: (spec) => { let h = 0; for (const c of JSON.stringify({ t: spec.type, p: spec.props, g: spec.goal, n: spec.title || '' })) h = (h * 31 + c.charCodeAt(0)) | 0; return 'play-' + Math.abs(h).toString(36); },
    make(spec) {
      const why0 = Play.valid(spec); if (why0) throw new Error(why0);
      const g = spec.goal, type = spec.type, t = U.types[type], y = Play.outLabel(type, g.port), v = String(g.value), props = Object.assign({}, spec.props || {});
      const build = () => one(type, props).s;
      const startKey = wayKey(type, U.defaultProps(t, props));
      const solSay = spec.sol ? Play.solSay(spec) : '';
      let milestones, hook, why, predict = null;
      if (g.kind === 'hit') {
        hook = '在「' + t.label + '」上动手，让「' + y + '」变成 ' + v + '。';
        milestones = [{ id: 'hit', say: '让「' + y + '」等于 ' + v, score: 6, when: { role: ROLE, port: g.port, op: '=', value: v }, hints: ['看看「' + y + '」现在是几，离 ' + v + ' 还差多少。', '改一改台上的数，看「' + y + '」怎么变。', solSay || '一点一点调，盯着「' + y + '」。'] }];
        why = '这是自己定的目标：让「' + y + '」等于 ' + v + '。做到了，想一想：还有别的做法吗？';
      } else if (g.kind === 'all') {
        const k = +g.k;
        hook = '同一个结果 ' + v + '，在「' + t.label + '」上能有几种不同的做法？找出 ' + k + ' 种：每找到一种，左边亮一步。';
        milestones = [];
        for (let i = 1; i <= k; i++) {
          milestones.push({ id: 'w' + i, say: '第 ' + i + ' 种办法：「' + y + '」等于 ' + v, score: 2, when: (w) => {
            const run = w.run || {}, e = w.byRole(ROLE); if (!e) return false;
            const seen = run.playSeen || (run.playSeen = {}), q = w.q(e, g.port);
            if (q && U.Q.eq(q, U.Q.parse(v))) { const key = wayKey(type, w.props(e)); if (key !== startKey) seen[key] = 1; }
            return Object.keys(seen).length >= i;
          }, hints: ['先做出一种：让「' + y + '」等于 ' + v + '。', '换一种做法：改别的数，结果还是 ' + v + '。', solSay || '有条理地一个一个试，就不会漏。'] });
        }
        why = '同一个结果可以有好几种做法。有条理地找（从小到大一个一个试），才知道是不是找全了。';
      } else {
        const xl = Play.propLabel(type, g.x), ref = Play.ruleFor(type, props, g.x, g.port);
        hook = '改「' + xl + '」，看「' + y + '」怎么跟着变。在左边用积木拼出规律：「' + y + '」= ……（n 代表「' + xl + '」）。';
        milestones = [
          { id: 'try', say: '改「' + xl + '」，试 3 个不同的数', score: 2, when: (w) => { const run = w.run || {}, e = w.byRole(ROLE); if (!e) return false; const xs = run.playXs || (run.playXs = {}); xs[String(w.props(e)[g.x])] = 1; return Object.keys(xs).length >= 3; }, hints: ['在台上改「' + xl + '」。', '每改一次，看「' + y + '」是几。', '至少试 3 个不同的数。'] },
          { id: 'rule', say: '拼出规律，代进去都对', score: 6, when: (w) => { const run = w.run || {}, e = w.byRole(ROLE); if (!e || !run.playMine) return false; const key = run.playMine + '|' + JSON.stringify(w.props(e)), c = run.playRule || (run.playRule = {}); if (!(key in c)) c[key] = checkRule(type, w.props(e), g.x, g.port, run.playMine).ok; return c[key]; },
            hints: ['把试过的排成一排：「' + xl + '」每多 1，「' + y + '」多几？', '用积木：n 是「' + xl + '」，拼出「' + y + '」怎么算。', ref ? '可以这样拼：' + ref : (solSay || '先拼一个，看哪一行对不上。')] },
        ];
        // 先猜再动手：「x」多 1，结果跟着变大、变小还是不变（从开场的数真算出来）
        const x0 = Number(U.defaultProps(t, props)[g.x]), y0 = read(type, props, g.port), y1 = read(type, Object.assign({}, props, { [g.x]: x0 + 1 }), g.port), y2 = read(type, Object.assign({}, props, { [g.x]: x0 - 1 }), g.port);
        const dir = y0 !== null && y1 !== null ? (y1 > y0 ? 'up' : y1 < y0 ? 'down' : 'same') : y0 !== null && y2 !== null ? (y2 < y0 ? 'up' : y2 > y0 ? 'down' : 'same') : null;
        if (dir) predict = { q: '动手之前先猜：「' + xl + '」多 1，「' + y + '」会怎样？', options: [{ v: 'up', label: '跟着变大' }, { v: 'down', label: '反而变小' }, { v: 'same', label: '不变' }], answer: dir };
        if (predict) { const al = predict.options.find((o) => o.v === dir).label; predict.reveal = () => ({ v: dir, label: al }); }
        why = '规律是“对所有的数都成立”的说法：试过的都对是证据，再想一想“为什么每次都这样”。' + (ref ? '一种写法：「' + y + '」= ' + ref + '（n 是「' + xl + '」）。' : '');
      }
      return {
        id: Play.id(spec), custom: true, play: spec, title: Play.title(spec), grade: (t.grades || [1])[0], domain: '🛝 操场', essence: (t.essence || ['E1']).slice(0, 2),
        points: [], topics: ['自己定的目标'], alias: [], hook, shelf: [type], build, predict, milestones, traps: [], goal: [milestones[milestones.length - 1].id], why, ref: [],
      };
    },
    // 做到的那一种（sol）说成一句提示：改了哪些数 / 拼的公式
    solSay(spec) {
      const s = spec.sol; if (!s) return '';
      if (typeof s === 'string') return '出题的同学拼的是：' + s;
      const t = U.types[spec.type], base = U.defaultProps(t, spec.props || {}), ch = Object.keys(s).filter((k) => t.props[k] && !t.props[k].hidden && String(s[k]) !== String(base[k]));
      return ch.length ? '出题的同学是这样做到的：' + ch.map((k) => '「' + short(t.props[k].label) + '」是 ' + s[k]).join('，') : '';
    },
    // ---------- 存下来：玩过的目标（刷新以后题还在，接着做也找得到） ----------
    list() { try { const a = JSON.parse(G.localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } },
    saveAll(a) { try { G.localStorage.setItem(KEY, JSON.stringify(a.slice(-CAP))); } catch (e) { /* 存不下就只在这一页里 */ } },
    // 登记一道题（同一个 spec 只登记一次）；remember 为真时存进本机
    add(spec, remember) {
      const p = Play.make(spec), old = U.problems.findIndex((x) => x.id === p.id);
      if (old >= 0) U.problems.splice(old, 1, p); else U.problems.push(p);
      if (remember) { const a = Play.list().filter((x) => Play.id(x) !== p.id); a.push(spec); Play.saveAll(a); }
      return p;
    },
    remove(id) { Play.saveAll(Play.list().filter((x) => Play.id(x) !== id)); const i = U.problems.findIndex((p) => p.id === id); if (i >= 0) U.problems.splice(i, 1); },
    loadAll() { for (const s of Play.list()) { try { Play.add(s, false); } catch (e) { /* 坏的跳过 */ } } },
  };
  U.Play = Play;
})(typeof globalThis !== 'undefined' ? globalThis : window);
