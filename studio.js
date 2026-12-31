"use strict";
window.buildInstrument = function (root, exit) {
  const I = window.Instrument,
    { clamp } = I;
  const $ = (s) => root.querySelector(s),
    all = (s) => [...root.querySelectorAll(s)];
  const life = new AbortController();
  const on = (el, type, cb, options = {}) =>
    el.addEventListener(type, cb, { signal: life.signal, ...options });
  const paths = {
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
  const pressed = (id, v) => el(id)?.setAttribute("aria-pressed", String(v));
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
    pad = (n) => ("0" + n).slice(-2);
  const read = (k) => {
    try {
      return JSON.parse(localStorage.getItem(storage + k));
    } catch {
      return null;
    }
  };
  const valid = (x) =>
    x &&
    x.mix?.length === 7 &&
    x.patch &&
    x.steps?.length === 6 &&
    x.notes &&
    [1, 2, 4, 8, 16].includes(x.bars);
  let s = I.song(2),
    lastDraft = read("draft");
  let tab = 0,
    page = 0,
    low = s.id === 1 ? 65 : s.id === 2 ? 52 : 57,
    oct = s.id === 1 || root.clientWidth <= 740 ? 4 : 3,
    snap = 1,
    erase = false,
    selected = null,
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
  const span = () => (tab === 1 || mobile() || s.bars === 1 ? 16 : 32);
  const total = () => 16 * s.bars;
  const pageStart = () => page * span();
  const pages = () => Math.ceil(total() / span());
  root.innerHTML = `
 <div class="desk">
   <div class="mast">
     ${btn("exit", "Return to After hours", "exit", "After hours")}
     <div class="transport">
       ${btn("stop", "Stop and rewind", "stop")}${btn("play", "Play", "play")}${btn("rec", "Record keyboard", "rec")}${btn("loop", "Loop composition", "loop")}
       <label class="tempo" data-hit><input id="st-tempo" type="number" min="45" max="220" inputmode="numeric" aria-label="Tempo in BPM"><span>BPM</span></label>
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
     <div class="soundname">${glyph("synth")}${select("tone", "Instrument sound", Object.keys(I.tones), s.patch.name)}</div>
     <div class="octaves">${btn("lower", "Lower keyboard octave", "minus")}<span id="st-range" data-hit></span>${btn("higher", "Raise keyboard octave", "plus")}</div>
     <label class="keypan" data-hit><input type="range" min="0" max="42" step="1" value="21" aria-label="Slide piano keyboard across 88 keys" id="st-panKeys" data-tip="Slide through all 88 keys"></label>
     <label class="vol" data-hit>${glyph("vol")}${range("master", "Master volume", s.master, 0, 100)}<output></output></label>
   </div>
   <div class="keys" aria-label="Performance keyboard"></div>
   <div class="pop" hidden></div>
   <div class="chooser" id="st-menu" role="listbox" hidden></div>
 </div>`;
  const scene = $(".editor"),
    ctrl = $(".controls"),
    pop = $(".pop");
  let msgID;
  function message(v) {
    const h = $(".hint");
    if (!h) return;
    h.textContent = v;
    h.classList.add("up");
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
  function restore(a, b) {
    if (!a.length) return;
    stop();
    b.push(JSON.stringify(s));
    s = JSON.parse(a.pop());
    selected = null;
    page = clamp(page, 0, pages() - 1);
    low = s.id === 1 ? 65 : s.id === 2 ? 52 : 57;
    oct = s.id === 1 || root.clientWidth <= 740 ? 4 : 3;
    refresh();
    auto();
  }
  function songNames() {
    if (s.id === 2) s.title = I.blankTitle;
    el("song").value = s.id;
    el("title").textContent = s.title;
    el("maker").textContent = s.id === 2 ? "Studio" : "By Nihal";
  }
  // One floating listbox, positioned against the live viewport so the bottom
  // instrument picker can open upwards on a small phone.
  const list = el("menu");
  let trigger = null;
  const tip = document.createElement("div");
  tip.className = "studioTip";
  tip.setAttribute("aria-hidden", "true");
  root.append(tip);
  let hovering, tipID;
  function hideTip() {
    clearTimeout(tipID);
    tip.classList.remove("visible");
    hovering = null;
  }
  on(root, "pointerover", (e) => {
    if (e.pointerType !== "mouse" || e.buttons || trigger || !ready) return;
    const node = e.target.closest("[data-tip]");
    if (node === hovering) return;
    hideTip();
    if (!node || node.disabled || node.querySelector("span")?.textContent === node.dataset.tip) return;
    hovering = node;
    tipID = setTimeout(() => {
      if (!node.isConnected || !node.matches(":hover") || trigger) return;
      const r = node.getBoundingClientRect();
      tip.textContent = node.dataset.tip;
      tip.style.left =
        clamp(r.left + (r.width - tip.offsetWidth) / 2, 8, innerWidth - tip.offsetWidth - 8) + "px";
      tip.style.top = (r.top < tip.offsetHeight + 15 ? r.bottom + 8 : r.top - tip.offsetHeight - 8) + "px";
      tip.classList.add("visible");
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
    list.hidden = true;
    list.innerHTML = "";
  }
  function focusChoice(n) {
    const opts = list.querySelectorAll("[role=option]");
    focusKey = (n + opts.length) % opts.length;
    opts.forEach((o, j) => o.classList.toggle("focus", focusKey === j));
    const current = opts[focusKey];
    trigger.setAttribute("aria-activedescendant", current.id);
    if (current.offsetTop < list.scrollTop) list.scrollTop = current.offsetTop;
    if (current.offsetTop + current.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = current.offsetTop + current.offsetHeight - list.clientHeight;
  }
  function openChoice(b) {
    const same = trigger === b;
    dismiss();
    hidePop();
    if (same) return;
    trigger = b;
    const kind = b.dataset.choice,
      arr = choices[kind];
    b.focus({ preventScroll: true });
    b.setAttribute("aria-expanded", "true");
    b.setAttribute("aria-controls", list.id);
    list.setAttribute("aria-label", b.getAttribute("aria-label"));
    list.classList.toggle("presets", kind === "song");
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
          (kind === "song" ? wave : "") +
          "<span>" +
          label +
          "</span>" +
          (kind === "song" ? "<small>" + (i ? "92" : "130") + " BPM</small>" : "") +
          '<i class="dot"></i></button>',
      )
      .join("");
    const r = b.getBoundingClientRect(),
      width = window.innerWidth,
      height = window.innerHeight;
    list.style.maxHeight = "";
    list.style.width = Math.min(width - 32, Math.max(r.width, kind === "song" ? 292 : 165)) + "px";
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
    if (!reduceMotion())
      list.animate(
        [
          { opacity: 0, transform: "scale(.94) translateY(" + (above ? 5 : -5) + "px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 220, easing: "cubic-bezier(.2,.78,.16,1)" },
      );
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
  function pick(idx) {
    if (!trigger) return;
    const b = trigger,
      [v, label] = choices[b.dataset.choice][idx];
    finishChoice();
    const animate = b.dataset.choice === "song" || (b.dataset.choice === "beat" && v !== "Custom");
    dismiss();
    b.value = v;
    if (b !== el("song")) b.querySelector("span").textContent = label;
    b.dispatchEvent(new Event("change"));
    if (b.isConnected) b.focus({ preventScroll: true });
    if (animate && !reduceMotion()) settleChoice = window.scatterChoice(root, b.dataset.choice === "beat");
  }
  on(root, "click", (e) => {
    const b = e.target.closest("[data-choice]"),
      opt = e.target.closest("[data-pos]");
    if (b) openChoice(b);
    else if (opt) pick(+opt.dataset.pos);
  });
  on(root, "pointerdown", (e) => {
    if (trigger && !list.contains(e.target) && !trigger.contains(e.target)) dismiss();
  });
  on(root, "scroll", dismiss);
  on(window, "resize", dismiss);
  on(root, "keydown", (e) => {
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
  function openPop(id, html) {
    if (!pop.hidden && pop.dataset.origin === id) {
      hidePop();
      return;
    }
    pop.dataset.origin = id;
    pop.innerHTML = html;
    pop.hidden = false;
    pop.querySelector("button")?.focus({ preventScroll: true });
  }
  function hidePop() {
    pop.hidden = true;
    pop.innerHTML = "";
  }
  on(root, "pointerdown", (e) => {
    if (!pop.hidden && !pop.contains(e.target) && !e.target.closest(".tools")) hidePop();
  });
  on(root, "keydown", (e) => {
    if (e.key === "Escape" && !pop.hidden) {
      e.preventDefault();
      hidePop();
      el(pop.dataset.origin)?.focus();
    }
  });
  click("help", () =>
    openPop(
      "help",
      `<div class="guide">${btn("dismiss", "Close controls", "exit")}<h3>Playing the studio</h3>
 <p>Choose the title to load a lead. Use the save menu for a new composition or to resume your previous session. Tap the grid to add a note. Drag to move, pull the right edge to resize or use the eraser to remove. Drag the lines below to change velocity.</p>
 <p>Tap the ruler to seek. Use the side controls to shift pitch. Drums start silent. Choose a beat or tap the steps to build your own.</p>
 <p>Slide along the keys to play. Drag the miniature keyboard or scroll across the keys to reach all 88 notes. The octave controls shift your typing keys. Turn on Glide in Synth to slide between pitches.</p>
 <p>Play white keys with Z X C V B N M and Q W E R T Y U. Black keys are S D G H J and 2 3 5 6 7. Record layers your playing over the loop. Use Space to play and pause.</p>
 <p>Drag dials up and down or use arrow keys. Double-click to reset. Your session stays in this browser. Export MIDI for notes or WAV for audio.</p></div>`,
    ),
  );
  pop.onclick = (e) => {
    if (e.target.closest("#st-dismiss")) hidePop();
  };
  click("save", () => {
    openPop(
      "save",
      '<div class="sessionList">' +
        btn("new", "New composition", "plus", "New composition") +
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
    click("new", () => loadSong(I.song(2)));
    if (valid(lastDraft)) click("resume", () => loadSong(lastDraft));
    if (valid(saved)) click("load", () => loadSong(saved));
  });
  click("export", () => {
    openPop(
      "export",
      btn("midi", "Download MIDI", "piano", "MIDI notes") + btn("wave", "Download WAV", "synth", "WAV audio"),
    );
    if (!pop.hidden)
      for (let type of ["midi", "wave"])
        click(type, async () => {
          hidePop();
          const source = JSON.parse(JSON.stringify(s));
          if (!source.notes.length && !source.steps.some((a) => a.some(Boolean)))
            return message("Add a note or a beat first");
          try {
            const midi = type === "midi";
            if (!midi) message("Rendering audio…");
            const data = midi ? I.midi(source) : await I.bounce(source);
            const link = document.createElement("a");
            link.href = URL.createObjectURL(new Blob([data], { type: midi ? "audio/midi" : "audio/wav" }));
            link.download = source.title.replaceAll(" ", "-") + (midi ? ".mid" : ".wav");
            document.body.append(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(link.href), 30000);
            message(midi ? "MIDI ready" : "WAV ready");
          } catch (err) {
            console.error(err);
            message("Export unavailable in this browser");
          }
        });
  });
  click("exit", exit);
  click("undo", () => restore(undo, redo));
  click("redo", () => restore(redo, undo));
  function loadSong(source) {
    hidePop();
    stop();
    remember();
    s = JSON.parse(JSON.stringify(source));
    low = s.id === 1 ? 65 : s.id === 2 ? 52 : 57;
    oct = s.id === 1 || root.clientWidth <= 740 ? 4 : 3;
    page = tab = 0;
    selected = null;
    refresh();
  }
  change("song", (id) => loadSong(I.song(+id)));
  function initAudio() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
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
  function tempo(t) {
    if (+t === s.bpm) return;
    remember();
    const was = playing;
    pause();
    s.bpm = clamp(Math.round(+t || s.bpm), 45, 220);
    el("tempo").value = s.bpm;
    updateAudio();
    if (was) play();
  }
  change("tempo", tempo);
  click("loop", () => {
    loop = !loop;
    pressed("loop", loop);
  });
  click("play", () => (playing ? pause() : play()));
  click("stop", () => stop());
  click("rec", () => {
    record = !record;
    if (record && !playing) play();
    if (!playing) record = false;
    stateUI();
    if (record) message("Recording keys · Tap record to finish");
  });
  change("tone", (name) => {
    remember();
    s.patch = I.patch(name);
    updateAudio();
    if (tab === 2) render();
    preview(60 + 12 * (oct - 3));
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
    b.dataset.tip = playing ? "Pause" : "Play";
    b.setAttribute("aria-label", b.dataset.tip);
    pressed("rec", record);
    pressed("loop", loop);
    root.classList.toggle("running", playing);
  }
  // The audio clock drives both playback and the visual playhead. Schedule
  // ahead of paint so an expensive frame doesn't move a beat.
  function position() {
    if (!playing) return head;
    const beat = Math.max(0, ((ctx.currentTime - origin) * s.bpm) / 15);
    const pair = Math.floor(beat / 2) * 2,
      r = beat - pair,
      a = 1 + s.swing / 100;
    return pair + (r <= a ? r / a : 1 + (r - a) / (2 - a));
  }
  function schedule() {
    if (!playing) return;
    const now = ctx.currentTime;
    if (!loop && position() >= total()) {
      stop();
      return;
    }
    if (scheduled < position() - 1) scheduled = Math.ceil(position() * 4) / 4;
    while ((loop || scheduled < total()) && origin + I.seconds(s, scheduled) < now + 0.125) {
      const time = origin + I.seconds(s, scheduled);
      if (time >= now - 0.025) rack.step(scheduled % total(), Math.max(now, time));
      scheduled += 0.25;
    }
  }
  function play() {
    if (playing || !initAudio()) return;
    head = head % total();
    origin = ctx.currentTime + 0.03 - I.seconds(s, head);
    scheduled = Math.ceil(head * 4) / 4;
    playing = true;
    stateUI();
    schedule();
    timer = setInterval(schedule, 24);
  }
  function pause() {
    if (playing) head = position() % total();
    releaseAll();
    clearInterval(timer);
    playing = false;
    record = false;
    rack?.silence();
    stateUI();
    paint();
  }
  function stop() {
    pause();
    head = 0;
    page = 0;
    paint();
  }
  function seek(t) {
    const was = playing;
    pause();
    head = clamp(t, 0, total() - 0.25);
    if (was) play();
    paint();
  }
  function preview(p) {
    if (initAudio()) rack.key(p, ctx.currentTime, 92, 0.26);
  }
  function audition(i) {
    if (initAudio()) rack.drum(i, ctx.currentTime);
  }
  const round = (n) => Math.round(n / snap) * snap;
  function keyDown(p, id) {
    if (!ready || pressedKeys.has(id) || !initAudio()) return;
    const voice = rack.key(p, ctx.currentTime, 105),
      start = position();
    pressedKeys.set(id, { voice, p, start, capture: record && playing });
    highlight();
  }
  function keyUp(id) {
    const item = pressedKeys.get(id);
    if (!item) return;
    item.voice.release(ctx.currentTime);
    pressedKeys.delete(id);
    if (item.capture) {
      const t = round(item.start) % total(),
        d = clamp(round(position() - item.start), snap, total() - t);
      remember();
      put({ p: item.p, t, d, v: 105 });
      if (item.p < low || item.p >= low + rows)
        low = clamp(item.p < low ? item.p : item.p - rows + 1, 21, 92);
      paint();
    }
    highlight();
  }
  function releaseAll() {
    for (let id of [...pressedKeys.keys()]) keyUp(id);
  }
  function put(n) {
    s.notes = s.notes.filter((a) => a === n || a.p !== n.p || a.t >= n.t + n.d || a.t + a.d <= n.t);
    if (!s.notes.includes(n)) s.notes.push(n);
    auto();
  }
  // US physical positions. Both typing octaves can sound at once.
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
  const names = [
    "Z",
    "S",
    "X",
    "D",
    "C",
    "V",
    "G",
    "B",
    "H",
    "N",
    "J",
    "M",
    "Q",
    "2",
    "W",
    "3",
    "E",
    "R",
    "5",
    "T",
    "6",
    "Y",
    "7",
    "U",
    "I",
    "9",
    "O",
    "0",
    "P",
    "[",
    "=",
    "]",
  ];
  const extra = { Comma: 12, KeyL: 13, Period: 14, Semicolon: 15, Slash: 16 };
  const whiteNotes = Array.from({ length: 88 }, (_, i) => i + 21).filter((p) => !black(p));
  const keyBox = $(".keys");
  let first = whiteNotes.indexOf(12 * (oct + 1));
  const keyCount = () => (mobile() ? 10 : 19);
  function makeKeys(recenter = false) {
    const count = keyCount(),
      base = 12 * (oct + 1);
    let buttons = "";
    if (recenter) first = whiteNotes.indexOf(base);
    first = clamp(first, 0, whiteNotes.length - count);
    const nav = el("panKeys");
    nav.max = whiteNotes.length - count;
    nav.value = first;
    nav.style.setProperty("--span", (count * 100) / whiteNotes.length + "%");
    nav.setAttribute(
      "aria-valuetext",
      note(whiteNotes[first]) + " to " + note(whiteNotes[first + count - 1]),
    );
    nav.dataset.tip = note(whiteNotes[first]) + " to " + note(whiteNotes[first + count - 1]) + " · 88 keys";
    let k = 0;
    for (let p = whiteNotes[first]; p <= whiteNotes[first + count - 1]; p++) {
      const dark = black(p),
        key = names[p - base] || "";
      buttons +=
        '<button class="' +
        (dark ? "sharp" : "ivory") +
        '" data-note="' +
        p +
        '" style="--x:' +
        k +
        '" aria-label="Play ' +
        note(p) +
        '" data-tip="' +
        note(p) +
        (key ? " · " + key : "") +
        '"><span>' +
        (mobile() ? (p % 12 === 0 ? note(p) : "") : key || (!dark && p % 12 === 0 ? note(p) : "")) +
        "</span></button>";
      if (!dark) k++;
    }
    keyBox.style.setProperty("--white", count);
    keyBox.innerHTML = buttons;
    el("range").textContent = "C" + oct;
    el("lower").disabled = oct <= 1;
    el("higher").disabled = oct >= 6;
    highlight();
  }
  el("panKeys").oninput = (e) => {
    first = +e.target.value;
    makeKeys();
  };
  let scrollAmount = 0;
  on(
    keyBox,
    "wheel",
    (e) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      scrollAmount += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(scrollAmount) >= 32) {
        first += Math.sign(scrollAmount) * Math.min(4, Math.ceil(Math.abs(scrollAmount) / 90));
        scrollAmount = 0;
        makeKeys();
      }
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
  function highlight() {
    const pitches = new Set(Array.from(pressedKeys.values(), (v) => v.p));
    if (playing && I.enabled(s, 0)) {
      const t = position() % total();
      for (let n of s.notes) if (t >= n.t && t < n.t + n.d) pitches.add(n.p);
    }
    for (const b of keyBox.children) b.classList.toggle("struck", pitches.has(+b.dataset.note));
  }
  function shiftOct(d) {
    releaseAll();
    oct = clamp(oct + d, 1, 6);
    makeKeys(true);
  }
  click("lower", () => shiftOct(-1));
  click("higher", () => shiftOct(1));
  on(window, "keydown", (e) => {
    if (!ready || e.defaultPrevented || e.target.matches("textarea,input[type=number]") || e.altKey) return;
    if (trigger || !pop.hidden) return;
    const letter = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (letter === "z") {
        e.preventDefault();
        el(e.shiftKey ? "redo" : "undo").click();
      }
      return;
    }
    if (e.code === "Space") {
      if (e.target.matches("button:focus-visible") && e.target !== el("play")) return;
      e.preventDefault();
      if (!e.repeat) el("play").click();
      return;
    }
    if (e.repeat) return;
    if (e.code === "Backquote") shiftOct(e.shiftKey ? 1 : -1);
    if (letter === "delete" || letter === "backspace") {
      if (tab === 0 && selected) {
        e.preventDefault();
        removeNote(selected);
        paint();
      }
    }
    const k = extra[e.code] ?? positions.indexOf(e.code);
    if (k >= 0) {
      e.preventDefault();
      keyDown(12 * (oct + 1) + k, e.code);
    }
  });
  on(window, "keyup", (e) => keyUp(e.code));
  on(window, "blur", releaseAll);
  on(document, "visibilitychange", () => {
    if (document.hidden) pause();
  });

  // Roll and sequencer share bar navigation and transport.
  const barSelect = () =>
    select(
      "bars",
      "Composition length",
      [1, 2, 4, 8, 16].map((n) => [n, n + " bar" + (n === 1 ? "" : "s")]),
      s.bars,
    );
  function paging() {
    return (
      '<div class="pages">' +
      btn("prev", "Previous bar", "prev") +
      '<span id="st-page" data-hit></span>' +
      btn("next", "Next bar", "next") +
      "</div>"
    );
  }
  function handlePage() {
    change("bars", (v) => {
      stop();
      remember();
      s.bars = +v;
      for (let lane of s.steps) {
        while (lane.length < total()) lane.push(0);
      }
      page = 0;
      render();
    });
    for (const direction of [-1, 1])
      click(direction < 0 ? "prev" : "next", () => {
        page = clamp(page + direction, 0, pages() - 1);
        seek(pageStart());
      });
  }
  function pageInfo() {
    const n = pageStart() / 16 + 1;
    el("page").textContent = span() === 16 ? pad(n) : pad(n) + "–" + pad(n + 1);
    el("prev").disabled = !page;
    el("next").disabled = page >= pages() - 1;
  }
  function paint() {
    const step = (playing ? position() : head) % total();
    el("time").textContent = pad(1 + Math.floor(step / 16)) + "." + pad(1 + Math.floor((step % 16) / 4));
    if (tab < 2 && scene.firstElementChild) {
      pageInfo();
      if (tab === 0) drawRoll();
      else fillSteps();
    }
    highlight();
  }
  function removeNote(n) {
    remember();
    s.notes = s.notes.filter((a) => a !== n);
    selected = null;
  }
  const rows = 17;
  function buildRoll() {
    ctrl.innerHTML = `<div class="editmode">${btn("draw", "Draw or move notes", "pen")}${btn("erase", "Erase notes", "cut")}</div>
   ${select(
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
   )}
   ${barSelect()}${paging()}`;
    pressed("draw", !erase);
    pressed("erase", erase);
    for (const b of ["erase", "draw"])
      click(b, () => {
        erase = b === "erase";
        pressed("draw", !erase);
        pressed("erase", erase);
        scene.classList.toggle("erase", erase);
      });
    change("snap", (v) => {
      snap = +v;
      stepSize = Math.max(snap, round(stepSize));
      drawRoll();
    });
    handlePage();
    scene.innerHTML = `<div class="roll" aria-label="Piano roll">
  <div class="ruler" data-hit></div><div class="pitch" data-hit></div><div class="grid" tabindex="0" aria-label="Note grid. Tap to draw. Drag the end to adjust length."></div>
  <div class="shift">${btn("pitchup", "Higher pitches", "up")}${btn("pitchdown", "Lower pitches", "down")}</div>
  <div class="velname" data-hit>Vel</div><div class="velocity"></div>
  <div class="playline"></div></div>`;
    scene.classList.toggle("erase", erase);
    const grid = $(".grid"),
      velocity = $(".velocity");
    function shift(d) {
      low = clamp(low + d, 21, 92);
      drawRoll();
    }
    click("pitchup", () => shift(5));
    click("pitchdown", () => shift(-5));
    grid.onwheel = (e) => {
      e.preventDefault();
      if (!grid.wheeled) {
        shift(e.deltaY > 0 ? -2 : 2);
        grid.wheeled = true;
        setTimeout(() => (grid.wheeled = false), 90);
      }
    };
    $(".pitch").onpointerdown = (e) => {
      let p = e.target.closest("[data-pitch]")?.dataset.pitch;
      if (p) preview(+p);
    };
    $(".ruler").onpointerdown = (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      seek(pageStart() + Math.floor(((e.clientX - r.left) * span()) / r.width));
    };
    grid.oncontextmenu = (e) => e.preventDefault();
    let drag = null;
    grid.onpointerdown = (e) => {
      if (drag) return;
      e.preventDefault();
      const r = grid.getBoundingClientRect(),
        x = ((e.clientX - r.left) * span()) / r.width;
      let n = s.notes[e.target.closest("[data-index]")?.dataset.index];
      if (erase || e.button === 2) {
        if (n) {
          removeNote(n);
          drawRoll();
        }
        return;
      }
      const pitch = clamp(
        low + rows - 1 - Math.floor(((e.clientY - r.top) * rows) / r.height),
        low,
        low + rows - 1,
      );
      const add = !n,
        resize =
          n &&
          e.clientX >
            e.target.closest(".block").getBoundingClientRect().right -
              Math.min(12, e.target.closest(".block").offsetWidth * 0.35);
      if (add) {
        remember();
        let t = pageStart() + Math.floor(x / snap) * snap;
        n = { p: pitch, t, d: Math.min(stepSize, total() - t), v: 96 };
        s.notes.push(n);
      }
      selected = n;
      preview(n.p);
      drag = {
        r,
        n,
        add,
        resize,
        orig: { ...n },
        ex: e.clientX,
        ey: e.clientY,
        id: e.pointerId,
        moved: false,
      };
      grid.setPointerCapture(e.pointerId);
      drawRoll();
    };
    grid.onpointermove = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const { n, orig, r, ex, ey, add, resize } = drag;
      if (!drag.moved) {
        if (Math.hypot(e.clientX - ex, e.clientY - ey) < 4) return;
        if (!add) remember();
        drag.moved = true;
      }
      const delta = round(((e.clientX - ex) * span()) / r.width);
      if (add || resize) {
        n.d = clamp(resize ? orig.d + delta : delta + snap, snap, total() - n.t);
        stepSize = n.d;
      } else {
        n.t = clamp(orig.t + delta, 0, total() - n.d);
        let pitch = clamp(orig.p - Math.round(((e.clientY - ey) * rows) / r.height), low, low + rows - 1);
        if (n.p !== pitch) {
          n.p = pitch;
          preview(pitch);
        }
      }
      drawRoll();
    };
    grid.onlostpointercapture = (e) => {
      if (drag && drag.id === e.pointerId) {
        put(drag.n);
        drag = null;
        drawRoll();
      }
    };
    grid.onkeydown = (e) => {
      if (!selected || !e.key.startsWith("Arrow")) return;
      e.preventDefault();
      remember();
      const d = e.key === "ArrowUp" || e.key === "ArrowRight" ? 1 : -1;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") selected.p = clamp(selected.p + d, 21, 108);
      else if (e.shiftKey) selected.d = clamp(selected.d + d * snap, snap, total() - selected.t);
      else selected.t = clamp(selected.t + d * snap, 0, total() - selected.d);
      put(selected);
      drawRoll();
      preview(selected.p);
    };
    let edit = null;
    function velocityAt(e) {
      if (!edit) return;
      const r = velocity.getBoundingClientRect();
      edit.v = clamp(Math.round(((r.bottom - e.clientY) / r.height) * 127), 1, 127);
      $(".velname").textContent = edit.v;
      drawRoll();
    }
    velocity.onpointerdown = (e) => {
      const id = e.target.closest("[data-index]")?.dataset.index;
      if (id != null) edit = s.notes[id];
      else {
        const r = velocity.getBoundingClientRect(),
          at = pageStart() + ((e.clientX - r.left) * span()) / r.width;
        edit = s.notes.find((n) => n.t <= at && n.t + n.d > at);
      }
      if (!edit) return;
      remember();
      selected = edit;
      velocity.setPointerCapture(e.pointerId);
      velocityAt(e);
    };
    velocity.onpointermove = velocityAt;
    velocity.onlostpointercapture = () => {
      edit = null;
      auto();
      $(".velname").textContent = "Vel";
    };
  }
  function drawRoll() {
    finishChoice();
    const grid = $(".grid");
    if (!grid) return;
    const start = pageStart(),
      len = span();
    const marks = Array.from({ length: len / 4 }, (_, i) => {
      const p = i * 4 + start;
      return (
        '<span class="' +
        (i % 4 ? "" : "downbeat") +
        '">' +
        pad(1 + Math.floor(p / 16)) +
        "." +
        (1 + (i % 4)) +
        "</span>"
      );
    }).join("");
    $(".ruler").innerHTML = marks;
    const pitches = Array.from({ length: rows }, (_, i) => low + rows - i - 1);
    $(".pitch").innerHTML = pitches
      .map(
        (p) =>
          '<button tabindex="-1" data-pitch="' +
          p +
          '" class="' +
          (black(p) ? "flat" : "natural") +
          '">' +
          (black(p) ? "" : note(p)) +
          "</button>",
      )
      .join("");
    grid.style.setProperty("--unit", 100 / len + "%");
    let blocks = pitches.map((p) => '<div class="toneRow ' + (black(p) ? "minor" : "") + '"></div>').join(""),
      velocity = "";
    s.notes.forEach((n, i) => {
      if (n.t >= start + len || n.t + n.d <= start) return;
      const left = (100 * (n.t - start)) / len,
        w = (100 * Math.min(n.d, total() - n.t)) / len;
      const attrs = ' data-index="' + i + '" class="' + (selected === n ? "selected " : "");
      if (n.p >= low && n.p < low + rows)
        blocks +=
          "<div" +
          attrs +
          'block" style="left:' +
          left +
          "%;top:" +
          (100 * (low + rows - 1 - n.p)) / rows +
          "%;width:calc(" +
          w +
          "% - 2px);--energy:" +
          (0.52 + n.v * 0.00375) +
          '" data-tip="' +
          note(n.p) +
          " · " +
          n.v +
          '"><i></i></div>';
      velocity +=
        "<i" +
        attrs +
        'stem" style="left:' +
        left +
        "%;--vel:" +
        (n.v * 100) / 127 +
        '%" data-tip="Velocity ' +
        n.v +
        '"></i>';
    });
    grid.innerHTML = blocks;
    $(".velocity").innerHTML = velocity;
    drawLine();
  }
  function drawLine() {
    const line = $(".playline");
    if (!line) return;
    const fraction = (((playing ? position() : head) % total()) - pageStart()) / span();
    line.style.left = fraction * 100 + "%";
    line.hidden = fraction < 0 || fraction >= 1;
  }
  function buildDrums() {
    ctrl.innerHTML =
      select("beat", "Choose a drum pattern", Object.keys(I.grooves).concat("Custom"), s.groove) +
      barSelect() +
      btn("repeat", "Copy current beat to all bars", "copy") +
      paging();
    handlePage();
    click("repeat", () => {
      remember();
      s.steps = s.steps.map((a) => Array.from({ length: total() }, (_, i) => a[pageStart() + (i % 16)]));
      message("Beat repeated across all bars");
    });
    change("beat", (name) => {
      remember();
      s.groove = name;
      if (name !== "Custom") s.steps = I.pattern(name, s.bars);
      fillSteps();
    });
    scene.innerHTML =
      '<div class="drumGrid"><div class="swing"><label>Swing <output>' +
      s.swing +
      "%</output></label>" +
      range("swing", "Swing", s.swing, 0, 48) +
      "</div>" +
      Array.from(
        { length: 16 },
        (_, i) => "<small data-hit>" + (i % 4 === 0 ? i / 4 + 1 : "·") + "</small>",
      ).join("") +
      I.tracks
        .slice(1)
        .map(
          (name, k) =>
            btn("sample" + k, "Play " + name, null, name) +
            Array.from(
              { length: 16 },
              (_, j) =>
                '<button data-step="' +
                j +
                '" data-lane="' +
                k +
                '" aria-label="' +
                name +
                " step " +
                (j + 1) +
                '"></button>',
            ).join(""),
        )
        .join("") +
      "</div>";
    for (let i = 0; i < 6; i++) click("sample" + i, () => audition(i + 1));
    dragHistory(el("swing"), (v) => {
      const pos = position();
      s.swing = v;
      if (playing) origin = ctx.currentTime - I.seconds(s, pos);
      $(".swing output").textContent = v + "%";
    });
    const pad = $(".drumGrid");
    let finger = null,
      value;
    const step = (b, v) => {
      const lane = +b.dataset.lane;
      s.steps[lane][pageStart() + +b.dataset.step] = v;
      if (v) audition(lane + 1);
      el("beat").querySelector("span").textContent = el("beat").value = s.groove = "Custom";
      fillSteps();
      auto();
    };
    pad.onpointerdown = (e) => {
      const b = e.target.closest("[data-step]");
      if (!b || finger != null) return;
      remember();
      value = e.shiftKey ? 56 : b.getAttribute("aria-pressed") === "true" ? 0 : 106;
      finger = e.pointerId;
      pad.setPointerCapture(finger);
      step(b, value);
    };
    pad.onpointermove = (e) => {
      if (finger !== e.pointerId) return;
      const b = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-step]");
      if (b && s.steps[b.dataset.lane][pageStart() + +b.dataset.step] !== value) step(b, value);
    };
    pad.onlostpointercapture = () => (finger = null);
    pad.onclick = (e) => {
      if (!e.detail && e.target.hasAttribute("data-step")) {
        remember();
        step(e.target, e.target.getAttribute("aria-pressed") === "true" ? 0 : 106);
      }
    };
  }
  function fillSteps() {
    finishChoice();
    for (const b of all("[data-step]")) {
      const v = s.steps[b.dataset.lane][pageStart() + +b.dataset.step];
      b.setAttribute("aria-pressed", !!v);
      b.classList.toggle("ghost", v > 0 && v < 80);
    }
  }
  // Accessible dials. The scale uses log spacing for frequency and time.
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
              ? value >= 1000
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
  function synth() {
    const patch = s.patch;
    ctrl.innerHTML =
      select(
        "osc",
        "Oscillator",
        [
          ["sine", "Sine"],
          ["triangle", "Triangle"],
          ["sawtooth", "Sawtooth"],
          ["square", "Square"],
          ["piano", "Piano"],
        ],
        patch.wave,
      ) +
      btn("glide", "Glide between notes", null, "Glide") +
      btn("reset", "Reset sound", "undo", "Reset") +
      btn("test", "Audition sound", "play", "Test");
    pressed("glide", patch.glide || false);
    click("glide", () => {
      remember();
      patch.glide = !patch.glide;
      pressed("glide", patch.glide);
      auto();
    });
    click("reset", () => {
      remember();
      s.patch = I.patch(patch.name);
      updateAudio();
      render();
    });
    click("test", () => preview(12 * (oct + 1)));
    change("osc", (v) => {
      remember();
      patch.wave = v;
      updateAudio();
      preview(12 * (oct + 1));
    });
    const dials = (a) => a.map(([id, name, ...params]) => knob(id, name, patch[id], ...params)).join("");
    scene.innerHTML =
      '<div class="synthGrid"><div class="envelope"><div class="envDisplay" data-hit><span>Envelope</span><svg viewBox="0 0 300 58" preserveAspectRatio="none"><path/></svg></div><div class="bank">' +
      dials(env) +
      '</div></div><div class="bank filterbank">' +
      dials(filters) +
      "</div></div>";
    const envelope = () => {
      const a = 11 + patch.attack * 27,
        d = a + 13 + patch.decay * 30,
        y = 53 - 46 * patch.sustain;
      $(".envDisplay path").setAttribute(
        "d",
        "M0 54 L" +
          a +
          " 5 Q" +
          a +
          " " +
          y +
          " " +
          d +
          " " +
          y +
          " H" +
          (280 - 36 * patch.release) +
          " Q" +
          (290 - 32 * patch.release) +
          " 54 300 54",
      );
    };
    for (let [key] of [...env, ...filters]) wireDial(key, patch, key, I.patch(patch.name)[key], envelope);
  }
  function mixer() {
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
            I.tracks[i] +
            "</div>" +
            '<div class="stripButtons">' +
            btn("m" + i, "Mute " + I.tracks[i], null, "M") +
            btn("s" + i, "Solo " + I.tracks[i], null, "S") +
            "</div>" +
            '<div class="fader" data-hit><div class="meter"><i></i></div>' +
            range("v" + i, I.tracks[i] + " volume", ch.level, 0, 100) +
            "</div><output>" +
            ch.level +
            "</output>" +
            '<label class="pan" data-hit>Pan' +
            range("pan" + i, I.tracks[i] + " pan", ch.pan, -100, 100) +
            "</label></div>",
        )
        .join("") +
      "</div>";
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
  function render() {
    finishChoice();
    hideTip();
    dismiss();
    for (let i = 0; i < 4; i++) pressed("view" + i, i === tab);
    page = clamp(page, 0, pages() - 1);
    scene.className = "editor";
    [buildRoll, buildDrums, synth, mixer][tab]();
    tint();
    paint();
    if (ready && !reduceMotion())
      scene.animate(
        [
          { opacity: 0.25, transform: "translateY(5px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 240, easing: "ease-out" },
      );
  }
  for (let i = 0; i < 4; i++)
    click("view" + i, () => {
      let t = pageStart();
      tab = i;
      page = Math.floor(t / span());
      render();
    });
  function refresh() {
    songNames();
    el("tone").querySelector("span").textContent = el("tone").value = s.patch.name;
    el("master").value = s.master;
    $(".vol output").textContent = s.master;
    el("tempo").value = s.bpm;
    historyUI();
    makeKeys(true);
    stateUI();
    render();
    rack?.update(s);
  }
  refresh();

  // A field of individual grains follows the waveform across the top of the desk.
  const art = $(".ribbon"),
    g = art.getContext("2d"),
    signal = new Float32Array(1024),
    meter = new Float32Array(256);
  let artW = 0,
    artH = 0,
    strength = 0,
    lastArt = 0,
    lastBeat = -1,
    prev = mobile();
  const dust = Array.from({ length: 15000 }, () => [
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
      page = Math.floor(head / span());
      makeKeys(true);
      render();
    }
    waves(0);
  }
  function waves(ms) {
    const w = artW,
      h = artH,
      t = reduceMotion() ? 1 : ms * 0.00045;
    if (!w || !h) return;
    g.clearRect(0, 0, w, h);
    if (rack) rack.meter.getFloatTimeDomainData(signal);
    let amp = 0;
    for (let v of signal) amp += v * v;
    strength += (Math.min(0.91, Math.sqrt(amp / 1024) * 4.8) - strength) * 0.37;
    const live = reduceMotion() ? 0 : strength;
    const sin = Math.sin,
      cos = Math.cos;
    g.fillStyle = "#fff";
    let n = Math.min(dust.length, Math.floor(w * 20));
    for (let i = 0; i < n; i++) {
      let [u, v, k, r, haze] = dust[i];
      const f = (u + t * 0.023 * (0.4 + k)) % 1,
        x = f * w,
        a = f * 10.8 - t * 0.55,
        b = k * 2 - 1;
      const env = sin(Math.PI * f) ** 0.75;
      let y;
      if (haze < 0.085) {
        y = v * h;
        g.globalAlpha = r * 0.53 * env;
      } else {
        const lane = haze < 0.46 ? -1 : 1;
        const wave =
          sin(a + lane * 0.42 + v * 0.88) * 0.52 +
          sin(a * 1.55 + t * 0.46 + lane + v * 1.5) * 0.26 +
          sin(5 * f + t + v * 2) * 0.25;
        const width = 0.036 + 0.1 * (1 + sin(a + v * 4 + t * 0.3)) * (0.8 + live);
        const spr = b ** 3 * width * (r + 0.24) * (haze < 0.2 ? 2.2 : 1);
        const line = live * 0.16 * signal[Math.floor(1000 * f)];
        y = h * (0.5 + env * (wave * (0.37 + live * 0.22) + spr + line));
        g.globalAlpha = Math.min(0.97, env * (0.12 + 0.66 * r * r) * (1 - 0.5 * Math.abs(b)) * (1 + live));
      }
      const d = 0.44 + 1.1 * r * r + 0.48 * live;
      g.fillRect(x, y, d, d);
    }
    g.globalAlpha = 1;
  }
  function frame(ms) {
    if (disposed) return;
    drawID = requestAnimationFrame(frame);
    if (playing) {
      const t = position() % total(),
        beat = Math.floor(t);
      if (beat !== lastBeat) {
        lastBeat = beat;
        if (tab < 2 && Math.floor(t / span()) !== page) {
          page = Math.floor(t / span());
          paint();
        }
        el("time").textContent = pad(1 + Math.floor(t / 16)) + "." + pad(1 + Math.floor((t % 16) / 4));
        if (tab === 1)
          for (const b of all("[data-step]")) b.classList.toggle("current", +b.dataset.step === beat % 16);
      }
      if (tab === 0) drawLine();
      highlight();
    } else if (lastBeat !== -1) {
      lastBeat = -1;
      for (const b of all(".current")) b.classList.remove("current");
      highlight();
    }
    if (ms - lastArt < (playing || pressedKeys.size ? 30 : 54)) return;
    lastArt = ms;
    if (!reduceMotion()) waves(ms);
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
      frame(performance.now());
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
      cancelAnimationFrame(drawID);
      if (rack) {
        rack.close();
        setTimeout(() => ctx.close().catch(() => {}), 125);
      }
    },
  };
};
