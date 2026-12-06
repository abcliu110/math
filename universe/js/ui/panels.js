/* 面板：左栏（实验库 / 步骤）、右栏器材架、属性面板、时钟条、对话框。 */
(function (G) {
  'use strict';
  const U = G.U, UI = (G.UI = G.UI || {}), K = U.kit, esc = K.esc, L = UI.LAYOUT;
  const $ = (s) => document.querySelector(s);
  let ghost = null;

  // ---------- 顶栏 ----------
  function renderTop() {
    const S = UI.S;
    $('#ptitle').textContent = S.problem ? S.problem.title : '自由探究：想搭什么就搭什么';
    document.querySelectorAll('#modes button').forEach((b) => b.classList.toggle('on', b.dataset.mode === S.mode));
    $('#undo').disabled = !S.undo.length; $('#redo').disabled = !S.redo.length;
    $('#submit').style.display = S.mode === 'exam' && S.run && !S.run.submitted ? '' : 'none';
  }

  // ---------- 左栏 ----------
  function renderLeft() {
    const S = UI.S, box = $('#leftbody');
    document.querySelectorAll('#ltabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === S.tab));
    box.innerHTML = S.tab === 'lab' ? labHtml() : stepsHtml();
  }
  // 题目用的操作台有没有出题器（随机题记着自己的操作台）
  function quizTypeOf(p) { if (!p || !U.Quiz) return null; const t = p.quiz ? p.quiz.type : (p.shelf || [])[0]; return t && U.Quiz.has(t) ? t : null; }
  // 三星挑战：★ 做完 ★ 没看提示 ★ 一次做对；没拿到的写出为什么
  function starsHtml(st, mode) {
    if (!st || mode === 'exam') return '';
    const row = [0, 1, 2].map((i) => '<span class="' + (i < st.n ? 'on' : 'off') + '">★</span>').join('');
    const tips = ['做完了', '没看提示', '一次做对'].map((t, i) => (i === 0 ? st.done : i === 1 ? st.noHint : st.clean) ? '✓ ' + t : '○ ' + t).join('　');
    return '<div class="stars" data-stars="' + st.n + '">' + row + '</div><div class="startips">' + esc(tips) + (st.n > 0 && st.n < 3 ? '<br>' + esc('想拿满三星：' + st.why.join('、') + '，再来一次') : '') + '</div>';
  }
  const starChip = (pid) => { const b = U.Events.bestStars(pid); return b ? '<span class="chip stars-chip">' + '★'.repeat(b) + '</span>' : ''; };
  function labHtml() {
    const S = UI.S, q = (S.q1 || '').trim();
    let h = '<input class="search" id="q1" placeholder="搜索题目、知识点" value="' + esc(q) + '">';
    const rv = U.Review.summarize(U.Events.log, U.problems);
    if (rv.due.length && !q) h += '<div class="pcard due"><b>今天该复习 ' + rv.due.length + ' 道</b><div class="plist">' + rv.due.slice(0, 4).map((d) => '<div class="it" data-pid="' + d.pid + '" style="margin:6px 0 0"><span class="tt">' + esc(d.title) + '<br><small style="color:var(--orange)">' + esc(d.why) + '</small></span></div>').join('') + '</div></div>';
    h += '<div class="plist"><div class="grp">自由</div><div class="it' + (!S.problem ? ' cur' : '') + '" data-free="1"><span class="tt">自由探究（空台面，所有器材）</span></div>';
    // 一条方法链的一行（点开是做法说明和各关）；阶梯题叫“第几级”，后面的加练叫“第几关”
    const mrow = (mid) => {
      const M = U.Methods.get(mid), key = 'm:' + mid, st = U.Chain.status(key, U.Events.bestStars), open = S.mchainOpen === key, lad = st.levels.filter((x) => x.kind === '阶梯');
      let s = '<div class="it chain' + (open ? ' cur' : '') + '" data-mchain="' + key + '"><span class="tt">' + M.icon + ' ' + esc(M.name) + '<br><small>' + esc(M.say) + '</small></span><span class="chip stars-chip">★ ' + st.stars + ' / ' + st.max + '</span><span class="chip">' + (lad.length ? lad.filter((x) => x.stars > 0).length + ' / ' + lad.length + ' 级' : st.passed + ' / ' + st.levels.length + ' 关') + '</span></div>';
      if (open) {
        s += '<div class="it lvl mnote"><span class="tt"><small>' + esc(M.more) + '</small></span></div>';
        st.levels.forEach((x, i) => { const nm = x.kind === '阶梯' ? '第 ' + (i + 1) + ' 级' : lad.length ? '加练 ' + (i + 1 - lad.length) : '第 ' + (i + 1) + ' 关'; s += x.open ? '<div class="it lvl" data-pid="' + esc(x.id) + '"><span class="tt">' + nm + ' · ' + esc(String(x.title).replace(/^加练 · /, '')) + '</span>' + (x.stars ? '<span class="chip stars-chip">' + '★'.repeat(x.stars) + '</span>' : '') + '</div>' : '<div class="it lvl lock"><span class="tt">🔒 ' + nm + '</span></div>'; });
      }
      return s;
    };
    // 思维主线：有精选阶梯的方法（每条八级，每级三层），一直摆在最上面，不用先点开
    const LAD = U.Methods && U.Chain && !q ? U.Methods.ladders() : [];
    if (LAD.length) h += '<div class="grp">⭐ 思维主线（每条八级，从这里开始）</div><div class="chains" data-main="1">' + LAD.map(mrow).join('') + '</div>';
    // 操场（试验台增强 8，js/ui/play.js）：自己挑操作台、自己定目标；放在道理地图上面，显眼
    if (UI.Play && !q) h += UI.Play.entryHtml();
    // 道理地图：12 个道理怎么连在一起（js/ui/daoli.js），点开是一个宽对话框
    if (UI.Daoli && !q) h += '<div class="grp">🗺️ 道理地图（12 个道理怎么连在一起）</div><div class="chains" data-daoli-box="1"><div class="it chain" data-daoli="map"><span class="tt">🗺️ 道理地图<br><small>先点“两边一样”：同一个等式的四种样子</small></span></div></div>';
    // 解法图鉴：一页一道母题，每格一种做法（同一组数），两格都点亮了，中间的桥才能走
    if (U.Gallery && !q) {
      h += '<div class="grp">📖 解法图鉴（同一道题，找出不同的做法）</div><div class="chains" data-gallery="1">';
      for (const pg of U.Gallery.pages()) {
        const st = U.Gallery.status(pg.id, U.Events.bestStars), open = S.galOpen === pg.id;
        h += '<div class="it chain' + (open ? ' cur' : '') + '" data-gal="' + esc(pg.id) + '"><span class="tt">' + pg.icon + ' ' + esc(pg.title) + '<br><small>' + esc(pg.q) + '</small></span><span class="chip">' + st.lit + ' / ' + st.ways.length + ' 种做法</span>' + (st.crossed ? '<span class="chip">桥 ' + st.crossed + '</span>' : '') + '</div>';
        if (open) {
          h += '<div class="it lvl mnote"><span class="tt"><small>' + esc(pg.more) + '</small></span></div>';
          for (const w of st.ways) h += '<div class="it lvl' + (w.lit ? ' lit' : '') + '" data-pid="' + esc(w.pid) + '" data-way="' + esc(w.id) + '"><span class="tt">' + (w.lit ? '✅ ' : '⬜ ') + esc(w.name) + '</span>' + (w.stars ? '<span class="chip stars-chip">' + '★'.repeat(w.stars) + '</span>' : '') + '</div>';
          for (const b of st.bridges) {
            const nm = '🌉 桥：' + b.an + ' ↔ ' + b.bn;
            h += b.open ? '<div class="it lvl" data-pid="' + esc(b.pid) + '" data-bridge="1"><span class="tt">' + esc(nm) + '</span>' + (b.stars ? '<span class="chip stars-chip">' + '★'.repeat(b.stars) + '</span>' : '') + '</div>'
              : '<div class="it lvl lock" data-bridge="1" data-lockwhy="' + esc('先用“' + b.an + '”和“' + b.bn + '”各做对一次，这座桥才能走') + '"><span class="tt">🔒 ' + esc(nm) + '</span></div>';
          }
          for (const d of st.deeper) h += d.open ? '<div class="it lvl" data-pid="' + esc(d.pid) + '" data-deeper="1"><span class="tt">' + esc('📈 往深处走：' + d.name) + '</span>' + (d.stars ? '<span class="chip stars-chip">' + '★'.repeat(d.stars) + '</span>' : '') + '</div>'
            : '<div class="it lvl lock" data-deeper="1" data-lockwhy="' + esc('先用任意一种做法做对一次，再往深处走') + '"><span class="tt">' + esc('🔒 📈 往深处走：' + d.name) + '</span></div>';
          // 追问：点亮几格以后才能走（用几种做法比一比，选一种、说理由）
          for (const d of st.asks || []) h += d.open ? '<div class="it lvl" data-pid="' + esc(d.pid) + '" data-galask="1"><span class="tt">' + esc('❓ 追问：' + d.name) + '</span>' + (d.stars ? '<span class="chip stars-chip">' + '★'.repeat(d.stars) + '</span>' : '') + '</div>'
            : '<div class="it lvl lock" data-galask="1" data-lockwhy="' + esc('先点亮 ' + U.Gallery.ASK_AT + ' 种做法（现在 ' + st.lit + ' 种），再来回答这个追问') + '"><span class="tt">' + esc('🔒 ❓ 追问：' + d.name) + '</span></div>';
          if (st.lit === st.ways.length) h += '<div class="it lvl mnote"><span class="tt"><small>' + esc('全部找到了：' + pg.ans + '。' + (pg.after || '')) + '</small></span></div>';
        }
      }
      h += '</div>';
    }
    // 闯关：每个操作台一条关卡链，上一关有星才解锁下一关
    if (U.Chain && !q) {
      const all = U.Chain.types(), tot = all.reduce((s, t) => s + U.Chain.status(t, U.Events.bestStars).stars, 0), shown = S.chainOpen != null;
      h += '<div class="grp">🪜 闯关（每个操作台一条，拿到星星解锁下一关）</div><div class="chains"><div class="it chain" data-chain="__list"><span class="tt">' + (shown ? '▾ 收起' : '▸ ' + all.length + ' 条关卡链，点开挑一条') + '</span><span class="chip stars-chip">★ ' + tot + '</span></div>';
      if (shown) for (const type of all) {
        const st = U.Chain.status(type, U.Events.bestStars), open = S.chainOpen === type;
        h += '<div class="it chain' + (open ? ' cur' : '') + '" data-chain="' + type + '"><span class="tt">' + esc(U.types[type].label) + '</span><span class="chip stars-chip">★ ' + st.stars + ' / ' + st.max + '</span><span class="chip">' + st.passed + ' / ' + st.levels.length + ' 关</span></div>';
        if (open) st.levels.forEach((x, i) => { h += x.open ? '<div class="it lvl" data-pid="' + esc(x.id) + '"><span class="tt">第 ' + (i + 1) + ' 关 · ' + esc(x.title) + '</span>' + (x.stars ? '<span class="chip stars-chip">' + '★'.repeat(x.stars) + '</span>' : '') + '</div>' : '<div class="it lvl lock"><span class="tt">🔒 第 ' + (i + 1) + ' 关</span></div>'; });
      }
      h += '</div>';
    }
    // 按思想方法闯关：同一种想法，换不同的操作台、不同的题（U.Methods，链的 id 是 m:方法）
    if (U.Methods && !q) {
      const ms = U.Methods.chains().filter((m) => !LAD.includes(m)), shown = S.mchainOpen != null, tot = ms.reduce((s, m) => s + U.Chain.status('m:' + m, U.Events.bestStars).stars, 0);
      h += '<div class="grp">🧠 按思想方法闯关（其它方法：同一种想法，换不同的操作台，题目自动挑）</div><div class="chains"><div class="it chain" data-mchain="__list"><span class="tt">' + (shown ? '▾ 收起' : '▸ ' + ms.length + ' 种思想方法，点开挑一种') + '</span><span class="chip stars-chip">★ ' + tot + '</span></div>';
      if (shown) for (const mid of ms) h += mrow(mid);
      h += '</div>';
    }
    if (U.Quiz && !q) {
      const lv = S.quizLevel || 1;
      h += '<div class="grp">🎲 随机练习（在操作台上做，数每次都不一样）</div><div class="quizbox"><div class="btnrow">' + U.Quiz.LEVELS.map((n, i) => '<button class="btn' + (lv === i + 1 ? ' pri' : '') + '" data-quiz-lv="' + (i + 1) + '">' + n + '</button>').join('') + '</div><div class="qchips">' +
        U.Quiz.types().filter((t) => U.Quiz.offers(t, lv)).map((t) => '<button class="btn" data-quiz-type="' + t + '">' + esc(U.types[t].label) + '</button>').join('') + '</div>' + (lv === 4 ? '<div class="qnote">倒推：给出结果，在操作台上找出条件</div>' : lv === 5 ? '<div class="qnote">找错：别人的做法里有一处错，找出来改对</div>' : lv === 6 ? '<div class="qnote">先猜：先写下你想的答案，再在操作台上做出来验证</div>' : lv === 7 ? '<div class="qnote">找全：符合要求的不止一种，有顺序地一个一个找出来</div>' : lv === 8 ? '<div class="qnote">最多最少：几种做法里，哪一种让另一个量最大或最小</div>' : lv === 9 ? '<div class="qnote">推广：先做几个，找出规律，猜一个远一点的，再验证</div>' : '') + '</div>';
    }
    const by = {};
    U.problems.filter((p) => !q || (p.title + p.domain + (p.points || []).join('') + (p.topics || []).join('') + (p.alias || []).join('')).includes(q)).forEach((p) => (by[p.domain] = by[p.domain] || []).push(p));
    for (const g of U.GROUPS.concat(Object.keys(by).filter((k) => !U.GROUPS.includes(k)))) {
      if (!by[g]) continue;
      h += '<div class="grp">' + esc(g) + '</div>';
      by[g].forEach((p) => {
        const hs = U.Events.history(p.id), done = hs.practice > 0 || hs.exam > 0;
        h += '<div class="it' + (S.problem && S.problem.id === p.id ? ' cur' : '') + '" data-pid="' + p.id + '"><span class="tt">' + esc(p.title) + '</span>' + starChip(p.id) + (p.grade ? '<span class="chip">' + p.grade + ' 年级</span>' : '') + (done ? '<span class="chip ok">已做</span>' : '') + (p.custom ? '<button class="tbtn" data-del="' + p.id + '" title="删除这道题" style="padding:2px 8px">✕</button>' : '') + '</div>';
      });
    }
    return h + '</div>';
  }
  // 预测表单（未作答时）：按 form 画按钮或输入框；data-pred / data-slot / data-cmp 交给 app.js 处理
  function predFormHtml(pr, run) {
    const form = pr.form || 'pick', q = '<div class="q">' + esc(pr.q) + '</div>';
    const skip = '<button data-pred="skip" style="background:none;color:var(--txt3)">先不猜，直接做</button>';
    if (form === 'pick') return q + pr.options.map((o, i) => '<button data-pred="' + i + '"' + (String(run.pred) === String(o.v) ? ' class="picked"' : '') + '>' + esc(o.label) + '</button>').join('') + skip;
    if (form === 'place') return q + pr.slots.map((s, i) => '<button data-pred="place" data-form="place" data-slot="' + i + '">' + esc(s) + '</button>').join('') + skip;
    if (form === 'more-less') {
      return q + (pr.ref ? '<div class="sub">和「' + esc(pr.ref) + '」比：</div>' : '') +
        Object.keys(U.Predict.CMP).map((k) => '<button data-pred="cmp" data-form="more-less" data-cmp="' + k + '">' + U.Predict.CMP[k] + '</button>').join('') + skip;
    }
    const hint = form === 'number' ? '写数字，比如 12、0.5、3/4' : '写下你的答案';
    return q + '<div class="predin"><input id="predin" data-form="' + form + '" placeholder="' + hint + '" autocomplete="off"><button class="btn pri" data-pred="submit" data-form="' + form + '">提交</button></div>' + skip;
  }
  // 学生的回答显示成文字
  function predShown(pr, v) {
    if (v === undefined || v === null) return '—';
    if (pr.form === 'place') return pr.slots[v] !== undefined ? pr.slots[v] : '—';
    if (pr.form === 'more-less') return U.Predict.CMP[v] || '—';
    return String(v);
  }
  // 步骤栏“📍 台面上现在”（试验台增强 4）：操作台模式下，里程碑看的那几个读数，点“怎么来的？”打开来历（js/ui/replay.js 的 whyDialog）
  function nowBoxHtml(p) {
    const S = UI.S; let rows = [];
    try { rows = U.Process.readings(p, S.scene, S.D); } catch (e) { rows = []; }
    if (!rows.length) return '';
    return '<div class="nowbox" data-nowbox="1"><div class="nowhd">📍 台面上' + (S.replay ? '（回放中）' : '现在') + '</div>' + rows.map((r) => '<div class="nowrow"><span class="nm">' + esc(r.name) + '</span><b>' + esc(U.briefVal(r.value)) + '</b><button class="nowwhy" data-bwhy="' + esc(r.id + '|' + r.port) + '" title="这个数是怎么来的">怎么来的？</button></div>').join('') + '</div>';
  }
  // 证据等级给孩子看（收尾一轮 F1）：题目要求的证据到 ② 以上，题目卡片上一个标签（[0] 标签、[2] 鼠标停上去的话），做完的报告里一句（[1]）
  const EV_SAY = {
    2: ['证据 ②：多试几个，找反例', '证据走到了 ②：多试了好几个，没找到反例（还不算证明）', '试一个对还不够：多试几个，看看有没有不对的'],
    3: ['证据 ③：全部试一遍', '证据走到了 ③：范围里的每一种都试过了，一个不落', '范围里的每一种都试一遍，一个不漏，才能说“一定”'],
    4: ['证据 ④：讲出道理', '证据走到了 ④：讲出了道理，一定成立', '不光试，还要讲出为什么'],
  };
  function stepsHtml() {
    const S = UI.S, p = S.problem, run = S.run;
    if (!p) return '<div class="empty">现在是自由探究。<br>从右边拖器材到台面，想搭什么搭什么。<br><br>想做题，去「实验库」选一道。</div>';
    let h = '<div class="pcard"><b>' + esc(p.title) + '</b>' + esc(p.hook) + '<div class="tags">' + (p.points || []).map((x) => '<span class="chip">' + esc(x) + '</span>').join('') + (p.level === 'stretch' ? '<span class="chip" data-level="stretch" title="换个条件、推广、反过来问">🌱 延伸</span>' : '') + (EV_SAY[p.evidence] ? '<span class="chip" data-ev="' + p.evidence + '" title="' + esc(EV_SAY[p.evidence][2]) + '">🔍 ' + esc(EV_SAY[p.evidence][0]) + '</span>' : '') + (U.Methods ? U.Methods.of(p).map((m) => { const M = U.Methods.get(m); return '<span class="chip meth" title="' + esc(M.say) + '">💡 ' + esc(M.name) + '</span>'; }).join('') : '') + '</div></div>';
    const pr = U.Predict.of(p);   // 题目自己写的先猜；没写、又是操作台题，就是自动出的先猜（js/core/predict.js）
    if (pr && !run.pred_done) {
      h += '<div class="pred"' + (pr.auto ? ' data-autopred="ask"' : '') + '>' + predFormHtml(pr, run) + '</div>';
    } else if (pr && pr.auto && run.pred !== undefined) {
      // 自动先猜：答案来自的那个里程碑做到了才揭晓；猜错不扣分，只说差多少、可能错在哪
      const g = pr.options.find((o) => String(o.v) === String(run.pred)), a = pr.options.find((o) => String(o.v) === String(pr.answer));
      const st = run.ms[pr.ms], k = p.milestones.findIndex((m) => m.id === pr.ms) + 1;
      if (!st || !st.done) h += '<div class="pcard" data-autopred="wait" style="background:var(--panel2)">你的猜想：<b style="display:inline">' + esc(g ? g.label : '—') + '</b>（做到第 ' + k + ' 步就揭晓）</div>';
      else {
        const r = U.Predict.gap(pr, run.pred), why = !r.right && pr.wrong ? pr.wrong[String(run.pred)] : null;
        h += '<div class="pcard" data-autopred="' + (r.right ? 'right' : 'wrong') + '" style="background:var(--panel2)">你猜 <b style="display:inline">' + esc(g ? g.label : '—') + '</b>，做出来是 <b style="display:inline">' + esc(a ? a.label : pr.answer) + '</b>　' +
          (r.right ? '✓ 猜对了' : '没猜中' + (r.gap !== null ? '：差 ' + esc(String(r.gap)) : '') + '（猜错不扣分）' + (why ? '<br>想一想：是不是' + esc(why) + '？' : '')) + '</div>';
      }
    } else if (pr && run.pred !== undefined) {
      const form = pr.form || 'pick';
      if (form === 'pick') {
        const g = pr.options.find((o) => String(o.v) === String(run.pred));
        h += '<div class="pcard" style="background:var(--panel2)">你的猜想：<b style="display:inline">' + esc(g ? g.label : '—') + '</b>（做完后会和结果并排对比）</div>';
      } else {
        const r = U.Predict.check(pr, run.pred);
        h += '<div class="pcard" style="background:var(--panel2)">你的猜想：<b style="display:inline">' + esc(predShown(pr, run.pred)) + '</b>　' + (r.ok ? '✓ 对了' : '✗ 不对') + '<br>' + esc(r.why) + '</div>';
      }
    }
    if (S.mode === 'exam') {
      h += '<div class="pcard" style="background:var(--panel2)">考试模式：没有提示，没有步骤清单。搭好以后点右上角「交卷」。</div>';
    } else {
      let cur = true;
      // 看台面说话（js/core/process.js）：点过“来个提示”以后，这一步下面一直跟着台面说（回放中不说）
      const nowSay = run.nowOn && !S.replay ? U.Process.hintNow(p, run, S.scene, S.D) : null;
      p.milestones.forEach((m, i) => {
        const st = run.ms[m.id], isCur = !st.done && cur; if (!st.done) cur = false;
        const lv = run.hintLevel[m.id] || 0;
        h += '<div class="step' + (st.done ? ' done' : isCur ? ' cur' : '') + '"><span class="no">' + (st.done ? '✓' : i + 1) + '</span><span class="sy">' + esc(st.done || !m.ask ? (!st.done && !(run.pred_done && run.pred === undefined) && U.Predict.hideSay(pr, m)) || m.say : m.ask) + (isCur && lv ? '<span class="hint">提示：' + esc((m.hints || [])[Math.min(lv, 3) - 1] || '') + '</span>' : '') + (isCur && run.nowOn === m.id && nowSay ? '<span class="hint now" data-hintnow="1">👀 看台面：' + esc(nowSay) + '</span>' : '') + '</span><span class="sc">' + m.score + ' 分</span></div>';
      });
      h += nowBoxHtml(p);
      if (p.play && UI.Play) h += UI.Play.stepsBox(p, run);   // 操场的题（js/ui/play.js）：找规律的积木、换个目标
      h += '<div class="btnrow"><button class="btn" id="hintbtn">💡 来个提示</button><button class="btn" id="restart">重来</button></div>';
      h += '<div class="btnrow"><button class="btn rpbtn' + (S.replay ? ' on' : '') + '" id="replaybtn" title="把我刚才做的每一步，从头放一遍（只看不改）">' + (S.replay ? '✕ 退出回放' : '🎬 看看我是怎么做的') + (S.undo.length && !S.replay ? '（' + S.undo.length + ' 步）' : '') + '</button></div>';
      // 随机出题：这道题的操作台有出题器，就能在同一个操作台上再出一道（数不一样）
      const qt = quizTypeOf(p);
      if (qt) h += '<div class="btnrow quizrow"><span class="qlab">🎲 随机出一题：</span>' + U.Quiz.LEVELS.map((n, i) => (U.Quiz.offers(qt, i + 1) ? '<button class="btn' + (i >= 3 ? ' rev' : '') + '" data-quiz="' + (i + 1) + '" title="' + esc(U.types[qt].label) + '：' + n + (i === 3 ? '（给结果，找条件）' : i === 4 ? '（找出别人做法里的错）' : i === 5 ? '（先写答案，再做出来验证）' : i === 6 ? '（不止一种，全部找出来）' : i === 7 ? '（哪一种最大、最小）' : i === 8 ? '（做几个，找规律，再推广）' : '') + '">' + n + '</button>' : '')).join('') + '</div>';
    }
    return h;
  }

  // ---------- 右栏：器材架 ----------
  // 器材架不列出 hidden 的器材（器材定义里声明）：工作区的工具会自己造出来的步骤（连线、中点、剪刀……），学生不用从架上拿。
  // 器材类型还在，存档和旧题里用到它们照样能用；搜索结果里也不列。
  // 工作台（D2）：题目的 workbench 决定列哪些器材。关系画布（graph，默认）列全部器材；其他工作台只列它声明过的器材。
  // 分组的顺序：本题用到的、台面上已有的（几何工作区算很多）在前（2026-11）
  let lastGroups = '';
  function shelfGroups() {
    const S = UI.S, allow = S.problem ? S.problem.shelf : null, used = {};
    for (const e of Object.values(S.scene.entities)) { const d = U.types[e.type]; if (d) used[d.group] = (used[d.group] || 0) + (d.workspaceRole === 'container' ? 50 : 1); }
    if (allow) for (const id of allow) { const d = U.types[id]; if (d) used[d.group] = (used[d.group] || 0) + 100; }
    return U.GROUPS.map((g, i) => ({ g, i, w: used[g] || 0 })).sort((a, b) => b.w - a.w || a.i - b.i).map((x) => x.g);
  }
  // 台面变了：分组的顺序变了才重画器材架（不每次都画）
  function shelfMaybe() { if (shelfGroups().join() !== lastGroups) renderShelf(); }
  // 每种器材有多少道题的器材架上列了它（题库变了才重算）
  let useCache = null, useN = -1;
  function shelfUse() {
    if (useCache && useN === U.problems.length) return useCache;
    const u = {}; for (const p of U.problems) for (const id of p.shelf || []) u[id] = (u[id] || 0) + 1;
    useCache = u; useN = U.problems.length; return u;
  }
  function renderShelf() {
    const S = UI.S, q = ($('#q2') && $('#q2').value || '').trim();
    const allow = S.problem ? S.problem.shelf : null;
    const wb = S.problem && S.problem.workbench || 'graph';
    const R = U.problemRules(S.problem);
    // 器材的排序（2026-11）：
    //   1. 最上面一组「最近用过」（最多 RECENT_N 个，不搜索时才有）；
    //   2. 分组按“和台面上正在做的事有多相关”排：本题用到的器材所在的组、台面上已有器材的组在前（有几何工作区时「图形」在最前），其余按原来的顺序；
    //   3. 组里：本题能用的在前，再按适用年级从低到高（简单的在前），同年级保持原来的顺序。
    const groups = shelfGroups();
    lastGroups = groups.join();
    const order = Object.keys(U.types);
    // 重要的在前：组里先按“有多少道题用到它”从多到少排（用得多的就是最常用的），再按年级、原来的顺序
    const use = shelfUse();
    const rank = (t) => [allow && !allow.includes(t.id) ? 1 : 0, -(use[t.id] || 0), (t.grades || [1])[0], order.indexOf(t.id)];
    const cmp = (a, b) => { const x = rank(a), y = rank(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };
    const listed = (t) => !t.hidden && U.onWorkbenchShelf(t, wb);
    const tile = (t) => {
      const off = allow && !allow.includes(t.id), glow = S.glow && S.glow.includes(t.id);
      if (off && R.shelfOnly) return '';   // 出题人控制（§10.5.9 第 10 条）：shelfOnly 时题目 shelf 之外的器材直接不列
      return '<div class="tile' + (off ? ' off' : '') + (glow ? ' glow' : '') + '"' + (off ? ' title="本题不用这个器材，不能拖到台面上"' : '') + ' data-type="' + t.id + '"><svg viewBox="0 0 64 44">' + t.icon() + '</svg><div class="nm">' + esc(t.label) + '</div></div>';
    };
    let h = '';
    if (!q) {
      const rec = recentTypes().map((id) => U.types[id]).filter((t) => t && listed(t) && !(allow && !allow.includes(t.id) && R.shelfOnly));
      if (rec.length) h += '<div class="grp">最近用过</div><div class="tiles">' + rec.map(tile).join('') + '</div>';
    }
    if (!q) {
      const bs = Object.values(U.types).filter((t) => t.bench && listed(t)).sort(cmp), body = bs.map(tile).join('');
      if (body) h += '<div class="grp">操作台（直接在图上动手）</div><div class="tiles">' + body + '</div>';
    }
    // 我的器材（打包好的，js/ui/mytools.js）：自己一组，放在操作台下面；组名旁边是“管理”（改名、删除）
    if (!q && UI.MyTools) h += UI.MyTools.shelfHtml(Object.values(U.types).filter((t) => t.macro && listed(t)).map(tile).join(''));
    for (const g of groups) {
      const ts = Object.values(U.types).filter((t) => listed(t) && t.group === g && !(t.macro && !q) && !(t.bench && !q) && !(t.explore && !q) && (!q || (t.label + t.alias.join('') + g).includes(q))).sort(cmp);
      const body = ts.map(tile).join('');
      if (!body) continue;
      h += '<div class="grp">' + esc(g) + '</div><div class="tiles">' + body + '</div>';
    }
    // 探究和游戏（器材声明 explore）：放在最后一组，不和每天要用的器材混在一起（2026-11）
    if (!q) { const xs = Object.values(U.types).filter((t) => t.explore && !t.bench && listed(t)).sort(cmp), body = xs.map(tile).join(''); if (body) h += '<div class="grp">拓展：探究和游戏</div><div class="tiles">' + body + '</div>'; }
    $('#shelfbody').innerHTML = h || '<div class="empty">没有找到这个器材</div>';
  }

  // ---------- 属性面板 ----------
  function renderInsp() {
    const S = UI.S, box = $('#insp'), e = S.sel && S.scene.entities[S.sel];
    if (!e || !S.inspOpen) { box.classList.remove('open'); return; }
    const d = U.types[e.type], dd = S.D[e.id];
    // 题目给的图形不许改名时（§10.5.9 第 10 条），名字输入框禁用，说明写在提示里
    const lockName = !U.problemRules(S.problem).rename && UI.App.givenIds().has(String(e.id));
    let h = '<h4><input id="nm" value="' + esc(e.name) + '" maxlength="12"' + (lockName ? ' disabled title="题目给的，不许改名"' : '') + '><button class="tbtn" data-close="1">✕</button></h4>';
    for (const k of Object.keys(d.props)) {
      if (d.props[k].hidden) continue;
      if (U.roleOf(e) === 'piece' && k === 'name') continue;   // 块的名字就是上面的名字框（§10.5.10）
      const P = d.props[k], v = e.props[k], drv = dd && dd.driven[k];
      h += '<div class="row' + (drv ? ' drv' : '') + '"><label>' + esc(P.label) + '</label><div class="ctl">';
      if (drv) h += '← 由「' + esc(S.scene.entities[drv.from].name) + '」驱动 <button class="st" data-unlink="' + drv.link + '" title="断开">✕</button>';
      else if (!P.write) h += esc(String(v));
      else if (U.controlFor(P) === 'segment') h += '<div class="seg">' + P.choices.map((c, i) => '<button class="sg' + (i === v ? ' on' : '') + '" data-k="' + k + '" data-seg="' + i + '">' + esc(c) + '</button>').join('') + '</div>';
      else if (P.type === 'choice') h += '<select data-k="' + k + '">' + P.choices.map((c, i) => '<option value="' + i + '"' + (i === v ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select>';
      else if (P.type === 'bool') h += '<input type="checkbox" data-k="' + k + '"' + (v ? ' checked' : '') + '>';
      else if (U.controlFor(P) === 'rule') {
        // 规则文本框：符号按钮（插入光标处）+ 实时检查（写得对不对、有哪些变量）
        const syms = ['n', 'x', 'y', '+', '−', '×', '^', '(', ')', '≥', '≤', '是质数', '是偶数', '是奇数', '是完全平方数'];
        let hint = '';
        try { const f = U.Seq.compileRule(String(v)); hint = '<span class="rok">✓ 看懂了' + (f.vars.length > 1 || f.vars[0] !== 'n' ? '，变量：' + f.vars.join('、') : '') + '</span>'; }
        catch (e) { hint = '<span class="rerr">' + esc(e.message) + '</span>'; }
        h += '<input type="text" data-k="' + k + '" class="rule-in" value="' + esc(v) + '"><div class="rsyms">' + syms.map((x) => '<button class="ins" data-ins="' + esc(x) + '" data-target="' + k + '">' + esc(x) + '</button>').join('') + '</div><div class="rhint">' + hint + '</div>';
      }
      else if (U.controlFor(P) === 'grid') {
        // 表格式编辑：每行一组数，格子直接改；最后一行留空用来加新行；✕ 删除这一行
        const view = U.Table.gridView(String(v));
        h += '<table class="grid">' + view.map((r, i) => '<tr>' + r.map((x, j) => '<td><input data-grid-k="' + k + '" data-r="' + i + '" data-c="' + j + '" value="' + esc(x) + '" placeholder="' + (j === 0 ? 'x' : 'y') + '"></td>').join('') + '<td>' + (i < view.length - 1 ? '<button class="gdel" data-grid-del="' + i + '" data-target="' + k + '" title="删除这一行">✕</button>' : '') + '</td></tr>').join('') + '</table>';
      }
      else if (U.controlFor(P) === 'fact') {
        // 台面上的事实：列出台面上所有布尔结论和证据等级，选一条作为依据（✓ 表示现在成立）
        const facts = U.Facts.list(S.scene, S.D);
        h += '<select data-fact="' + k + '"><option value="">（不选）</option>' + facts.map((f) => '<option value="' + esc(f.key) + '"' + (f.key === v ? ' selected' : '') + '>' + esc(f.label) + (f.verified ? ' ✓' : '') + '</option>').join('') + '</select>';
      }
      else if (P.type === 'rat') h += '<input type="text" data-k="' + k + '" value="' + esc(U.Q.show(U.Q.parse(v))) + '" title="整数或分数，比如 2/3">';
      else if (P.type === 'text') h += (U.roleOf(e) === 'piece' && k === 'color' ? '<i class="swatch" style="background:' + esc(v) + '"></i>' : '') + '<input type="text" data-k="' + k + '" value="' + esc(v) + '">';
      else {
        // 1.1.1：滑杆 / 转盘（有范围时）；数字框始终在，保证能精确填数
        const C = U.controlFor(P);
        const lo = P.min !== undefined ? P.min : (C === 'dial' ? 0 : undefined), hi = P.max !== undefined ? P.max : (C === 'dial' ? 360 : undefined);
        const ranged = (C === 'slider' || C === 'dial') && lo !== undefined && hi !== undefined;
        if (C === 'dial' && ranged) h += '<input type="range" class="dial" data-k="' + k + '" min="' + lo + '" max="' + hi + '" step="1" value="' + Number(v) + '" title="' + Number(v) + '°">';
        else if (C === 'slider' && ranged) h += '<input type="range" class="slide" data-k="' + k + '" min="' + lo + '" max="' + hi + '" step="' + (P.type === 'int' ? 1 : 0.5) + '" value="' + Number(v) + '">';
        h += '<button class="st" data-step="-1" data-k="' + k + '">−</button><input type="number" data-k="' + k + '" value="' + v + '" step="' + (P.step || 1) + '"' + (P.min !== undefined ? ' min="' + P.min + '"' : '') + (P.max !== undefined ? ' max="' + P.max + '"' : '') + '><button class="st" data-step="1" data-k="' + k + '">+</button>';
      }
      h += '</div></div>';
    }
    // 器材自己声明了工作台界面（wbUI）就用它的画法：竖式（arith）用本文件的 arHtml；数位竖式和数据图表台用 UI.WBKit；否则是式子工作台（I）
    if (d.inspector === 'workbench') h += d.wbUI === 'arith' ? arHtml(e, dd) : d.wbUI ? UI.WBKit.html(e, d) : wbHtml(e, dd);
    h += '<div class="note">想让别的器材来决定「' + (Object.keys(d.props).find((k) => !d.props[k].hidden) ? esc(d.props[Object.keys(d.props).find((k) => !d.props[k].hidden)].label) : '') + '」？从别的器材的输出口拖一根线，放到这台器材左边出现的药丸上。</div>';
    const sg = (dd && dd.sig) || []; if (sg.length) h += '<div class="sigs">' + sg.map((s) => '<div>· ' + esc(s.tx) + '</div>').join('') + '</div>';
    h += '<div class="btnrow"><button class="btn" data-reset="1">恢复默认</button></div>';
    box.innerHTML = h; box.classList.add('open');
    if (d.inspector === 'workbench' && !d.wbUI) wbEnter(e.id);
  }

  // ---------- 式子工作台的检查器（任务 H 第 3b 步，§10.5.3）----------
  // 步骤历史写在台面上（scene.workbench，U.ExprBench），这里只画。输入框的草稿放在 S.wbDraft[器材 id]。
  function wbDraft(id) {
    const S = UI.S; S.wbDraft = S.wbDraft || {};
    return S.wbDraft[id] || (S.wbDraft[id] = { ref: '', side: 'lhs', by: '', sub: '', msg: '', sel: [] });
  }
  // 一边的有符号项：加法的每一项是加；减法（移项后的 20 − 5）的第二项是减
  function wbTerms(node) {
    if (!node) return [];
    if (node.op === 'add') return node.args.map((f) => ({ f, sign: 1 }));
    if (node.op === 'sub' && node.args.length === 2) return [{ f: node.args[0], sign: 1 }, { f: node.args[1], sign: -1 }];
    return [{ f: node, sign: 1 }];
  }
  // 等号一边的项：每一项是一个按钮，选中的项带 sel 类和 aria-pressed
  function wbSide(side, node, dr) {
    return '<div class="wb-side" data-wb-side="' + side + '">' + wbTerms(node).map((t, i) => {
      const on = dr.sel.indexOf(side + ':' + i) >= 0;
      const txt = (t.sign < 0 ? '− ' : (i > 0 ? '+ ' : '')) + U.Form.show(t.f);
      return '<button class="wb-chip' + (on ? ' sel' : '') + '" data-wb-term="' + side + ':' + i + '" data-wb-side="' + side + '" data-wb-i="' + i + '" aria-pressed="' + on + '">' + esc(txt) + '</button>';
    }).join('') + '</div>';
  }
  // ---------- 式子工作台的时间条（§10.5.9 第 7 条）----------
  // 时间条只读预览任一步：草稿 dr.tl 是预览的步数（undefined = 当前步），不改台面，也不改历史。
  // 拖动时只重画时间条会影响的部分（wbPaint），不重画整个面板：重画会把正在拖的滑块换掉。
  // 松手后 dr.tlSet 为真，出现两个选择：「回到当前步」或「停在这一步」（停下就是撤销之后的步骤，走原来的撤销）。
  const wbSeen = {};   // 器材 id → 上一次画出的步数，只用来判断是不是新增了一步（要播放过渡）
  function wbView(st, pv) {
    if (pv === undefined) return st;
    try { return U.Workbench.replay(st.start, st.steps.slice(0, pv), st.formula); } catch (err) { return st; }
  }
  function wbNowHtml(view) { return '现在：<b>' + esc(U.ExprBench.showState(view)) + '</b>'; }
  function wbViewHtml(cur, dr, pv) {
    const ro = pv !== undefined;
    let h = '';
    if (cur.kind === 'eqn') {
      const sides = { lhs: cur.data.lhs, rhs: cur.data.rhs };
      h += '<div class="wb-eq' + (ro ? ' wb-ro' : '') + '">' +
        (ro ? esc(U.Form.show(sides.lhs)) : wbSide('lhs', sides.lhs, dr)) + '<span class="wb-rel">' + esc(cur.data.rel) + '</span>' +
        (ro ? esc(U.Form.show(sides.rhs)) : wbSide('rhs', sides.rhs, dr)) + '</div>';
      h += '<div class="wb-note">' + (ro ? '只读预览：历史没有改变。松手后选「回到当前步」，或「停在这一步」。' : '点项就选中（可以多选）。把左边的项拖过等号，松手就是移项；选两个同类项再点「合并同类项」。') + '</div>';
    }
    const sol = U.Workbench.solution({ current: cur });
    if (sol.solved) h += '<div class="wb-sol">解：' + esc(U.Form.show(cur.data.lhs)) + ' = ' + esc(U.Q.show(sol.x)) + '</div>';
    return h;
  }
  function wbTlHtml(n, pv, dr) {
    if (!n) return '';
    const at = pv === undefined ? n : pv;
    return '<div class="wb-tl"><label>时间条（拖动或点击，只读预览任一步） <input type="range" data-wb-tl="1" min="0" max="' + n + '" step="1" value="' + at + '"></label> ' +
      '<span class="wb-tl-now" data-wb-tl-now="1">' + esc(pv === undefined ? '当前：第 ' + n + ' 步' : '预览：第 ' + pv + ' 步（只读）') + '</span>' +
      '<div class="wb-tl-pick" data-wb-tl-pick="1"' + (dr.tlSet && pv !== undefined ? '' : ' hidden') + '>' +
      '<button data-wb-tl-back="1">回到当前步</button><button data-wb-tl-stop="' + at + '">停在第 ' + at + ' 步（之后的步骤撤销）</button></div></div>';
  }
  // 只更新会随时间条变化的部分（拖动时用）：现在、式子、步骤、编辑区、两个选择
  function wbPaint(id) {
    const box = document.querySelector('#insp .wb'), e = UI.S.scene.entities[id], dd = UI.S.D && UI.S.D[id];
    const eq = dd && U.ExprBench.workEqnIn(dd.inp);
    if (!box || !e || !eq) return;
    const st = U.ExprBench.currentOf(UI.S.scene, id, eq), dr = wbDraft(id), pv = dr.tl, view = wbView(st, pv), n = st.steps.length;
    const put = (sel, html) => { const x = box.querySelector(sel); if (x) x.innerHTML = html; };
    put('[data-wb-now]', wbNowHtml(view));
    put('[data-wb-view]', wbViewHtml(view.current, dr, pv));
    put('[data-wb-steps]', wbStepRows(st, pv));
    const sl = box.querySelector('[data-wb-tl]'); if (sl) sl.value = pv === undefined ? n : pv;
    const tn = box.querySelector('[data-wb-tl-now]');
    if (tn) tn.textContent = pv === undefined ? '当前：第 ' + n + ' 步' : '预览：第 ' + pv + ' 步（只读）';
    const live = box.querySelector('[data-wb-live]'); if (live) live.hidden = pv !== undefined;
    const stop = box.querySelector('[data-wb-tl-stop]');
    if (stop && pv !== undefined) { stop.dataset.wbTlStop = pv; stop.textContent = '停在第 ' + pv + ' 步（之后的步骤撤销）'; }
    const pick = box.querySelector('[data-wb-tl-pick]'); if (pick) pick.hidden = !(dr.tlSet && pv !== undefined);
  }
  // 时间条的动作（拖动 released=false、松手 released=true、回到当前步 v=undefined）：只改草稿，再局部重画
  function wbTl(id, v, released) {
    const dd = UI.S.D && UI.S.D[id], eq = dd && U.ExprBench.workEqnIn(dd.inp);
    if (!eq) return;
    const n = U.ExprBench.currentOf(UI.S.scene, id, eq).steps.length, dr = wbDraft(id);
    dr.tl = (typeof v !== 'number' || v >= n || v < 0) ? undefined : v;   // 拖到最右就是当前步，不是预览
    dr.tlSet = !!released && dr.tl !== undefined;
    wbPaint(id);
  }
  // 步骤之间的过渡（CSS transition，见 css 里的 wb-enter，时长 200 毫秒）：新增了一步，「现在」和新的那一步从淡入的状态过渡到正常。
  // 动画关掉（菜单）时不播。新画出来的面板里 wbSeen 记的是上一次的步数。
  function wbEnter(id) {
    const n = document.querySelectorAll('#insp [data-wb-steps] .wb-step').length, prev = wbSeen[id];
    wbSeen[id] = n;
    if (prev === undefined || n <= prev || !(UI.Theme && UI.Theme.anim && UI.Theme.anim())) return;
    [document.querySelector('#insp [data-wb-now]'), document.querySelector('#insp [data-wb-steps] .wb-step:last-child')].forEach((el) => {
      if (!el) return;
      el.classList.add('wb-enter'); void el.offsetWidth; el.classList.remove('wb-enter');   // 先让浏览器算出起点样式，再去掉，过渡才会发生
    });
  }
  // 步骤列表（§10.5.6 第 5 步）：每次定型的那几步收在一个折叠里（只能展开看，没有撤销按钮），外面是定型那一行（撤销定型）。
  // 定型那一行的撤销 k = 定型的下标：保留定型前的步骤。
  function wbStepRows(st, pv) {
    const steps = st.steps;
    if (!steps.length) return '<div class="wb-none">还没有步骤</div>';
    const log = U.Workbench.stepLog(st), folds = U.Workbench.folds(st);
    // 预览（时间条）：预览的第 pv 步之后的步骤划掉，第 pv 步标粗；不预览时没有这两个类
    const pc = (i) => (pv === undefined ? '' : (i >= pv ? ' wb-after' : '') + (i === pv - 1 ? ' wb-at' : ''));
    const row = (i, cls, undo, label) => '<div class="wb-step' + cls + pc(i) + '"><span>' + esc(log[i]) + '<small>' + esc(steps[i].why) + '</small></span>' +
      (undo ? '<button data-wb-undo="' + (undo) + '">' + label + '</button>' : '') + '</div>';
    let h = '';
    for (let i = 0; i < steps.length;) {
      const f = folds.find((x) => x.from === i);
      if (f) {
        let inner = '';
        for (let j = f.from; j < f.bake; j++) inner += row(j, ' wb-folded', 0, '');
        h += '<details class="wb-fold"><summary>定型：前 ' + (f.bake - f.from) + ' 步（已固定，不能再改）</summary>' + inner + '</details>';
        h += row(f.bake, ' wb-bake', f.bake, '撤销定型');
        i = f.bake + 1;
      } else {
        h += row(i, '', i + 1, '撤销到这一步');
        i++;
      }
    }
    return h;
  }
  function wbHtml(e, dd) {
    const inp = dd && dd.inp, eq = U.ExprBench.workEqnIn(inp), area = U.ExprBench.areaIn(inp);
    // 几何来的面积（D7）：接上了就写出它的数；它是 S，式子里的 S 就是它
    const fromGeo = area ? '<div class="wb-note">几何台面的面积是 ' + esc(U.Q.show(area.data)) + '（式子里的 S 从几何来）</div>' : '';
    if (!eq) {
      if (area) return '<div class="wb"><h5>式子工作台</h5><div class="wb-now">现在：<b>S = ?</b></div>' + fromGeo +
        '<div class="note">再从代数式卡的输出口拖一根线到这台器材的「公式的右边」口，例如 a×h。</div></div>';
      return '<div class="wb"><h5>式子工作台</h5><div class="wb-none">接一个方程</div><div class="note">从方程台的「方程」口拖一根线到这台器材的「方程」口。</div></div>';
    }
    const st = U.ExprBench.currentOf(UI.S.scene, e.id, eq), dr = wbDraft(e.id), n = st.steps.length;
    if (dr.tl !== undefined && (dr.tl < 0 || dr.tl >= n)) { dr.tl = undefined; dr.tlSet = false; }
    const pv = dr.tl, view = wbView(st, pv), cur = view.current;
    // 选中项只认现在还存在的项（前面的步骤改了式子，旧的选择就作废）；预览时不改选择
    if (pv === undefined && cur.kind === 'eqn') {
      const sides = { lhs: cur.data.lhs, rhs: cur.data.rhs };
      dr.sel = (dr.sel || []).filter((k) => {
        const m = /^(lhs|rhs):(\d+)$/.exec(k);
        return !!m && +m[2] < wbTerms(sides[m[1]]).length;
      });
    }
    let h = '<div class="wb"><h5>式子工作台</h5><div class="wb-now" data-wb-now="1">' + wbNowHtml(view) + '</div>' + fromGeo + wbTlHtml(n, pv, dr);
    h += '<div data-wb-view="1">' + wbViewHtml(cur, dr, pv) + '</div>';
    // 编辑区（预览时隐藏：只读）
    h += '<div data-wb-live="1"' + (pv !== undefined ? ' hidden' : '') + '>';
    h += '<div class="wb-h">应用到选中项</div>';
    h += '<div class="wb-apply">' +
      '<label>要动的项（序号，或标签）<input data-wb-field="ref" value="' + esc(dr.ref) + '" placeholder="例如 2"></label>' +
      '<label>哪一边<select data-wb-field="side">' + [['lhs', '左边'], ['rhs', '右边']].map(([v, t]) => '<option value="' + v + '"' + (v === dr.side ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>' +
      '<label>两边同除 / 同乘几<input data-wb-field="by" value="' + esc(dr.by) + '" placeholder="例如 3" class="in-by"></label>' +
      '<label>代入（字母 = 数）<input data-wb-field="sub" value="' + esc(dr.sub) + '" placeholder="例如 a=6" class="in-by"></label>' +
      '<label>因式分解的两个根<input data-wb-field="r1" value="' + esc(dr.r1 || '') + '" placeholder="例如 2" class="in-by"><input data-wb-field="r2" value="' + esc(dr.r2 || '') + '" placeholder="例如 3" class="in-by"></label></div>';
    h += '<div class="wb-tools">' + U.Workbench.tools(cur, !!st.formula).map((t) => '<button data-wb-tool="' + t.id + '">' + esc(t.label) + '</button>').join('');
    // 因式分解（任务 I）：作用在选的那一边上，两个根填在上面的输入框里
    if (cur.kind === 'eqn') h += '<button data-wb-rule="factor" title="两个根填在上面的输入框里（首项系数是 1）">因式分解</button>';
    const coef = U.Workbench.coef(view);
    if (coef) h += '<button data-wb-act="divide-coef">两边同除以 ' + esc(U.Q.show(coef)) + '</button>';
    h += '</div></div>';
    if (dr.msg) h += '<div class="wb-msg">' + esc(dr.msg) + '</div>';
    const pending = U.Workbench.pending(st);
    h += '<div class="wb-h">步骤 ' + (pending && pv === undefined ? '<button data-wb-bake="1" title="把上次定型之后的步骤折成一步，不能再改；撤销定型可以回到定型前">定型</button> ' : '') + '<button data-wb-graph="1" title="看每一步用了哪一步的结果（只看，不改历史）">看背后的连线</button></div>';
    h += '<div data-wb-steps="1">' + wbStepRows(st, pv) + '</div>';
    // 几何来的式子：和几何台面的面积对照（读数变了，这里跟着变）
    const note = eq.geo ? U.ExprBench.areaNote(st, area) : null;
    if (note) h += '<div class="' + (note.same === false ? 'wb-msg' : 'wb-note') + '" data-wb-area="' + (note.same === null ? 'open' : note.same ? 'same' : 'off') + '">' + esc(note.text) + '</div>';
    return h + '</div>';
  }

  // ---------- 竖式工作台（任务 H 第 4 步，§10.5.6）----------
  // 步骤写在台面上（scene.workbench，U.ArithBench），这里只画：算式（点选要拆的数）、竖式（一列一列算，下一列的按钮才出现）、步骤（可撤销）。
  function arHtml(e, dd) {
    const st = U.ArithBench.currentOf(UI.S.scene, e.id, e.props), dr = wbDraft(e.id);
    let h = '<div class="wb ar"><h5>竖式工作台</h5>';
    if (st.start.error) return h + '<div class="wb-msg">' + esc(st.start.error) + '</div></div>';
    h += '<div class="wb-now">现在：<b>' + esc(U.ArithBench.showState(st)) + '</b></div>';
    h += U.ArithBench.isMul2(st.start) ? arMul2Body(st) : arColBody(st, dr);
    if (dr.msg) h += '<div class="wb-msg">' + esc(dr.msg) + '</div>';
    if (st.result !== null) h += '<div class="wb-sol">结果：' + esc(U.ArithBench.resultText(st)) + '</div>';
    h += '<div class="wb-h">步骤</div>';
    const log = U.ArithBench.stepLog(st);
    h += log.length ? st.steps.map((s, i) => '<div class="wb-step"><span>' + esc(log[i]) + '</span><button data-ar-undo="' + (i + 1) + '">撤销到这一步</button></div>').join('') : '<div class="wb-none">还没有步骤</div>';
    return h + '</div>';
  }
  // 竖式（加、减、一位数的乘法）：算式（点选要拆、凑整的数）、竖式（一列一列算）、拆数凑十凑整
  function arColBody(st, dr) {
    let h = '';
    // 算式：每个还没拆的数是一个按钮；竖式开始算以后就不能再拆或凑十
    const parts = U.ArithBench.exprParts(st), free = !st.cols.length;
    if (parts.length) {
      h += '<div class="wb-eq">' + parts.map((x, j) => (j ? '<span class="wb-rel">+</span>' : '') +
        (x.plain && free ? '<button class="wb-chip' + (dr.arTerm === x.k ? ' sel' : '') + '" data-ar-term="' + x.k + '" aria-pressed="' + (dr.arTerm === x.k) + '">' + esc(x.text) + '</button>' : '<span class="ar-part">' + esc(x.text) + '</span>')).join('') + '</div>';
    }
    // 竖式：列对齐（个位对个位）；进位、退位写在上一列的上方；结果写在最下面一行
    const rows = st.rows, base = st.base, N = Math.max(base, st.cols.length + (st.cols.length && st.cols[st.cols.length - 1].carry > 0 ? 1 : 0));
    const cols = []; for (let i = N - 1; i >= 0; i--) cols.push(i);
    const opSym = ['+', '−', '×'][st.start.op];
    let t = '<table class="ar-grid"><tr class="ar-head"><td></td>' + cols.map((i) => '<td>' + esc(U.ArithBench.place(i)) + '</td>').join('') + '</tr>';
    t += '<tr class="ar-carry"><td></td>' + cols.map((i) => '<td data-ar-cell="carry-' + i + '">' + (i > 0 && st.cols[i - 1] && st.cols[i - 1].carry ? st.cols[i - 1].carry : '') + '</td>').join('') + '</tr>';
    rows.forEach((r, k) => {
      t += '<tr><td class="ar-op">' + (k === rows.length - 1 ? opSym : '') + '</td>' + cols.map((i) => '<td data-ar-cell="row-' + k + '-' + i + '">' + (i < U.ArithBench.lenOf(r) ? U.ArithBench.digitAt(r, i) : '') + '</td>').join('') + '</tr>';
    });
    t += '<tr class="ar-ans"><td></td>' + cols.map((i) => '<td data-ar-cell="ans-' + i + '">' + (st.cols[i] ? st.cols[i].digit : '') + '</td>').join('') + '</tr></table>';
    h += t;
    // 下一列（只有一个按钮：列要从个位算起）
    const next = st.cols.length;
    if (U.ArithBench.needNext(st.cols, base)) h += '<div class="wb-tools"><button data-ar-col="' + next + '">算' + esc(U.ArithBench.place(next)) + '</button></div>';
    const tools = U.ArithBench.tools(st);
    if (tools.length && free) h += '<div class="wb-note">先在算式里点选一个数，再拆或凑整；也可以对两个一位数用凑十。</div><div class="wb-tools">' + tools.map((x) => '<button data-ar-tool="' + x.id + '">' + esc(x.label) + '</button>').join('') + '</div>';
    if (U.ArithBench.isNeg(st.start)) h += '<div class="wb-note">被减数比减数小：大数写在上面减，结果是负数，最后写负号。</div>';
    return h;
  }
  // 两位数乘两位数：竖式里一行一个部分积（十位的那一行向左移一位，末尾补 0），最后一行是相加的结果；下一步的按钮只出现一个
  function arMul2Body(st) {
    let h = '<div class="wb-note">两位数乘两位数：每个数位乘一次得到一个部分积，部分积相加就是结果。</div>';
    const N = U.ArithBench.lenOf(st.start.a * st.start.b), cols = [];
    for (let i = N - 1; i >= 0; i--) cols.push(i);
    const row = (sym, v, name) => '<tr><td class="ar-op">' + sym + '</td>' + cols.map((i) => '<td data-ar-cell="' + name + '-' + i + '">' + (i < U.ArithBench.lenOf(v) ? U.ArithBench.digitAt(v, i) : '') + '</td>').join('') + '</tr>';
    let t = '<table class="ar-grid"><tr class="ar-head"><td></td>' + cols.map((i) => '<td>' + esc(U.ArithBench.place(i)) + '</td>').join('') + '</tr>';
    t += row('', st.start.a, 'row-0') + row('×', st.start.b, 'row-1');
    st.parts.forEach((p, k) => { t += row('', p.value, 'pp-' + k); });
    if (st.total !== null) t += '<tr class="ar-ans"><td></td>' + cols.map((i) => '<td data-ar-cell="ans-' + i + '">' + (i < U.ArithBench.lenOf(st.total) ? U.ArithBench.digitAt(st.total, i) : '') + '</td>').join('') + '</tr>';
    h += t + '</table>';
    const k = st.parts.length;
    if (st.total === null && k < U.ArithBench.lenOf(st.start.b)) h += '<div class="wb-tools"><button data-ar-part="' + k + '">算' + esc(U.ArithBench.place(k)) + '的部分积</button></div>';
    else if (st.total === null) h += '<div class="wb-tools"><button data-ar-tool="sum">相加（部分积）</button></div>';
    return h;
  }

  // ---------- 时钟条 ----------
  function renderClock() {
    const S = UI.S, ck = S.scene.clock;
    $('#go').textContent = ck.running ? '⏸' : '▶'; $('#go').classList.toggle('run', ck.running);
    $('#tk').textContent = '第 ' + ck.n + ' 拍 · ' + ck.t.toFixed(1) + ' 秒';
    document.querySelectorAll('#clockbar .rate button').forEach((b) => b.classList.toggle('on', +b.dataset.rate === ck.rate));
    if (UI.Replay && UI.Replay.arrangeBars) UI.Replay.arrangeBars();   // 字变了（拍数多了几位、换了倍速）：底下几条重新排（只读几个宽度，很快）
  }

  // ---------- 对话框 ----------
  function dialog(html) { const d = $('#dlg'); d.querySelector('.box').innerHTML = html; d.classList.add('open'); }
  function closeDialog() { $('#dlg').classList.remove('open'); const box = document.querySelector('#dlg .box'); if (box) box.classList.remove('sg-wide'); }

  // 来历面板（任务 A）：这个数是怎么来的，一层一层展开到源头
  function whyNode(t, open) {
    const rule = t.rule && U.RULES[t.rule] ? U.RULES[t.rule].label : '';
    let h = '<details' + (open ? ' open' : '') + '><summary><b>' + esc(t.name) + '.' + esc(t.port) + ' = ' + esc(U.showVal(t.value)) + '</b>' + (t.say || rule ? '　<small>' + esc(t.say || rule) + '</small>' : '') + (t.stateful ? '　<small>［' + esc(t.note) + '］</small>' : '') + '</summary>';
    if (t.steps.length) h += '<ul class="wsteps">' + t.steps.map((x) => '<li>' + esc(x.say) + '</li>').join('') + '</ul>';
    if (t.from.length) h += '<div class="wkids">' + t.from.map((c) => whyNode(c, false)).join('') + '</div>';
    return h + '</details>';
  }
  function whyDialog(id, port) {
    const S = UI.S, tree = U.World.explain(S.scene, S.D, id, port);
    if (!tree) return;
    dialog('<h3>这个数是怎么来的</h3><div class="why-tree">' + whyNode(tree, true) + '</div><div class="btnrow"><button class="btn" id="dlg-close">知道了</button></div>');
  }
  // 家长周报（3.1）：本周练了什么、哪里没懂、孩子的原话，以及反复出现的误解
  function parentDialog() {
    const w = U.Learning.parentWeek(U.Events.log, U.problems);
    const pr = w.practiced.length ? w.practiced.map((x) => '<div class="it"><span class="tt">' + esc(x.title) + '</span><small>' + x.score + ' / ' + x.max + (x.missed.length ? '；没达成：' + esc(x.missed.join('、')) : '') + (x.traps.length ? '；踩中：' + esc(x.traps.join('、')) : '') + '</small></div>').join('') : '<p>这一周还没有做题。</p>';
    const qs = w.quotes.length ? w.quotes.map((q) => '<div class="whybox">“' + esc(q.text) + '”</div>').join('') : '';
    const rep = w.repeated.length ? '<div class="warnbox">反复出现的误解：' + w.repeated.map((d) => esc(d.title)).join('、') + '</div>' : '';
    dialog('<h3>家长周报（近 7 天）</h3>' + rep + '<div class="plist">' + pr + '</div>' + qs + '<div class="btnrow"><button class="btn" id="dlg-close">关闭</button></div>');
  }
  // 改进清单（3.5）：按严重程度排序的规则化建议
  function improveDialog() {
    const list = U.Learning.improvements(U.Events.log, U.problems);
    const rows = list.length ? list.map((x) => '<div class="it"><span class="tt">' + esc(x.title) + '</span><small>' + esc(x.advice) + '</small></div>').join('') : '<p>还没有足够的数据给出建议（每道题至少做 3 次）。</p>';
    dialog('<h3>改进清单</h3><p style="color:var(--txt3)">给出题人看的：按严重程度排序。</p><div class="plist">' + rows + '</div><div class="btnrow"><button class="btn" id="dlg-close">关闭</button></div>');
  }
  // 体检表（3.4）：输入知识点编号，看它的达成率、常踩的陷阱、自选错因和最高证据等级
  function healthDialog() {
    dialog('<h3>知识点体检表</h3><p style="color:var(--txt3)">输入知识点编号，例如 4.6</p><div class="btnrow"><input id="hp-point" placeholder="4.6" class="in-type"><button class="btn pri" id="hp-go">看看</button></div><div id="hp-out"></div><div class="btnrow"><button class="btn" id="dlg-close">关闭</button></div>');
  }
  function healthOut(point) {
    const out = document.getElementById('hp-out'); if (!out) return;
    if (!U.CURRICULUM[point]) { out.innerHTML = '<p>知识点表里没有“' + esc(point) + '”。</p>'; return; }
    const h = U.Learning.healthCard(U.Events.log, U.problems, point);
    const rows = h.rows.length ? h.rows.map((r) => '<div class="it"><span class="tt">' + esc(r.title) + '</span><small>做了 ' + r.attempts + ' 次；' + Object.keys(r.rate).map((k) => k + ' ' + Math.round(r.rate[k] * 100) + '%').join('，') + '</small></div>').join('') : '<p>这个知识点还没有做过的题。</p>';
    const tr = h.traps.length ? h.traps.map((t) => '<div class="warnbox">⚠ ' + esc(t.text) + '（' + t.n + ' 次）</div>').join('') : '';
    out.innerHTML = '<h4>' + esc(U.CURRICULUM[point].title) + '</h4>' + rows + tr + '<p><small>证据等级最高：' + esc(U.Evidence.LEVEL_NAME[h.topEvidence] || '') + '</small></p>';
  }
  // 错题本（3.1）：没达成的里程碑和踩过的陷阱，点一下回到那道题
  function wrongDialog() {
    const list = U.Learning.wrongBook(U.Events.log, U.problems);
    if (!list.length) { dialog('<h3>错题本</h3><p>还没有错题。做题之后，没达成的地方会记在这里。</p><div class="btnrow"><button class="btn" id="dlg-close">知道了</button></div>'); return; }
    const rows = list.map((w) => '<div class="it" data-pid="' + esc(w.pid) + '"><span class="tt">' + esc(w.title) + '</span><small>' +
      w.missed.map((m) => '○ ' + esc(m.say)).concat(w.traps.map((t) => '⚠ ' + esc(t))).join('　') + '</small></div>').join('');
    dialog('<h3>错题本</h3><p style="color:var(--txt3)">点一道题，回去再做一遍。</p><div class="plist">' + rows + '</div><div class="btnrow"><button class="btn" id="dlg-close">关闭</button></div>');
  }
  // 实验报告（2.5）：四栏。前三栏系统预填，第四栏学生自己写
  function inquiryHtml(r, p) {
    const c = r.cols, lvl = U.Evidence.LEVEL_NAME[c.found.evidence] || '';
    const col = (t, body) => '<div class="pcard"><b>' + t + '</b>' + body + '</div>';
    const guess = c.guess.prefill !== null ? esc(c.guess.prefill) : '没猜';
    const tried = '<div>完成的里程碑：' + (c.tried.milestones.length || '0') + ' 个</div><div>用了提示：' + c.tried.hints + ' 次</div><div>操作：' + c.tried.opsCount + ' 次</div>' + c.tried.traps.map((t) => '<div class="warnbox">⚠ ' + esc(t) + '</div>').join('');
    const found = '<div><small>证据等级：' + esc(lvl) + '</small></div><div>' + esc(c.found.wording) + '</div>';
    // 我还想问（2026-11-28）：写下来点“存下来”，记进学习记录（ask 事件），下次打开还在；点一句现成的问句也能接上去（js/ui/play.js 处理）
    const asks = '<textarea id="asks" placeholder="还想问什么？" class="ta-note" data-ask-pid="' + esc(r.pid) + '">' + esc(c.asks.text || '') + '</textarea>' +
      '<div class="ask-chips">' + ['🤔 为什么会这样？', '🔢 数再大一点呢？', '🔄 换一种做法行不行？', '❓ 总是这样吗？'].map((q) => '<button class="btn ask-chip" data-ask-add="' + esc(q.replace(/^\S+\s/, '')) + '">' + esc(q) + '</button>').join('') + '</div>' +
      '<div class="btnrow"><button class="btn pri" id="dlg-ask">💾 存下来</button><span class="ask-saved" id="ask-saved">' + (c.asks.text ? '上次存的' : '') + '</span></div>';
    return '<h3>实验报告：' + esc(p.title) + '</h3><div class="rep2">' + col('我猜的', '<div>' + guess + '</div>') + col('我试了什么', tried) + col('我发现了', found) + col('我还想问', asks) + '</div>' +
      '<div class="btnrow"><button class="btn" id="dlg-close">关闭</button></div>';
  }
    function reportHtml(rep, p, mode) {
    let h = '<h3>' + (mode === 'exam' ? '交卷结果：' : '做完了！　') + esc(p.title) + '</h3><div class="big">' + rep.score + ' / ' + rep.max + ' 分</div>' + starsHtml(rep.stars, mode) + '<div class="rep">';
    rep.items.forEach((i) => { h += '<span class="' + (i.done ? 'ok' : 'no') + '">' + (i.done ? '✓ ' : '○ ') + esc(i.say) + (i.half ? '（用了完整提示，半分）' : '') + '</span><span>' + (i.done ? (i.half ? i.score / 2 : i.score) : 0) + ' / ' + i.score + '</span>'; });
    h += '</div>';
    if (rep.guess !== null || rep.actual !== null) h += '<div class="cmp"><div><small>你的猜想</small>' + esc(rep.guess || '没猜') + '</div><div><small>实际结果</small>' + esc(rep.actual || '—') + (rep.match === true ? ' 🎯' : '') + '</div></div>';
    rep.traps.forEach((t) => { h += '<div class="warnbox">⚠ ' + esc(t) + '</div>'; });
    if (EV_SAY[p.evidence]) h += '<div class="pcard" data-evdone="' + p.evidence + '" style="background:var(--panel2)">🔍 ' + esc(rep.items.every((i) => i.done) ? EV_SAY[p.evidence][1] : '这道题的' + EV_SAY[p.evidence][0]) + '</div>';
    // 3.4：没达成又没有陷阱解释的里程碑，让学生选一个错因（6 个标签）
    const missed = rep.items.filter((i) => !i.done);
    if (missed.length && !(rep.traps && rep.traps.length)) {
      h += '<div class="reasons"><small>没达成的，是哪里出了问题？</small>' + missed.map((i) => '<div class="rsn">' + esc(i.say) + ' <select data-reason="' + esc(i.id) + '"><option value="">选一个</option>' + U.Learning.REASONS.map((r) => '<option>' + esc(r) + '</option>').join('') + '</select></div>').join('') + '</div>';
    }
    // 3.4：下一步练什么（只有丢分时推荐）
    const next = U.Learning.nextPractice(p, rep, U.problems);
    if (next.length) h += '<p style="color:var(--txt3);margin:10px 0 4px">下一步练什么</p><div class="plist">' + next.map((n) => '<div class="it" data-pid="' + esc(n.pid) + '"><span class="tt">' + esc(n.title) + '</span></div>').join('') + '</div>';
    if (rep.newWay) h += '<div class="newway">✨ 你找到了一种参考解里没有的搭法！</div>';
    const back = missed.length && mode !== 'exam';
    h += '<div class="whybox">' + esc(p.why) + '</div>' + (UI.S.undo.length ? '<div class="btnrow"><button class="btn rpbtn" id="dlg-replay">🎬 看看我是怎么做的（' + UI.S.undo.length + ' 步）</button></div>' : '') + '<div class="btnrow">' + (back ? '<button class="btn pri" id="dlg-back">回去做这一步</button><button class="btn" id="dlg-again">再做一遍</button>' : '<button class="btn pri" id="dlg-again">再做一遍</button>') + (U.Chain && U.Chain.next(p.id, UI.S.mchainOpen) && rep.stars && rep.stars.n > 0 ? '<button class="btn pri" id="dlg-nextlvl">下一关 ▶</button>' : '') + (p.quiz ? '<button class="btn' + (U.Chain && U.Chain.next(p.id, UI.S.mchainOpen) ? '' : ' pri') + '" id="dlg-quiz">🎲 再来一题</button>' : '<button class="btn" id="dlg-next">下一题</button>') + '<button class="btn" id="dlg-inquiry">实验报告</button>' + (p.play && UI.Play ? UI.Play.reportButtons(p) : '') + '<button class="btn" id="dlg-close">继续玩</button></div>';
    return h;
  }



  function authorDialog() {
    const S = UI.S, E = S.scene.entities;
    const nums = Object.values(E).filter((e) => (U.types[e.type] || {}).numberSource && !S.scene.links.some((l) => l.to === e.id)).map((e) => (e.props.d === 1 ? e.props.n : e.props.n + '/' + e.props.d));
    let tgt = ''; const sel = S.sel && E[S.sel] && S.D[S.sel]; if (sel) { const o = Object.values(sel.out).find((v) => v && v.kind === 'num'); if (o) tgt = U.Q.show(o.data); }
    dialog('<h3>出一道凑数题</h3><p style="color:var(--txt2);margin-top:0">给同学几个数，再给一个目标数。同学要用运算器把这些数连起来，凑出目标。系统会先自己解一遍，解不出来的题不能发布。</p>' +
      '<div class="row" style="margin:8px 0">题目名<input class="search" id="au-title" placeholder="例如：用 5、7、2 凑出 24"></div>' +
      '<div class="row" style="margin:8px 0">给的数（用逗号隔开，可以写分数）<input class="search" id="au-givens" value="' + esc(nums.join(', ')) + '" placeholder="5, 7, 2"></div>' +
      '<div class="row" style="margin:8px 0">目标数<input class="search" id="au-target" value="' + esc(tgt) + '" placeholder="24"></div>' +
      '<div class="row" style="margin:8px 0">给同学的话（可不写）<input class="search" id="au-hook" placeholder="提示：先想想 5 + 7"></div>' +
      '<div id="au-msg" class="warnbox" style="display:none"></div><div class="btnrow"><button class="btn pri" id="au-ok">发布到「我的题」</button><button class="btn" id="dlg-close">取消</button></div>');
  }

  function reportDialog() {
    const rv = U.Review.summarize(U.Events.log, U.problems), t = rv.totals;
    let h = '<h3>学习报告</h3><div class="cmp"><div><small>做过的题</small>' + t.tried + ' / ' + t.problems + '</div><div><small>累计用时</small>' + t.minutes + ' 分钟</div><div><small>踩过的陷阱</small>' + t.trapsHit + ' 个</div><div><small>找到新做法</small>' + t.newWay + ' 次</div></div>';
    h += '<p style="color:var(--txt3);margin:12px 0 4px">各领域进度（做过 / 全部，其中“掌握”= 满分且没踩陷阱）</p>';
    rv.domains.forEach((d) => { const pct = d.total ? Math.round((d.done / d.total) * 100) : 0, pm = d.total ? Math.round((d.mastered / d.total) * 100) : 0; h += '<div class="prog-row"><div class="prog-head"><span>' + esc(d.domain) + '</span><span class="txt2">' + d.done + ' / ' + d.total + '　掌握 ' + d.mastered + '</span></div><div class="prog"><i class="done" style="width:' + pct + '%"></i><i class="mastered" style="width:' + pm + '%"></i></div></div>'; });
    if (rv.due.length) h += '<p style="color:var(--txt3);margin:14px 0 4px">该复习的</p><div class="plist">' + rv.due.map((d) => '<div class="it" data-pid="' + d.pid + '"><span class="tt">' + esc(d.title) + '<br><small style="color:var(--orange)">' + esc(d.why) + '</small></span></div>').join('') + '</div>';
    h += '<div class="btnrow"><button class="btn" id="dlg-close">关闭</button></div>';
    dialog(h);
  }

  // 最近用过的器材（存在本机，最新的在前）
  const RECENT_KEY = 'universe.recent';
  function recentTypes() { try { const a = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); return Array.isArray(a) ? a.slice(0, L.RECENT_N) : []; } catch (e) { return []; } }
  function noteRecent(type) {
    const a = [type].concat(recentTypes().filter((x) => x !== type)).slice(0, L.RECENT_N);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(a)); } catch (e) { /* 存不了就算了 */ }
    setTimeout(renderShelf, 0);   // 松手以后再重画器材架（「最近用过」一组跟着变）
  }
  // ---------- 器材架拖放 ----------
  function initShelfDrag() {
    $('#shelfbody').addEventListener('pointerdown', (ev) => {
      const t = ev.target.closest('.tile'); if (!t || t.classList.contains('off')) return;
      const type = t.dataset.type, sx = ev.clientX, sy = ev.clientY; let moved = false;
      const mv = (e) => {
        if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) > L.DRAG_SLOP) { moved = true; ghost = document.createElement('div'); ghost.id = 'ghost'; ghost.innerHTML = t.querySelector('svg').outerHTML; ghost.firstChild.classList.add('ghost-img'); ghost.firstChild.style.width = L.GHOST.w + 'px'; ghost.firstChild.style.height = L.GHOST.h + 'px'; document.body.appendChild(ghost); }
        if (ghost) { ghost.style.left = e.clientX - L.GHOST.x + 'px'; ghost.style.top = e.clientY - L.GHOST.y + 'px'; }
      };
      const up = (e) => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
        if (ghost) { ghost.remove(); ghost = null; }
        const over = document.elementFromPoint(e.clientX, e.clientY);
        // 从器材架拖进台面：添加和放进容器是一个事务（P1：一次撤销回到拖动之前）
        if (moved && over && over.closest('#stagewrap')) { const w = UI.Space.screenToStage(e); noteRecent(type); UI.Intent.run('add', { type, x: w.x - L.ADD_CENTER.x, y: w.y - L.ADD_CENTER.y, ev: e }); }
        else if (!moved) { const w = UI.Space.stageCenter(); const sp = UI.Stage.freeSpot(w.x - L.ADD_CLICK.x, w.y - L.ADD_CLICK.y, type); noteRecent(type); UI.Intent.run('add', { type, x: sp.x, y: sp.y, select: true }); }
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    });
  }

  // 分享台面：把台面编码成一段文字（超过 8 KB 就只能存文件）
  function shareDialog() {
    const enc = U.Share.encode(UI.S.scene);
    if (enc.mode === 'file') { dialog('<h3>分享台面</h3><p>这个台面太大，放不进一段文字。请用菜单里的「保存台面到文件」。</p><div class="btnrow"><button class="btn" id="dlg-close">知道了</button></div>'); return; }
    dialog('<h3>分享台面</h3><p style="color:var(--txt3);margin-top:0">复制下面这段文字，发给同学或老师。</p><textarea id="sharetext" readonly class="ta-long">' + esc(enc.text) + '</textarea>' +
      '<div class="btnrow"><button class="btn pri" id="dlg-copy">复制</button><button class="btn" id="dlg-close">关闭</button></div>');
  }

  // 我来出题：台面就是答案，学生写题目描述和一条目标，系统做出题自检
  function studentDialog() {
    dialog('<h3>我来出题</h3><p style="color:var(--txt2);margin-top:0">先在台面上搭出你的答案，再写一句题目，并说明同学要搭到什么样子。自检会看：你的台面满足目标，空台面不满足。</p>' +
      '<textarea id="st-desc" placeholder="题目描述，例如：用两张数字卡凑出 5" class="ta-desc"></textarea>' +
      '<div class="btnrow"><label>器材 <input id="st-type" value="num" class="in-type"></label><label>端口 <input id="st-port" value="v" class="in-port"></label>' +
      '<select id="st-op">' + ['=', '>', '<', '>=', '<=', '!='].map((o) => '<option>' + o + '</option>').join('') + '</select>' +
      '<input id="st-value" placeholder="5" class="in-value"></div>' +
      '<div id="st-msg" style="display:none;margin:8px 0"></div>' +
      '<div class="btnrow"><button class="btn pri" id="st-check">自检</button><button class="btn" id="dlg-close">关闭</button></div>');
  }

  // 班级看板（老师）：粘贴学生的结果码，一行一个，按题汇总达成率和常踩的坑
  // 示例菜单：列出做好的综合示例，点一个就打开它的结果
  function examplesDialog() {
    const list = U.EXAMPLES || [];
    let h = '<h3>示例</h3><p style="color:var(--txt3);margin-top:0">每个示例是做好的结果：打开就能看到接好的线和读数，也可以动手改。</p><div class="plist ex-list">';
    for (const kind of ['综合', '小示例']) {
      const items = list.filter((e) => (e.kind || '小示例') === kind);
      if (!items.length) continue;
      h += '<div class="grp">' + (kind === '综合' ? '综合示例（很多器材一起用）' : '小示例（几台器材配合）') + '</div>';
      items.forEach((e) => {
        h += '<div class="it ex" data-ex="' + esc(e.id) + '"><span class="tt">' + esc(e.title) + '</span>' + (e.grade ? '<span class="chip">' + e.grade + ' 年级</span>' : '') +
          (e.hook ? '<div class="ex-sub">' + esc(e.hook) + '</div>' : '') + '</div>';
      });
    }
    dialog(h + '</div><div class="btnrow"><button class="btn" id="dlg-close">关闭</button></div>');
  }
  function boardDialog() {
    dialog('<h3>班级看板</h3><p style="color:var(--txt3);margin-top:0">把学生交回的结果码粘贴进来，一行一个。</p>' +
      '<textarea id="cb-codes" placeholder="每行一个结果码" class="ta-codes"></textarea>' +
      '<div class="btnrow"><button class="btn pri" id="cb-go">汇总</button><button class="btn" id="dlg-close">关闭</button></div>' +
      '<div id="cb-out"></div>');
  }
  function boardOut(text) {
    const lines = String(text).split('\n').map((s) => s.trim()).filter(Boolean), files = [], bad = [];
    if (!lines.length) { $('#cb-out').innerHTML = '<div class="empty">先粘贴结果码。</div>'; return; }
    lines.forEach((l, i) => { try { files.push(U.Share.parseResult(l)); } catch (e) { bad.push(i + 1); } });
    let h = '<p>共 ' + files.length + ' 份结果' + (bad.length ? '；第 ' + bad.join('、') + ' 行看不懂，已跳过' : '') + '</p>';
    const sum = U.Share.classSummary(files, U.problems), ids = Object.keys(sum);
    if (!ids.length) h += '<div class="empty">这些结果里没有做过的题。</div>';
    ids.forEach((pid) => {
      const p = U.problemById(pid), s = sum[pid];
      h += '<div class="pcard"><b>' + esc(p.title) + '</b>（' + s.students + ' 人做过）' + p.milestones.map((m) => '<div>' + esc(m.say) + '：' + Math.round(s.rate[m.id] * 100) + '%</div>').join('');
      const tr = Object.keys(s.traps); if (tr.length) h += '<div style="color:var(--txt3)">常踩的坑：' + tr.map((t) => esc(String(t)) + ' × ' + s.traps[t]).join('，') + '</div>';
      h += '</div>';
    });
    $('#cb-out').innerHTML = h;
  }

  // 菜单里“保存台面到文件”后面加一个“导出图片”（PNG，见 js/ui/export.js）
  (function addExportButton() {
    const menu = $('#menu'), save = menu && menu.querySelector('[data-m="save"]');
    if (!save) return;
    const b = document.createElement('button');
    b.dataset.png = '1'; b.textContent = '导出图片（PNG）';
    b.onclick = () => UI.Export.run();
    save.after(b);
  })();

  UI.Panels = { wbDraft, wbTl, wbPaint, renderTop, renderLeft, renderShelf, shelfMaybe, renderInsp, renderClock, shareDialog, studentDialog, boardDialog, boardOut, dialog, closeDialog, examplesDialog, reportHtml, inquiryHtml, wrongDialog, whyDialog, parentDialog, improveDialog, healthDialog, healthOut, reportDialog, authorDialog, initShelfDrag, renderAll() { renderTop(); renderLeft(); renderShelf(); renderInsp(); renderClock(); } };
})(window);
