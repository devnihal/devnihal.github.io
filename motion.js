"use strict";
// A shared, time-based wind field. Position is in CSS pixels, velocity in pixels/s.
// On fast swipes use the entire swept segment rather than the latest event.
const windField = (() => {
  const brush = {
    x: -4000,
    y: -4000,
    prevX: -4000,
    prevY: -4000,
    vx: 0,
    vy: 0,
    press: false,
    at: -1e5,
    downAt: -1e5,
    inside: false,
    releaseAt: 0,
  };
  let last = -1;
  function track(e) {
    const t = performance.now(),
      dt = Math.max(7, t - brush.at);
    const same = brush.inside && dt < 115;
    const speed = same
      ? (Math.min(1, (1150 * dt * 0.001) / (Math.hypot(e.clientX - brush.x, e.clientY - brush.y) || 1)) *
          1000) /
        dt
      : 0;
    if (!brush.inside || dt > 500) {
      brush.prevX = e.clientX;
      brush.prevY = e.clientY;
    }
    brush.vx = (same ? brush.vx * 0.4 : 0) + (e.clientX - brush.x) * speed * 0.6;
    brush.vy = (same ? brush.vy * 0.4 : 0) + (e.clientY - brush.y) * speed * 0.6;
    brush.inside = true;
    brush.releaseAt = 0;
    brush.at = t;
    brush.x = e.clientX;
    brush.y = e.clientY;
    if (e.type === "pointerdown") {
      brush.downAt = t;
      brush.press = true;
    }
  }
  function clear(e) {
    if (e?.type === "pointerleave" && e.pointerType === "touch" && brush.releaseAt) return;
    brush.inside = brush.press = false;
    brush.at = -1e5;
    brush.releaseAt = 0;
  }
  for (const name of ["pointermove", "pointerdown"]) addEventListener(name, track, { passive: true });
  addEventListener(
    "pointerup",
    (e) => {
      brush.press = false;
      if (e.pointerType !== "mouse") brush.releaseAt = performance.now() + 120;
    },
    { passive: true },
  );
  addEventListener("pointercancel", clear);
  document.addEventListener("pointerleave", clear);
  addEventListener("blur", clear);
  function read(ms) {
    if (ms === last) return brush;
    last = ms;
    if (brush.releaseAt && ms >= brush.releaseAt) clear();
    const age = Math.max(0, ms - brush.at),
      lag = Math.exp(-age / 85);
    brush.windX = brush.vx * lag;
    brush.windY = brush.vy * lag;
    brush.impulse = Math.exp(-Math.max(0, ms - brush.downAt) / 170);
    brush.x0 = brush.prevX;
    brush.y0 = brush.prevY;
    brush.sx = brush.x - brush.prevX;
    brush.sy = brush.y - brush.prevY;
    brush.inv = 1 / (brush.sx * brush.sx + brush.sy * brush.sy + 0.001);
    brush.prevX = brush.x;
    brush.prevY = brush.y;
    return brush;
  }
  function displace(p, x, y, radius, dt, now, w, letter = false) {
    if (!w.inside && !(p.dx || p.dy)) return;
    const cx = x + p.dx,
      cy = y + p.dy;
    const along = Math.min(1, Math.max(0, ((cx - w.x0) * w.sx + (cy - w.y0) * w.sy) * w.inv));
    const rx = cx - w.x0 - w.sx * along,
      ry = cy - w.y0 - w.sy * along;
    const r2 = rx * rx + ry * ry;
    const strength = 0.64 + 0.7 * p.f;
    // Reject far particles without evaluating the oscillating boundary.
    if (!(p.dx || p.dy) && r2 > radius * radius * 3.92) return;
    const seed = p.v * 139 + p.f * 33;
    const r = radius * strength * (1 + 0.28 * w.impulse + 0.15 * Math.sin(now * 3.1 + seed));
    const live = w.inside && r2 < r * r;
    if (!live && !(p.dx || p.dy)) return;
    const stiffness = (letter ? 52 : 42) * (1 + 0.42 * p.f);
    const drag = letter ? 10.8 : 9.5;
    let fx = 0,
      fy = 0;
    if (live) {
      const dist = Math.sqrt(r2 + 0.05);
      const amount = 1 - dist / r;
      const flow = Math.sin(now * 2.66 + seed) * 0.77 + 0.62;
      const push = (letter ? 314 : 234) * r * amount * amount * (1 + w.impulse * 0.44);
      fx = push * ((rx - ry * flow) / dist + 0.33 * Math.cos(seed + now * 4.7)) + w.windX * amount * 7;
      fy = push * ((ry + rx * flow) / dist + 0.33 * Math.sin(seed + now * 3.6) - 0.1) + w.windY * amount * 7;
    }
    // A loose grain catches a different eddy as it crosses the pointer.
    // Let the gust die away independently of the return spring.
    if (live) p.lift = 1;
    else p.lift = (p.lift || 0) * Math.exp(-6.8 * dt);
    const agitation = Math.min(1, (Math.abs(p.dx) + Math.abs(p.dy)) * 0.065) * p.lift * radius;
    const eddy = Math.sin(now * 2.8 + x * 0.019 + y * 0.023 + seed * 0.16);
    fx += agitation * (12 * Math.sin(now * 4.5 + seed + y * 0.025) + eddy * 7);
    fy += agitation * (11 * Math.cos(now * 3.4 + seed + x * 0.021) - 6 - eddy * 4);
    const steps = Math.ceil(dt * 90),
      step = dt / steps;
    const damp = 1 / (1 + drag * step);
    for (let i = 0; i < steps; i++) {
      p.vx = (p.vx + (fx - stiffness * p.dx) * step) * damp;
      p.vy = (p.vy + (fy - stiffness * p.dy) * step) * damp;
      p.dx += p.vx * step;
      p.dy += p.vy * step;
    }
    if (!live && Math.abs(p.dx) + Math.abs(p.dy) < 0.065 && Math.abs(p.vx) + Math.abs(p.vy) < 1.15)
      p.dx = p.dy = p.vx = p.vy = 0;
  }
  return { read, displace, brush };
})();

// Vertex animation for the burst and a single draw call per sky layer.
// The same paths are available to the Canvas renderer on devices without WebGL.
const fieldGPU = (() => {
  const cv = document.getElementById("field");
  const gl = cv.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "default",
    premultipliedAlpha: true,
  });
  if (!gl) {
    cv.hidden = true;
    return null;
  }
  const frag = `#version 300 es
 precision highp float;
 in float energy;
 out vec4 color;
 void main(){
   vec2 d=gl_PointCoord*2.-1.;
   float r=dot(d,d);
   float a=energy*(.94*exp(-r*3.5)+.06*max(0.,1.-r));
   color=vec4(a);
 }`;
  function material(vs) {
    const program = gl.createProgram();
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, frag],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    return {
      program,
      view: gl.getUniformLocation(program, "view"),
      clock: gl.getUniformLocation(program, "clock"),
      buffer: gl.createBuffer(),
    };
  }
  const base = `#version 300 es
 precision highp float;
 uniform vec3 view;
 uniform vec2 clock;
 out float energy;
 layout(location=0) in vec4 a;
 `;
  let sky, blast;
  try {
    sky = material(
      base +
        `void main(){
     gl_Position=vec4((a.xy/view.xy*2.-1.)*vec2(1.,-1.),0.,1.);
     gl_PointSize=max(1.7,a.z*view.z);
     energy=a.w*clock.y;
   }`,
    );
    blast = material(
      base +
        `
     layout(location=1) in vec4 b;
     layout(location=2) in vec4 c;
     layout(location=3) in vec4 d;
     void main(){
       float t=clock.x,seed=d.w;
       float remaining=1.-t*c.x;
       float sq=remaining*remaining;
       float radius=1.-d.z*sq-(remaining>0. ? (1.-d.z)*sq*sq*sq : 0.);
       float q=clamp((t-b.z)*b.w,0.,1.);
       float f=q*q*q*(q*(6.*q-15.)+10.);
       float bend=f*(1.-f);
       float turn=d.y*(radius+.08*t)+.0015*sin(seed+1.8*t);
       float u=cos(turn),v=sin(turn);
       float loose=radius*(1.-f);
       vec2 p=mat2(u,v,-v,u)*a.zw*loose+a.xy*f+b.xy*bend;
       vec2 tumble=vec2(sin(seed+t*4.3),cos(seed*1.23+t*3.8));
       p+=tumble*(bend*14.+f*.26*d.z);
       gl_Position=vec4(p/view.xy*vec2(2.,-2.),0.,1.);
       gl_PointSize=max(1.65,2.08*mix(c.w,d.x,f)*view.z);
       energy=mix(c.y,c.z,f)*clock.y*(1.02+.11*sin(t*4.+seed));
     }`,
    );
  } catch (error) {
    console.warn("Using Canvas for the dust field.", error.message);
    cv.hidden = true;
    return null;
  }
  const data = new Float32Array(4 * 20000);
  let failed = false;
  cv.addEventListener("webglcontextlost", () => {
    cv.hidden = true;
    failed = true;
  });
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  let ratio = 1,
    w = 1,
    h = 1;
  function begin(W, H, dpr) {
    if (failed || gl.isContextLost()) return false;
    w = W;
    h = H;
    ratio = dpr;
    if (cv.width !== Math.round(w * ratio) || cv.height !== Math.round(h * ratio)) {
      cv.width = Math.round(w * ratio);
      cv.height = Math.round(h * ratio);
      gl.viewport(0, 0, cv.width, cv.height);
    }
    gl.clear(gl.COLOR_BUFFER_BIT);
    return true;
  }
  function use(m, t, alpha, stride) {
    gl.useProgram(m.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.buffer);
    gl.uniform3f(m.view, w, h, ratio);
    gl.uniform2f(m.clock, t, alpha);
    for (let i = 0; i < 4; i++) {
      if (i < stride) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, 4, gl.FLOAT, false, stride * 16, i * 16);
      } else gl.disableVertexAttribArray(i);
    }
  }
  function points(n, opacity) {
    use(sky, 0, opacity, 1);
    gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, 4 * n), gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.POINTS, 0, n);
  }
  function upload(paths) {
    const loc = new Float32Array(paths.length * 16);
    let i = 0;
    for (const p of paths) {
      loc.set(
        [
          p.dx,
          p.dy,
          p.sx,
          p.sy,
          p.bx,
          p.by,
          p.start,
          p.rate,
          p.inverseApex,
          p.alpha,
          p.light,
          p.width,
          p.diameter,
          p.spin,
          p.gravity,
          p.seed,
        ],
        i,
      );
      i += 16;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, blast.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, loc, gl.STATIC_DRAW);
  }
  function burst(t, n, alpha) {
    use(blast, t, alpha, 4);
    gl.drawArrays(gl.POINTS, 0, n);
  }
  return {
    data,
    begin,
    upload,
    points,
    burst,
    get ok() {
      return !failed && !gl.isContextLost();
    },
  };
})();

// Wind lifts wisps off the ridge. The foreground traveller and camera keep their
// own transforms, so the farther streamers move differently from the terrain.
function createAtmosphere() {
  const cv = document.getElementById("air"),
    c = cv.getContext("2d");
  const small = innerWidth < 760;
  cv.width = small ? 840 : 1280;
  cv.height = Math.round((cv.width * 941) / 1672);
  const W = cv.width,
    H = cv.height;
  const { sin, cos, random } = Math;
  const grains = Array.from({ length: small ? 470 : 1150 }, () => ({
    seed: random(),
    side: random() > 0.54 ? 1 : -1,
    u: random(),
    v: random(),
    f: random(),
    dx: 0,
    dy: 0,
    vx: 0,
    vy: 0,
  }));
  // Pre-render soft, elongated wind streaks once. Their screen paths follow
  // different depths and cross as the cloud bank rises around the corona.
  const veil = document.createElement("canvas");
  veil.width = 512;
  veil.height = 160;
  const g = veil.getContext("2d");
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 270; i++) {
    const y = 80 + (random() + random() - 1) * 62,
      k = 14 * random(),
      p = random() * 6;
    g.strokeStyle = "rgba(255,255,255," + (0.012 + random() * 0.031) + ")";
    g.lineWidth = 0.6 + random() * 2.8;
    g.beginPath();
    for (let j = 0; j <= 50; j++) {
      const x = j * 10.24;
      g.lineTo(x, y + sin(j * 0.12 + p) * k + sin(j * 0.27 + p) * k * 0.21);
    }
    g.stroke();
  }
  g.globalCompositeOperation = "destination-in";
  let grad = g.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, "transparent");
  grad.addColorStop(0.48, "white");
  grad.addColorStop(1, "transparent");
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 160);
  let last = -1;
  function draw(t, ax, ay) {
    if (t === last) return;
    const dt = Math.max(0.001, Math.min(0.05, t - last));
    last = t;
    const box = cv.getBoundingClientRect();
    if (!box.width) return;
    c.clearRect(0, 0, W, H);
    c.save();
    const w = windField.brush;
    const wx = (w.x - box.left) / box.width,
      wy = (w.y - box.top) / box.height;
    const home = document.body.dataset.page === "home";
    c.globalCompositeOperation = "lighter";
    const power = home ? 1 : 0.53;
    for (let i = 0; i < 24; i++) {
      const side = i % 3 === 0 ? -1 : 1;
      const f = (i * 0.6180339887 + t * (0.038 + 0.008 * (i % 4))) % 1;
      const wave = sin(f * Math.PI),
        twist = sin(i * 4 + t * 0.35);
      const y = 0.68 - f * (0.33 + 0.042 * (i % 6)) + 0.037 * twist;
      const x = 0.714 + side * (f * (0.34 + (i % 4) * 0.024)) + 0.015 * sin(i + t * 0.64);
      let pull = w.inside ? Math.exp(-80 * ((x - wx) ** 2 + (y - wy) ** 2)) : 0;
      c.save();
      c.translate(
        W * (x - 0.023 * ax * wave + pull * (x - wx) * 0.78),
        H * (y - 0.02 * ay * wave + pull * (y - wy) * 1.2),
      );
      c.rotate(-side * (0.35 + f * 0.55 + 0.17 * twist) + 0.45 * pull);
      c.globalAlpha = power * wave * wave * (0.115 + 0.047 * sin(t * 0.65 + i));
      c.drawImage(veil, -0.21 * W, -0.059 * H, 0.42 * W, 0.118 * H);
      c.restore();
    }
    c.fillStyle = "white";
    const scale = W / box.width;
    for (const p of grains) {
      const f = (p.u + t * (0.047 + p.f * 0.09)) % 1;
      const y = 0.69 - f * (0.32 + p.seed * 0.51) + 0.014 * sin(f * 13 + 7 * p.v + t * 0.36);
      const x =
        0.714 +
        p.side * (f * (0.17 + 0.27 * p.v) + 0.02 + p.seed * 0.11) +
        sin(f * 8 + t * 0.31 + p.seed * 6) * 0.013;
      if (x < 0.015 || x > 0.985 || y < 0) continue;
      const alpha = power * (0.09 + 0.58 * p.f * p.f) * sin(Math.PI * f) ** 1.4;
      if (!reduceMotion())
        windField.displace(p, box.left + x * box.width, box.top + y * box.height, 65, dt, t, w);
      c.globalAlpha = alpha;
      const r = 0.39 + 0.98 * p.f * p.f;
      c.fillRect(x * W + p.dx * scale - ax * 26 * p.f, y * H + p.dy * scale - ay * 18 * p.f, r, r);
    }
    c.restore();
  }
  return { draw };
}
