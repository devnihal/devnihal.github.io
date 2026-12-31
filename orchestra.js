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
        ["studio.css", "synth.js", "stardrop.js", "studio.js"].map(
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
    return bundle;
  }
  function enter(e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (busy || active) return;
    history.pushState({ fromHours: true }, "", hash);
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
      ui = window.buildInstrument(root, back);
      for (const el of $$("header,main,footer,#touch")) el.inert = true;
      dust.stop();
      document.body.classList.add("inStudio");
      ambience(true);
      document.title = "Studio · Mohammed Nihal";
      await window.stardrop(root, false, !muted ? audio : null);
      root.style.opacity = 1;
      root.inert = false;
      root.focus({ preventScroll: true });
      ui.ready();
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
