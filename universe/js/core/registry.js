/* 器材注册表：一种器材 = 一个对象，加器材只改这一处。
 *
 * 器材合同（字段）：
 *   label, prefix, group, grades:[最低,最高], icon(): 器材架缩略图 SVG 内容（64×44）
 *   props:   { k: {type:'num'|'int'|'choice'|'bool'|'text', label, default, min, max, step, choices, write} }
 *            每个可写属性自动带一个输入口 'p.<k>'：连上线就由上游驱动。
 *   inputs:  { port: {kind, label, many} }       outputs: { port: {kind, label} }
 *   二选一：
 *     compute(ctx) -> { port: Val|null }          无状态：纯函数，不得改 ctx
 *     step(ctx) -> newState （配 init(props) 和 read(ctx) -> {port: Val}）  有状态：随世界时钟走一拍
 *   sig(ctx, say)   可选：信号条。say(level, text)，level = ok|info|warn|err|reject
 *                   reject = 这样连/这样改不行（连线时被拒绝并说出原因）
 *   size(ent) -> [w,h]   draw(c) -> SVG 字符串（卡片内容区）   badge(c) -> 标题右侧读数
 */
(function (G) {
  'use strict';
  const U = G.U, Q = U.Q;
  U.types = {};
  U.packs = {};
  U.GROUPS = ['数与运算', '分数', '图形', '关系', '函数', '统计与概率', '时间与变化'];

  const PROP_TYPES = ['num', 'int', 'choice', 'bool', 'text', 'rat'];

  U.define = function (id, def) {
    // 器材 id 必须唯一：重名时保留先定义的，记一条错误（不悄悄覆盖）
    if (U.types[id] && U.types[id] !== def) {
      (U.packErrors = U.packErrors || []).push('器材 id 重复：' + id + '（' + (U.types[id].pack || '?') + ' 已有，' + (def.pack || '?') + ' 又定义了一次）');
      return U.types[id];
    }
    def.id = id;
    def.prefix = def.prefix || def.label;
    def.grades = def.grades || [1, 9];
    def.alias = def.alias || [];
    def.props = def.props || {};
    def.inputs = def.inputs || {};
    def.outputs = def.outputs || {};
    // 属性声明里 view: true：只是界面上的视图状态（比如式子台点中了哪一项），界面改它不进撤销、不算一步（js/ui/app.js 的 tx）
    for (const k in def.props) {
      const P = def.props[k];
      P.k = k; P.write = P.write !== false; P.label = P.label || k;
      if (P.type === 'num' && P.step === undefined) P.step = 1;
    }
    for (const k in def.inputs) { def.inputs[k].many = !!def.inputs[k].many; def.inputs[k].label = def.inputs[k].label || k; }
    for (const k in def.outputs) { def.outputs[k].label = def.outputs[k].label || k; }
    def.stateful = typeof def.step === 'function';
    if (def.stateful && !def.init) def.init = () => ({});
    // 卡片至少要容得下所有的口和口旁边的文字（只增不减）：以前只看 size()，口多的器材（比如 6 个输出的方程台）口会掉到卡片外面，标签压住正文
    if (typeof def.size === 'function' && def.workspaceRole === 'none' && !def.sizeFixed) {
      const base = def.size;
      // 第 3、4 个数（拖着的时候往左、往上长多少，U.kit.big.grow）原样带出去
      def.size = function (e, opt) { const sz = base.apply(this, arguments); return U.fitCard(def, sz, opt).concat(sz.slice(2, 4)); };   // opt.bench：操作台模式，不留口的位置（见下面 U.benchModeOf）
    }
    U.types[id] = def;
    return def;
  };

  // 卡片尺寸规则（界面的 UI.LAYOUT 引用这里的数）：口的位置 = PORT_Y0 + 序号 × PORT_DY；口旁边的文字最多留 LABEL_MAXCH 个字的位置，其余用省略号
  // 口旁边写的短名：超过 LABEL_MAXCH 个字时去掉括号里的补充说明（“种类（0 锐角 …）”→“种类”），再不行就截断；完整名字放在口的悬停提示里
  U.shortLabel = (label) => {
    const s = String(label), max = 8, chars = [...s];
    if (chars.length <= max) return s;
    const head = s.split(/[（(]/)[0].trim();
    return [...head].length >= 1 && [...head].length <= max ? head : chars.slice(0, max).join('');
  };
  U.CARD = Object.freeze({ PORT_Y0: 40, PORT_DY: 22, PAD_BOTTOM: 16, LABEL_X: 12, LABEL_CHAR: 12, LABEL_MAXCH: 8, BODY_MIN_W: 64 });
  U.fitCard = (def, sz, opt) => {
    if (opt && opt.bench) return [Math.max(sz[0], U.CARD.BODY_MIN_W), sz[1]];   // 操作台模式不画口：卡片只按台面算
    const C = U.CARD, ins = Object.keys(def.inputs || {}), outs = Object.keys(def.outputs || {}).filter((k) => !def.outputs[k].rec);   // 记录仪的输出口（rec）只在开了记录仪时画，不撑大卡片
    const chars = (o, ks) => Math.min(C.LABEL_MAXCH, Math.max(0, ...ks.map((k) => String(o[k].label || k).length)));
    const side = (o, ks) => (ks.length ? C.LABEL_X + chars(o, ks) * C.LABEL_CHAR : 0);
    const n = Math.max(ins.length, outs.length);
    const minH = n ? C.PORT_Y0 + (n - 1) * C.PORT_DY + C.PAD_BOTTOM : 0;
    const minW = side(def.inputs, ins) + (def.compactPorts ? 0 : side(def.outputs, outs)) + C.BODY_MIN_W;
    return [Math.max(sz[0], minW), Math.max(sz[1], minH)];
  };
  // 操作台模式（docs/instrument-design.md 末尾“操作台模式”）：题目的台面上只有一台操作台、没有连线时，界面不画连线用的口
  // （输出口、输入口、属性药丸、记录仪的口），卡片按台面算大小，台面适应时不给口留边。只是不画，内核照常算（S.D[id].out 不变）。
  //   scene 台面；o.problem 有没有在做题（自由探究不算）；o.mode 'free' 不算；o.showPorts 孩子或老师点了“显示口”就不算。
  //   联动组（js/core/forms.js）也算：台面上顶层的器材全是操作台、全在同一个联动组里、没有连线时，这几台都不画口。
  //   返回这几台操作台的实体 id 列表（单台题是一个 id 的列表），不是操作台模式返回 null。判断某一台用 U.inBench(列表, id)。
  U.benchOf = (scene) => {
    if (!scene || !scene.entities || (scene.links || []).length) return null;
    const top = [];
    for (const id in scene.entities) {
      const e = scene.entities[id]; if (e.parent) continue;
      if (top.length && !scene.groups) return null;   // 没有联动组时第二台就不是（界面每次量卡片都要问，所以早停）
      const d = U.types[e.type]; if (!d || d.bench !== true) return null;
      top.push(e.id);
    }
    if (top.length === 1) return top;
    if (!top.length) return null;
    const g = scene.groups.find((x) => x.members.includes(top[0]));
    return g && top.every((id) => g.members.includes(id)) ? top : null;
  };
  U.inBench = (ids, id) => !!ids && ids.indexOf(id) >= 0;
  U.benchModeOf = (scene, o) => {
    o = o || {};
    if (!o.problem || o.mode === 'free' || o.showPorts) return null;
    return U.benchOf(scene);
  };

  U.defaultProps = (def, given) => {
    const p = {};
    for (const k in def.props) p[k] = given && given[k] !== undefined ? given[k] : def.props[k].default;
    return p;
  };

  // 把任意输入变成属性合法值；不合法就说为什么（不悄悄改）
  // 1.1.1 属性控件自动选型：按属性声明选控件；器材可用 control 覆盖，覆盖值要合法（lint 检查）。
  const CONTROLS = { segment: ['choice'], select: ['choice'], switch: ['bool'], stepper: ['int', 'num'], slider: ['int', 'num'], dial: ['num', 'int'], expr: ['expr'], text: ['text', 'rat'], fact: ['text'], rule: ['text'], grid: ['text'] };
  U.CONTROLS = CONTROLS;
  U.controlFor = (P) => {
    if (P.control) return P.control;
    if (P.kind === 'expr') return 'expr';
    if (P.type === 'choice') return P.choices.length >= 2 && P.choices.length <= 5 ? 'segment' : 'select';
    if (P.type === 'bool') return 'switch';
    if (P.type === 'text' || P.type === 'rat') return 'text';
    if (P.dim === '角度') return 'dial';
    if (P.type === 'int' && P.min !== undefined && P.max !== undefined && P.max - P.min <= 20) return 'stepper';
    return 'slider';
  };
  U.coerceProp = (P, x) => {
    if (!P) return { ok: false, why: '没有这个属性' };
    // 数字卡连到文字属性时，值是有理数对象：要写成“1/3”这样的文字，不能 String() 成乱码
    if (P.type === 'text') return { ok: true, v: x && typeof x === 'object' && 'n' in x && 'd' in x ? U.Q.show(U.Q(x.n, x.d)) : String(x === undefined || x === null ? '' : x) };
    if (P.type === 'bool') return { ok: true, v: !!x };
    // 有理数（精确）：整数或 "n/d"，存规范形式（U.Q.store）；范围按近似值比较
    if (P.type === 'rat') {
      let q;
      try { q = U.Q.parse(x); } catch (err) { return { ok: false, why: '要填有理数，例如 2 或 1/2' }; }
      const r = U.Q.num(q);
      if (P.min !== undefined && r < P.min) return { ok: false, why: '「' + P.label + '」最小是 ' + P.min };
      if (P.max !== undefined && r > P.max) return { ok: false, why: '「' + P.label + '」最大是 ' + P.max };
      return { ok: true, v: U.Q.store(q) };
    }
    let v;
    if (x && typeof x === 'object' && 'n' in x) v = U.Q.num(x); else v = Number(x);
    if (!Number.isFinite(v)) return { ok: false, why: '要填一个数' };
    if (P.type === 'choice') {
      if (!Number.isInteger(v) || v < 0 || v >= P.choices.length) return { ok: false, why: '只能选 ' + P.choices.join(' / ') };
      return { ok: true, v };
    }
    if (P.type === 'int' && !Number.isInteger(v)) return { ok: false, why: '要填整数' };
    if (P.min !== undefined && v < P.min) return { ok: false, why: '「' + P.label + '」最小是 ' + P.min };
    if (P.max !== undefined && v > P.max) return { ok: false, why: '「' + P.label + '」最大是 ' + P.max };
    return { ok: true, v };
  };

  // 1.8 包的依赖：needs: ['core@1', …]。依赖缺失或版本太低，记入 U.packErrors（check-types 与测试会报）。
  U.packErrors = [];
  const needOK = (need, owner) => {
    const m = /^([a-z0-9_-]+)(?:@(\d+))?$/i.exec(need);
    if (!m) { U.packErrors.push(owner + ' 的依赖写法不对：' + need); return; }
    const dep = U.packs[m[1]];
    if (!dep) U.packErrors.push(owner + ' 需要的包 ' + m[1] + ' 还没加载');
    else if (m[2] && dep.version < +m[2]) U.packErrors.push(owner + ' 需要 ' + m[1] + '@' + m[2] + '，当前只有 ' + dep.version);
  };
  U.packsFor = (scene) => {
    const want = new Set();
    const add = (pid) => { if (!pid || want.has(pid) || !U.packs[pid]) return; want.add(pid); for (const n of U.packs[pid].needs) add(String(n).split('@')[0]); };
    for (const e of Object.values(scene.entities || {})) { const d = U.types[e.type]; if (d) add(d.pack); }
    return [...want];
  };
  U.registerPack = function (pack) {
    U.packs[pack.id] = { id: pack.id, version: pack.version || 1, needs: pack.needs || [], types: [] };
    for (const n of (pack.needs || [])) needOK(n, pack.id);
    for (const id in (pack.kinds || {})) U.defineKind(id, pack.kinds[id]);
    for (const id in (pack.types || {})) { pack.types[id].pack = pack.id; U.define(id, pack.types[id]); U.packs[pack.id].types.push(id); }
  };

  // ---- lint：进不了注册表的器材 ----
  const deepFreeze = (o) => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const k of Object.keys(o)) deepFreeze(o[k]); } return o; };

  // 声明式角色（U7，docs/ui-robustness.md 4.4）：器材在工作区里是什么，由它自己声明，界面不认具体器材名。
  //   workspaceRole：'container'（容器，如几何工作区，要有 slots 和 workspace 配置）、'piece'（块，可拖、可转、可翻）、
  //                 'step'（步骤，进步骤清单，stepLabel 给清单里的名字）、'point'（自由点，图形的顶点可以拖）、'none'（普通卡片）
  //   handles：有没有缩放把手（true / false）
  //   其他可选声明：stepLabel（步骤名，字符串或 (ent, scene) => 字符串）、splitsPieces（剪开：输出的块在工作区里单独画）、
  //                 figEdit（'place'：图形用摆放的把手改）、inspector（'workbench'：属性面板里附带工作台）、
  //                 numberSource（数字来源，可以从台面上选）、hidden（不列在器材架上）、workbenches（在哪些工作台的器材架上列出）
  U.WS_ROLES = ['container', 'piece', 'step', 'point', 'none'];
  U.roleOf = (ent) => { const d = ent && U.types[ent.type]; return (d && d.workspaceRole) || 'none'; };

  // 工作台（D2，docs/direction.md 5.2）：题目的 workbench 决定打开时进入哪个工作台；器材用 workbenches 声明自己属于哪些工作台。
  //   'graph' 是关系画布（默认）：器材架列出全部器材，和以前一样。其他工作台的器材架只列出 workbenches 里写了它的器材。
  // 'place-value'：数位竖式（D8，器材 colbench）；'data'：数据图表台（D8，器材 databench）
  // 'deduce'：排除表（2.14b 推理，器材 deduce，js/ui/wb-kit.js 的 deduceHtml）
  U.WORKBENCHES = ['graph', 'geometry', 'arith', 'place-value', 'data', 'deduce'];
  // 器材自己的工作台界面（inspector 为 'workbench' 时的 wbUI）：界面按这个名字找画法，不按器材名字（js/ui/wb-kit.js）
  // 'arith' 是竖式工作台（H4，js/ui/panels.js 的 arHtml）
  U.WB_UIS = ['digits', 'data', 'arith', 'deduce'];
  U.onWorkbenchShelf = (def, wb) => wb === 'graph' || !!(def && Array.isArray(def.workbenches) && def.workbenches.includes(wb));

  U.lintType = function (def) {
    const errors = [], exempt = [];
    const err = (m) => errors.push(m);
    if (!def.label) err('缺 label');
    if (U.checkEssence) U.checkEssence(def.essence).forEach((m) => err(m));
    if (!U.GROUPS.includes(def.group)) err('group 不在器材架分组里：' + def.group);
    if (!U.WS_ROLES.includes(def.workspaceRole)) err('workspaceRole 要是 ' + U.WS_ROLES.join(' / ') + ' 之一（在工作区里是什么角色）');
    if (typeof def.handles !== 'boolean') err('handles 要写 true 或 false（有没有缩放把手）');
    if (def.workbenches !== undefined && !(Array.isArray(def.workbenches) && def.workbenches.every((w) => U.WORKBENCHES.includes(w)))) err('workbenches 要是工作台名字的数组（' + U.WORKBENCHES.join(' / ') + '）');
    if (def.workspaceRole === 'container' && !def.slots) err('容器（workspaceRole: container）要有 slots，放进去的东西放哪里');
    if (def.workspace && def.workspaceRole !== 'container') err('只有 workspaceRole: container 的器材才能有 workspace 配置');
    if (def.stepLabel !== undefined && (def.workspaceRole !== 'step' || !(typeof def.stepLabel === 'string' || typeof def.stepLabel === 'function'))) err('stepLabel 只给步骤（workspaceRole: step），且要是字符串或函数');
    if (def.splitsPieces !== undefined && (def.workspaceRole !== 'step' || typeof def.splitsPieces !== 'boolean')) err('splitsPieces 只给步骤，且要是 true / false');
    if (def.figEdit !== undefined && def.figEdit !== 'place') err('figEdit 目前只认 place');
    if (def.inspector !== undefined && def.inspector !== 'workbench') err('inspector 目前只认 workbench');
    if (def.wbUI !== undefined && !(def.inspector === 'workbench' && U.WB_UIS.includes(def.wbUI))) err('wbUI 要和 inspector: workbench 一起写，且只认 ' + U.WB_UIS.join(' / '));
    if (def.numberSource !== undefined && typeof def.numberSource !== 'boolean') err('numberSource 要是 true / false');
    if (def.hidden !== undefined && typeof def.hidden !== 'boolean') err('hidden 要是 true / false（不列在器材架上）');
    // 先猜后看（docs/new-instruments.md 3.2）：guess = { props:[填猜测的属性], ports:[揭开前遮住的输出口], answered(props) → 填了没有 }。只遮界面，内核照常算
    if (def.recHide !== undefined && typeof def.recHide !== 'boolean') err('recHide 要是 true / false（开了记录仪先猜时，台面自己藏答案，不盖“先猜一猜”）');
    if (def.onSet !== undefined && typeof def.onSet !== 'function') err('onSet 要是函数 (属性, 改的属性名, 新值, 改以前的值) → 要一起改的别的属性');
    if (def.guess !== undefined) {
      const g = def.guess;
      if (!g || typeof g !== 'object' || typeof g.answered !== 'function') err('guess 要写 { props, ports, answered(props) }');
      else {
        if (!Array.isArray(g.props) || !g.props.length || !g.props.every((k) => def.props[k])) err('guess.props 要是本器材属性名的数组');
        if (g.score !== undefined && typeof g.score !== 'function') err('guess.score 要是函数 (输出, 属性) → { right, gap }');
        if (!Array.isArray(g.ports) || !g.ports.length || !g.ports.every((k) => def.outputs[k])) err('guess.ports 要是本器材输出口名的数组');
      }
    }
    if (typeof def.icon !== 'function') err('缺 icon()，器材架每个器材都要有缩略图');
    if (typeof def.size !== 'function') err('缺 size(ent)');
    if (typeof def.draw !== 'function') err('缺 draw(c)');
    if (def.late) {
      // 后算的器材的输入口只能连别的后算器材（连线规则在 world.link 里检查）；它本身不能有状态
      if (def.stateful) err('后算的器材不能同时是有状态的');
    }
    const outs = Object.keys(def.outputs);
    if (!outs.length) err('至少要有 1 个输出口（没有输出口就是孤岛）');
    for (const k of outs) if (!U.KINDS[def.outputs[k].kind]) err('输出口 ' + k + ' 的 kind 没注册：' + def.outputs[k].kind);
    for (const k of outs) if (!('dim' in def.outputs[k])) err('输出口 ' + k + ' 没有声明 dim（无量纲写 dim: null，有量纲写维度名或 \'=in\'）');
    for (const k of Object.keys(def.inputs)) if (!U.KINDS[def.inputs[k].kind] && def.inputs[k].kind !== 'any') err('输入口 ' + k + ' 的 kind 没注册：' + def.inputs[k].kind);
    for (const sn in (def.slots || {})) {
      const S = def.slots[sn];
      if (!(S.accepts === '*' || Array.isArray(S.accepts))) err('槽位 ' + sn + ' 的 accepts 要是数组或 '*'');
      if (!(S.max === null || (Number.isInteger(S.max) && S.max > 0))) err('槽位 ' + sn + ' 的 max 要是正整数或 null');
      if (!U.LAYOUTS || !(S.layout in U.LAYOUTS)) err('槽位 ' + sn + ' 的 layout 不认识：' + S.layout);
    }
    const hasC = typeof def.compute === 'function', hasS = typeof def.step === 'function';
    if (hasC === hasS) err('compute 和 step 必须有且只有一个');
    if (hasS && typeof def.read !== 'function') err('有状态器材要有 read(ctx)：状态怎么变成输出');
    for (const k in def.props) {
      const P = def.props[k];
      if (!PROP_TYPES.includes(P.type)) err('属性 ' + k + ' 的 type 不合法：' + P.type);
      if (P.type === 'choice' && !(P.choices && P.choices.length)) err('属性 ' + k + ' 是 choice 但没有 choices');
      if (P.default === undefined) err('属性 ' + k + ' 缺 default');
      if (P.control !== undefined) {
        if (!CONTROLS[P.control]) err('属性 ' + k + ' 的 control 不认识：' + P.control);
        else if (!CONTROLS[P.control].includes(P.type === 'choice' || P.type === 'bool' || P.type === 'text' ? P.type : (P.kind === 'expr' ? 'expr' : P.type))) err('属性 ' + k + ' 的 control=' + P.control + ' 和类型 ' + P.type + ' 不匹配');
      }
      const r = U.coerceProp(P, P.default);
      if (!r.ok) err('属性 ' + k + ' 的 default 自己就不合法：' + r.why);
    }
    const writable = Object.keys(def.props).filter((k) => def.props[k].write).length;
    const need = def.lint && def.lint.minProps !== undefined ? def.lint.minProps : 3;
    if (writable < need) err('可写属性 ' + writable + ' 个，少于 ' + need + ' 个');
    else if (def.lint && def.lint.minProps !== undefined && def.lint.minProps < 3) {
      if (!def.lint.why) err('豁免属性个数必须写 lint.why（理由）');
      else exempt.push('属性 ' + writable + ' 个（要求 3）：' + def.lint.why);
    }
    // 实跑：单独放一台，算一遍、画一遍、画缩略图；compute 收到冻结的 ctx，改它就会抛错
    if (!errors.length) {
      try {
        const icon = def.icon();
        if (typeof icon !== 'string' || !icon.length) err('icon() 要返回 SVG 字符串');
        const sc = U.World.blank();
        const id = U.World.add(sc, def.id, 0, 0);
        const D = U.World.evaluate(sc);
        const e = sc.entities[id];
        const sz = def.size(e);
        if (!Array.isArray(sz) || !(sz[0] > 0) || !(sz[1] > 0)) err('size() 要返回 [宽,高]');
        const c = { ent: e, props: D[id].props || e.props, d: D[id], out: D[id].out, state: e.state, w: sz[0], h: sz[1] - 28, t: 0, n: 0, kids: () => [] };
        const svg = def.draw(c);
        if (typeof svg !== 'string') err('draw() 要返回字符串');
        if (hasC) {
          const inp = {}; for (const k in def.inputs) inp[k] = [];
          const ctx = deepFreeze({ ent: U.JSON.parse(U.JSON.stringify(e)), props: Object.assign({}, e.props), inp, t: 0, n: 0, seed: 1 });
          const ctx2 = Object.assign({}, ctx, { say() {}, kids: () => [] });
          def.compute(ctx2);
        }
        if (hasS) {
          const st = def.init(e.props);
          const frozen = deepFreeze(U.JSON.parse(U.JSON.stringify(st)));
          const inp = {}; for (const k in def.inputs) inp[k] = [];
          def.step({ ent: e, props: Object.assign({}, e.props), inp, state: frozen, dt: 0.25, t: 0, n: 0, seed: 1, rand: () => 0.5, say() {} });
        }
      } catch (ex) { err('实跑出错：' + ex.message); }
    }
    return { errors, exempt };
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
