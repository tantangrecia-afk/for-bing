// Everyone on the ledge, drawn pixel by pixel: his giant, her dragon, two riders, one Shih Tzu.
// Change the colors here. Each entry is [main color, lit edge, shadow].
window.CAST_COLORS = {
  hisDragon: { body: ["#34383f", "#838f9b", "#1c1f25"], belly: ["#4b525b", "#6d7883", "#343a42"], plate: ["#6f7b88", "#d3dfe8", "#434d59"], glow: ["#3fc0ff", "#e9fcff", "#1c7fd0"], claw: "#d8cdb6", eye: "#ffb52e" },
  herDragon: { body: ["#25305a", "#8fa8ea", "#131a36"], wing: ["#343f70", "#9db2ec", "#1c2448"], belly: ["#46548a", "#7f92cc", "#2c3763"], spine: ["#1a2344", "#a9bdf5", "#10162e"], claw: "#cfd8ee", eye: "#ff9d2e" },
  // Saddles: leather, then the blanket under it, then the buckles
  hisSaddle: { leather: ["#6b3f28", "#b87d4e", "#41251a"], cloth: ["#8c2f3b", "#cf5a62", "#5e1d28"], buckle: "#e8c15a" },
  herSaddle: { leather: ["#8a5533", "#d09a62", "#56321f"], cloth: ["#7b4fb0", "#b78ae6", "#523279"], buckle: "#ffd45e" },
  // Dragons crossing the sky: [body, lit edge, far wing]. Far ones fade into the haze.
  flyers: [
    ["#4a4087", "#8a7dc4", "#574c96"], ["#54427f", "#9a80bb", "#62508e"], ["#3f4a86", "#7f90c6", "#4d5894"],
    ["#2a2358", "#7265b0", "#393070"], ["#40234f", "#94608f", "#523063"], ["#1f3357", "#5f82b4", "#2c4269"],
    ["#17122f", "#6358a0", "#2a2350"], ["#3a1426", "#b04f5c", "#531f33"], ["#10302f", "#4c9a8a", "#1c4543"],
  ],
  his: { jacket: ["#3a3a58", "#9a9ac8", "#24243a"], hair: ["#1f1720", "#5a4658", "#140e15"], skin: ["#c98f63", "#e6b488", "#a26c47"] },
  hers: { jacket: ["#6b3f6e", "#d9a6d6", "#46294a"], hair: ["#16131f", "#565070", "#0c0a13"], skin: ["#f2cdb4", "#ffe6d4", "#d3a288"] },
  dog: { coat: ["#f3ece2", "#ffffff", "#cbbfb6"], patch: ["#a9734c", "#d29b6c", "#7d5238"], ear: ["#c39a78", "#97705a", "#6e4f45", "#59423d", "#443338"], scarf: ["#e0708a", "#f59bb0", "#b04a66"] },
};

window.Cast = (() => {
  const C = window.CAST_COLORS;

  // A tiny pixel canvas. y = 0 is the ground and goes up as it gets more negative.
  function sprite(left, right, up) {
    const w = right - left + 1, h = up + 1, cell = new Array(w * h);
    const s = {
      set(x, y, m) { x = Math.round(x) - left; y = Math.round(y) + up; if (x >= 0 && y >= 0 && x < w && y < h && (!s.only || s.only.includes(cell[y * w + x]))) cell[y * w + x] = m; },
      // Wipes whatever pokes out below m, column by column
      wipeBelow(m, from, to) {
        for (let x = from - left; x <= to - left; x++) for (let y = h - 1; y >= 0 && cell[y * w + x] !== m; y--) cell[y * w + x] = undefined;
      },
      disc(cx, cy, rx, ry, m) {
        for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
          if (((x - cx) / (rx + 0.3)) ** 2 + ((y - cy) / (ry + 0.3)) ** 2 <= 1) s.set(x, y, m);
      },
      poly(p, m) {
        const ys = p.map((q) => q[1]);
        for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
          const hit = [];
          p.forEach(([x1, y1], i) => {
            const [x2, y2] = p[(i + 1) % p.length];
            if (y1 <= y !== y2 <= y) hit.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
          });
          hit.sort((a, b) => a - b);
          for (let i = 0; i + 1 < hit.length; i += 2) for (let x = Math.round(hit[i]); x <= hit[i + 1]; x++) s.set(x, y, m);
        }
      },
      line(a, b, m, thick = 1) {
        const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), 1);
        for (let i = 0; i <= n; i++) for (let t = 0; t < thick; t++) s.set(a[0] + ((b[0] - a[0]) * i) / n + t, a[1] + ((b[1] - a[1]) * i) / n, m);
      },
      limb([a, b, c, d], r1, r2, m, dx = 0) {
        for (let i = 0; i <= 40; i++) {
          const t = i / 40, u = 1 - t, r = r1 + (r2 - r1) * t;
          const f = (k) => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k];
          s.disc(f(0) + dx * r, f(1), r, r, m);
        }
      },
      // Arrays get a lit top edge and a shaded underside. Plain strings stay flat.
      done() {
        const cv = document.createElement("canvas");
        cv.width = w; cv.height = h;
        const c = cv.getContext("2d");
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const m = cell[y * w + x];
          if (!m) continue;
          const lit = !cell[(y - 1) * w + x], under = y < h - 1 && !cell[(y + 1) * w + x];
          c.fillStyle = Array.isArray(m) ? (lit ? m[1] : under ? m[2] : m[0]) : m;
          c.fillRect(x, y, 1, 1);
        }
        return { cv, left, up };
      },
    };
    return s;
  }

  const mix = (a, b, t) => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * t, p[1] + (b[i][1] - p[1]) * t]);
  // Shoulder, wrist, three finger tips, and where the wing meets the back
  const RESTING = [[18, -25], [10, -60], [-16, -33], [-7, -22], [5, -16], [16, -15]];
  const RAISED = [[18, -25], [8, -75], [-24, -62], [-17, -43], [-5, -28], [13, -19]];

  // The ones crossing the sky, facing right: long neck, horns, bat wings, spade tail
  const FLAP = [
    [[2, -40], [-18, -44], [-18, -33], [-11, -25]],
    [[5, -34], [-18, -35], [-17, -26], [-10, -20]],
    [[8, -27], [-15, -30], [-17, -22], [-10, -15]],
    [[7, -8], [-10, 0], [-13, -8], [-9, -16]],
  ];
  function flyer(frame, tone, z) {
    // Drawn from the shape at every size, so small ones stay crisp
    const real = sprite(-28, 24, 46), m = C.flyers[tone], [w, a, b, c] = FLAP[frame];
    const at = (p) => [p[0] * z, (p[1] + 20) * z - 20];
    const s = {
      poly: (p, k) => real.poly(p.map(at), k),
      limb: (p, r1, r2, k) => real.limb(p.map(at), r1 * z, r2 * z, k),
      disc: (x, y, rx, ry, k) => real.disc(...at([x, y]), rx * z, ry * z, k),
      line: (p, q, k, n = 1) => real.line(at(p), at(q), k, Math.max(1, Math.round(n * z))),
      done: real.done,
    };
    const sag = (p, q) => [(p[0] + q[0]) / 2 * 0.7 + w[0] * 0.3, (p[1] + q[1]) / 2 * 0.7 + w[1] * 0.3];
    const web = [[5, -20], w, a, sag(a, b), b, sag(b, c), c, [-4, -19]];
    s.poly(web.map(([x, y]) => [x + 6, y + (frame < 2 ? 1 : -1)]), m[2]);
    s.limb([[-3, -18], [-10, -17], [-15, -13], [-22, -17]], 2, 0.4, m);
    s.poly([[-21, -18], [-27, -21], [-25, -17], [-26, -14]], m);
    s.disc(1, -19, 6, 2.6, m);
    s.limb([[5, -19], [10, -18], [9, -24], [14, -25]], 2, 1.1, m);
    s.poly([[13, -27], [16, -27], [21, -24], [20, -23], [13, -23]], m);
    s.line([14, -27], [10, -30], m); s.line([15, -27], [12, -31], m);
    s.line([-3, -17], [-8, -14], m, 2); s.line([4, -17], [2, -14], m);
    s.poly(web, m);
    return s.done();
  }

  // Hers: near-black navy, crowned with swept-back spines. Sits facing right (drawn flipped).
  function dragon(k, { wing, roar, bob, tail, blink }) {
    const s = sprite(-28, 66, 82), y = bob;
    const { body, belly, spine, claw } = k, skin = k.wing;
    const W = mix(RESTING, RAISED, wing), wrist = W[1];
    const spike = (x, v, tx, ty, w = 2) => {
      const n = Math.hypot(tx - x, ty - v), a = (-(ty - v) / n) * w, b = ((tx - x) / n) * w;
      s.poly([[x + a, v + b], [tx, ty], [x - a, v - b]], spine);
    };
    // Bat wing: the skin sags between the finger tips
    const sag = (a, b) => [(a[0] + b[0]) / 2 * 0.76 + wrist[0] * 0.24, (a[1] + b[1]) / 2 * 0.76 + wrist[1] * 0.24];
    const web = [W[0], wrist, W[2], sag(W[2], W[3]), W[3], sag(W[3], W[4]), W[4], sag(W[4], W[5]), W[5]];

    s.poly(web.map(([x, v]) => [x + 10, v + 5]), skin[2]);

    // Tail, with a row of spikes
    for (const [x, v, tx, ty] of [[4, -5, 0, -13], [-3, -4, -8, -11], [-9, -4, -15, -9], [-14, -8, -21, -10], [-15, -13 - tail, -21, -17 - tail]]) spike(x, v, tx, ty);
    s.limb([[11, -6], [0, 0], [-15, -1], [-15, -14 - tail]], 5, 1, body);
    s.poly([[-15, -23 - tail], [-19, -15 - tail], [-15, -12 - tail], [-12, -15 - tail]], spine);

    // Far foreleg, chest and neck
    const far = "#1a2347"; // its own shade, so the straps leave this leg alone
    s.limb([[40, -20], [45, -14], [43, -9], [45, -3]], 4.4, 2.4, far); s.poly([[43, -4], [48, -4], [53, 0], [42, 0]], far);
    for (const [x, v, tx, ty] of [[31, -48, 22, -54], [32, -52, 23, -60]]) spike(x, v, tx, ty, 2.6);
    s.limb([[17, -14], [21, -22], [27, -25], [33, -25]], 11, 12, body);
    const neck = [[31, -30], [47, -36], [29, -48], [41, -56 + y]];
    s.limb(neck, 8.5, 5, body);
    // Pale plates in one sweep from the throat down to the belly
    s.limb([[37, -11], [42, -17], [42, -27], [39, -35]], 3, 4.6, belly);
    s.limb(neck, 4.5, 2, belly, 0.7);
    s.only = [belly];
    for (let i = 0; i < 11; i++) { const v = -12 - i * 3.4; s.line([32, v - 1], [40, v + 0.5], belly[2]); s.line([41, v + 0.5], [50, v - 1], belly[2]); }
    // Straps go all the way round the chest
    s.only = [body, belly, belly[2]];
    const hide = C.herSaddle.leather;
    for (const [from, v, drop] of [[37, -36, 0.12], [29, -30, 0.28]]) for (let x = from; x < 60; x++) [hide[1], hide[2]].forEach((m, n) => s.set(x, v + (x - from) * drop + n, m));
    s.only = null;

    // The saddle leans into the dip between neck and wing, a pair with his: seat, skirt with a seam,
    // and a soft blanket under it. Drawn as it is seen, facing left:
    // L lit leather, M leather, D its shadow, P blanket, G gold trim
    const { leather, cloth, buckle } = C.herSaddle, SEAT = { L: leather[1], M: leather[0], D: leather[2], P: cloth[0], G: buckle };
    [
      "..............LL.........",
      ".............LMML........",
      "............GMMMMLL....LL",
      "...........GPDMMMMMLLLLMM",
      "..........GPPDMMMMMMMMMMD",
      ".........GPPDMMMMMMMMMMMD",
      ".........GPPDMMMDMMMMMMDG",
      "........GPPDMMMMMDMMMMMDG",
      "........GPPDMMMMMMDMMMDPG",
      ".........GPPDMMMMMMDMMDPG",
      ".........GPPPDMMMMMMMDPG.",
      "..........GPPPDDMMMMDPPG.",
      "...........GGPPPDDDDPPG..",
      ".............GGPPPPPGG...",
      "...............GGGGG.....",
    ].forEach((row, n) => [...row].forEach((c, x) => { if (c !== ".") s.set(46 - x, n - 44, SEAT[c]); }));

    // Haunch and near foreleg
    s.limb([[33, -21], [37, -14], [34, -9], [36, -3]], 5, 2.8, body); s.poly([[33, -4], [39, -4], [45, 0], [32, 0]], body);
    s.line([38, -19], [40, -13], body[2]); s.line([40, -13], [38, -6], body[2]);
    s.disc(18, -12, 13, 12, body); s.poly([[12, -3], [27, -3], [32, 0], [12, 0]], body);
    for (let i = 0; i <= 20; i++) { const a = -1.15 + i * 0.1; s.set(18 + Math.cos(a) * 13.4, -12 + Math.sin(a) * 12.4, body[2]); }
    s.line([29, -30], [29, -27], leather[0]); s.line([28, -30], [28, -27], leather[2]); // the stirrup hangs in front of the legs
    s.line([27, -27], [27, -24], buckle); s.line([30, -27], [30, -24], buckle); s.line([27, -24], [30, -24], buckle);
    for (const x of [24, 27, 30, 38, 41, 44, 48, 51]) { s.set(x, 0, claw); s.set(x, -1, body[2]); }
    for (const [x, v] of [[12, -18], [15, -15], [9, -13], [12, -11], [18, -20], [30, -15], [34, -12], [34, -7]]) { s.set(x, v, body[1]); s.set(x + 1, v, body[2]); }

    // Crown of spines, longest at the top
    for (const [x, v, tx, ty, w] of [[37, -52, 28, -48, 2], [37, -55, 24, -55, 2.4], [38, -58, 23, -63, 2.6], [40, -60, 26, -71, 2.6], [43, -61, 34, -74, 2.2], [46, -60, 42, -68, 1.6], [41, -51, 35, -44, 1.8]]) spike(x, v + y, tx, ty + y, w);
    if (roar) {
      s.poly([[42, -55 + y], [56, -53 + y], [53, -46 + y], [43, -50 + y]], "#8e2f3c");
      s.poly([[41, -51 + y], [53, -46 + y], [51, -43 + y], [42, -47 + y]], body);
      s.line([46, -53 + y], [54, -50 + y], "#ff8a3c"); s.line([48, -51 + y], [54, -49 + y], "#ffd45e"); // fire in her throat
      for (const x of [47, 50]) s.set(x, -49 + y, "#ffffff");
    }
    s.disc(42, -56 + y, 5.4, 4.6, body);
    s.poly([[42, -61 + y], [48, -60 + y], [54, -57 + y], [60, -57 + y], [61, -54 + y], [58, -52 + y], [42, roar ? -53 + y : -50 + y]], body);
    s.set(58, -56 + y, body[2]);
    if (roar) for (const x of [48, 51, 54, 57]) s.set(x, -51 + y, "#ffffff");
    else { s.line([46, -53 + y], [59, -53 + y], body[2]); s.set(55, -52 + y, "#ffffff"); s.set(51, -52 + y, "#ffffff"); }
    s.line([45, -59 + y], [50, -57 + y], body[2]);
    if (blink) s.line([46, -57 + y], [48, -57 + y], body[2]);
    else { s.set(46, -57 + y, k.eye); s.set(47, -57 + y, "#ffd98a"); s.set(48, -57 + y, "#14100c"); s.set(47, -56 + y, k.eye); }

    // Near wing
    s.poly(web, skin);
    for (const i of [3, 4]) { s.line(wrist, W[i], skin[2]); s.line([wrist[0] - 1, wrist[1] + 1], [W[i][0] - 1, W[i][1]], skin[1]); }
    s.line(wrist, W[2], body, 2);
    s.line(W[0], wrist, body, 3);
    s.poly([[wrist[0] - 1, wrist[1] + 1], [wrist[0] + 4, wrist[1] - 5], [wrist[0] + 3, wrist[1] + 2]], claw);
    for (const i of [2, 3, 4]) s.set(W[i][0], W[i][1] + 1, claw);
    return s.done();
  }

  // His: a massive, thick-necked giant with a small head and three rows of jagged,
  // maple-leaf plates. "lit" is how many of the big ones are glowing.
  function giant(k, { lit, roar, bob, tail, blink }) {
    const s = sprite(-34, 62, 94), { body, belly, plate, glow, claw } = k, y = bob;
    const LEAF = [[-0.3, -0.5], [0.1, -0.74], [0.24, -0.46], [0.62, -0.66], [0.6, -0.3], [1.2, 0], [0.72, 0.2], [0.74, 0.52], [0.36, 0.36], [0.2, 0.66], [-0.3, 0.5]];
    const leaf = (px, py, n, ang, m, core) => {
      const u = [Math.cos(ang), Math.sin(ang)], at = (a, b) => [px + (u[0] * a - u[1] * b) * n, py + (u[1] * a + u[0] * b) * n];
      s.poly(LEAF.map(([a, b]) => at(a, b)), m);
      s.poly(LEAF.map(([a, b]) => at(a * 0.55 - 0.1, b * 0.55)), core);
      for (const b of [-0.4, 0, 0.35]) s.line(at(0, b * 0.5), at(0.75, b), m[2]);
    };
    // Far row first, then the big middle row
    const rows = [[-20, -6, 6, -1.75], [-13, -7, 10, -1.85], [-4, -11, 15, -2.0], [5, -21, 20, -2.3], [12, -35, 23, -2.55], [18, -49, 18, -2.5], [25, -61, 13, -2.3], [32, -68, 7, -2.1]];
    // The plates ride on the tail: the nearer its tip, the more they rise
    const ride = (px) => {
      let f = 0;
      while (f < 1 && 20 * (1 - f) ** 3 + 6 * f * (1 - f) ** 2 - 48 * f * f * (1 - f) - 27 * f ** 3 > px) f += 0.02;
      return f ** 3; // how much of the tail's swing reaches this spot
    };
    rows.slice(0, 4).forEach((p) => { p[1] -= Math.round(ride(p[0]) * tail); });
    rows.slice(1, 7).forEach(([a, b, n, g], i) => leaf(a + 5, b - 7, n * 0.7, g + 0.12, lit > i ? [glow[2], glow[0], glow[2]] : [plate[2], plate[0], plate[2]], lit > i ? glow[2] : plate[2]));
    rows.forEach(([a, b, n, g], i) => leaf(a, b, n, g, i < lit ? glow : plate, i < lit ? glow[1] : plate[2]));

    s.limb([[20, -14], [2, -8], [-16, 1], [-27, -9 - tail]], 12, 1.2, body);
    s.wipeBelow(body, -27, 5); // no fin showing under the tail
    // Far leg and far arm
    s.disc(38, -13, 8, 10, body[2]); s.poly([[33, -9], [45, -9], [47, -3], [52, 0], [34, 0]], body[2]);
    const far = "#262a31"; // its own shade, so the straps leave this arm alone
    s.limb([[44, -45], [48, -42], [52, -43], [57, -47]], 3, 1.6, far);
    const hand = (rows, x, y, ink) => rows.forEach((row, n) => [...row].forEach((c, i) => { if (c !== ".") s.set(x + i, y + n, ink[c]); }));
    hand([".HHH..", "HHHHCC", "HHHH..", "HHHHCC", ".HH...", "..CC.."], 56, -50, { H: far, C: "#a39a88" });
    // Barrel chest, belly plates, bull neck
    s.limb([[24, -18], [26, -32], [30, -42], [34, -52]], 17, 11, body);
    s.limb([[35, -13], [41, -26], [41, -38], [39, -49]], 8, 5, belly);
    s.only = [belly]; // the plates stop where the belly does
    for (let i = 0; i < 9; i++) { s.line([30, -11 - i * 4.4], [40, -10 - i * 4.4], belly[2]); s.line([41, -10 - i * 4.4], [54, -12 - i * 4.4], belly[2]); }
    s.only = null;
    s.limb([[33, -48], [35, -56], [38, -61], [42, -64 + y]], 11, 6.6, body);
    // Thigh and foot
    s.disc(23, -15, 14, 14, body);
    s.poly([[13, -12], [36, -12], [36, -5], [43, 0], [12, 0]], body);
    s.line([34, -23], [37, -14], body[2]); s.line([37, -14], [35, -6], body[2]); s.line([14, -4], [18, -2], body[2]);
    for (const x of [35, 39, 43, 47, 50]) { s.set(x, 0, claw); s.set(x, -1, claw); }

    // Rough hide
    s.only = [body];
    for (let v = -66; v < 0; v++) for (let x = -26; x < 50; x++) {
      const h = (x * 7 + v * 13 + ((x * v) % 5)) % 23;
      if (h === 0 || h === 9) { s.set(x, v, body[2]); s.set(x, v + 1, body[2]); } else if (h === 4) s.set(x, v, "#4a5058");
    }
    s.only = null;

    // Small blunt head, heavy brow, gills
    if (roar) {
      s.poly([[42, -62 + y], [54, -60 + y], [53, -52 + y], [43, -54 + y]], "#5a1f2a");
      s.poly([[40, -58 + y], [45, -56 + y], [54, -53 + y], [52, -49 + y], [42, -51 + y]], body);
      for (const x of [47, 50, 53]) s.set(x, -54 + y, "#ffffff");
      s.line([48, -58 + y], [53, -57 + y], glow[0]); s.line([49, -57 + y], [53, -56 + y], glow[1]);
    } else s.poly([[40, -61 + y], [55, -60 + y], [54, -56 + y], [50, -54 + y], [41, -54 + y]], body);
    s.disc(42, -66 + y, 5.4, 4.6, body);
    s.poly([[41, -71 + y], [47, -71 + y], [51, -69 + y], [55, -68 + y], [57, -65 + y], [57, -61 + y], [54, -60 + y], [41, -60 + y]], body);
    s.poly([[42, -69 + y], [48, -69 + y], [50, -67 + y], [44, -67 + y]], body[1]);
    s.line([44, -67 + y], [50, -66 + y], body[2]);
    if (blink && !roar) s.line([46, -65 + y], [48, -65 + y], body[2]);
    else if (roar) { // his eyes burn blue while the beam is firing
      for (const [ex, v] of [[46, -66], [47, -66], [45, -65], [49, -65], [46, -64], [47, -64], [48, -64]]) s.set(ex, v + y, glow[2]);
      s.set(46, -65 + y, glow[0]); s.set(47, -65 + y, glow[1]); s.set(48, -65 + y, glow[1]);
    } else { s.set(46, -65 + y, k.eye); s.set(47, -65 + y, k.eye); s.set(48, -65 + y, "#14100c"); }
    s.set(55, -66 + y, body[2]); s.set(52, -64 + y, body[2]); s.set(53, -64 + y, body[2]);
    if (roar) for (const x of [47, 50, 53, 55]) { s.set(x, -60 + y, "#ffffff"); s.set(x, -59 + y, "#ffffff"); }
    else { s.line([44, -60 + y], [56, -60 + y], body[2]); for (const x of [46, 48, 50, 52, 54]) s.set(x, -59 + y, "#ffffff"); }
    for (const i of [0, 1, 2]) s.line([38 - i * 2, -58 + i], [39 - i * 2, -54 + i], body[2]);

    // His saddle: one whole piece behind the shoulder, leaning with the back.
    // L lit leather, M leather, D its shadow, P blanket, G gold trim
    const { leather, cloth, buckle } = C.hisSaddle, SEAT = { L: leather[1], M: leather[0], D: leather[2], P: cloth[0], G: buckle };
    s.only = [body, belly, belly[2], body[2], "#4a5058"];
    for (const [p, c, q] of [[[32, -54], [39, -51], [48, -50]], [[24, -39], [31, -28], [50, -30]]]) for (let i = 0; i <= 80; i++) {
      const f = i / 80, u = 1 - f, sx = u * u * p[0] + 2 * u * f * c[0] + f * f * q[0], sy = u * u * p[1] + 2 * u * f * c[1] + f * f * q[1];
      s.set(sx, sy + 1, leather[2]); s.only.push(leather[2]); s.set(sx, sy, leather[1]);
    }
    s.only = null;
    [
      "..............LLL.....",
      ".............LMMM.....",
      ".............MMMML....",
      "............LMMMMMGG..",
      "............MMMMMPPPG.",
      "...........LMMMMMPPPG.",
      "...........MMMMMMDPPG.",
      "..........LMMMDMMDPPPG",
      "..........MMMMDMMMDPPG",
      ".........LMMMDMMMMDPPG",
      ".........MMMDMMMMMDPPG",
      "........LMMDMMMMMDPPG.",
      "........MMMDMMMMDPPPG.",
      ".......LMMDMMMMMDPPG..",
      "......LMMMDMMMMMDPG...",
      "LLL...MMMDMMMMMDPPG...",
      "MMML.LMMDMMMMMDPPG....",
      "MMMMLMMMDMMMMMDPPG....",
      ".MMMMMMMMMMMMMDPG.....",
      ".MMMMMMMMMMMMDPPG.....",
      "..MMMMMMMMMMDPPPG.....",
      "...GPPDDDDDDDPPG......",
      "...GPPPPPPPPPPPG......",
      "...GGPPPPPPPPGG.......",
      ".....GGGGGGGG.........",
    ].forEach((row, n) => [...row].forEach((c, x) => { if (c !== ".") s.set(x + 12, n + -63, SEAT[c]); }));
    s.line([24, -38], [24, -36], leather[0]); s.line([25, -38], [25, -36], leather[2]); // stirrup
    s.line([23, -36], [23, -33], buckle); s.line([26, -36], [26, -33], buckle); s.line([23, -33], [26, -33], buckle);

    // Near arm: a round shoulder, elbow, then a hand with three clawed fingers
    s.disc(37, -43, 5.6, 6, body); s.limb([[37, -43], [37, -35], [44, -33], [51, -38]], 5, 2.3, body);
    for (const [ax, ay] of [[32, -47], [31, -46], [31, -45], [31, -44], [31, -43], [31, -42], [31, -41], [32, -40], [32, -39], [33, -38], [33, -37], [34, -36], [35, -35]]) s.set(ax, ay, body[2]); // where the arm lies against his side
    for (const [ax, ay] of [[34, -49], [35, -49], [36, -49], [37, -49], [38, -49], [39, -48]]) s.set(ax, ay, "#4a5058");
    s.line([37, -32], [43, -31], body[2]);
    s.line([40, -42], [43, -39], body[2]); s.line([44, -39], [49, -41], body[1]);
    hand([".LLL....", "LHHHHCC.", "HHHHD..C", "HHHHHCC.", "DHHHD..C", ".DHHCC..", "..DD..C."], 50, -42, { L: body[1], H: body[0], D: body[2], C: claw });
    return s.done();
  }

  // You: brown skin, short dark hair. Her: light skin, long black hair worn loose.
  function riders(breath) {
    const s = sprite(-2, 34, 31), a = C.his, b = C.hers, d = -breath;
    s.poly([[2, -14 + d], [13, -14 + d], [16, -2], [16, 0], [-1, 0], [-1, -2]], a.jacket);
    s.disc(7.5, -13 + d, 6, 3, a.jacket);
    s.line([2, -13 + d], [12, -2], a.jacket[2]); s.line([13, -13 + d], [3, -2], a.jacket[2]);
    s.set(7, -8, "#d9c9a6"); s.set(8, -8, "#d9c9a6");
    // Medium wolf cut from behind: H hair, L lighter strand, S skin (ears)
    const HAIR = [
      "....HH.HHH....",
      "...HHHHHHHH...",
      "..HHLHHHHLHH..",
      ".HHLHHHHHHLHH.",
      ".HHLHHHLHHLHH.",
      "HHLHHHHLHHHLH.",
      ".HLHHLHHLHHLHH",
      "HHHHHLHHLHHHH.",
      ".HHHHLHHHHHHH.",
      ".SHLHHHHHLHHS.",
      ".SHLHHHHHLHHS.",
      "..HHHHLHHHHH..",
      ".HHHHHLHHHHHH.",
      ".H.HH.HHH.HH..",
    ];
    HAIR.forEach((row, n) => [...row].forEach((c, x) => { if (c !== ".") s.set(x + 1, n - 29 + d, c === "S" ? a.skin[0] : c === "L" ? a.hair[1] : n ? a.hair[0] : a.hair[1]); }));

    s.poly([[18, -12 + d], [27, -12 + d], [31, -2], [31, 0], [15, 0], [16, -3]], b.jacket);
    s.disc(22.5, -11 + d, 5, 3, b.jacket);
    // her sleeve, with a cuff, and her hand resting on the ledge
    s.poly([[25, -12 + d], [28, -11 + d], [31, -5], [32, -2], [29, -2], [27, -6]], b.jacket[0]);
    s.line([29, -11 + d], [32, -4], b.jacket[1]); s.line([26, -6], [28, -1], b.jacket[2]);
    s.line([29, -2], [32, -2], b.jacket[1]);
    for (const [x, y, m] of [[30, -1, 1], [31, -1, 1], [32, -1, 1], [30, 0, 0], [31, 0, 0], [32, 0, 0], [33, 0, 0]]) s.set(x, y, b.skin[m]);
    s.disc(18.5, -18 + d, 5, 5, b.hair);
    // loose hair down her back, ends uneven
    s.poly([[14, -18 + d], [24, -18 + d], [26, -9 + d], [26, -3 + d], [17, -3 + d], [15, -11 + d]], b.hair);
    for (const [x, y, n] of [[17, -14, 7], [20, -15, 9], [23, -13, 6]]) s.line([x, y + d], [x + 1, y + n + d], b.hair[1]);
    for (const [x, y] of [[16, -21], [17, -22], [18, -22]]) s.set(x, y + d, b.hair[1]);
    // your arm around her, hand on her shoulder: L lit edge, J sleeve, D fold and cuff, S s k skin
    const ARM = [
      "LL................",
      "JJLLL.............",
      "JJJJJLLL......SS..",
      "JJJJJJJJLLLLLDSsSs",
      "DJJJJJJJJJJJJDsSsS",
      ".DJJJJJJJJJJJDsksk",
      "..DDJJJJJJJJDD.k.k",
      "....DDDDDDDD......",
    ], CLOTH = { L: a.jacket[1], J: a.jacket[0], D: a.jacket[2], S: a.skin[1], s: a.skin[0], k: a.skin[2] };
    ARM.forEach((row, n) => [...row].forEach((c, x) => { if (c !== ".") s.set(x + 12, n - 13 + d, CLOTH[c]); }));
    return s.done();
  }

  // Small, and seen from behind like the two of you: white tuft, long ears that
  // fade to black, brown back, white paws and the knot of a pink bandana
  function dog({ wag, tilt }) {
    const s = sprite(-3, 17, 21), { coat, patch, ear, scarf } = C.dog;
    s.disc(7, -5, 5, 4, patch);
    s.disc(2.5, -1.5, 1.8, 1.4, coat); s.disc(11.5, -1.5, 1.8, 1.4, coat);
    s.line([2, -4], [2, -3], coat[0]); s.line([12, -4], [12, -3], coat[0]);
    // tail curled up over the back
    s.disc(7 + wag * 0.5, -3, 1.6, 2, coat[2]);
    s.disc(7 + wag, -5, 1.6, 1.6, coat[1]);

    s.line([3, -8], [11, -8], scarf, 1); s.line([4, -7], [10, -7], scarf[2]);
    s.set(7, -8, scarf[1]); s.set(6, -7, scarf[0]); s.set(8, -7, scarf[0]); s.set(5, -6, scarf[0]); s.set(9, -6, scarf[0]);

    const x = 7 + tilt, y = -12;
    s.disc(x, y, 4, 3.4, patch);
    s.poly([[x - 2, y - 3], [x + 2, y - 3], [x + 1, y + 1], [x - 1, y + 1]], coat);
    s.line([x - 2, y - 3], [x - 3, y - 5], coat[0]); s.line([x, y - 3], [x, y - 6], coat[1]); s.line([x + 2, y - 3], [x + 3, y - 5], coat[0]);
    s.set(x - 1, y - 4, coat[1]); s.set(x + 1, y - 4, coat[1]);
    // Long silky ears: light brown where they start, wider lower down, dark at the rounded ends
    const EAR = ["..01", ".011", ".012", "0112", "0112", "0122", "1223", "2334", ".34."];
    for (const d of [-1, 1]) EAR.forEach((row, n) => [...row].forEach((c, i) => { if (c !== ".") s.set(x + d * (7 - i), y - 2 + n, ear[c]); }));
    return s.done();
  }

  // Each pose is drawn once and kept
  const kept = {};
  const keep = (key, make) => (kept[key] ||= make());
  const put = (ctx, sp, x, y, flip) => {
    if (!flip) return ctx.drawImage(sp.cv, x + sp.left, y - sp.up);
    ctx.save();
    ctx.translate(x - sp.left + 1, y - sp.up);
    ctx.scale(-1, 1);
    ctx.drawImage(sp.cv, 0, 0);
    ctx.restore();
  };

  const HIS = -84, HERS = 95; // where each one sits, from the middle of the group
  const lift = [0, 0];
  return {
    mouths: [[HIS + 55, -57], [HERS - 57, -50]],
    fly(ctx, x, y, beat, dir, tone = 6, z = 1) {
      const f = [0, 1, 2, 3, 2, 1][((Math.floor(beat) % 6) + 6) % 6];
      put(ctx, keep("fly" + [f, tone, z], () => flyer(f, tone, z)), Math.round(x), Math.round(y) + 20, dir < 0);
    },
    // roar holds the seconds left of breath for his and hers
    draw(ctx, x, y, now, dt, roar, calm, lit = 0) {
      const t = calm ? 0 : now / 1000;
      const raised = roar.map((r, i) => (lift[i] += ((r > 0 ? 1 : 0) - lift[i]) * Math.min(1, dt * 9)));
      const pose = (i, o) => ({
        roar: roar[i] > 0,
        bob: Math.sin(t * 1.3 + o) > 0 ? 0 : 1,
        tail: Math.round(2 + 2 * Math.sin(t * 1.1 + o * 2)),
        blink: !calm && (t + o * 1.7) % 4.6 < 0.14,
      });
      const his = { ...pose(0, 0), lit };
      put(ctx, keep("his" + Object.values(his), () => giant(C.hisDragon, his)), x + HIS, y);
      const hers = { ...pose(1, 2), wing: calm ? 0 : Math.round(raised[1] * 5) / 5 };
      put(ctx, keep("hers" + Object.values(hers), () => dragon(C.herDragon, hers)), x + HERS, y, true);

      const breath = Math.sin(t * 1.7) > 0.2 ? 1 : 0;
      put(ctx, keep("riders" + breath, () => riders(breath)), x - 16, y);
      const happy = roar[0] > 0 || roar[1] > 0 || t % 7 < 2.8;
      const d = { wag: happy && !calm ? Math.round(Math.sin(t * 13)) : 0, tilt: t % 9 > 7.2 ? -1 : 0 };
      put(ctx, keep("dog" + Object.values(d), () => dog(d)), x + 20, y);
    },
  };
})();
