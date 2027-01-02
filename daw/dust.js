"use strict";
// Short-lived grains for editing. No event targets or per-grain DOM nodes.
window.dawDust = function (root) {
  const c = document.createElement("canvas"),
    g = c.getContext("2d"),
    r = Math.random;
  c.className = "editDust";
  c.setAttribute("aria-hidden", "true");
  root.append(c);
  let particles = [],
    id = 0,
    w,
    h;
  function fit() {
    if (w === innerWidth && h === innerHeight) return;
    w = innerWidth;
    h = innerHeight;
    const dpr = Math.min(1.5, devicePixelRatio);
    c.width = w * dpr;
    c.height = h * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = "#fff";
  }
  function frame(now) {
    id = 0;
    g.clearRect(0, 0, w, h);
    let n = 0;
    for (const p of particles) {
      let t = Math.max(0, (now - p.start) / p.life);
      if (t >= 1) continue;
      particles[n++] = p;
      const u = p.inward ? 1 - t : t,
        drift = 1 - (1 - u) ** 2;
      if (t === 0) continue;
      const x = p.x + p.dx * (p.wake ? u * (1.52 - 0.52 * u) : drift),
        y =
          p.y +
          p.dy * drift +
          (p.wake ? p.bend * Math.sin(5 * u + p.wake) * u : p.bend * Math.sin(u * Math.PI));
      if (
        p.clip &&
        (x < p.clip.left || y < p.clip.top || x + p.size > p.clip.right || y + p.size > p.clip.bottom)
      )
        continue;
      g.globalAlpha = (1 - u ** 1.3) * p.power * (p.inward ? Math.min(1, (1 - t) * 6) : 1);
      g.fillRect(x, y, p.size, p.size);
    }
    particles.length = n;
    if (n) id = requestAnimationFrame(frame);
  }
  function emit(x, y, dx, dy, life, inward = false, delay = 0, wake = null) {
    if (particles.length > 2400) return;
    if (!id) {
      fit();
      id = requestAnimationFrame(frame);
    }
    particles.push({
      x,
      y,
      dx,
      dy,
      life,
      inward,
      start: performance.now() + delay,
      wake: wake?.phase,
      clip: wake?.bounds,
      bend: wake ? 1 + r() * 3.8 : (r() - 0.5) * 12,
      size: wake ? 0.88 + r() * 1.03 : 0.55 + r() * 1.26,
      power: wake ? 0.55 + 0.44 * r() : 0.36 + 0.6 * r(),
    });
  }
  function note(node, out = false) {
    if (reduceMotion() || !node) return;
    const b = node.getBoundingClientRect();
    if (b.right < 0 || b.x > innerWidth || b.top > innerHeight) return;
    if (!out)
      node.animate([{ clipPath: "circle(0% at 14% 50%)" }, { clipPath: "circle(140% at 14% 50%)" }], {
        duration: 265,
        easing: "cubic-bezier(.22,.71,.22,1)",
      });
    for (let i = 0; i < Math.min(156, b.width * 1.55 + 15); i++) {
      const u = r();
      emit(
        b.x + b.width * u,
        b.y + b.height * r(),
        (r() - 0.45) * 31,
        (r() - 0.5) * 42,
        130 + 178 * r(),
        !out,
        u * 75,
      );
    }
  }
  function edge(node, out) {
    if (reduceMotion()) return;
    const b = node.getBoundingClientRect();
    for (let j = 0; j < 14; j++)
      emit(b.right, b.y + r() * b.height, r() * 22, (r() - 0.5) * 20, 145 + 115 * r(), !out);
  }
  function dial(knob, before, after) {
    if (reduceMotion()) return;
    const b = knob.querySelector(".dial").getBoundingClientRect(),
      c = b.width * 0.49;
    for (let j = 0; j < 10; j++) {
      let a = ((223 + 274 * (before + (after - before) * r())) * Math.PI) / 180;
      const x = Math.sin(a),
        y = -Math.cos(a);
      emit(
        b.x + b.width / 2 + c * x,
        b.y + b.height / 2 + c * y,
        22 * x * r() + (r() - 0.5) * 11,
        22 * y * r(),
        176 + 130 * r(),
        after > before,
      );
    }
  }
  function clearTrails() {
    if (!particles.length) return;
    particles = particles.filter((p) => !p.clip);
    g.clearRect(0, 0, w, h);
  }
  root.addEventListener("scroll", clearTrails, { passive: true });
  function hit(node, x, tail = false) {
    if (reduceMotion() || !node) return;
    const b = node.getBoundingClientRect(),
      v = node.closest(".grid").getBoundingClientRect();
    if (x < v.left - 1 || x > v.right || b.top < v.top - 1 || b.bottom > v.bottom + 1) return;
    const time = performance.now() / 1000;
    const pulse = Math.sin(9 * time + b.y * 0.03);
    const pad = node.matches(".padHit");
    for (let i = 0; i < (tail ? 13 : pad ? 30 : 40); i++) {
      const lift = (r() - 0.5) * 2,
        track = Math.sign(lift) * (pad ? Math.abs(lift) : Math.abs(lift) ** 0.32);
      const velocity = (tail ? 158 : 176) + 115 * r();
      const life = 310 + 230 * r();
      emit(
        x - r() * 3,
        b.y + b.height * (0.5 + track * (pad ? 0.42 : 0.53)),
        (-velocity * life) / 1000,
        (pad ? 7 : 11) * track + 4.3 * pulse,
        life,
        false,
        r() * 12,
        { phase: time * 8 + lift * 1.6, bounds: v },
      );
    }
  }
  // Link each DOM reveal to the impact time of its own grains. A mask only
  // exposes the actual controls behind particles that have already arrived.
  const transitions = new Map();
  function finish(node) {
    const task = transitions.get(node);
    if (!task) return;
    transitions.delete(node);
    cancelAnimationFrame(task.raf);
    node.style.removeProperty("mask-image");
    node.style.removeProperty("-webkit-mask-image");
    task.canvas.remove();
    task.backing?.remove();
  }
  function captureInk(node, omitNotes = false, kind = null) {
    if (reduceMotion() || !node?.isConnected) return [];
    const points = dawInk.sample(node, innerWidth < 760 ? 4300 : 9200, omitNotes, !!kind);
    points.kind = kind;
    return points;
  }
  function menuGrains(points, b) {
    // Sparse grains fill the surface as well as the text, with a slight
    // concentration at the rim. The panel itself shares the ink mask.
    const count = Math.min(1300, Math.ceil((b.width * b.height) / 39));
    for (let i = 0; i < count; i++) {
      let u = r(),
        v = r();
      const edge = r() < 0.21;
      if (edge) {
        if (r() < 0.5) u = Math.round(u);
        else v = Math.round(v);
      }
      points.push({
        x: b.left + 2 + u * (b.width - 4),
        y: b.top + 2 + v * (b.height - 4),
        alpha: (edge ? 0.24 : 0.09) * (0.4 + r()),
      });
    }
  }
  const exits = new Set();
  function scatter(node, kind) {
    if (!node?.isConnected || node.hidden || reduceMotion()) return;
    const b = node.getBoundingClientRect();
    if (!b.width || !b.height) return;
    const wave = kind === "osc",
      dialog = kind === "dialog";
    const flight = transitions.get(node);
    // On a quick second tap, break up what has arrived so far.
    const partial = flight?.live && flight.progress < 0.72;
    const points = partial
      ? flight.live.filter((p) => p.visible).map((p) => ({ x: p.lastX, y: p.lastY, alpha: p.visible }))
      : dialog
        ? captureInk(node)
        : dawInk.sample(wave ? node.querySelector("svg.touchScope") || node : node, 2400);
    if (!partial && !wave && !dialog) menuGrains(points, b);
    finish(node);
    if (!points.length) return;
    const sheet = document.createElement("canvas"),
      brush = sheet.getContext("2d");
    const x = b.left - 80,
      y = b.top - 92,
      width = b.width + 160,
      height = b.height + 170;
    const ratio = Math.min(devicePixelRatio, 1.5);
    sheet.width = Math.ceil(width * ratio);
    sheet.height = Math.ceil(height * ratio);
    sheet.className = "formingDust";
    sheet.ariaHidden = "true";
    Object.assign(sheet.style, {
      left: x + "px",
      top: y + "px",
      width: width + "px",
      height: height + "px",
      zIndex: wave ? 6 : 13,
    });
    root.append(sheet);
    brush.setTransform(ratio, 0, 0, ratio, -x * ratio, -y * ratio);
    brush.fillStyle = "#fff";
    const task = { sheet };
    exits.add(task);
    const start = performance.now();
    for (const p of points) {
      const u = (p.x - b.left) / b.width,
        v = (p.y - b.top) / b.height;
      p.size = 0.6 + r() * 0.9;
      p.delay = (wave ? 0.23 * (1 - u) : 0.16 * v) + r() * 0.11;
      p.vx = wave ? (r() - 0.5) * 32 : 26 * (u - 0.5) + (r() - 0.5) * 76;
      p.vy = wave ? 32 + r() * 36 : -(17 + r() * 68);
      if (dialog) {
        p.vx = (u - 0.5) * 94 + (r() - 0.5) * 63;
        p.vy = -(18 + 68 * r());
        p.delay = 0.1 * (1 - v) + r() * 0.17;
      }
      p.curl = wave ? (b.top + b.height * 0.61 - p.y) * 0.64 : 10 * Math.sin(v * 10 + u * 4);
    }
    const tick = (now) => {
      const t = (now - start) / (wave ? 690 : dialog ? 840 : 480);
      if (t >= 1 || !root.isConnected || reduceMotion() || document.hidden) {
        sheet.remove();
        exits.delete(task);
        return;
      }
      brush.clearRect(x, y, width, height);
      for (const p of points) {
        const a = Math.max(0, (t - p.delay) / (1 - p.delay)),
          u = a * a;
        const side = wave ? Math.sin(Math.PI * a * 2) * 3 * a : p.curl * Math.sin(a * 3);
        const dy = wave ? p.curl * Math.sin(a * 2.8) + p.vy * u : p.vy * a * (1.5 - 0.5 * a);
        brush.globalAlpha = p.alpha * (1 - a) * (1 - a);
        brush.fillRect(p.x + p.vx * (dialog ? a * (2 - a) : u) + side, p.y + dy, p.size, p.size);
      }
      task.id = requestAnimationFrame(tick);
    };
    tick(start);
  }
  function form(node, from = null, mode = "local", omitNotes = false, origin = null) {
    if (!node) return;
    finish(node);
    if (reduceMotion() || !node.isConnected) return;
    const b = node.getBoundingClientRect(),
      lettering = mode === "lettering",
      small = mode === "detail",
      reset = mode === "reset",
      panel = mode === "panel" || reset;
    if (!b.width || !b.height || b.bottom < 0 || b.top >= innerHeight) return;
    const points = dawInk.sample(
      node,
      small ? 1250 : panel ? (innerWidth < 760 ? 4600 : 9800) : 5900,
      omitNotes,
    );
    if (!points.length) return;
    const margin = lettering
      ? Math.min(440, Math.max(b.width * 0.82 + 86, b.height * 0.77 + 96))
      : panel
        ? 105
        : 52;
    const left = Math.max(0, Math.min(b.x - margin, (origin?.x ?? b.x) - 26)),
      top = Math.max(0, Math.min(b.y - margin, (origin?.y ?? b.y) - 26));
    const width = Math.ceil(
        Math.min(innerWidth, Math.max(b.right + margin, (origin?.x ?? b.right) + 26)) - left,
      ),
      height = Math.ceil(
        Math.min(innerHeight, Math.max(b.bottom + margin, (origin?.y ?? b.bottom) + 26)) - top,
      );
    if (width <= 0 || height <= 0) return;
    const c = document.createElement("canvas"),
      ctx = c.getContext("2d");
    c.setAttribute("aria-hidden", "true");
    const ratio = Math.min(1.5, devicePixelRatio);
    c.width = Math.floor(width * ratio);
    c.height = Math.floor(height * ratio);
    c.className = "formingDust";
    Object.assign(c.style, {
      left: left + "px",
      top: top + "px",
      width: width + "px",
      height: height + "px",
      zIndex: node.closest(".freshVeil")
        ? 24
        : node.matches(".pop,.chooser")
          ? 14
          : node.matches(".studioTip")
            ? 17
            : 6,
    });
    root.append(c);
    ctx.setTransform(ratio, 0, 0, ratio, -left * ratio, -top * ratio);
    ctx.fillStyle = "white";
    const task = { canvas: c, raf: 0 },
      start = performance.now();
    transitions.set(node, task);
    if (node.matches(".studioTip")) {
      const css = getComputedStyle(node);
      const backing = (task.backing = document.createElement("div"));
      backing.className = "formingDust";
      backing.setAttribute("aria-hidden", "true");
      Object.assign(backing.style, {
        left: b.left + "px",
        top: b.top + "px",
        width: b.width + "px",
        height: b.height + "px",
        borderRadius: css.borderRadius,
        background: css.backgroundColor,
        zIndex: (+css.zIndex || 8) - 1,
      });
      root.append(backing);
    }
    if (origin) {
      // The same flight-time field drives both the travelling ink and the
      // exposed pixels. It also works for menus opening upwards or sideways.
      const { x, y, kind } = origin;
      const distance = Math.max(
        1,
        Math.hypot(
          Math.max(Math.abs(b.left - x), Math.abs(b.right - x)),
          Math.max(Math.abs(b.top - y), Math.abs(b.bottom - y)),
        ),
      );
      const menu = kind === "menu",
        charge = kind === "charge";
      if (menu) menuGrains(points, b);
      if (menu || charge) task.live = points;
      const ms = menu ? 575 : panel ? 930 : charge ? 660 : 518;
      const clamp = (t) => Math.min(1, Math.max(0, t));
      const smooth = (t) => t * t * (3 - 2 * t);
      const dials =
        kind === "synth" ? Array.from(node.querySelectorAll(".dial"), (a) => a.getBoundingClientRect()) : [];
      const beatWidth = Math.max(16, b.width / 16);
      // Lift a moving edge out of the previous panel. Lanes slide along
      // pitch, pads hop in clusters, scopes curl and faders drain down.
      const old = from?.image;
      if (old) {
        for (const p of from) {
          const u = (p.x - old.ox) / old.w,
            v = (p.y - old.oy) / old.h;
          const d = Math.hypot(p.x - x, p.y - y) / distance;
          p.start = 0.025 + 0.22 * d + 0.04 * r();
          p.span = 0.19 + 0.21 * r();
          p.arc = 0;
          p.dx = (r() - 0.5) * 50;
          p.dy = -15 - r() * 50;
          if (from.kind === "piano") {
            p.dx += (u - 0.5) * 42 - 50 - 31 * Math.sin(Math.floor(v * 17) * 2.4);
            p.dy *= 0.23;
            p.arc = 8 * Math.sin(8 * u + v * 4);
          } else if (from.kind === "drums") {
            p.dy = 12 + r() * 15;
            p.arc = -(10 + 24 * r() + 14 * Math.cos(6 * Math.floor(16 * u)));
          } else if (from.kind === "synth") {
            p.arc = 26 * Math.cos(17 * u + v * 6);
            p.dx += 24 * Math.sin(v * 14);
          } else if (from.kind === "mixer") {
            p.dy = 31 + 70 * r();
            p.dx *= 0.44;
          }
        }
      }
      function retire(t) {
        if (!old || t > 0.74) return;
        if (t < 0.36) {
          ctx.globalAlpha = 0.92;
          ctx.drawImage(old.ink, old.ox, old.oy, old.w, old.h);
          const reach = distance * Math.max(0, (t - 0.016) / 0.22);
          const erase = ctx.createRadialGradient(x, y, Math.max(0, reach - distance * 0.19), x, y, reach + 1);
          erase.addColorStop(0, "#000");
          erase.addColorStop(1, "transparent");
          ctx.globalCompositeOperation = "destination-out";
          ctx.globalAlpha = 1;
          ctx.fillStyle = erase;
          ctx.fillRect(left, top, width, height);
          ctx.globalCompositeOperation = "source-over";
          ctx.fillStyle = "#fff";
        }
        for (const p of from) {
          const a = (t - p.start) / p.span;
          if (a < 0 || a >= 1) continue;
          const k = a * a * (2 - a),
            lift = Math.sin(Math.PI * a);
          ctx.globalAlpha = p.alpha * (1 - k) * Math.min(1, 7 * a) * 0.83;
          ctx.fillRect(p.x + p.dx * k, p.y + p.dy * k + p.arc * lift, 1.18, 1.18);
        }
      }
      for (const p of points) {
        const dx = p.x - x,
          dy = p.y - y,
          dist = Math.hypot(dx, dy),
          d = dist / distance;
        const range = Math.min(1, dist / 120);
        p.land = 0.31 + 0.505 * d + 0.065 * r();
        p.launch = 0.12 * r() + d * 0.076 + (old ? 0.095 : 0);
        p.dx = dx;
        p.dy = dy;
        p.u = (r() - 0.5) * 32;
        p.v = (r() - 0.5) * 32;
        p.size = 0.72 + 0.74 * r();
        p.bend = range * ((r() - 0.5) * 42);
        if (kind === "drums") {
          const group = Math.floor((p.x - b.x) / beatWidth) % 4;
          p.launch += group * 0.038;
          p.bend -= range * (25 + 11 * group);
        } else if (kind === "mixer") {
          p.bend = range * (38 + Math.max(0, b.bottom - p.y) * 0.35);
        } else if (kind === "synth") {
          const dial = dials.find(
            (a) => p.x >= a.x - 2 && p.x <= a.right + 2 && p.y >= a.y - 2 && p.y <= a.bottom + 2,
          );
          if (dial) {
            p.rx = p.x - dial.left - dial.width / 2;
            p.ry = p.y - dial.top - dial.height / 2;
          } else p.bend += range * Math.sin(dx * 0.019) * 26;
        } else if (charge) {
          p.bend = 28 * Math.sin(dx * 0.058) + p.v;
        } else if (kind === "menu") {
          p.bend += Math.sign(dy) * range * 16;
        }
      }
      const tick = (now) => {
        const t = clamp((now - start) / ms);
        if (t >= 1 || reduceMotion() || !node.isConnected || node.hidden || document.hidden) {
          finish(node);
          return;
        }
        ctx.clearRect(left, top, width, height);
        task.progress = t;
        retire(t);
        const front = ((t - 0.392) / 0.505) * distance,
          feather = Math.min(menu ? 106 : 132, (menu ? 0.195 : 0.165) * distance);
        node.style.maskImage =
          front <= -feather
            ? "linear-gradient(transparent,transparent)"
            : "radial-gradient(circle at " +
              (x - b.left) +
              "px " +
              (y - b.top) +
              "px, black " +
              Math.max(0, front - feather) +
              "px,transparent " +
              Math.max(0, front + feather) +
              "px)";
        for (const p of points) {
          if (t < p.launch || t > p.land + 0.115) continue;
          const q = clamp((t - p.launch) / (p.land - p.launch)),
            u = 1 - (1 - q) ** 2,
            curve = 4 * u * (1 - u);
          let px = x + u * p.dx + p.u * (1 - u),
            py = y + u * p.dy + p.v * (1 - u);
          if (kind === "piano") {
            // Reach the pitch first and run along the lane.
            py += (1 - u) * u * p.dy + curve * p.bend * 0.3;
          } else if (kind === "synth" && p.rx !== undefined) {
            const theta = (1 - u) * 4.6,
              cos = Math.cos(theta) - 1,
              sin = Math.sin(theta);
            px += cos * p.rx - sin * p.ry;
            py += sin * p.rx + cos * p.ry;
          } else if (charge) {
            py += p.bend * curve * Math.sin(q * 5.5 + p.dx * 0.016);
            px += curve * 9;
          } else if (kind === "menu") {
            px += curve * p.bend;
            py += curve * p.v;
          } else py += curve * p.bend;
          ctx.globalAlpha = p.alpha * (0.025 + 0.975 * u * u) * clamp((p.land + 0.115 - t) / 0.114);
          if (task.live) {
            p.lastX = px;
            p.lastY = py;
            p.visible = ctx.globalAlpha;
          }
          ctx.fillRect(px, py, p.size, p.size);
        }
        task.raf = requestAnimationFrame(tick);
      };
      tick(start);
      return;
    }
    const radius = Math.hypot(b.width, b.height);
    const length = reset
      ? 1040
      : lettering
        ? node.matches(".freshCard")
          ? 710
          : 480
        : panel
          ? 472
          : small
            ? 238
            : 342;
    // Remap the previous panel into the next one locally. Reuse outlines,
    // knobs and glyphs, keeping the travel local on tab changes.
    let origins = null;
    if (from?.length) {
      origins = new Map();
      for (const p of from) {
        const i = Math.floor(p.x / 114) + Math.floor(p.y / 94) * 1000;
        if (!origins.has(i)) origins.set(i, []);
        origins.get(i).push(p);
      }
    }
    if (reset && from?.length) {
      // Retain the full previous score, even when the empty grid has
      // fewer lit pixels. Spread the excess grains into the cleared rows.
      for (const p of from) {
        p.kick = (r() - 0.5) * 78;
        p.lift = -8 + (r() - 0.5) * 54;
        p.life = 0.31 + 0.13 * r() + (0.21 * (p.x - b.x)) / b.width;
      }
    }
    for (const p of points) {
      const u = (p.x - b.left) / b.width,
        v = (p.y - b.top) / b.height;
      if (lettering) {
        p.x -= b.left;
        p.y -= b.top;
        p.u = u;
        p.v = v;
        p.w = r();
        p.r = r();
        p.f = r();
        p.s = 0.55 + r() * 0.89;
        continue;
      }
      const d = Math.hypot(p.x - b.left, p.y - b.top) / radius;
      p.contact = reset ? 0.33 + 0.52 * u : 0.5 + 0.307 * d;
      p.land = p.contact - 0.077 * r();
      p.delay = 0.06 * r() + 0.098 * d;
      p.bend = (r() - 0.5) * (panel ? 53 : 14);
      if (reset) {
        p.delay = 0.015 + 0.11 * u + 0.08 * r();
        p.bend *= 1.42;
      }
      p.size = (0.65 + r() ** 2 * 1.14) * (panel ? 1.13 : 1);
      const near = origins?.get(Math.floor(p.x / 114) + Math.floor(p.y / 94) * 1000);
      if (near?.length) {
        const source = near[Math.floor(r() * near.length)];
        p.dx = source.x - p.x;
        p.dy = source.y - p.y;
        p.source = source.alpha;
      } else {
        const ang = r() * Math.PI * 2,
          amount = (small ? 18 : 58) * (0.35 + r());
        p.dx = amount * Math.cos(ang);
        p.dy = amount * Math.sin(ang) + amount * 0.45;
      }
    }
    const clip = (x) => Math.min(1, Math.max(0, x)),
      ease = (t) => t * t * (3 - 2 * t);
    function frame(now) {
      const t = Math.max(0, (now - start) / length);
      if (t >= 1 || reduceMotion() || !node.isConnected || node.hidden || document.hidden) {
        finish(node);
        return;
      }
      ctx.clearRect(left, top, width, height);
      if (task.backing) task.backing.style.opacity = ease(clip(t / 0.23));
      if (lettering) {
        dust.paintFormation(ctx, node, b, points, t);
        task.raf = requestAnimationFrame(frame);
        return;
      }
      const reveal = (t - 0.525) / 0.307;
      // A soft front follows the dust. The same distance function above
      // times its contact with each part of the lettering.
      let mask;
      if (reset) {
        const edge = ((t - 0.345) / 0.52) * 100;
        mask = "linear-gradient(to right,black " + (edge - 5) + "%,transparent " + (edge + 5) + "%)";
        for (const p of from || []) {
          const f = clip(t / p.life);
          if (f >= 1) continue;
          ctx.globalAlpha = p.alpha * (1 - ease(f));
          ctx.fillRect(p.x + p.kick * f, p.y + p.lift * f + f * f * 7, 1.5, 1.5);
        }
      } else if (reveal <= -0.09) mask = "linear-gradient(transparent,transparent)";
      else if (reveal > 1.09) mask = "linear-gradient(black,black)";
      else {
        const reach = reveal * radius,
          edge = Math.min(radius * 0.09, 33);
        mask =
          "radial-gradient(circle at top left,black " +
          Math.max(0, reach - edge) +
          "px,transparent " +
          Math.max(0, reach + edge) +
          "px)";
      }
      node.style.maskImage = mask;
      for (const p of points) {
        if (t > p.contact + 0.11) continue;
        const u = clip((t - p.delay) / (p.land - p.delay)),
          rem = (1 - u) ** 2 * (1 + 0.48 * u);
        const arc = p.bend * u * (1 - u) * 4;
        const x = p.x + p.dx * rem - arc * 0.37,
          y = p.y + p.dy * rem + arc;
        const fade = 1 - ease(clip((t - p.contact - 0.006) / 0.101));
        const intensity = p.source ? p.source * (1 - u) + p.alpha * u : p.alpha * clip(t * 8);
        ctx.globalAlpha = clip((0.62 + 0.38 * u) * intensity * fade);
        const size = p.size * (1.16 - 0.24 * u);
        ctx.fillRect(x - size * 0.5, y - size * 0.5, size, size);
      }
      task.raf = requestAnimationFrame(frame);
    }
    frame(start);
  }
  function unfold(node, origin) {
    form(node, null, "lettering", false, origin && { ...origin, kind: "menu" });
  }
  function capture(list, index) {
    finish(list);
    // Keep the visible menu in place until the real lettering lifts away.
    const option = list.querySelector('[data-pos="' + index + '"] span'),
      label = option.getBoundingClientRect();
    const letters = dust.stencil(option, label, true);
    // Keep the original row on screen until the first grains have crossed the menu.
    const replacement = list.cloneNode(false);
    replacement.hidden = true;
    list.after(replacement);
    list.inert = true;
    list.setAttribute("aria-hidden", "true");
    list.removeAttribute("id");
    for (const n of list.querySelectorAll("[id]")) n.removeAttribute("id");
    list.classList.add("departing");
    for (const b of list.querySelectorAll("button")) b.classList.toggle("focus", b.contains(option));
    const remove = () => list.remove();
    const fallback = setTimeout(remove, 4100);
    return {
      label,
      letters,
      remove,
      replacement,
      move(t) {
        if (!list.isConnected) return;
        option.style.opacity = Math.max(0, 1 - (t - 0.045) * 5.6);
        const u = Math.min(1, Math.max(0, (t - 0.61) / 0.26));
        list.style.opacity = 1 - u * u * (3 - 2 * u);
        if (u >= 1) {
          clearTimeout(fallback);
          remove();
        }
      },
    };
  }
  return {
    unfold,
    scatter,
    clearTrails,
    form,
    finish,
    captureInk,
    note,
    dial,
    edge,
    capture,
    hit,
    stop() {
      root.removeEventListener("scroll", clearTrails);
      for (const task of exits) {
        cancelAnimationFrame(task.id);
        task.sheet.remove();
      }
      exits.clear();
      for (const n of transitions.keys()) finish(n);
      cancelAnimationFrame(id);
      particles.length = 0;
      c.remove();
    },
  };
};
