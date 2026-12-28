/* Ambience synthesised with Web Audio, so no sound files are needed. The ocean plays all the time;
   gulls and songbirds by day, crickets and frogs by night, cross-fading with the sky. */
window.ambience = (() => {
  let ctx, master, night, day, sea, on = true;
  const rnd = (a, b) => a + Math.random() * (b - a);

  function noise() { // four seconds of looping brown noise
    const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.start();
    return src;
  }
  function bed(type, freq, level, swell, rate, bus = night) {
    const f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
    f.type = type; f.frequency.value = freq; g.gain.value = level;
    lfo.frequency.value = rate; depth.gain.value = swell; lfo.connect(depth).connect(g.gain); lfo.start();
    noise().connect(f).connect(g).connect(bus);
  }
  // Breaking waves: white-noise wash that rises, crashes and draws back.
  function wave() {
    if (ctx.state === 'running') {
      const t = ctx.currentTime + 0.05, len = rnd(5, 7.5);
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner();
      src.buffer = buf; f.type = 'lowpass'; p.pan.value = rnd(-0.5, 0.5);
      f.frequency.setValueAtTime(300, t);
      f.frequency.exponentialRampToValueAtTime(2600, t + len * 0.4);
      f.frequency.exponentialRampToValueAtTime(350, t + len);
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(rnd(0.12, 0.2), t + len * 0.4);
      g.gain.exponentialRampToValueAtTime(0.001, t + len);
      src.connect(f).connect(g).connect(p).connect(sea); src.start(t);
    }
    setTimeout(wave, rnd(3800, 5500));
  }
  // A tone whose pitch glides, used for bird calls.
  function glide(from, to, at, length, level, pan, type) {
    const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner(), f = ctx.createBiquadFilter();
    o.type = type; p.pan.value = pan; f.type = 'lowpass'; f.frequency.value = 6000;
    o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + length);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(level, at + length * 0.25); g.gain.linearRampToValueAtTime(0, at + length);
    o.connect(f).connect(g).connect(p).connect(day); o.start(at); o.stop(at + length + 0.02);
  }
  function gull() {
    if (ctx.state === 'running' && day.gain.value > 0.01) {
      const t = ctx.currentTime + 0.05, pan = rnd(-0.9, 0.9), f = rnd(950, 1150);
      const calls = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < calls; i++) {
        glide(f, f * 1.45, t + i * 0.42, 0.1, 0.035, pan, 'sawtooth');
        glide(f * 1.45, f * 0.85, t + i * 0.42 + 0.1, 0.25, 0.035, pan, 'sawtooth');
      }
    }
    setTimeout(gull, rnd(5000, 11000));
  }
  function songbird(pan) {
    if (ctx.state === 'running' && day.gain.value > 0.01) {
      const t = ctx.currentTime + 0.05, f = rnd(2400, 3800);
      const notes = 3 + Math.floor(Math.random() * 4);
      for (let i = 0; i < notes; i++) glide(f * rnd(0.9, 1.1), f * rnd(1.15, 1.5), t + i * 0.13, 0.09, 0.03, pan, 'sine');
    }
    setTimeout(() => songbird(pan), rnd(1800, 5000));
  }
  // One short tone with a soft attack and release.
  function tone(freq, at, length, level, pan, type = 'sine') {
    const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner();
    o.type = type; o.frequency.value = freq; p.pan.value = pan;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at + length * 0.3);
    g.gain.linearRampToValueAtTime(0, at + length);
    o.connect(g).connect(p).connect(night); o.start(at); o.stop(at + length + 0.02);
  }
  function cricket(freq, pan, level) {
    if (ctx.state === 'running' && night.gain.value > 0.01) {
      const t = ctx.currentTime + 0.05;
      for (let i = 0; i < 4; i++) tone(freq, t + i * 0.045, 0.028, level, pan);
    }
    setTimeout(() => cricket(freq, pan, level), rnd(420, 900));
  }
  function frog() {
    if (ctx.state === 'running' && night.gain.value > 0.01) {
      const t = ctx.currentTime + 0.05, f = rnd(230, 330), pan = rnd(-0.8, 0.8);
      for (let i = 0; i < 6; i++) tone(f, t + i * 0.035 + (i > 2 ? 0.2 : 0), 0.03, 0.05, pan, 'triangle');
    }
    setTimeout(frog, rnd(3000, 9000));
  }
  function start() { // browsers only allow sound after a click or key press
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = on ? 0.8 : 0; master.connect(ctx.destination);
      night = ctx.createGain(); night.gain.value = 0; night.connect(master);
      day = ctx.createGain(); day.gain.value = 0; day.connect(master);
      sea = ctx.createGain(); sea.gain.value = 1; sea.connect(master);
      bed('lowpass', 520, 0.28, 0.16, 0.11, sea);  // deep ocean rumble
      wave(); gull(); songbird(-0.7); songbird(0.6);
      bed('bandpass', 900, 0.05, 0.03, 0.07); // breeze
      cricket(4300, -0.6, 0.035); cricket(4750, 0.55, 0.028); cricket(3900, 0.1, 0.016);
      frog();
      setInterval(() => {
        const dn = document.querySelector('a-scene').components['day-night'];
        night.gain.setTargetAtTime(dn ? dn.n : 0, ctx.currentTime, 0.4);
        day.gain.setTargetAtTime(dn ? 1 - dn.n : 1, ctx.currentTime, 0.4);
      }, 200);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }
  ['pointerdown', 'keydown', 'click'].forEach(e => window.addEventListener(e, start, true));
  return {
    toggle() { on = !on; start(); master.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, 0.1); return on; },
    get state() { return ctx && { context: ctx.state, day: day.gain.value, night: night.gain.value, on }; }
  };
})();
