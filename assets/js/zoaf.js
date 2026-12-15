/* ZOAF 项目页的交互图表（对应 arXiv:2606.02869 v2）。表格数值取自论文；消融图中间点由论文矢量图读取；第一个小工具是玩具演示。 */
(function () {
  'use strict';
  var PP = window.PP, svg = PP.svg, text = PP.text;
  var css = getComputedStyle(document.documentElement);
  function v(n) { return css.getPropertyValue(n).trim(); }
  var C = { ours: v('--s-ours'), sel: v('--s-mezo'), ink: v('--ink'), text: v('--text'), muted: v('--muted'), faint: v('--faint'),
            line: v('--line'), soft: v('--line-soft'), surface: '#ffffff', gold: '#e2a33b', rose: '#b5545c' };
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }
  function width(el, max) { return Math.max(290, Math.min(max || 760, Math.round(el.clientWidth || max || 760))); }
  var renders = [];
  function onResize(fn) { renders.push(fn); }
  var rt = 0, lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    if (Math.abs(window.innerWidth - lastW) < 8) return; lastW = window.innerWidth;
    clearTimeout(rt); rt = setTimeout(function () { renders.forEach(function (f) { f(); }); }, 150);
  });
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function hoverTip(s, W, node, x, y, title, rows, tip) {
    node.addEventListener('pointermove', function () { var b = s.getBoundingClientRect(), k = b.width / W; tip.show(x * k, (y - 10) * k, title, rows); });
    node.addEventListener('pointerleave', function () { tip.hide(); });
  }
  function mul(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function gs(r) { var u = 0, w = 0; while (u === 0) u = r(); while (w === 0) w = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * w); }
  var METHODS = ['ZOAF', 'CMA-ES', 'tSS-BO', 'TuRBO', 'COBYLA', 'DNN-Opt'];
  var MCOL = { 'ZOAF': C.ours, 'CMA-ES': '#cf8c4a', 'tSS-BO': '#2a8a6b', 'TuRBO': '#c4a03a', 'COBYLA': '#b0577a', 'DNN-Opt': '#8a63b8', 'AutoCkt': '#9aa6b6' };

  /* =====================================================================
     1) 玩具：ZOAF 的一步（共享探针 → 线性化 → 信赖域 LP → 接受/拒绝）
     ===================================================================== */
  (function stepToy() {
    var host = document.getElementById('chart-step'); if (!host) return;
    var A = 0.85, B = 0.8, K = 3.0;
    function curveA(x1) { return A * Math.exp(-K * x1) + 0.1; }
    function curveB(x2) { return B * Math.exp(-K * x2) + 0.1; }
    function F(x) { return [(x[0] + x[1]) / 2, x[1] - curveA(x[0]), x[0] - curveB(x[1])]; }
    function viol(f) { return Math.max(0, -f[1]) + Math.max(0, -f[2]); }
    function better(fa, fb) { var va = viol(fa), vb = viol(fb); if (va === 0 && vb === 0) return fa[0] < fb[0]; if (va === 0) return true; if (vb === 0) return false; return va < vb; }
    function halton(i, b) { var f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }
    function clip(t) { return Math.min(1, Math.max(0, t)); }
    var OPT = (function () { var bx = null; for (var i = 0; i <= 500; i++) { var x2 = 0.25 + 0.3 * i / 500, x1 = Math.max(curveB(x2), 0); if (x2 - curveA(x1) >= 0) { var c = (x1 + x2) / 2; if (!bx || c < bx[2]) bx = [x1, x2, c]; } } return bx; })();
    /* 预先算好整条轨迹 */
    function simulate(mode) {
      var r = mul(7), pool = [];
      for (var i = 7; i <= 12; i++) { var p = [0.05 + 0.9 * halton(i, 2), 0.05 + 0.9 * halton(i, 3)]; pool.push({ x: p, f: F(p) }); }
      var best = pool[0]; pool.forEach(function (p) { if (better(p.f, best.f)) best = p; });
      var x = best.x.slice(), fx = best.f, eta = 0.1, sims = pool.length, steps = [];
      for (var it = 0; it < 18; it++) {
        var mu = Math.max(1e-3, Math.min(0.05, eta)), U = [], D = [], probes = [];
        for (var k = 0; k < 2; k++) {
          var g = [gs(r), gs(r)], n = Math.hypot(g[0], g[1]), u = [g[0] / n, g[1] / n], xp = [clip(x[0] + mu * u[0]), clip(x[1] + mu * u[1])];
          var h = Math.hypot(xp[0] - x[0], xp[1] - x[1]), fp = F(xp); sims++;
          probes.push(xp); U.push([(xp[0] - x[0]) / h, (xp[1] - x[1]) / h]); D.push(fp.map(function (vv, j) { return (vv - fx[j]) / h; }));
        }
        var a = U[0], b = U[1], det = a[0] * b[1] - a[1] * b[0];
        var J = [0, 1, 2].map(function (j) { var d0 = D[0][j], d1 = D[1][j]; return [(d0 * b[1] - d1 * a[1]) / det, (d1 * a[0] - d0 * b[0]) / det]; });
        var kap = 0.03 * Math.min(1, eta / 0.1), dl = null;
        if (mode === 'zoaf') {
          var bv = 1e9;
          for (var i2 = 0; i2 <= 60; i2++) for (var j2 = 0; j2 <= 60; j2++) {
            var d = [-eta + 2 * eta * i2 / 60, -eta + 2 * eta * j2 / 60];
            if (x[0] + d[0] < 0 || x[0] + d[0] > 1 || x[1] + d[1] < 0 || x[1] + d[1] > 1) continue;
            var val = J[0][0] * d[0] + J[0][1] * d[1];
            for (var q = 1; q < 3; q++) val += 20 * Math.max(0, kap - (fx[q] + J[q][0] * d[0] + J[q][1] * d[1]));
            if (val < bv) { bv = val; dl = d; }
          }
        } else {
          var phx = fx[0] + 5 * viol(fx), dd = [];
          for (var k2 = 0; k2 < 2; k2++) { var f2 = [fx[0] + D[k2][0] * mu, fx[1] + D[k2][1] * mu, fx[2] + D[k2][2] * mu]; dd.push(((f2[0] + 5 * viol(f2)) - phx) / mu); }
          var gp = [(dd[0] * b[1] - dd[1] * a[1]) / det, (dd[1] * a[0] - dd[0] * b[0]) / det], m = Math.max(Math.abs(gp[0]), Math.abs(gp[1])) || 1;
          dl = [-eta * gp[0] / m, -eta * gp[1] / m];
        }
        var xc = [clip(x[0] + dl[0]), clip(x[1] + dl[1])], fc = F(xc); sims++;
        var acc = better(fc, fx), etaN = acc ? Math.min(0.3, eta * 1.25) : eta * 0.5;
        steps.push({ x: x.slice(), fx: fx, eta: eta, kap: kap, probes: probes, J: J, xc: xc, fc: fc, acc: acc, etaN: etaN, sims: sims });
        if (acc) { x = xc; fx = fc; } eta = etaN;
      }
      return { pool: pool, start: best, steps: steps };
    }
    var RUN = { zoaf: simulate('zoaf'), pen: simulate('pen') };
    var mode = 'zoaf', pos = 0, playing = false, timer = 0, PH = ['probe', 'lp', 'eval'];
    /* pos：0 = 热启动；之后每三步为一轮（探针、LP、仿真） */
    function maxPos() { return 1 + RUN[mode].steps.length * 3 - 1; }
    var capEl = document.getElementById('step-cap'), st = { sims: document.getElementById('st-sims'), pow: document.getElementById('st-pow'), feas: document.getElementById('st-feas'), eta: document.getElementById('st-eta') };
    function render() {
      clear(host);
      var R = RUN[mode], Wd = Math.min(520, width(host, 520)), H = Wd, m = 28, P = Wd - 2 * m;
      var s = svg('svg', { viewBox: '0 0 ' + Wd + ' ' + H, role: 'img', 'aria-label': 'ZOAF steps on a toy design space' }, host);
      var X = function (t) { return m + t * P; }, Y = function (t) { return H - m - t * P; };
      svg('rect', { x: m, y: m, width: P, height: P, fill: '#fbfcfe', stroke: C.line }, s);
      /* 不可行区域 */
      var pa = 'M' + X(0) + ',' + Y(0); for (var i = 0; i <= 60; i++) { var t = i / 60; pa += 'L' + X(t).toFixed(1) + ',' + Y(Math.min(1, curveA(t))).toFixed(1); } pa += 'L' + X(1) + ',' + Y(0) + 'Z';
      var pb = 'M' + X(0) + ',' + Y(0); for (var j = 0; j <= 60; j++) { var t2 = j / 60; pb += 'L' + X(Math.min(1, curveB(t2))).toFixed(1) + ',' + Y(t2).toFixed(1); } pb += 'L' + X(0) + ',' + Y(1) + 'Z';
      svg('path', { d: pa, fill: C.rose, 'fill-opacity': .08 }, s); svg('path', { d: pb, fill: C.rose, 'fill-opacity': .08 }, s);
      /* 等功耗线 */
      for (var k = 1; k <= 9; k++) { var cst = k * 0.2; if (cst >= 2) break; var x0 = Math.max(0, cst - 1), x1 = Math.min(1, cst); svg('line', { x1: X(x0), y1: Y(cst - x0), x2: X(x1), y2: Y(cst - x1), stroke: C.line, 'stroke-width': 1 }, s); }
      text(s, X(1) - 4, Y(1) + 14, 'higher power ↗', { 'text-anchor': 'end', 'font-size': 10.5, fill: C.muted });
      /* 规格边界 */
      var la = '', lb = '';
      for (var q = 0; q <= 80; q++) { var tt = q / 80; la += (q ? 'L' : 'M') + X(tt).toFixed(1) + ',' + Y(Math.min(1, curveA(tt))).toFixed(1); lb += (q ? 'L' : 'M') + X(Math.min(1, curveB(tt))).toFixed(1) + ',' + Y(tt).toFixed(1); }
      svg('path', { d: la, fill: 'none', stroke: C.rose, 'stroke-width': 1.6 }, s); svg('path', { d: lb, fill: 'none', stroke: C.rose, 'stroke-width': 1.6 }, s);
      text(s, X(0.86), Y(curveA(0.86)) + 14, 'spec A', { 'font-size': 11, fill: C.rose, 'text-anchor': 'middle' });
      text(s, X(curveB(0.88)) + 8, Y(0.88), 'spec B', { 'font-size': 11, fill: C.rose });
      text(s, X(0.5), H - 8, 'parameter 1', { 'text-anchor': 'middle', 'font-size': 10.5, fill: C.muted });
      text(s, 11, Y(0.5), 'parameter 2', { 'text-anchor': 'middle', 'font-size': 10.5, fill: C.muted, transform: 'rotate(-90 11 ' + Y(0.5) + ')' });
      /* Sobol 热启动点 */
      R.pool.forEach(function (p) { svg('rect', { x: X(p.x[0]) - 4, y: Y(p.x[1]) - 4, width: 8, height: 8, fill: '#fff', stroke: C.faint, 'stroke-width': 1.4 }, s); });
      /* 已走过的路径 */
      var nDone = pos === 0 ? 0 : Math.floor((pos - 1) / 3), ph = pos === 0 ? 'warm' : PH[(pos - 1) % 3];
      var path = [R.start.x];
      for (var a = 0; a < nDone; a++) if (R.steps[a].acc) path.push(R.steps[a].xc);
      if (ph === 'eval' && R.steps[nDone].acc) path.push(R.steps[nDone].xc);
      if (path.length > 1) svg('path', { d: path.map(function (p, i3) { return (i3 ? 'L' : 'M') + X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1); }).join(''), fill: 'none', stroke: C.ours, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, s);
      path.slice(0, -1).forEach(function (p) { svg('circle', { cx: X(p[0]), cy: Y(p[1]), r: 2.6, fill: C.ours }, s); });
      /* 最优可行点 ★ */
      star(s, X(OPT[0]), Y(OPT[1]), 8);
      var cur = ph === 'eval' && R.steps[nDone].acc ? R.steps[nDone].xc : (nDone < R.steps.length ? R.steps[nDone].x : path[path.length - 1]);
      if (pos > 0) {
        var S = R.steps[nDone];
        /* 信赖域 */
        var e = S.eta;
        svg('rect', { x: X(S.x[0] - e), y: Y(S.x[1] + e), width: 2 * e * P, height: 2 * e * P, fill: 'none', stroke: C.ink, 'stroke-opacity': .55, 'stroke-width': 1.1, 'stroke-dasharray': '4 3' }, s);
        S.probes.forEach(function (pp) { svg('line', { x1: X(S.x[0]), y1: Y(S.x[1]), x2: X(pp[0]), y2: Y(pp[1]), stroke: C.sel, 'stroke-width': 1.2 }, s); svg('circle', { cx: X(pp[0]), cy: Y(pp[1]), r: 3.4, fill: C.sel }, s); });
        if (ph !== 'probe' && mode === 'zoaf') {
          /* 线性化的规格边界：s_i + J_i Δ = κ，限制在信赖域内 */
          [1, 2].forEach(function (qq) {
            var seg = lineInBox(S.J[qq], S.kap - S.fx[qq], e); if (!seg) return;
            svg('line', { x1: X(S.x[0] + seg[0][0]), y1: Y(S.x[1] + seg[0][1]), x2: X(S.x[0] + seg[1][0]), y2: Y(S.x[1] + seg[1][1]), stroke: C.rose, 'stroke-width': 1.4, 'stroke-dasharray': '5 3' }, s);
          });
        }
        if (ph !== 'probe') {
          svg('line', { x1: X(S.x[0]), y1: Y(S.x[1]), x2: X(S.xc[0]), y2: Y(S.xc[1]), stroke: C.ink, 'stroke-width': 1.5, 'marker-end': 'url(#zarr)' }, s);
          if (ph === 'eval' && !S.acc) { var cx = X(S.xc[0]), cy = Y(S.xc[1]); svg('path', { d: 'M' + (cx - 4) + ',' + (cy - 4) + 'L' + (cx + 4) + ',' + (cy + 4) + 'M' + (cx + 4) + ',' + (cy - 4) + 'L' + (cx - 4) + ',' + (cy + 4), stroke: C.rose, 'stroke-width': 2 }, s); }
        }
      }
      var defs = svg('defs', {}, s), mk = svg('marker', { id: 'zarr', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, defs);
      svg('path', { d: 'M0,0L10,5L0,10Z', fill: C.ink }, mk);
      svg('circle', { cx: X(cur[0]), cy: Y(cur[1]), r: 5.5, fill: C.ours, stroke: '#fff', 'stroke-width': 1.6 }, s);
      /* 读数与说明 */
      var Sx = pos === 0 ? null : R.steps[nDone], fcur = F(cur);
      st.sims.textContent = pos === 0 ? R.pool.length : (ph === 'probe' ? Sx.sims - 1 : Sx.sims - (ph === 'lp' ? 1 : 0));
      st.pow.textContent = fcur[0].toFixed(3) + (mode === 'zoaf' ? '' : '');
      st.feas.textContent = viol(fcur) === 0 ? 'both ✓' : (fcur[1] < 0 ? 'A ✗ ' : '') + (fcur[2] < 0 ? 'B ✗' : '');
      var ev = pos === 0 ? 0.1 : (ph === 'eval' ? Sx.etaN : Sx.eta); st.eta.textContent = ev < 0.001 ? ev.toExponential(0) : ev.toFixed(3);
      var cap;
      if (ph === 'warm') cap = 'Warm start: six quasi-random designs are simulated, and the best feasible one becomes the starting point. Optimal power for this toy: ' + OPT[2].toFixed(3) + ' (star).';
      else if (ph === 'probe') cap = 'Probe: two simulations along random directions. Each returns power and both spec margins, so the same probes give the gradient of all three outputs.';
      else if (ph === 'lp') cap = mode === 'zoaf' ? 'LP: inside the trust region, move to the lowest linearized power while each linearized spec (dashed red) keeps a margin κ = ' + Sx.kap.toFixed(3) + '.' : 'Step: follow the estimated gradient of a single penalized scalar, power + λ·violation, to the edge of the trust region. The individual specs are not visible to the step.';
      else cap = Sx.acc ? 'Simulate the candidate: it is feasible with lower power, so it is accepted and the trust region grows to η = ' + Sx.etaN.toFixed(3) + '.' : 'Simulate the candidate: it is worse than the current design, so it is undone and the trust region shrinks to η = ' + (Sx.etaN < 0.001 ? Sx.etaN.toExponential(0) : Sx.etaN.toFixed(3)) + '.';
      if (pos === maxPos()) cap += mode === 'zoaf' ? ' After ' + Sx.sims + ' simulations ZOAF sits at the intersection of both spec boundaries, within ' + ((fcur[0] / OPT[2] - 1) * 100).toFixed(1) + '% of the optimum.' : ' After ' + Sx.sims + ' simulations the penalized method is stuck on one boundary at ' + ((fcur[0] / OPT[2] - 1) * 100).toFixed(0) + '% above the optimum.';
      capEl.textContent = cap;
    }
    function star(s, x, y, r) { var d = ''; for (var k = 0; k < 10; k++) { var a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; d += (k ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(1) + ',' + (y + rr * Math.sin(a)).toFixed(1); } svg('path', { d: d + 'Z', fill: C.gold, stroke: '#fff', 'stroke-width': 1 }, s); }
    function lineInBox(a, b, e) {
      /* a·Δ = b 与 [-e,e]² 的交点 */
      var pts = [];
      [[-e, null], [e, null], [null, -e], [null, e]].forEach(function (c) {
        if (c[0] !== null && Math.abs(a[1]) > 1e-12) { var y = (b - a[0] * c[0]) / a[1]; if (y >= -e - 1e-12 && y <= e + 1e-12) pts.push([c[0], y]); }
        if (c[1] !== null && Math.abs(a[0]) > 1e-12) { var x = (b - a[1] * c[1]) / a[0]; if (x >= -e - 1e-12 && x <= e + 1e-12) pts.push([x, c[1]]); }
      });
      return pts.length >= 2 ? [pts[0], pts[1]] : null;
    }
    function step() { if (pos < maxPos()) { pos++; render(); } else stop(); }
    function stop() { playing = false; clearTimeout(timer); document.getElementById('step-play').textContent = pos >= maxPos() ? 'Replay' : 'Play'; }
    function loop() { if (!playing) return; step(); if (pos >= maxPos()) { stop(); return; } timer = setTimeout(loop, PP.reduceMotion ? 0 : 520); }
    document.getElementById('step-one').addEventListener('click', function () { stop(); step(); });
    document.getElementById('step-reset').addEventListener('click', function () { stop(); pos = 0; render(); });
    document.getElementById('step-play').addEventListener('click', function () {
      if (playing) { stop(); return; }
      if (pos >= maxPos()) pos = 0;
      playing = true; this.textContent = 'Pause'; loop();
    });
    PP.segmented(document.getElementById('seg-step'), function (k) { mode = k; stop(); pos = 0; render(); });
    render(); onResize(render);
  })();

  /* =====================================================================
     2) 八个电路：可行次数 / 到可行解的仿真次数 / 平均功耗（论文表 III、IV）
     ===================================================================== */
  (function suite() {
    var host = document.getElementById('chart-suite'); if (!host) return;
    var CIR = [['Op-amp', 13, 'µW'], ['LNA', 15, 'mW'], ['CM-OTA', 17, 'µW'], ['FC-OTA', 18, 'µW'], ['SMC', 23, 'µW'], ['TCFC', 24, 'µW'], ['2-stage LNA', 26, 'mW'], ['DFCFC2-pd', 69, 'µW']];
    var SUCC = {
      'ZOAF': [[10, 84], [10, 408], [10, 94], [10, 122], [9, 204], [10, 65], [10, 306], [10, 278]],
      'CMA-ES': [[10, 379], [5, 2238], [10, 544], [10, 835], [7, 405], [9, 280], [9, 928], [5, 1997]],
      'tSS-BO': [[10, 131], [1, 505], [10, 142], [10, 190], [9, 176], [8, 109], [7, 365], [7, 400]],
      'TuRBO': [[10, 160], [0, null], [10, 189], [10, 337], [10, 194], [10, 112], [10, 277], [10, 430]],
      'COBYLA': [[10, 157], [2, 520], [10, 379], [10, 794], [0, null], [4, 1687], [0, null], [0, null]],
      'DNN-Opt': [[2, 550], [0, null], [9, 758], [2, 1231], [0, null], [10, 169], [6, 848], [1, 569]]
    };
    var POW = {
      'ZOAF': [197.7, 7.8, 272.81, 280.7, 22.7, 62.3, 5.4, 48.7],
      'CMA-ES': [254.5, 9.0, 289.3, 313.0, 26.4, 63.9, 5.5, 534.4],
      'tSS-BO': [250.3, 9.9, 299.7, 351.2, 40.5, 66.3, 8.1, 57.4],
      'TuRBO': [249.2, null, 306.0, 346.5, 52.0, 67.0, 6.8, 60.8],
      'COBYLA': [202.7, 17.1, 272.84, 295.7, null, 66.6, null, null],
      'DNN-Opt': [307.9, null, 311.4, 354.1, null, 67.7, 10.5, 83.9]
    };
    var SUB = {
      succ: 'Runs out of 10 that reach a design meeting every specification. The top row is ZOAF’s count.',
      sims: 'Mean simulations to the first feasible design over successful runs (log scale, lower is better). The top row marks where ZOAF is fastest.',
      power: 'Mean final power of each method divided by ZOAF’s (log scale, 1 = ZOAF, higher is worse). The top row is ZOAF’s reduction against the best baseline on that circuit.'
    };
    var key = 'succ';
    var leg = document.getElementById('suite-legend');
    METHODS.forEach(function (k) { var sp = el('span'), i = el('i'); i.style.background = MCOL[k]; sp.appendChild(i); sp.appendChild(document.createTextNode(k === 'ZOAF' ? 'ZOAF (ours)' : k)); leg.appendChild(sp); });
    function render() {
      clear(host); document.getElementById('suite-sub').textContent = SUB[key];
      var W = width(host, 760), narrow = W < 560, H = 330, m = { l: 44, r: 8, t: 38, b: narrow ? 40 : 34 };
      var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Comparison on eight circuits' }, host), tip = PP.tooltip(host);
      var n = CIR.length, cw = (W - m.l - m.r) / n, Y, ticks, fmt;
      if (key === 'succ') { Y = function (v2) { return H - m.b - v2 / 10 * (H - m.t - m.b); }; ticks = [0, 2, 4, 6, 8, 10]; fmt = String; }
      else if (key === 'sims') { var lo = Math.log10(40), hi = Math.log10(3000); Y = function (v2) { return H - m.b - (Math.log10(v2) - lo) / (hi - lo) * (H - m.t - m.b); }; ticks = [50, 100, 300, 1000, 3000]; fmt = String; }
      else { var lo2 = 0, hi2 = Math.log10(12); Y = function (v2) { return H - m.b - (Math.log10(v2) - lo2) / (hi2 - lo2) * (H - m.t - m.b); }; ticks = [1, 1.5, 2, 3, 5, 10]; fmt = function (t) { return t + '×'; }; }
      ticks.forEach(function (t) { svg('line', { x1: m.l, x2: W - m.r, y1: Y(t), y2: Y(t), stroke: t === 1 && key === 'power' ? C.line : C.soft }, s); text(s, m.l - 8, Y(t) + 4, fmt(t), { 'text-anchor': 'end', 'font-size': 10.5, fill: C.muted }); });
      var dx = Math.min(8, cw / 9);
      CIR.forEach(function (c, j) {
        var cx = m.l + cw * (j + .5), g = svg('g', {}, s), rows = [], top = '';
        svg('rect', { x: cx - cw / 2 + 2, y: m.t - 6, width: cw - 4, height: H - m.t - m.b + 6, rx: 6, fill: 'transparent' }, g);
        METHODS.slice().reverse().forEach(function (k, idx) {
          var off = k === 'ZOAF' ? 0 : (METHODS.indexOf(k) - 3) * dx, ours = k === 'ZOAF', val, ok = true;
          if (key === 'succ') val = SUCC[k][j][0];
          else if (key === 'sims') { val = SUCC[k][j][1]; ok = val !== null; }
          else { val = POW[k][j] === null ? null : POW[k][j] / POW['ZOAF'][j]; ok = val !== null; }
          if (!ok) { var yy = H - m.b - 6; svg('path', { d: 'M' + (cx + off - 3) + ',' + (yy - 3) + 'L' + (cx + off + 3) + ',' + (yy + 3) + 'M' + (cx + off + 3) + ',' + (yy - 3) + 'L' + (cx + off - 3) + ',' + (yy + 3), stroke: MCOL[k], 'stroke-width': 1.6 }, g); }
          else svg('circle', { cx: cx + off, cy: Y(val), r: ours ? 6 : 4.4, fill: MCOL[k], stroke: '#fff', 'stroke-width': 1.5 }, g);
        });
        METHODS.forEach(function (k) {
          var sc = SUCC[k][j], pw = POW[k][j];
          rows.push({ color: MCOL[k], value: key === 'succ' ? sc[0] + ' / 10' : key === 'sims' ? (sc[1] === null ? 'no feasible run' : sc[1] + ' sims') : (pw === null ? 'no feasible run' : pw + ' ' + c[2]), label: k });
        });
        if (key === 'succ') top = SUCC['ZOAF'][j][0] + '/10';
        else if (key === 'sims') { var bestK = METHODS.reduce(function (a, k) { var v2 = SUCC[k][j][1]; return v2 !== null && (a === null || v2 < SUCC[a][j][1]) ? k : a; }, null); top = bestK === 'ZOAF' ? 'fastest' : ''; }
        else { var bb = null; METHODS.forEach(function (k) { if (k !== 'ZOAF' && POW[k][j] !== null && (bb === null || POW[k][j] < bb)) bb = POW[k][j]; }); top = '−' + ((1 - POW['ZOAF'][j] / bb) * 100).toFixed(bb - POW['ZOAF'][j] < 0.05 * bb && (1 - POW['ZOAF'][j] / bb) * 100 < 1 ? 2 : 0) + '%'; }
        text(g, cx, 16, top, { 'text-anchor': 'middle', 'font-size': narrow ? 10.5 : 12, 'font-weight': 700, fill: C.ours, 'font-variant-numeric': 'tabular-nums' });
        var lab = c[0];
        if (narrow) { var NL = [['Op-', 'amp'], ['LNA', ''], ['CM-', 'OTA'], ['FC-', 'OTA'], ['SMC', ''], ['TCFC', ''], ['2-st.', 'LNA'], ['DFC-', 'FC2']][j]; text(g, cx, H - m.b + 15, NL[0], { 'text-anchor': 'middle', 'font-size': 10, fill: C.text }); if (NL[1]) text(g, cx, H - m.b + 28, NL[1], { 'text-anchor': 'middle', 'font-size': 10, fill: C.text }); }
        else { text(g, cx, H - m.b + 16, lab, { 'text-anchor': 'middle', 'font-size': 11.5, fill: C.text }); text(g, cx, H - m.b + 29, 'd = ' + c[1], { 'text-anchor': 'middle', 'font-size': 10, fill: C.muted }); }
        hoverTip(s, W, g, cx, m.t + 20, c[0] + ' · d = ' + c[1], rows, tip);
      });
    }
    PP.segmented(document.getElementById('seg-suite'), function (k) { key = k; render(); });
    render(); onResize(render);
  })();

  /* =====================================================================
     3) 逐步消融（论文图 4；首尾数值见正文，中间点由矢量图读取）
     ===================================================================== */
  (function ablate() {
    var host = document.getElementById('chart-ablate'); if (!host) return;
    var PTS = [
      { name: 'Basic ZO', p: 284.8, s: 531, ok: 59, cap: 'Basic ZO follows the estimated gradient of one penalized merit: 59 of 80 runs feasible, 531 simulations to feasibility and 284.8 µW on average.' },
      { name: '+ LP step', p: 265, s: 249, ok: 61, cap: 'Replacing the gradient step with the multi-output trust-region LP, which sees each specification gradient, reaches feasibility about twice as fast; on FC-OTA it needs up to 4.3× fewer simulations.' },
      { name: '+ margin κ', p: 204, s: 279, ok: 64, cap: 'Demanding a margin κ on each linearized spec cuts the final power, from 120.8 to 76.8 µW on SMC and from 106.3 to 68.3 µW on TCFC.' },
      { name: '+ lifting', p: 215, s: 211, ok: 69, cap: 'Lifting worst-case specs into one constraint per frequency point or device removes the max/min kinks; the 2-stage LNA now succeeds in all ten runs.' },
      { name: '+ RGE→CGE switch', p: 176, s: 181, ok: 80, cap: 'The adaptive RGE→CGE switch and the high-dimensional mode bring the success count to 80 of 80, including all ten runs on the LNA, where basic ZO never found a feasible design.' },
      { name: 'ZOAF', p: 147.5, s: 141, ok: 79, cap: 'Iterated-local-search restarts complete ZOAF: mean power 147.5 µW and 141 simulations to feasibility. Power drops from 140.4 to 48.7 µW on DFCFC2-pd and from 64.0 to 22.7 µW on SMC.' }
    ];
    var shown = 1;
    function render() {
      clear(host);
      var W = width(host, 760), narrow = W < 560, H = narrow ? 300 : 330, m = { l: 48, r: 16, t: 14, b: 40 };
      var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Progressive ablation' }, host), tip = PP.tooltip(host);
      var X = function (p) { return m.l + (p - 120) / (310 - 120) * (W - m.l - m.r); }, Y = function (v2) { return H - m.b - (v2 - 80) / (580 - 80) * (H - m.t - m.b); };
      [150, 200, 250, 300].forEach(function (t) { svg('line', { x1: X(t), x2: X(t), y1: m.t, y2: H - m.b, stroke: C.soft }, s); text(s, X(t), H - m.b + 16, t, { 'text-anchor': 'middle', 'font-size': 10.5, fill: C.muted }); });
      [100, 200, 300, 400, 500].forEach(function (t) { svg('line', { x1: m.l, x2: W - m.r, y1: Y(t), y2: Y(t), stroke: C.soft }, s); text(s, m.l - 8, Y(t) + 4, t, { 'text-anchor': 'end', 'font-size': 10.5, fill: C.muted }); });
      text(s, W - m.r, H - 6, 'mean final power (µW) →', { 'text-anchor': 'end', 'font-size': 10.5, fill: C.muted });
      text(s, 12, m.t + 4, 'sims to feasible', { 'font-size': 10.5, fill: C.muted, transform: 'rotate(-90 12 ' + (m.t + 4) + ')', 'text-anchor': 'end' });
      var defs = svg('defs', {}, s), mk = svg('marker', { id: 'aarr', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }, defs);
      svg('path', { d: 'M0,0L10,5L0,10Z', fill: '#9db8dc' }, mk);
      for (var i = 1; i < shown; i++) {
        var a = PTS[i - 1], b = PTS[i], ax = X(a.p), ay = Y(a.s), bx = X(b.p), by = Y(b.s), L = Math.hypot(bx - ax, by - ay), k1 = 9 / L, k2 = (L - 10) / L;
        svg('line', { x1: ax + (bx - ax) * k1, y1: ay + (by - ay) * k1, x2: ax + (bx - ax) * k2, y2: ay + (by - ay) * k2, stroke: '#9db8dc', 'stroke-width': 1.8, 'marker-end': 'url(#aarr)' }, s);
      }
      PTS.slice(0, shown).forEach(function (q, i2) {
        var last = i2 === PTS.length - 1, curr = i2 === shown - 1, g = svg('g', {}, s);
        if (i2 === 0) svg('circle', { cx: X(q.p), cy: Y(q.s), r: 7, fill: '#fff', stroke: C.ours, 'stroke-width': 2.2 }, g);
        else svg('circle', { cx: X(q.p), cy: Y(q.s), r: last ? 9 : 6, fill: last ? C.ours : '#8fb0d6' }, g);
        var right = X(q.p) < W * 0.62 || q.name === '+ LP step', lx = right ? X(q.p) + 13 : X(q.p) - 13;
        var dy = { 'Basic ZO': 4, '+ LP step': 5, '+ margin κ': -12, '+ lifting': 4, '+ RGE→CGE switch': 20, 'ZOAF': 22 }[q.name];
        text(g, lx, Y(q.s) + dy, q.name + ' (' + q.ok + '/80)', { 'font-size': narrow ? 10.5 : 12, fill: curr ? C.ink : C.muted, 'font-weight': last || curr ? 700 : 400, 'text-anchor': right ? 'start' : 'end', stroke: '#fff', 'stroke-width': 3, 'paint-order': 'stroke' });
        svg('circle', { cx: X(q.p), cy: Y(q.s), r: 14, fill: 'transparent' }, g);
        hoverTip(s, W, g, X(q.p), Y(q.s), q.name, [{ color: C.ours, value: q.p + ' µW', label: 'mean final power' }, { color: '#9db8dc', value: String(q.s), label: 'sims to first feasible' }, { color: C.faint, value: q.ok + ' / 80', label: 'feasible runs' }], tip);
      });
      document.getElementById('abl-cap').textContent = PTS[shown - 1].cap;
      document.getElementById('abl-next').disabled = shown >= PTS.length;
    }
    document.getElementById('abl-next').addEventListener('click', function () { if (shown < PTS.length) { shown++; render(); } });
    document.getElementById('abl-reset').addEventListener('click', function () { shown = 1; render(); });
    render(); onResize(render);
  })();

  /* =====================================================================
     4) 其他目标（论文表 VI）与运行时间（表 V）
     ===================================================================== */
  (function objectives() {
    var host = document.getElementById('table-obj'); if (!host) return;
    var T = [
      { task: 'TCFC (d = 24): UGBW (MHz) ↑', hi: true, rows: [['ZOAF', 10, 136, 7.93], ['CMA-ES', 10, 919, 8.30], ['tSS-BO', 8, 175, 5.15], ['TuRBO', 10, 231, 4.36]], dec: 2 },
      { task: '2-stage LNA (d = 26): inductor area (mm²) ↓', hi: false, rows: [['ZOAF', 9, 351, 0.0194], ['CMA-ES', 10, 1788, 0.0325], ['tSS-BO', 7, 427, 0.0448], ['TuRBO', 10, 362, 0.0380]], dec: 4 },
      { task: 'DFCFC2-pd (d = 69): FoM_S (MHz·pF/mW) ↑', hi: true, rows: [['ZOAF', 10, 355, 4331], ['CMA-ES', 3, 2392, 1511], ['tSS-BO', 7, 381, 4588], ['TuRBO', 10, 390, 3995]], dec: 0 }
    ];
    var t = el('table', 'pp-table pp-table--cs'), th = el('thead'), tr = el('tr');
    ['Method', 'Feasible runs', 'Sims to feasible', 'Objective'].forEach(function (h) { tr.appendChild(el('th', null, h)); });
    th.appendChild(tr); t.appendChild(th);
    var tb = el('tbody');
    T.forEach(function (g) {
      var hr = el('tr', 'grp'), hc = el('td', 'grp-label', g.task); hc.colSpan = 4; hc.style.textAlign = 'left'; hc.style.width = 'auto'; hc.style.textTransform = 'none'; hc.style.letterSpacing = '0'; hc.style.fontSize = '.8rem'; hr.appendChild(hc); tb.appendChild(hr);
      var bS = Math.max.apply(null, g.rows.map(function (r) { return r[1]; })), bM = Math.min.apply(null, g.rows.map(function (r) { return r[2]; })), objs = g.rows.map(function (r) { return r[3]; }), bO = g.hi ? Math.max.apply(null, objs) : Math.min.apply(null, objs);
      g.rows.forEach(function (r) {
        var row = el('tr', r[0] === 'ZOAF' ? 'ours' : null);
        row.appendChild(el('td', 'm', r[0] === 'ZOAF' ? 'ZOAF (ours)' : r[0]));
        row.appendChild(el('td', r[1] === bS ? 'best' : null, r[1] + ' / 10'));
        row.appendChild(el('td', r[2] === bM ? 'best' : null, String(r[2])));
        row.appendChild(el('td', r[3] === bO ? 'best' : null, r[3].toFixed(g.dec)));
        tb.appendChild(row);
      });
    });
    t.appendChild(tb); host.appendChild(t);
  })();
  (function runtime() {
    var host = document.getElementById('chart-runtime'); if (!host) return;
    var R = [['ZOAF', 39], ['CMA-ES', 38], ['COBYLA', 38], ['AutoCkt', 39], ['tSS-BO', 103], ['DNN-Opt', 146], ['TuRBO', 410]];
    function render() {
      clear(host);
      var W = width(host, 760), narrow = W < 560, H = 240, m = { l: 44, r: 8, t: 22, b: 30 };
      var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Wall-clock time per run' }, host), tip = PP.tooltip(host);
      var cw = (W - m.l - m.r) / R.length, Y = function (v2) { return H - m.b - v2 / 450 * (H - m.t - m.b); };
      [0, 100, 200, 300, 400].forEach(function (t) { svg('line', { x1: m.l, x2: W - m.r, y1: Y(t), y2: Y(t), stroke: C.soft }, s); text(s, m.l - 8, Y(t) + 4, t, { 'text-anchor': 'end', 'font-size': 10.5, fill: C.muted }); });
      text(s, m.l - 36, 12, 'minutes', { 'font-size': 10.5, fill: C.muted });
      R.forEach(function (r, i) {
        var cx = m.l + cw * (i + .5), bw = Math.min(54, cw * .55), ours = r[0] === 'ZOAF', g = svg('g', {}, s);
        svg('rect', { x: cx - bw / 2, y: Y(r[1]), width: bw, height: H - m.b - Y(r[1]), rx: 4, fill: ours ? C.ours : MCOL[r[0]], 'fill-opacity': ours ? 1 : .55 }, g);
        text(g, cx, Y(r[1]) - 6, r[1], { 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': ours ? 700 : 600, fill: C.ink });
        text(g, cx, H - m.b + 16, narrow && r[0].length > 6 ? r[0].replace('-', '‑') : r[0], { 'text-anchor': 'middle', 'font-size': narrow ? 9.5 : 11.5, fill: C.text });
        svg('rect', { x: cx - cw / 2, y: m.t, width: cw, height: H - m.t - m.b, fill: 'transparent' }, g);
        hoverTip(s, W, g, cx, Y(r[1]), r[0], [{ color: ours ? C.ours : MCOL[r[0]], value: r[1] + ' min', label: (r[1] / 39).toFixed(2) + '× ZOAF' }], tip);
      });
    }
    render(); onResize(render);
  })();
})();
