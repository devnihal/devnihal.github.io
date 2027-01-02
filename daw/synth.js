// Studio engine. Musical time is measured in sixteenth notes. No samples or audio downloads.
"use strict";
window.Instrument = (() => {
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  // Share one index between the arranger, keyboard and audio clock. Keys
  // are the original arrays, so replacing a layer also drops its old cache.
  const timeline = new WeakMap();
  function indexNotes(notes) {
    let item = timeline.get(notes);
    if (item && item.sorted.length === notes.length) return item;
    const sorted = notes.map((n, i) => ({ n, i })).sort((a, b) => a.n.t - b.n.t),
      attacks = new Map();
    let end = 0;
    for (const e of sorted) {
      const { n } = e;
      // Prefix maxima also find long notes starting before the viewport.
      e.end = end = Math.max(end, n.t + n.d);
      if (!attacks.has(n.t)) attacks.set(n.t, []);
      attacks.get(n.t).push(n);
    }
    item = { sorted, attacks };
    timeline.set(notes, item);
    return item;
  }
  function eachNote(notes, from, to, visit) {
    const { sorted } = indexNotes(notes);
    let lo = 0,
      hi = sorted.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (sorted[mid].end <= from) lo = mid + 1;
      else hi = mid;
    }
    for (let i = lo; i < sorted.length; i++) {
      const { n, i: index } = sorted[i];
      if (n.t > to) break;
      if (n.t + n.d > from) visit(n, index);
    }
  }
  const tones = {
    "Air flute": ["flute", 0.084, 0.26, 0.74, 0.28, 4200, 0.69, 4, 13, 23, 12],
    Whistle: ["sine", 0.052, 0.17, 0.74, 0.16, 4900, 0.34, 1, 9, 17, 22],
    "Nylon guitar": ["nylon", 0.004, 0.52, 0.048, 0.198, 3200, 0.8, 1, 0, 16, 0],
    "Tine piano": ["tine", 0.003, 0.65, 0.09, 0.41, 4600, 0.88, 4, 12, 21, 0],
    "Silk strings": ["sawtooth", 0.28, 0.62, 0.76, 0.58, 2500, 0.47, 18, 5, 28, 8],
    "Sub bass": ["sine", 0.006, 0.29, 0.64, 0.09, 410, 0.45, 0, 0, 0, 0],
    "Hollow bell": ["bell", 0.002, 0.83, 0.02, 0.91, 8300, 0.39, 6, 26, 25, 0],
    "Dust choir": ["vowel", 0.14, 0.64, 0.65, 1.12, 2700, 1, 12, 17, 29, 8],
    "Silver reed": ["sawtooth", 0.012, 0.21, 0.73, 0.19, 3900, 1.4, 8, 12, 13, 3],
    "Glass lead": ["triangle", 0.019, 0.3, 0.68, 0.28, 6200, 1, 5, 17, 21, 8],
    "Soft piano": ["piano", 0.006, 0.49, 0.16, 0.42, 4600, 0.45, 1, 4, 24, 0],
    Pluck: ["sawtooth", 0.003, 0.13, 0.03, 0.13, 2900, 3.5, 5, 21, 16, 0],
    "Night pad": ["triangle", 0.24, 0.54, 0.78, 1.32, 2110, 0.7, 15, 19, 43, 6],
    "Round bass": ["square", 0.008, 0.24, 0.42, 0.14, 540, 2, 4, 0, 0, 0],
    "Pure sine": ["sine", 0.01, 0.22, 0.75, 0.15, 7800, 0.2, 0, 0, 0, 0],
  };
  // Each variation inherits a playable instrument, then changes its
  // spectrum, articulation, modulation or effects. No recorded samples.
  const banks = {
    Keys: {
      "Soft piano": null,
      "Birch grand": [
        "Soft piano",
        {
          wave: "grand",
          attack: 0.005,
          decay: 1.7,
          sustain: 0.042,
          release: 2.3,
          cutoff: 8800,
          resonance: 0.55,
          detune: 3.8,
          voices: 2,
          width: 33,
          delay: 0,
          reverb: 21,
          lowGain: 1.8,
          fineA: 2.5,
          drive: 3,
        },
      ],
      "Tine piano": null,
      "Felt piano": ["Soft piano", { attack: 0.016, cutoff: 1850, release: 0.31, highGain: -5, lowGain: 3 }],
      "Bright keys": ["Tine piano", { waveB: "bell", blend: 24, cutoff: 9300, decay: 0.91, chorus: 13 }],
      "Chorus keys": [
        "Soft piano",
        { waveB: "tine", blend: 40, voices: 2, detune: 5, chorus: 48, delay: 13 },
      ],
      "Soft organ": [
        "Pure sine",
        {
          waveB: "sine",
          pitch: 12,
          blend: 33,
          waveC: "sine",
          pitchC: 19,
          levelC: 14,
          sustain: 0.84,
          tremolo: 30,
          rate: 4.6,
          release: 0.1,
        },
      ],
      Drawbars: [
        "Pure sine",
        {
          waveB: "sine",
          pitch: 19,
          blend: 31,
          waveC: "triangle",
          pitchC: 12,
          levelC: 19,
          drive: 9,
          attack: 0.006,
          sustain: 0.86,
          chorus: 24,
        },
      ],
      "Clav keys": [
        "Pluck",
        {
          wave: "pulse",
          waveB: "piano",
          pitch: 0,
          blend: 42,
          attack: 0.002,
          decay: 0.14,
          sustain: 0.12,
          cutoff: 1940,
          resonance: 5,
          delay: 0,
        },
      ],
      "Toy keys": [
        "Soft piano",
        {
          wave: "bell",
          waveB: "square",
          pitch: 12,
          blend: 13,
          decay: 0.23,
          sustain: 0.04,
          release: 0.15,
          lowGain: -4,
          detune: 8,
        },
      ],
      "Tape piano": [
        "Soft piano",
        { cutoff: 2840, vibrato: 15, rate: 0.52, chorus: 15, drive: 7, release: 0.64, delay: 6 },
      ],
    },
    Bass: {
      "Sub bass": null,
      "Round bass": null,
      "Deep octave": [
        "Sub bass",
        { waveB: "sine", pitch: -12, blend: 57, drive: 8, cutoff: 330, release: 0.24 },
      ],
      "Rubber bass": [
        "Round bass",
        {
          wave: "triangle",
          waveB: "pulse",
          pitch: -12,
          blend: 51,
          cutoff: 770,
          resonance: 6,
          decay: 0.21,
          sustain: 0.21,
          sweep: 8,
          rate: 2.2,
        },
      ],
      "Reese bass": [
        "Round bass",
        {
          wave: "sawtooth",
          waveB: "sawtooth",
          blend: 46,
          fineB: -13,
          voices: 2,
          width: 24,
          cutoff: 940,
          drive: 15,
          detune: 12,
        },
      ],
      "Picked bass": [
        "Nylon guitar",
        {
          waveB: "triangle",
          pitch: -12,
          blend: 57,
          lowGain: 6,
          cutoff: 960,
          reverb: 0,
          decay: 0.44,
          release: 0.11,
        },
      ],
      "Acid bass": [
        "Round bass",
        {
          wave: "sawtooth",
          resonance: 10,
          sweep: 16,
          rate: 3.1,
          drive: 24,
          glide: true,
          cutoff: 830,
          release: 0.07,
        },
      ],
      "Pulse bass": [
        "Round bass",
        {
          wave: "pulse",
          waveB: "sine",
          pitch: -12,
          blend: 39,
          drive: 11,
          cutoff: 1200,
          tremolo: 32,
          rate: 4,
        },
      ],
      "Dust bass": [
        "Sub bass",
        {
          wave: "triangle",
          waveB: "sawtooth",
          pitch: 0,
          fineB: -8,
          blend: 28,
          cutoff: 820,
          midGain: 4,
          drive: 12,
        },
      ],
      "Glide sub": [
        "Sub bass",
        { glide: true, waveB: "sine", pitch: 12, blend: 17, decay: 0.91, drive: 19, release: 0.22 },
      ],
    },
    Leads: {
      "Glass lead": null,
      "Silver reed": null,
      "Pure sine": null,
      "Octave lead": [
        "Glass lead",
        {
          wave: "sawtooth",
          waveB: "square",
          blend: 26,
          waveC: "sine",
          pitchC: -12,
          levelC: 21,
          cutoff: 4400,
          delay: 20,
        },
      ],
      "Arc lead": [
        "Silver reed",
        { waveB: "pulse", pitch: 0, fineB: 9, blend: 34, cutoff: 3200, glide: true, vibrato: 11 },
      ],
      "Wide saw": [
        "Silver reed",
        {
          voices: 5,
          detune: 26,
          width: 88,
          attack: 0.035,
          waveB: "sawtooth",
          pitch: 0,
          blend: 30,
          phase: 90,
          chorus: 19,
        },
      ],
      "Chip lead": [
        "Pure sine",
        {
          wave: "square",
          pitchA: 12,
          attack: 0.002,
          release: 0.045,
          decay: 0.12,
          sustain: 0.55,
          vibrato: 3,
          cutoff: 6500,
        },
      ],
      "Hollow lead": [
        "Whistle",
        {
          wave: "triangle",
          waveB: "vowel",
          pitch: 0,
          blend: 34,
          sweep: 6,
          rate: 2,
          delaySteps: 3,
          feedback: 45,
        },
      ],
      "Fifth lead": [
        "Glass lead",
        { waveB: "sawtooth", pitch: 7, blend: 34, waveC: "triangle", pitchC: 12, levelC: 13, cutoff: 3700 },
      ],
      "Vapor lead": [
        "Silver reed",
        {
          wave: "pulse",
          attack: 0.095,
          cutoff: 2200,
          glide: true,
          chorus: 42,
          vibrato: 15,
          delay: 26,
          delaySteps: 3,
        },
      ],
    },
    Pads: {
      "Silk strings": null,
      "Dust choir": null,
      "Night pad": null,
      "Dawn pad": [
        "Night pad",
        {
          wave: "sawtooth",
          waveB: "flute",
          pitch: 7,
          blend: 18,
          attack: 0.74,
          cutoff: 1600,
          release: 2.3,
          sweep: 6,
          rate: 0.21,
        },
      ],
      "Velvet pad": [
        "Night pad",
        {
          wave: "vowel",
          waveB: "sine",
          pitch: -12,
          blend: 32,
          voices: 2,
          attack: 0.44,
          reverb: 41,
          chorus: 36,
        },
      ],
      "Tide pad": [
        "Silk strings",
        {
          waveC: "bell",
          pitchC: 12,
          levelC: 12,
          rate: 0.35,
          sweep: 11,
          tremolo: 65,
          attack: 0.61,
          release: 1.7,
          cutoff: 2100,
        },
      ],
      "Haze pad": [
        "Dust choir",
        {
          waveB: "triangle",
          pitch: 7,
          blend: 32,
          attack: 0.67,
          detune: 26,
          reverb: 63,
          cutoff: 1700,
          rate: 0.17,
        },
      ],
      "Slow strings": [
        "Silk strings",
        { attack: 1.12, release: 1.74, voices: 4, detune: 24, width: 94, cutoff: 2900, lowGain: 3 },
      ],
      "Choir fifths": [
        "Dust choir",
        {
          waveB: "vowel",
          pitch: 7,
          blend: 24,
          waveC: "sine",
          pitchC: -12,
          levelC: 18,
          attack: 0.35,
          chorus: 36,
        },
      ],
      "Motion pad": [
        "Night pad",
        { wave: "pulse", cutoff: 1350, rate: 2, sweep: 12, tremolo: 69, lfo: "triangle", release: 1.53 },
      ],
    },
    Plucks: {
      Pluck: null,
      "Hollow bell": null,
      "Nylon guitar": null,
      Marimba: [
        "Hollow bell",
        {
          wave: "sine",
          waveB: "tine",
          pitch: 12,
          blend: 23,
          decay: 0.26,
          release: 0.15,
          delay: 0,
          reverb: 11,
          cutoff: 2200,
        },
      ],
      Harp: [
        "Nylon guitar",
        {
          waveB: "sine",
          pitch: 12,
          blend: 26,
          decay: 0.93,
          sustain: 0.02,
          release: 0.62,
          chorus: 13,
          reverb: 33,
        },
      ],
      Kalimba: [
        "Hollow bell",
        {
          wave: "tine",
          waveB: "sine",
          pitch: 19,
          blend: 13,
          decay: 0.52,
          delay: 8,
          release: 0.41,
          cutoff: 5200,
        },
      ],
      "Echo pluck": [
        "Pluck",
        {
          wave: "triangle",
          waveB: "bell",
          pitch: 12,
          blend: 24,
          delay: 46,
          delaySteps: 3,
          feedback: 48,
          decay: 0.21,
        },
      ],
      Pizzicato: [
        "Silk strings",
        { attack: 0.002, sustain: 0.012, decay: 0.116, release: 0.12, cutoff: 3600, reverb: 16, vibrato: 0 },
      ],
      "Music box": [
        "Hollow bell",
        {
          waveB: "sine",
          pitch: 12,
          blend: 23,
          pitchA: 12,
          attack: 0.003,
          decay: 0.68,
          release: 0.38,
          delay: 5,
          reverb: 22,
        },
      ],
      "Metal pluck": [
        "Pluck",
        {
          wave: "pulse",
          waveB: "bell",
          pitch: 17,
          blend: 46,
          cutoff: 6900,
          resonance: 5,
          detune: 9,
          release: 0.31,
        },
      ],
    },
    Winds: {
      "Air flute": null,
      Whistle: null,
      "Wood flute": [
        "Air flute",
        { waveB: "triangle", pitch: 0, blend: 21, cutoff: 2000, attack: 0.062, rate: 4.3, delay: 0 },
      ],
      "Pan pipes": [
        "Air flute",
        { attack: 0.018, decay: 0.32, sustain: 0.16, waveB: "sine", pitch: 12, blend: 22, reverb: 25 },
      ],
      Piccolo: [
        "Air flute",
        { pitchA: 12, pitch: 24, attack: 0.024, cutoff: 7300, vibrato: 17, delay: 4, release: 0.13 },
      ],
      Clarinet: [
        "Silver reed",
        {
          wave: "square",
          waveB: "triangle",
          pitch: 0,
          blend: 46,
          attack: 0.07,
          cutoff: 1700,
          vibrato: 9,
          reverb: 12,
        },
      ],
      "Soft brass": [
        "Silver reed",
        {
          waveB: "sawtooth",
          pitch: 0,
          fineB: 8,
          blend: 38,
          attack: 0.14,
          cutoff: 1290,
          detune: 7,
          lowGain: 3,
          delay: 0,
        },
      ],
      "Reed organ": [
        "Silver reed",
        {
          wave: "pulse",
          waveB: "square",
          pitch: 12,
          blend: 21,
          attack: 0.059,
          cutoff: 1910,
          sustain: 0.74,
          chorus: 22,
          delay: 0,
        },
      ],
      "Breath choir": [
        "Dust choir",
        { waveB: "flute", pitch: 0, blend: 38, attack: 0.2, release: 0.39, rate: 4.2, vibrato: 13 },
      ],
      "Distant call": [
        "Whistle",
        {
          waveB: "vowel",
          pitch: -12,
          blend: 19,
          delay: 36,
          feedback: 54,
          delaySteps: 4,
          reverb: 52,
          rate: 3.4,
        },
      ],
    },
  };
  const variations = Object.assign({}, ...Object.values(banks));
  const families = Object.fromEntries(
    Object.entries(banks).flatMap(([family, group]) => Object.keys(group).map((name) => [name, family])),
  );
  const waveKeys = ["wave", "waveB", "waveC"],
    pitchKeys = ["pitchA", "pitch", "pitchC"],
    phaseKeys = ["phaseA", "phase", "phaseC"],
    fineKeys = ["fineA", "fineB", "fineC"];
  const patch = (name) => {
    const variation = variations[name];
    if (variation) return { ...patch(variation[0]), ...variation[1], name };

    const [wave, attack, decay, sustain, release, cutoff, resonance, detune, delay, reverb, vibrato] =
      tones[name];
    const pair = {
      "Air flute": ["sine", 14, 12],
      Whistle: ["sine", 5, 12],
      "Nylon guitar": ["triangle", 8, 12],
      "Tine piano": ["sine", 14, -12],
      "Silk strings": ["triangle", 32, -12],
      "Sub bass": ["triangle", 12, 12],
      "Hollow bell": ["sine", 16, 19],
      "Night pad": ["sine", 31, 7],
      "Dust choir": ["vowel", 24, 12],
      "Silver reed": ["sine", 25, -12],
      "Glass lead": ["sine", 15, 12],
    }[name] || ["none", 0, 0];
    return {
      name,
      wave,
      attack,
      decay,
      sustain,
      release,
      cutoff,
      resonance,
      detune,
      delay,
      reverb,
      vibrato,
      waveB: pair[0],
      waveC: "none",
      pitchA: 0,
      pitchC: -12,
      fineA: 0,
      fineB: 0,
      fineC: 0,
      phaseA: 0,
      phaseC: 0,
      levelC: 22,
      mutedShape: ["sine", "sine", "triangle"],
      blend: pair[1],
      pitch: pair[2],
      phase: 0,
      voices: /strings|pad|choir/.test(name) ? 3 : detune >= 4 ? 2 : 1,
      width: 54,
      filter: "lowpass",
      glide: name === "Whistle",
      rate: 5.15,
      tremolo: 0,
      sweep: 0,
      lfo: "sine",
      chorus: /pad|strings|choir|Tine/.test(name) ? 29 : 0,
      drive: 0,
      feedback: 32,
      delaySteps: 1.5,
      chorusRate: 0.63,
      chorusDepth: 4,
      lowGain: 0,
      midGain: 0,
      highGain: 0,
    };
  };
  const waves = {
    none: "None",
    sine: "Sine",
    triangle: "Triangle",
    sawtooth: "Saw",
    square: "Square",
    pulse: "Pulse",
    piano: "Piano",
    grand: "Grand",
    flute: "Flute",
    tine: "Tines",
    nylon: "Nylon",
    bell: "Bell",
    vowel: "Vowel",
  };
  // Shared Fourier coefficients drive the scope and band-limited PeriodicWave.
  // Broad register profiles measured from the reference. No recordings or
  // note sequences are needed by this oscillator. The middle register also
  // supplies a representative cycle for the edit preview.
  const grandBody = [
    [0.69, 0.52, 1, 0.24, 0.22, 0.15, 0.11, 0.08, 0.14, 0.32, 0.13, 0.17],
    [1, 0.61, 0.87, 0.42, 0.16, 0.22, 0.37, 0.04, 0.16, 0.05],
    [0.72, 1, 0.22, 0.19, 0.14, 0.09, 0.15, 0.02, 0.03, 0.08, 0.06],
    [1, 0.58, 0.32, 0.15, 0.15, 0.08, 0.11, 0.02, 0.024],
    [1, 0.79, 0.34, 0.12, 0.084, 0.048, 0.01],
    [1, 0.19, 0.12, 0.06, 0.047, 0.04],
    [1, 0.23, 0.034, 0.017, 0.005],
  ];
  const grandBand = (pitch) =>
    pitch < 41 ? 0 : pitch < 48 ? 1 : pitch < 55 ? 2 : pitch < 65 ? 3 : pitch < 71 ? 4 : pitch < 77 ? 5 : 6;
  const partials = {
    grand: grandBody[3],
    piano: [1, 0.305, 0.113, 0.047, 0.01],
    flute: [1, 0.12, 0.062, 0.02, 0.007],
    nylon: [1, 0.5, 0.26, 0.07, 0.145, 0.1, 0.02, 0.035],
    bell: [1, 0.04, 0.42, 0.01, 0.115, 0, 0.265, 0, 0, 0.085],
    tine: [1, 0.089, 0.176, 0.064, 0.01, 0.003, 0.046],
    vowel: [0.42, 0.84, 1, 0.12, 0.032, 0.056, 0.23, 0.18, 0.04],
  };
  function coeff(shape, h) {
    if (partials[shape]) return partials[shape][h - 1] || 0;
    if (shape === "sine") return h === 1 ? 1 : 0;
    if (shape === "triangle") return Math.sin((Math.PI * h) / 2) / (h * h);
    if (shape === "square") return h % 2 ? 1 / h : 0;
    if (shape === "pulse") return Math.sin(h * Math.PI * 0.24) / h;
    return (h % 2 ? 1 : -1) / h;
  }
  function waveValue(shape, cycles, phase = 0) {
    if (shape === "none") return 0;
    let y = 0;
    for (let k = 1; k <= 32; k++) y += coeff(shape, k) * Math.sin(k * 2 * Math.PI * (cycles + phase / 360));
    return y;
  }
  // A single oscillator always gets the full signal. Keep the blend knob's
  // old position in the patch for when a second wave is enabled again.
  function weight(p, b) {
    if (p[waveKeys[b]] === "none") return 0;
    if (p.wave === "none" && p.waveB === "none") return b === 2 ? 1 : 0;
    const share = p.waveC === "none" ? 0 : p.levelC * 0.01;
    if (b === 2) return share;
    if (p.wave === "none" || p.waveB === "none") return 1 - share;
    return (1 - share) * (b ? p.blend * 0.01 : 1 - p.blend * 0.01);
  }
  function layer(name = "Soft piano") {
    return { patch: patch(name), notes: [] };
  }
  const lane = (i) => (i === 0 ? 0 : i + 6);
  const channel = () => ({ level: 80, pan: 0, mute: false, solo: false });

  // Keep the factory voice as the synthesis key. A user label is display-only.
  const cleanName = (v) =>
    typeof v === "string"
      ? Array.from(
          v
            .normalize("NFC")
            .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, " ")
            .trim(),
        )
          .slice(0, 48)
          .join("")
      : "";
  const num = (x, l, h, def = l) => (Number.isFinite(x) ? clamp(x, l, h) : def);
  const limits = {
    attack: [0.002, 2],
    decay: [0.025, 2],
    release: [0.035, 3],
    sustain: [0, 1],
    cutoff: [60, 18000],
    resonance: [0.1, 12],
    detune: [0, 42],
    vibrato: [0, 48],
    rate: [0.1, 16],
    sweep: [0, 36],
    feedback: [0, 75],
    delaySteps: [0.5, 4],
    chorusRate: [0.1, 6],
    chorusDepth: [0, 12],
    voices: [1, 5],
    pitchA: [-24, 24],
    pitchC: [-24, 24],
    fineA: [-50, 50],
    fineB: [-50, 50],
    fineC: [-50, 50],
    phaseA: [0, 360],
    phaseC: [0, 360],
    phase: [0, 360],
    pitch: [-24, 24],
    lowGain: [-12, 12],
    midGain: [-12, 12],
    highGain: [-12, 12],
  };

  function normalizePatch(a) {
    if (typeof a?.name !== "string" || !Object.hasOwn(families, a.name)) throw Error("Unknown instrument");
    const p = patch(a.name);
    for (let k in p) if (typeof p[k] === "number") p[k] = num(a[k], ...(limits[k] || [0, 100]), p[k]);
    for (let k of waveKeys) if (typeof a[k] === "string" && Object.hasOwn(waves, a[k])) p[k] = a[k];
    if (waveKeys.every((k) => p[k] === "none")) p.wave = "sine";
    p.mutedShape = p.mutedShape.map((v, i) => {
      const shape = a.mutedShape?.[i];
      return typeof shape === "string" && shape !== "none" && Object.hasOwn(waves, shape) ? shape : v;
    });
    if (["sine", "triangle", "square", "sawtooth"].includes(a.lfo)) p.lfo = a.lfo;
    if (["lowpass", "highpass", "bandpass", "notch"].includes(a.filter)) p.filter = a.filter;
    p.glide = !!a.glide;
    p.voices = Math.round(p.voices);
    for (const key of pitchKeys) p[key] = Math.round(p[key]);
    if (![0.5, 1, 1.5, 2, 3, 4].includes(p.delaySteps)) p.delaySteps = 1.5;
    if (cleanName(a.presetName)) p.presetName = cleanName(a.presetName);
    return p;
  }
  // Only accept complete, versioned sound files. Project imports remain
  // compatible with earlier versions missing newer controls.
  function preset(data) {
    if (data?.format !== "nihal.synth" || data.version !== 1) throw Error("Unknown preset");
    const a = data.patch,
      p = normalizePatch(a);
    if (!p.presetName) throw Error("Missing name");
    for (const key of Object.keys(p)) {
      if (key === "presetName") continue;
      if (
        key === "mutedShape"
          ? !Array.isArray(a[key]) || a[key].length !== 3 || p[key].some((w, i) => w !== a[key][i])
          : p[key] !== a[key]
      )
        throw Error("Invalid preset parameter");
    }
    return { format: "nihal.synth", version: 1, patch: p };
  }
  function normalize(data) {
    if (!data || ![0, 1, 2].includes(data.id) || !Number.isSafeInteger(data.bars) || data.bars < 1)
      throw Error("Invalid project");
    const s = song(data.id),
      list = data.layers || [data];
    if (
      !Array.isArray(list) ||
      !list.length ||
      list.length > 8 ||
      !Array.isArray(data.steps) ||
      data.steps.length !== 6 ||
      data.steps.some((row) => !Array.isArray(row) || row.length < data.bars * 16) ||
      data.mix?.length !== list.length + 6
    )
      throw Error("Invalid channels");
    const step = (x) => Math.round(x * 4) / 4;
    s.bars = data.bars;
    s.bpm = Math.round(num(data.bpm, 45, 220, 110));
    s.swing = num(data.swing, 0, 48);
    s.master = num(data.master, 0, 100, 72);
    s.groove = Object.hasOwn(grooves, data.groove) ? data.groove : "Custom";
    s.steps = data.steps.map((a) => Array.from({ length: s.bars * 16 }, (_, i) => num(a[i], 0, 127)));
    s.mix = data.mix.map((m) => ({
      level: num(m.level, 0, 100, 80),
      pan: num(m.pan, -100, 100),
      mute: !!m.mute,
      solo: !!m.solo,
    }));
    s.active = Math.round(num(data.active, 0, list.length - 1));
    if (data.id === 2 && cleanName(data.title)) s.title = cleanName(data.title);
    s.layers = list.map((l) => {
      if (!Array.isArray(l.notes)) throw Error("Invalid layer");
      const p = normalizePatch(l.patch);
      return {
        patch: p,
        notes: l.notes.map((n) => {
          const t = step(num(n.t, 0, s.bars * 16 - 0.25));
          return {
            t,
            p: Math.round(num(n.p, 21, 108)),
            v: Math.round(num(n.v, 1, 127)),
            d: step(num(n.d, 0.25, s.bars * 16 - t)),
            j: num(n.j, -0.08, 0.08, 0),
          };
        }),
      };
    });
    return s;
  }

  const tracks = ["Lead", "Kick", "Snare", "Clap", "Hi-hat", "Shaker", "Tom"];
  const drums = [0, 36, 38, 39, 42, 70, 45];
  // One bar of steps. Lowercase hits play at a softer velocity.
  const grooves = {
    "No beat": [],
    House: [
      "X...X...X...X...",
      "....x.......x...",
      "....X.......X...",
      "..X...X...X...X.",
      "x..x.x.xx..x.x.x",
      "...............x",
    ],
    "Dust break": [
      "X.....X...x...X.",
      "....X....x..X...",
      "............x...",
      "X.x.X.x.XXx.X.x.",
      "...x...x...x...x",
      ".......x.......X",
    ],
    "Half time": [
      "X..x..X.....x.X.",
      "........X.......",
      "........x.......",
      "X.xxX.x.X.xxX.xx",
      "....x.........xx",
      ".....x.........x",
    ],
    Shuffle: [
      "X....x..X.X.....",
      "....X..x....X..x",
      "....x.......x...",
      "X.x.X.x.X.x.X.x.",
      "..x..x.x..x..x.x",
      "..............X.",
    ],
  };
  const pattern = (name, bars) =>
    tracks
      .slice(1)
      .map((_, k) =>
        Array.from({ length: bars * 16 }, (_, i) => ({ X: 105, x: 61 })[grooves[name]?.[k]?.[i % 16]] || 0),
      );
  // Transcribed by ear and harmonic comparison of the two supplied mixes.
  // Each pair gives MIDI pitch and time to the next onset. Long attacks on
  // Learner release early, leaving room before the following note.
  const A = [
      [69, 4],
      [64, 2],
      [69, 2],
      [67, 4],
      [65, 2],
      [67, 2],
    ],
    B = [
      [64, 4],
      [62, 2],
      [65, 2],
      [62, 2],
      [64, 2],
      [65, 2],
      [62, 2],
    ];
  const learner = [
    A,
    B,
    [...A.slice(0, 5), [72, 2]],
    [
      [69, 4],
      [72, 2],
      [67, 2],
      [71, 2],
      [69, 2],
      [71, 2],
      [67, 2],
    ],
    A,
    B,
    [
      [59, 4],
      [62, 2],
      [59, 2],
      [64, 4],
      [60, 2],
      [62, 2],
    ],
    [
      [59, 4],
      [60, 2],
      [62, 2],
      [64, 2],
      [62, 2],
      [60, 2],
      [59, 2],
    ],
  ];
  const phrase = [
    [
      [74, 4],
      [76, 4],
      [72, 2],
      [74, 1],
      [76, 1],
      [71, 4],
    ],
    [
      [69, 4],
      [69, 2],
      [71, 1],
      [72, 1],
      [74, 2],
      [77, 2],
      [76, 4],
    ],
    [
      [74, 4],
      [76, 1],
      [74, 1],
      [72, 2],
      [72, 2],
      [74, 1],
      [76, 1],
      [71, 4],
    ],
    [
      [74, 2],
      [72, 2],
      [71, 2],
      [76, 1],
      [74, 1],
      [72, 2],
      [71, 2],
      [69, 4],
    ],
  ];
  const blankTitle = "A fresh start";
  function song(id = 2) {
    let list = [learner, [...phrase, ...phrase], []][id],
      bars = list.length || 4,
      notes = [],
      start = 0;
    for (let bar of list)
      for (let [p, len] of bar) {
        const v = len === 1 ? 85 : start % 8 === 0 ? 106 : start % 4 === 0 ? 99 : 92;
        const d = id === 0 && len === 4 ? (start % 16 === 0 ? 2.5 : 3) : len;
        notes.push({ p, t: start, d, v });
        start += len;
      }
    return {
      id,
      title: ["Learner V2", "Feel", blankTitle][id],
      bars,
      bpm: [130, 92, 110][id],
      swing: 0,
      master: 72,
      active: 0,
      layers: [{ patch: patch(["Silver reed", "Glass lead", "Soft piano"][id]), notes }],
      groove: "No beat",
      steps: pattern("No beat", bars),
      mix: tracks.map((_, i) => ({
        level: [85, 84, 65, 54, 47, 41, 61][i],
        pan: 0,
        mute: false,
        solo: false,
      })),
    };
  }
  const point = (s, n) => n + (Math.max(0, 1 - Math.abs((n % 2) - 1)) * s.swing) / 100;
  const seconds = (s, n) => (point(s, n) * 15) / s.bpm;
  const enabled = (s, i) => !s.mix[i].mute && (!s.mix.some((t) => t.solo) || s.mix[i].solo);
  // Standard MIDI File, 480 ticks per quarter note. Percussion uses channel 10.
  function midi(s, only = -1) {
    const be = (n, k) => Array.from({ length: k }, (_, i) => (n >>> ((k - 1 - i) * 8)) & 255);
    const str = (a) => Array.from(a, (c) => c.charCodeAt(0));
    function vlq(n) {
      let bytes = [n & 127];
      while ((n >>>= 7)) bytes.unshift((n & 127) | 128);
      return bytes;
    }
    let ev = [],
      track = [];
    const at = (pos, ...bytes) => ev.push([Math.round(120 * point(s, pos)), bytes]);
    const label = str(s.title.replace(/[^ -~]/g, "?") + (s.id === 2 ? "" : " | Mohammed Nihal"));
    at(0, 255, 3, ...vlq(label.length), ...label);
    at(0, 255, 81, 3, ...be(Math.round(60000000 / s.bpm), 3));
    at(0, 255, 88, 4, 4, 2, 24, 8);
    for (let i = 0; i < s.layers.length; i++) {
      if (only >= 0 && i !== only) continue;
      const p = s.layers[i].patch;
      at(
        0,
        192 + (only < 0 ? i : 0),
        {
          sawtooth: 81,
          square: 80,
          piano: 0,
          grand: 0,
          sine: 79,
          triangle: 80,
          flute: 73,
          tine: 4,
          nylon: 24,
          bell: 14,
          vowel: 53,
          pulse: 80,
        }[waveKeys.map((k) => p[k]).find((w) => w !== "none")] || 0,
      );
    }
    const hit = (i, p, t, d, v) => {
      if ((only < 0 && (!enabled(s, i) || !s.mix[i].level)) || t >= s.bars * 16) return;
      let ch = only >= 0 ? 0 : i > 6 ? i - 6 : i ? 9 : 0;
      t = Math.max(0, t);
      at(
        t,
        144 + ch,
        p,
        clamp(Math.round((v * (only >= 0 ? 85 : s.mix[i].level)) / (ch === 9 ? 100 : 85)), 1, 127),
      );
      at(Math.min(t + d, s.bars * 16), 128 + ch, p, 0);
    };
    s.layers.forEach((l, i) => {
      if (only < 0 || only === i) for (const n of l.notes) hit(lane(i), n.p, n.t + (n.j || 0), n.d, n.v);
    });
    if (only < 0)
      s.steps.forEach((lane, i) =>
        lane.slice(0, 16 * s.bars).forEach((v, t) => {
          if (v) hit(i + 1, drums[i + 1], t, 0.44, v);
        }),
      );
    at(16 * s.bars, 255, 47, 0);
    let last = 0;
    ev.sort((a, b) => a[0] - b[0] || (a[1][0] >> 4 === 8 ? -1 : b[1][0] >> 4 === 8 ? 1 : 0));
    for (const [t, data] of ev) {
      track.push(...vlq(t - last), ...data);
      last = t;
    }
    return new Uint8Array([
      ...str("MThd"),
      0,
      0,
      0,
      6,
      0,
      0,
      0,
      1,
      1,
      224,
      ...str("MTrk"),
      ...be(track.length, 4),
      ...track,
    ]);
  }
  function wav(buffer) {
    const L = buffer.getChannelData(0),
      R = buffer.getChannelData(1),
      size = L.length * 4;
    const a = new ArrayBuffer(44 + size),
      d = new DataView(a),
      u = (o, v) => d.setUint32(o, v, true),
      w = (o, v) => d.setUint16(o, v, true);
    const put = (o, v) => [...v].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
    put(0, "RIFF");
    u(4, 36 + size);
    put(8, "WAVEfmt ");
    u(16, 16);
    w(20, 1);
    w(22, 2);
    u(24, buffer.sampleRate);
    u(28, 4 * buffer.sampleRate);
    w(32, 4);
    w(34, 16);
    put(36, "data");
    u(40, size);
    for (let i = 0; i < L.length; i++) {
      w(44 + 4 * i, clamp(L[i], -1, 1) * 32767);
      w(46 + 4 * i, clamp(R[i], -1, 1) * 32767);
    }
    return a;
  }
  function engine(c, s) {
    const connect = (node, dest) => {
      node.connect(dest);
      return node;
    };
    const gain = (v, dest) => {
      const g = connect(c.createGain(), dest);
      g.gain.value = v;
      return g;
    };
    const meter = connect(c.createAnalyser(), c.destination);
    meter.fftSize = 1024;
    const compressor = connect(c.createDynamicsCompressor(), meter);
    compressor.threshold.value = -11;
    compressor.ratio.value = 6;
    compressor.knee.value = 8;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.13;
    const master = gain(s.master / 100, compressor);
    const lanes = s.mix.map(({ level, pan }, i) => {
      const stereo = connect(c.createStereoPanner(), master);
      stereo.pan.value = pan / 100;
      const signal = connect(c.createAnalyser(), stereo);
      signal.fftSize = i === 0 || i > 6 ? 1024 : 256;
      return { input: gain(enabled(s, i) ? level / 100 : 0, signal), stereo, signal };
    });
    function noise(time, decay = 0, channels = 1) {
      const b = c.createBuffer(channels, time * c.sampleRate, c.sampleRate);
      for (let ch = 0; ch < channels; ch++) {
        let a = b.getChannelData(ch);
        for (let i = 0; i < a.length; i++)
          a[i] = (Math.random() * 2 - 1) * (decay ? (1 - i / a.length) ** decay : 1);
      }
      return b;
    }

    const impulse = noise(1.48, 3.4, 2),
      hiss = noise(0.48),
      active = new Set(),
      waveCache = new Map();
    const set = (p, v) => p.setTargetAtTime(v, c.currentTime, 0.016);
    const wave = (name, phase, pitch, strike = false) => {
      const band = name === "grand" ? grandBand(pitch) : -1;
      const k = [name, phase, band, strike].join("/");
      if (!waveCache.has(k)) {
        const re = new Float32Array(97),
          im = new Float32Array(97);
        for (let h = 1; h < 97; h++) {
          const a = (2 * Math.PI * h * phase) / 360;
          let amount = band < 0 ? coeff(name, h) : grandBody[band][h - 1] || 0;
          if (strike) amount = h === 1 ? 0 : amount * (h - 1) ** 0.7 + (h <= 16 - band ? 0.09 / (h - 1) : 0);
          re[h] = amount * Math.sin(a);
          im[h] = amount * Math.cos(a);
        }
        if (waveCache.size > 70) waveCache.clear();
        waveCache.set(k, c.createPeriodicWave(re, im));
      }
      return waveCache.get(k);
    };
    const parts = s.layers.map((l, i) => {
      const dest = lanes[lane(i)].input;
      const wet = connect(c.createConvolver(), dest);
      wet.buffer = impulse;
      const echo = connect(c.createDelay(1.5), dest);
      const feedback = gain(0.32, echo);
      echo.connect(feedback);
      const shimmer = connect(c.createDelay(0.1), dest);
      shimmer.delayTime.value = 0.019;
      const mod = c.createOscillator();
      mod.frequency.value = 0.63;
      const depth = gain(0.004, shimmer.delayTime);
      mod.connect(depth);
      mod.start();
      const tail = gain(1, dest),
        room = gain(0, wet),
        send = gain(0, echo),
        chorus = gain(0, shimmer);
      tail.connect(room);
      tail.connect(send);
      tail.connect(chorus);
      const eq = (type, hz, out) => {
        const f = connect(c.createBiquadFilter(), out);
        f.type = type;
        f.frequency.value = hz;
        return f;
      };
      const hi = eq("highshelf", 4500, tail),
        mid = eq("peaking", 1100, hi),
        low = eq("lowshelf", 220, mid);
      const drive = connect(c.createWaveShaper(), low),
        pre = gain(1, drive);
      drive.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh(i / 512 - 1));
      const filter = eq("lowpass", l.patch.cutoff, pre);
      const lfo = c.createOscillator(),
        sweep = gain(0, filter.detune);
      lfo.connect(sweep);
      lfo.start();
      function update(cfg, instant) {
        const change = (param, value) => {
          if (instant) param.value = value;
          else set(param, value);
        };
        filter.type = cfg.filter;
        lfo.type = cfg.lfo;
        change(filter.Q, cfg.resonance);
        change(filter.frequency, cfg.cutoff);
        change(hi.gain, cfg.highGain);
        change(mid.gain, cfg.midGain);
        change(low.gain, cfg.lowGain);
        change(lfo.frequency, cfg.rate);
        change(sweep.gain, cfg.sweep * 100);
        change(pre.gain, 1 + cfg.drive * 0.065);
        change(tail.gain, 1 / (1 + cfg.drive * 0.021));
        change(chorus.gain, cfg.chorus * 0.006);
        change(room.gain, cfg.reverb * 0.009);
        change(send.gain, cfg.delay * 0.006);
        change(echo.delayTime, (15 * cfg.delaySteps) / s.bpm);
        change(feedback.gain, cfg.feedback * 0.01);
        change(mod.frequency, cfg.chorusRate);
        change(depth.gain, cfg.chorusDepth * 0.001);
      }
      update(l.patch, true);
      return {
        filter,
        update,
        dispose() {
          mod.stop();
          lfo.stop();
          echo.disconnect();
          filter.disconnect();
          wet.disconnect();
          tail.disconnect();
        },
      };
    });
    function update(song) {
      s = song;
      set(master.gain, s.master / 100);
      parts.forEach((part, i) => part.update(s.layers[i].patch));
      lanes.forEach(({ input, stereo }, i) => {
        set(input.gain, enabled(s, i) ? s.mix[i].level / 100 : 0);
        set(stereo.pan, s.mix[i].pan / 100);
      });
      for (const v of active) v.adjust?.();
    }
    function voice(t, i, target) {
      const amp = gain(0, target || lanes[i].input),
        srcs = [];
      const v = {
        amp,
        t,
        srcs,
        end(end) {
          for (const o of srcs) o.stop(end);
        },
        kill() {
          const now = c.currentTime;
          amp.gain.cancelScheduledValues(now);
          amp.gain.setTargetAtTime(0, now, 0.005);
          v.end(now + 0.036);
          active.delete(v);
        },
      };
      active.add(v);
      function add(o, weight, start = t) {
        connect(o, gain(weight, amp));
        if (!srcs.length)
          o.onended = () => {
            active.delete(v);
            amp.disconnect();
          };
        srcs.push(o);
        o.start(start);
        return o;
      }
      v.osc = (type, f, w, det = 0) => {
        const o = c.createOscillator();
        o.type = type;
        o.frequency.value = f;
        o.detune.value = det;
        return add(o, w);
      };
      v.noise = (freq, kind, w, offset = 0) => {
        const b = c.createBufferSource(),
          hp = c.createBiquadFilter();
        b.buffer = hiss;
        hp.type = kind;
        hp.frequency.value = freq;
        b.connect(hp);
        hp.connect(gain(w, amp));
        srcs.push(b);
        b.start(t + offset);
        if (srcs.length === 1)
          b.onended = () => {
            active.delete(v);
            amp.disconnect();
          };
      };
      return v;
    }

    const previous = [];
    function key(p, t, v = 96, duration, layerIndex = s.active) {
      const cfg = s.layers[layerIndex].patch;
      const f = 440 * 2 ** ((p - 69) / 12),
        a = voice(t, 0, parts[layerIndex].filter),
        g = a.amp.gain;
      const modulated = gain(1, a.amp);
      const peak = (v / 127) * 0.285,
        os = [];
      const prev = previous[layerIndex];
      const voices = cfg.voices;
      for (let n = 0; n < voices; n++) {
        const pos = voices === 1 ? 0 : (2 * n) / (voices - 1) - 1;
        for (let b = 0; b < 3; b++) {
          const factor = weight(cfg, b);
          // A held piano key keeps dormant voices available for live A/B/C switches.
          const shape = cfg[waveKeys[b]];
          if ((duration && shape === "none") || (c.startRendering && factor === 0)) continue;
          const pan = connect(c.createStereoPanner(), modulated);
          pan.pan.value = pos * cfg.width * 0.01;
          const vol = gain(factor / voices ** 0.78, pan);
          const o = connect(c.createOscillator(), vol);
          const dest = f * 2 ** (cfg[pitchKeys[b]] / 12);
          o.frequency.value = dest;
          o.detune.value = pos * cfg.detune * 0.5 + cfg[fineKeys[b]];
          const phase = cfg[phaseKeys[b]];
          const pitch = p + cfg[pitchKeys[b]];
          o.setPeriodicWave(wave(shape === "none" ? "sine" : shape, phase, pitch));
          if (cfg.glide && prev && t > prev.t && t - prev.t < 1.2) {
            o.frequency.setValueAtTime((dest * prev.freq) / f, t);
            o.frequency.exponentialRampToValueAtTime(dest, t + Math.min(0.115, (duration || 0.25) * 0.62));
          }
          if (!a.srcs.length)
            o.onended = () => {
              active.delete(a);
              a.amp.disconnect();
            };
          o.start(t);
          a.srcs.push(o);
          // A harder strike excites extra upper partials. They decay well
          // before the strings, with a shorter ring at the top of the keyboard.
          if (shape === "grand" && factor > 0) {
            const ring = gain(0, vol),
              hammer = connect(c.createOscillator(), ring);
            hammer.setPeriodicWave(wave(shape, phase, pitch, true));
            hammer.frequency.value = dest;
            hammer.detune.value = o.detune.value + 3.5 + grandBand(pitch) * 0.8;
            const strength = 0.08 + 0.46 * (v / 127) ** 2;
            const fade = 0.57 - 0.051 * grandBand(pitch);
            ring.gain.setValueAtTime(strength, t);
            ring.gain.exponentialRampToValueAtTime(0.0001, t + fade);
            hammer.start(t);
            a.srcs.push(hammer);
          }
          os.push({ o, pos, vol, pan, b, shape, phase: cfg[phaseKeys[b]], pitch: cfg[pitchKeys[b]] });
        }
      }
      previous[layerIndex] = { freq: f, t };
      if (cfg.wave === "flute" || cfg.wave === "nylon")
        a.noise(cfg.wave === "flute" ? 3400 : 6000, "bandpass", cfg.wave === "flute" ? 0.034 : 0.062);
      const lfo = c.createOscillator(),
        depth = c.createGain(),
        trem = c.createGain();
      for (const { o } of os) depth.connect(o.detune);
      trem.connect(modulated.gain);
      lfo.connect(depth);
      lfo.connect(trem);
      a.srcs.push(lfo);
      lfo.start(t);
      a.adjust = (instant = false) => {
        const p = s.layers[layerIndex].patch;
        const change = (param, value) => {
          if (instant) param.value = value;
          else set(param, value);
        };
        lfo.type = p.lfo;
        change(lfo.frequency, p.rate);
        change(depth.gain, p.vibrato);
        change(trem.gain, p.tremolo * 0.003);
        for (const part of os) {
          const { o, pos, pan, b, vol } = part;
          change(pan.pan, pos * p.width * 0.01);
          change(o.detune, pos * p.detune * 0.5 + p[fineKeys[b]]);
          if (!instant) {
            const pitch = p[pitchKeys[b]],
              shape = p[waveKeys[b]],
              phase = p[phaseKeys[b]];
            if (part.pitch !== pitch) {
              change(o.frequency, f * 2 ** (pitch / 12));
              part.pitch = pitch;
            }
            change(vol.gain, weight(p, b) / voices ** 0.78);
            if (
              shape !== "none" &&
              (shape !== part.shape || phase !== part.phase || (shape === "grand" && part.register !== pitch))
            ) {
              o.setPeriodicWave(wave(shape, phase, p + pitch));
              part.register = pitch;
              part.shape = shape;
              part.phase = phase;
            }
          }
        }
      };
      a.adjust(true);
      const att = cfg.attack,
        sus = cfg.sustain * peak;
      g.setValueAtTime(0, t);
      g.linearRampToValueAtTime(peak, t + att);
      g.exponentialRampToValueAtTime(Math.max(0.0001, sus), t + att + cfg.decay);
      a.release = (end) => {
        if (a.done) return;
        a.done = true;
        const hold = Math.max(0.009, end - t);
        const value =
          hold < att
            ? (peak * hold) / att
            : peak * (Math.max(0.0001, sus) / peak) ** Math.min(1, (hold - att) / cfg.decay);
        g.cancelScheduledValues(t + hold);
        if (hold <= att) g.linearRampToValueAtTime(value, t + hold);
        else g.exponentialRampToValueAtTime(Math.max(0.0001, value), t + hold);
        g.exponentialRampToValueAtTime(0.00005, t + hold + cfg.release);
        a.end(t + hold + cfg.release + 0.014);
      };
      if (duration != null) a.release(t + duration);
      return a;
    }
    function drum(i, t, v = 100) {
      const a = voice(t, i),
        g = a.amp.gain;
      const decay = [0, 0.42, 0.19, 0.21, 0.071, 0.142, 0.31][i],
        level = (v / 127) * [0, 0.9, 0.48, 0.52, 0.29, 0.28, 0.5][i];
      if (i === 1 || i === 6) {
        const o = a.osc("sine", 100, 1);
        o.frequency.setValueAtTime(i === 1 ? 164 : 242, t);
        o.frequency.exponentialRampToValueAtTime(i === 1 ? 49 : 106, t + (i === 1 ? 0.072 : 0.094));
        a.noise(6200, "highpass", 0.04);
      } else if (i === 2) {
        a.noise(1500, "highpass", 0.77);
        a.osc("triangle", 188, 0.44);
      } else if (i === 3) {
        a.noise(1310, "bandpass", 1.7);
        a.noise(2100, "bandpass", 1.1, 0.014);
      } else {
        a.noise(i === 4 ? 6900 : 4600, "highpass", i === 4 ? 0.84 : 0.74);
        if (i === 4) a.osc("square", 8070, 0.068);
      }
      g.setValueAtTime(0, t);
      g.linearRampToValueAtTime(level, t + 0.002);
      if (i === 3)
        for (let j = 1; j <= 2; j++) {
          g.linearRampToValueAtTime(0.022, t + j * 0.014);
          g.linearRampToValueAtTime(level * 0.9, t + 0.003 + j * 0.014);
        }
      g.exponentialRampToValueAtTime(0.0001, t + decay);
      a.end(t + decay + 0.005);
    }

    function tick(t, down) {
      const osc = c.createOscillator(),
        g = gain(0.0001, master);
      osc.frequency.value = down ? 1280 : 870;
      osc.connect(g);
      g.gain.setValueAtTime(0.055, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.044);
      osc.start(t);
      osc.stop(t + 0.05);
    }
    function step(k, t, limit = s.bars * 16) {
      s.layers.forEach((l, i) => {
        if (!enabled(s, lane(i))) return;
        for (const n of indexNotes(l.notes).attacks.get(k) || [])
          if (n.t === k && n.t < limit)
            key(
              n.p,
              Math.max(c.currentTime, t + ((n.j || 0) * 15) / s.bpm),
              n.v,
              seconds(s, Math.min(limit, k + n.d)) - seconds(s, k),
              i,
            );
      });
      if (Number.isInteger(k))
        s.steps.forEach((a, i) => {
          if (a[k] && enabled(s, i + 1)) drum(i + 1, t, a[k]);
        });
    }
    function resumePhrase(from, at, limit) {
      for (const [i, layer] of s.layers.entries()) {
        if (!enabled(s, lane(i))) continue;
        const patch = layer.patch;
        for (const n of layer.notes) {
          const until = Math.min(limit, n.t + n.d);
          if (n.t >= from || until <= from) continue;
          const remaining = seconds(s, until) - seconds(s, from);
          if (remaining < 0.012) continue;
          const elapsed = seconds(s, from) - seconds(s, n.t);
          const energy =
            Math.max(0.001, patch.sustain) ** clamp((elapsed - patch.attack) / patch.decay, 0, 1);
          key(n.p, at, n.v * energy, remaining, i);
        }
      }
    }
    function silence() {
      previous.length = 0;
      for (let v of active) v.kill();
    }
    function close() {
      silence();
      set(master.gain, 0);
      setTimeout(() => {
        meter.disconnect();
        master.disconnect();
        parts.forEach((p) => p.dispose());
      }, 90);
    }
    return { update, key, drum, meter, lanes, step, resumePhrase, silence, close, tick };
  }
  async function bounce(s) {
    const rate = 44100,
      end = seconds(s, s.bars * 16);
    const ctx = new OfflineAudioContext(
        2,
        Math.ceil((end + Math.max(1.7, ...s.layers.map((l) => l.patch.release + 1.5))) * rate),
        rate,
      ),
      r = engine(ctx, s);
    for (let k = 0; k < s.bars * 16; k += 0.25) r.step(k, seconds(s, k));
    return wav(await ctx.startRendering());
  }
  return {
    eachNote,
    invalidateNotes(notes) {
      timeline.delete(notes);
    },
    blankTitle,
    layer,
    lane,
    channel,
    normalize,
    cleanName,
    preset,
    waves,
    waveValue,
    weight,
    families,
    waveKeys,
    pitchKeys,
    phaseKeys,
    fineKeys,
    patch,
    tracks,
    grooves,
    pattern,
    song,
    midi,
    bounce,
    seconds,
    point,
    engine,
    clamp,
    enabled,
  };
})();
