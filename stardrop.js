"use strict";
// Map the live page to a rotating parametric surface, then the live instrument.
// Every index keeps its own start, fruit coordinate, angular momentum and destination.
window.stardrop = async function (root, back, audio) {
  const body = document.body,
    rand = Math.random,
    { sin, cos, PI, sqrt, abs, max, min } = Math,
    T = PI * 2;
  const clamp = (v) => max(0, min(1, v)),
    smooth = (v) => {
      v = clamp(v);
      return v * v * (3 - 2 * v);
    };
  function reveal(k) {
    root.style.opacity = k;
    body.style.setProperty("--oldView", 1 - k);
  }
  if (reduceMotion()) {
    reveal(back ? 0 : 1);
    return;
  }
  const w = innerWidth,
    h = innerHeight,
    small = w < 750 || h < 540,
    N = small ? 10500 : 22500;

  const lead = [],
    dest = [],
    arr = (points, x, y, a = 0.8) => {
      if (x >= 0 && x < w && y >= 0 && y < h) points.push([x / w, y / h, a]);
    };
  function textPoints(points, el, thin = 1) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || !el.textContent.trim() || r.bottom < 0 || r.top >= h) return;
    const set = dust.stencil(el, r, true);
    for (let i = 0; i < set.length; i += thin) {
      const p = set[i];
      arr(points, r.x + p.x, r.y + p.y, 0.85);
    }
  }
  function box(points, r, n, outline = false, a = 0.6) {
    for (let i = 0; i < n; i++) {
      let u = rand(),
        v = rand();
      if (outline) {
        if (rand() < r.width / (r.width + r.height)) v = Math.round(v);
        else u = Math.round(u);
      }
      arr(points, r.x + r.width * u, r.y + r.height * v, a);
    }
  }
  for (let el of document.querySelectorAll(
    "#stage .bio h2,#stage .bio p,header nav a,footer a,#local,#sound",
  ))
    textPoints(lead, el, el.closest("header,footer") ? 2 : 1);
  for (let [x, y] of cosmos.sampleFigure()) arr(lead, x, y, 0.48);
  // Sample each vector's drawn paths, including the signature.
  for (const svg of document.querySelectorAll("header svg,footer svg,#stage .berryLink svg,#studio svg")) {
    const r = svg.getBoundingClientRect(),
      out = root.contains(svg) ? dest : lead;
    if (!r.width || !r.height) continue;
    let found = false;
    for (const path of svg.querySelectorAll("path")) {
      const m = path.getScreenCTM();
      if (!m) continue;
      const len = path.getTotalLength();
      for (let k = 0; k < len; k += 1.7) {
        const pt = path.getPointAtLength(k).matrixTransform(m);
        arr(out, pt.x, pt.y);
        found = true;
      }
    }
    if (!found) box(out, r, 34);
  }
  for (let item of root.querySelectorAll("[data-hit],.velname")) {
    if (item.matches(".pitch,.ruler,.sel,.songName,.dial,.knob,.fader")) continue;
    textPoints(dest, item, 2);
  }
  for (const el of root.querySelectorAll(
    "#st-title,.sel,.knob,.ruler,.pitch,button[data-hit],.strip,.mast,.rail,.editor,.vol,.dial,input,.keys button,.block,.stem,[data-step]",
  )) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (el.id === "st-title") {
      textPoints(dest, el);
      continue;
    }
    if (el.matches(".pitch,.ruler,.knob")) textPoints(dest, el, 2);
    if (el.matches(".keys button,.block,[data-step]")) {
      box(dest, r, el.matches(".keys button") ? 130 : 44, rand() < 0.33, el.matches(".sharp") ? 0.24 : 0.86);
      box(dest, r, el.matches(".keys button") ? 37 : 15, true, 0.85);
      continue;
    }
    if (el.matches(".dial,#st-play")) {
      for (let i = 0; i < 140; i++) {
        let a = rand() * T;
        arr(dest, r.x + r.width * (0.5 + 0.48 * cos(a)), r.y + r.height * (0.5 + 0.48 * sin(a)));
      }
    } else box(dest, r, Math.min(700, Math.ceil(0.8 * (r.width + r.height))), true, 0.35);
  }
  const grid = root.querySelector(".grid")?.getBoundingClientRect();
  if (grid) {
    for (let i = 0; i < 3600; i++) {
      const col = i % 2,
        cols = small ? 16 : 32;
      arr(
        dest,
        grid.x + grid.width * (col ? rand() : Math.round(rand() * cols) / cols),
        grid.y + grid.height * (col ? Math.round(rand() * 17) / 17 : rand()),
        0.31,
      );
    }
  }
  const wave = root.querySelector(".ribbon"),
    r = wave.getBoundingClientRect(),
    map = wave.getContext("2d").getImageData(0, 0, wave.width, wave.height).data;
  for (let i = 3; i < map.length; i += 4)
    if (map[i] > rand() * 365) {
      const px = i >> 2;
      arr(
        dest,
        r.x + ((px % wave.width) * r.width) / wave.width,
        r.y + (Math.floor(px / wave.width) * r.height) / wave.height,
        0.78,
      );
    }
  for (let i = 0; i < 700; i++) arr(lead, rand() * w, rand() * h, 0.25);
  for (let i = 0; i < 320; i++) arr(dest, rand() * w, rand() * h, 0.15);
  // Shape the berry as a small sculpted emblem. A curved outline, three
  // sweeping leaves and drops sit at different depths on a domed surface.
  const driftSeed = rand() * T;
  const cubic = (a, b, c, d, t) =>
    a * (1 - t) ** 3 + 3 * b * (1 - t) ** 2 * t + 3 * c * (1 - t) * t * t + d * t ** 3;
  const bez = (curve, t) => [0, 1].map((i) => cubic(curve[i], curve[i + 2], curve[i + 4], curve[i + 6], t));
  const left = [
    [0, -0.544, -0.58, -0.738, -1.02, -0.5, -0.89, 0.107],
    [-0.89, 0.107, -0.805, 0.537, -0.425, 1.126, -0.167, 1.118],
  ];
  const right = [
    [0, -0.544, 0.54, -0.71, 1.038, -0.58, 0.889, 0.071],
    [0.889, 0.071, 0.772, 0.561, 0.175, 1.08, -0.167, 1.118],
  ];
  const leaves = [
    [
      [0, -0.582, -0.22, -0.995, -0.74, -0.991, -0.963, -0.685],
      [0, -0.582, -0.345, -0.557, -0.675, -0.82, -0.963, -0.685],
    ],
    [
      [0, -0.57, -0.128, -0.994, 0.153, -1.245, 0.49, -1.288],
      [0, -0.57, 0.373, -0.69, 0.284, -1.01, 0.49, -1.288],
    ],
    [
      [0, -0.576, 0.253, -0.981, 0.777, -0.875, 0.958, -0.595],
      [0, -0.576, 0.447, -0.552, 0.596, -0.801, 0.958, -0.595],
    ],
  ];
  const seeds = [
    [-0.335, -0.178, 0.28],
    [0.004, -0.224, 0.01],
    [0.381, -0.171, -0.22],
    [-0.49, 0.175, 0.36],
    [-0.173, 0.163, 0.14],
    [0.17, 0.156, -0.12],
    [0.517, 0.119, -0.36],
    [-0.367, 0.463, 0.28],
    [-0.034, 0.477, -0.01],
    [0.288, 0.455, -0.33],
    [-0.11, 0.779, -0.15],
  ];
  let fillIndex = 0;
  function fruit() {
    const q = rand(),
      a = T * rand();
    let t = rand(),
      u = rand();
    // Low-discrepancy sampling keeps the dark fill even without turning
    // up the point count. The tapered ends need fewer grains.
    if (q >= 0.155 && q < 0.584) {
      const n = ++fillIndex;
      t = (n * 0.754877666 + 0.002 * t) % 1;
      t = 0.065 + 0.865 * (t + 0.043 * sin(T * t));
      u = (n * 0.569840291 + 0.004 * u) % 1;
    }
    if (q < 0.584) {
      const outline = q < 0.155,
        k = t < 0.454 ? 0 : 1,
        v = k ? (t - 0.454) / 0.546 : t / 0.454;
      const [x1, y1] = bez(left[k], v),
        [x2, y2] = bez(right[k], v);
      const f = outline ? Math.round(u) : u;
      const r = sin(t * PI) ** 0.68;
      const edge = outline ? 0.039 * (0.5 + sin(PI * t)) * (rand() + rand() - 1) : 0;
      const x = x1 + (x2 - x1) * f + edge * cos(a),
        y = y1 + (y2 - y1) * f + edge * sin(a);
      const z = 0.53 * r * sqrt(4 * f * (1 - f));
      // The broad, dim grains form a dark silver base under the sharp glints.
      if (!outline) {
        const value = clamp(0.39 + 0.6 * (1 - f) - 0.21 * y + 0.34 * smooth((f - 0.88) * 8));
        const size = rand() < 0.81 ? 5 : 6;
        return [x, y, z, (size === 5 ? 0.145 : 0.71) * value, size];
      }
      return [x, y, z, 0.9 + 0.62 * (1 - f), 0];
    }
    if (q < 0.702) {
      const [cx, cy, angle] = seeds[Math.floor(seeds.length * rand())];
      const v = t * 2 - 1;
      const width = 0.042 * sqrt(1 - v * v) * (0.92 - v * 0.35);
      return [
        cx + v * 0.069 * angle + (u * 2 - 1) * width,
        cy + 0.071 * v,
        0.53 - 0.56 * cx ** 2 - 0.41 * cy ** 2,
        1.64,
        3,
      ];
    }
    if (q < 0.755) {
      // A small curved gleam on one cheek and its reflected speck.
      const streak = q < 0.742;
      const [x, y] = streak
        ? bez([-0.68, -0.068, -0.688, -0.228, -0.61, -0.332, -0.504, -0.38], t)
        : [-0.666, 0.041];
      const width = streak ? 0.046 * sqrt(sin(PI * t)) : 0.032;
      return [x + cos(a) * width * sqrt(u), y + sin(a) * width * sqrt(u), 0.19, 1.55, 4];
    }
    const i = Math.floor(rand() * 3);
    const [first, second] = leaves[i],
      edge = u < 0.392;
    const [x1, y1] = bez(first, t),
      [x2, y2] = bez(second, t);
    const f = edge ? Math.round(rand()) : rand();
    const spread = edge ? 0.028 * (rand() + rand() - 1) : 0;
    return [
      x1 + (x2 - x1) * f + spread * cos(a),
      y1 + (y2 - y1) * f + spread * sin(a),
      0.06 + 0.09 * sin(PI * t),
      edge ? 1.36 : i === 1 ? 0.98 : 0.74,
      1,
    ];
  }
  function turnAt(t) {
    return 0.185 * sin(1.37 * t - 1.26) - 0.025;
  }
  function tiltAt(t) {
    return 0.244 + 0.084 * sin(t * 1.63 - 0.82);
  }
  function breath(t) {
    return 1 + 0.021 * sin(3.13 * t) - 0.055 * Math.exp(-(((t - 4.11) * 4) ** 2));
  }
  const particle = Array.from({ length: N }, (_, j) => {
    const from = lead[Math.floor(rand() * lead.length)],
      to = dest[Math.floor(rand() * dest.length)];
    let [x, y, z, b, leaf] = fruit();
    const mass = rand(),
      lag = rand(),
      wisp = rand() < 0.054;
    const far = Math.hypot(from[0] - (small ? 0.5 : 0.26), from[1] - 0.54);
    const lift = 0.42 * sin(19 * from[0] - 13 * from[1] + driftSeed) + 0.58 * cos(21 * from[1] + 5 * from[0]);
    const start = 0.04 + 0.45 * far + 0.15 * lag + 0.11 * lift;
    return {
      from,
      to,
      x,
      y,
      z,
      b,
      leaf,
      r: rand(),
      mass,
      angle: rand() * T,
      lag,
      wisp,
      lift,
      start,
      rate: (4.75 + 2.65 * (1 - mass) + 0.86 * lift) * (wisp ? 0.76 : 1),
      dx: 0,
      dy: 0,
      lastX: 0,
      lastY: 0,
    };
  });
  // A pressure front travels down through the fruit. Low-mass grains
  // detach earlier. Neighbours in the same eddy inherit similar impulses.
  function surface(p, t) {
    const turn = turnAt(t),
      side = p.x * cos(turn) - p.z * sin(turn),
      z = p.x * sin(turn) + p.z * cos(turn);
    const tilt = tiltAt(t),
      dy = p.y * 0.98 + z * 0.056;
    const scale = breath(t) / (1 - z * 0.094);
    return [
      (side * cos(tilt) - dy * sin(tilt)) * scale + 0.004 * cos(p.angle + 3 * t),
      (side * sin(tilt) + dy * cos(tilt)) * scale + 0.004 * sin(p.angle + 3 * t) + sin(t * 3) * 0.02,
    ];
  }
  // Assign landing points by angle, so neighbouring streams do not
  // pass through one another on their way to the actual controls.
  if (!back) {
    const targets = particle.map((p) => p.to);
    for (const p of particle) {
      const m = p.mass;
      const front = clamp(
        0.52 + 0.283 * p.y - 0.223 * p.x + 0.087 * sin(4 * p.z + driftSeed) + 0.045 * cos(7 * p.x - 4 * p.y),
      );
      p.born = 3.91 + 0.78 * front + 0.29 * m * m + 0.044 * p.lag - (p.wisp ? 0.38 * p.r : 0);
      const [x, y] = surface(p, p.born),
        [px, py] = surface(p, p.born - 0.01);
      p.dx = (x - px) * 100;
      p.dy = (y - py) * 100;
      const angle = Math.atan2(y, x),
        r = sqrt(x * x + y * y);
      const stream = angle * 3 + 0.43 * sin(2 * angle) - 0.57;
      const jitter = (p.lag - 0.5) * (p.wisp ? 1.42 : 0.152);
      p.roll = angle;
      p.radius = r;
      // Angular compression, not rigid-body rotation. Flow lines bunch up
      // along three ridges, with more diffuse grains between them.
      const delta = Math.atan2(sin(stream), cos(stream) + 0.13) / 3;
      p.fold = delta * (p.wisp ? 0.22 : 0.975) + 0.14 * sin(2 * angle);
      p.pitch = 1.82 + 0.13 * sin(angle * 3 - r * 1.2);
      p.pulse = 6.55 - 0.85 * m + 0.35 * cos(stream);
      p.speed =
        (0.32 + 2.3 * r ** 1.35) *
        (0.74 + 0.29 * cos(stream) - 0.28 * m + 0.11 * sin(angle * 2) + jitter * 0.3);
      p.capture = 0.72 + 0.215 * r + 0.06 * m + 0.087 * p.lag;
      p.flux = jitter + 0.035 * sin(19 * angle - 13 * r);
      const landing = p.radius + p.speed * 0.478;
      p.order = (angle + 5.68 - p.fold - p.pitch * (landing - 0.78) + p.flux + T) % T;
    }
    particle.sort((p, q) => p.order - q.order);
    const sorted = targets
      .map((pt) => [pt, (Math.atan2((pt[1] - 0.506) * h, (pt[0] - 0.5) * w) + T) % T])
      .sort((a, b) => a[1] - b[1]);
    for (let j = 0; j < N; j++) particle[j].to = sorted[j][0];
  }
  const layer = document.createElement("canvas");
  layer.id = "passage";
  layer.setAttribute("aria-hidden", "true");
  body.append(layer);
  let gl,
    ctx,
    buf,
    program,
    dpr = 1,
    cw = 0,
    ch = 0,
    dim = 0;
  const coords = new Float32Array(N * 12);
  // Render soft points in one additive draw. The Canvas fallback uses the same trajectories.
  try {
    gl = layer.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      premultipliedAlpha: true,
    });
    if (gl) {
      const shader = (type, source) => {
        let s = gl.createShader(type);
        gl.shaderSource(s, source);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
        return s;
      };
      program = gl.createProgram();
      gl.attachShader(
        program,
        shader(
          gl.VERTEX_SHADER,
          `#version 300 es
       layout(location=0) in vec4 v;
       out float opacity;
       void main(){gl_Position=vec4(v.x,v.y,0.,1.);gl_PointSize=v.z;opacity=v.w;}`,
        ),
      );
      gl.attachShader(
        program,
        shader(
          gl.FRAGMENT_SHADER,
          `#version 300 es
       precision mediump float;
       in float opacity;
       out vec4 color;
       void main(){vec2 d=gl_PointCoord-.5;float a=opacity*(1.-smoothstep(.015,.25,dot(d,d)));color=vec4(a);}`,
        ),
      );
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error("Point shader failed");
      gl.useProgram(program);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, coords.byteLength, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    } else ctx = layer.getContext("2d");
  } catch {
    layer.remove();
    reveal(back ? 0 : 1);
    return;
  }
  function fit() {
    cw = innerWidth;
    ch = innerHeight;
    dim = min(cw * 0.286, ch * 0.162, 198);
    dpr = min(1.75, devicePixelRatio || 1);
    layer.width = cw * dpr;
    layer.height = ch * dpr;
    if (gl) gl.viewport(0, 0, layer.width, layer.height);
    else {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "white";
    }
  }
  fit();
  // Synthesised glass strike and airy noise sweep. Respect the site's audio switch.
  if (audio && audio.state === "running" && !back) {
    const now = audio.currentTime;
    for (const [at, f, d, vol] of [
      [1.83, 696, 2.05, 0.042],
      [1.846, 1403, 1.7, 0.018],
      [1.95, 2150, 1.21, 0.009],
      [4.13, 138, 1.11, 0.046],
    ]) {
      const osc = audio.createOscillator(),
        gain = audio.createGain();
      osc.connect(gain).connect(audio.destination);
      let t = now + at;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(at > 2 ? 45 : f * 0.98, t + d);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(vol, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + d);
      osc.start(t);
      osc.stop(t + d + 0.03);
    }
    const src = audio.createBufferSource(),
      buf = audio.createBuffer(1, audio.sampleRate * 2.25, audio.sampleRate),
      data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = rand() * 2 - 1;
    src.buffer = buf;
    const band = audio.createBiquadFilter(),
      gain = audio.createGain();
    band.type = "bandpass";
    band.Q.value = 1;
    band.frequency.setValueAtTime(150, now + 4.06);
    band.frequency.exponentialRampToValueAtTime(4300, now + 5.18);
    gain.gain.setValueAtTime(0, now + 4.06);
    gain.gain.linearRampToValueAtTime(0.056, now + 4.89);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 6.22);
    src.connect(band).connect(gain).connect(audio.destination);
    src.start(now + 4.03);
  }
  let last = 0,
    time = 0;
  function frame(ms) {
    if (cw !== innerWidth || ch !== innerHeight) fit();
    if (!last) last = ms;
    time += Math.min(0.125, (ms - last) / 1000);
    last = ms;
    const t = time;
    const out = smooth((t - (back ? 0.02 : 0.085)) / (back ? 0.33 : 0.42)),
      enter = smooth((t - (back ? 1.03 : 6.95)) / (back ? 0.43 : 0.6));
    body.style.setProperty("--oldView", back ? enter : 1 - out);
    root.style.opacity = back ? 1 - out : enter;
    const turn = turnAt(t),
      cy = cos(turn),
      sy = sin(turn),
      tilt = tiltAt(t),
      sn = sin(tilt),
      cs = cos(tilt);
    const squash = breath(t),
      space = dim * squash;
    let traces = N;
    const spin = 6.18 * (1 - Math.exp(-1.58 * max(0, t - 4.02))) ** 2;
    if (!gl) ctx.clearRect(0, 0, cw, ch);
    const opacity = (0.08 + 0.92 * out) * (1 - enter);
    for (let i = 0; i < N; i++) {
      const p = particle[i],
        a = p.from,
        b = p.to,
        X = a[0] * cw,
        Y = a[1] * ch,
        U = b[0] * cw,
        V = b[1] * ch;
      const m = p.mass,
        r = p.r;
      let x,
        y,
        power,
        glow = 0;
      if (!back) {
        const side = p.x * cy - p.z * sy,
          z = p.x * sy + p.z * cy;
        const perspective = space / (1 - z * 0.094);
        const dy = p.y * 0.98 + z * 0.056;
        const ox = cw * 0.5,
          oy = ch * 0.506 + sin(t * 3) * dim * 0.02;
        const sx = ox + (side * cs - dy * sn) * perspective,
          syy = oy + (side * sn + dy * cs) * perspective;
        // Unequal drag and delayed release break up the original outlines.
        // The force bends a whole neighbourhood of grains together.
        const elapsed = max(0, t - p.start),
          q = p.rate * elapsed;
        const free = (1 + q + q * q * 0.5) * Math.exp(-q);
        const flow = 1 - free,
          track = 4 * free * flow;
        const arc = track * (0.36 + 0.34 * p.lift + 0.08 * m);
        const breeze = dim * track * 0.19;
        const scatter = (p.wisp ? 0.15 : 0.004) * dim * flow * (1 - smooth((t - 3.3) / 0.72));
        const residual = dim * 0.004 * smooth((t - 3.3) / 0.72);
        x =
          sx +
          (X - sx) * free -
          (Y - oy) * arc +
          breeze * sin(p.angle + elapsed * 3) +
          (scatter + residual) * cos(p.angle + t * 3);
        y =
          syy +
          (Y - syy) * free +
          (X - ox) * arc +
          breeze * cos(p.angle + elapsed * 3) +
          (scatter + residual) * sin(p.angle + t * 3);
        const shade = p.b * (0.81 + 0.23 * clamp(0.42 + 0.61 * z - 0.52 * side - 0.14 * p.y));
        const lift = smooth((t - p.born) / 0.75);
        const illuminate = flow * (1 - lift);
        glow = illuminate;
        if (p.leaf === 5) glow *= smooth((flow - 0.82) / 0.18) * (1 - smooth((t - p.born) / 0.3));
        power = a[2] * (1 - flow) + shade * illuminate + lift * 0.59;
        if (p.wisp) power *= 0.48;
        if (t > p.born) {
          // Tangential impulse integrated with exponential drag. Outer
          // grains turn more slowly. The outgoing velocity survives release.
          const age = (t - p.born) * 0.79,
            dt = age * p.pulse,
            decay = Math.exp(-dt);
          const pulse = 1 - (1 + dt) * decay;
          const span = age - (1 - Math.exp(-age * 8)) * 0.125;
          const flight = (1 - Math.exp(-span * 1.63)) * 0.614;
          const radial = p.radius + p.speed * flight;
          const shear =
            spin - p.pitch * (radial - 0.78) - p.fold + p.flux + 0.07 * sin(radial * 5.3 + age * 4);
          const curl = p.roll + shear * pulse;
          const drift = (age * decay) / 0.79;
          const q = dim * (1 + min(0.46, max(0, cw / ch - 1) * 0.49) * pulse);
          const airborneX = cw * 0.5 + q * (radial * cos(curl) + p.dx * drift);
          const airborneY = ch * 0.506 + dim * (radial * sin(curl) + p.dy * drift);
          // A critically damped pull picks up the current velocity and
          // captures each grain without breaking its path at the hand-off.
          const dtCatch = max(0, age - p.capture);
          const speed = (10.5 + 2.1 * (1 - m)) * dtCatch;
          const free = (1 + speed + 0.5 * speed * speed) * Math.exp(-speed);
          x = U + (airborneX - U) * free;
          y = V + (airborneY - V) * free;
          power = b[2] * (1 - free) + (0.84 * power + 0.13 * pulse) * free;
        }
      } else {
        const u = smooth((t - 0.13 * m) / (1.08 + 0.25 * r)),
          bend = sin(u * PI) * (0.25 + 0.28 * r);
        x = U + (X - U) * u + (V - ch * 0.5) * bend;
        y = V + (Y - V) * u - (U - cw * 0.5) * bend;
        power = b[2] + (a[2] - b[2]) * u;
      }
      const backing = p.leaf === 5 ? min(4.9, dim * (small ? 0.031 : 0.0215)) : 0;
      const size =
        (0.74 + 1.05 * r ** 3 + glow * (p.leaf === 3 ? 0.66 : 0.39 + backing)) * (small ? 0.9 : 1.02);
      const alpha = clamp(power * opacity * (0.55 + 0.47 * m));
      // Short exposure on the quicker grains, proportional to their
      // measured displacement. No trails at the point of rest.
      if (!back && (t > p.born || t < 2.35) && p.lastX !== 0 && p.r > 0.62) {
        const vx = x - p.lastX,
          vy = y - p.lastY,
          d2 = vx * vx + vy * vy;
        if (d2 > 5 && d2 < 18000) {
          const f = min(0.8, 6 / sqrt(d2)),
            dx = vx * f,
            dy = vy * f;
          if (!gl) {
            ctx.globalAlpha = alpha * 0.56;
            ctx.fillRect(x - dx * 0.42, y - dy * 0.42, size * 0.88, size * 0.88);
            ctx.globalAlpha = alpha * 0.28;
            ctx.fillRect(x - dx * 0.86, y - dy * 0.86, size * 0.75, size * 0.75);
          } else {
            for (let k = 1; k <= 2; k++) {
              const j = traces++ * 4;
              coords[j] = ((x - dx * k * 0.43) * 2) / cw - 1;
              coords[j + 1] = 1 - ((y - dy * k * 0.43) * 2) / ch;
              coords[j + 2] = size * dpr * 1.29;
              coords[j + 3] = alpha * (k === 1 ? 0.56 : 0.28);
            }
          }
        }
      }
      p.lastX = x;
      p.lastY = y;
      if (gl) {
        const j = i * 4;
        coords[j] = (x * 2) / cw - 1;
        coords[j + 1] = 1 - (y * 2) / ch;
        coords[j + 2] = size * dpr * 1.43;
        coords[j + 3] = alpha;
      } else {
        ctx.globalAlpha = alpha;
        ctx.fillRect(x - size * 0.5, y - size * 0.5, size, size);
      }
    }
    if (gl) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, coords);
      gl.drawArrays(gl.POINTS, 0, traces);
    }
  }
  try {
    await new Promise((resolve, reject) => {
      const draw = (ms) => {
        try {
          frame(ms);
          if (time >= (back ? 1.48 : 7.56) || reduceMotion() || document.hidden) resolve();
          else requestAnimationFrame(draw);
        } catch (err) {
          reject(err);
        }
      };
      requestAnimationFrame(draw);
    });
  } finally {
    layer.remove();
    if (gl) {
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
    reveal(back ? 0 : 1);
  }
};

// Sample the newly selected label after the chooser has closed. Grains
// leave the ink in reading order and settle into the visible score.
window.scatterChoice = function (root, beat) {
  const { random: rand, sin, cos, min, max, hypot, PI } = Math;
  const w = innerWidth,
    h = innerHeight;
  const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const title = root.querySelector(beat ? "#st-beat span" : "#st-title");
  const label = title.getBoundingClientRect();
  const letters = dust.stencil(title, label, true);
  const cells = root.querySelectorAll(beat ? "[data-step][aria-pressed=true]" : ".block,.stem");
  if (!cells.length || !letters.length) return;
  const sheet = document.createElement("canvas");
  sheet.className = "noteDust";
  sheet.setAttribute("aria-hidden", "true");
  const ratio = min(devicePixelRatio, 1.5);
  sheet.width = w * ratio;
  sheet.height = h * ratio;
  const g = sheet.getContext("2d");
  if (!g) return;
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  g.fillStyle = "#fff";
  const small = w < 741,
    threads = [],
    cohorts = [];
  for (const node of cells) {
    const r = node.getBoundingClientRect(),
      stem = node.classList.contains("stem");
    const height = stem ? (r.height * parseFloat(node.style.getPropertyValue("--vel"))) / 100 : r.height;
    const x = r.x + (stem ? 1 : 0),
      y = r.bottom - height,
      width = stem ? 3 : r.width;
    if (x + width < 0 || x > w || y > h || r.bottom < 0 || !r.width) continue;
    const order = 0.78 * (beat ? 1 - x / w : x / w) + (0.22 * y) / h;
    const arrival = 1.025 + 0.365 * order;
    const group = { node, arrival };
    cohorts.push(group);
    const bend = (beat ? -1 : 1) * (0.045 + 0.155 * sin(order * 4.7 + 0.65));
    const turn = rand() * 2 * PI;
    const count = stem ? 23 : min(beat ? 188 : 306, Math.round(54 + width * height * 0.124));
    for (let i = 0; i < count; i++) {
      const p = letters[Math.floor(rand() * letters.length)];
      const sx = label.x + p.x,
        sy = label.y + p.y;
      const dx = x + width * rand() - sx,
        dy = y + height * rand() - sy;
      const mass = rand(),
        phase = turn + (rand() - 0.5) * 3.1;
      const drift = min(small ? 37 : 73, 14 + hypot(dx, dy) * 0.15) * (0.16 + 0.85 * rand() ** 2);
      const delay = 0.17 + 0.133 * mass + 0.092 * order + 0.14 * p.u;
      const dur = arrival - delay + 0.17 * (rand() - 0.54);
      threads.push({
        x: sx,
        y: sy,
        dx,
        dy,
        phase,
        drift,
        delay,
        dur,
        bend: bend + 0.096 * (mass - 0.5),
        group,
        size: 0.61 + 1.16 * rand() ** 2,
        alpha: 0.28 + 0.44 * rand(),
      });
    }
  }
  if (!cohorts.length) return;
  root.append(sheet);
  let id,
    done = false;
  function end() {
    if (done) return;
    done = true;
    cancelAnimationFrame(id);
    sheet.remove();
    title.style.removeProperty("opacity");
    for (const { node } of cohorts) {
      node.style.removeProperty("--gathered");
      node.removeAttribute("data-arriving");
    }
  }
  for (const { node } of cohorts) node.setAttribute("data-arriving", "");
  const origin = performance.now();
  function frame(ms) {
    const time = max(0, (ms - origin) * 0.001);
    if (
      time > 1.67 ||
      reduceMotion() ||
      document.hidden ||
      !title.isConnected ||
      !cohorts[0].node.isConnected
    ) {
      end();
      return;
    }
    g.clearRect(0, 0, w, h);
    const lift = smooth((time - 0.15) / 0.25) * (1 - smooth((time - 0.41) / 0.38));
    title.style.opacity = 1 - lift * 0.66;
    for (const group of cohorts) {
      const progress = smooth((time - group.arrival + 0.09) / 0.29);
      group.node.style.setProperty("--gathered", progress);
      group.fog = 1 - progress;
    }
    for (const p of threads) {
      if (p.group.fog === 0 || time <= p.delay - 0.08) continue;
      const t = min(1, max(0, (time - p.delay) / p.dur));
      const f = t * t * t * (10 + t * (6 * t - 15)),
        arch = 4 * f * (1 - f);
      const phase = p.phase + t * 5.6,
        air = sin(PI * t) ** 2 * p.drift,
        bend = p.bend * arch;
      const x = p.x + f * p.dx - p.dy * bend + air * cos(phase);
      const y = p.y + f * p.dy + p.dx * bend + air * sin(phase) - arch * (beat ? 8 : min(h * 0.062, 51));
      const emission = smooth((time - p.delay + 0.08) / 0.14);
      g.globalAlpha = min(
        1,
        p.alpha * emission * p.group.fog * (beat ? 0.12 + 1.24 * smooth(t * 2.35) : 0.57 + 0.79 * f),
      );
      const size = p.size * (1 + 0.67 * f);
      g.fillRect(x - size * 0.5, y - size * 0.5, size, size);
    }
    id = requestAnimationFrame(frame);
  }
  frame(origin);
  return end;
};
