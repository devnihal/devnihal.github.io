"use strict";
// Keep semantic text as the permanent layer. Only the fragments in motion get drawn.
const dust = (() => {
  const layer = document.createElement("canvas"),
    ctx = layer.getContext("2d");
  layer.id = "grains";
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer);
  const stamp = document.createElement("canvas"),
    ink = stamp.getContext("2d", { willReadFrequently: true });
  const cache = new WeakMap(),
    active = new Set(),
    puffs = [];
  const rand = Math.random,
    clamp = (x) => Math.max(0, Math.min(x, 1)),
    ease = (t) => 1 - (1 - t) ** 3;
  const fontReady = Promise.all([
    document.fonts.load("64px Silk"),
    document.fonts.load("italic 64px Silk"),
    document.fonts.load("16px Plain"),
  ]).catch(() => {});
  let raf,
    ratio = 1,
    key = 0,
    sparkAt = 0;
  const cap = () => (innerWidth < 760 ? 2400 : 5300);
  function fit() {
    key++;
    ratio = Math.min(devicePixelRatio || 1, 1.5);
    layer.width = Math.round(innerWidth * ratio);
    layer.height = Math.round(innerHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    active.forEach(drop);
  }
  function drop(job) {
    if (job.node._grains === job) {
      job.node.style.removeProperty("mask-image");
      job.node.style.removeProperty("-webkit-mask-image");
      if (job.kind === "morph") job.node.style.removeProperty("opacity");
      delete job.node._grains;
    }
    job.mask?.remove();
    active.delete(job);
  }
  addEventListener("resize", fit);
  fit();
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    active.forEach(drop);
    for (const el of pull.keys()) {
      el.style.removeProperty("translate");
      el.classList.remove("magnetic");
    }
    pull.clear();
    puffs.length = 0;
    ctx.clearRect(0, 0, layer.width / ratio, layer.height / ratio);
  }
  motion.addEventListener("change", () => {
    if (reduceMotion()) stop();
  });
  function grain() {
    if (!CSS.supports("background-clip", "text") && !CSS.supports("-webkit-background-clip", "text")) return;
    const tile = document.createElement("canvas"),
      g = tile.getContext("2d");
    tile.width = tile.height = 180;
    g.fillStyle = "#faf9f7";
    g.fillRect(0, 0, 180, 180);
    g.fillStyle = "#181818";
    for (let i = 0; i < 5900; i++) {
      g.globalAlpha = rand() * 0.72;
      const size = 0.5 + rand() * 1.5;
      g.fillRect(rand() * 180, rand() * 180, size, size);
    }
    document.documentElement.style.setProperty("--grain", "url(" + tile.toDataURL() + ")");
    document.documentElement.classList.add("grain");
  }
  grain();
  function wake() {
    if (!raf && !reduceMotion()) raf = requestAnimationFrame(frame);
  }
  // Stamp the actual SVG outlines beside the glyphs. One stencil and
  // mask across each link keep its icon, label and underline together.
  function stampIcons(el, box, pad) {
    for (const svg of $$("svg", el)) {
      const ref = svg.querySelector("use")?.getAttribute("href");
      if (!ref?.startsWith("#")) continue;
      const symbol = document.getElementById(ref.slice(1));
      const view = symbol?.viewBox?.baseVal;
      const r = svg.getBoundingClientRect();
      const style = getComputedStyle(svg);
      if (!view?.width || !r.width || !r.height || style.opacity === "0") continue;
      const zoom = Math.min(r.width / view.width, r.height / view.height);
      ink.save();
      ink.translate(pad + r.left - box.left + r.width / 2, pad + r.top - box.top + r.height / 2);
      ink.scale(zoom, zoom);
      ink.translate(-view.x - view.width / 2, -view.y - view.height / 2);
      ink.lineCap = "round";
      ink.lineJoin = "round";
      ink.strokeStyle = "#fff";
      for (const piece of $$("path,rect", symbol)) {
        const src = piece.getAttribute("d");
        const shape = new Path2D(src || "");
        if (piece.localName === "rect") {
          const { x, y, width, height, rx } = piece;
          if (shape.roundRect)
            shape.roundRect(
              x.baseVal.value,
              y.baseVal.value,
              width.baseVal.value,
              height.baseVal.value,
              rx.baseVal.value,
            );
          else shape.rect(x.baseVal.value, y.baseVal.value, width.baseVal.value, height.baseVal.value);
        }
        const stroke = piece.closest("[stroke-width]");
        ink.lineWidth = parseFloat(stroke?.getAttribute("stroke-width") || style.strokeWidth) || 1.55;
        ink.stroke(shape);
      }
      ink.restore();
    }
  }
  // Measure words from the actual browser layout, including line wraps and italic runs.
  function stencil(el, box, launch = false) {
    const prev = cache.get(el);
    if (
      !launch &&
      prev &&
      prev.key === key &&
      prev.str === el.textContent &&
      Math.abs(prev.width - box.width) < 1
    )
      return prev.points;
    const big = el.matches("h1>span,h1>em,h2,.email,.addressLine"),
      pad = 18;
    const scale = launch ? (big ? 1.17 : 1.35) : big ? 1.05 : 1;
    stamp.width = Math.ceil((box.width + pad * 2) * scale);
    stamp.height = Math.ceil((box.height + pad * 2) * scale);
    ink.scale(scale, scale);
    ink.fillStyle = "#fff";
    ink.textBaseline = "alphabetic";
    let walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT),
      node,
      range = document.createRange();
    while ((node = walker.nextNode())) {
      let cs = getComputedStyle(node.parentElement);
      if (node.parentElement.closest("svg,.sr") || !node.data.trim()) continue;
      ink.font = cs.fontStyle + " " + cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
      ink.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
      let m = ink.measureText("Mg"),
        base = (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
      if (!Number.isFinite(base)) base = parseFloat(cs.fontSize) * 0.3;
      for (let match of node.data.matchAll(/\S+/gu)) {
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        let r = range.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        const actual = ink.measureText(match[0]).width;
        ink.save();
        ink.translate(r.left - box.left + pad, r.top - box.top + pad + r.height / 2 + base);
        ink.scale(r.width / Math.max(0.1, actual), 1);
        ink.fillText(match[0], 0, 0);
        ink.restore();
      }
    }
    if (el.matches(".sectionLink,.addressLine,.launch")) stampIcons(el, box, pad);
    const data = ink.getImageData(0, 0, stamp.width, stamp.height).data;
    const points = [],
      limit = launch
        ? big
          ? cap()
          : el.matches(".role")
            ? 2400
            : 960
        : big
          ? cap()
          : Math.min(3500, Math.max(260, box.width * box.height * 0.095) | 0);
    let seen = 0;
    for (let k = 3; k < data.length; k += 4)
      if (data[k] > rand() * 232) {
        const pick = seen < limit ? seen : Math.floor(rand() * (seen + 1));
        seen++;
        if (pick >= limit) continue;
        const pixel = k >> 2;
        let x = ((pixel % stamp.width) + rand()) / scale - pad,
          y = (Math.floor(pixel / stamp.width) + rand()) / scale - pad;
        points[pick] = {
          x,
          y,
          u: x / box.width,
          v: y / box.height,
          w: rand(),
          r: rand(),
          f: rand(),
          s: 0.55 + rand() * (big ? 1.34 : 0.87),
        };
      }
    if (!launch) cache.set(el, { points, width: box.width, str: el.textContent, key });
    return points;
  }
  function start(node, kind, ms, delay = 0) {
    if (reduceMotion() || !node?.isConnected || !node.textContent.trim()) return;
    const box = node.getBoundingClientRect();
    if (
      box.width < 5 ||
      box.height < 6 ||
      box.bottom < 0 ||
      box.top > innerHeight ||
      box.width * box.height > 1500000
    )
      return;
    const pts = stencil(node, box);
    if (!pts.length) return;
    if (node._grains) drop(node._grains);
    const job = { node, kind, points: pts, box, stamp: performance.now() + delay, ms };
    // Begin at the centre of the actual label. Icons on either side
    // resolve with the final few letters, even for short mobile labels.
    if (kind !== "touch" && node.matches(".sectionLink,.launch")) {
      const label = $("span", node).getBoundingClientRect();
      job.pivot = clamp((label.left + label.width / 2 - box.left) / box.width);
    }
    if (kind === "touch") initBrush(job);
    if (kind === "in") node.style.maskImage = "linear-gradient(transparent,transparent)";
    active.add(job);
    node._grains = job;
    wake();
    return job;
  }
  // Sample a caption in page space. Equal particle counts let a short name turn
  // into a long one (or a wrapped name) without introducing a second cloud.
  function lettering(node, n) {
    const rect = node.getBoundingClientRect();
    if (!rect.width || !rect.height) return [];
    const dots = stencil(node, rect, true);
    if (!dots.length) return [];
    // Preserve the overall reading order, but interleave adjacent strokes.
    dots.sort((a, b) => a.x + a.w * 9 - b.x - b.w * 9);
    return Array.from({ length: n }, (_, i) => {
      const p = dots[Math.min(dots.length - 1, Math.floor(((i + rand()) * dots.length) / n))];
      return {
        x: rect.left + p.x,
        y: rect.top + p.y,
        weight: Math.min(0.95, 0.24 + (dots.length / n) * 0.62),
      };
    });
  }
  function changeGroup(changes, direction = 1) {
    const list = changes.filter(([node, text]) => node && node.textContent !== text);
    if (!list.length) return;
    const rows = list.map(([node, text]) => {
      const old = node._grains;
      const small = node.matches("small,.actionText");
      const count = small ? 420 : innerWidth < 760 ? 850 : 1300;
      const from =
        reduceMotion() || !node.textContent
          ? []
          : old?.kind === "morph"
            ? old.grains.map((p) => ({ x: p.x, y: p.y, weight: p.weight }))
            : lettering(node, count);
      if (old) drop(old);
      return { node, text, small, from };
    });
    // Measure both lines first, then let the new title reflow and measure again.
    for (const row of rows) row.node.textContent = row.text;
    const stamp = performance.now();
    for (const { node, from, small } of rows) {
      if (!from.length) continue;
      const dest = lettering(node, from.length);
      if (!dest.length) continue;
      const reach = small ? 14 : Math.min(52, innerWidth * 0.087);
      const grains = from.map(({ x, y, weight }, i) => {
        const end = dest[i],
          u = i / from.length;
        const wave = Math.sin(u * 5.5) * 0.41;
        return {
          x,
          y,
          weight,
          x0: x,
          y0: y,
          w0: weight,
          end,
          stagger: 0.16 * (direction > 0 ? u : 1 - u) + rand() * 0.095,
          side: direction * reach * (0.44 + (rand() - 0.5) * 1.85),
          lift: reach * (wave + rand() * 1.68 - 1.05),
          seed: rand() * Math.PI * 2,
          r: small ? 0.58 + rand() * 0.65 : 0.71 + rand() * 0.82,
        };
      });
      const job = { node, kind: "morph", grains, stamp, ms: node.matches(".actionText") ? 515 : 886 };
      node.style.opacity = "0";
      node._grains = job;
      active.add(job);
    }
    if (active.size) wake();
  }
  function change(node, text, direction = 1) {
    changeGroup([[node, text]], direction);
  }
  function morph(job, ms) {
    const t = clamp((ms - job.stamp) / job.ms);
    if (t >= 1 || !job.node.isConnected) {
      drop(job);
      return;
    }
    const amount = clamp((t - 0.83) / 0.17);
    const reveal = amount * amount * (3 - 2 * amount);
    job.node.style.opacity = String(reveal);
    for (const p of job.grains) {
      const phase = clamp((t - p.stagger) / 0.72);
      const f = phase * phase * (3 - 2 * phase);
      const curl = Math.sin(Math.PI * phase);
      const eddy = (0.82 + 0.18 * Math.cos(p.seed + phase * 5)) * curl;
      p.x = p.x0 + (p.end.x - p.x0) * f + eddy * (p.side + Math.cos(p.seed + phase * 6) * 6);
      p.y = p.y0 + (p.end.y - p.y0) * f + eddy * (p.lift + Math.sin(p.seed + phase * 5) * 6);
      p.weight = p.w0 + (p.end.weight - p.w0) * f;
      ctx.globalAlpha = (1 - reveal) * p.weight * (1 - 0.21 * curl);
      ctx.fillRect(p.x - p.r * 0.5, p.y - p.r * 0.5, p.r, p.r);
    }
  }
  function settle(root, exit = false) {
    if (reduceMotion()) return;
    const nodes = $$(
      "h1>span,h1>em,h2:not(.sr),.role,.narrative p,.bio p,.launch,.orbName,.orbit small,.addressLine,.sectionLink,.workTitle,.artName,.viewArt small",
      root,
    );
    const reveal = () =>
      nodes.forEach((n, i) => {
        n.style.removeProperty("visibility");
        const delay = exit ? 0 : n.closest(".home") ? [0, 180, 310, 450, 510][i] || 0 : Math.min(i * 78, 320);
        start(
          n,
          exit ? "out" : "in",
          exit ? 715 : n.matches(".hello") ? 980 : n.matches("h1>span,h1>em,h2,.orbName") ? 1350 : 1020,
          delay,
        );
      });
    if (exit) reveal();
    else {
      nodes.forEach((n) => (n.style.visibility = "hidden"));
      Promise.race([fontReady, new Promise((resolve) => setTimeout(resolve, 480))])
        .then(() => {
          if (root.isConnected) reveal();
        })
        .catch(() => nodes.forEach((n) => n.style.removeProperty("visibility")));
    }
  }
  // The original text remains selectable. Each group of dislodged grains punches
  // a clear hole in the actual glyph at the place where it started.
  const svgNS = "http://www.w3.org/2000/svg";
  let maskID = 0;
  function initBrush(a) {
    const el = a.node;
    a.big = el.matches("h1>span:not(.hello),h1>em,h2,.orbName");
    a.link = el.matches("a,button, .actionText, .artName, .windCue span");
    const mask = document.createElementNS(svgNS, "mask");
    mask.id = "erosion" + ++maskID;
    mask.setAttribute("maskUnits", "objectBoundingBox");
    mask.setAttribute("maskContentUnits", "objectBoundingBox");
    mask.setAttribute("width", "1");
    mask.setAttribute("height", "1");
    mask.setAttribute("x", "0");
    mask.setAttribute("y", "0");
    mask.setAttribute("mask-type", "luminance");
    const solid = document.createElementNS(svgNS, "rect");
    solid.setAttribute("width", "1");
    solid.setAttribute("height", "1");
    solid.setAttribute("fill", "white");
    const cut = document.createElementNS(svgNS, "path");
    cut.setAttribute("fill", "black");
    mask.append(solid, cut);
    $(".defs defs").append(mask);
    el.style.maskImage = 'url("#' + mask.id + '")';
    const pitch = a.big ? 3.6 : 2.2;
    const cells = new Map();
    a.field = a.points.map((p) => {
      const key = Math.floor(p.x / pitch) + "," + Math.floor(p.y / pitch);
      let cell = cells.get(key);
      if (!cell) {
        cell = { x: p.x, y: p.y, r: 0, spread: pitch * (0.93 + rand() * 0.53) };
        cells.set(key, cell);
      }
      return { ...p, dx: 0, dy: 0, vx: 0, vy: 0, cell };
    });
    Object.assign(a, { mask, cut, cells, prev: performance.now(), lastMove: performance.now() });
  }
  function scatter(a, ms, w) {
    const dt = Math.min(0.05, Math.max(0.002, (ms - a.prev) * 0.001));
    a.prev = ms;
    const box = a.node.getBoundingClientRect(),
      bx = box.left,
      by = box.top;
    if (!box.width || !box.height) {
      drop(a);
      return;
    }
    const over = w.inside && w.x >= bx - 4 && w.x <= box.right + 4 && w.y >= by - 5 && w.y <= box.bottom + 5;
    if (over) a.lastMove = ms;
    // Let a small label become easy to read again during a long hover.
    const held = a.link && !w.press ? clamp((ms - w.at - 360) / 750) : 0;
    const r =
      (a.big ? Math.min(68, innerWidth * 0.1, box.height * 0.54) : a.link ? 10 : 18) *
      (w.press ? 1.33 : 1) *
      (1 - 0.82 * held);
    const wind = over ? w : { ...w, inside: false };
    const t = ms * 0.001;
    let moving = 0;
    for (const p of a.field) {
      const x = bx + p.x,
        y = by + p.y;
      windField.displace(p, x, y, r, dt, t, wind, true);
      const d2 = p.dx * p.dx + p.dy * p.dy;
      if (d2 < 0.13) continue;
      const loose = clamp((Math.sqrt(d2) - 0.35) / (a.big ? 7 : 4));
      p.cell.r = Math.max(p.cell.r, loose);
      moving++;
      const flick = 0.83 + 0.17 * Math.sin(p.w * 48 + t * 5.4);
      ctx.globalAlpha = loose * (0.44 + p.f * 0.48) * flick;
      const s = p.s * (a.big ? 1.07 : 1.18);
      ctx.fillRect(x + p.dx - s / 2, y + p.dy - s / 2, s, s);
    }
    let path = "";
    for (const cell of a.cells.values()) {
      if (cell.r < 0.02) {
        cell.r = 0;
        continue;
      }
      const r = Math.round(cell.r * cell.spread * 10) / 10;
      if (r > 0.2)
        path +=
          "M" +
          Math.round(cell.x - r) +
          " " +
          Math.round(cell.y) +
          "a" +
          r +
          " " +
          r +
          " 0 1 0 " +
          2 * r +
          " 0a" +
          r +
          " " +
          r +
          " 0 1 0 " +
          -2 * r +
          " 0z";
      cell.r = 0;
    }
    if (a.width !== box.width || a.height !== box.height) {
      a.width = box.width;
      a.height = box.height;
      a.cut.setAttribute("transform", "scale(" + 1 / box.width + " " + 1 / box.height + ")");
    }
    if (path !== a.path) {
      a.cut.setAttribute("d", path);
      a.path = path;
    }
    if (!over && (!moving || ms - a.lastMove > 1650)) drop(a);
  }
  const pull = new Map();
  function magnet(el) {
    if (!el || pull.has(el)) return;
    pull.set(el, { x: 0, y: 0, vx: 0, vy: 0, last: performance.now() });
    el.classList.add("magnetic");
  }
  function moveLinks(ms, wind) {
    for (const [el, s] of pull) {
      const b = el.getBoundingClientRect();
      const dx = wind.x - (b.left + b.width / 2 - s.x),
        dy = wind.y - (b.top + b.height / 2 - s.y);
      const d = Math.min(0.042, Math.max(0.002, (ms - s.last) / 1000));
      s.last = ms;
      const hover =
        el.isConnected && wind.inside && Math.abs(dx) < b.width / 2 + 14 && Math.abs(dy) < b.height / 2 + 14;
      const x = hover ? Math.tanh(dx / 35) * 6 : 0,
        y = hover ? Math.tanh(dy / 18) * 4 : 0;
      s.vx = (s.vx + (x - s.x) * 235 * d) / (1 + 21 * d);
      s.vy = (s.vy + (y - s.y) * 235 * d) / (1 + 21 * d);
      s.x += s.vx * d;
      s.y += s.vy * d;
      el.style.translate = s.x.toFixed(2) + "px " + s.y.toFixed(2) + "px";
      if (!hover && Math.abs(s.x) + Math.abs(s.y) < 0.04) {
        el.style.removeProperty("translate");
        el.classList.remove("magnetic");
        pull.delete(el);
      }
    }
  }

  // The DAW uses the same trajectory and arrival mask as the portfolio.
  // Its sampler supplies glyphs, control outlines and the score preview.
  function paintFormation(ctx, node, box, points, progress, exit = false, pivot) {
    const mix = exit ? 1 - progress : progress;
    const lead = mix * 1.64 - 0.31;
    const bx = box.left,
      by = box.top,
      bw = box.width,
      bh = box.height;
    if (pivot > 0 && pivot < 1) {
      const outer = clamp(lead + 0.035);
      const inner = clamp(lead - 0.18);
      const mid = "rgba(0,0,0," + clamp((lead + 0.035) / 0.215) + ")";
      const fromLeft = (v) => 100 * pivot * (1 - v) + "%";
      const fromRight = (v) => 100 * (pivot + (1 - pivot) * v) + "%";
      node.style.maskImage = `linear-gradient(90deg, transparent ${fromLeft(outer)}, ${mid} ${fromLeft(inner)}, ${mid} ${fromRight(inner)}, transparent ${fromRight(outer)})`;
    } else {
      node.style.maskImage = `linear-gradient(100deg, black ${(lead - 0.18) * 100}%, transparent ${(lead + 0.035) * 100}%)`;
    }
    for (let p of points) {
      let x = p.x,
        y = p.y;
      const distance =
        pivot > 0 && pivot < 1
          ? Math.abs(p.u - pivot) / (p.u < pivot ? pivot : 1 - pivot)
          : p.u * 0.88 + p.v * 0.12;
      const d = lead - distance + (p.w - 0.5) * 0.21;
      if (d > 0.2 || d < -0.94) continue;
      const drift = clamp(0.07 - d);
      const flight = drift * drift * (2.2 - drift);
      const wind = exit ? -1 : 1;
      x += wind * flight * ((bw * 0.68 + 50) * p.f + 24) + drift * (p.w - 0.5) * 35;
      y +=
        flight * (p.r - 0.55) * Math.min(350, bh * 1.18 + 125) +
        Math.sin(6 * drift + 5 * p.r) * drift * 30 -
        33 * flight;
      const alpha =
        clamp(1 - drift * 0.98) *
        clamp((0.2 - d) * 5.6) *
        (0.48 + 0.76 * p.f) *
        clamp(mix * 5) *
        clamp((1 - mix) * 5);
      ctx.globalAlpha = Math.min(1, alpha * (p.alpha ?? 1));
      ctx.fillRect(bx + x, by + y, p.s, p.s);
    }
  }
  function frame(ms) {
    raf = 0;
    ctx.clearRect(0, 0, layer.width / ratio, layer.height / ratio);
    ctx.fillStyle = "#f8f8f8";
    if (reduceMotion()) {
      active.forEach(drop);
      puffs.length = 0;
      return;
    }
    const wind = windField.read(ms);
    moveLinks(ms, wind);
    for (const a of active) {
      if (a.kind === "morph") {
        morph(a, ms);
        continue;
      }
      if (a.kind === "touch") {
        if (!a.node.isConnected) drop(a);
        else scatter(a, ms, wind);
        continue;
      }
      const { node, kind, points, stamp, box } = a,
        progress = clamp((ms - stamp) / a.ms),
        exit = kind === "out";
      if (ms < stamp) continue;
      if (progress >= 1 || (!node.isConnected && !exit)) {
        drop(a);
        continue;
      }
      paintFormation(ctx, node, box, points, progress, exit, a.pivot);
    }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i],
        t = clamp((ms - p.born) / p.life);
      if (t >= 1) {
        puffs.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = p.a * (1 - t);
      const f = ease(t);
      const curl = Math.sin(t * Math.PI) * 9;
      ctx.fillRect(
        p.x + f * p.dx + Math.sin(p.phase + t * 5) * curl,
        p.y + f * p.dy - 24 * t * t + Math.cos(p.phase + t * 3) * curl,
        p.r,
        p.r,
      );
    }
    ctx.globalAlpha = 1;
    if (active.size || puffs.length || pull.size) wake();
  }
  function brush(e) {
    if (
      reduceMotion() ||
      document.body.classList.contains("opening") ||
      document.body.classList.contains("inStudio") ||
      e.target.closest(".starboard, .brand, .berryLink")
    )
      return;
    const x = e.clientX,
      y = e.clientY,
      t = performance.now(),
      press = e.type === "pointerdown";
    const el = e.target.closest(
      "h1>span,h1>em,h2,.narrative p,.role,.bio p,.launch,.email,.orbName,.artName,nav a,.actionText,.windCue,.railEnd,.orbit small,#local,#sound,#prev,#next",
    );
    const interactive = e.target.closest(
      "nav a,.sectionLink,.social a,#sound,#still,.launch,.railEnd,.windCue,#prev,#next,.menu,.email",
    );
    // Hover cannot replace an entrance halfway through its reveal.
    const group = e.target.closest(".sectionLink,.addressLine,.launch");
    if (group?._grains && group._grains.kind !== "touch") return;
    if (interactive && e.pointerType !== "touch") magnet(interactive);
    if (el && !el.closest(".printRail") && !el._grains) start(el, "touch", 1400);
    if (t - sparkAt < 14 && !press) {
      wake();
      return;
    }
    sparkAt = t;
    const b = windField.brush;
    const distance = Math.min(1, Math.hypot(b.vx, b.vy) / 880);
    const qty = press ? 24 : el || interactive ? 4 + Math.floor(6 * distance) : 2;
    for (let i = 0; i < qty && puffs.length < 250; i++) {
      const angle = rand() * 6.283;
      const impulse = (press ? 104 : el || interactive ? 39 : 21) * (0.3 + rand() * 0.7);
      puffs.push({
        x,
        y,
        born: t,
        life: 510 + rand() * 750,
        dx: Math.cos(angle) * impulse + b.vx * 0.035,
        dy: Math.sin(angle) * impulse + b.vy * 0.035,
        r: 0.38 + rand() * 1.24,
        a: rand() * (el || interactive || press ? 0.93 : 0.5),
        phase: angle,
      });
    }
    wake();
  }
  addEventListener("pointermove", brush, { passive: true });
  addEventListener("pointerdown", brush, { passive: true });
  return { settle, start, stop, stencil, change, changeGroup, paintFormation };
})();
