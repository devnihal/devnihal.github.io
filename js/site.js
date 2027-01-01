"use strict";
const stage = $("#stage"),
  body = document.body,
  hit = $("#touch"),
  menu = $(".menu"),
  sound = $("#sound");
const work = projectIDs;
const order = ["home", "work", ...work, "gallery", "about", "after-hours", "contact"];
const mail = "reach.mohammednihalaa@gmail.com";
const icon = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
const homeHTML = stage.innerHTML;
let screenId = "",
  epoch = 0,
  changing = false,
  choice = 0;
const clock = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});
function tick() {
  $("time").textContent = clock.format(new Date());
}
tick();
setInterval(tick, 5000);
let audio,
  bus,
  wind,
  muted = true;
function soundscape() {
  audio = new AudioContext();
  bus = audio.createGain();
  bus.gain.value = 0;
  bus.connect(audio.destination);
  const buffer = audio.createBuffer(1, audio.sampleRate * 5, audio.sampleRate),
    data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = audio.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  wind = audio.createBiquadFilter();
  wind.type = "lowpass";
  wind.frequency.value = 240;
  wind.Q.value = 0.85;
  const breath = audio.createOscillator(),
    depth = audio.createGain();
  breath.frequency.value = 0.084;
  depth.gain.value = 72;
  breath.connect(depth).connect(wind.frequency);
  breath.start();
  src.connect(wind).connect(bus);
  src.start();
}
function ping(high = 0) {
  if (muted || !audio) return;
  const now = audio.currentTime,
    tap = audio.createOscillator(),
    gain = audio.createGain();
  tap.frequency.setValueAtTime(high ? 620 : 360, now);
  tap.frequency.exponentialRampToValueAtTime(high ? 400 : 135, now + 0.08);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.052, now + 0.009);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
  tap.connect(gain).connect(bus);
  tap.start();
  tap.stop(now + 0.2);
}
sound.onclick = () => {
  try {
    if (!audio) soundscape();
    audio.resume();
    muted = !muted;
    bus.gain.setTargetAtTime(muted ? 0 : 0.29, audio.currentTime, 0.125);
    sound.setAttribute("aria-pressed", String(!muted));
    sound.lastElementChild.textContent = muted ? "Sound off" : "Sound on";
    ping(1);
  } catch {
    sound.lastElementChild.textContent = "Audio unavailable";
  }
};
document.addEventListener("visibilitychange", () => {
  if (audio && !muted) document.hidden ? audio.suspend() : audio.resume();
});
document.addEventListener("click", (e) => {
  if (!Studio.active && !e.target.closest(".berryLink") && e.target.closest("button,a") !== sound && e.target.closest("button,a")) ping();
});
function toggleNav(open) {
  body.classList.toggle("opened", open);
  menu.setAttribute("aria-expanded", String(open));
  stage.inert = open;
  hit.inert = open;
  if (open)
    $$("nav a").forEach((a, i) =>
      anim(
        a,
        [
          { opacity: 0, translate: "0 18px" },
          { opacity: 1, translate: "0" },
        ],
        560,
        70 * i,
      ),
    );
}
menu.onclick = () => toggleNav(!body.classList.contains("opened"));
document.addEventListener("click", (e) => {
  if (!Studio.active && e.target.closest("a")) toggleNav(false);
});
portrait.onchange = () => {
  toggleNav(false);
  if (screenId === "home") sequence(screenId);
};
function bind(select, cb, root = stage) {
  $(select, root).onclick = cb;
}
// Only the small icon beside the address writes to the clipboard.
let resetCopy;
async function copyMail({ currentTarget: button }) {
  if (button.dataset.pending) return;
  const status = $(".mailStatus");
  button.dataset.pending = "true";
  clearTimeout(resetCopy);
  button.classList.remove("copied");
  status.textContent = "";
  try {
    await navigator.clipboard.writeText(mail);
    if (!button.isConnected) return;
    button.classList.add("copied");
    status.textContent = "Email address copied.";
  } catch {
    if (!button.isConnected) return;
    const range = document.createRange();
    range.selectNodeContents($(".email"));
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = "Address selected. Copy the highlighted text.";
  } finally {
    delete button.dataset.pending;
  }
  resetCopy = setTimeout(() => {
    button.classList.remove("copied");
    status.textContent = "";
  }, 2000);
}
function copy(content, cls = "") {
  stage.innerHTML = '<section class="copy ' + cls + '">' + content + "</section>";
}
const labels = {
  home: "Home",
  work: "Work",
  huddl: "Huddl",
  coders: "Coders",
  strokelier: "Strokelier",
  about: "About",
  "after-hours": "After hours",
  gallery: "Gallery",
  contact: "Contact",
};
const still = $("#still");
function updateMotion(paused) {
  still.setAttribute("aria-pressed", String(paused));
  still.title = paused ? "Resume motion" : "Pause motion";
  still.setAttribute("aria-label", still.title);
  body.classList.toggle("still", paused);
  if (screenId === "about" || screenId === "home") hit.disabled = reduceMotion();
  if (paused) {
    dust.stop();
    for (const a of document.getAnimations()) if (a.effect?.getTiming().iterations === 1) a.finish();
  }
}
still.onclick = () => updateMotion(cosmos.toggle());
motion.addEventListener("change", () => {
  if (screenId === "about" || screenId === "home") hit.disabled = reduceMotion();
});
function sequence(id) {
  const idx = order.indexOf(id),
    s = $(".sequence");
  const next = order[(idx + 1) % order.length],
    prev = order[idx - 1];
  if (id === "home") {
    s.innerHTML =
      '<a class="windCue" href="#work"><span class="drift">' +
      icon("star") +
      "</span><span>" +
      (portrait.matches ? "Swipe" : "Scroll") +
      " to explore</span></a>";
  } else {
    s.innerHTML =
      '<a class="railEnd" href="#' +
      prev +
      '">' +
      labels[prev] +
      '</a><div class="trail">' +
      order
        .map(
          (k) =>
            '<a aria-label="' +
            labels[k] +
            ' section" data-title="' +
            labels[k] +
            '" href="#' +
            k +
            '" ' +
            (id === k ? 'aria-current="step"' : "") +
            ">" +
            icon("star") +
            "</a>",
        )
        .join("") +
      '</div><a class="railEnd" href="#' +
      next +
      '">' +
      labels[next] +
      "</a>";
  }
  if (!body.classList.contains("opening")) anim(s, [{ opacity: 0 }, { opacity: 1 }], 650, 180);
}
function atlas() {
  hit.hidden = true;
  stage.innerHTML =
    '<section class="atlas"><h2 class="workTitle">Selected <em>work</em></h2>' +
    work
      .map((k, i) => {
        const p = projects[i];
        return (
          '<a href="#' +
          k +
          '" class="orbit"><span class="lens"></span><span class="orbName">' +
          p.name +
          "</span><small>" +
          p.theme +
          "</small></a>"
        );
      })
      .join("") +
    "</section>";
  const nodes = $$(".orbit");
  function position() {
    nodes.forEach((n, i) => {
      const [x, y] = cosmos.atlasPos(i);
      n.style.left = x * 100 + "%";
      n.style.top = y * 100 + "%";
    });
  }
  nodes.forEach((n, i) => {
    n.onpointerenter = n.onfocus = () => cosmos.select(i);
    n.onpointerleave = n.onblur = () => cosmos.select(-1);
  });
  position();
  addEventListener("resize", position);
  release = () => removeEventListener("resize", position);
}
function mount(id) {
  const n = work.indexOf(id);
  hit.hidden = false;
  hit.onclick = null;
  hit.disabled = false;
  const action = (label, cb) => {
    hit.setAttribute("aria-label", label);
    hit.onclick = cb;
  };
  if (id === "home") {
    stage.innerHTML = homeHTML;
    action("Release a solar flare", cosmos.erupt);
    hit.disabled = reduceMotion();
  } else if (n >= 0) projectView(n);
  else if (id === "work") atlas();
  else if (id === "gallery") {
    hit.hidden = true;
    gallery();
  } else if (id === "about") {
    copy(
      `<h2>About <em>me</em></h2>
       <p>Hey, I’m Nihal. I’m from Kasaragod, Kerala, and I’m doing my B.Tech in CSE at LBS College of Engineering.</p>
       <p>I freelance as a web designer and developer. I also lead a club on campus and tutor Class 10 students in maths and science.</p>
       <div class="actions">
         <a class="sectionLink afterLink" href="#after-hours">${icon("moon")}<span class="actionText">After hours</span></a>
         <a class="sectionLink messageLink" href="#contact">${icon("letter")}<span class="actionText">Contact</span></a>
       </div>`,
      "bio",
    );
    action("Spin globe", cosmos.spin);
    hit.setAttribute("aria-label", "Spin the globe. The light marks Kerala, India.");
    hit.disabled = reduceMotion();
  } else if (id === "after-hours") {
    copy(
      `<h2>After <em>hours</em></h2>
       <p>Most evenings, I’m either reading, playing a game or tinkering with a beat in <a class="berryLink" href="#after-hours/studio" aria-label="FL Studio, open Nihal’s music studio"><span>FL Studio</span>${icon("fruit")}<i aria-hidden="true"></i><span class="seedWave" aria-hidden="true">${[3,6,12,7,16,9,4,8,3].map((h,i)=>'<b style="--n:'+i+';--h:'+h+'px"></b>').join('')}</span></a>.</p>
       <p>I’m always up for a game of chess. Go easy on me, though.</p>`,
      "bio",
    );
    action("Play with the knight", activateBoard);
    Studio.prepare();
    bind(".berryLink",Studio.enter);
  } else {
    copy(
      `<h2>Get in <em>touch</em></h2>
        <div class="addressLine">
          <a class="email" href="mailto:${mail}">${mail}</a>
          <button type="button" class="copyMail" aria-label="Copy email address">${icon("duplicate")}${icon("confirmed")}</button>
          <span class="sr mailStatus" role="status"></span>
        </div>
        <div class="actions">
          <a class="sectionLink externalLink" href="https://linkedin.com/in/devnihal" target="_blank" rel="noopener">${icon("external")}<span class="actionText">LinkedIn</span></a>
          <a class="sectionLink externalLink" href="https://github.com/devnihal" target="_blank" rel="noopener">${icon("external")}<span class="actionText">GitHub</span></a>
        </div>`,
      "contact",
    );
    bind(".copyMail", copyMail);
    hit.hidden = true;
    const envelope = document.createElement("a");
    envelope.className = "mailArt";
    envelope.href = "mailto:" + mail;
    envelope.setAttribute("aria-label", "Write to Mohammed Nihal");
    stage.prepend(envelope);
  }
  if (!body.classList.contains("instant") && !(id === "home" && body.classList.contains("assembled")))
    dust.settle(stage);
}
let release = () => {};
function gallery() {
  const len = art.length;
  stage.innerHTML =
    '<section class="museum"><h2>Gallery</h2><div class="printRail">' +
    art
      .map(
        (a) =>
          '<button class="printPhoto" aria-label="View ' +
          a[1] +
          " " +
          a[2] +
          '"><img src="assets/archive/' +
          a[0] +
          '.webp" alt="' +
          a[1] +
          " " +
          a[2] +
          '"></button>',
      )
      .join("") +
    '</div><div class="captionRow"><button id="prev" class="plain" aria-label="Previous design">Previous</button><button class="viewArt" aria-label="Enlarge design"><span class="artName"></span><small></small></button><button id="next" class="plain" aria-label="Next design">Next</button></div></section>';
  const rail = $(".printRail"),
    prints = $$(".printPhoto"),
    wrap = (i) => ((i % len) + len) % len,
    delta = (i) => wrap(i + len / 2) - len / 2;
  let pos = choice,
    target = pos,
    origin = null,
    start = 0,
    travel = false,
    v = 0,
    lastX = 0,
    raf = 0,
    dragTime = 0;
  function caption(direction = 1) {
    choice = wrap(Math.round(target));
    const name = art[choice][1],
      info = art[choice][2] + " · " + (choice + 1) + " / " + len;
    dust.changeGroup(
      [
        [$(".artName"), name],
        [$(".viewArt small"), info],
      ],
      direction,
    );
    $(".viewArt").setAttribute("aria-label", "Enlarge " + name + ", " + info);
    prints.forEach((b, i) => {
      b.tabIndex = choice === i ? 0 : -1;
      b.setAttribute("aria-current", String(i === choice));
    });
  }
  function paint() {
    const dist = portrait.matches
      ? Math.min((66 * innerWidth) / 100, innerHeight * 0.414)
      : Math.min(innerHeight * 0.48, innerWidth * 0.395);
    prints.forEach((b, i) => {
      const d = delta(i - pos),
        a = Math.abs(d);
      let x = d * dist * (1 - 0.075 * Math.min(2.5, a));
      b.style.zIndex = 20 - Math.round(a * 4);
      b.style.transform =
        "translate(-50%,-50%) translate3d(" +
        x +
        "px," +
        a * dist * 0.063 +
        "px," +
        -a * dist * 0.32 +
        "px) rotateY(" +
        -Math.sign(d) * Math.min(55, a * 36) +
        "deg) rotateZ(" +
        d * 3.8 +
        "deg) scale(" +
        (1 - Math.min(0.22, a * 0.1)) +
        ")";
      b.style.opacity = String(Math.max(0, Math.min(1, 3.42 - a)));
      b.style.filter =
        "brightness(" + Math.max(0.28, 1 - a * 0.45) + ") saturate(" + Math.max(0.1, 1 - a * 0.65) + ")";
      b.style.pointerEvents = a < 2.9 ? "auto" : "none";
    });
  }
  function frame() {
    raf = 0;
    if (reduceMotion() || Math.abs(pos - target) < 0.002) pos = target;
    else pos += (target - pos) * 0.123;
    paint();
    if (pos !== target) raf = requestAnimationFrame(frame);
  }
  function move(n) {
    const direction = n < target ? -1 : 1;
    target = n;
    caption(direction);
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function zoom() {
    location.hash = "gallery/focus";
  }
  prints.forEach(
    (b, i) =>
      (b.onclick = (e) => {
        if (travel && e.detail !== 0) return;
        if (i === choice) zoom();
        else move(Math.round(target) + delta(i - choice));
      }),
  );
  bind("#prev", () => move(target - 1));
  bind("#next", () => move(target + 1));
  bind(".viewArt", zoom);
  rail.onpointerdown = (e) => {
    origin = lastX = e.clientX;
    start = pos;
    travel = false;
    v = 0;
    dragTime = performance.now();
    cancelAnimationFrame(raf);
    raf = 0;
  };
  rail.onpointermove = (e) => {
    if (origin === null) return;
    const dx = e.clientX - origin;
    if (Math.abs(dx) > 6 && !travel) {
      travel = true;
      rail.setPointerCapture(e.pointerId);
    }
    if (!travel) return;
    const now = performance.now();
    v = (e.clientX - lastX) / Math.max(12, now - dragTime);
    lastX = e.clientX;
    dragTime = now;
    pos = start - dx / Math.min(innerWidth * 0.63, innerHeight * 0.43);
    paint();
  };
  rail.onpointerup =
    rail.onpointercancel =
    rail.onpointerleave =
      (e) => {
        if (origin === null) return;
        origin = null;
        if (travel) move(Math.round(pos - Math.max(-1, Math.min(1, v * 0.42))));
        else if (pos !== target) move(target);
      };
  caption();
  paint();
  addEventListener("resize", paint);
  release = () => {
    cancelAnimationFrame(raf);
    removeEventListener("resize", paint);
  };
}
function naming(id) {
  if (id === "after-hours") return "After hours";
  return work.includes(id)
    ? projects[work.indexOf(id)].name
    : id === "home"
      ? "Developer & Designer"
      : id[0].toUpperCase() + id.slice(1);
}
// The original signature outlines supply the grain positions. Each guide
// path supplies the stroke order, independently of the order of the pixels.
const brand = $(".brand");
const writeSand = (() => {
  const sheet = document.createElement("canvas");
  sheet.className = "sandSign";
  sheet.setAttribute("aria-hidden", "true");
  sheet.width = 500;
  sheet.height = 312;
  const pen = sheet.getContext("2d");
  if (!pen || !window.Path2D) return null;
  const rand = Math.random,
    grains = [];
  for (const stroke of brand.querySelectorAll("#autograph path")) {
    const guide = brand.querySelector(stroke.getAttribute("mask").slice(4, -1) + " path");
    const at = parseFloat(guide.style.getPropertyValue("--at")) * 0.52;
    const speed = parseFloat(guide.style.getPropertyValue("--time")) * 0.52;
    const length = guide.getTotalLength(),
      count = Math.ceil(length);
    const route = Array.from({ length: count + 1 }, (_, i) => guide.getPointAtLength((length * i) / count));
    pen.setTransform(1, 0, 0, 1, 19, 21);
    pen.clearRect(-19, -21, 250, 156);
    pen.fill(new Path2D(stroke.getAttribute("d")));
    const ink = pen.getImageData(0, 0, 250, 156).data;
    for (let k = 3; k < ink.length; k += 4) {
      if (ink[k] < rand() * 192) continue;
      const x = ((k >> 2) % 250) - 19 + 0.5,
        y = Math.floor(k / 1000) - 21 + 0.5;
      let distance = Infinity,
        near = 0;
      for (let j = 0; j < route.length; j++) {
        const d = (route[j].x - x) ** 2 + (route[j].y - y) ** 2;
        if (d < distance) {
          near = j;
          distance = d;
        }
      }
      const phase = near / count;
      const land =
        at + speed * (phase * 0.65 + 0.35 * (0.5 + Math.asin(phase * 2 - 1) / Math.PI)) + rand() * 32 + 57;
      const angle = rand() * Math.PI * 2,
        trail = rand() < 0.105;
      const scatter = trail ? 1 + rand() ** 2 * 5 : rand() * 0.87;
      grains.push({
        x: x + scatter * Math.cos(angle),
        y: y + scatter * Math.sin(angle),
        dx: Math.cos(angle) * (5 + rand() * 24),
        dy: Math.sin(angle) * (6 + rand() * 18),
        land,
        span: 74 + rand() * 92,
        size: 0.7 + rand() * 1.24,
        light: trail ? 0.18 + rand() * 0.51 : 0.51 + rand() * 0.49,
      });
    }
  }
  if (!grains.length) return null;
  pen.setTransform(2, 0, 0, 2, 38, 42);
  pen.fillStyle = "white";
  function draw(t) {
    pen.clearRect(-19, -21, 250, 156);
    for (const g of grains) {
      const u = Math.max(0, (g.land - t) / g.span);
      if (u > 1) continue;
      const pull = u * u,
        curl = pull * (1 - u) * 2.6;
      pen.globalAlpha = g.light * (1 - pull);
      pen.fillRect(
        g.x + g.dx * pull - g.dy * curl - g.size * 0.5,
        g.y + g.dy * pull + g.dx * curl - g.size * 0.5,
        g.size,
        g.size,
      );
    }
  }
  draw(Infinity);
  brand.prepend(sheet);
  brand.classList.add("grainInk");
  return draw;
})();
let signed = false;
function signName() {
  if (signed || reduceMotion()) return;
  signed = true;
  brand.classList.add("signing", "written");
  const start = performance.now();
  function trace(time) {
    const t = time - start;
    if (t > 865 || !brand.classList.contains("signing") || reduceMotion() || document.hidden) {
      writeSand?.(Infinity);
      brand.classList.remove("signing");
      return;
    }
    writeSand?.(t);
    requestAnimationFrame(trace);
  }
  trace(start);
}
(() => {
  const glint = $("#silver", brand);
  let x = -40,
    goal = -40,
    raf = 0,
    last = 0;
  function shine(t) {
    const dt = Math.max(1, Math.min(50, t - last));
    last = t;
    x += (goal - x) * (1 - Math.exp(-0.018 * dt));
    glint.setAttribute("gradientTransform", "translate(" + x + " 0) skewX(-12)");
    raf = Math.abs(goal - x) > 0.15 ? requestAnimationFrame(shine) : 0;
  }
  function aim(v) {
    if (reduceMotion()) return;
    goal = v;
    if (!raf) raf = requestAnimationFrame(shine);
  }
  function trace(e) {
    const r = brand.getBoundingClientRect();
    aim(12 + (218 * (e.clientX - r.x)) / r.width);
  }
  brand.addEventListener("pointerenter", trace);
  brand.addEventListener("pointermove", trace);
  brand.addEventListener("pointerleave", () => aim(x < 100 ? -40 : 280));
  brand.addEventListener("focus", () => aim(100));
  brand.addEventListener("blur", () => aim(280));
})();
let mode = "";
function route() {
  if(Studio.route())return;

  const [h, sub] = location.hash.slice(1).split("/"),
    id = order.includes(h) ? h : "home";
  const part = id === "gallery" && sub === "focus" ? "focus" : "";
  if (id === screenId && mode === part && !changing) return;
  if (hit) hit.style.pointerEvents = "none";
  toggleNav(false);
  detachBoard();
  const token = ++epoch;
  const delay = screenId && !reduceMotion() ? 448 : 0;
  changing = true;
  if (screenId) {
    dust.settle(stage, true);
    const leave = anim(
      stage,
      [
        { opacity: 1, transform: "none" },
        { opacity: 0, transform: "none" },
      ],
      delay,
    );
    leave.effect.updateTiming({ easing: "cubic-bezier(.45,0,.8,.65)", fill: "forwards" });
  }
  body.dataset.page = id;
  body.dataset.mode = part;
  document.title = id === "home" ? "Mohammed Nihal · Developer & Designer" : naming(id) + " · Mohammed Nihal";
  cosmos.resize();
  cosmos.target(part ? "gallery" : id);
  $$("nav a").forEach((a) =>
    a.hash === "#" + (work.includes(id) ? "work" : id === "after-hours" ? "about" : id)
      ? a.setAttribute("aria-current", "page")
      : a.removeAttribute("aria-current"),
  );
  if (!muted && wind) {
    wind.frequency.cancelScheduledValues(audio.currentTime);
    wind.frequency.setTargetAtTime(340, audio.currentTime, 0.14);
    wind.frequency.setTargetAtTime(240, audio.currentTime + 0.3, 0.32);
  }
  setTimeout(() => {
    if (token !== epoch) return;
    stage.getAnimations().forEach((a) => a.cancel());
    if (screenId) stage.focus({ preventScroll: true });
    release();
    release = () => {};
    body.classList.toggle("case", work.includes(id));
    screenId = id;
    mode = part;
    if (part) {
      hit.hidden = true;
      $(".sequence").innerHTML =
        '<a class="return" href="#' +
        id +
        '">' +
        icon("close") +
        " Return to " +
        (projects[work.indexOf(id)]?.name || naming(id)) +
        "</a>";
      focusPrint();
    } else {
      const landed = body.classList.contains("assembled") && id === "home";
      mount(id);
      if (!landed) sequence(id);
      body.classList.remove("assembled");
    }
    hit.style.pointerEvents = "";
    changing = false;
    if(id==="after-hours" && location.hash==="#after-hours/studio") Studio.route();
    if (body.classList.contains("instant")) {
      stage.focus({ preventScroll: true });
      requestAnimationFrame(() => body.classList.remove("instant"));
    }
  }, delay);
}
addEventListener("hashchange", () => {
  if (!body.classList.contains("opening")) route();
});
changing = true;
sequence("home");
cosmos.opening(route);

function jump(sign) {
  if (Studio.active || changing || mode || body.classList.contains("opened")) return;
  const i = order.indexOf(screenId);
  if (order[i + sign]) location.hash = order[i + sign];
}
function atEdge(target, dy) {
  const scroll = target.closest(".copy");
  return !(
    scroll &&
    scroll.scrollHeight > scroll.clientHeight + 2 &&
    (dy > 0 ? scroll.scrollTop + scroll.clientHeight < scroll.scrollHeight - 2 : scroll.scrollTop > 2)
  );
}
let locked = 0,
  acc = 0,
  lastWheel = 0;
addEventListener(
  "wheel",
  (e) => {
    if (Studio.active || mode || e.ctrlKey || !atEdge(e.target, e.deltaY)) return;
    let now = performance.now();
    if (now - lastWheel > 170) acc = 0;
    if (now < locked) {
      lastWheel = now;
      return;
    }
    if (now - lastWheel < 65 && Math.abs(e.deltaY) < 3 && now - locked < 260) return;
    lastWheel = now;
    acc += e.deltaY * (e.deltaMode === 1 ? 20 : 1);
    if (Math.abs(acc) > 46) {
      jump(Math.sign(acc));
      acc = 0;
      locked = now + 940;
    }
  },
  { passive: true },
);
let touchStart, swipeForward, swipeBack;
addEventListener(
  "touchstart",
  (e) => {
    if(Studio.active){touchStart=null;return}
    swipeForward = atEdge(e.target, 1);
    swipeBack = atEdge(e.target, -1);
    touchStart = e.touches.length === 1 && !mode && !e.target.closest(".starboard") ? e.touches[0] : null;
  },
  { passive: true },
);
addEventListener(
  "touchend",
  (e) => {
    if (!touchStart) return;
    const d = touchStart.clientY - e.changedTouches[0].clientY,
      dx = touchStart.clientX - e.changedTouches[0].clientX;
    touchStart = null;
    if (
      (d > 0 ? swipeForward : swipeBack) &&
      Math.abs(d) > 55 &&
      Math.abs(d) > Math.abs(dx) &&
      atEdge(e.target, d)
    )
      jump(Math.sign(d));
    else if (
      !e.target.closest(".printRail, [data-page=about] #touch") &&
      !work.includes(screenId) &&
      Math.abs(dx) > 65 &&
      Math.abs(dx) > Math.abs(d)
    )
      jump(Math.sign(dx));
  },
  { passive: true },
);
addEventListener("keydown", (e) => {
  if (Studio.active) return;
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  if (body.classList.contains("opening")) return;
  if (e.key === "Escape") {
    if ($(".starboard")) {
      detachBoard();
      cosmos.target("after-hours");
      hit.hidden = false;
      hit.focus();
      return;
    }
    if (body.classList.contains("opened")) {
      toggleNav(false);
      menu.focus();
    } else location.hash = mode ? screenId : "home";
    return;
  }
  if (body.classList.contains("opened")) return;
  if (screenId === "gallery" && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
    $(e.key === "ArrowLeft" ? "#prev" : "#next")?.click();
    return;
  }
  if (["ArrowDown", "ArrowRight", "PageDown"].includes(e.key)) jump(1);
  if (["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)) jump(-1);
});
