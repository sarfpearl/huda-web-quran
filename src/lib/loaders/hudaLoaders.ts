/* eslint-disable */
// @ts-nocheck — kept as plain ES5-style JS on purpose (see below).
/**
 * HuDa loaders: 51 small line-and-dot animations drawn on a <canvas> in the
 * brand gold (the owner's reference: an "endless loading" grid of 54; its three
 * star shapes are left out, as the site avoids star patterns).
 *
 * The whole engine is ONE self-contained function so the splash can inline it
 * as a plain script (`(${hudaLoaderEngine})(window)`), which paints with the
 * server HTML before React loads. So: no imports, no closures over module
 * scope, nothing the compiler would turn into a helper call.
 *
 * window.HudaLoaders = { names, mount(canvas, opts), next() }
 *  - next(): the next look from a shuffled deck kept in localStorage, so the
 *    same look never shows twice running and every look comes round before
 *    any repeats (a new shuffle after the last one, never starting with it).
 *  - mount(canvas, { name?, cycleMs?, pool?, bold? }): pool "bold" picks only
 *    the thick looks (own deck), bold draws strokes and dots heavier; draws in the canvas's CSS `color`,
 *    sized to its CSS box; with cycleMs it moves on to the next look every
 *    cycleMs (a short cross-fade). Returns stop(). With "reduce motion" on it
 *    draws one still frame and does not cycle (owner: off is fine there).
 */
export function hudaLoaderEngine(w) {
  if (w.HudaLoaders) return w.HudaLoaders;
  var TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, floor = Math.floor;
  function fr(x) { return x - floor(x); }
  function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function rot(p, a) { var c = cos(a), s = sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; }
  // 3D: rotate about x then y, light perspective; returns [x, y, depth 0..1]
  function p3(x, y, z, ax, ay) {
    var c = cos(ax), s = sin(ax), y1 = y * c - z * s, z1 = y * s + z * c;
    c = cos(ay); s = sin(ay);
    var x2 = x * c + z1 * s, z2 = -x * s + z1 * c, k = 2.6 / (2.6 + z2);
    return [x2 * k, y1 * k, (1 - z2) / 2];
  }
  // point at u (0..1) round a regular n-gon of radius r turned by a
  function poly(n, u, r, a) {
    u = fr(u) * n; var i = floor(u), f = u - i;
    var a0 = a + (i / n) * TAU - Math.PI / 2, a1 = a + ((i + 1) / n) * TAU - Math.PI / 2;
    return [r * (cos(a0) + (cos(a1) - cos(a0)) * f), r * (sin(a0) + (sin(a1) - sin(a0)) * f)];
  }

  function G(ctx, col, hi, bp) {
    var g = {
      dot: function (x, y, r, a, h) { ctx.globalAlpha = a == null ? 1 : a; ctx.fillStyle = h ? hi : col; ctx.beginPath(); ctx.arc(x, y, Math.max(r, 0.001), 0, TAU); ctx.fill(); },
      ln: function (x1, y1, x2, y2, wd, a, h) { ctx.globalAlpha = a == null ? 1 : a; ctx.strokeStyle = h ? hi : col; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); },
      path: function (pts, close, wd, a, h) { if (!pts.length) return; ctx.globalAlpha = a == null ? 1 : a; ctx.strokeStyle = h ? hi : col; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); if (close) ctx.closePath(); ctx.stroke(); },
      arc: function (x, y, r, a0, a1, wd, a, h) { ctx.globalAlpha = a == null ? 1 : a; ctx.strokeStyle = h ? hi : col; ctx.lineWidth = wd; ctx.beginPath(); ctx.arc(x, y, r, a0, a1); ctx.stroke(); },
      // fading tail of path f over the last `span` seconds, head dot at f(t)
      trail: function (f, t, span, n, wd, head) {
        for (var i = 0; i < n; i++) {
          var p = f(t - (span * i) / n), q = f(t - (span * (i + 1)) / n), k = 1 - i / n;
          g.ln(p[0], p[1], q[0], q[1], wd * (0.35 + 0.65 * k), k * k, i < 2);
        }
        if (head) { var h = f(t); g.dot(h[0], h[1], head, 1, true); }
      },
      glow: function (on) { ctx.shadowColor = on ? col : "transparent"; ctx.shadowBlur = on ? bp : 0; }
    };
    return g;
  }

  function helix(g, t, a, n, len, amp, r) {
    for (var i = 0; i < n; i++) {
      var x = -len + (2 * len * i) / (n - 1), ph = x * 3.2 + t * 4, y = amp * sin(ph), d = (cos(ph) + 1) / 2;
      var p = rot([x, y], a), q = rot([x, -y], a);
      g.ln(p[0], p[1], q[0], q[1], 0.02, 0.18);
      g.dot(p[0], p[1], r * (0.55 + 0.45 * d), 0.3 + 0.7 * d, d > 0.8);
      g.dot(q[0], q[1], r * (1 - 0.45 * d), 1 - 0.7 * d, d < 0.2);
    }
  }
  function twist(g, t, horiz, h) {
    for (var i = 0; i < 11; i++) {
      var ph = t * 1.4 + (i / 11) * Math.PI, x1 = 0.75 * cos(ph), x2 = 0.75 * cos(ph + Math.PI * 0.9), d = (sin(ph) + 1) / 2;
      if (horiz) g.ln(-0.8, x1, 0.8, x2, 0.03, 0.25 + 0.75 * d, h);
      else g.ln(x1, -0.8, x2, 0.8, 0.03, 0.25 + 0.75 * d, h || d > 0.85);
    }
  }
  function cradle(g, t, n, freq) {
    var bar = -0.75, s = sin(t * freq), gap = 0.3, x0 = -gap * (n - 1) / 2;
    g.ln(x0 - 0.2, bar, -x0 + 0.2, bar, 0.04, 0.5);
    for (var i = 0; i < n; i++) {
      var a = 0;
      if (i === 0 && s < 0) a = s * 0.7;
      if (i === n - 1 && s > 0) a = s * 0.7;
      var px = x0 + gap * i, bx = px + sin(a) * 1.05, by = bar + cos(a) * 1.05;
      g.ln(px, bar, bx, by, 0.025, 0.45);
      g.dot(bx, by, 0.13, 1, a !== 0);
    }
  }
  function sqPts(h, a) { return [rot([-h, -h], a), rot([h, -h], a), rot([h, h], a), rot([-h, h], a)]; }
  function partial(f, u0, u1, n) { var pts = []; for (var i = 0; i <= n; i++) pts.push(f(u0 + ((u1 - u0) * i) / n)); return pts; }

  var L = {
    sweep: function (g, t) { var a = t * TAU * 0.7; g.trail(function (s) { var b = s * TAU * 0.7; return [0.8 * cos(b), 0.8 * sin(b)]; }, t, 0.3, 10, 0.06, 0); g.ln(0, 0, 0.8 * cos(a), 0.8 * sin(a), 0.04, 0.5); g.dot(0, 0, 0.08, 0.8); g.dot(0.8 * cos(a), 0.8 * sin(a), 0.13, 1, true); },
    orbit: function (g, t) { g.dot(0, 0, 0.24, 1, true); g.trail(function (s) { var b = s * TAU * 0.8; return [0.78 * cos(b), 0.78 * sin(b)]; }, t, 0.4, 14, 0.06, 0.09); },
    boxdot: function (g, t) { var a = t * 0.9; g.path(sqPts(0.6, a), true, 0.05, 0.8); var p = rot(poly(4, t * 0.5, 0.6 * Math.SQRT2, Math.PI / 4), a); g.dot(p[0], p[1], 0.14, 1, true); },
    comet: function (g, t) { g.trail(function (s) { var b = s * TAU * 0.9; return [0.7 * cos(b), 0.7 * sin(b)]; }, t, 0.5, 20, 0.13, 0.07); },
    cube: function (g, t) {
      var V = [], E = [[0,1],[1,3],[3,2],[2,0],[4,5],[5,7],[7,6],[6,4],[0,4],[1,5],[2,6],[3,7]];
      for (var i = 0; i < 8; i++) V.push(p3(i & 1 ? 0.5 : -0.5, i & 2 ? 0.5 : -0.5, i & 4 ? 0.5 : -0.5, t * 0.7, t * 1.1));
      for (var j = 0; j < 12; j++) { var a = V[E[j][0]], b = V[E[j][1]]; g.ln(a[0], a[1], b[0], b[1], 0.04, 0.35 + 0.6 * (a[2] + b[2]) / 2); }
      for (var k = 0; k < 8; k++) g.dot(V[k][0], V[k][1], 0.045 + 0.04 * V[k][2], 1, V[k][2] > 0.7);
    },
    frame: function (g, t) { var P = [[-0.6,-0.6],[0.6,-0.6],[0.6,0.6],[-0.6,0.6]].map(function (q) { return p3(q[0], q[1], 0, 0.5, t * 1.6); }); g.path(P, true, 0.05, 0.85); P.forEach(function (q) { g.dot(q[0], q[1], 0.07, 1, q[2] > 0.5); }); },
    sling: function (g, t) { var mx = 0.5 * sin(t * 3), my = 0.35 - 0.12 * abs(sin(t * 3)); g.ln(-0.75, -0.25, mx, my, 0.03, 0.45); g.ln(0.75, -0.25, mx, my, 0.03, 0.45); g.dot(-0.75, -0.25, 0.1, 0.9); g.dot(0.75, -0.25, 0.1, 0.9); g.dot(mx, my, 0.15, 1, true); },
    trace: function (g, t) { g.path(sqPts(0.6, 0), true, 0.03, 0.15); g.trail(function (s) { return poly(4, s * 0.45 + 0.125, 0.6 * Math.SQRT2, Math.PI / 4); }, t, 0.6, 24, 0.1, 0.07); },
    rings: function (g, t) { for (var k = 0; k < 3; k++) { var p = fr(t * 0.6 + k / 3); g.arc(0, 0, 0.2 + 0.75 * p, 0, TAU, 0.05, 1 - p); } g.dot(0, 0, 0.13, 1, true); },
    morph: function (g, t) { var k = (sin(t * 2) + 1) / 2, a = ease(k) * Math.PI / 4, h = 0.5 + 0.1 * sin(t * 4); var P = sqPts(h, a); g.path(P, true, 0.05, 0.8); P.forEach(function (q, i) { g.dot(q[0], q[1], 0.08, 1, i === 0); }); },
    dotring: function (g, t) { for (var i = 0; i < 12; i++) { var ph = fr(i / 12 - t * 0.8), k = (1 - ph) * (1 - ph), a = (i / 12) * TAU; g.dot(0.72 * cos(a), 0.72 * sin(a), 0.05 + 0.06 * k, 0.2 + 0.8 * k, k > 0.85); } },
    bars: function (g, t) { for (var i = 0; i < 5; i++) { var x = -0.7 + i * 0.35, h = 0.25 + 0.95 * abs(sin(t * 3 + i * 0.6)); g.ln(x, 0.7, x, 0.7 - h, 0.15, 0.6 + 0.4 * (h / 1.2), i === 4); } },
    swirl: function (g, t) { var P = []; for (var i = 0; i <= 60; i++) { var u = (i / 60) * TAU; P.push(rot([0.8 * sin(u), 0.42 * sin(2 * u)], t * 1.2)); } g.path(P, false, 0.05, 0.6); var h = rot([0.8 * sin(t * 3), 0.42 * sin(t * 6)], t * 1.2); g.dot(h[0], h[1], 0.1, 1, true); },
    helix: function (g, t) { helix(g, t, 0, 9, 0.8, 0.45, 0.1); },
    swing: function (g, t) { g.trail(function (s) { var a = 1.1 * sin(s * 2.6); return [0.85 * sin(a), -0.35 + 0.85 * cos(a)]; }, t, 0.55, 22, 0.12, 0.08); },
    stairs: function (g, t) { var k = floor(t * 6) % 9; for (var i = 0; i < 6; i++) { var x = -0.75 + i * 0.3, h = 0.2 + 0.24 * i; g.ln(x, 0.7, x, 0.7 - h, 0.13, i < k ? 1 : 0.18, i === k - 1); } },
    arc: function (g, t) { var s0 = t * TAU * 0.8, len = 0.4 + 2.6 * (sin(t * 2.2) + 1) / 2; g.arc(0, 0, 0.7, 0, TAU, 0.1, 0.1); g.arc(0, 0, 0.7, s0, s0 + len, 0.12, 1); },
    spiral: function (g, t) { for (var i = 0; i < 22; i++) { var r = 0.1 + (0.8 * i) / 22, a = i * 0.55 - t * 2.4; g.dot(r * cos(a), r * sin(a), 0.03 + 0.06 * (i / 22), 0.25 + 0.75 * (i / 22), i > 19); } },
    diamond: function (g, t) { g.path(sqPts(0.6, Math.PI / 4 + t * 0.5), true, 0.05, 0.55); g.path(sqPts(0.34, Math.PI / 4 - t * 1.1), true, 0.05, 0.9); g.dot(0, 0, 0.09 + 0.04 * sin(t * 4), 1, true); },
    newton: function (g, t) { cradle(g, t, 5, 4); },
    eight: function (g, t) { g.trail(function (s) { return [0.8 * sin(s * 2.4), 0.42 * sin(s * 4.8)]; }, t, 1.0, 30, 0.11, 0.08); },
    bounce: function (g, t) { for (var i = 0; i < 5; i++) { var j = Math.max(0, sin(t * 5 - i * 0.7)); g.dot(-0.64 + i * 0.32, 0.35 - 0.6 * j * j, 0.11, 0.5 + 0.5 * j, j > 0.9); } g.ln(-0.85, 0.5, 0.85, 0.5, 0.03, 0.3); },
    tumble: function (g, t) { var u = t * 1.2, a = (floor(u) + ease(fr(u))) * Math.PI / 2; g.path(sqPts(0.45, a), true, 0.06, 0.9); var c = rot([0.3, 0.3], a); g.dot(c[0], c[1], 0.1, 1, true); },
    sphere: function (g, t) { var n = 42, gold = Math.PI * (3 - Math.sqrt(5)); for (var i = 0; i < n; i++) { var y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * gold; var p = p3(0.75 * r * cos(a), 0.75 * y, 0.75 * r * sin(a), 0.35, t * 0.8); g.dot(p[0], p[1], 0.025 + 0.04 * p[2], 0.2 + 0.8 * p[2], p[2] > 0.85); } },
    eq: function (g, t) { for (var i = 0; i < 7; i++) { var x = -0.72 + i * 0.24, h = 0.12 + 0.6 * abs(sin(t * 2.3 + i * 1.3) * cos(t * 1.7 - i * 0.6)); g.ln(x, -h, x, h, 0.11, 0.55 + 0.45 * h / 0.7, h > 0.55); } },
    helixd: function (g, t) { helix(g, t, -Math.PI / 4, 9, 0.85, 0.3, 0.08); },
    rise: function (g, t) { for (var i = 0; i < 6; i++) { var k = (sin(t * 4 - i * 0.8) + 1) / 2, x = -0.7 + i * 0.28, y = 0.6 - i * 0.24 - 0.12 * k; g.dot(x, y, 0.05 + 0.07 * k, 0.3 + 0.7 * k, k > 0.9); } },
    wobble: function (g, t) { var tl = 0.9 + 0.5 * sin(t * 1.5); for (var i = 0; i < 16; i++) { var a = (i / 16) * TAU + t; var p = p3(0.75 * cos(a), 0, 0.75 * sin(a), tl, t * 0.4); g.dot(p[0], p[1], 0.03 + 0.05 * p[2], 0.25 + 0.75 * p[2], p[2] > 0.85); } },
    draw: function (g, t) { var p = fr(t * 0.45) * 2, u0 = p < 1 ? 0 : p - 1, u1 = p < 1 ? p : 1, f = function (u) { return poly(4, u + 0.125, 0.6 * Math.SQRT2, Math.PI / 4); }; g.path(partial(f, u0, u1, 24), false, 0.07, 0.9); var h = f(p < 1 ? u1 : u0); g.dot(h[0], h[1], 0.1, 1, true); },
    pentagon: function (g, t) { var a = t * 0.4, P = []; for (var i = 0; i < 5; i++) P.push(poly(5, i / 5, 0.72, a)); g.path(P, true, 0.05, 0.8); var d = poly(5, t * 0.4, 0.72, a); g.dot(d[0], d[1], 0.12, 1, true); },
    dotwave: function (g, t) { for (var r = 0; r < 3; r++) for (var c = 0; c < 6; c++) { var x = -0.75 + c * 0.3, k = sin(t * 4 - c * 0.9 + r * 0.6); g.dot(x, -0.35 + r * 0.35 + 0.13 * k, 0.06, 0.35 + 0.65 * (k + 1) / 2, k > 0.9); } },
    torus: function (g, t) { for (var i = 0; i < 14; i++) for (var j = 0; j < 5; j++) { var u = (i / 14) * TAU, v = (j / 5) * TAU, R = 0.55 + 0.2 * cos(v); var p = p3(R * cos(u), 0.2 * sin(v), R * sin(u), 1 + 0.2 * sin(t), t * 0.9); g.dot(p[0], p[1], 0.018 + 0.035 * p[2], 0.15 + 0.85 * p[2], p[2] > 0.88); } },
    gauge: function (g, t) { var p = ease(fr(t * 0.5)), a0 = -Math.PI / 2, a1 = a0 + p * TAU; g.arc(0, 0, 0.7, 0, TAU, 0.08, 0.12); g.arc(0, 0, 0.7, a0, a1, 0.1, 1); g.dot(0.7 * cos(a1), 0.7 * sin(a1), 0.12, 1, true); },
    slash: function (g, t) { var a = -Math.PI / 4 + 0.25 * sin(t * 2), l = 0.45 + 0.35 * (sin(t * 3) + 1) / 2, p = rot([l, 0], a); g.glow(true); g.ln(-p[0], -p[1], p[0], p[1], 0.2, 0.9, true); g.glow(false); g.ln(-p[0], -p[1], p[0], p[1], 0.07, 1); },
    galaxy: function (g, t) { for (var k = 0; k < 3; k++) for (var j = 1; j <= 5; j++) { var r = 0.12 + 0.14 * j, a = t * 2 + (k * TAU) / 3 + j * 0.5, q = 0.55 - j * 0.07; var p1 = [r * cos(a), r * sin(a)], p2 = [r * cos(a + 0.3), r * sin(a + 0.3)]; g.ln(p1[0], p1[1], p2[0], p2[1], 0.06 * (1 - j / 7), 0.3 + q, j === 1); } g.dot(0, 0, 0.08, 1, true); },
    binary: function (g, t) { var a = t * TAU * 0.6; g.dot(0.25 * cos(a), 0.25 * sin(a), 0.2, 1, true); g.trail(function (s) { var b = s * TAU * 0.6 + Math.PI; return [0.62 * cos(b), 0.62 * sin(b)]; }, t, 0.3, 10, 0.05, 0.09); },
    curl: function (g, t) { g.trail(function (s) { var r = 0.25 + 0.5 * (sin(s * 1.7) + 1) / 2, a = s * 4.2; return [r * cos(a), r * sin(a)]; }, t, 0.75, 26, 0.11, 0.08); },
    dna: function (g, t) { helix(g, t * 1.2, Math.PI / 4, 12, 0.85, 0.24, 0.06); },
    pendwave: function (g, t) { g.ln(-0.85, -0.75, 0.85, -0.75, 0.04, 0.5); for (var i = 0; i < 7; i++) { var px = -0.72 + i * 0.24, a = 0.55 * sin(t * (2.4 + i * 0.18)), L2 = 1.15; var bx = px + sin(a) * L2 * 0.35, by = -0.75 + cos(a) * L2; g.ln(px, -0.75, bx, by, 0.02, 0.4); g.dot(bx, by, 0.08, 1, abs(a) < 0.08); } },
    strings: function (g, t) { for (var i = 0; i < 7; i++) { var x0 = -0.72 + i * 0.24, P = []; for (var j = 0; j <= 16; j++) { var y = -0.75 + (1.5 * j) / 16; P.push([x0 + 0.1 * sin(t * 4 + y * 3 + i * 0.5) * sin((j / 16) * Math.PI), y]); } g.path(P, false, 0.035, 0.5 + 0.5 * abs(sin(t * 2 + i)), i === 3); } },
    dotcircle: function (g, t) { for (var i = 0; i < 20; i++) { var a = (i / 20) * TAU, r = 0.62 + 0.1 * sin(t * 4 + a * 3); g.dot(r * cos(a), r * sin(a), 0.045, 0.55 + 0.45 * sin(t * 4 + a * 3), r > 0.7); } },
    blob: function (g, t) { for (var i = 0; i < 18; i++) { var a = (i / 18) * TAU, k = sin(3 * a + t * 2) * cos(2 * a - t * 1.3), r = 0.6 + 0.16 * k; g.dot(r * cos(a), r * sin(a), 0.05 + 0.03 * k, 0.5 + 0.5 * (k + 1) / 2, k > 0.7); } },
    twist: function (g, t) { twist(g, t, false, false); },
    meteor: function (g, t) { var u = fr(t * 0.7), hx = 0.8 - 1.8 * u, hy = -0.8 + 1.8 * u; g.glow(true); for (var i = 0; i < 12; i++) { var k = i / 12, l = 0.7 * k; g.ln(hx + l * 0.707 * (1 - k * 0.05), hy - l * 0.707, hx + (l + 0.07) * 0.707, hy - (l + 0.07) * 0.707, 0.1 * (1 - k), 1 - k, i < 2); } g.glow(false); g.dot(hx, hy, 0.08, 1, true); },
    linkage: function (g, t) { var a1 = 0.8 * sin(t * 2), a2 = a1 + 1.1 * sin(t * 3.1), j = [0.55 * sin(a1), -0.6 + 0.55 * cos(a1)], e = [j[0] + 0.55 * sin(a2), j[1] + 0.55 * cos(a2)]; g.ln(0, -0.6, j[0], j[1], 0.04, 0.6); g.ln(j[0], j[1], e[0], e[1], 0.04, 0.6); g.dot(0, -0.6, 0.08, 0.8); g.dot(j[0], j[1], 0.11, 1); g.dot(e[0], e[1], 0.14, 1, true); },
    trio: function (g, t) { for (var k = 0; k < 3; k++) { var a = t * 2.2 + (k * TAU) / 3, r = 0.45 + 0.18 * sin(t * 3); g.dot(r * cos(a), r * sin(a), 0.13 - k * 0.025, 1, k === 0); } },
    metronome: function (g, t) { var a = 1.0 * sin(t * 2.5), p = [1.25 * sin(a), 0.6 - 1.25 * cos(a)]; g.arc(0, 0.6, 1.25, -Math.PI / 2 - 1, -Math.PI / 2 + 1, 0.025, 0.15); g.ln(0, 0.6, p[0], p[1], 0.04, 0.6); g.dot(0, 0.6, 0.08, 0.8); g.dot(p[0], p[1], 0.12, 1, true); },
    target: function (g, t) { for (var k = 0; k < 3; k++) { var r = 0.28 + k * 0.24, b = (sin(t * 4 - k * 1.2) + 1) / 2; g.arc(0, 0, r, 0, TAU, 0.045, 0.2 + 0.8 * b, b > 0.9); } g.dot(0, 0, 0.1 + 0.03 * sin(t * 4), 1, true); },
    triangle: function (g, t) { var P = []; for (var k = 0; k < 3; k++) { var a = t * 1.1 + (k * TAU) / 3 - Math.PI / 2, r = 0.6 + 0.14 * sin(t * 3 + k * 2); P.push([r * cos(a), r * sin(a)]); } g.path(P, true, 0.04, 0.55); P.forEach(function (q, k) { g.dot(q[0], q[1], 0.12, 1, k === 0); }); },
    columns: function (g, t) { for (var c = 0; c < 6; c++) { var h = 2.5 + 2.5 * sin(t * 3 + c * 0.8); for (var j = 0; j < 5; j++) g.dot(-0.7 + c * 0.28, 0.6 - j * 0.3, 0.06, j < h ? 1 : 0.15, j < h && j + 1 >= h); } },
    twistx: function (g, t) { twist(g, t * 0.9, true, true); }
  };
  var names = Object.keys(L);

  var KEY = "huda-loader-deck";
  // Looks with thick strokes or big dots: the ones that still read over a
  // photo (the player's round cover, owner 2026-12-01).
  var BOLD = ["bars", "eq", "stairs", "slash", "arc", "comet", "gauge", "newton", "bounce", "trio", "orbit", "target", "tumble", "rings"];
  function shuffle(list, last) {
    var o = list.slice();
    for (var i = o.length - 1; i > 0; i--) { var j = floor(Math.random() * (i + 1)), x = o[i]; o[i] = o[j]; o[j] = x; }
    if (o.length > 1 && o[0] === last) { o.push(o.shift()); }
    return o;
  }
  var mem = {}; // decks when storage is blocked
  // next(): the next look of the full deck; next("bold"): of the bold deck.
  // Each deck is its own shuffle, so neither repeats a look back to back.
  function next(pool) {
    var list = pool === "bold" ? BOLD : names, key = pool === "bold" ? KEY + "-bold" : KEY, d = mem[key];
    try { d = JSON.parse(localStorage.getItem(key) || "null") || d; } catch (e) {}
    if (!d || !d.o || d.o.length !== list.length || d.o.some(function (n) { return list.indexOf(n) < 0; }) || d.i >= d.o.length) d = { o: shuffle(list, d && d.o ? d.o[d.o.length - 1] : null), i: 0 };
    var n = d.o[d.i];
    d.i++;
    mem[key] = d;
    try { localStorage.setItem(key, JSON.stringify(d)); } catch (e) {}
    return n;
  }

  function mount(cv, opts) {
    opts = opts || {};
    var ctx = cv.getContext("2d");
    if (!ctx) return function () {};
    var still = false;
    try { still = w.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    var name = L[opts.name] ? opts.name : next(opts.pool), prev = null, swapAt = 0, t0 = performance.now(), raf = 0, stopped = false, size = 0, col = "#fcd34d";
    var hi = opts.hi || "#fff3c4";
    function fit() {
      var r = cv.getBoundingClientRect(), dpr = Math.min(w.devicePixelRatio || 1, 3), px = Math.max(1, Math.round(Math.min(r.width, r.height) * dpr));
      if (px !== size) { size = px; cv.width = px; cv.height = px; }
      try { col = getComputedStyle(cv).color || col; } catch (e) {}
    }
    function paint(nm, t, alpha) {
      ctx.save();
      ctx.globalCompositeOperation = "source-over";
      var s = size / 2.4;
      ctx.setTransform(s, 0, 0, s, size / 2, size / 2);
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      var g = G(ctx, col, hi, size * 0.07), ga = alpha, kw = opts.bold ? 1.7 : 1, kr = opts.bold ? 1.3 : 1;
      // fade the whole look in or out by scaling every alpha
      var dot = g.dot, ln = g.ln, path = g.path, arc = g.arc;
      g.dot = function (x, y, r, a, h) { dot(x, y, r * kr, (a == null ? 1 : a) * ga, h); };
      g.ln = function (a, b, c, d, wd, al, h) { ln(a, b, c, d, wd * kw, (al == null ? 1 : al) * ga, h); };
      g.path = function (p, c, wd, al, h) { path(p, c, wd * kw, (al == null ? 1 : al) * ga, h); };
      g.arc = function (x, y, r, a0, a1, wd, al, h) { arc(x, y, r, a0, a1, wd * kw, (al == null ? 1 : al) * ga, h); };
      try { L[nm](g, t); } catch (e) {}
      ctx.restore();
    }
    function frame(now) {
      raf = 0;
      if (stopped) return;
      fit();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, size, size);
      var t = still ? 0.9 : (now - t0) / 1000;
      if (!still && opts.cycleMs && now - swapAt > opts.cycleMs) { if (swapAt) { prev = name; name = next(opts.pool); } swapAt = now; }
      var f = still || !prev ? 1 : Math.min(1, (now - swapAt) / 350);
      if (prev && f < 1) paint(prev, t, 1 - f); else prev = null;
      paint(name, t, f);
      if (!still) raf = requestAnimationFrame(frame);
    }
    if (opts.cycleMs) swapAt = performance.now();
    raf = requestAnimationFrame(frame);
    return function () { stopped = true; if (raf) cancelAnimationFrame(raf); };
  }

  w.HudaLoaders = { names: names, bold: BOLD, mount: mount, next: next };
  return w.HudaLoaders;
}
