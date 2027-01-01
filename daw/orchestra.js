"use strict";
// Keep the instruments out of the home page's load and audio paths.
const Studio = (() => {
  const hash = "#after-hours/studio";
  let passage,
    bundle,
    active = false,
    busy = false,
    ui,
    root;
  function load(src) {
    return new Promise((resolve, reject) => {
      const css = src.endsWith(".css");
      const node = document.createElement(css ? "link" : "script");
      if (css) {
        node.rel = "stylesheet";
        node.href = src;
      } else {
        node.async = false;
        node.src = src;
      }
      node.onload = resolve;
      node.onerror = () => {
        node.remove();
        reject(new Error("Unable to load " + src));
      };
      document.head.append(node);
    });
  }
  // During the entrance only the animation and the startup clip are needed.
  // The editor bundle and DOM both wait for the end of the sound.
  async function mount(signal) {
    bundle ??= Promise.all(
      ["daw/studio.css", "daw/synth.js", "daw/formation.js", "daw/dust.js", "daw/studio.js"].map(load),
    ).catch((error) => {
      bundle = null;
      throw error;
    });
    await bundle;
    signal.throwIfAborted();
    document.body.append(root);
    ui = window.buildInstrument(root, back, instrumentContext);
    await document.fonts.ready;
    signal.throwIfAborted();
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
    const controller = new AbortController(),
      { signal } = controller;
    let context, sample, played;
    // Resume inside the original gesture. Browser autoplay policies also
    // apply to direct visits to the studio link.
    const resume = () => {
      if (context && context.state !== "running") context.resume().catch(() => {});
    };
    try {
      context = instrumentContext();
      resume();
      for (const name of ["pointerdown", "touchend", "keydown"])
        window.addEventListener(name, resume, { signal, capture: true, passive: true });
      sample = (async () => {
        for (let attempt = 0; attempt < 2 && !signal.aborted; attempt++) {
          const bytes = await cue();
          if (!bytes) continue;
          try {
            return await context.decodeAudioData(bytes.slice(0));
          } catch {
            clip = null;
          }
        }
        return null;
      })();
    } catch {
      sample = Promise.resolve(null);
    }

    async function unlock() {
      if (context.state === "running") return;
      const button = document.createElement("button");
      button.className = "berryAudio";
      button.textContent = "Tap to start";
      document.body.append(button);
      button.addEventListener("click", resume);
      try {
        await new Promise((resolve) => {
          function check() {
            if (context.state === "running" || context.state === "closed" || signal.aborted) {
              context.removeEventListener("statechange", check);
              signal.removeEventListener("abort", check);
              resolve();
            }
          }
          context.addEventListener("statechange", check);
          signal.addEventListener("abort", check);
          check();
        });
      } finally {
        button.remove();
      }
    }
    async function play(onStart) {
      const buffer = await sample;
      signal.throwIfAborted();
      if (buffer) await unlock();
      signal.throwIfAborted();
      if (!buffer || context.state !== "running") {
        await onStart?.();
        return;
      }
      // Use the actual source lifetime. A slow decode never drops the cue,
      // and no editor compilation can interrupt the startup sample.
      const src = context.createBufferSource();
      src.buffer = buffer;
      src.connect(context.destination);
      const ended = new Promise((resolve, reject) => {
        const cancel = () => {
          src.onended = null;
          src.stop();
          src.disconnect();
          reject(signal.reason);
        };
        signal.addEventListener("abort", cancel, { once: true });
        src.onended = () => {
          signal.removeEventListener("abort", cancel);
          src.disconnect();
          // Web Audio reports completion at the rendering thread. Leave
          // room for the last buffered samples to reach the speakers.
          const latency = (context.outputLatency || 0) + (context.baseLatency || 0);
          setTimeout(resolve, Math.max(45, 1000 * latency));
        };
        src.start();
      });
      await Promise.all([ended, onStart?.()]);
    }
    opening = { controller, signal, play: (onStart) => (played ??= play(onStart)) };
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
    document.body.classList.remove("inStudio", "launching");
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
    document.body.classList.add("launching");
    entrance();
    toggleNav(false);
    if ($(".starboard")) {
      detachBoard();
      cosmos.target("after-hours");
      hit.hidden = false;
    }
    try {
      passage ??= load("daw/stardrop.js").catch((error) => {
        passage = null;
        throw error;
      });
      await passage;
      opening.signal.throwIfAborted();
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
      for (const el of $$("header,main,footer,#touch")) el.inert = true;
      dust.stop();
      document.body.classList.add("inStudio");
      ambience(true);
      document.title = "Studio · Mohammed Nihal";
      await window.stardrop(root, false, opening, mount);
      opening.signal.throwIfAborted();
      document.body.classList.remove("launching");
      root.style.opacity = 1;
      root.inert = false;
      root.focus({ preventScroll: true });
      ui.ready();
      endIntro();
      busy = false;
      if (location.hash !== hash) sync();
    } catch (err) {
      const cancelled = opening?.signal.aborted;
      ui?.stop();
      reset();
      if (cancelled) {
        route();
        return;
      }
      console.error(err);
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
    if (busy) {
      if (!wants) opening?.controller.abort();
      return true;
    }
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
    enter,
    route: sync,
    get active() {
      return active;
    },
  };
})();
