"use strict";
// Project the live DAW geometry onto one small alpha surface. Both the
// entrance and local transitions use its pixels as their landing sites.
window.dawInk = (() => {
  const scratch = document.createElement("canvas"),
    g = scratch.getContext("2d", { willReadFrequently: true });
  const rand = Math.random,
    twopi = 2 * Math.PI;
  const box = (el) => el.getBoundingClientRect();
  function sample(panel, limit, omitNotes = false, retain = false) {
    const rect = box(panel);
    if (!rect.width || !rect.height) return [];
    const ox = Math.floor(Math.max(0, rect.left)),
      oy = Math.floor(Math.max(0, rect.top));
    const w = Math.ceil(Math.min(innerWidth, rect.right) - ox),
      h = Math.ceil(Math.min(innerHeight, rect.bottom) - oy);
    if (w <= 0 || h <= 0) return [];
    const scale = w * h < 100000 ? 1.35 : Math.min(1, Math.sqrt(1350000 / (w * h)));
    scratch.width = Math.ceil(w * scale);
    scratch.height = Math.ceil(h * scale);
    g.setTransform(scale, 0, 0, scale, -ox * scale, -oy * scale);
    g.fillStyle = g.strokeStyle = "white";
    g.lineCap = g.lineJoin = "round";
    const visible = (r) =>
      r.width && r.height && r.bottom > oy && r.top < oy + h && r.right > ox && r.left < ox + w;
    const crop = (el) => el.closest(".grid,.rulerClip,.pitchClip,.velClip,.voiceDesk,.mixer,.keys,.partList");
    const clip = (el) => {
      const parent = crop(el);
      if (!parent) return;
      const r = box(parent);
      g.beginPath();
      g.rect(r.x, r.y, r.width, r.height);
      g.clip();
    };
    function stripe(x, y, w, h, a) {
      g.globalAlpha = a;
      g.fillRect(x, y, w, h);
    }
    function arc(x, y, r, a, weight = 1, span = twopi, offset = 0) {
      g.globalAlpha = a;
      g.lineWidth = weight;
      g.beginPath();
      g.arc(x, y, r, offset, offset + span);
      g.stroke();
    }
    function typeset(style, text, r) {
      g.font = style.fontStyle + " " + style.fontWeight + " " + style.fontSize + " " + style.fontFamily;
      g.letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
      const metrics = g.measureText(text),
        base = (metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2;
      g.save();
      g.translate(
        r.x,
        r.y + r.height / 2 + (Number.isFinite(base) ? base : parseFloat(style.fontSize) * 0.3),
      );
      g.scale(r.width / Math.max(0.1, metrics.width), 1);
      g.fillText(text, 0, 0);
      g.restore();
    }
    const nested = (selector) =>
      panel.matches(selector)
        ? [panel, ...panel.querySelectorAll(selector)]
        : panel.querySelectorAll(selector);
    // Tracks, tick marks and controls use screen-space measurements, including scroll offsets.
    for (const el of nested(
      ".paper,.toneRow,.mini,.stem,.padHit,.block,.shadowNote,.playline,.dial,.meter,.channel,.miniWave i,.dot,.ivory,.sharp,.mast,.rail,#st-play,input,.freshScore,.freshActions,.partList button",
    )) {
      const r = box(el);
      if (!visible(r)) continue;
      if (omitNotes && el.matches(".block,.stem,.shadowNote,.padHit[aria-pressed=true]")) continue;
      const { x, y, width: W, height: H } = r,
        cx = x + W / 2,
        cy = y + H / 2;
      g.save();
      clip(el);
      if (el.matches(".partList button")) stripe(x, y, W, 1, 0.13);
      else if (el.matches(".paper")) {
        for (const prop of ["--step", "--quarter", "--bar"]) {
          const d = parseFloat(el.style.getPropertyValue(prop));
          if (!d) continue;
          for (let i = Math.max(0, Math.ceil((ox - x) / d)); i * d <= W && x + i * d <= ox + w; i++)
            stripe(x + i * d, y, 1, H, prop === "--step" ? 0.12 : 0.2);
        }
      } else if (el.matches(".toneRow,.mast,.rail,.freshActions"))
        stripe(x, el.matches(".toneRow,.freshActions") ? y : r.bottom - 1, W, 1, 0.19);
      else if (el.matches(".channel")) stripe(x, y, 1, H, 0.18);
      else if (el.matches(".mini")) {
        const thumb = box(el.lastElementChild);
        stripe(thumb.x, thumb.y, thumb.width, thumb.height, 0.11);
        if (!omitNotes) {
          g.globalAlpha = 0.6;
          g.drawImage(el.firstElementChild, x, y, W, H);
        }
      } else if (el.matches(".meter")) {
        for (let i = 0; i < H; i += 5) stripe(x, y + i, W, 2, 0.26);
      } else if (el.matches(".stem")) {
        const v = parseFloat(el.style.getPropertyValue("--vel")) / 100;
        stripe(cx, y + H * (1 - v), 1, v * H, 0.65);
      } else if (el.matches(".padHit")) {
        const on = el.getAttribute("aria-pressed") === "true";
        stripe(x + W * 0.06, y + H * 0.12, W * 0.88, H * 0.76, on ? 0.66 : 0.085);
      } else if (el.matches(".dial")) {
        const theta = (parseFloat(el.parentElement.style.getPropertyValue("--angle") || 0) * Math.PI) / 180;
        const a = (133 * Math.PI) / 180;
        arc(cx, cy, W * 0.48, 0.3, 2, (274 * Math.PI) / 180, a);
        arc(cx, cy, W * 0.48, 0.96, W * 0.04, theta, a);
        arc(cx, cy, W * 0.35, 0.28, 1);
        for (let i = 0; i < 40; i++) arc(cx, cy, W * 0.414, 0.5, 1.6, 0.02, a + (i * twopi) / 40);
        g.translate(cx, cy);
        g.rotate(a + theta);
        stripe(0.13 * W, -1, W * 0.18, 2, 1);
      } else if (el.matches("input[type=range]")) {
        if (!el.closest(".dial")) {
          const v = (+el.value - Number(el.min)) / (Number(el.max) - Number(el.min));
          if (el.closest(".fader")) {
            stripe(cx - 1, y, 2, H, 0.42);
            stripe(cx - 11, y + (1 - v) * (H - 13), 22, 13, 0.75);
          } else {
            stripe(x, cy - 1, W, 2, 0.5);
            arc(x + 5 + (W - 10) * v, cy, 2.6, 0.93, 4);
          }
        }
      } else if (el.matches("input[type=text]")) {
        stripe(x, r.bottom - 1, W, 1, 0.23);
        const style = getComputedStyle(el);
        const text = el.value || el.placeholder;
        g.font = style.fontSize + " " + style.fontFamily;
        g.globalAlpha = el.value ? 0.9 : 0.48;
        g.fillText(text, x, cy + 5, W);
      } else if (el.matches("input[type=number]")) {
        g.globalAlpha = 0.86;
        typeset(getComputedStyle(el), el.value, r);
      } else if (el.id === "st-play") {
        // The play symbol is black ink cut out of a white button.
        g.globalAlpha = 0.52;
        g.beginPath();
        g.arc(cx, cy, Math.min(W, H) * 0.5, 0, twopi);
        g.fill();
      } else if (el.matches(".dot")) stripe(x, y, W, H, +getComputedStyle(el).opacity);
      else if (el.matches(".sharp")) {
        g.clearRect(x, y, W, H);
        stripe(x, r.bottom - 2, W, 1, 0.48);
      } else if (el.matches(".freshScore")) {
        g.globalAlpha = 0.95;
        g.drawImage(el, x, y, W, H);
      } else stripe(x, y, W, H, el.matches(".ivory") ? 0.105 : el.matches(".shadowNote") ? 0.14 : 0.8);
      g.restore();
    }
    // Ink paths include the oscilloscope, chevrons and tool glyphs. Sampling
    // the real SVG avoids clouds around the empty bounds of small buttons.
    for (const path of nested("svg path")) {
      const d = path.getAttribute("d");
      if (!d) continue;
      const mat = path.getScreenCTM();
      if (!mat || !visible(box(path.ownerSVGElement))) continue;
      g.save();
      clip(path);
      const cs = getComputedStyle(path);
      g.globalAlpha = path.closest(".scope>svg") && !path.matches(":last-child") ? 0.36 : 0.93;
      g.lineWidth = parseFloat(cs.strokeWidth) || 1.5;
      if (path.closest("#st-play")) {
        g.globalCompositeOperation = "destination-out";
        g.globalAlpha = 1;
      }
      const shape = new Path2D();
      shape.addPath(new Path2D(d), mat);
      g.stroke(shape);
      if (cs.fill !== "none") g.fill(shape);
      g.restore();
    }
    // The small strawberry reuses an SVG symbol. Its paths live outside
    // the panel, so trace them through the rendered instance's transform.
    for (const use of nested('.maker use[href="#fruit"]')) {
      const mat = use.getScreenCTM();
      if (!mat || !visible(box(use.ownerSVGElement))) continue;
      g.save();
      g.transform(mat.a, mat.b, mat.c, mat.d, mat.e, mat.f);
      g.globalAlpha = 0.7;
      for (const path of document.querySelectorAll("#fruit path")) {
        const shape = new Path2D(path.getAttribute("d"));
        g.lineWidth = Number(path.getAttribute("stroke-width")) || 1;
        if (path.getAttribute("fill") !== "none") g.fill(shape);
        g.stroke(shape);
      }
      g.restore();
    }
    const walker = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT),
      range = document.createRange();
    let node;
    while ((node = walker.nextNode())) {
      const el = node.parentElement;
      if (!node.data.trim() || el.closest("svg,[hidden],.hint:not(.up)") || !visible(box(el))) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || +cs.opacity === 0) continue;
      g.save();
      clip(el);
      g.globalAlpha = el.closest(".ivory") ? 0.34 : el.closest(".inactive") ? 0.3 : 0.98;
      for (const m of node.data.matchAll(/\S+/gu)) {
        range.setStart(node, m.index);
        range.setEnd(node, m.index + m[0].length);
        const r = range.getBoundingClientRect();
        if (!visible(r)) continue;
        typeset(cs, cs.textTransform === "uppercase" ? m[0].toUpperCase() : m[0], r);
      }
      g.restore();
    }
    const cw = scratch.width,
      data = g.getImageData(0, 0, cw, scratch.height).data;
    const points = [];
    let seen = 0;
    for (let k = 3; k < data.length; k += 4) {
      if (!data[k] || data[k] < rand() * 224) continue;
      const j = seen < limit ? seen : Math.floor(rand() * (seen + 1));
      seen++;
      if (j >= limit) continue;
      const i = k >> 2;
      points[j] = {
        x: ox + ((i % cw) + rand()) / scale,
        y: oy + (((i / cw) | 0) + rand()) / scale,
        alpha: 0.25 + (0.75 * data[k]) / 255,
      };
    }
    if (retain && points.length) {
      // Preserve the last visible ink for the travelling erosion edge.
      const ink = document.createElement("canvas");
      ink.width = cw;
      ink.height = scratch.height;
      ink.getContext("2d").drawImage(scratch, 0, 0);
      points.image = { ink, ox, oy, w, h };
    }
    return points;
  }
  return { sample };
})();
