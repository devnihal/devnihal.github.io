"use strict";
window.buildInstrument = function (root, exit, instrumentContext) {
  const I = window.Instrument,
    { clamp } = I;
  const $ = (s) => root.querySelector(s),
    all = (s) => [...root.querySelectorAll(s)];
  const life = new AbortController();
  const on = (el, type, cb, options = {}) =>
    el.addEventListener(type, cb, { signal: life.signal, ...options });
  const paths = {
    import: "M12 15V3M7 8L12 3L17 8M4 16V21H20V16",
    check: "M4 12L10 18L21 6",
    library: "M4 4V20M9 4V20M13 5L16 4L21 19L18 20Z",
    exit: "M5 5L19 19M19 5L5 19",
    play: "M6 4L20 12L6 20Z",
    pause: "M6 4H10V20H6ZM14 4H18V20H14Z",
    stop: "M5 5H19V19H5Z",
    rec: "M19 12a7 7 0 1 1-14 0a7 7 0 1 1 14 0",
    loop: "M4 11V9Q4 5 8 5H18L15 2M18 5L15 8M20 13V15Q20 19 16 19H6L9 22M6 19L9 16",
    undo: "M4 10H14A6 6 0 0 1 14 22M9 4L3.5 10L9 15",
    redo: "M20 10H10A6 6 0 0 0 10 22M15 4L20.5 10L15 15",
    save: "M4 3H16L21 8V21H4ZM8 3V10H16V3M8 21V15H17V21",
    export: "M12 3V15M7 10L12 15L17 10M4 16V21H20V16",
    down: "M6 9L12 15L18 9",
    up: "M6 15L12 9L18 15",
    prev: "M15 5L8 12L15 19",
    next: "M9 5L16 12L9 19",
    piano: "M3 5H10V8H3ZM13 5H21V8H13ZM7 11H16V14H7ZM3 17H9V20H3ZM12 17H18V20H12Z",
    drum: "M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z",
    synth: "M2 12H5L8 4L12 20L16 6L19 12H22",
    mix: "M5 3V7M5 12V21M3 7H7V12H3ZM12 3V13M12 18V21M10 13H14V18H10ZM19 3V6M19 11V21M17 6H21V11H17Z",
    vol: "M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19",
    minus: "M5 12H19",
    plus: "M5 12H19M12 5V19",
    trash: "M3 6H21M10 3H14M6 6L7 21H17L18 6M10 10V17M14 10V17",
    cut: "M4 17L15 4L21 9L11 20H7ZM9 11L15 16M11 20H21",
    pen: "M4 16L16 4L20 8L8 20H4ZM14 6L18 10",
    copy: "M8 8H20V21H8ZM4 16V4H16",
    blade: "M2 20L4 14L14 4L20 2L22 4L20 10L10 20L4 22ZM5 13L11 19M13 5L19 11M10 14L14 10",
    brush: "M9 14C7 12 6 16 5 18Q4 20 2 20C9 22 12 18 9 14ZM9 13C10 10 19 1 21 3C23 5 14 15 11 15Z",
    select: "M4 8V4H8M11 4H14M17 4H20V8M4 11V14M4 17V20H8M20 11V14M10 10L15 22L17 17L22 15Z",
    layer: "M2 8L12 3L22 8L12 13ZM2 12L12 17L22 12M2 16L12 21L22 16",
    ghost: "M12 4A8 8 0 1 0 12 20A8 8 0 1 0 12 4M12 4C3 7 3 17 12 20M12 4C21 7 21 17 12 20",
    follow: "M12 2V22M4 7V17M20 7V17M9 12H2M15 12H22",
    metro: "M4 21H20L15 3H9ZM10 17L20 5M7 17H17",
    more: "M4 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M18 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0",
    exitMark: "M21 12H3M10 5l-7 7 7 7",
    help: "M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M9 9C9 4 17 5 15 10C14 12 12 11 12 14M12 17V17.3",
  };
  const glyph = (name) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[name] + '"/></svg>';
  const btn = (id, label, icon, txt = "") =>
    '<button type="button" data-hit id="st-' +
    id +
    '" data-tip="' +
    label +
    '" aria-label="' +
    label +
    '">' +
    (icon ? glyph(icon) : "") +
    (txt ? "<span>" + txt + "</span>" : "") +
    "</button>";
  const choices = {
    song: [
      ["0", "Learner V2"],
      ["1", "Feel"],
      ["2", "Start fresh"],
    ],
  };
  const select = (id, label, options, v) => {
    const list = (choices[id] = options.map((a) => (Array.isArray(a) ? [String(a[0]), a[1]] : [a, a])));
    return (
      '<button data-choice="' +
      id +
      '" class="sel" data-hit id="st-' +
      id +
      '" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-label="' +
      label +
      '" value="' +
      v +
      '"><span>' +
      list.find((a) => a[0] === String(v))[1] +
      "</span>" +
      glyph("down") +
      "</button>"
    );
  };
  const el = (id) => $("#st-" + id),
    click = (id, fn) => (el(id).onclick = fn),
    change = (id, fn) => (el(id).onchange = (e) => fn(e.target.value));
  const pressed = (id, v) => {
    const node = el(id);
    if (!node) return;
    const changed = node.hasAttribute("aria-pressed") && node.getAttribute("aria-pressed") !== String(v);
    node.setAttribute("aria-pressed", String(v));
    if (ready && changed && v && !node.closest(".editor,.editmode")) fx.form(node, null, "detail");
  };
  const range = (id, name, v, min, max, step = 1) =>
    '<input type="range" id="st-' +
    id +
    '" aria-label="' +
    name +
    '" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    step +
    '" value="' +
    v +
    '" data-tip="' +
    name +
    '">';
  const note = (p) => "C C♯ D D♯ E F F♯ G G♯ A A♯ B".split(" ")[p % 12] + (Math.floor(p / 12) - 1);
  const black = (p) => [1, 3, 6, 8, 10].includes(p % 12);
  const storage = "nihal.studio.1",
    pad = (n) => String(n).padStart(2, "0");
  const read = (k) => {
    try {
      return JSON.parse(localStorage.getItem(storage + k));
    } catch {
      return null;
    }
  };
  function valid(x) {
    try {
      I.normalize(x);
      return true;
    } catch {
      return false;
    }
  }
  let s = I.song(2),
    lastDraft = read("draft");
  let tab = 0,
    oct = s.id === 1 || root.clientWidth <= 740 ? 4 : 3,
    snap = 1,
    stepSize = 2,
    focusKey = 0;
  let playing = false,
    record = false,
    loop = true,
    origin = 0,
    head = 0,
    scheduled = 0,
    timer,
    ctx,
    rack,
    drawID,
    disposed = false,
    ready = false;
  let undo = [],
    redo = [],
    pressedKeys = new Map(),
    saved = read("saved"),
    dirty = false;
  const mobile = () => root.clientWidth <= 740;

  const total = () => 16 * s.bars,
    active = () => s.layers[s.active],
    notes = () => active().notes,
    clone = (x) => JSON.parse(JSON.stringify(x));
  let selectedSet = new Set(),
    clipboard = [],
    onion = true,
    tool = "draw",
    follow = true,
    metro = false,
    countIn = false,
    rangeStart = 0,
    rangeEnd = 0,
    synthTab = 0;
  let viewStart = 0,
    viewPitch = 60,
    zoom = 1,
    octHeight = 19,
    viewport = null;
  root.innerHTML = `
 <div class="desk">
   <div class="mast">
     ${btn("exit", "Return to After hours", "exitMark", "After hours")}
     <div class="transport">
       ${btn("stop", "Stop and rewind", "stop")}${btn("play", "Play", "play")}${btn("follow", "Follow playhead", "follow")}${btn("metro", "Metronome", "metro")}${btn("rec", "Record keyboard", "rec")}${btn("loop", "Loop composition", "loop")}
       <label class="tempo" data-hit><input id="st-tempo" type="number" data-tip="Drag up or down to set tempo" min="45" max="220" inputmode="numeric" aria-label="Tempo in BPM"><span>BPM</span></label>
       <output id="st-time" data-hit>01.01</output>
     </div>
     <div class="tools">${btn("undo", "Undo", "undo")}${btn("redo", "Redo", "redo")}${btn("save", "Session and local saves", "save")}${btn("export", "Export composition", "export", "Export")}${btn("help", "Studio controls", "help")}</div>
   </div>
   <div class="banner">
     <canvas class="ribbon" aria-hidden="true"></canvas>
     <div class="identity">
       <div class="maker" data-hit><svg viewBox="0 0 36 40"><use href="#fruit"/></svg><span id="st-maker">Nihal</span></div>
       <button type="button" class="songName" data-tip="Choose a melody" data-hit role="combobox" aria-label="Melody presets" aria-expanded="false" aria-haspopup="listbox" data-choice="song" id="st-song"><span id="st-title"></span>${glyph("down")}</button>
     </div>
     <div class="hint" role="status"></div>
   </div>
   <div class="rail">
     <div class="tabs">${["Piano roll", "Drums", "Synth", "Mixer"].map((n, i) => btn("view" + i, n, ["piano", "drum", "synth", "mix"][i], n)).join("")}</div>
     <div class="controls"></div>
   </div>
   <section class="editor" aria-label="Editor"></section>
   <div class="strip">
     <div class="soundname"><div class="layerPick"></div>${btn("add", "Add layer", "plus")}${glyph("synth")}${select("tone", "Instrument sound", Object.keys(I.families), active().patch.name)}</div>
     <div class="octaves">${btn("lower", "Lower keyboard octave", "minus")}<span id="st-range" data-hit></span>${btn("higher", "Raise keyboard octave", "plus")}</div>
     <label class="keypan" data-hit><input type="range" min="0" max="42" step="1" value="21" aria-label="Slide piano keyboard across 88 keys" id="st-panKeys" data-tip="Slide through all 88 keys"></label>
     <label class="vol" data-hit>${glyph("vol")}${range("master", "Master volume", s.master, 0, 100)}<output></output></label>
   </div>
   <div class="keys" aria-label="Performance keyboard"></div>
   <div class="pop" hidden></div>
   <div class="chooser" id="st-menu" role="listbox" hidden></div>
 </div>`;
  const fx = window.dawDust(root);
  const scene = $(".editor"),
    ctrl = $(".controls"),
    pop = $(".pop");
  let msgID;
  function message(v) {
    const h = $(".hint");
    if (!h) return;
    h.textContent = v;
    h.classList.add("up");
    if (ready) fx.form(h, null, "detail");
    clearTimeout(msgID);
    msgID = setTimeout(() => h.classList.remove("up"), 2700);
  }
  function write(k, v) {
    try {
      localStorage.setItem(storage + k, JSON.stringify(v));
      return true;
    } catch {
      message("Local storage unavailable");
      return false;
    }
  }
  let saveID;
  function auto() {
    dirty = true;
    clearTimeout(saveID);
    saveID = setTimeout(() => {
      if (dirty) dirty = !write("draft", s);
    }, 260);
  }
  function historyUI() {
    el("undo").disabled = !undo.length;
    el("redo").disabled = !redo.length;
  }
  function remember() {
    undo.push(JSON.stringify(s));
    if (undo.length > 70) undo.shift();
    redo = [];
    auto();
    historyUI();
  }

  function resetScore(source, fresh = false) {
    s = source;
    selectedSet.clear();
    rangeStart = rangeEnd = 0;
    head = 0;
    viewStart = 0;
    const centerOnStart = source.id === 2 && source.title !== I.blankTitle;
    const first = centerOnStart && notes().length ? notes().reduce((t, n) => Math.min(t, n.t), Infinity) : 0;
    if (first >= 12) viewStart = first - 1;
    let low = 109,
      high = 20;
    for (const n of notes()) {
      if (centerOnStart && n.t >= first + 12) continue;
      low = Math.min(low, n.p);
      high = Math.max(high, n.p);
    }
    viewPitch = high >= low ? Math.round((low + high) / 2) : 60;
    oct = s.id === 1 || mobile() ? 4 : 3;
    if (rack) {
      rack.close();
      rack = I.engine(ctx, s);
    }
    refresh(fresh);
  }
  function restore(a, b) {
    if (!a.length) return;
    stop();
    b.push(JSON.stringify(s));
    resetScore(JSON.parse(a.pop()));
    auto();
  }
  function syncLayer() {
    $(".layerPick").innerHTML = select(
      "layer",
      "Active layer",
      s.layers.map((l, i) => [i, "Layer " + (i + 1)]),
      s.active,
    );
    el("add").disabled = s.layers.length >= 8;
    toneLabel();
    change("layer", (v) => switchLayer(+v));
    if (ready) fx.form($(".soundname"), null, "detail");
  }
  function switchLayer(i) {
    releaseAll();
    s.active = i;
    selectedSet.clear();
    syncLayer();
    render();
    auto();
  }
  function removeLayer() {
    if (s.layers.length === 1) return;
    hidePop();
    releaseAll();
    remember();
    const i = s.active;
    s.layers.splice(i, 1);
    if (i === 0) s.mix[0] = s.mix.splice(7, 1)[0];
    else s.mix.splice(I.lane(i), 1);
    s.active = Math.min(i, s.layers.length - 1);
    resizeRack();
    switchLayer(s.active);
    message("Layer " + (i + 1) + " removed. Undo to restore.");
  }
  function resizeRack() {
    if (!rack) return;
    rack.close();
    rack = I.engine(ctx, s);
    if (playing) scheduled = Math.ceil(clock() * 4) / 4;
  }
  click("add", () => {
    if (s.layers.length >= 8) return;
    releaseAll();
    remember();
    s.layers.push(I.layer("Night pad"));
    s.mix.push(I.channel());
    resizeRack();
    if (tab === 1) tab = 0;
    switchLayer(s.layers.length - 1);
    message("Layer " + s.layers.length + " added");
  });
  function songNames() {
    el("title").classList.toggle("fileTitle", s.id === 2 && s.title !== I.blankTitle);
    el("song").value = s.id;
    el("song").dataset.tip = el("title").classList.contains("fileTitle") ? s.title : "Choose a melody";
    el("title").textContent = s.title;
    el("maker").textContent = s.id === 2 ? "DAW" : "By Nihal";
    if (ready) fx.form($(".identity"));
  }
  // One floating listbox, positioned against the live viewport so the bottom
  // instrument picker can open upwards on a small phone.
  let list = el("menu");
  let trigger = null;
  // Interrupt an unfinished reveal immediately when a user begins editing.
  on(
    root,
    "pointerdown",
    (e) => {
      for (const n of [scene, ctrl, list, pop]) if (n.contains(e.target)) fx.finish(n);
    },
    { capture: true },
  );
  const tip = document.createElement("div");
  tip.className = "studioTip";
  tip.setAttribute("aria-hidden", "true");
  root.append(tip);
  let hovering, tipID;
  function hideTip() {
    clearTimeout(tipID);
    fx.finish(tip);
    tip.classList.remove("visible");
    hovering = null;
  }
  on(root, "pointerover", (e) => {
    if (e.pointerType !== "mouse" || e.buttons || trigger || !ready || !pop.hidden) return;
    const node = e.target.closest("[data-tip]");
    if (node === hovering) return;
    hideTip();
    if (
      !node ||
      node.disabled ||
      (node.querySelector("span")?.textContent === node.dataset.tip && !node.querySelector(".fileTitle"))
    )
      return;
    hovering = node;
    tipID = setTimeout(() => {
      if (!node.isConnected || !node.matches(":hover") || trigger || !pop.hidden) return;
      const r = node.getBoundingClientRect();
      tip.textContent = node.dataset.tip;
      tip.style.left =
        clamp(r.left + (r.width - tip.offsetWidth) / 2, 8, innerWidth - tip.offsetWidth - 8) + "px";
      tip.style.top = (r.top < tip.offsetHeight + 15 ? r.bottom + 8 : r.top - tip.offsetHeight - 8) + "px";
      tip.classList.add("visible");
      fx.form(tip, null, "detail");
    }, 470);
  });
  for (const event of ["scroll", "pointerleave", "pointerdown", "keydown"]) on(root, event, hideTip);
  on(window, "blur", hideTip);
  on(window, "resize", hideTip);
  function dismiss() {
    if (!trigger) return;
    trigger.setAttribute("aria-expanded", "false");
    trigger.removeAttribute("aria-controls");
    trigger.removeAttribute("aria-activedescendant");
    trigger = null;
    if (!list.hidden) fx.scatter(list, "menu");
    fx.finish(list);
    list.hidden = true;
    list.innerHTML = "";
  }
  function focusChoice(n) {
    const opts = list.querySelectorAll("[role=option]");
    focusKey = (n + opts.length) % opts.length;
    opts.forEach((o, j) => o.classList.toggle("focus", focusKey === j));
    const current = opts[focusKey];
    trigger.setAttribute("aria-activedescendant", current.id);
    const bar = list.querySelector(".familyBar");
    if (bar) {
      const family = familyOf(choices.tone[focusKey][0]);
      for (const btn of bar.children) btn.setAttribute("aria-pressed", btn.dataset.family === family);
      opts.forEach((a, i) => (a.hidden = familyOf(choices.tone[i][0]) !== family));
    }
    const top = bar?.offsetHeight || 0;
    if (current.offsetTop - top < list.scrollTop) list.scrollTop = current.offsetTop - top;
    if (current.offsetTop + current.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = current.offsetTop + current.offsetHeight - list.clientHeight;
  }
  // Space and arrow-key activation should never start dust at the screen origin.
  function originOf(button, event) {
    const box = button.getBoundingClientRect();
    const pointer =
      event?.detail > 0 &&
      event.clientX >= box.left &&
      event.clientX <= box.right &&
      event.clientY >= box.top &&
      event.clientY <= box.bottom;
    return {
      x: pointer ? event.clientX : box.left + box.width * 0.5,
      y: pointer ? event.clientY : box.top + box.height * 0.5,
    };
  }
  function openChoice(b, event) {
    const same = trigger === b;
    dismiss();
    hidePop();
    if (same) return;
    trigger = b;
    const kind = b.dataset.choice;
    if (kind === "tone") {
      choices.tone = Object.keys(I.families).map((name) => [name, name]);
      for (const entry of presetBank()) choices.tone.push([presetKey(entry), entry.patch.presetName]);
    }
    const arr = choices[kind];
    b.focus({ preventScroll: true });
    b.setAttribute("aria-expanded", "true");
    b.setAttribute("aria-controls", list.id);
    list.setAttribute("aria-label", b.getAttribute("aria-label"));
    list.classList.toggle("presets", kind === "song");
    list.classList.toggle("patches", kind === "tone");
    const wave =
      '<i class="miniWave" aria-hidden="true">' +
      [3, 9, 17, 12, 21, 7, 13, 5].map((n) => '<i style="height:' + n + 'px"></i>').join("") +
      "</i>";
    list.innerHTML = arr
      .map(
        ([value, label], i) =>
          '<button tabindex="-1" id="opt' +
          i +
          '" role="option" aria-selected="' +
          (value === b.value) +
          '" data-pos="' +
          i +
          '">' +
          (kind === "song" ? (i === 2 ? glyph("plus") : wave) : "") +
          "<span>" +
          (kind === "tone" ? "" : label) +
          "</span>" +
          (kind === "song" && i !== 2 ? "<small>" + (i ? "92" : "130") + " BPM</small>" : "") +
          '<i class="dot"></i></button>',
      )
      .join("");
    if (kind === "tone") {
      const bar = document.createElement("div");
      bar.className = "familyBar";
      for (const family of new Set(arr.map(([name]) => familyOf(name)))) {
        const group = document.createElement("button");
        group.type = "button";
        group.textContent = family;
        group.dataset.family = family;
        group.tabIndex = -1;
        group.onpointerdown = (e) => e.preventDefault();
        group.onclick = (e) => {
          const origin = originOf(group, e);
          if (group.getAttribute("aria-pressed") === "true") return;
          list.scrollTop = 0;
          focusChoice(arr.findIndex(([name]) => familyOf(name) === family));
          fx.unfold(list, origin);
        };
        bar.append(group);
      }
      list.prepend(bar);
      const selectedFamily = arr.some(([value]) => value === b.value)
        ? familyOf(b.value)
        : familyOf(active().patch.name);
      list.querySelectorAll("[role=option]").forEach((o, i) => {
        o.querySelector("span").textContent = arr[i][1];
        o.hidden = familyOf(arr[i][0]) !== selectedFamily;
      });
    }
    const r = b.getBoundingClientRect(),
      width = window.innerWidth,
      height = window.innerHeight;
    list.style.maxHeight = "";
    list.style.width =
      Math.min(width - 32, Math.max(r.width, kind === "song" ? 292 : kind === "tone" ? 314 : 165)) + "px";
    list.hidden = false;
    list.scrollTop = 0;
    const above = height - r.bottom < list.offsetHeight + 18 && r.top > height - r.bottom;
    list.style.maxHeight = Math.max(88, (above ? r.top : height - r.bottom) - 22) + "px";
    list.style.left = clamp(r.left - 8, 12, width - list.offsetWidth - 12) + "px";
    list.style.top = (above ? r.top - list.offsetHeight - 7 : r.bottom + 7) + "px";
    list.style.transformOrigin = above ? "bottom left" : "top left";
    focusChoice(
      Math.max(
        0,
        arr.findIndex(([v]) => v === b.value),
      ),
    );
    fx.unfold(list, originOf(b, event));
  }
  let settleChoice;
  function finishChoice() {
    settleChoice?.();
    settleChoice = null;
  }
  on(
    root,
    "pointerdown",
    (e) => {
      if (!e.target.closest(".transport,.keys,.vol")) finishChoice();
    },
    { capture: true },
  );
  on(root, "scroll", finishChoice);
  on(window, "resize", finishChoice);
  let flyingScore = false;
  function pick(idx) {
    if (!trigger) return;
    const b = trigger,
      [v, label] = choices[b.dataset.choice][idx],
      kind = b.dataset.choice;
    finishChoice();
    if (kind === "song" && v === "2") {
      dismiss();
      askFresh();
      return;
    }
    const launch =
      !reduceMotion() && (kind === "song" || (kind === "beat" && !["Custom", "No beat"].includes(v)))
        ? fx.capture(list, idx)
        : null;
    if (launch) list = launch.replacement;
    dismiss();
    b.value = v;
    if (kind !== "song") b.querySelector("span").textContent = label;
    flyingScore = !!launch;
    try {
      b.dispatchEvent(new Event("change"));
    } finally {
      flyingScore = false;
    }
    if (b.isConnected && kind !== "song" && !b.closest(".editor")) fx.form(b, null, "detail");
    if (b.isConnected) b.focus({ preventScroll: true });
    if (launch) settleChoice = window.scatterChoice(root, kind === "beat", launch);
  }
  on(root, "click", (e) => {
    const b = e.target.closest("[data-choice]"),
      opt = e.target.closest("[data-pos]");
    if (b) openChoice(b, e);
    else if (opt) pick(+opt.dataset.pos);
  });
  on(root, "pointerdown", (e) => {
    if (trigger && !list.contains(e.target) && !trigger.contains(e.target)) dismiss();
  });
  on(root, "scroll", dismiss);
  on(window, "resize", dismiss);
  on(root, "keydown", (e) => {
    if (e.code === "Space") return;
    const b = e.target.closest("[data-choice]");
    if (!trigger) {
      if (b && ["ArrowDown", "ArrowUp"].includes(e.key)) {
        e.preventDefault();
        openChoice(b);
      }
      return;
    }
    if (e.key === "Tab") {
      dismiss();
      return;
    }
    e.preventDefault();
    if (e.key === "Escape") dismiss();
    else if (e.key === "Enter" || e.key === " ") pick(focusKey);
    else if (e.key === "ArrowDown" || e.key === "ArrowUp")
      focusChoice(focusKey + (e.key === "ArrowDown" ? 1 : -1));
    else if (e.key === "Home" || e.key === "End") focusChoice(e.key === "Home" ? 0 : -1);
    else if (e.key.length === 1) {
      let idx = choices[trigger.dataset.choice].findIndex(([, name]) =>
        name.toLowerCase().startsWith(e.key.toLowerCase()),
      );
      if (idx >= 0) focusChoice(idx);
    }
  });
  function openPop(id, event, html) {
    hideTip();
    if (!pop.hidden && pop.dataset.origin === id) {
      hidePop();
      return;
    }
    if (!pop.hidden) hidePop();
    dismiss();
    el(id).setAttribute("aria-expanded", "true");
    pop.dataset.origin = id;
    pop.innerHTML = html;
    pop.hidden = false;
    pop.scrollTop = 0;
    pop.querySelector("button")?.focus({ preventScroll: true });
    if (id === "presets") return;
    fx.unfold(pop, originOf(el(id), event));
  }
  function hidePop() {
    if (pop.hidden) return;
    el(pop.dataset.origin)?.setAttribute("aria-expanded", "false");
    fx.scatter(pop, "menu");
    fx.finish(pop);
    pop.hidden = true;
    pop.innerHTML = "";
  }
  on(root, "pointerdown", (e) => {
    if (!pop.hidden && !pop.contains(e.target) && !el(pop.dataset.origin)?.contains(e.target)) hidePop();
  });
  on(root, "keydown", (e) => {
    if (e.key === "Escape" && !pop.hidden) {
      e.preventDefault();
      hidePop();
      el(pop.dataset.origin)?.focus();
    }
  });

  // The confirmation is a small disappearing copy of the actual score.
  // No placeholder notes: empty projects show only the remaining beat marks.
  function drawScore(canvas) {
    const g = canvas.getContext("2d");
    g.scale(2, 2);
    g.fillStyle = "#fff";
    const notes = s.layers.flatMap((l, i) => l.notes.filter((n) => n.t < total()).map((n) => ({ ...n, i })));
    const lo = Math.min(54, ...notes.map((n) => n.p)),
      hi = Math.max(67, ...notes.map((n) => n.p));
    let seed = 971;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    function mark(x, y, width, brightness) {
      const loose = Math.max(0, (x - 77) / 134);
      g.globalAlpha = brightness * (1 - Math.min(1, loose * 1.5));
      g.fillRect(x, y, width, 2);
      for (let j = 0; j < 6 + width * 1.5; j++) {
        const energy = loose ** 1.5,
          drift = random() * energy;
        const u = x + random() * width + drift * 46,
          v = y + random() * 2 + drift * (random() - 0.5) * 35;
        g.globalAlpha = brightness * (0.43 + random() * 0.57) * (1 - drift * 0.65);
        g.fillRect(u, v, 0.48 + 0.8 * random(), 0.6 + 0.62 * random());
      }
    }
    for (const n of notes)
      mark(
        12 + (n.t * 204) / total(),
        8 + ((hi - n.p) / (hi - lo)) * 27,
        Math.max(2, (n.d * 202) / total() - 1),
        n.i === s.active ? 0.94 : 0.38,
      );
    let hits = 0;
    s.steps.forEach((lane, i) =>
      lane.slice(0, total()).forEach((v, k) => {
        if (v) {
          hits++;
          mark(12 + (k * 204) / total(), 41 + i * 2, 1.5, v / 170);
        }
      }),
    );
    if (!notes.length && !hits)
      for (let i = 0; i < 32; i++) mark(10 + i * 6.6, 23 - (i % 4 ? 1 : 3), 1, i % 4 ? 0.35 : 0.74);
    return [notes.length, hits];
  }
  function askFresh() {
    hidePop();
    dismiss();
    const panel = document.createElement("div");
    panel.className = "freshVeil";
    panel.innerHTML =
      '<section class="freshCard" role="alertdialog" aria-modal="true" aria-labelledby="fresh-title" aria-describedby="fresh-description"><canvas width="512" height="116" class="freshScore" aria-hidden="true"></canvas><h3 id="fresh-title">Start fresh?</h3><p id="fresh-description"></p><div class="freshActions">' +
      btn("cancel", "Keep working", null, "Keep working") +
      btn("clear", "Start fresh", null, "Start fresh") +
      "</div></section>";
    root.append(panel);
    const [count, beats] = drawScore($(".freshScore"));
    const parts =
      s.layers.length > 1 ? "all " + s.layers.length + " layers" : count ? "your notes" : "your instruments";
    const what = beats ? parts + ", drums and tempo" : parts + " and tempo";
    $("#fresh-description").textContent = "This resets " + what + ". Undo restores your session.";
    $(".desk").inert = true;
    el("cancel").focus({ preventScroll: true });
    fx.unfold($(".freshCard"));
    const close = () => {
      fx.finish($(".freshCard"));
      removeVeil(panel);
      $(".desk").inert = false;
      el("song").focus({ preventScroll: true });
    };
    function cancelFresh() {
      fx.scatter($(".freshCard"), "dialog");
      close();
    }
    click("cancel", cancelFresh);
    click("clear", () => {
      close();
      loadSong(I.song(), true);
    });
    panel.onkeydown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        cancelFresh();
      }
      if (e.key === "Tab") {
        e.preventDefault();
        (document.activeElement === el("clear") ? el("cancel") : el("clear")).focus();
      }
    };
  }
  click("help", (event) =>
    openPop(
      "help",
      event,
      '<div class="guide">' +
        btn("dismiss", "Close controls", "exit") +
        "<h3>Playing the DAW</h3><p>Choose a title to replace the song. Undo brings the previous one back. Use + beside the layer name to add an instrument. Onion skin shows the other layers in grey.</p>" +
        "<p>Draw or paint notes. Drag Blade across notes to split each one at the marked time. Cuts use 1/64 divisions. Right-drag to erase. With Select, drag a box around notes. Use Shift to add to a selection. Drag a note edge to change length. Pull a stem below the grid to change velocity.</p>" +
        "<p>Ctrl or ⌘ with A, C, X, V and D selects all, copies, cuts, pastes at the playhead and duplicates. Find the same commands under the three dots.</p>" +
        "<p>Drag the overview or side strip to move. Zoom with the lens controls or Ctrl and scroll. Draw in the dimmed area to add four bars. Tap the ruler or drag the playhead to seek. Press Home to return to the start. Drag the ruler to loop a section. Double tap to clear.</p>" +
        "<p>In Synth, drag the filter graph to change cutoff and resonance. Drag Wave mix sideways for A/B and up for C. Click an oscillator label to switch the voice on or off. Output shows the master or selected layer. Play the keyboard to hear the active layer. Double-click a knob to reset the value.</p>" +
        "<p>Space plays or pauses. Follow scrolls the roll once the playhead reaches a third of the view. Drag BPM vertically, or type a value. Use Z X C V B N M and Q W E R T Y U to play. The keys above play sharps.</p>" +
        "<p>In Synth, choose Presets to name your sound. Save locally adds a copy to My sounds. Download a .synth.json file to import on another device.</p><p>Use the disk to save or open projects and import .mid or .midi files. Select up to eight instrument parts plus drums. MIDI carries notes and timing. Use a project file to keep exact sounds and effects.</p></div>",
    ),
  );
  pop.onclick = (e) => {
    if (e.target.closest("#st-dismiss")) {
      hidePop();
      el(pop.dataset.origin)?.focus({ preventScroll: true });
    }
  };
  function download(data, type, ext, name = s.title) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([data], { type }));
    a.download = name.replace(/[<>:"/\\|?*\s]+/g, "-").replace(/^\.+/, "") + ext;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  function chooseFile(midiOnly) {
    const file = document.createElement("input");
    file.type = "file";
    file.accept = ".mid,.midi,audio/midi,audio/x-midi" + (midiOnly ? "" : ",.json,application/json");
    file.onchange = async () => {
      const f = file.files[0];
      if (!f) return;
      const midi = midiOnly || /\.midi?$/i.test(f.name) || /^audio\/(x-)?midi$/i.test(f.type);
      if (f.size > (midi ? 4 : 32) * 1024 * 1024)
        return message(midi ? "Choose a MIDI file up to 4 MB" : "Choose a project up to 32 MB");
      try {
        if (midi) {
          const [{ readMidi }, bytes] = await Promise.all([import("./midi-reader.js"), f.arrayBuffer()]);
          if (!disposed) reviewFile(readMidi(bytes, f.name, I));
        } else {
          const data = I.normalize(JSON.parse(await f.text()));
          if (!disposed) reviewFile(data, true);
        }
      } catch (error) {
        if (!disposed)
          message(
            midi
              ? error.name === "Error"
                ? error.message
                : "Unable to read this MIDI file"
              : "Choose a DAW project file",
          );
      }
    };
    file.click();
    hidePop();
  }
  function reviewFile(midi, projectFile = false) {
    if ($(".freshVeil")) return;
    hidePop();
    dismiss();
    releaseAll();
    const panel = document.createElement("div");
    panel.className = "freshVeil";
    panel.innerHTML =
      '<section class="freshCard midiReview" role="dialog" aria-modal="true" aria-labelledby="midi-title">' +
      '<div class="fileMeta">' +
      (projectFile ? "Open project" : "Import MIDI") +
      '</div><h3 id="midi-title"></h3><div class="fileMeta">' +
      midi.bars +
      (midi.bars === 1 ? " bar" : " bars") +
      " · " +
      midi.bpm +
      ' BPM</div><div class="partList" role="group" aria-label="Tracks to import"></div>' +
      '<div class="fileStatus" role="status"></div><p></p><div class="freshActions">' +
      btn("cancelImport", "Cancel import", null, "Cancel") +
      btn(
        "confirmImport",
        projectFile ? "Open this project" : "Import selected tracks",
        null,
        projectFile ? "Open" : "Import",
      ) +
      "</div></section>";
    root.append(panel);
    const card = $(".midiReview"),
      parts = $(".partList"),
      warning = $(".fileStatus");
    $("#midi-title").textContent = midi.title;
    const replaceNotice = "Replaces the arrangement. Undo restores your work.";
    card.querySelector("p").textContent = projectFile
      ? midi.layers.length +
        " instrument " +
        (midi.layers.length === 1 ? "layer. " : "layers. ") +
        replaceNotice
      : replaceNotice + " Notes snap to 1/64, drums to 1/16. " + midi.warnings.join(" ");
    parts.hidden = projectFile;
    function part(label, meta, on) {
      const b = document.createElement("button");
      b.innerHTML = glyph("check") + "<span></span><small></small>";
      b.querySelector("span").textContent = label;
      b.lastChild.textContent = meta;
      b.setAttribute("aria-pressed", on);
      b.onclick = () => {
        b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true");
        update();
      };
      parts.append(b);
      return b;
    }
    const rows = projectFile ? [] : midi.groups.map((g, i) => part(g.label, g.sound, i < 8));
    const drums = midi.drumHits ? part("Drums · Ch 10", midi.drumHits + " hits", true) : null;
    const picked = (node) => node?.getAttribute("aria-pressed") === "true";
    const indices = () => rows.flatMap((node, i) => (picked(node) ? [i] : []));
    const confirm = el("confirmImport"),
      cancel = el("cancelImport");
    function update() {
      if (projectFile) return;
      const chosen = indices(),
        count = chosen.reduce((n, i) => n + midi.groups[i].notes.length, 0);
      const issue =
        chosen.length > 8
          ? "Choose up to 8 instrument layers."
          : count > 12000
            ? "Choose up to 12,000 notes."
            : !chosen.length && !picked(drums)
              ? "Select at least one part."
              : "";
      warning.textContent = issue || (rows.length > 8 ? chosen.length + " of 8 layers selected" : "");
      confirm.disabled = !!issue;
    }
    function close(confirming = false) {
      if (!confirming) fx.scatter(card, "dialog");
      fx.finish(card);
      removeVeil(panel);
      $(".desk").inert = false;
      el("save").focus({ preventScroll: true });
    }
    cancel.onclick = () => close();
    confirm.onclick = () => {
      const chosen = indices();
      const next = projectFile ? midi : midi.project(chosen, picked(drums));
      const drumsOnly =
        !next.layers.some((l) => l.notes.length) && next.steps.some((row) => row.some(Boolean));
      const source = dialogInk(card);
      close(true);
      loadSong(next, false, drumsOnly, source);
    };
    panel.onkeydown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      } else if (e.key === "Tab") {
        const first = parts.firstChild || cancel,
          last = confirm.disabled ? cancel : confirm;
        if (document.activeElement === (e.shiftKey ? first : last)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        }
      }
    };
    update();
    $(".desk").inert = true;
    cancel.focus({ preventScroll: true });
    fx.unfold(card);
  }

  click("save", (event) => {
    openPop(
      "save",
      event,
      '<div class="sessionList">' +
        btn("new", "Start fresh", "plus", "Start fresh") +
        btn("open", "Open project", "piano", "Open project") +
        btn("importMidi", "Import MIDI", "import", "Import MIDI") +
        btn("project", "Download project", "export", "Download project") +
        (valid(lastDraft) ? btn("resume", "Resume last session", "undo", "Resume last session") : "") +
        btn(
          "snapshot",
          "Save a snapshot",
          "save",
          valid(saved) ? "Replace saved copy" : "Save on this device",
        ) +
        (valid(saved) ? btn("load", "Load saved copy", "piano", "Load saved copy") : "") +
        "</div>",
    );
    if (pop.hidden) return;
    click("snapshot", () => {
      if (write("saved", s)) {
        saved = JSON.parse(JSON.stringify(s));
        message("Saved on this device");
      }
      hidePop();
    });
    click("new", askFresh);
    click("project", () => {
      download(JSON.stringify(s), "application/json", ".daw.json");
      hidePop();
    });
    click("open", () => chooseFile(false));
    click("importMidi", () => chooseFile(true));
    if (valid(lastDraft)) click("resume", () => loadSong(lastDraft));
    if (valid(saved)) click("load", () => loadSong(saved));
  });

  click("export", (event) => {
    openPop(
      "export",
      event,
      btn("midi", "Download MIDI", "piano", "MIDI · All layers") +
        btn("single", "Download layer MIDI", "layer", "MIDI · Layer " + (s.active + 1)) +
        btn("wave", "Download WAV", "synth", "WAV · Full mix"),
    );
    if (pop.hidden) return;
    for (let type of ["midi", "single", "wave"])
      click(type, async () => {
        hidePop();
        const project = clone(s);
        if (
          type === "single"
            ? !notes().length
            : !s.layers.some((l) => l.notes.length) && !s.steps.some((l) => l.some(Boolean))
        )
          return message("Add notes or a beat first");
        try {
          if (type === "wave") {
            message("Rendering WAV…");
            download(await I.bounce(project), "audio/wav", ".wav", project.title);
          } else
            download(
              I.midi(project, type === "single" ? s.active : -1),
              "audio/midi",
              ".mid",
              s.title + (type === "single" ? "-Layer-" + (s.active + 1) : ""),
            );
          message("Export ready");
        } catch {
          message("Export unavailable");
        }
      });
  });
  click("exit", exit);
  click("undo", () => restore(undo, redo));
  click("redo", () => restore(redo, undo));

  function removeVeil(panel) {
    panel.remove();
    if (reduceMotion()) return;
    // Let the studio show through underneath the disintegrating lettering.
    const shade = document.createElement("div");
    shade.className = "veilRelease";
    shade.ariaHidden = "true";
    root.append(shade);
    const fade = shade.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 510, easing: "ease-in-out" });
    fade.onfinish = fade.oncancel = () => shade.remove();
  }
  function dialogInk(card) {
    if (reduceMotion()) return null;
    const label = card.getBoundingClientRect();
    const letters = fx.captureInk(card).map((p) => {
      const x = p.x - label.x,
        y = p.y - label.y;
      return { x, y, u: x / label.width, v: y / label.height, alpha: p.alpha };
    });
    if (!letters.length) return null;
    return { label, letters, dialog: true, remove() {} };
  }
  function loadSong(source, fresh = false, drums = false, launch = null) {
    hidePop();
    stop();
    remember();
    tab = drums || (fresh && tab === 1) ? 1 : 0;
    tool = "draw";
    if (fresh) synthTab = 0;
    const next = I.normalize(source);
    if (!launch) return resetScore(next, fresh);
    finishChoice();
    flyingScore = true;
    try {
      resetScore(next);
    } finally {
      flyingScore = false;
    }
    settleChoice = window.scatterChoice(root, drums, launch);
  }
  change("song", (v) => loadSong(I.song(+v)));
  function initAudio() {
    try {
      const next = instrumentContext();
      if (ctx !== next || !rack) {
        ctx = next;
        rack = I.engine(ctx, s);
      }
      if (ctx.state !== "running") ctx.resume().catch(() => message("Tap play to enable audio"));
      return true;
    } catch (err) {
      console.error(err);
      message("Web Audio is unavailable");
      return false;
    }
  }
  function paramSlider(e) {
    const n = e.target;
    n.style.setProperty("--value", (100 * (+n.value - n.min)) / (n.max - n.min) + "%");
  }
  const tint = () => all("input[type=range]").forEach((target) => paramSlider({ target }));
  on(root, "input", (e) => {
    if (e.target.type === "range") paramSlider(e);
  });
  function updateAudio() {
    rack?.update(s);
    auto();
  }

  const bpm = el("tempo");
  function applyTempo(t, stamp = true) {
    const v = clamp(Math.round(+t || s.bpm), 45, 220);
    bpm.value = v;
    if (v === s.bpm) return;
    if (stamp) remember();
    const step = clock();
    s.bpm = v;
    if (playing) origin = ctx.currentTime - I.seconds(s, step);
    updateAudio();
  }
  let tug;
  bpm.onchange = () => applyTempo(bpm.value);
  bpm.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === "Escape") {
      if (e.key === "Escape") bpm.value = s.bpm;
      e.preventDefault();
      bpm.blur();
    }
  };
  $(".tempo").onpointerdown = (e) => {
    if (e.button) return;
    tug = { y: e.clientY, v: s.bpm };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  $(".tempo").onpointermove = (e) => {
    if (!tug) return;
    let d = tug.y - e.clientY;
    if (!tug.changed && Math.abs(d) < 4) return;
    if (!tug.changed) {
      remember();
      tug.changed = true;
    }
    applyTempo(tug.v + d / (e.shiftKey ? 8 : 2), false);
  };
  $(".tempo").onlostpointercapture = () => {
    if (tug?.changed) {
      bpm.blur();
      requestAnimationFrame(() => bpm.blur());
    }
    tug = null;
  };
  click("follow", () => {
    follow = !follow;
    pressed("follow", follow);
    if (viewport && playing) {
      if (follow) viewport.follow(position(), true);
      else viewport.pan(viewStart);
    }
  });
  click("metro", () => {
    metro = !metro;
    pressed("metro", metro);
  });
  pressed("follow", follow);
  pressed("metro", metro);
  pressed("loop", loop);
  click("loop", () => {
    const was = playing;
    pause();
    loop = !loop;
    pressed("loop", loop);
    if (was) play();
  });
  click("play", () => (playing ? pause() : play()));
  click("stop", () => stop());
  click("rec", () => {
    record = !record;
    if (record && !playing) play(countIn);
    if (!playing) record = false;
    stateUI();
    if (record) message("Recording keyboard");
  });
  change("tone", (name) => {
    if (Object.hasOwn(I.families, name)) return applySound(I.patch(name));
    const entry = presetBank().find((a) => presetKey(a) === name);
    if (entry) applySound(entry.patch);
    else toneLabel();
  });
  function dragHistory(n, fn) {
    let edited = false;
    n.oninput = () => {
      if (!edited) remember();
      edited = true;
      fn(+n.value);
      updateAudio();
    };
    n.onchange = () => {
      edited = false;
    };
  }
  dragHistory(el("master"), (v) => {
    s.master = v;
    $(".vol output").textContent = v;
  });
  function stateUI() {
    const b = el("play");
    b.innerHTML = glyph(playing ? "pause" : "play");
    if (ready) fx.form(b, null, "detail");
    b.dataset.tip = playing ? "Pause" : "Play";
    b.setAttribute("aria-label", b.dataset.tip);
    pressed("rec", record);
    pressed("loop", loop);
    root.classList.toggle("running", playing);
  }
  // The audio clock drives both playback and the visual playhead. Schedule
  // ahead of paint so an expensive frame doesn't move a beat.

  const startLoop = () => (rangeEnd && loop ? rangeStart : 0),
    endLoop = () => (rangeEnd && loop ? rangeEnd : total());
  const cycle = (t) => {
    const lo = startLoop(),
      hi = endLoop();
    return !loop ? Math.min(t, total()) : t < hi ? t : lo + ((t - lo) % (hi - lo));
  };
  function clock() {
    if (!playing) return head;
    const beat = Math.max(0, ((ctx.currentTime - origin) * s.bpm) / 15);
    const pair = Math.floor(beat / 2) * 2,
      r = beat - pair,
      a = 1 + s.swing / 100;
    return pair + (r <= a ? r / a : 1 + (r - a) / (2 - a));
  }
  let preRoll = 0;
  function position() {
    return playing && ctx.currentTime < preRoll ? head : cycle(clock());
  }
  function schedule() {
    if (!playing) return;
    const now = ctx.currentTime,
      step = clock();
    if (!loop && step >= total()) {
      stop();
      return;
    }
    if (scheduled < step - 1) scheduled = Math.ceil(step * 4) / 4;
    while ((loop || scheduled < total()) && origin + I.seconds(s, scheduled) < now + 0.106) {
      const time = origin + I.seconds(s, scheduled),
        k = cycle(scheduled);
      if (time >= now - 0.025) {
        rack.step(k, Math.max(now, time), endLoop());
        if (metro && k % 4 === 0) rack.tick(Math.max(now, time), k % 16 === 0);
      }
      scheduled += 0.25;
    }
  }
  function play(count = false) {
    if (playing || !initAudio()) return;
    finishChoice();
    if (head >= endLoop() || head < startLoop()) head = startLoop();
    preRoll = ctx.currentTime + 0.025;
    if (count) {
      for (let i = 0; i < 4; i++) rack.tick(preRoll + (i * 60) / s.bpm, i === 0);
      preRoll += 240 / s.bpm;
    }
    origin = preRoll - I.seconds(s, head);
    scheduled = Math.ceil(head * 4) / 4;
    // Restart only the remaining part of held notes when entering mid-phrase.
    // A note exactly on the new beat is handled once by the normal scheduler.
    if (head > 0) rack.resumePhrase(head, preRoll, endLoop());
    playing = true;
    stateUI();
    if (follow) viewport?.follow(head, true);
    schedule();
    timer = setInterval(schedule, 24);
  }
  function pause() {
    const t = position();
    releaseAll();
    clearInterval(timer);
    playing = false;
    record = false;
    head = t;
    rack?.silence();
    viewport?.release();
    stateUI();
    if (ready) paint();
  }
  function stop() {
    pause();
    head = startLoop();
    if (viewport) {
      viewport.pan(head);
      paint();
    }
  }
  function seek(t) {
    const was = playing;
    pause();
    head = clamp(t, 0, total() - 0.25);
    if (head < startLoop() || head >= endLoop()) viewport?.clearLoop();
    if (was) play();
    paint();
  }
  function preview(p) {
    if (initAudio()) rack.key(p, ctx.currentTime, 91, 0.27);
  }
  function audition(i) {
    if (initAudio()) rack.drum(i, ctx.currentTime);
  }
  const round = (n) => Math.round(n / snap) * snap;
  function keyDown(p, id) {
    if (!ready || pressedKeys.has(id) || !initAudio()) return;
    const voice = rack.key(p, ctx.currentTime, 105);
    pressedKeys.set(id, {
      voice,
      p,
      start: clock(),
      capture: record && playing && ctx.currentTime >= preRoll - 0.05,
    });
    highlight();
  }
  function keyUp(id) {
    const item = pressedKeys.get(id);
    if (!item) return;
    item.voice.release(ctx.currentTime);
    pressedKeys.delete(id);
    if (item.capture) {
      const t = cycle(round(item.start)) % total(),
        d = clamp(round(clock() - item.start), snap, total() - t);
      remember();
      const n = { p: item.p, t, d, v: 105 };
      put(n);
      auto();
      viewport?.draw();
      if (tab === 0) viewport?.form(n);
    }
    highlight();
  }
  function releaseAll() {
    for (let id of [...pressedKeys.keys()]) keyUp(id);
  }
  function put(n) {
    active().notes = notes().filter((a) => a === n || a.p !== n.p || a.t >= n.t + n.d || a.t + a.d <= n.t);
    if (!notes().includes(n)) notes().push(n);
  }
  // Moving an entire phrase should cost one pass over the layer. Fall back
  // to the single-note ordering rule if two edits collide with each other.
  function putGroup(changes) {
    if (changes.length < 8) return changes.forEach(put);
    const lanes = new Map(),
      edited = new Set(changes);
    for (const n of changes) {
      if (!lanes.has(n.p)) lanes.set(n.p, []);
      lanes.get(n.p).push(n);
    }
    for (const lane of lanes.values()) {
      lane.sort((a, b) => a.t - b.t);
      if (lane.some((n, i) => i && lane[i - 1].t + lane[i - 1].d > n.t)) return changes.forEach(put);
    }
    const kept = notes().filter((n) => {
      if (edited.delete(n)) return true;
      const lane = lanes.get(n.p);
      if (!lane) return true;
      let lo = 0,
        hi = lane.length;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (lane[mid].t + lane[mid].d <= n.t) lo = mid + 1;
        else hi = mid;
      }
      return !lane[lo] || lane[lo].t >= n.t + n.d;
    });
    active().notes = kept.concat([...edited]);
  }
  const positions = [
    "KeyZ",
    "KeyS",
    "KeyX",
    "KeyD",
    "KeyC",
    "KeyV",
    "KeyG",
    "KeyB",
    "KeyH",
    "KeyN",
    "KeyJ",
    "KeyM",
    "KeyQ",
    "Digit2",
    "KeyW",
    "Digit3",
    "KeyE",
    "KeyR",
    "Digit5",
    "KeyT",
    "Digit6",
    "KeyY",
    "Digit7",
    "KeyU",
    "KeyI",
    "Digit9",
    "KeyO",
    "Digit0",
    "KeyP",
    "BracketLeft",
    "Equal",
    "BracketRight",
  ];
  const extra = { Comma: 12, KeyL: 13, Period: 14, Semicolon: 15, Slash: 16 };
  const whiteNotes = Array.from({ length: 88 }, (_, i) => i + 21).filter((p) => !black(p));
  const keyBox = $(".keys");
  let first = whiteNotes.indexOf(12 * (oct + 1));

  const keyCount = () => (mobile() ? 10 : 19);
  let firstKey = true;
  function slideKeyboard(smooth = true) {
    first = clamp(first, 0, whiteNotes.length - keyCount());
    const nav = el("panKeys");
    nav.max = whiteNotes.length - keyCount();
    nav.step = 0.01;
    nav.value = first;
    nav.style.setProperty("--span", (keyCount() * 100) / whiteNotes.length + "%");
    nav.dataset.tip =
      note(whiteNotes[Math.floor(first)]) +
      " to " +
      note(whiteNotes[Math.floor(first) + keyCount() - 1]) +
      " · 88 keys";
    nav.setAttribute("aria-valuetext", nav.dataset.tip);
    keyBox.style.setProperty("--white", keyCount());
    keyBox.firstElementChild.style.transition =
      smooth && !reduceMotion() ? "transform .31s cubic-bezier(.21,.79,.25,1)" : "none";
    keyBox.firstElementChild.style.transform = "translate3d(" + (-100 * first) / keyCount() + "%,0,0)";
  }
  function makeKeys(recenter = false) {
    if (firstKey) {
      let k = 0,
        out = "";
      for (let p = 21; p <= 108; p++) {
        const dark = black(p);
        out +=
          '<button tabindex="-1" type="button" data-note="' +
          p +
          '" data-tip="' +
          note(p) +
          '" aria-label="Play ' +
          note(p) +
          '" class="' +
          (dark ? "sharp" : "ivory") +
          '" style="--x:' +
          k +
          '"><span>' +
          note(p) +
          "</span></button>";
        if (!dark) k++;
      }
      keyBox.innerHTML = '<div class="keybed">' + out + "</div>";
      firstKey = false;
    }
    if (recenter) first = whiteNotes.indexOf(12 * (oct + 1));
    el("range").textContent = "C" + oct;
    el("lower").disabled = oct <= 1;
    el("higher").disabled = oct >= 6;
    slideKeyboard(ready);
    highlight();
  }
  el("panKeys").oninput = (e) => {
    first = +e.target.value;
    slideKeyboard(false);
  };
  on(
    keyBox,
    "wheel",
    (e) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      first += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 0.023;
      slideKeyboard();
    },
    { passive: false },
  );
  const pointers = new Map();
  on(keyBox, "pointerdown", (e) => {
    const key = e.target.closest("[data-note]");
    if (!key || e.button !== 0) return;
    e.preventDefault();
    keyBox.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, +key.dataset.note);
    keyDown(+key.dataset.note, e.pointerId);
  });
  on(keyBox, "pointermove", (e) => {
    if (!pointers.has(e.pointerId)) return;
    let p = +(document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-note]")?.dataset.note || 0);
    if (p === pointers.get(e.pointerId)) return;
    keyUp(e.pointerId);
    pointers.set(e.pointerId, p);
    if (p) keyDown(p, e.pointerId);
  });
  for (const ev of ["pointercancel", "pointerup", "lostpointercapture"])
    on(keyBox, ev, (e) => {
      pointers.delete(e.pointerId);
      keyUp(e.pointerId);
    });
  keyBox.onclick = (e) => {
    if (!e.detail && e.target.closest("[data-note]")) preview(+e.target.closest("[data-note]").dataset.note);
  };

  let shown = new Set();
  function highlight() {
    const pitches = new Set([...pressedKeys.values()].map((v) => v.p));
    if (playing) {
      let t = position();
      if (ctx.currentTime >= preRoll && I.enabled(s, I.lane(s.active)) && s.mix[I.lane(s.active)].level)
        I.eachNote(notes(), t, t, (n) => pitches.add(n.p));
    }
    for (const p of shown)
      if (!pitches.has(p)) keyBox.firstChild.children[p - 21]?.classList.remove("struck");
    for (const p of pitches) if (!shown.has(p)) keyBox.firstChild.children[p - 21]?.classList.add("struck");
    for (const p of shown) if (!pitches.has(p)) viewport?.light(p, false);
    for (const p of pitches) if (!shown.has(p)) viewport?.light(p, true);
    shown = pitches;
  }
  function shiftOct(d) {
    releaseAll();
    oct = clamp(oct + d, 1, 6);
    makeKeys(true);
  }
  click("lower", () => shiftOct(-1));
  click("higher", () => shiftOct(1));
  on(
    window,
    "keydown",
    (e) => {
      if (!ready || root.inert || $(".freshVeil") || e.altKey || e.target === el("soundName")) return;
      if (e.key === "Escape" && viewport?.cancelSlice?.()) {
        e.preventDefault();
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) {
          dismiss();
          hidePop();
          bpm.blur();
          playing ? pause() : play();
        }
        return;
      }
      if (e.target === bpm || trigger || !pop.hidden || e.defaultPrevented) return;
      if (viewport && e.key === "Home" && !e.target.matches("input,.seekGrip")) {
        e.preventDefault();
        if (!e.repeat) {
          seek(0);
          viewport.pan(0);
          if (playing && follow) viewport.follow(0, true);
        }
        return;
      }
      const k = e.key.toLowerCase(),
        cmd = e.ctrlKey || e.metaKey;
      if (cmd) {
        if (k === "z" || k === "y") {
          e.preventDefault();
          el(e.shiftKey || k === "y" ? "redo" : "undo").click();
        } else if (tab === 0 && ["a", "x", "c", "v", "d"].includes(k)) {
          e.preventDefault();
          edit(k);
        }
        return;
      }
      if (
        tab === 0 &&
        ["Delete", "Backspace", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key) &&
        selectedSet.size &&
        !e.target.matches("input")
      ) {
        e.preventDefault();
        edit(e.key);
        return;
      }
      if (e.repeat) return;
      if (e.code === "Backquote") {
        e.preventDefault();
        shiftOct(e.shiftKey ? 1 : -1);
      }
      let n = extra[e.code] ?? positions.indexOf(e.code);
      if (n >= 0) {
        e.preventDefault();
        e.stopPropagation();
        keyDown(12 * (oct + 1) + n, e.code);
      }
    },
    { capture: true },
  );
  on(window, "keyup", (e) => keyUp(e.code));
  on(window, "blur", releaseAll);
  on(document, "visibilitychange", () => {
    if (document.hidden) pause();
  });

  // Roll and sequencer share bar navigation and transport.

  function paint() {
    const t = position();
    el("time").textContent = pad(1 + Math.floor(t / 16)) + "." + pad(1 + Math.floor((t % 16) / 4));
    viewport?.line(t);
    highlight();
  }
  // The play range and the editing surface have different lengths. Keep
  // the next four bars editable without adding silence to loops or exports.
  const ahead = 64;
  const extent = () => total() + ahead;
  const barOptions = () =>
    Array.from(new Set([1, 2, 4, 8, 12, 16, s.bars - 4, s.bars, s.bars + 4].filter((v) => v > 0)))
      .sort((a, b) => a - b)
      .map((n) => [n, n + " bar" + (n === 1 ? "" : "s")]);
  function extend(last) {
    if (last > total()) {
      const previous = total(),
        now = clock();
      if (playing && loop && !rangeEnd && now >= previous) {
        // Keep phase when the old loop has already wrapped.
        const elapsed = Math.floor(now / previous) * previous;
        origin += I.seconds(s, elapsed);
        scheduled -= elapsed;
      }
      s.bars += 4 * Math.ceil((last - previous) / ahead);
      for (const a of s.steps) while (a.length < total()) a.push(0);
      viewport?.resizeTime();
    }
  }
  function edit(command) {
    hidePop();
    let arr = notes().filter((n) => selectedSet.has(n));
    if (command === "a") {
      selectedSet = new Set(notes());
      viewport?.draw();
      return;
    }
    if (command === "v" || command === "d") {
      const src = command === "v" ? clipboard : arr;
      if (!src.length) return message(command === "v" ? "Copy some notes first" : "Select notes first");
      const start = Math.min(...src.map((n) => n.t)),
        end = Math.max(...src.map((n) => n.t + n.d));
      const at = command === "d" ? end : round(position());
      remember();
      extend(at + end - start);
      const added = src.map((n) => ({ ...n, t: n.t - start + at }));
      putGroup(added);
      selectedSet = new Set(added);
      viewport?.draw();
      viewport?.show(added[0]);
      for (const n of added.slice(0, 28)) viewport?.form(n);
      auto();
      return;
    }
    if (!arr.length) return message("Select notes first");
    if (command === "c" || command === "x") {
      clipboard = clone(arr);
      message("Copied " + arr.length + (arr.length === 1 ? " note" : " notes"));
      if (command === "c") return;
    }
    remember();
    if (["Delete", "Backspace", "x"].includes(command)) {
      for (const n of arr.slice(0, 30)) viewport?.form(n, true);
      active().notes = notes().filter((n) => !selectedSet.has(n));
      selectedSet.clear();
    } else {
      const shift = command === "ArrowUp" ? 1 : command === "ArrowDown" ? -1 : 0,
        dt = command === "ArrowLeft" ? -snap : command === "ArrowRight" ? snap : 0;
      if (dt > 0) extend(arr.reduce((end, n) => Math.max(end, n.t + n.d + dt), 0));
      for (const n of arr) {
        n.p = clamp(n.p + shift, 21, 108);
        n.t = clamp(n.t + dt, 0, total() - n.d);
        if (command === "q") {
          n.t = clamp(round(n.t), 0, total() - n.d);
          n.j = 0;
        }
        if (command === "h") {
          n.v = clamp(n.v + Math.round(Math.random() * 16 - 8), 1, 127);
          n.j = (Math.random() - 0.5) * 0.12;
        }
      }
      putGroup(arr);
    }
    viewport?.draw();
    auto();
  }
  function buildRoll() {
    score(false);
  }
  function buildDrums() {
    score(true);
  }
  function score(drums) {
    ctrl.innerHTML =
      (drums
        ? select(
            "beat",
            "Choose a drum pattern",
            Object.keys(I.grooves).concat(s.groove === "Custom" ? ["Custom"] : []),
            s.groove,
          ) + btn("repeat", "Repeat this bar", "copy")
        : '<div class="editmode">' +
          btn("draw", "Draw notes", "pen") +
          btn("brush", "Paint notes", "brush") +
          btn("select", "Select notes", "select") +
          btn("erase", "Erase notes", "cut") +
          btn("blade", "Blade", "blade") +
          "</div>" +
          btn("ghost", "Onion skin", "ghost") +
          select(
            "snap",
            "Snap to grid",
            [
              [4, "1/4"],
              [2, "1/8"],
              [1, "1/16"],
              [0.5, "1/32"],
              [0.25, "1/64"],
            ],
            snap,
          )) +
      select("bars", "Composition length", barOptions(), s.bars) +
      btn("actions", "Editing and playback options", "more");
    change("bars", (v) => {
      stop();
      remember();
      rangeStart = rangeEnd = 0;
      s.bars = +v;
      for (const a of s.steps) while (a.length < total()) a.push(0);
      viewStart = 0;
      render();
    });
    if (!drums) {
      const tools = ["draw", "brush", "select", "erase", "blade"];
      const selectTool = (k) => {
        $(".editmode").style.setProperty("--index", tools.indexOf(k));
        tool = k;
        root.dataset.tool = k;
        for (const a of tools) pressed(a, k === a);
      };
      for (const k of tools) click(k, () => selectTool(k));
      selectTool(tool);
      pressed("ghost", onion);
      click("ghost", () => {
        onion = !onion;
        pressed("ghost", onion);
        draw();
        message(onion ? "Other layers visible" : "Other layers hidden");
      });
      change("snap", (v) => {
        snap = +v;
        stepSize = Math.max(snap, round(stepSize));
        layout();
      });
    } else {
      root.dataset.tool = "brush";
      change("beat", (v) => {
        if (v === "Custom") {
          el("beat").value = el("beat").querySelector("span").textContent = s.groove;
          return;
        }
        remember();
        s.groove = v;
        s.steps = I.pattern(v, s.bars);
        draw();
      });
      click("repeat", () => {
        remember();
        const bar = 16 * clamp(Math.floor(position() / 16), 0, s.bars - 1);
        s.steps = s.steps.map((a) => Array.from({ length: total() }, (_, j) => a[bar + (j % 16)]));
        custom();
        draw();
        message("Bar " + (1 + bar / 16) + " repeated");
      });
    }
    const rows = drums ? 6 : 88;
    const actions = [
      ...(!drums
        ? [
            ["a", "Select all"],
            ["c", "Copy"],
            ["x", "Cut"],
            ["v", "Paste at playhead"],
            ["d", "Duplicate"],
            ["Delete", "Delete selection"],
            ["q", "Quantize"],
            ["h", "Humanize"],
          ]
        : []),
      ["count", "Count in"],
      ["loopall", "Clear loop range"],
    ];
    if (!drums && s.layers.length > 1) actions.push(["remove", "Remove layer " + (s.active + 1)]);
    click("actions", (event) => {
      openPop(
        "actions",
        event,
        '<div class="editItems">' + actions.map(([k, t]) => btn("act" + k, t, null, t)).join("") + "</div>",
      );
      if (pop.hidden) return;
      pressed("actcount", countIn);
      for (const [k] of actions)
        click("act" + k, () => {
          if (k === "remove") {
            removeLayer();
            return;
          }
          if (k === "count") {
            countIn = !countIn;
            pressed("actcount", countIn);
          } else if (k === "loopall") {
            clearLoop();
            hidePop();
          } else edit(k);
        });
    });
    scene.innerHTML =
      '<div class="score ' +
      (drums ? "beatScore" : "pitchScore") +
      '">' +
      '<div class="zoomBtns">' +
      btn("zoomOut", "Zoom out", "minus") +
      btn("zoomIn", "Zoom in", "plus") +
      "</div>" +
      '<div class="mini horizontal" role="scrollbar" tabindex="0" aria-label="Score overview" aria-orientation="horizontal" aria-controls="score-grid"><canvas></canvas><i></i></div>' +
      '<div class="rulerClip"><div class="ruler" data-hit></div></div>' +
      '<div class="pitchClip"><div class="pitch" data-hit></div></div>' +
      '<div id="score-grid" class="grid" tabindex="0" aria-label="' +
      (drums ? "Drum pattern" : "Piano roll") +
      '"><div class="paper"></div><div class="selectionBox" hidden></div></div>' +
      (!drums
        ? '<div class="mini vertical" role="scrollbar" aria-label="Pitch overview" tabindex="0" aria-controls="score-grid"><canvas></canvas><i></i></div><div class="velname" data-hit>Vel</div><div class="velClip"><div class="velocity"></div></div>'
        : '<div class="swing"><label>Swing <output>' +
          s.swing +
          "%</output></label>" +
          range("swing", "Swing", s.swing, 0, 48) +
          "</div>") +
      '<div class="lineCase"><div class="playline"><span class="seekGrip" role="slider" tabindex="0" aria-label="Playhead" aria-valuemin="0" data-tip="Drag to seek"></span></div></div></div>';
    const grid = $(".grid"),
      paper = $(".paper"),
      pitch = $(".pitch"),
      ruler = $(".ruler"),
      vel = $(".velocity"),
      box = $(".selectionBox"),
      lineNode = $(".playline"),
      grip = $(".seekGrip");
    let unit,
      row,
      W,
      H,
      X,
      Y,
      wide,
      high,
      drag,
      history = false,
      cursor = -1,
      touch,
      flush = 0,
      glideTarget = null,
      catchUp = null,
      previousTime = null;
    const xMap = $(".horizontal"),
      yMap = $(".vertical");

    // Recycle timeline marks and drum pads in bar-sized chunks. DOM work
    // stays proportional to the viewport even hundreds of bars into a score.
    let shownStart = -1,
      shownEnd = 0;
    const cells = new Map(),
      inkNodes = new Map(),
      velocities = new Map();
    let upper = -1,
      lower = -1;
    // Keep the current bar, its neighbours and a few pitch rows in reserve.
    // Nodes crossing a window boundary stay alive, including sustained trails.
    function visibleNotes(force, first, end) {
      const top = Math.max(0, Math.floor(Y / row / 6) * 6 - 6);
      const bottom = Math.min(rows, Math.ceil((Y + H) / row / 6) * 6 + 6);
      if (!force && first === shownStart && end === shownEnd && top === upper && bottom === lower) return;
      upper = top;
      lower = bottom;
      const blocks = new Set(),
        stems = new Set();
      const left = document.createDocumentFragment(),
        bars = document.createDocumentFragment();
      for (const [layerIndex, part] of s.layers.entries()) {
        const ghost = layerIndex !== s.active;
        if (ghost && !onion) continue;
        I.eachNote(part.notes, first, Math.min(end, total()), (n, i) => {
          if (n.t >= total()) return;
          const selected = !ghost && selectedSet.has(n);
          if (!ghost && n.t >= first) {
            stems.add(n);
            let stem = velocities.get(n);
            if (!stem) {
              stem = document.createElement("i");
              velocities.set(n, stem);
              bars.append(stem);
            }
            if (force || !stem.isConnected) {
              stem.className = selected ? "stem selected" : "stem";
              stem.dataset.index = i;
              stem.style.left = n.t * unit + "px";
              stem.style.setProperty("--vel", (100 * n.v) / 127 + "%");
            }
          }
          const lane = 108 - n.p;
          if (lane < top || lane >= bottom) return;
          blocks.add(n);
          let b = inkNodes.get(n);
          if (!b) {
            b = document.createElement("div");
            inkNodes.set(n, b);
            if (!ghost) b.append(document.createElement("i"));
            left.append(b);
          } else if (!force) return;
          b.className = ghost ? "shadowNote" : selected ? "block selected" : "block";
          if (!ghost) {
            b.dataset.index = i;
            b.dataset.tip = note(n.p) + " · " + n.v;
          }
          Object.assign(b.style, {
            left: unit * n.t + "px",
            top: lane * row + "px",
            width: Math.max(3, unit * Math.min(n.d, total() - n.t) - 2) + "px",
            height: row - 2 + "px",
          });
          b.style.setProperty("--energy", 0.53 + n.v * 0.0035);
        });
      }
      for (const [n, b] of inkNodes)
        if (!blocks.has(n)) {
          glowing.delete(n);
          inkNodes.delete(n);
          b.remove();
        }
      for (const [n, b] of velocities)
        if (!stems.has(n)) {
          velocities.delete(n);
          b.remove();
        }
      paper.append(left);
      vel.append(bars);
    }
    function showWindow(force = false) {
      const first = Math.max(0, Math.floor(X / unit / 16) * 16 - 16);
      const end = Math.min(extent(), Math.ceil((X + W) / unit / 16) * 16 + 16);
      if (!drums) visibleNotes(force, first, end);
      if (!force && shownStart === first && shownEnd === end) return;
      shownStart = first;
      shownEnd = end;
      let marks = "";
      for (let j = first; j < end; j += 4) {
        const preview = j >= total();
        marks +=
          '<span class="' +
          (j % 16 ? "" : "downbeat ") +
          (preview ? "future" : "") +
          '" style="left:' +
          j * unit +
          "px;width:" +
          4 * unit +
          'px">' +
          pad(Math.floor(j / 16) + 1) +
          "." +
          (1 + ((j / 4) % 4)) +
          "</span>";
      }
      ruler.innerHTML = marks + '<i class="loopShade"></i>';
      loopBand();
      if (!drums) return;
      for (const [j, buttons] of cells)
        if (j < first || j >= end) {
          for (const b of buttons) b.remove();
          cells.delete(j);
        }
      const fragment = document.createDocumentFragment();
      for (let j = first; j < end; j++) {
        if (!force && cells.has(j)) continue;
        const lane = cells.get(j) || [];
        for (let i = 0; i < 6; i++) {
          const v = j < total() ? s.steps[i][j] : 0;
          let b = lane[i];
          if (!b) {
            b = lane[i] = document.createElement("button");
            b.tabIndex = -1;
            b.dataset.lane = i;
            b.dataset.step = j;
            b.setAttribute("aria-label", I.tracks[i + 1] + " step " + (j + 1));
            fragment.appendChild(b);
          }
          b.setAttribute("aria-pressed", !!v);
          b.className =
            "padHit" +
            (v && v < 80 ? " ghost" : "") +
            (j % 4 === 0 ? " quarterPad" : "") +
            (j >= total() ? " future" : "");
          b.style.cssText =
            "left:" + j * unit + "px;top:" + i * row + "px;width:" + unit + "px;height:" + row + "px";
        }
        cells.set(j, lane);
      }
      paper.appendChild(fragment);
      cursor = -1;
    }
    function resizeTime(growing = true) {
      grip.setAttribute("aria-valuemax", total() * 4 - 1);
      wide = unit * extent();
      for (const a of [paper, ruler, vel].filter(Boolean)) a.style.width = wide + "px";
      paper.style.setProperty("--end", unit * total() + "px");
      if (growing) {
        const control = el("bars");
        choices.bars = barOptions().map(([n, label]) => [String(n), label]);
        control.value = s.bars;
        control.querySelector("span").textContent = s.bars + " bars";
        fx.form(control, null, "detail");
        showWindow(true);
        pan(viewStart);
        mapDraw(xMap);
      }
    }
    function layout() {
      W = grid.clientWidth;
      H = grid.clientHeight;
      unit = Math.max(W / extent(), (drums ? (mobile() ? 28 : 48) : mobile() ? 20 : 33) * zoom);
      row = drums ? H / 6 : octHeight;
      resizeTime(false);
      high = rows * row;
      for (const a of [paper, pitch, ruler, vel].filter(Boolean)) {
        if (a === paper || a === pitch) a.style.height = high + "px";
      }
      paper.style.setProperty("--step", unit * (drums ? 1 : snap) + "px");
      paper.style.setProperty("--quarter", 4 * unit + "px");
      paper.style.setProperty("--bar", 16 * unit + "px");
      pitch.innerHTML = Array.from({ length: rows }, (_, i) =>
        drums
          ? '<button data-lane="' + i + '">' + I.tracks[i + 1] + "</button>"
          : '<button tabindex="-1" class="' +
            (black(108 - i) ? "flat" : "natural") +
            '" data-pitch="' +
            (108 - i) +
            '">' +
            "<span>" +
            note(108 - i) +
            "</span></button>",
      ).join("");
      for (const p of shown) viewport?.light(p, true);
      pitch.style.gridTemplateRows = "repeat(" + rows + ",1fr)";
      if (!drums) {
        if (!paper.firstChild) {
          const lanes = document.createDocumentFragment();
          for (let i = 0; i < rows; i++) {
            const lane = document.createElement("div");
            lane.className = "toneRow" + (black(108 - i) ? " minor" : "");
            lanes.append(lane);
          }
          paper.prepend(lanes);
        }
        for (const lane of paper.querySelectorAll(".toneRow")) lane.style.height = row + "px";
      }
      pan(viewStart, (108 - viewPitch + 0.5) * row - H / 2);
      draw();
    }
    function pan(t, top = Y, time = position()) {
      X = clamp(t * unit, 0, Math.max(0, wide - W));
      Y = drums ? 0 : clamp(top, 0, Math.max(0, high - H));
      viewStart = X / unit;
      showWindow();
      if (!drums) viewPitch = 108.5 - (Y + H / 2) / row;
      paper.style.transform = "translate3d(" + -X + "px," + -Y + "px,0)";
      pitch.style.transform = "translate3d(0," + -Y + "px,0)";
      ruler.style.transform = "translate3d(" + -X + "px,0,0)";
      if (vel) vel.style.transform = ruler.style.transform;
      for (const [m, pos, size, full] of [
        [xMap, X, W, wide],
        [yMap, Y, H, high],
      ]) {
        if (!m) continue;
        const axis = m === xMap ? "width" : "height",
          p = m === xMap ? "left" : "top",
          thumb = m.lastChild;
        thumb.style[p] = (100 * Math.max(0, pos)) / full + "%";
        thumb.style[axis] = (100 * (Math.min(full, pos + size) - Math.max(0, pos))) / full + "%";
        m.setAttribute("aria-valuenow", Math.round(100 * clamp(pos / Math.max(1, full - size), 0, 1)));
      }
      line(time);
    }
    function mapDraw(m) {
      if (!m) return;
      const canvas = m.firstChild;
      canvas.width = m.clientWidth * 2;
      canvas.height = m.clientHeight * 2;
      const g = canvas.getContext("2d"),
        w = canvas.width,
        h = canvas.height;
      if (m === xMap) {
        const end = (w * total()) / extent();
        g.fillStyle = "#000b";
        g.fillRect(end, 0, w - end, h);
        g.fillStyle = "#fff6";
        g.fillRect(end, 0, 2, h);
      }
      if (drums) {
        g.fillStyle = "#eee";
        s.steps.forEach((a, i) =>
          a.slice(0, total()).forEach((v, t) => {
            if (v) g.fillRect((t * w) / extent(), (i * h) / 6, Math.max(1, (w / extent()) * 0.83), h / 7);
          }),
        );
        return;
      }
      s.layers.forEach((l, i) => {
        if (i !== s.active && !onion) return;
        g.fillStyle = i === s.active ? "#fff" : "#ffffff4a";
        for (const n of l.notes) {
          if (n.t >= total()) continue;
          g.fillRect(
            (n.t * w) / extent(),
            ((108 - n.p) * h) / 88,
            Math.max(2, (n.d * w) / extent()),
            Math.max(2, h / 88),
          );
        }
      });
    }
    let last = -1,
      lastSpark = 0;
    const glowing = new Map();
    function release() {
      last = cursor = -1;
      for (const b of glowing.values()) b.classList.remove("sounding");
      glowing.clear();
      for (const b of paper.querySelectorAll(".current")) b.classList.remove("current");
    }
    function draw() {
      release();
      showWindow(true);
      mapDraw(xMap);
      mapDraw(yMap);
      line(position());
    }
    function line(t) {
      const x = t * unit - X;
      lineNode.hidden = x < -0.01 || x > W + 0.01;
      const tick = Math.round(t * 4);
      if (grip.dataset.tick !== String(tick)) {
        grip.dataset.tick = tick;
        grip.setAttribute("aria-valuenow", tick);
        grip.setAttribute(
          "aria-valuetext",
          "Bar " + (Math.floor(t / 16) + 1) + ", beat " + (Math.floor((t % 16) / 4) + 1),
        );
      }
      lineNode.style.transform = "translate3d(" + x + "px,0,0)";
      if (drums && playing && cursor !== Math.floor(t)) {
        for (const b of paper.querySelectorAll(".current")) b.classList.remove("current");
        cursor = Math.floor(t);
        if (playing)
          for (const b of paper.querySelectorAll('[data-step="' + cursor + '"]')) b.classList.add("current");
      }
    }
    function loopBand() {
      const n = ruler.lastChild;
      n.hidden = !rangeEnd;
      n.style.left = rangeStart * unit + "px";
      n.style.width = (rangeEnd - rangeStart) * unit + "px";
    }
    function clearLoop() {
      const was = playing;
      if (was) pause();
      rangeStart = rangeEnd = 0;
      loopBand();
      if (was) play();
    }
    // Ruler taps seek to 1/64. Grabbing the marker scrubs continuously;
    // dragging empty ruler space still selects the loop, including on touch.
    let mark, scrub;
    const timeAt = (clientX) =>
      clamp(Math.round(((clientX - grid.getBoundingClientRect().x + X) / unit) * 4) / 4, 0, total() - 0.25);
    ruler.onpointerdown = (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      haltGlide();
      mark = { x: e.clientX, t: timeAt(e.clientX) };
      ruler.setPointerCapture(e.pointerId);
    };
    ruler.onpointerup = (e) => {
      if (!mark || !e.isPrimary) return;
      const end = timeAt(e.clientX),
        start = mark.t,
        moved = Math.abs(e.clientX - mark.x);
      mark = null;
      if (moved < 6 || Math.abs(end - start) < 2) return seek(start);
      const was = playing;
      pause();
      rangeStart = Math.floor(Math.min(start, end) / 4) * 4;
      rangeEnd = Math.min(total(), (Math.floor(Math.max(start, end) / 4) + 1) * 4);
      loop = true;
      pressed("loop", true);
      loopBand();
      head = rangeStart;
      if (was) play();
      paint();
    };
    ruler.onpointercancel = () => (mark = null);
    ruler.ondblclick = clearLoop;
    grip.onpointerdown = (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      e.preventDefault();
      haltGlide();
      scrub = { was: playing, from: position() };
      pause();
      grip.setPointerCapture(e.pointerId);
      grip.classList.add("scrubbing");
    };
    grip.onpointermove = (e) => {
      if (!scrub || !e.isPrimary) return;
      const r = grid.getBoundingClientRect();
      const delta = e.clientX - clamp(e.clientX, r.left, r.right);
      if (delta) pan(clamp(viewStart + (delta / unit) * 0.2, 0, Math.max(0, total() - W / unit)));
      head = timeAt(e.clientX);
      paint();
    };
    grip.onpointerup = (e) => {
      if (scrub && e.isPrimary) scrub.to = timeAt(e.clientX);
    };
    grip.onlostpointercapture = () => {
      if (!scrub) return;
      const { was, from, to } = scrub;
      scrub = null;
      grip.classList.remove("scrubbing");
      if (!grid.isConnected) return;
      seek(to ?? from);
      if (was && !document.hidden) play();
    };
    grip.ondblclick = clearLoop;
    grip.onkeydown = (e) => {
      const delta = e.shiftKey ? 16 : 1;
      const t = {
        Home: 0,
        End: total() - 0.25,
        ArrowLeft: position() - delta,
        ArrowRight: position() + delta,
      }[e.key];
      if (typeof t !== "number") return;
      e.preventDefault();
      seek(t);
      if (lineNode.hidden) {
        pan(head - (0.32 * W) / unit);
        if (playing && follow) followCursor(head, true);
      }
    };
    function haltGlide() {
      cancelAnimationFrame(flush);
      glideTarget = null;
    }
    function manual() {
      if (follow && playing) {
        follow = false;
        pressed("follow", false);
      }
    }
    function glide(x, y) {
      if (x !== X) manual();
      haltGlide();
      x = clamp(x, 0, Math.max(0, wide - W));
      y = clamp(y, 0, Math.max(0, high - H));
      glideTarget = { x, y };
      let from = X,
        start = performance.now(),
        old = Y;
      const update = (now) => {
        if (!grid.isConnected) return;
        let t = reduceMotion() ? 1 : clamp((now - start) / 185, 0, 1);
        let f = 1 - (1 - t) ** 3;
        pan((from === x && follow && playing ? X : from + (x - from) * f) / unit, old + (y - old) * f);
        if (t < 1) flush = requestAnimationFrame(update);
        else glideTarget = null;
      };
      flush = requestAnimationFrame(update);
    }
    function scale(d, pivot = 0.5) {
      haltGlide();
      manual();
      const anchor = (X + W * pivot) / unit;
      zoom = clamp(zoom * d, 0.42, 3);
      layout();
      pan(anchor - (pivot * W) / unit);
    }
    click("zoomIn", () => scale(1.24));
    click("zoomOut", () => scale(1 / 1.24));
    grid.onwheel = (e) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        scale(e.deltaY < 0 ? 1.11 : 1 / 1.11, (e.clientX - grid.getBoundingClientRect().x) / W);
        return;
      }
      const horizontal = drums || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY);
      const delta = horizontal ? e.deltaX || e.deltaY : e.deltaY;
      if (Math.abs(delta) < 41 && !glideTarget) {
        if (horizontal) manual();
        pan((X + (horizontal ? delta : 0)) / unit, Y + (horizontal ? 0 : delta));
      } else
        glide(
          horizontal ? (glideTarget?.x ?? X) + delta : X,
          (glideTarget?.y ?? Y) + (horizontal ? 0 : delta),
        );
    };
    for (const m of [xMap, yMap].filter(Boolean)) {
      const vert = m === yMap;
      let grab = null;
      const target = (e) => {
        const r = m.getBoundingClientRect();
        return vert ? ((e.clientY - r.y) / r.height) * high : ((e.clientX - r.x) / r.width) * wide;
      };
      const move = (e) => {
        const next = target(e) - grab;
        pan(vert ? viewStart : next / unit, vert ? next : Y);
      };
      m.onpointerdown = (e) => {
        if (!vert) manual();
        haltGlide();
        m.setPointerCapture(e.pointerId);
        grab = e.target === m.lastChild ? target(e) - (vert ? Y : X) : (vert ? H : W) / 2;
        move(e);
      };
      m.onpointermove = (e) => {
        if (grab !== null) move(e);
      };
      m.onlostpointercapture = () => (grab = null);
      m.onkeydown = (e) => {
        if (e.key.startsWith("Arrow")) {
          e.preventDefault();
          let d = ["ArrowUp", "ArrowLeft"].includes(e.key) ? -1 : 1;
          glide(X + (vert ? 0 : d * unit * 4), Y + (vert ? d * row * 3 : 0));
        }
      };
    }
    pitch.onpointerdown = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      drums ? audition(+b.dataset.lane + 1) : preview(+b.dataset.pitch);
    };
    const getCell = (i, j) => cells.get(j)?.[i];
    const find = (n) => inkNodes.get(n);
    function form(n, out = false) {
      const b = find(n);
      if (b) fx.note(b, out);
    }
    const custom = () => {
      el("beat").value = el("beat").querySelector("span").textContent = s.groove = "Custom";
    };
    function locationOf(e) {
      const r = grid.getBoundingClientRect(),
        x = (e.clientX - r.x + X) / unit,
        y = (e.clientY - r.y + Y) / row;
      return {
        x,
        y,
        p: clamp(108 - Math.floor(y), 21, 108),
        t: clamp(Math.floor(x / snap) * snap, 0, extent() - snap),
      };
    }

    function stamp() {
      if (!history) {
        remember();
        history = true;
      }
    }
    function brush(q) {
      if (q.x < 0 || q.x >= extent()) return;
      const coord = drums ? Math.floor(q.x) : q.t;
      if (drag.last === coord + ":" + (drums ? Math.floor(q.y) : q.p)) return;
      drag.last = coord + ":" + (drums ? Math.floor(q.y) : q.p);
      if (drums) {
        const i = clamp(Math.floor(q.y), 0, 5),
          b = getCell(i, coord),
          v = drag.value;
        if (coord >= total() && !v) return;
        if (coord < total() && s.steps[i][coord] === v) return;
        stamp();
        extend(coord + 1);
        s.steps[i][coord] = v;
        custom();
        b?.setAttribute("aria-pressed", !!v);
        b?.classList.toggle("ghost", v > 0 && v < 80);
        if (v && !playing) audition(i + 1);
        fx.note(b, !v);
        mapDraw(xMap);
        return;
      }
      if (drag.type === "erase") {
        const n = notes().find((n) => n.p === q.p && n.t <= q.x && q.x < n.t + n.d);
        if (!n) return;
        stamp();
        form(n, true);
        selectedSet.delete(n);
        notes().splice(notes().indexOf(n), 1);
        draw();
      } else {
        stamp();
        extend(q.t + snap);
        const n = { t: q.t, p: q.p, v: 96, d: snap };
        put(n);
        draw();
        form(n);
        if (!playing) preview(n.p);
      }
    }
    grid.oncontextmenu = (e) => e.preventDefault();
    // Work in score coordinates. Clip a straight segment against the
    // painted part of each pitch lane, including the two end notes.
    function slices(a, b) {
      const dx = b.x - a.x,
        dy = b.y - a.y,
        result = [];
      for (const n of notes()) {
        if (n.d < 0.5 || n.t >= total()) continue;
        const mid = 108.5 - n.p,
          half = 0.5 - 1 / row;
        let enter = 0,
          leave = 1;
        for (const [pos, delta, lo, hi] of [
          [a.y, dy, mid - half, mid + half],
          [a.x, dx, n.t, Math.min(total(), n.t + n.d)],
        ]) {
          if (Math.abs(delta) < 1e-7) {
            if (pos < lo || pos > hi) leave = -1;
          } else {
            const first = (lo - pos) / delta,
              last = (hi - pos) / delta;
            enter = Math.max(enter, Math.min(first, last));
            leave = Math.min(leave, Math.max(first, last));
          }
        }
        if (enter > leave) continue;
        const u = Math.abs(dy) > 1e-7 ? clamp((mid - a.y) / dy, enter, leave) : (enter + leave) / 2;
        const cut = Math.round(4 * (a.x + dx * u)) / 4;
        if (cut - n.t >= 0.25 && n.t + n.d - cut >= 0.25 && cut < total()) result.push({ n, cut, mid });
      }
      return result;
    }
    function traceBlade(q) {
      const a = drag.q,
        dx = (q.x - a.x) * unit,
        dy = (q.y - a.y) * row;
      const line = drag.overlay.firstChild;
      line.style.width = Math.max(1, Math.hypot(dx, dy)) + "px";
      line.style.transform =
        "translate(" +
        (a.x * unit - X) +
        "px," +
        (a.y * row - Y) +
        "px) rotate(" +
        Math.atan2(dy, dx) +
        "rad)";
      const marks = drag.overlay.lastChild;
      const plan = slices(a, q);
      while (marks.childElementCount > plan.length) marks.lastChild.remove();
      plan.forEach(({ cut, mid }, i) => {
        const mark = marks.children[i] || marks.appendChild(document.createElement("i"));
        mark.style.transform =
          "translate(" + (cut * unit - X - 1) + "px," + ((mid - 0.5) * row - Y - 2) + "px)";
        mark.style.height = row + 4 + "px";
      });
    }
    grid.onpointerup = (e) => {
      if (drag?.type !== "blade" || drag.id !== e.pointerId) return;
      const plan = slices(drag.q, locationOf(e));
      if (!plan.length) return;
      stamp();
      for (const { n, cut } of plan) {
        const right = { ...n, t: cut, d: n.t + n.d - cut };
        n.d = cut - n.t;
        notes().push(right);
        if (selectedSet.has(n)) selectedSet.add(right);
      }
      draw();
      for (const { n } of plan) {
        const part = find(n);
        if (part) fx.edge(part, true);
      }
    };
    grid.onpointerdown = (e) => {
      if (drag) return;
      e.preventDefault();
      fx.finish(scene);
      finishChoice();
      hideTip();
      haltGlide();
      const q = locationOf(e),
        hit = e.target.closest(".block"),
        n = hit && notes()[hit.dataset.index];
      if (q.x < 0 || q.x >= extent()) return;
      grid.setPointerCapture(e.pointerId);
      history = false;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, q, type: e.button === 2 ? "erase" : tool };
      if (e.button === 1 || e.altKey) {
        manual();
        Object.assign(drag, { type: "pan", left: X, top: Y });
        return;
      }
      if (drums) {
        const i = clamp(Math.floor(q.y), 0, 5);
        drag.value =
          e.button === 2 || (q.x < total() && s.steps[i][Math.floor(q.x)]) ? 0 : e.shiftKey ? 56 : 106;
        brush(q);
        return;
      }
      if (["brush", "erase"].includes(drag.type)) {
        selectedSet.clear();
        brush(q);
        return;
      }
      if (drag.type === "blade") {
        manual();
        const overlay = (drag.overlay = document.createElement("div"));
        overlay.className = "bladeGuide";
        overlay.setAttribute("aria-hidden", "true");
        overlay.innerHTML = "<b></b><div></div>";
        grid.appendChild(overlay);
        traceBlade(q);
        return;
      }
      if ((tool === "select" && !n) || (e.shiftKey && !n)) {
        drag.type = "marquee";
        drag.before = e.shiftKey ? new Set(selectedSet) : new Set();
        selectedSet = new Set(drag.before);
        draw();
        return;
      }
      if (n && e.shiftKey) {
        if (selectedSet.has(n)) selectedSet.delete(n);
        else selectedSet.add(n);
        drag.type = "toggle";
        draw();
        return;
      }
      const current = n || { p: q.p, t: q.t, d: stepSize, v: 96 };
      if (!n) {
        stamp();
        extend(q.t + stepSize);
        put(current);
      }
      if (!selectedSet.has(current)) selectedSet = new Set([current]);
      drag.type = !n
        ? "new"
        : e.clientX > hit.getBoundingClientRect().right - Math.min(11, hit.offsetWidth * 0.32)
          ? "size"
          : "move";
      drag.items = notes()
        .filter((k) => selectedSet.has(k))
        .map((k) => ({ n: k, ...k }));
      drag.target = current;
      drag.prev = current.p;
      draw();
      if (!n) form(current);
      preview(current.p);
    };
    grid.onpointermove = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 3) return;
      drag.moved = true;
      if (drag.type === "pan") {
        pan((drag.left - dx) / unit, drag.top - dy);
        return;
      }
      const q = locationOf(e);
      if (drag.type === "blade") {
        traceBlade(q);
        return;
      }
      if (drums || ["erase", "brush"].includes(drag.type)) {
        const last = drag.pointer || drag.q,
          count = Math.ceil(Math.max(Math.abs(last.x - q.x) / (drums ? 1 : snap), Math.abs(last.y - q.y)));
        for (let i = 1; i <= count; i++) {
          const x = last.x + ((q.x - last.x) * i) / count,
            y = last.y + ((q.y - last.y) * i) / count;
          brush({ x, y, t: Math.floor(x / snap) * snap, p: clamp(108 - Math.floor(y), 21, 108) });
        }
        drag.pointer = q;
        return;
      }
      if (drag.type === "toggle") return;
      if (drag.type === "marquee") {
        const x0 = Math.min(q.x, drag.q.x),
          x1 = Math.max(q.x, drag.q.x),
          y0 = Math.min(q.y, drag.q.y),
          y1 = Math.max(q.y, drag.q.y);
        box.hidden = false;
        Object.assign(box.style, {
          left: x0 * unit - X + "px",
          top: y0 * row - Y + "px",
          width: (x1 - x0) * unit + "px",
          height: (y1 - y0) * row + "px",
        });
        selectedSet = new Set(drag.before);
        for (const n of notes())
          if (n.t < x1 && n.t + n.d > x0 && 108 - n.p < y1 && 109 - n.p > y0) selectedSet.add(n);
        for (const b of paper.querySelectorAll(".block"))
          b.classList.toggle("selected", selectedSet.has(notes()[b.dataset.index]));
        return;
      }
      stamp();
      const list = drag.items;
      const delta = round(dx / unit);
      if (delta > 0)
        extend(list.reduce((end, a) => Math.max(end, a.t + delta + (drag.type === "new" ? snap : a.d)), 0));
      const dt = clamp(
        delta,
        -Math.min(...list.map((a) => a.t)),
        total() - Math.max(...list.map((a) => a.t + a.d)),
      );
      const dp = clamp(
        -Math.round(dy / row),
        21 - Math.min(...list.map((a) => a.p)),
        108 - Math.max(...list.map((a) => a.p)),
      );
      for (const a of list) {
        const n = a.n,
          b = find(n);
        if (drag.type === "move") {
          n.t = a.t + dt;
          n.p = a.p + dp;
        } else {
          const old = n.d;
          n.d = clamp(drag.type === "new" ? delta + snap : a.d + delta, Math.min(snap, a.d), total() - n.t);
          if (b && n.d !== old) fx.edge(b, n.d < old);
          stepSize = n.d;
        }
        velocities.get(n)?.style.setProperty("left", n.t * unit + "px");
        if (!b) continue;
        Object.assign(b.style, {
          left: n.t * unit + "px",
          top: (108 - n.p) * row + "px",
          width: Math.max(3, n.d * unit - 2) + "px",
        });
        b.classList.add("placing");
      }
      I.invalidateNotes(notes());
      if (drag.prev !== drag.target.p) {
        preview(drag.target.p);
        drag.prev = drag.target.p;
      }
    };
    grid.onlostpointercapture = () => {
      if (!drag) return;
      drag.overlay?.remove();
      if (drag.items && drag.moved) {
        putGroup(drag.items.map((a) => a.n));
        draw();
        form(drag.target);
      }
      if (drag.type === "marquee") draw();
      box.hidden = true;
      drag = null;
      if (history) auto();
    };
    if (vel) {
      let noteEdit;
      const move = (e) => {
        if (!noteEdit) return;
        const r = vel.getBoundingClientRect();
        noteEdit.v = clamp(Math.round(((r.bottom - e.clientY) * 127) / r.height), 1, 127);
        $(".velname").textContent = noteEdit.v;
        // A velocity edit changes no timing or geometry.
        velocities.get(noteEdit)?.style.setProperty("--vel", (100 * noteEdit.v) / 127 + "%");
        const item = find(noteEdit);
        if (item) {
          item.style.setProperty("--energy", 0.53 + noteEdit.v * 0.0035);
          item.dataset.tip = note(noteEdit.p) + " · " + noteEdit.v;
        }
      };
      vel.onpointerdown = (e) => {
        const time = (e.clientX - vel.getBoundingClientRect().x) / unit;
        noteEdit =
          notes()[e.target.closest(".stem")?.dataset.index] ||
          notes().find((n) => n.t <= time && n.t + n.d > time);
        if (noteEdit) {
          remember();
          vel.setPointerCapture(e.pointerId);
          move(e);
        }
      };
      vel.onpointermove = move;
      vel.onlostpointercapture = () => {
        noteEdit = null;
        auto();
        $(".velname").textContent = "Vel";
      };
    } else
      dragHistory(el("swing"), (v) => {
        const t = clock();
        s.swing = v;
        if (playing) origin = ctx.currentTime - I.seconds(s, t);
        $(".swing output").textContent = v + "%";
      });
    function followCursor(t, resume = false) {
      if (drag || scrub) return;
      // Ease the camera up to playback speed around the anchor. Both
      // position and velocity match on either side of the handoff.
      const x = t * unit - 0.32 * W,
        band = 0.095 * W;
      const target = x <= -band ? 0 : x >= band ? x : (x + band) ** 2 / (4 * band);
      const now = performance.now();
      if (resume) {
        haltGlide();
        const offset = X - target;
        catchUp =
          !reduceMotion() && Math.abs(offset) > 0.5 && Math.abs(offset) < W * 2
            ? { start: now, offset }
            : null;
      } else if (previousTime !== null && t < previousTime - 0.05) catchUp = null;
      previousTime = t;
      let correction = 0;
      if (catchUp) {
        const u = clamp((now - catchUp.start) / 355, 0, 1);
        correction = catchUp.offset * (1 - u) ** 2 * (1 + 2 * u);
        if (u >= 1) catchUp = null;
      }
      const next = target + correction;
      if (Math.abs(next - X) < 0.001) line(t);
      else pan(next / unit, Y, t);
    }
    function hit(t, ms) {
      const k = Math.floor(4 * t);
      const tick = k !== last;
      const newSpark = ms - lastSpark > 40;
      const changed = last < 0 || k < last || k - last > 4;
      if (!tick && (!glowing.size || reduceMotion())) return;
      const left = grid.getBoundingClientRect().left,
        x = left + t * unit - X;
      if (tick) {
        if (drums) {
          for (let step = changed ? k : last + 1; step <= k; step++)
            if (step % 4 === 0)
              for (let i = 0; i < 6; i++) {
                if (s.steps[i][step / 4] && I.enabled(s, i + 1)) fx.hit(getCell(i, step / 4), x);
              }
        } else if (I.enabled(s, I.lane(s.active)) && s.mix[I.lane(s.active)].level) {
          I.eachNote(notes(), t, t, (n) => {
            if (glowing.has(n)) return;
            const b = find(n);
            if (!b) return;
            glowing.set(n, b);
            b.classList.add("sounding");
            if (t - n.t < 0.55) fx.hit(b, x);
          });
        }
        last = k;
      }
      for (const [n, b] of glowing) {
        if (t < n.t || t >= n.t + n.d) {
          b.classList.remove("sounding");
          glowing.delete(n);
          continue;
        }
        if (!reduceMotion()) {
          b.style.setProperty("--lit", (t - n.t) * unit + "px");
          if (newSpark) fx.hit(b, x, true);
        }
      }
      if (newSpark) lastSpark = ms;
    }
    viewport = {
      light(p, on) {
        if (!drums) pitch.children[108 - p]?.classList.toggle("lit", on);
      },
      release,
      layout,
      pan,
      resizeTime,
      clearLoop,
      follow: followCursor,
      cancelSlice() {
        if (drag?.type !== "blade") return false;
        drag.overlay.remove();
        grid.releasePointerCapture(drag.id);
        drag = null;
        return true;
      },
      draw,
      line,
      hit,
      form,
      show(n) {
        pan(n.t - (W * 0.1) / unit, (108 - n.p) * row - H * 0.5);
      },
    };
    layout();
    if (playing && follow) followCursor(position());
  }
  function knob(id, name, value, min, max, unit = "", log = false) {
    return (
      '<label class="knob" data-hit data-key="' +
      id +
      '" data-log="' +
      (log ? 1 : 0) +
      '" data-min="' +
      min +
      '" data-max="' +
      max +
      '" data-unit="' +
      unit +
      '"><div class="dial"><div class="handle"></div>' +
      range(id, name, 0, 0, 1000) +
      "</div><span>" +
      name +
      "</span><output></output></label>"
    );
  }
  function wireDial(id, obj, key, reset, draw) {
    const n = el(id),
      wrap = n.closest(".knob"),
      d = wrap.dataset,
      lo = +d.min,
      hi = +d.max,
      log = d.log === "1";
    function sync() {
      const value = obj[key],
        fraction = log ? Math.log(value / lo) / Math.log(hi / lo) : (value - lo) / (hi - lo);
      wrap.style.setProperty("--angle", fraction * 274 + "deg");
      n.value = Math.round(1000 * fraction);
      const valueText =
        id === "sustain"
          ? Math.round(value * 100) + "%"
          : d.unit === "s"
            ? value < 1
              ? Math.round(value * 1000) + " ms"
              : value.toFixed(2) + " s"
            : d.unit === "Hz"
              ? id === "rate" || id === "chorusRate"
                ? value.toFixed(1) + " Hz"
                : value >= 1000
                  ? (value / 1000).toFixed(1) + " kHz"
                  : Math.round(value) + " Hz"
              : d.unit === "Q"
                ? value.toFixed(1)
                : Math.round(value) + d.unit;
      wrap.querySelector("output").textContent = valueText;
      n.setAttribute("aria-valuetext", valueText);
      if (draw) draw();
    }
    function input(f) {
      obj[key] = log ? lo * (hi / lo) ** f : lo + (hi - lo) * f;
      if ([...I.pitchKeys, "voices"].includes(id)) obj[key] = Math.round(obj[key]);
      fx.dial(wrap, +n.value / 1000, f);
      sync();
      updateAudio();
    }
    let down = null;
    n.onpointerdown = (e) => {
      e.preventDefault();
      n.focus({ preventScroll: true });
      n.setPointerCapture(e.pointerId);
      down = { x: e.clientX, y: e.clientY, v: +n.value, id: e.pointerId, dirty: false };
    };
    n.onpointermove = (e) => {
      if (!down || down.id !== e.pointerId) return;
      if (!down.dirty) {
        remember();
        down.dirty = true;
      }
      input(
        clamp(
          down.v / 1000 + (down.y - e.clientY + (e.clientX - down.x) * 0.45) / (e.shiftKey ? 900 : 160),
          0,
          1,
        ),
      );
    };
    n.onlostpointercapture = () => (down = null);
    n.ondblclick = () => {
      remember();
      obj[key] = reset;
      sync();
      updateAudio();
    };
    n.oninput = () => {
      remember();
      input(+n.value / 1000);
    };
    n.onkeydown = (e) => {
      if (!e.key.startsWith("Arrow")) return;
      e.preventDefault();
      remember();
      input(clamp(+n.value / 1000 + (["ArrowLeft", "ArrowDown"].includes(e.key) ? -0.01 : 0.01), 0, 1));
    };
    sync();
    return { sync, input };
  }
  const filters = [
    ["cutoff", "Cutoff", 60, 18000, "Hz", true],
    ["resonance", "Resonance", 0.1, 12, "Q"],
    ["detune", "Detune", 0, 42, " ct"],
    ["vibrato", "Vibrato", 0, 48, " ct"],
    ["delay", "Delay", 0, 100, "%"],
    ["reverb", "Reverb", 0, 100, "%"],
  ];
  const env = [
    ["attack", "Attack", 0.002, 2, "s", true],
    ["decay", "Decay", 0.025, 2, "s", true],
    ["sustain", "Sustain", 0, 1, "Q"],
    ["release", "Release", 0.035, 3, "s", true],
  ];

  let liveScope = null,
    scopeMode = "master";
  function presetBank() {
    const bank = read("presets");
    if (!Array.isArray(bank)) return [];
    const sounds = [];
    for (const entry of bank) {
      try {
        sounds.push(I.preset(entry));
      } catch {
        /* Skip only unreadable entries. */
      }
    }
    return sounds;
  }
  const keyFor = (name) => "@" + name.toLowerCase();
  const presetKey = (entry) => keyFor(entry.patch.presetName);
  const familyOf = (value) => (value.startsWith("@") ? "My sounds" : I.families[value]);
  function toneLabel() {
    const p = active().patch;
    const b = el("tone");
    b.querySelector("span").textContent = p.presetName || p.name;
    b.value = p.presetName ? keyFor(p.presetName) : p.name;
    b.dataset.tip = p.presetName || "Instrument sound";
  }
  function applySound(p) {
    releaseAll();
    remember();
    active().patch = clone(p);
    toneLabel();
    updateAudio();
    if (tab >= 2) render();
    preview(12 * (oct + 1));
  }
  function presetMenu(event) {
    const layer = active();
    openPop(
      "presets",
      event,
      '<section class="patchBank" aria-label="Synth presets"><div class="fileHead"><h3>My sounds</h3>' +
        btn("dismiss", "Close presets", "exit") +
        '</div><label for="st-soundName">Preset name</label>' +
        '<input type="text" id="st-soundName" maxlength="48" autocomplete="off" placeholder="Give this sound a name" spellcheck="false">' +
        '<div class="patchActions">' +
        btn("storePatch", "Save preset on this device", "save", "Save locally") +
        btn("exportPatch", "Download preset", "export", "Download") +
        "</div>" +
        '<div class="fileStatus" role="status"></div><div class="savedSounds"></div>' +
        btn("importPatch", "Import preset", "import", "Import preset") +
        "</section>",
    );
    if (pop.hidden) return;
    const field = el("soundName"),
      info = $(".fileStatus"),
      library = $(".savedSounds");
    field.value = layer.patch.presetName || "";
    let confirmKey = "";
    const clearPrompt = () => {
      confirmKey = "";
      el("storePatch").querySelector("span").textContent = "Save locally";
      info.textContent = "";
    };
    field.oninput = clearPrompt;
    field.onkeydown = (e) => {
      if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        el("storePatch").click();
      }
    };
    function soundFile() {
      const presetName = I.cleanName(field.value);
      if (!presetName) {
        info.textContent = "Enter a preset name first.";
        field.focus();
        return;
      }
      return I.preset({ format: "nihal.synth", version: 1, patch: { ...layer.patch, presetName } });
    }
    function downloadSound(entry) {
      download(JSON.stringify(entry), "application/json", ".synth.json", entry.patch.presetName);
    }
    click("exportPatch", () => {
      const entry = soundFile();
      if (entry) downloadSound(entry);
    });
    click("storePatch", () => {
      const entry = soundFile();
      if (!entry || active() !== layer) return;
      const sounds = presetBank(),
        key = presetKey(entry);
      if (sounds.some((a) => presetKey(a) === key) && confirmKey !== key) {
        confirmKey = key;
        info.textContent = "A sound with this name already exists. Replace the saved copy?";
        el("storePatch").querySelector("span").textContent = "Replace";
        return;
      }
      if (!write("presets", [entry, ...sounds.filter((a) => presetKey(a) !== key)])) {
        info.textContent = "Storage unavailable. Download a copy instead.";
        return;
      }
      layer.patch.presetName = entry.patch.presetName;
      auto();
      toneLabel();
      hidePop();
      el("presets").focus({ preventScroll: true });
      fx.form(el("tone"), null, "detail");
      message("Preset saved on this device");
    });
    click("importPatch", () => {
      const file = document.createElement("input");
      file.type = "file";
      file.accept = ".json,application/json";
      file.onchange = async () => {
        const f = file.files[0];
        if (!f) return;
        try {
          if (f.size > 65536) throw Error();
          const entry = I.preset(JSON.parse(await f.text()));
          if (disposed || !field.isConnected || active() !== layer) return;
          hidePop();
          applySound(entry.patch);
          message("Preset loaded. Save locally to keep a copy.");
        } catch {
          if (field.isConnected) info.textContent = "Choose a valid .synth.json preset.";
        }
      };
      file.click();
    });
    for (const entry of presetBank()) {
      const row = document.createElement("div"),
        name = entry.patch.presetName;
      row.innerHTML =
        '<button class="loadSound"><span></span></button><button>' +
        glyph("export") +
        "</button><button>" +
        glyph("trash") +
        "</button>";
      const [load, save, remove] = row.children;
      load.firstChild.textContent = name;
      load.setAttribute("aria-label", "Load " + name);
      save.setAttribute("aria-label", "Download " + name);
      remove.setAttribute("aria-label", "Remove " + name);
      load.onclick = () => {
        hidePop();
        applySound(entry.patch);
      };
      save.onclick = () => downloadSound(entry);
      remove.onclick = () => {
        if (!remove.dataset.confirm) {
          clearPrompt();
          remove.dataset.confirm = "yes";
          remove.textContent = "Remove?";
          remove.setAttribute("aria-label", "Confirm removal of " + name);
          remove.onblur = () => {
            delete remove.dataset.confirm;
            remove.innerHTML = glyph("trash");
            remove.setAttribute("aria-label", "Remove " + name);
          };
          return;
        }
        if (
          write(
            "presets",
            presetBank().filter((a) => presetKey(a) !== presetKey(entry)),
          )
        ) {
          row.remove();
          clearPrompt();
          info.textContent = "Removed from this device.";
        }
      };
      library.append(row);
    }
    // All rows and the current name participate in the same dust reveal.
    fx.finish(pop);
    fx.unfold(pop, originOf(el("presets"), event));
  }

  function synth() {
    const p = active().patch,
      current = I.patch(p.name);
    const fxPage = synthTab === 1;
    ctrl.innerHTML =
      '<div class="voiceTabs">' +
      btn("voice", "Synth voice", null, "Voice") +
      btn("effects", "Synth effects", null, "FX") +
      "</div>" +
      btn("presets", "Synth presets", "library", "Presets") +
      btn("glide", "Glide between notes", null, "Glide") +
      btn("reset", "Reset sound", "undo", "Reset") +
      btn("test", "Audition sound", "play", "Test");
    click("presets", presetMenu);
    for (const [i, key] of ["voice", "effects"].entries()) {
      pressed(key, i === synthTab);
      click(key, (e) => {
        if (synthTab === i) return;
        synthTab = i;
        render(false, originOf(e.currentTarget, e));
      });
    }
    pressed("glide", p.glide);
    click("glide", () => {
      remember();
      p.glide = !p.glide;
      pressed("glide", p.glide);
      updateAudio();
    });
    click("reset", () => {
      remember();
      active().patch = current;
      toneLabel();
      updateAudio();
      render();
    });
    click("test", () => preview(12 * (oct + 1)));
    const { waveKeys, pitchKeys, phaseKeys, fineKeys } = I;
    const canMute = (key) => waveKeys.some((other) => other !== key && p[other] !== "none");
    const choicesFor = (key) => Object.entries(I.waves).filter(([wave]) => wave !== "none" || canMute(key));
    const blocks = fxPage
      ? [
          [
            "toneEq",
            "Equalizer",
            "220 Hz · 1.1 kHz · 4.5 kHz",
            [
              ["lowGain", "Bass", -12, 12, " dB"],
              ["midGain", "Mids", -12, 12, " dB"],
              ["highGain", "Treble", -12, 12, " dB"],
            ],
          ],
          ["driveRoom", "Drive & space", "", [["drive", "Drive", 0, 100, "%"], filters[5]]],
          [
            "echo",
            "Delay",
            select(
              "delaySteps",
              "Delay time",
              [
                [0.5, "1/32"],
                [1, "1/16"],
                [1.5, "1/16 dotted"],
                [2, "1/8"],
                [3, "1/8 dotted"],
                [4, "1/4"],
              ],
              p.delaySteps,
            ),
            [filters[4], ["feedback", "Feedback", 0, 75, "%"]],
          ],
          [
            "ensemble",
            "Chorus",
            "",
            [
              ["chorusRate", "Rate", 0.1, 6, "Hz", true],
              ["chorusDepth", "Depth", 0, 12, " ms"],
              ["chorus", "Chorus", 0, 100, "%"],
            ],
          ],
        ]
      : [
          ...waveKeys.map((key, i) => {
            const name = "ABC"[i];
            return [
              name.toLowerCase(),
              "Osc " + name,
              select(key, "Wave " + name, choicesFor(key), p[key]),
              [
                [pitchKeys[i], name + " pitch", -24, 24, " st"],
                [fineKeys[i], name + " fine", -50, 50, " ct"],
                [phaseKeys[i], name + " phase", 0, 360, "°"],
              ],
            ];
          }),
          [
            "filter",
            "Filter",
            select(
              "filter",
              "Filter type",
              [
                ["lowpass", "Low pass"],
                ["highpass", "High pass"],
                ["bandpass", "Band pass"],
                ["notch", "Notch"],
              ],
              p.filter,
            ),
            [filters[0], filters[1], ["sweep", "Sweep", 0, 36, " st"]],
          ],
          ["amp", "Envelope", "ADSR", env],
          [
            "mod",
            "LFO",
            select(
              "lfo",
              "LFO waveform",
              [
                ["sine", "Sine"],
                ["triangle", "Triangle"],
                ["square", "Square"],
                ["sawtooth", "Saw"],
              ],
              p.lfo,
            ),
            [["rate", "Rate", 0.1, 16, "Hz", true], filters[3], ["tremolo", "Tremolo", 0, 100, "%"]],
          ],
          [
            "sum",
            "Wave mix",
            "",
            [
              ["blend", "A / B", 0, 100, "%"],
              ["levelC", "C level", 0, 100, "%"],
              ["drive", "Drive", 0, 100, "%"],
            ],
          ],
          [
            "out",
            "Output",
            select(
              "source",
              "Scope source",
              [
                ["master", "Master"],
                ["layer", "Layer"],
              ],
              scopeMode,
            ),
            [["voices", "Unison", 1, 5, ""], filters[2], ["width", "Stereo", 0, 100, "%"]],
          ],
        ];
    scene.innerHTML =
      '<div class="voiceDesk instrumentRack ' +
      (fxPage ? "effects" : "") +
      '">' +
      blocks
        .map(
          ([id, label, selects, dials]) =>
            '<section class="module" data-module="' +
            id +
            '"><div class="scope"><div class="moduleHead"><strong>' +
            (["a", "b", "c"].includes(id) ? btn("switch" + id, "Toggle " + label, null, label) : label) +
            "</strong><div>" +
            selects +
            "</div></div>" +
            '<svg viewBox="0 0 480 145" aria-label="' +
            label +
            ' shape" preserveAspectRatio="none">' +
            (id === "sum" ? "<path/>" : "") +
            "<path/><path/><path/></svg></div>" +
            '<div class="dials" style="--count:' +
            dials.length +
            '">' +
            dials.map(([id, name, ...params]) => knob(id, name, p[id], ...params)).join("") +
            "</div></section>",
        )
        .join("") +
      "</div>";
    const desk = $(".instrumentRack"),
      modules = Object.fromEntries(Array.from(desk.children, (m) => [m.dataset.module, m]));
    desk.onscroll = () => {
      dismiss();
      hideTip();
      fx.finish(scene);
    };
    const paths = Object.fromEntries(
      Object.entries(modules).map(([id, m]) => [id, m.querySelectorAll(".scope>svg>path")]),
    );
    const graph = (id, ...lines) => paths[id].forEach((path, i) => path.setAttribute("d", lines[i] || ""));
    const readout = (id, text) => (modules[id].querySelector(".moduleHead div").textContent = text);
    const curve = (fn) =>
      Array.from(
        { length: 321 },
        (_, i) => (i ? "L" : "M") + i * 1.5 + " " + clamp(72 - 47 * fn(i / 320), 2, 143).toFixed(1),
      ).join(" ");
    const paired = () => p.wave !== "none" && p.waveB !== "none";
    const dirty = new Set();
    let raf = 0;
    function queue(key) {
      dirty.add(key);
      if (!raf) raf = requestAnimationFrame(plot);
    }
    function plot() {
      raf = 0;
      if (!desk.isConnected) return;
      const changed = (...params) => dirty.has("all") || params.some((k) => dirty.has(k));
      if (fxPage) {
        if (changed("lowGain", "midGain", "highGain")) {
          const db = (f) =>
            p.lowGain / (1 + (f / 0.35) ** 6) +
            p.midGain * Math.exp(-(((f - 0.58) * 7) ** 2)) +
            p.highGain / (1 + ((1 - f) / 0.22) ** 6);
          graph(
            "toneEq",
            "",
            "",
            curve((f) => db(f) / 11),
          );
        }
        if (changed("drive", "reverb")) {
          const shape = (f) => Math.tanh((f * 2 - 1) * (1 + p.drive * 0.065));
          graph(
            "driveRoom",
            curve((f) => 2 * f - 1),
            curve((f) => shape(f) * p.reverb * 0.01),
            curve(shape),
          );
          readout("driveRoom", "Soft clip");
        }
        if (changed("feedback", "delay", "delaySteps")) {
          const tap = (n, h) => "M" + n + " 130v-" + h.toFixed(1);
          const echoes = Array.from({ length: Math.floor(15 / p.delaySteps) }, (_, i) =>
            tap(7 + 30 * (i + 1) * p.delaySteps, p.delay * 0.72 * (p.feedback * 0.01) ** i),
          ).join("");
          graph("echo", "M0 130H480", "", tap(7, 117) + echoes);
        }
        if (changed("chorus", "chorusRate", "chorusDepth")) {
          const mod = (f) => Math.sin(2 * Math.PI * f * p.chorusRate * 1.5);
          graph(
            "ensemble",
            curve(mod),
            curve((f) => (-mod(f) * p.chorusDepth) / 12),
            curve((f) => ((mod(f) * p.chorusDepth) / 12) * p.chorus * 0.01),
          );
          readout("ensemble", "19 ms");
        }
      } else {
        if (
          changed(
            ...waveKeys,
            ...pitchKeys,
            ...fineKeys,
            ...phaseKeys,
            "levelC",
            "blend",
            "detune",
            "voices",
            "width",
          )
        ) {
          const sources = waveKeys.map(
            (k, i) => (f) =>
              I.waveValue(
                p[k],
                f * 2 * 2 ** ((p[pitchKeys[i]] + p[fineKeys[i]] * 0.01) / 12),
                p[phaseKeys[i]],
              ),
          );
          const traces = sources.map((fn, i) => {
            const spread = (sign) =>
              p.voices > 1 ? curve((f) => fn(f * 2 ** ((sign * p.detune) / 2400)) * 0.91) : "";
            const line = curve(fn);
            graph("abc"[i], spread(1), spread(-1), line);
            return p[waveKeys[i]] === "none" ? "" : line;
          });
          const levels = waveKeys.map((key, i) => I.weight(p, i));
          graph(
            "sum",
            ...traces,
            curve((f) => sources.reduce((mix, fn, i) => mix + fn(f) * levels[i], 0)),
          );
          const cPart = Math.round(100 * levels[2]),
            bPart = Math.min(100 - cPart, Math.round(100 * levels[1]));
          readout(
            "sum",
            [100 - cPart - bPart, bPart, cPart].map((v, i) => "ABC"[i] + " " + v + "%").join("  "),
          );
        }
        if (changed("filter", "resonance", "cutoff", "sweep")) {
          // Magnitude response of a two-pole filter, on a log frequency axis.
          const response = (shift) =>
            curve((f) => {
              const ratio = (300 ** f * 60) / (p.cutoff * 2 ** (shift / 12));
              const q = ["lowpass", "highpass"].includes(p.filter) ? 10 ** (p.resonance / 20) : p.resonance;
              const a = 1 - ratio ** 2,
                b = ratio / q;
              const scale = { lowpass: 1, highpass: ratio * ratio, notch: Math.abs(a), bandpass: b }[
                p.filter
              ];
              return 0.55 + Math.log2(Math.max(0.001, scale / Math.hypot(a, b))) * 0.42;
            });
          graph("filter", p.sweep ? response(-p.sweep) : "", p.sweep ? response(p.sweep) : "", response(0));
        }
        if (changed("attack", "decay", "sustain", "release")) {
          const a = 15 + Math.sqrt(p.attack) * 70,
            d = a + 22 + Math.sqrt(p.decay) * 65,
            y = 131 - 119 * p.sustain,
            r = 454 - Math.sqrt(p.release) * 92;
          graph(
            "amp",
            "M" + a + " 12V131M" + d + " " + y + "V131M" + r + " " + y + "V131",
            "",
            "M0 131L" +
              a +
              " 12Q" +
              (a + 11) +
              " " +
              y +
              " " +
              d +
              " " +
              y +
              "H" +
              r +
              "Q" +
              (r + 17) +
              " 131 480 131",
          );
        }
        if (changed("lfo", "rate", "vibrato", "tremolo")) {
          const shape = (f) => I.waveValue(p.lfo, f * p.rate * 0.5);
          graph(
            "mod",
            curve(shape),
            "",
            curve((f) => shape(f) * (0.34 + p.vibrato / 100 + p.tremolo / 240)),
          );
        }
      }
      dirty.clear();
    }
    const dials = {};
    for (const [, , , bank] of blocks)
      for (const [key] of bank) {
        dials[key] = wireDial(key, p, key, current[key], () => queue(key));
      }
    function updateOscillators() {
      for (const [i, key] of waveKeys.entries()) {
        choices[key] = choicesFor(key);
        const on = p[key] !== "none";
        const toggle = "switch" + "abc"[i];
        pressed(toggle, on);
        el(toggle).dataset.tip = on
          ? canMute(key)
            ? "Turn off oscillator " + "ABC"[i]
            : "Keep one oscillator on"
          : "Enable oscillator " + "ABC"[i];
        el(toggle).disabled = on && !canMute(key);
        el(key).closest(".module").classList.toggle("silentWave", !on);
        for (const k of [pitchKeys[i], phaseKeys[i], fineKeys[i]]) el(k).disabled = !on;
      }
      el("blend").disabled = !paired();
      el("levelC").disabled = p.waveC === "none" || (p.wave === "none" && p.waveB === "none");
      for (const k of [...pitchKeys, ...phaseKeys, ...fineKeys, "blend", "levelC"]) {
        const node = el(k);
        node.closest(".knob").classList.toggle("inactive", node.disabled);
        dials[k].sync();
        if (node.disabled)
          node.closest(".knob").querySelector("output").textContent =
            k === "levelC" && p.waveC !== "none" ? "100%" : "Off";
      }
    }
    if (!fxPage) {
      updateOscillators();
      waveKeys.forEach((key, i) =>
        click("switch" + "abc"[i], () => {
          const next = p[key] === "none" ? p.mutedShape[i] : "none";
          if (next === "none" && !canMute(key)) return;
          el(key).value = next;
          el(key).querySelector("span").textContent = I.waves[next];
          el(key).dispatchEvent(new Event("change"));
        }),
      );
      // Master taps the final compressor. Layer taps the active instrument
      // after EQ, modulation, sends, fader and mute, before master summing.
      const samples = new Float32Array(1024);
      let silent = true;
      const flat = "M0 72H480";
      graph("out", "", "", flat);
      change("source", (v) => {
        scopeMode = v;
        silent = false;
        fx.form(el("source"), null, "detail");
      });
      liveScope = () => {
        if (!rack || !desk.isConnected) return;
        const meter = scopeMode === "master" ? rack.meter : rack.lanes[I.lane(s.active)].signal;
        const data = meter.fftSize === 1024 ? samples : samples.subarray(0, meter.fftSize);
        meter.getFloatTimeDomainData(data);
        let peak = 0;
        for (const v of data) peak = Math.max(peak, Math.abs(v));
        if (peak < 0.00008) {
          if (!silent) graph("out", "", "", flat);
          silent = true;
          return;
        }
        silent = false;
        // Trigger at a rising zero crossing to keep sustained notes readable.
        const span = Math.min(640, Math.floor(data.length * 0.75));
        let start = 0;
        for (let j = 1; j < data.length - span; j++)
          if (data[j - 1] <= 0 && data[j] > 0) {
            start = j;
            break;
          }
        const scale = Math.min(7, 1.34 / peak);
        graph(
          "out",
          "",
          "",
          curve((f) => data[start + Math.floor(span * f)] * scale),
        );
      };
    }
    for (const id of fxPage ? ["delaySteps"] : [...waveKeys, "filter", "lfo"]) {
      change(id, (v) => {
        remember();
        const added = p[id] === "none";
        const switching = waveKeys.includes(id);
        const scope = el(id).closest(".scope");
        const shut = switching && v === "none";
        if (shut && !added) fx.scatter(scope, "osc");
        if (v === "none" && waveKeys.includes(id)) p.mutedShape[waveKeys.indexOf(id)] = p[id];
        p[id] = id === "delaySteps" ? +v : v;
        if (added && id === "waveC" && !p.levelC) p.levelC = 22;
        if (added && id !== "waveC" && (p.blend === 0 || p.blend === 100)) p.blend = id === "waveB" ? 28 : 72;
        if (waveKeys.includes(id)) updateOscillators();
        updateAudio();
        dirty.add(id);
        cancelAnimationFrame(raf);
        plot();
        if (!shut) {
          const powerUp = switching && added;
          const source = powerUp ? el("switch" + "abc"[waveKeys.indexOf(id)]) : el(id);
          fx.form(scope, null, "local", false, { ...originOf(source), kind: powerUp ? "charge" : "synth" });
        }
        preview(12 * (oct + 1));
      });
    }
    // Scopes are also continuous controls. A drag is a single undo entry.
    function scrub(id, hint, choose) {
      const svg = modules[id].querySelector(".scope>svg");
      svg.dataset.tip = hint;
      svg.classList.add("touchScope");
      let point = null;
      function apply(e) {
        const r = svg.getBoundingClientRect();
        const x = clamp((e.clientX - r.left) / r.width, 0, 1),
          y = clamp((e.clientY - r.top) / r.height, 0, 1);
        if (!point) point = choose(x, y);
        for (const [k, f] of Object.entries(point(x, y))) {
          if (!el(k).disabled) dials[k].input(clamp(f, 0, 1));
        }
      }
      svg.onpointerdown = (e) => {
        if (e.button !== 0 || point) return;
        if (
          modules[id].classList.contains("silentWave") ||
          (id === "sum" && !paired() && el("levelC").disabled)
        )
          return;
        e.preventDefault();
        hideTip();
        fx.finish(scene);
        fx.finish(svg.closest(".scope"));
        svg.setPointerCapture(e.pointerId);
        remember();
        apply(e);
      };
      svg.onpointermove = (e) => {
        if (svg.hasPointerCapture(e.pointerId)) apply(e);
      };
      svg.onlostpointercapture = () => {
        point = null;
      };
    }
    if (!fxPage) {
      scrub("sum", "Drag across for A/B and up for C", () => (x, y) => ({ blend: x, levelC: 1 - y }));
      scrub("filter", "Drag for cutoff and resonance", () => (x, y) => ({ cutoff: x, resonance: 1 - y }));
      scrub("mod", "Drag for rate and vibrato", () => (x, y) => ({ rate: x, vibrato: 1 - y }));
      phaseKeys.forEach((key, i) => scrub("abc"[i], "Drag to change phase", () => (x) => ({ [key]: x })));
    } else {
      scrub("toneEq", "Drag a band up or down", (x) => {
        const band = x < 0.41 ? "lowGain" : x > 0.73 ? "highGain" : "midGain";
        return (x, y) => ({ [band]: 0.5 + (0.5 - y) * 1.414 });
      });
      scrub("driveRoom", "Drag for drive and reverb", () => (x, y) => ({ drive: x, reverb: 1 - y }));
      scrub("echo", "Drag for feedback and delay", () => (x, y) => ({ feedback: x, delay: 1 - y }));
      scrub("ensemble", "Drag for rate and depth", () => (x, y) => ({ chorusRate: x, chorusDepth: 1 - y }));
    }
    dirty.add("all");
    cancelAnimationFrame(raf);
    plot();
  }
  function mixer() {
    const names = [...I.tracks, ...s.layers.slice(1).map((_, i) => "Layer " + (i + 2))];
    names[0] = "Layer 1";
    ctrl.innerHTML = btn("unmute", "Clear mutes and solos", null, "Enable all");
    click("unmute", () => {
      remember();
      for (const channel of s.mix) channel.mute = channel.solo = false;
      render();
      updateAudio();
    });
    scene.innerHTML =
      '<div class="mixer">' +
      s.mix
        .map(
          (ch, i) =>
            '<div class="channel"><div class="mixName" data-hit>' +
            names[i] +
            "</div>" +
            '<div class="stripButtons">' +
            btn("m" + i, "Mute " + names[i], null, "M") +
            btn("s" + i, "Solo " + names[i], null, "S") +
            "</div>" +
            '<div class="fader" data-hit><div class="meter"><i></i></div>' +
            range("v" + i, names[i] + " volume", ch.level, 0, 100) +
            "</div><output>" +
            ch.level +
            "</output>" +
            '<label class="pan" data-hit>Pan' +
            range("pan" + i, names[i] + " pan", ch.pan, -100, 100) +
            "</label></div>",
        )
        .join("") +
      "</div>";
    $(".mixer").style.gridTemplateColumns = "repeat(" + s.mix.length + ",minmax(88px,1fr))";
    s.layers.forEach((l, i) => {
      const ch = all(".channel")[I.lane(i)];
      ch.style.order = i - 8;
      ch.classList.toggle("activeChannel", i === s.active);
      let n = ch.querySelector(".mixName");
      n.innerHTML = '<button class="mixSelect">Layer ' + (i + 1) + "<small></small></button>";
      n.querySelector("small").textContent = l.patch.presetName || l.patch.name;
      n.firstChild.onclick = () => switchLayer(i);
    });
    s.mix.forEach((ch, i) => {
      for (const prop of ["mute", "solo"]) {
        const id = prop[0] + i;
        pressed(id, ch[prop]);
        click(id, () => {
          remember();
          ch[prop] = !ch[prop];
          pressed(id, ch[prop]);
          updateAudio();
        });
      }
      dragHistory(el("v" + i), (v) => {
        ch.level = v;
        el("v" + i).parentElement.nextElementSibling.textContent = v;
      });
      dragHistory(el("pan" + i), (v) => {
        ch.pan = v;
        el("pan" + i).dataset.tip = v === 0 ? "Centre" : (v < 0 ? "Left " : "Right ") + Math.abs(v);
      });
    });
  }
  function render(instant = false, origin = null, fresh = false) {
    finishChoice();
    fx.clearTrails();
    const sameScore = flyingScore && root.dataset.view === String(tab);
    const animate = ready && !instant && !sameScore && !reduceMotion();
    const previous = ["piano", "drums", "synth", "mixer"][Number(root.dataset.view)];
    const old = animate ? fx.captureInk(scene, flyingScore, origin && previous) : null;
    const oldTools = animate ? fx.captureInk(ctrl, false, origin && "tools") : null;
    fx.finish(scene);
    fx.finish(ctrl);
    hideTip();
    dismiss();
    for (let i = 0; i < 4; i++) pressed("view" + i, i === tab);
    viewport = null;
    liveScope = null;
    root.dataset.view = tab;
    root.dataset.tool = "";
    scene.className = "editor";
    [buildRoll, buildDrums, synth, mixer][tab]();
    tint();
    paint();
    if (animate) {
      fx.form(ctrl, oldTools, "local", false, origin && { ...origin, kind: "tools" });
      fx.form(
        scene,
        old,
        fresh ? "reset" : "panel",
        flyingScore,
        origin && { ...origin, kind: ["piano", "drums", "synth", "mixer"][tab] },
      );
    }
  }

  for (let i = 0; i < 4; i++)
    click("view" + i, (event) => {
      if (tab === i) return;
      tab = i;
      render(false, originOf(event.currentTarget, event));
    });
  function refresh(fresh = false) {
    songNames();
    syncLayer();
    el("master").value = s.master;
    $(".vol output").textContent = s.master;
    el("tempo").value = s.bpm;
    historyUI();
    makeKeys(true);
    stateUI();
    render(false, null, fresh);
    rack?.update(s);
  }
  refresh();

  // A field of individual grains follows the waveform across the top of the desk.
  const art = $(".ribbon"),
    g = art.getContext("2d"),
    signal = new Float32Array(1024),
    meter = new Float32Array(256);
  let waveStart = null;
  const easeWave = (v) => {
    v = Math.max(0, Math.min(1, v));
    return v * v * v * (10 + v * (6 * v - 15));
  };
  let artW = 0,
    artH = 0,
    strength = 0,
    lastArt = 0,
    lastBeat = -1,
    prev = mobile();
  const waveGrains = Array.from({ length: 15000 }, () => [
    Math.random(),
    Math.random(),
    Math.random(),
    Math.random(),
    Math.random(),
  ]);
  function fit() {
    const dpr = Math.min(devicePixelRatio, 1.75);
    artW = art.clientWidth;
    artH = art.clientHeight;
    art.width = Math.round(artW * dpr);
    art.height = Math.round(artH * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (prev !== mobile()) {
      prev = mobile();

      makeKeys(true);
      render(true);
    }
    viewport?.layout();
    if (tab === 0 && ready) makeKeys();
    if (ready) waves(performance.now());
  }
  function waves(ms) {
    const w = artW,
      h = artH;
    if (!ready || waveStart === null || !w || !h) return;
    const still = reduceMotion(),
      age = still ? 3 : Math.max(0, (ms - waveStart) * 0.001);
    g.clearRect(0, 0, w, h);
    if (age < 0.13) return;
    // Two moving strands unfurl together. Their leading grains rise and
    // fall out of phase, then drift into the live signal without a cut.
    const head = easeWave((age - 0.13) / 1.95) * 1.49;
    const t = still ? 1 : (age - 0.13) * 0.45;
    if (rack) rack.meter.getFloatTimeDomainData(signal);
    let amp = 0;
    for (let v of signal) amp += v * v;
    strength += (Math.min(0.91, Math.sqrt(amp / 1024) * 4.8) - strength) * 0.37;
    const live = still ? 0 : strength;
    const sin = Math.sin,
      cos = Math.cos;
    g.fillStyle = "#fff";
    let n = Math.min(waveGrains.length, Math.floor(w * 20));
    for (let i = 0; i < n; i++) {
      let [u, v, k, r, haze] = waveGrains[i];
      const f = (u + t * 0.023 * (0.4 + k)) % 1,
        x = f * w,
        a = f * 10.8 - t * 0.55,
        b = k * 2 - 1;
      const local = head - f - 0.057 * k - 0.034 * sin(a * 1.3 + v * 2);
      const revealed = easeWave(local / 0.24);
      if (!revealed) continue;
      const env = sin(Math.PI * f) ** 0.75;
      let y;
      if (haze < 0.085) {
        y = h * (0.05 + 0.9 * v);
        g.globalAlpha = r * 0.53 * env * revealed;
      } else {
        const lane = haze < 0.46 ? -1 : 1;
        const wave =
          sin(a + lane * 0.42 + v * 0.88) * 0.52 +
          sin(a * 1.55 + t * 0.46 + lane + v * 1.5) * 0.26 +
          sin(5 * f + t + v * 2) * 0.25;
        const width = 0.036 + 0.1 * (1 + sin(a + v * 4 + t * 0.3)) * (0.8 + live);
        const spr = b ** 3 * width * (r + 0.24) * (haze < 0.2 ? 2.2 : 1);
        const line = live * 0.16 * signal[Math.floor(1000 * f)];
        const settling = easeWave(local / 0.39);
        const lift =
          settling < 1 ? (1 - settling) * (0.24 * lane + 0.13 * sin(13 * local + f * 9 + v * 1.5)) : 0;
        const displacement = env * (lift + wave * (0.32 + live * 0.18) + spr + line);
        // Soft shoulder retains the peaks without a hard cropped edge.
        y = h * 0.5 + Math.max(0, h * 0.5 - 1.6) * Math.tanh(2.07 * displacement);
        g.globalAlpha =
          revealed * Math.min(0.97, env * (0.12 + 0.66 * r * r) * (1 - 0.5 * Math.abs(b)) * (1 + live));
      }
      const d = 0.44 + 1.1 * r * r + 0.48 * live;
      g.fillRect(x - d * 0.5, y - d * 0.5, d, d);
    }
    g.globalAlpha = 1;
  }

  function frame(ms) {
    if (disposed) return;
    drawID = requestAnimationFrame(frame);
    if (playing) {
      const t = position(),
        beat = Math.floor(t);
      if (beat !== lastBeat) {
        lastBeat = beat;
        el("time").textContent = pad(1 + Math.floor(t / 16)) + "." + pad(1 + Math.floor((t % 16) / 4));
      }
      if (viewport) {
        if (follow) viewport.follow(t);
        else viewport.line(t);
        if (ctx.currentTime >= preRoll) viewport.hit(t, ms);
      }
      highlight();
    } else if (lastBeat !== -1) {
      lastBeat = -1;
      for (const b of all(".current")) b.classList.remove("current");
      highlight();
    }
    const entering = ms - waveStart < 2150;
    if (ms - lastArt < (entering ? 0 : playing || pressedKeys.size ? 30 : 54)) return;
    lastArt = ms;
    if (!reduceMotion()) waves(ms);
    if (tab === 2 && liveScope && !reduceMotion()) liveScope();
    if (tab === 3 && rack)
      all(".meter i").forEach((n, i) => {
        rack.lanes[i].signal.getFloatTimeDomainData(meter);
        let sum = 0;
        for (let x of meter) sum += x * x;
        n.style.height = Math.min(100, 620 * Math.sqrt(sum / 256)) + "%";
      });
  }
  on(window, "resize", fit);
  fit();
  return {
    ready() {
      ready = true;
      waveStart = performance.now();
      if (reduceMotion()) waves(waveStart);
      frame(waveStart);
    },
    stop() {
      disposed = true;
      ready = false;
      finishChoice();
      hideTip();
      pause();
      clearTimeout(saveID);
      clearTimeout(msgID);
      if (dirty) write("draft", s);
      life.abort();
      fx.stop();
      cancelAnimationFrame(drawID);
      if (rack) {
        rack.close();
      }
    },
  };
};
