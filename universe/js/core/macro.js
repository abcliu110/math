/* 打包器材（宏器材）：把一段搭好的、无状态的台面封成一个新器材。
 * spec = { label, group, essence, grades?, inputs: {名: {id, port}}, outputs: {名: {id, port}}, scene }
 *   scene：W.blank() 形状的场景，里面的器材 id 指向 scene.entities
 * 规则：内部不能有有状态器材（记忆器、时钟、骰子…），这样封装后仍然是确定的纯计算。
 * 输入口的类型取内部器材那个口的类型；输出口同理。 */
(function (G) {
  'use strict';
  const U = G.U, W = U.World;
  // 内部引脚：每种值类型一个，把外部输入的值交给内部的口。值放在 U.__pins 里，按 key 取。
  U.__pins = {};
  for (const kind of Object.keys(U.KINDS)) {
    U.define('pin_' + kind, {
      essence: ['E12'], label: '引脚（' + kind + '）', prefix: '脚', group: '关系', grades: [1, 1], hidden: true,
      workspaceRole: 'none', handles: true, sizeFixed: true,   // 内部引脚不画出来，不需要容得下口的卡片尺寸
      props: { key: { type: 'text', label: '名', default: '', hidden: true } },
      inputs: {}, outputs: { v: { dim: null, kind, label: '值' } },
      lint: { minProps: 0, why: '内部引脚，只在打包器材里出现' },
      icon: () => '<circle cx="32" cy="22" r="4"/>', size: () => [10, 10], draw: () => '',
      compute: (c) => ({ v: U.__pins[c.props.key] || null }),
    });
  }

  // 打包器材的定义存一份（可序列化），分享时随台面一起带走（4.3）
  U.MACRO_SPECS = U.MACRO_SPECS || {};
  U.defineMacro = function (id, spec) {
    U.MACRO_SPECS[id] = JSON.parse(JSON.stringify({ label: spec.label, group: spec.group, essence: spec.essence, grades: spec.grades, inputs: spec.inputs, outputs: spec.outputs, scene: spec.scene }));
    const sc = spec.scene, lab = () => (U.MACRO_SPECS[id] || spec).label;   // 名字现读：改名以后卡片和器材架跟着变
    const outKinds = {}, outDims = {}, inKinds = {};
    for (const [name, ref] of Object.entries(spec.inputs)) {
      const e = sc.entities[ref.id]; if (!e) throw new Error('输入 ' + name + ' 指向的器材不在台面里');
      const d = U.types[e.type]; const kind = d.inputs[ref.port] && d.inputs[ref.port].kind;
      if (!kind) throw new Error('输入 ' + name + ' 的口 ' + ref.port + ' 不存在');
      inKinds[name] = kind;
    }
    for (const [name, ref] of Object.entries(spec.outputs)) {
      const e = sc.entities[ref.id]; if (!e) throw new Error('输出 ' + name + ' 指向的器材不在台面里');
      const d = U.types[e.type]; const o = d.outputs[ref.port];
      if (!o) throw new Error('输出 ' + name + ' 的口 ' + ref.port + ' 不存在');
      if (U.types[e.type].stateful) throw new Error('内部有状态器材，不能封装');
      outKinds[name] = o.kind; outDims[name] = o.dim;
    }
    for (const e of Object.values(sc.entities)) if (W.isStateful(sc, e.id)) throw new Error('内部有状态器材：' + e.name);
    const ins = {}, outs = {};
    for (const k of Object.keys(inKinds)) ins[k] = { kind: inKinds[k], label: k };
    for (const k of Object.keys(outKinds)) outs[k] = { kind: outKinds[k], dim: outDims[k] === undefined ? null : outDims[k], label: k };
    U.define(id, {
      essence: spec.essence, label: spec.label, prefix: spec.prefix || spec.label, group: spec.group || '关系', grades: spec.grades || [1, 9],
      workspaceRole: 'none', handles: true, macro: true,   // 打包器材在工作区里就是普通卡片（它没有自己的角色）；macro：器材架上放在「我的器材」一组
      props: { _n: { type: 'int', label: '（封装的）', default: 0, min: 0, max: 0, hidden: true } },
      inputs: ins, outputs: outs,
      lint: { minProps: 0, why: '打包器材没有自己的属性，内部属性已在封装时固定' },
      icon: spec.icon || (() => U.kit.text(32, 24, lab().slice(0, 3), { size: 14, weight: 700 })),
      size: () => [280, 110],   // 2026-12-05 G4：标题栏多了“? 怎么玩 / 原理”，180 宽时名字和它叠在一起
      compute: (c) => {
        const s = W.clone(sc);
        for (const k of Object.keys(inKinds)) {
          const pid = W.add(s, 'pin_' + inKinds[k], 0, 0, { key: k });
          s.links.push({ id: 'pl_' + k, from: pid, fromPort: 'v', to: spec.inputs[k].id, toPort: spec.inputs[k].port });
          U.__pins[k] = c.inp[k] && c.inp[k].length ? c.inp[k][0] : null;
        }
        const D = W.evaluate(s); const o = {};
        for (const k of Object.keys(outKinds)) { const v = D[spec.outputs[k].id] && D[spec.outputs[k].id].out[spec.outputs[k].port]; if (v) o[k] = v; }
        return o;
      },
      badge: (c) => '封装器材',
      draw: (c) => U.kit.text(c.w / 2, c.h / 2 + 4, lab(), { size: 14, weight: 700 }),
    });
    if (typeof U.onMacro === 'function') { try { U.onMacro(id); } catch (e) { /* 界面层登记“怎么玩”失败不影响器材 */ } }
    return id;
  };

  // ---------- 我的器材（2026-11-28，F4）：打包好的器材存在本机，刷新以后还在；能改名、能删除 ----------
  // 存法和题目存档一样：localStorage（读写都包在 try 里，不可用时只在这一页里有）。每条 { id, spec }。
  const KEY = 'universe-macros-v1';
  const store = () => { try { return G.localStorage || null; } catch (e) { return null; } };
  const portName = (sc, id, label) => { const e = sc.entities[id], d = U.types[e.type]; return (e.name || (d && d.label) || id) + ' · ' + String(label).split(/[（(：:，,]/)[0]; };
  U.MacroStore = {
    KEY,
    list() { const s = store(); if (!s) return []; try { const a = JSON.parse(s.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } },
    saveAll(a) { const s = store(); if (!s) return; try { s.setItem(KEY, JSON.stringify(a)); } catch (e) { /* 存不下就只在这一页里 */ } },
    // 台面上选中的几台 → 能打包的样子：里面的台、哪些口可以当“进口”“出口”（带默认勾选）。不能打包时给 why
    plan(scene, ids) {
      const set = new Set(ids.filter((id) => scene.entities[id]));
      if (!set.size) return { ok: false, why: '先勾上要打包的器材' };
      for (const id of set) if (W.isStateful(scene, id)) return { ok: false, why: '「' + (scene.entities[id].name || id) + '」会自己记东西（有状态），不能打包' };
      const ins = [], outs = [];
      for (const id of set) {
        const e = scene.entities[id], d = U.types[e.type];
        for (const p of Object.keys(d.inputs || {})) {
          const ls = scene.links.filter((l) => l.to === id && l.toPort === p);
          if (ls.some((l) => set.has(l.from))) continue;   // 里面接好了：不是进口
          ins.push({ id, port: p, name: portName(scene, id, d.inputs[p].label || p), outside: ls.length > 0 });
        }
        for (const p of Object.keys(d.outputs || {})) {
          const ls = scene.links.filter((l) => l.from === id && l.fromPort === p);
          outs.push({ id, port: p, name: portName(scene, id, d.outputs[p].label || p), outside: ls.some((l) => !set.has(l.to)), sink: !scene.links.some((l) => l.from === id && set.has(l.to)) });
        }
      }
      const anyIn = ins.some((x) => x.outside); ins.forEach((x) => { x.on = anyIn ? x.outside : true; });
      const anyOut = outs.some((x) => x.outside); let first = true;
      outs.forEach((x) => { x.on = anyOut ? x.outside : (x.sink && first); if (x.on) first = false; });
      return { ok: true, ids: [...set], ins, outs };
    },
    // 按勾好的进口、出口做成 spec（scene 里只有选中的台和它们之间的线）
    spec(scene, plan, label) {
      const sub = W.blank(), set = new Set(plan.ids);
      for (const id of plan.ids) sub.entities[id] = JSON.parse(JSON.stringify(scene.entities[id]));
      sub.links = scene.links.filter((l) => set.has(l.from) && set.has(l.to)).map((l) => Object.assign({}, l));
      const uniq = (list) => { const seen = {}, o = {}; list.forEach((x) => { let n = x.name, k = 2; while (seen[n]) n = x.name + ' ' + k++; seen[n] = 1; o[n] = { id: x.id, port: x.port }; }); return o; };
      const ess = []; for (const id of plan.ids) for (const x of U.types[scene.entities[id].type].essence || []) if (!ess.includes(x)) ess.push(x);
      return { label: String(label || '').trim().slice(0, 12) || '我的器材', group: '关系', essence: ess.length ? ess.slice(0, 2) : ['E12'], inputs: uniq(plan.ins.filter((x) => x.on)), outputs: uniq(plan.outs.filter((x) => x.on)), scene: sub };
    },
    // 打包：登记成新器材并存下来，返回 id；做不成时抛出带中文原因的错
    add(spec) {
      if (!Object.keys(spec.outputs || {}).length) throw new Error('至少勾一个出口：打包好的器材要给出一个结果');
      let id = 'macro_' + Date.now().toString(36); for (let k = 1; U.types[id]; k++) id = 'macro_' + Date.now().toString(36) + k;
      U.defineMacro(id, spec);
      const a = U.MacroStore.list(); a.push({ id, spec: U.MACRO_SPECS[id] }); U.MacroStore.saveAll(a);
      return id;
    },
    rename(id, label) {
      const n = String(label || '').trim().slice(0, 12); if (!n || !U.MACRO_SPECS[id]) return false;
      U.MACRO_SPECS[id].label = n; if (U.types[id]) { U.types[id].label = n; U.types[id].prefix = n; }
      U.MacroStore.saveAll(U.MacroStore.list().map((x) => (x.id === id ? { id, spec: Object.assign({}, x.spec, { label: n }) } : x)));
      return true;
    },
    // 台面（scene 或它的 JSON 文字）里用到了这个器材吗：用着的不能删（删了台面就读不出来了）
    usedIn(id, ...scenes) { return scenes.some((sc) => { if (!sc) return false; try { const o = typeof sc === 'string' ? JSON.parse(sc) : sc; return Object.values(o.entities || {}).some((e) => e.type === id); } catch (e) { return false; } }); },
    // 换成打包好的器材（2026-12-05，G4）：台面上被打包的那几台（还在台面上的）和它们之间的线拿掉，放一台新器材；
    //   原来从外面接进来的线接到新器材对应的进口，原来接出去的线从新器材对应的出口接出去。返回要做的事（界面用一个事务做，撤销一次回去）：
    //   { x, y（新器材放在原来那几台的左上角）, del: [要拿掉的台], links: [{ from, fromPort, to, toPort }]（'*' 是新器材）, lost（接不上的线：那个口没勾成进口 / 出口）}；
    //   台面上已经没有那几台了是 null
    swap(scene, id) {
      const sp = U.MACRO_SPECS[id]; if (!sp || !scene) return null;
      const set = new Set(Object.keys(sp.scene.entities).filter((x) => scene.entities[x] && scene.entities[x].type === sp.scene.entities[x].type));
      if (!set.size) return null;
      const ents = [...set].map((x) => scene.entities[x]), links = [], used = new Set();
      for (const [name, ref] of Object.entries(sp.inputs)) for (const l of scene.links) if (l.to === ref.id && l.toPort === ref.port && !set.has(l.from)) { links.push({ from: l.from, fromPort: l.fromPort, to: '*', toPort: name }); used.add(l.id); }
      for (const [name, ref] of Object.entries(sp.outputs)) for (const l of scene.links) if (l.from === ref.id && l.fromPort === ref.port && !set.has(l.to)) { links.push({ from: '*', fromPort: name, to: l.to, toPort: l.toPort }); used.add(l.id); }
      const lost = scene.links.filter((l) => set.has(l.from) !== set.has(l.to) && !used.has(l.id)).length;
      return { x: Math.min(...ents.map((e) => +e.x || 0)), y: Math.min(...ents.map((e) => +e.y || 0)), del: [...set], links, lost };
    },
    // 自动写的“怎么玩”（2026-12-05，G4）：按孩子起的名字、进口出口、里面装的台写三句；能算的话举一个例子（接上 2、3 → 出来几）。
    howto(id) {
      const sp = U.MACRO_SPECS[id], t = U.types[id]; if (!sp || !t) return null;
      const nm = (e) => e.name || (U.types[e.type] ? U.types[e.type].label : e.type);
      const inner = Object.values(sp.scene.entities).map(nm), ins = Object.keys(t.inputs), outs = Object.keys(t.outputs);
      const q = (a) => a.map((x) => '「' + x + '」').join('');
      let ex = '';
      try {
        if (ins.every((k) => t.inputs[k].kind === 'num') && U.types.num) {
          const s = W.blank(), m = W.add(s, id, 0, 0, {}), vs = ins.map((k, i) => i + 2);
          ins.forEach((k, i) => { const n = W.add(s, 'num', 0, 0, { n: vs[i] }); s.links.push({ id: 'ex' + i, from: n, fromPort: 'v', to: m, toPort: k }); });
          const o = W.evaluate(s)[m].out[outs[0]];
          if (o) ex = '比如' + (ins.length ? '接上 ' + vs.join('、') + ' → ' : '现在') + '出来 ' + U.showVal(o) + '。';
        }
      } catch (e) { ex = ''; }
      return [
        '「' + sp.label + '」是你自己打包的器材，里面装着 ' + inner.length + ' 台：' + inner.join('、') + '。里面各台的数在打包时就定好了。',
        (ins.length ? '拖进 ' + ins.length + ' 个数（接到左边的进口' + q(ins) + '）→ 右边出口' + q(outs) + '出来结果。' : '它不用接线，放到台面上，出口' + q(outs) + '就有结果。') + ex,
        '想看里面怎么连的，点上面的“看图：为什么这样”，一页一页看数从进口流到出口。想改里面，就在台面上重新搭好再打包；改名、删除在菜单“我的器材…”里。',
      ];
    },
    // “原理”页：里面的线一根一根写出来
    why(id) {
      const sp = U.MACRO_SPECS[id]; if (!sp) return null;
      const E = sp.scene.entities, nm = (x) => (E[x] ? E[x].name || (U.types[E[x].type] ? U.types[E[x].type].label : x) : x);
      const pl = (x, p, io) => { const d = E[x] && U.types[E[x].type], o = d && d[io][p]; return String(o ? o.label || p : p).split(/[（(：:，,]/)[0]; };
      const ls = sp.scene.links.map((l) => nm(l.from) + ' 的「' + pl(l.from, l.fromPort, 'outputs') + '」→ ' + nm(l.to) + ' 的「' + pl(l.to, l.toPort, 'inputs') + '」');
      return ['打开盒子看里面：' + (ls.length ? ls.join('；') + '。' : '里面只有一台，没有连线。'),
        '进口：' + Object.entries(sp.inputs).map(([k, r]) => '「' + k + '」接到 ' + nm(r.id) + ' 的「' + pl(r.id, r.port, 'inputs') + '」').join('；') + (Object.keys(sp.inputs).length ? '。' : '没有。'),
        '出口：' + Object.entries(sp.outputs).map(([k, r]) => '「' + k + '」是 ' + nm(r.id) + ' 算出的「' + pl(r.id, r.port, 'outputs') + '」').join('；') + '。打包就是把一串常做的步骤装进一个盒子，下次一步就用上。'];
    },
    // 看图演示用（2026-12-06，H4）：盒子里每一台按真的例子算出来的数。进口接 vals（数；不给就和“怎么玩”一样接 2、3……）。
    //   返回 { ins: [{ name, id, port, v }], outs: [{ name, id, port, v }], ents: { 台: { port: 写出来的数 } }, depth: { 台: 第几步（从进口那头数）} }；进口不全是数时 v 是 null（只画连线）
    trace(id, vals) {
      const sp = U.MACRO_SPECS[id], t = U.types[id]; if (!sp || !t) return null;
      const E = sp.scene.entities, ids = Object.keys(E), L = sp.scene.links.filter((l) => E[l.from] && E[l.to]), names = Object.keys(sp.inputs);
      const depth = {}; ids.forEach((x) => { depth[x] = 0; });
      for (let k = 0; k < ids.length; k++) for (const l of L) depth[l.to] = Math.max(depth[l.to], depth[l.from] + 1);
      const numeric = names.every((k) => t.inputs[k].kind === 'num') && !!U.types.pin_num, vs = names.map((k, i) => (vals && vals[i] !== undefined ? vals[i] : i + 2));
      const ents = {}; let D = null;
      if (numeric) {
        try {
          const s = W.clone(sp.scene);
          names.forEach((k, i) => { const pid = W.add(s, 'pin_num', 0, 0, { key: k }); s.links.push({ id: 'pl_' + k, from: pid, fromPort: 'v', to: sp.inputs[k].id, toPort: sp.inputs[k].port }); U.__pins[k] = U.val('num', U.Q(vs[i]), { dim: null }); });
          D = W.evaluate(s);
        } catch (e) { D = null; }
      }
      for (const x of ids) { ents[x] = {}; const o = D && D[x] && D[x].out; if (o) for (const p of Object.keys(o)) { try { ents[x][p] = U.showVal(o[p]); } catch (e) { /* 写不出来就不写 */ } } }
      return {
        ins: names.map((k, i) => ({ name: k, id: sp.inputs[k].id, port: sp.inputs[k].port, v: D ? String(vs[i]) : null })),
        outs: Object.keys(sp.outputs).map((k) => ({ name: k, id: sp.outputs[k].id, port: sp.outputs[k].port, v: D && ents[sp.outputs[k].id][sp.outputs[k].port] !== undefined ? ents[sp.outputs[k].id][sp.outputs[k].port] : null })),
        ents, depth, links: L, label: sp.label, names: ids.reduce((o, x) => { o[x] = E[x].name || (U.types[E[x].type] ? U.types[E[x].type].label : E[x].type); return o; }, {}),
      };
    },
    remove(id) { U.MacroStore.saveAll(U.MacroStore.list().filter((x) => x.id !== id)); delete U.MACRO_SPECS[id]; delete U.types[id]; },
    loadAll() { let n = 0; for (const x of U.MacroStore.list()) { try { if (!U.types[x.id]) { U.defineMacro(x.id, x.spec); n++; } } catch (e) { /* 坏的跳过 */ } } return n; },
    mine: () => Object.keys(U.MACRO_SPECS).filter((id) => U.types[id] && U.MacroStore.list().some((x) => x.id === id)),
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
