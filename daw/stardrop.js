"use strict";
// Map the live page to a rotating parametric surface, then the live instrument.
// Every index keeps its own start, fruit coordinate, angular momentum and destination.
window.stardrop = async function (root, back, playBeat, preload = false, mount = null) {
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
    if (preload) return;
    reveal(back ? 0 : 1);
    return;
  }
  const w = innerWidth,
    h = innerHeight,
    small = w < 750 || h < 540,
    // The sky has already measured rendering cost on this device. Keep
    // weaker devices within the same budget through the entrance.
    quality = cosmos.quality ?? 1,
    N = Math.round((small ? 10500 : 22500) * Math.max(0.52, quality)),
    grainScale = Math.sqrt((small ? 10500 : 22500) / N);

  const breathe = () => new Promise((resolve) => setTimeout(resolve, 0));
  if (preload) await breathe();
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
  for (const svg of document.querySelectorAll("header svg,footer svg,#stage .berryLink svg")) {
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
  function readDesk() {
    mount?.();
    // Use actual ink rather than drawing a rectangle around each button.
    for (const node of root.querySelectorAll(".desk>.mast,.identity,.desk>.rail,.editor,.strip,.keys")) {
      const maxPoints = node.matches(".keys,.editor") ? 7300 : node.matches(".identity") ? 4400 : 3050;
      for (const p of dawInk.sample(node, maxPoints)) arr(dest, p.x, p.y, p.alpha);
    }
  }
  if (!mount) readDesk();
  // The oscilloscope has its own entrance, after the desk is interactive.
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
      [0, -0.57, -0.156, -1.082, -0.874, -1.09, -0.93, -0.566],
      [0, -0.57, -0.423, -0.482, -0.81, -0.425, -0.93, -0.566],
    ],
    [
      [0.02, -0.621, -0.276, -0.559, -0.212, -0.082, 0.058, -0.101],
      [0.02, -0.621, 0.44, -0.564, 0.435, -0.18, 0.058, -0.101],
    ],
    [
      [0.027, -0.57, 0.42, -0.963, 1.012, -0.792, 0.973, -0.273],
      [0.027, -0.57, 0.37, -0.519, 0.856, -0.095, 0.973, -0.273],
    ],
  ];
  const seeds = [
    [-0.335, -0.178, 0.28],
    [0.003, -0.009, 0.01],
    [0.381, -0.171, -0.22],
    [-0.49, 0.175, 0.36],
    [-0.174, 0.24, 0.14],
    [0.17, 0.229, -0.12],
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
    if (q > 0.97) {
      const [x, y] = bez([0, -0.599, 0.03, -0.92, 0.194, -1.137, 0.46, -1.246], t);
      return [x + 0.03 * cos(a), y + 0.03 * sin(a), 0.04, 0.94, 1];
    }
    const i = Math.floor(rand() * 3);
    const [first, second] = leaves[i],
      edge = u < 0.285;
    const [x1, y1] = bez(first, t),
      [x2, y2] = bez(second, t);
    const f = edge ? Math.round(rand()) : rand();
    const spread = edge ? 0.028 * (rand() + rand() - 1) : 0;
    return [
      x1 + (x2 - x1) * f + spread * cos(a),
      y1 + (y2 - y1) * f + spread * sin(a),
      (i === 1 ? 0.54 : 0.035) + 0.13 * sin(PI * t),
      edge ? 1.36 : 0.36 + 0.79 * (1 - f),
      1,
    ];
  }
  const formedAt = 2.62,
    beatAt = formedAt + 0.52,
    pulseEnd = beatAt + 0.79,
    windAt = pulseEnd + 0.56,
    releaseAt = windAt + 0.58;
  // The first crest coincides with the strongest transient in arrival.mp3.
  // Give the second contraction a smaller, longer recovery.
  function heartbeat(t) {
    const lobe = (start, peak, end) =>
      smooth((t - start) / (peak - start)) * (1 - smooth((t - peak) / (end - peak)));
    return lobe(0, 0.16, 0.32) - 0.17 * lobe(0.18, 0.31, 0.405) + 0.52 * lobe(0.32, 0.456, 0.79);
  }
  // The emblem and its released particles share one angular velocity.
  function windup(dt) {
    const ramp = releaseAt - windAt,
      speed = 5.25;
    // Integrate a quadratic acceleration curve, then damp the same
    // velocity once released. Both sides meet at speed radians/second.
    const start = (speed * ramp) / 3;
    if (dt <= 0) return start * clamp(1 + dt / ramp) ** 3;
    return start + (speed * (1 - Math.exp(-0.94 * dt))) / 0.94;
  }
  const launchAngle = windup(2.56);
  function makeParticle() {
    const from = lead[Math.floor(rand() * lead.length)],
      to = dest[Math.floor(rand() * dest.length)];
    let [x, y, z, b, leaf] = fruit();
    const mass = rand(),
      lag = rand(),
      wisp = rand() < 0.054;
    const far = Math.hypot(from[0] - (small ? 0.5 : 0.26), from[1] - 0.54);
    const lift = 0.42 * sin(19 * from[0] - 13 * from[1] + driftSeed) + 0.58 * cos(21 * from[1] + 5 * from[0]);
    const start = max(0, 0.018 + 0.213 * far + 0.12 * lag + 0.078 * lift);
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
      rate: (2.99 + 1.15 * (1 - mass) + 0.38 * lift) * (wisp ? 0.82 : 1),
      orbit: 5.68 + 0.47 * lift - 0.34 * mass + 0.32 * (lag - 0.5),
      inverseOrbit: 1 / (2.05 + 0.25 * mass + 0.16 * lag),
      leave: 0,
      lastX: 0,
      lastY: 0,
    };
  }
  const particle = new Array(N);
  for (let i = 0; i < N; i++) {
    if (preload && i % 3500 === 0) await breathe();
    particle[i] = makeParticle();
  }
  // Release the actual grains of the fruit, preserving their neighbourhoods.
  // Close to the fruit the angular drag and pitch are the original swirl.
  // Its outer reach is measured in screen diagonals, not fruit diameters.
  let mapped = false;
  function prepareRelease() {
    if (mount) {
      readDesk();
      for (const p of particle) p.to = dest[Math.floor(rand() * dest.length)];
    }
    const targets = particle
      .map((p) => ({ point: p.to, angle: (Math.atan2((p.to[1] - 0.506) * h, (p.to[0] - 0.5) * w) + T) % T }))
      .sort((a, b) => a.angle - b.angle);
    const yaw = -0.215 + 0.283 - 0.204 + 0.051,
      tilt = 0.115 + 0.132 + 0.093 - 0.045;
    for (const p of particle) {
      const m = p.mass;
      const front = clamp(
        0.52 + 0.283 * p.y - 0.223 * p.x + 0.087 * sin(4 * p.z + driftSeed) + 0.045 * cos(7 * p.x - 4 * p.y),
      );
      p.leave = max(0, 0.44 * front + 0.16 * m * m + 0.044 * p.lag - (p.wisp ? 0.24 * p.r : 0));
      const at = releaseAt + p.leave;
      const side = p.x * cos(yaw) - p.z * sin(yaw),
        z = p.x * sin(yaw) + p.z * cos(yaw);
      const dy = p.y * 0.98 + z * 0.056,
        scale = 0.951 / (1 - z * 0.094);
      const x = (side * cos(tilt) - dy * sin(tilt)) * scale + 0.004 * cos(p.angle + at * 3);
      const y =
        (side * sin(tilt) + dy * cos(tilt)) * scale + 0.004 * sin(p.angle + at * 3) + sin(at * 3) * 0.02;
      const angle = Math.atan2(y, x),
        r = Math.hypot(x, y);
      const stream = angle * 3 + 0.43 * sin(2 * angle) - 0.57;
      const jitter = (p.lag - 0.5) * (p.wisp ? 1.42 : 0.152);
      p.roll = angle;
      p.radius = r;
      const delta = Math.atan2(sin(stream), cos(stream) + 0.13) / 3;
      p.fold = delta * (p.wisp ? 0.22 : 0.975) + 0.14 * sin(2 * angle);
      p.pitch = 1.82 + 0.13 * sin(angle * 3 - r * 1.2);
      p.pulse = 6.55 - 0.85 * m + 0.35 * cos(stream);
      p.speed =
        (0.32 + 2.3 * r ** 1.35) *
        (0.74 + 0.29 * cos(stream) - 0.28 * m + 0.11 * sin(angle * 2) + jitter * 0.3);
      p.flux = jitter + 0.035 * sin(19 * angle - 13 * r);
      const landing = r + p.speed * 0.558;
      p.order = (angle + launchAngle - p.fold - p.pitch * (landing - 0.78) + p.flux + T) % T;
      p.reach = min(1.36, 0.085 + 0.43 * landing + 0.28 * rand()) * (0.52 + 0.54 * rand());
    }
    // Nearby grains go to nearby sectors of the desk. Send the grains for
    // outer controls beyond the farthest corner before bringing them back.
    particle.sort((a, b) => a.order - b.order);
    for (let j = 0; j < N; j++) {
      const p = particle[j];
      p.to = targets[j].point;
      p.depth = Math.hypot((p.to[0] - 0.5) * w, (p.to[1] - 0.506) * h) / (0.5 * Math.hypot(w, h));
      const rim = smooth((p.depth - 0.45) / 0.29);
      p.reach += rim * max(0, 1.045 + 0.2 * p.mass - p.reach);
      p.gather = 1.84 + 0.55 * p.leave + 0.22 * p.lag + 0.13 * rim;
      // Lock to the sampled pixel a fraction before the local mask arrives.
      const finish = 3.035 + 0.945 * p.depth + 0.113 * p.mass;
      p.settle = 1 / (finish - p.gather);
      p.curl = 0.17 + 0.24 * p.lag;
    }
    mapped = true;
  }
  if (!back && !mount) prepareRelease();
  if (preload) {
    await breathe();
    if (!root.isConnected) return;
  }
  let layer = document.createElement("canvas");
  layer.id = "passage";
  layer.setAttribute("aria-hidden", "true");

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
    useCanvas();
  }
  function useCanvas() {
    const replacement = layer.cloneNode(false);
    if (layer.isConnected) layer.replaceWith(replacement);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    gl = null;
    layer = replacement;
    ctx = layer.getContext("2d");
    cw = 0;
  }
  function fit() {
    cw = innerWidth;
    ch = innerHeight;
    dim = min(cw * 0.286, ch * 0.162, 198);
    dpr = min(quality < 0.6 ? 1 : 1.75, devicePixelRatio || 1);
    layer.width = cw * dpr;
    layer.height = ch * dpr;
    if (gl) gl.viewport(0, 0, layer.width, layer.height);
    else {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "white";
    }
  }
  fit();
  // The cue is tied to this animation clock, independent of load time.
  let beatPlayed = false;
  let previous,
    time = 0,
    oldOpacity = -1;
  function frame(ms, prime = false) {
    if (gl?.isContextLost()) useCanvas();
    if (cw !== innerWidth || ch !== innerHeight) fit();
    // Measure wall time between frames. A long browser stall should
    // never skip the entire gathering or the beat, even on a cold start.
    const dt = max(0, (ms - (previous ?? ms)) * 0.001);
    time += min(time === 0 ? 0.24 : 0.7, dt);
    previous = ms;
    if (!back && !mapped && time >= formedAt) {
      // Cold load only. The controls and destination samples are ready
      // before the pulse, without delaying the first visible movement.
      prepareRelease();
      previous = performance.now();
      time = formedAt;
    }
    if (!back && !beatPlayed && time >= beatAt) {
      beatPlayed = true;
      // Even after a missed frame, show the whole beat with the cue.
      time = beatAt;
      playBeat?.();
    }
    const t = time;
    const out = smooth((t - (back ? 0.02 : 0.085)) / (back ? 0.33 : 0.42)),
      enter = back ? smooth((t - 1.03) / 0.43) : 0;
    const opacityBefore = back ? enter : 1 - out;
    if (!prime && oldOpacity !== opacityBefore) {
      oldOpacity = opacityBefore;
      body.style.setProperty("--oldView", opacityBefore);
    }
    const diag = 0.5 * Math.hypot(cw, ch);
    const burst = max(0, t - releaseAt);
    const leadTurn = windup(t - releaseAt);

    const crest = (burst - 3.32) / 0.96;
    if (back) root.style.opacity = 1 - out;
    else if (crest > -0.16) {
      const tip = max(0, (crest + 0.183) * diag),
        edge = max(0, (crest - 0.144) * diag);
      root.style.maskImage =
        "radial-gradient(circle at 50% 50.6%, #000 " + edge + "px, transparent " + tip + "px)";
      root.style.opacity = 1;
    }
    const beat = t - beatAt,
      pulse = heartbeat(beat);
    const pull = smooth(t / formedAt),
      follow = smooth((beat + 0.08) / 0.78);
    const turn = -0.215 + 0.283 * pull - 0.204 * follow + 0.051 * smooth((beat - 0.64) / 0.52);
    const incomingTurn = -1.92 * (1 - smooth((t - 0.73) / (formedAt - 0.73)));
    const tilt =
      incomingTurn + leadTurn + 0.115 + 0.132 * pull + 0.093 * follow - 0.045 * smooth((beat - 0.6) / 0.55);
    const cy = cos(turn),
      sy = sin(turn),
      sn = sin(tilt),
      cs = cos(tilt);
    const space =
      dim * (0.963 + 0.037 * pull + 0.086 * pulse - 0.049 * smooth((t - windAt) / (releaseAt - windAt)));
    const lock = smooth((t - 1.86) / (formedAt - 1.86));
    const ox = cw * 0.5,
      oy = ch * 0.506 + sin(t * 3) * dim * 0.02;
    let traces = N;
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
      const age = back ? 0 : max(0, burst - p.leave);
      if (!back) {
        if (age < 0.32) {
          const lift = smooth(age / 0.32);
          const side = p.x * cy - p.z * sy,
            z = p.x * sy + p.z * cy;
          const perspective = space / (1 - z * 0.094);
          const dy = p.y * 0.98 + z * 0.056;
          const sx = ox + (side * cs - dy * sn) * perspective,
            syy = oy + (side * sn + dy * cs) * perspective;
          // Unequal drag and delayed release break up the original outlines.
          // The force bends a whole neighbourhood of grains together.
          const elapsed = max(0, t - p.start),
            q = p.rate * elapsed;
          const free = (1 - lock) * (1 + q + q * q * 0.5) * Math.exp(-q);
          const flow = 1 - free,
            track = 4 * free * flow;
          // The page's ink turns around the centre as its radius contracts.
          // Different depths slip past one another. The destination surface
          // is turning as well, so there is no stationary logo underneath.
          const phase = smooth(elapsed * p.inverseOrbit);
          const arc = p.orbit * phase + 0.19 * track * p.lift;
          const ca = cos(arc),
            sa = sin(arc);
          const dx = X - ox,
            offsetY = Y - oy;
          const sweep = free * (1 + 0.11 * track);
          const breeze = dim * track * (0.125 + 0.047 * m);
          const scatter = dim * (0.004 * flow + (p.wisp ? 0.15 : 0) * flow * (1 - lock));
          x =
            sx +
            (ox - sx) * free +
            (dx * ca - offsetY * sa) * sweep +
            breeze * sin(p.angle + elapsed * 3) +
            scatter * cos(p.angle + t * 3);
          y =
            syy +
            (oy - syy) * free +
            (dx * sa + offsetY * ca) * sweep +
            breeze * cos(p.angle + elapsed * 3) +
            scatter * sin(p.angle + t * 3);
          const shade = p.b * (0.81 + 0.23 * clamp(0.42 + 0.61 * z - 0.52 * side - 0.14 * p.y));
          const illuminate = flow * (1 - lift);
          glow = illuminate;
          if (p.leaf === 5) glow *= smooth((flow - 0.82) / 0.18) * (1 - smooth(age / 0.17));
          power = a[2] * (1 - flow) + shade * illuminate * (1 + 0.145 * pulse) + lift * 0.59;
          if (p.wisp) power *= 0.48;
        }
        if (age > 0) {
          const freeTime = age * 0.79,
            dt = freeTime * p.pulse;
          const impulse = 1 - (1 + dt) * Math.exp(-dt);
          const span = freeTime - (1 - Math.exp(-freeTime * 8)) * 0.125;
          const flight = (1 - Math.exp(-span * 1.63)) * 0.614;
          const radial = p.radius + p.speed * flight;
          const shear =
            -p.pitch * (radial - 0.78) - p.fold + p.flux + 0.07 * sin(radial * 5.3 + freeTime * 4);
          const angle = p.roll + leadTurn + shear * impulse;
          // Let the vortex develop before it opens out across the viewport.
          const spread = smooth((age - 0.28) / (p.gather - p.leave - 0.28));
          const radius = dim * radial * (1 - spread) + diag * p.reach * spread;
          const u = clamp((burst - p.gather) * p.settle);
          const f = u * u * u * (10 + u * (6 * u - 15)),
            arc = p.curl * 4 * f * (1 - f);
          const px = cos(angle + arc) * radius,
            py = sin(angle + arc) * radius;
          const rx = U - ox,
            ry = V - ch * 0.506;
          x = ox + px * (1 - f) + (rx + ry * arc * 0.5) * f;
          y = ch * 0.506 + py * (1 - f) + (ry - rx * arc * 0.5) * f;
          const loose = 0.54 + 0.53 * m * m + 0.18 * impulse;
          const brightness = age < 0.32 ? power + (loose - power) * smooth(age / 0.32) : loose;
          power = (brightness * (1 - f) + b[2] * f) * (1 - smooth((crest - p.depth + 0.139) / 0.314));
          power += 0.055 * Math.exp(-(((crest - p.depth) * 14) ** 2));
        }
      } else {
        const u = smooth((t - 0.13 * m) / (1.08 + 0.25 * r)),
          bend = sin(u * PI) * (0.25 + 0.28 * r);
        x = U + (X - U) * u + (V - ch * 0.5) * bend;
        y = V + (Y - V) * u - (U - cw * 0.5) * bend;
        power = b[2] + (a[2] - b[2]) * u;
      }
      const backing = p.leaf === 5 ? min(4.9, dim * (small ? 0.031 : 0.0215)) : 0;
      const expansion = back || age <= .32 ? 0 : smooth((age - 0.32) / 0.92) * (1 - smooth((burst - p.gather) * p.settle));
      const size =
        (0.74 + 1.05 * r ** 3 + glow * (p.leaf === 3 ? 0.66 : 0.39 + backing) + 0.46 * expansion) *
        (small ? 0.9 : 1.02) *
        grainScale;
      const alpha = clamp(power * opacity * (0.55 + 0.47 * m));
      // Short exposure on the quicker grains, proportional to their
      // measured displacement. No trails at the point of rest.
      if (!back && (t < formedAt || (age > 0.04 && burst < 3.26)) && p.lastX !== 0 && p.r > 0.62) {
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
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, coords, 0, traces * 4);
      gl.drawArrays(gl.POINTS, 0, traces);
    }
  }
  function dispose() {
    layer.remove();
    if (gl) {
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      gl = null;
    }
  }
  async function play(cue) {
    playBeat = cue;
    previous = performance.now();
    body.append(layer);
    // Reuse the precomputed geometry on the gesture, without blocking
    // on another full simulation step before the first animation frame.
    if (preload && gl && !gl.isContextLost()) gl.drawArrays(gl.POINTS, 0, N);
    try {
      await new Promise((resolve, reject) => {
        const draw = (ms) => {
          try {
            frame(ms);
            if (time >= (back ? 1.48 : releaseAt + explosion.end + 0.12) || reduceMotion() || document.hidden)
              resolve();
            else requestAnimationFrame(draw);
          } catch (err) {
            reject(err);
          }
        };
        requestAnimationFrame(draw);
      });
    } finally {
      dispose();
      root.style.removeProperty("mask-image");
      reveal(back ? 0 : 1);
    }
  }
  if (preload) {
    frame(0, true);
    return { play, dispose };
  }
  return play(playBeat);
};

// Follow the pixels collected from the selected row before the list closes.
window.scatterChoice = function (root, beat, source) {
  const { random: rand, sin, cos, min, max, hypot, PI } = Math;
  const w = innerWidth,
    h = innerHeight;
  const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const { label, letters } = source;
  const bounds = root.querySelector(".grid").getBoundingClientRect();
  const cells = root.querySelectorAll(beat ? "[data-step][aria-pressed=true]" : ".block,.stem");
  if (!cells.length || !letters.length) {
    source.remove();
    return;
  }
  const sheet = document.createElement("canvas");
  sheet.className = "noteDust";
  sheet.setAttribute("aria-hidden", "true");
  const ratio = min(devicePixelRatio, 1.5);
  sheet.width = w * ratio;
  sheet.height = h * ratio;
  const g = sheet.getContext("2d");
  if (!g) {
    source.remove();
    return;
  }
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  g.fillStyle = "#fff";
  const small = w < 741,
    threads = [],
    cohorts = [];
  // Sort the landing wave by physical distance, even when a menu opens upwards.
  const sx0 = label.x + label.width * 0.5,
    sy0 = label.y + label.height * 0.5;
  let shortest = Infinity,
    longest = 0;
  // The roll can extend far past the viewport. Allocate grains only for
  // visible ink. Never send an intact note, pad or silhouette through space.
  let area = 0;
  const velocity = root.querySelector(".velClip")?.getBoundingClientRect();
  for (const node of cells) {
    const rect = node.getBoundingClientRect(),
      stem = node.classList.contains("stem");
    const clip = stem && velocity ? velocity : bounds;
    const top = stem
      ? rect.bottom - (rect.height * parseFloat(node.style.getPropertyValue("--vel"))) / 100
      : rect.y;
    const x = max(0, clip.left, rect.left + (stem ? 2 : beat ? rect.width * 0.06 : 0));
    const y = max(0, clip.top, top + (beat ? rect.height * 0.12 : 0));
    const farX = min(w, clip.right, stem ? rect.left + 4 : rect.right - (beat ? rect.width * 0.06 : 0));
    const farY = min(h, clip.bottom, rect.bottom - (beat ? rect.height * 0.12 : 0));
    const width = farX - x,
      height = farY - y;
    if (!(width > 0 && height > 0)) continue;
    const distance = hypot(x + width / 2 - sx0, y + height / 2 - sy0);
    const ink = stem
      ? 0.67
      : beat
        ? node.classList.contains("ghost")
          ? 0.67
          : 1
        : parseFloat(node.style.getPropertyValue("--energy")) || 0.85;
    cohorts.push({ node, stem, x, y, width, height, distance, ink, finish: 0, done: false });
    area += width * height;
    shortest = min(shortest, distance);
    longest = max(longest, distance);
  }
  const grain = max(1.48, Math.sqrt(area / (small ? 3900 : 8400)));
  let last = 0;
  for (const group of cohorts) {
    const { x, y, width, height, stem, distance } = group;
    const order = (distance - shortest) / max(1, longest - shortest);
    const anchor = 0.89 + 0.76 * order;
    const columns = stem ? 1 : Math.ceil(width / grain),
      rows = Math.ceil(height / (stem ? 1.6 : grain));
    const unit = width / columns,
      line = height / rows;
    for (let iy = 0; iy < rows; iy++)
      for (let ix = 0; ix < columns; ix++) {
        // Independently time each grain. Its position inside a note has no
        // bearing on when it lands, so holes fill throughout the note.
        const p = letters[Math.floor(rand() * letters.length)];
        const sx = label.x + p.x,
          sy = label.y + p.y;
        const left = x + ix * unit,
          top = y + iy * line;
        const dx = left + unit * (0.23 + rand() * 0.54) - sx;
        const dy = top + line * (0.23 + rand() * 0.54) - sy;
        const delay = 0.012 + 0.115 * rand() + 0.05 * p.u;
        const arrival = anchor + 0.59 * (0.82 * rand() + 0.18 * rand());
        group.finish = max(group.finish, arrival + 0.24);
        const travel = hypot(dx, dy);
        const drift = min(small ? 64 : 104, 19 + travel * 0.21) * (0.19 + 0.81 * rand());
        // Streamlines follow neighbouring letters at release. The loose
        // grains approach their own cells from slightly different angles.
        threads.push({
          x: sx,
          y: sy,
          dx,
          dy,
          left,
          top,
          unit,
          line,
          arrival,
          delay,
          inverse: 1 / (arrival - delay),
          phase: rand() * PI * 2,
          drift,
          bend: (beat ? -1 : 1) * (0.1 + 0.085 * sin(p.u * 6 + p.v * 2.4) + (rand() - 0.5) * 0.21),
          size: 0.52 + rand() ** 2 * 1.07,
          alpha: 0.25 + rand() * 0.54,
          tone: group.ink * (0.95 - 0.52 * rand() ** 5),
          group,
        });
      }
    last = max(last, group.finish);
  }
  if (!cohorts.length) {
    source.remove();
    return;
  }
  root.append(sheet);
  let id,
    done = false;
  function end() {
    if (done) return;
    done = true;
    cancelAnimationFrame(id);
    sheet.remove();
    source.remove();
    for (const { node } of cohorts) {
      node.removeAttribute("data-arriving");
      node.style.removeProperty("--landed");
    }
  }
  for (const { node } of cohorts) node.setAttribute("data-arriving", "");
  const origin = performance.now();
  function frame(ms) {
    const time = max(0, (ms - origin) * 0.001);
    if (
      time >= last ||
      reduceMotion() ||
      document.hidden ||
      !root.isConnected ||
      !cohorts[0].node.isConnected
    ) {
      end();
      return;
    }
    g.clearRect(0, 0, w, h);
    source.move(time);
    for (const group of cohorts) {
      if (group.done) continue;
      // The grains lose density as the real note picks up its texture.
      // Both use the same eased value, independently for each note.
      group.inkIn = smooth(1 + (time - group.finish) / 0.54);
      if (group.inkIn > 0) group.node.style.setProperty("--landed", group.inkIn.toFixed(3));
      if (time >= group.finish) {
        group.node.removeAttribute("data-arriving");
        group.node.style.removeProperty("--landed");
        group.done = true;
      }
    }
    for (const p of threads) {
      if (p.group.done || time < p.delay - 0.08) continue;
      if (time >= p.arrival) {
        const fill = smooth((time - p.arrival) / 0.17);
        const width = p.size + (p.unit * 0.92 - p.size) * fill;
        const height = p.size + (p.line * 0.92 - p.size) * fill;
        g.globalAlpha = p.tone * (1 - p.group.inkIn);
        g.fillRect(p.left + (p.unit - width) * 0.5, p.top + (p.line - height) * 0.5, width, height);
        continue;
      }
      const t = max(0, (time - p.delay) * p.inverse);
      const f = t * (0.62 + t * (1.76 - 1.38 * t)),
        arch = 4 * f * (1 - f);
      const phase = p.phase + 4.86 * t;
      const air = sin(PI * t) * p.drift * (1 - t * t);
      const bend = p.bend * arch;
      const x = p.x + f * p.dx - p.dy * bend + air * cos(phase);
      const y = p.y + f * p.dy + p.dx * bend + air * sin(phase) - arch * (beat ? 10 : min(h * 0.067, 57));
      const emission = smooth((time - p.delay + 0.08) / 0.14);
      const strike = smooth((t - 0.85) / 0.15);
      g.globalAlpha =
        emission * (1 - p.group.inkIn) * (p.alpha * (0.42 + 0.46 * f) * (1 - strike) + p.tone * strike);
      g.fillRect(x - p.size * 0.5, y - p.size * 0.5, p.size, p.size);
    }
    id = requestAnimationFrame(frame);
  }
  frame(origin);
  return end;
};
