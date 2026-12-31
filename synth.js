// Studio engine. Musical time is measured in sixteenth notes. No samples or audio downloads.
"use strict";
window.Instrument = (() => {
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const tones = {
    "Silver reed": ["sawtooth", 0.012, 0.21, 0.73, 0.19, 3900, 1.4, 8, 12, 13, 3],
    "Glass lead": ["triangle", 0.019, 0.3, 0.68, 0.28, 6200, 1, 5, 17, 21, 8],
    "Soft piano": ["piano", 0.006, 0.49, 0.16, 0.42, 4600, 0.45, 1, 4, 24, 0],
    Pluck: ["sawtooth", 0.003, 0.13, 0.03, 0.13, 2900, 3.5, 5, 21, 16, 0],
    "Night pad": ["triangle", 0.24, 0.54, 0.78, 1.32, 2110, 0.7, 15, 19, 43, 6],
    "Round bass": ["square", 0.008, 0.24, 0.42, 0.14, 540, 2, 4, 0, 0, 0],
    "Pure sine": ["sine", 0.01, 0.22, 0.75, 0.15, 7800, 0.2, 0, 0, 0, 0],
  };
  const patch = (name) => {
    const [wave, attack, decay, sustain, release, cutoff, resonance, detune, delay, reverb, vibrato] =
      tones[name];
    return { name, wave, attack, decay, sustain, release, cutoff, resonance, detune, delay, reverb, vibrato };
  };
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
      patch: patch(["Silver reed", "Glass lead", "Soft piano"][id]),
      notes,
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
  function midi(s) {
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
    const label = str(s.title.replace(/[^ -~]/g, "?") + " | Mohammed Nihal");
    at(0, 255, 3, ...vlq(label.length), ...label);
    at(0, 255, 81, 3, ...be(Math.round(60000000 / s.bpm), 3));
    at(0, 255, 88, 4, 4, 2, 24, 8);
    at(0, 192, { sawtooth: 81, square: 80, piano: 0, sine: 79, triangle: 80 }[s.patch.wave] || 0);
    const hit = (i, p, t, d, v) => {
      if (!enabled(s, i) || !s.mix[i].level || t >= s.bars * 16) return;
      let ch = i ? 9 : 0;
      at(t, 144 + ch, p, clamp(Math.round((v * s.mix[i].level) / (i ? 100 : 85)), 1, 127));
      at(Math.min(t + d, s.bars * 16), 128 + ch, p, 0);
    };
    for (const n of s.notes) hit(0, n.p, n.t, n.d, n.v);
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
      signal.fftSize = 256;
      return { input: gain(enabled(s, i) ? level / 100 : 0, signal), stereo, signal };
    });
    const lead = lanes[0].input;
    const filter = connect(c.createBiquadFilter(), lead);
    filter.type = "lowpass";
    filter.frequency.value = s.patch.cutoff;
    filter.Q.value = s.patch.resonance;
    const delay = connect(c.createDelay(1.5), gain(1, lead));
    delay.delayTime.value = 22.5 / s.bpm;
    const send = gain(s.patch.delay * 0.006, delay);
    filter.connect(send);
    delay.connect(gain(0.32, delay));
    function noise(time, decay = 0, channels = 1) {
      const b = c.createBuffer(channels, time * c.sampleRate, c.sampleRate);
      for (let ch = 0; ch < channels; ch++) {
        let a = b.getChannelData(ch);
        for (let i = 0; i < a.length; i++)
          a[i] = (Math.random() * 2 - 1) * (decay ? (1 - i / a.length) ** decay : 1);
      }
      return b;
    }
    const ir = connect(c.createConvolver(), lead);
    ir.buffer = noise(1.48, 3.4, 2);
    const room = gain(s.patch.reverb * 0.009, ir);
    filter.connect(room);
    const hiss = noise(0.48);
    const active = new Set();
    const set = (p, v) => p.setTargetAtTime(v, c.currentTime, 0.018);
    function update(song) {
      s = song;
      set(master.gain, s.master / 100);
      set(send.gain, s.patch.delay * 0.006);
      set(room.gain, s.patch.reverb * 0.009);
      set(delay.delayTime, 22.5 / s.bpm);
      set(filter.frequency, s.patch.cutoff);
      set(filter.Q, s.patch.resonance);
      lanes.forEach(({ input, stereo }, i) => {
        set(input.gain, enabled(s, i) ? s.mix[i].level / 100 : 0);
        set(stereo.pan, s.mix[i].pan / 100);
      });
      for (const v of active) v.adjust?.();
    }
    function voice(t, i) {
      const amp = gain(0, i ? lanes[i].input : filter),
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
    let previous;
    function key(p, t, v = 96, duration) {
      let cfg = s.patch;
      const f = 440 * 2 ** ((p - 69) / 12),
        a = voice(t, 0),
        g = a.amp.gain;
      const piano = cfg.wave === "piano",
        pure = cfg.wave === "sine";
      const peak = (v / 127) * (piano ? 0.32 : pure ? 0.33 : 0.285);
      let os = [];
      if (piano) {
        os = [
          a.osc("sine", f, 0.78),
          a.osc("sine", f * 2.001, 0.23, 1),
          a.osc("sine", f * 3.009, 0.09),
          a.osc("sine", f * 4.012, 0.036),
        ];
      } else {
        os = [a.osc(cfg.wave, f, 0.62, -cfg.detune * 0.38), a.osc(cfg.wave, f, 0.37, cfg.detune * 0.62)];
        if (cfg.wave === "triangle") os.push(a.osc("sine", f * 2, 0.16));
        if (cfg.wave === "sawtooth") os.push(a.osc("sine", f / 2, 0.28));
      }
      if (cfg.glide && previous && t > previous.t && t - previous.t < 1.2) {
        for (const o of os) {
          const dest = o.frequency.value;
          o.frequency.setValueAtTime((dest * previous.freq) / f, t);
          o.frequency.exponentialRampToValueAtTime(dest, t + Math.min(0.115, (duration || 0.25) * 0.62));
        }
      }
      previous = { freq: f, t };
      const lfo = c.createOscillator(),
        depth = gain(cfg.vibrato, os[0].detune);
      lfo.frequency.value = 5.15;
      lfo.connect(depth);
      for (const o of os.slice(1)) depth.connect(o.detune);
      a.srcs.push(lfo);
      lfo.start(t);
      a.adjust = () => {
        set(depth.gain, s.patch.vibrato);
        if (!piano) {
          set(os[0].detune, -s.patch.detune * 0.38);
          set(os[1].detune, s.patch.detune * 0.62);
        }
      };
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
    function step(k, t) {
      for (const n of s.notes)
        if (n.t === k) key(n.p, t, n.v, seconds(s, Math.min(s.bars * 16, k + n.d)) - seconds(s, k));
      if (Number.isInteger(k))
        s.steps.forEach((lane, i) => {
          if (lane[k]) drum(i + 1, t, lane[k]);
        });
    }
    function silence() {
      previous = null;
      for (let v of active) v.kill();
    }
    function close() {
      silence();
      set(master.gain, 0);
      setTimeout(() => {
        meter.disconnect();
        delay.disconnect();
        master.disconnect();
        filter.disconnect();
        ir.disconnect();
      }, 90);
    }
    return { update, key, drum, meter, lanes, step, silence, close };
  }
  async function bounce(s) {
    const rate = 44100,
      end = seconds(s, s.bars * 16);
    const ctx = new OfflineAudioContext(
        2,
        Math.ceil((end + Math.max(1.7, s.patch.release + 1.4)) * rate),
        rate,
      ),
      r = engine(ctx, s);
    for (let k = 0; k < s.bars * 16; k += 0.25) r.step(k, seconds(s, k));
    return wav(await ctx.startRendering());
  }
  return {
    blankTitle,
    tones,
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
