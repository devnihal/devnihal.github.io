"use strict";
// Map the live page to a rotating parametric surface, then the live instrument.
// Every index keeps its own start, fruit coordinate, angular momentum and destination.
window.stardrop = async function (root, back, opening, mount) {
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
    if (!back) {
      await opening.play();
      await mount(opening.signal);
    }
    reveal(back ? 0 : 1);
    return;
  }
  let w = innerWidth,
    h = innerHeight;
  const small = w < 750 || h < 540,
    // The sky has already measured rendering cost on this device. Keep
    // weaker devices within the same budget through the entrance.
    quality = cosmos.quality ?? 1,
    N = Math.round((small ? 10500 : 22500) * Math.max(0.52, quality)),
    grainScale = Math.sqrt((small ? 10500 : 22500) / N);

  const signal = opening?.signal;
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
    // Use actual ink rather than drawing a rectangle around each button.
    for (const node of root.querySelectorAll(
      ".desk>.mast,.mast>.transport,.identity,.desk>.rail,.editor,.strip,.keys",
    )) {
      // Phone layouts position the transport below the title, outside the
      // mast's sample. Only draw it separately when it has moved out.
      if (node.matches(".transport")) {
        const header = node.parentElement.getBoundingClientRect();
        const row = node.getBoundingClientRect();
        if (row.top >= header.top && row.bottom <= header.bottom) continue;
      }
      const maxPoints = node.matches(".keys,.editor") ? 7300 : node.matches(".identity") ? 4400 : 3050;
      for (const p of dawInk.sample(node, maxPoints)) arr(dest, p.x, p.y, p.alpha);
    }
  }
  if (back) readDesk();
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
    // The loading hold has its own clock. Resume from the exact held pose.
    windAt = pulseEnd,
    releaseAt = windAt + 0.43;
  // A slow, bounded rock while the audio ends and the instrument loads.
  // Sample the same curve on the compositor and at the handoff to WebGL.
  const swayPeriod = 4800,
    swayLimit = (1.15 * PI) / 180,
    swaySpeed = (swayLimit * T * 1000) / swayPeriod,
    restTilt = 0.34;
  let cueDelay = 0,
    heldAngle = 0,
    heldSpeed = 0;
  // One wavefront drives both landing and visibility. Times are seconds
  // from the start of the burst, measured at the centre of each pixel.
  const landAt = 1.46,
    sweepTime = 1.35,
    feather = 0.22;
  const landedAt = landAt + sweepTime * 1.01 + feather;
  function uncover(burst, diag) {
    if (burst <= landAt - feather) return;
    const stops = [];
    // The CSS alpha follows the same smoothstep as each settling grain.
    // Negative stops keep the leading edge soft as it crosses the centre.
    for (let i = 0; i <= 8; i++) {
      const u = i / 8;
      const r = ((burst - landAt + feather * (2 * u - 1)) * diag) / sweepTime;
      stops.push("rgba(0,0,0," + (1 - smooth(u)) + ") " + r.toFixed(2) + "px");
    }
    root.style.maskImage = "radial-gradient(circle at 50% 50.6%, " + stops.join(",") + ")";
    root.style.opacity = 1;
  }
  // The first crest coincides with the strongest transient in arrival.mp3.
  // Give the second contraction a smaller, longer recovery.
  function heartbeat(t) {
    const lobe = (start, peak, end) =>
      smooth((t - start) / (peak - start)) * (1 - smooth((t - peak) / (end - peak)));
    return lobe(0, 0.16, 0.32) - 0.17 * lobe(0.18, 0.31, 0.405) + 0.52 * lobe(0.32, 0.456, 0.79);
  }
  // A short wind-up feeds the surface velocity into the cloud. Once free,
  // each grain keeps its own tangent and loses speed as it moves out.
  // Screen Y points down. Work in one oriented angle coordinate for
  // the page, fruit, release velocity, and the journey to the desk.
  const direction = -1,
    spinSpeed = 4.75,
    spinDrag = 0.88;
  // A cubic segment with explicit tangents (radians per second). Keep
  // angular velocity at the seam even when the shape finishes assembling.
  function tiltArc(t, duration, from, to, entry = 0, exit = 0) {
    const u = clamp(t / duration);
    return from + (to - from) * smooth(u) + duration * u * (1 - u) * ((1 - u) * entry - u * exit);
  }
  const coastStart = 0.043,
    coastDistance = 0.1,
    coastTime = 0.62;
  function coast(elapsed) {
    return coastStart + direction * coastDistance * (1 - Math.exp(-elapsed / coastTime));
  }
  function coastSpeed(elapsed) {
    return direction * (coastDistance / coastTime) * Math.exp(-elapsed / coastTime);
  }
  function fruitTurn(t) {
    if (t < formedAt) {
      const turn = tiltArc(
        t - 0.73,
        formedAt - 0.73,
        coastStart - direction * 1.92,
        coastStart,
        0,
        coastSpeed(0),
      );
      // Ease into the coast before the last visible grains attach so the
      // braking force, as well as the rotation, is continuous at formation.
      const tail = t - formedAt;
      return tail < -0.36 ? turn : turn + (coast(tail) - turn) * smooth(1 + tail / 0.36);
    }
    const beat = t - beatAt;
    if (beat < 0) return coast(t - formedAt);
    if (t >= windAt) return direction * (heldAngle + windup(t - releaseAt));
    // The expansion leads the clockwise lean slightly. The smaller
    // second beat catches the recoil, then feeds the low-speed sway.
    const elapsed = beatAt - formedAt + cueDelay;
    if (beat < 0.218) return tiltArc(beat, 0.218, coast(elapsed), 0.042, coastSpeed(elapsed));
    if (beat < 0.357) return tiltArc(beat - 0.218, 0.139, 0.042, 0.027);
    if (beat < 0.493) return tiltArc(beat - 0.357, 0.136, 0.027, 0.035);
    return tiltArc(beat - 0.493, pulseEnd - beatAt - 0.493, 0.035, 0, 0, -swaySpeed);
  }
  function windup(dt) {
    const ramp = releaseAt - windAt;
    const u = clamp(1 + dt / ramp);
    // Match the tilt velocity on entry and the release velocity on exit.
    const start = ramp * (heldSpeed * u * (1 - u) * (1 - u) + (spinSpeed * u * u * u) / 3);
    return dt <= 0 ? start : start + (spinSpeed * (1 - Math.exp(-spinDrag * dt))) / spinDrag;
  }
  // Exact initial tangent, zero velocity at the destination. The rational
  // branch handles short arcs with high launch speeds without overshooting.
  function sweep(u, k) {
    const left = 1 - u,
      k3 = k - 3;
    return 1 - left * left * left * (k3 > 0 ? 1 / (1 + k3 * u) : 1 - k3 * u);
  }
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
    particle[i] = makeParticle();
  }
  // Sample broad, uneven currents in the fruit's own 3D coordinates.
  // Neighbours lift together without tying speed to an angular sector.
  function current(x, y, z, phase) {
    return (
      0.48 * sin(4.72 * x - 2.37 * y + 3.2 * z + phase) +
      0.33 * sin(6.39 * y + 3.73 * x - 4.7 * z - 1.61 * phase) +
      0.19 * sin(10.81 * x - 7.22 * y + 6.03 * z + 0.77 * phase)
    );
  }
  function prepareRelease() {
    w = innerWidth;
    h = innerHeight;
    readDesk();
    for (const p of particle) p.to = dest[Math.floor(rand() * dest.length)];
    const targets = particle
      .map((p) => ({
        point: p.to,
        angle: (direction * Math.atan2((p.to[1] - 0.506) * h, (p.to[0] - 0.5) * w) + T) % T,
      }))
      .sort((a, b) => a.angle - b.angle);
    const yaw = -0.215 + 0.283 + 0.054,
      tilt = restTilt;
    for (const p of particle) {
      const m = p.mass;
      const side = p.x * cos(yaw) - p.z * sin(yaw),
        z = p.x * sin(yaw) + p.z * cos(yaw);
      const dy = p.y * 0.98 + z * 0.056,
        scale = 0.951 / (1 - z * 0.094);
      const x = (side * cos(tilt) - dy * sin(tilt)) * scale,
        y = (side * sin(tilt) + dy * cos(tilt)) * scale;
      const r = Math.hypot(x, y);
      const lift = current(x, y, z, driftSeed);
      const shear = current(y, -z, x, driftSeed + 2.47);
      // Loose surface dust lifts first. The denser core follows through
      // the space it leaves, with a spread of inertia even at one point.
      const edge = smooth((r - 0.18) / 0.97);
      p.leave = max(
        0,
        0.065 +
          0.19 * (1 - edge) +
          0.156 * lift +
          0.182 * m * m +
          0.138 * (p.r - 0.5) +
          0.095 * y -
          (p.wisp ? 0.204 : 0),
      );
      p.radius = r;
      p.roll = direction * Math.atan2(y, x) + windup(p.leave);
      p.omega = spinSpeed * Math.exp(-spinDrag * p.leave);
      const air = current(z, x, y, driftSeed - 2.29);
      p.light = 0.92 + 0.18 * shear + 0.15 * air + 0.15 * rand();
      // Neighbouring grains share the same current, with a range of
      // inertia so a row of keys never travels out as a solid piece.
      p.pace = 0.33 + 1.19 * p.lag + 0.11 * air + 0.08 * m;
      // A bounded radial drift keeps the rotating surface inside the
      // narrowest screen. Some of the heavier grains trail near the centre.
      p.liftOff = min(r, 1.65 - r) * (0.55 - 0.9 * m + 0.35 * lift);
      p.bend = 0.71 * lift + 0.46 * shear + 2.32 * (rand() - 0.5) + 1.25 * (0.5 - p.lag);
      p.arc = 1.92 + 1.29 * (1 - p.lag) + 0.44 * shear + 0.22 * air + 0.32 * (rand() - 0.5) - 0.82 * p.leave;
      // Leave a little angle for the final approach so the stream bends
      // into the target instead of pointing radially away from the fruit.
      p.tail = 0.65 + 0.48 * rand() + 0.18 * air;
      p.order = (p.roll + p.arc + p.tail + T) % T;
    }
    particle.sort((a, b) => a.order - b.order);
    return targets;
  }
  function align(targets) {
    // Pair outgoing tangents with real ink. A grain has exactly one
    // destination, with no intermediate cloud, return trip or direction flip.
    const unwrapped = (i) => targets[i % N].angle + T * Math.floor(i / N);
    let shift = 0;
    for (let j = 0; j < N; j++) {
      while (unwrapped(j + shift) < particle[j].order + heldAngle) shift++;
    }
    for (let j = 0; j < N; j++) {
      const p = particle[j];
      p.to = targets[(j + shift) % N].point;
      p.arc += unwrapped(j + shift) - p.order - heldAngle;
      const depth = Math.hypot((p.to[0] - 0.5) * w, (p.to[1] - 0.506) * h) / (0.5 * Math.hypot(w, h));
      p.arrival = landAt + sweepTime * depth;
      const duration = p.arrival + 0.065 * (p.mass - 0.5) - p.leave;
      p.inverseFlight = 1 / duration;
      p.tangent = (p.omega * duration) / p.arc;
    }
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
  let oldOpacity = -1;
  function frame(t) {
    if (gl?.isContextLost()) useCanvas();
    if (cw !== innerWidth || ch !== innerHeight) fit();
    const out = smooth((t - (back ? 0.02 : 0.085)) / (back ? 0.33 : 0.42)),
      enter = back ? smooth((t - 1.03) / 0.43) : 0;
    const opacityBefore = back ? enter : 1 - out;
    if (oldOpacity !== opacityBefore) {
      oldOpacity = opacityBefore;
      body.style.setProperty("--oldView", opacityBefore);
    }
    const diag = 0.5 * Math.hypot(cw, ch);
    const burst = max(0, t - releaseAt);

    if (back) root.style.opacity = 1 - out;
    else uncover(burst, diag);
    const pull = smooth(t / formedAt);
    // Finish the depth change while the fully formed fruit is coasting.
    // At the sound cue the projected surface matches the release geometry.
    const follow = smooth((t - formedAt) / (beatAt - formedAt));
    const turn = -0.215 + 0.283 * pull + 0.054 * follow;
    const tilt = restTilt + fruitTurn(t) + direction * 0.132 * (pull - 1);
    const cy = cos(turn),
      sy = sin(turn),
      sn = sin(tilt),
      cs = cos(tilt);
    const space = dim * (0.963 + 0.037 * pull - 0.049 * smooth((t - windAt) / (releaseAt - windAt)));
    const lock = smooth((t - 1.86) / (formedAt - 1.86));
    const drift = 1 - follow;
    const ox = cw * 0.5,
      oy = ch * 0.506 + sin(t * 3) * dim * 0.02 * drift;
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
          let flow = 1;
          if (lock === 1) {
            // No more page orbits once the last grain has attached.
            const scatter = dim * 0.004 * drift;
            x = scatter ? sx + scatter * cos(p.angle + direction * t * 3) : sx;
            y = scatter ? syy + scatter * sin(p.angle + direction * t * 3) : syy;
          } else {
            // Unequal drag and delayed release break up the original outlines.
            // The force bends a whole neighbourhood of grains together.
            const elapsed = max(0, t - p.start),
              q = p.rate * elapsed;
            const free = (1 - lock) * (1 + q + q * q * 0.5) * Math.exp(-q);
            flow = 1 - free;
            const track = 4 * free * flow;
            // The page's ink turns around the centre as its radius contracts.
            // Different depths slip past one another. The destination surface
            // is turning as well, so there is no stationary logo underneath.
            const phase = smooth(elapsed * p.inverseOrbit);
            const arc = direction * (p.orbit * phase + 0.19 * track * p.lift);
            const ca = cos(arc),
              sa = sin(arc);
            const dx = X - ox,
              offsetY = Y - oy;
            const sweep = free * (1 + 0.11 * track);
            const breeze = dim * track * (0.125 + 0.047 * m);
            const scatter = dim * (0.004 * flow * drift + (p.wisp ? 0.15 : 0) * flow * (1 - lock));
            x =
              sx +
              (ox - sx) * free +
              (dx * ca - offsetY * sa) * sweep +
              breeze * sin(p.angle - direction * elapsed * 3) +
              scatter * cos(p.angle + direction * t * 3);
            y =
              syy +
              (oy - syy) * free +
              (dx * sa + offsetY * ca) * sweep +
              breeze * cos(p.angle - direction * elapsed * 3) +
              scatter * sin(p.angle + direction * t * 3);
          }
          const shade = p.b * (0.81 + 0.23 * clamp(0.42 + 0.61 * z - 0.52 * side - 0.14 * p.y));
          const illuminate = flow * (1 - lift);
          glow = illuminate;
          if (p.leaf === 5) glow *= smooth((flow - 0.82) / 0.18) * (1 - smooth(age / 0.17));
          power = a[2] * (1 - flow) + shade * illuminate + lift * 0.59;
          if (p.wisp) power *= 0.48;
        }
        if (age > 0) {
          const u = min(1, age * p.inverseFlight);
          const v = 1 - u;
          // Warp time, not space: velocity carries through the release,
          // then each arc unwinds onto the control it will become.
          const phase = u + p.bend * u * u * v * v;
          const left = p.arc * (1 - sweep(phase, p.tangent));
          const angle = direction * (heldAngle + p.roll + p.arc - left);
          const travel = u / (u + p.pace * v);
          const f = smooth(travel) * smooth((2.81 - left - p.tail) / (2.4 - p.tail));
          // Carry the spinning surface down the tangent to the target.
          // The orbit stays local; the pull toward actual ink uncurls it.
          const orbit = dim * (p.radius + p.liftOff * smooth(age / 0.7));
          x = U * f + (1 - f) * (ox + cos(angle) * orbit);
          y = V * f + (1 - f) * (oy + sin(angle) * orbit);
          const loose = p.light * (0.38 + 0.45 * m * m + 0.31 * smooth(age / 0.78));
          const brightness = age < 0.32 ? power + (loose - power) * smooth(age / 0.32) : loose;
          // Hand each grain's light directly to the control beneath it.
          const ink = smooth(0.5 + (burst - p.arrival) / (2 * feather));
          const inkLight = 0.1 + 0.9 * b[2];
          power = (brightness + (inkLight - brightness) * f * f) * (1 - ink);
        }
      } else {
        const u = smooth((t - 0.13 * m) / (1.08 + 0.25 * r)),
          bend = sin(u * PI) * (0.25 + 0.28 * r);
        x = U + (X - U) * u + (V - ch * 0.5) * bend;
        y = V + (Y - V) * u - (U - cw * 0.5) * bend;
        power = b[2] + (a[2] - b[2]) * u;
      }
      const backing = p.leaf === 5 ? min(4.9, dim * (small ? 0.031 : 0.0215)) : 0;
      const expansion =
        back || age <= 0.32 ? 0 : smooth((age - 0.32) / 0.92) * (1 - smooth(age * p.inverseFlight));
      const size =
        (0.74 + 1.05 * r ** 3 + glow * (p.leaf === 3 ? 0.66 : 0.39 + backing) + 0.46 * expansion) *
        (small ? 0.9 : 1.02) *
        grainScale;
      const alpha = clamp(power * opacity * (0.55 + 0.47 * m));
      // Short exposure on the quicker grains, proportional to their
      // measured displacement. No trails at the point of rest.
      if (!back && (t < formedAt || (age > 0.04 && burst < p.arrival)) && p.lastX !== 0 && p.r > 0.62) {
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
  // Render the two sides of the hold on separate clocks. A network
  // delay can extend the tilt, but never consumes any of the burst.
  function run(start, end, before) {
    return new Promise((resolve, reject) => {
      // A delayed frame after layout must not skip the whole release.
      const frameLimit = start === windAt || end === beatAt ? 0.09 : 0.42;
      let t = start,
        previous = null;
      const draw = (ms) => {
        try {
          signal?.throwIfAborted();
          if (reduceMotion()) {
            resolve();
            return;
          }
          if (previous === null) before?.();
          else t = min(end, t + min(frameLimit, max(0, (ms - previous) * 0.001)));
          previous = ms;
          frame(t);
          if (t >= end) resolve(ms);
          else requestAnimationFrame(draw);
        } catch (error) {
          reject(error);
        }
      };
      requestAnimationFrame(draw);
    });
  }
  let tiltMotion;
  body.append(layer);
  try {
    if (back) {
      await run(0, 1.48);
      return;
    }
    const coastFrame = await run(0, beatAt);
    let waiting = true;
    const cuePose = coast(beatAt - formedAt);
    // Audio usually starts right away. If decoding or a tap is pending,
    // continue the same coast on the existing canvas, without redrawing it.
    function awaitCue(ms) {
      if (!waiting || signal.aborted || reduceMotion()) return;
      cueDelay = (ms - coastFrame) * 0.001;
      layer.style.transform = "rotate(" + (coast(beatAt - formedAt + cueDelay) - cuePose) + "rad)";
      requestAnimationFrame(awaitCue);
    }
    if (coastFrame != null) requestAnimationFrame(awaitCue);
    await opening.play(async () => {
      waiting = false;
      if (reduceMotion()) return;
      // The same painted grains carry the pulse and the loading sway.
      // The compositor interpolates even if the main thread misses a frame.
      const duration = pulseEnd - beatAt;
      const frames = Array.from({ length: 80 }, (_, i) => {
        const dt = (duration * i) / 79;
        const lift = heartbeat(dt);
        const delta = fruitTurn(beatAt + dt) - cuePose;
        return {
          transform: "rotate(" + delta + "rad) scale(" + (1 + 0.086 * lift) + ")",
          filter: "brightness(" + (1 + 0.145 * lift) + ")",
        };
      });
      const motion = layer.animate(frames, { duration: duration * 1000, fill: "both", easing: "linear" });
      layer.style.removeProperty("transform");
      // Begin on the audio frame, without repeating the last coast frame.
      if (document.timeline?.currentTime != null) motion.startTime = document.timeline.currentTime;
      try {
        await motion.finished;
        signal.throwIfAborted();
        if (reduceMotion()) return;
        const sway = Array.from({ length: 65 }, (_, i) => ({
          transform: "rotate(" + (-cuePose - swayLimit * sin((T * i) / 64)) + "rad)",
        }));
        tiltMotion = layer.animate(sway, { duration: swayPeriod, iterations: Infinity, easing: "linear" });
      } finally {
        motion.cancel();
      }
    });
    signal.throwIfAborted();
    // Both the audio and the visual beat have finished.
    await mount(signal);
    if (reduceMotion()) return;
    const targets = prepareRelease();
    const elapsed = Number(tiltMotion?.currentTime) || 0;
    if (elapsed < 690) await new Promise((resolve) => setTimeout(resolve, 690 - elapsed));
    await run(windAt, releaseAt + landedAt, () => {
      const phase = (T * ((Number(tiltMotion?.currentTime) || 0) % swayPeriod)) / swayPeriod;
      heldAngle = -direction * swayLimit * sin(phase);
      heldSpeed = -direction * swaySpeed * cos(phase);
      align(targets);
      tiltMotion?.cancel();
    });
  } finally {
    tiltMotion?.cancel();
    dispose();
    root.style.removeProperty("mask-image");
    reveal(back ? 0 : 1);
  }
};

// Follow the pixels collected from the selected row before the list closes.
window.scatterChoice = function (root, beat, source) {
  const { random: rand, sin, cos, min, max, hypot, PI } = Math;
  const w = innerWidth,
    h = innerHeight;
  const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const { label, letters } = source;
  const bounds = root.querySelector(".grid").getBoundingClientRect();
  const cells = root.querySelectorAll(
    beat ? "[data-step][aria-pressed=true]" : source.dialog ? ".block,.stem,.shadowNote" : ".block,.stem",
  );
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
  const origins = new Map();
  const velocity = root.querySelector(".velClip")?.getBoundingClientRect();
  for (const node of cells) {
    if (source.dialog) {
      // Nearly all notes in a long file are offscreen. Cull using inline
      // roll-space geometry before measuring any of their screen rectangles.
      const parent = node.parentElement;
      if (!origins.has(parent)) origins.set(parent, parent.getBoundingClientRect().left);
      const left = origins.get(parent) + parseFloat(node.style.left);
      if (left > bounds.right || left + (parseFloat(node.style.width) || 12) < bounds.left) continue;
    }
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
    const ink = node.classList.contains("shadowNote")
      ? 0.19
      : stem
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
  const grain = max(source.dialog ? 0.64 : 1.48, Math.sqrt(area / (small ? 3900 : 8400)));
  // A dialog is a large source. Even a one-note file should break up the
  // whole caption and both controls. Use a finer sampling for sparse scores.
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
        const delay = source.dialog
          ? 0.012 + 0.14 * rand() + 0.095 * (1 - p.v)
          : 0.012 + 0.115 * rand() + 0.05 * p.u;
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
  if (source.dialog && threads.length) {
    const count = threads.length;
    // Fold oversupply into existing cells, instead of abruptly losing
    // half the type when a short score accepts fewer grains than the card.
    const needed = min(letters.length, small ? 3100 : 6300);
    while (threads.length < needed) {
      const target = threads[Math.floor(rand() * count)];
      const t = { ...target, delay: target.delay * 0.86, phase: rand() * PI * 2, extra: true };
      t.inverse = 1 / (t.arrival - t.delay);
      threads.push(t);
    }
    const order = threads.slice().sort((a, b) => a.left - b.left);
    const pixels = letters
      .map((p) => ({ ...p, sort: p.u + 0.18 * (rand() - 0.5) }))
      .sort((a, b) => a.sort - b.sort);
    // Couple neighbouring ink to neighbouring notes while preserving irregular turbulence.
    for (let i = 0; i < order.length; i++) {
      const part = order[i],
        p = pixels[Math.floor(((i + rand()) * pixels.length) / order.length)];
      const x = label.x + p.x,
        y = label.y + p.y;
      part.dx += part.x - x;
      part.dy += part.y - y;
      part.x = x;
      part.y = y;
      part.startInk = p.alpha;
      part.delay = 0.015 + 0.135 * rand() + 0.095 * (1 - p.v);
      part.inverse = 1 / (part.arrival - part.delay);
    }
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
    source.move?.(time);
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
      if (p.group.done || (!source.dialog && time < p.delay - 0.08)) continue;
      if (p.extra && time >= p.arrival) continue;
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
      if (source.dialog) {
        const released = smooth(t * 5);
        const start = p.startInk * (1 - released);
        g.globalAlpha =
          min(1, start + released * g.globalAlpha * (1 + 0.65 * sin(PI * t))) *
          (p.extra ? 1 - smooth((t - 0.64) / 0.36) : 1);
      }
      g.fillRect(x - p.size * 0.5, y - p.size * 0.5, p.size, p.size);
    }
    id = requestAnimationFrame(frame);
  }
  frame(origin);
  return end;
};
