// Loaded only when a MIDI file is chosen. Parsing and selection have no access
// to the current song. Times in the editor count sixteenth notes.
const voices = [
  "Soft piano",
  "Marimba",
  "Soft organ",
  "Nylon guitar",
  "Round bass",
  "Silk strings",
  "Slow strings",
  "Soft brass",
  "Silver reed",
  "Air flute",
  "Glass lead",
  "Night pad",
  "Motion pad",
  "Pluck",
  "Metal pluck",
  "Distant call",
];
const programs = {
  0: "Birch grand",
  4: "Tine piano",
  5: "Tine piano",
  10: "Music box",
  14: "Hollow bell",
  33: "Picked bass",
  38: "Sub bass",
  45: "Pizzicato",
  46: "Harp",
  52: "Dust choir",
  71: "Clarinet",
  78: "Whistle",
  80: "Chip lead",
  81: "Wide saw",
};
function drum(p) {
  if (p === 35 || p === 36) return 0;
  if ([37, 38, 40].includes(p)) return 1;
  if (p === 39) return 2;
  if ([42, 44, 46, 49, 51, 52, 53, 55, 57, 59].includes(p)) return 3;
  if ([41, 43, 45, 47, 48, 50, 60, 61, 62, 63, 64, 65, 66].includes(p)) return 5;
  return 4;
}

export function readMidi(buffer, filename, I) {
  const fail = (message = "This MIDI file is incomplete or invalid.") => {
    throw new Error(message);
  };
  if (buffer.byteLength > 4 * 1024 * 1024) fail("Choose a MIDI file up to 4 MB.");
  const data = new DataView(buffer);
  let pos = 0,
    end = data.byteLength;
  function take(n) {
    if (n > end - pos) fail();
    pos += n;
    return pos - n;
  }
  const byte = () => data.getUint8(take(1)),
    word = () => data.getUint16(take(2)),
    long = () => data.getUint32(take(4));
  function vlq() {
    let n = 0;
    for (let i = 0; i < 4; i++) {
      const v = byte();
      n = n * 128 + (v & 127);
      if (v < 128) return n;
    }
    fail();
  }
  if (long() !== 0x4d546864) fail("Choose a standard .mid or .midi file.");
  const size = long();
  if (size < 6) fail();
  const type = word(),
    tracks = word(),
    ppq = word();
  if (type > 1 || ppq & 0x8000) fail("Use MIDI type 0 or 1 with beat-based timing.");
  if (!ppq || !tracks || (!type && tracks !== 1)) fail();
  take(size - 6);
  const parts = new Map(),
    hits = [],
    tempos = [{ tick: 0, us: 500000 }],
    warnings = new Set();
  const names = [],
    decoder = new TextDecoder();
  let events = 0,
    count = 0,
    last = 0,
    shifted = 0,
    drumMap = false;
  for (let track = 0; track < tracks; ) {
    if (pos >= data.byteLength) fail();
    const tag = long(),
      len = long();
    if (tag !== 0x4d54726b) {
      take(len);
      continue;
    }
    if (len > end - pos) fail();
    end = pos + len;
    let tick = 0,
      running = 0;
    const held = new Map(),
      program = [];
    while (pos < end) {
      if (++events > 250000) fail("This file has too many events. Export fewer tracks.");
      tick += vlq();
      let status = byte();
      if (status < 128) {
        if (!running) fail();
        pos--;
        status = running;
      }
      running = status < 240 ? status : 0;
      if (status === 255) {
        const meta = byte(),
          length = vlq(),
          at = take(length);
        if (meta === 47) {
          if (length !== 0) fail();
          break;
        }
        if (meta === 81) {
          if (length !== 3) fail();
          const us = data.getUint16(at) * 256 + data.getUint8(at + 2);
          if (!us) fail();
          tempos.push({ tick, us });
        } else if (meta === 3 && !names[track]) {
          names[track] = I.cleanName(decoder.decode(new Uint8Array(buffer, at, Math.min(length, 192))));
        } else if (meta === 88 && length >= 2 && (data.getUint8(at) !== 4 || data.getUint8(at + 1) !== 2)) {
          warnings.add("The roll uses 4/4 bar lines.");
        }
        continue;
      }
      if (status === 240 || status === 247) {
        take(vlq());
        continue;
      }
      if (status >= 240) fail();
      const kind = status >> 4,
        ch = status & 15,
        key = byte(),
        v = kind === 12 || kind === 13 ? 0 : byte();
      if (key > 127 || v > 127) fail();
      if (kind === 12) {
        program[ch] = key;
        continue;
      }
      if (kind !== 8 && kind !== 9) continue;
      const on = kind === 9 && v !== 0;
      if (on && ++count > 65536) fail("Import up to 65,536 note events at a time.");
      if (ch === 9) {
        if (on) {
          const lane = drum(key);
          if (key !== [36, 38, 39, 42, 70, 45][lane]) drumMap = true;
          hits.push({ tick, lane, v });
        }
        continue;
      }
      const id = ch * 128 + key;
      if (on) {
        const code = program[ch] ?? 0;
        const group = track * 16 + ch;
        if (!parts.has(group)) {
          if (parts.size >= 256) fail("Choose a file with fewer instrumental parts.");
          parts.set(group, { track, ch, notes: [], sound: programs[code] || voices[code >> 3], code });
        }
        const part = parts.get(group);
        if (part.code !== code) warnings.add("Each part uses its first instrument.");
        let pitch = key;
        while (pitch < 21) pitch += 12;
        while (pitch > 108) pitch -= 12;
        if (pitch !== key) shifted++;
        const note = { tick, p: pitch, v };
        part.notes.push(note);
        if (!held.has(id)) held.set(id, { queue: [], next: 0 });
        held.get(id).queue.push(note);
      } else {
        const pair = held.get(id);
        if (pair && pair.next < pair.queue.length) pair.queue[pair.next++].off = tick;
      }
    }
    for (const { queue, next } of held.values()) {
      for (let i = next; i < queue.length; i++) {
        queue[i].off = Math.max(tick, queue[i].tick + ppq / 4);
        warnings.add("Unfinished notes end at the track boundary.");
      }
    }
    last = Math.max(last, tick);
    pos = end;
    end = data.byteLength;
    track++;
  }
  if (!count) fail("No playable notes in this MIDI file.");
  if (shifted) warnings.add("Out-of-range pitches move by octaves to fit the keyboard.");
  if (drumMap) warnings.add("Percussion maps to the six drum sounds.");

  // Integrate tempo changes into elapsed time, then fit one studio tempo.
  tempos.sort((a, b) => a.tick - b.tick);
  const map = [];
  for (const item of tempos) {
    if (map.at(-1)?.tick === item.tick) map.pop();
    const prev = map.at(-1);
    item.elapsed = prev ? prev.elapsed + (item.tick - prev.tick) * prev.us : 0;
    map.push(item);
  }
  const base = map[0].us;
  const bpm = I.clamp(Math.round(60000000 / base), 45, 220);
  const variable = map.some((a) => a.us !== base) || Math.round(60000000 / base) !== bpm;
  if (variable) warnings.add("Tempo changes are fitted to " + bpm + " BPM.");
  function time(tick) {
    if (!variable) return (tick * 4) / ppq;
    let lo = 0,
      hi = map.length;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (map[mid].tick <= tick) lo = mid;
      else hi = mid;
    }
    const at = map[lo];
    return ((at.elapsed + (tick - at.tick) * at.us) * bpm) / (15000000 * ppq);
  }
  let length = Math.round(time(last) * 4) / 4;
  const groups = Array.from(parts.values());
  for (const part of groups) {
    part.label = (names[part.track] || "Track " + (part.track + 1)) + " · Ch " + (part.ch + 1);
    part.notes = part.notes.map(({ tick, off, p, v }) => {
      const raw = time(tick),
        t = Math.round(raw * 4) / 4;
      const d = Math.max(0.25, Math.round(time(off) * 4) / 4 - t);
      length = Math.max(length, t + d);
      return { p, v, t, d, j: I.clamp(raw - t, -0.08, 0.08) };
    });
  }
  for (const h of hits) {
    h.t = Math.round(time(h.tick));
    length = Math.max(length, h.t + 1);
  }
  const bars = Math.max(1, Math.ceil(length / 16));
  if (bars > 4096) fail("Import up to 4,096 bars at a time.");
  const title = I.cleanName(filename.replace(/\.midi?$/i, "")) || "Imported MIDI";
  function project(selection, drums) {
    const chosen = groups.filter((_, i) => selection.includes(i));
    if (chosen.length > 8 || (!chosen.length && (!drums || !hits.length)))
      fail("Choose up to eight parts or drums.");
    if (chosen.reduce((sum, p) => sum + p.notes.length, 0) > 12000)
      fail("Select up to 12,000 melody notes at a time.");
    const s = I.song();
    s.title = title;
    s.bars = bars;
    s.bpm = bpm;
    if (chosen.length) s.layers = chosen.map(({ sound, notes }) => ({ patch: I.patch(sound), notes }));
    while (s.mix.length < 6 + s.layers.length) s.mix.push(I.channel());
    s.steps = I.pattern("No beat", bars);
    if (drums && hits.length) {
      s.groove = "Custom";
      for (const { lane, t, v } of hits) s.steps[lane][t] = Math.max(s.steps[lane][t], v);
    }
    return I.normalize(s);
  }
  return { title, bars, bpm, groups, drumHits: hits.length, warnings: [...warnings], project };
}
