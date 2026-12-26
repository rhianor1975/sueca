// Every sound is made here, in code: paper snaps for the cards, plucked strings for wins and losses.
(function (root) {
  const RATE = 44100;
  const silence = (secs) => new Float32Array(Math.ceil(secs * RATE));
  const mix = (into, what, at, gain) => {
    const from = Math.round(at * RATE);
    for (let i = 0; i < what.length && from + i < into.length; i++) into[from + i] += what[i] * gain;
  };

  // A card meeting the table: a crisp rustle and a small knock underneath.
  function snap(weight) {
    const out = silence(0.16);
    let low = 0, soft = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / RATE, n = Math.random() * 2 - 1;
      low += (n - low) * 0.18; soft += (n - low - soft) * 0.55;
      const rustle = soft * (1 - Math.exp(-t / 0.0015)) * Math.exp(-t / 0.018);
      const knock = Math.sin(2 * Math.PI * (95 + 90 * Math.exp(-t / 0.012)) * t) * Math.exp(-t / 0.03);
      out[i] = rustle * 0.75 + knock * weight;
    }
    return out;
  }

  // A pair of steel strings tuned almost alike, as on a Portuguese guitar.
  function pluck(freq, secs) {
    const out = silence(secs);
    for (const f of [freq, freq * 1.0035]) {
      // The string is a whole number of samples long, so it is read a little slower or faster to be exactly in tune.
      const size = Math.ceil(RATE / f), ring = new Float32Array(size), speed = ((size - 0.45) * f) / RATE;
      let last = 0, now = 0, next = 0, at = 0;
      for (let i = 0; i < size; i++) { last += (Math.random() * 2 - 1 - last) * 0.6; ring[i] = last; }
      for (let i = 0; i < out.length; i++) {
        while (at <= i * speed) {
          const a = at % size;
          now = next; next = ring[a];
          ring[a] = (ring[a] * 0.55 + ring[(a + 1) % size] * 0.45) * 0.997;
          at++;
        }
        out[i] += (next + (now - next) * (at - 1 - i * speed)) * 0.5;
      }
    }
    for (let i = 0, fade = 0.05 * RATE; i < fade; i++) out[out.length - 1 - i] *= i / fade;
    return out;
  }

  const NOTE = { E3: 164.81, F3: 174.61, A3: 220, B3: 246.94, C4: 261.63, D4: 293.66, E4: 329.63, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.26, G5: 783.99, C6: 1046.5 };
  function tune(secs, notes) { // [when, note, loudness]
    const out = silence(secs);
    for (const [at, n, gain] of notes) mix(out, pluck(NOTE[n], Math.min(1.6, secs - at)), at, gain);
    return out;
  }

  const MAKE = {
    card: () => snap(0.5),
    cut: () => { const out = silence(0.24); mix(out, snap(1), 0, 1); mix(out, snap(0.6), 0.035, 0.5); return out; },
    deal: () => { const out = silence(0.95); for (let i = 0; i < 10; i++) mix(out, snap(0.15), i * 0.075, 0.45 + Math.random() * 0.2); return out; },
    tap: () => { const out = snap(0.35); return out.map((x) => x * 0.5); },
    trickUs: () => tune(0.9, [[0, 'E5', 0.5], [0.09, 'G5', 0.55]]),
    trickThem: () => tune(0.9, [[0, 'C4', 0.45], [0.1, 'A3', 0.45]]),
    handWon: () => tune(1.9, [[0, 'C4', 0.5], [0.11, 'E4', 0.5], [0.22, 'G4', 0.5], [0.33, 'C5', 0.6], [0.5, 'E5', 0.6]]),
    handLost: () => tune(1.9, [[0, 'E4', 0.5], [0.2, 'D4', 0.5], [0.4, 'C4', 0.5], [0.62, 'A3', 0.6]]),
    tie: () => tune(1.5, [[0, 'D4', 0.5], [0.16, 'G4', 0.5], [0.32, 'D4', 0.5]]),
    matchWon: () => tune(3.2, [[0, 'C4', 0.5], [0.1, 'E4', 0.5], [0.2, 'G4', 0.5], [0.3, 'C5', 0.55], [0.55, 'G4', 0.45], [0.65, 'C5', 0.5], [0.75, 'E5', 0.55], [0.85, 'G5', 0.6],
      [1.15, 'C4', 0.45], [1.18, 'G4', 0.45], [1.21, 'C5', 0.5], [1.24, 'E5', 0.5], [1.27, 'C6', 0.55]]),
    matchLost: () => tune(2.8, [[0, 'A4', 0.5], [0.25, 'G4', 0.5], [0.5, 'F3', 0.5], [0.5, 'C5', 0.4], [0.85, 'E3', 0.55], [0.88, 'B3', 0.45], [0.91, 'E4', 0.45]]),
  };

  // Loud enough to hear, never distorted.
  function make(name) {
    const out = MAKE[name]();
    let peak = 0;
    for (const x of out) peak = Math.max(peak, Math.abs(x));
    const top = { tap: 0.25, deal: 0.5, card: 0.6, cut: 0.8, trickThem: 0.4, trickUs: 0.45 }[name] || 0.6;
    return out.map((x) => (x / peak) * top);
  }

  let ctx = null, on = true, woke = 0;
  const ready = {};
  // Browsers allow sound only after a click or key, so the first one starts it.
  function wake() {
    const Audio = root.AudioContext || root.webkitAudioContext;
    if (!on || !Audio) return;
    if (!ctx) { try { ctx = new Audio(); } catch { return; } }
    woke = Date.now();
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  function play(name, delay = 0) {
    if (!on || !ctx) return;
    // While the browser holds the sound back, drop it: kept, they would all burst out together later.
    if (ctx.state !== 'running' && Date.now() - woke > 1000) return;
    if (!ready[name]) {
      const data = make(name);
      ready[name] = ctx.createBuffer(1, data.length, RATE);
      ready[name].getChannelData(0).set(data);
    }
    const source = ctx.createBufferSource();
    source.buffer = ready[name];
    if (name === 'card' || name === 'cut') source.playbackRate.value = 0.92 + Math.random() * 0.16; // no two cards alike
    source.connect(ctx.destination);
    source.start(ctx.currentTime + delay);
  }
  const api = { play, wake, make, pluck, NOTE, names: Object.keys(MAKE), set(value) { on = value; if (on) wake(); else if (ctx) ctx.suspend().catch(() => {}); } };
  if (typeof module !== 'undefined') module.exports = api;
  else { root.SuecaSound = api; for (const e of ['pointerdown', 'keydown']) root.addEventListener(e, wake, true); }
})(globalThis);
