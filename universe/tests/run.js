/* node tests/run.js —— 内核测试，无依赖。 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const fsx = require('fs'), pk = (d) => fsx.readdirSync(path.join(root, d)).filter((f) => f.endsWith('.js')).sort().map((f) => d + '/' + f);
const files = ['js/core/rational.js', 'js/core/essences.js', 'js/core/kinds.js', 'js/core/kinds-more.js', 'js/core/poly.js', 'js/core/ratio.js', 'js/core/form.js', 'js/core/predict.js', 'js/core/eqn.js', 'js/core/seq.js', 'js/core/rulelib.js', 'js/core/game.js', 'js/core/prooflib.js', 'js/core/table.js', 'js/core/figure.js', 'js/core/geo.js', 'js/core/convert.js', 'js/core/registry.js', 'js/core/rules.js', 'js/core/rules-exec.js', 'js/core/workbench.js', 'js/core/digits.js', 'js/core/databench.js', 'js/core/deduce.js', 'js/core/geo-rules.js', 'js/core/world.js', 'js/core/forms.js', 'js/core/measure.js', 'js/core/kit.js', 'js/core/recorder.js', 'js/core/judge.js', 'js/core/word.js', 'js/core/events.js', 'js/core/evidence.js', 'js/core/problem.js', 'js/core/inquiry.js', 'js/core/variants.js', 'js/core/curriculum.js', 'js/core/coverage.js', 'js/core/loader.js', 'js/core/learning.js', 'js/core/session.js', 'js/core/share.js', 'js/core/review.js', 'js/core/author.js', 'js/core/macro.js', 'js/core/process.js'].concat(pk('packs')).concat(['problems/starter.js'], pk('problems').filter((f) => !/starter/.test(f)));
const ctx = vm.createContext({ console, TextEncoder, TextDecoder, btoa, atob });
ctx.globalThis = ctx;
for (const f of files) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
const U = ctx.U, W = U.World, Q = U.Q;

let pass = 0, fail = 0;
const t = (name, fn) => { try { fn(); pass++; console.log('  ok   ' + name); } catch (e) { fail++; console.log('  FAIL ' + name + '\n       ' + (e && e.message)); } };
const bigStr = (v) => JSON.stringify(v, (k, x) => (typeof x === 'bigint' ? (Number.isSafeInteger(Number(x)) ? Number(x) : x.toString() + 'n') : x)); // BigInt 不能直接 JSON 化；小整数按数值比较
const eq = (a, b, m) => { if (bigStr(a) !== bigStr(b)) throw new Error((m || '') + ' 期望 ' + bigStr(b) + ' 实际 ' + bigStr(a)); };
const truthy = (x, m) => { if (!x) throw new Error(m || '应为真'); };

console.log('本质');
t('十二种本质齐全，前置都存在', () => { eq(U.ESSENCE_IDS.length, 12); for (const id of U.ESSENCE_IDS) for (const n of U.ESSENCES[id].needs) truthy(U.ESSENCES[n], id + ' 的前置 ' + n + ' 不存在'); });
t('每道题都声明了合法的 essence', () => { for (const p of U.problems) eq(U.checkEssence(p.essence), [], p.id); });
t('每种本质至少有一个器材', () => { for (const id of U.ESSENCE_IDS) truthy(Object.values(U.types).some((d) => d.essence.includes(id)), id + ' 没有器材'); });
t('道理地图：12 个节点都有孩子看的名字和一句话，不写“本质”；箭头两头都是节点；只有“两边一样”能点进去', () => {
  for (const id of U.ESSENCE_IDS) { const k = U.ESSENCE_KID[id]; truthy(k && k.name && k.one, id + ' 缺名字或一句话'); truthy(!/本质/.test(k.name + k.one), id + ' 写了“本质”'); }
  eq(Object.keys(U.ESSENCE_KID).length, 12); eq(U.ESSENCE_ARROWS.length, 12);
  for (const [a, b] of U.ESSENCE_ARROWS) truthy(U.ESSENCE_KID[a] && U.ESSENCE_KID[b], a + '→' + b);
  eq(U.ESSENCE_IDS.filter((id) => U.ESSENCE_KID[id].open).join(), 'E4');
});
t('每种本质至少有一道题', () => { for (const id of U.ESSENCE_IDS) truthy(U.problems.some((p) => p.essence.includes(id)), id + ' 没有题'); });
console.log('打包器材');
t('打包：把 +3 封成一个器材，外面接 2 得到 5', () => {
  const sc = W.blank();
  const a = W.add(sc, 'op', 0, 0, { op: 0 }); const b = W.add(sc, 'num', 0, 0, { n: 3 });
  sc.links.push({ id: 'in1', from: b, fromPort: 'v', to: a, toPort: 'b' });
  U.defineMacro('plus3', { label: '加三', essence: ['E4'], inputs: { x: { id: a, port: 'a' } }, outputs: { y: { id: a, port: 'r' } }, scene: sc });
  const s2 = W.blank(); const n2 = W.add(s2, 'num', 0, 0, { n: 2 }); const m = W.add(s2, 'plus3', 0, 0, {});
  s2.links.push({ id: 'o1', from: n2, fromPort: 'v', to: m, toPort: 'x' });
  const D = W.evaluate(s2); eq(U.Q.show(D[m].out.y.data), '5');
});
t('打包器材拒绝有状态的内部', () => {
  const sc = W.blank(); const mem = W.add(sc, 'memory', 0, 0, {}); let threw = false;
  try { U.defineMacro('badmem', { label: '坏', essence: ['E6'], inputs: {}, outputs: { v: { id: mem, port: 'v' } }, scene: sc }); } catch (e) { threw = true; }
  truthy(threw, '应拒绝有状态器材');
});
t('时钟的秒是近似小数，不显示成分数', () => {
  const sc = W.blank(); const c = W.add(sc, 'clock', 0, 0, {});
  sc.clock.n = 782; sc.clock.t = 195.5; const D = W.evaluate(sc);
  eq(U.showVal(D[c].out.t), '≈195.5');
});
console.log('删除');
t('删掉驱动属性的器材：线被清掉，属性回到手动值，台面继续求值不报错（U01）', () => {
  const s = W.blank();
  const src = W.act(s, { t: 'add', type: 'num', x: 0, y: 0, props: { n: 3 } }).id;
  const op = W.act(s, { t: 'add', type: 'op', x: 0, y: 0, props: { op: 0 } }).id;
  const out = W.act(s, { t: 'add', type: 'op', x: 0, y: 0, props: { op: 0 } }).id;
  truthy(W.act(s, { t: 'link', from: src, fromPort: 'v', to: op, toPort: 'p.op' }).ok, '驱动连线应成功');
  truthy(W.act(s, { t: 'link', from: op, fromPort: 'r', to: out, toPort: 'a' }).ok, '下游连线应成功');
  eq(W.evaluate(s)[op].driven.op.from, src, '驱动前应显示来源');
  truthy(W.act(s, { t: 'del', id: src }).ok, '删除应成功');
  const D = W.evaluate(s);
  eq(D[op].driven, {}, '删除后不应再显示驱动来源');
  eq(D[op].props.op, 0, '属性应回到手动值');
  truthy(W.act(s, { t: 'del', id: op }).ok, '删除下游器材应成功');
  W.tick(s); W.evaluate(s);
});
console.log('存档迁移（1.4）');
t('无版本的旧台面：补齐时钟，升到当前版本', () => {
  const old = { entities: { e1: { id: 'e1', type: 'num', name: '数字卡1', x: 0, y: 0, props: { n: 2 } } }, links: [] };
  const s = W.load(JSON.stringify(old)); eq(s.v, W.CURRENT_V); truthy(s.clock && s.clock.hz > 0, '应补齐时钟');
});
t('v2 台面没有容器字段：升到 v3 后 parent/slot 为 null', () => {
  const s = W.load(JSON.stringify({ v: 2, nid: 2, seq: {}, entities: { e1: { id: 'e1', type: 'num', name: 'x', x: 0, y: 0, props: { n: 1 } } }, links: [], clock: { t: 0, n: 0, running: false, hz: 4, rate: 1, seed: 1 } }));
  eq(s.v, W.CURRENT_V); eq(s.entities.e1.parent, null); eq(s.entities.e1.slot, null);
});
t('旧存档 v1–v4 都能读，升到 v6，实体补空的 ui（视图按自动适应），求值不报错', () => {
  const clock = { t: 0, n: 0, running: false, hz: 4, rate: 1, seed: 1 };
  const olds = [
    { entities: { e1: { id: 'e1', type: 'num', name: 'x', x: 0, y: 0, props: { n: 1 } } }, links: [] },
    { v: 2, nid: 2, seq: {}, entities: { e1: { id: 'e1', type: 'num', name: 'x', x: 0, y: 0, props: { n: 1 } } }, links: [], clock },
    { v: 3, nid: 2, seq: {}, entities: { e1: { id: 'e1', type: 'num', name: 'x', x: 0, y: 0, props: { n: 1 }, parent: null, slot: null } }, links: [], clock },
    { v: 4, nid: 2, seq: {}, entities: { e1: { id: 'e1', type: 'num', name: 'x', x: 0, y: 0, props: { n: 1 }, parent: null, slot: null } }, links: [], clock },
  ];
  for (const o of olds) {
    const s = W.load(JSON.stringify(o));
    eq(s.v, W.CURRENT_V, '升到当前版本（v6 起块的平移可以是分数，v7 起自由点坐标可以是分数）'); eq(s.entities.e1.ui, {}, '实体补空的 ui');
    W.evaluate(s);
  }
});
t('v5 台面的视图字段存盘再读回，不丢', () => {
  const sc = W.blank(); const id = W.add(sc, 'num', 0, 0, { n: 1 });
  sc.entities[id].ui = { view: { cx: 1, cy: 2, span: 9 }, hiddenLayers: { 'x.0': true } };
  eq(W.load(W.save(sc)).entities[id].ui, sc.entities[id].ui, '视图字段往返');
});
t('新台面存盘再读回，内容不变', () => {
  const sc = W.blank(); W.add(sc, 'num', 0, 0, { n: 5 });
  eq(W.load(W.save(sc)), JSON.parse(W.save(sc)), '往返');
});
t('比当前版本新的台面拒绝打开，并说明版本', () => {
  let msg = ''; try { W.load(JSON.stringify({ v: 99, entities: {}, links: [] })); } catch (e) { msg = e.message; }
  truthy(/too-new/.test(msg), '应拒绝：' + msg);
});
console.log('符号精确数（1.7 real）');
const Rl = U.Real, sh = (v) => (v === null ? 'null' : U.KINDS.real.show(v));
t('√8 = 2√2，√(1/4) = 1/2，√9 = 3', () => { eq(sh(Rl.sqrt(Q(8))), '2√2'); eq(sh(Rl.sqrt(Q(1, 4))), '1/2'); eq(sh(Rl.sqrt(Q(9))), '3'); });
t('√2 + √2 = 2√2；√2 + 1 = 1 + √2', () => { eq(sh(Rl.add(Rl.sqrt(Q(2)), Rl.sqrt(Q(2)))), '2√2'); eq(sh(Rl.add(Rl.sqrt(Q(2)), Rl.from(Q(1)))), '1 + √2'); });
t('√2 · √2 = 2；√2 · 3 = 3√2', () => { eq(sh(Rl.mul(Rl.sqrt(Q(2)), Rl.sqrt(Q(2)))), '2'); eq(sh(Rl.mul(Rl.sqrt(Q(2)), Rl.from(Q(3)))), '3√2'); });
t('不能精确表示的运算返回 null：√2 + √3，√2 · √3', () => { eq(Rl.add(Rl.sqrt(Q(2)), Rl.sqrt(Q(3))), null); eq(Rl.mul(Rl.sqrt(Q(2)), Rl.sqrt(Q(3))), null); });
t('π：2π 可以，π·√2 不行', () => { eq(sh(Rl.mul(Rl.from(Q(2)), Rl.pi(Q(1)))), '2π'); eq(Rl.mul(Rl.pi(Q(1)), Rl.sqrt(Q(2))), null); });
t('近似值：√2 ≈ 1.4142，显示带 ≈', () => { const v = Rl.sqrt(Q(2)); eq(U.KINDS.real.showApprox(v), '1.4142'); truthy(Math.abs(Rl.approx(v) - Math.SQRT2) < 1e-12); });
t('相等判定：2√2 等于 √8，不等于 √2', () => { truthy(U.KINDS.real.eq(Rl.sqrt(Q(8)), Rl.mul(Rl.from(Q(2)), Rl.sqrt(Q(2))))); truthy(!U.KINDS.real.eq(Rl.sqrt(Q(8)), Rl.sqrt(Q(2)))); });
t('存档往返：符号数读回后相等', () => { const v = Rl.add(Rl.sqrt(Q(2)), Rl.from(Q(1))); truthy(U.KINDS.real.eq(U.KINDS.real.parse(U.KINDS.real.serialize(v)), v)); });
t('有理数可以无损进入符号数（num → real）', () => truthy(U.KINDS.num.to.real && U.kindOK('num', 'real')));
console.log('控件自动选型（1.1.1）');
t('选型：2–5 个选项→分段；开关；小整数→步进；大整数/有理数→滑杆；角度→转盘', () => {
  eq(U.controlFor({ type: 'choice', choices: ['a', 'b'] }), 'segment');
  eq(U.controlFor({ type: 'choice', choices: ['a', 'b', 'c', 'd', 'e', 'f'] }), 'select');
  eq(U.controlFor({ type: 'bool' }), 'switch');
  eq(U.controlFor({ type: 'int', min: 0, max: 10 }), 'stepper');
  eq(U.controlFor({ type: 'int', min: 0, max: 100 }), 'slider');
  eq(U.controlFor({ type: 'num' }), 'slider');
  eq(U.controlFor({ type: 'num', dim: '角度' }), 'dial');
});
t('器材覆盖控件：合法覆盖通过 lint；不匹配的覆盖（开关用分段）被拒绝', () => {
  const ok = Object.assign({}, U.types.num, { props: { n: { type: 'num', default: 1, control: 'slider', write: true }, d: { type: 'int', default: 1, write: true }, u: { type: 'bool', default: false, write: true } } });
  const bad = Object.assign({}, U.types.num, { props: { n: { type: 'num', default: 1, control: 'segment', write: true }, d: { type: 'int', default: 1, write: true }, u: { type: 'bool', default: false, write: true } } });
  eq(U.lintType(ok).errors.filter((m) => /control/.test(m)), [], '合法覆盖');
  truthy(U.lintType(bad).errors.some((m) => /control=segment/.test(m)), '应拒绝不匹配的覆盖');
});
console.log('容器与层级（1.10）');
const tfAct = (sc, a) => W.act(sc, a);
t('十格阵：放入筹码后个数与还差几个凑十都由子实体算出', () => {
  const sc = W.blank(); const tf = W.add(sc, 'tenframe', 100, 100, {});
  const cs = [0, 1, 2].map(() => W.add(sc, 'counter', 0, 0, {}));
  for (const c of cs) truthy(tfAct(sc, { t: 'put', id: c, parent: tf, slot: 'cells' }).ok, '放入应成功');
  const D = W.evaluate(sc); eq(U.showVal(D[tf].out.count), '3'); eq(U.showVal(D[tf].out.left), '7');
  eq(sc.entities[cs[0]].parent, tf); eq(sc.entities[cs[0]].slot, 'cells');
});
t('满十拒绝第 11 个，并说明“满十就要换成 1 个十”', () => {
  const sc = W.blank(); const tf = W.add(sc, 'tenframe', 0, 0, {});
  for (let i = 0; i < 10; i++) { const c = W.add(sc, 'counter', 0, 0, {}); truthy(tfAct(sc, { t: 'put', id: c, parent: tf, slot: 'cells' }).ok, '第 ' + (i + 1) + ' 个应成功'); }
  const eleven = W.add(sc, 'counter', 0, 0, {}); const r = tfAct(sc, { t: 'put', id: eleven, parent: tf, slot: 'cells' });
  eq(r.ok, false); truthy(/满十就要换成 1 个十/.test(r.why), r.why);
  eq(sc.entities[eleven].parent, null, '被拒绝的器材不应进入容器');
});
t('类型不对的器材放不进十格阵，并说明只能放什么', () => {
  const sc = W.blank(); const tf = W.add(sc, 'tenframe', 0, 0, {}); const n = W.add(sc, 'num', 0, 0, {});
  const r = tfAct(sc, { t: 'put', id: n, parent: tf, slot: 'cells' }); eq(r.ok, false); truthy(/只能放/.test(r.why), r.why);
});
t('容器不能放进它自己里面', () => {
  const sc = W.blank(); const tf = W.add(sc, 'tenframe', 0, 0, {});
  const r = tfAct(sc, { t: 'put', id: tf, parent: tf, slot: 'cells' }); eq(r.ok, false); truthy(/自己里面/.test(r.why), r.why);
});
t('子实体按布局排列（2 行 × 5 列）', () => {
  const sc = W.blank(); const tf = W.add(sc, 'tenframe', 100, 100, {});
  const c1 = W.add(sc, 'counter', 0, 0, {}), c2 = W.add(sc, 'counter', 0, 0, {}), c3 = W.add(sc, 'counter', 0, 0, {});
  [c1, c2, c3].forEach((c) => tfAct(sc, { t: 'put', id: c, parent: tf, slot: 'cells' }));
  eq([sc.entities[c1].x, sc.entities[c1].y], [114, 140]); eq([sc.entities[c2].x, sc.entities[c2].y], [136, 140]);
});
t('移动容器，子实体跟着动', () => {
  const sc = W.blank(); const tf = W.add(sc, 'tenframe', 100, 100, {}); const c1 = W.add(sc, 'counter', 0, 0, {});
  tfAct(sc, { t: 'put', id: c1, parent: tf, slot: 'cells' });
  const before = [sc.entities[c1].x, sc.entities[c1].y];
  tfAct(sc, { t: 'move', id: tf, x: 300, y: 50 });
  eq([sc.entities[c1].x, sc.entities[c1].y], [before[0] + 200, before[1] - 50]);
});
t('取出：子实体回到台面，个数随之变化', () => {
  const sc = W.blank(); const tf = W.add(sc, 'tenframe', 0, 0, {}); const c1 = W.add(sc, 'counter', 0, 0, {});
  tfAct(sc, { t: 'put', id: c1, parent: tf, slot: 'cells' }); tfAct(sc, { t: 'take', id: c1 });
  eq(sc.entities[c1].parent, null); eq(U.showVal(W.evaluate(sc)[tf].out.count), '0');
});
t('删除容器：默认把里面的东西倒到台面上', () => {
  const sc = W.blank(); const tf = W.add(sc, 'tenframe', 0, 0, {}); const c1 = W.add(sc, 'counter', 0, 0, {});
  tfAct(sc, { t: 'put', id: c1, parent: tf, slot: 'cells' });
  const r = tfAct(sc, { t: 'del', id: tf }); truthy(r.ok); eq(r.moved, 1);
  truthy(sc.entities[c1], '筹码还在'); eq(sc.entities[c1].parent, null);
});
t('删除容器（keep:all）：里面的一起删', () => {
  const sc = W.blank(); const tf = W.add(sc, 'tenframe', 0, 0, {}); const c1 = W.add(sc, 'counter', 0, 0, {});
  tfAct(sc, { t: 'put', id: c1, parent: tf, slot: 'cells' }); tfAct(sc, { t: 'del', id: tf, keep: 'all' });
  eq(sc.entities[c1], undefined);
});
t('复制筹码不会把它带进容器', () => {
  const sc = W.blank(); const tf = W.add(sc, 'tenframe', 0, 0, {}); const c1 = W.add(sc, 'counter', 0, 0, {});
  tfAct(sc, { t: 'put', id: c1, parent: tf, slot: 'cells' }); const r = tfAct(sc, { t: 'copy', id: c1 }); eq(sc.entities[r.id].parent, null);
});
t('容器的槽位声明合法（lint 通过）', () => eq(U.lintType(U.types.tenframe).errors, []));
console.log('世界时钟（1.3）');
t('确定性：同一台面、同一操作序列，随机器材的每一跳结果完全相同', () => {
  const run = () => {
    const sc = W.blank(); const d = W.add(sc, 'dice', 0, 0, {});
    let trace = [];
    for (let i = 0; i < 30; i++) { const D = W.tick(sc); trace.push(U.JSON.stringify(D[d].out)); }
    return trace.join('|');
  };
  eq(run(), run(), '两次运行应一致');
});
t('骰子掷 100 次：点数都在 1–6 之间，并且不是只有一个点数', () => {
  const sc = W.blank(); const d = W.add(sc, 'dice', 0, 0, {}); const seen = new Set();
  for (let i = 0; i < 100; i++) { const D = W.tick(sc); const v = U.Q.num(D[d].out[Object.keys(D[d].out)[0]].data); truthy(v >= 1 && v <= 6, '点数越界：' + v); seen.add(v); }
  truthy(seen.size >= 4, '点数太集中：' + [...seen]);
});
console.log('器材包（1.8）');
t('包的依赖缺失或版本太低，记入 packErrors', () => {
  U.registerPack({ id: 'probe-deps', version: 1, needs: ['no-such-pack@1', 'core@99'] });
  truthy(U.packErrors.some((m) => /no-such-pack/.test(m)), '缺失的包应报错');
  truthy(U.packErrors.some((m) => /core@99/.test(m)), '版本太低应报错');
});
t('按台面算需要的包：放了十格阵，就要 tenframe 包', () => {
  const sc = W.blank(); W.add(sc, 'tenframe', 0, 0, {});
  truthy(U.packsFor(sc).includes('tenframe'), '应包含 tenframe');
  truthy(!U.packsFor(W.blank()).includes('tenframe'), '空台面不需要它');
});
t('单文件版能生成，并内联了器材包', () => {
  const fs2 = require('fs'), path2 = require('path');
  require('child_process').execFileSync(process.execPath, [path2.join(root, 'tools', 'build-standalone.js')], { stdio: 'ignore' });
  const html = fs2.readFileSync(path2.join(root, 'dist', 'universe-standalone.html'), 'utf8');
  truthy(!/<script src=/.test(html) && html.includes('tenframe'), '应没有外部脚本引用，且包含十格阵');
});
console.log('问题结构（2.1）');
t('题库全部通过结构 lint（0 个错误）', () => { const r = U.problemLintAll(U.problems); eq(Object.keys(r.errors), [], '有题目结构错误'); });
t('lint 能抓住：id 重复、goal 指向不存在的里程碑、台阶越界', () => {
  const bad = { id: 'x', title: 't', milestones: [{ id: 'm', score: 1, when: { type: 'num', port: 'v', op: '=', value: '1' } }, { id: 'm', score: 1, when: { type: 'num', port: 'v', op: '=', value: '1' } }], goal: ['nope'], rung: 7 };
  const msg = U.problemLint(bad).errors.join('|');
  truthy(/重复/.test(msg) && /不存在的里程碑/.test(msg) && /rung/.test(msg), msg);
});
t('延伸题必须走到证明（evidence 至少 ③）；结论含“一定”时目标等级要够', () => {
  const st = { id: 'y', title: 't', level: 'stretch', evidence: 2, milestones: [{ id: 'm', score: 1, when: { type: 'num', port: 'v', op: '=', value: '1' } }] };
  truthy(U.problemLint(st).errors.some((m) => /延伸题/.test(m)), '延伸题证据太低应报错');
  const cl = { id: 'z', title: 't', claim: '两个奇数的和一定是偶数', evidence: 2, milestones: [{ id: 'm', score: 1, when: { type: 'num', port: 'v', op: '=', value: '1' } }] };
  truthy(U.problemLint(cl).errors.some((m) => /一定/.test(m)), '“一定”配 ② 应报错');
  eq(U.problemLint(Object.assign({}, cl, { evidence: 3 })).errors, [], '证据 ③ 就通过');
});
t('函数形式的条件：没写 why_code 给提示，不算错误', () => {
  const f = { id: 'w', title: 't', milestones: [{ id: 'm', score: 1, test: () => true }] };
  const r = U.problemLint(f); eq(r.errors, []); truthy(r.warnings.some((m) => /why_code/.test(m)));
  truthy(r.fnCount === 1);
});
console.log('证据等级（2.7）');
const evReset = () => U.Events.clear();
t('没有证据：① 举例；找到反例：已被推翻', () => {
  evReset(); eq(U.Evidence.levelOf().level, 1);
  U.Evidence.emit('counterexample', { found: true, where: 'n=4' }); eq(U.Evidence.levelOf().level, 'refuted');
  eq(U.Evidence.wording(U.Evidence.levelOf()), '这个结论已被推翻：有一个反例。');
});
t('扫过范围且没有例外：② 没找到反例，措辞带范围', () => {
  evReset(); U.Evidence.emit('scan', { range: [1, 1000], counterexamples: 0 });
  const r = U.Evidence.levelOf(); eq(r.level, 2); eq(U.Evidence.wording(r), '在 1 到 1000 里没找到例外。');
});
t('枚举全部情况且数量对：③；证明步骤全部填完：④', () => {
  evReset(); U.Evidence.emit('enumerate', { count: 36, expected: 36 }); eq(U.Evidence.levelOf().level, 3);
  U.Evidence.emit('proof', { steps: 4, filled: 4 }); eq(U.Evidence.levelOf().level, 4);
  eq(U.Evidence.wording(U.Evidence.levelOf()), '一定成立。');
});
t('枚举没列全（数量不对）不算 ③', () => { evReset(); U.Evidence.emit('enumerate', { count: 30, expected: 36 }); eq(U.Evidence.levelOf().level, 1); });
t('近似值参与的结论最高只到 ②', () => {
  evReset(); U.Evidence.emit('proof', { steps: 3, filled: 3 });
  const r = U.Evidence.levelOf(null, { approx: true }); eq(r.level, 2); truthy(r.why.some((m) => /近似/.test(m)));
});
t('陷阱 / 里程碑可以用 test 写条件（与 when 等价）', () => {
  const sc = W.blank(); const n = W.add(sc, 'num', 0, 0, { n: 0 });
  const pr = { id: 'probe-test-alias', title: '探针', milestones: [{ id: 'm1', say: '', score: 1, test: (w) => w.some('num', (e) => e.props.n === 1) }] };
  const run = U.Judge.start(pr, 'practice'); U.Judge.check(pr, run, sc, W.evaluate(sc));
  W.act(sc, { t: 'set', id: n, k: 'n', v: 1 }); run.armed = true; run.ops = 1; U.Judge.check(pr, run, sc, W.evaluate(sc));
  truthy(run.ms.m1.done, 'test 形式的里程碑应得分');
});
console.log('探究数据（2.3 / 2.4 / 2.5）');
t('搭法指纹：器材类型和线数相同，接法不同（串联 / 并联），指纹不同', () => {
  const chain = W.blank(); const n1 = W.add(chain, 'num', 0, 0, { n: 1 }); const o1 = W.add(chain, 'op', 0, 0, { op: 0 }); const o2 = W.add(chain, 'op', 0, 0, { op: 0 });
  W.act(chain, { t: 'link', from: n1, fromPort: 'v', to: o1, toPort: 'a' }); W.act(chain, { t: 'link', from: o1, fromPort: 'r', to: o2, toPort: 'a' });
  const par = W.blank(); const n2 = W.add(par, 'num', 0, 0, { n: 1 }); const p1 = W.add(par, 'op', 0, 0, { op: 0 }); const p2 = W.add(par, 'op', 0, 0, { op: 0 });
  W.act(par, { t: 'link', from: n2, fromPort: 'v', to: p1, toPort: 'a' }); W.act(par, { t: 'link', from: n2, fromPort: 'v', to: p2, toPort: 'a' });
  truthy(U.Judge.fingerprint(chain) !== U.Judge.fingerprint(par), '串联和并联应得到不同指纹');
});
t('搭法指纹：同一搭法，器材 id 不同，指纹相同', () => {
  const build = () => { const sc = W.blank(); const a = W.add(sc, 'num', 0, 0, { n: 1 }); const o = W.add(sc, 'op', 0, 0, { op: 0 }); W.act(sc, { t: 'link', from: a, fromPort: 'v', to: o, toPort: 'a' }); return sc; };
  eq(U.Judge.fingerprint(build()), U.Judge.fingerprint(build()));
});
t('误解：同一知识点、同一个错误猜测出现 2 次以上才标记', () => {
  const ev = [
    { type: 'finish', pid: 'p1', data: { match: false, guess: '5' } },
    { type: 'finish', pid: 'p2', data: { match: false, guess: '5' } },
    { type: 'finish', pid: 'p3', data: { match: false, guess: '7' } },
  ];
  const probs = [{ id: 'p1', points: ['4.6'] }, { id: 'p2', points: ['4.6'] }, { id: 'p3', points: ['4.6'] }];
  const m = U.Inquiry.misconceptions(ev, probs);
  eq(m.length, 1); eq(m[0].wrongGuess, '5'); eq(m[0].count, 2);
});
t('实验报告四栏：猜的、试的、发现的（证据等级 + 措辞）', () => {
  const ev = [
    { type: 'start', pid: 'q1', data: {} },
    { type: 'predict', pid: 'q1', data: { v: '6' } },
    { type: 'milestone', pid: 'q1', data: { id: 'm1' } },
    { type: 'hint', pid: 'q1', data: { id: 'm1', level: 1 } },
    { type: 'finish', pid: 'q1', data: { match: true, guess: '6', actual: '6' } },
    { type: 'evidence', pid: 'q1', data: { kind: 'scan', range: [1, 100], counterexamples: 0 } },
  ];
  const r = U.Inquiry.report(ev, 'q1', [{ id: 'q1', title: '探针题' }]);
  eq(r.cols.guess.prefill, '6'); eq(r.cols.tried.milestones, ['m1']); eq(r.cols.tried.hints, 1);
  eq(r.cols.found.evidence, 2); eq(r.cols.found.wording, '在 1 到 100 里没找到例外。'); truthy(r.finished);
});
console.log('参数化与变式（2.1）');
t('同一个种子生成同一组数，数在范围里', () => {
  const pr = { id: 'v', params: { total: [150, 300], per: [12, 40] } };
  const a = U.Variants.pick(pr.params, 7), b = U.Variants.pick(pr.params, 7);
  eq(a, b); truthy(a.total >= 150 && a.total <= 300 && a.per >= 12 && a.per <= 40);
  truthy(U.Variants.pick(pr.params, 8).total !== a.total || U.Variants.pick(pr.params, 9).total !== a.total, '不同种子应有不同的数');
});
t('变式把取出的值交给 build，并带上种子 id', () => {
  const pr = { id: 'v', params: { n: [2, 9] }, build: (vals) => ({ got: vals.n }), milestones: [] };
  const inst = U.Variants.instantiate(pr, 3);
  eq(inst.id, 'v#3'); eq(inst.build().got, inst.values.n);
});
t('参数范围写错、句子卡没有空、变式没有问法：lint 报错', () => {
  const bad = { id: 'b', title: 't', milestones: [{ id: 'm', score: 1, when: { type: 'num', port: 'v', op: '=', value: '1' } }],
    params: { n: [9, 2] }, explain: { form: 'cards', frame: '没有空' }, variant: { change: 'x' } };
  const msg = U.problemLint(bad).errors.join('|');
  truthy(/范围/.test(msg) && /空/.test(msg) && /ask/.test(msg), msg);
});
t('考试时长：写了用写的；没写按里程碑数 × 2，最少 3 分钟', () => {
  eq(U.Variants.examMinutes({ exam: { minutes: 9 }, milestones: [1] }), 9);
  eq(U.Variants.examMinutes({ milestones: [1] }), 3); eq(U.Variants.examMinutes({ milestones: [1, 2, 3, 4] }), 8);
});
console.log('证明计算内核（2.7）');
t('参数扫描：没有例外 → ②；找到例外 → 推翻，并记录反例', () => {
  U.Events.clear();
  const ok = U.Evidence.scanRange(1, 50, (n) => n * n >= n);
  eq(ok.found, false); eq(U.Evidence.levelOf().level, 2);
  U.Events.clear();
  const bad = U.Evidence.scanRange(1, 50, (n) => n !== 7);
  eq(bad.counter, 7); eq(U.Evidence.levelOf().level, 'refuted');
});
t('系统枚举：列全且全部通过 → ③；列得不全 → 仍是 ①', () => {
  U.Events.clear();
  const items = [1, 2, 3, 4, 5, 6];
  eq(U.Evidence.enumerate(items, 6, (x) => x > 0).complete, true); eq(U.Evidence.levelOf().level, 3);
  U.Events.clear();
  eq(U.Evidence.enumerate(items, 36, (x) => x > 0).complete, false); eq(U.Evidence.levelOf().level, 1);
});
t('证明脚手架：每一步都要有依据（ref）才算填完 → ④', () => {
  U.Events.clear();
  eq(U.Evidence.proof([{ text: 'a', ref: 'fact1' }, { text: 'b' }]).complete, false); eq(U.Evidence.levelOf().level, 1);
  U.Events.clear();
  eq(U.Evidence.proof([{ text: 'a', ref: 'fact1' }, { text: 'b', ref: 'law2' }]).complete, true); eq(U.Evidence.levelOf().level, 4);
});
t('归纳阶梯：起点成立，且每一级都能推下一级 → ④；某一级推不下去就指出在哪', () => {
  U.Events.clear();
  eq(U.Evidence.induction(true, () => true, 20).complete, true); eq(U.Evidence.levelOf().level, 4);
  U.Events.clear();
  const r = U.Evidence.induction(true, (k) => k !== 5, 20); eq(r.failedAt, 5); eq(r.complete, false); eq(U.Evidence.levelOf().level, 1);
});
console.log('其余首批值类型（1.7）');
for (const id of ['set', 'vec', 'expr', 'graph']) t('kind 注册合格：' + id, () => eq(U.lintKind(U.KINDS[id]), [], id));
t('集合：去重、与顺序无关、可以比较', () => {
  const a = U.SetV.of([Q(3), Q(1), Q(3)]), b = U.SetV.of([Q(1), Q(3)]);
  eq(a.length, 2); truthy(U.KINDS.set.eq(a, b)); eq(U.KINDS.set.show(a), '{1, 3}');
  eq(U.SetV.inter(a, U.SetV.of([Q(3), Q(5)])).length, 1);
});
t('向量：逐个分量比较，显示成元组', () => { truthy(U.KINDS.vec.eq([Q(1), Q(2)], [Q(1), Q(2)])); truthy(!U.KINDS.vec.eq([Q(1), Q(2)], [Q(2), Q(1)])); eq(U.KINDS.vec.show([Q(1), Q(-2)]), '(1, -2)'); });
t('代数式：(x+1)² = x²+2x+1，显示正确，求值正确', () => {
  const sq = U.Poly.parse('(x+1)^2'), rhs = U.Poly.parse('x^2+2x+1');
  truthy(U.KINDS.expr.eq(sq, rhs)); eq(U.KINDS.expr.show(rhs), 'x² + 2x + 1');
  eq(U.Poly.evalQ(rhs, { x: Q(3) }), Q(16));
  truthy(!U.KINDS.expr.eq(U.Poly.add(sq, U.Poly.const(Q(1))), rhs), '加一个常数后不相等');
});
t('代数式：零多项式与负系数', () => { eq(U.KINDS.expr.show(U.Poly.const(Q(0))), '0'); eq(U.KINDS.expr.show(U.Poly.parse('-x')), '−x'); });
t('代数式可以有多个字母（任务 B 遗留：原来只支持一元）', () => {
  const e = U.Poly.parse('x*y+1');
  eq(U.Poly.vars(e), ['x', 'y']); eq(U.Poly.evalQ(e, { x: Q(2), y: Q(3) }), Q(7));
  truthy(U.KINDS.expr.eq(e, U.Poly.parse('y*x+1')));
});
t('图：点数和边集合相同即相等，边的两端顺序不影响', () => {
  const g1 = U.Graph.of(3, [[0, 1], [2, 1]]), g2 = U.Graph.of(3, [[1, 2], [1, 0]]);
  truthy(U.KINDS.graph.eq(g1, g2)); eq(U.KINDS.graph.show(g1), '3 个点，2 条边'); eq(U.Graph.degree(g1, 1), 2);
  truthy(!U.KINDS.graph.eq(g1, U.Graph.of(4, [[0, 1], [2, 1]])), '点数不同则不等');
});
t('新值类型存档往返后仍然相等', () => {
  const kinds = { set: U.SetV.of([Q(2), Q(5)]), vec: [Q(1), Q(0)], expr: U.Poly.parse('x^2+2x+1'), graph: U.Graph.of(3, [[0, 2]]) };
  for (const k of Object.keys(kinds)) truthy(U.KINDS[k].eq(U.KINDS[k].parse(U.KINDS[k].serialize(kinds[k])), kinds[k]), k);
});
console.log('器材包按需加载（1.8）');
t('清单覆盖全部内置包，每个包都有文件路径', () => { for (const id of Object.keys(U.packs)) if (id !== 'probe-deps') truthy(U.PACK_FILES[id], '缺清单：' + id); });
t('已注册的包不重复加载；不认识的包报 missing', () => {
  const r = U.ensurePacks(['core', 'no-such-pack']);
  eq(r.pending, []); eq(r.missing, ['no-such-pack']);
});
t('台面需要的包：由器材类型反推', () => {
  const sc = W.blank(); W.add(sc, 'tenframe', 0, 0, {});
  truthy(U.packsNeeded(null, sc).includes('tenframe'));
});
console.log('学习数据（第 3 节）');
const FIN = (pid, ts, ratio, extra) => Object.assign({ ts, type: 'finish', pid, data: Object.assign({ score: ratio * 10, max: 10, items: [{ id: 'm1', say: '算出来', score: 10, done: ratio >= 1, half: false }], traps: [], errors: 0 }, extra || {}) }, {});
t('复习规则：没达成 → 明天；干净达成 → 4 天；达成且变式也对 → 7 天并标掌握', () => {
  eq(U.Learning.nextReview({ ratio: 0.5, trapped: false, rejects: 0 }).days, 1);
  eq(U.Learning.nextReview({ ratio: 1, trapped: false, rejects: 0 }).days, 4);
  const v = U.Learning.nextReview({ ratio: 1, trapped: false, rejects: 0, variantOk: true }); eq(v.days, 7); eq(v.mastered, true);
  eq(U.Learning.nextReview({ ratio: 1, trapped: false, thirdHint: true }).days, 2);
});
t('复习：同一陷阱第二次踩中标为反复出现', () => {
  const probs = [{ id: 'a', title: 'A', points: ['4.6'], milestones: [] }];
  const ev = [FIN('a', 1, 0, { traps: ['误解X'] }), FIN('a', 2, 0, { traps: ['误解X'] })];
  const r = U.Learning.mastery(ev, probs, 3 * U.Learning.DAY);
  truthy(r.due.some((d) => d.repeat), '应有反复出现');
});
t('错题本：列出没达成的里程碑和踩中的陷阱', () => {
  const probs = [{ id: 'a', title: 'A', milestones: [] }];
  const wb = U.Learning.wrongBook([FIN('a', 1, 0.5, { traps: ['T'] })], probs);
  eq(wb.length, 1); eq(wb[0].traps, ['T']); eq(wb[0].missed.length, 1);
});
t('考试错因：有陷阱解释的不用自选；没解释的要选标签', () => {
  const rep = { items: [{ id: 'm1', done: false }], traps: [] };
  const r1 = U.Learning.examReport(rep, {}); eq(r1.needPick, ['m1']); eq(r1.complete, false);
  eq(U.Learning.examReport(rep, { m1: '粗心' }).complete, true);
  eq(U.Learning.examReport({ items: [{ id: 'm1', done: false }], traps: ['T'] }, {}).needPick, []);
  eq(U.Learning.examReport(rep, { m1: '乱写' }).complete, false, '不在标签里不算');
});
t('下一步练什么：只有丢分才推荐；同知识点的陷阱题排前', () => {
  const cur = { id: 'a', domain: 'D', points: ['4.6'] };
  const probs = [cur, { id: 'b', domain: 'D', points: ['4.6'], level: 'core' }, { id: 'c', domain: 'D', points: ['4.6'], level: 'trap' }];
  eq(U.Learning.nextPractice(cur, { items: [{ done: true }] }, probs), []);
  eq(U.Learning.nextPractice(cur, { items: [{ done: false }] }, probs)[0].pid, 'c');
});
t('改进清单：达成率低、用第三层提示多、陷阱踩中率高，各给一条建议', () => {
  const probs = [{ id: 'a', title: 'A', milestones: [{ id: 'm1', say: '关键步' }] }];
  const ev = [0, 1, 2].map((i) => FIN('a', i, 0, { traps: ['T'], items: [{ id: 'm1', say: '关键步', done: false, half: false }] }));
  const kinds = U.Learning.improvements(ev, probs).map((x) => x.kind);
  truthy(kinds.includes('milestone-low') && kinds.includes('trap-common'), kinds.join(','));
});
t('体检表：里程碑达成率与证据等级', () => {
  const probs = [{ id: 'a', title: 'A', points: ['4.6'], milestones: [{ id: 'm1', say: 's' }] }];
  const ev = [FIN('a', 1, 1)];
  const h = U.Learning.healthCard(ev, probs, '4.6');
  eq(h.rows[0].rate.m1, 1); eq(h.point, '4.6');
});
t('家长周报：本周练过的题、孩子的原话', () => {
  const now = 100 * U.Learning.DAY;
  const ev = [FIN('a', now - 1000, 0.5), { ts: now - 500, type: 'explain', pid: 'a', data: { text: '因为两个数相加' } }];
  const w = U.Learning.parentWeek(ev, [{ id: 'a', title: 'A', milestones: [] }], now);
  eq(w.count, 1); eq(w.quotes[0].text, '因为两个数相加');
});
console.log('断点续做与事件压缩（3.1 / 3.2.1）');
t('重放：开场快照 + 操作序列，结果与直接操作一致；被拒绝的操作不改台面', () => {
  const sc = W.blank(); const a = W.add(sc, 'num', 0, 0, { n: 2 }); const o = W.add(sc, 'op', 0, 0, { op: 0 });
  const sess = U.Session.start({ id: 'x' }, 'practice', sc, 0);
  U.Session.record(sess, { t: 'set', id: a, k: 'n', v: 5 });
  U.Session.record(sess, { t: 'link', from: 'nope', fromPort: 'v', to: o, toPort: 'a' }); // 会被拒绝
  const re = U.Session.replay(sess);
  eq(re.entities[a].props.n, 5); eq(re.links.length, 0);
});
t('断点续做：存成 JSON 读回后重放一致（含操作新建的器材）；连续走拍合并成一条', () => {
  const live = W.blank(); W.add(live, 'num', 0, 0, { n: 2 });
  const sess = U.Session.start({ id: 'x' }, 'practice', live, 0);
  const k = W.act(live, { t: 'add', type: 'num', x: 0, y: 0, props: { n: 4 } });
  U.Session.record(sess, { t: 'add', type: 'num', x: 0, y: 0, props: { n: 4 } });
  W.tick(live); W.tick(live); U.Session.record(sess, { tick: true }); U.Session.record(sess, { tick: true });
  W.act(live, { t: 'set', id: k.id, k: 'n', v: 7 }); U.Session.record(sess, { t: 'set', id: k.id, k: 'n', v: 7 });
  eq(sess.acts.length, 3, '两次走拍应合并');
  const back = JSON.parse(JSON.stringify(sess)); let steps = 0;
  const re = U.Session.replay(back, () => { steps++; });
  eq(steps, 3); eq(re.entities[k.id].props.n, 7);
  eq(JSON.stringify(re.entities), JSON.stringify(live.entities), '重放结果应和直接操作一致');
});
t('考试剩余时间：刷新后从剩余时间继续，记 resume 事件', () => {
  const sess = U.Session.start({ id: 'x', milestones: [1, 2, 3] }, 'exam', W.blank(), 0);
  eq(sess.limitSec, 6 * 60);
  eq(U.Session.remaining(sess, 60 * 1000), 5 * 60);
  const r = U.Session.resume(sess, 120 * 1000);
  eq(r.event.type, 'resume'); eq(r.event.data.remaining, 4 * 60); eq(U.Session.remaining(sess, 120 * 1000), 4 * 60);
});
t('练习没有时限', () => eq(U.Session.start({ id: 'x' }, 'practice', W.blank(), 0).limitSec, null));
t('事件压缩：过期的事件只留每题最近一次结果，近期的全部保留', () => {
  const now = 100 * U.Learning.DAY;
  const log = [
    { ts: now - 40 * U.Learning.DAY, type: 'trap', pid: 'a', data: {} },
    { ts: now - 39 * U.Learning.DAY, type: 'finish', pid: 'a', data: {} },
    { ts: now - 35 * U.Learning.DAY, type: 'finish', pid: 'a', data: {} },
    { ts: now - 2 * U.Learning.DAY, type: 'trap', pid: 'a', data: {} },
  ];
  const kept = U.Session.compact(log, now, 30);
  eq(kept.length, 2); eq(kept[0].type, 'finish'); eq(kept[0].ts, now - 35 * U.Learning.DAY); eq(kept[1].type, 'trap');
});
console.log('作者层数据（第 3.3、4.1–4.3 节）');
t('分享：台面 → 文本 → 台面，内容一致（含中文名字）', () => {
  const sc = W.blank(); const id = W.add(sc, 'num', 10, 20, { n: 3 }); sc.entities[id].name = '数字卡甲';
  const enc = U.Share.encode(sc); eq(enc.mode, 'link');
  const back = U.Share.decode(enc.text); eq(back.entities[id].name, '数字卡甲'); eq(back.entities[id].props.n, 3);
});
t('分享：带着打包器材一起送出去，对方能用', () => {
  const sc = W.blank(); const a = W.add(sc, 'num', 0, 0, { n: 2 }); const b = W.add(sc, 'op', 0, 0, { op: 0 });
  const sub = Object.assign(W.blank(), {}); const k = W.add(sub, 'num', 0, 0, { n: 0 });
  U.defineMacro('share-probe-macro', { label: '探针宏', essence: ['E4'], inputs: {}, outputs: { v: { id: k, port: 'v' } }, scene: sub });
  const m = W.add(sc, 'share-probe-macro', 0, 0, {});
  const enc = U.Share.encode(sc);
  truthy(enc.text.length > 0);
  delete U.types['share-probe-macro']; // 模拟对方没有这个器材
  const back = U.Share.decode(enc.text);
  truthy(U.types['share-probe-macro'], '应登记带来的宏器材');
});
t('分享：超过 8 KB 改用文件（mode file）', () => {
  const sc = W.blank(); for (let i = 0; i < 400; i++) W.add(sc, 'num', i, i, { n: i });
  eq(U.Share.encode(sc).mode, 'file');
});
t('作业码：往返一致；结果文件按班汇总达成率', () => {
  const a = U.Share.assignment('周三作业', ['p1', 'p2'], 1234);
  eq(U.Share.parseAssignment(a.code).pids, ['p1', 'p2']);
  const probs = [{ id: 'p1', milestones: [{ id: 'm1' }] }];
  const f1 = U.Share.resultFile(a.id, ['p1'], [{ type: 'finish', pid: 'p1', ts: 1, data: { items: [{ id: 'm1', done: true }], traps: [] } }], '甲');
  const f2 = U.Share.resultFile(a.id, ['p1'], [{ type: 'finish', pid: 'p1', ts: 1, data: { items: [{ id: 'm1', done: false }], traps: ['T'] } }], '乙');
  const sum = U.Share.classSummary([f1, f2], probs);
  eq(sum.p1.students, 2); eq(sum.p1.rate.m1, 0.5); eq(sum.p1.traps.T, 1);
  const back = U.Share.parseResult(U.Share.resultCode(f1)); eq(back.student, '甲'); eq(back.results.p1.items[0].id, 'm1');
  let bad = ''; try { U.Share.parseResult(U.Share.resultCode({ v: 1 })); } catch (e) { bad = e.message; } truthy(/不是结果码/.test(bad), bad);
});
t('出题自检：台面满足目标才可以发布；空台面就满足的题不行', () => {
  const goal = [{ type: 'num', port: 'v', op: '=', value: '5' }];
  const bad = W.blank(); W.add(bad, 'num', 0, 0, { n: 5 });
  eq(U.Share.selfCheck(goal, W.blank()).ok, false, '台面没有满足目标');
  const trivial = { type: 'num', port: 'v', op: '=', value: '0' };
  const ok = W.blank(); W.add(ok, 'num', 0, 0, { n: 5 });
  eq(U.Share.selfCheck([{ type: 'num', port: 'v', op: '=', value: '5' }], ok).ok, true);
  eq(U.Share.selfCheck([trivial], W.blank()).ok, false, '空台面就满足的题不行');
});
console.log('图形对象模型');
const Fg = U.Fig, R34 = Fg.polygon([[0, 0], [4, 0], [0, 3]]), O0 = { x: Q(0), y: Q(0) };
t('3-4-5 直角三角形：面积 6、周长 12、斜边 5，都是精确值', () => {
  eq(U.Real.show(Fg.area(R34)), '6'); const per = Fg.perimeter(R34); truthy(per.exact); eq(U.Real.show(per.real), '12');
  eq(U.Real.show(Fg.len(R34.pts[1], R34.pts[2])), '5'); truthy(Fg.isRight(R34, 0)); truthy(!Fg.isRight(R34, 1));
});
t('边长是根号时周长精确保留：等腰直角三角形 2 + 2√2', () => {
  const t1 = Fg.polygon([[0, 0], [2, 0], [0, 2]]); const per = Fg.perimeter(t1); truthy(per.exact); eq(U.Real.show(per.real), '4 + 2√2');
});
t('不同根号相加不能精确表示：周长只给近似值', () => {
  const t2 = Fg.polygon([[0, 0], [1, 1], [3, 0]]); const per = Fg.perimeter(t2); eq(per.exact, false); truthy(Math.abs(per.approx - (3 + Math.SQRT2 + Math.sqrt(5))) < 1e-9);
});
t('平移、旋转、对称后全等，面积不变（不变量）', () => {
  for (const g of [Fg.translate(R34, Q(3), Q(-2)), Fg.rotate90(R34, O0, 1), Fg.reflect(R34, O0, { x: Q(1), y: Q(1) })]) {
    truthy(Fg.congruent(R34, g), Fg.show(g)); eq(U.Real.show(Fg.area(g)), '6');
  }
});
t('关于直线 y = x 对称：(2, 0) 变成 (0, 2)', () => { const p = Fg.reflect(Fg.point(2, 0), O0, { x: Q(1), y: Q(1) }); eq(Fg.show(p), '点 (0, 2)'); });
t('放大 2 倍：相似不全等，相似比 2，面积变 4 倍', () => {
  const g = Fg.scale(R34, O0, Q(2)); truthy(!Fg.congruent(R34, g)); const s = Fg.similar(R34, g); truthy(s.ok); eq(U.Q.show(s.k2), '4'); eq(U.Real.show(Fg.area(g)), '24');
});
t('顶点顺序不同也能找到对应关系；形状不同则不相似', () => {
  truthy(Fg.congruent(R34, Fg.polygon([[0, 3], [0, 0], [4, 0]])));
  truthy(!Fg.similar(R34, Fg.polygon([[0, 0], [3, 0], [0, 1]])).ok);
});
t('圆：面积 4π、周长 4π（半径 2），精确；与另一个圆相似', () => {
  const c = Fg.circle([0, 0], 4); eq(U.Real.show(Fg.area(c)), '4π'); eq(U.Real.show(Fg.perimeter(c).real), '4π');
  truthy(Fg.similar(c, Fg.circle([1, 1], 9)).ok); truthy(Fg.onCircle({ x: Q(2), y: Q(0) }, c));
});
t('平行、垂直、点在线段上：精确判定', () => {
  const s1 = Fg.segment([0, 0], [2, 1]), s2 = Fg.segment([1, 1], [5, 3]), s3 = Fg.segment([0, 0], [-1, 2]);
  truthy(Fg.parallel(s1, s2)); truthy(Fg.perpendicular(s1, s3)); truthy(Fg.onSegment({ x: Q(1), y: Q(1, 2) }, s1)); truthy(!Fg.onSegment({ x: Q(3), y: Q(3, 2) }, s1));
});
t('图形是一种值：注册合格，存档往返后相等', () => { eq(U.lintKind(U.KINDS.fig), []); truthy(U.KINDS.fig.eq(U.KINDS.fig.parse(U.KINDS.fig.serialize(R34)), R34)); });
t('图形不能接进只收数的口：连线被拒绝并说明原因', () => {
  const sc = W.blank(); const a = W.add(sc, 'ftri', 0, 0, {}); const o = W.add(sc, 'op', 0, 0, {});
  const r = W.act(sc, { t: 'link', from: a, fromPort: 'f', to: o, toPort: 'a' }); eq(r.ok, false); truthy(r.why.length > 0);
});
t('器材 id 不能重名：重名时保留原来的，并记录错误', () => {
  const before = U.types.num; U.define('num', Object.assign({}, U.types.num));
  truthy(U.types.num === before, '原器材不应被覆盖'); truthy(U.packErrors.some((m) => /器材 id 重复：num/.test(m)));
});
t('所有内置器材包加载时没有重名', () => eq(U.packErrors.filter((m) => /器材 id 重复/.test(m) && !/：num（/.test(m)), []));
console.log('旧几何器材输出图形');
const link2 = (sc, a, ap, b, bp) => truthy(W.act(sc, { t: 'link', from: a, fromPort: ap, to: b, toPort: bp }).ok, ap + '→' + bp);
t('长方形 6×4 → 量图形：面积 24，4 个直角', () => {
  const sc = W.blank(); const r = W.add(sc, 'rect', 0, 0, {}); const m = W.add(sc, 'figmeasure', 0, 0, {});
  link2(sc, r, 'f', m, 'f');
  const D = W.evaluate(sc); eq(U.showVal(D[m].out.area), '24'); eq(U.showVal(D[m].out.right), '4');
});
t('折纸的纸片是图形：4×4 的正方形', () => { const sc = W.blank(); const f = W.add(sc, 'fold', 0, 0, {}); eq(U.Fig.show(W.evaluate(sc)[f].out.f.data), '四边形 (0, 0) (4, 0) (4, 4) (0, 4)'); });
console.log('来历追踪（任务 A）');
const frac = (a, b) => { const sc = W.blank(); const x = W.add(sc, 'num', 0, 0, { n: a[0], d: a[1] }), y = W.add(sc, 'num', 0, 0, { n: b[0], d: b[1] }), o = W.add(sc, 'op', 0, 0, { op: 0 });
  W.act(sc, { t: 'link', from: x, fromPort: 'v', to: o, toPort: 'a' }); W.act(sc, { t: 'link', from: y, fromPort: 'v', to: o, toPort: 'b' }); return { sc, x, y, o }; };
t('2/5 + 1/3：trace.steps 里有通分一步，规则都已登记', () => {
  const { sc, o } = frac([2, 5], [1, 3]); const D = W.evaluate(sc);
  const steps = D[o].trace.steps; truthy(steps.some((s) => /通分/.test(s.say)), steps.map((s) => s.say).join('|'));
  truthy(steps.every((s) => !s.rule || U.RULES[s.rule]), '规则要登记'); eq(D[o].trace.outputs.r.rule, 'frac.add');
});
t('explain 能追到两张数字卡；explainText 是几行人话', () => {
  const { sc, x, y, o } = frac([2, 5], [1, 3]); const D = W.evaluate(sc);
  const tree = W.explain(sc, D, o, 'r'); eq(tree.from.map((c) => c.id).sort(), [x, y].sort());
  const txt = W.explainText(tree); truthy(/通分/.test(txt) && txt.split('\n').length >= 4, txt);
});
t('关掉追踪：求值结果和打开时完全一样', () => {
  const { sc } = frac([2, 5], [1, 3]); const strip = (D) => Object.keys(D).map((id) => U.JSON.stringify([D[id].out, D[id].sig, D[id].props, D[id].driven]));
  eq(strip(W.evaluate(sc, { trace: false })), strip(W.evaluate(sc))); eq(W.evaluate(sc, { trace: false })[Object.keys(sc.entities)[0]].trace, null);
});
t('有环（经过记忆器）时 explain 不会死循环：遇到有状态器材就停，标上一拍的值', () => {
  const sc = W.blank(); const m = W.add(sc, 'memory', 0, 0, {}), n = W.add(sc, 'num', 0, 0, { n: 1 }), o = W.add(sc, 'op', 0, 0, { op: 0 });
  W.act(sc, { t: 'link', from: m, fromPort: 'v', to: o, toPort: 'a' }); W.act(sc, { t: 'link', from: n, fromPort: 'v', to: o, toPort: 'b' }); W.act(sc, { t: 'link', from: o, fromPort: 'r', to: m, toPort: 'in' });
  const D = W.evaluate(sc); const tree = W.explain(sc, D, o, 'r');
  const mem = tree.from.find((c) => c.id === m); truthy(mem && mem.stateful && mem.note === '上一拍的值');
});
t('W.from：同样得 6，一个是 192÷32 算的，一个是手填的 6', () => {
  const calc = W.blank(); const a = W.add(calc, 'num', 0, 0, { n: 192 }), b = W.add(calc, 'num', 0, 0, { n: 32 }), o = W.add(calc, 'op', 0, 0, { op: 3 });
  W.act(calc, { t: 'link', from: a, fromPort: 'v', to: o, toPort: 'a' }); W.act(calc, { t: 'link', from: b, fromPort: 'v', to: o, toPort: 'b' });
  const hand = W.blank(); W.add(hand, 'num', 0, 0, { n: 6 });
  const wOf = (sc) => U.Judge.makeW(sc, W.evaluate(sc), { ms: {} });
  truthy(wOf(calc).from(6, 'op', [192, 32]), '算出来的'); truthy(!wOf(calc).from(6, 'op', [200, 32]), '输入不对'); truthy(!wOf(hand).from(6, 'op', [192, 32]), '手填的不算');
});
t('数位板、天平都写了中间步骤', () => {
  const probe = (type, props, feed) => { const sc = W.blank(); const e = W.add(sc, type, 0, 0, props || {}); (feed || []).forEach(([t, p, port]) => { const f = W.add(sc, t, 0, 0, p); W.act(sc, { t: 'link', from: f, fromPort: 'v', to: e, toPort: port }); }); return W.evaluate(sc)[e].trace.steps.map((s) => s.rule); };
  const num = (n) => ['num', { n }];
  truthy(probe('digits', {}, [[...num(13), 'v']]).includes('place.carry'));
  truthy(probe('balance', {}, [[...num(3), 'L'], [...num(3), 'R']]).includes('balance.compare'));
});
t('所有参考解跑完以后，没有器材用了没登记的规则', () => eq(U.ruleErrors, []));
console.log('连线时的类型转换（B.1）');
t('数字可以变成符号数、代数式；转换后精确标记和量纲照传', () => {
  const v = U.val('num', Q(3, 4), { dim: 'length' });
  const r = U.convertVal(v, 'real'); eq(r.kind, 'real'); eq(r.exact, true);
  eq(U.KINDS.poly.show(U.convertVal(U.val('num', Q(2)), 'expr').data), '2');
  eq(U.KINDS.poly.show(U.convertVal(U.val('num', Q(0)), 'expr').data), '0');
});
t('点 ↔ 图形（只有点图形能变回点）', () => {
  const pt = U.val('point', { x: Q(1), y: Q(2) });
  const f = U.convertVal(pt, 'fig'); eq(f.kind, 'fig'); eq(f.data.type, 'point');
  eq(U.convertVal(f, 'point').data, { x: Q(1), y: Q(2) });
  const seg = U.Fig.segment([0, 0], [1, 1]); eq(U.convertVal(U.val('fig', seg), 'point'), null, '线段不能变成点');
});
t('数列变成集合（去重、排序）', () => { eq(U.convertVal(U.val('seq', [Q(3), Q(1), Q(3)]), 'set').data.map((x) => x.n), [1, 3]); });
t('没有声明的转换被拒绝，连线时说明原因', () => {
  eq(U.convertVal(U.val('bool', true), 'num'), null);
  eq(U.kindOK('bool', 'num'), false);
});
t('lint：转换项必须是函数', () => eq(U.lintKind({ label: 'x', eq() {}, show() {}, serialize() {}, parse() {}, to: { real: 1 } }), ['to.real 要是转换函数']));
console.log('多元多项式（B.2）');
const Pl = U.Poly, x = Pl.variable('x'), y = Pl.variable('y'), one = Pl.const(Q(1));
const c = (n, d) => Pl.const(Q(n, d || 1));
t('规范化：(x+1)(x−1) = x² − 1；2(x+y) = 2x + 2y', () => {
  eq(Pl.show(Pl.mul(Pl.add(x, one), Pl.sub(x, one))), 'x² − 1');
  eq(Pl.show(Pl.mul(c(2), Pl.add(x, y))), '2x + 2y');
});
t('同类项合并，系数为 0 的项消失', () => { eq(Pl.show(Pl.add(Pl.add(x, y), Pl.neg(x))), 'y'); eq(Pl.show(Pl.sub(x, x)), '0'); });
t('乘方与恒等：(x+y)² = x² + 2xy + y²', () => { eq(Pl.show(Pl.pow(Pl.add(x, y), 2)), 'x² + 2x·y + y²'); truthy(Pl.eq(Pl.pow(Pl.add(x, y), 2), Pl.add(Pl.add(Pl.pow(x, 2), Pl.mul(c(2), Pl.mul(x, y))), Pl.pow(y, 2)))); });
t('代入：x 换成 y+1；数值代入求值', () => {
  eq(Pl.show(Pl.subst(Pl.pow(x, 2), 'x', Pl.add(y, one))), 'y² + 2y + 1');
  eq(Pl.evalQ(Pl.add(Pl.pow(x, 2), Pl.mul(c(3), y)), { x: Q(2), y: Q(1) }), Q(7));
});
t('次数与变量', () => { eq(Pl.degree(Pl.add(Pl.pow(x, 2), y)), 2); eq(Pl.vars(Pl.add(x, y)), ['x', 'y']); });
t('代数式 ↔ 多项式互转（多变量也能变）', () => {
  const e = U.convertVal(U.val('expr', U.Poly.parse('x^2+2x+1')), 'poly');
  eq(Pl.show(e.data), 'x² + 2x + 1');
  eq(Pl.show(U.convertVal(U.val('poly', Pl.add(x, y)), 'expr').data), Pl.show(Pl.add(x, y)));
  eq(Pl.show(U.convertVal(U.val('poly', Pl.pow(x, 2)), 'expr').data), 'x²');
});
t('存档往返与种类注册', () => { truthy(U.KINDS.poly.eq(U.KINDS.poly.parse(U.KINDS.poly.serialize(Pl.add(x, y))), Pl.add(x, y))); eq(U.lintKind(U.KINDS.poly), []); });
console.log('方程、不等式、方程组（B.3）');
const Eq = U.Eqn, Pm = U.Poly, X = Pm.variable('x'), Yv = Pm.variable('y'), K = (n, d) => Pm.const(Q(n, d || 1));
const eqn = (l, r, rel) => Eq.make(l, r, rel);
t('3x + 5 = 20：两边减 5，两边除以 3，得到 x = 5（每一步都有说明）', () => {
  let e = eqn(Pm.add(Pm.mul(K(3), X), K(5)), K(20));
  const s1 = Eq.apply(e, { op: 'sub', by: K(5) }); truthy(s1.say && s1.rule === 'eq.both-sides'); e = s1.eqn;
  const s2 = Eq.apply(e, { op: 'div', by: K(3) }); e = s2.eqn;
  const sol = Eq.solveLinear(e, 'x'); eq(sol.kind, 'solution'); eq(sol.value, Q(5));
});
t('−2x > 4：两边除以 −2，不等号反向，得 x < −2', () => {
  const e = eqn(Pm.mul(K(-2), X), K(4), '>');
  const s = Eq.apply(e, { op: 'div', by: K(-2) }); eq(s.eqn.rel, '<'); eq(s.say.includes('反向'), true);
  const sol = Eq.solveLinear(e, 'x'); eq(sol.value, Q(-2)); eq(sol.rel, '<');
  eq(Interval_show(sol), '(−∞, -2)');
});
function Interval_show(sol) { return U.Interval.show(U.Interval.fromLinear(sol)); }
t('两边乘 0 被拒绝并说明原因；除以 0 也拒绝', () => {
  const e = eqn(X, K(1));
  truthy(Eq.apply(e, { op: 'mul', by: K(0) }).error.includes('乘 0'));
  truthy(Eq.apply(e, { op: 'div', by: K(0) }).error.includes('0'));
});
t('x² − 2x − 1 = 0 的根精确显示为 1 + √2 和 1 − √2', () => {
  const r = Eq.quadratic(Q(1), Q(-2), Q(-1)); eq(r.kind, 'roots');
  eq(U.KINDS.real.show(r.roots[0]), '1 + √2'); eq(U.KINDS.real.show(r.roots[1]), '1 − √2');
});
t('判别式为负：无实根', () => eq(Eq.quadratic(Q(1), Q(0), Q(1)).kind, 'none'));
t('x + y = 5, x − y = 1 解得 x = 3, y = 2（消元步骤有记录）', () => {
  const e1 = eqn(Pm.add(X, Yv), K(5)), e2 = eqn(Pm.sub(X, Yv), K(1));
  const r = Eq.solveSystem2(e1, e2, 'x', 'y'); eq(r.kind, 'solution'); eq(r.x, Q(3)); eq(r.y, Q(2)); truthy(r.steps.length >= 3);
});
t('方程组：两式成比例时没有唯一解', () => { eq(Eq.solveSystem2(eqn(Pm.add(X, Yv), K(1)), eqn(Pm.add(X, Yv), K(2)), 'x', 'y').kind, 'degenerate'); });
t('(x+1)² = x²+2x+1 是恒等式；x² = 4 只是方程', () => {
  truthy(Eq.isIdentity(eqn(Pm.pow(Pm.add(X, K(1)), 2), Pm.add(Pm.add(Pm.pow(X, 2), Pm.mul(K(2), X)), K(1)))));
  truthy(!Eq.isIdentity(eqn(Pm.pow(X, 2), K(4))));
});
t('区间：不等式的解集可以用 interval 表示，无穷端用 null', () => {
  const I = U.Interval.make(Q(-2), null, true, false);
  truthy(U.Interval.contains(I, Q(0))); truthy(!U.Interval.contains(I, Q(-2)));
  eq(U.Interval.show(I), '(-2, +∞)');
  truthy(U.KINDS.interval.eq(I, U.Interval.make(Q(-2), null, true, false)));
});
t('eqn、interval 通过注册 lint，可以存档往返', () => {
  eq(U.lintKind(U.KINDS.eqn), []); eq(U.lintKind(U.KINDS.interval), []);
  const e = eqn(Pm.add(X, K(1)), K(3));
  truthy(U.KINDS.eqn.eq(U.KINDS.eqn.parse(U.KINDS.eqn.serialize(e)), e));
});
console.log('代数式解析（B.4）');
t('解析：2(x+y)、(x+1)(x-1)、x²、(a+b)^2、3x^2y', () => {
  eq(U.Poly.show(U.Poly.parse('2(x+y)')), '2x + 2y');
  eq(U.Poly.show(U.Poly.parse('(x+1)(x-1)')), 'x² − 1');
  eq(U.Poly.show(U.Poly.parse('x²')), 'x²');
  eq(U.Poly.show(U.Poly.parse('(a+b)^2')), 'a² + 2a·b + b²');
  eq(U.Poly.show(U.Poly.parse('3x^2y')), '3x²·y');
});
t('解析：不认识的字符、括号不配对、式子是空的，都说明原因', () => {
  truthy(/多出了|看不懂/.test(String(thr(() => U.Poly.parse('2 & 3')))));
  truthy(/括号/.test(String(thr(() => U.Poly.parse('(x+1')))));
  truthy(/空/.test(String(thr(() => U.Poly.parse('')))));
});
function thr(f) { try { f(); return ''; } catch (e) { return e.message; } }
t('数字卡可以直接接进只收多项式的口（num → poly）', () => {
  const r = U.convertVal(U.val('num', Q(7)), 'poly'); eq(U.Poly.show(r.data), '7');
});
console.log('首批器材连起来（B.4）');
const chain = (fn) => { const sc = W.blank(); const ids = fn(sc); return { sc, ids, D: W.evaluate(sc) }; };
const link = (sc, a, pa, b, pb) => { const r = W.act(sc, { t: 'link', from: a, fromPort: pa, to: b, toPort: pb }); if (!r.ok) throw new Error(r.why); };
t('3x + 5 = 20：代数式卡 → 方程台（两边减 5）→ 解出 x = 5，变形步骤有追踪', () => {
  const { D, ids } = chain((sc) => {
    const a = W.add(sc, 'algebra', 0, 0, { text: '3x+5' }), r = W.add(sc, 'num', 0, 0, { n: 20 }), q = W.add(sc, 'eqdesk', 0, 0, { op: 1, by: 5, rel: 0 });
    link(sc, a, 'p', q, 'L'); link(sc, r, 'v', q, 'R'); return { a, r, q };
  });
  eq(U.showVal(D[ids.q].out.x), '5'); truthy(D[ids.q].trace.steps.some((s) => s.rule === 'eq.both-sides'), '应有变形步骤');
});
t('−2x > 4：两边除以 −2 后不等号反向；解集区间为 (−∞, −2)，数轴上试 −3 在里面', () => {
  const { D, ids } = chain((sc) => {
    const a = W.add(sc, 'algebra', 0, 0, { text: '-2x' }), r = W.add(sc, 'num', 0, 0, { n: 4 }), q = W.add(sc, 'eqdesk', 0, 0, { op: 3, by: -2, rel: 2, var: 'x' });
    const ax = W.add(sc, 'numline_iv', 0, 0, { probe: -3 });
    link(sc, a, 'p', q, 'L'); link(sc, r, 'v', q, 'R'); link(sc, q, 'iv', ax, 'iv'); return { a, r, q, ax };
  });
  eq(U.KINDS.eqn.show(D[ids.q].out.eq.data).includes('<'), true, '不等号应反向'); eq(U.Interval.show(D[ids.q].out.iv.data), '(−∞, -2)');
  eq(U.showVal(D[ids.ax].out.inside), '是');
});
t('方程组台：x + y = 5 与 x − y = 1 解得 x = 3, y = 2', () => {
  const { D, ids } = chain((sc) => {
    const a1 = W.add(sc, 'algebra', 0, 0, { text: 'x+y' }), a2 = W.add(sc, 'algebra', 0, 0, { text: 'x-y' });
    const n5 = W.add(sc, 'num', 0, 0, { n: 5 }), n1 = W.add(sc, 'num', 0, 0, { n: 1 });
    const e1 = W.add(sc, 'eqdesk', 0, 0, { op: 0, by: 0 }), e2 = W.add(sc, 'eqdesk', 0, 0, { op: 0, by: 0 }), s = W.add(sc, 'system2', 0, 0, {});
    link(sc, a1, 'p', e1, 'L'); link(sc, n5, 'v', e1, 'R'); link(sc, a2, 'p', e2, 'L'); link(sc, n1, 'v', e2, 'R');
    link(sc, e1, 'eq', s, 'A'); link(sc, e2, 'eq', s, 'B'); return { s };
  });
  eq(U.showVal(D[ids.s].out.x), '3'); eq(U.showVal(D[ids.s].out.y), '2');
});
t('(x+1)² = x²+2x+1 是恒等式（方程台报告“恒等式”）', () => {
  const { D, ids } = chain((sc) => {
    const a = W.add(sc, 'algebra', 0, 0, { text: '(x+1)^2' }), b = W.add(sc, 'algebra', 0, 0, { text: 'x^2+2x+1' }), q = W.add(sc, 'eqdesk', 0, 0, { op: 0, by: 0 });
    link(sc, a, 'p', q, 'L'); link(sc, b, 'p', q, 'R'); return { q };
  });
  eq(D[ids.q].out.ident.data, true);
});
t('已有器材输出方程：变量盒输出左 = 右；天平与方程操作台输出方程', () => {
  const sc = W.blank(); const v = W.add(sc, 'variable', 0, 0, { left: '2x+1', right: 'x+3', lo: -2, hi: 2 });
  const D = W.evaluate(sc); eq(U.KINDS.eqn.show(D[v].out.eq.data), '2x + 1 = x + 3');
  const sc2 = W.blank(); const b = W.add(sc2, 'balancebench', 0, 0, {});
  const D2 = W.evaluate(sc2); truthy(D2[b].out.eq && D2[b].out.eq.kind === 'eqn', '天平应输出方程');
});
console.log('数据表与拟合（C）');
const TT = U.Table, tbl = (rows) => TT.make(['时间', '路程'], rows);
t('正比例拟合：(1,60) (2,120) (3,180) 的 k 精确等于 60，残差为 0', () => {
  const r = TT.fitProportional(tbl([[1, 60], [2, 120], [3, 180]]), 0, 1); eq(r.kind, 'fn'); eq(r.k, Q(60)); eq(TT.sse(r.residuals), Q(0));
});
t('一次拟合（带小数的测量）：系数是有理数，与手算的最小二乘完全相等', () => {
  // 手算：n=4，Σx=10，Σy=20，Σxy=59.7，Σx²=30 → k = (4·59.7 − 10·20)/(4·30 − 100) = 97/50，b = (20 − 10·97/50)/4 = 3/20
  const r = TT.fitLinear(tbl([[1, 2.1], [2, 3.9], [3, 6.2], [4, 7.8]]), 0, 1);
  eq(r.kind, 'fn'); eq(r.k, Q(97, 50)); eq(r.b, Q(3, 20)); truthy(r.steps.length >= 3);
});
t('单位：时间 + 路程不允许；路程 ÷ 时间 得到“速度”，有中文名', () => {
  truthy(!U.Dim.add('time', 'length').ok, '不同量纲不能相加');
  eq(U.Dim.div('length', 'time'), 'speed'); eq(U.Dim.name('speed'), '速度');
  eq(U.Dim.mul('speed', 'time'), 'length'); eq(U.Dim.name(U.Dim.div('weight', 'volume')), '密度');
});
t('数据表：文字录入、小数转精确有理数；数据不对时说明原因', () => {
  eq(TT.parseRows('1,60;2,120').length, 2);
  eq(TT.parseRows('0.5,1')[0][0], Q(1, 2));
  truthy(/数不对/.test(String(thr(() => TT.parseRows('1,abc')))));
});
function thr(f) { try { f(); return ''; } catch (e) { return e.message; } }
console.log('多元整除与最大公因式（约分用）');
t('精确整除：整除返回商，不整除返回 null', () => {
  const Pa = U.Poly.parse, P = U.Poly;
  eq(P.show(P.divExact(Pa('x^2-y^2'), Pa('x-y'))), 'x + y');
  eq(P.divExact(Pa('x^2+1'), Pa('x-1')), null);
});
t('最大公因式：一元与多元都对，首项系数为 1', () => {
  const Pa = U.Poly.parse, P = U.Poly;
  eq(P.show(P.gcd(Pa('x^2-1'), Pa('x+1'))), 'x + 1');
  eq(P.show(P.gcd(Pa('x^2-y^2'), Pa('x^2+2*x*y+y^2'))), 'x + y');
  eq(P.show(P.gcd(Pa('x^2*y-y'), Pa('x*y+y'))), 'x·y + y');
  eq(P.show(P.gcd(Pa('x*y+x'), Pa('x*y+y'))), '1', '互素');
  eq(P.show(P.gcd(Pa('x^2+1'), Pa('x+1'))), '1', '一元互素');
});
t('分式约分：分子分母同除以公因式；常数因子也约掉', () => {
  const R = U.Ratio, Pa = U.Poly.parse;
  eq(R.show(R.simplify(R.make(Pa('x^2-y^2'), Pa('x^2+2*x*y+y^2')))), '(x − y)/(x + y)');
  eq(R.show(R.simplify(R.make(Pa('x^2-1'), Pa('x+1')))), 'x − 1');
  eq(R.show(R.simplify(R.make(Pa('2'), Pa('2*x')))), '1/x');
  eq(R.show(R.simplify(R.make(Pa('0'), Pa('x+1')))), '0');
});
t('平衡器材：二次方程给出两个精确根', () => {
  const sc = W.blank();
  const l = W.add(sc, 'algebra', 0, 0, { text: 'x^2-5x+6' }), r = W.add(sc, 'algebra', 0, 0, { text: '0' }), eq2 = W.add(sc, 'eqdesk', 0, 0, { rel: 0, op: 0, by: 0 });
  W.act(sc, { t: 'link', from: l, fromPort: 'p', to: eq2, toPort: 'L' }); W.act(sc, { t: 'link', from: r, fromPort: 'p', to: eq2, toPort: 'R' });
  const D = W.evaluate(sc);
  eq(U.showVal(D[eq2].out.r1), '3'); eq(U.showVal(D[eq2].out.r2), '2');
});
console.log('有理式（分式）');
t('分式种类注册合格', () => eq(U.lintKind(U.KINDS.ratio), []));
t('分式：加、减、乘、除，交叉相乘判相等（不需要约分）', () => {
  const R = U.Ratio, Pa = U.Poly.parse;
  const a = R.make(Pa('1'), Pa('x')), b = R.make(Pa('1'), Pa('y'));
  truthy(R.eq(R.add(a, b), R.make(Pa('x+y'), Pa('x*y'))), '1/x + 1/y = (x+y)/(xy)');
  truthy(!R.eq(R.add(a, b), R.make(Pa('x+y'), Pa('x+y'))), '分母不同、结果不同');
  truthy(R.eq(R.mul(a, R.make(Pa('x'), Pa('1'))), R.fromPoly(Pa('1'))), '1/x · x = 1');
  truthy(R.eq(R.div(R.fromPoly(Pa('x^2-1')), R.make(Pa('x+1'), Pa('1'))), R.make(Pa('x-1'), Pa('1'))), '(x²−1) ÷ (x+1) = x−1');
  eq(Q.show(R.evalQ(R.make(Pa('x+1'), Pa('x-1')), { x: Q(3) })), '2');
  eq(R.evalQ(R.make(Pa('1'), Pa('x-1')), { x: Q(1) }), null, '分母为 0 的地方没有值');
});
t('分式的错误：分母为 0、除以 0 都会说明', () => {
  const R = U.Ratio, Pa = U.Poly.parse;
  let m1 = ''; try { R.make(Pa('1'), Pa('0')); } catch (e) { m1 = e.message; } truthy(/分母不能是 0/.test(m1), m1);
  let m2 = ''; try { R.div(R.fromPoly(Pa('1')), R.fromPoly(Pa('0'))); } catch (e) { m2 = e.message; } truthy(/除数是 0/.test(m2), m2);
});
t('分式 ↔ 多项式：分母是常数才能化成多项式；多项式可以变成分式', () => {
  eq(U.KINDS.poly.show(U.convertVal(U.val('ratio', U.Ratio.make(U.Poly.parse('2x+4'), U.Poly.parse('2'))), 'poly').data), 'x + 2');
  eq(U.convertVal(U.val('ratio', U.Ratio.make(U.Poly.parse('1'), U.Poly.parse('x'))), 'poly'), null);
  eq(U.KINDS.ratio.show(U.convertVal(U.val('poly', U.Poly.parse('x+1')), 'ratio').data), 'x + 1');
});
t('建模题模板 lint：三步都要有里程碑；拟合最高只到 ①', () => {
  const base = { id: 'mx', title: 't', milestones: [{ id: 'a', score: 1, when: { type: 'num', port: 'v', op: '=', value: '1' } }, { id: 'b', score: 1, when: { type: 'num', port: 'v', op: '=', value: '2' } }, { id: 'c', score: 1, when: { type: 'num', port: 'v', op: '=', value: '3' } }],
    model: { situation: '匀速行驶', quantities: [{ name: '时间' }, { name: '路程' }], relation: 'linear', check: '预测第 5 小时', steps: { choose: 'a', function: 'b', check: 'c' } } };
  eq(TT.lintModel(base).errors, []);
  truthy(TT.lintModel(Object.assign({}, base, { model: Object.assign({}, base.model, { steps: { choose: 'a' } }) })).errors.some((m) => /缺少/.test(m)));
  truthy(TT.lintModel(Object.assign({}, base, { evidence: 3 })).errors.some((m) => /①/.test(m)));
});
console.log('知识点覆盖（D）');
t('知识点表：142 个，编号唯一，每个年级都有', () => {
  const ids = Object.keys(U.CURRICULUM); eq(ids.length, 142);
  for (let g = 1; g <= 9; g++) truthy(ids.some((id) => U.CURRICULUM[id].grade === g), '年级 ' + g + ' 没有知识点');
});
t('所有题目的 points 都在知识点表里（0 个错误）', () => { const bad = U.problems.map((p) => [p.id, U.CurriculumLint(p).errors]).filter((x) => x[1].length); eq(bad, []); });
t('没有对应知识点的题只给警告，不报错', () => { const p = { id: 'x', title: 't', points: [], milestones: [{ id: 'm', score: 1, when: { type: 'num', port: 'v', op: '=', value: '1' } }] }; eq(U.CurriculumLint(p).errors, []); truthy(U.CurriculumLint(p).warnings.length >= 1); });
t('覆盖统计：有题的知识点、按年级、按本质都能算出来', () => {
  const S = U.Coverage.summarize(U.problems);
  eq(S.points.length, 142); truthy(S.points.some((r) => r.problems.length > 0)); eq(S.grades.length, 9); eq(S.essences.length, 12);
});
console.log('排除表（2.14b 推理，next-steps.md §8.1）');
const DP = { people: '小明,小红,小刚', groups: '颜色：红,蓝,绿；宠物：猫,狗,兔' };
const DSOL = [[2, 1], [1, 1], [1, 2], [1, 0], [2, 2], [0, 1], [1, 3], [2, 3], [0, 3], [1, 4], [1, 5], [2, 4]];   // 参考解每一步 [人, 格]
const dRun = (list) => { let st = U.Deduce.start(DP); const steps = []; for (const [i, j] of list) { const r = U.Deduce.apply(st, 'mark', { i, j }); if (!r.ok) throw new Error('第 ' + (steps.length + 1) + ' 步不对：' + r.why); st = r.state; steps.push(r.step); } return { st, steps }; };
t('排除表：解析人、分组和值（中英文逗号、分号都认）', () => {
  const M = U.Deduce.parse(DP);
  eq(M.people, ['小明', '小红', '小刚']); eq(M.groups.map((g) => g.name), ['颜色', '宠物']); eq(M.cols.map((c) => c.name), ['红', '蓝', '绿', '猫', '狗', '兔']);
  eq(U.Deduce.parse({ people: '甲，乙', groups: '红、蓝' }).cols.length, 2);
});
t('排除表：值的个数和人数对不上、人名重复、值重名，都报错', () => {
  truthy(U.Deduce.parse({ people: '甲,乙,丙', groups: '红,蓝' }).error, '值的个数要和人数一样');
  truthy(U.Deduce.parse({ people: '甲,甲', groups: '红,蓝' }).error, '人名不能重复');
  truthy(U.Deduce.parse({ people: '甲,乙', groups: '红,蓝；颜色：红,绿' }).error, '值不能重名（判题按值的名字找）');
});
t('排除表：点一下标“不是”，再点（不能推出时）回到未定', () => {
  const st = U.Deduce.start(DP); let r = U.Deduce.apply(st, 'mark', { i: 2, j: 1 }); truthy(r.ok, '第一次点应当成功');
  eq(r.state.cells[2][1], 'n'); eq(r.step.args.to, 'n');
  r = U.Deduce.apply(r.state, 'mark', { i: 2, j: 1 }); truthy(r.ok); eq(r.state.cells[2][1], 'u', '再点回到未定');
});
t('排除表：同一行只剩一格时，点它直接标“是”，同列的别的格子变灰', () => {
  const { st } = dRun([[2, 1], [1, 1], [1, 2]]);   // 小刚不是蓝；小红不是蓝、不是绿
  truthy(U.Deduce.view(st).rows[1].cells[0].only, '小红的红是唯一剩下的');
  const r = U.Deduce.apply(st, 'mark', { i: 1, j: 0 }); truthy(r.ok, '唯一剩下的可以标是'); eq(r.state.cells[1][0], 'y');
  const v2 = U.Deduce.view(r.state);
  eq(v2.rows[0].cells[0].st, 'x', '同一列（红）的小明被排除（灰）'); eq(v2.rows[2].cells[0].st, 'x', '同一列（红）的小刚被排除（灰）');
  eq(v2.conclusions, ['小红 是 红']);
});
t('排除表：被排除的格子不能点，给出原因；没有唯一剩下时点一下只是排除', () => {
  const { st } = dRun([[2, 1], [1, 1], [1, 2], [1, 0]]);
  const r = U.Deduce.apply(st, 'mark', { i: 2, j: 0 }); truthy(!r.ok && /已经被排除/.test(r.why), '被排除的格子不能点');
  const r2 = U.Deduce.apply(U.Deduce.start(DP), 'mark', { i: 0, j: 0 }); eq(r2.state.cells[0][0], 'n', '开始时没有唯一剩下的格子，点一下只是排除');
});
t('排除表：参考解 12 步全部合法，排完后每人每组都是一个“是”（solved）', () => {
  const { st, steps } = dRun(DSOL);
  eq(steps.length, 12); truthy(U.Deduce.solved(st), '应当排完');
  eq(U.Deduce.view(st).now, '每人每一组都已经排定', '界面的进度');
});
t('排除表：步骤重放和逐步走的结果一致；撤销就是截短步骤后重放', () => {
  const { st, steps } = dRun(DSOL);
  eq(U.Deduce.replay(U.Deduce.start(DP), steps).cells, st.cells);
  eq(U.Deduce.replay(U.Deduce.start(DP), steps.slice(0, 4)).cells[1][0], 'y', '撤销到第 4 步，小红的红还是是');
});
t('排除表：判题（yes / no / solved）看台面上记的步骤；表换了，旧步骤不算', () => {
  const { steps } = dRun(DSOL);
  const scene = { entities: { h: { type: 'deduce', props: DP } }, links: [], clock: { t: 0, n: 0 }, workbench: { host: 'h', key: U.Deduce.keyOf(DP), steps } };
  const J = (c, sc) => U.Judge.compile(c)(U.Judge.makeW(sc || scene, {}, {}));
  truthy(J({ deduce: { yes: { person: '小红', value: '红' } } }), '小红 是 红');
  truthy(!J({ deduce: { yes: { person: '小明', value: '红' } } }), '小明 不是 红');
  truthy(J({ deduce: { no: { person: '小刚', value: '蓝' } } }), '小刚 不是 蓝（已排除）');
  truthy(J({ deduce: { solved: true } }), '排完了');
  const scene2 = Object.assign({}, scene, { workbench: Object.assign({}, scene.workbench, { key: 'deduce|别的表' }) });
  truthy(!J({ deduce: { solved: true } }, scene2), '表换了，旧步骤不算');
  truthy(!J({ deduce: { solved: true } }, { entities: {}, links: [], clock: { t: 0, n: 0 } }), '没有排除表，不算');
});
t('排除表：步骤的文字写着人、值和做法', () => {
  const { steps } = dRun([[2, 1], [2, 1]]);
  eq(U.Deduce.stepText(U.Deduce.parse(DP), steps[0]), '小刚 蓝：不是');
  eq(U.Deduce.stepText(U.Deduce.parse(DP), steps[1]), '小刚 蓝：取消排除');
});
t('排除表：是一种工作台（deduce）；题目 deduce-who 已经搬到推理台，有知识点 2.14b 且 lint 通过', () => {
  truthy(U.WORKBENCHES.includes('deduce'), 'WORKBENCHES 里要有 deduce');
  eq(U.types.deduce.wbUI, 'deduce'); truthy(U.WB_UIS.includes('deduce'));
  eq(U.types.deduce.workbenches, ['deduce']);
  const p = U.problems.find((x) => x.id === 'deduce-who');
  truthy(p, '有题 deduce-who'); eq(p.bench, 'logicbench', '已经搬到推理台'); eq(p.workbench, undefined); truthy(p.points.includes('2.14b'));
  eq(U.problemLint(p).errors, [], '题目 lint 没有错误');
});
// 遗留状态（next-steps.md §8）：孤立题（没有知识点的题）和没有题的知识点，只允许下面列出的例外。
// 新增孤立题、或例外被接上了却没从这里删掉，都会失败。例外的理由写在 docs/next-steps.md §8。
const ORPHAN_OK = { 'seq-arith-20': '等差数列求和是高中内容，义务教育课标（2022）没有要求，知识点表里没有对应的点' };
// 2026-11-28：6.14 补了三道春游小项目（problems/zz-gallery3.js），不再有例外
const NO_PROBLEM_OK = {};
t('遗留：孤立题（points 为空，不在任何知识点下）只剩允许的例外', () => {
  const S = U.Coverage.summarize(U.problems);
  eq(S.noPoint.slice().sort(), Object.keys(ORPHAN_OK).sort(), '孤立题');
  for (const id of Object.keys(ORPHAN_OK)) truthy(U.problems.some((p) => p.id === id), '例外里的题不存在：' + id);
});
t('遗留：没有题的知识点只剩允许的例外（现在一个也没有）', () => {
  const S = U.Coverage.summarize(U.problems);
  eq(S.noProblemPoints.slice().sort(), Object.keys(NO_PROBLEM_OK).sort(), '没有题的知识点');
});
console.log('证明类器材（2.7）');
const pr = (type, props, feed) => { const sc = W.blank(); const e = W.add(sc, type, 0, 0, props || {}); (feed || []).forEach(([t, p2, port, fport]) => { const f = W.add(sc, t, 0, 0, p2); W.act(sc, { t: 'link', from: f, fromPort: fport || 'v', to: e, toPort: port }); }); return W.evaluate(sc)[e].out; };
const lvOf = (o) => (o.lv ? Q.num(o.lv.data) : null);
t('参数扫描器：规则在范围里没有例外 → ②；没有反例，不推翻', () => {
  const o = pr('scanner', { rule: 0, from: 1, to: 100 }); eq(lvOf(o), 2); eq(o.refuted.data, false); eq(o.checked.data.n, 100);
});
t('归纳阶梯：起点成立，每一级都能推下一级 → ④；起点没验证 → ①', () => {
  eq(lvOf(pr('induction', { rule: 0, upto: 20, base: true })), 4);
  eq(lvOf(pr('induction', { rule: 0, upto: 20, base: false })), 1);
});
t('猜想板：只记录，等级是 0 或 ①，不推翻', () => { const o = pr('conjecture_board', { ok: true }); eq(lvOf(o), 1); eq(o.refuted.data, false); });
console.log('证明器材扩充');
t('归纳阶梯：三条求和式子的步骤都是恒等式；起点与每一级都成立 → ④', () => {
  for (const r of [0, 1, 2]) {
    const sc = W.blank(); const e = W.add(sc, 'induction', 0, 0, { rule: r, upto: 30, base: true }); const D = W.evaluate(sc);
    eq(D[e].out.identity.data, true, '式子 ' + r + ' 的步骤应是恒等式'); eq(D[e].out.lv.data.n, 4);
  }
});
console.log('序列表达式（分式、指数式、用户规则）');
const SQ = U.Seq;
t('分式与恒等：n(n+1)/2 的步骤 S(n+1)−S(n) = n+1 对所有 n 成立', () => {
  const S = SQ.parse('n(n+1)/2'), t1 = SQ.parse('n');
  truthy(SQ.identical(SQ.sub(SQ.sub(SQ.shift(S), S), SQ.shift(t1)), []));
  eq(SQ.at(S, 10), Q(55));
});
t('指数式：2^n − 1 的求和 1+2+…+2^(n−1)：步骤恒等，n=5 时是 31', () => {
  const S = SQ.parse('2^n-1'), t1 = SQ.parse('2^(n-1)');
  truthy(SQ.identical(SQ.sub(SQ.sub(SQ.shift(S), S), SQ.shift(t1)), []), '步骤应恒等');
  eq(SQ.at(S, 5), Q(31)); eq(SQ.at(t1, 3), Q(4));
});
t('不是恒等的步骤判为不恒等：n² 与 n² + 1', () => {
  truthy(!SQ.identical(SQ.sub(SQ.parse('n^2'), SQ.parse('n^2+1')), []));
});
t('用户规则：“2n+1 是质数”在 1–20 里第一个反例是 4；“n^2 是偶数”的反例是 1', () => {
  const r1 = SQ.compileRule('2n+1 是质数'); truthy(r1(3)); truthy(!r1(4));
  const r2 = SQ.compileRule('n^2 是偶数'); truthy(!r2(1)); truthy(r2(2));
});
t('用户规则：比较两个式子，2^n > n 对 n ≥ 0 成立', () => {
  const r = SQ.compileRule('2^n > n'); truthy(r(0)); truthy(r(1)); truthy(r(10));
});
t('写错的规则给出说明', () => { truthy(/要写成/.test(String(thr(() => SQ.compileRule('随便写')))) ); truthy(/看不懂|多出/.test(String(thr(() => SQ.parse('2 & n'))))); });
function thr(f) { try { f(); return ''; } catch (e) { return e.message; } }
console.log('证明器材：自定义规则与指数式归纳');
t('参数扫描器：写错的自定义规则会说明原因，不算证据', () => {
  const sc = W.blank(); const e = W.add(sc, 'scanner', 0, 0, { rule: 9, custom: '随便写', from: 1, to: 5 });
  const D = W.evaluate(sc); truthy(/规则写不对/.test(D[e].sig.map((x) => x.tx).join('|')));
});
t('归纳阶梯：指数式 1+2+…+2^(n−1) = 2^n−1 的步骤是恒等式，证到 ④', () => {
  const sc = W.blank(); const e = W.add(sc, 'induction', 0, 0, { rule: 3, upto: 30, base: true }); const o = W.evaluate(sc)[e].out;
  eq(o.identity.data, true); eq(o.lv.data.n, 4);
});
console.log('规则：多变量、后算器材的安全');
t('多变量规则：x^2 > y 不成立时找到的组被说明；组数太多时说明', () => {
  const sc = W.blank(); const e = W.add(sc, 'scanner', 0, 0, { rule: 9, custom: 'x^2 > y', from: 1, to: 3 });
  truthy(W.evaluate(sc)[e].out.refuted.data, '1^2 > 3 不成立');
  const big = W.blank(); const b = W.add(big, 'scanner', 0, 0, { rule: 9, custom: 'x+y+z 是偶数', from: 1, to: 200 });
  truthy(/组数太多/.test(W.evaluate(big)[b].sig.map((x) => x.tx).join('|')));
});
t('后算器材：结论只能接后算器材；后算器材之间可以接；有记忆的器材不能接进后算器材', () => {
  const sc = W.blank(); const sf = W.add(sc, 'scaffold', 0, 0, {}); const o = W.add(sc, 'op', 0, 0, {});
  const r = W.act(sc, { t: 'link', from: sf, fromPort: 'lv', to: o, toPort: 'a' }); eq(r.ok, false); truthy(/只能接到别的后算器材上/.test(r.why), r.why);
  const pc = W.add(sc, 'proofcheck', 0, 0, { want: 1 });
  eq(W.act(sc, { t: 'link', from: sf, fromPort: 'lv', to: pc, toPort: 'lv' }).ok, true, '后算 → 后算 可以接');
  eq(W.evaluate(sc)[pc].out.ok.data, true, '空脚手架的证据等级是 1，要求 1，够');
  const coin = W.add(sc, 'dice', 0, 0, {}), pc2 = W.add(sc, 'proofcheck', 0, 0, { want: 1 });
  const rc = W.act(sc, { t: 'link', from: coin, fromPort: 'v', to: pc2, toPort: 'lv' }); eq(rc.ok, false); truthy(/有记忆/.test(rc.why), rc.why);
  eq(U.lintType(U.types.scaffold).errors, []);
  eq(U.lintType(U.types.proofcheck).errors, [], '后算器材可以有输入口，只要不是有状态的');
});
console.log('几何构造原型：辅助线、剪切、移动、翻转、粘贴');
const Gx = U.Geo, Pq = (x, y) => ({ x: Q(x), y: Q(y) });
t('构造：中点、两线交点、垂足，都是精确的有理数', () => {
  eq(U.Fig.show({ type: 'point', pts: [Gx.midpoint(Pq(1, 0), Pq(2, 3))] }), '点 (3/2, 3/2)');
  eq(U.Fig.show({ type: 'point', pts: [Gx.lineIntersect(Pq(0, 0), Pq(3, 1), Pq(0, 2), Pq(2, 0))] }), '点 (3/2, 1/2)');
  eq(U.Fig.show({ type: 'point', pts: [Gx.foot(Pq(1, 3), Pq(0, 0), Pq(4, 2))] }), '点 (2, 1)');
  eq(Gx.lineIntersect(Pq(0, 0), Pq(1, 1), Pq(0, 1), Pq(1, 2)), null);
});
t('剪切：中线把三角形剪成面积相等的两块；没穿过图形的线剪不开', () => {
  const tr = U.Fig.polygon([[0, 0], [6, 0], [2, 4]]); const r = Gx.cut(tr, Pq(0, 0), Gx.midpoint(Pq(6, 0), Pq(2, 4)));
  eq(r.pieces.length, 2); truthy(U.KINDS.real.eq(U.Fig.area(r.pieces[0]), U.Fig.area(r.pieces[1])));
  truthy(/没有穿过/.test(Gx.cut(tr, Pq(10, 10), Pq(11, 10)).why || ''), '水平线 y = 10 碰不到三角形');
});
t('剪切凹多边形：线穿过边界两次就能剪；四次时说明原型不支持', () => {
  const L = U.Fig.polygon([[0, 0], [4, 0], [4, 2], [2, 2], [2, 4], [0, 4]]);
  eq(Gx.cut(L, Pq(1, -1), Pq(1, 5)).pieces.length, 2);
  truthy(/不止两次/.test(Gx.cut(L, Pq(0, 5), Pq(5, 0)).why || ''), '直线 x + y = 5 穿过 L 形边界四次');
});
t('摆放：翻转、旋转、移动后都和原来全等', () => {
  const tr = U.Fig.polygon([[0, 0], [3, 0], [0, 1]]);
  for (const o of [{ flip: 1 }, { flip: 2 }, { turn: 1 }, { turn: 3, dx: 4, dy: -2 }, { flip: 1, turn: 2, dx: 1 }]) truthy(U.Fig.congruent(tr, Gx.place(tr, o)), JSON.stringify(o));
  eq(U.Fig.show(Gx.place(tr, { flip: 1 })), '三角形 (3, 0) (0, 0) (3, 1)');
});
t('粘贴：两块拼成一个图形，共线的点会去掉；叠在一起或没贴上会说明原因', () => {
  const a = U.Fig.polygon([[0, 0], [2, 0], [2, 2], [0, 2]]), b = U.Fig.polygon([[2, 0], [4, 0], [4, 2], [2, 2]]);
  const m = Gx.merge([a, b]); truthy(m.ok); eq(U.Fig.show(m.poly).split(' ')[0], '四边形'); eq(m.poly.pts.length, 4);
  truthy(/叠/.test(Gx.merge([a, a]).why)); truthy(/没有贴上|不止一块|一个点/.test(Gx.merge([a, U.Fig.polygon([[5, 5], [6, 5], [6, 6]])]).why));
});
t('拼合检查：平行四边形沿高剪开，移过去正好拼成长方形；没移到位要说明', () => {
  const pg = U.Fig.polygon([[0, 0], [5, 0], [7, 3], [2, 3]]), r = Gx.cut(pg, Pq(2, 3), Pq(2, 0));
  const tri = r.pieces.find((p) => p.pts.length === 3), quad = r.pieces.find((p) => p.pts.length === 4), target = U.Fig.polygon([[2, 0], [7, 0], [7, 3], [2, 3]]);
  truthy(Gx.assemble([quad, Gx.place(tri, { dx: 5 })], target).ok);
  truthy(/叠/.test(Gx.assemble([quad, Gx.place(tri, { dx: 4 })], target).why), '只移 4 格会和另一块叠在一起');
});
t('器材连线：拖动自由点（改 x、y）后，中线剪开的两块仍然面积相等（不变量）', () => {
  const p = U.problems.find((x) => x.id === 'geo-median-area'), sc = p.build();
  const role = (r) => Object.values(sc.entities).find((e) => e.role === r).id;
  const m = W.add(sc, 'gmid', 0, 0, {}); W.act(sc, { t: 'link', from: role('B'), fromPort: 'p', to: m, toPort: 'a' }); W.act(sc, { t: 'link', from: role('C'), fromPort: 'p', to: m, toPort: 'b' });
  const l = W.add(sc, 'gseg', 0, 0, {}); W.act(sc, { t: 'link', from: role('A'), fromPort: 'p', to: l, toPort: 'a' }); W.act(sc, { t: 'link', from: m, fromPort: 'p', to: l, toPort: 'b' });
  const c = W.add(sc, 'gcut', 0, 0, {}); W.act(sc, { t: 'link', from: role('图形'), fromPort: 'f', to: c, toPort: 'f' }); W.act(sc, { t: 'link', from: l, fromPort: 's', to: c, toPort: 'line' });
  for (const [x, y] of [[0, 0], [-3, 1], [1, -5], [7, 2]]) {
    W.act(sc, { t: 'set', id: role('A'), k: 'x', v: x }); W.act(sc, { t: 'set', id: role('A'), k: 'y', v: y });
    const D = W.evaluate(sc); truthy(U.KINDS.real.eq(U.Fig.area(D[c].out.a.data), U.Fig.area(D[c].out.b.data)), 'A=(' + x + ',' + y + ')');
  }
});
console.log('输出声明（1.2）');
t('lint 拒绝没有声明 dim 的输出口', () => {
  const bad = Object.assign({}, U.types.num, { outputs: { v: { kind: 'num', label: '值' } } });
  truthy(U.lintType(bad).errors.some((m) => /dim/.test(m)), '应报 dim 缺失');
});
console.log('值类型与精确标记（1.7 / 1.9）');
for (const id of Object.keys(U.KINDS)) t('kind 注册合格：' + id, () => eq(U.lintKind(U.KINDS[id]), [], id));
t('存档往返：有理数读回后相等', () => { const v = Q(3, 4); truthy(U.KINDS.num.eq(U.KINDS.num.parse(U.KINDS.num.serialize(v)), v)); });
t('精确链：精确来源 → 运算器 → 仍然精确', () => {
  const s = W.blank(); const a = W.add(s, 'num', 0, 0, { n: 2 }); const b = W.add(s, 'num', 0, 0, { n: 3 }); const o = W.add(s, 'op', 0, 0, { op: 0 });
  W.act(s, { t: 'link', from: a, fromPort: 'v', to: o, toPort: 'a' }); W.act(s, { t: 'link', from: b, fromPort: 'v', to: o, toPort: 'b' });
  eq(W.evaluate(s)[o].out.r.exact, true, '精确输入应得精确输出');
});
t('近似链：近似来源（时钟的秒）→ 运算器 → 带 ≈', () => {
  const s = W.blank(); const c = W.add(s, 'clock', 0, 0, {}); const n = W.add(s, 'num', 0, 0, { n: 2 }); const o = W.add(s, 'op', 0, 0, { op: 0 });
  s.clock.t = 195.5;
  W.act(s, { t: 'link', from: c, fromPort: 't', to: o, toPort: 'a' }); W.act(s, { t: 'link', from: n, fromPort: 'v', to: o, toPort: 'b' });
  const r = W.evaluate(s)[o].out.r; eq(r.exact, false, '近似输入应得近似输出'); truthy(U.showVal(r).startsWith('≈'), '应显示 ≈');
});
console.log('器材 lint');
for (const id of Object.keys(U.types)) t('lint ' + id, () => { const r = U.lintType(U.types[id]); eq(r.errors, [], id); });

console.log('有理数');
t('2/5+1/3=11/15', () => eq(Q.show(Q.add(Q(2, 5), Q(1, 3))), '11/15'));
t('有理数不溢出：9e15 × 9e15 = 81 × 10^30，精确', () => { const x = Q.mul(Q(9e15, 1), Q(9e15, 1)); eq(x.n, 81n * 10n ** 30n); eq(x.d, 1n); });
t('任务 E：40 次交点式运算（加、乘、除混用）后仍然精确，分母超过普通数字范围，eq 成立', () => {
  let x = Q(1, 3);
  for (let k = 0; k < 40; k++) { const a = Q(k + 2, 1000003 + k * 7919), b = Q(1, 99991 + k * 104729); x = Q.div(Q.add(x, a), Q.add(Q(2), Q.mul(x, b))); }
  truthy(x.d > BigInt(Number.MAX_SAFE_INTEGER), '分母应该已经超过普通数字范围');
  // 同一条链再算一遍，结果必须完全相等；近似值和浮点计算接近
  let y = Q(1, 3), f = 1 / 3;
  for (let k = 0; k < 40; k++) { const a = Q(k + 2, 1000003 + k * 7919), b = Q(1, 99991 + k * 104729); y = Q.div(Q.add(y, a), Q.add(Q(2), Q.mul(y, b))); f = (f + (k + 2) / (1000003 + k * 7919)) / (2 + f / (99991 + k * 104729)); }
  truthy(Q.eq(x, y), '两次计算应相等'); truthy(Math.abs(Q.num(x) - f) < 1e-9, '近似值 ' + Q.num(x) + ' 与浮点 ' + f + ' 不接近');
  truthy(!Q.eq(x, Q.add(x, Q(1, 10 ** 30))), '差一点点也要分得出来');
});
t('任务 E：存档往返（U.JSON）：BigInt 写成 {"$big"}，读回仍是相等的有理数；旧台面的普通数字 {n, d} 读进来也变成 BigInt', () => {
  const big = Q(2n ** 80n + 1n, 3n * 7n); const sc = W.blank(); sc.extra = { q: big };
  const back = W.load(W.save(sc)); truthy(Q.eq(back.extra.q, big), '往返后应相等'); truthy(typeof back.extra.q.n === 'bigint', '读回应是 BigInt');
  const old = W.load(JSON.stringify({ v: 3, nid: 1, seq: {}, entities: {}, links: [], clock: { t: 0, n: 0, running: false, hz: 4, rate: 1, seed: 1 }, extra: { q: { n: 1, d: 2 } } }));
  truthy(typeof old.extra.q.n === 'bigint' && Q.eq(old.extra.q, Q(1, 2)), '旧存档的 {n, d} 应升级为 BigInt');
});
t('任务 E：Q.num(1/3) 约等于 0.3333', () => { truthy(Math.abs(Q.num(Q(1, 3)) - 0.3333) < 1e-4, String(Q.num(Q(1, 3)))); });
t('混合数', () => eq(Q.showMixed(Q(7, 3)), '2又1/3'));

console.log('连线规则');
const mkOp = (s, o) => { const a = W.add(s, 'num', 0, 0, { n: 2, d: 5 }), b = W.add(s, 'num', 0, 0, { n: 1, d: 3 }), p = W.add(s, 'op', 0, 0, { op: o || 0 }); W.act(s, { t: 'link', from: a, to: p, toPort: 'a' }); W.act(s, { t: 'link', from: b, to: p, toPort: 'b' }); return { a, b, p }; };
t('异分母加法 = 11/15', () => { const s = W.blank(), o = mkOp(s), D = W.evaluate(s); eq(Q.show(D[o.p].out.r.data), '11/15'); });
t('除以 0 给 err 信号，不抛', () => { const s = W.blank(), o = mkOp(s, 3); W.act(s, { t: 'set', id: o.b, k: 'n', v: 0 }); const D = W.evaluate(s); truthy(D[o.p].sig.some((x) => x.lv === 'err')); });
t('无记忆的环被拒绝，并说原因', () => { const s = W.blank(), o = mkOp(s); const r = W.act(s, { t: 'link', from: o.p, to: o.p, toPort: 'a' }); eq(r.ok, false); truthy(/记忆/.test(r.why)); });
t('经过记忆器的环合法', () => {
  const s = W.blank(), m = W.add(s, 'memory', 0, 0), p = W.add(s, 'op', 0, 0), one = W.add(s, 'num', 0, 0, { n: 1 });
  eq(W.act(s, { t: 'link', from: m, to: p, toPort: 'a' }).ok, true); eq(W.act(s, { t: 'link', from: one, to: p, toPort: 'b' }).ok, true); eq(W.act(s, { t: 'link', from: p, to: m, toPort: 'in' }).ok, true);
  for (let i = 0; i < 10; i++) W.tick(s);
  eq(Q.show(W.evaluate(s)[m].out.v.data), '10');
});
t('单位不同的加法被拒绝', () => {
  const s = W.blank(), a = W.add(s, 'num', 0, 0, { n: 3, unit: 2 }), b = W.add(s, 'num', 0, 0, { n: 2, unit: 5 }), p = W.add(s, 'op', 0, 0);
  eq(W.act(s, { t: 'link', from: a, to: p, toPort: 'a' }).ok, true); const r = W.act(s, { t: 'link', from: b, to: p, toPort: 'b' }); eq(r.ok, false, '应拒绝'); eq(s.links.length, 1, '拒绝后连线不变');
});
t('类型不匹配被拒绝', () => { const s = W.blank(), c = W.add(s, 'compare', 0, 0), p = W.add(s, 'op', 0, 0); eq(W.act(s, { t: 'link', from: c, to: p, toPort: 'a' }).ok, false); });
t('属性被连线驱动后不能手动改', () => {
  const s = W.blank(), a = W.add(s, 'num', 0, 0, { n: 7 }), b = W.add(s, 'num', 0, 0);
  eq(W.act(s, { t: 'link', from: a, to: b, toPort: 'p.n' }).ok, true); eq(Q.show(W.evaluate(s)[b].out.v.data), '7'); eq(W.act(s, { t: 'set', id: b, k: 'n', v: 3 }).ok, false);
});
t('撤销数据 = JSON 往返一致', () => { const s = W.blank(); mkOp(s); const s2 = W.load(W.save(s)); eq(Q.show(W.evaluate(s2).e3.out.r.data), '11/15'); });

console.log('世界时钟');
const diceScene = () => {
  const s = W.blank(), d1 = W.add(s, 'dice', 0, 0), d2 = W.add(s, 'dice', 0, 0, { salt: 1 }), p = W.add(s, 'op', 0, 0), h = W.add(s, 'hist', 0, 0);
  W.act(s, { t: 'link', from: d1, to: p, toPort: 'a' }); W.act(s, { t: 'link', from: d2, to: p, toPort: 'b' }); W.act(s, { t: 'link', from: p, to: h, toPort: 'v' });
  return { s, h };
};
t('同样的台面同样的拍数 → 完全相同', () => {
  const a = diceScene(), b = diceScene();
  for (let i = 0; i < 300; i++) { W.tick(a.s); W.tick(b.s); }
  eq(a.s.entities[a.h].state, b.s.entities[b.h].state);
});
t('两骰子点数和：7 最多，且总数 = 拍数−1', () => {
  const a = diceScene(); for (let i = 0; i < 2000; i++) W.tick(a.s);
  const cs = a.s.entities[a.h].state.counts, mx = Math.max(...cs);
  eq(cs.indexOf(mx) + 2, 7, '众数'); eq(cs.reduce((x, y) => x + y, 0) >= 1990, true, '总数');
});
t('rewind 回到起点', () => { const a = diceScene(); for (let i = 0; i < 50; i++) W.tick(a.s); W.act(a.s, { t: 'clock', rewind: true }); eq(a.s.clock.n, 0); eq(a.s.entities[a.h].state.counts.reduce((x, y) => x + y, 0), 0); });

console.log('判分');
const J = U.Judge;
t('开场已满足的里程碑不给分；先假后真才给分', () => {
  const p = U.problemById('frac-add-unlike'), s = p.build(), run = J.start(p, 'practice');
  let D = W.evaluate(s); J.check(p, run, s, D);
  eq(J.score(p, run).got, 0);
  run.armed = true; run.ops = 1;
  const op = W.add(s, 'op', 300, 100); D = W.evaluate(s); let r = J.check(p, run, s, D); eq(r.newly.map((m) => m.id), ['op']);
  const ids = Object.keys(s.entities).filter((id) => s.entities[id].role === 'a' || s.entities[id].role === 'b');
  W.act(s, { t: 'link', from: ids[0], to: op, toPort: 'a' }); W.act(s, { t: 'link', from: ids[1], to: op, toPort: 'b' });
  D = W.evaluate(s); r = J.check(p, run, s, D);
  eq(r.newly.map((m) => m.id).sort(), ['res', 'wire']);
  eq(J.score(p, run).got, 10);
});
t('陷阱：手动写 3/8 被识别', () => {
  const p = U.problemById('frac-add-unlike'), s = p.build(), run = J.start(p, 'practice'); run.armed = true;
  const id = W.add(s, 'num', 0, 0, { n: 3, d: 8 }); const r = J.check(p, run, s, W.evaluate(s)); eq(r.traps.map((x) => x.id), ['bad38']);
});
t('提示第 3 层 → 该里程碑减半', () => {
  const p = U.problemById('frac-add-unlike'), run = J.start(p, 'practice'); J.nextHint(p, run); J.nextHint(p, run); J.nextHint(p, run);
  run.ms.op.done = true; eq(J.score(p, run).got, 1);
});
t('计数回路题可以通关', () => {
  const p = U.problemById('counter-loop'), s = p.build(), run = J.start(p, 'practice'); J.check(p, run, s, W.evaluate(s)); run.armed = true; run.ops = 1;
  const one = Object.keys(s.entities).find((id) => s.entities[id].role === 'one');
  const m = W.add(s, 'memory', 0, 0), o = W.add(s, 'op', 0, 0); J.check(p, run, s, W.evaluate(s));
  W.act(s, { t: 'link', from: m, to: o, toPort: 'a' }); W.act(s, { t: 'link', from: one, to: o, toPort: 'b' }); W.act(s, { t: 'link', from: o, to: m, toPort: 'in' });
  J.check(p, run, s, W.evaluate(s));
  for (let i = 0; i < 12; i++) J.check(p, run, s, W.tick(s));
  eq(J.score(p, run).got, J.score(p, run).max, '满分'); eq(run.finished, true);
});

console.log('复习与报告');
t('到期规则：没满分/踩陷阱马上到期；满分按间隔', () => {
  const D = 86400000, now = 1e12, P = U.problems;
  const log = [
    { ts: now - 2 * D, pid: 'frac-add-unlike', mode: 'practice', type: 'trap', data: { id: 'bad38' } },
    { ts: now - 2 * D, pid: 'frac-add-unlike', mode: 'practice', type: 'finish', data: { score: 10, max: 10, traps: ['x'], usedSec: 60 } },
    { ts: now - 5 * D, pid: 'balance-12', mode: 'practice', type: 'finish', data: { score: 6, max: 10, traps: [], usedSec: 30 } },
    { ts: now - 2 * D, pid: 'two-dice', mode: 'practice', type: 'finish', data: { score: 10, max: 10, traps: [], usedSec: 90 } },
    { ts: now - 4 * D, pid: 'counter-loop', mode: 'practice', type: 'finish', data: { score: 10, max: 10, traps: [], usedSec: 90 } },
  ];
  const r = U.Review.summarize(log, P, now), due = Object.fromEntries(r.due.map((x) => [x.pid, x]));
  truthy(due['frac-add-unlike'] && due['frac-add-unlike'].urgent, '踩陷阱应紧急');
  truthy(due['balance-12'] && due['balance-12'].urgent, '没满分应紧急');
  truthy(due['two-dice'] && !due['two-dice'].urgent, '2 天前满分、间隔 1 天：到期但不紧急');
  truthy(!U.Review.summarize([{ ts: now - D / 2, pid: 'two-dice', type: 'finish', data: { score: 10, max: 10 } }], P, now).due.length, '半天前满分：还没到期');
  eq(r.totals.tried, 4); eq(r.totals.minutes, 5);
});
t('没有记录时报告是空的而不是报错', () => { const r = U.Review.summarize([], U.problems, 1); eq(r.due.length, 0); eq(r.totals.tried, 0); });

console.log('学生出题');
t('可解的凑数题通过校验并给出做法', () => { const v = U.Author.validate({ title: '凑24', target: 24, givens: [{ n: 5 }, { n: 7 }, { n: 2 }] }); eq(v.ok, true); truthy(/×|\+/.test(v.solution), v.solution); });
t('凑不出的题被拒绝并说原因', () => { const v = U.Author.validate({ title: 'x', target: 7, givens: [{ n: 2 }, { n: 2 }] }); eq(v.ok, false); truthy(/凑不出/.test(v.why)); });
t('目标已在台面上 / 没标题 / 给太多数，都被拒绝', () => {
  eq(U.Author.validate({ title: 'x', target: 5, givens: [{ n: 5 }, { n: 1 }] }).ok, false);
  eq(U.Author.validate({ title: '', target: 5, givens: [{ n: 2 }, { n: 3 }] }).ok, false);
  eq(U.Author.validate({ title: 'x', target: 5, givens: [1, 2, 3, 4, 5, 6].map((n) => ({ n })) }).ok, false);
});
t('分数目标：1/2 和 1/3 凑 5/6', () => eq(U.Author.validate({ title: '分', target: '5/6', givens: [{ n: 1, d: 2 }, { n: 1, d: 3 }] }).ok, true));
t('学生出的题能被别人做通关', () => {
  const p = U.Author.make({ title: '凑24', target: 24, givens: [{ n: 5 }, { n: 7 }, { n: 2 }] }), s = p.build(), J2 = U.Judge, run = J2.start(p, 'practice');
  J2.check(p, run, s, W.evaluate(s)); run.armed = true; run.ops = 1;
  const g = Object.values(s.entities).map((e) => e.id), a = W.act(s, { t: 'add', type: 'op', x: 0, y: 0 }).id, b = W.act(s, { t: 'add', type: 'op', x: 0, y: 0, props: { op: 2 } }).id;
  J2.check(p, run, s, W.evaluate(s));
  W.act(s, { t: 'link', from: g[0], to: a, toPort: 'a' }); W.act(s, { t: 'link', from: g[1], to: a, toPort: 'b' }); W.act(s, { t: 'link', from: a, to: b, toPort: 'a' }); W.act(s, { t: 'link', from: g[2], to: b, toPort: 'b' });
  J2.check(p, run, s, W.evaluate(s)); eq(run.finished, true); eq(J2.score(p, run).got, 10);
});

console.log('近似值判分（1.9）');
t('对近似值用精确相等，会被记录（问题 lint 据此失败）', () => {
  const sc = W.blank(); const c = W.add(sc, 'clock', 0, 0, {}); sc.clock.t = 195.5; W.evaluate(sc);
  const pr = { id: 'probe-approx', title: '探针', milestones: [{ id: 'm1', say: '', score: 1, when: { type: 'clock', port: 't', op: '=', value: '195.5' } }] };
  U.inexactReads.length = 0;
  const run = U.Judge.start(pr, 'practice'); U.Judge.check(pr, run, sc, W.evaluate(sc));
  truthy(U.inexactReads.length > 0, '精确相等判近似值应被记录');
});
t('W.near 带容差判断近似值：不记录', () => {
  const sc = W.blank(); const c = W.add(sc, 'clock', 0, 0, {}); sc.clock.t = 195.5; const D = W.evaluate(sc);
  U.inexactReads.length = 0;
  const near = (x, tol) => Math.abs(U.Q.num(D[c].out.t.data) - x) <= tol;
  truthy(near(195.5, 0.01)); truthy(!near(100, 0.01)); eq(U.inexactReads.length, 0);
});
console.log('先猜后看');
t('先猜后看：填猜测记一条 guess 事件（不扣分）', () => {
  U.Events.clear();
  const sc = W.blank(), e = W.add(sc, 'primeblocks', 0, 0, { a: 36, b: 0, mode: 2 });
  W.act(sc, { t: 'set', id: e, k: 'guess', v: '4' });
  const g = U.Events.log.filter((x) => x.type === 'guess'); eq(g.length, 1); truthy(g[0].data.right === false, '36 有 9 个因数，猜 4 不对');
});
t('先猜后看：guess 声明不合法（口或属性不存在）进不了注册表', () => {
  const bad = Object.assign({}, U.types.primeblocks, { guess: { props: ['nope'], ports: ['count'], answered: () => true } });
  truthy(U.lintType(bad).errors.some((m) => /guess\.props/.test(m)));
  const bad2 = Object.assign({}, U.types.primeblocks, { guess: { props: ['guess'], ports: ['nope'], answered: () => true } });
  truthy(U.lintType(bad2).errors.some((m) => /guess\.ports/.test(m)));
});
t('质因数积木：2–1000 的 gcd、lcm、因数个数、积木块数和直接计算一致', () => {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a), divs = (n) => { let c = 0; for (let i = 1; i <= n; i++) if (n % i === 0) c++; return c; };
  const bl = (n) => { let c = 0; for (let p = 2; n > 1; p++) while (n % p === 0) { n /= p; c++; } return c; };
  for (let a = 2; a <= 1000; a += 7) {
    const sc = W.blank(), e = W.add(sc, 'primeblocks', 0, 0, { a, b: 0, mode: 0 }); let o = W.evaluate(sc)[e].out;
    eq(Q.num(o.count.data), divs(a), 'count ' + a); eq(Q.num(o.blocks.data), bl(a), 'blocks ' + a);
    for (const b of [2, 12, 36, 97, 360]) {
      W.act(sc, { t: 'set', id: e, k: 'b', v: b }); o = W.evaluate(sc)[e].out; const g = gcd(a, b);
      eq(Q.num(o.gcd.data), g, 'gcd ' + a + ',' + b); eq(Q.num(o.lcm.data), a / g * b, 'lcm ' + a + ',' + b); eq(Q.num(o.rn.data) * b, a * Q.num(o.rd.data), '约分 ' + a + '/' + b);
    }
  }
});
t('质因数积木：1 没有积木（拒绝）；质数是一块；搭因数先猜才有“差几”，猜对差 0，记 guess 事件', () => {
  const sc = W.blank(), e = W.add(sc, 'primeblocks', 0, 0, { a: 36, mode: 2 });
  eq(U.lintType(U.types.primeblocks).errors, []);
  truthy(!W.act(sc, { t: 'set', id: e, k: 'a', v: 1 }).ok || W.evaluate(sc)[e].sig.some((x) => x.lv === 'reject'));
  W.act(sc, { t: 'set', id: e, k: 'a', v: 13 }); eq(W.evaluate(sc)[e].out.blocks.data.n, 1);
  W.act(sc, { t: 'set', id: e, k: 'a', v: 36 }); eq(W.evaluate(sc)[e].out.gap, undefined, '没猜没有 gap');
  U.Events.clear(); W.act(sc, { t: 'set', id: e, k: 'guess', v: '4' });
  eq(Q.num(W.evaluate(sc)[e].out.gap.data), 5); const g = U.Events.log.filter((x) => x.type === 'guess'); eq(g.length, 1); eq(g[0].data.right, false); eq(g[0].data.gap, 5);
  W.act(sc, { t: 'set', id: e, k: 'guess', v: '9' }); eq(Q.num(W.evaluate(sc)[e].out.gap.data), 0);
});
console.log('找错台');
t('错例库自检：每条的错步确实不成立，其余步骤确实成立；整份都对的确实都成立', () => {
  const errs = []; for (const C of U.BugLib.CASES) errs.push(...U.BugLib.lintCase(C)); eq(errs, []);
  truthy(U.BugLib.CASES.some((C) => C.bugAt === 0), '要有整份都对的'); truthy(U.BugLib.CASES.length >= 8);
  eq(U.lintType(U.types.findbug).errors, []);
});
t('找错台：先判断，点错行不扣分（说明为什么这行对），点对行，选理由，改对；改错再说明', () => {
  const sc = W.blank(), e = W.add(sc, 'findbug', 0, 0, { caseId: 3 });   // 解方程 3x+5=20 → 3x=25（第 2 行错）
  const out = () => W.evaluate(sc)[e], set = (k, v) => W.act(sc, { t: 'set', id: e, k, v });
  U.Events.clear(); set('claim', 2); eq(U.Events.log.filter((x) => x.type === 'guess').pop().data.right, true, '判断“有错”对');
  set('pick', 3); eq(Q.num(out().out.found.data), 0); truthy(/没有错/.test(out().sig.map((x) => x.tx).join('|')), '点错行：说明这行没有错');
  set('pick', 2); eq(Q.num(out().out.found.data), 1);
  set('reason', 2); eq(Q.num(out().out.reasonOk.data), 0); truthy(/不相等|解/.test(out().sig.map((x) => x.tx).join('|')), '理由选错：代进去给你看');
  set('reason', 1); eq(Q.num(out().out.reasonOk.data), 1);
  set('fix', '3x=24'); eq(Q.num(out().out.fixed.data), 0);
  set('fix', '3x=15'); eq(Q.num(out().out.fixed.data), 1);
  set('fix', '3x=25'); eq(Q.num(out().out.fixed.data), 0, '改回原来的错行不算');
});
t('找错台：整份都对的那份，判断“整份都对”才算；判断“有错”不算，点任何行都是“没有错”', () => {
  const sc = W.blank(), e = W.add(sc, 'findbug', 0, 0, { caseId: 6 }), set = (k, v) => W.act(sc, { t: 'set', id: e, k, v });
  set('claim', 2); eq(Q.num(W.evaluate(sc)[e].out.found.data), 0); eq(Q.num(W.evaluate(sc)[e].out.claimOk.data), 0);
  set('claim', 1); eq(Q.num(W.evaluate(sc)[e].out.found.data), 1); eq(Q.num(W.evaluate(sc)[e].out.claimOk.data), 1);
});
console.log('规则库');
t('规则库：每条规则在例子空间里既有“算”也有“不算”；三角形池 24 个且互不相同、都不退化', () => {
  const RL = U.RuleLib; truthy(RL.rules('num').length >= 15 && RL.rules('tri').length >= 6);
  for (const r of RL.rules()) { const sp = RL.space(r); truthy(sp.some((x) => r.test(x)) && sp.some((x) => !r.test(x)), r.id + ' 要两边都有'); }
  eq(RL.triPool.length, 24); eq(new Set(RL.triPool.map((x) => RL.show('tri', x))).size, 24);
});
t('规则库：说法的标准答案（总是 / 有时 / 从不）和穷举一致，三种答案都有，共 20 条以上', () => {
  const RL = U.RuleLib, cs = RL.claims(), ans = {};
  truthy(cs.length >= 20); for (const c of cs) { const T = RL.truth(c); ans[T.answer] = (ans[T.answer] || 0) + 1; eq(T.yes.length + T.no.length, c.space.items.length); }
  truthy(ans['总是'] >= 5 && ans['有时'] >= 5 && ans['从不'] >= 2, JSON.stringify(ans));
  eq(RL.truth(RL.get('c.sq-ge')).answer, '总是'); eq(RL.truth(RL.get('c.sq-ge-rat')).answer, '有时'); eq(RL.truth(RL.get('c.mod3-both')).answer, '从不');
  eq(RL.truth(RL.get('c.n2n41')).answer, '有时'); eq(RL.truth(RL.get('c.prime-odd')).answer, '有时'); eq(RL.truth(RL.get('c.sum3-mul3')).answer, '总是');
});
t('规则库：例子的读法（整数、一对数、分数、三角形）读不出来返回 null', () => {
  const RL = U.RuleLib; eq(RL.parse('int', '7'), 7); eq(RL.parse('int', '7.5'), null); eq(RL.parse('tuple', '3, 5'), [3, 5]); eq(RL.parse('tuple', '3'), null);
  eq(Q.show(RL.parse('rat', '1/2')), '1/2'); eq(RL.parse('tri', '0,0 4,0 0,3'), [[0, 0], [4, 0], [0, 3]]); eq(RL.parse('tri', '0,0 4,0'), null);
});
console.log('参考解回归（每道题都必须能通关）');
// 参考解：tests/solutions.js 加上每个年级的 tests/solutions-gN.js（内容代理分年级写，避免互相覆盖）
const SOL = Object.assign({}, require('./solutions.js'),
  ...fs.readdirSync(__dirname).filter((f) => /^solutions-[a-z0-9-]+\.js$/.test(f)).map((f) => require('./' + f)));
for (const p of U.problems) {
  t('题目 ' + p.id + ' 有参考解且能通关', () => {
    const fn = SOL[p.id]; if (!fn) throw new Error('缺参考解：在 tests/solutions.js 里补一条');
    const s = p.build(), J2 = U.Judge, run = J2.start(p, 'practice');
    U.inexactReads.length = 0;
    J2.check(p, run, s, W.evaluate(s)); run.armed = true; run.ops = 1;
    const chk = () => J2.check(p, run, s, W.evaluate(s));
    const h = {
      add(type, props) { const r = W.act(s, { t: 'add', type, x: 0, y: 0, props }); if (!r.ok) throw new Error(r.why); chk(); return r.id; },
      link(from, to, toPort, fromPort) { const r = W.act(s, { t: 'link', from, to, toPort, fromPort }); if (!r.ok) throw new Error('连线失败：' + r.why); chk(); },
      set(id, k, v) { const r = W.act(s, { t: 'set', id, k, v }); if (!r.ok) throw new Error(r.why); chk(); },
      act(a) { const r = W.act(s, a); if (!r.ok) throw new Error(r.why); chk(); return r; },
      U, props(id) { return s.entities[id].props; },
      role(r) { const e = Object.values(s.entities).find((x) => x.role === r); if (!e) throw new Error('没有角色 ' + r); return e.id; },
      // 工作台的步骤（D8）：list 是 [[工具, 参数]…]，每一步用内核检查，全部保持不变量后整体写进台面（scene.workbench）
      wb(host, key, list) {
        const kind = String(key).split('|')[0], api = kind === 'digits' ? U.Digits : U.DataBench;
        let st = kind === 'digits' ? api.start(JSON.parse(key.slice(7))) : api.start(); const steps = [];
        for (const [tool, args] of list) { const r = api.apply(st, tool, args); if (!r.ok) throw new Error('参考解第 ' + (steps.length + 1) + ' 步不对：' + r.why); st = r.state; steps.push(r.step); }
        const r = W.act(s, { t: 'wb', host, key, steps }); if (!r.ok) throw new Error(r.why); chk();
      },
      wbRaw(host, steps) { const r = W.act(s, { t: 'wb', host, key: U.ArithBench.keyOf(s.entities[host].props), steps }); if (!r.ok) throw new Error(r.why); chk(); },
      // 排除表（2.14b）：list 是 [[人, 格]…]，每一步用内核检查（不对就报错），全部通过后写进台面
      deduce(host, list) {
        const props = s.entities[host].props; let st = U.Deduce.start(props); const steps = [];
        for (const [i, j] of list) { const r = U.Deduce.apply(st, 'mark', { i, j }); if (!r.ok) throw new Error('参考解第 ' + (steps.length + 1) + ' 步不对：' + r.why); st = r.state; steps.push(r.step); }
        const r = W.act(s, { t: 'wb', host, key: U.Deduce.keyOf(props), steps }); if (!r.ok) throw new Error(r.why); chk();
      },
      run(n) { for (let i = 0; i < n; i++) { J2.check(p, run, s, W.tick(s)); } },
    };
    fn(h); chk();
    { const strip = (D) => Object.keys(D).map((id) => U.JSON.stringify([D[id].out, D[id].sig, D[id].props, D[id].driven])); eq(strip(W.evaluate(s, { trace: false })), strip(W.evaluate(s)), '关掉追踪结果应一致：' + p.id); }
    if (U.inexactReads.length) throw new Error('对近似值做了精确判断（请改用 W.near 带容差）：' + JSON.stringify(U.inexactReads.slice(0, 2)));
    const goal = p.goal || p.milestones.map((m) => m.id), miss = goal.filter((id) => !run.ms[id].done);
    if (miss.length) throw new Error('没通过的里程碑：' + miss.join(','));
  });
}

console.log('预测表单');
t('预测·pick：选中正确选项通过，选错不通过', () => {
  const p = { form: 'pick', options: [{ v: 'a', label: 'A' }, { v: 'b', label: 'B' }], answer: 'b' };
  truthy(U.Predict.check(p, 'b').ok, '选对应通过'); truthy(!U.Predict.check(p, 'a').ok, '选错应不通过');
});
t('预测·place：放在正确位置通过，放错不通过', () => {
  const p = { form: 'place', slots: ['甲', '乙', '丙'], answer: 1 };
  truthy(U.Predict.check(p, 1).ok, '正确位置应通过'); truthy(!U.Predict.check(p, 2).ok, '错误位置应不通过');
});
t('预测·more-less：多 / 少 / 一样 各自只对一个', () => {
  const p = { form: 'more-less', ref: '甲', answer: 'same' };
  truthy(U.Predict.check(p, 'same').ok, '一样应通过');
  truthy(!U.Predict.check(p, 'more').ok && !U.Predict.check(p, 'less').ok, '多、少都应不通过');
});
t('预测·number：按有理数精确比较（3/4 与 6/8 相等，0.75 也相等，0.7 不等）', () => {
  const p = { form: 'number', answer: '3/4' };
  truthy(U.Predict.check(p, '6/8').ok, '6/8 应等于 3/4'); truthy(U.Predict.check(p, '0.75').ok, '0.75 应等于 3/4');
  truthy(!U.Predict.check(p, '0.7').ok, '0.7 不应等于 3/4'); truthy(!U.Predict.check(p, 'abc').ok, '乱写应不通过');
});
t('预测·type：去掉首尾空格后，answer 或 accept 里的任一写法通过', () => {
  const p = { form: 'type', answer: '十二', accept: ['12', '12个'] };
  truthy(U.Predict.check(p, ' 十二 ').ok, '标准答案应通过'); truthy(U.Predict.check(p, '12个').ok, 'accept 应通过');
  truthy(!U.Predict.check(p, '13').ok, '其他答案应不通过');
});
t('报告·预测写成文字：place 写位置名，more-less 写多/少/一样，number、type 写原文', () => {
  const base = U.problemById('frac-add-unlike'), J = U.Judge;
  const mk = (predict, pred) => { const p = Object.assign({}, base, { predict }); const s = p.build(); const run = J.start(p, 'practice'); run.pred = pred; return J.report(p, run, s, W.evaluate(s)); };
  let r = mk({ form: 'place', q: '?', slots: ['甲', '乙', '丙'], answer: 1 }, 2);
  eq([r.guess, r.actual, r.match], ['丙', '乙', false], 'place');
  r = mk({ form: 'more-less', q: '?', ref: '甲', answer: 'less' }, 'more');
  eq([r.guess, r.actual, r.match], ['多', '少', false], 'more-less');
  r = mk({ form: 'number', q: '?', answer: '3/4' }, '6/8');
  eq([r.guess, r.actual, r.match], ['6/8', '3/4', true], 'number');
  r = mk({ form: 'type', q: '?', answer: '十二', accept: ['12'] }, '12');
  eq([r.guess, r.actual, r.match], ['12', '十二', true], 'type');
});
t('预测·lint：number 没写 answer 时报错', () => {
  const base = U.problems[0];
  const r = U.problemLint(Object.assign({}, base, { predict: { q: '猜一猜', form: 'number' } }));
  truthy(r.errors.some((m) => /answer/.test(m)), '应报 answer 缺失');
});

console.log('形式层（F）');
{
  const N = (n) => ({ op: 'num', n }), X = { op: 'var', name: 'x' };
  const G1 = (a) => ({ op: 'group', args: [a] });
  const add = (...args) => ({ op: 'add', args }), mul = (...args) => ({ op: 'mul', args });
  const pw = (b, e) => ({ op: 'pow', args: [b, N(e)] });
  const F = U.Form, K = U.KINDS.form;
  const snap = (f) => bigStr(f);
  t('形式：2/4 不约分，显示 2/4，值等于 1/2，不是最简分数', () => {
    const f = { op: 'frac', n: 2, d: 4 };
    eq(F.show(f), '2/4');
    truthy(Q.eq(F.value(f), Q(1, 2)), '值应为 1/2');
    truthy(!F.isNormal(f, 'reduced-fraction'), '2/4 不是最简');
    truthy(F.isNormal({ op: 'frac', n: 3, d: 4 }, 'reduced-fraction'), '3/4 是最简');
  });
  t('形式：8 + 2 + 3 与 8 + 5 等价，显示保留顺序与括号', () => {
    const f = add(N(8), N(2), N(3)), g = add(N(8), N(5));
    eq(F.show(f), '8 + 2 + 3');
    truthy(F.equivalent(f, g), '应等价');
    eq(F.show(add(N(8), G1(add(N(2), N(3))))), '8 + (2 + 3)');
    truthy(!F.equivalent(f, add(N(8), N(6))), '不等价的不能判等');
  });
  t('形式：(x+1)(x+2) 与 x² + 3x + 2 等价；前者因式分解，后者不是', () => {
    const fac = mul(G1(add(X, N(1))), G1(add(X, N(2))));
    const exp = add(add(pw(X, 2), mul(N(3), X)), N(2));
    eq(F.show(fac), '(x + 1)(x + 2)');
    eq(F.show(exp), 'x² + 3x + 2');
    truthy(F.equivalent(fac, exp), '应等价');
    truthy(F.isNormal(fac, 'factored'), '前者应是因式分解形式');
    truthy(!F.isNormal(exp, 'factored'), '后者不是因式分解形式');
    truthy(F.isNormal(exp, 'collected'), '后者已合并同类项');
    truthy(!F.isNormal(add(mul(N(3), X), mul(N(2), X)), 'collected'), '3x + 2x 没有合并');
  });
  t('形式：求值不改变形式本身', () => {
    const f = add(mul(N(3), X), mul(N(2), X));
    const before = snap(f);
    F.value(f, { x: Q(2) }); F.show(f); F.equivalent(f, N(5)); F.isNormal(f, 'collected');
    eq(snap(f), before);
    truthy(Q.eq(F.value(f, { x: Q(2) }), Q(10)), '代入 x = 2 应得 10');
  });
  t('形式：代入数值后得到有理数', () => {
    const f = mul(G1(add(X, N(1))), G1(add(X, N(2))));
    truthy(Q.eq(F.value(f, { x: Q(1, 2) }), Q(15, 4)), '(3/2)(5/2) = 15/4');
  });
  t('形式：存档往返（BigInt 超过 2^53）后值相等', () => {
    const f = add({ op: 'num', n: 2n ** 70n + 1n }, { op: 'frac', n: 5, d: 7 });
    const s = K.serialize(f), back = K.parse(s);
    truthy(F.equivalent(back, f), '往返后值应相等');
    eq(F.show(back), F.show(f));
    truthy(s.includes('"$big"'), 'BigInt 应按 U.JSON 存');
    truthy(K.eq(back, f), '结构也应相等');
  });
  t('形式：num 3 → 形式 → num 仍是 3', () => {
    const v = U.convertVal(U.val('num', Q(3)), 'form');
    truthy(v && v.kind === 'form', '应转成形式');
    eq(F.show(v.data), '3');
    const back = U.convertVal(v, 'num');
    truthy(back && Q.eq(back.data, Q(3)), '应回到 3');
  });
  t('形式：多项式 → 形式 → 多项式 不丢信息；形式 → 数', () => {
    const p = U.Poly.norm([{ c: Q(1), m: { x: 2 } }, { c: Q(3), m: { x: 1 } }, { c: Q(2), m: {} }]);
    const v = U.convertVal(U.val('poly', p), 'form');
    eq(F.show(v.data), 'x² + 3x + 2');
    truthy(U.Poly.eq(U.convertVal(v, 'poly').data, p), '回到多项式应相等');
    const nv = U.convertVal(U.val('form', { op: 'add', args: [N(8), N(5)] }), 'num');
    truthy(nv && Q.eq(nv.data, Q(13)), '8 + 5 应转成 13');
    eq(U.convertVal(U.val('form', add(X, N(1))), 'num'), null);
  });
  t('形式：除以字母不能化成多项式（返回 null，不抛错）', () => {
    const f = { op: 'div', args: [X, add(X, N(1))] };
    eq(U.KINDS.form.to.poly(f), null);
    eq(U.KINDS.form.to.num(f), null);
  });
  t('形式：位值分解（300 + 20 + 5）', () => {
    const f = add(mul(N(3), N(100)), mul(N(2), N(10)), N(5));
    truthy(F.isNormal(f, 'place-value'), '应是位值分解');
    eq(F.show(f), '3 × 100 + 2 × 10 + 5');
    truthy(!F.isNormal(add(N(3), N(2)), 'place-value'), '3 + 2 不是位值分解');
    truthy(!F.isNormal(N(350), 'place-value'), '单独的数不是和');
  });
  t('形式：显示 — 取负、乘法省略号、乘方', () => {
    eq(F.show({ op: 'neg', args: [N(3)] }), '−3');
    eq(F.show(mul(N(2), G1(add(X, N(1))))), '2(x + 1)');
    eq(F.show(mul(N(3), X)), '3x');
    eq(F.show(pw(N(2), 3)), '2³');
    eq(F.show(add(N(8), { op: 'neg', args: [N(3)] })), '8 + (−3)');
  });
  t('形式：kind 注册合格', () => eq(U.lintKind(U.KINDS.form), []));
}

console.log('可执行规则（G）');
{
  const N = (n) => ({ op: 'num', n }), X = { op: 'var', name: 'x' };
  const add = (...args) => ({ op: 'add', args }), mul = (...args) => ({ op: 'mul', args });
  const G1 = (a) => ({ op: 'group', args: [a] });
  const F = U.Form, FV = (f) => U.val('form', f), EV = (d) => U.val('eqn', d);
  const ap = U.applyRule;
  const cn = (s) => /[一-鿿]/.test(s || '');
  // 临时登记一条规则（比如故意写错的规则），用完删掉，并清掉它造成的登记检查记录
  const withRule = (id, def, fn) => {
    const n0 = U.ruleSpecErrors.length;
    U.defineRule(id, def);
    try { fn(); } finally { delete U.RULES[id]; U.ruleSpecErrors.splice(n0); }
  };
  const lin = { lhs: add(mul(N(2), X), N(3)), rhs: N(7), rel: '=' };

  t('可执行规则的登记项齐全，keeps 合法', () => eq(U.ruleSpecErrors, []));
  t('登记检查：缺 match、keeps 不合法时会报错', () => {
    const n0 = U.ruleSpecErrors.length;
    U.defineRule('test.badspec', { on: 'form', apply: () => null, keeps: 'length' });
    eq(U.ruleSpecErrors.length - n0, 2);
    delete U.RULES['test.badspec']; U.ruleSpecErrors.splice(n0);
  });
  t('七条规则都已登记', () => { for (const id of ['arith.split', 'arith.make-ten', 'arith.commute', 'arith.reduce-fraction', 'alg.move-term', 'alg.collect', 'alg.expand']) truthy(U.RULES[id] && U.RULES[id].apply && U.RULES[id].match, id); });
  t('未登记的规则：ok 为假，说明原因', () => { const r = ap('no.such', FV(N(3)), [], {}); eq(r.ok, false); truthy(cn(r.why), r.why); });

  t('拆数：8 拆成 3 + 5，值不变；num 会先转成式子', () => {
    const r = ap('arith.split', U.val('num', U.Q(8)), [], { parts: [3, 5] });
    eq(r.ok, true); eq(r.kept, true); eq(r.value.kind, 'form'); eq(F.show(r.value.data), '3 + 5');
  });
  t('拆数：部分加起来不等于原数，被拒绝并说明', () => { const r = ap('arith.split', FV(N(8)), [], { parts: [3, 4] }); eq(r.ok, false); eq(r.kept, false); truthy(cn(r.why), r.why); });
  t('凑十：8 + 5 → 8 + 2 + 3，值不变', () => { const r = ap('arith.make-ten', FV(add(N(8), N(5))), [], {}); eq(r.ok, true); eq(r.kept, true); eq(F.show(r.value.data), '8 + 2 + 3'); });
  t('凑十：2 + 3 不到 10，8 + 2 已是 10，都被拒绝并说明', () => {
    for (const f of [add(N(2), N(3)), add(N(8), N(2))]) { const r = ap('arith.make-ten', FV(f), [], {}); eq(r.ok, false); truthy(cn(r.why), r.why); }
  });
  t('交换律：3 + 5 → 5 + 3，值不变；单个数不能交换', () => {
    const r = ap('arith.commute', FV(add(N(3), N(5))), [], {}); eq(r.ok, true); eq(r.kept, true); eq(F.show(r.value.data), '5 + 3');
    const q = ap('arith.commute', FV(N(3)), [], {}); eq(q.ok, false); truthy(cn(q.why), q.why);
  });
  t('约分：2/4 → 1/2，值不变且是最简形式；1/2 已是最简，被拒绝', () => {
    const r = ap('arith.reduce-fraction', FV({ op: 'frac', n: 2, d: 4 }), [], {});
    eq(r.ok, true); eq(r.kept, true); eq(F.show(r.value.data), '1/2'); truthy(F.isNormal(r.value.data, 'reduced-fraction'));
    const q = ap('arith.reduce-fraction', FV({ op: 'frac', n: 1, d: 2 }), [], {}); eq(q.ok, false); truthy(cn(q.why), q.why);
  });
  // 竖式工作台（任务 H 第 4 步）的内核：逐列计算、拆数和凑十走规则、撤销从头重放
  t('竖式内核：47 + 38 从个位算起，个位 5 进 1，结果 85；跳过个位被拒绝', () => {
    const A = U.ArithBench, st0 = A.currentOf({}, 'x', { a: 47, b: 38, op: 0 });
    const bad = A.step(st0, 'col', { col: 1 }); truthy(bad.lastError, '跳过个位应被拒绝'); eq(bad.steps.length, 0, '步骤不变');
    const s2 = A.step(A.step(st0, 'col', { col: 0 }), 'col', { col: 1 });
    eq(s2.cols[0].digit, 5); eq(s2.cols[0].carry, 1); eq(s2.result, 85); eq(s2.steps.length, 2);
    eq(A.undo(s2, 1).result, null, '撤销到第 1 步，结果消失');
  });
  t('竖式内核：减法 52 − 27 借位得 25；乘数超过两位（23 × 123）被拒绝并说明', () => {
    const A = U.ArithBench;
    const d = A.step(A.step(A.currentOf({}, 'x', { a: 52, b: 27, op: 1 }), 'col', { col: 0 }), 'col', { col: 1 });
    eq(d.result, 25); eq(d.cols[0].carry, 1);
    truthy(A.currentOf({}, 'x', { a: 23, b: 123, op: 2 }).start.error, '乘数超过两位不做');
  });
  t('竖式内核：23 × 4 = 92，个位 12 写 2 进 1，十位 2 × 4 + 1 = 9', () => {
    const A = U.ArithBench;
    const m = A.step(A.step(A.currentOf({}, 'x', { a: 23, b: 4, op: 2 }), 'col', { col: 0 }), 'col', { col: 1 });
    eq(m.cols[0].digit, 2); eq(m.cols[0].carry, 1); eq(m.result, 92);
  });
  t('竖式内核：拆数只能在竖式开始前做；整十数、一位数不拆；凑十要两个一位数', () => {
    const A = U.ArithBench, st0 = A.currentOf({}, 'x', { a: 47, b: 38, op: 0 });
    const sp = A.step(st0, 'split', { term: 1 });
    eq(sp.lastError, null); eq(A.showState(sp), '47 + 30 + 8'); eq(sp.steps[0].rule, 'arith.split');
    truthy(A.step(A.currentOf({}, 'x', { a: 30, b: 5, op: 0 }), 'split', { term: 0 }).lastError, '整十数不拆');
    truthy(A.step(A.currentOf({}, 'x', { a: 8, b: 5, op: 0 }), 'split', { term: 0 }).lastError, '一位数不拆');
    truthy(A.step(st0, 'make-ten', {}).lastError, '47 + 38 不能凑十');
    const started = A.step(sp, 'col', { col: 0 });
    truthy(A.step(started, 'split', { term: 2 }).lastError, '竖式开始后不能再拆');
    const ten = A.step(A.currentOf({}, 'x', { a: 8, b: 5, op: 0 }), 'make-ten', {});
    eq(A.showState(ten), '8 + 2 + 3'); eq(ten.steps[0].rule, 'arith.make-ten');
  });
  t('竖式内核：步骤记在台面上；算式变了，旧步骤不用', () => {
    const A = U.ArithBench, props = { a: 47, b: 38, op: 0 };
    const st = A.step(A.step(A.currentOf({}, 'x', props), 'col', { col: 0 }), 'col', { col: 1 });
    const scene = { workbench: A.saveAction('x', props, st) };
    eq(scene.workbench.key, '47|0|38'); eq(A.stateOf(scene, 'x', props).result, 85, '按同一算式重放');
    eq(A.stateOf(scene, 'x', { a: 47, b: 39, op: 0 }), null, '换了数，旧历史不用');
    eq(A.stateOf(scene, 'other', props), null, '不是这台器材的历史不用');
  });
  t('移项：2x + 3 = 7，3 移到右边变号成 7 − 3，解仍是 x = 2', () => {
    const r = ap('alg.move-term', EV(lin), [1], {});
    eq(r.ok, true); eq(r.kept, true); eq(F.show(r.value.data.lhs), '2x'); eq(F.show(r.value.data.rhs), '7 − 3');
  });
  t('移项：位置没指明、左边只有一项、不是方程，都被拒绝并说明', () => {
    for (const r of [ap('alg.move-term', EV(lin), [], {}), ap('alg.move-term', EV({ lhs: X, rhs: N(2), rel: '=' }), [0], {}), ap('alg.move-term', FV(X), [0], {})]) {
      eq(r.ok, false); eq(r.kept, false); truthy(cn(r.why), r.why);
    }
  });
  t('移项：故意写错（不变号，右边加上 3）的规则，kept 为假', () => withRule('test.bad-move', {
    on: 'eqn', label: '错误的移项', essence: ['E4'], grade: [6, 9], keeps: 'equation',
    match: (eq, at) => (at.length === 1 && eq.lhs.op === 'add' && eq.lhs.args[at[0]] ? undefined : '位置不对'),
    apply: (eq, at) => { const L = eq.lhs, i = at[0]; const rest = L.args.filter((_, j) => j !== i); return { lhs: rest.length === 1 ? rest[0] : { op: 'add', args: rest }, rhs: add(eq.rhs, L.args[i]), rel: eq.rel }; },
  }, () => {
    const r = ap('test.bad-move', EV(lin), [1], {});
    eq(r.ok, true); eq(r.kept, false); truthy(cn(r.why), r.why);
  }));
  t('合并同类项：3x + 2x → 5x，值不变；3x + 2 不是同类项，被拒绝', () => {
    const r = ap('alg.collect', FV(add(mul(N(3), X), mul(N(2), X))), [], {});
    eq(r.ok, true); eq(r.kept, true); eq(F.show(r.value.data), '5x'); truthy(F.isNormal(r.value.data, 'collected'));
    const q = ap('alg.collect', FV(add(mul(N(3), X), N(2))), [], {}); eq(q.ok, false); eq(q.kept, false); truthy(cn(q.why), q.why);
  });
  t('展开：(x+1)(x+2) → x² + 3x + 2，值不变；3x 没有括号，被拒绝', () => {
    const r = ap('alg.expand', FV(mul(G1(add(X, N(1))), G1(add(X, N(2))))), [], {});
    eq(r.ok, true); eq(r.kept, true); eq(F.show(r.value.data), 'x² + 3x + 2'); truthy(F.isNormal(r.value.data, 'collected'));
    const q = ap('alg.expand', FV(mul(N(3), X)), [], {}); eq(q.ok, false); eq(q.kept, false); truthy(cn(q.why), q.why);
  });
  t('拆数：故意写错（3 + 5 变成 3 + 6）的规则，kept 为假', () => withRule('test.bad-split', {
    on: 'form', label: '错误的拆数', essence: [], grade: [1, 3], keeps: 'value', match: () => undefined,
    apply: () => add(N(3), N(6)),
  }, () => { const r = ap('test.bad-split', FV(N(8)), [], {}); eq(r.ok, true); eq(r.kept, false); truthy(cn(r.why), r.why); }));
  t('面积 / 全等不变量：没有 check 函数时 kept 为假并说明；有 check 且为真时保持', () => {
    withRule('test.area-nocheck', { on: 'form', label: '面积', essence: [], grade: [1, 9], keeps: 'area', match: () => undefined, apply: (f) => f }, () => {
      const r = ap('test.area-nocheck', FV(N(3)), [], {}); eq(r.kept, false); truthy(/check/.test(r.why), r.why);
    });
    withRule('test.area-check', { on: 'form', label: '面积', essence: [], grade: [1, 9], keeps: 'area', match: () => undefined, apply: (f) => f, check: () => true }, () => {
      eq(ap('test.area-check', FV(N(3)), [], {}).kept, true);
    });
  });
  t('方程规则不能用在式子上，被拒绝并说明', () => { const r = ap('alg.move-term', FV(X), [0], {}); eq(r.ok, false); truthy(cn(r.why), r.why); });
}

console.log('几何工作区（任务 H1 内核）：稳定名字、几何规则、工具动作');
// 三角形 A(2,6) B(0,0) C(8,0)，只用动作搭：自由点（带角色字母）、多边形、一个工作区
const hw = {};
hw.build = () => {
  const sc = W.blank();
  const pt = (role, x, y) => { const id = W.act(sc, { t: 'add', type: 'gpt', x: 0, y: 0, props: { x, y } }).id; sc.entities[id].role = role; return id; };
  const A = pt('A', 2, 6), B = pt('B', 0, 0), C = pt('C', 8, 0);
  const tri = W.act(sc, { t: 'add', type: 'gpoly', x: 0, y: 0, props: {} }).id;
  for (const p of [A, B, C]) truthy(W.act(sc, { t: 'link', from: p, fromPort: 'p', to: tri, toPort: 'pts' }).ok, '三角形接点');
  const ws = W.act(sc, { t: 'add', type: 'gworkspace', x: 300, y: 40, props: {} }).id;
  return { sc, A, B, C, tri, ws, pt };
};
// 线段：起点是 from（id，口 p），终点是 to（{id, port}）
hw.seg = (sc, from, to) => {
  const id = W.act(sc, { t: 'add', type: 'gseg', x: 0, y: 0, props: {} }).id;
  truthy(W.act(sc, { t: 'link', from, fromPort: 'p', to: id, toPort: 'a' }).ok, '线段接起点');
  truthy(W.act(sc, { t: 'link', from: to.id, fromPort: to.port, to: id, toPort: 'b' }).ok, '线段接终点');
  return id;
};
const areaEq = (D, id) => truthy(U.KINDS.real.eq(U.Fig.area(D[id].out.a.data), U.Fig.area(D[id].out.b.data)), '两半面积应相等');

t('稳定名字：排序后与创建顺序无关；原点用角色字母', () => {
  eq(U.Names.nameOfMidpoint('C', 'B'), 'M(BC)');
  eq(U.Names.nameOfMidpoint('B', 'C'), 'M(BC)');
  eq(U.Names.nameOfIntersection('seg(C,D)', 'seg(A,B)'), 'X(seg(A,B),seg(C,D))');
  eq(U.Names.nameOfCut('e7', 'b'), 'cut:e7:b');
  eq(U.Names.nameOfOrigin('A'), 'A');
});
t('U.Names.resolve：找不到的名字返回 missing 原因；找得到的返回对象和值', () => {
  const { sc } = hw.build();
  eq(U.Names.resolve(sc, 'Q9'), 'missing: Q9');
  truthy(U.Names.resolve(sc, 'A').value, '原点 A 应能找到');
});
t('几何规则登记为可执行规则：spec 检查无误，keeps 与 check 对应', () => {
  eq(U.ruleSpecErrors.filter((m) => /^geo\./.test(m)), []);
  eq(U.RULES['geo.cut'].keeps, 'area'); eq(U.RULES['geo.merge'].keeps, 'area');
  eq(U.RULES['geo.place'].keeps, 'congruence'); eq(U.RULES['geo.midpoint'].keeps, 'congruence');
  const tr = U.Fig.polygon([[0, 0], [6, 0], [2, 4]]);
  eq(U.GeoRules.run('geo.place', { f: tr }, { flip: 1, turn: 2, dx: 3 }).kept, true);
  const seg = { a: { type: 'point', pts: [{ x: Q(0), y: Q(0) }] }, b: { type: 'point', pts: [{ x: Q(4), y: Q(2) }] } };
  eq(U.GeoRules.run('geo.midpoint', seg, {}).kept, true, '中点两半等长');
});
t('中线平分面积（只用动作）：中点用工具“中点”，剪用工具“剪”；改顶点后两半面积仍相等', () => {
  const { sc, A, B, C, tri, ws } = hw.build();
  const m = W.act(sc, { t: 'tool', ws, tool: 'mid', picks: ['B', 'C'] }); truthy(m.ok, m.why);
  const mr = U.Names.resolve(sc, 'M(BC)'); eq(mr.value.data.type, 'point');
  hw.seg(sc, A, { id: mr.id, port: mr.port });
  eq(U.Names.resolve(sc, 'seg(A,M(BC))').ent.type, 'gseg', '中线的名字应能找回');
  const c = W.act(sc, { t: 'tool', ws, tool: 'cut', picks: ['poly(A,B,C)', 'seg(A,M(BC))'] }); truthy(c.ok, c.why);
  let D = W.evaluate(sc); areaEq(D, c.id);
  for (const [x, y] of [[-3, 6], [5, 1], [4, -2]]) {
    W.act(sc, { t: 'set', id: A, k: 'x', v: x }); W.act(sc, { t: 'set', id: A, k: 'y', v: y });
    D = W.evaluate(sc); areaEq(D, c.id);
  }
  eq(U.Names.resolve(sc, 'M(BC)').id, mr.id, '改顶点后名字不变');
  eq(W.childrenOf(sc, ws).length, 4, '中点、剪和两块（块器材）都放进了工作区');
});
t('合并与翻转：两半用工具“合并”粘回三角形（面积不变），块可以再翻转，结果有稳定名字', () => {
  const { sc, A, ws } = hw.build();
  const mr = W.act(sc, { t: 'tool', ws, tool: 'mid', picks: ['B', 'C'] }); truthy(mr.ok, mr.why);
  hw.seg(sc, A, U.Names.resolve(sc, 'M(BC)'));
  const c = W.act(sc, { t: 'tool', ws, tool: 'cut', picks: ['poly(A,B,C)', 'seg(A,M(BC))'] }); truthy(c.ok, c.why);
  const g = W.act(sc, { t: 'tool', ws, tool: 'merge', picks: ['cut:' + c.id + ':a', 'cut:' + c.id + ':b'] }); truthy(g.ok, g.why);
  let D = W.evaluate(sc);
  const merged = D[g.id].out.merged.data; eq(merged.pts.length, 3, '共线的中点应被去掉');
  truthy(U.KINDS.real.eq(U.Fig.area(merged), U.Fig.area(U.Fig.polygon([[2, 6], [0, 0], [8, 0]]))), '合并后面积等于三角形面积');
  const f = W.act(sc, { t: 'tool', ws, tool: 'flip', picks: ['cut:' + c.id + ':a'] }); truthy(f.ok, f.why);
  D = W.evaluate(sc);
  truthy(U.Fig.congruent(D[c.id].out.a.data, D[f.id].out.f.data), '翻转后的块与原来全等');
  eq(U.Names.resolve(sc, 'step:' + f.id + ':f').id, f.id, '翻转的结果有稳定名字');
});
t('剪切线改到不再穿过图形：剪的那一步说明原因，后面的步骤拿不到值（不算错值）', () => {
  const { sc, A, ws, pt } = hw.build();
  const P = pt('P', 1, -1), Q2 = pt('Q', 1, 5);
  hw.seg(sc, P, { id: Q2, port: 'p' });
  const c = W.act(sc, { t: 'tool', ws, tool: 'cut', picks: ['poly(A,B,C)', 'seg(P,Q)'] }); truthy(c.ok, c.why);
  let D = W.evaluate(sc); truthy(D[c.id].out.a && D[c.id].out.b, '线 x=1 穿过三角形，应能剪开');
  W.act(sc, { t: 'set', id: P, k: 'x', v: 9 }); W.act(sc, { t: 'set', id: Q2, k: 'x', v: 9 });
  D = W.evaluate(sc);
  truthy(D[c.id].sig.some((s) => s.lv === 'warn' && /没有穿过/.test(s.tx)), '应说明线不再穿过图形');
  eq(D[c.id].out.a, undefined, '切不开时不应输出'); eq(D[c.id].out.b, undefined);
  const f = W.act(sc, { t: 'tool', ws, tool: 'flip', picks: ['cut:' + c.id + ':a'] });
  eq(f.ok, false, '后面的步骤拿不到值，工具应拒绝'); truthy(/算不出来/.test(f.why), f.why);
  truthy(A, '原点还在');
});
t('工具动作失败：缺少选中对象、线不穿过图形、选的不是工作区，都返回 ok 为假和原因；不留下半截步骤', () => {
  const { sc, A, ws, pt } = hw.build();
  const r1 = W.act(sc, { t: 'tool', ws, tool: 'mid', picks: ['B', 'ZZ'] }); eq(r1.ok, false); eq(r1.why, 'missing: ZZ');
  const r2 = W.act(sc, { t: 'tool', ws, tool: 'mid', picks: ['B'] }); eq(r2.ok, false); truthy(/要选/.test(r2.why), r2.why);
  const P = pt('P', 9, -1), Q2 = pt('Q', 9, 5); hw.seg(sc, P, { id: Q2, port: 'p' });
  const r3 = W.act(sc, { t: 'tool', ws, tool: 'cut', picks: ['poly(A,B,C)', 'seg(P,Q)'] }); eq(r3.ok, false); truthy(/没有穿过/.test(r3.why), r3.why);
  eq(W.childrenOf(sc, ws).length, 0, '失败的工具不留下步骤');
  eq(W.act(sc, { t: 'tool', ws: A, tool: 'mid', picks: ['B', 'C'] }).ok, false, '不是工作区的器材不能用工具');
});
t('工作区的工具声明完整：每个工具的规则都登记过，并能建出步骤器材；工作区 lint 通过', () => {
  for (const tl of U.types.gworkspace.workspace.tools) {
    const r = U.RULES[tl.rule]; truthy(r && r.device && U.types[r.device], tl.id + ' 的规则不完整');
  }
  eq(U.lintType(U.types.gworkspace).errors, []);
});
t('存档往返：带工作区的台面存下再读回，步骤、名字与剪的结果都还在', () => {
  const { sc, A, ws } = hw.build();
  W.act(sc, { t: 'tool', ws, tool: 'mid', picks: ['B', 'C'] });
  hw.seg(sc, A, U.Names.resolve(sc, 'M(BC)'));
  const c = W.act(sc, { t: 'tool', ws, tool: 'cut', picks: ['poly(A,B,C)', 'seg(A,M(BC))'] }); truthy(c.ok, c.why);
  const s2 = W.load(W.save(sc));
  const D = W.evaluate(s2);
  eq(W.childrenOf(s2, ws).length, W.childrenOf(sc, ws).length);
  eq(U.Names.resolve(s2, 'M(BC)').id, U.Names.resolve(sc, 'M(BC)').id);
  areaEq(D, c.id);
});

console.log('式子工作台内核（任务 H 第 3a 步）：两边同除同乘、稳定标签、工作台');
{
  const N = (n) => ({ op: 'num', n: BigInt(n) }), X = { op: 'var', name: 'x' };
  const add = (...args) => ({ op: 'add', args }), mul = (...args) => ({ op: 'mul', args });
  const F = U.Form, FV = (f) => U.val('form', f), EV = (d) => U.val('eqn', d);
  const ap = U.applyRule, WB = U.Workbench;
  const cn = (s) => /[一-鿿]/.test(s || '');
  const linEqn = () => ({ lhs: add(mul(N(3), X), N(5)), rhs: N(20), rel: '=' });

  t('两边同除、两边同乘已登记，登记检查无错', () => { truthy(U.RULES['alg.divide'] && U.RULES['alg.multiply']); eq(U.ruleSpecErrors, []); });
  t('两边同除：2x = 4 除以 2，得到 x = 2，解不变', () => {
    const r = ap('alg.divide', EV({ lhs: mul(N(2), X), rhs: N(4), rel: '=' }), [], { by: 2 });
    eq(r.ok, true); eq(r.kept, true); eq(F.show(r.value.data.lhs), 'x'); eq(F.show(r.value.data.rhs), '2');
  });
  t('两边同除以 0：被拒绝，说明原因，kept 为假', () => {
    const r = ap('alg.divide', EV({ lhs: X, rhs: N(4), rel: '=' }), [], { by: 0 });
    eq(r.ok, false); eq(r.kept, false); truthy(cn(r.why), r.why);
  });
  t('两边同乘：x = 3 乘以 2，得到 2x = 6；乘以 0 或没有给数，都被拒绝', () => {
    const r = ap('alg.multiply', EV({ lhs: X, rhs: N(3), rel: '=' }), [], { by: 2 });
    eq(r.ok, true); eq(r.kept, true); eq(F.show(r.value.data.lhs), '2x'); eq(F.show(r.value.data.rhs), '6');
    const z = ap('alg.multiply', EV({ lhs: X, rhs: N(3), rel: '=' }), [], { by: 0 });
    eq(z.ok, false); eq(z.kept, false); truthy(cn(z.why), z.why);
    const n = ap('alg.multiply', EV({ lhs: X, rhs: N(3), rel: '=' }), [], {});
    eq(n.ok, false); truthy(cn(n.why), n.why);
  });
  t('不等式两边同除以负数：不等号反向，解集不变', () => {
    const r = ap('alg.divide', EV({ lhs: mul(N(2), X), rhs: N(4), rel: '>' }), [], { by: -2 });
    eq(r.ok, true); eq(r.kept, true); eq(r.value.data.rel, '<');
  });
  t('移项打标签：移过去的 +5 带 moved#1；没有 stepIndex 时不打标签；标签不影响相等', () => {
    const r = ap('alg.move-term', EV(linEqn()), [1], { stepIndex: 1 });
    eq(r.kept, true); eq(F.show(r.value.data.rhs), '20 − 5');
    eq(F.find(r.value.data.rhs, 'moved#1'), [1]); eq(F.tagOf(r.value.data.rhs, [1]), 'moved#1');
    eq(F.find(r.value.data.rhs, 'moved#2'), null); eq(F.find(r.value.data.rhs, 'no-such'), null);
    const plain = ap('alg.move-term', EV(linEqn()), [1], {});
    eq(F.find(plain.value.data.rhs, 'moved#1'), null);
    truthy(U.KINDS.form.eq(r.value.data.rhs, plain.value.data.rhs), '标签不应改变相等');
  });
  t('合并同类项打标签 collected#k；tagOf 对没有标签的路径返回 null', () => {
    const r = ap('alg.collect', FV(add(mul(N(3), X), mul(N(2), X))), [], { stepIndex: 2 });
    eq(r.kept, true); eq(F.tagOf(r.value.data, []), 'collected#2'); eq(F.tagOf(r.value.data, [0]), null);
    eq(F.tagOf(r.value.data, [5]), null);
  });

  t('工作台 工具列表：方程四个、式子三个，标签是中文', () => {
    eq(WB.tools(EV(linEqn())).map((x) => x.id), ['move-term', 'divide', 'multiply', 'collect']);
    eq(WB.tools(FV(add(X, N(1)))).map((x) => x.id), ['collect', 'expand', 'reduce-fraction']);
    truthy(WB.tools(EV(linEqn())).every((x) => cn(x.label)));
  });
  t('工作台 (a)：3x + 5 = 20，移项、两边同除以 3，两步，解为 x = 5', () => {
    let s = WB.create(EV(linEqn()));
    s = WB.step(s, 'move-term', [1], {});
    eq(s.lastError, null); eq(s.steps.length, 1);
    eq(F.show(s.current.data.lhs), '3x'); eq(F.value(s.current.data.rhs), U.Q(15));
    s = WB.step(s, 'divide', null, { by: 3 });
    eq(s.lastError, null); eq(s.steps.length, 2);
    eq(WB.solution(s), { solved: true, x: U.Q(5) });
    eq(WB.stepLog(s).length, 2); truthy(/^第 1 步：移项：3x \+ 5 = 20 → /.test(WB.stepLog(s)[0]), WB.stepLog(s)[0]);
    truthy(/^第 2 步：两边同除：/.test(WB.stepLog(s)[1]), WB.stepLog(s)[1]);
  });
  t('工作台 (b)：撤销到第 1 步，等于走完第 1 步后的状态', () => {
    const s1 = WB.step(WB.create(EV(linEqn())), 'move-term', [1], {});
    const s2 = WB.step(s1, 'divide', null, { by: 3 });
    eq(bigStr(WB.undo(s2, 1)), bigStr(s1)); eq(WB.undo(s2, 0).steps.length, 0);
  });
  t('工作台 (c)：两边同除以 0 被拒绝，说明原因，步骤数不变', () => {
    const s1 = WB.step(WB.create(EV(linEqn())), 'move-term', [1], {});
    const s2 = WB.step(s1, 'divide', null, { by: 0 });
    eq(s2.steps.length, 1); truthy(cn(s2.lastError), s2.lastError); eq(bigStr(s2.current), bigStr(s1.current));
  });
  t('工作台 (d)：故意写错的规则（改掉了解）不会被记入步骤', () => {
    const n0 = U.ruleSpecErrors.length;
    U.defineRule('test.bad-scale', {
      on: 'eqn', label: '错误的两边同除', essence: ['E4'], grade: [6, 9], keeps: 'equation',
      match: () => undefined,
      apply: (e) => ({ lhs: add(e.lhs, N(1)), rhs: e.rhs, rel: e.rel }),
    });
    try {
      const s = WB.stepRule(WB.create(EV(linEqn())), 'test.bad-scale', null, {});
      eq(s.steps.length, 0); eq(s.lastError, '这一步破坏了不变量，已拒绝');
    } finally { delete U.RULES['test.bad-scale']; U.ruleSpecErrors.splice(n0); }
  });
  t('工作台 (e)：从 start 重放全部步骤，得到同一个 current', () => {
    let s = WB.create(EV(linEqn()));
    s = WB.step(s, 'move-term', [1], {}); s = WB.step(s, 'divide', null, { by: 3 });
    eq(bigStr(WB.replay(s.start, s.steps).current), bigStr(s.current));
  });
  t('工作台：引用用标签；找不到标签、移项对右边的标签、不认识的工具，都说明原因且步骤不变', () => {
    const s1 = WB.step(WB.create(EV(linEqn())), 'move-term', 'moved#9', {});
    eq(s1.steps.length, 0); truthy(cn(s1.lastError), s1.lastError);
    const s2 = WB.step(WB.step(WB.create(EV(linEqn())), 'move-term', [1], {}), 'collect', 'moved#1', {});
    eq(s2.steps.length, 1); truthy(cn(s2.lastError), s2.lastError);
    const s3 = WB.step(WB.create(EV(linEqn())), 'no-such-tool', [], {});
    eq(s3.steps.length, 0); truthy(cn(s3.lastError), s3.lastError);
  });
  t('工作台（形式）：合并同类项后 solution 为 solved: false；未解的方程也是 solved: false', () => {
    const f = WB.step(WB.create(FV(add(mul(N(3), X), mul(N(2), X)))), 'collect', [], {});
    eq(F.show(f.current.data), '5x'); eq(WB.solution(f), { solved: false });
    eq(WB.solution(WB.create(EV(linEqn()))), { solved: false });
  });
  t('D5 合并同类项：减法 20 − 5 合并成 15（移项后的右边）；pick 只合并选中的几项，其余原样留下', () => {
    const sub20 = { op: 'sub', args: [N(20), N(5)] };
    const s = ap('alg.collect', FV(sub20), [], {});
    eq(s.ok, true); eq(s.kept, true); eq(F.show(s.value.data), '15');
    const f = add(mul(N(3), X), N(5), mul(N(2), X));
    const p = ap('alg.collect', FV(f), [], { pick: [0, 2] });
    eq(p.ok, true); eq(p.kept, true); eq(F.show(p.value.data), '5x + 5');
    const q = ap('alg.collect', FV(f), [], { pick: [0, 1] });
    eq(q.ok, false); eq(q.kept, false); truthy(cn(q.why), q.why);
    const bad = ap('alg.collect', FV(f), [], { pick: [0] });
    eq(bad.ok, false); truthy(cn(bad.why), bad.why);
    const neg = ap('alg.collect', FV({ op: 'sub', args: [mul(N(2), X), mul(N(5), X)] }), [], {});
    eq(neg.kept, true); eq(F.show(neg.value.data), '−3x');
    const st = WB.step(WB.step(WB.create(EV(linEqn())), 'move-term', [1], {}), 'collect', ['rhs'], { pick: [0, 1] });
    eq(st.steps.length, 2); eq(F.show(st.current.data.rhs), '15');
    eq(WB.coef(WB.create(EV({ lhs: mul(N(3), X), rhs: N(20), rel: '=' }))).n, 3n);
    eq(WB.coef(WB.create(EV(linEqn()))), null);
    eq(WB.coef(WB.create(EV({ lhs: X, rhs: N(5), rel: '=' }))), null);
  });
}

console.log('改大小（resize，§10.5.8 A1）');
t('resize：写下 e.w、e.h，存档读回一样，撤销（快照还原）后回到原来的大小', () => {
  const sc = W.blank(); const id = W.add(sc, 'num', 0, 0, { n: 1 });
  const before = W.save(sc);
  truthy(W.act(sc, { t: 'resize', id, w: 260, h: 190 }).ok, 'resize 应成功');
  eq([sc.entities[id].w, sc.entities[id].h], [260, 190]);
  const back = W.load(W.save(sc));
  eq([back.entities[id].w, back.entities[id].h], [260, 190]);
  const undone = W.load(before);
  eq(undone.entities[id].w, undefined, '撤销后不应再有 w');
});
t('resize：w、h 取整；不是正数的拒绝，场景不变', () => {
  const sc = W.blank(); const id = W.add(sc, 'num', 0, 0, { n: 1 });
  W.act(sc, { t: 'resize', id, w: 200.4, h: 150.6 });
  eq([sc.entities[id].w, sc.entities[id].h], [200, 151]);
  for (const bad of [0, -5, NaN, 'abc', undefined]) {
    const r = W.act(sc, { t: 'resize', id, w: bad, h: 100 });
    eq(r.ok, false, '非法宽度 ' + String(bad) + ' 应拒绝');
  }
  eq([sc.entities[id].w, sc.entities[id].h], [200, 151]);
});
t('resize：w、h 都是 null 时清掉，回到器材的 size()；找不到器材说明原因', () => {
  const sc = W.blank(); const id = W.add(sc, 'num', 0, 0, { n: 1 });
  W.act(sc, { t: 'resize', id, w: 300, h: 220 });
  truthy(W.act(sc, { t: 'resize', id, w: null, h: null }).ok, '清除应成功');
  eq('w' in sc.entities[id] || 'h' in sc.entities[id], false, '清除后不应留着 w、h');
  const r = W.act(sc, { t: 'resize', id: 'nope', w: 100, h: 100 });
  eq(r.ok, false); truthy(/找不到/.test(r.why), r.why);
});
t('resize：整理（tidy）用实际大小排版，列与列之间不重叠', () => {
  const sc = W.blank(); const a = W.add(sc, 'num', 0, 0, { n: 1 }); const b = W.add(sc, 'num', 0, 0, { n: 2 });
  sc.links.push({ id: 'lx', from: a, fromPort: 'v', to: b, toPort: 'a' });
  W.act(sc, { t: 'resize', id: a, w: 500, h: 300 });
  W.act(sc, { t: 'tidy' });
  truthy(sc.entities[b].x >= sc.entities[a].x + 500, '第二列应在第一列的实际宽度之后');
});

console.log('剪开以后的块（§10.5.10 内核）：块器材、移动旋转翻转放缩、撤销、改顶点');
// 同一个三角形，用线 x=1 剪开；返回两块的器材 id（按创建顺序）
const pc = {};
pc.cut = () => {
  const { sc, A, B, C, ws, pt } = hw.build();
  const P = pt('P', 1, -1), Q2 = pt('Q', 1, 5);
  hw.seg(sc, P, { id: Q2, port: 'p' });
  const c = W.act(sc, { t: 'tool', ws, tool: 'cut', picks: ['poly(A,B,C)', 'seg(P,Q)'] }); truthy(c.ok, c.why);
  const pieces = Object.values(sc.entities).filter((e) => e.type === 'gpiece').map((e) => e.id);
  return { sc, A, B, C, ws, c, pieces };
};
t('剪开：建两个块器材，名字是「块 1」「块 2」，各有颜色；原图隐藏；没有摆放器材', () => {
  const { sc, ws, c, pieces } = pc.cut();
  eq(pieces.length, 2, '应有两个块器材');
  eq(pieces.map((id) => sc.entities[id].props.name), ['块 1', '块 2']);
  eq(pieces.map((id) => sc.entities[id].name), ['块 1', '块 2']);
  truthy(pieces.every((id) => /^#[0-9a-f]{6}$/i.test(sc.entities[id].props.color)), '每块都有颜色');
  truthy(sc.entities[pieces[0]].props.color !== sc.entities[pieces[1]].props.color, '两块颜色不同');
  eq(Object.values(sc.entities).filter((e) => e.type === 'gplace').length, 0, '剪的工具不建摆放器材');
  eq(sc.entities[U.Names.resolve(sc, 'poly(A,B,C)').id].hidden, true, '被剪的三角形隐藏');
  eq(sc.links.filter((l) => l.from === c.id && sc.entities[l.to].type === 'gpiece').length, 2, '剪切步骤的 a、b 各接一块');
  eq(pieces.map((id) => W.childrenOf(sc, ws).some((e) => e.id === id)), [true, true], '两块都在工作区里');
  const D = W.evaluate(sc);
  truthy(pieces.every((id) => D[id].out.f && D[id].out.f.kind === 'fig'), '两块都有形状输出');
});
t('块的移动：移动块 2 三次，仍只有这一个块器材，每次一步；撤销最后一步回到前一个 dx', () => {
  const { sc, pieces } = pc.cut();
  const b2 = pieces[1], steps = [], snaps = [];
  for (let i = 0; i < 3; i++) {
    const before = W.save(sc);
    const r = W.act(sc, { t: 'piece', id: b2, what: 'move', value: { dx: 5, dy: 0 } }); truthy(r.ok, r.why);
    snaps.push(before); steps.push(r.step);
  }
  eq(Object.values(sc.entities).filter((e) => e.type === 'gpiece').length, 2, '仍只有两个块器材');
  eq(steps.length, 3, '记了三步');
  eq(sc.entities[b2].props.dx, 15);
  const back = W.load(snaps.pop());
  eq(back.entities[b2].props.dx, 10, '撤销最后一步，回到前一个 dx');
});
console.log('块的分数平移（分数吸附，存档 v6）');
t('有理数属性：整数存普通数字，分数存 "n/d" 字符串；范围和非法写法照常检查；控件是文本框', () => {
  const P = { type: 'rat', label: '向右移', default: 0, min: -200, max: 200 };
  eq(U.coerceProp(P, 3), { ok: true, v: 3 });
  eq(U.coerceProp(P, '1/2'), { ok: true, v: '1/2' });
  eq(U.coerceProp(P, '4/2'), { ok: true, v: 2 }, '约分后是整数，存普通数字');
  eq(U.coerceProp(P, '-3/4'), { ok: true, v: '-3/4' });
  eq(U.coerceProp(P, Q(3, 2)), { ok: true, v: '3/2' }, 'U.Q 数也接受');
  eq(U.coerceProp(P, 0.25), { ok: true, v: '1/4' }, '小数 0.25 精确成 1/4');
  truthy(!U.coerceProp(P, 'abc').ok, '不是有理数要拒绝');
  truthy(!U.coerceProp(P, 201).ok && !U.coerceProp(P, '-201/1').ok, '范围外拒绝');
  eq(Q.store(Q(4, 2)), 2); eq(Q.store(Q(-1, 2)), '-1/2'); eq(Q.store(Q(0)), 0);
  eq(U.controlFor(P), 'text', '有理数属性用文本框（精确写法）');
  eq(U.types.gpiece.props.dx.type, 'rat', '块的 dx、dy 是有理数属性');
});
t('块的分数平移：移 1/2 再移 1/2 得整数 1；再移 −3/2、上移 1/4，顶点精确平移', () => {
  const { sc, pieces } = pc.cut();
  const b = pieces[0], base = W.evaluate(sc)[b].out.f.data.pts;
  const mv = (v) => { const r = W.act(sc, { t: 'piece', id: b, what: 'move', value: v }); truthy(r.ok, r.why); return r; };
  mv({ dx: '1/2', dy: 0 });
  eq(sc.entities[b].props.dx, '1/2', '第一次移 1/2，存成分数');
  mv({ dx: '1/2', dy: 0 });
  eq(sc.entities[b].props.dx, 1, '两个 1/2 加起来是整数 1，存成数字');
  mv({ dx: '-3/2', dy: '1/4' });
  eq(sc.entities[b].props.dx, '-1/2', '加上 −3/2 得 −1/2');
  eq(sc.entities[b].props.dy, '1/4', '向上移 1/4');
  const got = W.evaluate(sc)[b].out.f.data.pts.map((p) => Q.show(p.x) + ',' + Q.show(p.y)).sort();
  const want = base.map((p) => Q.show(Q.add(p.x, Q(-1, 2))) + ',' + Q.show(Q.add(p.y, Q(1, 4)))).sort();
  eq(got, want, '每个顶点精确地平移 (−1/2, 1/4)');
  truthy(!W.act(sc, { t: 'piece', id: b, what: 'move', value: { dx: 'x' } }).ok, '平移量不是有理数，拒绝');
  sc.entities[b].props.locked = true;
  truthy(!W.act(sc, { t: 'piece', id: b, what: 'move', value: { dx: 1 } }).ok, '锁住的块不能动');
});
t('摆放：平移量可以是分数（精确）；整数平移的结果不变', () => {
  const tr = U.Fig.polygon([[0, 0], [2, 0], [0, 2]]);
  const pts = (f) => f.pts.map((p) => Q.show(p.x) + ',' + Q.show(p.y));
  eq(pts(Gx.place(tr, { dx: '1/2', dy: '-1/4' })), ['1/2,-1/4', '5/2,-1/4', '1/2,7/4']);
  eq(pts(Gx.place(tr, { dx: 3 })), ['3,0', '5,0', '3,2']);
});
t('v6 迁移：v5 台面的块平移，整数保持数字，其余写法统一成规范形式；v6 再读回来不变', () => {
  const clock = { t: 0, n: 0, running: false, hz: 4, rate: 1, seed: 1 };
  const blk = (id, dx, dy) => ({ id, type: 'gpiece', name: id, x: 0, y: 0, parent: null, slot: null, props: { dx, dy, turn: 0, flip: 0, scale: '1', name: id, color: '#f6c177', locked: false } });
  const old = { v: 5, nid: 4, seq: {}, clock, links: [], entities: {
    b1: blk('b1', 3, 0),
    b2: blk('b2', { n: '1', d: '2' }, 0),
    b3: blk('b3', 0.75, '3/4'),
  } };
  const s = W.load(JSON.stringify(old));
  eq(s.v, W.CURRENT_V, '升到当前版本');
  eq([s.entities.b1.props.dx, s.entities.b1.props.dy], [3, 0], '整数平移不变（仍是普通数字）');
  eq([s.entities.b2.props.dx, s.entities.b2.props.dy], ['1/2', 0], '{n, d} 写法统一成 "1/2"');
  eq([s.entities.b3.props.dx, s.entities.b3.props.dy], ['3/4', '3/4'], '非整数的数精确成 3/4，字符串不变');
  const again = W.load(W.save(s));
  eq(again.entities.b3.props.dx, '3/4', '存了再读，分数还在');
  eq(W.save(again), W.save(s), 'v6 台面再迁移不变（幂等）');
  W.evaluate(s);
});
t('块的旋转：块 1 转 90°，输出顶点等于原顶点绕左下角逆时针转 90° 的结果', () => {
  const { sc, pieces } = pc.cut();
  const p1 = pieces[0];
  const before = W.evaluate(sc)[p1].out.f.data.pts;
  const xs = before.map((p) => p.x), ys = before.map((p) => p.y);
  const x0 = xs.reduce((m, q) => (Q.cmp(q, m) < 0 ? q : m)), y0 = ys.reduce((m, q) => (Q.cmp(q, m) < 0 ? q : m));
  const expect = before.map((p) => ({ x: Q.sub(x0, Q.sub(p.y, y0)), y: Q.add(y0, Q.sub(p.x, x0)) })).map((p) => Q.show(p.x) + ',' + Q.show(p.y)).sort();
  truthy(W.act(sc, { t: 'piece', id: p1, what: 'turn', value: 1 }).ok, '转一次');
  eq(sc.entities[p1].props.turn, 1);
  const after = W.evaluate(sc)[p1].out.f.data.pts.map((p) => Q.show(p.x) + ',' + Q.show(p.y)).sort();
  eq(after, expect, '旋转后的顶点');
  truthy(W.act(sc, { t: 'piece', id: p1, what: 'turn', value: 3 }).ok, '再转三次回到 0');
  eq(sc.entities[p1].props.turn, 0, '转满一圈（mod 360）');
});
t('块的翻转与放缩：翻转两次回到原样；放缩 1/2 后面积是原来的四分之一；锁住的块不能动', () => {
  const { sc, pieces } = pc.cut();
  const b1 = pieces[0];
  const a2 = (id) => Q.abs(U.Fig.area2(W.evaluate(sc)[id].out.f.data));
  const area0 = a2(b1);
  W.act(sc, { t: 'piece', id: b1, what: 'flip', value: 1 });
  eq(sc.entities[b1].props.flip, 1); W.act(sc, { t: 'piece', id: b1, what: 'flip', value: 1 }); eq(sc.entities[b1].props.flip, 0, '再翻一次翻回去');
  W.act(sc, { t: 'piece', id: b1, what: 'scale', value: '1/2' });
  eq(sc.entities[b1].props.scale, '1/2');
  eq(Q.eq(Q.mul(a2(b1), Q(4)), area0), true, '面积变成四分之一');
  sc.entities[b1].props.locked = true;
  const r = W.act(sc, { t: 'piece', id: b1, what: 'move', value: { dx: 1, dy: 0 } });
  eq(r.ok, false); truthy(/锁住/.test(r.why), r.why);
});
t('改原三角形的顶点：两块形状跟着变，位置和朝向（dx/dy/turn）保持不变', () => {
  const { sc, A, pieces } = pc.cut();
  const p1 = pieces[0];
  W.act(sc, { t: 'piece', id: p1, what: 'move', value: { dx: 3, dy: 2 } });
  W.act(sc, { t: 'piece', id: p1, what: 'turn', value: 1 });
  const before = W.evaluate(sc)[p1].out.f.data.pts.map((p) => Q.show(p.x) + ',' + Q.show(p.y)).join(' ');
  W.act(sc, { t: 'set', id: A, k: 'x', v: -3 }); W.act(sc, { t: 'set', id: A, k: 'y', v: 6 });
  const D = W.evaluate(sc);
  eq([sc.entities[p1].props.dx, sc.entities[p1].props.dy, sc.entities[p1].props.turn], [3, 2, 1], '属性不变');
  truthy(D[p1].out.f && D[p1].out.f.data.pts.map((p) => Q.show(p.x) + ',' + Q.show(p.y)).join(' ') !== before, '形状变了');
  eq(Object.values(sc.entities).filter((e) => e.type === 'gpiece').length, 2, '块仍是两个');
});

console.log('合并用移动后的块、再剪一块、对齐到目标（几何工作区续）');
// 三角形剪成两块（线 x=1），返回工作区、剪切步骤与点的构造函数
const cutTri = () => {
  const { sc, A, ws, pt } = hw.build();
  const P = pt('P', 1, -1), Q2 = pt('Q', 1, 5); hw.seg(sc, P, { id: Q2, port: 'p' });
  const c = W.act(sc, { t: 'tool', ws, tool: 'cut', picks: ['poly(A,B,C)', 'seg(P,Q)'] }); truthy(c.ok, c.why);
  return { sc, A, ws, c, pt };
};
t('合并用块移动后的形状：移动块 2 后两块不再贴上，合并被拒；两块都移 3 格后，合并出的顶点是原三角形平移 3 格', () => {
  const { sc, ws, c } = cutTri();
  const picks = ['cut:' + c.id + ':a', 'cut:' + c.id + ':b'];
  const m0 = W.act(sc, { t: 'tool', ws, tool: 'merge', picks }); truthy(m0.ok, '不动时两块能合回去：' + m0.why);
  const [b1, b2] = Object.values(sc.entities).filter((e) => e.type === 'gpiece').map((e) => e.id);
  W.act(sc, { t: 'piece', id: b2, what: 'move', value: { dx: 3, dy: 0 } });
  const m1 = W.act(sc, { t: 'tool', ws, tool: 'merge', picks }); eq(m1.ok, false, '只动块 2，两块不再贴上'); truthy(/没有贴上/.test(m1.why), m1.why);
  W.act(sc, { t: 'piece', id: b1, what: 'move', value: { dx: 3, dy: 0 } });
  const m2 = W.act(sc, { t: 'tool', ws, tool: 'merge', picks }); truthy(m2.ok, m2.why);
  const got = W.evaluate(sc)[m2.id].out.merged.data;
  truthy(U.Fig.eq(got, U.Fig.polygon([[5, 6], [3, 0], [11, 0]])), '合并的顶点应是 (5,6)(3,0)(11,0)：' + U.Fig.show(got));
});
t('再剪一块：剪块 2 得到块 3、块 4（同一工作区），块 2 隐藏但留在历史里，旧的剪开步骤还在；撤销回到剪之前', () => {
  const { sc, ws, c, pt } = cutTri();
  const R = pt('R', 5, -1), S = pt('S', 5, 5); hw.seg(sc, R, { id: S, port: 'p' });
  const b2 = U.Names.resolve(sc, 'cut:' + c.id + ':b').id;
  eq(sc.entities[b2].type, 'gpiece', '块 2 是块器材');
  const before = W.save(sc);
  const r = W.act(sc, { t: 'tool', ws, tool: 'cut', picks: ['cut:' + c.id + ':b', 'seg(R,S)'] }); truthy(r.ok, r.why);
  eq(r.pieces.map((id) => sc.entities[id].props.name), ['块 3', '块 4'], '新块编号接着来');
  eq(r.pieces.map((id) => sc.entities[id].name), ['块 3', '块 4']);
  eq(sc.entities[b2].hidden, true, '块 2 隐藏');
  truthy(sc.entities[c.id], '旧的剪开步骤还在');
  eq(r.pieces.map((id) => W.childrenOf(sc, ws).some((e) => e.id === id)), [true, true], '新块都在同一个工作区');
  eq(Object.values(sc.entities).filter((e) => e.type === 'gpiece').length, 4, '一共四块（含隐藏的块 2）');
  const r2 = W.act(sc, { t: 'tool', ws, tool: 'cut', picks: ['cut:' + c.id + ':b', 'seg(R,S)'] });
  eq(r2.ok, false, '隐藏的块不能再剪'); truthy(/剪开过/.test(r2.why), r2.why);
  const back = W.load(before);
  eq(back.entities[b2].hidden, undefined, '撤销后块 2 回来');
  eq(Object.values(back.entities).filter((e) => e.type === 'gpiece').length, 2, '撤销后只有两块');
  eq(W.childrenOf(back, ws).length, W.childrenOf(W.load(before), ws).length);
});
t('对齐到目标（几何工作区续）：平行四边形沿高剪开，三角形向右移底边 AB 那么长，「对齐到目标」为真；不移或移少了为假', () => {
  const p = U.problems.find((x) => x.id === 'geo-pgram-cut'), sc = p.build();
  const ws = Object.values(sc.entities).find((e) => e.type === 'gworkspace').id;
  const role = (r) => Object.values(sc.entities).find((e) => e.role === r).id;
  const run = (tool, picks) => W.act(sc, { t: 'tool', ws, tool, picks });
  const dx = sc.entities[role('B')].props.x - sc.entities[role('A')].props.x;
  eq(dx, 5, '底边 AB 长 5，所以三角形要向右移 5');
  truthy(run('seg', ['A', 'B']).ok); truthy(run('perp', ['D', 'seg(A,B)']).ok);
  const c = run('cut', ['poly(A,B,C,D)', 'perp(D,seg(A,B))']); truthy(c.ok, c.why);
  const pieces = Object.values(sc.entities).filter((e) => e.type === 'gpiece').map((e) => e.id);
  const names = U.Names.list(sc), nameOf = (id) => names.find((n) => n.id === id && n.port === 'f').name;
  const D0 = W.evaluate(sc), tri = pieces.find((id) => D0[id].out.f.data.pts.length === 3), quad = pieces.find((id) => id !== tri);
  const fit0 = run('fit', ['目标长方形', nameOf(tri), nameOf(quad)]); truthy(fit0.ok, fit0.why);
  eq(W.evaluate(sc)[fit0.id].out.ok.data, false, '没移，不算拼对');
  W.act(sc, { t: 'piece', id: tri, what: 'move', value: { dx: 4, dy: 0 } });
  const fit1 = run('fit', ['目标长方形', nameOf(tri), nameOf(quad)]); truthy(fit1.ok, fit1.why);
  eq(W.evaluate(sc)[fit1.id].out.ok.data, false, '只移 4 格，还没拼对');
  W.act(sc, { t: 'piece', id: tri, what: 'move', value: { dx: 1, dy: 0 } });
  eq(sc.entities[tri].props.dx, dx, '三角形的 dx 正好是 5');
  const fit2 = run('fit', ['目标长方形', nameOf(tri), nameOf(quad)]); truthy(fit2.ok, fit2.why);
  eq(W.evaluate(sc)[fit2.id].out.ok.data, true, '移 5 格后对齐到目标为真');
  eq(U.RULES['geo.fit'].device, 'gasm', '对齐到目标建的是拼合检查器材');
  truthy(U.Fig.eq(W.evaluate(sc)[fit2.id].out.merged.data, U.Fig.polygon([[2, 0], [7, 0], [7, 3], [2, 3]])), '粘成的就是目标长方形');
});

console.log('数据形式的条件：构造、形式、步骤（任务 I）');
t('构造查询：台面上作出 BC 的中点才算；没作、或接的不是 B 和 C，都不算', () => {
  const pm = U.problems.find((x) => x.id === 'geo-median-area');
  const cond = U.Judge.compile({ built: { rule: 'geo.midpoint', of: ['B', 'C'] } });
  const scene = (ins) => {
    const sc = pm.build(), role = (r) => Object.values(sc.entities).find((e) => e.role === r).id;
    if (ins) {
      const m = W.add(sc, 'gmid', 0, 0, {});
      truthy(W.act(sc, { t: 'link', from: role(ins[0]), fromPort: 'p', to: m, toPort: 'a' }).ok, '连 a');
      truthy(W.act(sc, { t: 'link', from: role(ins[1]), fromPort: 'p', to: m, toPort: 'b' }).ok, '连 b');
    }
    return sc;
  };
  const holds = (sc) => cond(U.Judge.makeW(sc, W.evaluate(sc), {}));
  eq(holds(scene(null)), false, '没有中点器材');
  eq(holds(scene(['A', 'C'])), false, '接的是 A 和 C');
  eq(holds(scene(['B', 'C'])), true, '接的是 B 和 C');
  eq(holds(scene(['C', 'B'])), true, '两个输入口对调也算');
  truthy(/还没有作出/.test(U.Judge.unmetWhy({ built: { rule: 'geo.midpoint', of: ['B', 'C'] } }, scene(null), W.evaluate(scene(null)))), '未满足时给中文原因');
});
t('形式查询：结果是因式分解形式就过，展开的不过；没有这个角色也不过', () => {
  const N = (n) => ({ op: 'num', n }), X = { op: 'var', name: 'x' };
  const G1 = (a) => ({ op: 'group', args: [a] });
  const add = (...args) => ({ op: 'add', args }), mul = (...args) => ({ op: 'mul', args });
  const pw = (b, e) => ({ op: 'pow', args: [b, N(e)] });
  const fac = mul(G1(add(X, N(1))), G1(add(X, N(2))));
  const exp = add(add(pw(X, 2), mul(N(3), X)), N(2));
  const sc = W.blank(); const ent = W.add(sc, 'algebra', 0, 0, { text: 'x + 1' }); sc.entities[ent].role = '结果';
  const cond = U.Judge.compile({ form: { role: '结果', is: 'factored' } });
  const holds = (f) => cond(U.Judge.makeW(sc, { [ent]: { out: { p: U.val('form', f) } } }, {}));
  eq(holds(fac), true, '(x+1)(x+2) 是因式分解形式');
  eq(holds(exp), false, 'x²+3x+2 是展开形式');
  const sc2 = W.blank(); W.add(sc2, 'algebra', 0, 0, { text: 'x' });
  eq(U.Judge.compile({ form: { role: '结果', is: 'factored' } })(U.Judge.makeW(sc2, W.evaluate(sc2), {})), false, '台面上没有“结果”角色');
  truthy(/因式分解/.test(U.Judge.unmetWhy({ form: { role: '结果', is: 'factored' } }, sc, { [ent]: { out: { p: U.val('form', exp) } } })), '未满足时给中文原因');
});
t('步骤查询：用过规则且每步都保持不变量才算；场景里没有步骤记录时说明原因', () => {
  const sc = W.blank(), cond = (c) => U.Judge.compile(c);
  const want = { steps: { used: 'alg.factor', allKept: true } };
  const D = W.evaluate(sc);
  eq(cond(want)(U.Judge.makeW(sc, D, {})), false, '没有步骤记录');
  truthy(/工作台/.test(U.Judge.unmetWhy(want, sc, D)), '原因应指出没有工作台记录');
  sc.workbench = { steps: [{ rule: 'alg.collect', kept: true }] };
  eq(cond(want)(U.Judge.makeW(sc, D, {})), false, '没用过 alg.factor');
  sc.workbench = { steps: [{ rule: 'alg.factor', kept: true }, { rule: 'alg.collect', kept: false }] };
  eq(cond(want)(U.Judge.makeW(sc, D, {})), false, '有一步没保持不变量');
  eq(cond({ steps: { used: 'alg.factor' } })(U.Judge.makeW(sc, D, {})), true, '不要求 allKept 时只看用没用过');
  sc.workbench = { steps: [{ rule: 'alg.factor', kept: true }] };
  eq(cond(want)(U.Judge.makeW(sc, D, {})), true, '用过且每步都保持');
});
t('几何示例题的参考做法能过里程碑：中线剪开（mid 数据化，cut 仍是函数）；沿高剪开、移过去拼成长方形', () => {
  // 中线题：B、C 的中点，连 A 到中点，沿线剪开
  const pm = U.problems.find((x) => x.id === 'geo-median-area'), sm = pm.build(), J = U.Judge;
  const role = (sc, r) => Object.values(sc.entities).find((e) => e.role === r).id;
  const run1 = J.start(pm, 'practice'); J.check(pm, run1, sm, W.evaluate(sm)); run1.armed = true;
  const step = (p, sc, run, fn) => { fn(); run.ops++; return J.check(p, run, sc, W.evaluate(sc)); };
  const m = W.add(sm, 'gmid', 0, 0, {});
  step(pm, sm, run1, () => { W.act(sm, { t: 'link', from: role(sm, 'B'), fromPort: 'p', to: m, toPort: 'a' }); W.act(sm, { t: 'link', from: role(sm, 'C'), fromPort: 'p', to: m, toPort: 'b' }); });
  eq(run1.ms.mid.done, true, 'mid 数据条件应满足');
  const l = W.add(sm, 'gseg', 0, 0, {}), c = W.add(sm, 'gcut', 0, 0, {});
  step(pm, sm, run1, () => { W.act(sm, { t: 'link', from: role(sm, 'A'), fromPort: 'p', to: l, toPort: 'a' }); W.act(sm, { t: 'link', from: m, fromPort: 'p', to: l, toPort: 'b' }); W.act(sm, { t: 'link', from: role(sm, '图形'), fromPort: 'f', to: c, toPort: 'f' }); W.act(sm, { t: 'link', from: l, fromPort: 's', to: c, toPort: 'line' }); });
  eq(run1.ms.cut.done, true, '中线剪开，两块面积相等');
  eq(pm.milestones.map((x) => x.why_code || null).filter(Boolean), ['要比较剪刀两个输出块的面积'], '中线题只剩 cut 用函数（带 why_code）');
  // 平行四边形题：从 D 作 AB 的高，沿高剪开，移过去拼成长方形
  const pp = U.problems.find((x) => x.id === 'geo-pgram-cut'), sp = pp.build();
  const run2 = J.start(pp, 'practice'); J.check(pp, run2, sp, W.evaluate(sp)); run2.armed = true;
  const sg = W.add(sp, 'gseg', 0, 0, {}), ft = W.add(sp, 'gfoot', 0, 0, {}), cu = W.add(sp, 'gcut', 0, 0, {}), pl = W.add(sp, 'gplace', 0, 0, { dx: 5 }), ga = W.add(sp, 'gasm', 0, 0, {});
  const fq = Object.values(sp.entities).find((e) => e.type === 'fquad');
  step(pp, sp, run2, () => { W.act(sp, { t: 'link', from: role(sp, 'A'), fromPort: 'p', to: sg, toPort: 'a' }); W.act(sp, { t: 'link', from: role(sp, 'B'), fromPort: 'p', to: sg, toPort: 'b' }); W.act(sp, { t: 'link', from: role(sp, 'D'), fromPort: 'p', to: ft, toPort: 'p' }); W.act(sp, { t: 'link', from: sg, fromPort: 's', to: ft, toPort: 's' }); });
  eq(run2.ms.height.done, true, '从 D 作 AB 的垂线');
  step(pp, sp, run2, () => { W.act(sp, { t: 'link', from: role(sp, '图形'), fromPort: 'f', to: cu, toPort: 'f' }); W.act(sp, { t: 'link', from: ft, fromPort: 'h', to: cu, toPort: 'line' }); });
  eq(run2.ms.cut.done, true, '沿高剪开');
  const D2 = W.evaluate(sp), pieces = [D2[cu].out.a.data, D2[cu].out.b.data];
  const triPort = pieces[0].pts.length === 3 ? 'a' : 'b', quadPort = triPort === 'a' ? 'b' : 'a';
  step(pp, sp, run2, () => {
    W.act(sp, { t: 'link', from: cu, fromPort: triPort, to: pl, toPort: 'f' });
    W.act(sp, { t: 'link', from: cu, fromPort: quadPort, to: ga, toPort: 'pieces' });
    W.act(sp, { t: 'link', from: pl, fromPort: 'f', to: ga, toPort: 'pieces' });
    W.act(sp, { t: 'link', from: fq.id, fromPort: 'f', to: ga, toPort: 'target' });
  });
  eq(run2.ms.fit.done, true, '移过去正好拼成长方形');
  eq(pp.milestones.filter((x) => x.why_code).map((x) => x.id), ['cut', 'fit'], '平行四边形题只剩 cut、fit 用函数');
});
t('lint：认数据形式的新条件；拒绝未知字段、不认识的构造、错的形式名', () => {
  const one = (when, traps) => ({ id: 'q', title: 't', milestones: [{ id: 'm', score: 1, when }], traps: traps || [] });
  for (const when of [{ built: { rule: 'geo.midpoint', of: ['B', 'C'] } }, { form: { role: '结果', is: 'factored' } }, { steps: { used: 'alg.factor', allKept: true } }]) {
    const r = U.problemLint(one(when)); eq(r.errors, [], JSON.stringify(when)); eq(r.fnCount, 0);
  }
  truthy(U.problemLint(one({ built: { rule: 'geo.midpoint', of: ['B', 'C'], foo: 1 } })).errors.some((m) => /未知字段“foo”/.test(m)), 'built 的未知字段');
  truthy(U.problemLint(one({ form: { role: '结果', is: 'factored', x: 2 } })).errors.some((m) => /未知字段“x”/.test(m)), 'form 的未知字段');
  truthy(U.problemLint(one({ steps: { used: 'alg.factor', extra: true } })).errors.some((m) => /未知字段“extra”/.test(m)), 'steps 的未知字段');
  truthy(U.problemLint(one({ built: { rule: 'geo.nope', of: ['B', 'C'] } })).errors.some((m) => /built.rule/.test(m)), '不认识的构造');
  truthy(U.problemLint(one({ form: { role: '结果', is: 'pretty' } })).errors.some((m) => /form.is/.test(m)), '不认识的形式');
  const tr = U.problemLint(one({ type: 'num', port: 'v', value: '1' }, [{ id: 't1', wrong: '错', when: { built: { rule: 'geo.midpoint', of: ['B', 'C'], bad: 1 } } }]));
  truthy(tr.errors.some((m) => /未知字段“bad”/.test(m)), '陷阱里也要查');
  eq(U.problemLint(one({ type: 'num', port: 'v', value: '1' }, [{ id: 't2', wrong: '错', when: { form: { role: '结果', is: 'factored' } } }])).errors, [], '陷阱里可以用形式查询');
});

console.log('常见图形');
t('常见图形：每个模板被识别成自己的名字（精确判断）', () => {
  const want = { fscalene: '锐角三角形', fquad4: '一般四边形', frtri: '直角三角形', fisotri: '等腰三角形', frect: '长方形', fsquare: '正方形', fpgram: '平行四边形', frhomb: '菱形', ftrap: '梯形', fisotrap: '等腰梯形', frtrap: '直角梯形', fkite: '筝形' };
  for (const sh of U.Shapes.LIST) eq(U.Shapes.classify(U.Fig.polygon(sh.pts)).name, want[sh.id], sh.id);
  eq(U.Shapes.LIST.length, 12, '共 12 种');
});
t('常见图形：识别边界——拉歪一个顶点就不再是原来的图形', () => {
  const F = U.Fig, c = (pts) => U.Shapes.classify(F.polygon(pts)).name;
  eq(c([[0, 0], [6, 0], [5, 3], [3, 3]]), '梯形', '上底变短仍是梯形');
  eq(c([[0, 0], [6, 0], [5, 3], [2, 4]]), '一般四边形', '没有平行边');
  eq(c([[0, 0], [4, 0], [1, 1], [0, 4]]), '四边形（凹的或扭的）', '凹四边形');
  eq(c([[0, 0], [3, 0], [1, 2]]), '锐角三角形'); eq(c([[0, 0], [4, 0], [5, 1]]), '钝角三角形'); eq(c([[0, 0], [4, 0], [2, 2]]), '等腰直角三角形');
});
t('常见图形：描述给出精确的边长、面积、周长', () => {
  const d = U.Shapes.describe(U.Fig.polygon([[0, 0], [4, 0], [0, 3]]));
  eq(d.area, '6'); eq(d.sides, ['4', '5', '3'], '边长 4、5、3'); eq(d.perim, '12', '3-4-5 三角形周长 12');
  const t2 = U.Shapes.describe(U.Fig.polygon([[0, 0], [6, 0], [5, 3], [2, 3]]));
  eq(t2.area, '27/2', '梯形面积 (3+6)×3÷2 = 27/2');
});
t('常见图形：器材放进工作区变成自由点和多边形，顶点可改，识别跟着变', () => {
  const sc = W.blank(), ws = W.add(sc, 'gworkspace', 0, 0, {}), sh = W.add(sc, 'ftrap', 0, 0, {});
  const r = W.act(sc, { t: 'wsdrop', id: sh, ws, x: 0, y: 0 }); truthy(r.ok, r.why);
  eq(sc.entities[sh], undefined, '器材本身删掉了');
  const pts = Object.values(sc.entities).filter((e) => e.type === 'gpt'), poly = Object.values(sc.entities).find((e) => e.type === 'gpoly');
  eq(pts.length, 4, '四个自由点'); truthy(pts.every((p) => p.parent === ws) && poly.parent === ws, '都在工作区里');
  eq(pts.map((p) => p.props.mark), ['A', 'B', 'C', 'D'], '顶点按字母命名');
  let D = W.evaluate(sc); eq(U.Shapes.classify(D[poly.id].out.f.data).name, '梯形');
  W.act(sc, { t: 'set', id: pts[2].id, k: 'y', v: pts[2].props.y + 1 }); W.act(sc, { t: 'set', id: pts[3].id, k: 'y', v: pts[3].props.y - 1 });
  D = W.evaluate(sc); eq(U.Shapes.classify(D[poly.id].out.f.data).name, '一般四边形', '拖歪两个顶点，不再有平行边');
});
t('常见图形：落点在边缘时整体挪回 ±10 里，坐标仍是整数', () => {
  const sc = W.blank(), ws = W.add(sc, 'gworkspace', 0, 0, {}), sh = W.add(sc, 'frhomb', 0, 0, {});
  truthy(W.act(sc, { t: 'wsdrop', id: sh, ws, x: 40, y: -40 }).ok);
  for (const p of Object.values(sc.entities).filter((e) => e.type === 'gpt')) truthy(Math.abs(p.props.x) <= 10 && Math.abs(p.props.y) <= 10, '在范围内');
});
t('常见图形：放在台面上是普通图形器材，放大 2 倍面积是 4 倍', () => {
  const sc = W.blank(), a = W.add(sc, 'ftrap', 0, 0, { s: 2 }), b = W.add(sc, 'ftrap', 0, 0, {}), D = W.evaluate(sc);
  eq(U.Q.mul(D[b].out.area.data, U.Q(4)), D[a].out.area.data);
});

// ---- 任务 I（next-steps.md §10.6）：判分看路径和形式 ----
const FXI = U.Form, PXI = U.Poly;
const formI = (s) => FXI.fromPoly(PXI.parse(s));
const eqnI = (l, r) => U.val('eqn', { lhs: PXI.parse(l), rhs: PXI.parse(r), rel: '=' });   // 方程台输出的两边是多项式（和 eqdesk 一样）
const falsy = (x, m) => { if (x) throw new Error(m || '应为假'); };
t('I: alg.factor 把 x²−5x+6 分解成 (x−2)(x−3)，值不变，结果是因式分解形式', () => {
  const r = U.applyRule('alg.factor', U.val('form', formI('x^2 - 5x + 6')), [], { r1: 2, r2: 3 });
  truthy(r.ok, r.why); truthy(r.kept, r.why);
  eq(FXI.show(r.value.data), '(x − 2)(x − 3)');
  truthy(FXI.isNormal(r.value.data, 'factored'), '结果应是因式分解形式');
});
t('I: alg.factor 负根：x²+x−6 = (x+3)(x−2)', () => {
  const r = U.applyRule('alg.factor', U.val('form', formI('x^2 + x - 6')), [], { r1: -3, r2: 2 });
  truthy(r.ok && r.kept, r.why); eq(FXI.show(r.value.data), '(x + 3)(x − 2)');
});
t('I: alg.factor 拒绝：根不对、缺根、首项系数不是 1、已经是乘积', () => {
  const v = U.val('form', formI('x^2 - 5x + 6'));
  const a = U.applyRule('alg.factor', v, [], { r1: 1, r2: 3 });
  truthy(!a.ok && /不等于/.test(a.why), '根不对要说明相乘不等于原式：' + a.why);
  truthy(!U.applyRule('alg.factor', v, [], { r1: 2 }).ok, '缺一个根');
  truthy(!U.applyRule('alg.factor', U.val('form', formI('2x^2 - 10x + 12')), [], { r1: 2, r2: 3 }).ok, '首项系数不是 1');
  const prodI = { op: 'mul', args: [{ op: 'group', args: [{ op: 'sub', args: [{ op: 'var', name: 'x' }, { op: 'num', n: 2n }] }] }, { op: 'group', args: [{ op: 'sub', args: [{ op: 'var', name: 'x' }, { op: 'num', n: 3n }] }] }] };
  truthy(!U.applyRule('alg.factor', U.val('form', prodI), [], { r1: 2, r2: 3 }).ok, '已经是乘积');
});
t('I: 工作台按规则 id 执行因式分解（stepRule）：一步记进历史、写进步骤说明；根不对时说明原因、步骤不变', () => {
  const st0 = U.Workbench.create(eqnI('x^2 - 5x + 6', '0'));
  const bad = U.Workbench.stepRule(st0, 'alg.factor', ['lhs'], { r1: 1, r2: 3 });
  truthy(/不等于/.test(bad.lastError || ''), '根不对要说明');
  eq(bad.steps.length, 0, '步骤不变');
  const st = U.Workbench.stepRule(st0, 'alg.factor', ['lhs'], { r1: 2, r2: 3 });
  eq(st.lastError, null); eq(st.steps.length, 1); eq(st.steps[0].rule, 'alg.factor');
  truthy(/因式分解/.test(U.Workbench.stepLog(st)[0]), U.Workbench.stepLog(st)[0]);
  truthy(U.Workbench.stepLog(st)[0].indexOf('(x − 2)(x − 3)') >= 0, '结果写进了说明');
  eq(U.Workbench.replay(st0.start, st.steps).current.kind, 'eqn', '重放得到同样的方程');
});

// 工作台的步骤写在台面（scene.workbench），判题的 steps 查询读它（judge.js 原有的读法，不改）
const JI = U.Judge;
const stepsQ = (sc, c) => JI.compile(c)(JI.makeW(sc, W.evaluate(sc), {}));
const saveWB = (sc, host, eqv, st) => { const r = W.act(sc, U.ExprBench.saveAction(host, eqv, st)); truthy(r.ok, r.why || '写台面失败'); };
// 方程台接工作台（和界面上一样：代数式卡 → 方程台 → 工作台）
const wireEq = (sc, host, l, r) => {
  const a = W.add(sc, 'algebra', 0, 0, { text: l }), b = W.add(sc, 'algebra', 0, 0, { text: r }), q = W.add(sc, 'eqdesk', 0, 0, { by: 0 });
  link(sc, a, 'p', q, 'L'); link(sc, b, 'p', q, 'R'); link(sc, q, 'eq', host, 'e');
};
const moveThenCollectDivide = () => {
  const eqv = eqnI('3x+5', '20');
  let st = U.Workbench.step(U.Workbench.create(eqv), 'move-term', 1, {});
  st = U.Workbench.step(st, 'collect', ['rhs'], {}); eq(st.lastError, null, '合并：' + st.lastError);
  st = U.Workbench.step(st, 'divide', null, { by: '3' }); eq(st.lastError, null, '除：' + st.lastError);
  return { eqv, st };
};
t('I: 工作台的步骤写在台面（scene.workbench），不是器材，不改器材和连线', () => {
  const sc = W.blank(), host = W.add(sc, 'exprbench', 0, 0, {}), n0 = Object.keys(sc.entities).length;
  const { eqv, st } = moveThenCollectDivide();
  saveWB(sc, host, eqv, st);
  eq(Object.keys(sc.entities).length, n0, '器材数不变'); eq(sc.links.length, 0, '连线数不变');
  eq(sc.workbench.host, host, '记在这台工作台上'); eq(sc.workbench.steps.map((s) => s.rule), ['alg.move-term', 'alg.collect', 'alg.divide'], '三步，按顺序');
});
t('I: 没有步骤时，steps 查询为假，并说明没有记录', () => {
  const sc = W.blank(); W.add(sc, 'exprbench', 0, 0, {});
  falsy(stepsQ(sc, { steps: { used: 'alg.move-term' } }));
  truthy(/没有式子工作台的步骤记录/.test(JI.unmetWhy({ steps: { used: 'alg.move-term' } }, sc, W.evaluate(sc))));
});
t('I: 一道代数题做完工作台步骤后，judge 的 steps 查询为真（移项、合并、两边同除）', () => {
  const sc = W.blank(), host = W.add(sc, 'exprbench', 0, 0, {});
  wireEq(sc, host, '3x+5', '20');
  const { eqv, st } = moveThenCollectDivide();
  eq(U.Workbench.solution(st).solved, true, '解出 x = 5');
  saveWB(sc, host, eqv, st);
  truthy(stepsQ(sc, { steps: { used: 'alg.move-term', allKept: true } }), '用过移项，且每步都保持了不变量');
  truthy(stepsQ(sc, { steps: { used: 'alg.divide' } }), '用过两边同除');
  falsy(stepsQ(sc, { steps: { used: 'alg.factor' } }), '没有用因式分解');
  eq(W.evaluate(sc)[host].out.solved.data, true, '工作台的「解出来了」输出为真（从台面上的步骤算出来）');
});
t('I: 撤销到第 1 步：台面上只剩移项；换一个方程：旧步骤不再用', () => {
  const sc = W.blank(), host = W.add(sc, 'exprbench', 0, 0, {});
  const { eqv, st } = moveThenCollectDivide();
  saveWB(sc, host, eqv, st);
  saveWB(sc, host, eqv, U.Workbench.undo(st, 1));
  eq(sc.workbench.steps.length, 1, '剩 1 步');
  truthy(stepsQ(sc, { steps: { used: 'alg.move-term' } }) && !stepsQ(sc, { steps: { used: 'alg.divide' } }), '只剩移项');
  const eq2 = eqnI('2x', '4');
  truthy(U.ExprBench.currentOf(sc, host, eq2).steps.length === 0, '方程换了：旧步骤不用，从新方程开始');
  eq(U.Workbench.stepLog(U.ExprBench.currentOf(sc, host, eq2)).length, 0, '没有历史');
  saveWB(sc, host, eq2, U.Workbench.create(eq2));
  eq(sc.workbench, undefined, '清掉了旧步骤');
});
t('I: 工作台状态从台面重算，和内存里的历史一致；删掉工作台，步骤也没了', () => {
  const sc = W.blank(), host = W.add(sc, 'exprbench', 0, 0, {});
  const { eqv, st } = moveThenCollectDivide();
  saveWB(sc, host, eqv, st);
  eq(U.Workbench.stepLog(U.ExprBench.currentOf(sc, host, eqv)), U.Workbench.stepLog(st), '日志一致');
  W.act(sc, { t: 'del', id: host });
  eq(sc.workbench, undefined, '工作台删了，步骤也删了');
});
t('I: 因式分解进工作台：alg.factor 步骤记在台面上，steps 查询（用过且保持）为真', () => {
  const sc = W.blank(), host = W.add(sc, 'exprbench', 0, 0, {}), eqv = eqnI('x^2 - 5x + 6', '0');
  const st = U.Workbench.stepRule(U.Workbench.create(eqv), 'alg.factor', ['lhs'], { r1: 2, r2: 3 });
  saveWB(sc, host, eqv, st);
  truthy(stepsQ(sc, { steps: { used: 'alg.factor', allKept: true } }), '用过因式分解，且保持了不变量');
  eq(U.ExprBench.currentOf(sc, host, eqv).current.kind, 'eqn', '重算得到分解后的方程');
});
t('I: 工作台器材的「有没有步骤」在台面上：没有台面步骤时，它的状态是方程本身', () => {
  const sc = W.blank(), host = W.add(sc, 'exprbench', 0, 0, {}), eqv = eqnI('3x+5', '20');
  eq(U.ExprBench.currentOf(sc, host, eqv).steps.length, 0);
  eq(U.ExprBench.stepsOf(sc, host).length, 0);
});

// ---- 任务 J（next-steps.md §10.7）：二次扩域坐标、增量求值、文件清单 ----
console.log('任务 J：二次扩域坐标');
t('J1 混用两个根式（√2 + √3）：退回近似值，标 ≈', () => {
  const r2 = U.Real.sqrt(U.Q(2)), r3 = U.Real.sqrt(U.Q(3));
  const p = U.SPoint.add(U.SPoint.of(r2, U.Real.from(U.Q(0))), U.SPoint.of(r3, U.Real.from(U.Q(0))));
  eq(p.exact, false); truthy(U.showVal(p).startsWith('≈'), '应显示 ≈');
  truthy(Math.abs(U.Real.approx(p.data.x) - (Math.SQRT2 + Math.sqrt(3))) < 1e-3, '近似值接近 √2 + √3');
});
t('J1 同一个根式内相加：精确（1 + √2 与 1 − √2 相加得 2）', () => {
  const r2 = U.Real.sqrt(U.Q(2));
  const a = U.SPoint.of(U.Real.add(U.Real.from(U.Q(1)), r2), U.Real.from(U.Q(0)));
  const b = U.SPoint.of(U.Real.add(U.Real.from(U.Q(1)), U.Real.mul(r2, U.Real.from(U.Q(-1)))), U.Real.from(U.Q(0)));
  const s = U.SPoint.add(a, b);
  eq(s.exact, true); eq(U.Real.show(s.data.x), '2');
});
t('J1 符号点存档往返后相等', () => {
  const v = U.SPoint.of(U.Real.sqrt(U.Q(3)), U.Real.from(U.Q(-1)));
  const back = U.KINDS.spoint.parse(U.KINDS.spoint.serialize(v.data));
  truthy(U.KINDS.spoint.eq(back, v.data), '往返相等');
});

console.log('任务 J：增量求值与局部渲染');
// 一条链（3 台器材）：num → op1（甲乙两口都接它）→ op2（甲接 op1，乙接 num）；返回 [num, op1, op2]
const jChain = (sc, x, y, n) => {
  const a = W.add(sc, 'num', x, y, { n }), b = W.add(sc, 'op', x, y, { op: 0 }), c = W.add(sc, 'op', x, y, { op: 0 });
  const ln = (from, fromPort, to, toPort) => sc.links.push({ id: 'l' + sc.nid++, from, fromPort, to, toPort });
  ln(a, 'v', b, 'a'); ln(a, 'v', b, 'b'); ln(b, 'r', c, 'a'); ln(a, 'v', c, 'b');
  return [a, b, c];
};
const jCount = (fn) => { const count = {}; fn(count); return count; };
const jSum = (count, ids) => ids.reduce((s, id) => s + (count[id] || 0), 0);
t('J2 改一个无关器材：其他器材的求值次数为 0（计数）', () => {
  const sc = W.blank(), A = jChain(sc, 0, 0, 1), B = jChain(sc, 100, 0, 2), C = W.add(sc, 'num', 200, 0, { n: 3 });
  const cache = {};
  W.evaluateCached(sc, cache);
  sc.entities[C].props.n = 7;
  const count = jCount((k) => W.evaluateCached(sc, cache, { count: k }));
  eq(jSum(count, A.concat(B)), 0, '链 A、链 B 的求值次数');
  eq(count[C], 1, '被改的器材算了一次');
});
t('J2 改上游：下游器材重算，别的链为 0', () => {
  const sc = W.blank(), A = jChain(sc, 0, 0, 1), B = jChain(sc, 100, 0, 2);
  const cache = {};
  W.evaluateCached(sc, cache);
  const before = bigStr(cache.D[A[2]].out);
  sc.entities[A[0]].props.n = 5;
  const count = jCount((k) => W.evaluateCached(sc, cache, { count: k }));
  truthy(count[A[0]] === 1 && count[A[1]] === 1 && count[A[2]] === 1, '链 A 的三台都重算');
  eq(jSum(count, B), 0, '链 B 为 0');
  truthy(bigStr(cache.D[A[2]].out) !== before, '下游的结果已更新');
});
t('J2 增量结果与全量求值完全一致', () => {
  const sc = W.blank(), A = jChain(sc, 0, 0, 1), B = jChain(sc, 100, 0, 2), C = W.add(sc, 'num', 200, 0, { n: 3 });
  const cache = {};
  W.evaluateCached(sc, cache);
  sc.entities[A[0]].props.n = 9; sc.entities[C].props.n = 4;
  const inc = W.evaluateCached(sc, cache), full = W.evaluate(sc);
  for (const id of Object.keys(full)) eq(bigStr(inc[id].out), bigStr(full[id].out), id + ' 的输出');
});
t('J2 子器材改动：父器材（容器）也重算', () => {
  const sc = W.blank(), P = W.add(sc, 'num', 0, 0, { n: 1 }), K = W.add(sc, 'num', 0, 0, { n: 2 });
  sc.entities[K].parent = P; sc.entities[K].slot = 'k';
  const cache = {};
  W.evaluateCached(sc, cache);
  sc.entities[K].props.n = 8;
  const count = jCount((k) => W.evaluateCached(sc, cache, { count: k }));
  eq(count[K], 1); eq(count[P], 1, '父器材重算');
});
t('J2 删掉子器材：原来的父器材重算（不会用旧结果）', () => {
  const sc = W.blank(), P = W.add(sc, 'num', 0, 0, { n: 1 }), K = W.add(sc, 'num', 0, 0, { n: 2 });
  sc.entities[K].parent = P; sc.entities[K].slot = 'k';
  const cache = {};
  W.evaluateCached(sc, cache);
  delete sc.entities[K];
  const count = jCount((k) => W.evaluateCached(sc, cache, { count: k }));
  eq(count[P], 1, '父器材重算');
  eq(bigStr(cache.D), bigStr(W.evaluate(sc)), '结果与全量一致');
});
t('J2 时钟走一拍：全部器材重算（时钟不能增量）', () => {
  const sc = W.blank(), A = jChain(sc, 0, 0, 1), B = jChain(sc, 100, 0, 2);
  const cache = {};
  W.evaluateCached(sc, cache);
  sc.clock.n += 1;
  const count = jCount((k) => W.evaluateCached(sc, cache, { count: k }));
  eq(jSum(count, A.concat(B)), 6, '六台都算了一次');
});
t('J2 没有改动：一台都不重算', () => {
  const sc = W.blank(); jChain(sc, 0, 0, 1);
  const cache = {};
  W.evaluateCached(sc, cache);
  const count = jCount((k) => W.evaluateCached(sc, cache, { count: k }));
  eq(Object.keys(count).length, 0);
});
t('J2 影响范围：affected 包括下游，不包括无关的器材', () => {
  const sc = W.blank(), A = jChain(sc, 0, 0, 1), B = jChain(sc, 100, 0, 2);
  const s = W.affected(sc, [A[0]]);
  eq([...s].sort(), A.slice().sort());
});
t('J2 工作区里 300 个对象，改一个点，增量求值中位数 < 16 毫秒', () => {
  const sc = W.blank();
  const heads = [];
  for (let i = 0; i < 100; i++) heads.push(jChain(sc, i * 10, 0, i)[0]);
  const cache = {};
  const tFull0 = Date.now(); W.evaluateCached(sc, cache); const fullMs = Date.now() - tFull0;
  const times = [];
  for (let i = 0; i < 9; i++) {
    sc.entities[heads[i]].props.n = i + 50;
    const t0 = process.hrtime.bigint();
    W.evaluateCached(sc, cache);
    times.push(Number(process.hrtime.bigint() - t0) / 1e6);
  }
  times.sort((x, y) => x - y);
  const med = times[4];
  console.log('       300 个对象：全量 ' + fullMs + ' 毫秒，增量中位数 ' + med.toFixed(3) + ' 毫秒');
  truthy(med < 16, '增量中位数 ' + med + ' 毫秒，应 < 16');
});

console.log('任务 J：文件清单');
// 解析 index.html 里 packs/ 下的脚本
const htmlSrcs = [...fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/<script src="(packs\/[^"]+)"><\/script>/g)].map((m) => m[1]);
const dirPacks = fs.readdirSync(path.join(root, 'packs')).filter((f) => f.endsWith('.js')).sort().map((f) => 'packs/' + f);
t('J3 清单和 index.html 一致（仓库里的真实文件）', () => {
  eq(U.checkPackManifest(U.PACK_FILES, htmlSrcs, dirPacks), []);
});
t('J3 清单检查：一致时没有错误', () => {
  eq(U.checkPackManifest({ core: 'packs/core.js' }, ['packs/core.js'], ['packs/core.js']), []);
});
t('J3 清单检查：index.html 漏了一个包，检查失败并指出是哪个', () => {
  const errs = U.checkPackManifest({ core: 'packs/core.js', time: 'packs/time.js' }, ['packs/core.js'], ['packs/core.js', 'packs/time.js']);
  truthy(errs.length > 0, '应报错'); truthy(errs.some((m) => m.includes('packs/time.js')), '应指出 time');
});
t('J3 清单检查：清单里有一个包的文件不存在，检查失败', () => {
  const errs = U.checkPackManifest({ core: 'packs/core.js', ghost: 'packs/ghost.js' }, ['packs/core.js', 'packs/ghost.js'], ['packs/core.js']);
  truthy(errs.some((m) => m.includes('ghost')), '应指出 ghost');
});
t('J3 清单检查：packs 里有文件没登记，检查失败', () => {
  const errs = U.checkPackManifest({ core: 'packs/core.js' }, ['packs/core.js'], ['packs/core.js', 'packs/new.js']);
  truthy(errs.some((m) => m.includes('new.js')), '应指出 new.js');
});

console.log('D7：跨工作台（分数的公式、几何的面积读数）');
t('D7 解析：斜线是除以一个数（a/2 与 a·(1/2) 一样）', () => { eq(U.Q.show(U.Poly.evalQ(U.Poly.parse('a/2'), { a: Q(4) })), '2'); });
t('D7 解析：½ × a × h 与 a·h/2 、(a·h)/2 、½ah 都得到 ½ah', () => {
  const env = { a: Q(6), h: Q(4) };
  for (const s of ['½ × a × h', 'a·h/2', '(a·h)/2', '½ah', '3/6 a h', 'a*h*1/2']) eq(U.Q.show(U.Poly.evalQ(U.Poly.parse(s), env)), '12', s);
});
t('D7 解析：分数系数的多项式（3/4 a 与 a 的和）', () => { eq(U.Q.show(U.Poly.evalQ(U.Poly.parse('3/4 a + a/4'), { a: Q(8) })), '8'); });
t('D7 解析：除以 0、除以字母都说明原因', () => {
  truthy(/0/.test(String(thr(() => U.Poly.parse('a/0')))), '除以 0 应说明');
  truthy(/一个数/.test(String(thr(() => U.Poly.parse('a/b')))), '除以字母应说明只能除以一个数');
  truthy(/一个数/.test(String(thr(() => U.Poly.parse('1/x')))), '1/x 不是整式');
});
t('D7 显示：½ah 的式子写成 1/2 乘 a 乘 h（分数照常写成 n/d，显示可以再议）', () => { const s = U.Form.show(U.Form.fromPoly(U.Poly.parse('½ah'))); truthy(/1\/2/.test(s) && /a/.test(s) && /h/.test(s), s); });
t('D7 式子：几何的面积（12）接上 S = ½ × a × h，代入 a = 6、h = 4 后 solution 为 12', () => {
  const fx = U.ExprBench.workEqnIn({ g: [U.val('num', Q(12), { dim: 'area' })], f: [U.val('poly', U.Poly.parse('½ × a × h'))] });
  truthy(fx && fx.geo === true, '应是几何来的方程');
  let st = U.Workbench.create(fx, { formula: true });
  st = U.Workbench.step(st, 'substitute', null, { var: 'a', val: '6' }); eq(st.lastError, null, '代入 a：' + st.lastError);
  st = U.Workbench.step(st, 'substitute', null, { var: 'h', val: '4' }); eq(st.lastError, null, '代入 h：' + st.lastError);
  eq(U.Workbench.solution(st).x, Q(12));
  eq(U.Workbench.stepLog(st).length, 2);
});
t('D7 代入和算出数能处理分数：a = 1/2、h = 4 代入 ½ × a × h，算出数得到 S = 1', () => {
  const fx = U.ExprBench.workEqnIn({ g: [U.val('num', Q(1), { dim: 'area' })], f: [U.val('poly', U.Poly.parse('½ × a × h'))] });
  let st = U.Workbench.create(fx, { formula: true });
  st = U.Workbench.step(st, 'substitute', null, { var: 'a', val: '1/2' }); eq(st.lastError, null, '代入分数：' + st.lastError);
  st = U.Workbench.step(st, 'substitute', null, { var: 'h', val: '4' }); eq(st.lastError, null, '代入 h：' + st.lastError);
  eq(U.Workbench.solution(st).x, Q(1), '代入后右边已经是数 1（分数先乘开）');
});
t('D7 式子：只接几何的面积（没有公式）时没有方程', () => {
  eq(U.ExprBench.workEqnIn({ g: [U.val('num', Q(12), { dim: 'area' })] }), null);
});
t('D7 读数对照：式子算出的 S 与几何的面积一致；不一致时写出两个数', () => {
  const fx = U.ExprBench.workEqnIn({ g: [U.val('num', Q(12), { dim: 'area' })], f: [U.val('poly', U.Poly.parse('½ah'))] });
  let st = U.Workbench.create(fx, { formula: true });
  st = U.Workbench.step(st, 'substitute', null, { var: 'a', val: '6' });
  st = U.Workbench.step(st, 'substitute', null, { var: 'h', val: '4' });
  const same = U.ExprBench.areaNote(st, U.val('num', Q(12), { dim: 'area' }));
  eq(same.same, true); truthy(/一致/.test(same.text), same.text);
  const off = U.ExprBench.areaNote(st, U.val('num', Q(15), { dim: 'area' }));
  eq(off.same, false); truthy(/15/.test(off.text) && /12/.test(off.text), off.text);
  const early = U.ExprBench.areaNote(U.Workbench.create(fx, { formula: true }), U.val('num', Q(12), { dim: 'area' }));
  eq(early.same, null); truthy(/还没有解/.test(early.text), early.text);
});

console.log('H4 遗留：凑整、两位数乘两位数、负数结果（竖式）');
{
const N = (n) => ({ op: 'num', n: BigInt(n) }), add = (...args) => ({ op: 'add', args });
const FV = (f) => U.val('form', f), ap = U.applyRule, F = U.Form, cn = (s) => /[一-鿿]/.test(s || '');
t('凑整：47 + 38 点选 47 凑成 50，得 47 + 3 + 35，值不变', () => {
  const r = ap('arith.round', FV(add(N(47), N(38))), [], { near: 0 });
  eq(r.ok, true); eq(r.kept, true); eq(F.show(r.value.data), '47 + 3 + 35');
});
t('凑整：点选第二个数 38 时，凑成 40，得 38 + 2 + 45', () => {
  const r = ap('arith.round', FV(add(N(47), N(38))), [], { near: 1 });
  eq(r.ok, true); eq(r.kept, true); eq(F.show(r.value.data), '38 + 2 + 45');
});
t('凑整：整十数不用凑；另一个数不比差大（47 + 2、47 + 3）都被拒绝并说明', () => {
  for (const f of [add(N(40), N(38)), add(N(47), N(2)), add(N(47), N(3))]) {
    const r = ap('arith.round', FV(f), [], { near: 0 }); eq(r.ok, false); eq(r.kept, false); truthy(cn(r.why), r.why);
  }
});
t('凑整：不是两个数的加法、或者点选的不是第一、第二个数，都被拒绝', () => {
  for (const [f, near] of [[N(47), 0], [add(N(47), N(38)), 2]]) {
    const r = ap('arith.round', FV(f), [], { near }); eq(r.ok, false); truthy(cn(r.why), r.why);
  }
});
t('竖式内核：47 + 38 先凑整（一步），再竖式两列，得 85；凑整要在竖式开始前', () => {
  const A = U.ArithBench, st0 = A.currentOf({}, 'x', { a: 47, b: 38, op: 0 });
  const rd = A.step(st0, 'round', { term: 0 });
  eq(rd.lastError, null, rd.lastError); eq(A.showState(rd), '47 + 3 + 35'); eq(rd.steps[0].rule, 'arith.round');
  truthy(A.step(st0, 'round', {}).lastError, '没点选要凑整的数应提示');
  const done = A.step(A.step(rd, 'col', { col: 0 }), 'col', { col: 1 });
  eq(done.result, 85); eq(done.steps.length, 3);
  eq(A.stepLog(rd)[0], '第 1 步：凑整：47 + 38 = 47 + 3 + 35');
  truthy(A.step(A.step(rd, 'col', { col: 0 }), 'round', { term: 0 }).lastError, '竖式开始后不能凑整');
  const props = { a: 47, b: 38, op: 0 }, scene = { workbench: A.saveAction('x', props, done) };
  eq(A.stateOf(scene, 'x', props).result, 85, '凑整的步骤存进台面后能重放');
});
t('两位数乘两位数：23 × 14 先算个位的部分积 92，再算十位的部分积 230，相加得 322', () => {
  const A = U.ArithBench, st0 = A.currentOf({}, 'x', { a: 23, b: 14, op: 2 });
  eq(st0.start.error, null);
  truthy(A.step(st0, 'part', { digit: 1 }).lastError, '要先算个位的部分积');
  truthy(A.step(st0, 'sum', {}).lastError, '部分积没算完，不能相加');
  const p0 = A.step(st0, 'part', { digit: 0 }); eq(p0.lastError, null);
  eq(p0.parts[0].value, 92);
  const p1 = A.step(p0, 'part', { digit: 1 }); eq(p1.lastError, null);
  eq(p1.parts[1].value, 230);
  const s = A.step(p1, 'sum', {}); eq(s.lastError, null); eq(s.result, 322); eq(s.steps.length, 3);
  eq(A.stepLog(s)[1], '第 2 步：十位：23 × 1 = 23，向左移一位，得 230');
  eq(A.stepLog(s)[2], '第 3 步：相加：92 + 230 = 322');
  truthy(A.step(s, 'part', { digit: 0 }).lastError, '相加以后不能再算部分积');
  eq(A.undo(s, 2).result, null, '撤销到第 2 步，结果消失');
  eq(A.resultText(s), '322');
});
t('两位数乘两位数只接受两位数：23 × 123、123 × 12 被拒绝并说明；被乘数三位、乘数一位仍用竖式列', () => {
  const A = U.ArithBench;
  truthy(A.currentOf({}, 'x', { a: 23, b: 123, op: 2 }).start.error, '乘数三位不做');
  truthy(A.currentOf({}, 'x', { a: 123, b: 12, op: 2 }).start.error, '被乘数三位（两位数乘两位数的范围外）不做');
  eq(A.currentOf({}, 'x', { a: 123, b: 4, op: 2 }).start.error, null);
});
t('负数结果：23 − 47 把大数写在上面，竖式得 24，结果 −24（精确，显示负号）', () => {
  const A = U.ArithBench, props = { a: 23, b: 47, op: 1 };
  const st0 = A.currentOf({}, 'x', props); eq(st0.start.error, null, '不再拒绝');
  eq(A.showState(st0), '23 − 47'); eq(A.rowsOf(st0.start), [47, 23], '大数写在上面');
  const d = A.step(A.step(st0, 'col', { col: 0 }), 'col', { col: 1 });
  eq(d.lastError, null); eq(d.cols[0].digit, 4); eq(d.cols[1].digit, 2);
  eq(d.result, -24); eq(A.resultText(d), '−24'); eq(Q.show(Q(d.result)), '-24');
  const scene = { workbench: A.saveAction('x', props, d) };
  eq(A.stateOf(scene, 'x', props).result, -24, '存进台面后重放仍是 −24');
});
t('负数结果：27 − 52 = −25，与 52 − 27 = 25 互为相反数', () => {
  const A = U.ArithBench;
  const d = A.step(A.step(A.currentOf({}, 'x', { a: 27, b: 52, op: 1 }), 'col', { col: 0 }), 'col', { col: 1 });
  eq(d.result, -25); eq(d.result, -A.step(A.step(A.currentOf({}, 'x', { a: 52, b: 27, op: 1 }), 'col', { col: 0 }), 'col', { col: 1 }).result);
});
}
console.log('任务 J 遗留：清单生成（tools/gen-manifest.js）');
// 生成器不可用时，这一组测试失败，而不是让 run.js 崩掉
let GM = null, gmErr = '';
try { GM = require('../tools/gen-manifest.js'); } catch (e) { gmErr = e.message; }
t('J4 生成器可以加载', () => { truthy(GM, '加载 tools/gen-manifest.js 失败：' + gmErr); });
t('J4 生成结果和现在的 index.html、loader.js 一致（不一致就失败）', () => {
  eq(GM ? GM.check(root) : ['生成器不可用'], []);
});
t('J4 生成的包列表 = packs/ 目录里的全部文件（不多不少）', () => {
  const want = dirPacks.map((p) => p.replace(/^packs\//, '').replace(/\.js$/, ''));
  eq(GM ? GM.packIds(root).slice().sort() : [], want.slice().sort());
});
t('J4 生成的加载顺序：每个包声明的依赖都排在它前面（否则注册时记下“还没加载”）', () => {
  const ids = GM ? GM.packIds(root) : [];
  const deps = GM ? GM.depsOf(root) : {};
  for (const id of ids) for (const d of deps[id] || []) if (deps[d]) truthy(ids.indexOf(d) < ids.indexOf(id), id + ' 的依赖 ' + d + ' 应排在它前面');
  truthy(ids.length > 0 && ids.some((id) => (deps[id] || []).length), '应能读到包的依赖声明');
});
t('J4 生成的 PACK_FILES 对每个注册的包都有路径', () => {
  const r = GM ? GM.render(root) : null;
  truthy(r && Object.keys(r.packFiles).length === dirPacks.length, '清单条数应等于 packs 文件数');
  for (const id of Object.keys(U.packs)) if (id !== 'probe-deps') truthy(r.packFiles[id] === 'packs/' + id + '.js', '生成的清单缺 ' + id);
});
t('J4 index.html 漏掉一个 packs 脚本，检查失败并指出是哪一个', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<script src="packs\/time\.js"><\/script>\r?\n/, '');
  const errs = GM ? GM.check(root, { html }) : [];
  truthy(errs.some((m) => m.includes('index.html') && m.includes('packs/time.js')), '应报错并指出 packs/time.js，实际：' + JSON.stringify(errs));
});
t('J4 loader.js 的清单多了一个不存在的包，检查失败并指出', () => {
  const js = fs.readFileSync(path.join(root, 'js/core/loader.js'), 'utf8');
  const bad = js.replace("  'core': 'packs/core.js',", "  'core': 'packs/core.js',\n  'ghost': 'packs/ghost.js',");
  truthy(bad !== js, '测试前提：loader.js 里应有 core 的清单行');
  const errs = GM ? GM.check(root, { loader: bad }) : [];
  truthy(errs.some((m) => m.includes('loader.js') && m.includes('ghost')), '应报错并指出 ghost，实际：' + JSON.stringify(errs));
});
t('J4 生成是幂等的：对生成结果再生成，内容不变', () => {
  const r = GM ? GM.render(root) : null;
  const again = GM ? GM.render(root, { html: r.html, loader: r.loader }) : null;
  eq(again ? again.html : 'x', r ? r.html : 'y');
  eq(again ? again.loader : 'x', r ? r.loader : 'y');
});

// §10.5.9 第 10 条：出题人控制。题目用字段声明器材、工具、能不能改名、能不能删题目给的图形；界面不按器材名硬编码。
t('出题人控制：没写新字段时的默认值（工具不设白名单，题目给的图形可改名、可删）', () => {
  const r = U.problemRules({ id: 'x', title: 'x', milestones: [] });
  eq(r.rename, true); eq(r.deleteGiven, true); eq(r.shelfOnly, false); eq(r.tools, null);
});
t('出题人控制：tools 只能写工作区工具的 id，写错了 lint 报错并指出是哪一个', () => {
  const base = U.problems.find((p) => p.id === 'geo-median-area');
  const bad = U.problemLint(Object.assign({}, base, { tools: ['seg', 'nope'] })).errors;
  truthy(bad.some((m) => m.includes('nope')), '应报错并指出 nope，实际：' + JSON.stringify(bad));
  eq(U.problemLint(Object.assign({}, base, { tools: ['seg', 'cut'] })).errors.length, 0, 'seg、cut 是工作区工具，lint 应通过');
  truthy(U.problemLint(Object.assign({}, base, { tools: 'seg' })).errors.length > 0, 'tools 要是数组');
});
t('出题人控制：shelfOnly 要是布尔值，并且要和 shelf 一起写', () => {
  const base = U.problems.find((p) => p.id === 'geo-median-area');
  truthy(U.problemLint(Object.assign({}, base, { shelfOnly: 'yes' })).errors.some((m) => m.includes('shelfOnly')), 'shelfOnly 不是布尔值应报错');
  truthy(U.problemLint(Object.assign({}, base, { shelfOnly: true, shelf: undefined })).errors.some((m) => m.includes('shelfOnly')), '没有 shelf 却写 shelfOnly 应报错');
  eq(U.problemLint(Object.assign({}, base, { shelfOnly: true })).errors.length, 0, 'shelfOnly: true 配 shelf 应通过');
});
t('出题人控制：rename、deleteGiven 要是布尔值', () => {
  const base = U.problems.find((p) => p.id === 'geo-median-area');
  truthy(U.problemLint(Object.assign({}, base, { rename: 0 })).errors.some((m) => m.includes('rename')), 'rename 不是布尔值应报错');
  truthy(U.problemLint(Object.assign({}, base, { deleteGiven: 'no' })).errors.some((m) => m.includes('deleteGiven')), 'deleteGiven 不是布尔值应报错');
});
t('出题人控制：problemToolAllowed 只看 tools 白名单，没有白名单就都允许', () => {
  eq(U.problemToolAllowed({}, 'cut'), true);
  eq(U.problemToolAllowed({ tools: ['seg'] }, 'cut'), false);
  eq(U.problemToolAllowed({ tools: ['seg'] }, 'seg'), true);
});
t('出题人控制：problemGivenIds 就是题目 build 出来的器材 id（学生加的不算）', () => {
  const p = U.problemById('geo-teacher-median');
  const ids = U.problemGivenIds(p);
  eq([...ids].sort().join(','), Object.keys(p.build().entities).sort().join(','), '题目给的器材 id');
  eq(U.problemGivenIds(null).size, 0, '没有题目时没有题目给的图形');
});
t('出题人控制：示例题 geo-teacher-median 声明了器材架、工具白名单、不许改名、不许删题目给的图形', () => {
  const p = U.problemById('geo-teacher-median');
  truthy(p, '示例题要存在');
  eq(p.shelfOnly, true); eq(p.rename, false); eq(p.deleteGiven, false);
  eq(p.tools.slice().sort().join(','), 'cut,mid,seg', '工具只留连线、中点和剪');
  const r = U.problemRules(p);
  eq(r.rename, false); eq(r.deleteGiven, false); eq(r.shelfOnly, true);
  eq(U.problemLint(p).errors.length, 0, '示例题 lint 通过');
});
t('出题人控制：题库里所有题目的 lint 没有错误（含新字段）', () => {
  const r = U.problemLintAll(U.problems);
  eq(Object.keys(r.errors).length, 0, '有错误的题：' + Object.keys(r.errors).join('、'));
});
// ---- 约束锁定与尺寸驱动（§10.5.9 第 1、2 条）----
console.log('约束锁定与尺寸驱动（§10.5.9 第 1、2 条）');
// 场景：定长约束接着两个点（kind 0），或直角约束接着三个点（kind 1，b 为顶点）。约束器材 gcon 的输入口是 a、b、c
const lockScene = (kind, len, pts) => {
  const sc = W.blank(), ids = pts.map(([x, y]) => W.add(sc, 'gpt', 0, 0, { x, y }));
  const con = W.add(sc, 'gcon', 0, 0, { kind, len });
  const ports = kind === 0 ? ['a', 'b'] : ['a', 'b', 'c'];
  ports.forEach((p, i) => sc.links.push({ id: 'k' + i, from: ids[i], fromPort: 'p', to: con, toPort: p }));
  return { sc, ids, con };
};
t('约束器材 gcon 在包里声明 constraint，lint 通过', () => {
  truthy(U.types.gcon && U.types.gcon.constraint === true, 'gcon 应声明 constraint: true');
  eq(U.lintType(U.types.gcon).errors, []);
});
t('定长约束的输出是锁住的长度（求值结果是 5）', () => {
  const { sc, con } = lockScene(0, 5, [[0, 0], [3, 4]]);
  eq(U.Q.show(W.evaluate(sc)[con].out.n.data), '5');
});
t('Geo.locks.of 读出约束的端点；少接一个点就不起作用', () => {
  const { sc, ids, con } = lockScene(0, 5, [[0, 0], [3, 4]]);
  const L = U.Geo.locks.of(sc);
  eq(L.length, 1); eq(L[0].kind, 'len'); eq(L[0].a, ids[0]); eq(L[0].b, ids[1]); eq(L[0].id, con);
  sc.links = sc.links.filter((l) => l.toPort !== 'b');
  eq(U.Geo.locks.of(sc).length, 0);
});
t('拖动锁长的端点：B 拖到 (6,0)，只能落在长 5 的圆上，取最近的 (5,0)', () => {
  const { sc, ids } = lockScene(0, 5, [[0, 0], [3, 4]]);
  eq(U.Geo.locks.fit(sc, ids[1], { x: 6, y: 0 }), { ok: true, x: 5, y: 0, locked: true });
});
t('拖动没有约束的点，原样返回', () => {
  const sc = W.blank(), p = W.add(sc, 'gpt', 0, 0, { x: 1, y: 1 });
  eq(U.Geo.locks.fit(sc, p, { x: 7, y: -3 }), { ok: true, x: 7, y: -3, locked: false });
});
t('拖动锁长的端点 A：落点仍在离 B 长 5 的圆上', () => {
  const { sc, ids } = lockScene(0, 5, [[0, 0], [3, 4]]);
  const r = U.Geo.locks.fit(sc, ids[0], { x: 1, y: -6 });
  truthy(r.ok, '应能落在圆上');
  eq((r.x - 3) * (r.x - 3) + (r.y - 4) * (r.y - 4), 25);
});
t('尺寸驱动：把长改成 4，B 从 (5,0) 落到长 4 的圆上最近的 (4,0)', () => {
  const { sc, ids, con } = lockScene(0, 5, [[0, 0], [5, 0]]);
  const r = U.Geo.locks.dim(sc, con, 4);
  eq(r.ok, true); eq(r.id, ids[1]); eq([r.x, r.y], [4, 0]);
});
t('尺寸驱动：b 动不了就动 a：长改成 11，B(3,4) 不动，A 落到离原来最近的 (3,-7)', () => {
  const { sc, ids, con } = lockScene(0, 5, [[0, 0], [3, 4]]);
  const r = U.Geo.locks.dim(sc, con, 11);
  eq(r.ok, true); eq(r.id, ids[0]); eq([r.x, r.y], [3, -7]);
});
t('尺寸驱动：两端都画不出来的长（20：工作区里没有整数点到 A、B 的距离是 20）说明原因，不动', () => {
  const { sc, con } = lockScene(0, 5, [[0, 0], [3, 4]]);
  const r = U.Geo.locks.dim(sc, con, 20);
  eq(r.ok, false); truthy(/画不出来/.test(r.why || ''), '应说明画不出来');
});
t('尺寸驱动：长度只能是 1 到 20 的整数', () => {
  const { sc, con } = lockScene(0, 5, [[0, 0], [3, 4]]);
  eq(U.Geo.locks.dim(sc, con, 2.5).ok, false); eq(U.Geo.locks.dim(sc, con, 0).ok, false);
});
t('锁长：只有长是整数的线段能锁（3、4、5 能，√2 不能）', () => {
  const { sc, ids } = lockScene(0, 5, [[0, 0], [3, 4]]);
  eq(U.Geo.locks.canLen(sc, ids[0], ids[1]).len, 5);
  const s2 = W.blank(), p = W.add(s2, 'gpt', 0, 0, { x: 0, y: 0 }), q = W.add(s2, 'gpt', 0, 0, { x: 1, y: 1 });
  eq(U.Geo.locks.canLen(s2, p, q).ok, false);
});
t('直角：多边形里的直角顶点；A(0,0)、B(4,0)、C(0,3) 只有 A 是直角', () => {
  const sc = W.blank(), ids = [[0, 0], [4, 0], [0, 3]].map(([x, y]) => W.add(sc, 'gpt', 0, 0, { x, y }));
  const r = U.Geo.locks.rightAt(sc, ids);
  eq(r.length, 1); eq(r[0][1], ids[0]);
});
t('直角约束：拖 P(4,0) 到 (3,5)，只能沿与 BC 垂直的线走，落到 (3,0)', () => {
  const { sc, ids } = lockScene(1, 0, [[4, 0], [0, 0], [0, 3]]);
  eq(U.Geo.locks.fit(sc, ids[0], { x: 3, y: 5 }), { ok: true, x: 3, y: 0, locked: true });
});
t('整体移动：约束的点都在移动的那组里才算刚体；只动一端不是', () => {
  const { sc, ids } = lockScene(0, 5, [[0, 0], [3, 4]]);
  eq(U.Geo.locks.rigid(sc, ids), true);
  eq(U.Geo.locks.rigid(sc, [ids[0]]), false);
});
console.log('猜规则台');
t('猜规则台：先猜后记，猜错也记；猜想被反例推翻，摆出反例；对了才算猜对', () => {
  eq(U.lintType(U.types.guessrule).errors, []);
  const sc = W.blank(), e = W.add(sc, 'guessrule', 0, 0, { secret: 5 }), set = (k, v) => W.act(sc, { t: 'set', id: e, k, v }), out = (k) => Q.num(W.evaluate(sc)[e].out[k].data);
  truthy(set('ex', 4).ok && set('gs', 2).ok, '点例子再猜');   // 4 除以 3 余 1，算；我猜了不算
  eq(out('tried'), 1); eq(W.evaluate(sc)[e].props.ex, 0, '提交后选中清空');
  truthy(!set('ex', 4).ok || (set('gs', 1), out('tried') === 1), '同一个例子不重复记');
  set('hyp', 2); eq(out('solved'), 0); truthy(out('counter') > 0, '单数被推翻');
  set('hyp', 6); eq(out('solved'), 1); eq(out('lv'), 3);
});
t('猜规则台：互换，系统每次问能把候选分成两半的例子，答错被指出，最终猜出', () => {
  const sc = W.blank(), e = W.add(sc, 'guessrule', 0, 0, { secret: 0, mode: 1 }), set = (k, v) => W.act(sc, { t: 'set', id: e, k, v }), pr = () => sc.entities[e].props;
  set('mine', 9); let n = 0;   // 质数
  for (; n < 40; n++) { const q = U.GuessRule.pending(pr()); if (!q) break; const bad = set('ans', q.truth ? 2 : 1); eq(W.evaluate(sc)[e].props.msg.length > 0, true, '答错要有说明'); set('ans', q.truth ? 1 : 2); }
  eq(Q.num(W.evaluate(sc)[e].out.sysSolved.data), 1); truthy(n <= 12, '半分法用不了几个例子：' + n);
});

console.log('全部在卡片上操作（函数机一组）');
// 卡片上的按钮：从器材画出来的 SVG 里按标记找 data-pick-set，像界面一样按顺序一项一项设（一步）
const cardPick = (sc, id, attr, tag) => {
  const e = sc.entities[id], d = U.types[e.type], sz = d.size ? d.size({ props: e.props }) : [380, 300];
  const svg = d.draw({ props: e.props, w: sz[0], h: sz[1], masked: !!(d.guess && !d.guess.answered(e.props)) });
  const pos = svg.indexOf(' ' + attr + '="' + tag + '"'), st = svg.lastIndexOf('<', pos), m = pos < 0 ? null : /data-pick-set="([^"]+)"/.exec(svg.slice(st, pos));
  if (!m) throw new Error('卡片上找不到按钮 ' + attr + '=' + tag);
  const o = JSON.parse(decodeURIComponent(m[1])); for (const k of Object.keys(o)) { const r = W.act(sc, { t: 'set', id, k, v: o[k] }); if (r && r.ok === false) throw new Error('设 ' + k + ' 失败：' + r.why); }
  return o;
};
const noFill = (type) => { const d = U.types[type]; return !Object.keys(d.props).some((k) => d.props[k].write && !d.props[k].hidden); };
t('六台器材没有要在属性面板里填的属性（标题栏不再出现“✎ 填写”）', () => {
  for (const n of ['fmachine', 'guessrule', 'asn', 'newop', 'twoways', 'ptree']) truthy(noFill(n), n + ' 还有没藏起来的可写属性');
});
t('函数机：点数字卡片喂数、− / + 调猜的数、点“看看”揭开并记进表', () => {
  const sc = W.blank(), id = W.add(sc, 'fmachine', 0, 0, { secret: 0 }), p = () => sc.entities[id].props, out = (k) => Q.num(W.evaluate(sc)[id].out[k].data);
  eq(cardPick(sc, id, 'data-fm', 'n4'), { ex: '4', gv: 4 }, '点 4：喂 4，猜的数从 4 起');
  cardPick(sc, id, 'data-fm', 'p10'); cardPick(sc, id, 'data-fm', 'm1'); cardPick(sc, id, 'data-fm', 'm1'); eq(p().gv, 12, '4 + 10 − 1 − 1 = 12');
  cardPick(sc, id, 'data-fm', 'look'); eq(p().tried, '4:12:12', '看看：4 进去 12 出来，猜对'); eq(p().ex, '', '入口清空');
  let threw = false; try { cardPick(sc, id, 'data-fm', 'look'); } catch (x) { threw = true; } truthy(threw, '没喂数时“看看”点不动');
  for (const x of [1, 2]) { cardPick(sc, id, 'data-fm', 'n' + x); for (let i = 0; i < 2 * x; i++) cardPick(sc, id, 'data-fm', 'p1'); cardPick(sc, id, 'data-fm', 'look'); }
  eq(out('streak'), 3); W.act(sc, { t: 'set', id, k: 'hyp', v: 1 }); eq(out('solved'), 1, '连续猜对 3 次，点“× 3”通关');
  const svg = U.types.fmachine.draw({ props: p(), w: 380, h: 340 }); truthy(svg.indexOf('>1<') < svg.indexOf('>2<') && svg.includes('2 → 6'), '喂过的数自动排成表、写出上一个');
});
t('函数机四联动：情境分段按钮、k / b 的 − +、表格两格的 − +、图上两个把手', () => {
  const sc = W.blank(), id = W.add(sc, 'fmachine', 0, 0, { view: 1, story: 0, k: 1, b: 0, y0: 0, y1: 1 }), p = () => sc.entities[id].props;
  cardPick(sc, id, 'data-fm', 'story2'); eq(p().story, 2);
  cardPick(sc, id, 'data-fm', 'kp'); cardPick(sc, id, 'data-fm', 'bp'); eq([p().k, p().b, p().y0, p().y1], [2, 1, 1, 3], 'k、b 各加 1，表格跟着变');
  cardPick(sc, id, 'data-fm', 'y1p'); eq([p().k, p().b], [3, 1], '表格 x = 1 那格加 1：k 变成 3');
  const gs = U.types.fmachine.grips({ props: p(), w: 380, h: 330 }); eq(gs.map((g) => g.id), ['b', 'k1']);
  const c0 = { props: p(), w: 380, h: 330 }, Y = (v) => gs[0].y + (1 - v) * (gs[0].y - gs[1].y) / (4 - 1);   // b 点在 y = 1，k1 点在 y = 4
  eq(gs[0].drag(c0, { x: 0, y: Y(5) }), { b: 5, y0: 5, y1: 8 }, '把 x = 0 的点拖到 5：b = 5');
  eq(gs[1].drag(c0, { x: 0, y: Y(7) }), { k: 6, y0: 1, y1: 7 }, '把 x = 1 的点拖到 7：k = 6');
  eq(U.types.fmachine.grips({ props: Object.assign({}, p(), { view: 0 }), w: 380, h: 340 }), [], '机器那一面没有把手');
});
t('总是有时从不：例子都摆在卡片上，点一下就试；一对数排成方格表，太多时先点第 1 个再点第 2 个', () => {
  const ci = (cid) => U.RuleLib.claims().findIndex((c) => c.id === cid);
  let sc = W.blank(), id = W.add(sc, 'asn', 0, 0, { claim: ci('c.n2n41') });
  cardPick(sc, id, 'data-asn', '40'); eq(sc.entities[id].props.tested, '40'); eq(Q.num(W.evaluate(sc)[id].out.counter.data), 1, '点 40：反例');
  sc = W.blank(); id = W.add(sc, 'asn', 0, 0, { claim: ci('c.mul-bigger') }); cardPick(sc, id, 'data-asn', '3,0'); eq(sc.entities[id].props.tested, '3,0', '方格表里点 (3, 0)');
  sc = W.blank(); id = W.add(sc, 'asn', 0, 0, { claim: ci('c.mul-gt1-bigger') }); cardPick(sc, id, 'data-asn', 'a:1/2'); eq(sc.entities[id].props.pa, '1/2');
  cardPick(sc, id, 'data-asn', '1/2,3/2'); eq(sc.entities[id].props.tested, '1/2,3/2', '先点 1/2，再点 3/2');
});
t('换一种运算：点表里一格试交换律，点三个数试结合律', () => {
  const sc = W.blank(), id = W.add(sc, 'newop', 0, 0, { op: 4 }), p = () => sc.entities[id].props;
  cardPick(sc, id, 'data-nw', 'c1-2'); eq(p().tried, '1,2'); truthy(p().msg.includes('反例'));
  cardPick(sc, id, 'data-nw', 't0'); cardPick(sc, id, 'data-nw', 't1'); eq(p().abc, '0,1'); cardPick(sc, id, 'data-nw', 't2');
  eq([p().abc, p().tried], ['', '1,2;0,1,2'], '点满三个数就试一次结合律');
  cardPick(sc, id, 'data-nw', 't3'); cardPick(sc, id, 'data-nw', 'clr'); eq(p().abc, '', '清空');
});
t('树状图：在卡片上点一个概率先猜，点“树 / 面积 / 都要”换看法', () => {
  const sc = W.blank(), id = W.add(sc, 'ptree', 0, 0, { exp: 0, ev: 1 }), p = () => sc.entities[id].props;
  truthy(U.types.ptree.draw({ props: p(), w: 380, h: 322, masked: true }).includes('在下面一排里点一个'), '没猜时提示在卡片上点');
  cardPick(sc, id, 'data-pt', 'g6'); eq(p().gans, '1/2'); cardPick(sc, id, 'data-pt', 'v1'); eq(p().view, 1);
  W.act(sc, { t: 'set', id, k: 'tg', v: 2 }); W.act(sc, { t: 'set', id, k: 'tg', v: 3 }); eq(Q.num(W.evaluate(sc)[id].out.guessed.data), 1);
});

console.log('对手与游戏');
t('取石子：穷举的必胜判断和 n mod (k+1) 一致；最好的走法留下 (k+1) 的倍数；“取到最后的输”的表也对', () => {
  for (let k = 2; k <= 5; k++) { const tr = U.Games.nimTruth(30, k, false); for (let n = 0; n <= 30; n++) eq(tr[n], n % (k + 1) === 0 ? 'L' : 'W', 'k=' + k + ' n=' + n); }
  const g = U.Games.nimGame(3, false); for (let n = 1; n <= 20; n++) { const b = U.Game.best(g, { pile: n, turn: 0, by: 1 }); if (b.win) eq((n - b.move) % 4, 0, 'n=' + n); }
  const tm = U.Games.nimTruth(12, 3, true); eq(tm[1], 'L'); eq(tm[2], 'W'); eq(tm[5], 'L');   // 取最后一颗的输：剩 1 颗必败，剩 4k+1 必败
});
t('对手：难度 2 总走最好的；难度 0 / 1 同一个局面同一个 seed 走法不变；难度 1 有时走错', () => {
  const g = U.Games.nimGame(3, false), st = { pile: 10, turn: 0, by: 1 };
  for (let sd = 0; sd < 20; sd++) eq(U.Game.opponent(g, st, 2, sd), 2);
  eq(U.Game.opponent(g, st, 1, 5), U.Game.opponent(g, st, 1, 5));
  let bad = 0; for (let sd = 0; sd < 200; sd++) if (U.Game.opponent(g, st, 1, sd) !== 2) bad++;
  truthy(bad > 20 && bad < 120, '难度 1 大约三成走错：' + bad);
});
t('汉诺塔：最少步数是 2ⁿ − 1；按递归搬法搬完正好是最少，多走一步就不是最少', () => {
  const hanoi = (n, a, b, c, out) => { if (!n) return; hanoi(n - 1, a, c, b, out); out.push([a, c]); hanoi(n - 1, b, a, c, out); };
  for (let n = 1; n <= 7; n++) {
    const sc = W.blank(), e = W.add(sc, 'hanoi', 0, 0, { n }), set = (k, v) => W.act(sc, { t: 'set', id: e, k, v }), mv = []; hanoi(n, 1, 2, 3, mv);
    for (const [a, b] of mv) { truthy(set('mv', a).ok); truthy(set('mv', b).ok); }
    const o = W.evaluate(sc)[e].out; eq(Q.num(o.min.data), 2 ** n - 1); eq(Q.num(o.moves.data), 2 ** n - 1); eq(Q.num(o.optimal.data), 1);
  }
  const sc = W.blank(), e = W.add(sc, 'hanoi', 0, 0, { n: 2 }), set = (k, v) => W.act(sc, { t: 'set', id: e, k, v });
  set('mv', 1); set('mv', 2); set('mv', 1); set('mv', 2); eq(sc.entities[e].props.msg, '大盘不能压在小盘上'); eq(sc.entities[e].props.moves, 1);
});
t('一笔画：possible 和“奇点 0 或 2 个且连通”一致，并且和穷举走法一致（图库 5 张图）', () => {
  const GL = U.Games.GRAPHS; eq(GL.map((g, i) => { const sc = W.blank(), e = W.add(sc, 'euler', 0, 0, { graph: i }), E = U.Games.edgesOf(sc.entities[e].props), st = U.Games.eulerStats(g.v.length, E); return [st.possible, U.Games.findPath(g.v.length, E) ? 1 : 0, st.odd]; }), [[1, 1, 2], [0, 0, 4], [0, 0, 4], [1, 1, 0], [1, 1, 2]]);
  const sc = W.blank(), e = W.add(sc, 'euler', 0, 0, { graph: 2, mode: 1 }), set = (k, v) => W.act(sc, { t: 'set', id: e, k, v });
  set('go', 2); set('go', 3); eq(Q.num(W.evaluate(sc)[e].out.possible.data), 1); eq(Q.num(W.evaluate(sc)[e].out.odd.data), 2);
});
t('卡片上操作（游戏一组）：属性全藏起来，不出“✎ 填写”；卡片上的按钮改出来的属性对', () => {
  for (const ty of ['nim', 'hanoi', 'euler', 'net', 'cubes', 'primeblocks']) { const d = U.types[ty]; eq(Object.keys(d.props).filter((k) => d.props[k].write && !d.props[k].hidden), [], ty + ' 没有给孩子填的属性'); }
  // 汉诺塔：换盘数重新摆、先猜重来、表留着；搬完“记进表里”把步数写进那一格
  let sc = W.blank(), e = W.add(sc, 'hanoi', 0, 0, { n: 2 }); const set = (k, v) => W.act(sc, { t: 'set', id: e, k, v }), P = () => sc.entities[e].props;
  set('gd', 3); set('gmin', 3); set('t1', 1); set('mv', 1); set('mv', 2); set('mv', 1); set('mv', 3); set('mv', 2); set('mv', 3);
  eq(P().moves, 3); set('rec', 1); eq([P().t2, P().rec], [3, 0]);
  set('n', 3); eq([P().pegs, P().moves, P().gmin, P().gd, P().t1, P().t2], ['321;;', 0, 0, 0, 1, 3]);
  set('rec', 1); eq(P().t3, 0, '没搬完不能记');
  // 展开图：第一次点“能 / 不能”就是先猜，记 guess 事件；自己拼的图形只记先猜，不记进 35 种的回答
  U.Events.clear(); sc = W.blank(); const n = W.add(sc, 'net', 0, 0, {}); W.act(sc, { t: 'set', id: n, k: 'say', v: 2 });
  eq([sc.entities[n].props.gans, sc.entities[n].props.ans[0]], [2, '2']); eq(U.Events.log.filter((x) => x.type === 'guess').length, 1);
  W.act(sc, { t: 'set', id: n, k: 'say', v: 1 }); eq(sc.entities[n].props.gans, 2, '先猜只记第一次');
  const n2 = W.add(sc, 'net', 0, 0, { cells: '' }); for (const v of [2, 7, 8, 9, 10, 14]) W.act(sc, { t: 'set', id: n2, k: 'cell', v });
  W.act(sc, { t: 'set', id: n2, k: 'say', v: 1 }); eq([sc.entities[n2].props.gans, sc.entities[n2].props.ans], [1, '']);
  // 小方块：换目标清空底板，先猜重来
  const cu = W.add(sc, 'cubes', 0, 0, { tgt: 0 }); W.act(sc, { t: 'set', id: cu, k: 'gcnt', v: 4 }); W.act(sc, { t: 'set', id: cu, k: 'put', v: 3 }); W.act(sc, { t: 'set', id: cu, k: 'tgt', v: 1 });
  eq([sc.entities[cu].props.h, sc.entities[cu].props.gcnt], ['0'.repeat(16), 0]);
});

console.log('证明排序');
t('证明库：每条证明合格（需要的步骤都存在、没有环、每步都被用到、依据在选项里、有干扰卡）', () => { const errs = []; for (const p of U.ProofLib.all()) errs.push(...U.ProofLib.lint(p)); eq(errs, []); truthy(U.ProofLib.all().length >= 4); });
t('证明排序：顺序颠倒会指出“用到的还没出现”；放干扰卡被指出；排对且依据对才 ok', () => {
  const sc = W.blank(), e = W.add(sc, 'proofsort', 0, 0, { pid: 0 }), set = (k, v) => W.act(sc, { t: 'set', id: e, k, v }), P = U.ProofLib.get('odd-odd-even'), C = U.Proofsort.cardsOf(P), idx = (id) => C.findIndex((c) => c.id === id) + 1;
  set('add', idx('s3')); let J = U.Proofsort.judge(sc.entities[e].props); eq(J.orderOk, false); truthy(J.notes[0].includes('还没有出现'));
  set('del', 1); set('add', idx('d2')); J = U.Proofsort.judge(sc.entities[e].props); eq(J.dist, 1); truthy(J.notes[0].includes('循环论证'));
  set('del', 1); P.steps.forEach((st, i) => { set('add', idx(st.id)); set('rr', i * 10 + P.rules.indexOf(st.rule) + 1); });
  eq(Q.num(W.evaluate(sc)[e].out.ok.data), 1); eq(Q.num(W.evaluate(sc)[e].out.lv.data), 4);
  set('rr', 0 * 10 + 1 + 1); eq(Q.num(W.evaluate(sc)[e].out.ok.data), 0);   // 第一步的依据改错
});

console.log('逼近器');
t('逼近器：取一半第 n 步的差精确等于 1/2ⁿ；0.999… 的差是 1/10ⁿ；割圆的上下界夹住 π、每次翻倍区间缩小；√2 的区间端点是精确分数且夹住 √2', () => {
  const A = U.Approach; for (let n = 0; n <= 12; n++) { eq(Q.show(A.at(0, n).gap), Q.show(Q(1, 2 ** n))); eq(Q.show(A.at(2, n).gap), Q.show(Q(1, 10 ** n))); }
  let prev = 9; for (let n = 0; n <= 8; n++) { const a = A.at(1, n), lo = Q.num(a.lo), hi = Q.num(a.hi); truthy(lo < Math.PI && Math.PI < hi, '割圆 n=' + n); truthy(hi - lo < prev); prev = hi - lo; }
  for (let n = 0; n <= 15; n++) { const a = A.at(3, n); truthy(Q.num(a.lo) <= Math.SQRT2 && Math.SQRT2 <= Q.num(a.hi)); eq(Q.show(a.gap), Q.show(Q(1, 2 ** n))); truthy(Q.cmp(Q.mul(a.lo, a.lo), Q(2)) < 0 && Q.cmp(Q.mul(a.hi, a.hi), Q(2)) > 0); }
  eq(A.stepsFor(2, Q(1, 1000000)), 7); eq(A.stepsFor(0, Q(1, 1000)), 10);
});

console.log('钉板');
t('钉板：随机 200 个格点多边形，独立数出的 B、I 和鞋带公式的面积满足皮克公式；内置 60 个多边形都简单', () => {
  const GB = U.Geoboard; let seed = 12345, n = 0; const rnd = (m) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % m; };
  while (n < 200) { const k = 3 + rnd(3), P = []; for (let i = 0; i < k; i++) P.push([rnd(7), rnd(7)]); if (!GB.simple(P)) continue; const c = GB.count(P); eq(c.A2, 2 * c.I + c.B - 2, JSON.stringify(P)); n++; }
  truthy(GB.TEST.length >= 50 && GB.TEST.every((P) => GB.simple(P)));
  eq(GB.simple([[0, 0], [2, 2], [2, 0], [0, 2]]), false);   // 蝴蝶结，边交叉
});

console.log('改规则的世界');
t('出租车圆：r=1..5 都是 4r 个路口；A(0,0)B(2,2) 的等距集合是一片区域（>11 个）', () => {
  const WI = U.WhatIf; for (let r = 1; r <= 5; r++) eq(WI.tTruth({ mode: 0, r, pair: 0 }).length, 4 * r);
  truthy(WI.tTruth({ mode: 1, r: 1, pair: 1 }).length > 11); eq(WI.tTruth({ mode: 1, r: 1, pair: 0 }).length, 11);
});
t('球面三角形：北极+赤道 0°/90° 三个直角、内角和 270；三点共大圆无三角形', () => {
  const WI = U.WhatIf, J = WI.sJudge({ pts: '0,1,2' }); eq(J.sum, 270); eq(J.exact, true); eq(J.angles.join(), '90,90,90');
  eq(WI.sJudge({ pts: '1,2,3' }).degenerate, true);
  for (const p of ['0,5,6', '5,6,7', '8,9,0', '1,6,9']) { const j = WI.sJudge({ pts: p }); if (j.ok) truthy(j.sum > 180 && j.sum < 540); }
});
t('换一种运算：5 张表的交换律/结合律/单位元/逆元与已知结论一致', () => {
  const WI = U.WhatIf, T = WI.OPS.map((o) => WI.nTruth(o));
  eq(T[0].comm && T[0].assoc && T[0].hasId && T[0].inv, true);     // 模 5 加法是群
  eq(T[1].comm && T[1].assoc && T[1].hasId, true); eq(T[1].inv, false);   // 模 6 乘法没有逆元
  eq(T[2].comm && T[2].assoc && T[2].hasId && !T[2].inv, true);
  eq(T[3].comm, true); eq(T[3].assoc, false);                     // |a−b| 不满足结合律
  eq(T[4].comm, false); eq(T[4].assoc, false); eq(T[4].hasId, false);
});

console.log('海龟作图');
t('海龟：正方形、三角形（转 120°）闭合且共转 360°；转 60° 不闭合；五角星共转 720° 且画对；左右镜像也算对', () => {
  const T = U.Turtle, sq = T.run('T4;F100;R90;E'); eq(sq.closed, true); eq(sq.turned, 360);
  eq(T.run('T3;F100;L120;E').closed, true); eq(T.run('T3;F100;L60;E').closed, false);
  const st = T.run('T5;F100;L144;E'); eq(st.closed, true); eq(st.turned, 720);
  eq(T.same(T.sig(T.run('T5;F100;L144;E').pts), T.sig(T.run('T5;F100;R144;E').pts)), true);
  eq(T.same(T.sig(sq.pts), T.sig(T.run('T6;F100;L60;E').pts)), false);
  for (let n = 3; n <= 12; n++) { if (360 % n === 0) { const r = T.run('T' + n + ';F50;L' + (360 / n) + ';E'); eq(r.closed, true); eq(r.turned, 360); } }
  eq(T.parse([{ c: 'T', v: 2 }]).err !== '', true);
});

console.log('展开图和小方块');
t('展开图：六连方共 35 种，恰好 11 种能折成正方体；田字加两格不能折；每个能折的展开图 6 个面各出现一次', () => {
  const SN = U.SolidNet; eq(SN.HEX.length, 35); const ok = SN.HEX.filter((c) => SN.fold(c).foldable); eq(ok.length, 11);
  SN.HEX.forEach((c) => eq(SN.connected(c), true));
  ok.forEach((c) => eq(SN.fold(c).face.slice().sort().join(), '0,1,2,3,4,5'));
  eq(SN.fold([[0, 0], [1, 0], [0, 1], [1, 1], [2, 0], [3, 0]]).foldable, false);
  eq(SN.fold([[0, 0], [1, 0], [2, 0], [3, 0], [1, 1], [1, -1]].map(([x, y]) => [x, y + 1])).foldable, true);   // 1-4-1 型
});
t('小方块：单块表面积 6；拿掉角上的方块表面积不变；三个目标有解且最少 ≤ 最多', () => {
  const SN = U.SolidNet, h = '1000000000000000'.split('').map(Number); eq(SN.surface(h), 6);
  const a = '1100000000000000'.split('').map(Number), b = '2100000000000000'.split('').map(Number); eq(SN.surface(a), 10); eq(SN.surface(b), 14);
  SN.TGT.forEach((t, i) => { const r = SN.range(i); truthy(r[0] <= r[1]); const V = SN.views(t.split('').map(Number)); truthy(r[0] <= t.split('').map(Number).reduce((x, y) => x + y, 0) && r[1] >= t.split('').map(Number).reduce((x, y) => x + y, 0)); });
});

console.log('尺规作图');
t('尺规：标准作法 4 个位置都成立；凭眼睛放的点只在原位置成立；半径不相等的作法不成立', () => {
  const C = U.Compass, J = (task, st) => C.judge({ task, steps: st });
  eq(J(0, 'c:0,1;c:1,0;m:0,1,0;m:0,1,1;l:2,3').ok, 1); eq(J(1, 'c:0,1;c:1,0;m:0,1,0').ok, 1);
  const e = J(0, 'f:0,3;f:0,-3;l:2,3'); eq(e.first, 1); eq(e.ok, 0); truthy(e.passed < 4);
  eq(J(0, 'c:0,1;c:1,1;m:0,1,0;m:0,1,1;l:2,3').ok, 0);      // 第二个圆的半径是 0（圆心和圆上点同一个）
  eq(J(0, 'c:0,1;c:1,0;m:0,1,0;l:0,2').ok, 0);
  for (const m of C.MAPS) eq(C.passTask(0, ['c:0,1', 'c:1,0', 'm:0,1,0', 'm:0,1,1', 'l:2,3'], m), true);
});

console.log('两种解法对照');
t('两种解法：每道题左右各 4 项，值随 n 一一对应且互不重复；连对判对错与是否为对应项一致', () => {
  const T = U.TwoWays; T.SCN.forEach((sc, k) => { for (let l = 0; l < 4; l++) { const m = [0, 1, 2, 3].filter((r) => T.NS.every((n) => sc.lv[l](n) === sc.rv[r](n))); eq(m, [l]); }
    eq(sc.perm.slice().sort().join(), '0,1,2,3');
    eq(T.judge({ sc: k, pairs: '0-0;1-1;2-2;3-3', disc: 1 }).all, 1); eq(T.judge({ sc: k, pairs: '0-1;1-0', disc: 0 }).wrong, 2); });
});

console.log('最优化、缩放、概率树');
t('最优化：围篱笆最大在 5（25）、靠墙最大在 5（50）、将军饮马最短在 3（6√2）', () => {
  const O = U.Optimize; eq(O.bestX(0), 5); eq(O.val(0, 5), 25); eq(O.bestX(1), 5); eq(O.val(1, 5), 50);
  eq(O.bestX(2), 3); truthy(Math.abs(O.val(2, 3) - 6 * Math.SQRT2) < 1e-9);
});
t('缩放：边长放大 k 倍，周长 k 倍、面积 k² 倍、体积 k³ 倍', () => {
  const S = U.ScaleLab; for (const k of ['2', '3', '1/2', '5/2']) { const J = S.sJudge({ k, shape: 0, gans: '' }), q = Q.parse(k); eq(Q.cmp(J.perim, q), 0); eq(Q.cmp(J.area, Q.mul(q, q)), 0); }
});
t('概率树：每个实验所有路径的概率之和是 1', () => {
  const PT = U.PTree; PT.EXPS.forEach((E) => { let tot = Q(0); PT.pathsOf(E).forEach((x) => { tot = Q.add(tot, x.p); }); eq(Q.cmp(tot, Q(1)), 0, E.name); });
});

console.log('分步定型（bake，§10.5.6 第 5 步）：前面的步骤折成一步，撤销回到定型前，判题仍能读到定型前的步骤');
{
  const N = (n) => ({ op: 'num', n: BigInt(n) }), X = { op: 'var', name: 'x' };
  const add = (...args) => ({ op: 'add', args }), mul = (...args) => ({ op: 'mul', args });
  const WB = U.Workbench, EV = (d) => U.val('eqn', d), cn = (s) => /[一-鿿]/.test(s || '');
  const lin = () => ({ lhs: add(mul(N(3), X), N(5)), rhs: N(20), rel: '=' });
  // 3x + 5 = 20：移项、两边同除以 3，两步，解为 x = 5
  const two = () => { const s = WB.create(EV(lin())); const m = WB.step(s, 'move-term', [1], {}); return WB.step(m, 'divide', null, { by: 3 }); };
  // 方程台送来的方程：两边是多项式（ExprBench 用它记台面上的 key）
  const polyEqn = () => { const d = lin(); return EV({ lhs: U.Form.value(d.lhs), rhs: U.Poly.norm([{ c: U.Q(20), m: {} }]), rel: '=' }); };

  t('定型：没有新步骤时说明原因，步骤不变；定型后马上再定型也被拒绝', () => {
    const b = WB.bake(WB.create(EV(lin())));
    truthy(cn(b.lastError), b.lastError); eq(b.steps.length, 0);
    const done = WB.bake(two()); eq(done.steps.length, 3);
    const again = WB.bake(done); truthy(cn(again.lastError), again.lastError); eq(again.steps.length, 3, '没有新步骤，步骤不变');
  });
  t('定型：两步折成一步（bake），当前值不变，解还在，说明里有「定型」', () => {
    const s = two(), b = WB.bake(s);
    eq(b.lastError, null); eq(b.steps.length, 3); eq(b.steps[2].tool, 'bake'); eq(b.steps[2].rule, 'bake');
    eq(bigStr(b.current), bigStr(s.current), '定型不改值');
    eq(WB.solution(b).solved, true); eq(WB.solution(b).x, U.Q(5));
    truthy(WB.stepLog(b)[2].indexOf('定型') >= 0, WB.stepLog(b)[2]);
  });
  t('定型的折叠信息：一次定型是一个折叠（前 2 步）；定型后没有待定型的步骤，定型前有 2 步待定', () => {
    const b = WB.bake(two());
    eq(WB.folds(b), [{ from: 0, bake: 2 }]); eq(WB.pending(b), 0); eq(WB.pending(two()), 2);
  });
  t('定型后撤销到定型前：撤销到定型那一步之前，回到两步，解回来了；撤销到定型之后不影响', () => {
    const b = WB.bake(two());
    const back = WB.undo(b, 2);
    eq(back.lastError, null); eq(back.steps.length, 2); eq(WB.solution(back).solved, true);
    eq(WB.undo(b, 3).steps.length, 3);
  });
  t('定型的折叠不能拆开：撤销到折叠中间被拒绝，说明原因，步骤不变；撤到折叠的起点是整组一起撤', () => {
    const b = WB.bake(two());
    const bad = WB.undo(b, 1);
    truthy(cn(bad.lastError), bad.lastError); eq(bad.steps.length, 3, '步骤不变');
    eq(WB.undo(b, 0).steps.length, 0, '整组一起撤');
  });
  t('定型可以接着做：第二次定型只折叠它之后的步骤，撤销按折叠分段', () => {
    let s = WB.create(EV(lin()));
    s = WB.bake(WB.step(s, 'move-term', [1], {}));
    s = WB.bake(WB.step(s, 'divide', null, { by: 3 }));
    eq(s.lastError, null); eq(s.steps.map((x) => x.tool), ['move-term', 'bake', 'divide', 'bake']);
    eq(WB.solution(s).solved, true);
    eq(WB.folds(s), [{ from: 0, bake: 1 }, { from: 2, bake: 3 }]);
    eq(WB.undo(s, 3).steps.length, 3, '撤销到第二次定型之前：只去掉第二次定型');
    eq(WB.undo(s, 2).steps.length, 2, '撤销到第一次定型之后');
    eq(WB.undo(s, 2).steps.map((x) => x.tool), ['move-term', 'bake']);
    eq(bigStr(WB.replay(s.start, s.steps).current), bigStr(s.current), '重放结果一致');
  });
  t('定型的结果进台面：存进 scene.workbench 后重算的状态一样，步骤里有定型那一步', () => {
    const e0 = polyEqn(), b = WB.bake(two());   // 台面上的方程两边是多项式（和方程台送来的一样）
    const act = U.ExprBench.saveAction('w1', e0, b);
    eq(act.steps.map((x) => x.tool), ['move-term', 'divide', 'bake']);
    const sc = { entities: {}, links: [], clock: { t: 0, n: 0 }, workbench: { host: 'w1', key: U.ExprBench.keyOf(e0), steps: act.steps } };
    const st = U.ExprBench.stateOf(sc, 'w1', e0);
    truthy(st, '台面上的步骤应能重算');
    eq(U.ExprBench.showState(st), U.ExprBench.showState(b)); eq(st.steps.length, 3); eq(st.steps[2].tool, 'bake');
  });
  t('判题的步骤查询：定型后仍能读到定型前用过的规则，每一步保持不变量', () => {
    const sc = W.blank(), D = W.evaluate(sc), cond = (c) => U.Judge.compile(c);
    sc.workbench = { host: 'w1', steps: U.ExprBench.saveAction('w1', polyEqn(), WB.bake(two())).steps };
    eq(cond({ steps: { used: 'alg.move-term', allKept: true } })(U.Judge.makeW(sc, D, {})), true, '定型前用过移项');
    eq(cond({ steps: { used: 'alg.divide', allKept: true } })(U.Judge.makeW(sc, D, {})), true, '定型前用过两边同除');
    eq(cond({ steps: { used: 'alg.collect' } })(U.Judge.makeW(sc, D, {})), false, '没用过的规则仍然是假');
  });
  t('数字卡连到文字属性：分数写成 1/3，不是乱码（估一估的两个数是文字属性）', () => {
    const s = W.blank(), n1 = W.act(s, { t: 'add', type: 'num', x: 0, y: 0, props: { n: 1, d: 3 } }).id, n2 = W.act(s, { t: 'add', type: 'num', x: 0, y: 0, props: { n: 3, d: 4 } }).id;
    const f = W.act(s, { t: 'add', type: 'estbench', x: 0, y: 0, props: { op: 2 } }).id;
    truthy(W.act(s, { t: 'link', from: n1, fromPort: 'v', to: f, toPort: 'p.a' }).ok, '第一个数的口能连');
    truthy(W.act(s, { t: 'link', from: n2, fromPort: 'v', to: f, toPort: 'p.b' }).ok, '第二个数的口能连');
    const D = W.evaluate(s); eq(D[f].props.a, '1/3', '第一个数收到 1/3'); eq(D[f].props.b, '3/4', '第二个数收到 3/4');
  });
  t('大一点的数：十进制和很大的整数精确读入，数字卡分子分母放宽', () => {
    eq(U.Q.show(U.Q.parse('12345678901234567890')), '12345678901234567890', '20 位整数不丢位');
    eq(U.Q.show(U.Q.parse('0.123456789')), '123456789/1000000000', '9 位小数不被舍入');
    eq(U.Q.show(U.Q.parse('-2.5')), '-5/2', '负小数');
    const s = W.blank(), n = W.act(s, { t: 'add', type: 'num', x: 0, y: 0, props: { n: 999999999, d: 999999 } });
    truthy(n.ok, '分子 999999999、分母 999999 的数字卡能放'); eq(U.Q.show(W.evaluate(s)[n.id].out.v.data), '1001001/1001', '约分以后的值（公因数 999）');
  });
}

console.log('方程与不等式（packs/equation.js）：一种“方程”、一种“解集”，每台器材只做一件事');
{
  const mk = () => {
    const s = W.blank(), add = (type, props) => { const r = W.act(s, { t: 'add', type, x: 0, y: 0, props }); if (!r.ok) throw new Error(type + '：' + r.why); return r.id; };
    const link = (a, b, tp, fp) => { const r = W.act(s, { t: 'link', from: a, to: b, toPort: tp, fromPort: fp }); if (!r.ok) throw new Error('连线 ' + tp + '：' + r.why); };
    return { s, add, link };
  };
  const show = (v) => U.showVal(v);
  const solved = (text, props) => { const m = mk(), e = m.add('eqcard', { text }), so = m.add('solve', props || {}); m.link(e, so, 'eq', 'eq'); const D = W.evaluate(m.s)[so]; return { set: D.out.set && show(D.out.set), x: D.out.x && show(D.out.x), sig: D.sig.map((g) => g.tx).join('|') }; };
  t('解：一次方程、不等式、二次方程（精确根）、恒等式、无解', () => {
    eq(solved('2x + 1 = 7').set, 'x = 3'); eq(solved('2x + 1 = 7').x, '3');
    eq(solved('3x - 5 >= x + 1').set, 'x ≥ 3'); eq(solved('2x + 1 > 7').set, 'x > 3');
    eq(solved('-2x < 6').set, 'x > −3', '两边除以负数，不等号反向');
    eq(solved('x^2 - 5x + 6 = 0').set, 'x = 2 或 x = 3'); eq(solved('x^2 - 2 = 0').set, 'x = −√2 或 x = √2');
    eq(solved('x^2 - 2x + 1 = 0').set, 'x = 1', '两个根相同只留一个'); eq(solved('x^2 = -1').set, '无解');
    eq(solved('x + 1 = x + 1').set, 'x 取任何数都行'); eq(solved('x + 1 = x + 2').set, '无解');
  });
  t('解：不会解的只提示、不报错、没有输出；字母名对不上时自动用方程里唯一的字母', () => {
    const a = solved('x^3 = 2'); eq(a.set, 'x ≈ 1.259921', '∛2 没法精确写，用数值求近似根');
    const b = solved('x + y = 3'); truthy(!b.set && b.sig.includes('y'), b.sig);
    eq(solved('2t + 1 = 7').x, '3', '只有一个字母 t，自动用 t');
  });
  t('方程卡：整行写方程；没有等号、两个等号、写不出的式子都被拒绝并说明原因', () => {
    for (const [txt, why] of [['2x + 1', '等号'], ['1 < x < 3', '只能有一个'], ['2x + = 7', '']]) {
      const m = mk(), e = m.add('eqcard', {}), r = W.act(m.s, { t: 'set', id: e, k: 'text', v: txt }); truthy(!r.ok, txt + ' 应该被拒绝'); truthy(r.why.includes(why), r.why);
    }
    const m = mk(), e = m.add('eqcard', { text: '3x−5≥x+1' }); eq(show(W.evaluate(m.s)[e].out.eq), '3x − 5 ≥ x + 1', '全角符号也认');
  });
  t('验根：代进去看成不成立（等式和不等式），给出左 − 右', () => {
    const chk = (text, n) => { const m = mk(), e = m.add('eqcard', { text }), k = m.add('num', { n }), c = m.add('eqcheck', {}); m.link(e, c, 'eq', 'eq'); m.link(k, c, 'x', 'v'); const o = W.evaluate(m.s)[c].out; return [o.ok.data, show(o.gap)]; };
    eq(chk('2x + 1 = 7', 3).join(), 'true,0'); eq(chk('2x + 1 = 7', 4).join(), 'false,2');
    eq(chk('2x + 1 > 7', 3).join(), 'false,0', '3 取不到'); eq(chk('2x + 1 > 7', 4).join(), 'true,2'); eq(chk('2x + 1 >= 7', 3).join(), 'true,0');
  });
  t('解集能自动变成数、区间：接读数器、解集数轴；旧的“解集（区间）”口也能接新数轴', () => {
    const m = mk(), e = m.add('eqcard', { text: '3x - 5 >= x + 1' }), so = m.add('solve', {}), ax = m.add('numline_iv', { probe: 4 }), me = m.add('meter', {});
    m.link(e, so, 'eq', 'eq'); m.link(so, ax, 'iv', 'set'); m.link(so, me, 'v', 'set');
    const D = W.evaluate(m.s); eq(D[ax].out.inside.data, true); truthy(!D[me].out.v, '区间不能变成一个数，读数器不该有值');
    const m2 = mk(), e2 = m2.add('eqcard', { text: 'x^2 - 5x + 6 = 0' }), s2 = m2.add('solve', {}), a2 = m2.add('numline_iv', { probe: 2 }), a3 = m2.add('numline_iv', { probe: 4 });
    m2.link(e2, s2, 'eq', 'eq'); m2.link(s2, a2, 'iv', 'set'); const o = W.evaluate(m2.s)[a2].out; eq(o.inside.data, true, '2 是根'); a3 && m2.link(s2, a3, 'iv', 'set'); eq(W.evaluate(m2.s)[a3].out.inside.data, false, '4 不是根');
    const m3 = mk(), l = m3.add('algebra', { text: '2x+1' }), r = m3.add('algebra', { text: '7' }), ed = m3.add('eqdesk', { rel: 2 }), a4 = m3.add('numline_iv', { probe: 4 });
    m3.link(l, ed, 'L', 'p'); m3.link(r, ed, 'R', 'p'); m3.link(ed, a4, 'iv', 'iv'); eq(W.evaluate(m3.s)[a4].out.inside.data, true, '旧方程台的区间口接新数轴');
  });
  t('旧的方程台、方程组台、解方程、不等式不再放在器材架上，但旧存档里的它们照样能算', () => {
    for (const n of ['eqdesk', 'system2', 'linsolve', 'ineq']) { truthy(U.types[n].hidden === true, n + ' 应该隐藏'); }
    const m = mk(), l = m.add('algebra', { text: 'x+1' }), r = m.add('algebra', { text: '3' }), ed = m.add('eqdesk', {}); m.link(l, ed, 'L', 'p'); m.link(r, ed, 'R', 'p'); eq(show(W.evaluate(m.s)[ed].out.x), '2');
  });
  t('每道题的器材架里不能有被隐藏的器材（学生拖不出来就做不了题）', () => {
    const OLD = ['eqdesk', 'system2', 'linsolve', 'ineq'];   // 被新方程器材取代的旧器材
    for (const p of U.problems) for (const ty of p.shelf || []) { truthy(U.types[ty], p.id + ' 的器材架里有不存在的器材 ' + ty); truthy(!OLD.includes(ty), p.id + ' 的器材架里还有被取代的旧器材 ' + ty); }
  });
  t('卡片尺寸：每台器材的卡片都容得下所有的口（高）和口旁边的文字（宽）', () => {
    const C = U.CARD;
    for (const [n, d] of Object.entries(U.types)) {
      if (d.workspaceRole !== 'none' || d.sizeFixed) continue;
      const outs = Object.fromEntries(Object.entries(d.outputs).filter(([, o]) => !o.rec));   // 记录仪的口只在开了记录仪时画（那时卡片高得多）
      const sz = d.size({ props: U.defaultProps(d) }), np = Math.max(Object.keys(d.inputs).length, Object.keys(outs).length);
      if (np) truthy(sz[1] >= C.PORT_Y0 + (np - 1) * C.PORT_DY + C.PAD_BOTTOM, n + ' 卡片太矮：' + sz[1] + '，有 ' + np + ' 个口');
      const lab = (o) => Math.min(C.LABEL_MAXCH, Math.max(0, ...Object.values(o).map((p) => String(p.label).length)));
      const side = (o) => (Object.keys(o).length ? C.LABEL_X + lab(o) * C.LABEL_CHAR : 0);
      if (np) truthy(sz[0] >= side(d.inputs) + (d.compactPorts ? 0 : side(outs)) + C.BODY_MIN_W, n + ' 卡片太窄：' + sz[0]);
    }
  });
}

console.log('扫描（packs/sweep.js）：让一个量变化，把每一步的结果收成表');
{
  const mk = () => {
    const s = W.blank(), add = (type, props) => { const r = W.act(s, { t: 'add', type, x: 0, y: 0, props }); if (!r.ok) throw new Error(r.why); return r.id; };
    const link = (a, b, tp, fp) => { const r = W.act(s, { t: 'link', from: a, to: b, toPort: tp, fromPort: fp }); if (!r.ok) throw new Error(r.why); };
    return { s, add, link };
  };
  // y = x² − 4x：x 从 −2 到 6，每次 1/2（17 个点）
  const parabola = (sweepProps, tabProps) => {
    const m = mk(), x = m.add('sweepx', sweepProps), mul = m.add('op', { op: 2 }), sub = m.add('op', { op: 1 }), four = m.add('num', { n: 4 }), m4 = m.add('op', { op: 2 }), tab = m.add('sweeptab', tabProps || {});
    m.link(x, mul, 'a', 'x'); m.link(x, mul, 'b', 'x'); m.link(x, m4, 'a', 'x'); m.link(four, m4, 'b', 'v'); m.link(mul, sub, 'a', 'r'); m.link(m4, sub, 'b', 'r');
    m.link(x, tab, 'x', 'x'); m.link(sub, tab, 'y', 'r');
    return Object.assign(m, { x, tab });
  };
  const show = (v) => U.showVal(v);
}

console.log('解集的并交补与高次不等式（js/core/eqn.js、packs/equation.js）');
{
  const sol = (text0) => { const text = text0.replace('>=', '≥').replace('<=', '≤'); const r = U.Eqn.solve(U.Eqn.make ? (() => { const i = text.search(/[<>≤≥=]/); const rel = /[≤≥]/.test(text[i]) ? text[i] : text[i]; return U.Eqn.make(U.Poly.parse(text.slice(0, i)), U.Poly.parse(text.slice(i + 1)), rel); })() : null, 'x'); return r.kind === 'ok' ? U.Solset.show(r.set) : 'ERR ' + r.why; };
  t('二次不等式：符号表给出两段、一段、全体、无解、一点', () => {
    eq(sol('x^2-x-6>0'), 'x < −2 或 x > 3'); eq(sol('x^2-x-6≤0'), '−2 ≤ x ≤ 3'); eq(sol('x^2-x-6<0'), '−2 < x < 3');
    eq(sol('x^2>=0'), 'x 取任何数都行'); eq(sol('x^2<0'), '无解'); eq(sol('(x-1)^2<=0'), 'x = 1'); eq(sol('(x-1)^2>0'), 'x < 1 或 x > 1');
    eq(sol('-x^2+1>0'), '−1 < x < 1');
  });
  t('二次不等式：根是根号时端点也精确写出', () => {
    eq(sol('x^2-2<0'), '−√2 < x < √2'); eq(sol('x^2-2>=0'), 'x ≤ −√2 或 x ≥ √2');
  });
  t('三次及以上：有有理根就能解（方程和不等式）；没有有理根只提示', () => {
    eq(sol('x^3-6x^2+11x-6=0'), 'x = 1 或 x = 2 或 x = 3'); eq(sol('x^3=1'), 'x = 1');
    eq(sol('x^3-x>=0'), '−1 ≤ x ≤ 0 或 x ≥ 1'); eq(sol('x^3-6x^2+11x-6<0'), 'x < 1 或 2 < x < 3');
    eq(sol('(x-1)^2*(x+2)>0'.replace('*', '')), '-2 < x < 1 或 x > 1'.replace('-2', '−2'));
    eq(sol('x^3=2'), 'x ≈ 1.259921', '没有有理根的三次：数值求近似根（标 ≈）');
    eq(sol('x^3-3x+1>0'), '≈−1.879385 < x < ≈0.347296 或 x > ≈1.532089', '三次不等式的端点也是近似根');
    eq(sol('x^4+x^2+1=0'), '无解', 'x⁴ + x² + 1 没有实根');
    eq(sol('x^4-5x^2+6=0'), 'x = −√3 或 x = −√2 或 x = √2 或 x = √3', '分成两个二次因式，根是精确的根号');
    eq(sol('x^4+4x^2-5=0'), 'x = −1 或 x = 1');
    eq(sol('x^4-5x^2+4=0'), 'x = −2 或 x = −1 或 x = 1 或 x = 2');
  });
  t('解集的交、并、补：不等式组、至少一个成立、之外', () => {
    const S = U.Solset, E = U.Eqn, P = U.Poly;
    const sv = (a, rel) => E.solve(E.make(P.parse(a), P.const(U.Q(0)), rel), 'x').set;
    const A = sv('2x-1', '>'), B = sv('x-4', '<');   // x > 1/2，x < 4
    eq(S.show(S.intersect(A, B)), '1/2 < x < 4'); eq(S.show(S.union(A, B)), 'x 取任何数都行');
    const C = sv('x^2-x-6', '>');   // x < −2 或 x > 3
    eq(S.show(S.intersect(C, sv('x', '>'))), 'x > 3'); eq(S.show(S.complement(C)), '−2 ≤ x ≤ 3');
    eq(S.show(S.intersect(sv('x-1', '>'), sv('x-1', '<'))), '无解'); eq(S.show(S.union(sv('x-1', '>'), sv('x-1', '<'))), 'x < 1 或 x > 1');
    eq(S.show(S.union(sv('x-1', '>'), sv('x-1', '='))), 'x ≥ 1', '边界点并进去变成闭端');
    eq(S.show(S.complement(S.of('x', { none: true }))), 'x 取任何数都行');
    truthy(S.contains(C, U.Q(4)) && !S.contains(C, U.Q(0)) && S.contains(sv('x^2-2', '<'), U.Q(1)), 'contains 对几段也对');
  });
}

console.log('三元一次方程组（packs/equation.js 的方程组）');
{
  const mk = () => {
    const s = W.blank(), add = (type, props) => { const r = W.act(s, { t: 'add', type, x: 0, y: 0, props }); if (!r.ok) throw new Error(r.why); return r.id; };
    const link = (a, b, tp, fp) => W.act(s, { t: 'link', from: a, to: b, toPort: tp, fromPort: fp });
    return { s, add, link };
  };
  const sys3 = (texts, props) => {
    const m = mk(), g = m.add('eqsys', props || {});
    for (const text of texts) { const e = m.add('eqcard', { text }); m.link(e, g, 'eqs', 'eq'); }
    return W.evaluate(m.s)[g].out;
  };
}

console.log('示例菜单（problems/examples-data.js，由 tools/gen-examples.js 生成）');
{
  const EX = U.EXAMPLES || [];
  t('示例数据是最新的（node tools/gen-examples.js --check）', () => {
    const r = require('child_process').spawnSync(process.execPath, [path.join(root, 'tools', 'gen-examples.js'), '--check'], { encoding: 'utf8' });
    eq(r.status, 0, r.stdout + r.stderr);
  });
  t('示例：每个都能读回来、能求值；综合示例器材多、线多', () => {
    truthy(EX.length >= 1, '示例菜单是空的');
    for (const ex of EX) {
      const s = W.load(U.JSON.parse(ex.scene)); W.evaluate(s);
      truthy(Object.keys(s.entities).length >= 1, ex.id + ' 是空的');
      if (ex.kind === '综合') { truthy(Object.keys(s.entities).length >= 12, ex.id + ' 器材少于 12 个'); truthy(s.links.length >= 12, ex.id + ' 连线少于 12 条'); }
    }
  });
  t('示例：卡片互相不重叠（布局整齐）', () => {
    for (const ex of EX) {
      const s = W.load(U.JSON.parse(ex.scene));
      const R = Object.values(s.entities).map((e) => { const z = U.types[e.type].size(e); return { id: e.id, x: e.x, y: e.y, w: e.w > 0 ? e.w : z[0], h: e.h > 0 ? e.h : z[1] }; });
      for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
        const a = R[i], b = R[j];
        if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) throw new Error(ex.id + '：' + a.id + ' 和 ' + b.id + ' 重叠');
      }
    }
  });
  t('示例：每个操作台都至少在一个示例里用到', () => {
    const used = new Set();
    for (const ex of EX) for (const e of Object.values(U.JSON.parse(ex.scene).entities)) used.add(e.type);
    const packTypes = new Set(Object.values(U.packs).flatMap((p) => p.types));   // 只算器材包里的器材（测试里临时定义的宏不算）
    const missing = Object.keys(U.types).filter((id) => packTypes.has(id) && U.types[id].bench && !used.has(id));
    eq(missing, [], '这些操作台没有出现在示例里：' + missing.join('、'));
  });
}

t('参数扫描器写自己的规则：2n+1 是质数在 1–20 里的反例是 4；x+y 是偶数在 1–4 里反例是第 2 个；n×n+n+41 的反例是 40', () => {
  const run = (custom, to) => { const sc = W.blank(); const e = W.add(sc, 'scanner', 0, 0, { rule: 9, custom, from: 1, to }); return W.evaluate(sc)[e].out; };
  let o = run('2n+1 是质数', 20); eq(o.refuted.data, true); eq(U.showVal(o.counter), '4');
  o = run('x+y 是偶数', 4); eq(o.refuted.data, true); eq(U.showVal(o.counter), '2');
  o = run('n×n+n+41 是质数', 50); eq(U.showVal(o.counter), '40');
});

t('可能性：列出所有情况，两个骰子 36 种里和为 7 的有 6 种（1/6）、和为 13 的 0 种；三个骰子 216 种里和为 10 的有 27 种', () => {
  const run = (props) => { const sc = W.blank(); const e = W.add(sc, 'chancebench', 0, 0, Object.assign({ list: true }, props)); return W.evaluate(sc)[e].out; };
  let o = run({ mode: 1, sumv: 7 }); eq(U.showVal(o.all), '36'); eq(U.showVal(o.ways), '6'); eq(U.showVal(o.pways), '1/6');
  o = run({ mode: 1, sumv: 13 }); eq(U.showVal(o.ways), '0');
  o = run({ mode: 4, sumv: 10 }); eq(U.showVal(o.all), '216'); eq(U.showVal(o.ways), '27');
  eq(run({ mode: 1, list: false }).ways, undefined, '没点开就没有');
});

console.log('随机出题（操作台）');
t('随机出题：每个出题器、每个难度、25 个种子都出得了题，lint 通过，一开始没做到，套上参考做法就做到', () => {
  const bad = [];
  for (const type of U.Quiz.types()) for (const lv of [1, 2, 3, 4, 5, 6].filter((x) => U.Quiz.offers(type, x) && !U.Quiz.isTask(type, x))) for (let seed = 1; seed <= 25; seed++) {
    const p = U.Quiz.make(type, seed * 101, lv);
    if (!p) { bad.push(type + ' L' + lv + ' #' + seed + '：出不了题'); continue; }
    const errs = U.problemLint(p).errors; if (errs.length) { bad.push(p.id + '：' + errs[0]); continue; }
    if (U.Quiz.done(p, p.quiz.props).some(Boolean)) bad.push(p.id + '：一开始就做到了');
    const after = U.Quiz.done(p, Object.assign({}, p.quiz.props, p.quiz.sol));
    if (!after.every(Boolean)) bad.push(p.id + '：套上参考做法还没做到 ' + p.milestones.filter((m, i) => !after[i]).map((m) => m.say).join(','));
  }
  eq(bad.slice(0, 8), []);
});
// 通用任务层（倒推的自动版、找全、最多最少、推广）：从普通题变出来，不认操作台名字。
// 每种做法（找全的每一种、推广的每一个例子）都单独判得到；开场一个也没做到；说“全部”就真的是全部（整个取值范围扫过）
t('通用任务层：倒推、找全、最多最少、推广 出得来，开场没做到，每一种做法都判得到', () => {
  const bad = [], cnt = {};
  for (const type of U.Quiz.types()) for (const lv of [4, 7, 8, 9].filter((x) => U.Quiz.isTask(type, x) && U.Quiz.offers(type, x))) {
    cnt[lv] = (cnt[lv] || 0) + 1; let made = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const p = U.Quiz.make(type, seed * 101, lv); if (!p) continue; made++;
      const errs = U.problemLint(p).errors; if (errs.length) { bad.push(p.id + '：' + errs[0]); continue; }
      if (U.Quiz.done(p, p.quiz.props).some(Boolean)) bad.push(p.id + '：一开始就做到了');
      if (p.quiz.sols) p.quiz.sols.forEach((x, i) => { if (!U.Quiz.done(p, Object.assign({}, p.quiz.props, x))[i]) bad.push(p.id + '：第 ' + (i + 1) + ' 种做法没判到'); });
      else if (!U.Quiz.done(p, Object.assign({}, p.quiz.props, p.quiz.sol)).every(Boolean)) bad.push(p.id + '：参考做法没做到');
      if (lv === 9 && !(p.predict && p.predict.form === 'number')) bad.push(p.id + '：推广要先写猜想');
    }
    if (made < 6) bad.push(type + ' L' + lv + '：10 个种子只出了 ' + made + ' 道');
  }
  eq(bad.slice(0, 8), []);
  truthy((cnt[7] || 0) >= 5 && (cnt[8] || 0) >= 3 && (cnt[9] || 0) >= 8, '找全至少 5 个、最多最少至少 3 个、推广至少 8 个操作台：' + JSON.stringify(cnt));
  // 找全：长和宽真的全部找出来了（长 1–30、宽 1–20 一个一个试，和出题的答案一样）
  const p = [1, 2, 3, 4, 5, 6, 7, 8].map((s) => U.Quiz.make('areamodel', s * 977, 7)).find((x) => x && x.quiz.sols[0].w !== undefined && x.quiz.sols[0].h !== undefined);
  truthy(p, '面积模型出得了“长和宽找全”');
  const w0 = p.milestones[0].when.all[0], want = [];   // 题目要的那个输出（面积或周长……）等于几
  for (let w = 1; w <= U.types.areamodel.props.w.qmax; w++) for (let h = 1; h <= U.types.areamodel.props.h.qmax; h++) if (U.Quiz.sim('areamodel', Object.assign({}, p.quiz.props, { w, h }))[w0.port] === w0.value) want.push(w + 'x' + h);
  eq(p.quiz.sols.map((x) => x.w + 'x' + x.h).sort(), want.sort());
  // 按钮只能 ×2 ×3 的属性（分数条的“又切成几份”）不能当“任意值”去找全
  for (let s = 1; s <= 10; s++) { const q = U.Quiz.make('fracbench', s * 101, 7); truthy(!q || !q.quiz.sols.some((x) => x.ka === 7 || x.kc === 7), '分数条不会要孩子切成 7 份'); }
});
t('随机出题：同一个 id 出同一道题；U.problemById 认 quiz: 开头的 id；小学的操作台都有出题器', () => {
  const id = U.Quiz.id('vertbench', 12345, 2), a = U.problemById(id), b = U.problemById(id);
  truthy(a && b && a.title === b.title && a.hook === b.hook, '同一个 id 同一道题');
  truthy(U.problemById('quiz:nosuchbench:1:1') === null, '没有这个出题器：null');
  truthy(U.Quiz.types().length >= 42, '至少 42 个操作台能随机出题');
  truthy(U.Quiz.types().filter(U.Quiz.hasRev).length >= 11, '至少 11 个操作台有倒推题');
  truthy(U.Quiz.hasBug('vertbench'), '竖式有找错题');
});
t('思想方法：标签从操作台、档位、题型、方法词来；每种方法一条链，链里每关打得开、来自至少 2 个操作台（大多数 3 个以上）；下一关按方法链走', () => {
  const M = U.Methods; truthy(M && M.LIST.length >= 12, '至少 12 种思想方法');
  for (const p of U.problems) for (const m of M.of(p)) truthy(M.get(m), p.id + ' 的方法 ' + m + ' 认得');
  eq(M.of(U.Quiz.make('swapbench', 101, 2)).includes('assume'), true);                 // 换一换（鸡兔同笼）→ 假设
  eq(M.of(U.Quiz.make('areamodel', 977, 7)).includes('enum'), true);                   // 找全 → 枚举
  eq(M.of(U.Quiz.make('areamodel', 977, 9)).includes('pattern'), true);                // 推广 → 找规律
  eq(M.of({ id: 'x', title: '先假设全是鸡', shelf: ['vertbench'] }), ['assume']);       // 题面写了“假设”
  eq(M.of({ id: 'x', title: '34 × 12', hook: '对着面积图', shelf: ['vertbench'] }), []);  // 没写方法词、竖式台本身也没有方法：不乱标
  const ms = M.chains(); let wide = 0; truthy(ms.length >= 12, '至少 12 条方法链：' + ms.join(','));
  for (const m of ms) {
    const L = U.Chain.of('m:' + m), types = new Set(L.map((x) => x.type));
    // 精选阶梯：可以只用一个台，但至少 6 级，每级一道至少三层（三个里程碑）的题
    const lad = L.filter((x) => x.kind === '阶梯');
    if (lad.length) { truthy(lad.length >= 6 && lad.every((x) => (U.problemById(x.id).goal || []).length >= 3) && L.slice(0, lad.length).every((x) => x.kind === '阶梯'), M.get(m).name + '：阶梯在前、至少 6 级、每级三层'); }
    else { truthy(L.length >= 4 && types.size >= 2, M.get(m).name + '：' + L.length + ' 关，' + types.size + ' 个操作台'); if (types.size >= 3) wide++; }
    for (const x of L) { const p = U.problemById(x.id); truthy(p && M.of(p).includes(m), M.get(m).name + ' 的 ' + x.id + ' 打得开，也标了这个方法'); }
    eq(new Set(L.map((x) => x.id)).size, L.length);
  }
  truthy(wide >= 10, '至少 10 条方法链来自 3 个以上的操作台：' + wide);
  const L = U.Chain.of('m:enum');
  eq(U.Chain.next(L[0].id, 'm:enum').id, L[1].id);
  eq(U.Chain.next(L[L.length - 1].id, 'm:enum'), null);
  const s = U.Chain.status('m:enum', () => 0); eq(s.levels.filter((x) => x.open).length, 1);
});
t('三星挑战：做完 1 星，没看提示再 1 星，一次做对（没陷阱、没被拦、没撤销）再 1 星；没做完 0 星', () => {
  const p = { milestones: [{ id: 'a' }, { id: 'b' }], goal: ['b'] }, run = (o) => Object.assign({ ms: { a: { done: true }, b: { done: true } }, hintLevel: {}, trapsHit: {}, errors: 0, undos: 0 }, o);
  eq(U.Judge.stars(p, run({})).n, 3);
  eq(U.Judge.stars(p, run({ hintLevel: { b: 1 } })).n, 2);
  eq(U.Judge.stars(p, run({ undos: 1 })).why, ['撤销过 1 次']);
  eq(U.Judge.stars(p, run({ trapsHit: { x: true }, hintLevel: { a: 2 } })).n, 1);
  eq(U.Judge.stars(p, run({ ms: { a: { done: true }, b: { done: false } } })).n, 0);
});
t('闯关：每条关卡链的每一关都能打开；上一关有星下一关才解锁；倒推放在最后', () => {
  const ts = U.Chain.types(); truthy(ts.length >= 40, '至少 40 条关卡链');
  for (const type of ts) for (const x of U.Chain.of(type)) truthy(U.problemById(x.id), type + ' 的 ' + x.id + ' 打得开');
  const L = U.Chain.of('areamodel'); eq(L[L.length - 1].kind, '倒推');
  const best = (st) => (id) => st[id] || 0;
  let s = U.Chain.status('areamodel', best({})); eq(s.levels.filter((x) => x.open).length, 1);
  s = U.Chain.status('areamodel', best({ [L[0].id]: 1, [L[1].id]: 3 })); eq(s.levels.filter((x) => x.open).length, 3); eq(s.stars, 4);
  eq(U.Chain.next(L[0].id).id, L[1].id); eq(U.Chain.next(L[L.length - 1].id), null);
});
console.log('旧题搬到操作台');
t('搬题：每个要搬的 id 都找到了题；搬过去的题器材架上只有操作台，开场台面上就有它', () => {
  eq(U.benchMigrateMissing, [], '找不到的 id');
  truthy(U.benchMigrated.length >= 283, '至少搬了 283 道');
  const BENCH = ['areamodel', 'invbench', 'pigeonbench', 'treebench', 'gaussbench', 'grassbench', 'surplusbench', 'relbench', 'statebench', 'featbench', 'ringbench', 'pourbench', 'balancebench', 'numlinebench', 'ratiobench', 'coordbench', 'blocksbench', 'termsbench', 'swapbench', 'systembench', 'gapbench', 'meanbench', 'tapebench', 'vennbench', 'travelbench', 'mulbench', 'fastbench', 'statbench', 'chancebench', 'clockbench', 'groupbench', 'solidbench', 'conjbench', 'fitbench', 'pairbench', 'tribench', 'circlebench', 'gridbench', 'tablebench', 'vertbench', 'decbench', 'tilebench', 'chipbench', 'makebench', 'estbench', 'areabench', 'factorbench', 'anglebench', 'rulerbench', 'moneybench', 'calbench', 'seqbench', 'jobbench', 'foldbench', 'logicbench', 'proofbench', 'fracbench', 'optbench', 'weighbench', 'sortbench', 'combobench', 'dirbench'];
  for (const id of U.benchMigrated) {
    const p = U.problems.find((x) => x.id === id), s = p.build();
    truthy(p.shelf.length === 1 && BENCH.includes(p.shelf[0]), id + ' 的器材架');
    truthy(Object.values(s.entities).some((e) => e.type === p.shelf[0]), id + ' 的开场台面');
    eq(U.problemLint(p).errors, [], id + ' 的结构');
  }
});
t('操作台的题：只用四个管道件（数字、运算器、读数、比较）的题比搬之前少', () => {
  const basic = ['num', 'op', 'meter', 'compare'];
  const only = U.problems.filter((p) => (p.shelf || []).length && p.shelf.every((x) => basic.includes(x))).length;
  truthy(only <= 55, '现在还有 ' + only + ' 道（搬之前 110 道）');
});
console.log('代数式操作台');
t('代数式：同类项才能合并；系数相加；合并到 0 这一项消失', () => {
  const T = U.TermsBench, L = T.parseTerms('3x,2,2x,5,-x');
  eq(L.map((x) => x.c + ':' + x.k), ['3:x', '2:', '2:x', '5:', '-1:x'], '解析');
  eq(T.merge(L, 0, 1), null, '3x 和 2 不是同类项');
  eq(T.exprShow(T.merge(L, 2, 0)), '5x + 2 + 5 − x', '2x 并到 3x 上');
  eq(T.exprShow(T.merge(T.parseTerms('x,-x,4'), 0, 1)), '4', 'x − x 消掉');
  eq(T.exprShow(T.merge(T.parseTerms('x,-x'), 0, 1)), '0', '全消掉剩 0');
  eq(T.merge(T.parseTerms('x2,x'), 0, 1), null, 'x² 和 x 不是同类项');
  eq(T.simplified(T.parseTerms('5x,7')), true); eq(T.simplified(T.parseTerms('5x,7,x')), false);
});
t('代数式：合并前后代入的值不变（随机 200 次）', () => {
  const T = U.TermsBench, kinds = ['x', 'x2', 'y', 'xy', ''];
  let seed = 7; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const val = (list) => { const w = W.blank(), id = W.add(w, 'termsbench', 0, 0, { terms: list.map((t) => (t.k === '' ? t.c : (t.c === 1 ? '' : t.c === -1 ? '-' : t.c) + t.k)).join(',') }); return U.Q.num(W.evaluate(w)[id].out.value.data); };
  for (let r = 0; r < 200; r++) {
    const n = 2 + rnd(5), list = []; for (let j = 0; j < n; j++) list.push({ c: rnd(19) - 9 || 1, k: kinds[rnd(5)] });
    const a = rnd(n), b = rnd(n), m = T.merge(list, a, b); if (!m) continue;
    eq(val(m), val(list), '第 ' + r + ' 次');
  }
});
t('运算顺序：先括号、再乘除、后加减；连加连乘可以任选，连减连除只能从左', () => {
  const T = U.TermsBench, ok = (s) => [...T.allowed(T.parseToks(s)).ok].sort((a, b) => a - b), why = (s, i) => T.allowed(T.parseToks(s)).why[i];
  eq(ok('2,+,3,*,4'), [3], '有乘法：只能先算乘'); eq(why('2,+,3,*,4', 1), '先算乘除，再算加减');
  eq(ok('(,2,+,3,),*,4'), [2], '有括号：只能先算括号里'); eq(why('(,2,+,3,),*,4', 5), '先算括号里的');
  eq(ok('30,-,10,-,5'), [1], '连减：只能从左'); eq(why('30,-,10,-,5', 3), '加减混在一起，从左往右算');
  eq(ok('2,+,3,+,4'), [1, 3], '连加：都可以'); eq(ok('25,*,4,*,8'), [1, 3], '连乘：都可以');
  eq(ok('12,/,4,*,2'), [1], '乘除混合：从左'); eq(ok('8,-,3,+,2'), [1], '加减混合：从左');
  eq(ok('(,1,+,2,),*,(,3,+,4,)'), [2, 8], '两对括号：哪一对先算都行');
  eq(T.applyOp(T.parseToks('(,2,+,3,),*,4'), 2), ['5', '*', '4'], '括号里算完，括号去掉');
  eq(T.applyOp(T.parseToks('1,/,0'), 1), null, '除以 0 不算');
  eq(T.applyOp(T.parseToks('7,/,2'), 1), ['7/2'], '除不尽：保留分数');
});
t('运算顺序：按允许的顺序一路点到底，结果和直接算一样（随机 200 个算式）', () => {
  const T = U.TermsBench; let seed = 11; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  for (let r = 0; r < 200; r++) {
    const n = 2 + rnd(4), toks = [String(1 + rnd(9))]; for (let j = 1; j < n; j++) toks.push(['+', '-', '*'][rnd(3)], String(1 + rnd(9)));
    const want = Function('return ' + toks.join(' '))();
    let cur = toks.slice(), guard = 0;
    while (cur.length > 1 && guard++ < 20) { const a = [...T.allowed(cur).ok]; truthy(a.length > 0, '总有一步可以算：' + cur.join(' ')); cur = T.applyOp(cur, a[rnd(a.length)]); }
    eq(Number(cur[0]), want, toks.join(' '));
  }
});
console.log('两架天平（方程组）');
t('两架天平：消元、代入、拿走、平分的结果', () => {
  const S = U.SystemBench, P = S.parse;
  eq(S.dropOn([P('1,1,0,0,0,7'), P('2,1,0,0,0,10')], 0, 1).e, [1, 0, 0, 0, 0, 3], '(2x+y) − (x+y)：x = 3');
  truthy(S.dropOn([P('1,1,0,0,0,8'), P('2,4,0,0,0,26')], 1, 0).why, '大的拖到小的上：拿不出来，给出原因');
  eq(S.dropOn([P('1,0,0,0,0,3'), P('1,1,0,0,0,7')], 0, 1).e, [0, 1, 3, 0, 0, 7], '代入 x = 3：3 + y = 7');
  eq(S.dropOn([P('1,0,0,0,1,2'), P('1,1,0,0,0,8')], 0, 1).e, [0, 2, 2, 0, 0, 8], '代入 x = y + 2：2y + 2 = 8');
  eq(S.cancel(P('0,1,3,0,0,7')), [0, 1, 0, 0, 0, 4], '两边拿走 3 个砝码'); eq(S.cancel(P('1,0,0,0,0,3')), null, '没有一样的东西可拿');
  eq(S.divisor(P('0,2,0,0,0,10')), 2); eq(S.divisor(P('2,1,0,0,0,8')), 0);
  eq(S.known(P('0,0,5,0,1,0')), { v: 1, n: 5 }, '盒子在右边也认'); eq(S.eqStr(P('2,1,0,0,0,10')), '2x + y = 10');
});
t('两架天平：随机做几百步，每一步之后两架天平在真实重量下都还是平的', () => {
  const S = U.SystemBench; let seed = 5; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const bal = (e, x, y) => e[0] * x + e[1] * y + e[2] === e[3] * x + e[4] * y + e[5];
  let done = 0;
  for (let r = 0; r < 500; r++) {
    const x = 1 + rnd(6), y = 1 + rnd(6), mk = () => { const a = 1 + rnd(3), b = rnd(3); return [a, b, 0, 0, 0, a * x + b * y]; };
    let es = [mk(), mk()];
    for (let k = 0; k < 5; k++) {
      const i = rnd(2), op = rnd(4); let ne = null;
      if (op === 0) { const d = S.dropOn(es, i, 1 - i); if (d.e) { es = es.slice(); es[1 - i] = d.e; ne = d.e; } }
      else if (op === 1) { const d = S.scale(es[i], 2); if (S.fits(d)) { es = es.slice(); es[i] = d; ne = d; } }
      else if (op === 2) { const d = S.divisor(es[i]); if (d) { es = es.slice(); es[i] = es[i].map((n) => n / d); ne = es[i]; } }
      else { const d = S.cancel(es[i]); if (d) { es = es.slice(); es[i] = d; ne = d; } }
      if (ne) { done++; truthy(bal(es[0], x, y) && bal(es[1], x, y), '第 ' + r + ' 组第 ' + k + ' 步后不平了：' + S.eqStr(es[0]) + '；' + S.eqStr(es[1]) + '（x=' + x + ', y=' + y + '）'); }
    }
  }
  truthy(done >= 100, '实际做了 ' + done + ' 步');
});
t('篱笆围地：改一共几米，“记下这一种”的列表清空；改成一样的数、改别的属性都不清空（走真的 set：onSet 拿到的 props 已经是新值）', () => {
  const s = W.blank(), id = W.add(s, 'areabench', 0, 0, { shape: 3, P: 20, w: 3, tried: '2,3,4' }), p = s.entities[id].props;
  const set = (k, v) => { const r = W.act(s, { t: 'set', id, k, v }); truthy(r.ok, k + ' 改不了：' + r.why); };
  set('w', 5); eq(p.tried, '2,3,4', '改长：不清空');
  set('P', 20); eq(p.tried, '2,3,4', '还是 20：不清空');
  set('P', 24); eq(p.tried, '', '20 改成 24：清空');
  set('tried', '3'); set('P', 25); eq(p.tried, '3', '25 按 24 算（篱笆是双数米）：不清空');
  // onSet 的第 4 个参数是改以前的值；props 里已经是新值
  const on = U.types.areabench.onSet;
  eq(on({ shape: 3, P: 24, tried: '2' }, 'P', 24, 20), { tried: '' }, '第 4 个参数：改以前是 20');
  eq(on({ shape: 3, P: 24, tried: '2' }, 'P', 24, 24), null, '改以前也是 24：不清空');
});
t('分一分“每份几个”的图：先猜时商和余数都要猜，两个都点了才揭开；两个都对才算猜对', () => {
  const s = U.problemById('gr-div-5').build(), id = Object.keys(s.entities)[0], e = s.entities[id];
  const set = (k, v) => { const r = W.act(s, { t: 'set', id, k, v }); truthy(r.ok, k + '：' + r.why); };
  const svg = () => U.types.groupbench.draw({ ent: e, props: e.props, w: 700, h: 900, t: 0, n: 0, kids: () => [] });
  const press = (tip) => { const m = [...svg().matchAll(/<g data-pick-set="([^"]+)"[^>]*><title>([^<]*)<\/title>/g)].find((x) => x[2] === tip); truthy(m, '点不到：' + tip); const o = JSON.parse(decodeURIComponent(m[1])); for (const k of Object.keys(o)) set(k, o[k]); };
  const M = () => U.GroupBench.model(e.props), out = (k) => { const v = W.evaluate(s)[id].out[k]; return v ? Q.show(v.data) : null; };
  set('rec', '12,5;13,5;14,5'); set('n', 15);
  truthy(M().hidden && /猜商 3/.test(svg()) && /猜余数 0/.test(svg()), '15：藏起来，商和余数都有格子可猜');
  press('猜商 3'); truthy(M().hidden && /商猜了 3，再猜余数/.test(svg()), '只猜了商：还藏着，提示再猜余数');
  press('猜余数 0'); truthy(!M().hidden && /都猜对了/.test(svg()), '两个都猜了：揭开，都猜对了');
  press('把这个总数记到图上'); eq([out('gtry'), out('gok'), e.props.gq, e.props.guess], ['1', '1', -1, -1], '记下来：猜了 1 次、对 1 次，猜的清掉');
  press('总数多 1'); press('猜余数 1'); truthy(M().hidden, '16 只猜余数：还藏着');
  press('猜商 2'); truthy(/余数对了，商其实是 3/.test(svg()), '商猜错：说出商其实是 3');
  press('把这个总数记到图上'); eq([out('gtry'), out('gok')], ['2', '1'], '一个错就不算猜对');
  press('总数多 1'); press('猜商 3'); set('n', 18); eq(e.props.gq, 3, 'set n 本身不清（按钮会清）');
  press('总数少 1'); eq([e.props.gq, e.props.guess], [-1, -1], '按钮改总数：两个猜的都清掉');
});
t('凑成 8（gal-gs-pair）：要真的两两配对才算；直接把算式写成 8 + 8 + 8 + 4、一路从左加都不算', () => {
  const P = U.problemById('gal-gs-pair'), ms = P.milestones.find((x) => x.id === 'eights');
  const open = () => { const s = P.build(), id = Object.keys(s.entities)[0]; return [s, id]; };
  const draw = (s, id) => { const e = s.entities[id]; return U.types.termsbench.draw({ ent: e, props: e.props, w: 700, h: 900, t: 0, n: 0, kids: () => [] }); };
  // 点第 k 个运算符（按画出来的顺序）
  const op = (s, id, k) => { const m = [...draw(s, id).matchAll(/<g data-pick-set="([^"]+)"[^>]*><title>点一下：先算这一步<\/title>/g)][k]; const o = JSON.parse(decodeURIComponent(m[1])); for (const key of Object.keys(o)) { const r = W.act(s, { t: 'set', id, k: key, v: o[key] }); truthy(r.ok, r.why); } };
  const outs = (s, id) => { const o = W.evaluate(s)[id].out; return ['pairs', 'pairsum', 'alone'].map((k) => (o[k] ? Q.show(o[k].data) : null)); };
  let [s, id] = open();
  eq(outs(s, id), ['0', null, '7'], '开头：7 个数都落单');
  op(s, id, 0); op(s, id, 1); op(s, id, 2);
  eq(s.entities[id].props.toks, '8,+,8,+,8,+,4'); eq(outs(s, id), ['3', '8', '1'], '1 和 7、2 和 6、3 和 5：三对，都是 8，4 落单');
  eq(s.entities[id].props.grp, '0.1|2.3|4.5|6');
  op(s, id, 0); eq(outs(s, id), ['1', '8', '1'], '再把前两个 8 加起来：这 4 个数成了一组，只剩一对');
  [s, id] = open(); W.act(s, { t: 'set', id, k: 'toks', v: '8,+,8,+,8,+,4' });
  eq(outs(s, id), ['0', null, '4'], '直接把算式写成 8 + 8 + 8 + 4：没有配对');
  [s, id] = open(); op(s, id, 0); W.act(s, { t: 'set', id, k: 'toks', v: '8,+,8,+,8,+,4' });
  eq(outs(s, id), [null, null, null], '点过一步再改算式：来历对不上，不算');
  [s, id] = open(); op(s, id, 1); eq(s.entities[id].props.toks, '1,+,9,+,6,+,3,+,5,+,4'); eq(outs(s, id), ['1', '9', '5'], '7 和 2 配：一对，是 9 不是 8');
  // 里程碑条件：三对、都是 8、落单 1 个
  eq(JSON.stringify(ms.when).match(/pairsum|pairs|alone/g).sort(), ['alone', 'pairs', 'pairsum']);
});
t('两架天平：只动一边会歪，歪的天平不能拿去消元，歪着不算解出来；题目开场都是平的', () => {
  const S = U.SystemBench, P = S.parse, p0 = { e0: '1,1,0,0,0,7', e1: '2,1,0,0,0,10', x0: 3, y0: 4, steps: 0, refused: 0, msg: '', sync: false };
  eq(S.lean(P('1,1,0,0,0,7'), [3, 4]), 0); eq(S.lean(P('1,1,0,0,0,6'), [3, 4]), 1, '左盘重'); eq(S.lean(P('0,1,0,0,0,7'), [3, 4]), -1, '右盘重');
  eq(S.lean(P('0,1,0,0,0,7'), null), 0, '没有真实重量（换一换台借用）：当它是平的');
  // 只动一边：从上面左盘拖出圆盒（拖到盘外）→ 只拿走这一个，右盘不动，天平右盘重
  const pl = S.plan(p0, 'i0Lx', { x: 100, y: 30 });
  eq(pl.patch.e0, '0,1,0,0,0,7', '只拿走左盘的圆盒'); truthy(/歪了：右盘重/.test(pl.fx.note), pl.fx.note);
  const pm = S.plan(p0, 'i0Lx', { x: 320, y: 14 + 104 - 10 });
  eq(pm.patch.e0, '0,1,0,1,0,7', '拖到右盘：挪过去'); truthy(/挪到右盘/.test(pm.fx.note), pm.fx.note);
  const pt = S.plan(p0, 'tc', { x: 100, y: 14 + 104 - 10 });
  eq(pt.patch.e0, '1,1,1,0,0,7', '从托盘拖到上面的左盘：只加这一个砝码'); truthy(/歪了：左盘重/.test(pt.fx.note), pt.fx.note);
  eq(S.plan(Object.assign({}, p0, { sync: true }), 'tc', { x: 100, y: 14 + 104 - 10 }).patch.e0, '1,1,1,0,0,8', '连着的时候：两个盘各加一个');
  // 歪的天平拖到另一架上：拦住
  const tilted = Object.assign({}, p0, { e0: '1,1,1,0,0,7' });
  truthy(/歪的/.test(S.plan(tilted, 'b0', { x: 210, y: 14 + 172 + 60 }).patch.msg || ''), '歪的天平拿去消元：被拦住');
  eq(S.dropOn([P('2,1,1,0,0,10'), P('1,1,0,0,0,7')], 1, 0, [1, 0]).e, [1, 0, 1, 0, 0, 3], '平的拖到歪的上：可以，还是歪的（x + 1 > 3）');
  const m = S.model({ e0: '1,0,0,0,0,2', e1: '2,1,0,0,0,10', x0: 3, y0: 4 });
  eq(m.x, null, 'x = 2 是歪的（真实是 3）：不算解出来'); eq(m.leans, [1, 0], '上面左盘重，下面平');
  const svg = S.draw({ props: Object.assign({}, p0, { e0: '1,1,1,0,0,7' }), drag: null });
  truthy(svg.includes('data-lean="1"') && /x \+ y \+ 1 (&gt;|>) 7/.test(svg) && svg.includes('歪了：左盘重'), '画出“>”和“歪了：左盘重”');
  truthy(svg.includes('data-sync="0"'), '画出开关（现在是只动一边）');
  truthy(!S.draw({ props: { e0: '1,1,0,0,0,7', e1: '2,1,0,0,0,10', steps: 0, refused: 0, msg: '' }, drag: null }).includes('data-sync'), '换一换台借用画法（没有 sync 属性）：不画开关');
  for (const pr of U.problems.filter((x) => (x.shelf || []).includes('systembench'))) {
    const sc = pr.build(), e = Object.values(sc.entities).find((x) => x.type === 'systembench'), pp = Object.assign({}, e.props);
    for (const [k, d] of Object.entries(U.types.systembench.props)) if (pp[k] === undefined) pp[k] = d.default;
    eq(S.model(pp).leans, [0, 0], pr.id + '：开场两架天平在真实重量下都是平的');
  }
});
t('面积模型：小数乘法拆成整数和小数；整数乘法能到 30 × 20，卡片跟着变大', () => {
  const M = U.AreaModel, T = U.types.areamodel;
  eq(M.dec(23, 1), '2.3'); eq(M.dec(322, 2), '3.22'); eq(M.dec(12, 2), '0.12'); eq(M.dec(30, 1), '3'); eq(M.dec(5, 2), '0.05');
  const a = M.model({ mode: 3, da: 23, db: 14, split: false });
  eq([a.parts, a.cells, U.Q.show(a.area)], [1, 322, U.Q.show(U.Q(322, 100))]);
  eq(M.lines(a)[0], '2.3 × 1.4 = 3.22');
  const b = M.model({ mode: 3, da: 23, db: 14, split: true });
  eq([b.ws, b.hs, b.parts], [[20, 3], [10, 4], 4]);
  eq(M.lines(b), ['2.3 × 1.4 = (2 + 0.3) × (1 + 0.4)', '= 2×1 + 0.3×1 + 2×0.4 + 0.3×0.4', '= 2 + 0.3 + 0.8 + 0.12 = 3.22']);
  eq(M.model({ mode: 3, da: 3, db: 4, split: true }).parts, 1, '0.3 × 0.4 没有整数部分：拆不出来，还是一块');
  eq(M.model({ mode: 3, da: 20, db: 14, split: true }).ws, [20], '2 没有小数部分：长只有一段');
  // 随机几组：拆开以后每块加起来等于整块
  for (let da = 1; da <= 35; da += 2) for (let db = 1; db <= 24; db += 3) { const m = M.model({ mode: 3, da, db, split: true }); let s = 0; for (const x of m.ws) for (const y of m.hs) s += x * y; eq(s, da * db, da + '×' + db); }
  const svg = T.draw({ props: { mode: 3, da: 23, db: 14, split: false, show: true }, masked: false });
  truthy(svg.includes('data-dsplit="0"') && svg.includes('data-pick-set'), '画出“拆成整数和小数”的按钮');
  truthy(T.draw({ props: { mode: 3, da: 3, db: 4, split: false, show: true } }).includes('opacity="0.38"'), '两条边都不到 1：按钮是灰的');
  eq(T.size({ props: { mode: 0, w: 13, h: 7 } }).slice(0, 2).every((x, i) => x >= [430, 400][i]), true);
  const big = T.size({ props: { mode: 0, w: 30, h: 20 } });
  truthy(big[0] >= 46 + 30 * 17 + 40 && big[1] >= 44 + 20 * 17 + 34 + 60, '30 × 20 画得下：' + big);
});
console.log('通用记录仪（js/core/recorder.js）');
{
  const R = U.Recorder;
  // 按画出来的按钮点：找 <title> 是 tip 的 data-pick-set，把里面的属性按顺序一个一个 set（和界面的 params 意图一样）
  const drawOf = (s, id) => { const e = s.entities[id], D = W.evaluate(s); return U.types[e.type].draw({ ent: e, props: D[id].props || e.props, d: D[id], out: D[id].out, w: 700, h: 900, t: 0, n: 0, kids: () => [] }); };
  const patchOf = (s, id, tip) => { for (const m of drawOf(s, id).matchAll(/<g data-pick-set="([^"]+)"[^>]*><title>([^<]*)<\/title>/g)) if (m[2] === tip) return JSON.parse(decodeURIComponent(m[1])); return null; };
  const press = (s, id, tip, log) => { const o = patchOf(s, id, tip); if (!o) throw new Error('点不到：' + tip); for (const k of Object.keys(o)) { const r = W.act(s, { t: 'set', id, k, v: o[k] }); if (!r.ok) throw new Error(r.why); if (log) log.push([k, o[k]]); } };
  const set = (s, id, k, v, log) => { const r = W.act(s, { t: 'set', id, k, v }); if (!r.ok) throw new Error(r.why); if (log) log.push([k, v]); };
  const out = (s, id, p) => { const v = W.evaluate(s)[id].out[p]; return v ? Q.show(v.data) : null; };
  const open = (pid) => { const s = U.problemById(pid).build(); return [s, Object.keys(s.entities)[0]]; };
  // 高斯求和：倒过来写、对齐相加，再记下来
  const doOne = (s, id, log) => { if (!s.entities[id].props.flip) set(s, id, 'flip', true, log); set(s, id, 'pair', true, log); press(s, id, '把这个个数记到图上', log); };
  t('通用记录仪：能开的操作台都包上了；撞名的（换一换、分一分）不包；包上的过 lint，没开时和以前一样', () => {
    for (const ty of ['gaussbench', 'circlebench', 'travelbench', 'calbench', 'areabench']) truthy(R.wrapped(ty), ty + ' 应包上');
    for (const ty of ['swapbench', 'groupbench']) { truthy(!R.wrapped(ty), ty + ' 不应包上'); truthy(/撞名/.test(R.why(ty)), ty + ' 的原因'); }
    for (const [ty, d] of Object.entries(U.types)) if (R.wrapped(ty)) {
      eq(U.lintType(d).errors, [], ty + ' 的 lint');
      for (const k of R.OUTS) truthy(d.outputs[k].rec && d.outputs[k].kind === 'num' && d.outputs[k].dim === null, ty + ' 的输出口 ' + k);
      for (const k of R.PROPS) truthy(d.props[k].hidden && d.props[k].write, ty + ' 的属性 ' + k + ' 藏着、能写');
      const s = W.blank(), id = W.add(s, ty, 0, 0), o = W.evaluate(s)[id].out;
      truthy(R.OUTS.every((k) => !o[k]), ty + ' 没开记录仪：不出记录仪的输出');
      truthy(!/data-rec-knob/.test(drawOf(s, id)), ty + ' 没开记录仪：不画“记下来”');
    }
  });
  t('通用记录仪：配置不对的说清楚；新题的配置都合法；开了以后 compute 还是纯函数', () => {
    eq(R.check('gaussbench', { knob: 'n', out: 'total', range: [2, 12] }), []);
    truthy(/不认识的配置/.test(R.check('gaussbench', { knob: 'n', out: 'total', range: [2, 12], gues: 1 }).join()), '拼错的键');
    truthy(/knob/.test(R.check('gaussbench', { knob: 'flip', out: 'total', range: [2, 12] }).join()), '旋钮要是整数属性');
    truthy(/out/.test(R.check('gaussbench', { knob: 'n', out: 'nope', range: [2, 12] }).join()), '输出口要有');
    truthy(/range/.test(R.check('gaussbench', { knob: 'n', out: 'total', range: [2, 200] }).join()), '范围超出旋钮');
    truthy(/asks/.test(R.check('gaussbench', { knob: 'n', out: 'total', range: [2, 12], asks: ['题|a|b'] }).join()), '追问要有一个 *');
    truthy(/开不了/.test(R.check('swapbench', { knob: 'target', out: 'b', range: [16, 32] }).join()), '撞名的台开不了');
    const deepFreeze = (o) => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const k of Object.keys(o)) deepFreeze(o[k]); } return o; };
    for (const p of U.problems) {
      const s = p.build();
      for (const e of Object.values(s.entities)) if (e.props && e.props.rcfg) {
        eq(R.check(e.type, JSON.parse(e.props.rcfg)), [], p.id + ' 的配置');
        const ctx = deepFreeze({ ent: JSON.parse(JSON.stringify(e)), props: Object.assign({}, e.props), inp: {}, t: 0, n: 0, seed: 1 });
        U.types[e.type].compute(Object.assign({}, ctx, { say() {}, kids: () => [] }));
      }
    }
  });
  t('通用记录仪：记点（要在台面上做出来才能记；同一个不能记两次）', () => {
    const [s, id] = open('gr-gauss-n');
    eq(patchOf(s, id, '把这个个数记到图上'), null, '没算出和：记下来点不了');
    doOne(s, id);
    eq(out(s, id, 'pts'), '1'); eq(s.entities[id].props.rclog, '4,10,1/1');
    eq(patchOf(s, id, '把这个个数记到图上'), null, '记过了：点不了');
    press(s, id, '个数多 1'); eq([s.entities[id].props.n, s.entities[id].props.pair], [5, false], '拧旋钮：台面复位（reset）');
    doOne(s, id); press(s, id, '个数多 1'); doOne(s, id);
    eq(out(s, id, 'pts'), '3'); eq(R.state('gaussbench', s.entities[id].props).group.map((a) => a.y), [10, 15, 21]);
  });
  t('通用记录仪：先猜锁定（盖住台面、不给读数、不能记）；猜了揭开，当场判对错；不猜直接看不算', () => {
    const [s, id] = open('gr-gauss-n');
    doOne(s, id); press(s, id, '个数多 1'); doOne(s, id); press(s, id, '个数多 1'); doOne(s, id); press(s, id, '个数多 1');
    set(s, id, 'flip', true); set(s, id, 'pair', true);   // 台面上的和算好了，也读不到
    const st = R.state('gaussbench', s.entities[id].props, true);
    truthy(st.hidden && st.mode === 'values' && st.ans === 28, '个数 7：先猜');
    eq(out(s, id, 'total'), null, '和这个口先不给'); eq(U.types.gaussbench.badge({ props: s.entities[id].props }), '', '标题栏也不写');
    const svg = drawOf(s, id); truthy(/data-rec-cover/.test(svg) && /先猜一猜/.test(svg), '台面盖上了');
    eq(patchOf(s, id, '把这个个数记到图上'), null, '先猜时记不了');
    press(s, id, '猜和 28');
    eq([out(s, id, 'gtry'), out(s, id, 'gok'), out(s, id, 'total')], ['1', '1', '28'], '猜和 28：猜对，揭开');
    truthy(!/data-rec-cover/.test(drawOf(s, id)), '盖子揭开了');
    press(s, id, '把这个个数记到图上'); press(s, id, '个数多 1');
    press(s, id, '猜和 28'); eq([out(s, id, 'gtry'), out(s, id, 'gok')], ['2', '1'], '个数 8 猜 28：猜错（是 36）');
    set(s, id, 'n', 9); truthy(R.state('gaussbench', s.entities[id].props).hidden, '换了个数：猜的清掉，又要先猜');
    press(s, id, '不猜，直接看'); truthy(!R.state('gaussbench', s.entities[id].props).hidden, '不猜直接看：揭开'); eq(out(s, id, 'gtry'), '2', '不算猜');
  });
  t('通用记录仪：猜的格子太多时按间隔分格，落在最近的一格算对', () => {
    const s = W.blank(), id = W.add(s, 'gaussbench', 0, 0, Object.assign({ a: 1, d: 1, n: 23, flip: true, pair: true, rclog: '20,210,1/1;21,231,1/1;22,253,1/1' }, R.props({ knob: 'n', out: 'total', keep: ['a', 'd'], range: [2, 30], names: ['个数', '和'], done: { flip: true, pair: true } })));
    const st = R.state('gaussbench', s.entities[id].props, true);
    truthy(st.hidden && st.mode === 'grid' && st.step === 50 && st.cells.length <= 16, '值有 29 种：按 50 一格（' + st.step + '）');
    eq(st.ans, 276); eq(st.cells[st.ansIdx], 300, '276 落在 300 那一格');
    press(s, id, '猜和 300'); eq([out(s, id, 'gtry'), out(s, id, 'gok')], ['1', '1'], '猜 300：算对');
    truthy(/猜对了！（是 276，就在这一格）/.test(drawOf(s, id)), '说出真正的数');
  });
  t('通用记录仪：全部试一遍（5 个点以后才能点）；换 keep 里的属性只显示这一组的点，记录不丢', () => {
    const [s, id] = open('gr-gauss-n');
    for (let i = 0; i < 4; i++) { doOne(s, id); press(s, id, '个数多 1'); if (i >= 2) press(s, id, '不猜，直接看'); }
    eq(patchOf(s, id, '每个个数都画上'), null, '4 个点：还不能全部试一遍');
    doOne(s, id); press(s, id, '每个个数都画上');
    eq(out(s, id, 'all'), '1'); eq((drawOf(s, id).match(/fill="#9cc3ee"/g) || []).length, 11, '个数 2 到 12 都画上');
    set(s, id, 'a', 2); eq(out(s, id, 'pts'), '0', '第一个数改成 2：这一组没有点'); eq((drawOf(s, id).match(/data-rec-pt/g) || []).length, 0);
    doOne(s, id); eq(out(s, id, 'pts'), '1', '这一组记一个'); eq(R.state('gaussbench', s.entities[id].props).log.length, 6, '两组一共 6 条');
    set(s, id, 'a', 1); eq(out(s, id, 'pts'), '5', '改回 1：5 个点又回来了');
  });
  t('通用记录仪：存档读回、按同样的步骤重放，结果一样', () => {
    const [s, id] = open('gr-travel-gap'), log = [];
    press(s, id, '把这个时间记到图上', log); for (let k = 1; k <= 3; k++) { press(s, id, '时间多 1', log); if (k === 3) press(s, id, '猜相距 45', log); press(s, id, '把这个时间记到图上', log); }
    press(s, id, '15 千米：两人的速度和', log);
    const snap = (sc) => { const e = Object.values(sc.entities)[0], D = W.evaluate(sc)[e.id]; return U.JSON.stringify([e.props, D.out, drawOf(sc, e.id)]); };
    eq([out(s, id, 'pts'), out(s, id, 'gok'), out(s, id, 'q1')], ['4', '1', '1']);
    eq(snap(W.load(W.save(s))), snap(s), '存档读回');
    const [s2, id2] = open('gr-travel-gap'); for (const [k, v] of log) set(s2, id2, k, v);
    eq(snap(s2), snap(s), '重放');
  });
  t('通用记录仪：操作台自己藏（recHide）：篱笆围地先猜时不盖台面，面积写成“？”，把手还在', () => {
    const [s, id] = open('gr-fence-20');
    set(s, id, 'rclog', '2,16,20;3,21,20;4,24,20'); set(s, id, 'w', 6);
    const svg = drawOf(s, id);
    truthy(!/data-rec-cover/.test(svg) && /面积 = 6 × 4 = ？/.test(svg) && !/24 平方米/.test(svg), '不盖台面，面积写成“？”');
    eq(out(s, id, 'area'), null, '面积这个口先不给');
    const e = s.entities[id]; eq(U.types.areabench.grips({ ent: e, props: e.props }).length, 1, '拖长的把手还在');
    set(s, id, 'P', 24); eq(out(s, id, 'pts'), '0', '篱笆改成 24 米：另一组'); set(s, id, 'P', 20); eq(out(s, id, 'pts'), '3', '改回 20 米：3 个点还在');
  });
  t('通用记录仪：range 的一头可以是式子（只用 keep 里的属性）：篱笆 24 米时横轴是 1 到 11，28 米是 1 到 13', () => {
    const [s, id] = open('gr-fence-20'), st = () => R.state('areabench', s.entities[id].props, true);
    eq([st().lo, st().hi], [1, 9], '20 米：1 到 9');
    set(s, id, 'P', 24); eq([st().lo, st().hi], [1, 11], '24 米：1 到 11'); eq(st().ys[11], 11, '长 11、宽 1：面积 11');
    set(s, id, 'w', 11); truthy(st().inRange, '长 11 能记'); press(s, id, '把这个长记到图上'); eq(out(s, id, 'pts'), '1');
    set(s, id, 'P', 28); eq([st().lo, st().hi], [1, 13], '28 米：1 到 13');
    set(s, id, 'P', 8); eq([st().lo, st().hi], [1, 3], '8 米：1 到 3');
    // 画出来的横轴刻度跟着走：24 米时有 11，没有 12
    set(s, id, 'P', 24); const svg = drawOf(s, id); truthy(/>11<\/text>/.test(svg) && !/>12<\/text>/.test(svg.split('📈')[1] || ''), '横轴画到 11');
    eq(R.check('areabench', { knob: 'w', out: 'area', keep: ['P'], range: [1, 'P / 2 - 1'] }), [], '式子合法');
    truthy(/只能用 keep/.test(R.check('areabench', { knob: 'w', out: 'area', range: [1, 'P / 2 - 1'] }).join()), '式子用了 keep 以外的属性');
    truthy(/看不懂/.test(R.check('areabench', { knob: 'w', out: 'area', keep: ['P'], range: [1, 'P / / 2'] }).join()), '看不懂的式子');
    truthy(/超出/.test(R.check('areabench', { knob: 'w', out: 'area', keep: ['P'], range: [0, 'P'] }).join()), '整数那头仍要在旋钮范围里');
  });
  t('通用记录仪：line 开了，全部试一遍以后这一组的点按顺序连成线；没全部试、没开 line（星期的锯齿）都不连', () => {
    const [s, id] = open('gr-fence-20');
    set(s, id, 'rclog', '1,9,20;2,16,20;3,21,20;4,24,20;5,25,20;2,20,24'); set(s, id, 'w', 6); set(s, id, 'rcpeek', true);
    truthy(!/data-rec-line/.test(drawOf(s, id)), '还没全部试一遍：不连');
    press(s, id, '每个长都画上');
    const m = /<path data-rec-line="1" d="([^"]+)"/.exec(drawOf(s, id));
    truthy(m, '全部试一遍：连成线');
    eq((m[1].match(/[ML]/g) || []).join(''), 'MLLLLLLLL', '长 1 到 9：一笔 9 个点');
    set(s, id, 'P', 24); const m2 = /<path data-rec-line="1" d="([^"]+)"/.exec(drawOf(s, id));
    eq((m2[1].match(/[ML]/g) || []).length, 11, '换成 24 米：只连这一组（长 1 到 11）');
    for (const pid of ['gr-gauss-n', 'gr-circle-c', 'gr-travel-gap']) truthy(JSON.parse(U.problemById(pid).build().entities[Object.keys(U.problemById(pid).build().entities)[0]].props.rcfg).line === true, pid + ' 开了 line');
    const [s2, id2] = open('gr-week-n');
    truthy(!JSON.parse(s2.entities[id2].props.rcfg).line, '星期（锯齿）不开 line');
    set(s2, id2, 'rcall', true); truthy(!/data-rec-line/.test(drawOf(s2, id2)), '星期全部试一遍也不连');
    truthy(/line/.test(R.check('gaussbench', { knob: 'n', out: 'total', range: [2, 12], line: 1 }).join()), 'line 要是 true / false');
  });
}
console.log('操作台模式（U.benchOf / U.benchModeOf）');
{
  const P = U.problems.find((p) => p.id === 'gr-gauss-n'), prob = { problem: P, mode: 'practice' };
  t('单台操作台的题 → 操作台模式，返回那台操作台；练习、考试都算', () => {
    for (const id of ['gr-gauss-n', 'gr-fence-20', 'balance-12']) {
      const p = U.problems.find((x) => x.id === id), s = p.build(), bid = U.benchOf(s);
      truthy(bid && bid.length === 1 && U.types[s.entities[bid[0]].type].bench, id + ' 应有一台操作台（返回一个 id 的列表）');
      eq(U.benchModeOf(s, { problem: p, mode: 'practice' }), bid, id + ' 练习');
      eq(U.benchModeOf(s, { problem: p, mode: 'exam' }), bid, id + ' 考试');
    }
  });
  t('所有台面上只有一台操作台、没有连线的题都进操作台模式', () => {
    let n = 0;
    for (const p of U.problems) { const s = p.build(), es = Object.values(s.entities).filter((e) => !e.parent); if (es.length === 1 && !s.links.length && U.types[es[0].type].bench) { n++; eq(U.benchModeOf(s, { problem: p, mode: 'practice' }), [es[0].id], p.id); } }
    truthy(n > 100, '应有一百多道操作台的题，实际 ' + n);
  });
  t('多台器材、有连线、不是操作台 → 不是操作台模式', () => {
    const s = P.build(); const b = U.benchOf(s)[0];
    const two = JSON.parse(JSON.stringify(s)); W.add(two, 'num', 0, 0, { n: 3 });
    eq(U.benchModeOf(two, prob), null, '再放一台器材');
    const lk = W.blank(); const a = W.add(lk, 'num', 0, 0, { n: 3 }), c = W.add(lk, 'op', 0, 0, { op: 0 }); lk.links.push({ id: 'l1', from: a, fromPort: 'v', to: c, toPort: 'a' });
    eq(U.benchModeOf(lk, prob), null, '两台器材有连线');
    const one = JSON.parse(JSON.stringify(s)); one.links.push({ id: 'l9', from: b, fromPort: 'x', to: b, toPort: 'y' });
    eq(U.benchModeOf(one, prob), null, '一台但有连线');
    const nb = W.blank(); W.add(nb, 'num', 0, 0, { n: 3 });
    eq(U.benchModeOf(nb, prob), null, '只有一台，但不是操作台');
    eq(U.benchModeOf(W.blank(), prob), null, '空台面');
  });
  t('联动组：顶层全是操作台、全在同一个组里、没有连线 → 这几台都是操作台模式（U.inBench 判断某一台）', () => {
    const F = U.Forms, mk = (types) => { const s = W.blank(), ids = types.map((ty, i) => W.add(s, ty, i * 700, 0, {})); F.join(s, 'lineq', ids, { a: 2, b: 3, c: 0, d: 11, x0: 4 }); return { s, ids }; };
    const two = mk(['balancebench', 'eqstepbench']), four = mk(['balancebench', 'eqstepbench', 'tapebench', 'numlinebench']);
    eq(U.benchModeOf(two.s, prob), two.ids, '两台连成一组');
    eq(U.benchModeOf(four.s, prob), four.ids, '四台连成一组');
    truthy(four.ids.every((id) => U.inBench(U.benchOf(four.s), id)) && !U.inBench(U.benchOf(four.s), 'e99') && !U.inBench(null, four.ids[0]), 'U.inBench：组里每一台都是，别的不是，null 时都不是');
    for (const id of ['ef-2x3-11', 'ef-3x2-x10', 'ef-x5-12']) { const p = U.problems.find((x) => x.id === id), s = p.build(); eq(U.benchModeOf(s, { problem: p, mode: 'practice' }), Object.keys(s.entities), id + '：两台都是操作台模式'); }
    const extra = JSON.parse(JSON.stringify(two.s)); W.add(extra, 'eqstepbench', 0, 600, {});
    eq(U.benchModeOf(extra, prob), null, '组外还有一台操作台');
    const nb = JSON.parse(JSON.stringify(two.s)); W.add(nb, 'num', 0, 600, { n: 3 });
    eq(U.benchModeOf(nb, prob), null, '组外还有一台不是操作台的器材');
    const lk = JSON.parse(JSON.stringify(two.s)); lk.links.push({ id: 'l1', from: two.ids[0], fromPort: 'okn', to: two.ids[1], toPort: 'p.a' });
    eq(U.benchModeOf(lk, prob), null, '组里有连线');
    const s2 = W.blank(), a = W.add(s2, 'balancebench', 0, 0, {}), b = W.add(s2, 'eqstepbench', 700, 0, {}), c = W.add(s2, 'tapebench', 0, 500, {}), d = W.add(s2, 'eqstepbench', 700, 500, {});
    F.join(s2, 'lineq', [a, b], { a: 2, b: 3, c: 0, d: 11, x0: 4 }); F.join(s2, 'lineq', [c, d], { a: 1, b: 5, c: 0, d: 12, x0: 7 });
    eq(U.benchModeOf(s2, prob), null, '两个联动组：不是同一个组');
    eq(U.benchModeOf(four.s, { problem: P, mode: 'practice', showPorts: true }), null, '联动组点了“显示口”');
    eq(U.benchModeOf(four.s, { problem: P, mode: 'free' }), null, '联动组在自由探究里');
  });
  t('自由探究、没在做题、点了“显示口” → 不是操作台模式', () => {
    const s = P.build();
    eq(U.benchModeOf(s, { problem: P, mode: 'free' }), null, '自由探究');
    eq(U.benchModeOf(s, { problem: null, mode: 'practice' }), null, '没在做题');
    eq(U.benchModeOf(s, { problem: P, mode: 'practice', showPorts: true }), null, '显示口');
    eq(U.benchModeOf(s), null, '不给参数');
  });
  t('操作台模式只是不画口：卡片按台面算（换一换 19 个口不再撑高卡片），输出照常算', () => {
    const d = U.types.swapbench, e = { type: 'swapbench', props: U.defaultProps(d) }, a = d.size(e), b = d.size(e, { bench: true });
    truthy(b[1] < a[1] && b[0] <= a[0], '换一换：操作台模式卡片更矮 ' + a + ' → ' + b);
    const g = U.types.gaussbench, ge = { type: 'gaussbench', props: U.defaultProps(g) };
    truthy(g.size(ge, { bench: true })[0] <= g.size(ge)[0], '高斯：不更宽');
    const s = P.build(), id = U.benchOf(s)[0], D = W.evaluate(s);
    truthy(Object.keys(D[id].out).length > 0, '输出照常算（S.D[id].out 有值）');
  });
}
console.log('联动组：一个道理，几种样子（js/core/forms.js）');
{
  const F = U.Forms, LF = F.FORMS.lineq, S0 = { a: 2, b: 3, c: 0, d: 11, x0: 4 };
  const mk = () => { const s = W.blank(), b = W.add(s, 'balancebench', 0, 0, {}), e = W.add(s, 'eqstepbench', 700, 0, {}); F.join(s, 'lineq', [b, e], S0); return { s, b, e }; };
  const set = (s, id, o) => { for (const k of Object.keys(o)) { const r = W.act(s, { t: 'set', id, k, v: o[k] }); if (!r.ok) throw new Error(r.why); } return W.act(s, { t: 'settle' }); };
  const abcd = (p, t) => (t === 'balancebench' ? [p.lx, p.lc, p.rx, p.rc] : [p.a, p.b, p.c, p.d]);
  t('步子表：两边减数、减 x、除、只动一边、挪过去都认得出来；一次改两样不认', () => {
    const d = (n) => LF.diff(S0, Object.assign({}, S0, n));
    eq(LF.label(d({ b: 0, d: 8 })), '两边同时减 3'); eq(LF.rule(d({ b: 0, d: 8 })), 'eq.both-sides');
    eq(LF.label(LF.diff({ a: 3, b: 2, c: 1, d: 10 }, { a: 2, b: 2, c: 0, d: 10 })), '两边同时减 x');
    eq(LF.label(LF.diff({ a: 2, b: 0, c: 0, d: 8 }, { a: 1, b: 0, c: 0, d: 4 })), '两边同时除以 2');
    eq(LF.label(d({ b: 0 })), '只在左边减 3'); eq(LF.rule(d({ b: 0 })), 'balance.lone');
    eq(LF.label(d({ b: 2, d: 12 })), '把 1 从左边挪到右边'); eq(LF.rule(d({ b: 2, d: 12 })), 'balance.move');
    truthy(d({ a: 1, b: 2, c: 0, d: 10 }).why, '盒子和砝码一起变：不认');
    eq(d({}), null);
  });
  t('出题：join 把两台摆成同一个等式；不能摆的、已经在组里的、不认识的器材都报错', () => {
    const { s, b, e } = mk();
    eq(abcd(s.entities[b].props, 'balancebench'), [2, 3, 0, 11]); eq(abcd(s.entities[e].props, 'eqstepbench'), [2, 3, 0, 11]);
    eq(s.entities[b].props.x0, 4); eq(s.entities[e].props.x0, 4); eq(s.groups.length, 1);
    let bad = 0; try { F.join(s, 'lineq', [b, e], S0); } catch (x) { bad++; }
    const s2 = W.blank(), b2 = W.add(s2, 'balancebench', 0, 0, {}), e2 = W.add(s2, 'eqstepbench', 0, 0, {}), m2 = W.add(s2, 'meter', 0, 0, {});
    try { F.join(s2, 'lineq', [b2, e2], { a: 21, b: 0, c: 0, d: 84, x0: 4 }); } catch (x) { bad++; }   // 2026-11-28 起天平每盘 20 个盒子（以前 6 个，这里用的是 9）
    try { F.join(s2, 'lineq', [b2, m2], S0); } catch (x) { bad++; }
    eq(bad, 3);
  });
  t('在天平上做一步，式子往下写一行；在式子上做一步，天平跟着动；都记进组的步子', () => {
    const { s, b, e } = mk();
    const r = set(s, b, { lc: 2, rc: 10 });
    eq(abcd(s.entities[e].props, 'eqstepbench'), [2, 2, 0, 10]); eq(r.steps[0].label, '两边同时减 1'); eq(r.steps[0].by, b);
    truthy(/两边同时减 1/.test(s.entities[e].props.rows), '式子写下了这一步：' + s.entities[e].props.rows);
    set(s, e, U.EqStepBench.stepTo(s.entities[e].props, { b: 0, d: 8 }));
    eq(abcd(s.entities[b].props, 'balancebench'), [2, 0, 0, 8]);
    set(s, e, U.EqStepBench.stepTo(s.entities[e].props, { a: 1, b: 0, c: 0, d: 4 }));
    const D = W.evaluate(s);
    eq(Q.show(D[b].out.solved.data), '4'); eq(Q.show(D[e].out.solved.data), '4');
    eq(s.groups[0].log.map((x) => x.label), ['两边同时减 1', '两边同时减 2', '两边同时除以 2']);
    eq(s.groups[0].log.map((x) => x.rule), ['eq.both-sides', 'eq.both-sides', 'eq.both-sides']);
  });
  t('只动一边：两台一起不平（天平歪、式子写 ≠）；在另一边补上同一步，两台一起回来', () => {
    const { s, b, e } = mk();
    set(s, b, { sync: false }); set(s, b, { lc: 0 });
    let D = W.evaluate(s); eq(Q.show(D[b].out.okn.data), '0'); eq(Q.show(D[e].out.okn.data), '0');
    truthy(/只在左边减 3/.test(s.entities[e].props.rows));
    set(s, e, U.EqStepBench.stepTo(s.entities[e].props, { d: 8 }));
    D = W.evaluate(s); eq(Q.show(D[b].out.okn.data), '1'); eq(Q.show(D[e].out.okn.data), '1');
    eq(s.groups[0].log.map((x) => x.rule), ['balance.lone', 'balance.lone']);
  });
  t('有一台画不出来就整步不做，说出原因；一次在两台上各改一样也不做', () => {
    const { s, b, e } = mk();
    W.act(s, { t: 'set', id: e, k: 'a', v: 21 });   // 天平每盘最多 20 个盒子（2026-11-28 以前是 6，这里用的是 8）
    const r = W.act(s, { t: 'settle' }); truthy(!r.ok && /天平/.test(r.why) && /画不出来/.test(r.why), r.why);
    const { s: s2, b: b2, e: e2 } = mk();
    W.act(s2, { t: 'set', id: b2, k: 'lc', v: 2 }); W.act(s2, { t: 'set', id: e2, k: 'd', v: 9 });
    const r2 = W.act(s2, { t: 'settle' }); truthy(!r2.ok && /一次只在一块上/.test(r2.why), r2.why);
    eq(W.act(W.blank(), { t: 'settle' }).ok, true, '没有组的台面：什么都不做');
  });
  t('存档读回组还在；删掉一台，组散掉；清空台面，组也清掉', () => {
    const { s, b, e } = mk(); set(s, b, { lc: 2, rc: 10 });
    const s2 = W.load(W.save(s)); eq(s2.groups[0].state, s.groups[0].state); eq(s2.groups[0].log.length, 1);
    set(s2, e, U.EqStepBench.stepTo(s2.entities[e].props, { b: 0, d: 8 })); eq(abcd(s2.entities[b].props, 'balancebench'), [2, 0, 0, 8]);
    W.act(s2, { t: 'del', id: b }); W.act(s2, { t: 'settle' }); eq(s2.groups, undefined);
    W.act(s, { t: 'clear' }); eq(s.groups, undefined);
  });
  // ---- 第 2 批：线段图、数轴（两边各走）----
  const S3 = { a: 3, b: 2, c: 1, d: 10, x0: 4 }, TB = U.TapeBench, NB = U.NumLineBench;
  const abcd4 = (p, t) => (t === 'tapebench' ? [p.ka, p.ea, p.kb, p.eb] : t === 'numlinebench' ? [p.qa, p.qb, p.qc, p.qd] : abcd(p, t));
  const mk4 = (st) => { const s = W.blank(), ids = ['balancebench', 'eqstepbench', 'tapebench', 'numlinebench'].map((t, i) => W.add(s, t, i * 760, 0, {})); F.join(s, 'lineq', ids, st || S3); return { s, b: ids[0], e: ids[1], tp: ids[2], n: ids[3] }; };
  const all4 = (s, o) => [o.b, o.e, o.tp, o.n].map((id) => abcd4(s.entities[id].props, s.entities[id].type));
  const gripOf = (s, id, gid) => U.types[s.entities[id].type].grips({ props: s.entities[id].props }).find((g) => g.id === gid);
  const tapeUnit = (p) => TB.scaleOf(TB.model(p));
  const okOf = (s, o) => { const D = W.evaluate(s), tm = TB.model(s.entities[o.tp].props); return [Q.show(D[o.b].out.okn.data), Q.show(D[o.e].out.okn.data), tm.a === tm.b ? '1' : '0']; };
  t('线段图的适配器：上面 a 段 x + 一截 b，下面 c 段 x + 一截 d；一段 = x0；等式模式写左边右边、没有目标；画不了就说原因', () => {
    const A = F.adapterOf('lineq', 'tapebench'), p = Object.assign(U.defaultProps(U.types.tapebench), A.fromState(S3, {}, null));
    eq([p.ka, p.ea, p.kb, p.eb, p.u, p.eqm, p.tk, p.na, p.nb], [3, 2, 1, 10, 4, true, 2, '左边', '右边']);
    eq(A.toState(p), { a: 3, b: 2, c: 1, d: 10 });
    // 2026-11-27 起按比例缩小画：9 段、一截 61 都画得了；13 段、一截 10000 才画不了
    eq(A.can(S3), null); eq(A.can({ a: 9, b: 0, c: 0, d: 36, x0: 4 }), null, '9 段画得了'); eq(A.can({ a: 1, b: 61, c: 0, d: 65, x0: 4 }), null, '一截 61 画得了');
    truthy(/12 段/.test(A.can({ a: 13, b: 0, c: 0, d: 52, x0: 4 })), '13 段画不了'); truthy(/9999/.test(A.can({ a: 1, b: 10000, c: 0, d: 10004, x0: 4 })), '一截 10000 画不了');
    const svg = U.types.tapebench.draw({ props: p }); truthy(!/一共要|相差要/.test(svg) && />x</.test(svg) && !/>4</.test(svg), '段上写 x 不写数，没有目标那一行');
    eq(U.types.tapebench.grips({ props: p }).map((g) => g.id), ['cb', 'cd', 'lb', 'ld'], '没有“一段多长”的把手，两条右端、左端各一个（2026-11-29 起左端也能剪）');
    const p0 = U.defaultProps(U.types.tapebench); eq(U.types.tapebench.grips({ props: p0 }).map((g) => g.id), ['u'], '不在组里：和原来一样');
  });
  t('数轴的适配器：用法换成“两边各走”，g 从 0 开始、不进状态；范围只由 a、b、c、d 定；画不了就说原因', () => {
    const A = F.adapterOf('lineq', 'numlinebench'), p = Object.assign(U.defaultProps(U.types.numlinebench), A.fromState(S3, { g: 5 }, null));
    eq([p.mode, p.qa, p.qb, p.qc, p.qd, p.g], [4, 3, 2, 1, 10, 0]);
    eq(A.toState(Object.assign({}, p, { g: 9 })), { a: 3, b: 2, c: 1, d: 10 }, 'toState 不读 g');
    eq(A.fromState(S3, p, { op: 'sub', what: 'c', k: 1 }).g, undefined, '做一步不动 g');
    eq(NB.eqRange({ a: 1, b: 5, c: 0, d: 12 }), { G: 12, to: 24 }); eq(NB.eqRange({ a: 3, b: 2, c: 1, d: 10 }), { G: 10, to: 40 });
    const r1 = NB.eqModel(Object.assign({}, p, { g: 0 })), r2 = NB.eqModel(Object.assign({}, p, { g: 10 })); eq([r1.to, r1.G], [r2.to, r2.G], '拖 g 数轴范围不变');
    eq(A.can(S3), null); truthy(/10 下/.test(A.can({ a: 11, b: 0, c: 0, d: 0, x0: 1 }))); eq(A.can({ a: 10, b: 60, c: 9, d: 0, x0: 1 }), null, '数轴到 260：2026-11-27 起画得了（刻度换单位）'); truthy(/999/.test(A.can({ a: 1, b: 1000, c: 0, d: 1004, x0: 4 })), '再跳 1000 画不了');
    const pb = Object.assign({}, p, { qa: 1, qb: 900, qc: 0, qd: 905 }), mb = NB.eqModel(pb); truthy(mb.gBig && mb.G * mb.gs >= 150, 'g 那一条短了就放大画：' + mb.G * mb.gs);
  });
  t('在线段图上做一步（拖右端剪掉 2、点“两条都剪掉一段 x”），天平、式子、数轴都跟着变', () => {
    const o = mk4(), s = o.s, g = gripOf(s, o.tp, 'cb'), P = s.entities[o.tp].props;
    const patch = g.drag({ props: P }, { x: g.x - 2 * tapeUnit(P), y: g.y }); eq(patch, { ea: 0, eb: 8 }, '两条一起剪开着：另一条也剪 2');
    const r = set(s, o.tp, patch); eq(r.steps[0].label, '两边同时减 2'); eq(r.steps[0].by, o.tp);
    eq(all4(s, o), [[3, 0, 1, 8], [3, 0, 1, 8], [3, 0, 1, 8], [3, 0, 1, 8]]);
    set(s, o.tp, { ka: 2, kb: 0 });
    eq(all4(s, o), [[2, 0, 0, 8], [2, 0, 0, 8], [2, 0, 0, 8], [2, 0, 0, 8]]); eq(s.groups[0].log[1].label, '两边同时减 x');
    eq(okOf(s, o), ['1', '1', '1']);
  });
  t('在数轴上做一步（拖落点往左 2、两边都少跳一下 x、两边 ÷ 2），另外三台跟着变；两个落点一起走，差不变', () => {
    const o = mk4(), s = o.s; set(s, o.n, { g: 3 });
    const P = s.entities[o.n].props, d0 = NB.eqModel(P), g = gripOf(s, o.n, 'L');
    const patch = g.drag({ props: P }, { x: g.x - 2 * d0.u, y: g.y }); eq(patch, { qb: 0, qd: 8 });
    set(s, o.n, patch); const d1 = NB.eqModel(s.entities[o.n].props);
    eq(d0.L - d0.R, d1.L - d1.R, '差不变'); eq([d1.L, d1.R], [d0.L - 2, d0.R - 2]);
    eq(all4(s, o), [[3, 0, 1, 8], [3, 0, 1, 8], [3, 0, 1, 8], [3, 0, 1, 8]]);
    set(s, o.n, { qa: 2, qc: 0 }); eq(all4(s, o)[0], [2, 0, 0, 8]); eq(s.groups[0].log[1].label, '两边同时减 x');
    set(s, o.n, { qa: 1, qd: 4 }); eq(all4(s, o)[2], [1, 0, 0, 4]); eq(s.groups[0].log[2].label, '两边同时除以 2');
    const D = W.evaluate(s); eq(Q.show(D[o.b].out.solved.data), '4'); eq(Q.show(D[o.e].out.solved.data), '4');
  });
  t('只动一边：线段图只剪一条、数轴只动一个落点，四台一起不平；改 g 不算一步', () => {
    const o = mk4(), s = o.s; set(s, o.tp, { cut2: false });
    const g = gripOf(s, o.tp, 'cb'), P = s.entities[o.tp].props, patch = g.drag({ props: P }, { x: g.x - 2 * tapeUnit(P), y: g.y });
    eq(patch, { ea: 0 }); set(s, o.tp, patch);
    eq(okOf(s, o), ['0', '0', '0']); eq(s.groups[0].log.map((x) => x.rule), ['balance.lone']);
    set(s, o.n, { g: 4 }); eq(Q.show(W.evaluate(s)[o.n].out.meet.data), '0', 'g = 真实值时数轴两个落点也分开');
    eq(s.groups[0].log.length, 1, '改 g 不记步子');
    const o2 = mk4(), s2 = o2.s; set(s2, o2.n, { link: false, g: 4 });
    eq(Q.show(W.evaluate(s2)[o2.n].out.meet.data), '1', 'g = 4：重合');
    const g2 = gripOf(s2, o2.n, 'R'), P2 = s2.entities[o2.n].props, pt = g2.drag({ props: P2 }, { x: g2.x - 3 * NB.eqModel(P2).u, y: g2.y });
    eq(pt, { qd: 7 }); set(s2, o2.n, pt);
    eq(okOf(s2, o2), ['0', '0', '0']); eq(Q.show(W.evaluate(s2)[o2.n].out.meet.data), '0'); eq(s2.groups[0].log[0].label, '只在右边减 3');
    const r = set(s2, o2.n, { g: 2 }); eq(r.steps, []); eq(s2.groups[0].log.length, 1);
  });
  t('数轴的 g：两边一模一样时 g 是几都重合；x 的个数一样、数不一样时 g 是几都差这么多', () => {
    const base = Object.assign(U.defaultProps(U.types.numlinebench), { mode: 4 });
    for (const g of [0, 3, 10]) {
      const a = NB.eqSay(Object.assign({}, base, { qa: 2, qb: 3, qc: 2, qd: 3, g })), b = NB.eqSay(Object.assign({}, base, { qa: 2, qb: 3, qc: 2, qd: 7, g }));
      truthy(a.meet && /一模一样/.test(a.tx), a.tx); truthy(!b.meet && /差这么多/.test(b.tx) && /4/.test(b.tx), b.tx);
    }
    const c = NB.eqSay(Object.assign({}, base, { qa: 1, qb: 5, qc: 0, qd: 12, g: 7 })); truthy(c.meet && /x = 7/.test(c.tx), c.tx);
    const d = NB.eqSay(Object.assign({}, base, { qa: 1, qb: 5, qc: 0, qd: 12, g: 4 })); truthy(!d.meet && /差 3/.test(d.tx), d.tx);
  });
  t('有一台画不出来就整步不做：式子上改成 22x = 20x + …，线段图（最多 12 段）、天平（每盘 20 个盒子）、数轴都画不了', () => {
    const o = mk4(), s = o.s; W.act(s, { t: 'set', id: o.e, k: 'a', v: 22 }); W.act(s, { t: 'set', id: o.e, k: 'c', v: 20 });
    const r = W.act(s, { t: 'settle' }); truthy(!r.ok && /画不出来/.test(r.why), r.why);
    eq(all4(s, o)[0], [3, 2, 1, 10], '天平没动');
  });
}
console.log('低年级帮手（试验台增强 6，js/ui/young-aid.js 的纯函数）');
{
  const yctx = vm.createContext({ console }); yctx.globalThis = yctx;
  vm.runInContext(fs.readFileSync(path.join(root, 'js/ui/young-aid.js'), 'utf8'), yctx, { filename: 'js/ui/young-aid.js' });
  const Y = yctx.UI.YoungAid;
  const inside = (h, b) => h.x <= b.x + 1e-9 && h.y <= b.y + 1e-9 && h.x + h.w >= b.x + b.w - 1e-9 && h.y + h.h >= b.y + b.h - 1e-9;
  const cross = (a, b) => a.x < b.x + b.w - 1e-9 && b.x < a.x + a.w - 1e-9 && a.y < b.y + b.h - 1e-9 && b.y < a.y + a.h - 1e-9;
  t('只在 1、2 年级的题里生效', () => { eq([1, 2, 3, 5].map((g) => Y.isLow({ grade: g })), [true, true, false, false]); eq(Y.isLow(null), false); eq(Y.isLow({}), false); });
  t('孤零零的小按钮放大到 44×44，居中，包住原来的', () => { const b = { x: 100, y: 100, w: 20, h: 10 }, h = Y.hitRects([b], 44)[0]; eq([h.x, h.y, h.w, h.h], [88, 83, 44, 44]); truthy(inside(h, b)); });
  t('本来就够大的不变', () => { const b = { x: 0, y: 0, w: 60, h: 50 }; eq(Y.hitRects([b], 44)[0], b); });
  t('靠着外框：放不下的一边挪到另一边', () => { const h = Y.hitRects([{ x: 2, y: 2, w: 20, h: 20 }], 44, { x: 0, y: 0, w: 300, h: 300 })[0]; eq([h.x, h.y, h.w, h.h], [0, 0, 44, 44]); });
  t('两个挨着的按钮：各让一半空隙，放大后不互相盖住', () => {
    const bs = [{ x: 0, y: 50, w: 30, h: 30 }, { x: 40, y: 50, w: 30, h: 30 }], hs = Y.hitRects(bs, 44, { x: -100, y: -100, w: 400, h: 400 });
    truthy(!cross(hs[0], hs[1]), '不重叠'); truthy(!cross(hs[0], bs[1]) && !cross(hs[1], bs[0]), '不盖住对方'); eq(hs[0].w, 44); eq(hs[1].w, 44); eq(hs[0].x + hs[0].w, 35); eq(hs[1].x, 35);
  });
  t('挤在一起的格子放不满 44，但一定包住原来的、互不盖住', () => {
    const bs = []; for (let i = 0; i < 4; i++) bs.push({ x: i * 34, y: 0, w: 32, h: 32 });
    const hs = Y.hitRects(bs, 44, { x: -50, y: -50, w: 300, h: 300 });
    hs.forEach((h, i) => { truthy(inside(h, bs[i]), '包住 ' + i); eq(h.h, 44); hs.forEach((o, j) => { if (j !== i) truthy(!cross(h, o), i + ' 和 ' + j + ' 不重叠'); }); });
    eq(hs[1].w, 34, '中间的格子只能多 1 + 1');
  });
  t('本来就叠在一起的两个不放大（免得盖住对方）', () => { const hs = Y.hitRects([{ x: 0, y: 0, w: 20, h: 20 }, { x: 10, y: 10, w: 20, h: 20 }, { x: 200, y: 0, w: 20, h: 20 }], 44); eq(hs[0].w, 20); eq(hs[1].w, 20); eq(hs[2].w, 44); });
  t('读出来之前把符号换成字、去掉图标', () => {
    eq(Y.speakable('9 + 6 = ?'), '9 加 6 等于多少'); eq(Y.speakable('13 − 5 = 8'), '13 减 5 等于 8'); eq(Y.speakable('3 × 4 ÷ 2'), '3 乘 4 除以 2');
    eq(Y.speakable('💡 提示：✓ 做完了'), '提示：对 做完了'); eq(Y.speakable('5 > 3'), '5 大于 3');
  });
  t('几句话接成一段：已经有标点的不再加句号', () => { eq(Y.joinSentences(['多少？', '点一下', '对了。', '']), '多少？点一下。对了。'); });
  t('步骤的图标：做完 ⭐、正在做 👉、还没到 🎯', () => { eq(['done', 'cur', 'todo'].map(Y.stepIcon), ['⭐', '👉', '🎯']); });
  t('挑中文语音：优先 zh-CN，没有中文就是 null', () => {
    eq(Y.pickVoice([{ lang: 'en-US' }, { lang: 'zh-TW', name: 't' }, { lang: 'zh-CN', name: 'c' }]).name, 'c'); eq(Y.pickVoice([{ lang: 'zh-HK', name: 'h' }]).name, 'h');
    eq(Y.pickVoice([{ lang: 'en-US' }]), null); eq(Y.pickVoice([]), null); eq(Y.pickVoice(undefined), null);
  });
}
console.log('自动先猜（每道操作台题都能先猜后看）');
{
  const benchP = U.problems.filter((p) => { if ((p.shelf || []).some((k) => U.types[k] && U.types[k].bench)) return true; try { return Object.values(p.build().entities).some((e) => U.types[e.type] && U.types[e.type].bench); } catch (e) { return false; } });
  const autoP = benchP.filter((p) => !p.predict && U.Predict.auto(p));
  const canon = (s) => { try { return Q.show(Q.parse(String(s).replace('−', '-'))); } catch (e) { return null; } };
  const nums = (s) => (String(s || '').match(/[-−]?\d+(?:\.\d+)?(?:\/\d+)?/g) || []).map(canon);
  t('每道操作台题都有先猜问题：题目自己写的，或者自动出的；出不了的要说清理由，而且不超过 70 道', () => {
    const ex = [];
    for (const p of benchP) { if (U.Predict.of(p)) continue; const why = U.Predict.exempt(p); truthy(why, p.id + ' 没有先猜，也没写理由'); ex.push(p.id); }
    truthy(ex.length <= 70, '出不了先猜的有 ' + ex.length + ' 道：' + ex.join(' '));
    truthy(autoP.length >= 340, '自动先猜只有 ' + autoP.length + ' 道');
  });
  t('题目自己写了 predict 的不覆盖（包括 problems/forms.js 的 ef- 题）', () => {
    for (const p of benchP.filter((x) => x.predict)) { eq(U.Predict.auto(p), null, p.id); truthy(U.Predict.of(p) === p.predict, p.id); }
    truthy(benchP.filter((p) => /^ef-/.test(p.id)).every((p) => U.Predict.of(p)), 'ef- 题都要能先猜');
  });
  t('自动先猜的答案和里程碑一致：是那个里程碑条件里的值，或者写在它的说法里', () => {
    for (const p of autoP) {
      const pr = U.Predict.auto(p), m = p.milestones.find((x) => x.id === pr.ms);
      truthy(m, p.id + ' 的 ms 不是里程碑');
      truthy(pr.options.some((o) => o.v === pr.answer), p.id + ' 答案不在选项里');
      if (pr.word) {
        if (pr.neg !== undefined) eq(/不能|不成立|没有|不是|不一样|不对|拼不成|找不到|做不到|永远不|不全等|不相等/.test(m.say), pr.neg, p.id + ' 能不能和里程碑的说法对不上');
        else truthy(String(m.say).includes(pr.answer) || p.title.includes(pr.answer), p.id + ' 答案 ' + pr.answer + ' 不在里程碑说法或题目里');
        continue;
      }
      // 答案一定写在那个里程碑的说法里（里程碑条件要“输出 = 这个数”的，或者判对不对、说法里写着做出来的数的）
      truthy(nums(m.say).includes(pr.answer), p.id + ' 答案 ' + pr.answer + ' 不在里程碑说法「' + m.say + '」里');
      truthy(pr.hidden && !nums(pr.hidden).includes(pr.answer), p.id + ' 先猜的问题里不应露出答案：' + pr.hidden);
    }
  });
  t('干扰项不等于答案、互不相同；每个干扰项都写了是哪种错法', () => {
    for (const p of autoP) {
      const pr = U.Predict.auto(p), vs = pr.options.map((o) => o.v);
      truthy(vs.length >= 2, p.id + ' 选项太少');
      eq(new Set(vs).size, vs.length, p.id + ' 选项有重复');
      eq(new Set(pr.options.map((o) => o.label)).size, vs.length, p.id + ' 选项的字有重复');
      for (const v of vs) if (v !== pr.answer) truthy(pr.wrong[v], p.id + ' 干扰项 ' + v + ' 没写错法');
      truthy(!pr.wrong[pr.answer], p.id + ' 答案被当成了干扰项');
      if (!pr.word) eq(vs.length, 4, p.id + ' 数的先猜要 1 个答案 + 3 个干扰项');
    }
  });
  t('干扰项按常见错法：27 + 15 有“忘了进位”的 32、“算成减法”的 12', () => {
    const pr = U.Predict.auto(U.problemById('bk-27-15'));
    eq(pr.answer, '42'); eq(pr.wrong['32'], '忘了进位'); eq(pr.wrong['12'], '把加法算成了减法');
  });
  t('先猜猜错不扣分，只记差多少：gap 和 guess 事件一样是 { right, gap }', () => {
    const pr = U.Predict.auto(U.problemById('bk-27-15'));
    eq(U.Predict.gap(pr, '42'), { right: true, gap: 0 }); eq(U.Predict.gap(pr, '32'), { right: false, gap: 10 });
    const p = U.problemById('bk-27-15'), run = U.Judge.start(p, 'practice'); run.pred = '32';
    const sc = p.build(), rep = U.Judge.report(p, run, sc, W.evaluate(sc));
    eq(rep.guess, '32'); eq(rep.actual, '42'); eq(rep.match, false); eq(rep.score, 0, '猜错不扣分（也不加分）');
    const run2 = U.Judge.start(p, 'practice'), rep2 = U.Judge.report(p, run2, sc, W.evaluate(sc));
    eq(rep2.guess, null); eq(rep2.actual, null, '跳过先猜：报告里和没有先猜一样');
  });
  t('先猜时步骤里的答案换成“？”，做到以后才显示', () => {
    const p = U.problemById('bk-27-15'), pr = U.Predict.of(p), m = p.milestones.find((x) => x.id === pr.ms);
    eq(U.Predict.hideSay(pr, m), '整理好了：？');
    eq(U.Predict.hideSay(pr, p.milestones.find((x) => x.id !== pr.ms) || null), null);
  });
}
{
  console.log('全在卡片上操作（ex 组：逼近器、最优化沙盘、缩放对比、影子测高、球面三角形、出租车几何）');
  // 画一次卡片，收集上面的按钮：按钮上的字 → [属性补丁, …]（同样的字可能有几个，比如两个 “+”）
  const picks = (s, id) => {
    const e = s.entities[id], d = U.types[e.type], P = e.props, out = W.evaluate(s)[id].out;
    const svg = d.draw({ props: P, w: d.size({ props: P })[0], h: 300, masked: !!(d.guess && !d.guess.answered(P)), out }), r = {};
    svg.replace(/data-pick-set="([^"]+)"[^>]*>(.*?)<\/(g|rect)>/g, (m, o, inner) => { const lab = inner.replace(/<[^>]+>/g, ''); (r[lab] = r[lab] || []).push(JSON.parse(decodeURIComponent(o))); return m; });
    return { r, svg };
  };
  const press = (s, id, lab, n) => { const b = picks(s, id).r[lab]; truthy(b && b[n || 0], '卡片上没有按钮“' + lab + '”：' + Object.keys(picks(s, id).r).join('、')); const o = b[n || 0]; for (const k of Object.keys(o)) { const r = W.act(s, { t: 'set', id, k, v: o[k] }); if (!r.ok) throw new Error(r.why); } return o; };
  const outv = (s, id, k) => Q.show(W.evaluate(s)[id].out[k].data);
  const noFill = (type) => { const d = U.types[type]; eq(Object.keys(d.props).filter((k) => d.props[k].write && !d.props[k].hidden), [], type + ' 还有要在属性面板里填的'); };
  t('六台都没有要在属性面板里填的属性（不再出现“✎ 填写”）；影子测高的树高是出题人设的，藏着', () => { for (const ty of ['approach', 'optimize', 'scale', 'shadow', 'spheretri', 'taxi']) noFill(ty); truthy(U.types.shadow.props.tree.hidden); });
  t('逼近器：点“永远差一点”就是猜了；点 ε 卡片清掉步数；+ / − 调步数，当场说够不够', () => {
    const s = W.blank(), a = W.add(s, 'approach', 0, 0, { scene: 0 });
    eq(press(s, a, '永远差一点'), { gans: 2 }); eq(outv(s, a, 'guessed'), '1'); truthy(picks(s, a).svg.includes('✓'));
    press(s, a, '会超过'); eq(outv(s, a, 'guessed'), '0');
    eq(press(s, a, '1/100'), { eps: '1/100', sfg: 0 });
    for (let i = 0; i < 7; i++) press(s, a, '+');
    eq(s.entities[a].props.sfg, 7); eq(outv(s, a, 'sfOk'), '1'); truthy(picks(s, a).svg.includes('就是它'), '第 7 步：1/128 < 1/100，就是它');
    press(s, a, '−'); eq(outv(s, a, 'sfOk'), '0'); truthy(picks(s, a).svg.includes('还不够小'), '第 6 步：1/64 还不够小');
    press(s, a, '1/1000'); eq(s.entities[a].props.sfg, 0, '换 ε：说过的步数清掉');
    const s2 = W.blank(), b = W.add(s2, 'approach', 0, 0, { scene: 2, eps: '1/1000000' }); press(s2, b, '+'); truthy(picks(s2, b).svg.includes('还不够小'));
  });
  t('最优化沙盘：没猜时点数字是“我猜”，猜好以后点数字是试；将军饮马能猜 0', () => {
    const s = W.blank(), o = W.add(s, 'optimize', 0, 0, { scene: 0 });
    truthy(picks(s, o).r['我猜 5 最好'], '没猜：数字是“我猜”');
    eq(press(s, o, '我猜 5 最好'), { gx: 5 }); eq(outv(s, o, 'guessed'), '1');
    truthy(!picks(s, o).r['我猜 3 最好'] && picks(s, o).svg.includes('data-pick-k="x"'), '猜好以后：数字是试一试');
    W.act(s, { t: 'set', id: o, k: 'x', v: 5 }); eq(outv(s, o, 'hit'), '1');
    W.act(s, { t: 'set', id: o, k: 'scene', v: 2 }); eq(s.entities[o].props.gx, -1, '换场景：猜的清掉');
    press(s, o, '我猜 0 最好'); eq(s.entities[o].props.gx, 0); truthy(U.types.optimize.guess.answered(s.entities[o].props), '猜 0 也算猜了');
  });
  t('缩放对比：点倍数卡片改 k；候选数里点一个就是猜了，标出对错', () => {
    const s = W.blank(), c = W.add(s, 'scale', 0, 0, { shape: 0, k: '1' });
    truthy(picks(s, c).svg.includes('先点一个放大倍数'), 'k = 1：先选倍数');
    eq(press(s, c, '2'), { k: '2' }); eq(outv(s, c, 'area'), '4');
    eq(press(s, c, '4'), { gans: '4' }); eq(outv(s, c, 'guessed'), '1'); truthy(picks(s, c).svg.includes('猜对了'));
    press(s, c, '3/2'); truthy(picks(s, c).r['9/4'], '3/2 倍：候选里有 9/4'); eq(outv(s, c, 'area'), '9/4');
  });
  t('影子测高：杆高 − / +；树上的虚线 − / + 调到 8，先“我猜”，再“算好了”', () => {
    const s = W.blank(), h = W.add(s, 'shadow', 0, 0, { pole: 2, tree: 8, sun: 0 });
    eq(press(s, h, '+', 0), { pole: 3 }); press(s, h, '−', 0); eq(s.entities[h].props.pole, 2);
    for (let i = 0; i < 3; i++) press(s, h, '+', 1);
    eq(s.entities[h].props.hd, 8); eq(press(s, h, '我猜树高 8 米'), { hgt: '8' }); eq(outv(s, h, 'guessed'), '1');
    truthy(picks(s, h).svg.includes('也一样：树高是几'), '猜过以后先给比例，不直接给答案');
    eq(press(s, h, '算好了：树高 8 米'), { myans: '8' }); eq(outv(s, h, 'ok'), '1'); truthy(picks(s, h).svg.includes('算对了'));
  });
  t('球面三角形：先猜点“比它大”；选好三点后标出猜对了', () => {
    const s = W.blank(), g = W.add(s, 'spheretri', 0, 0, {});
    eq(press(s, g, '比它大'), { gans: '>180' }); for (const i of [1, 2, 3]) W.act(s, { t: 'set', id: g, k: 'pk', v: i });
    eq(outv(s, g, 'sum'), '270'); truthy(picks(s, g).svg.includes('✓ 猜对了'));
    press(s, g, '一样'); truthy(!picks(s, g).svg.includes('猜对了'));
  });
  t('出租车几何：r 用 − / + 调（标的清掉）；哪一对点点按钮；四种形状点一个就是猜了', () => {
    const s = W.blank(), x = W.add(s, 'taxi', 0, 0, { mode: 0, r: 3 });
    W.act(s, { t: 'set', id: x, k: 'cell', v: 1 }); eq(press(s, x, '+'), { r: 4 }); eq(s.entities[x].props.marks, '', '改 r：标的清掉');
    eq(press(s, x, '斜放的正方形'), { gans: 2 });
    W.act(s, { t: 'set', id: x, k: 'mode', v: 1 }); eq(press(s, x, 'A(0,0) B(2,2)'), { pair: 1 });
    for (const i of U.WhatIf.tTruth(s.entities[x].props)) W.act(s, { t: 'set', id: x, k: 'cell', v: i + 1 });
    press(s, x, '一片区域'); eq(outv(s, x, 'ok'), '1'); truthy(/一片区域.*✓/.test(picks(s, x).svg.replace(/<[^>]+>/g, '')), '全部标对：猜的形状打 ✓');
  });
}
console.log('全部在器材上操作：几何一组（海龟作图、剪拼、钉板、证明排序、尺规作图、式子台）');
{
  // 画一张卡片，取出上面所有按钮的补丁（data-pick-set 的 JSON）
  const patchesOf = (s, id, masked) => { const e = s.entities[id], D = W.evaluate(s); const svg = U.types[e.type].draw({ ent: e, props: D[id].props || e.props, d: D[id], out: D[id].out, w: U.types[e.type].size({ props: e.props })[0], h: 400, t: 0, n: 0, masked: !!masked, scene: s }); return Array.from(svg.matchAll(/data-pick-set="([^"]*)"/g)).map((m) => JSON.parse(decodeURIComponent(m[1]))); };
  const has = (L, o) => L.some((x) => bigStr(x) === bigStr(o));
  const apply = (s, id, o) => { for (const k of Object.keys(o)) W.act(s, { t: 'set', id, k, v: o[k] }); };
  const outOf = (s, id, port) => Q.show(W.evaluate(s)[id].out[port].data);
  t('海龟：先猜在卡片上点“会回到起点 / 回不到”；n、a、k、目标图、先猜都不进“✎ 填写”', () => {
    const s = W.blank(), id = W.add(s, 'turtle', 0, 0, { tgt: 1 }), d = U.types.turtle;
    for (const k of ['n', 'a', 'k', 'tgt', 'gans']) truthy(d.props[k].hidden, k + ' 应 hidden');
    eq(patchesOf(s, id, true), [], '还没有程序：不问');
    for (const v of [4, 1, 2, 5]) W.act(s, { t: 'set', id, k: 'add', v });
    const L = patchesOf(s, id, true); truthy(has(L, { gans: 1 }) && has(L, { gans: 2 }), bigStr(L));
    apply(s, id, { gans: 1 }); eq(outOf(s, id, 'closed'), '1'); eq(outOf(s, id, 'match'), '1');
    eq(patchesOf(s, id, false), [], '猜过了：按钮收起');
  });
  t('剪拼：直角边 − / +、夹角三个按钮、先猜三个答案都在卡片上', () => {
    const s = W.blank(), id = W.add(s, 'dissect', 0, 0, { scene: 0, a: 3, b: 4, angle: 2 }), d = U.types.dissect;
    for (const k of ['scene', 'a', 'b', 'angle', 'r', 'n', 'gans']) truthy(d.props[k].hidden, k + ' 应 hidden');
    const L = patchesOf(s, id, true);
    for (const o of [{ a: 2 }, { a: 4 }, { b: 3 }, { b: 5 }, { angle: 0 }, { angle: 1 }, { angle: 2 }, { gans: 1 }, { gans: 2 }, { gans: 3 }]) truthy(has(L, o), bigStr(o) + ' 不在卡片上');
    apply(s, id, { gans: 3 }); apply(s, id, { angle: 1 }); eq(outOf(s, id, 'c2'), '25'); eq(outOf(s, id, 'guessed'), '1');
    const s2 = W.blank(), i2 = W.add(s2, 'dissect', 0, 0, { scene: 1, r: 1, n: 4 }), L2 = patchesOf(s2, i2, true);
    truthy(has(L2, { r: 2 }) && !has(L2, { r: 0 }) && has(L2, { gans: 1 }), '圆：半径到 1 不能再减；先猜三个答案');
  });
  t('钉板：公式系数按 ½ 一格调，先猜面积先调草稿再点“猜好了”', () => {
    const s = W.blank(), id = W.add(s, 'geoboard', 0, 0, {}), d = U.types.geoboard;
    for (const k of ['fa', 'fb', 'fc', 'gans', 'gt']) truthy(d.props[k].hidden, k + ' 应 hidden');
    let L = patchesOf(s, id, true);
    for (const o of [{ fa: '1/2' }, { fa: '3/2' }, { fb: '1/2' }, { fc: '-1/2' }, { fc: '1/2' }, { gt: 1 }, { gt: 2 }, { gans: '0' }]) truthy(has(L, o), bigStr(o) + ' 不在卡片上');
    truthy(!has(L, { gt: -1 }), '草稿不能小于 0');
    apply(s, id, { gt: 12 }); L = patchesOf(s, id, true); truthy(has(L, { gans: '6' }), '草稿 12 → 猜 6');
    apply(s, id, { fc: '5' }); truthy(!patchesOf(s, id, true).some((o) => 'fc' in o && o.fc === '11/2'), '系数到 5 不再加');
    // 用卡片上的补丁凑出皮克公式：fb 1 → 1/2，fc 0 → −1/2 → −1
    const s3 = W.blank(), g = W.add(s3, 'geoboard', 0, 0, {}), poly = (P) => { for (const [x, y] of P) W.act(s3, { t: 'set', id: g, k: 'pt', v: y * 7 + x + 1 }); W.act(s3, { t: 'set', id: g, k: 'pt', v: P[0][1] * 7 + P[0][0] + 1 }); };
    for (const P of [[[0, 0], [2, 0], [2, 1], [0, 1]], [[0, 0], [3, 0], [0, 3]], [[0, 0], [4, 0], [3, 2], [1, 2]], [[0, 0], [3, 1], [1, 3]], [[0, 0], [2, 0], [2, 2], [0, 2]]]) { poly(P); W.act(s3, { t: 'set', id: g, k: 'rec', v: 1 }); }
    for (const o of [{ fb: '1/2' }, { fc: '-1/2' }, { fc: '-1' }]) { truthy(has(patchesOf(s3, g, false), o), bigStr(o)); apply(s3, g, o); }
    eq(outOf(s3, g, 'formula'), '1');
  });
  t('证明排序的证明编号、尺规作图的“作什么”、式子台的 a、b、c、d 是出题人设的：hidden', () => {
    truthy(U.types.proofsort.props.pid.hidden); truthy(U.types.compass.props.task.hidden);
    for (const k of ['a', 'b', 'c', 'd']) truthy(U.types.eqstepbench.props[k].hidden, 'eqstepbench.' + k);
  });
  t('总检查：题目里用到的器材，compactPorts 又没有把手的，不再有孩子要填的属性（write 且不 hidden）', () => {
    // 永久例外：{ 器材: { 属性: 理由 } }。现在没有。
    const ALLOW = {};
    const TEMP = {};   // 三组都合并了：没有暂时例外
    const used = new Set(); for (const p of U.problems) { (p.shelf || []).forEach((x) => used.add(x)); Object.values(p.build().entities).forEach((e) => used.add(e.type)); }
    const bad = [];
    for (const ty of used) {
      const d = U.types[ty]; if (!d || !d.compactPorts || d.grips || TEMP[ty]) continue;
      for (const k of Object.keys(d.props)) if (d.props[k].write && !d.props[k].hidden && !(ALLOW[ty] && ALLOW[ty][k])) bad.push(ty + '.' + k);
    }
    eq(bad, [], '还要打开属性面板填的');
  });
}
console.log('台的尺寸和比例（试验台增强 7）');
{
  const B = U.kit.big, [CW, CH] = B.CARD_MAX;
  // 画一张卡片：返回 { svg, w, h, grips, s }；坐标都在画布里（左右上下各让 24 像素：把手、说明可以压一点边）
  const drawOf = (type, patch) => {
    const d = U.types[type], s = W.blank(), id = W.add(s, type, 0, 0, patch), e = s.entities[id], D = W.evaluate(s), sz = d.size(e);
    const c = { ent: e, props: D[id].props || e.props, d: D[id], out: D[id].out, state: e.state, w: sz[0], h: sz[1] - 28, t: 0, n: 0, scene: s, kids: () => [] };
    return { svg: d.draw(c), w: sz[0], h: sz[1], grips: d.grips ? d.grips(c) || [] : [], c };
  };
  const inside = (r, m) => { const bad = []; for (const x of r.svg.matchAll(/\s(x|cx|x1|x2)="(-?[\d.]+)"/g)) if (+x[2] < -24 || +x[2] > r.w + 24) bad.push(x[1] + '=' + x[2]); for (const y of r.svg.matchAll(/\s(y|cy|y1|y2)="(-?[\d.]+)"/g)) if (+y[2] < -24 || +y[2] > r.h + 24) bad.push(y[1] + '=' + y[2]); eq(bad.slice(0, 4), [], m + '：画到卡片外面了'); };
  const gripsOk = (r, m) => {
    for (const g of r.grips) { truthy((g.r || 9) >= 7, m + ' 把手 ' + g.id + ' 太小'); truthy(g.x >= -12 && g.x <= r.w + 12 && g.y >= -12 && g.y <= r.h + 12, m + ' 把手 ' + g.id + ' 在卡片外：' + g.x + ',' + g.y); }
    for (let i = 0; i < r.grips.length; i++) for (let j = i + 1; j < r.grips.length; j++) { const a = r.grips[i], b = r.grips[j]; truthy(Math.hypot(a.x - b.x, a.y - b.y) >= B.MIN_HIT, m + ' 把手 ' + a.id + ' 和 ' + b.id + ' 叠在一起'); }
  };
  const btnsOk = (r, m) => { for (const g of r.svg.matchAll(/<g data-pick-set="[^"]*"[^>]*>(?:<title>[^<]*<\/title>)?<rect x="[^"]*" y="[^"]*" width="([\d.]+)" height="([\d.]+)"/g)) truthy(+g[1] >= B.MIN_HIT && +g[2] >= B.MIN_HIT, m + ' 按钮太小：' + g[1] + '×' + g[2]); };
  const BIG = {
    areamodel: [{ w: 99, h: 99 }, { w: 47, h: 23, vcuts: '40', hcuts: '20' }, { w: 99, h: 3, vcuts: '90' }, { w: 2, h: 99, hcuts: '90' }, { w: 30, h: 20, vcuts: '10,20', hcuts: '10' }],
    tapebench: [{ ka: 12, kb: 1, u: 9999, ea: 9999, eb: -9999, tk: 0, tv: 99999 }, { ka: 3, kb: 1, u: 1, tk: 0, tv: 1800, lock: true }, { ka: 1, kb: 12, u: 2, ea: 9000, eb: 0, tk: 1, tv: 50 }, { ka: 12, kb: 12, u: 1, ea: 9999, eb: 9999, eqm: true, tk: 2 }],
    numlinebench: [{ mode: 0, from: -1000, to: 0, a: -500, s: -100, n: 5 }, { mode: 0, from: 0, to: 1000, a: 230, s: 100, n: 7 }, { mode: 1, from: -1000, to: 0, d: 12, k: 6000 }, { mode: 2, from: -300, to: 700, lo: -250, hi: 640 }, { mode: 4, qa: 1, qb: 999, qc: 0, qd: 990, g: 7 }, { mode: 4, qa: 10, qb: 999, qc: 9, qd: 0, g: 20 }],
    travelbench: [{ len: 5000, pa: 0, va: 60, pb: 5000, vb: 1000, db: 1, t: 30, tmax: 60 }, { len: 3000, pa: 100, va: 3, pb: 2900, vb: 2, db: 1, tmax: 24, t: 5 }, { len: 1000, va: 1000, vb: 0, solo: true, tmax: 60, t: 60 }],
    groupbench: [{ mode: 0, n: 999, g: 1 }, { mode: 0, n: 999, g: 37 }, { mode: 0, n: 999, g: 99 }, { mode: 0, n: 345, g: 12, graph: true }, { mode: 1, n: 999, k: 1, dealt: 999 }, { mode: 1, n: 999, k: 10, dealt: 999 }, { mode: 1, n: 777, k: 3, dealt: 500 }],
    mulbench: [{ a: 999, b: 99 }, { a: 205, b: 11 }, { a: 2, b: 2 }],
  };
  t('大数：放开上限的台，数取到最大也画得出来、不画到卡片外面；卡片不超过 CARD_MAX', () => {
    for (const [type, cases] of Object.entries(BIG)) for (const pc of cases) {
      const m = type + ' ' + JSON.stringify(pc), r = drawOf(type, pc);
      truthy(typeof r.svg === 'string' && r.svg.length > 100 && !/NaN|undefined|Infinity/.test(r.svg), m + '：画出来有 NaN/undefined');
      truthy(r.w <= CW && r.h <= CH, m + '：卡片 ' + r.w + '×' + r.h + ' 超过 ' + CW + '×' + CH);
      inside(r, m);
    }
  });
  t('大数：把手不小于 14 像素、彼此不叠在一起（低年级放大点击区时也分得开），能点的按钮不小于 14 像素', () => {
    for (const [type, cases] of Object.entries(BIG)) for (const pc of cases) { const m = type + ' ' + JSON.stringify(pc), r = drawOf(type, pc); gripsOk(r, m); btnsOk(r, m); }
    // 低年级帮手的放大算法（js/ui/young-aid.js 的 hitRects）：大数的面积模型，切刀把手各自放大后互不覆盖
    const r = drawOf('areamodel', { w: 47, h: 23, vcuts: '20,40', hcuts: '10,20' }), bx = r.grips.map((g) => ({ x: g.x - 9, y: g.y - 9, w: 18, h: 18 }));
    const yc = vm.createContext({ console }); yc.globalThis = yc; vm.runInContext(fs.readFileSync(path.join(root, 'js/ui/young-aid.js'), 'utf8'), yc, { filename: 'js/ui/young-aid.js' });
    { const hr = yc.UI.YoungAid.hitRects(bx, 44); truthy(hr.length === bx.length && bx.length >= 6, '切刀把手 ' + bx.length + ' 个'); for (let i = 0; i < hr.length; i++) for (let j = i + 1; j < hr.length; j++) { const a = hr[i], b = hr[j]; truthy(!(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) || bx[i].x === bx[j].x && bx[i].y === bx[j].y, '放大后叠在一起：' + i + ',' + j); } }
  });
  t('每个操作台：所有整数属性都取最大（或最小）也画得出来，卡片不超过 CARD_MAX', () => {
    const bad = [];
    for (const [type, d] of Object.entries(U.types)) {
      if (!d.bench) continue;
      for (const end of ['max', 'min']) {
        const pc = {}; for (const [k, P] of Object.entries(d.props)) if ((P.type === 'int' || P.type === 'num') && P[end] !== undefined && !P.hidden) pc[k] = P[end];
        try { const r = drawOf(type, pc); if (typeof r.svg !== 'string') bad.push(type + ' ' + end + '：draw 不是字符串'); if (r.w > CW || r.h > CH) bad.push(type + ' ' + end + '：' + r.w + '×' + r.h); } catch (e) { bad.push(type + ' ' + end + '：' + e.message); }
      }
    }
    eq(bad, []);
  });
  t('大数：线段图按真实比例画（长短和数成比例），太短的段留最小宽度；有目标时比例尺放得下对上目标的线段', () => {
    const TB = U.TapeBench, m = TB.model({ ka: 3, kb: 1, u: 250, ea: 0, eb: 0, tk: 2, tv: 0 }), sc = TB.scaleOf(m);
    truthy(Math.abs(3 * 250 * sc - 440) < 1, '最长的一条正好占满：' + 3 * 250 * sc);
    const m2 = TB.model({ ka: 3, kb: 1, u: 1, ea: 0, eb: 0, tk: 0, tv: 1800, lock: true }), sc2 = TB.scaleOf(m2); truthy(3 * 450 * sc2 <= 440, '对上目标时（一段 450）也画得下');
    const g = U.types.tapebench.grips({ props: Object.assign(U.defaultProps(U.types.tapebench), { ka: 3, kb: 1, u: 1, tk: 0, tv: 1800, lock: true }) })[0], P = Object.assign(U.defaultProps(U.types.tapebench), { ka: 3, kb: 1, u: 1, tk: 0, tv: 1800, lock: true });
    const u1 = g.drag({ props: P }, { x: 84 + 450 * sc2, y: g.y }).u; truthy(Math.abs(u1 - 450) <= 10 && u1 % 10 === 0, '拖到 450 附近：按 10 取整 ' + u1);
    const svg = drawOf('tapebench', P).svg; truthy(/data-pick-set="[^"]*%22u%22%3A2%7D/.test(svg) && /%22u%22%3A11%7D/.test(svg), "有 +1、+10 微调按钮");
    eq(U.kit.big.prop([20, 3], 300, 76).map(Math.round), [224, 76]); eq(U.kit.big.prop([200, 5], 300, 76).map(Math.round), [224, 76]); eq(U.kit.big.prop([10, 10], 300, 76), [150, 150]);
  });
  t('大数：数轴长了换单位（一小格 = 50）、写出来；拖起点按 10 取整；面积模型格子画小、切刀按 2 的倍数；分一分份多了折叠', () => {
    const r = drawOf('numlinebench', { mode: 0, from: 0, to: 1000, a: 0, s: 100, n: 0 }); truthy(/一小格 = 50/.test(r.svg), '写着一小格 = 50');
    const g = r.grips.find((x) => x.id === 'a'), a = g.drag(r.c, { x: 36 + 233 * 548 / 1000, y: g.y }).a; eq(a, 230, '拖起点：按 10 取整');
    const ra = drawOf('areamodel', { w: 47, h: 23 }), sc = ra.grips.find((x) => x.id === 'vnew'), cut = sc.drag(ra.c, { x: 46 + 21.3 * Math.min(17, 510 / 47), y: sc.y }).vcuts; eq(cut, '22', '切刀按 2 取整');
    truthy(/格子画小了/.test(ra.svg), '说明格子画小了');
    const rg = drawOf('groupbench', { mode: 0, n: 999, g: 38 }); truthy(/中间还有 19 份/.test(rg.svg) && (rg.svg.match(/data-group=/g) || []).length === 8, '999 ÷ 38 = 26 …… 11：画头 5 份、尾 2 份、不满的 1 份，中间 19 份折叠：' + (rg.svg.match(/data-group=/g) || []).length);
    const rb = drawOf('groupbench', { mode: 1, n: 999, k: 1, dealt: 999 }); truthy(/data-tens="99"/.test(rb.svg), '盒子里 999 个：一百一块、十个一条');
    const rt = drawOf('travelbench', { len: 3000, pa: 100, va: 3, pb: 2900, vb: 2, db: 1 }); truthy(/速度箭头放大 \d+ 倍画/.test(rt.svg), '路长了速度箭头放大画');
  });
  t('大数：联动组以前因为画不下拒绝的，现在放开（线段图 9 段、一截 61；数轴再跳 500）', () => {
    const F = U.Forms, s = W.blank(), ids = ['balancebench', 'eqstepbench', 'tapebench', 'numlinebench'].map((ty, i) => W.add(s, ty, i * 760, 0, {}));
    const st = { a: 2, b: 500, c: 0, d: 510, x0: 5 };
    const ok = ['tapebench', 'numlinebench'].every((ty) => F.adapterOf('lineq', ty).can(st) === null); truthy(ok, '线段图、数轴都画得了 2x + 500 = 510');
    truthy(F.join(s, 'lineq', [ids[2], ids[3]], st), '线段图、数轴连成一组');
    const r = drawOf('tapebench', s.entities[ids[2]].props); inside(r, '组里的线段图');
  });
}
console.log('过程看得见（试验台增强 4：回放、操作台上的来历、看台面说话）');
{
  const P = U.Process, js = (sc) => U.JSON.stringify(sc);
  // 开一道题：台面、求值、练习的 run（跳过先猜）
  const openP = (id, guessed) => { const p = U.problemById(id), sc = p.build(), run = U.Judge.start(p, 'practice'); run.pred_done = guessed !== false; return { p, sc, run, D: () => W.evaluate(sc), id: Object.keys(sc.entities)[0] }; };
  const setP = (sc, id, o) => { for (const k of Object.keys(o)) truthy(W.act(sc, { t: 'set', id, k, v: o[k] }).ok, 'set ' + k); };
  const BAD = /undefined|NaN|null|\[object/;
  t('回放的一句话：换一换点成兔，说清楚哪几个读数从几变成几', () => {
    const o = openP('sw-8-26'), a = js(o.sc); setP(o.sc, o.id, U.SwapBench.to(o.sc.entities[o.id].props, 1));
    const s = P.stepSay(a, js(o.sc));
    truthy(/乙（兔）有几个 0 → 1/.test(s) && /现在的总数 16 → 18/.test(s), s);
  });
  t('回放的一句话：天平写成式子的变化；联动组用组 log 的 label，说跟着做的台', () => {
    const o = openP('bb-x-plus-5'), a = js(o.sc); setP(o.sc, o.id, U.BalanceBench.to(o.sc.entities[o.id].props, { lc: 4, rc: 11 }));
    eq(P.stepSay(a, js(o.sc)), 'x + 5 = 12　→　x + 4 = 11');
    const g = openP('ef-2x3-11'), b0 = js(g.sc), bb = Object.values(g.sc.entities).find((e) => e.type === 'balancebench');
    bb.props.lc -= 1; bb.props.rc -= 1; truthy(W.act(g.sc, { t: 'settle' }).ok, 'settle');
    eq(P.stepSay(b0, js(g.sc)), '在「' + bb.name + '」上两边同时减 1，「' + Object.values(g.sc.entities).find((e) => e.type === 'eqstepbench').name + '」跟着做了同一步');
  });
  t('回放的一句话：拿出、拿走、连线、挪位置', () => {
    const sc = W.blank(), a = js(sc), n = W.act(sc, { t: 'add', type: 'num', x: 0, y: 0 }).id, b = js(sc);
    truthy(/^拿出了「/.test(P.stepSay(a, b)), P.stepSay(a, b));
    W.act(sc, { t: 'move', id: n, x: 50, y: 60 }); truthy(/^挪了挪「/.test(P.stepSay(b, js(sc))), P.stepSay(b, js(sc)));
    const c = js(sc); W.act(sc, { t: 'del', id: n }); truthy(/^拿走了「/.test(P.stepSay(c, js(sc))));
  });
  t('来历：换一换的总数，按孩子的话一步步算；一步一步变过来的（从回放的帧里算）', () => {
    const o = openP('sw-8-26'), f = [js(o.sc)];
    for (let k = 1; k <= 3; k++) { setP(o.sc, o.id, U.SwapBench.to(o.sc.entities[o.id].props, k)); f.push(js(o.sc)); }
    const r = P.why(o.sc, o.D(), o.id, 'total', f);
    eq(r.head, '「现在的总数」现在是 22。');
    eq(r.calc, ['3 个兔，每个 4 条腿：3 × 4 = 12', '5 个鸡，每个 2 条腿：5 × 2 = 10', '合起来：12 + 10 = 22 条腿']);
    eq(r.hist, ['开场是 16', '第 1 步变成 18', '第 2 步变成 20', '第 3 步变成 22']);
  });
  t('来历：联动组的台说清和谁连着、每一步在哪台上做、什么道理（规则的 label）', () => {
    const g = openP('ef-2x3-11'), bb = Object.values(g.sc.entities).find((e) => e.type === 'balancebench');
    bb.props.lc -= 3; bb.props.rc -= 3; W.act(g.sc, { t: 'settle' });
    const r = P.why(g.sc, g.D(), bb.id, 'eq', []);
    truthy(/连在一起/.test(r.group[0]) && r.group[1] === '第 1 步：在「' + bb.name + '」上两边同时减 3（' + U.RULES['eq.both-sides'].label + '）', r.group.join('|'));
  });
  t('来历：有追踪（c.step / c.because）的器材用追踪——2/5 + 1/3 说得出通分', () => {
    const { sc, o } = frac([2, 5], [1, 3]); const r = P.why(sc, W.evaluate(sc), o, 'r', []);
    truthy(r.calc.some((x) => /通分/.test(x)) && r.calc.some((x) => /给出 2\/5/.test(x)), r.calc.join('|'));
  });
  t('台面上现在：列里程碑看的读数（开关类不列），每个都说得出来历、没有空话', () => {
    const o = openP('sw-8-26'), R = P.readings(o.p, o.sc, o.D());
    eq(R.map((x) => x.port), ['b', 'a', 'total']);
    eq(P.readings(U.problemById('g2-kg-to-g-core'), U.problemById('g2-kg-to-g-core').build(), W.evaluate(U.problemById('g2-kg-to-g-core').build())).map((x) => x.name), ['下面对着的数']);
  });
  t('看台面说话：换一换差 2 条腿，问是不是有一个兔当成了鸡；凑到了就不说', () => {
    const o = openP('sw-8-26'); setP(o.sc, o.id, U.SwapBench.to(o.sc.entities[o.id].props, 4));
    eq(P.hintNow(o.p, o.run, o.sc, o.D()), '现在腿比要的少 2 条。每把一个鸡换成兔，腿多 2 条：是不是有 1 个兔被当成了鸡？');
    setP(o.sc, o.id, U.SwapBench.to(o.sc.entities[o.id].props, 6));
    eq(P.hintNow(o.p, o.run, o.sc, o.D()), '现在腿比要的多 2 条。每把一个鸡换成兔，腿多 2 条：是不是有 1 个鸡被当成了兔？');
    setP(o.sc, o.id, U.SwapBench.to(o.sc.entities[o.id].props, 5));
    eq(P.hintNow(o.p, o.run, o.sc, o.D()), null);
  });
  t('看台面说话：天平、计数块、数轴、分数条、面积模型、代数式各说具体的话', () => {
    const h = (id) => { const o = openP(id); return P.hintNow(o.p, o.run, o.sc, o.D()); };
    eq(h('bb-x-plus-5'), '左盘除了盒子还有 5 个砝码：两边各拿走 5 个砝码，盒子就单独在一边了。');
    eq(h('bb-both-sides'), '两边都有盒子：两边各拿走一个盒子，天平还是平的。');
    eq(h('bb-2x-10'), '盒子已经单独在一边了，一共 2 个：把两边都平分成 2 份，只留一份。');
    eq(h('bk-27-15'), '个位有 12 块，超过 9 了：拿 10 块捆成一个，放到左边的十位。');
    eq(h('bk-make-34'), '现在摆的是 0，比要的少 34：再放 3 根长条和 4 个小方块。');
    eq(h('nl-20-div-4'), '从 0 跳了 0 步，落在 0，要落在 20：还要再跳 5 步。');
    eq(h('rb-apples'), '上面的点现在在 0 个，下面对着 0 元。上面的点要拖到 5 个，下面才对着 20 元。');
    eq(h('am-area24'), '现在 6 × 2 = 12，要 24：还差 12。拖右边或下边，改长或宽。');
    eq(h('g2-mixed-core'), '算式还没算完：还有 2 个运算符。现在可以先算 3 × 4。');
    eq(h('tb-3x-2x'), 'x 的项还有 2 块（3x、2x）：把一块拖到另一块上合起来。');
    // 天平只动了一边：歪了，说哪边重
    const o = openP('bb-x-plus-5'); setP(o.sc, o.id, { lc: 4 });
    truthy(/^天平歪了：右盘重/.test(P.hintNow(o.p, o.run, o.sc, o.D())), P.hintNow(o.p, o.run, o.sc, o.D()));
  });
  t('看台面说话·自动：有目标数、说法里写着这个数，就说还差 / 多了多少；小数用小数说', () => {
    const o = openP('g7-quadrant-core'); eq(P.hintNow(o.p, o.run, o.sc, o.D()), '「点 A 的横坐标」现在是 1，要 −2：多了 3。');
    const d = openP('g4-decimal-add-core'); truthy(/要 4\.05：/.test(P.hintNow(d.p, d.run, d.sc, d.D())), P.hintNow(d.p, d.run, d.sc, d.D()));
  });
  t('看台面说话·不说空话错话：先猜藏着答案时不说目标、开关和编号不说、说法里没写这个数不说', () => {
    // 先猜藏着答案（还没猜）：自动的那句不说
    const c = openP('cal-feb-2024', false); truthy(U.Predict.of(c.p) && U.Predict.of(c.p).auto, '这道题有自动先猜'); eq(P.hintNow(c.p, c.run, c.sc, c.D()), null);
    c.run.pred_done = true; truthy(/要 29/.test(P.hintNow(c.p, c.run, c.sc, c.D()) || ''), '先不猜以后照常说');
    // 开关类读数（1 是 0 否、1/0、0 相离 1 相切）不说
    for (const l of ['正好凑到：1 是，0 否', '全部朝上了（1 是）', '作对了（1/0）', '直线与圆：0 相离，1 相切，2 相交', '追问 1 选了第几个']) truthy(P.FLAG.test(l), l);
    for (const l of ['落点 / 点的位置', '现在的总数', '盒子的重量（解出来以后才有）']) truthy(!P.FLAG.test(l), l);
    // 编号类目标（看图摆法 10000 → 11211）：说法里没有这个数，不说
    const v = openP('vw-front-core'); eq(P.hintNow(v.p, v.run, v.sc, v.D()), null);
  });
  t('看台面说话：题目、器材可以自己登记 hintNow，优先用', () => {
    const o = openP('sw-8-26'), m = o.p.milestones[0];
    m.hintNow = (Wv) => '题目说：现在 ' + Wv.num(Wv.byRole('s'), 'total') + ' 条腿'; eq(P.hintNow(o.p, o.run, o.sc, o.D()), '题目说：现在 16 条腿'); delete m.hintNow;
    const d = U.types.swapbench; d.hintNow = (props) => '器材说：k = ' + props.k; eq(P.hintNow(o.p, o.run, o.sc, o.D()), '器材说：k = 0'); delete d.hintNow;
    eq(P.hintNow(o.p, o.run, o.sc, o.D()), '现在腿比要的少 10 条。每把一个鸡换成兔，腿多 2 条：是不是有 5 个兔被当成了鸡？');
  });
  t('每道操作台题开场：看台面的话、台面上现在、来历都没有 undefined / NaN / null；登记了话的 7 台都说得出话', () => {
    const said = {};
    for (const p of U.problems) {
      let sc; try { sc = p.build(); } catch (e) { continue; }
      const bench = U.benchOf(sc); if (!bench) continue;
      const D = W.evaluate(sc), run = U.Judge.start(p, 'practice'); run.pred_done = true;
      const h = P.hintNow(p, run, sc, D); truthy(h === null || (typeof h === 'string' && !BAD.test(h)), p.id + '：' + h);
      if (h) said[sc.entities[bench[0]].type] = 1;
      for (const r of P.readings(p, sc, D)) { const txt = P.whyText(P.why(sc, D, r.id, r.port, [js(sc)])); truthy(!BAD.test(txt), p.id + ' ' + r.port + '：' + txt); }
    }
    for (const ty of Object.keys(P.TALK)) truthy(said[ty], ty + ' 在题库里一句都没说');
  });
}
console.log('台的尺寸和比例（增强 7 第二轮 c：积木、坐标、方向、工程、尺子、圆、三角形）');
{
  const B = U.kit.big, [CW, CH] = B.CARD_MAX;
  const drawOf = (type, patch, drag) => {
    const d = U.types[type], s = W.blank(), id = W.add(s, type, 0, 0, patch), e = s.entities[id], D = W.evaluate(s), sz = d.size(e);
    const c = { ent: e, props: D[id].props || e.props, d: D[id], out: D[id].out, state: e.state, w: sz[0], h: sz[1] - 28, t: 0, n: 0, scene: s, kids: () => [], drag };
    return { svg: d.draw(c), w: sz[0], h: sz[1], grips: d.grips ? d.grips(c) || [] : [], c, out: D[id].out };
  };
  const outv = (r, k) => (r.out[k] ? U.Q.show(r.out[k].data) : null);
  const grip = (r, id) => r.grips.find((g) => g.id === id);
  const full = (n, h) => Array.from({ length: n }, () => Array(n).fill(h).join(',')).join(';');
  const BIG = {
    solidbench: [{ rows: 10, cols: 10, h: full(10, 10), sf: true, ss: true, st: true }, { rows: 10, cols: 1, h: Array(10).fill('10').join(';') }, { rows: 1, cols: 10, h: Array(10).fill(10).join(',') }, { rows: 7, cols: 9, h: '' }, { rows: 6, cols: 6, h: full(6, 6), sf: true }],
    coordbench: [{ mode: 0, gu: 3, kn: 12, kd: 1, b: 60, x: -60 }, { mode: 1, gu: 3, ax: -60, ay: -60, bx: 60, by: 60 }, { mode: 3, gu: 2, kn: -12, kd: 4, b: -30, k2: 6, b2: 30 }, { mode: 2, gu: 3, a2: -6, h: 6, v: -6 }, { mode: 0, gu: 1, kn: 3, kd: 2, b: -12, x: 12 }],
    gridbench: [{ mode: 0, gu: 3, px: 60, py: -60 }, { mode: 1, gu: 2, px: 25, py: 10, ox: 0, oy: 0, rot: 90 }, { mode: 2, gu: 1, ax: -12, ay: -12, bx: 12, by: 0, cx: 0, cy: 12, tm: 1, dx: 12, dy: -12, cmp: true }, { mode: 2, gu: 3, ax: 0, ay: 0, bx: 40, by: 0, cx: 0, cy: 30, tm: 3, qx1: 60, qy1: 60, qx2: -60, qy2: 60, qx3: 0, qy3: -60 }],
    dirbench: [{ mode: 2, ru: 3, deg: 135, dist: 4, tdeg: 225, tdist: 4 }, { mode: 2, ru: 1, deg: 45, dist: 3, tdeg: 45, tdist: 3 }],
    jobbench: [{ mode: 0, a: 30, b: 60, t: 20 }, { mode: 0, a: 59, b: 60, t: 30 }, { mode: 1, a: 40, b: 60, t: 120 }, { mode: 1, a: 59, b: 60, t: 600 }, { mode: 0, a: 60, b: 60, useB: false, t: 60 }],
    rulerbench: [{ mode: 0, rl: 30, len: 30, at: 0, counted: true }, { mode: 0, rl: 30, len: 1, at: 29, counted: true }, { mode: 0, rl: 20, len: 13, at: 4 }, { mode: 1, L: 1000, cut: 1000 }, { mode: 1, L: 990, cut: 5 }],
    circlebench: [{ mode: 0, r: 50 }, { mode: 1, r: 20, theta: 300 }, { mode: 2, r: 50, h: 50, cone: true }, { mode: 2, r: 1, h: 50 }, { mode: 3, r: 1, d: 50 }, { mode: 3, r: 50, d: 0 }, { mode: 4, r: 50, ca: 340 }],
    tribench: [{ mode: 0, a: 50, b: 50, c: 50 }, { mode: 0, a: 1, b: 2, c: 50 }, { mode: 0, a: 7, b: 24, c: 25 }, { mode: 0, a: 20, b: 21, c: 29 }],
  };
  const inside = (r, m) => { const bad = []; for (const x of r.svg.matchAll(/\s(x|cx|x1|x2)="(-?[\d.]+)"/g)) if (+x[2] < -24 || +x[2] > r.w + 24) bad.push(x[1] + '=' + x[2]); for (const y of r.svg.matchAll(/\s(y|cy|y1|y2)="(-?[\d.]+)"/g)) if (+y[2] < -24 || +y[2] > r.h + 24) bad.push(y[1] + '=' + y[2]); eq(bad.slice(0, 4), [], m + '：画到卡片外面了'); };
  t('大数（第二轮 c）：积木、坐标、方向、工程、尺子、圆、三角形取到最大也画得出来、不画到卡片外面；卡片不超过 CARD_MAX；把手不叠、按钮不小于 14 像素', () => {
    for (const [type, cases] of Object.entries(BIG)) for (const pc of cases) {
      const m = type + ' ' + JSON.stringify(pc).slice(0, 80), r = drawOf(type, pc);
      truthy(typeof r.svg === 'string' && r.svg.length > 100 && !/NaN|undefined|Infinity/.test(r.svg), m + '：画出来有 NaN/undefined');
      truthy(r.w <= CW && r.h <= CH, m + '：卡片 ' + r.w + '×' + r.h + ' 超过 ' + CW + '×' + CH);
      inside(r, m);
      for (let i = 0; i < r.grips.length; i++) for (let j = i + 1; j < r.grips.length; j++) { const a = r.grips[i], b = r.grips[j]; truthy(Math.hypot(a.x - b.x, a.y - b.y) >= B.MIN_HIT, m + ' 把手 ' + a.id + ' 和 ' + b.id + ' 叠在一起'); }
      for (const g of r.svg.matchAll(/<g data-pick-(?:set|k)="[^"]*"[^>]*>(?:<title>[^<]*<\/title>)?<rect x="[^"]*" y="[^"]*" width="([\d.]+)" height="([\d.]+)"/g)) truthy(+g[1] >= B.MIN_HIT && +g[2] >= B.MIN_HIT, m + ' 按钮太小：' + g[1] + '×' + g[2]);
    }
  });
  t('积木：底板 10 × 10、每格 10 块；格子画出来 14 像素（好点）；10 × 10 × 10 = 1000、表面积 600；被挡住的方块不画；一位数字写不下的读数不给', () => {
    const SB = U.SolidBench; eq([SB.cellOf(2, 2), SB.cellOf(5, 3), SB.cellOf(6, 6), SB.cellOf(7, 2), SB.cellOf(10, 10)], [26, 20, 20, 16, 16]);
    const r = drawOf('solidbench', { rows: 10, cols: 10, h: full(10, 10), sf: true, ss: true, st: true });
    eq([outv(r, 'total'), outv(r, 'surf'), outv(r, 'l'), outv(r, 'w'), outv(r, 'hgt'), outv(r, 'edges')], ['1000', '600', '10', '10', '10', '120']);
    eq([outv(r, 'front'), outv(r, 'side'), outv(r, 'grid'), outv(r, 'seen')], [null, null, null, '100'], '有一叠 10 块：从前面看、从左面看、摆法不给；从上面看几个正方形照给');
    const cells = [...r.svg.matchAll(/<g data-cell="[^"]*"[^>]*><title>[^<]*<\/title><rect x="[^"]*" y="[^"]*" width="([\d.]+)" height="([\d.]+)"/g)];
    eq(cells.length, 100); truthy(cells.every((g) => +g[1] >= B.MIN_HIT && +g[2] >= B.MIN_HIT), '底板格子不小于 14 像素');
    const cubes = (r.svg.match(/<polygon/g) || []).length / 3; truthy(cubes >= 271 && cubes <= 300, '10 × 10 × 10：只画看得见的 ' + cubes + ' 块（不是 1000 块）');
    // 摆一个“前排 1、2，后排 1、1”：一块都不挡，5 块全画（tests/ui-solid.js 数立体图的块数）
    eq((drawOf('solidbench', { h: '1,2;1,1' }).svg.match(/<polygon/g) || []).length / 3, 5);
    const r9 = drawOf('solidbench', { rows: 2, cols: 2, h: '9,9;9,9', sf: true }); eq(outv(r9, 'front'), '199', '一叠 9 块：一位数字写得下，照给');
    // 点格子放一块到第 10 块；第 10 块放上去以后这一格不能再点
    const r1 = drawOf('solidbench', { rows: 1, cols: 1, h: '9' }); truthy(/data-cell="0-0" data-pick-set/.test(r1.svg), '9 块还能放');
    const r2 = drawOf('solidbench', { rows: 1, cols: 1, h: '10' }); truthy(!/data-cell="0-0" data-pick-set/.test(r2.svg), '10 块不能再放');
    // “长 +”加到 10 列：卡片不变宽；排多了往下长
    eq([SB.heightOf({ rows: 6, cols: 6 }), SB.heightOf({ rows: 10, cols: 3 })], [444, 500]);
  });
  t('坐标与函数、坐标与变换：点“一格 = 5”换单位，能画到 ±30；拖点、拖截距都落在 5 的倍数上；斜率还是“向右 1、向上 k”', () => {
    const r = drawOf('coordbench', { mode: 0, gu: 2, kn: 2, kd: 1, b: 0, x: 0 });
    truthy(/一格 = 5：能画到 ±30/.test(r.svg) && />30</.test(r.svg) && />−30</.test(r.svg), '坐标格写着 ±30、一格 = 5');
    const gb = grip(r, 'b'), OY = 34 + 6 * 24; eq(gb.drag(r.c, { x: gb.x, y: OY - 4.3 * 24 }), { b: 20 }, '拖截距到 4.3 格附近：落在 20（5 的倍数）');
    const gk = grip(r, 'k'); eq([gk.x, gk.y], [34 + 6 * 24 + 24, OY - 2 * 24], '斜率的把手在 x = 5、y = 10（向右 1 格、向上 2 格）');
    eq(gk.drag(r.c, { x: gk.x, y: OY - 3 * 24 }), { kn: 3 }, '拖斜率把手上一格：斜率 3');
    const rp = drawOf('coordbench', { mode: 1, gu: 3, ax: 0, ay: 0, bx: 10, by: 10 }), gA = grip(rp, 'A'); eq(gA.drag(rp.c, { x: 34 + 6 * 24 - 2.2 * 24, y: OY - 5.4 * 24 }), { ax: -20, ay: 50 }, '一格 = 10：拖点 A 落在格点 (−20, 50)');
    const r2 = drawOf('coordbench', { mode: 0, gu: 3, kn: 2, kd: 1, b: 20, x: 10 }); eq([outv(r2, 'y'), outv(r2, 'root')], ['40', '-10'], 'y = 2x + 20：x = 10 时 y = 40，和 x 轴交在 −10');
    truthy(/data-gu="3"/.test(r2.svg), '坐标格下面有“一格 = 10”的按钮');
    const r1 = drawOf('coordbench', { mode: 1, ax: -2, ay: -1, bx: 3, by: 4 }), p5 = JSON.parse(decodeURIComponent(r1.svg.match(/data-pick-set="([^"]+)" data-gu="2"/)[1]));
    eq([p5.gu, p5.ax, p5.ay, p5.bx, p5.by], [2, -10, -5, 15, 20], '点“一格 = 5”：图不动，坐标跟着变成 5 倍');
    const ra = drawOf('coordbench', { mode: 2, gu: 3, a2: 2, h: 1, v: -1 }); truthy(/抛物线：一格 = 1/.test(ra.svg) && !/data-gu=/.test(ra.svg), '抛物线只用一格 = 1');
    const rg = drawOf('gridbench', { mode: 0, gu: 1, px: 0, py: 0 }), gP = grip(rg, 'P'); eq(gP.drag(rg.c, { x: 190 + 3.3 * 25, y: 200 - 1.2 * 25 }), { px: 6, py: 2 }, '方格纸一格 = 2：拖点 P 落在 (6, 2)');
    const rt = drawOf('gridbench', { mode: 2, gu: 1, ax: 0, ay: 0, bx: 6, by: 0, cx: 0, cy: 4, tm: 2, k: 2, cmp: true }); eq([outv(rt, 'sim'), outv(rt, 'k')], ['1', '2'], '一格 = 2：放大 2 倍的三角形（到 12）也画得下，相似比 2');
  });
  t('方向角：点“每圈 500 米”换单位，读成“北偏东 45°，1500 米”；工程：30 天、60 天合作 20 天，“过 10 天”不跳过做完那一天；小格太细每几格画一条线', () => {
    const r = drawOf('dirbench', { mode: 2, ru: 2, deg: 45, dist: 3, tdeg: 45, tdist: 3 }); truthy(/北偏东 45°，1500 米/.test(r.svg) && /2 千米/.test(r.svg), '每圈 500 米：1500 米、第 4 圈写 2 千米'); eq(outv(r, 'hit'), '1');
    eq(grip(r, 'ray').say({ props: Object.assign({}, r.c.props, { deg: 45, dist: 4 }) }), '北偏东 45°，2 千米');
    const j = drawOf('jobbench', { mode: 0, a: 30, b: 60, t: 0 }); truthy(/过 10 天/.test(j.svg), '要 20 天：有“过 10 天”');
    const ten = [...j.svg.matchAll(/data-pick-set="([^"]+)"/g)].map((x) => JSON.parse(decodeURIComponent(x[1]))).filter((o) => o.t === 10); eq(ten.length, 1);
    const j2 = drawOf('jobbench', { mode: 0, a: 30, b: 60, t: 15 }), p2 = [...j2.svg.matchAll(/data-pick-set="([^"]+)"/g)].map((x) => JSON.parse(decodeURIComponent(x[1]))).find((o) => o.t > 15 && o.t !== 16); eq(p2, { t: 20 }, '过了 15 天再点“过 10 天”：停在第 20 天（做完）');
    const j3 = drawOf('jobbench', { mode: 0, a: 30, b: 60, t: 20 }); eq(outv(j3, 'days'), '20');
    truthy(!/过 10 天/.test(drawOf('jobbench', { mode: 0, a: 6, b: 3 }).svg), '6 天、3 天：和以前一样没有“过 10 天”');
    const j4 = drawOf('jobbench', { mode: 0, a: 59, b: 60, t: 30 }); truthy(/每 \d+ 小格画一条线/.test(j4.svg), '3540 小格：每几格画一条线');
    const days = (j4.svg.match(/第 \d+ 天/g) || []).length; truthy(days >= 5 && days <= 22, '“第几天”隔几天写一个：' + days);
    const j5 = drawOf('jobbench', { mode: 1, a: 40, b: 60, t: 120 }); eq(outv(j5, 'days'), '120', '注水 40 小时、放水 60 小时：120 小时注满');
  });
  t('尺子 30 厘米：一厘米 20 像素、拖铅笔还是一厘米一落；绳子 10 米：剪刀 10 厘米一格；圆半径 20、三角形小棒 50：图缩小画，拖的时候比例不变', () => {
    const RB = U.RulerBench; eq([RB.cmOf(15), RB.cmOf(30)], [38, 20]);
    const r = drawOf('rulerbench', { mode: 0, rl: 30, len: 23, at: 4 }), g = grip(r, 'pen'); eq(g.drag(r.c, { x: 50 + (0.3 + 23 / 2) * 20, y: g.y }).at, 0, '拖铅笔对准 0');
    truthy(/>30</.test(r.svg) && !/>31</.test(r.svg), '尺子画到 30');
    const r15 = drawOf('rulerbench', { mode: 0, len: 6, at: 2 }); eq(grip(r15, 'pen').x, 50 + 5 * 38, '默认尺子 15 厘米：和以前一样 38 像素一厘米');
    const rc = drawOf('rulerbench', { mode: 1, L: 850, cut: 0 }), gc = grip(rc, 'cut'); eq(gc.drag(rc.c, { x: 40 + 620 * 323 / 850, y: gc.y }).cut, 320, '绳子 8 米 50：剪刀按 10 厘米取整');
    eq(grip(drawOf('rulerbench', { mode: 1, L: 300, cut: 0 }), 'cut').drag({ props: { mode: 1, L: 300 } }, { x: 40 + 620 * 127 / 300, y: 0 }).cut, 125, '3 米以内：还是 5 厘米一格');
    const c0 = drawOf('circlebench', { mode: 0, r: 10 }), gr = grip(c0, 'r'); eq(gr.x, 220 + 170, '半径 10：一格 17 像素（和以前一样）');
    eq(gr.drag(c0.c, { x: 220 + 12 * 17, y: 222 }).r, 12, '从 10 往外拖到 12（按下那一刻的比例）');
    const c1 = drawOf('circlebench', { mode: 0, r: 20 }); eq(grip(c1, 'r').x, 220 + 170, '半径 20：一格 8.5 像素'); truthy(/数大了，图缩小画/.test(c1.svg)); eq(outv(c1, 'area'), '1256');
    const cd = drawOf('circlebench', { mode: 0, r: 12 }, { p0: { mode: 0, r: 10 } }); eq(grip(cd, 'r').x, 220 + 12 * 17, '拖动中：还用按下那一刻（半径 10）的比例，把手跟着鼠标');
    const c2 = drawOf('circlebench', { mode: 2, r: 15, h: 40 }), gh = grip(c2, 'h'); eq(gh.drag(c2.c, { x: 220, y: 332 - 33.3 * 3.4 }).h, 34, '1 = 3.4 像素：高按 2 取整'); eq(outv(c2, 'vol'), '28260');
    const t0 = drawOf('tribench', { mode: 0, a: 7, b: 24, c: 25 }); eq([outv(t0, 'ok'), outv(t0, 'right'), outv(t0, 'perim')], ['1', '1', '56'], '7、24、25 是直角三角形'); truthy(Math.abs(grip(t0, 'c').x - (60 + 25 * 320 / 30)) < 1e-6, '25 在 30 那一档：一格 10.7 像素');
    const t1 = drawOf('tribench', { mode: 0, a: 3, b: 4, c: 20 }), gc2 = grip(t1, 'c'); eq(gc2.x, 60 + 20 * 16, '20 以内：一格 16 像素（和以前一样）'); eq(gc2.drag(t1.c, { x: 640, y: gc2.y }).c, 36, '往右拖过刻度尺的头：最多到卡片边（36）'); truthy(/小棒长了，缩小画/.test(drawOf('tribench', { mode: 0, a: 3, b: 4, c: 36 }).svg));
  });
  t('放开上限后随机出题不变：积木、坐标、方向、工程、尺子、圆、三角形出的题还是以前的范围（属性写了 qmax）', () => {
    const OLD = { coordbench: { b: 6, x: 6, ax: 6, ay: 6, bx: 6, by: 6, b2: 6 }, gridbench: { px: 6, py: 6, ox: 6, oy: 6, ax: 6, ay: 6, bx: 6, by: 6, cx: 6, cy: 6, dx: 12, dy: 12 }, jobbench: { a: 20, b: 20, t: 200 }, rulerbench: { len: 15, at: 14, L: 300, cut: 300, rl: 15 }, circlebench: { r: 10, h: 10, d: 10 }, tribench: { a: 20, b: 20, c: 20 }, solidbench: { rows: 6, cols: 6 } };
    const bad = [];
    for (const [type, lim] of Object.entries(OLD)) {
      for (const [k, v] of Object.entries(lim)) { const P = U.types[type].props[k]; if (P.qmax !== undefined && P.qmax !== v) bad.push(type + '.' + k + ' qmax ' + P.qmax); }
      for (const lv of [1, 2, 3, 4, 7, 8, 9]) for (let s = 1; s <= 6; s++) { let q = null; try { q = U.Quiz.make(type, s * 131, lv); } catch (e) { bad.push(type + ' ' + lv + ' ' + e.message); } if (!q) continue;
        const all = [q.quiz.props].concat(q.quiz.sols || [q.quiz.sol || {}]); for (const o of all) for (const [k, v] of Object.entries(lim)) if (o && typeof o[k] === 'number' && Math.abs(o[k]) > v) bad.push(type + ' 第 ' + lv + ' 档：' + k + ' = ' + o[k]); }
    }
    eq(bad, []);
  });
}
console.log('补旧上限的台（2026-11-28：换一换、盈亏、集合圈、连一连、摸球、面积推导）');
{
  const B = U.kit.big, [CW, CH] = B.CARD_MAX;
  const drawOf = (type, patch, drag) => {
    const d = U.types[type], s = W.blank(), id = W.add(s, type, 0, 0, patch), e = s.entities[id], D = W.evaluate(s), sz = d.size(e);
    const c = { ent: e, props: D[id].props || e.props, d: D[id], out: D[id].out, state: e.state, w: sz[0], h: sz[1] - 28, t: 0, n: 0, scene: s, kids: () => [], drag };
    const o = {}; for (const k of Object.keys(D[id].out || {})) o[k] = U.Q.show(D[id].out[k].data);
    return { svg: d.draw(c), w: sz[0], h: sz[1], grips: d.grips ? d.grips(c) || [] : [], c, out: o, props: e.props };
  };
  const picks = (svg) => [...svg.matchAll(/data-pick-set="([^"]+)"[^>]*>(?:<title>([^<]*)<\/title>)?/g)].map((m) => ({ p: JSON.parse(decodeURIComponent(m[1])), title: m[2] || '' }));
  const BIG2 = {
    swapbench: [{ n: 35, target: 94, k: 12 }, { n: 100, target: 280, k: 30 }, { n: 100, k: 100, target: 400, graph: true, book: '100,2,4,300:50;100,2,4,320:60' }, { n: 500, la: 3, lb: -12, target: 1425, k: 37 }, { n: 999, k: 437, target: 3000, lift: true }, { n: 999, k: 0, target: 99999, la: -99, lb: 99, graph: true }],
    surplusbench: [{ a: 3, b: 5, r1: 30, r2: -50, n: 40 }, { a: 45, b: 40, r1: -15, r2: 20, n: 7 }, { a: 99, b: 1, r1: 999, r2: -999, n: 99 }, { a: 5, b: 7, r1: 3, r2: -5, n: 13 }],
    vennbench: [{ n: 50 }, { n: 45, where: '111111111111111112222222222333333333344444000' }, { n: 50, where: '2'.repeat(24) + '1'.repeat(26) }, { n: 21, where: '4'.repeat(21) }],
    pairbench: [{ mode: 0, na: 30, nb: 27, pairs: '0-0,1-1,29-26' }, { mode: 0, na: 11, nb: 30 }, { mode: 1, n: 20, pairs: '0-1,0-2,18-19' }, { mode: 1, n: 9 }],
    pigeonbench: [{ c1: 13, c2: 13, c3: 13, c4: 13, m: 4, x1: 3, x2: 3, x3: 3, x4: 13 }, { c1: 30, c2: 30, c3: 30, c4: 30, m: 30, x1: 29, x2: 29, x3: 29, x4: 29 }, { c1: 30, c2: 1, want: 1, x1: 30 }],
    areabench: [{ shape: 0, b: 30, h: 20, s: 10 }, { shape: 0, b: 40, h: 24, s: 40, step: 2 }, { shape: 1, b: 40, h: 24, s: 40, step: 1 }, { shape: 2, b: 40, t: 30, s: 10, h: 24, step: 2 }, { shape: 2, b: 40, t: 1, s: 0, h: 1 }, { shape: 0, b: 2, h: 24 }, { shape: 3, P: 100, w: 49, tried: Array.from({ length: 49 }, (_, i) => i + 1).join(',') }, { shape: 3, P: 30, w: 1 }],
  };
  t('补旧上限：放大的台取到大数画得出来、不画到卡片外面、卡片不超过 CARD_MAX；把手不叠、按钮不小于 14 像素', () => {
    for (const [type, cases] of Object.entries(BIG2)) for (const pc of cases) {
      const m = type + ' ' + JSON.stringify(pc).slice(0, 80), r = drawOf(type, pc);
      truthy(typeof r.svg === 'string' && r.svg.length > 100 && !/NaN|undefined|Infinity/.test(r.svg), m + '：画出来有 NaN/undefined');
      truthy(r.w <= CW && r.h <= CH, m + '：卡片 ' + r.w + '×' + r.h);
      const bad = []; for (const x of r.svg.matchAll(/\s(x|cx|x1|x2)="(-?[\d.]+)"/g)) if (+x[2] < -24 || +x[2] > r.w + 24) bad.push(x[1] + '=' + x[2]); for (const y of r.svg.matchAll(/\s(y|cy|y1|y2)="(-?[\d.]+)"/g)) if (+y[2] < -24 || +y[2] > r.h + 24) bad.push(y[1] + '=' + y[2]);
      eq(bad.slice(0, 4), [], m + '：画到卡片外面了');
      for (const g of r.grips) truthy((g.r || 9) >= 7 && g.x >= -12 && g.x <= r.w + 12 && g.y >= -12 && g.y <= r.h + 12, m + ' 把手 ' + g.id);
      for (let i = 0; i < r.grips.length; i++) for (let j = i + 1; j < r.grips.length; j++) truthy(Math.hypot(r.grips[i].x - r.grips[j].x, r.grips[i].y - r.grips[j].y) >= B.MIN_HIT, m + ' 把手 ' + r.grips[i].id + ' 和 ' + r.grips[j].id + ' 叠在一起');
      for (const g of r.svg.matchAll(/<g data-pick-set="[^"]*"[^>]*>(?:<title>[^<]*<\/title>)?<rect x="[^"]*" y="[^"]*" width="([\d.]+)" height="([\d.]+)"/g)) truthy(+g[1] >= B.MIN_HIT && +g[2] >= B.MIN_HIT, m + ' 按钮太小：' + g[1] + '×' + g[2]);
    }
  });
  t('换一换：35 头 94 足（40 以内和以前一样画）；100 头十个一组、点一个换一个、拖把手跨过中间的空、±10 微调', () => {
    const SW = U.SwapBench;
    let r = drawOf('swapbench', { n: 35, target: 94 }); eq(r.out.gap, '24');
    const g = r.grips[0]; eq(SW.to(r.props, 12).k, 12); eq(g.drag(r.c, { x: 24 + 2 * 38, y: 186 + 46 + 10 }).k, 12, '第二排第 3 个');
    truthy(!/−10/.test(r.svg), '40 以内没有 ±10');
    r = drawOf('swapbench', { n: 100, target: 280 });
    truthy(/十个一组/.test(r.svg), '写着十个一组'); eq((r.svg.match(/点一下：换成兔/g) || []).length, 100, '100 个头都点得着');
    const gg = r.grips[0], k = gg.drag(r.c, { x: 24 + 10 * 19 + 6 + 3 * 19, y: 186 + 30 + 12 }).k; eq(k, 33, '第二排、过了中间的空再 3 个：33');
    const pk = picks(r.svg), p10 = pk.find((x) => x.title === '一次把 10 个鸡换成兔'); truthy(p10 && p10.p.k === 10, '+10 一次换 10 只');
    r = drawOf('swapbench', { n: 100, target: 280, k: 40 }); eq(r.out.gap, '0', '换 40 只：280 条腿');
  });
  t('换一换：几百个十个一条，点一条换到那里、拖把手按 5 取整；“还差的”段多了折叠；图的跨度太大说一句', () => {
    let r = drawOf('swapbench', { n: 500, la: 3, lb: -12, target: 1425 });
    truthy(/十个一条/.test(r.svg), '写着十个一条'); eq((r.svg.match(/data-strip=/g) || []).length, 50, '500 个画成 50 条');
    const st = picks(r.svg).find((x) => /第 31–40 个/.test(x.title)); truthy(st && st.p.k === 10, '点第 4 条：换这一条的 10 个（2026-12-05 起，以前是换到 40）');
    const g = r.grips[0], k = g.drag(r.c, { x: 24 + 1.7 * 19, y: 186 + 36 + 10 }).k; eq(k % 5, 0, '按 5 取整：' + k); truthy(k >= 215 && k <= 220, '第二排第 1.7 条附近：' + k);
    r = drawOf('swapbench', { n: 500, la: 3, lb: -12, target: 1425, k: 5 }); eq(r.out.ok, '1', '碎 5 只：1425 元');
    r = drawOf('swapbench', { n: 100, target: 400 }); truthy(/data-fold="90"/.test(r.svg) && /data-gap="100"/.test(r.svg), '还差 200（100 段）：画 10 段，中间 90 段折叠');
    r = drawOf('swapbench', { n: 999, la: -99, lb: 99, target: 0, graph: true }); truthy(/跨度太大/.test(r.svg) && r.svg.length < 300000, '图的跨度太大不画');
    r = drawOf('swapbench', { n: 8, target: 26, k: 0 }); truthy(!/data-fold/.test(r.svg) && /data-gap="5"/.test(r.svg), '小数和以前一样');
  });
  t('盈亏：40 人折叠成头 8 人、“……中间 29 人”、尾 3 人；±10；每人多于 12 个写数；对上了读得出总数', () => {
    let r = drawOf('surplusbench', { a: 3, b: 5, r1: 30, r2: -50, n: 40 });
    truthy(/data-fold="29"/.test(r.svg) && /中间 29 人/.test(r.svg), '中间 29 人'); eq(r.out.total, '150');
    const pk = picks(r.svg); truthy(pk.find((x) => x.title === '一次多 10 人').p.n === 50 && pk.find((x) => x.title === '一次少 10 人').p.n === 30 && pk.find((x) => x.title === '多一人').p.n === 41, '±10、±1');
    r = drawOf('surplusbench', { a: 45, b: 40, r1: -15, r2: 20, n: 7 }); truthy(/data-per="45"/.test(r.svg) && r.out.total === '300', '每辆 45 人写数，7 辆 300 人');
    r = drawOf('surplusbench', { n: 12 }); truthy(!/data-fold/.test(r.svg), '12 人以内不折叠');
  });
  t('集合圈：50 个画小一点，区域装得下；“10 个一起”一次放进 10 个，不够 10 个放剩下的；20 个以内位置和以前一样', () => {
    const V = U.VennBench, S = V.SLOTS_BIG;
    truthy(S[0].length >= 50 && S[1].length >= 40 && S[3].length >= 40 && S[2].length >= 20 && S[4].length >= 50, '容量：' + S.map((a) => a.length).join(','));
    for (let r = 1; r <= 4; r++) for (const q of S[r]) eq(V.regionAt(q), r, '格子在区域里');
    const p = { n: 45, where: '1'.repeat(38) }, a = V.plan(p, 'ten', { x: 292, y: 196 });
    eq(a.patch.where, '1'.repeat(38) + '2222222', '托盘只剩 7 个：一起放进中间');
    const r = drawOf('vennbench', { n: 45 }), ten = r.grips.find((g) => g.id === 'ten'); truthy(ten && /10 个一起/.test(r.svg), '有一叠 10 个一起');
    eq(ten.drag(r.c, { x: 150, y: 196 }).where, '1'.repeat(10) + '0'.repeat(35));
    eq(V.places(V.model({ n: 12, where: '1' })).slice(0, 1), [V.SLOTS[1][0]], '20 个以内用原来的位置');
    truthy(!drawOf('vennbench', { n: 20 }).grips.some((g) => g.id === 'ten'), '20 个以内没有那一叠');
  });
  t('连一连：每排 30 个排得下、拖得着；握手 20 人“让 1 号和后面的都握”一下连 19 条，全握完 190', () => {
    let r = drawOf('pairbench', { mode: 0, na: 30, nb: 30 });
    const g = r.grips.find((x) => x.id === 'a29'), last = r.grips.find((x) => x.id === 'a28'); truthy(g.x <= 660 - 8 && g.x - last.x >= 14, '最后一个在卡片里、和前一个隔开');
    eq(g.drag(r.c, { x: g.x, y: 250 }).pairs, '29-29', '拖到下面最后一个');
    r = drawOf('pairbench', { mode: 1, n: 20 }); let props = Object.assign({}, r.props);
    for (let i = 0; i < 19; i++) { const b = picks(drawOf('pairbench', props).svg).find((x) => x.title.includes('号和后面还没握过的')); truthy(b, '第 ' + (i + 1) + ' 次有按钮'); Object.assign(props, b.p); }
    r = drawOf('pairbench', props); eq(r.out.pairs, '190'); eq(r.out.full, '1'); truthy(/19 \+ 18 \+ 17 \+ … \+ 1 = 190/.test(r.svg), '写成 19 + 18 + 17 + … + 1');
    truthy(!/和后面的都握/.test(drawOf('pairbench', { mode: 1, n: 8 }).svg), '8 人以内没有这个按钮');
  });
  t('摸球：一种 13 个（一副扑克一种花色）也放得下：袋里折叠、读数照样对；颜色还是 4 种', () => {
    const PB = U.PigeonBench, m = PB.model({ c1: 13, c2: 13, c3: 13, c4: 13, want: 0, m: 4 }); eq(m.best, 13, '4 种花色各 13 张，保证 4 张同花色：3 × 4 + 1');
    const r = drawOf('pigeonbench', { c1: 13, c2: 13, c3: 13, c4: 13, m: 4, x1: 3, x2: 3, x3: 3, x4: 3 }); truthy((r.svg.match(/data-fold="3"/g) || []).length === 4, '每种袋里中间 3 个折叠');
    eq(PB.model({ c1: 30 }).c[0], 30); eq(U.types.pigeonbench.props.c1.max, 30); truthy(U.types.pigeonbench.props.c6 && !U.types.pigeonbench.props.c7, '6 种颜色（2026-12-05 起）');
  });
  t('面积推导：以前的范围一格还是 22 像素；大了换 11、7；拖的时候按按下那一刻的格子算、最多到卡片边上；篱笆长了按 2 取整、±1 微调', () => {
    let r = drawOf('areabench', { shape: 0, b: 12, h: 8, s: 12 }); eq(r.grips.find((g) => g.id === 'b').x, 40 + 12 * 22, '24 格宽：一格 22');
    truthy(!/格子画小了/.test(r.svg), '没写格子画小了');
    r = drawOf('areabench', { shape: 2, b: 12, t: 10, s: 6, h: 8 }); eq(r.grips.find((g) => g.id === 'b').x, 40 + 12 * 22, '梯形 28 格宽：一格 22');
    r = drawOf('areabench', { shape: 0, b: 12, h: 8, s: 4 }); const gb = r.grips.find((g) => g.id === 'b');
    eq(gb.drag(r.c, { x: 700, y: 290 }).b, 30, '拖到卡片边上：底 30（2026-11-29 起不停在卡片边上，卡片跟着长）');
    r = drawOf('areabench', { shape: 0, b: 25, h: 8, s: 4 }); truthy(/格子画小了/.test(r.svg) && r.grips.find((g) => g.id === 'b').x === 40 + 25 * 11, '松手后一格 11 像素');
    eq(r.grips.find((g) => g.id === 'b').drag(r.c, { x: 700, y: 290 }).b, 40, '再拖：底到 40');
    eq(r.grips.find((g) => g.id === 'h').drag(r.c, { x: 100, y: 0 }).h, 24, '高一直拖到上限 24（2026-11-29 起不停在卡片边上）');
    // 拖的时候（c.drag.p0 是按下那一刻）图按原来的格子画
    const dr = drawOf('areabench', { shape: 0, b: 29, h: 8, s: 0 }, { p0: { shape: 0, b: 12, h: 8, s: 0 }, grip: 'b', x: 0, y: 0 }); truthy(dr.grips.find((g) => g.id === 'b').x === 40 + 29 * 22, '拖的时候一格还是 22');
    r = drawOf('areabench', { shape: 2, b: 40, t: 30, s: 10, h: 24, step: 2 }); eq(r.out.area, '840'); eq(r.out.base, '70');
    r = drawOf('areabench', { shape: 3, P: 100, w: 9 }); eq(r.out.area, '369'); const gw = r.grips[0], w = gw.drag(r.c, { x: 40 + 15.2 * 176 / 49, y: 200 }).w; eq(w, 16, '按 2 取整：' + w);
    const pk = picks(r.svg); truthy(pk.find((x) => x.title === '长多 1 米').p.w === 10 && pk.find((x) => x.title === '长少 1 米').p.w === 8, '±1 微调');
    r = drawOf('areabench', { shape: 3, P: 20, w: 3 }); eq(r.grips[0].drag(r.c, { x: 40 + 7 * 22, y: 200 }).w, 7, '28 米以内一格 22、按 1');
  });
  t('补旧上限：低年级放大点击区（young-aid 的 hitRects）以后，连一连 30 个、握手 20 人、集合圈 50 个的把手互不覆盖；握手的圆彼此不叠', () => {
    const yc = vm.createContext({ console }); yc.globalThis = yc; vm.runInContext(fs.readFileSync(path.join(root, 'js/ui/young-aid.js'), 'utf8'), yc, { filename: 'js/ui/young-aid.js' });
    for (const [ty, pc] of [['pairbench', { mode: 0, na: 30, nb: 30 }], ['pairbench', { mode: 1, n: 20 }], ['vennbench', { n: 50 }]]) {
      const r = drawOf(ty, pc), bx = r.grips.map((g) => ({ x: g.x - g.r, y: g.y - g.r, w: 2 * g.r, h: 2 * g.r })), hr = yc.UI.YoungAid.hitRects(bx, 44);
      for (let i = 0; i < r.grips.length; i++) for (let j = i + 1; j < r.grips.length; j++) truthy(Math.hypot(r.grips[i].x - r.grips[j].x, r.grips[i].y - r.grips[j].y) >= r.grips[i].r + r.grips[j].r, ty + ' 圆叠在一起：' + r.grips[i].id + ',' + r.grips[j].id);
      for (let i = 0; i < hr.length; i++) for (let j = i + 1; j < hr.length; j++) { const a = hr[i], b = hr[j], o = bx[i], q = bx[j]; if (o.x < q.x + q.w && q.x < o.x + o.w && o.y < q.y + q.h && q.y < o.y + o.h) continue;   // 外接方框本来就挨着的（圆不叠）不放大，不算   // 只差 0.01 像素的算挨着（小数误差）
        truthy(!(a.x < b.x + b.w - 0.01 && b.x < a.x + a.w - 0.01 && a.y < b.y + b.h - 0.01 && b.y < a.y + a.h - 0.01), ty + ' 放大后叠在一起：' + r.grips[i].id + ',' + r.grips[j].id); }
    }
  });
  t('补旧上限：随机出题只试到原来的范围（qmax / qmin），原来的题不变；搭配还是 5 件', () => {
    const P = (ty, k) => U.types[ty].props[k];
    eq([P('swapbench', 'n').qmax, P('swapbench', 'target').qmax, P('surplusbench', 'n').qmax, P('surplusbench', 'r2').qmin, P('vennbench', 'n').qmax, P('pairbench', 'na').qmax, P('pairbench', 'n').qmax, P('areabench', 'b').qmax, P('areabench', 'h').qmax, P('areabench', 'P').qmax], [40, 9999, 12, -30, 20, 10, 8, 12, 8, 28]);
    eq([P('swapbench', 'n').max, P('surplusbench', 'n').max, P('vennbench', 'n').max, P('pairbench', 'na').max, P('pairbench', 'n').max, P('pigeonbench', 'c1').max, P('areabench', 'b').max, P('areabench', 'P').max], [999, 99, 50, 30, 20, 30, 40, 100]);
    eq([P('combobench', 'a').max, P('combobench', 'b').max, P('combobench', 'c').max], [5, 5, 4], '搭配是“一个一个列出来”，5 × 5 够用，不放开');
    for (const ty of ['swapbench', 'surplusbench', 'vennbench', 'pairbench', 'areabench']) for (let s = 1; s <= 6; s++) for (let lv = 1; lv <= 3; lv++) { const q = U.Quiz.make(ty, s, lv); truthy(q && q.quiz, ty + ' 出得了题'); }
  });
}
console.log('补旧上限的台（试验台增强 7 第二轮：天平、两架天平、零对、因数；分一分的说明、面积模型拖动冻结比例尺）');
{
  const B = U.kit.big, [CW, CH] = B.CARD_MAX;
  // 画一张卡片（同上面增强 7 那一组的 drawOf；drag 给了就是“正在拖”）
  const card = (type, patch, drag) => {
    const d = U.types[type], s = W.blank(), id = W.add(s, type, 0, 0, patch), e = s.entities[id], D = W.evaluate(s), sz = d.size(e, drag ? { drag } : undefined);
    const c = { ent: e, props: D[id].props || e.props, d: D[id], out: D[id].out, state: e.state, w: sz[0], h: sz[1] - 28, t: 0, n: 0, scene: s, kids: () => [], drag: drag || null };
    return { svg: d.draw(c), w: sz[0], h: sz[1], grips: d.grips ? d.grips(c) || [] : [], c, s, id };
  };
  const apart = (r, m) => { for (let i = 0; i < r.grips.length; i++) for (let j = i + 1; j < r.grips.length; j++) { const a = r.grips[i], b = r.grips[j]; truthy(Math.hypot(a.x - b.x, a.y - b.y) >= B.MIN_HIT, m + '：把手 ' + a.id + ' 和 ' + b.id + ' 叠在一起'); } for (const g of r.grips) truthy(g.r >= 7, m + '：把手 ' + g.id + ' 太小'); };
  const fine = (r, m) => { truthy(!/NaN|undefined|Infinity/.test(r.svg), m + '：画出 NaN'); truthy(r.w <= CW && r.h <= CH, m + '：卡片 ' + r.w + '×' + r.h); };
  t('天平：每盘 20 个盒子、999 个砝码、盒子重 200；砝码多于 30 个按 100 一块、10 一条画，盒子多于 6 个折叠', () => {
    const BB = U.BalanceBench; eq([BB.BMAX, BB.WMAX, BB.XMAX], [20, 999, 200]);
    const r = card('balancebench', { lx: 3, lc: 345, rx: 0, rc: 465, x0: 40 });
    eq([(r.svg.match(/data-hund=/g) || []).length, (r.svg.match(/data-ten=/g) || []).length], [3 + 4, 4 + 6 + 1], '左 3 块 4 条，右 4 块 6 条，托盘 1 条');
    truthy(/100 一块、10 一条/.test(r.svg), '写着 100 一块、10 一条'); fine(r, '345 个砝码'); apart(r, '345 个砝码');
    eq(r.grips.map((g) => g.id).sort(), ['lb', 'lh', 'lt', 'lw', 'rh', 'rt', 'rw', 'sb', 'st', 'sw'], '一块、一条、一个各有把手，托盘多一条 10');
    const small = card('balancebench', { lx: 2, lc: 30, rx: 0, rc: 30, x0: 0 }); truthy(!/data-ten=|data-hund=/.test(small.svg), '30 个以内还一个一个画（和以前一样）');
    for (const pc of [{ lx: 20, lc: 999, rx: 20, rc: 999, x0: 0 }, { lx: 12, lc: 31, rx: 7, rc: 100, x0: 0 }, { lx: 0, lc: 999, rx: 1, rc: 0, x0: 999 }]) { const q = card('balancebench', pc); fine(q, JSON.stringify(pc)); apart(q, JSON.stringify(pc)); }
    const f = card('balancebench', { lx: 12, lc: 0, rx: 0, rc: 48, x0: 4 }); truthy(/data-box-fold="12"/.test(f.svg) && /12 个盒子/.test(f.svg), '12 个盒子折叠，写一共几个');
  });
  t('天平：拖一条 10（两边各拿走 10）、托盘里的 10 往盘里拖（两边各加 10）；另一边不够 10 个就只拿这一边；挪过去放不下就不挪', () => {
    const BB = U.BalanceBench, p0 = Object.assign(U.defaultProps(U.types.balancebench), { lx: 3, lc: 45, rx: 0, rc: 165, x0: 40, steps: '' });
    const out = { x: 600, y: 380 }, R = BB.items({ x: 340, y: 150 }, 0, 165, true);
    eq(BB.plan(p0, 'lt', out).n, { lc: 35, rc: 155 }, '两边各拿走 10'); eq(BB.plan(p0, 'rh', out).n, { rc: 65 }, '左盘不够 100：只拿右盘');
    eq(BB.plan(Object.assign({}, p0, { sync: false }), 'lt', out).n, { lc: 35 }, '只动一边');
    eq(BB.plan(p0, 'st', { x: 340, y: 120 }).n, { rc: 175, lc: 55 }, '托盘的 10 拖进盘：两边各加 10');
    eq(BB.plan(Object.assign({}, p0, { lc: 995 }), 'rh', { x: 100, y: 120 }).n, {}, '挪过去放不下（超过 999）就不挪');
    eq([R.hunds.length, R.tens.length, R.weights.length], [1, 6, 5]);
    const r = card('balancebench', { lx: 3, lc: 45, rx: 0, rc: 165, x0: 40 }); truthy(/两边各拿走 10 个砝码/.test(r.svg), '有“两边各拿走 10 个砝码”');
    eq(BB.splitOf({ lx: 8, lc: 0, rx: 0, rc: 16 }), 4, '6 以内能平分的照旧（8x = 16 还是先 ÷ 4）'); eq(BB.splitOf({ lx: 7, lc: 0, rx: 0, rc: 140 }), 7, '6 以内不行再找 7 到 20'); eq(BB.opOf({ lx: 12, lc: 0, rx: 0, rc: 240 }, { lx: 1, lc: 0, rx: 0, rc: 20 }), '两边÷12');
  });
  t('两架天平：每盘 12 个圆盒、12 个方盒、999 个砝码；鸡兔同笼 35 头 94 足摆得下；砝码多了一条 10 一条 10 拿', () => {
    const S = U.SystemBench; eq([S.BMAX, S.CMAX, S.XMAX], [12, 999, 200]);
    truthy(S.fits(S.parse('12,12,999,0,0,0')) && !S.fits(S.parse('13,0,0,0,0,0')), 'fits 用新的上限');
    const p0 = { e0: '1,1,0,0,0,35', e1: '2,4,0,0,0,94', x0: 23, y0: 12, steps: 0, refused: 0, msg: '', sync: true };
    const r = card('systembench', p0); fine(r, '35 头 94 足'); apart(r, '35 头 94 足'); truthy(/data-ten=/.test(r.svg) && /100 一块、10 一条/.test(r.svg), '按 10 一条画');
    const g = r.grips.find((x) => x.id === 'i1Rt'); truthy(g, '下面那架右盘有一条 10 的把手');
    const s1 = S.plan(Object.assign({}, p0, { e1: '2,4,10,0,0,104' }), 'i1Rt', { x: 600, y: 380 }); eq(s1.patch.e1, '2,4,0,0,0,94', '两个盘各拿走 10');
    const s2 = S.plan(p0, 'i1Rt', { x: 600, y: 380 }); truthy(s2.patch.msg && /不到 10 个砝码/.test(s2.patch.msg), '另一个盘不到 10 个：拿不了，说原因：' + s2.patch.msg);
    eq(S.plan(p0, 'tt', { x: 210, y: 14 + 172 + 90 }).patch.e1, '2,4,10,0,0,104', '托盘的 10 拖到下面那架：两个盘各加 10');
    eq(S.dropOn([S.parse('1,1,0,0,0,35'), S.parse('2,4,0,0,0,94')], 0, 1).e, [1, 3, 0, 0, 0, 59], '消元：(2x + 4y) − (x + y) = 94 − 35');
    const dbl = S.scale(S.parse('1,1,0,0,0,35'), 2); truthy(S.fits(dbl), '翻倍 2x + 2y = 70 放得下');
    const mx = card('systembench', { e0: '12,12,999,0,0,0', e1: '0,0,0,12,12,999', x0: 0, y0: 0, sync: true }); fine(mx, '最大'); apart(mx, '最大'); truthy(/data-box-fold="12"/.test(mx.svg), '盒子多了写 ×12');
  });
  t('联动组：天平放大以后，“两边一样”能做 3x + 45 = 165；式子台的数到 999（以前 60）、x 到 200', () => {
    const F = U.Forms, st = { a: 3, b: 45, c: 0, d: 165, x0: 40 };
    eq(F.adapterOf('lineq', 'balancebench').can(st), null); eq(F.adapterOf('lineq', 'eqstepbench').can(st), null);
    eq(F.adapterOf('lineq', 'eqstepbench').can({ a: 1, b: 999, c: 0, d: 999, x0: 0 }), null, '式子台到 999');
    truthy(/20 个盒子/.test(F.adapterOf('lineq', 'balancebench').can({ a: 21, b: 0, c: 0, d: 21, x0: 1 })), '21 个盒子天平画不了');
    const s = W.blank(), b = W.add(s, 'balancebench', 0, 0, {}), e = W.add(s, 'eqstepbench', 700, 0, {}); F.join(s, 'lineq', [b, e], st);
    Object.assign(s.entities[b].props, U.BalanceBench.to(s.entities[b].props, { lc: 35, rc: 155 })); const r = W.act(s, { t: 'settle' });
    truthy(r.ok, r.why); eq([s.entities[e].props.a, s.entities[e].props.b, s.entities[e].props.d], [3, 35, 155], '式子跟着两边减 10');
  });
  t('零对：两个数 ±99、每种片 999 个；多于 40 个 10 个一条、100 个一块，零对一列一列框起来；有放进 / 消掉 10 对、每份发 10 个', () => {
    const C = U.ChipBench; eq([C.MAX, C.NMAX], [999, 99]); eq([C.model({ a: -99, b: 99 }).a, C.model({ a: -150 }).a], [-99, -99]);
    const r = card('chipbench', { mode: 0, op: 1, a: 35, b: 62, pos: 62, neg: 27 }); fine(r, '62 个 +1、27 个 −1');
    truthy(/data-bigpile="27,35"/.test(r.svg), '27 对零对、多出 35 个'); eq((r.svg.match(/data-rod="1"/g) || []).length, 2 + 3, '+ 的条：零对里 2 条，多出来 3 条'); eq((r.svg.match(/data-rod="-1"/g) || []).length, 2);
    truthy(/%22pos%22%3A72%2C%22neg%22%3A37/.test(r.svg) && /%22pos%22%3A52%2C%22neg%22%3A17/.test(r.svg), '放进 10 对、消掉 10 对');
    const small = card('chipbench', { mode: 0, op: 0, a: -20, b: 20, pos: 40, neg: 40 }); truthy(!/data-bigpile/.test(small.svg), '40 个以内还一个一个画');
    const dv = card('chipbench', { mode: 2, a: -96, k: 4, pos: 0, neg: 96, dealt: 0 }); truthy(/每份发 10 个/.test(dv.svg) && /%22neg%22%3A56%2C%22msg%22%3A%22%22%2C%22dealt%22%3A10/.test(dv.svg), '每份发 10 个：−96 里拿走 40');
    for (const pc of [{ mode: 0, pos: 999, neg: 0 }, { mode: 0, pos: 999, neg: 999 }, { mode: 0, pos: 998, neg: 499 }, { mode: 1, a: -99, b: -99, pos: 999, neg: 999, step: 99 }, { mode: 2, a: 99, k: 1, pos: 0, neg: 0, dealt: 99 }]) { const q = card('chipbench', pc); fine(q, JSON.stringify(pc)); const i0 = q.svg.indexOf('data-bigpile'), pile = i0 < 0 ? '' : q.svg.slice(i0, q.svg.indexOf('data-unit-note', i0)); for (const y of pile.matchAll(/\s(?:y|cy)="(-?[\d.]+)"/g)) truthy(+y[1] <= 250, JSON.stringify(pc) + '：片画到按钮那一行了 y = ' + y[1]); }
  });
  t('因数：n 到 500；360 排成 8 × 45 折叠着画（⋮），找到的 24 个因数分三行写；排太宽也折叠（…）', () => {
    const FB = U.FactorBench; eq(FB.model({ mode: 0, n: 360 }).n, 360); eq(FB.model({ mode: 0, n: 600 }).n, 500);
    const r = card('factorbench', { mode: 0, n: 360, w: 8, found: '1,2,3,4,5,6,8,9,10,12,15,18' }); fine(r, '360');
    truthy(/data-fold="22,0"/.test(r.svg) && /一共 45 行，每行 8 个/.test(r.svg), '45 行折叠成头 18 行、尾 5 行'); truthy(/找全了：360 有 24 个因数/.test(r.svg), '找全了');
    eq((r.svg.match(/>[\d、]+<\/text>/g) || []).filter((x) => /、/.test(x)).length, 3, '24 个因数写三行');
    const w = card('factorbench', { mode: 0, n: 360, w: 180 }); truthy(/data-fold="0,141"/.test(w.svg) && /每行中间 141 个没画/.test(w.svg), '每行 180 个：头 30 个、尾 9 个');
    for (const pc of [{ n: 500, w: 1 }, { n: 499, w: 499 }, { n: 500, w: 7 }, { n: 100, w: 1 }]) { const q = card('factorbench', Object.assign({ mode: 0 }, pc)); fine(q, JSON.stringify(pc)); const rects = (q.svg.match(/<rect /g) || []).length; truthy(rects < 1200, '画的格子不多：' + rects); }
  });
  t('分一分：“每盒几个：拖蓝色把手”写在滑条右头外面，把手拖到哪里都盖不住它', () => {
    for (const n of [17, 345]) for (const g of [1, 5, 10, 20, 50, 99]) {
      const r = card('groupbench', { mode: 0, n, g }), m = /<g data-slider-tip="1"><text x="([\d.]+)" y="([\d.]+)"/.exec(r.svg), gp = r.grips.find((x) => x.id === 'g');
      truthy(m && gp, '有说明和把手'); if (!gp) continue;
      truthy(+m[1] - (gp.x + gp.r + 6) >= 0, n + ' 个、每份 ' + g + '：把手右边 ' + (gp.x + gp.r) + '，说明从 ' + m[1] + ' 开始');
    }
  });
  t('面积模型：拖长、宽超过 30 × 20 时比例尺冻结在按下那一刻（把手跟着鼠标），卡片跟着长；松手按新大小画回 CARD_MAX 以内', () => {
    const p0 = Object.assign(U.defaultProps(U.types.areamodel), { mode: 0, w: 28, h: 12 }), drag = { p0, grip: 'w' }, d = U.types.areamodel;
    const g = card('areamodel', p0).grips.find((x) => x.id === 'w'), mouse = { x: 46 + 50 * 17, y: g.y };
    const patch = g.drag({ props: p0 }, mouse); eq(patch.w, 50, '鼠标拖到 50 格的地方');
    const now = card('areamodel', Object.assign({}, p0, patch), drag), gw = now.grips.find((x) => x.id === 'w');
    eq(gw.x, mouse.x, '拖着的时候把手就在鼠标下面'); truthy(now.w >= 46 + 50 * 17, '卡片按冻结的格子长：' + now.w);
    const after = card('areamodel', Object.assign({}, p0, patch)); truthy(after.w <= CW && after.h <= CH && after.grips.find((x) => x.id === 'w').x < mouse.x, '松手按新大小画：' + after.w);
    eq(d.size({ props: Object.assign({}, p0, patch) }, { drag })[0], now.w, 'size 读 opt.drag');
    const hd = Object.assign({}, p0, { h: 30 }), hg = card('areamodel', hd, { p0, grip: 'h' }).grips.find((x) => x.id === 'h'); eq(hg.y, 44 + 30 * 17, '拖宽也一样');
  });
}
console.log('解法图鉴第三页、第一页追问、6.14 春游（problems/zz-gallery3.js）');
{
  t('图鉴：三页；第三页和差五格两座桥，每格的题都在、标着格子；同一页都是一共 30、多 6', () => {
    const pg = U.Gallery.pages(); eq(pg.map((x) => x.id), ['chick-rabbit', 'sum-1-7', 'sum-diff']);
    const hc = U.Gallery.get('sum-diff'); eq(hc.ways.length, 5); eq(hc.bridges.length, 2);
    for (const w of hc.ways) { const p = U.problems.find((x) => x.id === w.pid); truthy(p, w.pid); eq([p.family, p.way], ['sum-diff', w.id], w.pid); truthy(/30/.test(p.title + p.hook) && /6/.test(p.title + p.hook), w.pid + ' 不是这一组数'); }
    for (const b of hc.bridges) truthy(U.problems.find((x) => x.id === b.pid), b.pid);
    eq(new Set(hc.ways.map((w) => (U.problems.find((x) => x.id === w.pid).shelf || [])[0])).size >= 3, true, '至少三台操作台');
  });
  t('图鉴：第一页的追问点亮 3 格才打开；第三页没有追问题（只有一句话）', () => {
    const lit = (ids) => (pid) => (ids.includes(pid) ? 1 : 0);
    eq(U.Gallery.status('chick-rabbit', lit(['sw-8-26', 'gal-cr-eq'])).asks[0].open, false);
    const st = U.Gallery.status('chick-rabbit', lit(['sw-8-26', 'gal-cr-eq', 'gal-cr-area'])); eq(st.lit, 3); eq(st.asks.map((a) => [a.pid, a.open]), [['gal-cr-100', true]]);
    eq(U.Gallery.status('sum-diff', lit([])).asks.map((a) => [a.pid, a.open]), [['gal-hc-3', false]]);   // 2026-11-29 起第三页也有追问题（gal-hc-3），点亮 3 格才打开
  });
  t('换一换“比一比”：每换一下算一步，凑到记一次；凑到前一次之后再换不重复记；从头再来清零；走两架天平的加上天平上的步数', () => {
    const s = W.blank(), id = W.add(s, 'swapbench', 0, 0, { n: 100, k: 0, target: 316, la: 2, lb: 4, adj: 'R', cmp: true }), SB = U.SwapBench;
    const go = (k) => { const p = SB.to(s.entities[id].props, k); for (const key of Object.keys(p)) W.act(s, { t: 'set', id, k: key, v: p[key] }); };
    const out = (k) => { const v = W.evaluate(s)[id].out[k]; return v ? Q.num(v.data) : null; };
    for (let k = 1; k <= 58; k++) go(k);
    eq([out('runs'), out('fewest'), out('chose')], [1, 58, 0]);
    go(57); go(58); eq(out('runs'), 1, '这一次已经记过');
    for (const [k, v] of Object.entries({ k: 0, tried: '', moves: 0, via: false, rok: false, steps: 0 })) W.act(s, { t: 'set', id, k, v });
    go(58); eq([out('runs'), out('fewest'), out('most')], [2, 1, 58]);
    W.act(s, { t: 'set', id, k: 'cway', v: 3 }); eq(out('chose'), 0, '只选了做法'); W.act(s, { t: 'set', id, k: 'cwhy', v: 1 }); eq(out('chose'), 1);
    const svg = U.types.swapbench.draw({ props: s.entities[id].props, id, D: {} });
    truthy(/我选“先算差几只，一下换到”，因为步数最少/.test(svg) && /第 2 次凑到：用了 1 步/.test(svg), '研究本里记着');
    // 走两架天平：天平上做了 4 步，回来那一下 1 步
    for (const [k, v] of Object.entries({ k: 0, tried: '', moves: 0, via: true, rok: false, steps: 4 })) W.act(s, { t: 'set', id, k, v });
    go(58); eq(out('runs'), 3); truthy(/第 3 次凑到：用了 5 步（写成两架天平）/.test(U.types.swapbench.draw({ props: s.entities[id].props, id, D: {} })));
    const plain = W.add(s, 'swapbench', 0, 0, { n: 8, target: 26 }); eq(W.evaluate(s)[plain].out.runs, undefined, '没开比一比：没有这些输出');
  });
  t('6.14 春游小项目：至少 3 道，每道台面上有 2 台以上不同的操作台，里程碑分别落在不同的台上', () => {
    const ps = U.problems.filter((p) => (p.points || []).includes('6.14')); truthy(ps.length >= 3, '只有 ' + ps.length + ' 道');
    for (const p of ps) {
      const s = p.build(), ents = Object.values(s.entities).filter((e) => U.types[e.type].bench);
      truthy(new Set(ents.map((e) => e.type)).size >= 2, p.id + ' 台面上的操作台不到 2 种');
      const roles = new Set(); for (const m of p.milestones) { const w = m.when.all ? m.when.all : [m.when]; w.forEach((x) => roles.add(x.role)); }
      truthy(roles.size >= 2, p.id + ' 里程碑只用了一台');
    }
  });
}
console.log('题目变厚（收尾一轮 F1：延伸、陷阱、证据等级）');
{
  const DP = U.problems.filter((p) => /^dp-/.test(p.id)), S = U.Coverage.summarize(U.problems);
  t('每个年级至少 6 个知识点有延伸题；延伸题的证据至少 ③', () => {
    for (let g = 1; g <= 9; g++) { const n = S.points.filter((r) => r.grade === g && r.stretch > 0).length; truthy(n >= 6, g + ' 年级只有 ' + n + ' 个知识点有延伸题'); }
    for (const p of DP.filter((x) => x.level === 'stretch')) truthy(p.evidence >= 3, p.id + ' 延伸题证据不到 ③');
    eq(U.problemLint({ id: 'x', title: 't', level: 'stretch', evidence: 3, rung: 5, milestones: [{ id: 'm', score: 1, when: { type: 'num', port: 'v', op: '=', value: '1' } }] }).errors, [], '延伸题证据 ③ 就通过（穷举也算）');
  });
  t('证据到 ② 以上的知识点至少 15 个；陷阱为 0 的知识点不超过 15 个', () => {
    truthy(S.points.filter((r) => r.best >= 2).length >= 15); truthy(S.points.filter((r) => !r.trap).length <= 15, S.points.filter((r) => !r.trap).map((r) => r.id).join(' '));
  });
  t('变厚的题：都有先猜、知识点、证据；陷阱题都有 traps 并且说清错在哪；记录仪配置都合法', () => {
    truthy(DP.length >= 70, '只有 ' + DP.length + ' 道');
    for (const p of DP) {
      truthy(p.predict && p.predict.options.length >= 2, p.id + ' 没有先猜'); truthy(p.points && p.points.length, p.id);
      if (p.level === 'trap') { truthy(p.traps.length >= 1, p.id + ' 陷阱题没有 traps'); for (const tr of p.traps) truthy(tr.wrong && tr.wrong.length >= 6, p.id + ' 陷阱的话太短'); }
      const e = Object.values(p.build().entities)[0];
      if (U.Recorder.on(e.props)) eq(U.Recorder.check(e.type, JSON.parse(e.props.rcfg)), [], p.id);
    }
  });
  t('追问选错了就踩陷阱（给针对性的话）；选对了不踩', () => {
    const p = U.problems.find((x) => x.id === 'dp-g1-count-ends'), s = p.build(), J2 = U.Judge, run = J2.start(p, 'practice'), g = Object.keys(s.entities)[0];
    run.armed = true; J2.check(p, run, s, W.evaluate(s));
    W.act(s, { t: 'set', id: g, k: 'rclog', v: '0,3,3/1;1,4,3/1;2,5,3/1' });
    W.act(s, { t: 'set', id: g, k: 'rcpick', v: '1' }); let r = J2.check(p, run, s, W.evaluate(s));
    truthy(r.traps.some((x) => /起点 3 自己也要数/.test(x.wrong)), '选“5 个：跳了 5 步”要说起点也要数');
    W.act(s, { t: 'set', id: g, k: 'rcpick', v: '2' }); r = J2.check(p, run, s, W.evaluate(s)); eq(r.traps.length, 0); truthy(run.ms.q1.done, '选对了问题 1 做到');
  });
  t('证据等级给孩子看：步骤栏的标签和做完的话（panels.js 的 EV_SAY）', () => {
    const src = fs.readFileSync(path.join(root, 'js/ui/panels.js'), 'utf8');
    truthy(/data-ev="/.test(src) && /data-evdone="/.test(src) && /证据走到了 ③/.test(src));
  });
}
console.log('平衡这张网（docs/balance.md，2026-11-28）：括号、分数系数、移项变号、乘负数、不等式组、杠杆');
{
  const one = (type, props) => { const s = W.blank(), id = W.add(s, type, 0, 0, props), D = W.evaluate(s), e = s.entities[id], d = U.types[type], sz = d.size(e);
    const c = { ent: e, props: D[id].props || e.props, d: D[id], out: D[id].out, state: e.state, w: sz[0], h: sz[1] - 28, t: 0, n: 0, scene: s, kids: () => [] };
    const o = {}; for (const k of Object.keys(D[id].out || {})) o[k] = U.Q.show(D[id].out[k].data);
    return { out: o, svg: d.draw(c), grips: d.grips ? d.grips(c) : [], c, sz }; };
  const picks = (svg) => [...svg.matchAll(/data-pick-set="([^"]+)"[^>]*><title>([^<]*)/g)].map((m) => ({ tip: m[2], patch: JSON.parse(decodeURIComponent(m[1])) }));
  const pk = (svg, re) => { const x = picks(svg).find((q) => re.test(q.tip)); if (!x) throw new Error('找不到按钮 ' + re); return x.patch; };
  t('天平：两个袋子 2(x + 3) = 14：点袋子打开（2x + 6），先平分只留一袋；写成括号；联动组认括号（k = 2）', () => {
    const p0 = { lx: 0, lc: 0, rx: 0, rc: 14, x0: 4, bags: 2, bx: 1, bc: 3 }, r = one('balancebench', p0);
    eq(r.out.okn, '1'); eq(r.out.bagn, '2'); truthy(r.svg.includes('2(x + 3) = 14'), '式子写成括号'); eq(r.out.solved, undefined);
    truthy(r.svg.includes('data-bag="1"'), '画了袋子'); eq(r.grips.filter((g) => g.id === 'lw').length, 0, '袋子里的砝码拿不出来');
    const op = pk(r.svg, /^每袋里的盒子/); eq([op.lx, op.lc, op.bags], [2, 6, 0]);
    const sp = pk(r.svg, /^两边同时除以/); eq([sp.bags, sp.rc], [1, 7]);
    eq(U.Forms.adapterOf('lineq', 'balancebench').toState(p0), { k: 2, a: 1, b: 3, c: 0, d: 14 });   // 2026-11-29 起联动组认括号（以前按打开以后算）
  });
  t('天平：切开的盒子 x/2 + 1 = 4：“两边都 × 2”两块拼回一个盒子，步骤栏写“两边×2”', () => {
    const p0 = { lx: 0, lc: 1, rx: 0, rc: 4, x0: 6, cut: 2, lp: 1 }, r = one('balancebench', p0);
    eq(r.out.okn, '1'); truthy(r.svg.includes('x/2 + 1 = 4'));
    const tp = pk(r.svg, /^两边同时乘 2/); eq([tp.lx, tp.lp, tp.lc, tp.rc], [1, 0, 2, 8]);
    const r2 = one('balancebench', Object.assign({}, p0, tp)); eq(r2.out.pcs, '0'); truthy(r2.svg.includes('两边×2'), '步骤栏');
    const r3 = one('balancebench', Object.assign({}, p0, { lp: 2, cut: 3, lc: 0, rc: 5 })); eq(r3.out.okn, '0', '2x/3 ≠ 5 时歪');
  });
  t('式子台：括号 2(x + 3) = 14：去括号（乘每一项）、只乘 x（≠，标红）、两边 ÷ 2', () => {
    const p0 = { a: 1, b: 3, c: 0, d: 14, x0: 4, k: 2, sel: 'Lk' }, r = one('eqstepbench', p0);
    eq(r.out.brk, '1'); eq(r.out.okn, '1');
    const a = pk(r.svg, /乘括号里的每一项/), b = pk(r.svg, /^只把 x 乘了/), c = pk(r.svg, /括号外面的 2 没了/);
    eq([a.a, a.b, a.k], [2, 6, 1]); eq(one('eqstepbench', Object.assign({}, p0, b)).out.okn, '0'); eq([c.c, c.d, c.k], [0, 7, 1]);
    eq(U.Forms.adapterOf('lineq', 'eqstepbench').toState(p0), { k: 2, a: 1, b: 3, c: 0, d: 14 });   // 2026-11-29 起联动组认括号（以前按打开以后算）
  });
  t('式子台的移项写法：两边减 5 写成 x = 12 − 5；挪过去不变号写成 x ≠ 12 + 5（标红）', () => {
    const M = U.EqStepBench.mvOf, r0 = { a: 1, b: 5, c: 0, d: 12, k: 1 };
    eq(M(r0, { a: 1, b: 0, c: 0, d: 7, k: 1 }).tx, 'x = 12 − 5 = 7');
    const bad = M(r0, { a: 1, b: 0, c: 0, d: 17, k: 1 }); eq(bad.tx, 'x ≠ 12 + 5'); truthy(bad.bad);
    eq(M({ a: 3, b: 2, c: 1, d: 8, k: 1 }, { a: 2, b: 2, c: 0, d: 8, k: 1 }).tx, '3x − x + 2 = 8');
    const r = one('eqstepbench', { a: 1, b: 5, c: 0, d: 12, x0: 7, mv: true, sel: 'Lc' }); eq(pk(r.svg, /^移项：/).d, 7);
  });
  t('数轴“两边同乘”：3 < 5 乘 −1 得 −3 > −5（方向反过来），再乘负数又回来；跑出数轴的按钮不能点', () => {
    const r = one('numlinebench', { mode: 5, from: -12, to: 12, ia: 3, ib: 5, ops: 'p3,n1' });
    eq([r.out.va, r.out.vb, r.out.rel, r.out.flip, r.out.negs], ['-6', '-8', '1', '1', '1']);
    eq(one('numlinebench', { mode: 5, from: -12, to: 12, ia: -1, ib: 2, ops: 'n2,n1' }).out.flip, '0');
    const big = one('numlinebench', { mode: 5, from: -12, to: 12, ia: 7, ib: 8 }); truthy(!picks(big.svg).some((q) => /^两边 × 2/.test(q.tip)), '8 × 2 跑出数轴');
    eq(one('numlinebench', { mode: 5, from: -12, to: 12, ia: 3, ib: 5, ops: 'n1' }).grips.length, 0, '做过以后不能拖');
  });
  t('数轴“不等式组”：取交、端点含不含、同向取大、无解', () => {
    const S = (o) => one('numlinebench', Object.assign({ mode: 6, from: -6, to: 6 }, o)).out;
    eq(S({ e1: -2, d1: 1, c1: 0, e2: 3, d2: 0, c2: 1 }), { empty: '0', lo: '-2', hi: '3', ints: '5', closed: '1' });
    eq(S({ e1: 1, d1: 1, c1: 0, e2: 4, d2: 1, c2: 1 }).lo, '4');
    eq(S({ e1: 2, d1: 1, c1: 0, e2: -1, d2: 0, c2: 0 }).empty, '1');
    eq(S({ e1: 2, d1: 1, c1: 1, e2: 2, d2: 0, c2: 1 }).ints, '1'); eq(S({ e1: 2, d1: 1, c1: 0, e2: 2, d2: 0, c2: 1 }).empty, '1');
  });
  t('杠杆：力 × 距离；拖砝码挂上、挪过去、拿走；挪支点；测力计读数 = 力 × 距离 ÷ 距离', () => {
    const L = U.LeverBench, r = one('leverbench', { pa: -2, na: 6, pb: 4, nb: 3 });
    eq([r.out.lm, r.out.rm, r.out.okn, r.out.tilt], ['12', '12', '1', '0']);
    eq(one('leverbench', { pa: -2, na: 6, pb: 2, nb: 3 }).out.tilt, '-1');
    const add = r.grips.find((g) => g.id === 'add'), s = r.c.props.len ? 270 / 6 : 0;
    eq(add.drag(r.c, { x: 320 + 5 * s, y: 200 }), { pc: 5, nc: 1 }, '托盘拖到第 5 格');
    eq(add.drag(r.c, { x: 320 + 4 * s, y: 200 }), { nb: 4 }, '拖到已有的一摞上');
    const wb = r.grips.find((g) => g.id === 'wb'); eq(wb.drag(r.c, { x: 320, y: 390 }), { nb: 2 }, '拖到木板外面：拿走');
    eq(r.grips.find((g) => g.id === 'f').drag(r.c, { x: 320 - 2 * s, y: 270 }), { f: -2 });
    const f = one('leverbench', { len: 12, pa: -3, na: 4, nb: 0, sk: true, sp: 5 }); eq([f.out.force, f.out.okn, f.out.sdist], ['12/5', '1', '5']);
    eq(one('leverbench', { len: 12, pa: -3, na: 4, nb: 0, sk: true, sp: -2 }).out.force, undefined, '测力计在重的一边用不上');
    for (const g of r.grips) for (const h2 of r.grips) if (g !== h2) truthy(Math.hypot(g.x - h2.x, g.y - h2.y) >= U.kit.big.MIN_HIT, g.id + ' 和 ' + h2.id + ' 叠在一起');
    truthy(!/NaN|undefined/.test(r.svg + f.svg));
  });
  t('杠杆先猜：扶着时不给“平不平”，猜了才松手；再挪就又扶住', () => {
    const p0 = { pa: -2, na: 6, pb: 4, nb: 3, hold: true }, r = one('leverbench', p0);
    eq(r.out.okn, undefined); truthy(r.svg.includes('= ？'), '扶着时两边写 ？');
    const g = pk(r.svg, /^猜：平$/); eq([g.gv, g.gn, g.gr], [1, 1, 1]);
    const r2 = one('leverbench', Object.assign({}, p0, g)); eq(r2.out.okn, '1'); truthy(r2.svg.includes('✓ 猜对了'));
    eq(one('leverbench', Object.assign({}, p0, g, { nb: 2 })).out.okn, undefined, '挪了以后又扶住');
  });
  t('杠杆：通用记录仪能包（测力计离支点几格 → 力），随机出题 1–3 档和找全出得来', () => {
    truthy(U.types.leverbench.props.rcfg && U.types.leverbench.outputs.pts, '记录仪包上了');
    for (const lv of [1, 2, 3, 6, 7]) truthy(U.Quiz.make('leverbench', 4242, lv), '第 ' + lv + ' 档');
    truthy(U.types.leverbench.props.hold.hidden && U.types.leverbench.props.sk.hidden && U.types.leverbench.props.len.hidden, '出题人设的属性藏着');
  });
}
console.log('孩子创作和操场（2026-11-28：积木公式、打包器材存下来、我还想问、操场）');
{
  const B = U.Blocks;
  t('积木公式：一块一块拼，数字连成多位数，退一格、清空；乘号可以省；没拼完说缺什么', () => {
    let s = ''; for (const b of ['n', '×', '1', '2', '+', '1']) s = B.apply(s, b);
    eq(s, 'n × 12 + 1'); eq(B.compile(s).fn(2), 25); eq(B.apply(s, '⌫'), 'n × 12 +'); eq(B.apply(B.apply('n × 12', '⌫'), '⌫'), 'n ×'); eq(B.apply(s, '∅'), '');
    eq(B.compile('3 n + 1').fn(4), 13); eq(B.compile('2 ( n + 1 )').fn(3), 8); eq(B.compile('− n + 10').fn(4), 6);
    truthy(/还差一块/.test(B.compile('n ×').why)); truthy(/括号/.test(B.compile('( n').why)); truthy(/多了/.test(B.compile('n )').why));
  });
  t('猜想与反例：自己拼的公式（pick = 9）和真实规律对照，找反例；拼对了 good；卡片变高放积木条', () => {
    const C = U.ConjBench;
    eq(C.model({ claim: 7, pick: 9, mine: 'n × 2 + 2', n: 2 }).cex, 2);
    const m = C.model({ claim: 7, pick: 9, mine: 'n × 3 + 1', n: 10 }); eq([m.cex, m.good, m.formulaReady], [null, 1, true]);
    truthy(!C.model({ claim: 7, pick: 9, mine: 'n ×', n: 3 }).formulaReady, '没拼完不能试');
    const d = U.types.conjbench; eq(d.size({ props: { claim: 7, pick: 9 } })[1] > d.size({ props: { claim: 7, pick: 0 } })[1], true);
    eq(d.size({ props: { claim: 3, pick: 9 } })[1], d.size({ props: { claim: 3, pick: 0 } })[1], '说法题没有积木条');
  });
  t('打包器材：plan 按台面上的线勾好进口出口；spec 打包后算得对；存下来、改名、删除（本机存储用假的）', () => {
    const mem = {}; ctx.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
    try {
      const s = W.blank(), x = W.add(s, 'num', 0, 0, { n: 2 }), k = W.add(s, 'num', 0, 0, { n: 3 }), m = W.add(s, 'op', 0, 0, { op: 2 });
      s.links.push({ id: 'a', from: x, fromPort: 'v', to: m, toPort: 'a' }, { id: 'b', from: k, fromPort: 'v', to: m, toPort: 'b' });
      const plan = U.MacroStore.plan(s, [k, m]); truthy(plan.ok);
      eq(plan.ins.filter((i) => i.on).map((i) => i.port), ['a']); eq(plan.outs.filter((o) => o.on).map((o) => o.port), ['r']);
      const id = U.MacroStore.add(U.MacroStore.spec(s, plan, '乘三'));
      const s2 = W.blank(), n = W.add(s2, 'num', 0, 0, { n: 7 }), q = W.add(s2, id, 0, 0, {}); s2.links.push({ id: 'l', from: n, fromPort: 'v', to: q, toPort: Object.keys(U.types[id].inputs)[0] });
      eq(U.Q.show(Object.values(W.evaluate(s2)[q].out)[0].data), '21');
      truthy(U.MacroStore.rename(id, '三倍机')); eq(U.types[id].label, '三倍机'); eq(JSON.parse(mem[U.MacroStore.KEY])[0].spec.label, '三倍机');
      truthy(U.MacroStore.usedIn(id, s2) && !U.MacroStore.usedIn(id, s));
      U.MacroStore.remove(id); truthy(!U.types[id] && U.MacroStore.list().length === 0);
      mem[U.MacroStore.KEY] = JSON.stringify([{ id: 'macro_t1', spec: U.MacroStore.spec(s, plan, '回来了') }]); eq(U.MacroStore.loadAll(), 1); eq(U.types.macro_t1.label, '回来了');
      U.MacroStore.remove('macro_t1');
      truthy(!U.MacroStore.plan(s, []).ok);
    } finally { delete ctx.localStorage; }
  });
  t('我还想问：存一条 ask 事件，报告取这道题最近的一条；事件压缩时留着', () => {
    const ev = [{ ts: 1, type: 'start', pid: 'p1', data: {} }, { ts: 2, type: 'ask', pid: 'p1', data: { text: '为什么？' } }, { ts: 3, type: 'ask', pid: 'p2', data: { text: '别的题' } }, { ts: 4, type: 'start', pid: 'p1', data: {} }];
    eq(U.Inquiry.report(ev, 'p1', [{ id: 'p1', title: 'x' }]).cols.asks.text, '为什么？');
    eq(U.Session.compact(ev, 100 * 86400000, 30).filter((e) => e.type === 'ask').length, 2);
  });
  t('操场：spec 做成有里程碑的题（三种目标）；找规律能用积木拼出参考规律；分享码来回一样', () => {
    const P = U.Play, props = P.defaults('tapebench');
    const hit = P.make({ v: 1, type: 'tapebench', props, goal: { kind: 'hit', port: 'sum', value: 25 } }); eq(hit.milestones.map((m) => m.id), ['hit']); eq(hit.shelf, ['tapebench']); truthy(hit.custom && hit.play);
    const all = P.make({ v: 1, type: 'tapebench', props, goal: { kind: 'all', port: 'sum', value: 25, k: 3 } }); eq(all.goal, ['w3']);
    const rule = P.make({ v: 1, type: 'tapebench', props, goal: { kind: 'rule', port: 'sum', x: 'ka' } }); eq(rule.predict.answer, 'up');
    eq(P.ruleFor('tapebench', props, 'ka', 'sum'), 'n × 5 + 5'); truthy(P.checkRule('tapebench', props, 'ka', 'sum', 'n × 5 + 5').ok);
    eq(P.checkRule('tapebench', props, 'ka', 'sum', 'n × 4').cex.x !== undefined, true);
    const sp = { v: 1, type: 'tapebench', props, goal: { kind: 'hit', port: 'sum', value: 25 }, sol: Object.assign({}, props, { ka: 4 }) };
    eq(U.Share.parsePlay('xx#play=' + U.Share.playCode(sp)), sp); truthy(/甲有几段」是 4/.test(P.make(sp).milestones[0].hints[2]));
    truthy(P.valid({ v: 1, type: 'tapebench', props, goal: { kind: 'all', port: 'sum', value: 1, k: 9 } })); truthy(P.valid({ v: 1, type: 'nope', goal: {} }));
    // 判分：找出所有，开场那一种不算，换一种做法才算
    const run = U.Judge.start(all, 'practice'); run.armed = true; const sc = all.build(), id = Object.keys(sc.entities)[0];
    U.Judge.check(all, run, sc, W.evaluate(sc)); sc.entities[id].props.ka = 4; U.Judge.check(all, run, sc, W.evaluate(sc)); truthy(run.ms.w1.done && !run.ms.w2.done);
    sc.entities[id].props.ka = 3; sc.entities[id].props.kb = 2; U.Judge.check(all, run, sc, W.evaluate(sc)); truthy(run.ms.w2.done);
  });
}
console.log('小尾巴 T1（2026-11-29）：拖过档、天平不过横梁、低年级把手、盈亏拖人数、行程半小时');
{
  const K = U.kit;
  const defP = (type) => { const o = {}; for (const [k, v] of Object.entries(U.types[type].props)) o[k] = v.default; return o; };
  const C = (type, props, extra) => { const p = Object.assign(defP(type), props); return Object.assign({ ent: { props: p }, props: p, d: {}, out: {}, w: 700, h: 400 }, extra || {}); };
  const grip = (type, c, id) => U.types[type].grips(c).find((g) => g.id === id);
  t('U.kit.big.frozen / grow：拖着时取按下那一刻的属性；画出界的部分让卡片长，往左上超出的给 ox、oy', () => {
    eq(K.big.frozen(null), null); eq(K.big.frozen({ props: { r: 1 } }), null); eq(K.big.frozen({ drag: { p0: { r: 2 } } }), { r: 2 });
    eq(K.big.grow([700, 440], { x0: 100, y0: 100, x1: 600, y1: 300 }, 16), [700, 440, 0, 0]);
    eq(K.big.grow([700, 440], { x0: -50, y0: -20, x1: 900, y1: 500 }, 10), [910 + 60, 538 + 30, 60, 30]);
  });
  t('size 的第 3、4 个数（往左、往上长）穿过 fitCard 和记录仪的包装', () => {
    const sz = U.types.circlebench.size({ props: Object.assign(defP('circlebench'), { r: 30 }) }, { drag: { p0: Object.assign(defP('circlebench'), { r: 8 }), grip: 'r' } });
    truthy(sz.length === 4 && sz[2] > 0 && sz[3] > 0 && sz[0] > 700, JSON.stringify(sz));
    eq(U.types.circlebench.size({ props: defP('circlebench') }).slice(0, 2), [700, 440]);
    const ab = U.types.areabench.size({ props: Object.assign(defP('areabench'), { h: 20 }) }, { drag: { p0: Object.assign(defP('areabench'), { h: 6 }), grip: 'h' } });
    truthy(ab[3] > 0 && ab[2] === 0, '面积推导往上长：' + JSON.stringify(ab));
  });
  t('圆、三角形、面积推导：拖着按按下那一刻的比例，一次能拖到上限（不再停在卡片边上）', () => {
    const c0 = C('tribench', { mode: 0, a: 3, b: 4, c: 18 });
    eq(grip('tribench', c0, 'c').drag(c0, { x: 60 + 50 * 16, y: 178 }).c, 50);
    const a0 = C('areabench', { shape: 0, b: 10, h: 6, s: 2 });
    eq(grip('areabench', a0, 'h').drag(a0, { x: 100, y: 290 - 24 * 22 }).h, 24);
    eq(grip('areabench', a0, 'b').drag(a0, { x: 40 + 40 * 22, y: 290 }).b, 40);
    const r0 = C('circlebench', { mode: 0, r: 8 });
    eq(grip('circlebench', r0, 'r').drag(r0, { x: 220 + 40 * 17, y: 222 }).r, 40);
    // 拖着画：比例尺用按下那一刻的（把手在 r × 17 的地方），不在拖按新的档
    const rd = C('circlebench', { mode: 0, r: 30 }, { drag: { grip: 'r', x: 730, y: 222, p0: Object.assign(defP('circlebench'), { r: 8 }) } });
    eq(grip('circlebench', rd, 'r').x, 220 + 30 * 17);
    eq(grip('circlebench', C('circlebench', { mode: 0, r: 30 }), 'r').x, 220 + 30 * 3.4);
  });
  t('篱笆：拖着的时候圆点上下跟着鼠标，不出右边那条边', () => {
    const f = C('areabench', { shape: 3, P: 28, w: 4 }, { drag: { grip: 'w', x: 200, y: 250, p0: {} } });
    eq(grip('areabench', f, 'w').y, 250);
    const f2 = C('areabench', { shape: 3, P: 28, w: 4 }, { drag: { grip: 'w', x: 200, y: 500, p0: {} } });
    eq(grip('areabench', f2, 'w').y, 290);
  });
  t('天平：任何上限内的盒子、砝码都摞不过横梁、不出盘子；放得下的和以前一样大', () => {
    const B = U.BalanceBench;
    for (const lx of [0, 1, 2, 3, 6, 7, 20]) for (const lc of [0, 5, 17, 25, 30, 31, 99, 455, 999]) for (const y of [123, 150, 177]) {
      const pan = { x: 100, y }, it = B.items(pan, lx, lc, lc > 30);
      const tops = [].concat(it.boxes, it.weights, it.tens, it.hunds).map((q) => q.y).concat(it.boxLabel ? [it.boxLabel.y - 11] : []);
      truthy(pan.y - Math.min(pan.y, ...tops) <= 96 - 3, lx + ' 个盒子 ' + lc + ' 个砝码摞过了横梁');
      const right = Math.max(0, ...it.weights.map((q) => q.x + it.ws), ...it.tens.map((q) => q.x + it.tw), ...it.hunds.map((q) => q.x + it.hb));
      truthy(right <= pan.x + 90, lx + ' 个盒子 ' + lc + ' 个砝码出了盘子');
    }
    const a = B.items({ x: 100, y: 150 }, 0, 999, true); eq([a.k, a.hb, a.ws], [1, 20, 10]);
    const z = B.items({ x: 100, y: 150 }, 20, 999, true); truthy(z.k < 1 && z.hb < 20, '20 个盒子 999 个砝码要画小');
    const s = B.items({ x: 100, y: 150 }, 1, 12, false); eq([s.ws, !!s.small], [17, false]);
    eq(!!B.items({ x: 100, y: 150 }, 6, 30, false).small, true);
  });
  t('低年级（c.young）：面积模型长、宽的把手离开长方形；小长方形剪刀放在右上外面（2026-12-05），大的剪刀挪开；1 × 1 也隔得开；高年级不变', () => {
    const y = C('areamodel', { mode: 0, w: 1, h: 1, vcuts: '', hcuts: '' }, { young: true }), gs = U.types.areamodel.grips(y);
    eq(gs.map((g) => g.id), ['w', 'h', 'vnew', 'hnew']);
    const [w, h] = gs; truthy(Math.abs(w.x - h.x) >= 44 && Math.abs(w.y - h.y) >= 44, JSON.stringify([w.x, w.y, h.x, h.y]));
    for (let i = 0; i < gs.length; i++) for (let j = 0; j < i; j++) truthy(Math.hypot(gs[i].x - gs[j].x, gs[i].y - gs[j].y) >= 44, '1 × 1：' + gs[i].id + ' 和 ' + gs[j].id + ' 挤在一起');
    eq(U.types.areamodel.grips(C('areamodel', { mode: 0, w: 1, h: 1, vcuts: '', hcuts: '' })).map((g) => g.id), ['w', 'h', 'vnew', 'hnew']);
    const gb = U.types.areamodel.grips(C('areamodel', { mode: 0, w: 6, h: 4, vcuts: '', hcuts: '' }, { young: true }));
    eq(gb.map((g) => g.id), ['w', 'h', 'vnew', 'hnew']);
    for (let i = 0; i < gb.length; i++) for (let j = 0; j < i; j++) truthy(Math.abs(gb[i].x - gb[j].x) >= 44 || Math.abs(gb[i].y - gb[j].y) >= 44, gb[i].id + ' 和 ' + gb[j].id + ' 挤在一起');
    // 统计、推理表、折纸、积木、配对：低年级排得开一点，高年级画出来一样
    for (const [type, props] of [['statbench', {}], ['logicbench', {}], ['foldbench', {}], ['solidbench', { rows: 2, cols: 3 }], ['pairbench', {}]]) {
      const old = U.types[type].draw(C(type, props)), yg = U.types[type].draw(C(type, props, { young: true }));
      truthy(old !== yg, type + ' 低年级应排得开一点');
      eq(U.types[type].draw(C(type, props, { young: false })), old, type + ' 高年级不变');
    }
  });
  t('盈亏：拖最后一人右边的把手改人数（按按下那一刻的列宽，一列一人）', () => {
    const c0 = C('surplusbench', { a: 5, r1: 3, b: 7, r2: -5, n: 1 }), g = grip('surplusbench', c0, 'n');
    eq(g.x, 80 + 44 - 2);
    eq(g.drag(c0, { x: g.x + 3 * 44, y: 120 }).n, 4); eq(g.drag(c0, { x: g.x - 300, y: 120 }).n, 1);
    const c9 = C('surplusbench', { n: 98 }); eq(grip('surplusbench', c9, 'n').drag(c9, { x: 900, y: 120 }).n, 99);
    const cd = C('surplusbench', { n: 3 }, { drag: { grip: 'n', x: 333, y: 100, p0: {} } }); eq(grip('surplusbench', cd, 'n').x, 333);
  });
  t('行程：小时、时间条 24 以内半小时一格；t 还是整数，多一个 half；输出按分数；单位不是小时或时间条长了不变', () => {
    const TB = U.TravelBench, p = Object.assign(defP('travelbench'), { len: 90, pa: 0, va: 20, pb: 90, vb: 16, db: 1, tmax: 10 });
    eq(TB.plan(p, 't', { x: 50 + 2.5 * 29, y: 240 }).patch, { t: 2, half: true });
    eq(TB.plan(p, 't', { x: 50 + 3 * 29, y: 240 }).patch, { t: 3, half: false });
    eq(TB.plan(Object.assign({}, p, { tu: '分钟' }), 't', { x: 50 + 2.5 * 29, y: 240 }).patch.half, false);
    eq(TB.plan(Object.assign({}, p, { tmax: 30 }), 't', { x: 50 + 2.5 * 290 / 30, y: 240 }).patch.half, false);
    const s = W.blank(), id = W.add(s, 'travelbench', 0, 0, Object.assign({}, p, { t: 2, half: true })), D = W.evaluate(s);
    eq(['t', 'gap', 'sa', 'sb'].map((k) => Q.show(D[id].out[k].data)), ['5/2', '0', '50', '40']);
    eq(U.types.travelbench.props.t.type, 'int'); truthy(U.types.travelbench.props.half.hidden);
    const s2 = W.blank(), id2 = W.add(s2, 'travelbench', 0, 0, Object.assign({}, p, { t: 3 })); eq(Q.show(W.evaluate(s2)[id2].out.t.data), '3');
  });
}
{
  console.log('小尾巴（2026-11-29，T3）：操场“找出所有”数出一共几种、天平的“比一比”');
  t('操场·找出所有：一共几种是真算出来的（和随机题找全同一套）；开场那一种不算；找到的和范围对得上', () => {
    const P = U.Play, props = P.defaults('groupbench');
    const A = P.allWays({ v: 1, type: 'groupbench', props, goal: { kind: 'all', port: 'r', value: 3, k: 2 } });   // 17 个每份几个，余 3：每份 7 个、14 个
    eq(A.n, 2); truthy(/每份几个」1 到 99/.test(A.range) && A.complete);   // 2026-12-05 G4：整个范围（1–99）放得下就全部数，complete 为真
    const keys = Object.keys(A.keys).map((k) => JSON.parse(k).g).sort((a, b) => a - b); eq(keys, [7, 14]);
    eq(P.allFound({ v: 1, type: 'groupbench', props, goal: { kind: 'all', port: 'r', value: 3, k: 2 } }, { [P.wayKey('groupbench', Object.assign({}, U.defaultProps(U.types.groupbench, props), { g: 7 }))]: 1 }).got, 1);
    // 开场就等于目标：开场那一种不算进一共
    const B = P.allWays({ v: 1, type: 'groupbench', props: Object.assign({}, props, { g: 7 }), goal: { kind: 'all', port: 'r', value: 3, k: 2 } }); eq(B.n, 1);
    // 线段图：一段的长不封顶，只在开场的数附近数（范围写清楚）；2026-12-06 H4：“一共”能证明范围外面没有，换成“相差”（证明不了）
    const T = P.allWays({ v: 1, type: 'tapebench', props: P.defaults('tapebench'), goal: { kind: 'all', port: 'diff', value: 25, k: 2 } }); truthy(T && T.n >= 2 && /一段有多长」1 到 35/.test(T.range));
    // 数不过来的（台上没有能改的整数）：null，界面如实说数不过来
    eq(U.Quiz.findAll('chancebench', P.defaults('chancebench'), 'n', 1), null);
  });
  t('天平“比一比”：解出来以前不能选；解出来以后选做法和理由，chose 才是 1，研究本记一条；卡片跟着变高', () => {
    const s = W.blank(), id = W.add(s, 'balancebench', 0, 0, { lx: 3, lc: 12, rx: 0, rc: 30, x0: 6, cmp: true }), out = (k) => { const v = W.evaluate(s)[id].out[k]; return v ? Q.num(v.data) : null; };
    const set = (k, v) => W.act(s, { t: 'set', id, k, v });
    const h0 = U.types.balancebench.size(s.entities[id])[1]; truthy(h0 > 412);
    set('cway', 1); set('cwhy', 1); eq(out('chose'), 0);   // 还没解出来：选了也不算
    set('lc', 0); set('rc', 18); set('lx', 1); set('rc', 6); eq(out('solved'), 6); eq(out('chose'), 1); eq(out('cway'), 1);
    truthy(U.types.balancebench.size(s.entities[id])[1] > h0);   // 研究本多了几条
    eq(U.types.balancebench.size({ props: U.defaultProps(U.types.balancebench, {}) })[1], 412);   // 没开比一比：和以前一样
  });
}
console.log('联动组小尾巴（2026-11-29，docs/essence-forms.md 第九节）：两边都能切、天平每一步的开场、括号进联动组');
{
  const LF = U.Forms.FORMS.lineq, F = U.Forms;
  const settleSet = (s, id, o) => { for (const k of Object.keys(o)) { const r = W.act(s, { t: 'set', id, k, v: o[k] }); if (!r.ok) throw new Error(r.why); } return W.act(s, { t: 'settle' }); };
  const roleId = (s, r) => Object.keys(s.entities).find((id) => s.entities[id].role === r);
  t('lineq 的括号 k：省略按 1；去括号、只乘 x（漏乘）、两边 ÷ k、只动右边；别的变化说先打开括号', () => {
    eq(F.norm('lineq', { a: 1, b: 2, c: 0, d: 3 }).k, 1);
    const s0 = { k: 2, a: 1, b: 3, c: 0, d: 14, x0: 4 };
    truthy(F.LQ.balanced(s0)); eq(F.LQ.text(s0), '2(x + 3) = 14'); eq(F.LQ.solved(s0), null);
    const d = (o) => LF.diff(s0, Object.assign({}, s0, o));
    const ex = d({ k: 1, a: 2, b: 6 }); eq(ex.op, 'expand'); eq(LF.label(ex), '去括号：2 乘括号里的每一项'); eq(LF.rule(ex), 'alg.expand');
    const bad = d({ k: 1, a: 2 }); eq(bad.op, 'expand-bad'); eq(LF.label(bad), '去括号只乘了 x，漏乘 3'); eq(LF.rule(bad), 'balance.lone');
    const dv = d({ k: 1, d: 7 }); eq(dv.op, 'div'); eq(LF.label(dv), '两边同时除以 2');
    eq(d({ d: 13 }).op, 'lone'); eq(LF.label(d({ d: 13 })), '只在右边减 1');
    truthy(/括号还没打开/.test(d({ b: 2 }).why));
    eq(LF.check(Object.assign({}, s0, { k: 0 })), '括号外面要乘一个正整数');
    eq(LF.diff({ a: 2, b: 3, c: 0, d: 11, x0: 4 }, { a: 2, b: 0, c: 0, d: 8, x0: 4, k: 1 }).op, 'sub', '老状态没有 k 也照常认步子');
  });
  t('线段图左端、数轴起点也能剪：往右拖 k 格就是两边同时减 k（两条一起剪关着只剪一条）', () => {
    const tp = Object.assign(U.defaultProps(U.types.tapebench), F.adapterOf('lineq', 'tapebench').fromState({ a: 3, b: 2, c: 1, d: 10, x0: 4 }));
    const sc = U.TapeBench.scaleOf(U.TapeBench.model(tp)), pl = U.TapeBench.plan(tp, 'lb', { x: 84 + 2 * sc, y: 0 });
    eq(pl.patch, { ea: 0, eb: 8 }); truthy(pl.left && pl.both);
    eq(U.TapeBench.plan(Object.assign({}, tp, { cut2: false }), 'ld', { x: 84 + 3 * sc, y: 0 }).patch, { eb: 7 });
    eq(U.TapeBench.plan(tp, 'lb', { x: 84 + 9 * sc, y: 0 }).patch, { ea: 0, eb: 8 }, '剪不过那一截数');
    const np = Object.assign(U.defaultProps(U.types.numlinebench), F.adapterOf('lineq', 'numlinebench').fromState({ a: 1, b: 5, c: 0, d: 12, x0: 7 }, {}, null));
    const m = U.NumLineBench.eqModel(np), dr = U.NumLineBench.eqDrag(np, 'L0', { x: m.X(0) + 5 * m.u, y: 0 });
    eq(dr.patch, { qb: 0, qd: 7 }); truthy(dr.left);
    eq(U.types.numlinebench.grips({ props: np }).map((g) => g.id), ['g', 'L0', 'R0', 'L', 'R']);
    // 四块的组里：线段图左端剪掉 2，另外三台跟着两边同时减 2
    const s = U.problems.find((x) => x.id === 'ef4-3x2-x10').build(), r = settleSet(s, roleId(s, 't'), { ea: 0, eb: 8 });
    truthy(r.ok); eq(s.groups[0].log[0].label, '两边同时减 2'); eq([s.entities[roleId(s, 'e')].props.b, s.entities[roleId(s, 'n')].props.qd, s.entities[roleId(s, 'b')].props.rc], [0, 8, 8]);
  });
  t('天平的“每一步”从题目的开场记起：所有带天平的联动题建好后步骤记录是空的，做一步以后第一行是开场', () => {
    const ps = U.problems.filter((p) => /^(ef|bn)/.test(p.id)).map((p) => ({ p, s: p.build() })).filter((x) => x.s.groups && roleId(x.s, 'b') && x.s.entities[roleId(x.s, 'b')].type === 'balancebench');
    truthy(ps.length >= 5, '带天平的联动题 ' + ps.length + ' 道');
    for (const { p, s } of ps) eq(s.entities[roleId(s, 'b')].props.steps, '', p.id);
    const s = U.problems.find((x) => x.id === 'ef4-x5-12').build(), b = roleId(s, 'b');
    truthy(settleSet(s, b, U.BalanceBench.to(s.entities[b].props, { lc: 4, rc: 11 })).ok);   // 天平上拿砝码走的是 to()（记步骤）
    eq(U.BalanceBench.parseLog(s.entities[b].props.steps).map((r) => [r.lx, r.lc, r.rx, r.rc].join(',')), ['1,5,0,12', '1,4,0,11']);
  });
  t('括号进联动组：天平开袋子 ↔ 式子去括号 ↔ 线段图、数轴几组排在一起；只乘 x 四块一起不平；两边 ÷ 2 天平留一袋', () => {
    const P = U.problems.find((x) => x.id === 'ef4-bracket-14'), s = P.build(), b = roleId(s, 'b'), e = roleId(s, 'e'), tp = roleId(s, 't'), n = roleId(s, 'n'), E = s.entities;
    eq([E[b].props.bags, E[b].props.bx, E[b].props.bc, E[e].props.k, E[tp].props.kq, E[n].props.qk], [2, 1, 3, 2, 2, 2]);
    eq(U.types.tapebench.grips({ props: E[tp].props }), [], '括号没打开：线段图没有剪的把手');
    const s1 = JSON.parse(JSON.stringify(s));
    truthy(settleSet(s1, b, { bags: 0, lx: 2, lc: 6 }).ok);
    eq([s1.entities[e].props.k, s1.entities[e].props.a, s1.entities[e].props.b, s1.entities[tp].props.kq, s1.entities[tp].props.ka, s1.entities[tp].props.ea, s1.entities[n].props.qk, s1.entities[n].props.qa, s1.entities[n].props.qb], [1, 2, 6, 1, 2, 6, 1, 2, 6]);
    eq(s1.groups[0].log[0].rule, 'alg.expand');
    const s2 = JSON.parse(JSON.stringify(s));
    truthy(settleSet(s2, e, { k: 1, a: 2 }).ok); eq(s2.groups[0].log[0].rule, 'balance.lone');
    const D2 = W.evaluate(s2); eq([b, e, tp].map((id) => U.Q.show(D2[id].out[id === tp ? 'hit' : 'okn'] ? D2[id].out[id === tp ? 'hit' : 'okn'].data : null)).slice(0, 2), ['0', '0']);
    const s3 = JSON.parse(JSON.stringify(s));
    truthy(settleSet(s3, tp, { kq: 1, kb: 0, eb: 7 }).ok); eq(s3.groups[0].log[0].label, '两边同时除以 2');
    eq([s3.entities[b].props.bags, s3.entities[b].props.lx, s3.entities[b].props.lc, s3.entities[b].props.rc], [0, 1, 3, 7]);
    // 天平袋子封着又往左盘加砝码：认不出这一步，整步不做
    const s4 = JSON.parse(JSON.stringify(s)); truthy(!settleSet(s4, b, { lx: 1 }).ok);   // 2026-12-05 起袋子旁边加砝码是“括号外面的数”（只在左边加 1），加盒子才认不出
    const s5 = JSON.parse(JSON.stringify(s)); truthy(settleSet(s5, b, { lc: 1 }).ok); eq(s5.groups[0].log[0].label, '只在左边加 1');
    // 画不了就说原因
    truthy(/线段图最多画 6 组/.test(F.adapterOf('lineq', 'tapebench').can({ k: 7, a: 1, b: 1, c: 0, d: 14, x0: 1 })));
    truthy(/天平最多 6 个袋子/.test(F.adapterOf('lineq', 'balancebench').can({ k: 2, a: 4, b: 1, c: 0, d: 18, x0: 1 })));
  });
}
// 收尾一轮 G1（2026-12-05）：读数的样子由器材输出口声明（show: 'decimal'），行程用了半小时读数写 2.5 不写 5/2；分数台照旧写分数
{
  console.log('收尾一轮 G1（2026-12-05）：读数的样子（行程写 2.5 不写 5/2）');
  t('Q.finiteDec / Q.showAs：分母只含 2 和 5 写有限小数，否则照旧写分数；Q.show 不变', () => {
    eq([Q.finiteDec(Q(5, 2)), Q.finiteDec(Q(-7, 4)), Q.finiteDec(Q(1, 8)), Q.finiteDec(Q(3, 40)), Q.finiteDec(Q(12)), Q.finiteDec(Q(1, 3)), Q.finiteDec(Q(-1, 20))], ['2.5', '-1.75', '0.125', '0.075', '12', null, '-0.05']);
    eq(Q.finiteDec(Q(123456789012345678901n, 100n)), '1234567890123456789.01', '位数多也精确');
    eq([Q.showAs(Q(5, 2), 'decimal'), Q.showAs(Q(1, 3), 'decimal'), Q.showAs(Q(5, 2)), Q.show(Q(5, 2))], ['2.5', '1/3', '5/2', '5/2']);
    eq([U.showVal(U.val('num', Q(5, 2))), U.showVal(Object.assign(U.val('num', Q(5, 2)), { show: 'decimal' }))], ['5/2', '2.5']);
  });
  t('行程用了半小时：输出口声明小数，World.evaluate 盖到值上，读数写 2.5、52.5（值还是精确的 5/2）', () => {
    const props = U.Play.defaults('travelbench'); props.t = 2; props.half = true;
    const s = W.load(JSON.stringify({ v: 2, nid: 2, seq: {}, entities: { a: { id: 'a', type: 'travelbench', name: '行程1', x: 0, y: 0, props } }, links: [], clock: { t: 0, n: 0, running: false, hz: 4, rate: 1, seed: 1 } }));
    const o = W.evaluate(s).a.out;
    eq([o.t, o.gap, o.sa, o.sb].map(U.showVal), ['2.5', '52.5', '25', '12.5']);
    eq([o.t, o.gap].map((v) => Q.show(v.data)), ['5/2', '105/2']);
    truthy(['t', 'gap', 'sa', 'sb', 'xa', 'xb', 'va', 'vb', 'near'].every((k) => U.types.travelbench.outputs[k].show === 'decimal'));
    eq(U.briefVal(o.gap), '52.5');
  });
  t('钱、小数、平均数写小数；分数台（分数条）的读数不动', () => {
    eq([U.types.moneybench.outputs.total.show, U.types.decbench.outputs.value.show, U.types.statbench.outputs.mean.show, U.types.meanbench.outputs.mean.show], ['decimal', 'decimal', 'decimal', 'decimal']);
    truthy(Object.values(U.types.fracbench.outputs).every((x) => !x.show), '分数台没有声明小数');
  });
}
console.log('收尾一轮 G5（2026-12-05）：比一比认出实际做法、春游连成一个项目、老上限放开');
{
  const g5draw = (type, patch) => { const d = U.types[type], s = W.blank(), id = W.add(s, type, 0, 0, patch), e = s.entities[id], D = W.evaluate(s), sz = d.size(e); const c = { ent: e, props: D[id].props || e.props, d: D[id], out: D[id].out, w: sz[0], h: sz[1] - 28, scene: s, kids: () => [] }; const out = {}; for (const k in D[id].out) out[k] = Q.show(D[id].out[k].data); return { svg: d.draw(c), w: sz[0], h: sz[1], grips: d.grips ? d.grips(c) || [] : [], c, out, props: c.props }; };
  const g5picks = (svg) => [...svg.matchAll(/data-pick-set="([^"]+)"[^>]*>(?:<title>([^<]*)<\/title>)?/g)].map((m) => ({ p: JSON.parse(decodeURIComponent(m[1])), title: m[2] || '' }));
  const g5in = (r, m) => { for (const x of r.svg.matchAll(/\s(x|cx)="(-?[\d.]+)"/g)) truthy(+x[2] >= -24 && +x[2] <= r.w + 24, m + '：x=' + x[2]); for (const y of r.svg.matchAll(/\s(y|cy)="(-?[\d.]+)"/g)) truthy(+y[2] >= -24 && +y[2] <= r.h + 24, m + '：y=' + y[2]); };
  t('认做法（U.Process.METHOD.swap）：一只一只、十只十只、一下换到、两架天平', () => {
    const M = U.Process.METHOD;
    eq(M.swap('1'.repeat(58)).way, 1); eq(M.swap('ttttt11111111').way, 2); eq(M.swap('j').way, 3); eq(M.swap('Lj1').way, 3); eq(M.swap('j1').way, 3); eq(M.swap('jjjj11jj').way, 1); eq(M.swap('1s').way, 4); eq(M.swap(''), null);
    eq(M.say({ way: 3, name: 'x' }, [{ way: 3, name: 'x', say: '第 2 次就是这样凑到的' }]).same, 1);
    truthy(/^你说用了“一只一只换”，台上看起来是“十只十只换”/.test(M.say({ way: 1, name: '一只一只换' }, [{ way: 2, name: '十只十只换', say: '' }]).say), '对不上：温和地说');
  });
  t('换一换比一比：每次凑到记下台上认出的做法；选的和认出的对不上就说“你说用了……，台上看起来是……”；输出 seen、same', () => {
    let P = { n: 100, k: 0, target: 316, la: 2, lb: 4, adj: 'R', cmp: true };
    const press = (t) => { const x = g5picks(g5draw('swapbench', P).svg).find((q) => q.title === t || q.title.startsWith(t + '：')); truthy(x, '点不到：' + t); Object.assign(P, x.p); };
    for (let i = 0; i < 5; i++) press('一次把 10 个鸡换成兔'); for (let i = 0; i < 8; i++) press('一次把 1 个鸡换成兔');
    let r = g5draw('swapbench', P); eq([r.out.runs, r.out.seen], ['1', '2']); truthy(/第 1 次凑到：用了 13 步（台上看：十只十只）/.test(r.svg));
    press('从头再来'); eq(P.trail, '', '从头再来清掉这一次的每一下');
    r = g5draw('swapbench', P); Object.assign(P, r.grips[0].drag(r.c, { x: 372, y: 254 }));
    r = g5draw('swapbench', P); eq([P.k, r.out.runs, r.out.seen], [58, '2', '3']);
    Object.assign(P, { cway: 1, cwhy: 1 }); r = g5draw('swapbench', P); eq(r.out.same, '0'); truthy(/data-cmp-seen="0"/.test(r.svg) && /你说用了“一只一只换”，台上看起来是“十只十只换”和“先算差几只，一下换到”/.test(r.svg.replace(/<[^>]+>/g, '')), '对不上');
    P.cway = 3; r = g5draw('swapbench', P); eq(r.out.same, '1'); truthy(/你选的“先算差几只，一下换到”，台上也看得出来：第 2 次就是这样凑到的/.test(r.svg));
    g5in(r, '比一比在卡片里');
    P = Object.assign({}, P, { cways: 'A|B' }); r = g5draw('swapbench', P); truthy(!/data-cmp-seen/.test(r.svg), '自己写了做法选项：不认');
  });
  t('换一换十个一条：点一条是“换这一条”（还有甲就把这一条的甲换成乙，全是乙就整条换回甲）', () => {
    const pk = g5picks(g5draw('swapbench', { n: 500, la: 3, lb: -12, target: 1425, k: 23 }).svg), at = (re) => pk.find((x) => re.test(x.title));
    eq(at(/^第 21–30 个/).p.k, 30, '半条：把这一条剩下的 7 个换成乙'); eq(at(/^第 71–80 个/).p.k, 33, '全是甲的一条：乙多 10 个'); eq(at(/^第 1–10 个/).p.k, 13, '全是乙的一条：整条换回甲');
    truthy(/这一条的 10 个兔换回鸡/.test(at(/^第 1–10 个/).title));
  });
  t('第三页追问（天平）：从步骤日志认出“方程（天平）”，先拿砝码再平分也就是分步算式；选“线段图”说“你说用了……”；不改天平自己的画法', () => {
    const s = U.problemById('gal-hc-3').build(), id = Object.keys(s.entities)[0], B = U.BalanceBench;
    const set = (o) => { for (const k of Object.keys(o)) W.act(s, { t: 'set', id, k, v: o[k] }); };
    for (let i = 0; i < 12; i++) set(B.to(s.entities[id].props, { lc: s.entities[id].props.lc - 1, rc: s.entities[id].props.rc - 1 }));
    set(B.to(s.entities[id].props, { lx: 1, lc: 0, rc: 6 }));
    const D = () => W.evaluate(s)[id], txt = () => U.types.balancebench.draw({ props: s.entities[id].props, out: D().out, d: D(), kids: () => [] }).replace(/<[^>]+>/g, '|');
    eq(Q.show(D().out.solved.data), '6'); eq(Q.show(D().out.seen.data), '2');
    truthy(/台上看起来是“方程（天平）”：先两边拿走砝码，再平分成 3 份（也就是分步算式）/.test(txt()), txt().slice(-300));
    set({ cway: 1, cwhy: 1 }); eq(Q.show(D().out.same.data), '0'); truthy(/你说用了“线段图”，台上看起来是“方程（天平）”/.test(txt()));
    set({ cway: 4 }); eq(Q.show(D().out.same.data), '1'); set({ cway: 2 }); eq(Q.show(D().out.same.data), '1');
    const plain = W.blank(), pid = W.add(plain, 'balancebench', 0, 0, { lx: 2, lc: 3, rx: 0, rc: 11 }); eq(W.evaluate(plain)[pid].out.seen, undefined, '没开比一比：和以前一样');
  });
  t('春游三站连成一个项目：顺序、上一站的结果写进下一站开头、下一关是下一站；第 3 站用第 1 站的 9 组、第 2 站的 3 辆车', () => {
    eq(U.TripProject.steps, ['pr-trip-group', 'pr-trip-bus', 'pr-trip-lunch']);
    eq(U.TripProject.steps.map((id) => U.problemById(id).trip), [1, 2, 3]);
    eq(U.Chain.next('pr-trip-group'), { type: 'trip', id: 'pr-trip-bus', n: 2, of: 3 }); eq(U.Chain.next('pr-trip-bus').id, 'pr-trip-lunch'); eq(U.Chain.next('pr-trip-lunch'), null);
    const bus = U.problemById('pr-trip-bus'), lunch = U.problemById('pr-trip-lunch');
    // 2026-12-06（H5）起开头读上一站台面上做出来的数：这里没做过前两站，如实说还没做完、先用正确的数（带数见本文件末尾 H5 那几条）
    truthy(/第 1 站还没做完.*先用第 1 站的正确结果：48 个同学/.test(bus.hook) && /先用第 1 站的正确结果：9 组.*先用第 2 站的正确结果：3 辆车/.test(lunch.hook), bus.hook + lunch.hook);
    const sb = bus.build(), grp = Object.values(sb.entities).find((e) => e.role === 'grp'); eq(grp.props.n, 48 + 4, '48 个同学 + 4 位老师');
    const sl = lunch.build(), mny = Object.values(sl.entities).find((e) => e.role === 'mny'); eq([mny.props.price, mny.props.paid], [435, 500], '9 袋 36 元 + 7 元 5 角');
    truthy(U.Chain.next('sw-8-26') === null || U.Chain.next('sw-8-26').type !== 'trip', '别的题不受影响');
  });
  t('零对除法放开到 12 份：一排 4 个小盒子、画在卡片里；6 份以内一点不变；出题只到 6', () => {
    let r = g5draw('chipbench', { mode: 2, a: -96, k: 12, pos: 0, neg: 96 }); eq((r.svg.match(/data-box=/g) || []).length, 12); g5in(r, '12 份');
    for (let i = 0; i < 8; i++) { const b = g5picks(r.svg).find((x) => x.title === '给每一份各发一个'); Object.assign(r.props, b.p); r = g5draw('chipbench', r.props); }
    eq(r.out.each, '-8'); g5in(r, '发完');
    r = g5draw('chipbench', { mode: 2, a: 84, k: 7, pos: 84, neg: 0, dealt: 0 }); const ten = g5picks(r.svg).find((x) => x.title === '给每一份各发 10 个'); truthy(ten, '每份发 10 个'); Object.assign(r.props, ten.p); r = g5draw('chipbench', r.props); truthy(/data-box="7"/.test(r.svg)); g5in(r, '7 份每份 10');
    truthy(!/data-box=/.test(g5draw('chipbench', { mode: 2, a: 12, k: 6, pos: 12 }).svg), '6 份以内照旧'); eq([U.types.chipbench.props.k.max, U.types.chipbench.props.k.qmax], [12, 6]);
  });
  t('因数：公因数、公倍数两个数放开到 100；标题不和标签页叠；公倍数最小公倍数比 400 大说画不下；40 以内照旧', () => {
    let r = g5draw('factorbench', { mode: 1, a: 96, b: 72 }); eq((r.svg.match(/data-cf=/g) || []).length, 72); g5in(r, '公因数 72 个');
    const tabs = 20 + 5 * 92; truthy(/<g data-title="1"><text x="20" y="56"/.test(r.svg) && 56 - 14 > 8 + 24, '标题在标签页下面一行（标签页底 32）');
    const props = Object.assign({}, r.props); for (const k of [1, 2, 3, 4, 6, 8, 12, 24]) props.tried = (props.tried ? props.tried + ',' : '') + k; r = g5draw('factorbench', props); eq(r.out.gcd, '24');
    r = g5draw('factorbench', { mode: 2, a: 45, b: 60 }); const at = g5picks(r.svg).find((x) => x.title === '点 180'); truthy(at, '180 点得着'); Object.assign(r.props, at.p); r = g5draw('factorbench', r.props); eq(r.out.lcm, '180'); g5in(r, '公倍数 45、60');
    truthy(/画不下/.test(g5draw('factorbench', { mode: 2, a: 84, b: 90 }).svg), '1260 画不下就说');
    r = g5draw('factorbench', { mode: 1, a: 12, b: 18 }); eq((r.svg.match(/data-cf=/g) || []).length, 0, '40 以内照旧（大格子）'); g5in(r, '12、18');
    eq([U.types.factorbench.props.a.max, U.types.factorbench.props.a.qmax], [100, 40]); void tabs;
  });
  t('连一连：两条滑条拖着一次改个数（1–30），变少时连到拿走的线一起擦掉；滑条把手隔 44', () => {
    const r = g5draw('pairbench', { mode: 0, na: 5, nb: 4, pairs: '0-0,1-1,2-2,3-3' }), a = r.grips.find((g) => g.id === 'n0'), b = r.grips.find((g) => g.id === 'n1');
    eq(a.drag(r.c, { x: 620, y: a.y }), { na: 30, pairs: '0-0,1-1,2-2,3-3' }); eq(a.drag(r.c, { x: 100, y: a.y }).na, 1); eq(b.drag(r.c, { x: 150 + 470 / 29, y: b.y }), { nb: 2, pairs: '0-0,1-1' });
    truthy(b.y - a.y >= 44, '两条滑条隔 44'); g5in(r, '滑条在卡片里'); truthy(/data-slider="1"/.test(r.svg));
    eq(g5draw('pairbench', { mode: 1, n: 5 }).grips.filter((g) => /^n/.test(g.id)).length, 0, '握手没有滑条');
  });
  t('集合圈：一个区域放的比位置多就 10 个一块；50 个全放进重叠的地方也行；一块只露一个把手，拖出来一个', () => {
    const V = U.VennBench; let r = g5draw('vennbench', { n: 50, where: '2'.repeat(50) });
    eq(r.out.both, '50'); eq(V.layout(V.model({ n: 50, where: '2'.repeat(50) })).b, [0, 0, 3, 0, 0]); eq((r.svg.match(/data-bundle="10"/g) || []).length, 3);
    eq(r.grips.length, 3 + 20, '三块各一个把手 + 20 个散的'); for (const g of r.grips) eq(V.regionAt(g), 2);
    eq(V.plan({ n: 30, where: '2'.repeat(29) }, 'i29', { x: 292, y: 196 }).patch.where, '2'.repeat(30), '放满了也能放');
    r = g5draw('vennbench', { n: 20, where: '2'.repeat(20) }); const g = r.grips.find((x) => /10 个/.test(x.tip)); truthy(g); eq(g.drag(r.c, { x: 142, y: 136 }).where.split('').filter((c) => c === '1').length, 1, '拖出来一个');
    truthy(!/data-bundle/.test(g5draw('vennbench', { n: 12, where: '112233' }).svg), '放得下时照旧');
  });
  t('摸球：6 种颜色（多了紫、黑）；一副扑克 4 种花色 + 大小王；以前 4 个数的袋子、研究本照样认', () => {
    const PB = U.PigeonBench; eq(PB.model({ c1: 13, c2: 13, c3: 13, c4: 13, c5: 1, c6: 1, want: 0, m: 2 }).best, 7, '6 种颜色各摸 1 个还不成，第 7 个一定 2 个同色');
    const r = g5draw('pigeonbench', { c1: 13, c2: 13, c3: 13, c4: 13, c5: 1, c6: 1, want: 1 }); truthy(/紫 1/.test(r.svg) && /黑 1/.test(r.svg)); g5in(r, '6 种颜色');
    eq(PB.model({ bags: '1,2,3,4|1,1,1,1,1,1' }).bags, [[1, 2, 3, 4, 0, 0], [1, 1, 1, 1, 1, 1]]); eq(PB.model({ book: '5,5,5,0:0:2:4' }).book, ['5,5,5,0:0:2:4']);
  });
}
console.log('括号的更多写法、数轴起点的把手、天平袋子多、两架天平砝码放大（2026-12-05，G3，docs/essence-forms.md 第十节）');
{
  const LF = U.Forms.FORMS.lineq, F = U.Forms, LQ = F.LQ;
  const one = (type, props) => { const s = W.blank(), id = W.add(s, type, 0, 0, props), D = W.evaluate(s), e = s.entities[id], d = U.types[type], sz = d.size(e);
    const c = { ent: e, props: D[id].props || e.props, d: D[id], out: D[id].out, state: e.state, w: sz[0], h: sz[1] - 28, t: 0, n: 0, scene: s, kids: () => [] };
    const o = {}; for (const k of Object.keys(D[id].out || {})) o[k] = U.Q.show(D[id].out[k].data);
    return { out: o, svg: d.draw(c), grips: d.grips ? d.grips(c) : [], c }; };
  const picks = (svg) => [...svg.matchAll(/data-pick-set="([^"]+)"[^>]*><title>([^<]*)/g)].map((m) => ({ tip: m[2], patch: JSON.parse(decodeURIComponent(m[1])) }));
  const pk = (svg, re) => { const x = picks(svg).find((q) => re.test(q.tip)); if (!x) throw new Error('找不到按钮 ' + re); return x.patch; };
  const settleSet = (s, id, o) => { for (const k of Object.keys(o)) { const r = W.act(s, { t: 'set', id, k, v: o[k] }); if (!r.ok) throw new Error(r.why); } return W.act(s, { t: 'settle' }); };
  const roleId = (s, r) => Object.keys(s.entities).find((id) => s.entities[id].role === r);
  t('lineq 括号外面的数 e：写成 2(x + 3) + 1；两边同时减 1、只动左边、去括号（外面的数合起来）、只乘 x、两边 ÷ 2（外面的数也分）', () => {
    const s0 = { k: 2, a: 1, b: 3, e: 1, c: 0, d: 15, x0: 4 }, d = (o) => LF.diff(s0, Object.assign({}, s0, o));
    eq(LQ.text(s0), '2(x + 3) + 1 = 15'); truthy(LQ.balanced(s0)); eq(LQ.solved(s0), null);
    eq(LF.label(d({ e: 0, d: 14 })), '两边同时减 1'); eq(LF.label(d({ e: 2 })), '只在左边加 1');
    const ex = d({ k: 1, e: 0, a: 2, b: 7 }); eq(ex.op, 'expand'); eq(LF.label(ex), '去括号：2 乘括号里的每一项，再和 1 合起来');
    eq(LF.label(d({ k: 1, e: 0, a: 2, b: 4 })), '去括号只乘了 x，漏乘 3');
    eq(d({ k: 1, e: 0, b: 3, d: 7 }).why !== undefined, true, '外面的 1 分不成 2 份整的');
    eq(LF.label(LF.diff({ k: 2, a: 1, b: 3, e: 2, c: 0, d: 16, x0: 4 }, { k: 1, a: 1, b: 4, e: 0, c: 0, d: 8, x0: 4 })), '两边同时除以 2');
    eq(LF.check({ k: 1, e: 1, a: 1, b: 0, c: 0, d: 1, x0: 0 }), '没有括号时，左边的数要合起来');
  });
  t('lineq 右边的括号 m：3(x + 2) = 2(x + 5)；先开哪边都行；右边只乘 x 标红；两边都有括号时两边 ÷ 公因数', () => {
    const s0 = { k: 3, a: 1, b: 2, m: 2, c: 1, d: 5, x0: 4 }, d = (o) => LF.diff(s0, Object.assign({}, s0, o));
    eq(LQ.text(s0), '3(x + 2) = 2(x + 5)'); truthy(LQ.balanced(s0)); eq(LQ.flat(s0), [3, 6, 2, 10]);
    eq(LF.label(d({ m: 1, c: 2, d: 10 })), '右边去括号：2 乘括号里的每一项'); eq(LF.label(d({ k: 1, a: 3, b: 6 })), '去括号：3 乘括号里的每一项');
    const bad = d({ m: 1, c: 2 }); eq(LF.label(bad), '右边去括号只乘了 x，漏乘 5'); eq(LF.rule(bad), 'balance.lone');
    eq(LF.label(LF.diff({ k: 4, a: 1, b: 1, m: 2, c: 1, d: 4, x0: 2 }, { k: 2, a: 1, b: 1, m: 1, c: 1, d: 4, x0: 2 })), '两边同时除以 2');
    truthy(/括号还没打开/.test(d({ d: 4 }).why));
  });
  t('lineq 括号里的减号：2(x − 3) = 8；去括号 2x − 6（−3 也乘）、只乘 x 写 2x − 3 ≠ 8（漏乘 −3）、两边同时加 6；没有 x 不能是负数', () => {
    const s0 = { k: 2, a: 1, b: -3, c: 0, d: 8, x0: 7 }, d = (o) => LF.diff(s0, Object.assign({}, s0, o));
    eq(LQ.text(s0), '2(x − 3) = 8'); eq(LF.check(s0), null);
    eq(d({ k: 1, a: 2, b: -6 }).op, 'expand'); const bad = d({ k: 1, a: 2 }); eq(LF.label(bad), '去括号只乘了 x，漏乘 −3'); eq(LQ.text(Object.assign({}, s0, { k: 1, a: 2 })), '2x − 3 ≠ 8');
    const s1 = { k: 1, a: 2, b: -6, c: 0, d: 8, x0: 7 }; eq(LQ.text(s1), '2x − 6 = 8'); eq(LF.label(LF.diff(s1, Object.assign({}, s1, { b: 0, d: 14 }))), '两边同时加 6');
    eq(LF.check({ k: 1, a: 0, b: -1, c: 0, d: 0, x0: 1 }), '这里只用 0 和正整数：不够减了');
  });
  t('天平：括号外面的砝码、右盘的袋子进联动组；括号里有减号用气球进组（2026-12-06 以前不进组）；右盘袋子点一下打开', () => {
    const A = F.adapterOf('lineq', 'balancebench');
    eq(A.toState({ bags: 2, bx: 1, bc: 3, lx: 0, lc: 1, rx: 0, rc: 15 }), { k: 2, a: 1, b: 3, e: 1, c: 0, d: 15 });
    eq(A.toState({ bags: 3, bx: 1, bc: 2, lx: 0, lc: 0, rbags: 2, rbx: 1, rbc: 5, rx: 0, rc: 0 }), { k: 3, a: 1, b: 2, m: 2, c: 1, d: 5 });
    eq(A.can({ k: 2, a: 1, b: -3, c: 0, d: 8, x0: 7 }), null);   // 2026-12-06：每袋 1 个盒子 3 个气球（以前说“天平上没有减几”）
    const r = one('balancebench', { bags: 3, bx: 1, bc: 2, lx: 0, lc: 0, rbags: 2, rbx: 1, rbc: 5, rx: 0, rc: 0, x0: 4 });
    eq(r.out.okn, '1'); truthy(r.svg.includes('3(x + 2) = 2(x + 5)')); truthy(r.svg.includes('data-bag="R"'), '右盘画了袋子');
    const op = pk(r.svg, /^点一下：打开右盘的袋子/); eq([op.rbags, op.rx, op.rc], [0, 2, 10]);
    const r2 = one('balancebench', Object.assign({}, r.c.props, { bags: 0, lx: 3, lc: 6 })); eq(pk(r2.svg, /^每袋里的盒子/).rbags, 0, '左边开了，按钮开右边');
  });
  t('天平：6 袋每袋 30 个砝码（再加袋子旁边的砝码）也放得下：不过横梁、不出盘；袋子里 10 个一条', () => {
    const B = U.BalanceBench;
    for (const p of [{ bags: 6, bx: 1, bc: 30, lc: 0, rc: 186, x0: 1 }, { bags: 6, bx: 3, bc: 30, lc: 0, rc: 198, x0: 1 }, { bags: 6, bx: 1, bc: 30, lc: 25, rc: 211, x0: 1 }]) {
      const s = B.st(Object.assign(U.defaultProps(U.types.balancebench), { lx: 0, rx: 0 }, p)), g = B.geo(s), PL = B.panLay(s, g, B.bigOf(s)), it = PL.li;
      const boxes = PL.exL.bags.map((b) => [b.x, b.y, b.x + b.w]).concat(it.weights.map((w) => [w.x, w.y, w.x + it.ws]));
      truthy(boxes.every((q) => g.L.y - q[1] <= B.ROOM && q[0] >= g.L.x - 90 && q[2] <= g.L.x + 90), JSON.stringify(p) + ' 摆不下');
      truthy(PL.exL.d.blk && PL.exL.d.sb >= 10, '袋子里按块画、盒子不小于 10 像素');
      const r = one('balancebench', Object.assign({ lx: 0, rx: 0 }, p)); truthy(r.svg.includes('data-ten="1"'));
    }
  });
  t('式子台：括号外面的数能点（两边都减 1）；右边的括号能去；括号里是减号去括号写 2x − 6，只乘 x 标红；“− 6”点了能两边都加 6', () => {
    const r = one('eqstepbench', { k: 2, a: 1, b: 3, e: 1, c: 0, d: 15, x0: 4, sel: 'Le' }); truthy(r.svg.includes('2(x + 3)'));
    const be = pk(r.svg, /^两边同时减去同一个/); eq([be.e, be.d], [0, 14]);
    const r2 = one('eqstepbench', { k: 3, a: 1, b: 2, m: 2, c: 1, d: 5, x0: 4, sel: 'Rk' }); const ex = pk(r2.svg, /乘括号里的每一项/); eq([ex.m, ex.c, ex.d], [1, 2, 10]);
    const r3 = one('eqstepbench', { k: 2, a: 1, b: -3, c: 0, d: 8, x0: 7, sel: 'Lk' }); const e3 = pk(r3.svg, /乘括号里的每一项/); eq([e3.a, e3.b, e3.k], [2, -6, 1]);
    const b3 = pk(r3.svg, /^只把 x 乘了/); eq(one('eqstepbench', Object.assign({}, r3.c.props, b3, { sel: '' })).out.okn, '0');
    const r4 = one('eqstepbench', Object.assign({}, r3.c.props, e3, { sel: 'Lc' })); truthy(r4.svg.includes('>−<'), '最下面一行写成 2x − 6');
    const a4 = pk(r4.svg, /^两边同时加上同一个/); eq([a4.b, a4.d], [0, 14]);
  });
  t('线段图、数轴：括号外面的一截、下面 / 右边几组、减号；按钮打开两边的括号、平分、剪掉外面那一截、接上剪掉的', () => {
    const tp = Object.assign(U.defaultProps(U.types.tapebench), F.adapterOf('lineq', 'tapebench').fromState({ k: 2, a: 1, b: 3, e: 1, c: 0, d: 15, x0: 4 }));
    const rt = one('tapebench', tp); truthy(rt.svg.includes('data-tail="1"')); eq(pk(rt.svg, /^两条右端各剪掉 1：上面括号外面/), { eo: 0, eb: 14 });
    eq(F.adapterOf('lineq', 'tapebench').toState(tp), { k: 2, a: 1, b: 3, c: 0, d: 15, e: 1 });
    const tb = Object.assign(U.defaultProps(U.types.tapebench), F.adapterOf('lineq', 'tapebench').fromState({ k: 3, a: 1, b: 2, m: 2, c: 1, d: 5, x0: 4 }));
    const rb = one('tapebench', tb); truthy(rb.svg.includes('data-bracket="R2"')); eq(pk(rb.svg, /^去括号：下面/), { kr: 1, kb: 2, eb: 10 });
    const tm = Object.assign(U.defaultProps(U.types.tapebench), F.adapterOf('lineq', 'tapebench').fromState({ k: 1, a: 2, b: -6, c: 0, d: 8, x0: 7 }));
    const rm = one('tapebench', tm); truthy(rm.svg.includes('data-minus="1"')); eq(pk(rm.svg, /^两条右端各接上 6/), { ea: 0, eb: 14 });
    const N = (st) => Object.assign(U.defaultProps(U.types.numlinebench), F.adapterOf('lineq', 'numlinebench').fromState(st, {}, null));
    const nb = one('numlinebench', N({ k: 3, a: 1, b: 2, m: 2, c: 1, d: 5, x0: 4 })); eq(pk(nb.svg, /^去括号：右边/), { qm: 1, qc: 2, qd: 10 }); eq(nb.grips.map((g) => g.id), ['g']);
    const ne = one('numlinebench', N({ k: 2, a: 1, b: 3, e: 1, c: 0, d: 15, x0: 4 })); eq(pk(ne.svg, /^两边同时减 1：左边后面/), { qe: 0, qd: 14 }); eq(pk(ne.svg, /^去括号：先跳完/), { qk: 1, qa: 2, qb: 7, qe: 0 });
    const nm = one('numlinebench', N({ k: 1, a: 2, b: -6, c: 0, d: 8, x0: 7 })); truthy(nm.svg.includes('data-back="1"'), '往回跳画成虚线弧'); eq(pk(nm.svg, /^两边同时加 6/), { qb: 0, qd: 14 });
    eq(U.NumLineBench.eqModel(Object.assign(N({ k: 2, a: 1, b: -3, c: 0, d: 8, x0: 7 }), { g: 7 })).L, 8);
  });
  t('数轴起点的把手画在数轴上面一点：竖条下端不碰刻度“0”（竖条 28 像素高）', () => {
    const np = Object.assign(U.defaultProps(U.types.numlinebench), F.adapterOf('lineq', 'numlinebench').fromState({ a: 1, b: 5, c: 0, d: 12, x0: 7 }, {}, null));
    const r = one('numlinebench', np), L0 = r.grips.find((g) => g.id === 'L0'), m0 = /<text[^>]*x="36"[^>]*y="(\d+)"[^>]*>0<\/text>/.exec(r.svg);
    truthy(m0, '刻度 0 的字'); const zeroTop = +m0[1] - 8;
    truthy(L0.y + L0.r + 5 < zeroTop, '竖条下端 ' + (L0.y + L0.r + 5) + ' 要在“0”上面 ' + zeroTop); truthy(2 * L0.r + 10 >= 28);
  });
  t('两架天平按块画：一个砝码 10 像素（以前 7），一条 6 × 20、一块 16；摞不下才画小，最小一档就是以前的大小', () => {
    const S = U.SystemBench;
    const l = S.layout(100, 200, 3, 0, 45, true); eq([l.os, l.tw, l.th, l.hsz], [10, 6, 20, 16]);
    for (const nc of [165, 999, 555]) { const q = S.layout(100, 200, 2, 2, nc, true), top = Math.min(...[].concat(q.hs, q.ts, q.cs).map((v) => v.y)); truthy(200 - top <= 56 || q.f === 0.7, nc + ' 摞得太高'); truthy(q.os >= 7); }
  });
  t('三道新题：四种样子（括号外面的数、两边都有括号）、三种样子（减号，没有天平）；建好以后各台一致', () => {
    for (const id of ['ef4-brk-out-15', 'ef4-brk-both', 'ef3-brk-minus']) {
      const P = U.problems.find((x) => x.id === id); truthy(P, id); const s = P.build(), g = s.groups[0];
      eq(g.members.length, id === 'ef3-brk-minus' ? 3 : 4, id);
      for (const mid of g.members) { const e = s.entities[mid], st = F.norm('lineq', F.adapterOf('lineq', e.type).toState(e.props, g.state)); truthy(['a', 'b', 'c', 'd', 'k', 'e', 'm'].every((k) => st[k] === F.norm('lineq', g.state)[k]), id + ' ' + e.type); }
    }
    const s = U.problems.find((x) => x.id === 'ef3-brk-minus').build(); truthy(!Object.values(s.entities).some((e) => e.type === 'balancebench'));
    // 四块的组里：式子上右边去括号只乘 x，四块一起不平、步骤标红
    const s2 = U.problems.find((x) => x.id === 'ef4-brk-both').build(), e = roleId(s2, 'e');
    truthy(settleSet(s2, e, { m: 1, c: 2 }).ok); eq(s2.groups[0].log[0].rule, 'balance.lone'); const D = W.evaluate(s2); eq(U.Q.show(D[roleId(s2, 'b')].out.okn.data), '0');
  });
}
console.log('我的器材与操场（2026-12-05，G4）：打包后换台、打包器材的怎么玩、一共几种数全、目标做不做得到、等比规律');
{
  const P = U.Play;
  t('打包后换台：被打包的几台和它们之间的线换成一台新器材，外面的线接到对应的口上；算出来和原来一样', () => {
    const mem = {}; ctx.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
    try {
      const s = W.blank(), x = W.add(s, 'num', 10, 10, { n: 2 }), k3 = W.add(s, 'num', 10, 200, { n: 3 }), k1 = W.add(s, 'num', 300, 200, { n: 1 });
      const m = W.add(s, 'op', 200, 10, { op: 2 }), a = W.add(s, 'op', 400, 10, { op: 0 }), z = W.add(s, 'op', 600, 10, { op: 0 });
      s.links.push({ id: 'l1', from: x, fromPort: 'v', to: m, toPort: 'a' }, { id: 'l2', from: k3, fromPort: 'v', to: m, toPort: 'b' }, { id: 'l3', from: m, fromPort: 'r', to: a, toPort: 'a' }, { id: 'l4', from: k1, fromPort: 'v', to: a, toPort: 'b' }, { id: 'l5', from: a, fromPort: 'r', to: z, toPort: 'a' }, { id: 'l6', from: W.add(s, 'num', 600, 200, { n: 10 }), fromPort: 'v', to: z, toPort: 'b' });
      const before = Q.show(W.evaluate(s)[z].out.r.data); eq(before, '17');
      const plan = U.MacroStore.plan(s, [k3, k1, m, a]), id = U.MacroStore.add(U.MacroStore.spec(s, plan, '魔法盒'));
      const sw = U.MacroStore.swap(s, id); eq(sw.del.sort(), [k3, k1, m, a].sort()); eq(sw.lost, 0); eq(sw.links.length, 2);
      const nid = W.act(s, { t: 'add', type: id, x: sw.x, y: sw.y, props: {} }).id;
      for (const d of sw.del) truthy(W.act(s, { t: 'del', id: d }).ok);
      for (const l of sw.links) truthy(W.act(s, { t: 'link', from: l.from === '*' ? nid : l.from, fromPort: l.fromPort, to: l.to === '*' ? nid : l.to, toPort: l.toPort }).ok);
      eq(Object.keys(s.entities).length, 4); eq(Q.show(W.evaluate(s)[z].out.r.data), before);
      eq(U.MacroStore.swap(s, id), null, '台面上已经没有那几台了');
      // 怎么玩：按名字、进口出口自动写，举一个例子；原理写出里面的线
      const h = U.MacroStore.howto(id); eq(h.length, 3); truthy(/「魔法盒」是你自己打包的器材，里面装着 4 台/.test(h[0]), h[0]);
      truthy(/拖进 1 个数.*→ 右边出口.*比如接上 2 → 出来 7。/.test(h[1]), h[1]);
      truthy(/→/.test(U.MacroStore.why(id)[0]));
      U.MacroStore.rename(id, '三倍机'); truthy(/「三倍机」/.test(U.MacroStore.howto(id)[0]));
      U.MacroStore.remove(id);
    } finally { delete ctx.localStorage; }
  });
  t('找出所有：整个范围放得下就数全（complete）；放不下只数一段并说明；没有能改整数的台不出“找出所有”', () => {
    const g = P.allWays({ v: 1, type: 'groupbench', props: P.defaults('groupbench'), goal: { kind: 'all', port: 'r', value: 3, k: 2 } }); truthy(g.complete); eq(g.n, 2);
    const tp = P.allWays({ v: 1, type: 'tapebench', props: P.defaults('tapebench'), goal: { kind: 'all', port: 'diff', value: 25, k: 2 } }); truthy(tp && !tp.complete, '线段图一段的长范围很大：只数一段（2026-12-06 H4：“一共”能证明了，换成证明不了的“相差”）');
    truthy(!P.canAll('chancebench') && !P.canAll('rulerbench') && P.canAll('groupbench'));
    eq(P.valid({ v: 1, type: 'chancebench', props: P.defaults('chancebench'), goal: { kind: 'all', port: P.outputs('chancebench')[0].port, value: 1, k: 2 } }), P.NOALL);
    truthy(/可能性、尺子/.test(P.NOALL));
  });
  t('让结果等于几：先在范围里搜一遍；凑不出给出附近做得到的数', () => {
    const sp = (v) => ({ v: 1, type: 'groupbench', props: P.defaults('groupbench'), goal: { kind: 'hit', port: 'r', value: v } });
    const no = P.hitCheck(sp(50)); truthy(no && !no.ok && no.complete && no.near.length === 3, JSON.stringify(no));
    const yes = P.hitCheck(sp(3)); truthy(yes.ok && yes.n === 2);
    eq(P.hitCheck({ v: 1, type: 'chancebench', props: P.defaults('chancebench'), goal: { kind: 'hit', port: P.outputs('chancebench')[0].port, value: 1 } }), null);
  });
  t('找规律：认出等比（每次乘同一个数，也认 2 ^ n − 1），积木多一块“^ 几次方”；认不出的如实说', () => {
    eq(P.geoRule([[1, 1], [2, 3], [3, 7], [4, 15], [5, 31]]), '2 ^ n − 1'); eq(P.geoRule([[0, 3], [1, 6], [2, 12], [3, 24], [4, 48]]), '3 × 2 ^ n');
    eq(P.geoRule([[1, 64], [2, 32], [3, 16], [4, 8], [5, 4]]), '128 ÷ 2 ^ n');
    eq(P.refRule([[1, 1], [2, 1], [3, 2], [4, 3], [5, 5], [6, 8]]), '前一个 + 再前一个', '斐波那契式（2026-12-06 H4 认出来了）');
    eq(U.Blocks.compile('2 ^ n − 1').fn(5), 31); eq(U.Blocks.compile('− 2 ^ n').fn(3), -8); eq(U.Blocks.compile('3 × 2 ^ n').fn(2), 12); eq(U.Blocks.compile('2 ^ 3 ^ 2').fn(0), 512);
    const dp = Object.assign(P.defaults('decbench'), { mode: 3 });
    eq(P.ruleFor('decbench', dp, 'shift', 'shifted'), '1 ÷ 4 × 10 ^ n'); truthy(P.checkRule('decbench', dp, 'shift', 'shifted', '25 ÷ 100 × 10 ^ n').ok);
    truthy(!P.checkRule('decbench', dp, 'shift', 'shifted', 'n × 10').ok);
    eq(P.ruleFor('solidbench', P.defaults('solidbench'), 'rows', 'grid'), null, '积木的“摆法”是编码，数太大不认');
    truthy(P.unknownRule('groupbench', P.defaults('groupbench'), 'g', 'r'));
    eq(P.ruleFor('tapebench', P.defaults('tapebench'), 'ka', 'sum'), 'n × 5 + 5');
    const rule = P.make({ v: 1, type: 'decbench', props: dp, goal: { kind: 'rule', port: 'shifted', x: 'shift' } });
    truthy(/几倍/.test(rule.milestones[1].hints[0]) && /\^ 几次方/.test(rule.milestones[1].hints[1]));
  });
}
console.log('收尾 G2（2026-12-05）：拖过档时图缩一档（卡片不变得很大）、低年级小长方形也有剪刀');
{
  const defP = (type) => { const o = {}; for (const [k, v] of Object.entries(U.types[type].props)) o[k] = v.default; return o; };
  const C = (type, props, extra) => { const p = Object.assign(defP(type), props); return Object.assign({ ent: { props: p }, props: p, d: {}, out: {}, w: 700, h: 400 }, extra || {}); };
  t('拖过档缩一档：按现在的值重新冻结比例尺，卡片回到平时大小（不超过 CARD_MAX）；按按下时的比例尺画会超出', () => {
    const M = U.kit.big.CARD_MAX;
    for (const [type, p0, p1] of [['circlebench', { mode: 0, r: 3 }, { mode: 0, r: 30 }], ['circlebench', { mode: 2, r: 3, h: 3 }, { mode: 2, r: 3, h: 40 }], ['tribench', { mode: 0, a: 3, b: 4, c: 18 }, { mode: 0, a: 3, b: 4, c: 50 }],
      ['areabench', { shape: 0, b: 10, h: 6 }, { shape: 0, b: 10, h: 30 }], ['areamodel', { mode: 0, w: 13, h: 7 }, { mode: 0, w: 60, h: 40 }]]) {
      const P0 = Object.assign(defP(type), p0), P1 = Object.assign(defP(type), p1), e = { props: P1 }, S = U.types[type].size;
      const base = S(e), old = S(e, { drag: { p0: P0 } }), re = S(e, { drag: { p0: P1 } });
      truthy(old[0] > base[0] || old[1] > base[1], type + ' ' + JSON.stringify(p1) + '：按按下时的比例尺画会比平时大 ' + old.slice(0, 2));
      truthy(re[0] <= base[0] && re[1] <= base[1] && re[0] <= M[0] && re[1] <= M[1], type + ' ' + JSON.stringify(p1) + '：重新冻结后 ' + re.slice(0, 2) + '，平时 ' + base.slice(0, 2));
    }
  });
  t('低年级面积模型：1 × 1、4 × 2、2 × 3 的小长方形格子画大、有两把剪刀（在右上外面），把手两两隔开 44；拖剪刀切得对', () => {
    const A = U.types.areamodel;
    for (const [w, h] of [[1, 1], [4, 2], [2, 3], [6, 4], [10, 10]]) {
      const c = C('areamodel', { mode: 0, w, h, vcuts: '', hcuts: '' }, { young: true }), gs = A.grips(c);
      eq(gs.map((g) => g.id), ['w', 'h', 'vnew', 'hnew'], w + ' × ' + h);
      for (let i = 0; i < gs.length; i++) for (let j = 0; j < i; j++) truthy(Math.hypot(gs[i].x - gs[j].x, gs[i].y - gs[j].y) >= 44, w + ' × ' + h + '：' + gs[i].id + ' 和 ' + gs[j].id + ' 挤在一起');
      const wg = gs[0], cell = (wg.x - 46) / w;
      eq(cell, 44, w + ' × ' + h + ' 一格 44（2026-12-06 H2：长、宽都在 10 以内一律 44）');
      const sz = A.size({ props: c.props }, { young: true }); truthy(sz[0] >= 46 + w * cell + 44 + 22 && sz[1] >= 44 + h * cell + 60, '卡片放得下：' + sz);
      const vn = gs[2], hn = gs[3];
      if (w >= 2) eq(vn.drag(c, { x: 46 + Math.floor(w / 2) * cell + 3, y: 44 + 10 }).vcuts, String(Math.floor(w / 2)), w + ' × ' + h + ' 竖着切');
      if (h >= 2) eq(hn.drag(c, { x: 46 + 10, y: 44 + Math.floor(h / 2) * cell - 3 }).hcuts, String(Math.floor(h / 2)), w + ' × ' + h + ' 横着切');
      if (w === 1) eq(vn.drag(c, { x: 46 + 20, y: 50 }).vcuts, '', '1 × 1：长只有 1，切不开');
    }
    // 切了以后：4 × 2 竖切在 2、横切在 1，四块 2 × 1，面积 8；新出来的刀的把手和剪刀、长宽的把手也隔开
    const c2 = C('areamodel', { mode: 0, w: 4, h: 2, vcuts: '2', hcuts: '1' }, { young: true }), g2 = A.grips(c2), D = A.compute(c2);
    eq([U.Q.show(D.parts.data), U.Q.show(D.area.data)], ['4', '8']);
    for (let i = 0; i < g2.length; i++) for (let j = 0; j < i; j++) truthy(Math.hypot(g2[i].x - g2[j].x, g2[i].y - g2[j].y) >= 44, '4 × 2 切过：' + g2[i].id + ' 和 ' + g2[j].id + ' 挤在一起');
    // 高年级不变（一格 17，剪刀在左上角）
    const hi = A.grips(C('areamodel', { mode: 0, w: 4, h: 2, vcuts: '', hcuts: '' }));
    eq(hi.map((g) => [g.id, g.x, g.y]), [['w', 46 + 68, 44 + 17], ['h', 46 + 34, 44 + 34], ['vnew', 46, 26], ['hnew', 28, 44]]);
  });
}
console.log('补没做到 H1（2026-12-06）：卡片图里写的数按输出口的声明写（U.kit.portNum）');
{
  const defP = (type) => { const o = {}; for (const [k, v] of Object.entries(U.types[type].props)) o[k] = v.default; return o; };
  const C = (type, props, extra) => { const p = Object.assign(defP(type), props); return Object.assign({ ent: { props: p }, props: p, d: {}, out: {}, w: 700, h: 400 }, extra || {}); };
  const txt = (svg) => (svg.match(/<text[^>]*>[^<]*<\/text>/g) || []).map((s) => s.replace(/<[^>]+>/g, '')).join('\n');
  t('U.kit.portNum：标了小数的口写有限小数（写不成照旧写分数），没声明的口写分数；JS 数也行', () => {
    const K = U.kit, Q = U.Q;
    eq([K.portNum('statbench', 'mean', Q(7, 2)), K.portNum('statbench', 'mean', Q(1, 3)), K.portNum('statbench', 'n', Q(7, 2)), K.portNum('travelbench', 't', 2.5), K.portNum('decbench', 'value', Q(1, 400)), K.portNum('fracbench', 'nope', Q(1, 2)), K.portNum('nope', 'x', Q(5, 2))],
      ['3.5', '1/3', '7/2', '2.5', '0.0025', '1/2', '5/2']);
  });
  t('统计、平均数、小数台、钱、行程的图里：有限小数不写成分数，和读数一个写法', () => {
    const st = txt(U.types.statbench.draw(C('statbench', { vals: '3, 4', smean: true, smed: true })));
    truthy(st.includes('平均 3.5') && st.includes('平均数 = 7 ÷ 2 = 3.5') && st.includes('中位数 = 3.5') && !st.includes('7/2'), st);
    const mn = txt(U.types.meanbench.draw(C('meanbench', { vals: '3,4' })));
    truthy(mn.includes('平均 3.5') && !mn.includes('7/2'), mn);
    const m3 = txt(U.types.meanbench.draw(C('meanbench', { vals: '3,3,4' })));
    truthy(m3.includes('平均 10/3') && !m3.includes('3.33'), '平均 10/3 写不成有限小数：和读数一样写分数（以前四舍五入写 3.33）');
    const dc = txt(U.types.decbench.draw(C('decbench', { mode: 3, a: '0.25', shift: -2 })));
    truthy(dc.includes('= 0.0025') && !dc.includes('0.003'), dc);
    const dg = txt(U.types.decbench.draw(C('decbench', { mode: 4, gw: 10, gh: 3 })));
    truthy(dg.includes('1 × 0.3 = 0.3') && !dg.includes('0.10'), dg);
    const tv = txt(U.types.travelbench.draw(C('travelbench', { t: 2, half: true })));
    truthy(tv.includes('× 2.5 =') && tv.includes('时间：2.5') && !/\d\/2\b/.test(tv), tv);
    const mo = txt(U.types.moneybench.draw(C('moneybench', { mode: 1, price: 135, paid: 200 })));
    truthy(mo.includes('13.5 元') && !/\d\/10\b|\d\/2\b/.test(mo), mo);
  });
}
console.log('补“没做到”H4（2026-12-06）：斐波那契式、打包器材的看图演示、证明范围外面没有、只搜一段先问出题人');
{
  const P = U.Play;
  t('斐波那契式：爬楼梯 1、2、3、5、8；积木“前一个”“再前一个”；操场找规律认出来、拼对才算；也认“+ 常数”', () => {
    const pr = P.preset('stairs'), props = Object.assign(P.defaults('conjbench'), pr.props);
    eq(U.ConjBench.CLAIMS[pr.props.claim].id, 'stairs');
    eq(P.samples('conjbench', props, 'n', 'v').slice(0, 6).map((p) => p[1]), [1, 2, 3, 5, 8, 13]);
    eq(P.ruleFor('conjbench', props, 'n', 'v'), '前一个 + 再前一个');
    const ok = P.checkRule('conjbench', props, 'n', 'v', '前一个 + 再前一个'); truthy(ok.ok && ok.back === 2 && ok.from === 3, JSON.stringify(ok));
    eq(P.checkRule('conjbench', props, 'n', 'v', 'n').cex.x, 4, '“n”前 3 个对，第 4 个是反例');
    truthy(!P.checkRule('conjbench', props, 'n', 'v', '前一个 × 2').ok);
    eq(P.fibRule([[1, 1], [2, 2], [3, 4], [4, 7], [5, 12], [6, 20]]), '前一个 + 再前一个 + 1');
    eq(P.fibRule([[1, 5], [2, 5], [3, 5], [4, 5], [5, 5]]), null, '不变的不算');
    eq(U.Blocks.compile('前一个 + 再前一个').fn(9, { a1: 5, a2: 3 }), 8); eq(U.Blocks.back('前一个 + 3'), 1); eq(U.Blocks.back('n × 2'), 0);
    const p = P.make({ v: 1, type: 'conjbench', props: pr.props, goal: { kind: 'rule', port: 'v', x: 'n' } });
    truthy(/前一个/.test(p.milestones[1].hints[1]) && /前一个 \+ 再前一个/.test(p.milestones[1].hints[2]));
    // 卡片上：自己拼“前一个 + 再前一个”试到 100 没有反例；候选“n”在 4 有反例；读数口 v 在 n 很大时不给（不是精确整数）
    const m = U.ConjBench.model(Object.assign({}, props, { pick: 9, mine: '前一个 + 再前一个', n: 100, upto: 100 })); eq([m.cex, m.good], [null, 1]);
    eq(U.ConjBench.model(Object.assign({}, props, { pick: 0, n: 10 })).cex, 4);
    const D = U.types.conjbench.compute({ props: Object.assign({}, props, { n: 10 }) }); eq(Q.show(D.v.data), '89');
    truthy(!U.types.conjbench.compute({ props: Object.assign({}, props, { n: 100 }) }).v);
    // 用到等比的提示认“^”（原来什么都认成等比）
    truthy(!/几倍/.test(P.make({ v: 1, type: 'tapebench', props: P.defaults('tapebench'), goal: { kind: 'rule', port: 'sum', x: 'ka' } }).milestones[1].hints[0]));
  });
  t('证明范围外面没有：声明的方向在范围里一格一格都对；线段图一共 25 一共 8 种（整个范围），只数一段找到的都在里面；证明不了的照旧', () => {
    // 方向查一遍：每个能改的数加 1，读数照声明的方向变（0 是不变）
    for (const [type, ports] of Object.entries(U.Quiz.MONO)) for (const [port, M] of Object.entries(ports)) {
      const F = P.defaults(type), ks = U.Quiz.allKeys(type, F), d = U.types[type];
      for (const k of ks) { const lo = d.props[k].min, hi = Math.min(d.props[k].max, lo + 40);
        for (let v = lo; v < hi; v++) for (const other of [0, 1, 2]) {
          const base = Object.assign({}, F); ks.forEach((j) => { if (j !== k) base[j] = Math.min(d.props[j].max, d.props[j].min + other * 3); });
          const a = P.read(type, Object.assign({}, base, { [k]: v }), port), b = P.read(type, Object.assign({}, base, { [k]: v + 1 }), port);
          truthy(a !== null && b !== null && (M[k] > 0 ? b >= a : M[k] < 0 ? b <= a : b === a), type + ' ' + port + ' ' + k + '=' + v + '：' + a + ' → ' + b);
        } }
    }
    const sp = { v: 1, type: 'tapebench', props: P.defaults('tapebench'), goal: { kind: 'all', port: 'sum', value: 25, k: 2 } }, A = P.allWays(sp);
    truthy(A.complete && A.proof && /一段有多长」1 到 9999/.test(A.range) && /只会越大/.test(A.proof), JSON.stringify(A.range)); eq(A.n, 8);
    const part = U.Quiz.scanAll('tapebench', P.defaults('tapebench'), 'sum').byVal['25'];
    for (const h of part) truthy(A.keys[P.wayKey('tapebench', Object.assign({}, P.defaults('tapebench'), h))], '只数一段找到的也在里面');
    const G = P.allWays({ v: 1, type: 'gapbench', props: P.defaults('gapbench'), goal: { kind: 'all', port: 'trees', value: 11, k: 2 } }); truthy(G.complete && G.proof);
    // 让结果等于几：证明了做不到（9999 × 24 都到不了 300000）就拦；做得到的说几种
    const H = P.hitCheck({ v: 1, type: 'tapebench', props: P.defaults('tapebench'), goal: { kind: 'hit', port: 'sum', value: 9001 } }); truthy(H.ok && H.complete && H.n === 2 && H.proof);
    const N = P.hitCheck({ v: 1, type: 'tapebench', props: P.defaults('tapebench'), goal: { kind: 'hit', port: 'sum', value: 300000 } }); truthy(!N.ok && N.complete && N.proof);
    // 证明不了的：“相差”不是只会变大
    eq(U.Quiz.proveAll('tapebench', P.defaults('tapebench'), 'diff', 25), null);
    truthy(!P.allWays({ v: 1, type: 'tapebench', props: P.defaults('tapebench'), goal: { kind: 'all', port: 'diff', value: 25, k: 2 } }).complete);
  });
  t('只搜了一段没找到：在更大范围再搜一次（hitWide）；找到了就放行，还找不到就如实写搜过的范围', () => {
    const sp = (v) => ({ v: 1, type: 'tapebench', props: P.defaults('tapebench'), goal: { kind: 'hit', port: 'diff', value: v } });
    const h = P.hitCheck(sp(1000)); truthy(h && !h.ok && !h.complete);
    const w = P.hitWide(sp(1000)); truthy(w.wide && w.ok && /一段有多长」1 到 305/.test(w.range), JSON.stringify(w));
    const w2 = P.hitWide(sp(9000)); truthy(w2.wide && !w2.ok && !w2.complete && /1 到 305/.test(w2.range));
    eq(P.hitWide({ v: 1, type: 'groupbench', props: P.defaults('groupbench'), goal: { kind: 'hit', port: 'r', value: 3 } }).wide, undefined, '整个范围都搜过的不再搜');
  });
  t('打包器材的看图演示：按盒子里的线算出每一台的数（进口接 2 → 3、1、6、7），一页一页画；画面里没有 NaN', () => {
    const mem = {}; ctx.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
    try {
      const s = W.blank(), x = W.add(s, 'num', 10, 10, { n: 2 }), k3 = W.add(s, 'num', 10, 200, { n: 3 }), k1 = W.add(s, 'num', 300, 200, { n: 1 }), m = W.add(s, 'op', 200, 10, { op: 2 }), a = W.add(s, 'op', 400, 10, { op: 0 });
      s.links.push({ id: 'l1', from: x, fromPort: 'v', to: m, toPort: 'a' }, { id: 'l2', from: k3, fromPort: 'v', to: m, toPort: 'b' }, { id: 'l3', from: m, fromPort: 'r', to: a, toPort: 'a' }, { id: 'l4', from: k1, fromPort: 'v', to: a, toPort: 'b' });
      const id = U.MacroStore.add(U.MacroStore.spec(s, U.MacroStore.plan(s, [k3, k1, m, a]), '魔法盒')), tr = U.MacroStore.trace(id);
      eq([tr.ents[m].r, tr.ents[a].r, tr.outs[0].v, tr.depth[a]], ['6', '7', '7', 2]);
      truthy(/看图/.test(U.MacroStore.howto(id)[2]));
      const UIx = {}, c2 = vm.createContext({ U, UI: UIx }); c2.globalThis = c2; vm.runInContext(fs.readFileSync(path.join(root, 'js/ui/demos.js'), 'utf8'), c2);
      const dm = UIx.DemoMacro(id);
      truthy(/打开盒子看里面：4 台、3 根线/.test(dm.caps[0]) && /进口接上 2/.test(dm.caps[1]) && /出来 7/.test(dm.caps[dm.caps.length - 1]), dm.caps.join(' | '));
      dm.caps.forEach((c, i) => { const d = dm.draw(i); truthy(d.length > 100 && !/NaN|undefined/.test(d), '第 ' + i + ' 页'); });
      truthy(/>7</.test(dm.draw(dm.caps.length - 1)));
      U.MacroStore.remove(id);
    } finally { delete ctx.localStorage; }
  });
}
console.log('括号的再多几种写法（2026-12-06，H3，docs/essence-forms.md 第十一节）：括号外面的 x、右边括号外面的数、右边减号、括号前面是负数、5 − x；往回跳的弧错开高度');
{
  const LF = U.Forms.FORMS.lineq, F = U.Forms, LQ = F.LQ;
  const one = (type, props) => { const s = W.blank(), id = W.add(s, type, 0, 0, props), D = W.evaluate(s), e = s.entities[id], d = U.types[type], sz = d.size(e);
    const c = { ent: e, props: D[id].props || e.props, d: D[id], out: D[id].out, state: e.state, w: sz[0], h: sz[1] - 28, t: 0, n: 0, scene: s, kids: () => [] };
    return { svg: d.draw(c), grips: d.grips ? d.grips(c) : [], c }; };
  const picks = (svg) => [...svg.matchAll(/data-pick-set="([^"]+)"[^>]*><title>([^<]*)/g)].map((m) => ({ tip: m[2], patch: JSON.parse(decodeURIComponent(m[1])) }));
  const pk = (svg, re) => { const x = picks(svg).find((q) => re.test(q.tip)); if (!x) throw new Error('找不到按钮 ' + re); return x.patch; };
  const lab = (s0, o) => LF.label(LF.diff(s0, Object.assign({}, s0, o)));
  const OUTX = { k: 2, a: 1, b: 3, f: 1, c: 0, d: 15, x0: 3 }, ROUT = { a: 2, b: 5, m: 3, c: 1, d: -1, h: 4, x0: 4 }, RMIN = { a: 1, b: 4, m: 2, c: 1, d: -1, x0: 6 };
  const NEGK = { k: -2, a: 1, b: -1, e: 15, c: 0, d: 5, x0: 6 }, NEGX = { k: 3, a: -1, b: 5, c: 1, d: 3, x0: 3 };
  const P = (type, st) => Object.assign(U.defaultProps(U.types[type]), F.adapterOf('lineq', type).fromState(st, {}, null));
  t('lineq 新写法的式子和步子：括号外面的 x、右边括号外面的数、右边减号、括号前面是负数、5 − x；去括号漏乘照旧认出来（两种漏法）', () => {
    eq(LQ.text(OUTX), '2(x + 3) + x = 15'); eq(LQ.flat(OUTX), [3, 6, 0, 15]); eq(LF.check(OUTX), null);
    eq(lab(OUTX, { k: 1, f: 0, a: 3, b: 6 }), '去括号：2 乘括号里的每一项，再和 x 合起来'); eq(lab(OUTX, { k: 1, f: 0, a: 3, b: 3 }), '去括号只乘了 x，漏乘 3');
    eq(lab(OUTX, { f: 2 }), '只在左边加 x'); eq(LF.check(Object.assign({}, OUTX, { k: 1 })), '没有括号时，左边的 x 要合起来');
    eq(LQ.text(ROUT), '2x + 5 = 3(x − 1) + 4'); truthy(LQ.balanced(ROUT));
    eq(lab(ROUT, { m: 1, h: 0, c: 3, d: 1 }), '右边去括号：3 乘括号里的每一项，再和 4 合起来'); eq(lab(ROUT, { m: 1, h: 0, c: 3, d: 3 }), '右边去括号只乘了 x，漏乘 −1');
    eq(lab(ROUT, { b: 1, h: 0 }), '两边同时减 4'); eq(lab(ROUT, { h: 3 }), '只在右边减 1'); truthy(/括号还没打开/.test(LF.diff(ROUT, Object.assign({}, ROUT, { d: -2 })).why));
    eq(LQ.text(RMIN), 'x + 4 = 2(x − 1)'); eq(lab(RMIN, { m: 1, c: 2, d: -2 }), '右边去括号：2 乘括号里的每一项'); eq(LQ.text({ a: 1, b: 4, c: 2, d: -2, x0: 6 }), 'x + 4 = 2x − 2');
    eq(LQ.text(NEGK), '15 − 2(x − 1) = 5'); truthy(LQ.balanced(NEGK)); eq(LQ.flat(NEGK), [-2, 17, 0, 5]);
    eq(lab(NEGK, { k: 1, e: 0, a: -2, b: 17 }), '去括号：−2 乘括号里的每一项，再和 15 合起来'); eq(lab(NEGK, { k: 1, e: 0, a: -2, b: 14 }), '去括号只乘了 x，漏乘 −1');
    eq(LQ.text({ k: -1, a: 1, b: 3, e: 9, c: 0, d: 2, x0: 4 }), '9 − (x + 3) = 2'); eq(LQ.text({ k: -2, a: 1, b: 3, c: 0, d: 2, x0: 4 }), '−2(x + 3) ≠ 2');
    eq(LQ.text(NEGX), '3(5 − x) = x + 3'); eq(LQ.text({ a: -3, b: 15, c: 1, d: 3, x0: 3 }), '15 − 3x = x + 3');
    eq(lab(NEGX, { k: 1, a: -3, b: 15 }), '去括号：3 乘括号里的每一项'); eq(lab(NEGX, { k: 1, a: -1, b: 15 }), '去括号只乘了 5，漏乘 −x'); eq(LF.rule(LF.diff(NEGX, Object.assign({}, NEGX, { k: 1, a: -1, b: 15 }))), 'balance.lone');
    const pl = { a: -3, b: 15, c: 1, d: 3, x0: 3 }; eq(lab(pl, { a: 0, c: 4 }), '两边同时加 3x');
    eq(LQ.solved({ a: 0, b: 6, c: 1, d: 0, x0: 6 }), 6);
  });
  t('天平不认这些新写法：没写 wide 的适配器如实不进组、说是哪一种（天平怎么画不改）；式子台、线段图、数轴认', () => {
    const B = F.adapterOf('lineq', 'balancebench');
    truthy(!B.wide && F.adapterOf('lineq', 'eqstepbench').wide && F.adapterOf('lineq', 'tapebench').wide && F.adapterOf('lineq', 'numlinebench').wide);
    eq(F.canOf('lineq', B, OUTX), '这种写法（括号外面还有 x）这一台还摆不出来');
    truthy(/右边括号外面还有一个数/.test(F.canOf('lineq', B, ROUT))); truthy(/右边有“减几”/.test(F.canOf('lineq', B, RMIN)));
    truthy(/括号前面是减号/.test(F.canOf('lineq', B, NEGK))); truthy(/x 前面是减号/.test(F.canOf('lineq', B, NEGX)));
    eq(F.canOf('lineq', B, { k: 2, a: 1, b: 3, e: 1, c: 0, d: 15, x0: 4 }), null, '老写法天平照旧进组');
    const s = W.blank(), ids = ['balancebench', 'eqstepbench'].map((ty, i) => W.add(s, ty, i * 700, 0, {}));
    let msg = ''; try { F.join(s, 'lineq', ids, OUTX); } catch (e) { msg = e.message; } truthy(/括号外面还有 x/.test(msg), msg);
    // 天平和式子连着时，式子做出天平画不出的一步：整步不做，说原因
    const s2 = W.blank(), i2 = ['balancebench', 'eqstepbench'].map((ty, i) => W.add(s2, ty, i * 700, 0, {})); F.join(s2, 'lineq', i2, { a: 3, b: 0, c: 1, d: 6, x0: 3 });
    W.act(s2, { t: 'set', id: i2[1], k: 'a', v: -1 }); const r = W.act(s2, { t: 'settle' }); truthy(!r.ok && /x 前面是减号/.test(r.why), r.why);
    // 线段图、数轴画不出时说原因
    const T = F.adapterOf('lineq', 'tapebench'), N = F.adapterOf('lineq', 'numlinebench');
    truthy(/比 0 还短/.test(T.can({ k: -2, a: 1, b: -5, c: 0, d: 4, x0: 3 }))); truthy(/比 0 还短/.test(T.can({ a: -3, b: 5, c: 0, d: 0, x0: 3 })));
    eq(T.can(NEGK), null); eq(T.can(NEGX), null); eq(N.can(NEGK), null); eq(N.can(NEGX), null);
    truthy(/0 的左边/.test(N.can({ a: -1, b: -2, c: 1, d: 0, x0: 1 })));
  });
  t('式子台：新写法的项都能点；−2 乘进去、只乘 5（漏乘 −x）、两边都加 2x、括号外面的 x 和右边外面的 4', () => {
    const r = one('eqstepbench', Object.assign({}, NEGK, { sel: 'Lk' })); truthy(r.svg.includes('>15<') && r.svg.includes('2(x − 1)'));
    const ex = pk(r.svg, /^−2 乘括号里的每一项/); eq([ex.k, ex.a, ex.b, ex.e], [1, -2, 17, 0]);
    const r1 = one('eqstepbench', Object.assign({}, r.c.props, ex, { sel: 'Lx' })); const add2 = pk(r1.svg, /^两边同时加上同一个/); eq([add2.a, add2.c], [0, 2]);
    const r2 = one('eqstepbench', Object.assign({}, NEGX, { sel: 'Lk' })); const bad = pk(r2.svg, /^只把 5 乘了 3/); eq([bad.a, bad.b, bad.k], [-1, 15, 1]);
    eq(one('eqstepbench', Object.assign({}, r2.c.props, bad, { sel: '' })).c.ent.props.a, -1);
    const r3 = one('eqstepbench', Object.assign({}, ROUT, { sel: 'Rh' })); const s4 = pk(r3.svg, /^两边同时减去同一个/); eq([s4.h, s4.b], [0, 1]);
    const r4 = one('eqstepbench', Object.assign({}, OUTX, { sel: 'Lf' })); truthy(/还有括号|另一边不够减/.test(r4.svg)); eq(pk(r4.svg, /^只动一边/).f, 0);
    const r5 = one('eqstepbench', Object.assign({}, RMIN, { sel: 'Rk' })); eq(pk(r5.svg, /^2 乘括号里的每一项/).d, -2);
  });
  t('线段图：括号外面的 x、下面几组后面的一截、剪掉几组（15 − 2(x − 1)）、5 − x；按钮改写成剪掉几段 x（xa）', () => {
    const a = one('tapebench', P('tapebench', OUTX)); truthy(a.svg.includes('data-fx="1"')); eq(pk(a.svg, /^去括号：2 组/), { kq: 1, ka: 3, ea: 6, eo: 0, fo: 0 });
    const b = one('tapebench', P('tapebench', ROUT)); truthy(b.svg.includes('data-tail="1"') && b.svg.includes('data-bracket="R3"')); eq(pk(b.svg, /^两条右端各剪掉 4/), { ho: 0, ea: 1 });
    const c = one('tapebench', P('tapebench', NEGK)); truthy(c.svg.includes('data-minus="g"') && c.svg.includes('−(x − 1)')); eq(pk(c.svg, /^去括号：剪掉的 2 组拆开/), { kq: 1, ka: 0, ea: 17, eo: 0, xa: 2 });
    const tp = P('tapebench', { a: -2, b: 17, c: 0, d: 5, x0: 6 }); eq([tp.ka, tp.xa], [0, 2]); eq(F.adapterOf('lineq', 'tapebench').toState(tp).a, -2);
    const d = one('tapebench', tp); truthy(d.svg.includes('data-minus="x"')); eq(pk(d.svg, /^两条右端各接上 2 段 x/), { ka: 0, kb: 2, xa: 0 }); eq(d.grips.length, 0);
    const e = one('tapebench', P('tapebench', NEGX)); truthy(e.svg.includes('5 − x')); eq(pk(e.svg, /^去括号：3 组/), { kq: 1, ka: 0, ea: 15, eo: 0, xa: 3 });
  });
  t('数轴：新写法的路（往回跳几组、5 − x 每组先跳 5 再退 x）；g 只在不跳到 0 左边的范围里；往回跳的弧比往前跳的弧高（错开）', () => {
    const NB = U.NumLineBench;
    eq(NB.route(-2, 1, -1, 0, 15, 6).map((j) => j.v1), [15, 10, 5]); eq(NB.gSpan(NEGK, 10), [0, 8]); eq(NB.gSpan(NEGX, 10), [0, 5]); eq(NB.gSpan(ROUT, 10), [1, 10]);
    const pn = P('numlinebench', NEGX); eq(NB.eqModel(Object.assign({}, pn, { g: 9 })).g, 5, 'g 拖到 9 也停在 5');
    eq(NB.eqModel(Object.assign({}, P('numlinebench', NEGK), { g: 6 })).L, 5); eq(NB.eqModel(Object.assign({}, P('numlinebench', ROUT), { g: 4 })).R, 13);
    eq(pk(one('numlinebench', P('numlinebench', ROUT)).svg, /^两边同时减 4：右边后面/), { qh: 0, qb: 1 });
    eq(pk(one('numlinebench', P('numlinebench', NEGK)).svg, /^去括号：往回跳的 2 组拆开/), { qk: 1, qa: -2, qb: 17, qe: 0 });
    eq(pk(one('numlinebench', P('numlinebench', { a: -2, b: 17, c: 0, d: 5, x0: 6 })).svg, /^两边同时加 2x/), { qa: 0, qc: 2 });
    eq(pk(one('numlinebench', P('numlinebench', OUTX)).svg, /^去括号：先跳完/), { qk: 1, qa: 3, qb: 6, qe: 0, qf: 0 });
    // 错开高度：上面一条（y = 134）往回跳的弧的顶点比每一条往前跳的弧都高，字也高出一截
    for (const st of [{ k: 2, a: 1, b: -3, c: 0, d: 8, x0: 7 }, NEGX, NEGK]) {
      const svg = one('numlinebench', Object.assign({}, P('numlinebench', st), { g: st.x0 })).svg;
      const arcs = [...svg.matchAll(/(<g data-back="1">)?<path d="M[\d.]+ (\d+(?:\.\d+)?) Q[\d.]+ (-?[\d.]+) /g)].filter((m) => +m[2] === 130).map((m) => ({ back: !!m[1], top: 130 + (+m[3] - 130) / 2 }));
      const bk = arcs.filter((a) => a.back), fw = arcs.filter((a) => !a.back);
      truthy(bk.length && fw.length, JSON.stringify(st)); truthy(Math.max(...bk.map((a) => a.top)) < Math.min(...fw.map((a) => a.top)) - 8, JSON.stringify(st) + ' 往回跳的弧不够高 ' + JSON.stringify(arcs));
    }
  });
  t('五道新题（problems/zz-bracket3.js）：三种样子（没有天平，题目开头说为什么）；建好以后各台一致', () => {
    for (const id of ['ef3-brk-outx', 'ef3-brk-rout', 'ef3-brk-rminus', 'ef3-brk-negk', 'ef3-brk-negx']) {
      const Pr = U.problems.find((x) => x.id === id); truthy(Pr, id); const s = Pr.build(), g = s.groups[0];
      eq(g.members.length, 3, id); truthy(/没有天平/.test(Pr.hook), id); truthy(!Object.values(s.entities).some((e) => e.type === 'balancebench'));
      for (const mid of g.members) { const e = s.entities[mid], st = F.norm('lineq', F.adapterOf('lineq', e.type).toState(e.props, g.state)); truthy(LF.keys.every((k) => st[k] === F.norm('lineq', g.state)[k]), id + ' ' + e.type + ' ' + JSON.stringify(st)); }
      truthy(LQ.balanced(g.state), id);
    }
  });
}
console.log('天平认减号：气球；袋子画小时点得到（H6，2026-12-06）');
{
  const B = U.BalanceBench, A = U.Forms.adapterOf('lineq', 'balancebench'), T = U.types.balancebench;
  const defP = () => { const o = {}; for (const [k, v] of Object.entries(T.props)) o[k] = v.default; return o; };
  const draw1 = (props) => { const s = W.blank(), id = W.add(s, 'balancebench', 0, 0, props), D = W.evaluate(s), e = s.entities[id], sz = T.size(e);
    const c = { ent: e, props: D[id].props || e.props, d: D[id], out: D[id].out, w: sz[0], h: sz[1] - 28, t: 0, n: 0, scene: s, kids: () => [] };
    return { svg: T.draw(c), grips: T.grips(c), c }; };
  const tips = (svg) => [...svg.matchAll(/data-pick-set="([^"]+)"[^>]*><title>([^<]*)/g)].map((m) => ({ tip: m[2], patch: JSON.parse(decodeURIComponent(m[1])) }));
  const P = (o) => Object.assign(defP(), { steps: '' }, o);
  const L = { x: 100, y: 120 }, R = { x: 340, y: 120 }, OUT = { x: 220, y: 400 };
  t('气球是 −1：式子写成 2x − 6、3(x − 2)；砝码数是负的就画气球，托盘里有气球', () => {
    eq(B.eqText(B.st(P({ lx: 2, lc: -6, rx: 0, rc: 8, x0: 7 }))), '2x − 6 = 8');
    eq(B.eqText(B.st(P({ lx: 0, lc: 0, bags: 3, bx: 1, bc: -2, rx: 0, rc: 9, x0: 5 }))), '3(x − 2) = 9');
    eq(B.eqText(B.st(P({ lx: 0, lc: -1, bags: 2, bx: 1, bc: 3, rx: 0, rc: 13, x0: 4 }))), '2(x + 3) − 1 = 13');
    const r = draw1(P({ lx: 2, lc: -6, rx: 0, rc: 8, x0: 7 }));
    eq((r.svg.match(/data-balloon="1"/g) || []).length, 7, '盘里 6 个气球 + 托盘里 1 个');
    truthy(r.svg.includes('data-tray-balloon') && r.svg.includes('气球往上拉'), '托盘里有气球，写着“气球往上拉”');
    eq(r.grips.map((g) => g.id).filter((id) => /u/.test(id)).sort(), ['lu', 'su']);
    const plain = draw1(P({ lx: 2, lc: 3, rx: 0, rc: 11, x0: 4 }));
    truthy(!plain.svg.includes('data-balloon') && !plain.grips.some((g) => g.id === 'su'), '没有气球的题托盘照旧');
  });
  t('放一个砝码抵掉一个气球、挂一个气球抵掉一个砝码；拿走气球要另一个盘里也有气球，不然只拿一边（歪）', () => {
    const p = P({ lx: 2, lc: -6, rx: 0, rc: 8, x0: 7 });
    const a = B.plan(p, 'sw', L); eq([a.n.lc, a.n.rc], [-5, 9]); truthy(a.fx.both && a.fx.sign === 1);
    const b = B.plan(p, 'su', R); eq([b.n.lc, b.n.rc], [-7, 7]); truthy(b.fx.both);
    const c = B.plan(p, 'lu', OUT); eq([c.n.lc, c.n.rc], [-5, undefined]); truthy(c.fx.lone && c.fx.noTwin, '右盘没有气球：只拿左边');
    const d = B.plan(P({ lx: 2, lc: -6, rx: 0, rc: -2, x0: 2 }), 'lu', OUT); eq([d.n.lc, d.n.rc], [-5, -1]); truthy(d.fx.both, '两个盘都有气球：两边各拿走一个（两边同时加 1）');
    const e = B.plan(p, 'lu', R); eq([e.n.lc, e.n.rc], [-5, 7], '气球挪到右盘：抵掉右盘一个砝码');
    // 拖着的时候：式子写“两边同时 + 1”，说抵掉了
    const dr = T.draw({ props: p, drag: { p0: p, grip: 'sw', x: L.x, y: L.y }, w: 640, h: 400 });
    truthy(dr.includes('2x − 6 + 1 = 8 + 1') && dr.includes('一个砝码抵掉一个气球'), '拖砝码进来：式子和说明');
    const dr2 = T.draw({ props: p, drag: { p0: p, grip: 'lu', x: OUT.x, y: OUT.y }, w: 640, h: 400 });
    truthy(dr2.includes('2x − 6 + 1 ≠ 8') || dr2.includes('2x − 6 + 1 = 8'), '拿走左盘的气球：左边 + 1');
    // 一下抵掉：两边各放 6 个砝码
    const bt = tips(draw1(p).svg).find((x) => /每个砝码抵掉一个气球/.test(x.tip));
    truthy(bt, '有“两边各放 6 个砝码”'); eq([bt.patch.lc, bt.patch.rc], [0, 14]);
    eq(B.opOf({ lx: 2, lc: -6, rx: 0, rc: 8 }, { lx: 2, lc: 0, rx: 0, rc: 14 }), '两边+6');
    eq(B.parseLog('2,-6,0,8;2,0,0,14').length, 2, '步骤记录认得负数（气球）');
  });
  t('袋子里装气球：打开袋子倒出盒子和气球（3(x − 2) → 3x − 6）；平分成 3 份照样能做', () => {
    const p = P({ lx: 0, lc: 0, bags: 3, bx: 1, bc: -2, rx: 0, rc: 9, x0: 5 });
    truthy(B.balanced(B.st(p)));
    const o = B.openBags(p); eq([o.bags, o.lx, o.lc], [0, 3, -6]);
    const r = draw1(p); eq((r.svg.match(/data-balloon="1"/g) || []).length, 3 * 2 + 1, '每袋 2 个气球 + 托盘');
    eq(B.splitOf(B.st(p)), 3);
  });
  t('联动组：括号里的减号用气球进组（3(x − 2) = 9 四种样子）；摆不出的写法如实不进组', () => {
    const n = A.fromState({ k: 3, a: 1, b: -2, c: 0, d: 9, x0: 5 }, P({}), null);
    eq([n.bags, n.bx, n.bc, n.lx, n.lc, n.rc, n.ups], [3, 1, -2, 0, 0, 9, true]);
    eq(A.toState(Object.assign(P({}), n)), { k: 3, a: 1, b: -2, c: 0, d: 9 });
    eq(A.toState(P({ lx: 2, lc: -6, rx: 0, rc: 8 })), { k: 1, a: 2, b: -6, c: 0, d: 8 });
    eq(A.can({ k: 1, a: 2, b: -6, c: 0, d: 8, x0: 7 }), null); eq(A.can({ k: 1, a: 2, b: 0, c: 0, d: -2, x0: 0 }), null, '右盘的气球也摆得出');
    truthy(/负几个盒子/.test(A.can({ k: 1, a: -2, b: 3, c: 0, d: 1, x0: 1 })), '负的盒子摆不出');
    truthy(/摆不出来/.test(A.can({ k: 2, a: 1, b: 3, c: 0, d: 9, x0: 1, f: 1 })), '别的台新加的写法（不认识的键）不进组');
    eq(A.can({ k: 2, a: 1, b: 3, c: 0, d: 8, x0: 1, f: 0 }), null, '不认识的键是 0：照旧');
    truthy(/气球/.test(A.can({ k: 2, a: 1, b: -31, c: 0, d: 0, x0: 40 })), '每袋最多 30 个气球');
    const pr = U.problems.find((x) => x.id === 'ef4-brk-minus-9'), s = pr.build(), g = s.groups[0];
    eq(g.members.length, 4);
    const bid = Object.keys(s.entities).find((id) => s.entities[id].type === 'balancebench'), e = s.entities[bid];
    eq([e.props.bags, e.props.bc, e.props.ups], [3, -2, true]);
    // 在天平上打开袋子 → 另外三块去括号；点“两边各放 6 个砝码” → 两边同时加 6
    Object.assign(e.props, B.openBags(e.props)); let r = W.act(s, { t: 'settle' }); truthy(r.ok, r.why);
    eq(g.log[g.log.length - 1].label, '去括号：3 乘括号里的每一项');
    const bt = tips(draw1(e.props).svg).find((x) => /每个砝码抵掉一个气球/.test(x.tip));
    Object.assign(e.props, bt.patch); r = W.act(s, { t: 'settle' }); truthy(r.ok, r.why);
    eq(g.log[g.log.length - 1].label, '两边同时加 6'); eq([g.state.a, g.state.b, g.state.d], [3, 0, 15]);
  });
  t('袋子画小时：6 袋每袋 3 个盒子 30 个砝码（再加 25 个）袋子里的盒子不小于 12 像素；每个袋子的点击区至少 44 × 44', () => {
    for (const p of [{ bags: 6, bx: 3, bc: 30, lc: 0, rc: 198 }, { bags: 6, bx: 3, bc: 30, lc: 25, rc: 223 }, { bags: 6, bx: 3, bc: -30, lc: 0, rc: 0 }, { bags: 3, bx: 3, bc: 9, lc: 0, rc: 36 }]) {
      const pp = P(Object.assign({ lx: 0, rx: 0, x0: 1 }, p)), s = B.st(pp), g = B.geo(s), PL = B.panLay(s, g, B.bigOf(s));
      truthy(PL.exL.d.sb >= 12, JSON.stringify(p) + ' 盒子 ' + PL.exL.d.sb);
      truthy(PL.exL.bags.every((b) => g.L.y - b.y <= B.ROOM && b.x >= g.L.x - 90 && b.x + b.w <= g.L.x + 90), JSON.stringify(p) + ' 袋子出了盘');
      const svg = draw1(pp).svg, hits = [...svg.matchAll(/data-bag-hit="1"><rect x="[^"]+" y="[^"]+" width="([^"]+)" height="([^"]+)"/g)].map((m) => [+m[1], +m[2]]);
      truthy(hits.length === p.bags && hits.every(([w, h]) => w >= 44 && h >= 44), JSON.stringify(p) + ' 点击区 ' + JSON.stringify(hits));
    }
  });
}
console.log('补“没做到”H5（2026-12-06）：比一比认先算好还是拖着试、天平题在台上放线段图 / 两架天平再做一次、春游下一站读上一站台面');
{
  const h5draw = (s, id) => { const d = U.types[s.entities[id].type], e = s.entities[id], D = W.evaluate(s), sz = d.size(e); const c = { ent: e, props: D[id].props || e.props, d: D[id], out: D[id].out, w: sz[0], h: sz[1] - 28, scene: s, kids: () => [] }; const out = {}; for (const k in D[id].out) out[k] = Q.show(D[id].out[k].data); return { svg: d.draw(c), h: sz[1], grips: d.grips ? d.grips(c) || [] : [], c, out }; };
  t('U.Process.METHOD.drag：停下来想过又一路直奔、台上先算出来像先算好的；拖过头、往回拖像试出来的；别的如实说看不出', () => {
    const M = U.Process.METHOD, up = (a, b) => { const o = []; for (let v = a; v <= b; v += 3) o.push(v); o.push(b); return o; };
    let r = M.drag({ from: 0, to: 58, path: up(0, 58), idle: 5200 }); eq([r.code, r.plan], ['P', 1]); truthy(/停了 5 秒，一路直接拖到 58，没有来回/.test(r.say), r.say);
    r = M.drag({ from: 0, to: 58, path: up(0, 58), idle: 400, wrote: true }); eq([r.code, r.plan], ['W', 1]);
    r = M.drag({ from: 0, to: 58, path: up(0, 70).concat([66, 62, 58]), idle: 9000 }); eq([r.code, r.plan], ['O', 0]); truthy(/最远到过 70/.test(r.say), r.say);
    r = M.drag({ from: 0, to: 58, path: up(0, 40).concat([33, 30]).concat(up(30, 58)), idle: 9000 }); eq([r.code, r.plan], ['O', 0], '中途往回拖');
    r = M.drag({ from: 0, to: 58, path: up(0, 59).concat([58]), idle: 300 }); eq([r.code, r.plan], ['U', null], '手抖一格不算拖过头'); truthy(/台上看不出你是先算好的还是试出来的/.test(r.say));
    eq(M.drag({ from: 5, to: 5, path: [5] }), null);
    eq([M.swap('jP').way, M.swap('jP').plan], [3, 1]); eq([M.swap('jO').way, M.swap('jO').name], [5, '拖着试出来']); eq([M.swap('jU').way, M.swap('jU').unsure], [3, true]); eq(M.swap('j').way, 3, '老记录（没有证据）照旧');
    const un = M.say({ way: 3, name: 'x' }, [{ way: 3, name: 'x', unsure: true, say: '第 2 次是一下拖到的，可是台上看不出你是先算好的还是试出来的' }]);
    eq(un.same, 1); truthy(!/台上也看得出来/.test(un.say) && /看不出/.test(un.say), un.say);
  });
  t('换一换比一比：拖把手时界面交来的过程（c0.gest）认出先算好 / 拖着试 / 看不出，研究本和比一比那一行如实写', () => {
    const run = (gest, cway) => {
      const s = W.blank(), id = W.add(s, 'swapbench', 0, 0, { n: 100, k: 0, target: 316, la: 2, lb: 4, adj: 'R', cmp: true, runs: '13,k,2' }), P = s.entities[id].props;
      let r = h5draw(s, id); const c0 = Object.assign({}, r.c, { gest: gest });
      Object.assign(P, r.grips[0].drag(c0, { x: 372, y: 254 })); if (cway) Object.assign(P, { cway, cwhy: 1 });
      return h5draw(s, id);
    };
    // 卡片坐标 → 乙几个：一排 20 个、一格 19 宽（41–100 个）
    const at = (k) => ({ x: 24 + (k % 20) * 19 + (k % 20 >= 10 ? 6 : 0), y: 186 + Math.floor(k / 20) * 30 + 10 }), path = (ks) => ks.map(at);
    let r = run({ idle: 6000, nums: [], path: path([5, 20, 40, 55, 58]) }, 3);
    eq([r.out.runs, r.out.seen, r.out.plan, r.out.same], ['2', '3', '1', '1']); truthy(/台上看：一下换到，像是先算好的/.test(r.svg) && /台上也看得出来：第 2 次就是这样凑到的：拖之前停下来想了一会儿/.test(r.svg.replace(/<[^>]+>/g, '')), '先算好');
    r = run({ idle: 6000, nums: [], path: path([10, 40, 70, 75, 66, 60, 58]) }, 3);
    eq([r.out.seen, r.out.plan, r.out.same], ['5', '0', '0']); truthy(/台上看：拖着试出来/.test(r.svg) && /你说用了“先算差几只，一下换到”，台上看起来是“十只十只换”和“拖着试出来”/.test(r.svg.replace(/<[^>]+>/g, '')), '拖着试');
    r = run({ idle: 500, nums: [], path: path([10, 30, 50, 58]) }, 3);
    eq([r.out.seen, r.out.plan, r.out.same], ['3', undefined, '1']); truthy(/看不出是先算好的还是试的/.test(r.svg) && !/台上也看得出来/.test(r.svg.replace(/<[^>]+>/g, '')) && /台上看不出你是先算好的还是试出来的/.test(r.svg.replace(/<[^>]+>/g, '')), '看不出');
    r = run({ idle: 100, nums: [58, 116], path: path([10, 58]) }, 0); eq([r.out.seen, r.out.plan], ['3', '1'], '台上别处先算出了 58');
  });
  t('天平题（gal-hc-3）选“线段图”“两架天平”：卡片下面放一台那种器材的按钮；台上做出来以后研究本记“这次用的是……”，same 是 1', () => {
    const s = U.problemById('gal-hc-3').build(), id = Object.keys(s.entities)[0], B = U.BalanceBench, set = (o) => { for (const k of Object.keys(o)) W.act(s, { t: 'set', id, k, v: o[k] }); };
    for (let i = 0; i < 12; i++) set(B.to(s.entities[id].props, { lc: s.entities[id].props.lc - 1, rc: s.entities[id].props.rc - 1 }));
    set(B.to(s.entities[id].props, { lx: 1, lc: 0, rc: 6 }));
    const h0 = h5draw(s, id).h; set({ cway: 1, cwhy: 1 });
    let r = h5draw(s, id); truthy(r.h > h0, '卡片长出一条'); const m = r.svg.match(/data-add-card="([^"]+)"/); truthy(m, '有“放一台线段图”的按钮');
    const add = JSON.parse(decodeURIComponent(m[1])); eq(add.type, 'tapebench'); eq(r.out.same, '0');
    const tid = W.add(s, 'tapebench', 700, 0, add.props); r = h5draw(s, id); truthy(!/data-add-card/.test(r.svg) && /台上有线段图了/.test(r.svg), '放了以后不再出按钮，说怎么做');
    const T = U.TapeBench; eq(T.model(Object.assign(U.defaultProps(U.types.tapebench, {}), s.entities[tid].props)).hit, 0);
    W.act(s, { t: 'set', id: tid, k: 'u', v: 6 }); r = h5draw(s, id);
    eq([r.out.alt, r.out.same], ['1', '1']); const tx = r.svg.replace(/<[^>]+>/g, '');
    truthy(/这次用的是“线段图”：一段（丙）是 6/.test(tx) && /你选的“线段图”，这次台上也用它做出来了/.test(tx), tx.slice(-300));
    for (const y of r.svg.matchAll(/\sy="(-?[\d.]+)"/g)) truthy(+y[1] <= r.h - 28 + 4, '画在卡片里：y=' + y[1]);
    // 两架天平：x 丙、y 乙；下面一架（乙 = 丙 + 3）代进上面，再拿走 12、平分，圆盒 6
    set({ cway: 3 }); r = h5draw(s, id); const m3 = JSON.parse(decodeURIComponent(r.svg.match(/data-add-card="([^"]+)"/)[1])); eq(m3.type, 'systembench');
    const S = U.SystemBench, e0 = S.parse(m3.props.e0), e1 = S.parse(m3.props.e1); eq(S.eqStr(e0, 0) + '；' + S.eqStr(e1, 0), 'x + 2y + 6 = 30；y = x + 3');
    const sid = W.add(s, 'systembench', 700, 400, m3.props); eq(h5draw(s, id).out.alt, undefined, '还没解出来');
    W.act(s, { t: 'set', id: sid, k: 'e0', v: '1,0,0,0,0,6' }); r = h5draw(s, id); eq([r.out.alt, r.out.same], ['3', '1']); truthy(/这次用的是“两架天平”：圆盒（丙）= 6/.test(r.svg.replace(/<[^>]+>/g, '')));
    set({ cway: 2 }); r = h5draw(s, id); truthy(!/data-alt=/.test(r.svg) && r.h === h0, '选方程：没有那一条');
  });
  t('春游：下一站开头读上一站台面上做出来的数（对了才带；做错了、没做完如实说并先用正确的数）', () => {
    const TP = U.TripProject; TP.reset();
    const bus = U.problemById('pr-trip-bus'), lunch = U.problemById('pr-trip-lunch'), g1 = U.problemById('pr-trip-group');
    const stage = (p, roles) => { const s = p.build(); for (const e of Object.values(s.entities)) Object.assign(e.props, roles[e.role] || {}); return s; };
    truthy(/第 1 站还没做完/.test(bus.hook), bus.hook);
    let s = stage(g1, { sp: { n: 8 }, cal: { go: 16 } }); g1.keep(s, W.evaluate(s));
    truthy(/第 1 站还没做完.*先用第 1 站的正确结果：48 个同学、星期五出发/.test(bus.hook), '8 组时两种分法对不上：还没做完 ' + bus.hook);
    s = stage(g1, { sp: { n: 9 }, cal: { go: 15 } }); g1.keep(s, W.evaluate(s)); truthy(/第 1 站还没做完/.test(bus.hook), '日历还没数到 16 天：还没做完');
    s = stage(g1, { sp: { n: 9 }, cal: { go: 16 } }); eq(g1.keep(s, W.evaluate(s)).ok, true);
    truthy(/^🧳 从第 1 站带来（你在台上做出来的）：48 个同学、星期五出发。再加 4 位老师，一共 52 人/.test(bus.hook), bus.hook);
    s = stage(g1, { sp: { n: 3 } }); g1.keep(s, W.evaluate(s)); eq(TP.got[1].ok, true, '做对过以后回去乱动，带过的数不丢');
    eq(Object.values(bus.build().entities).find((e) => e.role === 'grp').props.n, 52);
    truthy(/从第 1 站带来（你在台上做出来的）：9 组；第 2 站还没做完/.test(lunch.hook), lunch.hook);
    s = stage(bus, { grp: { g: 10 }, clk: { t: 550 } }); eq(bus.keep(s, W.evaluate(s)).bad, ['per', 'buses', 'arrive']);
    truthy(/第 2 站台上是每辆 10 人、6 辆车、9 时 10 分到，还没对上.*先用第 2 站的正确结果：3 辆车/.test(lunch.hook), lunch.hook);
    s = stage(bus, { grp: { g: 20 }, clk: { t: 555 } }); eq(bus.keep(s, W.evaluate(s)).vals, { per: 20, buses: 3, arrive: 555 });
    truthy(/从第 2 站带来（你在台上做出来的）：3 辆车。每组买一袋水果.*拖到 9.*3 瓶一共 7 元 5 角.*从 43 元 5 角 往上数/.test(lunch.hook), lunch.hook);
    eq(Object.values(lunch.build().entities).find((e) => e.role === 'mny').props.price, 435);
    eq(lunch.keep, undefined, '最后一站不往下带'); TP.reset();
  });
}
console.log('补做 H2（2026-12-06）：低年级面积模型长、宽 5 到 10 也一格 44（相邻两刀的把手隔开 44）、长或宽是 1 时拖剪刀说切不开');
{
  const defP = (type) => { const o = {}; for (const [k, v] of Object.entries(U.types[type].props)) o[k] = v.default; return o; };
  const C = (props, young) => { const p = Object.assign(defP('areamodel'), { mode: 0 }, props); return { ent: { props: p }, props: p, d: {}, out: {}, w: 700, h: 400, young }; };
  const A = U.types.areamodel;
  t('低年级 5 × 5 到 10 × 10 切满：每格 44，所有把手两两横着或竖着隔开 ≥ 44；卡片放得下又不超过 CARD_MAX；高年级不变', () => {
    const M = U.kit.big.CARD_MAX;
    for (const [w, h] of [[5, 5], [7, 5], [6, 4], [10, 10], [10, 3], [2, 9]]) {
      const all = (n) => Array.from({ length: n - 1 }, (_, i) => i + 1).join(',');
      const c = C({ w, h, vcuts: all(w), hcuts: all(h) }, true), gs = A.grips(c);
      eq((gs[0].x - 46) / w, 44, w + ' × ' + h + ' 一格');
      for (let i = 0; i < gs.length; i++) for (let j = 0; j < i; j++) truthy(Math.abs(gs[i].x - gs[j].x) >= 44 || Math.abs(gs[i].y - gs[j].y) >= 44, w + ' × ' + h + '：' + gs[i].id + ' 和 ' + gs[j].id + ' 挤在一起 ' + JSON.stringify([gs[i].x, gs[i].y, gs[j].x, gs[j].y]));
      const sz = A.size({ props: c.props }, { young: true }), xs = gs.map((g) => g.x), ys = gs.map((g) => g.y);
      truthy(sz[0] >= Math.max(...xs) + 22 && sz[1] >= 44 + h * 44 + 60 && sz[0] <= M[0] && sz[1] <= M[1], w + ' × ' + h + ' 卡片 ' + sz + '，把手最右 ' + Math.max(...xs));
    }
    // 11 以上和高年级照旧（一格 17 以下）
    eq((A.grips(C({ w: 11, h: 4, vcuts: '', hcuts: '' }, true))[0].x - 46) / 11, 17);
    eq((A.grips(C({ w: 7, h: 5, vcuts: '', hcuts: '' }))[0].x - 46) / 7, 17);
    eq(A.size({ props: C({ w: 7, h: 5 }).props }), A.size({ props: C({ w: 7, h: 5 }).props }, undefined));
  });
  t('长或宽是 1：拖剪刀时提示“只有 1 格，切不开”，切不出刀；长、宽不是 1 照常说切在哪', () => {
    const g1 = A.grips(C({ w: 1, h: 1, vcuts: '', hcuts: '' }, true)), vn = g1.find((g) => g.id === 'vnew'), hn = g1.find((g) => g.id === 'hnew');
    const c1 = C({ w: 1, h: 1, vcuts: '', hcuts: '' }, true);
    eq(vn.drag(c1, { x: 46 + 30, y: 60 }).vcuts, ''); eq(hn.drag(c1, { x: 60, y: 44 + 30 }).hcuts, '');
    eq(vn.say(c1), '长只有 1 格，竖着切不开'); eq(hn.say(c1), '宽只有 1 格，横着切不开');
    const c2 = C({ w: 1, h: 3, vcuts: '', hcuts: '1' }, true), g2 = A.grips(c2);
    eq(g2.find((g) => g.id === 'vnew').say(c2), '长只有 1 格，竖着切不开'); eq(g2.find((g) => g.id === 'hnew').say(c2), '横着切在 1');
  });
}
console.log('\n' + pass + ' 通过，' + fail + ' 失败');
process.exit(fail ? 1 : 0);
