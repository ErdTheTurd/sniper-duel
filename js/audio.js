export function createAudio() {
  let ctx = null;
  let master = null;
  let volume = 0.78;
  let windGain = null;
  const noise = () => {
    const ac = ensure();
    if (!ac) return null;
    const seconds = 0.4;
    const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * seconds), ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = buffer;
    return src;
  };

  function ensure() {
    if (typeof AudioContext === "undefined" && typeof webkitAudioContext === "undefined") return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = volume;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function setVolume(v) {
    volume = v;
    if (master) master.gain.value = v;
  }

  function envGain(start, attack, peak, stop) {
    const ac = ensure();
    const g = ac.createGain();
    g.connect(master);
    const t = ac.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + stop);
    return { ac, g, t };
  }

  return {
    ensure,
    setVolume,
    shot(distant = false) {
      if (volume <= 0) return;
      const ac = ensure();
      if (!ac) return;
      const { g, t } = envGain(0, 0.005, distant ? 0.12 : 0.35, distant ? 0.18 : 0.14);
      const o = ac.createOscillator();
      o.type = "triangle";
      o.frequency.setValueAtTime(distant ? 220 : 520, t);
      o.frequency.exponentialRampToValueAtTime(60, t + 0.12);
      o.connect(g);
      o.start(t);
      o.stop(t + 0.16);
      const n = noise();
      if (n) {
        const f = ac.createBiquadFilter();
        f.type = "highpass";
        f.frequency.value = 900;
        const ng = ac.createGain();
        ng.gain.setValueAtTime(distant ? 0.08 : 0.22, t);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
        n.connect(f);
        f.connect(ng);
        ng.connect(master);
        n.start(t);
        n.stop(t + 0.1);
      }
      const echoT = t + (distant ? 0.18 : 0.11);
      const eg = ac.createGain();
      eg.gain.setValueAtTime(0.0001, echoT);
      eg.gain.exponentialRampToValueAtTime(distant ? 0.035 : 0.07, echoT + 0.03);
      eg.gain.exponentialRampToValueAtTime(0.0001, echoT + 0.24);
      eg.connect(master);
      const echo = ac.createOscillator();
      echo.type = "sine";
      echo.frequency.setValueAtTime(distant ? 110 : 150, echoT);
      echo.frequency.exponentialRampToValueAtTime(60, echoT + 0.2);
      const low = ac.createBiquadFilter();
      low.type = "lowpass";
      low.frequency.value = 380;
      echo.connect(low);
      low.connect(eg);
      echo.start(echoT);
      echo.stop(echoT + 0.26);
    },
    bolt() {
      if (volume <= 0) return;
      const ac = ensure();
      if (!ac) return;
      [0, 0.09].forEach((delay, i) => {
        const t = ac.currentTime + delay;
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = "square";
        o.frequency.value = i === 0 ? 180 : 90;
        g.gain.setValueAtTime(0.05, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
        o.connect(g);
        g.connect(master);
        o.start(t);
        o.stop(t + 0.05);
      });
    },
    whiz() {
      if (volume <= 0) return;
      const ac = ensure();
      if (!ac) return;
      const n = noise();
      if (!n) return;
      const f = ac.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.setValueAtTime(1800, ac.currentTime);
      f.frequency.exponentialRampToValueAtTime(500, ac.currentTime + 0.12);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.08, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.14);
      n.connect(f);
      f.connect(g);
      g.connect(master);
      n.start();
      n.stop(ac.currentTime + 0.16);
    },
    down() {
      if (volume <= 0) return;
      const ac = ensure();
      if (!ac) return;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(140, ac.currentTime);
      o.frequency.exponentialRampToValueAtTime(46, ac.currentTime + 0.22);
      g.gain.setValueAtTime(0.2, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.26);
      o.connect(g);
      g.connect(master);
      o.start();
      o.stop(ac.currentTime + 0.28);
    },
    wind(amount) {
      if (volume <= 0) return;
      const ac = ensure();
      if (!ac) return;
      if (!windGain) {
        const n = noise();
        if (!n) return;
        n.loop = true;
        const f = ac.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.value = 400;
        windGain = ac.createGain();
        windGain.gain.value = 0.0;
        n.connect(f);
        f.connect(windGain);
        windGain.connect(master);
        n.start();
      }
      windGain.gain.value = 0.015 + amount * 0.01;
    },
  };
}
