"use strict";
const $ = (q, root = document) => root.querySelector(q);
const $$ = (q, root = document) => Array.from(root.querySelectorAll(q));
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const reduceMotion = () => motion.matches || document.body.classList.contains("still");
const portrait = matchMedia("(max-aspect-ratio: 9/10),(max-width:690px) and (min-height:540px)");
const cosmos = (() => {
  const air = createAtmosphere();
  const canvas = $("#sky"),
    ctx = canvas.getContext("2d"),
    base = $(".world"),
    figure = $("#traveller").getContext("2d");
  const { sin, cos, PI, random, sqrt, hypot, pow, abs } = Math,
    T = 2 * PI;
  const compact = innerWidth < 760 || matchMedia("(pointer:coarse)").matches;
  const N = compact ? 9200 : 16600;
  let count = N,
    limit = compact ? 1.35 : 1.18,
    quality = 1,
    msTotal = 0,
    frames = 0,
    paused = false;
  const works = projectIDs;
  const atlasPos = (i) =>
    portrait.matches
      ? [
          [0.5, 0.295],
          [0.256, 0.596],
          [0.744, 0.596],
        ][i]
      : [
          [0.213, 0.461],
          [0.5, 0.365],
          [0.787, 0.461],
        ][i];
  let originX = 0,
    originY = 0,
    ascend = 0,
    camera = 0,
    prevCamera = 0,
    prevRise = 0,
    active = -1,
    drag = 0,
    speed = 0,
    dragAt = null;
  let spinStart = -100,
    handledDrag = false,
    dragFrom = 0;
  function spin() {
    if (handledDrag) {
      handledDrag = false;
      return;
    }
    if (mode !== "about" || time - spinStart < 2.2 || locked()) return;
    spinStart = time;
    activity = performance.now();
  }
  // A flare borrows grains from the touched part of the corona. The
  // direction of a flick bends the plume. A tap picks a fresh curl.
  const plumes = [];
  function erupt(e) {
    if (mode !== "home" || locked()) return;
    const last = plumes[plumes.length - 1];
    if (last && time - last.born < 0.16) return;
    const dx = e.clientX - ox,
      dy = e.clientY - oy,
      distance = hypot(dx, dy) / size;
    const wind = windField.brush;
    const origin = !e.detail || distance < 0.12 ? -PI * (0.18 + 0.64 * random()) : Math.atan2(dy, dx);
    const sweep = e.detail ? -sin(origin) * wind.vx + cos(origin) * wind.vy : 0;
    const side = Math.abs(sweep) > 130 ? Math.sign(sweep) : random() < 0.5 ? -1 : 1;
    const span = side * (0.64 + 0.45 * random());
    const twist = T * random();
    let height = 0.52 + random() * 0.17;
    // Keep the arch inside the viewport on narrow phones.
    for (let j = 1; j <= 9; j++) {
      const u = j * 0.1,
        a = origin + span * fade(u);
      const room = Math.min(
        (cos(a) > 0 ? w - ox : ox) / (size * abs(cos(a))),
        (sin(a) > 0 ? h - oy : oy) / (size * abs(sin(a))),
      );
      height = Math.min(height, Math.max(0.23, (room - 1.08) / (4 * u * (1 - u))));
    }
    const speed = 0.88 + 0.22 * random();
    const spread = 0.27 + 0.1 * random();
    const jet = { born: time, origin, span, speed };
    plumes.push(jet);
    // Thin strands share the same flow but release at different times.
    // Lighter grains escape the main stream and fall back as spray.
    for (let i = 0; i < count; i++) {
      const p = P[i];
      if (p.jet) continue;
      const a = Math.atan2(p.y * h - originY, p.x * w - originX);
      let offset = a - origin;
      if (offset > PI) offset -= T;
      if (offset < -PI) offset += T;
      const d = abs(offset) / spread;
      if (d >= 1) continue;
      const strength = 1 - d * d;
      if (random() > strength * 0.87 || p.v > 0.88) {
        // The remaining edge tears slightly, then its usual spring takes over.
        const kick = size * strength * (0.08 + random() * 1.85);
        p.vx += kick * cos(a + offset * 1.9);
        p.vy += kick * sin(a + offset * 1.9);
        continue;
      }
      const strand = Math.floor(random() * 6);
      const phase = twist + strand * 2.4;
      const mist = random() < 0.3;
      const jitter = mist ? 0.29 : 0.028;
      const branch = strand === 1 || strand === 4;
      const reach = branch ? 0.59 : 1;
      const wait = 0.03 + 1.21 * random() ** 1.46 + 0.13 * d + 0.08 * cos(phase);
      p.jet = {
        start: time + Math.max(0, wait),
        life: (0.92 + 0.55 * reach + 0.14 * sin(phase) + 0.21 * random()) * speed,
        lift: height * reach * (0.88 + 0.094 * sin(phase) + (random() - 0.5) * jitter * 2),
        crossing: span * reach * (1 + 0.077 * cos(phase) + (random() - 0.5) * jitter * 2),
        offset,
        trail: mist ? 0 : random() * 0.5 + 0.5,
        tailX: 0,
        tailY: 0,
        bend: side * (0.09 + sin(phase) * 0.065 + random() * 0.025),
        spin: phase + (random() - 0.5) * jitter * 3,
        energy: mist ? 0.64 : 1.24,
      };
    }
    activity = performance.now();
    stale = true;
  }
  // Brief glints mark the ejection and the return. All the material between
  // them is part of the original moving rim, including on the GPU path.
  function flareLight(c, t) {
    for (const jet of plumes) {
      const age = t - jet.born;
      const source = (1 - Math.exp(-age * 30)) * Math.exp(-age * 3.8);
      const rain = (age - 1.85 * jet.speed) / 0.38;
      const glow = Math.exp(-rain * rain);
      for (let i = 0; i < 2; i++) {
        const angle = jet.origin + (i ? jet.span + 0.075 * age : 0.045 * age);
        const energy = i ? glow * 0.39 : source;
        if (energy < 0.012) continue;
        const radius = size * (0.12 + 0.43 * energy);
        c.globalAlpha = energy * corona;
        c.drawImage(
          flare,
          ox + cos(angle) * size - radius,
          oy + sin(angle) * size - radius,
          2 * radius,
          2 * radius,
        );
      }
    }
    c.globalAlpha = 1;
  }
  const emphasis = works.map(() => 0);
  const locked = () => paused || motion.matches;
  const P = Array.from({ length: N }, (_, i) => ({
    x: 0,
    y: 0,
    z: 0,
    dx: 0,
    dy: 0,
    vx: 0,
    vy: 0,
    lift: 0,
    jet: null,
    u: random(),
    v: random(),
    f: random(),
    i,
  }));
  let sceneStart = 0,
    ox,
    oy,
    size,
    w,
    h,
    ratio,
    px = -900,
    py = -900,
    ax = 0,
    ay = 0,
    mode = "",
    last = 0,
    time = 0,
    sceneTime = 0,
    hidden = true,
    pressed = false,
    zoom = 0;
  // Draw the luminous field into a local alpha buffer, then composite once per frame.
  const layer = document.createElement("canvas"),
    paint = layer.getContext("2d");
  let image, pixels, width;
  const bloom = document.createElement("canvas"),
    halo = bloom.getContext("2d");
  bloom.width = bloom.height = 172;
  const light = document.createElement("canvas"),
    blur = light.getContext("2d");
  light.width = light.height = 172;
  let corona = 1,
    fromCorona = 1;
  // A diffraction pattern for the glint travels along the rim.
  const flare = document.createElement("canvas"),
    shine = flare.getContext("2d");
  flare.width = flare.height = 480;
  const glow = shine.createRadialGradient(240, 240, 0, 240, 240, 240);
  for (let [pos, color] of [
    [0, "white"],
    [0.038, "#fffffffd"],
    [0.09, "#ffffffcf"],
    [0.24, "#ffffff52"],
    [0.58, "#ffffff12"],
    [1, "#ffffff00"],
  ])
    glow.addColorStop(pos, color);
  shine.fillStyle = glow;
  shine.fillRect(0, 0, 480, 480);
  shine.translate(240, 240);
  for (let j = 0; j < 92; j++) {
    shine.rotate(random() * T);
    const len = 40 + 180 * random();
    const ray = shine.createLinearGradient(0, 0, len, 0);
    ray.addColorStop(0, "#ffffffab");
    ray.addColorStop(1, "#ffffff00");
    shine.fillStyle = ray;
    shine.beginPath();
    shine.moveTo(0, -random() * 3);
    shine.lineTo(len, 0);
    shine.lineTo(0, 1.7);
    shine.fill();
  }
  const stars = P.slice(0, 275).map((p) => ({ ...p }));
  const lerp = (a, b, t) => a + (b - a) * t;
  const clip = (a, min, max) => Math.max(min, Math.min(a, max));
  const fade = (t) => t * t * (3 - 2 * t);
  let worldWidth,
    bh,
    scale,
    phone = false,
    atlasSize = 0,
    stale = true;
  // Preserve the orbital radius and the visual anchor. Fit only the
  // landscape to the view, including headroom for pointer parallax.
  function positionWorld(x, y, z) {
    const compactView = phone || w <= 1080 || h <= 540;
    const coverage = Math.max((w - ox - x + 12) / 0.286, (ox + x + 12) / 0.714);
    const sx = compactView && worldWidth ? Math.max(z, coverage / worldWidth) : z;
    base.style.transform = 'translate(' + (x - ax * 13) + 'px,' + (y - ay * 9) + 'px) scale(' + sx + ',' + z + ')';
    figure.canvas.style.transform = sx === z ? '' : 'scaleX(' + z / sx + ')';
  }
  function resize() {
    w = innerWidth;
    h = innerHeight;
    phone = portrait.matches;
    ratio = Math.min(devicePixelRatio, limit);
    const cw = Math.round(w * ratio),
      ch = Math.round(h * ratio);
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    ox = w * (phone ? 0.5 : w <= 1080 ? 0.73 : 0.714);
    oy = h * (phone ? 0.26 : h <= 540 ? 0.46 : 0.42);
    worldWidth = base.offsetWidth;
    positionWorld(camera, ascend, 1 + zoom);
    size = worldWidth * 0.129;
    if (phone && ["about", "after-hours"].includes(document.body.dataset.page)) size = h * 0.75 * 0.129;
    if (phone && works.includes(document.body.dataset.page)) size = Math.min(h * 0.82, w * 1.66) * 0.129;
    atlasSize = phone ? Math.min(w * 0.146, h * 0.082) : Math.min(w * 0.082, h * 0.122);
    scale = Math.min(ratio, Math.sqrt((1360000 * quality) / (w * h)));
    width = Math.ceil(w * scale);
    bh = Math.ceil(h * scale);
    stale = true;
    if (fieldGPU?.ok) return;
    if (image && width === layer.width && bh === layer.height) return;
    layer.width = width;
    layer.height = bh;
    image = paint.createImageData(width, bh);
    pixels = image.data;
    pixels.fill(255);
  }
  resize();
  addEventListener("resize", resize);
  function tune() {
    if (quality <= 0.42) return;
    quality = quality > 0.7 ? 0.68 : 0.41;
    count = Math.floor(N * quality);
    limit = quality > 0.5 ? 1.05 : 0.9;
    resize();
  }
  function select(i) {
    active = i;
    stale = true;
  }
  addEventListener("pointerdown", (e) => {
    if (locked()) return;
    if (mode === "about" && e.target.closest("#touch")) {
      dragFrom = dragAt = e.clientX;
      handledDrag = false;
      return;
    }
    if (!works.includes(mode) || e.target.closest("a,button,section")) return;
    if (hypot(e.clientX - originX, e.clientY - originY) < size * 1.37) dragAt = e.clientX;
  });
  addEventListener("pointermove", (e) => {
    if (dragAt === null) return;
    const dx = e.clientX - dragAt;
    if (mode === "about") {
      handledDrag ||= abs(dragFrom - e.clientX) > 5;
      drag -= dx / size;
      speed = clip((-0.23 * dx) / size, -0.042, 0.042);
      dragAt = e.clientX;
      return;
    }
    speed = clip(dx * 0.002, -0.06, 0.06);
    drag += dx * 0.009;
    dragAt = e.clientX;
  });
  for (const ev of ["pointercancel", "pointerup", "blur"])
    addEventListener(ev, () => {
      dragAt = null;
      pressed = false;
    });
  addEventListener(
    "pointermove",
    (e) => {
      px = e.clientX;
      py = e.clientY;
    },
    { passive: true },
  );
  addEventListener(
    "pointerdown",
    (e) => {
      pressed = true;
      px = e.clientX;
      py = e.clientY;
    },
    { passive: true },
  );
  addEventListener(
    "pointerup",
    (e) => {
      pressed = false;
      if (e.pointerType === "touch") px = py = -900;
    },
    { passive: true },
  );
  document.addEventListener("pointerleave", () => {
    px = py = -900;
    pressed = false;
  });
  // Cloth streamlines from the neck and hem. Each gust propagates along the free ends.
  function traveller(t) {
    const g = figure;
    g.clearRect(0, 0, 420, 210);
    g.save();
    g.translate(294, 197);
    g.fillStyle = "#070707";
    function draw(path) {
      g.fill(new Path2D(path));
    }
    function ribbon(l, y, width, speed, phase, hang) {
      g.beginPath();
      for (let s = 0; s <= 120; s++) {
        const u = s < 61 ? s / 60 : 2 - s / 60;
        const dy = sin(u * 10 - t * speed + phase) * u * 7 + sin(u * 6 - t * speed * 0.74 + phase) * u * 11;
        g.lineTo(
          1 - u * l,
          y +
            dy +
            hang * u +
            (s < 61 ? -1 : 1) * width * (1 - u * 0.8) +
            u * 1.5 * sin(u * 30 - t * speed * 2),
        );
      }
      g.fill();
    }
    draw(
      "M-15 -70L9 -70 12 -42 19 -7Q32 -3 27 0L12 0 2 -33 -5 -48 -13 -33 -18 -6 -14 0 -29 0 -26 -6 -22 -40Z",
    );
    g.translate(0, 1.3 * sin(2.3 * t));
    ribbon(191, -113, 7, 3.8, 0, -19);
    ribbon(129, -109, 4, 4.1, 1, -17);
    ribbon(85, -70, 14, 3, 1, 15);
    draw(
      "M-12 -122Q-20 -119 -24 -107L-34 -84 -61 -55 -54 -58 -66 -43 -35 -50 -22 -47 0 -51 18 -52 14 -78 22 -64 25 -60 28 -68 24 -83 18 -114 10 -120Z",
    );
    draw(
      "M-9 -119L-10 -128Q-19 -139 -9 -146L-12 -150 -5 -149 0 -153 3 -150 11 -151 10 -147Q16 -145 12 -138L15 -134 12 -133 11 -127 6 -126 7 -117Z",
    );
    draw("M-14 -125Q-32 -123 -20 -109L7 -115Q22 -124 8 -124Z");
    g.strokeStyle = "#a5a5a5";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(12, -140);
    g.lineTo(15, -134);
    g.lineTo(12, -133);
    g.moveTo(17, -112);
    g.lineTo(24, -82);
    g.stroke();
    g.restore();
  }
  // Sample a vector silhouette into a shallow volume for the personal scenes.
  function sample(kind) {
    const temp = document.createElement("canvas");
    temp.width = temp.height = 280;
    const g = temp.getContext("2d");
    g.fillStyle = g.strokeStyle = "white";
    g.lineWidth = 3;
    g.lineJoin = "round";
    if (kind === "about") return earthPoints(N);
    if (kind === "coders") {
      g.lineJoin = "round";
      g.lineCap = "round";
      g.lineWidth = 24;
      g.stroke(new Path2D("M92 76L20 139L92 195M188 76L260 139L188 195M173 37L109 240"));
    } else if (kind === "strokelier") {
      g.lineWidth = 4;
      g.lineCap = "round";
      g.stroke(
        new Path2D(
          "M196 70C168 47 103 63 100 90C95 126 198 143 184 187C175 215 106 214 88 192C74 166 118 160 159 184M195 71C244 41 175 14 125 30C56 46 23 81 25 147C25 253 125 262 193 237C259 214 282 95 195 50C142 21 83 59 80 93C77 138 175 148 165 181C156 208 112 184 107 168",
        ),
      );
    } else if (kind === "after-hours") {
      g.fill(
        new Path2D(
          "M69 221Q71 172 129 145L146 104Q129 128 107 126L72 148 53 139 45 119 82 70 100 56 95 21 126 38 132 19 146 42Q213 65 221 176L213 221ZM67 231H220L232 248V256H52V248Z",
        ),
      );
      g.globalCompositeOperation = "destination-out";
      g.fill(
        new Path2D("M91 81L117 71 109 82Z M166 69Q203 100 209 190Q194 113 166 69 M56 120L66 115 60 125Z"),
      );
    } else {
      g.lineWidth = 6;
      g.stroke(new Path2D("M14 63H266V218H14ZM15 65L140 162 265 65M15 216L103 134M265 216L177 134"));
    }
    let a = g.getImageData(0, 0, 280, 280).data,
      arr = [];
    for (let i = 0; i < a.length; i += 4)
      if (a[i + 3] > 120) arr.push([(((i / 4) % 280) - 140) / 134, (((i / 4 / 280) | 0) - 140) / 134]);
    return arr;
  }
  const forms = {};
  // Preserve each particle's last screen position as the start of the next scene.
  function target(next) {
    if (next === mode) return;
    active = -1;
    plumes.length = 0;
    drag = 0;
    speed = 0;
    dragAt = null;
    spinStart = -100;
    handledDrag = false;
    prevCamera = camera;
    prevRise = ascend;
    fromCorona = mode ? corona : 0;
    sceneStart = performance.now() - (document.body.classList.contains("instant") ? 1800 : 0);
    mode = next;
    hidden = false;
    stale = true;
    for (const kind of ["about", "after-hours", "contact", "coders", "strokelier"])
      if (next === kind || (next === "work" && works.includes(kind))) forms[kind] ||= sample(kind);
    for (const p of P) {
      let { u, v, f, i } = p,
        x = 0,
        y = 0,
        z = 0,
        b = 1,
        r,
        ang = u * T;
      let k = next === "work" ? works[i % works.length] : next;
      p.x0 = p.x;
      p.y0 = p.y;
      p.b0 = p.b || 0;
      p.kind = k;
      p.jet = null;
      p.tmp = v ** 7;
      const path = forms[k];
      if (k === "about") {
        [x, y, z] = path[i % path.length];
        b = 0.72 + 0.26 * v;
      } else if (path) {
        const q = path[Math.floor(u * path.length)];
        x = q[0] + (f - 0.5) * 0.022;
        y = q[1] + (v - 0.5) * 0.022;
        z =
          k === "coders"
            ? f > 0.6
              ? 0.12
              : f < 0.4
                ? -0.12
                : (f - 0.5) * 1.2
            : k === "strokelier"
              ? sin((x + y) * 4) * 0.23 + (v - 0.5) * 0.11
              : (f - 0.5) * 0.09;
        b = 0.22 + 0.68 * v;
      } else if (k === "home" || k === "gallery") {
        r = 1 + 0.39 * v ** 7 + 0.003 * (f - 0.5);
        x = r * cos(ang);
        y = r * sin(ang);
        b = k === "home" ? 1 - 0.8 * v : 0;
      } else if (k === "trail") {
        let q = i % 8;
        q = q > 3 ? q + 1 : q;
        const d = 0.26 * v ** 3;
        x = ((q % 3) - 1) * 0.59 + d * cos(ang);
        y = (((q / 3) | 0) - 1) * 0.59 + d * sin(ang);
        b = (1 - v) * 0.5;
      } else if (k === "huddl") {
        const column = i % 5;
        x = (column - 2) * 0.415 + (u - 0.5) * 0.314;
        y = v;
        z = (f - 0.5) * 0.44;
        b = 0.32 + 0.61 * u;
        if (f < 0.15) {
          x = cos(ang) * 1.24;
          z = sin(ang) * 1.14;
          y = 0.34 * x + 0.13 * z - 0.12;
          b = 0.42;
        }
      }
      p.tx = x;
      p.ty = y;
      p.tz = z;
      p.tb = b;
    }
  }
  // Fine arcs of light rise, stretch along the limb and collapse back into it.
  // Fade only the local arc as the pointer pushes the rim apart.
  function filaments(c, t, wind) {
    const n = compact ? 17 : 31;
    c.save();
    c.translate(ox, oy);
    c.globalCompositeOperation = "lighter";
    c.strokeStyle = "#fff";
    for (let j = 0; j < n; j++) {
      const age = (j * 0.4273 + t * (0.085 + 0.02 * (j % 5))) % 1;
      const a = j * 2.39996 + t * 0.116 + 0.05 * sin(t * 0.38 + j);
      const u = cos(a),
        v = sin(a);
      const glow = sin(PI * age);
      const offset = wind.inside
        ? clip((hypot(ox + size * u - wind.x, oy + size * v - wind.y) / size - 0.215) * 5, 0, 1)
        : 1;
      if (!offset) continue;
      const height = size * glow * (0.035 + 0.011 * (j % 7));
      const span = size * (0.027 + 0.012 * (j % 6)) * (0.72 + age);
      c.save();
      c.translate(size * u, size * v);
      c.rotate(a);
      for (let strand = 0; strand < 3; strand++) {
        const tip = height * (0.68 + strand * 0.275);
        c.globalAlpha = corona * glow * glow * offset * (0.18 - 0.035 * strand);
        c.lineWidth = strand === 0 ? 0.84 : 0.55;
        c.beginPath();
        c.moveTo(-0.5, -span);
        c.bezierCurveTo(tip, -span * 0.32, tip, span * (0.57 + 0.56 * age), 0, span);
        c.stroke();
      }
      c.restore();
    }
    c.restore();
  }
  function render(t, dt = 0.016, opacity = 1) {
    const wind = windField.brush,
      gpu = fieldGPU?.ok;
    let visible = 0;
    if (!gpu && (!image || image.width !== width || image.height !== bh)) resize();
    const c = ctx,
      quiet = locked(),
      atlas = mode === "work";
    if (mode === "gallery" && sceneTime > 1.7) {
      hidden = true;
      corona = 0;
      return;
    }
    const progress = clip(sceneTime / 1.47, 0, 1),
      sun = mode === "home";
    corona = lerp(fromCorona, sun ? 1 : 0, fade(progress));
    let orbit = 0.72 + 0.13 * sin(0.47 * t) + ay * 0.24;
    const alpha = cos(orbit),
      beta = sin(orbit);
    if (corona > 0) {
      c.globalAlpha = corona * corona;
      const sky = c.createRadialGradient(ox, oy, 0, ox, oy, size * 1.68);
      sky.addColorStop(0, "#010101");
      sky.addColorStop(0.52, "#010101f7");
      sky.addColorStop(0.585, "#060606bb");
      sky.addColorStop(0.61, "#40404033");
      sky.addColorStop(0.645, "#ffffff0a");
      sky.addColorStop(1, "#ffffff00");
      c.fillStyle = sky;
      c.fillRect(ox - size * 1.7, oy - size * 1.7, size * 3.4, size * 3.4);
      c.globalAlpha = 1;
    }
    const earth = mode === "about";
    if (earth) earthShade(c, originX, originY, size, fade(progress));
    if (dragAt === null) {
      drag += speed;
      speed *= 0.93;
      drag *= earth ? 0.983 : 0.974;
    }
    const powers = works.map((k, i) => {
      emphasis[i] += ((i === active ? 1 : 0) - emphasis[i]) * 0.084;
      return atlasSize * (1 + emphasis[i] * 0.27);
    });
    const centers = works.map((k, i) => {
      let [u, v] = atlasPos(i);
      return [u * w, v * h];
    });
    const angles = (atlas ? works : [mode]).map((k) => {
      let around = 0.21 * sin(0.66 * t) + ax * 0.43 + drag,
        tilt = -ay * 0.29;
      if (k === "about") {
        around = 0.18 * sin(0.42 * t) + ax * 0.31 + drag - T * fade(clip((t - spinStart) / 2.2, 0, 1));
        tilt = -0.32 - ay * 0.18;
      }
      if (k === "huddl") around += 0.25;
      if (["home", "gallery", "trail"].includes(k)) around = tilt = 0;
      return { cv: cos(around), sv: sin(around), ch: cos(tilt), sh: sin(tilt) };
    });
    const bars = quiet
      ? [0.69, 1.17, 1.65, 0.87, 1.31]
      : Array.from(
          { length: 5 },
          (_, i) =>
            0.4 +
            0.52 * (0.5 + 0.5 * sin(1.8 * t + i * 1.76)) +
            (i === 2 ? 0.81 : i === 1 ? 0.4 : i === 3 ? 0.19 : 0),
        );
    // Once the sculpture settles, update only the rectangle containing it.
    while (plumes.length && t - plumes[0].born > 4) plumes.shift();
    const streaks = plumes.length && !quiet ? new Path2D() : null;
    const follow = dt / (dt + 0.065);
    const reach = size * 1.77,
      full = atlas || progress < 1;
    const left = full ? 0 : Math.max(0, Math.floor((originX - reach) * scale)),
      right = full ? width : Math.min(width, Math.ceil((originX + reach) * scale));
    const top = full ? 0 : Math.max(0, Math.floor((originY - reach) * scale)),
      bottom = full ? bh : Math.min(bh, Math.ceil((originY + reach) * scale));
    const ww = right - left,
      high = bottom - top;
    if (ww < 1 || high < 1) return;
    if (!gpu)
      for (let row = top; row < bottom; row++)
        for (let j = 4 * (row * width + left) + 3, stop = j + ww * 4; j < stop; j += 4) pixels[j] = 0;
    const power = clip((((size * scale) / 191) ** 1.52 * 16600) / count, 0.32, 1.65);
    const exposure = atlas
      ? clip((((atlasSize * scale) / 100) ** 1.2 * 21200) / count, 0.43, 2.1)
      : lerp(power, clip(power, 0.84, 1.65), corona);
    const mainSize = size * (works.includes(mode) ? (phone ? 0.96 : 1.11) : 1);
    const force =
      mode === "trail"
        ? 10
        : earth
          ? size * 0.094
          : atlas
            ? Math.max(18, atlasSize * 0.34)
            : sun
              ? Math.max(34, size * (pressed ? 0.44 : 0.31))
              : Math.max(27, size * (pressed ? 0.4 : 0.29));
    for (let n = 0; n < count; n++) {
      const p = P[n],
        j = atlas ? n % works.length : 0,
        k = p.kind;
      const { cv, sv, ch, sh } = angles[j];
      let heat = 1,
        x = p.tx,
        y = p.ty,
        z = p.tz;
      if (sun) {
        let a = p.u * T + 0.06 * sin(t * 0.54 + p.v * 4) + t * (0.035 + 0.104 * p.tmp);
        const plasma = 0.49 + 0.4 * sin(7 * a - 2 * t) + 0.2 * cos(12 * a + t);
        let r =
          1 +
          0.006 * (p.f - 0.5) +
          0.003 * sin(6 * a + t) +
          p.tmp * (0.26 + 0.39 * plasma + 0.09 * sin(3.45 * t + 84 * p.f));
        if (p.jet) {
          const jet = p.jet;
          const u = (t - jet.start) / jet.life;
          if (u >= 1) {
            // Absorb the falling grain in the bright rim, then replenish
            // the launch area softly without leaving a gap in the ring.
            heat = fade(clip((u - 1) * 4, 0, 1));
            if (heat >= 1) p.jet = null;
          } else if (u > 0) {
            const rise = 4 * u * (1 - u),
              progress = fade(u);
            const braid = jet.spin + 9 * u + 2.1 * t;
            const roll = sin(braid);
            // Tighten each spray into a stream, then fan it out near the rim.
            a -= jet.offset * fade(Math.min(1, u * 3.5)) * (0.94 - 0.18 * progress);
            a += jet.crossing * progress + rise * (0.034 * roll - jet.bend * sin(T * u));
            r = 1 + (r - 1) * (1 - progress) + rise * jet.lift * (1.1 - 0.24 * u + 0.083 * cos(braid));
            heat = (1 + jet.energy * rise) * (1 - fade(clip((u - 0.962) / 0.038, 0, 1)));
            // Short traces of the moving grains create fine, broken filaments.
            // Store in radius units to keep a resize from stretching the trails.
            if (streaks && jet.trail) {
              const ix = cos(a) * r + p.dx / size,
                iy = sin(a) * r + p.dy / size;
              if (jet.tailX || jet.tailY) {
                const lx = ix - jet.tailX,
                  ly = iy - jet.tailY;
                const lag = jet.trail * rise * (0.9 + 0.25 * roll);
                streaks.moveTo(originX + size * ix, originY + size * iy);
                streaks.lineTo(originX + size * (ix - lx * lag), originY + size * (iy - ly * lag));
                jet.tailX += lx * follow;
                jet.tailY += ly * follow;
              } else {
                jet.tailX = ix;
                jet.tailY = iy;
              }
            }
          }
        }
        x = cos(a) * r;
        y = sin(a) * r;
      } else if (k === "huddl" && p.f >= 0.15) y = 0.7 - bars[n % 5] * y;
      const xx = x * cv - z * sv,
        d = x * sv + z * cv,
        yy = y * ch - d * sh,
        zz = y * sh + d * ch;
      const perspective = earth ? 1 : 1 / (1 - zz * 0.12),
        radius = atlas ? powers[j] : mainSize;
      const tx = ((atlas ? centers[j][0] : originX) + xx * perspective * radius) / w;
      const ty = ((atlas ? centers[j][1] : originY) + yy * perspective * radius) / h;
      const ti = progress === 1 ? 1 : fade(clip((progress - 0.2 * p.u - 0.13 * p.f) / 0.67, 0, 1));
      const twist = ti * (1 - ti) * (0.82 + 1.3 * p.v);
      p.x = lerp(p.x0, tx, ti) + (ty - p.y0) * twist * 0.5;
      p.y = lerp(p.y0, ty, ti) + (p.x0 - tx) * twist * 0.62 + (p.u - 0.5) * 0.15 * twist;
      p.b = lerp(p.b0, p.tb, ti);
      let gx = p.x * w,
        gy = p.y * h;
      if (!quiet) windField.displace(p, gx, gy, force, dt, t, wind);
      const intensity =
        (earth
          ? (1 - progress + progress * clip(zz * 18, 0, 1)) * Math.max(0.92, exposure * 1.32)
          : exposure) *
        (atlas ? 1 + 0.51 * emphasis[j] : 1) *
        heat *
        p.b *
        (0.63 + zz * 0.36 + 0.28 * corona) *
        (0.86 + 0.14 * sin(p.f * 800 + t)) *
        (160 + 475 * p.f) *
        perspective;
      if (gpu) {
        if (intensity > 1) {
          const k = visible++ * 4;
          const amount = Math.min(1.65, intensity / 262);
          fieldGPU.data[k] = gx + p.dx;
          fieldGPU.data[k + 1] = gy + p.dy;
          fieldGPU.data[k + 2] = (1.68 + 1.04 * p.f) / scale;
          fieldGPU.data[k + 3] = amount * 0.83;
        }
        continue;
      }
      const fx = (gx + p.dx) * scale,
        fy = (gy + p.dy) * scale;
      if (fx < left + 1 || fy < top + 1 || fx >= right - 2 || fy >= bottom - 2) continue;
      const i = 4 * ((fy | 0) * width + (fx | 0)) + 3,
        fractionX = fx % 1,
        fractionY = fy % 1,
        line = width * 4;
      pixels[i] += intensity * (1 - fractionX) * (1 - fractionY);
      pixels[i + 4] += intensity * fractionX * (1 - fractionY);
      pixels[i + line] += intensity * (1 - fractionX) * fractionY;
      pixels[i + line + 4] += intensity * fractionX * fractionY;
      if (p.f > 0.91) {
        const bloom = intensity * 0.055;
        pixels[i - 4] += bloom;
        pixels[i + 8] += bloom;
        pixels[i - line] += bloom;
        pixels[i + line * 2] += bloom;
      }
    }
    if (gpu) {
      fieldGPU.points(visible, opacity);
      c.globalCompositeOperation = "lighter";
    } else {
      paint.putImageData(image, 0, 0, left, top, ww, high);
      const area = [left / scale, top / scale, ww / scale, high / scale];
      c.globalCompositeOperation = "lighter";
      if (quality > 0.5 || sun) {
        blur.clearRect(0, 0, 172, 172);
        blur.drawImage(layer, left, top, ww, high, 0, 0, 172, 172);
        c.globalAlpha = (0.38 + 0.47 * corona) * (atlas ? 0.58 : 1);
        halo.clearRect(0, 0, 172, 172);
        halo.filter = "blur(1.5px)";
        halo.drawImage(light, 0, 0);
        if (quality > 0.5) {
          halo.filter = "blur(3.6px)";
          halo.drawImage(light, 0, 0);
        }
        c.drawImage(bloom, ...area);
        c.globalAlpha = 1;
      }
      c.drawImage(layer, left, top, ww, high, ...area);
    }
    if (earth)
      homeLight(c, angles[0], originX, originY, size, t, flare, fade(clip((progress - 0.66) / 0.34, 0, 1)));
    if (corona > 0.001) {
      filaments(c, t, wind);
      if (streaks) {
        c.save();
        c.strokeStyle = "#fff";
        c.globalAlpha = 0.24 * corona;
        c.lineWidth = compact ? 0.63 : 0.78;
        c.stroke(streaks);
        c.restore();
      }
      if (plumes.length) flareLight(c, t);
      let d = size * (1.18 + 0.09 * sin(t * 1.6));
      const gap = wind.inside ? hypot(wind.x - ox - size * alpha, wind.y - oy - size * beta) : Infinity;
      c.globalAlpha = corona * (0.18 + 0.82 * clip(gap / (size * 0.31), 0, 1));
      c.drawImage(flare, ox + size * alpha - d / 2, oy + size * beta - d / 2, d, d);
    }
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
  }
  // Prepare the landing points during the small orbit. Keep the layout intact
  // under the particle canvas, then place the live sky behind the settled grains.
  let phase = document.body.classList.contains("opening") ? "gather" : "",
    born = 0,
    blast = 0,
    ready = false,
    finishIntro,
    plan = null;
  function prepare() {
    if (!phase) return;
    try {
      plan = mapHome({ w, h, ox, oy, size, compact, particles: P, flare });
    } catch (error) {
      console.error(error);
      leaveIntro(true);
    }
  }
  function opening(callback) {
    finishIntro = callback;
    for (const el of $$("header, main, footer, #touch")) el.inert = true;
    const img = $(".sun");
    Promise.allSettled([
      img.decode(),
      document.fonts.load("64px Silk"),
      document.fonts.load("italic 64px Silk"),
      document.fonts.load("16px Plain"),
      document.fonts.load("14px Mono"),
    ]).then(() => {
      ready = true;
      if (phase === "gather") prepare();
    });
  }
  function leaveIntro(instant = false) {
    if (!phase) return;
    phase = "";
    stale = true;
    activity = performance.now();
    clearTimeout(window.introFailsafe);
    const body = document.body;
    body.classList.add("assembled", "fromBurst");
    if (instant) body.classList.add("instant");
    body.classList.remove("opening", "forming");
    body.style.removeProperty("--inkReady");
    if (instant) $(".brand").classList.remove("signing");

    body.style.removeProperty("--dustLeft");
    plan?.clear();
    plan = null;
    for (const el of $$("header, main, footer, #touch")) el.inert = false;
    finishIntro?.();
  }
  function formSky(t, opacity) {
    ctx.clearRect(0, 0, w, h);
    originX = ox;
    originY = oy;
    target("home");
    sceneStart = performance.now() - 1650;
    sceneTime = 1.65;
    time = t;
    render(t, 0.016, opacity);
    traveller(t);
    air.draw(t, 0, 0);
  }
  addEventListener("resize", () => {
    if (!phase) return;
    plan?.clear();
    plan = null;

    if (ready) prepare();
  });
  function burst(ms) {
    if (!born) born = ms;
    const sec = (ms - born) / 1000;
    if (sec > 11 || !document.body.classList.contains("opening")) {
      leaveIntro(true);
      return;
    }
    if (locked()) {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#eee";
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(w / 2 + 14 * i, h / 2, 2.75, 0, T);
        ctx.fill();
      }
      if (sec >= 3.2 && (ready || sec >= 5.8)) leaveIntro(true);
      return;
    }
    if (phase === "gather" && sec >= 3.2 && (ready || sec >= 5.8)) {
      if (!plan) prepare();
      if (!phase) return;
      phase = "burst";
      blast = ms;
      document.body.classList.add("forming");
    }
    if (phase === "burst") {
      const t = (ms - blast) / 1000;
      if (!plan) prepare();
      if (!phase) return;
      const settle = t - explosion.reveal;
      const ink = fade(clip(settle / 0.64, 0, 1));
      const dustLeft = 1 - fade(clip((settle - 0.27) / 0.56, 0, 1));
      fieldGPU?.begin(w, h, ratio);
      if (settle >= 0) {
        formSky(settle, ink);
        signName();
      }
      plan.paint(t, dustLeft);
      const style = document.body.style;
      style.setProperty("--inkReady", ink);
      style.setProperty("--dustLeft", dustLeft);
      if (t >= explosion.end) leaveIntro();
      return;
    }
    const c = ctx,
      cx = w * 0.5,
      cy = h * 0.5,
      small = Math.min(w, h);
    c.clearRect(0, 0, w, h);
    c.save();
    c.translate(cx, cy);
    c.globalCompositeOperation = "lighter";
    c.fillStyle = "#fff";
    if (phase === "gather") {
      const grow = fade(clip(sec / 1.88, 0, 1)),
        close = fade(clip((sec - 2.44) / 0.76, 0, 1));
      const a = sec * 1.65 + sec * sec * 0.95;
      const radius = (17 + grow * Math.min(53, 0.071 * small)) * (1 - close) + 2;
      c.rotate(-0.34 + 0.08 * sin(sec * 2));
      // Fine, tilted streams coil around the three brighter points.
      const limit = Math.floor(50 + grow * (compact ? 810 : 1600));
      for (let i = 0; i < limit; i++) {
        const p = P[i],
          arm = i % 3;
        const age = (p.u + 0.37 * sec) % 1,
          theta = a + (arm * T) / 3 - age * (2.4 + age * 1.7);
        const r = radius * (1 + age * (p.v - 0.42) * 1.67);
        const x = cos(theta) * r,
          y = sin(theta) * r * (0.42 + 0.19 * sin(sec * 1.2)) + age * (p.f - 0.5) * radius * 0.62;
        const dot = 0.37 + 1.23 * p.f;
        c.globalAlpha = (1 - age) * (0.14 + 0.72 * p.v) * grow;
        c.fillRect(x, y, dot, dot);
      }
      for (let i = 0; i < 3; i++) {
        const k = a + (i * T) / 3,
          z = sin(k),
          x = radius * cos(k),
          y = radius * (0.42 + 0.19 * sin(sec * 1.2)) * z;
        const sz = 2.85 + z * 0.82 + close;
        c.globalAlpha = 0.77 + 0.19 * z;
        c.drawImage(flare, x - 8 * sz, y - 8 * sz, 16 * sz, 16 * sz);
        c.beginPath();
        c.arc(x, y, sz, 0, T);
        c.fill();
      }
      const glow = 26 + grow * 65 + close * 80;
      c.globalAlpha = 0.35 + close * 0.57;
      c.drawImage(flare, -glow / 2, -glow / 2, glow, glow);
    }
    c.restore();
  }
  let lastFig = 0,
    activity = performance.now();
  motion.addEventListener("change", () => {
    stale = true;
  });
  document.addEventListener("visibilitychange", () => {
    stale = true;
    last = performance.now();
  });
  for (const ev of ["pointermove", "touchstart", "keydown", "wheel", "hashchange", "visibilitychange"])
    addEventListener(ev, () => (activity = performance.now()), { passive: true });
  function frame(ms) {
    requestAnimationFrame(frame);
    if (phase) {
      windField.read(ms);
      if (!document.hidden) burst(ms);
      return;
    }
    if (document.body.classList.contains("inStudio")) return;
    const resting = ms - activity > 8000,
      quiet = locked();
    if (document.hidden || (!stale && quiet && sceneTime === 3)) return;
    const gap = ms - last;
    if (!stale && gap < (resting || hidden ? 48 : quality < 0.5 ? 30 : 14)) return;
    if (!quiet && !resting && !hidden && ms - sceneStart > 1800) {
      if (gap < 300) {
        msTotal += gap;
        frames++;
      }
      if (frames >= 27) {
        if (msTotal / frames > 31) tune();
        msTotal = frames = 0;
      }
    }
    stale = false;
    const dt = Math.min(0.08, gap / 1000);
    last = ms;
    if (!quiet) time += dt;
    sceneTime = quiet ? 3 : Math.max(0, (ms - sceneStart) / 1000);
    const mix = fade(clip(sceneTime / 1.44, 0, 1));
    const desktopShift = (0.317 * w - ox) * (phone ? 0 : 1),
      project = works.includes(mode),
      center = mode === "work" || mode === "gallery";
    camera = lerp(prevCamera, center ? w * 0.5 - ox : project ? desktopShift : 0, mix);
    ascend = lerp(
      prevRise,
      phone
        ? mode === "after-hours" || mode === "about" || mode === "trail"
          ? -0.05 * h
          : project
            ? -0.038 * h
            : center
              ? 0.323 * h
              : 0
        : center
          ? 0.145 * h
          : 0,
      mix,
    );
    originX = ox + camera;
    originY = oy + ascend;
    const t = time,
      dx = px < 0 || quiet ? 0 : px / w - 0.5,
      dy = py < 0 || quiet ? 0 : py / h - 0.5;
    ax += (dx - ax) * 0.083;
    ay += (dy - ay) * 0.083;
    const destZoom = phone ? size / (worldWidth * 0.129) : mode === "home" ? 1 : 1.035;
    zoom += (destZoom - 1 - zoom) * (quiet ? 1 : 0.054);
    positionWorld(camera, ascend, 1 + zoom);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "white";
    const skyWind = windField.read(ms);
    for (const s of stars) {
      let x = ((((s.u - t * (0.001 + 0.004 * s.f)) % 1) + 1) % 1) * w - ax * s.f * 46;
      let y = s.v * h + sin(s.f * 100 + t * 0.41) * 6 - ay * s.f * 37;
      let d = hypot(x - px, y - py),
        r = 0.5 + s.f * s.f * 1.5;
      ctx.globalAlpha = (0.11 + 0.6 * pow(s.f, 3)) * (0.68 + 0.32 * sin(t * 1.25 + 500 * s.f));
      if (d < 92 && !quiet) {
        r += 0.8 * (1 - d / 92);
      }
      if (!quiet) windField.displace(s, x, y, 56, Math.max(0.001, Math.min(0.05, dt)), t, skyWind);
      ctx.fillRect(x + s.dx, y + s.dy, r, r);
    }
    ctx.globalAlpha = 1;
    fieldGPU?.begin(w, h, ratio);
    if (!hidden) render(t, Math.max(0.001, Math.min(0.05, dt)));
    if (ms - lastFig > 33 || quiet) {
      traveller(t);
      air.draw(t, ax, ay);
      lastFig = ms;
    }
  }
  P.forEach((p) => {
    const r = 0.46 + p.v * 0.45;
    p.x = ox / w + ((cos(p.u * T) * r * size) / w) * 2;
    p.y = oy / h + ((sin(p.u * T) * r * size) / h) * 2;
    p.b = 0;
  });
  requestAnimationFrame(frame);
  return {
    opening,
    get quality() { return quality; },
    sampleFigure() {
      return P.slice(0,count).filter(p => p.b > 0.025).map(p=>[p.x*w+(p.dx||0),p.y*h+(p.dy||0)]);
    },
    spin,
    erupt,
    target,
    resize,
    select,
    atlasPos,
    toggle() {
      paused = !paused;
      stale = true;
      return paused;
    },
  };
})();
