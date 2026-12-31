(() => {
  const L = window.LETTER;
  const $ = (s) => document.querySelector(s);
  // The page plays its small, gentle animations even when the phone has Reduce Motion on: they are the gift.
  // Set this to true to make everything stand still.
  const calm = false;
  const lessMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const intro = $("#intro"), story = $("#story"), envelope = $("#envelope"), env = $(".env");

  /* ---------- Countdown, in her own time zone ---------- */
  // Add ?midnight to the address to see midnight arrive after 10 seconds.
  const test = new URLSearchParams(location.search).has("midnight");
  const midnight = test ? Date.now() + 10000 : new Date(2027, 0, 1).getTime();
  let arrived = Date.now() >= midnight;

  function tick() {
    const s = Math.ceil((midnight - Date.now()) / 1000);
    if (s > 0) {
      const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60;
      $("#left").textContent = [d && d + "d", (d || h) && h + "h", (d || h || m) && m + "m", !d && (s % 60) + "s"].filter(Boolean).join(" ");
      $("#leftNote").textContent = "left of 2026";
      setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
      return;
    }
    $("#left").textContent = "It’s 2027";
    $("#leftNote").textContent = "and this is for you";
    Scene.setShow(true);
    if (!arrived) {
      arrived = true;
      Scene.year(innerWidth > innerHeight ? 0.5 : 0.37, story.hidden ? 0.31 : innerWidth > innerHeight ? 0.2 : 0.63);
      setTimeout(() => (innerWidth > innerHeight || story.hidden ? Scene.heart(0.45, 0.3) : Scene.heart(0.6, 0.48, 0.15)), 4200);
    }
  }
  tick();

  /* ---------- Envelope, drawn pixel by pixel ---------- */
  const paint = (el, fn) => {
    const c = el.getContext("2d");
    c.clearRect(0, 0, el.width, el.height);
    for (let y = 0; y < el.height; y++) for (let x = 0; x < el.width; x++) {
      const color = fn(x, y);
      if (color) { c.fillStyle = color; c.fillRect(x, y, 1, 1); }
    }
  };
  const slope = (x, depth) => depth * (1 - Math.abs(x - 47.5) / 48);
  // Dragon scales, for the edges of the envelope and the letter
  const stripe = (x, y) => {
    const row = Math.floor(y / 4), u = (((x + (row % 2) * 4) % 8) + 8) % 8 - 3.5, v = y - row * 4;
    if (Math.abs(Math.hypot(u, v + 0.6) - 3.8) < 0.62) return "#8f7cc9";
    return v < 1 && Math.abs(u) < 1 ? "#ffd45e" : row % 2 ? "#2c4a86" : "#2d2648";
  };

  // The lining inside: plum with small gold stars, seen once the flap is up
  const lining = (x, y) => {
    const row = Math.floor(y / 6), u = ((x + (row % 2) * 6) % 12) - 6, v = (y % 6) - 3;
    return !u && !v ? "#ffd45e" : Math.abs(u) + Math.abs(v) === 1 ? "#8a5f9e" : "#4a2560";
  };
  paint($(".e-back"), (x, y) => (x < 2 || x > 93 || y > 59 ? "#a08a62" : y < 2 ? "#3a1b4d" : lining(x, y)));
  paint($(".e-front"), (x, y) => {
    const v = slope(x, 34);
    if (y < v) return;
    if (y < v + 1) return "#bfa878";
    if (x < 4 || x > 91 || y > 57) return stripe(x, y);
    return Math.abs(y - (62 - (Math.min(x, 95 - x) * 27) / 48)) < 0.6 ? "#d3bf94" : "#ead9b4";
  });
  paint($(".e-flap"), (x, y) => {
    const v = slope(x, 36);
    if (y > v) return;
    if (y > v - 1.4) return "#a38c60";
    return y < 4 ? stripe(x, y) : "#dcc89d";
  });
  const flapInside = () => paint($(".e-flap"), (x, y) => {
    const v = slope(x, 36);
    if (y > v) return;
    return y > v - 1.4 ? "#a38c60" : y > v - 4 ? "#ead9b4" : y > v - 5 ? "#2f153f" : y < 1 ? "#3a1b4d" : lining(x, y + 3);
  });
  paint($(".e-letter"), (x, y) => {
    if (y % 6 === 2 && y > 6 && y < 48 && x > 7 && x < (y === 44 ? 40 : 76) && (x * 7 + y * 3) % 11 > 1) return "#8a7391";
    return x === 0 || y === 0 || x === 83 || y === 53 ? "#c9b584" : "#f6ead0";
  });
  $(".e-name").textContent = "For " + L.herName;

  // The wax seal is a clock. Its two halves share one drawing and split along a crack.
  const crack = (y) => 26 + [0, 1, 2, 1, 0, -1, -2, -1][(y >> 1) % 8];
  function drawSeal(turn) {
    document.querySelectorAll(".e-seal").forEach((el, right) => {
      const c = el.getContext("2d");
      paint(el, (x, y) => {
        if (right ? x < crack(y) : x >= crack(y)) return;
        // a gold wing on each side of the wax
        const far = Math.abs(x - 25.5) - 11, along = far / 14;
        if (far > 0 && along < 1) {
          const top = 11 - Math.sin(along * 1.7) * 9, bottom = 17 - along * 8 - (far % 5) * 0.7;
          if (y >= top && y <= bottom) return y < top + 1.2 ? "#ffe9a8" : Math.floor(far) % 5 === 4 ? "#a8762c" : "#e0aa45";
        }
        const dx = x - 25.5, dy = y - 12.5, d = Math.hypot(dx, dy);
        const edge = 11.6 + Math.sin(Math.atan2(dy, dx) * 5 + 1) * 0.9;
        if (d > edge) return;
        if (d > edge - 1.3) return "#2a1236";
        if (d > 8.6) return dx + dy < -9 ? "#a070bd" : "#5f2d74";
        if (d > 7.6) return "#3f1b50";
        return "#733a8a";
      });
      c.globalCompositeOperation = "source-atop";
      Scene.hand(c, 25.5, 12.5, turn.h, 4, "#ffe9a8");
      Scene.hand(c, 25.5, 12.5, turn.m, 6, "#ffe9a8");
      c.globalCompositeOperation = "source-over";
    });
  }
  const now = new Date();
  const turn = {
    m: (now.getMinutes() * Math.PI) / 30,
    h: (((now.getHours() % 12) + now.getMinutes() / 60) * Math.PI) / 6,
  };
  drawSeal(turn);

  const tile = document.createElement("canvas");
  tile.width = tile.height = 8;
  paint(tile, stripe);
  document.documentElement.style.setProperty("--scales", `url(${tile.toDataURL()})`);
  // Castle wall behind the windows
  const wall = document.createElement("canvas");
  wall.width = 48; wall.height = 32;
  paint(wall, (x, y) => {
    const row = y >> 3, at = (x + [0, 11, 5, 17][row]) % 24, id = (Math.floor((x + [0, 11, 5, 17][row]) / 24) % 2) + row * 2;
    if (y % 8 === 7 || at === 0) return "#17132c";
    return y % 8 === 0 ? "#2f2852" : ["#241f42", "#272146", "#221d3e", "#292349"][(id * 3) % 4];
  });
  document.documentElement.style.setProperty("--wall", `url(${wall.toDataURL()})`);

  // The edges of the wall: battlements on top, a garland hanging underneath
  const edge = (name, h, fn) => {
    const cv = document.createElement("canvas");
    cv.width = 48; cv.height = h;
    fn(cv, cv.getContext("2d"));
    document.documentElement.style.setProperty(name, `url(${cv.toDataURL()})`);
  };
  const dot = (c, x, y, w, h, k) => { c.fillStyle = k; for (const o of [-48, 0, 48]) c.fillRect(x + o, y, w, h); };
  const rose = (c, x, y) => { dot(c, x - 1, y - 2, 3, 5, "#a8283f"); dot(c, x - 2, y - 1, 5, 3, "#a8283f"); dot(c, x - 1, y - 1, 3, 2, "#e8506a"); dot(c, x, y - 1, 1, 1, "#ffc0c8"); };
  const loveHeart = (c, x, y) => ["11.11", "11111", "11111", ".111.", "..1.."].forEach((row, j) => [...row].forEach((on, i) => { if (on === "1") dot(c, x + i - 2, y + j, 1, 1, i === 1 && j === 0 ? "#ffd0d8" : "#ff5a78"); }));
  edge("--battle", 27, (cv, c) => {
    paint(cv, (x, y) => {
      const m = Math.abs((x % 24) - 11.5); // one tooth of the wall every 24 pixels
      if (y < 3) return m < 8 ? (y === 0 ? "#a595da" : "#7d6fae") : undefined;
      if (y < 13) {
        if (m > 7) return;
        if (m < 1 && y > 4 && y < 11) return "#ffb84d";
        if (m < 2 && y > 3 && y < 12) return "#17132c";
        return m > 6 ? "#4a3f7c" : (x + y * 3) % 13 === 0 ? "#3a3163" : "#332b5c";
      }
      if (y < 15) return y === 13 ? "#a595da" : "#7d6fae";
      if (y === 26) return "#17132c";
      return (x + (y > 20 ? 12 : 0)) % 24 === 0 || y === 20 ? "#241e45" : "#332b5c";
    });
    const vine = (x) => 19 + Math.round(Math.sin((x / 24) * Math.PI) * 3);
    for (let x = 0; x < 48; x++) dot(c, x, vine(x), 1, 1, "#2f7a50");
    for (let x = 3; x < 48; x += 6) dot(c, x, vine(x) + (x % 4 ? 1 : -2), 2, 2, x % 9 ? "#3f9a62" : "#5cc07c");
    for (const x of [0, 12, 24, 36]) rose(c, x, vine(x));
  });
  // Two little ones sitting on the wall: his and hers
  edge("--little", 25, (cv, c) => {
    const HERS = [
      "..........H..H....", "..........HBBH....", ".........BBBBBB...", ".........BBBBEBBB.", ".........BBBBBBBBB", "..WW.....BBBBLLLL.",
      ".WWWW....BBBB.....", "WWwWWW..BBBBL.....", "WwWwWWWBBBBLL.....", "w.w.wWBBBBBLL.....", ".....BBBBBBLLBB...", "B...BBBBBBBLL.....",
      "BB..BBBBBBBLL.....", ".BBBBBBBBBBBLB....", "..BBBBBBB.BBBBB..."];
    const HIS = [
      "..................", "..........BBBB....", ".......W.BBBBBB...", ".......WWBBBBEBBB.", "......W.WBBBBBBBBB", ".....WWWBBBBBLLLL.",
      "....W.WWBBBBB.....", "....WWWBBBBBL.....", "...W.WWBBBBBLL....", "...WWWBBBBBBLLBB..", "..W.WBBBBBBBLL....", "B.WWBBBBBBBBLL....",
      "BB.BBBBBBBBBLL....", ".BBBBBBBBBBBBLB...", "..BBBBBBBB.BBBBB.."];
    const sit = (map, x0, flip, ink) => {
      const at = (x, y) => (map[y] && map[y][x] && map[y][x] !== "." ? map[y][x] : "");
      for (let y = -1; y < 15; y++) for (let x = -1; x < 19; x++) {
        const k = at(x, y), near = at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1);
        if (!k && !near) continue;
        c.fillStyle = k ? ink[k] : "#120e22";
        c.fillRect(x0 + (flip ? 17 - x : x), y + 10, 1, 1);
      }
    };
    sit(HIS, 3, false, { B: "#7d8894", L: "#aab3bb", E: "#ffb02e", W: "#7fdcff" });
    sit(HERS, 27, true, { B: "#3f6fd8", L: "#a9c2ff", E: "#ffd45e", W: "#6f9bff", w: "#2b4fa8", H: "#f0c66a" });
    loveHeart(c, 24, 3);
  });
  edge("--garland", 24, (cv) => {
    // One thin string of small warm lights
    cv.width = 72;
    const wire = (x) => 5 + Math.round(Math.sin(((x + 0.5) / 72) * Math.PI) * 8);
    const bulbs = [6, 18, 30, 42, 54, 66].map((x) => [x, wire(x) + 2]);
    paint(cv, (x, y) => {
      if (y < 2) return y ? "#7d6fae" : "#a595da";
      if (y < 4) return "#332b5c";
      if (y === 4) return "#17132c";
      for (const [bx, by] of bulbs) {
        const d = Math.abs(x - bx) + Math.abs(y - by);
        if (d === 0) return "#fff6d8";
        if (d === 1) return "#ffc861";
        if (Math.hypot(x - bx, y - by) < 3.2 && y !== wire(x)) return "rgba(255,190,90,0.2)";
      }
      if (y === wire(x)) return "#5d5190";
    });
  });

  const fit = () => {
    const dpr = devicePixelRatio || 1;
    const room = Math.min(innerWidth * 0.8, 540, innerHeight * 0.62);
    env.style.setProperty("--u", Math.max(2, Math.floor((room / 96) * dpr) / dpr) + "px");
  };
  addEventListener("resize", fit);
  fit();

  // GSAP drops the CSS centering once it moves the envelope, so GSAP does the centering from the start
  // On a slow phone, keep real time instead of slowing the opening to a crawl
  gsap.ticker.lagSmoothing(5000, 33);
  gsap.set(envelope, { xPercent: -50, yPercent: -50 });

  let nudge;
  if (!calm) nudge = gsap.to(".e-seal", { keyframes: { rotation: [0, -7, 6, -4, 0] }, duration: 0.6, delay: 2.5, repeat: -1, repeatDelay: 5, ease: "power1.inOut" });

  /* ---------- Opening ---------- */
  let opening = false;
  Scene.setShow(true); // fireworks from the very first screen
  envelope.addEventListener("click", () => {
    if (opening) return;
    opening = true;
    playMusic();
    if (nudge) { nudge.kill(); gsap.set(".e-seal", { rotation: 0 }); }
    if (calm) return reveal();

    const u = parseFloat(env.style.getPropertyValue("--u"));
    const full = Math.PI * 2;
    gsap.timeline({ defaults: { ease: "power3.out" } })
      .to(".hint", { autoAlpha: 0, duration: 0.2 }, 0)
      // hands race to midnight
      .to(turn, { m: full * 4, h: full, duration: 1.5, ease: "power2.inOut", onUpdate: () => drawSeal(turn) }, 0)
      .addLabel("twelve", 1.5)
      .to(".e-seal", { scale: 1.12, duration: 0.09, yoyo: true, repeat: 1 }, "twelve-=0.05")
      .add(() => Scene.heart(0.5, 0.24), "twelve-=0.55")
      .to(".e-sealL", { x: -26 * u, rotation: -50, duration: 0.75 }, "twelve+=0.12")
      .to(".e-sealR", { x: 26 * u, rotation: 46, duration: 0.75 }, "<")
      .to(".e-seal", { y: 48 * u, autoAlpha: 0, duration: 0.75, ease: "power2.in" }, "<")
      // flap swings up, then sits behind the letter
      .to(".e-flap", { scaleY: 0, duration: 0.22, ease: "power2.in" }, "twelve+=0.3")
      .set(".e-flap", { zIndex: 0, onComplete: flapInside }, ">")
      .to(".e-flap", { scaleY: -1, duration: 0.3 }, ">")
      .to(".e-letter", { y: -46 * u, duration: 0.85, ease: "power3.inOut" }, "-=0.16")
      .to(envelope, { y: innerHeight * 0.55, duration: 0.7, ease: "power2.in" }, "-=0.1")
      .to(".clock", { autoAlpha: 0, duration: 0.4 }, "<")
      .add(reveal, "-=0.12");
  });

  function reveal() {
    intro.hidden = true;
    story.hidden = false;
    scrollTo(0, 0);
    Scene.setShow(true);
    const paper = $(".paper");
    paper.focus({ preventScroll: true });
    if (calm) { Scene.heart(); return finishWords(); }
    gsap.from(paper, { y: innerHeight * 0.6, duration: 0.9, ease: "power3.out", onComplete: startWords, clearProps: "transform" });
  }

  /* ---------- Handwriting ---------- */
  const words = $(".words");
  [...L.letter, L.yourName].forEach((text, n) => {
    const p = document.createElement("p");
    if (n === L.letter.length) p.className = "sign";
    const spoken = document.createElement("span");
    spoken.className = "sr";
    spoken.textContent = text;
    const seen = document.createElement("span");
    seen.setAttribute("aria-hidden", "true");
    for (const ch of text) seen.append(Object.assign(document.createElement("i"), { textContent: ch }));
    p.append(spoken, seen);
    words.append(p);
  });
  const letters = [...words.querySelectorAll("i")];
  let at = 0, writing = 0;

  function startWords() {
    let last = performance.now(), wait = 0;
    const step = (t) => {
      wait -= t - last;
      last = t;
      while (wait <= 0 && at < letters.length) {
        const el = letters[at];
        // The page never moves by itself: the pen waits at the bottom of the screen until she scrolls
        if (el.getBoundingClientRect().bottom > innerHeight) { wait = 0; break; }
        at++;
        el.classList.add("on");
        const end = !el.nextSibling;
        wait += end ? 420 : /[.,!?]/.test(el.textContent) ? 170 : 34;
      }
      if (at < letters.length) writing = requestAnimationFrame(step);
      else finishWords();
    };
    writing = requestAnimationFrame(step);
  }
  function finishWords() {
    cancelAnimationFrame(writing);
    at = letters.length;
    letters.forEach((l) => l.classList.add("on"));
    $("#skip").classList.add("gone");
  }
  $("#skip").addEventListener("click", () => { $(".paper").focus({ preventScroll: true }); finishWords(); });

  /* ---------- Windows ---------- */
  // Gothic windows, 80 x 112 pixels: a carved stone arch around stained glass
  // Each design says which piece of glass a pixel belongs to: [piece, colour].
  // Lead is drawn by itself wherever two pieces meet.
  const pick = (list, n) => list[((n % list.length) + list.length) % list.length];
  const rays = (x, y, cx, cy, n, tones) => {
    const k = Math.floor((Math.atan2(y - cy, x - cx) / (2 * Math.PI) + 1) * n + 0.5) % n, ring = Math.hypot(x - cx, y - cy) > 31 ? 1 : 0;
    return ["ray" + k + ring, pick(tones, k + ring * 2)];
  };
  const heart = (x, y, cx, cy, s) => { const u = (x - cx) / s, v = (cy - y) / s; return (u * u + v * v - 1) ** 3 - u * u * v ** 3 <= 0; };
  const along = (x, y, ax, ay, bx, by) => { // how far along a line, and how far from it
    const dx = bx - ax, dy = by - ay, f = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    return [f, Math.hypot(x - ax - dx * f, y - ay - dy * f)];
  };
  const GLASS = [
    { // His dragon and hers, their necks making a heart in front of the moon
      piece(x, y) {
        const his = x < 39.5, dx = Math.abs(x - 39.5), s = his ? "his" : "hers";
        if ((dx < 7 && y >= 21 && y < 24 && Math.abs(dx - 3.5) < 3.6 - (y < 22 ? 1 : 0) && !(y < 22 && dx < 1.6)) || (y >= 24 && y < 31 && dx < 31 - y)) return ["love", "#ff5a78"];
        // head, jaw to brow, then a horn
        const [hf, he] = along(dx, y, 13, 40, 3.5, 49);
        if (he < 5 - hf * 2.4) return [s + "head", his ? "#8d97a8" : "#4a7be0"];
        const [of, oe] = along(dx, y, 14, 37, 22, 30);
        if (oe < 2.2 - of * 1.4) return [s + "horn", his ? "#9fe6ff" : "#f0c66a"];
        // neck
        const path = [[13, 40], [19, 48], [20.5, 60], [15, 74], [4, 90]];
        let e = 99, at = 0;
        for (let k = 0; k < 4; k++) { const [f, d] = along(dx, y, ...path[k], ...path[k + 1]); if (d < e) { e = d; at = k + f; } }
        const r = 3.6 + at * 0.9;
        if (e < r) return [s + "neck" + Math.floor(at * 1.5), pick(his ? ["#6c7686", "#5a6372"] : ["#2f5cc4", "#264ca6"], Math.floor(at * 1.5))];
        const inside = dx < 13 + (y - 40) * 0.4 && y < 74 || Math.hypot(dx, (y - 58) * 0.8) < 15;
        if (!inside && y > 42 && e < r + 4.5 * (1 - ((at * 3.2) % 1))) return [s + "spine" + Math.floor(at * 3.2), his ? "#7fdcff" : "#8fb4ff"];
        const m = Math.hypot(x - 39.5, y - 56);
        if (m < 23) { const k = (y > 62 ? 2 : 0) + (his ? 0 : 1); return ["moon" + k, pick(["#ffe9a8", "#fff3cc", "#ffd873", "#ffe39a"], k)]; }
        return rays(x, y, 39.5, 56, 14, ["#5a3aa8", "#6d4ac4", "#4b3092", "#7d5ad6"]);
      },
      top(x, y) { // eyes and nostrils
        const dx = x < 40 ? 39 - x : x - 40;
        if (y >= 41 && y <= 42 && dx >= 9 && dx <= 10) return "#ffb02e";
        if (y === 48 && dx === 4) return "#120e22";
      },
    },
    { // A rose
      piece(x, y) {
        const cx = 39.5, cy = 39, d = Math.hypot(x - cx, y - cy);
        if (d < 3.2) return ["bud", "#ffb3bd"];
        for (const [n, r, dist, turn, tones] of [[3, 5, 3.6, 0.5, ["#ff7d90", "#f0566f", "#ff93a2"]], [5, 6.8, 8.4, 0.3, ["#e0405c", "#c92f4d", "#ee5a72", "#d53853", "#c02a47"]], [6, 7.6, 13, -0.2, ["#b3243f", "#981b36", "#c22d49"]]]) {
          let best = -1, bd = r;
          for (let k = 0; k < n; k++) { const a = turn + (k / n) * 2 * Math.PI, e = Math.hypot(x - cx - Math.cos(a) * dist, y - cy - Math.sin(a) * dist); if (e < bd) { bd = e; best = k; } }
          if (best >= 0) return ["petal" + n + best, pick(tones, best)];
        }
        for (const [s, ay, by] of [[-1, 82, 68], [1, 74, 61]]) {
          const [f, e] = along(x, y, cx + s * 2, ay, cx + s * 19, by);
          if (e < 5.4 * Math.sin(Math.PI * (0.12 + f * 0.86))) return ["leaf" + s + ((y - ay) * 17 - (by - ay) * (x - cx - s * 2) * s > 0 ? 1 : 0), (y - ay) * 17 - (by - ay) * (x - cx - s * 2) * s > 0 ? "#2f9a5c" : "#52c47a"];
        }
        if (y > 54 && Math.abs(x - cx - Math.sin(y / 9) * 1.2) < 1.8) return ["stem", "#3fae68"];
        return rays(x, y, cx, cy, 14, ["#f0c66a", "#e0a845", "#f7d98e", "#d99a3a"]);
      },
    },
    { // The clock tower at midnight
      piece(x, y) {
        const dx = Math.abs(x - 39.5), c = Math.hypot(x - 39.5, y - 50);
        if (c < 8.6) return ["face", c > 7 ? "#ffd061" : "#fff1c4"];
        if (c < 11) return ["rim", "#e0953c"];
        if (y >= 17 && y < 36 && dx < (y - 15) * 0.62) return ["roof" + (x > 39 ? 1 : 0), x > 39 ? "#c23a58" : "#e65a72"];
        if (y >= 36 && y < 40 && dx < 15) return ["eave", "#ffcf6b"];
        if (y >= 40 && dx < 12) {
          if (y > 67 && y < 82 && Math.abs(dx - 5) < 2.6) return ["win" + (x > 39), "#ffd873"];
          return ["wall" + (x > 39 ? 1 : 0) + (y > 64 ? 1 : 0), x > 39 ? "#7657bd" : "#9676da"];
        }
        return rays(x, y, 39.5, 50, 14, ["#1f6f8f", "#2a8aa6", "#1b5a7e", "#35a0b5"]);
      },
      top(x, y) {
        if (x >= 39 && x <= 40 && y >= 44 && y <= 50) return "#3a1a2e"; // both hands at twelve
        for (const [bx, by, r, k] of [[21, 45, 7, "#ffe08a"], [59, 40, 7, "#ff9ab0"], [58, 68, 6, "#ffe08a"], [21, 74, 6, "#ff9ab0"]]) {
          const ax = Math.abs(x - bx), ay = Math.abs(y - by), e = Math.max(ax, ay);
          if (e <= 1) return "#ffffff";
          if ((ax === 0 || ay === 0) && e <= r && e % 2 === 1) return k;
          if (ax === ay && e <= r - 2) return k;
        }
      },
    },
    { // A heart with dragon wings
      piece(x, y) {
        const dx = Math.abs(x - 39.5), s = x > 39 ? "r" : "l";
        if (heart(x, y, 39.5, 56, 12)) {
          const k = (x > 39 ? 1 : 0) + (y > 56 ? 2 : 0);
          return ["heart" + k, pick(["#ff7088", "#e8405f", "#e8405f", "#bd2847"], k)];
        }
        if (y >= 26 && y < 37 && dx < 9.5) { // crown
          if (y >= 34) return ["band", "#e0953c"];
          if (y >= 34 - Math.max(8 - dx * 2.2, 6 - Math.abs(dx - 8) * 2.4)) return ["crown", "#ffd873"];
        }
        // wing: three bones with skin between them
        if (dx > 6 && dx < 25.5) {
          const top = 50 - Math.sin(Math.min(1, (dx - 6) / 15) * Math.PI / 2) * 17, f = (dx - 6) / 19.5;
          const low = 60 + f * 13 - Math.abs(Math.sin(f * Math.PI * 3)) * 6;
          if (y > top && y < low) {
            const a = Math.min(2, Math.max(0, Math.floor((Math.atan2(y - 52, dx - 4) + 0.75) / 0.52)));
            return y < top + 3 ? ["bone" + s, "#7fb2ff"] : ["skin" + s + a, pick(["#2f62c9", "#3f7be6", "#2550a8"], a)];
          }
        }
        return rays(x, y, 39.5, 56, 14, ["#7a3fa0", "#9150b8", "#69348c", "#a663c8"]);
      },
      top(x, y) { return heart(x, y, 39.5, 56, 12) && Math.hypot(x - 34, y - 50) < 1.8 ? "#ffd9df" : undefined; },
    },
  ];
  // Is this pixel inside the arch, grown by d?
  const inArch = (x, y, d) => {
    const dx = Math.abs(x - 39.5), w = 30 + d, R = 42 + d;
    if (y > 97 + d) return false;
    return y >= 50 ? dx <= w : (dx + 12) ** 2 + (y - 50) ** 2 <= R * R;
  };
  function stone(cv, lit) {
    paint(cv, (x, y) => {
      if (y >= 102) return y < 104 ? "#a595da" : y < 109 ? ((x + (y > 106 ? 9 : 0)) % 20 === 0 ? "#3a3163" : "#6f61a6") : "#3a3163";
      if (inArch(x, y, 0)) return;
      if (inArch(x, y, 1)) return lit ? "#ffe9a8" : "#15112b";
      if (inArch(x, y, 3)) return lit ? "#e0aa45" : "#8576bd";
      if (inArch(x, y, 4)) return "#2b2450";
      if (inArch(x, y, 7)) return (x + y * 2) % 9 < 1 ? "#4a3f7c" : "#6a5ca0";
      if (inArch(x, y, 8)) return "#241e45";
      // a small carved flower in each top corner
      const cx = x < 40 ? 7 : 72, a = Math.hypot(x - cx, y - 8);
      if (a < 1.4) return lit ? "#ffd45e" : "#8f7cff";
      if (Math.min(Math.hypot(x - cx, y - 5), Math.hypot(x - cx, y - 11), Math.hypot(x - cx + 3, y - 8), Math.hypot(x - cx - 3, y - 8)) < 2.1) return "#8576bd";
      const row = Math.floor(y / 8);
      return y % 8 === 7 || (x + (row % 2) * 8) % 16 === 0 ? "#332b5c" : (x * 5 + row * 7) % 31 === 0 ? "#5b4f8d" : "#473c78";
    });
    const c = cv.getContext("2d");
    // roses climbing the stone on both sides
    for (const s of [0, 1]) {
      const put = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(s ? 80 - x - w : x, y, w, h); };
      for (let y = 14; y < 102; y++) put(3 + Math.round(Math.sin(y / 6 + s) * 2), y, 1, 1, "#2c6b48");
      for (let y = 18, n = 0; y < 90; y += 6, n++) { const x = 3 + Math.round(Math.sin(y / 6 + s) * 2); put(n % 2 ? x + 1 : x - 2, y, 2, 2, n % 3 ? "#3f9a62" : "#5cc07c"); }
      for (const y of [16, 40, 62, 84]) {
        const x = 2 + Math.round(Math.sin(y / 6 + s) * 2) + (y === 16 ? 1 : 0);
        put(x, y - 1, 3, 5, "#a8283f"); put(x - 1, y, 5, 3, "#a8283f"); put(x, y, 3, 2, "#e8506a"); put(x + 1, y, 1, 1, "#ffc0c8");
      }
    }
    // candles on the sill
    for (const x of [6, 11, 68, 73]) {
      const h = x % 5 === 1 ? 9 : 6;
      c.fillStyle = "#e9dcc0"; c.fillRect(x, 102 - h, 3, h); c.fillStyle = "#b9a888"; c.fillRect(x + 2, 102 - h, 1, h);
      if (lit) { c.fillStyle = "#ff9a3c"; c.fillRect(x, 97 - h, 3, 4); c.fillRect(x + 1, 95 - h, 1, 2); c.fillStyle = "#fff3c0"; c.fillRect(x + 1, 98 - h, 1, 3); }
      else { c.fillStyle = "#241e45"; c.fillRect(x + 1, 100 - h, 1, 2); }
    }
  }
  function stained(cv, g) {
    const LEAD = "#120e22";
    paint(cv, (x, y) => {
      if (!inArch(x, y, 1)) return;
      if (!inArch(x, y, -4)) { // jewel border
        if (inArch(x, y, -3)) return LEAD;
        const k = Math.floor((y + (x > 39 ? 4 : 0)) / 7);
        return (y + (x > 39 ? 4 : 0)) % 7 === 0 ? LEAD : k % 2 ? "#e0aa45" : "#a83246";
      }
      const over = g.top && g.top(x, y);
      if (over) return over;
      const [id, colour] = g.piece(x, y);
      if (g.piece(x + 1, y)[0] !== id || g.piece(x, y + 1)[0] !== id) return LEAD;
      return colour;
    });
    const c = cv.getContext("2d");
    // Light catching the glass: a soft shine across it
    c.globalCompositeOperation = "source-atop";
    c.fillStyle = "rgba(255,255,255,0.10)";
    for (let y = 0; y < 112; y++) { c.fillRect(74 - y, y, 9, 1); c.fillRect(96 - y, y, 4, 1); }
    c.globalCompositeOperation = "source-over";
  }

  function photo(src) {
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    return img;
  }

  L.photos.forEach((ph, n) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "win";
    b.setAttribute("aria-label", "Turn on window " + (n + 1));
    b.innerHTML = '<span class="pane"><canvas class="stain" width="80" height="112"></canvas><span class="glass"><canvas></canvas></span><canvas class="stone" width="80" height="112"></canvas><canvas class="stone warm" width="80" height="112"></canvas></span><span class="cap"></span>';
    const cap = b.querySelector(".cap"), pane = b.querySelector(".glass"), cv = pane.querySelector("canvas"), frame = b.querySelector(".stone");
    stained(b.querySelector(".stain"), GLASS[n % GLASS.length]);
    stone(frame, false);
    stone(b.querySelector(".warm"), true); // fades in when she taps
    cap.textContent = ph.caption;
    let img = null;
    if (ph.file) {
      img = photo("photos/" + encodeURIComponent(ph.file));
      img.alt = "";
      img.onerror = () => { console.warn("Photo not found: photos/" + ph.file); img.remove(); img = null; };
      pane.append(img);
    }
    b.addEventListener("click", () => {
      if (b.classList.contains("lit")) return;
      b.classList.add("lit");
      b.setAttribute("aria-label", ph.caption ? "Photo: " + ph.caption : "Photo " + (n + 1));
      if (!img || !img.naturalWidth) return; // no photo yet: the glass itself lights up
      if (calm) return b.classList.add("sharp");
      // From big soft pixels to the real photo, each size melting into the next
      setTimeout(() => {
        const steps = [5, 7, 10, 14, 20, 29, 42, 62, 92].map((c) => mosaic(img, c)), c = cv.getContext("2d");
        cv.width = 344; cv.height = 500;
        c.imageSmoothingEnabled = false;
        const start = performance.now(), last = steps.length - 1;
        b.classList.add("seen");
        const frame = (now) => {
          const p = Math.min(1, Math.max(0, now - start) / 2100), at = p * p * (3 - 2 * p) * last, k = Math.min(last - 1, Math.floor(at)), f = at - k;
          c.globalAlpha = 1; c.drawImage(steps[k], 0, 0, 344, 500);
          c.globalAlpha = f; c.drawImage(steps[k + 1], 0, 0, 344, 500);
          if (p > 0.86) b.classList.add("sharp");
          if (p < 1) requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      }, 650); // let the glass glow first
    });
    $(".windows").append(b);
  });

  function mosaic(img, cols) {
    const cv = document.createElement("canvas"), rows = Math.round(cols / 0.688), iw = img.naturalWidth, ih = img.naturalHeight;
    cv.width = cols; cv.height = rows;
    const k = Math.min(iw / 0.688, ih), w = k * 0.688, c = cv.getContext("2d");
    c.imageSmoothingQuality = "high";
    c.drawImage(img, (iw - w) / 2, (ih - k) / 2, w, k, 0, 0, cols, rows);
    return cv;
  }

  /* ---------- Ending ---------- */
  $("#endTitle").textContent = L.ending + ", " + L.herName;
  $(".end").addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    // A heart exactly where she taps, but never down on the dragons
    const [x, y] = Scene.toFraction(e.clientX, e.clientY);
    Scene.heart(Math.min(0.88, Math.max(0.12, x)), Math.min(0.64, y), 0.09 + Math.random() * 0.04, any(PINKS));
  });
  const PINKS = ["#ffc2c8", "#ff8fa6", "#ffd9a0", "#e8c4ff", "#ff6f8e"], any = (list) => list[(Math.random() * list.length) | 0];
  let shot = 0;
  $("#again").addEventListener("click", () => {
    // Open sky around the words: the middle, then the other places in turn
    const wide = innerWidth > innerHeight;
    const middle = wide ? [0.56, 0.34] : [0.6, 0.48];
    const others = wide ? [[0.8, 0.22], [0.46, 0.18], [0.9, 0.42], [0.66, 0.5]] : [[0.8, 0.2], [0.55, 0.6], [0.82, 0.38], [0.78, 0.58]];
    const main = shot % 3 < 2, [x, y] = main ? middle : others[((shot / 3) | 0) % others.length];
    shot++;
    const near = (v, by) => v + (Math.random() - 0.5) * by;
    Scene.heart(near(x, 0.06), near(y, 0.04), main ? 0.15 : 0.1 + Math.random() * 0.02, any(PINKS));
  });
  $("#reread").addEventListener("click", () => {
    scrollTo({ top: 0, behavior: lessMotion ? "auto" : "smooth" });
    $(".paper").focus({ preventScroll: true });
  });

  /* ---------- Music ---------- */
  let song = null;
  if (L.music) {
    song = new Audio(L.music);
    song.loop = true;
    song.preload = "auto";
  }
  const sound = $("#sound");
  // A little charm like the wax seal, with a speaker on it
  const SPEAKER = ["...#......", "..##...w..", "####.w..w.", "####..w.w.", "####..w.w.", "####..w.w.", "####.w..w.", "..##...w..", "...#......"];
  const MUTED = ["...#......", "..##......", "####.w...w", "####..w.w.", "####...w..", "####..w.w.", "####.w...w", "..##......", "...#......"];
  const label = () => {
    const off = song.paused;
    paint(sound.firstChild, (x, y) => {
      const d = Math.hypot(x - 9, y - 9), k = ((off ? MUTED : SPEAKER)[y - 5] || "")[x - 4];
      if (d > 9.4) return;
      if (d > 8.4) return "#1b1230";
      if (d > 7.2) return off ? "#8576bd" : x + y < 16 ? "#ffe08a" : "#d9973a";
      if (k === "#") return off ? "#b9acd9" : "#fff1d6";
      if (k === "w") return off ? "#ff8fa6" : "#ffd45e";
      return off ? "#33285c" : x + y < 13 ? "#7a45a8" : "#5c2f86";
    });
    sound.setAttribute("aria-pressed", String(!off));
  };
  function playMusic() {
    if (!song) return;
    song.play().catch(() => {}).finally(() => { sound.hidden = false; label(); });
  }
  sound.addEventListener("click", async () => {
    if (song.paused) await song.play().catch(() => {}); else song.pause();
    label();
  });
  document.addEventListener("visibilitychange", () => { if (song && document.hidden) { song.pause(); label(); } });

  /* ---------- Fireworks keep off the words ---------- */
  Scene.keepClear(() => {
    const out = [];
    for (const el of document.querySelectorAll(intro.hidden ? "#endTitle, .end > p, .acts button" : "#left, #leftNote, .env, .hint")) {
      const r = document.createRange();
      r.selectNodeContents(el);
      for (const b of el.matches(".env, #again") ? [el.getBoundingClientRect()] : r.getClientRects()) if (b.width) out.push([b.left, b.top, b.right, b.bottom, el.matches(".env, #again")]);
    }
    return out;
  });

  /* ---------- The end: 2027 three times, five seconds apart, then the others again ---------- */
  let atEnd = false, years = [];
  const watchEnd = () => {
    if (story.hidden) return;
    const left = document.documentElement.scrollHeight - innerHeight - scrollY;
    if (!atEnd && left < 40) {
      atEnd = true;
      Scene.rest(15.5);
      years = [0, 5000, 10000].map((ms) => setTimeout(() => Scene.yearInMiddle(), ms + 300));
    } else if (atEnd && left > innerHeight * 0.6) { // she left: next time it starts over
      atEnd = false;
      years.forEach(clearTimeout);
      Scene.rest(1);
    }
  };
  addEventListener("scroll", watchEnd, { passive: true });

  /* ---------- After a refresh the letter stays open, where she was ---------- */
  const memory = { get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} } };
  addEventListener("pagehide", () => {
    memory.set("open", story.hidden ? "" : "yes");
    memory.set("place", Math.round(scrollY));
    memory.set("playing", song && !song.paused ? "yes" : "");
  });
  const came = performance.getEntriesByType("navigation")[0];
  if (memory.get("open") && came && came.type !== "navigate") {
    opening = true;
    if (nudge) nudge.kill();
    intro.hidden = true;
    story.hidden = false;
    finishWords();
    if (song) { sound.hidden = false; label(); }
    // Phones only let music start from a tap, so the first one brings it back
    if (memory.get("playing")) document.addEventListener("click", (e) => { if (!e.target.closest("#sound")) playMusic(); }, { once: true });
    const place = +memory.get("place");
    addEventListener("load", () => setTimeout(() => { if (scrollY < 10 && place > 10) scrollTo(0, place); watchEnd(); }, 80));
  }
})();
