"use strict";
// Keep the instruments out of the home page's load and audio paths.
const Studio = (() => {
  const hash = "#after-hours/studio";
  let bundle,
    active = false,
    busy = false,
    ui,
    root,
    failed = false;
  function prepare() {
    if (!bundle)
      bundle = Promise.all(
        [
          "daw/studio.css",
          "daw/synth.js",
          "daw/formation.js",
          "daw/stardrop.js",
          "daw/dust.js",
          "daw/studio.js",
        ].map(
          (src) =>
            new Promise((resolve, reject) => {
              const css = src.endsWith(".css"),
                n = document.createElement(css ? "link" : "script");
              if (css) {
                n.rel = "stylesheet";
                n.href = src;
              } else {
                n.src = src;
                n.async = false;
              }
              n.onload = resolve;
              n.onerror = () => reject(new Error("Unable to load " + src));
              document.head.append(n);
            }),
        ),
      ).catch((err) => {
        console.error(err);
        failed = true;
      });
    cue();
    return bundle;
  }
  // One studio context from the first tap through playback. Neither path
  // passes through the portfolio's ambience gain or its mute switch.
  let soundCtx, clip, opening;
  function cue() {
    if (!clip)
      clip = fetch("daw/arrival.mp3")
        .then((r) => {
          if (!r.ok) throw new Error("Startup sample unavailable");
          return r.arrayBuffer();
        })
        .catch(() => {
          clip = null;
          return null;
        });
    return clip;
  }
  function instrumentContext() {
    if (!soundCtx || soundCtx.state === "closed") {
      const Context = window.AudioContext || window.webkitAudioContext;
      soundCtx = new Context({ latencyHint: "interactive" });
    }
    return soundCtx;
  }
  function entrance() {
    if (opening) return;
    const controller = new AbortController();
    const { signal } = controller;
    // Unlock on the gesture, but keep the sample silent until the fruit
    // has been drawn. The renderer releases this gate exactly once.
    let release;
    const beat = new Promise((resolve) => {
      release = resolve;
    });
    opening = { controller, play: () => release(performance.now()) };
    try {
      const context = instrumentContext();
      const unlock = () => {
        if (context.state !== "running") context.resume().catch(() => {});
      };
      // Opening a deep link in a new tab sometimes requires a gesture.
      for (const name of ["pointerdown", "touchend", "keydown"])
        window.addEventListener(name, unlock, { signal, capture: true, passive: true });
      const resumed = context.resume();
      const sample = cue().then((bytes) => bytes && context.decodeAudioData(bytes.slice(0)));
      Promise.all([resumed, sample, beat])
        .then(([, audioBuffer, cueTime]) => {
          if (
            signal.aborted ||
            document.hidden ||
            context !== soundCtx ||
            location.hash !== hash ||
            !audioBuffer
          )
            return;
          // A blocked autoplay request must never chirp over a later keypress.
          if (performance.now() - cueTime > 210) return;
          const src = context.createBufferSource();
          src.buffer = audioBuffer;
          src.connect(context.destination);
          src.onended = () => src.disconnect();
          src.start();
        })
        .catch(() => {});
    } catch {
      /* The editor still works without a playback device. */
    }
  }
  function endIntro() {
    opening?.controller.abort();
    opening = null;
  }
  function enter(e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (busy || active) return;
    history.pushState({ fromHours: true }, "", hash);
    entrance();
    sync();
  }
  function back() {
    if (location.hash !== hash) return;
    if (history.state?.fromHours) history.back();
    else {
      history.replaceState(null, "", "#after-hours");
      sync();
    }
  }
  function ambience(open) {
    if (audio && bus && !muted) {
      let t = audio.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setTargetAtTime(open ? 0 : 0.29, t, 0.09);
    }
  }
  function reset() {
    endIntro();
    soundCtx?.close().catch(() => {});
    soundCtx = null;
    root?.remove();
    root = null;
    ui = null;
    for (const el of $$("header,main,footer,#touch")) el.inert = false;
    document.body.classList.remove("inStudio");
    document.body.style.removeProperty("--oldView");
    document.title = "After hours · Mohammed Nihal";
    active = false;
    busy = false;
    ambience(false);
    cosmos.resize();
    $(".berryLink")?.focus({ preventScroll: true });
  }
  async function open() {
    busy = active = true;
    entrance();
    toggleNav(false);
    if ($(".starboard")) {
      detachBoard();
      cosmos.target("after-hours");
      hit.hidden = false;
    }
    try {
      await prepare();
      if (failed) throw new Error("Instrument files unavailable");
      if (location.hash !== hash) {
        reset();
        route();
        return;
      }
      root = document.createElement("section");
      root.id = "studio";
      root.inert = true;
      root.tabIndex = -1;
      root.setAttribute("aria-label", "Music studio");
      root.style.opacity = 0;
      document.body.append(root);
      ui = window.buildInstrument(root, back, instrumentContext);
      for (const el of $$("header,main,footer,#touch")) el.inert = true;
      dust.stop();
      document.body.classList.add("inStudio");
      ambience(true);
      document.title = "Studio · Mohammed Nihal";
      await window.stardrop(root, false, opening.play);
      root.style.opacity = 1;
      root.inert = false;
      root.focus({ preventScroll: true });
      ui.ready();
      if (reduceMotion()) {
        const started = opening;
        started.play();
        setTimeout(() => {
          if (started === opening) endIntro();
        }, 220);
      } else endIntro();
      busy = false;
      if (location.hash !== hash) sync();
    } catch (err) {
      console.error(err);
      ui?.stop();
      reset();
      history.replaceState(null, "", "#after-hours");
      const msg = document.createElement("span");
      msg.textContent = "Studio unavailable. Reload to retry.";
      msg.setAttribute("role", "alert");
      $(".bio")?.append(msg);
    }
  }
  async function close() {
    busy = true;
    root.inert = true;
    ui.stop();
    try {
      await window.stardrop(root, true);
    } catch (err) {
      console.error(err);
    }
    reset();
    route();
  }
  function sync() {
    const wants = location.hash === hash;
    if (busy) return true;
    if (active) {
      if (!wants) close();
      return true;
    }
    if (wants && screenId === "after-hours" && !changing) {
      open();
      return true;
    }
    return false;
  }
  addEventListener("keydown", (e) => {
    if (active && e.key === "Escape" && !e.defaultPrevented) {
      e.preventDefault();
      back();
    }
  });
  return {
    prepare,
    enter,
    route: sync,
    get active() {
      return active;
    },
  };
})();
