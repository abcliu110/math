/* 操场（试验台增强 8，2026-11-28，F4）：孩子自己挑一个操作台、自己定一个小目标，做到了存进“我的发现”，也能出给同学做。
 *   入口：实验库最上面的“🛝 操场”（道理地图上面），菜单里也有。
 *   第一步：挑一个操作台（图标 + 名字，点一下）。第二步：从三张目标卡里选一张——
 *     🎯 让结果等于几：点一个读数，用 − / + 定一个数；
 *     🔍 找出所有：同上，再定找几种；
 *     📈 找规律：点“改哪个数、看哪个读数”（只列出看得出规律的配对），在左边用积木拼出规律（U.Blocks）。
 *   点“开始！”：目标写成 spec，U.Play.make 做成一道有里程碑的题（problems/zz-play.js），照常判分、提示、做完弹报告。
 *   报告里多三个按钮：⭐ 存进我的发现（记一条 find 事件，学习记录里）、📤 出给同学（分享码和链接 #play=…，U.Share.playCode）、🛝 再定一个目标。
 *   同学打开链接（或在操场里贴分享码）就是同一道题，提示的第三层是出题人做到的办法。
 * 全程鼠标：数字用 − / + 按钮调，规律用积木拼，不用键盘；每张卡片有 🔊（浏览器有中文语音才有，见 js/ui/young-aid.js）。
 * 2026-12-06（H4）：第一步多一块“🪜 爬楼梯”（猜想与反例上的一种说法，U.Play.PRESETS），找规律的积木多“前一个”“再前一个”；
 *   “找出所有”“让结果等于几”在范围放不下的台上，能证明范围外面没有的（U.Quiz.proveAll）就写出为什么、说全部找到了；
 *   只搜了一段、没找到的目标，开题和出给同学之前在更大范围再搜一次，还找不到就问“只在 …… 里找过，没找到；确定要出吗？”，让出题人自己决定。
 * 也管实验报告里的“我还想问”：点“存下来”记一条 ask 事件（js/core/inquiry.js），下次打开报告还在。 */
(function (G) {
  'use strict';
  const U = G.U, UI = (G.UI = G.UI || {}), esc = U.kit.esc, doc = G.document;
  if (!doc || !U.Play) return;
  U.Play.loadAll();   // 玩过的目标先登记好（接着做、我的发现里的“再玩”都要找得到题）

  const P = U.Play;
  let pick = null;    // 正在定的目标：{ type, kind, port, value, k, x }
  const say = (t) => (UI.YoungAid && UI.YoungAid.canSpeak && UI.YoungAid.canSpeak() ? '<button type="button" class="yg-say pg-say" data-pg-say="' + esc(t) + '" title="读出来" aria-label="读出来">🔊</button>' : '');
  const icon = (t) => '<svg viewBox="0 0 64 44" aria-hidden="true">' + t.icon() + '</svg>';
  const fmt = (v) => (v === null || v === undefined ? '—' : U.Blocks.fmt(v));
  const bench = () => (UI.S && UI.S.scene ? Object.values(UI.S.scene.entities).find((e) => e.role === P.ROLE) : null);
  const show = (html) => { UI.Panels.dialog(html); const bx = doc.querySelector('#dlg .box'); if (bx) bx.classList.add('sg-wide'); };

  // ---------- 入口 ----------
  function entryHtml() {
    return '<div class="grp">🛝 操场（自己挑台，自己定目标）</div><div class="chains"><div class="it chain pg-entry" data-play-open="1"><span class="tt">🛝 去操场玩<br><small>随便挑一个操作台，自己定一个小目标；做到了存进“我的发现”，还能出给同学做</small></span></div></div>';
  }

  // ---------- 第一步：挑一个操作台 ----------
  function benchesHtml() {
    let h = '<h3>🛝 操场 ' + say('操场。先挑一个操作台，点一下。') + '</h3><p class="pg-lead">先挑一个操作台，点一下。</p><div class="pg-grid tiles">';
    for (const t of P.benches()) h += '<div class="tile pg-bench" data-pg-type="' + t.id + '" title="' + esc(t.label) + '">' + icon(t) + '<div class="nm">' + esc(t.label) + '</div><div class="pg-gr">' + (t.grades || [1])[0] + ' 年级起</div></div>';
    // 同一台换一种说法（2026-12-06，H4）：爬楼梯（猜想与反例上的一种说法），找规律能找“前一个 + 再前一个”
    for (const x of P.PRESETS) { const t = U.types[x.type]; if (t) h += '<div class="tile pg-bench" data-pg-preset="' + x.id + '" title="' + esc(x.label + '（' + t.label + '）') + '"><svg viewBox="0 0 64 44" aria-hidden="true"><text x="32" y="32" font-size="26" text-anchor="middle">' + x.icon + '</text></svg><div class="nm">' + esc(x.label) + '</div><div class="pg-gr">' + esc(t.label) + '</div></div>'; }
    h += '</div><details class="pg-import"><summary>📥 打开同学出的题</summary><p class="pg-lead">把同学给的分享码贴到下面（右键 → 粘贴），再点“打开”。</p><textarea id="pg-code" class="ta-long" placeholder="分享码或链接"></textarea><div class="btnrow"><button class="btn pri" data-pg-import="1">打开</button><span class="pg-msg" id="pg-imsg"></span></div></details>';
    return h + '<div class="btnrow"><button class="btn" id="dlg-close">关上</button></div>';
  }

  // ---------- 第二步：定一个小目标 ----------
  function now(port) { const e = bench(); return pick && !pick.props && e && e.type === pick.type && UI.S.D && UI.S.D[e.id] && UI.S.D[e.id].out[port] ? U.Q.num(UI.S.D[e.id].out[port].data) : P.read(pick.type, specProps(), port); }
  function pairs(type) {
    const out = [], props = specProps();
    for (const x of P.xProps(type)) for (const o of P.outputs(type)) { const r = P.ruleFor(type, props, x.k, o.port); if (r && r !== 'n') out.push({ x: x.k, port: o.port, xl: x.label, yl: o.label }); }
    return out.slice(0, 12);
  }
  // 跟着变、可规律认不出来的配对（2026-12-05，G4）：如实说“这个规律我还认不出”
  function unknownPairs(type) {
    const out = [], props = specProps();
    for (const x of P.xProps(type)) for (const o of P.outputs(type)) if (x.k !== o.port && P.unknownRule(type, props, x.k, o.port)) out.push('「' + x.label + '」和「' + o.label + '」');
    return out;
  }
  function goalHtml() {
    const t = U.types[pick.type];
    let h = '<h3>' + icon(t).replace('<svg ', '<svg class="pg-ic" ') + ' ' + esc(t.label) + '：定一个小目标 ' + say('定一个小目标。从三张卡里选一张。') + '</h3><div class="pg-goals">';
    // 台上没有能一格一格改的整数（可能性、尺子……）：“找出所有”灰着，点了说清楚为什么（2026-12-05，G4）
    const noAll = !P.canAll(pick.type, specProps());
    for (const k of P.KINDS) {
      const off = k.id === 'all' && noAll;
      h += '<div class="pg-goal' + (pick.kind === k.id ? ' on' : '') + (off ? ' off' : '') + '" ' + (off ? 'data-pg-kindoff="all" title="这一台不出“找出所有”" style="opacity:.55"' : 'data-pg-kind="' + k.id + '"') + '><div class="pg-gi">' + k.icon + '</div><b>' + esc(k.name) + '</b><small>' + esc(off ? '这一台不出：没有能一格一格改的整数' : k.say) + '</small>' + say(k.name + '。' + (off ? P.NOALL : k.say)) + '</div>';
    }
    h += '</div>';
    if (pick.noall) h += '<div class="warnbox" data-pg-noall="1">' + esc(P.NOALL) + '</div>';
    if (pick.kind === 'hit' || pick.kind === 'all') {
      const outs = P.outputs(pick.type);
      h += '<div class="pg-row"><span class="pg-lab">看哪个读数：</span>' + outs.map((o) => '<button class="btn pg-chip' + (pick.port === o.port ? ' pri' : '') + '" data-pg-port="' + o.port + '">' + esc(o.label) + '<small>（现在 ' + esc(fmt(now(o.port))) + '）</small></button>').join('') + '</div>';
      if (pick.port) {
        h += '<div class="pg-row"><span class="pg-lab">让它等于：</span>' + [-10, -1].map((d) => '<button class="btn pg-num" data-pg-num="' + d + '">' + (d > 0 ? '+' : '−') + Math.abs(d) + '</button>').join('') + '<b class="pg-val" data-pg-value="' + pick.value + '">' + esc(fmt(pick.value)) + '</b>' + [1, 10].map((d) => '<button class="btn pg-num" data-pg-num="' + d + '">+' + d + '</button>').join('') + '</div>';
        if (pick.kind === 'hit') {
          // 让结果等于几：先在范围里搜一遍做不做得到（2026-12-05，G4）
          const H = P.hitCheck(specOf());
          h += '<div class="pg-lead" data-pg-can="' + (!H ? '?' : H.ok ? 'yes' : 'no') + '">' + (!H ? '这一台我没法先把所有做法算一遍，做做看吧。' : H.ok ? '✓ 做得到：' + (H.complete ? '' : '在 ' + esc(H.range) + ' 里') + '有 ' + H.n + ' 种做法。' : '✗ ' + (H.proof ? esc(only(H.range)) + '。' + esc(H.proof) + '所以' : H.complete ? esc(only(H.range)) + '，全部试过了' :'在 ' + esc(H.range) + ' 里全部试过了') + '，「' + esc(P.outLabel(pick.type, pick.port)) + '」凑不出 ' + esc(fmt(pick.value)) + '：换一个目标吧' + (H.near.length ? '（比如 ' + H.near.join('、') + ' 做得到）' : '') + '。') + '</div>';
        }
        if (pick.kind === 'all') {
          h += '<div class="pg-row"><span class="pg-lab">找几种办法：</span><button class="btn pg-num" data-pg-k="-1">−1</button><b class="pg-val" data-pg-kv="' + pick.k + '">' + pick.k + ' 种</b><button class="btn pg-num" data-pg-k="1">+1</button></div>';
          // 一共有几种：真算出来告诉孩子（找全的时候才知道是不是全了）
          const A = P.allWays(specOf());
          h += '<div class="pg-lead" data-pg-total="' + (A ? A.n : '') + '"' + (A && A.proof ? ' data-pg-proof="1"' : '') + '>' + (!A ? '这一台能改的数太多，数不过来一共有几种。' : !A.n ? '在 ' + esc(A.range) + ' 里一种也凑不出来：换一个数。' : (A.proof ? esc(only(A.range)) + '，太多了，不用一个一个数：' + esc(A.proof) + '所以全部找到了：这台上一共有 ' + A.n + ' 种。' : A.complete ? esc(only(A.range)) + '，全部数过了：这台上一共有 ' + A.n + ' 种。' :'只在 ' + esc(A.range) + ' 里数：在这个范围里一共有 ' + A.n + ' 种（范围外面也许还有，不算）。') + (A.n < pick.k ? '找不到 ' + pick.k + ' 种：把“找几种”调小一点。' : '')) + '</div>';
        }
      }
    } else if (pick.kind === 'rule') {
      const ps = pairs(pick.type), un = unknownPairs(pick.type);
      if (un.length) h += '<div class="pg-dim" data-pg-unknown="' + un.length + '">' + esc(un.slice(0, 3).join('、') + (un.length > 3 ? ' 等 ' + un.length + ' 对' : '')) + ' 也跟着变，可是这个规律我还认不出（不是一次、二次，也不是每次乘同一个数），先不出这道题。</div>';
      h += ps.length ? '<div class="pg-row"><span class="pg-lab">改哪个数，看哪个读数：</span>' + ps.map((q) => '<button class="btn pg-chip' + (pick.x === q.x && pick.port === q.port ? ' pri' : '') + '" data-pg-pair="' + q.x + '|' + q.port + '">改「' + esc(q.xl) + '」看「' + esc(q.yl) + '」</button>').join('') + '</div>'
        : '<div class="warnbox">' + (un.length ? '这个规律我还认不出：' : '') + '这一台看不出能用积木拼出来的规律。换一张目标卡，或者换一台试试。</div>';
    }
    const ready = pick.kind && pick.port && (pick.kind !== 'rule' || pick.x);
    h += '<div class="pg-msg" id="pg-gmsg"></div><div class="btnrow"><button class="btn pri pg-go"' + (ready ? '' : ' disabled') + ' data-pg-go="1">▶ 开始！</button><button class="btn" data-pg-back="1">← 换一台</button><button class="btn" id="dlg-close">关上</button></div>';
    return h;
  }

  function open(type, props) {
    if (type && U.types[type]) { pick = { type, kind: null, port: null, value: 0, k: 3, x: null, noall: false, props: props || null }; show(goalHtml()); return; }
    pick = null; show(benchesHtml());
  }
  // 照这个目标开一道题
  function start(spec, remember) {
    let p; try { p = P.add(spec, remember !== false); } catch (e) { UI.App.say('这个目标做不成题：' + e.message, 'bad', 3500); return null; }
    UI.Panels.closeDialog(); UI.App.openProblem(p.id, 'practice'); UI.Panels.renderLeft();
    UI.App.say('🛝 ' + p.title, 'good', 4000);
    return p;
  }
  // 照现在定的目标写成 spec（开场的台面接着台上的样子）
  function specOf() {
    const goal = { kind: pick.kind, port: pick.port };
    if (pick.kind === 'rule') goal.x = pick.x; else goal.value = pick.value;
    if (pick.kind === 'all') goal.k = pick.k;
    return { v: 1, type: pick.type, props: specProps(), goal };
  }
  //   从“爬楼梯”这种块进来的（pick.props）：用块里定好的样子（台上同一台的别的说法不算）
  function specProps() { return pick.props ? Object.assign(P.defaults(pick.type), pick.props) : bench() && bench().type === pick.type ? Object.assign({}, bench().props) : P.defaults(pick.type); }
  // 「每份几个」1 到 99 → 「每份几个」只能是 1 到 99（整个范围都数过的时候这样说）
  function only(range) { return String(range).replace(/(」)(-?\d)/g, '$1只能是 $2'); }
  // 出给同学、存成发现、打开同学的题之前：这个目标做得到吗（2026-12-05，G4）。做到过（sol 套上去就是）算做得到；
  //   否则在范围里搜一遍：整个范围都搜了也凑不出才拦（只搜了一段的，范围外面也许能做到，不拦）。返回 '' 或原因
  function solHits(spec) { const g = spec.goal; if (!spec.sol || typeof spec.sol !== 'object') return false; const y = P.read(spec.type, Object.assign({}, spec.props || {}, spec.sol), g.port); return y !== null && Math.abs(y - +g.value) < 1e-9; }
  function doable(spec) {
    const g = spec && spec.goal; if (!g || g.kind !== 'hit') return '';
    if (solHits(spec)) return '';
    const H = P.hitCheck(spec); if (!H || H.ok || !H.complete) return '';
    return '这个目标做不到：' + only(H.range) + (H.proof ? '。' + H.proof + '所以' : '，全部试过了，') + '「' + P.outLabel(spec.type, g.port) + '」凑不出 ' + g.value + '。换一个目标吧' + (H.near.length ? '（比如 ' + H.near.join('、') + '）' : '') + '。';
  }
  // 只搜了一段、没找到（2026-12-06，H4）：在更大的范围再搜一次（U.Play.hitWide）；还找不到、也没搜全，返回问出题人的话（让出题人自己决定，不默默放行）；不用问是 ''
  //   大范围一下子全搜完了、还是凑不出：返回 { no: 原因 }（照样拦住）
  function unsure(spec) {
    const g = spec && spec.goal; if (!g || g.kind !== 'hit' || solHits(spec)) return '';
    const H = P.hitWide(spec); if (!H || H.ok) return '';
    if (H.complete) return { no: '这个目标做不到：' + only(H.range) + '，全部试过了，「' + P.outLabel(spec.type, g.port) + '」凑不出 ' + g.value + '。换一个目标吧。' };
    return '只在 ' + H.range + ' 里找过，没找到能让「' + P.outLabel(spec.type, g.port) + '」等于 ' + g.value + ' 的做法（范围外面也许有，也许没有，我没法全部试完）。';
  }
  let pending = null;   // 等出题人点“确定”的：{ spec, title }（出给同学）或 { spec, go: true }（开题）
  function askHtml(msg, what) {
    return '<h3>🤔 确定要' + what + '吗？</h3><p class="pg-lead" data-pg-ask="1">' + esc(msg) + '确定要' + what + '吗？</p><div class="btnrow"><button class="btn pri" data-pg-sure="1">' + (what === '出' ? '📤 确定要出' : '▶ 确定，就定这个') + '</button>' + (what === '出' ? '<button class="btn" data-pg-regoal="1">🎯 换一个目标</button>' : '<button class="btn" data-pg-again="1">← 回去改目标</button>') + '<button class="btn" id="dlg-close">先不' + what + '</button></div>';
  }
  // 出给同学：做不到的拦住；只搜了一段没找到的先问出题人
  function share(spec, title) {
    const no = doable(spec); if (no) { UI.App.say(no, 'bad', 4000); return; }
    const ask = unsure(spec); if (ask && ask.no) { UI.App.say(ask.no, 'bad', 4000); return; }
    if (ask) { pending = { spec, title }; show(askHtml(ask, '出')); return; }
    show(shareHtml(spec, title));
  }
  function sure() {
    const pd = pending; pending = null; if (!pd) return;
    if (pd.go) start(pd.spec, true); else show(shareHtml(pd.spec, pd.title));
  }
  function go() {
    if (!pick || !pick.kind || !pick.port) return;
    const spec = specOf(), m = doc.getElementById('pg-gmsg');
    const why = P.valid(spec); if (why) { if (m) m.textContent = why; return; }
    // 让结果等于几：在范围里搜一遍，凑不出就不开题，请孩子换个目标
    const H = pick.kind === 'hit' ? P.hitCheck(spec) : null;
    if (H && !H.ok && H.complete) { if (m) m.textContent = (H.proof ? only(H.range) + '。' + H.proof + '所以' : '在 ' + H.range + ' 里全部试过了，') + '凑不出 ' + pick.value + '：换一个目标吧' + (H.near.length ? '（比如 ' + H.near.join('、') + ' 做得到）' : '') + '。'; return; }
    // 只搜了一段、没找到（2026-12-06，H4）：再搜大一点；还找不到就问孩子，让孩子自己决定
    if (H && !H.ok) { const ask = unsure(spec); if (ask && ask.no) { if (m) m.textContent = ask.no; return; } if (ask) { pending = { spec, go: true }; show(askHtml(ask, '定这个目标')); return; } }
    // 找出所有：一共只有几种，就不能要求找更多种
    const A = pick.kind === 'all' ? P.allWays(spec) : null;
    if (A && A.n < pick.k) { if (m) m.textContent = A.n ? '这台在范围里一共只有 ' + A.n + ' 种，找不到 ' + pick.k + ' 种：把“找几种”调小一点。' : '在这个范围里一种也凑不出来：换一个数。'; return; }
    start(spec, true);
  }

  // ---------- 左边步骤栏：操场的题多一块 ----------
  function stepsBox(p, run) {
    const spec = p.play, g = spec.goal; if (!spec) return '';
    let h = '<div class="pcard pg-steps"><b>🛝 自己定的目标</b>';
    if (g.kind === 'rule') {
      const e = bench(), xl = P.propLabel(spec.type, g.x), yl = P.outLabel(spec.type, g.port), mine = run.playMine || '';
      const tried = Object.keys(run.playXs || {}).map(Number).filter(Number.isFinite).sort((a, b) => a - b).slice(0, 8);
      if (e && tried.length) h += '<div class="pg-tried">试过的：' + tried.map((x) => '「' + esc(xl) + '」' + x + ' → ' + esc(fmt(P.read(spec.type, Object.assign({}, e.props, { [g.x]: x }), g.port)))).join('　') + '</div>';
      const c = mine ? U.Blocks.compile(mine) : null, rows = U.Blocks.rows('n'); rows[1] = rows[1].slice(0, 6).concat([['^ 几次方', '^']], rows[1].slice(6));   // 多一块“^ 几次方”（等比的规律用）
      rows.push([[U.Blocks.PREV, U.Blocks.PREV], [U.Blocks.PREV2, U.Blocks.PREV2]]);   // 多两块“前一个”“再前一个”（2026-12-06，H4：斐波那契式，前一个 + 再前一个）
      const _c = c, chk = c && c.fn && e ? P.checkRule(spec.type, e.props, g.x, g.port, mine) : null;
      h += '<div class="pg-formula" data-pg-formula="' + esc(mine) + '">「' + esc(yl) + '」= ' + (mine ? esc(U.Blocks.show(mine)) : '<span class="pg-dim">（点下面的积木拼）</span>') + '</div><div class="pg-dim">n 代表「' + esc(xl) + '」</div>';
      h += '<div class="pg-blocks">' + rows.map((row) => '<div>' + row.map(([label, b]) => '<button class="btn pg-blk" data-pg-blk="' + esc(b) + '"' + ((b === '⌫' || b === '∅') && !mine ? ' disabled' : '') + '>' + esc(label) + '</button>').join('') + '</div>').join('') + '</div>';
      if (c && !c.fn) h += '<div class="pg-check bad">' + esc(c.why) + '</div>';
      else if (chk) h += '<div class="pg-check ' + (chk.ok ? 'good' : 'bad') + '" data-pg-ok="' + (chk.ok ? 1 : 0) + '">' + esc(chk.ok ? '✓ 「' + xl + '」从 ' + chk.from + ' 到 ' + chk.to + '，' + chk.n + ' 个都对上了' + (chk.back ? '（开头 ' + chk.back + ' 个没有' + (chk.back > 1 ? '前面两个' : '前一个') + '，照抄）' : '') : '✗ 反例：' + chk.why) + '</div>';
    } else if (g.kind === 'all') h += allBox(spec, run);
    return h + '<div class="btnrow"><button class="btn" data-pg-regoal="1">🎯 换个目标</button><button class="btn" data-play-open="1">🛝 回操场</button></div></div>';
  }
  // 找出所有：找到几种、一共几种、还差几种（一共几种由 U.Play.allWays 真算出来；数不过来就如实说）
  function allBox(spec, run) {
    const F = P.allFound(spec, run.playSeen), A = F.A, y = P.outLabel(spec.type, spec.goal.port);
    if (!A) return '<div class="pg-allc" data-pg-all="?">找到 ' + F.all + ' 种。这一台能改的数太多，数不过来一共有几种。</div>';
    let h;
    if (!A.n) h = '<div class="pg-check bad" data-pg-all="none">在下面这个范围里，「' + esc(y) + '」一种也凑不到 ' + esc(String(spec.goal.value)) + '：换一个数试试。</div>';
    else if (F.got >= A.n) h = '<div class="pg-check good" data-pg-all="done" data-pg-total="' + A.n + '">' + (A.complete ? '✓ 找全了！一共 ' + A.n + ' 种，你都找到了。' : '✓ 这个范围里的 ' + A.n + ' 种你都找到了（范围外面也许还有）。') + '</div>';
    else h = '<div class="pg-allc" data-pg-all="left" data-pg-total="' + A.n + '" data-pg-left="' + (A.n - F.got) + '">找到 ' + F.got + ' 种，一共 ' + A.n + ' 种，还差 ' + (A.n - F.got) + ' 种</div>';
    if (F.all > F.got) h += '<div class="pg-dim">另外还有 ' + (F.all - F.got) + ' 种在范围外面（也对，只是不算在“一共”里）。</div>';
    return h + '<div class="pg-dim" data-pg-complete="' + (A.complete ? 1 : 0) + '"' + (A.proof ? ' data-pg-proof="1"' : '') + '>' + (A.proof ? esc(only(A.range)) + '：' + esc(A.proof) : A.complete ? esc(only(A.range)) + '，全部数过了。' :'只数了这一段：' + esc(A.range) + '（再往外太多，数不过来）。') + '开场的那一种不算。</div>';
  }
  function block(b) {
    const run = UI.S.run; if (!run || !UI.S.problem || !UI.S.problem.play) return;
    run.playMine = U.Blocks.apply(run.playMine || '', b);
    if (UI.S.session) UI.S.session.playMine = run.playMine;
    UI.App.refresh();   // 重新判分（拼对了，“拼出规律”这一步就亮）
  }

  // ---------- 做完以后：存进我的发现、出给同学 ----------
  function reportButtons(p) { return '</div><div class="btnrow pg-rep"><button class="btn pri" data-pg-find="1">⭐ 存进我的发现</button><button class="btn" data-pg-share="1">📤 出给同学</button><button class="btn" data-pg-regoal="1">🛝 再定一个目标</button>'; }
  // 出题人做到的样子（提示第三层用）：规律是拼的积木；别的是台上那一刻的数
  function withSol(p) {
    const spec = JSON.parse(JSON.stringify(p.play)), e = bench();
    if (spec.goal.kind === 'rule') { if (UI.S.run && UI.S.run.playMine) spec.sol = U.Blocks.show(UI.S.run.playMine); } else if (e) spec.sol = Object.assign({}, e.props);
    return spec;
  }
  function findSay(p) { const g = p.play.goal; return g.kind === 'rule' && UI.S.run && UI.S.run.playMine ? '「' + P.outLabel(p.play.type, g.port) + '」= ' + U.Blocks.show(UI.S.run.playMine) + '（n 是「' + P.propLabel(p.play.type, g.x) + '」）' : '做到了：' + p.title; }
  function saveFind() {
    const p = UI.S.problem; if (!p || !p.play) return;
    const no = doable(withSol(p)); if (no) { UI.App.say(no, 'bad', 4000); return; }
    U.Events.push('find', { title: p.title, say: findSay(p), spec: withSol(p) });
    const b = doc.querySelector('[data-pg-find]'); if (b) { b.textContent = '已存进我的发现 ✓'; b.disabled = true; }
    UI.App.say('⭐ 存进了“我的发现”（右下角 📝 我的发现 里能看到）', 'good', 3200);
  }
  const link = (code) => String(G.location && G.location.href || '').split('#')[0] + '#play=' + code;
  function shareHtml(spec, title) {
    const code = U.Share.playCode(spec);
    return '<h3>📤 出给同学：' + esc(title) + ' ' + say('把分享码发给同学。同学打开就是这道题。') + '</h3><p class="pg-lead">把下面的分享码（或链接）发给同学。同学在操场里点“📥 打开同学出的题”贴进去，或者直接打开链接，就是这道有步骤的题。</p>' +
      '<textarea id="sharetext" readonly class="ta-long" data-pg-code="' + esc(code) + '">' + esc(code) + '</textarea><div class="pg-link">链接：<input readonly class="search" id="pg-link" value="' + esc(link(code)) + '"></div>' +
      '<div class="btnrow"><button class="btn pri" id="dlg-copy">复制分享码</button><button class="btn" id="dlg-close">关上</button></div>';
  }
  // 我的发现里的操场一组（app.js 的“我的发现”对话框调用）
  function finds() { return U.Events.where((e) => e.type === 'find' && e.data && e.data.spec); }
  function foundHtml() {
    const fs = finds(); if (!fs.length) return '';
    return '<div class="grp">🛝 操场里的发现</div><div class="plist pg-finds">' + fs.slice(-20).reverse().map((e, i) => '<div class="it pg-find" style="cursor:default"><span class="tt">' + esc(e.data.title) + '<br><small>' + esc(e.data.say || '') + '</small></span><button class="btn" data-pg-replay="' + (fs.length - 1 - i) + '">▶ 再玩</button><button class="btn" data-pg-sharefind="' + (fs.length - 1 - i) + '">📤</button></div>').join('') + '</div>';
  }
  function openCode(code) {
    let spec; try { spec = U.Share.parsePlay(code); } catch (e) { return e.message; }
    const why = P.valid(spec) || doable(spec); if (why) return why;
    return start(spec, true) ? '' : '打不开这道题';
  }

  // ---------- 鼠标 ----------
  function onDlg(e) {
    const t = e.target, c = (s) => t.closest && t.closest(s);
    if (c('[data-pg-say]')) { if (UI.YoungAid) UI.YoungAid.speak(c('[data-pg-say]').dataset.pgSay); e.stopPropagation(); return; }
    const bt = c('[data-pg-type]'); if (bt) { open(bt.dataset.pgType); return; }
    const kd = c('[data-pg-kind]'); if (kd && pick) { pick.noall = false; pick.kind = kd.dataset.pgKind; pick.port = null; pick.x = null; show(goalHtml()); return; }
    const pt = c('[data-pg-port]'); if (pt && pick) { pick.port = pt.dataset.pgPort; const v = now(pick.port); pick.value = v === null ? 1 : Math.round(v) + 3; show(goalHtml()); return; }
    const nm = c('[data-pg-num]'); if (nm && pick) { pick.value = Math.max(-999, Math.min(9999, pick.value + Number(nm.dataset.pgNum))); show(goalHtml()); return; }
    const kk = c('[data-pg-k]'); if (kk && pick) { pick.k = Math.max(2, Math.min(6, pick.k + Number(kk.dataset.pgK))); show(goalHtml()); return; }
    const pr = c('[data-pg-pair]'); if (pr && pick) { const [x, port] = pr.dataset.pgPair.split('|'); pick.x = x; pick.port = port; show(goalHtml()); return; }
    if (c('[data-pg-go]')) { go(); return; }
    if (c('[data-pg-back]')) { open(); return; }
    if (c('[data-pg-import]')) { const ta = doc.getElementById('pg-code'), why = openCode(ta ? ta.value : ''); const m = doc.getElementById('pg-imsg'); if (why && m) m.textContent = why; return; }
    if (c('[data-pg-find]')) { saveFind(); return; }
    if (c('[data-pg-share]') && UI.S.problem && UI.S.problem.play) { share(withSol(UI.S.problem), UI.S.problem.title); return; }
    if (c('[data-pg-sure]')) { sure(); return; }
    if (c('[data-pg-again]') && pick) { pending = null; show(goalHtml()); return; }
    const ps = c('[data-pg-preset]'); if (ps) { const x = P.preset(ps.dataset.pgPreset); if (x) open(x.type, x.props); return; }
    if (c('[data-pg-kindoff]') && pick) { pick.noall = true; pick.kind = null; pick.port = null; show(goalHtml()); return; }
    if (c('[data-pg-regoal]')) { regoal(); return; }
    const rp = c('[data-pg-replay]'); if (rp) { const f = finds()[+rp.dataset.pgReplay]; if (f) { const s = Object.assign({}, f.data.spec); delete s.sol; start(s, true); } return; }
    const sf = c('[data-pg-sharefind]'); if (sf) { const f = finds()[+sf.dataset.pgSharefind]; if (f) share(f.data.spec, f.data.title); return; }
    // 实验报告的“我还想问”：接一句现成的问句、存下来
    const qa = c('[data-ask-add]'); if (qa) { const ta = doc.getElementById('asks'); if (ta) ta.value = (ta.value.trim() ? ta.value.trim() + '\n' : '') + qa.dataset.askAdd; return; }
    if (t.id === 'dlg-ask') { saveAsk(); return; }
  }
  function saveAsk() {
    const ta = doc.getElementById('asks'); if (!ta) return;
    const pid = ta.dataset.askPid, old = U.Events.ctx;
    U.Events.ctx = Object.assign({}, old, { pid });
    U.Events.push('ask', { text: ta.value.trim() });
    U.Events.ctx = old;
    const m = doc.getElementById('ask-saved'); if (m) m.textContent = '✓ 存好了，下次打开还在';
  }
  function regoal() { const p = UI.S.problem; open(p && p.play ? p.play.type : null); }
  function onLeft(e) {
    const t = e.target, c = (s) => t.closest && t.closest(s);
    const b = c('[data-pg-blk]'); if (b && !b.disabled) { block(b.dataset.pgBlk); return; }
    if (c('[data-pg-regoal]')) regoal();
  }
  function bind() {
    const d = doc.getElementById('dlg'); if (d) d.addEventListener('click', onDlg);
    const l = doc.getElementById('leftbody'); if (l) l.addEventListener('click', onLeft);
    const m = doc.getElementById('menu'); if (m) m.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-m="play"]'); if (b) open(); });
    // 同学打开的链接：#play=分享码 → 直接开这道题（开页的“接着做？”让给它）
    const h = String(G.location && G.location.hash || '');
    if (h.indexOf('#play=') === 0) {
      const why = openCode(h.slice(6));
      if (why) UI.App.say('这个链接打不开：' + why, 'bad', 4000);
      try { G.history.replaceState(null, '', String(G.location.href).split('#')[0]); } catch (e) { /* 改不了地址栏就算了 */ }
    }
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', bind); else bind();

  UI.Play = { doable, unsure, share, open, start, go, entryHtml, stepsBox, reportButtons, foundHtml, shareHtml, openCode, withSol, block, saveFind, saveAsk, finds };
})(typeof globalThis !== 'undefined' ? globalThis : window);
