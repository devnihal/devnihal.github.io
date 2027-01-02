"use strict";

// All times here are seconds after the three lights meet.
// The field reaches the corners at spread. A second later its median
// radial speed crosses zero. Each grain has its own turning time.
const explosion = (() => {
  const spread = 0.92,
    drift = 1,
    apex = spread + drift;
  return { apex, reveal: apex + 1.66, end: apex + 2.49 };
})();

// Keep the launch disc unchanged. Match equal populations of nearby
// grains and pixels before uploading, then relax the partition seams.
function matchHomeGrains({ sx, sy, dx, dy, radius, horizontal }) {
  const n = sx.length,
    random = Math.random;
  const source = Uint32Array.from({ length: n }, (_, i) => i),
    target = source.slice();
  function median(ids, values, lo, hi, mid) {
    let last = hi - 1;
    while (lo < last) {
      const cut = values[ids[(lo + last) >>> 1]];
      let i = lo,
        j = last;
      while (i <= j) {
        while (values[ids[i]] < cut) i++;
        while (values[ids[j]] > cut) j--;
        if (i <= j) {
          const tmp = ids[i];
          ids[i++] = ids[j];
          ids[j--] = tmp;
        }
      }
      if (mid <= j) last = j;
      else if (mid >= i) lo = i;
      else break;
    }
  }
  function divide(lo, hi, horizontal) {
    if (hi - lo <= 10) return;
    const mid = (lo + hi) >>> 1;
    median(source, horizontal ? sx : sy, lo, hi, mid);
    median(target, horizontal ? dx : dy, lo, hi, mid);
    divide(lo, mid, !horizontal);
    divide(mid, hi, !horizontal);
  }
  divide(0, n, horizontal);
  // Exchange a pair only if the combined squared travel falls.
  // Leave some local variation, so grains still weave around each other.
  const tolerance = radius * radius * 0.00014;
  for (let k = 0; k < 10; k++) {
    for (let i = 0; i < n; i++) {
      const j = k < 5 ? Math.floor(random() * n) : (i + 1 + Math.floor(random() * 25)) % n;
      const a = source[i],
        b = source[j],
        c = target[i],
        d = target[j];
      if ((sx[a] - sx[b]) * (dx[c] - dx[d]) + (sy[a] - sy[b]) * (dy[c] - dy[d]) < -tolerance) {
        source[i] = b;
        source[j] = a;
      }
    }
  }
  return { source, target };
}
// Reuse this script as a short-lived worker while the three lights orbit.
if (typeof document === "undefined") {
  self.onmessage = ({ data }) => {
    const result = matchHomeGrains(data);
    self.postMessage(result, [result.source.buffer, result.target.buffer]);
    self.close();
  };
}

// The grains that leave the centre are the same ones that make up the page.
function mapHome({ w, h, ox, oy, size, compact, particles, flare }) {
  const cv = $("#grains"),
    context = cv.getContext("2d");
  const { sin, cos, sqrt, random, PI } = Math;
  const twoPi = 2 * PI,
    cx = w * 0.5,
    cy = h * 0.5;
  const clamp = (t) => Math.min(1, Math.max(0, t));
  // Quintic interpolation keeps velocity and acceleration continuous
  // as the attraction takes hold and again at the destination.
  const settle = (t) => t * t * t * (t * (6 * t - 15) + 10);
  const paths = [];
  const pen = document.createElement("canvas"),
    g = pen.getContext("2d", { willReadFrequently: true });
  const R = (min, max) => min + (max - min) * random();
  const travelSize = compact ? 0.84 : 1;
  const inkSize = compact ? 1.14 : Math.max(1.35, Math.min(w / 755, h / 405, 2.8));

  // A uniform disc in CSS pixels circumscribes the whole viewport. Rotating
  // the cloud never exposes the corners, even on a tall or ultrawide display.
  const blastRadius = Math.hypot(cx, cy) * 1.215;
  const startAngle = random() * twoPi;
  const goldenAngle = PI * (3 - sqrt(5));
  function place(x, y, at, brightness, diameter, stream) {
    const dx = x - cx,
      dy = y - cy;
    const depth = random(),
      speed = depth * depth;
    const angle = startAngle + paths.length * goldenAngle + R(-0.008, 0.008);
    const r = blastRadius * sqrt(random());
    const sx = cos(angle) * r,
      sy = sin(angle) * r;
    // A grain travelling farther has more time to settle. Neighbours
    // turn in loose groups, with the lightest particles turning first.
    const turn = stream * R(0.16, 0.49);
    const apex =
      explosion.apex + (depth - 0.5) * 0.16 + 0.035 * sin(angle * 2 + startAngle) + R(-0.048, 0.048);
    // Allow an actual inward flight before steering toward the page.
    const start = Math.max(explosion.apex + 0.225, apex + 0.245) + R(0, 0.135);
    const duration = 0.9 + 0.52 * (at - 1.6) + R(0, 0.14);
    const seed = random() * 90;
    paths.push({
      dx,
      dy,
      sx,
      sy,
      turn,
      duration,
      bx: 0,
      by: 0,
      start,
      rate: 0,
      inverseApex: 1 / apex,
      spin: 0.014 + 0.03 * sin(seed),
      seed,
      gravity: 0.34 + 0.15 * speed,
      alpha: 0.31 + 0.67 * speed,
      light: brightness,
      width: travelSize * (0.68 + 1.17 * speed),
      diameter,
      x: 0,
      y: 0,
      tail: depth > 0.86 && paths.length % 3 === 0,
    });
  }

  // Sample the same fonts and line breaks as the final selectable text.
  function words(selector, at, diameter, strength = 1) {
    for (const el of $$(selector)) {
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      const pts = dust.stencil(el, box, true);
      for (const p of pts) {
        const x = box.left + p.x,
          y = box.top + p.y;
        place(x, y, at + 0.27 * p.u, strength * R(0.64, 1), diameter * R(0.65, 1.28), -1);
      }
    }
  }
  words("h1 .hello", 1.55, compact ? 1.05 : 1.28);
  words("h1 span:not(.hello)", 1.63, inkSize);
  words("h1 em", 1.81, inkSize);
  words(".role", 1.96, 1.24, 0.97);
  words(".home .actionText", 2.05, 1.08);
  if (getComputedStyle($(".menu")).display === "none") words("nav a", 1.93, 1.12);
  words("#local, .windCue, #sound span:last-child", 2.08, 1, 0.94);

  function circle(selector, frac = 0.49) {
    const b = $(selector).getBoundingClientRect(),
      r = frac * b.width;
    for (let i = 0; i < Math.ceil(r * 5); i++) {
      const angle = (twoPi * i) / Math.ceil(r * 5);
      place(
        b.left + b.width / 2 + r * cos(angle),
        b.top + b.height / 2 + r * sin(angle),
        2.02,
        0.72,
        1.05,
        -1,
      );
    }
  }

  circle("#still svg", 0.4);

  // Keep small controls at their measured size, including the mobile menu.
  for (const el of $$(".menu i, .wave i")) {
    const b = el.getBoundingClientRect();
    for (let q = 0; q < b.width * b.height; q++)
      place(b.x + random() * b.width, b.y + random() * b.height, 2.06, 0.9, 1.1, -1);
  }
  for (const el of $$(".social svg, #still svg, .workLink svg, #local svg")) {
    const b = el.getBoundingClientRect(),
      source = el.querySelector("use")?.getAttribute("href"),
      symbol = source ? $(source) : el;
    if (!b.width || !b.height || !symbol?.viewBox?.baseVal?.width) continue;
    const ratio = b.width / symbol.viewBox.baseVal.width;
    const k = ratio;
    pen.width = Math.ceil(b.width * 2);
    pen.height = Math.ceil(b.height * 2);
    g.translate(b.width, b.height);
    g.scale(k * 2, k * 2);
    g.translate(-symbol.viewBox.baseVal.width / 2, -symbol.viewBox.baseVal.height / 2);
    g.strokeStyle = g.fillStyle = "white";
    g.lineWidth = 1.6;
    for (const path of $$("path", symbol)) {
      const shape = new Path2D(path.getAttribute("d"));
      if (source === "#workArrow" || source === "#world" || !source) {
        g.stroke(shape);
        if (!source) break;
      } else g.fill(shape, "evenodd");
    }
    const data = g.getImageData(0, 0, pen.width, pen.height).data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < random() * 520) continue;
      const n = i >> 2;
      place(b.x + (n % pen.width) * 0.5, b.y + Math.floor(n / pen.width) * 0.5, 2.08, 0.88, 1, -1);
    }
  }
  // Aim for the first real positions of the live eclipse, including its outer wisps.
  const sunCount = compact ? 3100 : 6450;
  for (let i = 0; i < sunCount; i++) {
    const p = particles[i];
    const a = p.u * twoPi + 0.06 * sin(p.v * 4);
    const plasma = 0.49 + 0.4 * sin(7 * a) + 0.2 * cos(12 * a);
    const r = size * (1 + 0.006 * (p.f - 0.5) + 0.003 * sin(6 * a) + p.v ** 7 * (0.26 + 0.39 * plasma));
    place(ox + cos(a) * r, oy + sin(a) * r, 1.68 + p.v * 0.4, 1 - 0.71 * p.v, travelSize * R(0.85, 1.82), 1);
  }

  // Concentrate the last few rays at the same glint as the moving sun.
  for (let i = 0; i < (compact ? 150 : 370); i++) {
    const a = random() * twoPi,
      r = random() ** 3 * size * 0.28;
    place(
      ox + size * cos(0.72) + r * cos(a),
      oy + size * sin(0.72) + r * sin(a),
      2.19,
      R(0.34, 0.93),
      R(0.74, 1.69),
      1,
    );
  }
  // Weight the terrain by local contrast so particles trace the ridges in the photo.
  const firstRidge = paths.length;
  const bounds = $(".world").getBoundingClientRect();
  const factor = Math.min(1, 560 / Math.max(w, h));
  pen.width = Math.ceil(w * factor);
  pen.height = Math.ceil(h * factor);
  let pixels;
  try {
    g.drawImage(
      $(".sun"),
      bounds.left * factor,
      bounds.top * factor,
      bounds.width * factor,
      bounds.height * factor,
    );
    pixels = g.getImageData(0, 0, pen.width, pen.height).data;
  } catch {
    // Some browsers isolate images opened from local files. Keep the other targets.
  }
  if (pixels) {
    const row = pen.width * 4;
    const bucket = [];
    for (let i = row; i < pixels.length - row; i += 4) {
      const v = pixels[i] / 255,
        edge = Math.abs(pixels[i - row] - pixels[i + row]) / 255;
      if (v < 0.058 || v * v + edge * 2 < random()) continue;
      const x = (((i / 4) % pen.width) + random()) / factor,
        y = (Math.floor(i / 4 / pen.width) + random()) / factor;
      if (Math.hypot(x - ox, y - oy) < size * 1.075) continue;
      const f = clamp(Math.min((y - bounds.y) / bounds.height, 1 - (y - bounds.y) / bounds.height) * 6);
      if (f < 0.05) continue;
      bucket.push({ x, y, v, edge, f });
    }
    const k = Math.min(bucket.length, compact ? 1950 : 5350);
    for (let i = 0; i < k; i++) {
      const at = i + Math.floor(random() * (bucket.length - i)),
        q = bucket[at];
      bucket[at] = bucket[i];
      place(
        q.x,
        q.y,
        1.88 + random() * 0.34,
        q.f * (0.23 + 0.56 * q.v + 0.2 * q.edge),
        travelSize * R(0.62, 1.65),
        1,
      );
    }
  }
  const lastRidge = paths.length;
  // The continuous sky layer takes over at these same positions.
  for (const p of particles.slice(0, 275)) {
    place(p.u * w, p.v * h + sin(p.f * 100) * 6, 2.12, 0.1 + 0.6 * p.f ** 3, 0.5 + p.f * p.f * 1.5, 1);
  }

  // Keep the full-resolution photograph in place. Only the temporary
  // cover is rasterised at the lower resolution used to sample the ridge.
  const land = $(".land");
  let cover, revealLand;
  function prepareLand() {
    if (lastRidge === firstRidge) return;
    cover = document.createElement("canvas");
    cover.className = "ridgeCover";
    const cols = (cover.width = pen.width),
      rows = (cover.height = pen.height);
    const mask = cover.getContext("2d");
    if (!mask) return;
    const surface = mask.createImageData(cols, rows);
    const rgba = surface.data;
    const starts = new Float32Array(cols * rows);
    // Use the matched flight times. A grain starts revealing the photo
    // just before landing, when the last few pixels of drift remain.
    const duration = 0.46;
    const latest = explosion.end - duration - 0.06;
    starts.fill(latest);
    let earliest = latest;
    for (let i = firstRidge; i < lastRidge; i++) {
      const p = paths[i];
      const x = Math.floor((p.dx + cx) * factor),
        y = Math.floor((p.dy + cy) * factor);
      const at = p.start + 0.9 / p.rate - 0.03;
      earliest = Math.min(earliest, at);
      // Overlap neighbouring deposits so the gaps fill with mist.
      for (let v = Math.max(0, y - 10); v <= Math.min(rows - 1, y + 10); v++) {
        for (let u = Math.max(0, x - 10); u <= Math.min(cols - 1, x + 10); u++) {
          const k = v * cols + u;
          const d2 = (u - x) ** 2 + (v - y) ** 2;
          if (d2 <= 100) starts[k] = Math.min(starts[k], at + 0.05 * Math.sqrt(d2));
        }
      }
    }
    for (let i = 0; i < starts.length; i++) {
      // Give detail on the bright crests a small lead over the valleys.
      const j = 4 * i;
      starts[i] = Math.min(latest, starts[i] + 0.22 * (0.5 - random()) + 0.065 * (0.5 - pixels[j] / 255));
      rgba[j] = rgba[j + 1] = rgba[j + 2] = 2;
      rgba[j + 3] = 255;
    }
    mask.putImageData(surface, 0, 0);
    land.append(cover);
    land.classList.add("resolving");
    revealLand = (sec) => {
      if (sec < earliest - 0.15) return;
      if (sec >= latest + duration) {
        cover.remove();
        revealLand = null;
        return;
      }
      for (let i = 0; i < starts.length; i++) {
        const f = clamp((sec - starts[i]) / duration);
        rgba[i * 4 + 3] = 255 * (1 - f * f * (3 - 2 * f));
      }
      mask.putImageData(surface, 0, 0);
    };
  }

  let worker = null,
    matched = false;
  const n = paths.length,
    radius = blastRadius;
  const sx = new Float32Array(n),
    sy = new Float32Array(n),
    dx = new Float32Array(n),
    dy = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const p = paths[i];
    sx[i] = p.sx;
    sy[i] = p.sy;
    dx[i] = p.dx;
    dy[i] = p.dy;
  }
  const cloud = { sx, sy, dx, dy, radius, horizontal: w > h };
  function routeGrains({ source, target }) {
    if (matched) return;
    matched = true;
    worker?.terminate();
    for (let i = 0; i < n; i++) {
      const p = paths[target[i]],
        j = source[i];
      p.sx = sx[j];
      p.sy = sy[j];
      const x = p.dx - p.sx,
        y = p.dy - p.sy;
      p.bx = -y * p.turn;
      p.by = x * p.turn * 0.82;
      p.rate = 1 / (p.duration + 0.42 * Math.min(1, Math.hypot(x, y) / (1.55 * radius)));
    }

    prepareLand();
    if (fieldGPU?.ok) fieldGPU.upload(paths);
  }
  try {
    worker = new Worker("js/intro.js");
    worker.onmessage = ({ data }) => routeGrains(data);
    worker.onerror = (event) => {
      event.preventDefault();
      routeGrains(matchHomeGrains(cloud));
    };
    worker.postMessage(cloud);
  } catch {
    routeGrains(matchHomeGrains(cloud));
  }
  const streaks = paths.filter((p) => p.tail);
  function paint(sec, opacity) {
    if (!matched) routeGrains(matchHomeGrains(cloud));
    revealLand?.(sec);
    const c = context;
    c.clearRect(0, 0, w, h);
    c.save();
    c.translate(cx, cy);
    c.fillStyle = c.strokeStyle = "#fff";
    c.lineWidth = 0.78;
    const shine = 1 - clamp(sec / 0.58);
    if (shine > 0) {
      const diameter = Math.min(w, h) * (0.36 + 1.37 * (1 - shine ** 4));
      c.globalAlpha = shine ** 2 * 0.98;
      c.drawImage(flare, -diameter / 2, -diameter / 2, diameter, diameter);
    }
    const gpu = fieldGPU?.ok;
    if (gpu) fieldGPU.burst(sec, paths.length, opacity);
    // The bright streaks are short velocity vectors, layered over the point sprites.
    for (const p of gpu ? streaks : paths) {
      // Ballistic arc about each grain's own apex. The launch impulse
      // decays as the sixth power of time remaining, leaving a parabola
      // with continuous acceleration and no plateau or playback reversal.
      const remaining = 1 - sec * p.inverseApex;
      const q = remaining * remaining;
      const radius = 1 - p.gravity * q - (remaining > 0 ? (1 - p.gravity) * q * q * q : 0);
      const f = settle(clamp((sec - p.start) * p.rate));
      const curl = f * (1 - f);
      const turn = p.spin * (radius + 0.08 * sec) + 0.0015 * sin(p.seed + 1.8 * sec);
      const a = cos(turn),
        b = sin(turn);
      const loose = radius * (1 - f);
      const tumble = curl * 14 + f * 0.26 * p.gravity;
      const x = (p.sx * a - p.sy * b) * loose + p.dx * f + p.bx * curl + sin(p.seed + sec * 4.3) * tumble;
      const y =
        (p.sx * b + p.sy * a) * loose + p.dy * f + p.by * curl + cos(p.seed * 1.23 + sec * 3.8) * tumble;
      const r = p.width + (p.diameter - p.width) * f;
      const intensity = p.alpha + (p.light - p.alpha) * f;
      if (p.tail && f < 1) {
        const d = Math.min(1, 13 / (Math.abs(x - p.x) + Math.abs(y - p.y) + 0.01));
        c.globalAlpha = intensity * 0.54;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + (p.x - x) * d, y + (p.y - y) * d);
        c.stroke();
        p.x = x;
        p.y = y;
      }
      if (gpu) continue;
      c.globalAlpha = intensity * (0.92 + 0.08 * sin(sec * 4 + p.seed));
      c.fillRect(x - r / 2, y - r / 2, r, r);
    }
    c.restore();
  }
  return {
    paint,
    clear() {
      matched = true;
      worker?.terminate();
      cover?.remove();
      land.classList.remove("resolving");
      context.clearRect(0, 0, w, h);
    },
  };
}
