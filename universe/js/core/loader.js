/* 器材包的按需加载（设计 v2 §1.8）。
 * 包清单 PACK_FILES：包 id → 脚本路径。浏览器里 U.ensurePacks(ids) 只加载还没注册的包；
 * 单文件版（所有脚本已内联）里包已经存在，不会再加载。
 * index.html 目前仍一次性加载全部包（器材数量还不大）；这里提供的是按需加载的机制。 */
(function (G) {
  'use strict';
  const U = G.U;

  // packs:begin
  // 由 tools/gen-manifest.js 生成：packs/ 目录里的每个文件一行。不要手改；增删 packs/ 里的文件后运行 node tools/gen-manifest.js
  U.PACK_FILES = {
    'algebra': 'packs/algebra.js',
    'angle': 'packs/angle.js',
    'anglebench': 'packs/anglebench.js',
    'angletrig': 'packs/angletrig.js',
    'approach': 'packs/approach.js',
    'areabench': 'packs/areabench.js',
    'areamodel': 'packs/areamodel.js',
    'arith': 'packs/arith.js',
    'arithbench': 'packs/arithbench.js',
    'asn': 'packs/asn.js',
    'balancebench': 'packs/balancebench.js',
    'blocksbench': 'packs/blocksbench.js',
    'calbench': 'packs/calbench.js',
    'chancebench': 'packs/chancebench.js',
    'chipbench': 'packs/chipbench.js',
    'circlebench': 'packs/circlebench.js',
    'clockbench': 'packs/clockbench.js',
    'combobench': 'packs/combobench.js',
    'compass': 'packs/compass.js',
    'conjbench': 'packs/conjbench.js',
    'conserve': 'packs/conserve.js',
    'coordbench': 'packs/coordbench.js',
    'coordsx': 'packs/coordsx.js',
    'core': 'packs/core.js',
    'curved': 'packs/curved.js',
    'databench': 'packs/databench.js',
    'decbench': 'packs/decbench.js',
    'deduce': 'packs/deduce.js',
    'digitbench': 'packs/digitbench.js',
    'dirbench': 'packs/dirbench.js',
    'dissect': 'packs/dissect.js',
    'eqstepbench': 'packs/eqstepbench.js',
    'equation': 'packs/equation.js',
    'estbench': 'packs/estbench.js',
    'exprbench': 'packs/exprbench.js',
    'factorbench': 'packs/factorbench.js',
    'fastbench': 'packs/fastbench.js',
    'featbench': 'packs/featbench.js',
    'figure': 'packs/figure.js',
    'findbug': 'packs/findbug.js',
    'fitbench': 'packs/fitbench.js',
    'fmachine': 'packs/fmachine.js',
    'foldbench': 'packs/foldbench.js',
    'fracbench': 'packs/fracbench.js',
    'games': 'packs/games.js',
    'gapbench': 'packs/gapbench.js',
    'gaussbench': 'packs/gaussbench.js',
    'geo': 'packs/geo.js',
    'geoboard': 'packs/geoboard.js',
    'geometry': 'packs/geometry.js',
    'grassbench': 'packs/grassbench.js',
    'gridbench': 'packs/gridbench.js',
    'groupbench': 'packs/groupbench.js',
    'guessrule': 'packs/guessrule.js',
    'invbench': 'packs/invbench.js',
    'jobbench': 'packs/jobbench.js',
    'leverbench': 'packs/leverbench.js',
    'logicbench': 'packs/logicbench.js',
    'makebench': 'packs/makebench.js',
    'meanbench': 'packs/meanbench.js',
    'middle': 'packs/middle.js',
    'time': 'packs/time.js',
    'modclock': 'packs/modclock.js',
    'model': 'packs/model.js',
    'moneybench': 'packs/moneybench.js',
    'mulbench': 'packs/mulbench.js',
    'nth': 'packs/nth.js',
    'numlinebench': 'packs/numlinebench.js',
    'numtheory': 'packs/numtheory.js',
    'optbench': 'packs/optbench.js',
    'optimize': 'packs/optimize.js',
    'pairbench': 'packs/pairbench.js',
    'piece': 'packs/piece.js',
    'pigeonbench': 'packs/pigeonbench.js',
    'pourbench': 'packs/pourbench.js',
    'primeblocks': 'packs/primeblocks.js',
    'proof': 'packs/proof.js',
    'proofbench': 'packs/proofbench.js',
    'proofsort': 'packs/proofsort.js',
    'ptree': 'packs/ptree.js',
    'ratio': 'packs/ratio.js',
    'ratiobench': 'packs/ratiobench.js',
    'relbench': 'packs/relbench.js',
    'ringbench': 'packs/ringbench.js',
    'rulerbench': 'packs/rulerbench.js',
    'scale': 'packs/scale.js',
    'seqbench': 'packs/seqbench.js',
    'workspace': 'packs/workspace.js',
    'shapes': 'packs/shapes.js',
    'solid': 'packs/solid.js',
    'solidbench': 'packs/solidbench.js',
    'solidnet': 'packs/solidnet.js',
    'sortbench': 'packs/sortbench.js',
    'statbench': 'packs/statbench.js',
    'statebench': 'packs/statebench.js',
    'surplusbench': 'packs/surplusbench.js',
    'swapbench': 'packs/swapbench.js',
    'symmetry': 'packs/symmetry.js',
    'systembench': 'packs/systembench.js',
    'tablebench': 'packs/tablebench.js',
    'tapebench': 'packs/tapebench.js',
    'tenframe': 'packs/tenframe.js',
    'termsbench': 'packs/termsbench.js',
    'tilebench': 'packs/tilebench.js',
    'travelbench': 'packs/travelbench.js',
    'treebench': 'packs/treebench.js',
    'tribench': 'packs/tribench.js',
    'turtle': 'packs/turtle.js',
    'twoways': 'packs/twoways.js',
    'variable': 'packs/variable.js',
    'vennbench': 'packs/vennbench.js',
    'vertbench': 'packs/vertbench.js',
    'weighbench': 'packs/weighbench.js',
    'whatif': 'packs/whatif.js',
  };
  // packs:end

  // 返回 { loaded: [已加载的], missing: [清单里没有的] }。只在浏览器里真正插入 <script>
  U.ensurePacks = function (ids) {
    const out = { loaded: [], pending: [], missing: [] };
    for (const id of ids) {
      if (U.packs[id]) continue;                       // 已注册（包括单文件版内联的）
      if (!U.PACK_FILES[id]) { out.missing.push(id); continue; }
      out.pending.push(id);
      if (G.document && G.document.createElement) {
        const s = G.document.createElement('script');
        s.src = U.PACK_FILES[id]; s.async = false;
        G.document.head.appendChild(s);
      }
    }
    return out;
  };

  // 文件清单检查（任务 J）：PACK_FILES、index.html 里 packs/ 下的脚本、packs/ 目录里的文件，三者必须一致。
  // 返回错误文字的数组，空数组 = 一致。tests/run.js 用真实文件检查（不一致则 verify 失败）。
  U.checkPackManifest = function (packFiles, htmlSrcs, dirFiles) {
    const errs = [], files = packFiles || {}, html = htmlSrcs || [], dir = dirFiles || [];
    const listed = new Set(Object.keys(files).map((id) => files[id]));
    const inHtml = new Set(html), inDir = new Set(dir);
    for (const id of Object.keys(files)) {
      if (!inHtml.has(files[id])) errs.push('清单里的包 ' + id + '（' + files[id] + '）没有在 index.html 里加载');
      if (!inDir.has(files[id])) errs.push('清单里的包 ' + id + ' 的文件 ' + files[id] + ' 不存在');
    }
    for (const f of html) if (!listed.has(f)) errs.push('index.html 加载了 ' + f + '，但清单 PACK_FILES 里没有这个包');
    for (const f of dir) if (!listed.has(f)) errs.push('packs 里的 ' + f + ' 没有登记在清单 PACK_FILES 里');
    return errs;
  };

  // 打开问题或分享链接时，算出要加载哪些包：题目 shelf 里的器材类型 + 台面里的器材类型
  U.packsNeeded = function (problem, scene) {
    const types = new Set([...(problem && problem.shelf || []), ...Object.values((scene && scene.entities) || {}).map((e) => e.type)]);
    const want = new Set();
    for (const t of types) { const d = U.types[t]; if (d && d.pack) want.add(d.pack); }
    return [...want];
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
