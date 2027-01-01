// The world behind everything: storm sky, mountains, fortress, and dragonfire.
(() => {
  const canvas = document.getElementById("sky");
  const ctx = canvas.getContext("2d");
  const probe = document.getElementById("probe"); // 100svh tall: the part Safari always shows
  const calm = { matches: false }; // set to true to hold the scene still
  const back = document.createElement("canvas"), hills = document.createElement("canvas"), front = document.createElement("canvas"); // back: sky and moon. front: citadel and everything nearer

  const SKY = ["#0a0d20", "#14173a", "#251f55", "#40357a", "#674f96", "#a06f9f", "#e8a67c"];
  const SPARK = ["#ffd45e", "#ff9a4d", "#b79bff", "#fff3d6", "#ff6b5a"];
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  let W, H, V, S, fires = [], motes = [], wards = [], walk = null, tower, ledge, group, flock = [], nextFlock = 2, roar = [0, 0], stars = [], bursts = [], rockets = [], show = false, nextAuto = 0;

  // Cloud shapes, built from round puffs: [across, up, size]. The base is flat and thins out into mist.
  const CLOUDS = {
    heap: [[12, 5, 8], [25, 9, 12], [40, 14, 15], [56, 8, 12], [69, 4, 8]],
    bank: [[8, 3, 6], [22, 6, 9], [38, 5, 8], [54, 9, 11], [72, 6, 9], [89, 8, 10], [106, 4, 8], [119, 2, 5]],
    tower: [[9, 4, 8], [22, 10, 11], [33, 20, 11], [42, 11, 12], [55, 4, 9]],
    twins: [[9, 5, 8], [20, 9, 10], [32, 4, 7], [47, 3, 6], [59, 8, 10], [71, 4, 8]],
    small: [[7, 3, 6], [17, 6, 8], [28, 3, 6]],
    wisp: [[8, 3, 4], [15, 4, 5], [23, 4, 6], [32, 5, 6], [41, 4, 7], [51, 5, 6], [60, 4, 6], [68, 4, 5], [75, 3, 4]],
  };
  // Far clouds are dark and slow, near ones pale and a little quicker: [body, edge, shade]
  const TONES = [["#2a245c", "#4a3f86", "#241e50"], ["#3a3170", "#6a5ba6", "#322a63"], ["#4b3f83", "#8572ba", "#403573"]];
  let clouds = [];
  function drawCloud(shape, k, flip, [body, edge, shade]) {
    const puffs = CLOUDS[shape].map(([x, up, size]) => [x * k, up * k, size * k]);
    const w = Math.ceil(Math.max(...puffs.map((p) => p[0] + p[2]))) + 2, up = Math.ceil(Math.max(...puffs.map((p) => p[1] + p[2]))), low = Math.max(3, Math.round(6 * k));
    const art = document.createElement("canvas"), g = art.getContext("2d");
    art.width = w; art.height = up + low + 1;
    const puff = (x, y) => { let best = 0; for (const p of puffs) { const d = 1 - Math.hypot(x - p[0], (up - y - p[1]) * 1.12) / p[2]; if (d > best) best = d; } return best; };
    for (let x = 0; x < w; x++) for (let y = 0; y < art.height; y++) {
      const d = puff(x, Math.min(y, up)), k2 = (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
      if (!d || (y > up - low && (y - up + low) / (low * 2) > k2 * (0.6 + d))) continue;
      const rim = !puff(x, y - 1) || !puff(x - 1, y - 1);
      g.fillStyle = rim ? edge : !puff(x, y - 3) && k2 > 0.5 ? edge : (y / up) > 0.45 + k2 * 0.5 ? shade : body;
      g.fillRect(flip ? w - 1 - x : x, y, 1, 1);
    }
    return art;
  }
  function makeClouds() {
    const r = seeded(77), k = V / 372;
    clouds = [];
    // [how far, height in the sky, speed, shapes]. Keep the speed far below the slowest dragon (2).
    for (const [far, high, speed, shapes] of [[0, 0.3, 0.15, ["wisp", "bank", "small", "twins"]], [1, 0.41, 0.25, ["heap", "small", "bank", "tower"]], [2, 0.5, 0.4, ["bank", "twins", "heap", "bank"]]]) {
      const gap = 125 * k, n = Math.max(2, Math.ceil(W / gap));
      for (let i = 0; i < n; i++) {
        const art = drawCloud(shapes[i % shapes.length], k * (0.85 + r() * 0.35), r() > 0.5, TONES[far]);
        clouds.push({ art, x: (i + r() * 0.45 + far * 0.3) * ((W + gap) / n) - gap * 0.6, y: Math.round(V * (high + (r() - 0.5) * 0.05)) - art.height, v: speed * (0.85 + r() * 0.3) });
      }
    }
  }

  // Same city every time
  const seeded = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  function build() {
    const w = innerWidth, dpr = devicePixelRatio || 1;
    const visible = probe.offsetHeight, total = Math.max(canvas.offsetHeight, visible);
    S = Math.max(2, Math.floor(Math.min(w / 170, visible / 260) * dpr) / dpr);
    W = Math.ceil(w / S);
    H = Math.ceil(total / S);
    V = Math.floor(visible / S);
    canvas.width = back.width = hills.width = front.width = W;
    canvas.height = back.height = hills.height = front.height = H;
    let g = back.getContext("2d");
    const r = seeded(2027);
    const px = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, a | 0, b | 0); };

    // Dithered sky
    for (let y = 0; y < H; y++) {
      const f = Math.min(y / (V * 0.86), 1) ** 1.25 * (SKY.length - 1);
      const i = Math.min(f | 0, SKY.length - 2), part = f - i;
      px(0, y, W, 1, SKY[i]);
      g.fillStyle = SKY[i + 1];
      for (let x = 0; x < W; x++) if (part > (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16) g.fillRect(x, y, 1, 1);
    }

    stars = [];
    for (let i = 0; i < (W * V) / 750; i++)
      stars.push({ x: (r() * W) | 0, y: (r() * V * 0.5) | 0, p: r() * 6.3, big: r() > 0.9 });

    // A huge moon behind the citadel
    const mx = Math.round(W * 0.8), my = Math.round(V * 0.35), mr = Math.round(Math.min(W * 0.3, V * 0.23));
    for (let y = -mr - 9; y <= mr + 9; y++) for (let x = -mr - 9; x <= mr + 9; x++) {
      const d = Math.hypot(x, y), k = (BAYER[(((my + y) % 4) + 4) % 4 * 4 + (((mx + x) % 4) + 4) % 4] + 0.5) / 16;
      if (d <= mr) {
        const pit = Math.sin(x / 9 + 2) * Math.cos(y / 7 - 1) + Math.sin((x + y) / 13) * 0.5;
        px(mx + x, my + y, 1, 1, pit > 0.5 + k * 0.4 ? "#7667ad" : (-x - y) / mr > 0.2 + k ? "#b9abe0" : "#9384c6");
      } else if ((d - mr) / 9 < k * 0.8) px(mx + x, my + y, 1, 1, "#4a3f86");
    }
    stars = stars.filter((s) => Math.hypot(s.x - mx, s.y - my) > mr + 6);

    makeClouds();

    g = hills.getContext("2d");
    // Two mountain ranges, the far one with snow
    const range = (base, tall, step, color, lit, snow) => {
      let x = -step, peaks = [];
      while (x < W + step * 2) { peaks.push([x, base - tall * (0.35 + r() * 0.65)]); x += step * (0.5 + r() * 0.35); peaks.push([x, base - tall * r() * 0.3]); x += step * (0.5 + r() * 0.35); }
      for (let i = 0; i + 1 < peaks.length; i++) {
        const [x1, y1] = peaks[i], [x2, y2] = peaks[i + 1];
        for (let q = Math.floor(x1); q < x2; q++) {
          const top = Math.round(y1 + ((q - x1) / (x2 - x1)) * (y2 - y1) + (r() > 0.7 ? 1 : 0));
          px(q, top, 1, H - top, color);
          const facing = y2 > y1; // slopes that fall to the right catch the light
          if (facing) for (let y = top; y < base; y++) if ((q + y * 2) % 5 < 2 && y - top < tall * 0.5) px(q, y, 1, 1, lit);
          const cap = snow - top + ((q * 7) % 5);
          if (cap > 0) px(q, top, 1, Math.min(cap, 14), facing ? "#f3dfe0" : "#b3a3cc");
        }
      }
    };
    range(V * 0.86, V * 0.4, 46, "#62529a", "#8573b6", 0);
    range(V * 0.95, V * 0.25, 36, "#453a77", "#5c4f93", 0);

    g = front.getContext("2d");
    // The citadel, carved into its mountain, with a clock that keeps her real time
    const tx = Math.round(W * 0.8), ty = Math.round(V * 0.33);
    tower = { x: tx, y: ty };
    fires = [];
    const STONE = "#2e2854", LIT = "#5b4f8d", EDGE = "#8374b8", GLOW = "#ffc861", DARK = "#1e1a3a";
    const rock = (x0, x1, topAt, main, lit, dark) => {
      for (let x = Math.floor(x0); x < x1; x++) {
        const top = Math.round(topAt(x) + r() * 2);
        px(x, top, 1, H, main);
        px(x, top, 1, 1, lit);
        for (let y = top + 1; y < H; y++) {
          const crack = Math.sin(x / 3.1 + Math.sin(y / 9) * 2.2) + Math.sin(y / 5 + x / 7) * 0.6;
          if (crack > 1.15) px(x, y, 1, 1, lit); else if (crack < -1.05) px(x, y, 1, 1, dark);
        }
      }
    };
    const wall = (x, y, w, h) => {
      px(x, y, w, h, STONE);
      px(x, y, Math.max(2, w >> 3), h, LIT); px(x + w - 2, y, 2, h, DARK);
      for (let j = y + 3; j < y + h; j += 5) for (let i = x + 4 + ((j - y) % 2) * 4; i < x + w - 4; i += 9) if (r() > 0.45) px(i, j, 4, 1, "#231e44");
    };
    const battlement = (x, y, w) => { px(x, y, w, 3, EDGE); px(x, y + 3, w, 1, DARK); for (let i = x; i < x + w; i += 6) px(i, y - 3, 3, 3, EDGE); };
    const lancet = (x, y, on = r() > 0.25) => { const c = on ? GLOW : DARK; px(x, y, 1, 1, c); px(x - 1, y + 1, 3, 6, c); if (on) px(x, y + 2, 1, 5, "#ffe9a8"); };
    const roof = (cx, base, w, h) => {
      for (let i = 0; i < h; i++) {
        const half = Math.round((w / 2 + 2) * (i / h) ** 1.2), y = base - h + i;
        px(cx - half, y, half * 2 + 1, 1, i % 4 === 3 ? "#2b2557" : "#3b3372"); px(cx - half, y, Math.max(1, half * 0.6), 1, "#6c5fae");
      }
      px(cx, base - h - 5, 1, 6, GLOW);
    };
    const turret = (cx, top, w, bottom, h) => {
      wall(cx - (w >> 1), top, w, bottom - top);
      px(cx - (w >> 1) - 1, top, w + 2, 2, EDGE);
      roof(cx, top, w, h);
      for (let y = top + 6; y < bottom - 8; y += 15) lancet(cx, y);
    };
    const banner = (x, y, h, c, c2) => { px(x - 1, y - 1, 8, 1, GLOW); for (let i = 0; i < h; i++) { const n = i > h - 4 ? i - h + 4 : 0; px(x + n, y + i, 6 - n * 2, 1, c); } px(x + 2, y + 3, 2, h - 9, c2); px(x + 1, y + 5, 4, 1, c2); };

    // The near cliff, with the turret where the crossing starts
    const deck = Math.round(V * 0.645), cl = Math.round(Math.min(W * 0.15, 40));
    rock(0, cl + 14, (x) => deck + 2 + Math.max(0, x - cl) ** 1.7 * 1.6, "#3a3168", "#6153a0", "#2a234f");
    turret(cl - 14, Math.round(V * 0.52), 16, deck + 4, 22);
    battlement(cl - 24, deck - 4, 28); wall(cl - 24, deck, 28, 7);
    fires.push([cl + 1, deck - 8]);

    // The parapet: one narrow line of uneven stone, high over the valley
    const far = tx - 34;
    for (let x = cl; x < far; x++) {
      const q = (x - cl) % 30, arch = 3 + Math.round((1 - Math.sin((q / 30) * Math.PI)) ** 1.4 * 13);
      const up = r() > 0.75 ? 1 : 0;
      px(x, deck - up, 1, arch + up, STONE); px(x, deck - up, 1, 1, EDGE);
      if ((x - cl) % 7 === 0) px(x, deck + 1, 1, 2, DARK);
      if (q < 3 && x > cl + 6) { px(x, deck, 1, V * 0.24, STONE); if (q === 0) px(x, deck + 2, 1, V * 0.24, LIT); }
    }
    // The near cliff climbs over the foot of its turret too
    const nick = seeded(47), CLIMB = [[-29, 13, 4], [-20, 6, 3], [-11, 9, 3.4], [-3, 5, 3], [5, 9, 3]];
    for (let x = 0; x < cl + 6; x++) {
      const d = x - cl;
      let up = 0, side = 0;
      for (const [c, tall, wide] of CLIMB) { const h = tall * Math.exp(-Math.abs(d - c) / wide); if (h > up) { up = h; side = d - c; } }
      const seat = deck + 8 + Math.max(0, d - 4) * 2, top = Math.round(seat - up - nick() * 1.6);
      for (let y = deck + 1; y < Math.max(seat + 6, deck + 6 + Math.max(0, d) ** 1.7 * 1.6); y++) { // down to where the cliff begins
        const k = (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16, crack = Math.sin(x / 3.1 + Math.sin(y / 9) * 2.2) + Math.sin(y / 5 + x / 7) * 0.6;
        const cliff = crack > 1.15 ? "#6153a0" : crack < -1.05 ? "#2a234f" : "#3a3168";
        if (y < top) { if (d < 4 && (y - deck) / 9 > k) px(x, y, 1, 1, cliff); continue; }
        const deep = (y - top) / 14;
        px(x, y, 1, 1, y > seat && deep > k ? cliff : side < 0 ? (y - top < 2 ? "#7d6db6" : deep < k ? "#54478d" : "#3a3168") : y - top < 1 ? "#54478d" : deep < k ? "#2a234f" : "#352c61");
      }
    }
    walk = { a: cl + 4, b: far - 2, y: deck };

    // The mountain it grows out of
    const crag = V * 0.66;
    // Its near shoulder is a cliff that carries the end of the crossing
    rock(tx - 72, W, (x) => {
      const d = x - tx;
      if (d < -64) return deck + 7 + (-64 - d) ** 1.9;
      if (d < -34) return deck + 5 + Math.sin(d / 2.6) * 1.2;
      return crag - 8 - Math.max(0, d - 10) * 0.55 + Math.sin(d / 5) * 3;
    }, "#352d62", "#5a4d95", "#251f48");
    // Keep, turrets and clock tower
    turret(tx + 27, Math.round(V * 0.43), 15, crag, 27);
    turret(tx - 24, Math.round(V * 0.5), 13, crag + 12, 21);
    wall(tx - 34, V * 0.585, 74, V * 0.13); battlement(tx - 36, V * 0.585, 78);
    turret(tx + 42, Math.round(V * 0.54), 13, crag + 14, 18);
    for (const x of [tx - 27, tx - 19, tx + 19, tx + 27]) lancet(x, Math.round(V * 0.615));
    // Gate at the end of the crossing
    px(tx - 32, deck - 9, 7, 10, DARK); px(tx - 31, deck - 11, 5, 2, DARK); px(tx - 30, deck - 8, 3, 9, GLOW);

    wall(tx - 13, ty - 17, 27, crag - ty + 30);
    for (const s of [-1, 1]) { for (let i = 0; i < 26; i++) px(tx + s * (14 + (i * i) / 90), V * 0.585 - 27 + i, 2, 2, EDGE); }
    for (const x of [tx - 15, tx + 13]) { px(x, ty - 26, 3, 9, EDGE); px(x + 1, ty - 31, 1, 5, GLOW); }
    roof(tx, ty - 18, 25, 34);
    battlement(tx - 15, ty - 19, 31); px(tx - 15, ty + 15, 31, 3, EDGE); px(tx - 13, ty + 18, 27, 1, DARK);
    for (let y = ty + 24; y < crag - 4; y += 15) { lancet(tx - 7, y); lancet(tx + 7, y); }
    banner(tx - 3, ty + 21, Math.min(34, crag - ty - 24), "#7a2740", GLOW);
    for (let y = -12; y <= 12; y++)
      for (let x = -12; x <= 12; x++) {
        const d = Math.hypot(x, y);
        if (d < 12.4) px(tx + x, ty + y, 1, 1, d > 11 ? "#4c3226" : d > 9.8 ? "#c08a4a" : "#ffe2a0");
      }
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      px(Math.round(tx + Math.sin(a) * 8.4), Math.round(ty - Math.cos(a) * 8.4), 1, 1, "#8a5a3c");
    }
    fires.push([tx - 35, deck - 6]);

    // Broken rock climbing over the foot of the walls, so the citadel rises out of its mountain
    const foot = Math.round(V * 0.7), chip = seeded(31);
    let jag = 0, hold = 0;
    const rim = {};
    for (let x = tx - 35; x < Math.min(W, tx + 50); x++) {
      const d = x - tx;
      if (--hold < 0) { jag = Math.round(chip() * 4); hold = 1 + chip() * 3; }
      const top = Math.round(Math.max(deck + 6, foot - Math.max(0, -22 - d) * 1.1 - Math.max(0, d - 38) * 0.7 - Math.abs(Math.sin(d / 8.5 + 0.6)) * 6) + jag);
      rim[d] = top;
      // The wall wears away into rock: the lower it gets, the more of it is mountain
      const fade = 24 + Math.sin(d / 6) * 5, from = Math.round(top - fade), old = g.getImageData(x, from, 1, top - from).data;
      for (let y = from; y < V * 0.735; y++) {
        if (y < top) {
          const p = (y - from) * 4, k = (BAYER[((y % 4) + 4) % 4 * 4 + ((x % 4) + 4) % 4] + 0.5) / 16;
          if (old[p + 3] < 255 || old[p] > 150 || ((y - from) / fade) ** 1.3 < k) continue; // keep the windows lit
        }
        const crack = Math.sin(x / 3.1 + Math.sin(y / 9) * 2.2) + Math.sin(y / 5 + x / 7) * 0.6;
        px(x, y, 1, 1, crack > 1.15 ? "#5a4d95" : crack < -1.05 ? "#251f48" : "#352d62");
      }
    }
    // Ridges of the mountain climbing the walls, tallest where the towers stand
    const RIDGES = [[-35, 15, 5], [-23, 9, 4], [-13, 27, 3.4], [0, 13, 4], [13, 22, 3.4], [23, 10, 4], [35, 25, 3.8], [50, 30, 5]];
    for (let x = tx - 35; x < Math.min(W, tx + 50); x++) {
      const d = x - tx;
      let up = 0, side = 0;
      for (const [c, tall, wide] of RIDGES) { const h = tall * Math.exp(-Math.abs(d - c) / wide); if (h > up) { up = h; side = d - c; } }
      const top = Math.round(rim[d] - up - chip() * 1.6);
      for (let y = top; y < rim[d] + 5; y++) {
        const deep = (y - top) / 16, k = (BAYER[((y % 4) + 4) % 4 * 4 + ((x % 4) + 4) % 4] + 0.5) / 16;
        if (deep > k + 0.35 && y > rim[d] - 3) continue; // the ridge settles into the cliff below it
        px(x, y, 1, 1, side < 0 ? (y - top < 2 ? "#7566ac" : deep < k ? "#4d4184" : "#3c336b") : y - top < 1 ? "#4d4184" : deep < k ? "#272050" : "#322a5d");
      }
    }

    // The wards: two thin arcs of magic over the valley
    wards = [];
    for (const [k, n] of [[0.72, 90], [0.79, 100]]) for (let i = 0; i <= n; i++) {
      const a = Math.PI + (i / n) * Math.PI;
      wards.push([W * 0.42 + Math.cos(a) * W * k, V * 0.72 + Math.sin(a) * V * k * 0.62, i]);
    }
    // Drifting lights
    motes = Array.from({ length: Math.round(W / 14) }, () => ({ x: r() * W, y: V * (0.56 + r() * 0.36), p: r() * 6.3, v: 1 + r() * 2.5, c: r() > 0.4 ? "#c9b0ff" : "#ffd98a" }));

    // Mist in the valley, so everyone on the ledge stands out against it
    ledge = V - 9;
    for (let y = Math.round(V * 0.76); y < ledge; y++) {
      const f = (y - V * 0.76) / (ledge - V * 0.76);
      for (let x = 0; x < W; x++) {
        const wave = Math.sin(x / 19 + y / 7) * 0.12 + Math.sin(x / 7 - y / 11) * 0.05;
        const k = (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
        if (f * 2.6 + wave > k) px(x, y, 1, 1, f + wave - 0.45 > k ? "#a893c6" : "#9280b8");
      }
    }

    // The ledge
    px(0, ledge, W, H, "#1b1730");
    px(0, ledge, W, 1, "#a18fc8"); px(0, ledge + 1, W, 2, "#5a4f86");
    for (let y = ledge + 3, n = 0; y < H; y += 6, n++) {
      px(0, y + 5, W, 1, "#120f22");
      for (let x = (n % 2) * 9 - 4; x < W; x += 19) { px(x, y, 1, 6, "#120f22"); if (r() > 0.6) px(x + 3, y + 1, 7, 1, "#2c2649"); }
    }
    // Runes cut into the stone
    const RUNES = ["101111101", "110101011", "010111010", "111010010", "101010111"];
    for (let x = 9, n = 0; x < W; x += 24, n++) [...RUNES[n % 5]].forEach((on, i) => { if (on === "1") px(x + (i % 3), ledge + 4 + ((i / 3) | 0), 1, 1, "#a58cff"); });
    group = Math.round(W > V ? W * 0.26 : W * 0.5 - 5);
  }

  // Shapes the fireworks can open into
  const heartShape = (size) => {
    const pts = [];
    for (const k of [1, 0.84, 0.5])
      for (let i = 0; i < 54 * k; i++) {
        const t = (i / (54 * k)) * 6.283;
        pts.push([(16 * Math.sin(t) ** 3 * size * k) / 16, (-(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * size * k) / 16]);
      }
    return pts;
  };
  const DIGIT = {
    0: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    2: ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
    7: ["11111", "00001", "00010", "00100", "00100", "01000", "01000"],
  };
  const yearShape = (gap) => [..."2027"].flatMap((d, n) =>
    DIGIT[d].flatMap((row, y) => [...row].flatMap((on, x) => on === "1" ? [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]].map(([a, b]) => [(n * 6 + x + a - 11.5) * gap, (y + b - 3) * gap]) : [])));

  // Firework designs. Each spark is [across, down, color, how much it droops, how long its streak of light lasts]
  const STAY = 99; // the streak stays lit all the way from the middle
  const TWO = [["#ffd45e", "#ff6b5a"], ["#b79bff", "#fff3d6"], ["#7fdcff", "#b79bff"], ["#ff9ab0", "#ffd45e"], ["#9df0c0", "#fff3d6"]];
  const line = (n, f) => Array.from({ length: n }, (_, i) => f(i / n, i));
  const disc = (cx, cy, rad, n, c) => line(n, (_, i) => { const a = i * 2.4, d = rad * Math.sqrt((i + 0.5) / n); return [cx + Math.cos(a) * d, cy + Math.sin(a) * d, c]; });
  const FIREWORKS = {
    classic: (R, a, b) => { const mix = Math.random() > 0.6; return line(66, () => { const w = Math.random() * 6.283, d = R * (0.3 + Math.sqrt(Math.random()) * 0.8); return [Math.cos(w) * d, Math.sin(w) * d, mix ? SPARK[(Math.random() * SPARK.length) | 0] : d < R * 0.62 ? b : a, 2, 0.5]; }); },
    dahlia: (R, a, b) => { const half = Math.random() > 0.5; return line(44, (k, i) => { const w = k * 6.283, d = R * (i % 2 ? 1.15 : 0.8 + Math.random() * 0.2); return [Math.cos(w) * d, Math.sin(w) * d, (half ? Math.cos(w - 0.8) > 0 : i % 2) ? a : b, 2.5, STAY]; }); },
    planet: (R, a, b) => [...disc(0, 0, R * 0.52, 46, a), ...line(64, (q) => { const u = Math.cos(q * 6.283) * R * 1.15, v = Math.sin(q * 6.283) * R * 0.3; return [u * 0.94 + v * 0.34, v * 0.94 - u * 0.34, b]; })],
    star: (R, a, b) => [1, 0.55].flatMap((k, n) => line(n ? 40 : 70, (q) => {
      const s = q * 10, i = Math.floor(s), f = s - i, at = (j) => { const w = -1.571 + j * 0.6283, d = R * 1.1 * k * (j % 2 ? 0.45 : 1); return [Math.cos(w) * d, Math.sin(w) * d]; };
      const [x1, y1] = at(i), [x2, y2] = at(i + 1);
      return [x1 + (x2 - x1) * f, y1 + (y2 - y1) * f, n ? b : a];
    })),
    flower: (R, a, b) => [...line(100, (q) => { const w = q * 6.283, d = R * (0.5 + 0.55 * Math.abs(Math.cos(w * 2.5))); return [Math.sin(w) * d, -Math.cos(w) * d, a]; }), ...disc(0, 0, R * 0.26, 18, b)],
    willow: (R) => line(34, (k, i) => { const w = k * 6.283, d = R * (i % 2 ? 1.1 : 0.75); return [Math.cos(w) * d, Math.sin(w) * d * 0.85 - R * 0.2, i % 2 ? "#ff9a4d" : "#ffe08a", 7, STAY]; }),
    paw: (R) => [...disc(0, R * 0.38, R * 0.5, 52, "#fff3d6"), ...[[-0.78, -0.12], [-0.3, -0.62], [0.3, -0.62], [0.78, -0.12]].flatMap(([x, y]) => disc(x * R, y * R, R * 0.23, 15, "#ffb58a"))],
    rings: (R, a, b) => [[1.1, 52, a], [0.7, 34, b], [0.3, 14, a]].flatMap(([k, n, c]) => line(n, (q) => [Math.cos(q * 6.283) * R * k, Math.sin(q * 6.283) * R * k, c])),
  };
  // One in every four is the classic burst. The new designs share the rest, each once before any repeats.
  let bag = [], four = [], shown;
  const nextDesign = () => {
    if (!four.length) {
      four = Array.from({ length: 3 }, () => {
        if (!bag.length) {
          bag = Object.keys(FIREWORKS).filter((k) => k !== "classic").sort(() => Math.random() - 0.5);
          if (bag[bag.length - 1] === shown) bag.reverse();
        }
        return (shown = bag.pop());
      });
      four.splice(1 + ((Math.random() * 3) | 0), 0, "classic"); // never first, so never twice in a row
    }
    return four.shift();
  };
  const firework = (kind, R) => FIREWORKS[kind || nextDesign()](R, ...TWO[(Math.random() * TWO.length) | 0]);

  function burst(x, y, shape, color, hold = 1.5) {
    bursts.push({
      x, y, t: 0, hold,
      bits: shape.map(([dx, dy, own, g = 0, tail = 0.16]) => ({ dx, dy, g, tail, c: own || color || SPARK[(Math.random() * SPARK.length) | 0] })),
    });
  }
  let turn = 0;
  // His fins light up from the tail to the head, the beam leaves when the last one is lit, and the glow
  // goes out once the beam has left his mouth. All in seconds since he started to charge.
  const CHARGE = 0.65, BEAM = 0.85, FADE = 0.55;
  let glow = 99;
  const finsLit = () => glow < CHARGE ? Math.min(7, Math.floor((glow / CHARGE) * 8)) : glow < CHARGE + BEAM ? 8 : Math.max(0, Math.ceil(8 * (1 - (glow - CHARGE - BEAM) / FADE)));
  function send(x, y, then, both) {
    if (calm.matches) return then();
    // The two take turns, or breathe together for a heart
    const m = Cast.mouths.map(([a, b]) => [group + a, ledge + b]);
    const who = both ? [0, 1] : [(turn = 1 - turn)];
    let wait = 0;
    if (who[0] === 0) {
      if (glow >= CHARGE + BEAM) glow = 0; // starts to charge
      else if (glow > CHARGE) glow = CHARGE; // still lit, so he can fire again right away
      wait = CHARGE - glow;
    }
    who.forEach((w, i) => {
      rockets.push({ x, y, w, fx: m[w][0], fy: m[w][1], cold: w === 0, t: -wait / 0.75, then: i ? null : then });
    });
  }

  // Words on the screen, in its own pixels: [left, top, right, bottom, hides what is behind it]
  let lanes = [], words = () => [];
  const free = (x, y, w, h, all = true) => words().every(([l, t, r, b, solid]) => (!all && !solid) || x + w < l / S || x - w > r / S || y + h < t / S || y - h > b / S);
  // The next firework's place: each part of the sky in turn, left to right mixed up. Beside the words where
  // there is room, else behind them, but never behind the envelope or a button.
  function openSpot(r) {
    for (let k = 0; k < 5; k++) {
      if (!lanes.length) lanes = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5);
      const lane = lanes.pop();
      for (let i = 0; i < 24; i++) {
        const x = W * (0.1 + (lane + Math.random()) * 0.16), y = V * (0.09 + Math.random() * 0.36);
        if (free(x, y, i < 12 ? r : r * 0.7, i < 12 ? r : r * 0.7, i < 12)) return [x / W, y / V];
      }
    }
  }

  const api = {
    // x and y are fractions of the visible screen
    pop(x, y, kind) {
      send(x * W, y * V, () => burst(x * W, y * V, firework(kind, Math.min(Math.min(W, V) * 0.13, 34)), null, 2.3));
    },
    heart(x = 0.5, y = 0.24, size = 0.2, color = "#ffc2c8") {
      send(x * W, y * V, () => burst(x * W, y * V, heartShape(Math.min(W, V * 0.8) * size), color, 2.6), true);
    },
    year(x = 0.5, y = 0.2) {
      send(x * W, y * V, () => burst(x * W, y * V, yearShape(Math.min(W * 0.028, V * 0.021)), "#ffd45e", 3.4), true);
    },
    // 2027 in the middle of the screen, or as near to it as the words allow
    yearInMiddle() {
      const gap = Math.min(W * 0.028, V * 0.021);
      let y = 0.5;
      while (y < 0.68 && !free(W / 2, V * y, gap * 12.5, gap * 4 + 3)) y += 0.01;
      api.year(0.5, y);
      return y;
    },
    keepClear(list) { words = list; },
    rest(seconds) { nextAuto = seconds; }, // no fireworks of their own for this long
    setShow(on) { show = on; nextAuto = 1.2; },
    toFraction: (cx, cy) => [cx / S / W, cy / S / V],
  };
  window.Scene = api;

  const DEPTH = [
    { z: [0.2, 0.28], v: [2, 3.5], flap: 200, y: [0.1, 0.42], n: 3 },
    { z: [0.34, 0.42], v: [4, 7], flap: 175, y: [0.12, 0.42], n: 2 },
    { z: [0.52, 0.6], v: [8, 11], flap: 155, y: [0.16, 0.4], n: 1 },
  ];
  const MOST = 6; // dragons in the sky at once; the far, slow ones leave two places for the near ones
  function sendFlock(d, already) {
    const k = DEPTH[d], pick = ([a, b]) => a + Math.random() * (b - a), dir = Math.random() > 0.5 ? 1 : -1;
    const v = pick(k.v) * dir, y = V * pick(k.y), x = already ? Math.random() * W : dir > 0 ? -30 : W + 30;
    for (let i = 0, n = 1 + ((Math.random() * k.n) | 0); i < n && flock.length < (d ? MOST : MOST - 2); i++)
      flock.push({ d, v, x: x - dir * i * 40 * k.z[1], y: y + (i % 2 ? 9 : -5) * i * k.z[1], z: Math.round(pick(k.z) * 20) / 20, flap: k.flap, tone: d * 3 + ((Math.random() * 3) | 0), p: Math.random() * 6 });
  }

  function draw(dt, now) {
    ctx.drawImage(back, 0, 0);
    for (const s of stars) {
      const glow = calm.matches ? 0.7 : 0.55 + 0.45 * Math.sin(now / 900 + s.p);
      ctx.globalAlpha = glow;
      ctx.fillStyle = "#e6eefc";
      ctx.fillRect(s.x, s.y, 1, 1);
      if (s.big) { ctx.globalAlpha = glow * 0.5; ctx.fillRect(s.x - 1, s.y, 3, 1); ctx.fillRect(s.x, s.y - 1, 1, 3); }
    }
    ctx.globalAlpha = 1;

    for (const c of clouds) {
      if (!calm.matches) c.x += c.v * dt;
      if (c.x > W + 8) c.x = -c.art.width - 8 - Math.random() * 30;
      ctx.drawImage(c.art, Math.round(c.x), c.y);
    }
    ctx.drawImage(hills, 0, 0);

    // Dragons crossing the sky, at three distances. The far ones pass behind the citadel.
    if (!calm.matches) {
      if (!flock.length && nextFlock > 1.9) for (let i = 0; i < 4; i++) sendFlock(i < 3 ? 0 : 1, true);
      if ((nextFlock -= dt) < 0) { nextFlock = 3.5 + Math.random() * 4; sendFlock([0, 0, 1, 1, 2][(Math.random() * 5) | 0]); }
    }
    const fly = (near) => { for (const f of flock) if (f.d === near) Cast.fly(ctx, f.x, f.y + Math.sin(now / 900 + f.p) * (1 + f.d), now / f.flap + f.p, f.v, f.tone, f.z); };
    flock = flock.filter((f) => { f.x += f.v * dt; return f.x > -90 && f.x < W + 90; });
    fly(0);
    ctx.drawImage(front, 0, 0);

    const t = calm.matches ? 0 : now / 1000;
    for (const [x, y, i] of wards) {
      const a = 0.16 + 0.34 * Math.max(0, Math.sin(i / 7 - t * 0.9)) ** 3;
      ctx.globalAlpha = a; ctx.fillStyle = i % 9 ? "#b79bff" : "#efe6ff";
      ctx.fillRect(x | 0, y | 0, 1, 1);
      if (i % 9 === 0) { ctx.fillRect((x | 0) - 1, y | 0, 3, 1); ctx.fillRect(x | 0, (y | 0) - 1, 1, 3); }
    }
    ctx.globalAlpha = 1;
    // Braziers at both ends of the crossing
    for (const [x, y] of fires) {
      ctx.fillStyle = "#1a1530"; ctx.fillRect(x - 2, y + 1, 5, 2); ctx.fillRect(x, y + 3, 1, 4);
      const f = Math.floor(t * 9 + x) % 3;
      ctx.fillStyle = "#ff8a3c"; ctx.fillRect(x - 1, y - 2, 3, 3); ctx.fillRect(x + f - 1, y - 4, 1, 2);
      ctx.fillStyle = "#ffe08a"; ctx.fillRect(x, y - 1, 1, 2);
    }
    // One cadet making the crossing with a lantern
    if (walk) {
      const n = walk.b - walk.a, p = calm.matches ? n * 0.6 : (t * 3.2) % (n + 30), x = Math.round(walk.a + p);
      if (p < n) {
        ctx.fillStyle = "#120e24"; ctx.fillRect(x, walk.y - 6, 2, 5); ctx.fillRect(x - (Math.floor(t * 4) % 2), walk.y - 2, 1, 2); ctx.fillRect(x + 1, walk.y - 2, 1, 2);
        ctx.fillStyle = "#ffd45e"; ctx.fillRect(x + 3, walk.y - 4, 1, 2);
      }
    }
    // Drifting lights
    for (const m of motes) {
      const x = (((m.x + t * m.v) % W) + W) % W | 0, y = (m.y + Math.sin(t * 0.8 + m.p) * 5) | 0, a = 0.45 + 0.4 * Math.sin(t * 1.7 + m.p * 3);
      ctx.fillStyle = m.c;
      ctx.globalAlpha = Math.max(0.1, a * 0.4); ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3);
      ctx.globalAlpha = Math.max(0.2, a); ctx.fillRect(x, y, 1, 1);
    }
    ctx.globalAlpha = 1;

    // The tower shows her real local time
    const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60, h = (d.getHours() % 12) + m / 60;
    hand(ctx, tower.x, tower.y, (h * Math.PI) / 6, 5, "#5a2f2a");
    hand(ctx, tower.x, tower.y, (m * Math.PI) / 30, 8, "#5a2f2a");

    if (show && !calm.matches && (nextAuto -= dt) < 0) {
      nextAuto = 3.2 + Math.random() * 2.6;
      const heart = W > V && Math.random() > 0.8, at = openSpot(heart ? 38 : 32);
      if (!at) nextAuto = 0.6; else heart ? api.heart(...at, 0.12) : api.pop(...at);
    }

    fly(1); fly(2);

    roar = roar.map((r) => Math.max(0, r - dt));
    glow += dt;
    for (const r of rockets) if (!r.out && r.t + dt / 0.75 >= 0) { r.out = true; roar[r.w] = r.w ? 1.1 : BEAM; } // the mouth opens as the fire leaves
    Cast.draw(ctx, group, ledge, now, dt, roar, calm.matches, finsLit());

    // Dragonfire
    rockets = rockets.filter((r) => {
      r.t += dt / 0.75;
      if (r.t >= 1.9) return false;
      if (r.t >= 1 && r.then) { r.then(); r.then = null; }
      const n = 110; // his and hers are the same size, only the colors differ
      for (let j = 0; j < n; j++) {
        const i = (j / n) * 26, q = r.t - i * 0.034;
        if (q < 0 || q > 1) continue;
        const e = 1 - (1 - q) ** 2, spread = 1.5 + (i / 26) * 5.5;
        const x = r.fx + (r.x - r.fx) * q + (Math.random() - 0.5) * spread, y = r.fy + (r.y - r.fy) * e + (Math.random() - 0.5) * spread;
        ctx.fillStyle = r.cold ? (i < 7 ? "#e9fcff" : i < 14 ? "#8fe3ff" : i < 21 ? "#3fb4ff" : "#3f7be0") : i < 7 ? "#fff3d6" : i < 14 ? "#ffd45e" : i < 21 ? "#ff8a3c" : "#d0568f";
        const big = i < 20 ? 2 : 1;
        ctx.fillRect(x | 0, y | 0, big, big);
      }
      return true;
    });

    bursts = bursts.filter((b) => {
      b.t += dt;
      // A flash, then every spark shoots out fast, slows down and droops, drawing a streak of light behind it
      const OPEN = 1, s = calm.matches ? OPEN : b.t, far = (q) => 1 - (1 - Math.min(Math.max(q, 0) / OPEN, 1)) ** 3;
      const late = calm.matches ? 0 : Math.max(0, b.t - b.hold * 0.6), sink = late * late * 4;
      // At the end the whole shape dims as one, and it melts into the sky
      const out = Math.min(1, Math.max(0, (b.t - b.hold + 0.5) / 1)), soft = 1 - out * out * (3 - 2 * out), size = out < 0.55 ? 2 : 1;
      if (b.t < 0.22 && !calm.matches) {
        const r = Math.round(3 + b.t * 22);
        for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
          const d = Math.hypot(x, y) / r;
          if (d > 1 || (d > 0.45 && (BAYER[((y & 3) * 4) + (x & 3)] + 0.5) / 16 > (1.15 - d) * (1 - b.t / 0.3))) continue;
          ctx.fillStyle = d < 0.45 ? "#fff" : "#ffe9b8"; ctx.fillRect(Math.round(b.x) + x, Math.round(b.y) + y, 1, 1);
        }
      }
      const to = far(s);
      for (const shade of [true, false]) for (const p of b.bits) {
        const at = (o) => { const q = OPEN * (1 - Math.cbrt(1 - o)); return [Math.round(b.x + p.dx * o), Math.round(b.y + p.dy * o + p.g * q * q * 0.6 + sink)]; };
        const start = p.tail === STAY ? 0 : p.tail > 0.3 ? Math.min(far(s - p.tail), to * 0.68) : calm.matches ? to : far(s - p.tail), fall = p.g * 0.6 * Math.max(0, s * s - OPEN);
        const n = Math.ceil(Math.hypot(p.dx, p.dy) * (to - start));
        if (shade) ctx.fillStyle = "#2a1244";
        let px, py;
        for (let i = 0; i < n; i++) {
          const k = i / n, o = start + (to - start) * k, [x, y0] = at(o), y = Math.round(y0 + fall * o * o);
          if (x === px && y === py) continue;
          px = x; py = y;
          if (shade && o < 0.25) continue; // the middle only glows
          ctx.globalAlpha = soft * (shade ? soft * 0.45 : p.tail === STAY && o < 0.34 ? 0.9 : 0.35 + Math.ceil(k * 4) * 0.15);
          if (!shade) ctx.fillStyle = p.tail === STAY && o < 0.34 ? "#fff3d6" : p.c;
          ctx.fillRect(x + (shade ? 1 : 0), y + (shade ? 1 : 0), 1, 1);
        }
        const [x, y0] = at(to), y = Math.round(y0 + fall);
        ctx.globalAlpha = shade ? soft * soft : soft;
        if (!shade) ctx.fillStyle = b.t < 0.16 ? "#fff" : p.c;
        ctx.fillRect(x + (shade ? 1 : 0), y + (shade ? 1 : 0), size, size);
      }
      ctx.globalAlpha = 1;
      return b.t < b.hold + 0.5;
    });
  }

  function hand(c, x, y, a, len, color) {
    c.fillStyle = color;
    for (let i = 0; i <= len; i++) c.fillRect(Math.round(x + Math.sin(a) * i), Math.round(y - Math.cos(a) * i), 1, 1);
  }
  api.hand = hand;

  let last = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    if (now - last < 15) return; // no need for 120 frames a second
    draw(Math.min((now - last) / 1000, 0.1), now);
    last = now;
  }

  let size = "";
  function resize() {
    const next = [innerWidth, probe.offsetHeight, canvas.offsetHeight].join();
    if (next !== size) { size = next; build(); }
  }
  addEventListener("resize", resize);
  resize();
  requestAnimationFrame(loop);
})();
