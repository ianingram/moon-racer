/* ==== the sound (29 Nov). All of it made here, in the browser, from noise and oscillators: no sound files.
   Layers that run all the time and are turned up and down each frame:
     engine  the rumble (brown noise, low-passed) and the turbine's whine (two detuned saws, band-passed), both
             rising with the power; the engines out, they fall silent
     air     the rush of air past the hull (white noise, band-passed), climbing in pitch and loudness with speed;
             past Mach 4 a crackle of plasma rides on it
     hiss    the lift thrusters and the vent (high-passed noise)
   One-shots: boom (the double crack of the barrier, then its rumble), clunk (the bay's clamps letting go), klaxon
   (the bay warning), ignite (the engines lighting), whoosh (into cloud), blast (the steam jump), chime (a gate).
   Browsers only allow sound after a click or a key, so it starts on the first one. Mute with N (or the ♪ button);
   remembered as moonracer.sound. */
const SND = (() => {
  let ctx = null, out = null, on = true, L = null;
  try { on = localStorage.getItem('moonracer.sound') !== 'off'; } catch (e) {}
  const noise = (kind, secs = 2) => {
    const n = ctx.sampleRate * secs, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let last = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
    return b;
  };
  const loop = buf => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; };
  const gainNode = (v = 0) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const filt = (type, f, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const ramp = (p, v, tc = 0.08) => p.setTargetAtTime(v, ctx.currentTime, tc);
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    out = gainNode(on ? 0.8 : 0); out.connect(comp); comp.connect(ctx.destination);
    const W = noise('white'), B = noise('brown');
    L = { W, B };
    // the engine: rumble and whine
    L.rumF = filt('lowpass', 90, 0.9); L.rumG = gainNode(); loop(B).connect(L.rumF); L.rumF.connect(L.rumG); L.rumG.connect(out);
    L.whG = gainNode(); L.whF = filt('bandpass', 600, 6); L.whF.connect(L.whG); L.whG.connect(out);
    L.wh = [0, 7].map(det => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 160; o.detune.value = det; o.connect(L.whF); o.start(); return o; });
    // the air
    L.airF = filt('bandpass', 500, 0.6); L.airG = gainNode(); loop(W).connect(L.airF); L.airF.connect(L.airG); L.airG.connect(out);
    L.lowF = filt('lowpass', 160, 0.7); L.lowG = gainNode(); loop(B).connect(L.lowF); L.lowF.connect(L.lowG); L.lowG.connect(out);   // the buffet under it
    // plasma crackle: noise chopped by a fast, rough tremolo
    L.plG = gainNode(); L.plAM = gainNode(0); const pf = filt('highpass', 2500, 0.7); loop(W).connect(pf); pf.connect(L.plAM); L.plAM.connect(L.plG); L.plG.connect(out);
    const lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 23; const lg = gainNode(0.5); lfo.connect(lg); lg.connect(L.plAM.gain); lfo.start();
    // thrusters and the vent
    L.hiF = filt('highpass', 1400, 0.7); L.hiG = gainNode(); loop(W).connect(L.hiF); L.hiF.connect(L.hiG); L.hiG.connect(out);
    // the room: a low tone under everything in the hangar
    L.roomF = filt('lowpass', 70, 0.7); L.roomG = gainNode(); loop(B).connect(L.roomF); L.roomF.connect(L.roomG); L.roomG.connect(out);
  }
  /* the continuous layers: call every frame */
  function engine(k) { if (!L) return; k = Math.max(0, Math.min(1, k));
    ramp(L.rumG.gain, k > 0.01 ? 0.12 + 0.55 * k : 0); ramp(L.rumF.frequency, 70 + 380 * k);
    ramp(L.whG.gain, k > 0.01 ? 0.015 + 0.07 * k : 0); for (const o of L.wh) ramp(o.frequency, 140 + 620 * k, 0.25); ramp(L.whF.frequency, 500 + 2200 * k, 0.25); }
  function air(s, M = 0) { if (!L) return; s = Math.max(0, Math.min(1, s));
    ramp(L.airG.gain, 0.42 * Math.pow(s, 1.3)); ramp(L.airF.frequency, 350 + 2600 * s); ramp(L.lowG.gain, 0.35 * s);
    ramp(L.plG.gain, M > 3.6 ? Math.min(0.12, (M - 3.6) * 0.1) : 0, 0.3); }
  function hiss(k) { if (L) ramp(L.hiG.gain, 0.16 * Math.max(0, Math.min(1, k)), 0.05); }
  function room(k) { if (L) ramp(L.roomG.gain, 0.5 * k, 0.4); }
  /* one-shots */
  function burst(t0, dur, type, f0, f1, g0, q = 0.8) {
    const s = ctx.createBufferSource(); s.buffer = L.W; const f = filt(type, f0, q), g = gainNode(0);
    f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(g0, t0 + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
  }
  function tone(t0, dur, type, f0, f1, g0) {
    const o = ctx.createOscillator(), g = gainNode(0); o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(g0, t0 + 0.005); g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function boom(near = 1) { if (!L) return; const t = ctx.currentTime, v = Math.max(0.15, Math.min(1, near));
    for (const dt of [0, 0.13]) { burst(t + dt, 0.5, 'lowpass', 900, 60, 1.1 * v, 0.9); tone(t + dt, 0.45, 'sine', 70, 28, 0.9 * v); }   // ba-BOOM: the bow shock, then the tail's
    burst(t + 0.2, 2.6, 'lowpass', 260, 40, 0.35 * v, 0.7); }                                                                          // and its long roll
  function clunk() { if (!L) return; const t = ctx.currentTime; burst(t, 0.18, 'lowpass', 600, 80, 0.7); tone(t, 0.25, 'sine', 95, 50, 0.6);
    tone(t + 0.01, 0.9, 'triangle', 880, 860, 0.06); tone(t + 0.01, 0.7, 'triangle', 1320, 1300, 0.04); }
  function klaxon(n = 3) { if (!L) return; const t = ctx.currentTime; for (let i = 0; i < n; i++) { tone(t + i * 0.42, 0.18, 'square', 660, 660, 0.05); tone(t + i * 0.42 + 0.2, 0.18, 'square', 520, 520, 0.05); } }
  function ignite() { if (!L) return; const t = ctx.currentTime; burst(t, 1.1, 'lowpass', 180, 2400, 0.8, 0.6); tone(t, 0.8, 'sine', 45, 90, 0.5); }
  function chime() { if (!L) return; const t = ctx.currentTime; tone(t, 0.5, 'sine', 880, 880, 0.12); tone(t + 0.09, 0.7, 'sine', 1320, 1320, 0.1); }
  function whoosh() { if (!L) return; const t = ctx.currentTime; burst(t, 1.3, 'bandpass', 300, 3200, 0.6, 0.9); }
  function blast() { if (!L) return; const t = ctx.currentTime; burst(t, 1.6, 'bandpass', 2500, 400, 0.9, 0.5); burst(t, 0.6, 'lowpass', 500, 60, 0.9); }
  function setOn(v) { on = v; try { localStorage.setItem('moonracer.sound', on ? 'on' : 'off'); } catch (e) {} if (out) ramp(out.gain, on ? 0.8 : 0, 0.05); }
  function pause(p) { if (ctx) p ? ctx.suspend() : ctx.resume(); }
  for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, () => { if (on) init(); }, { capture: true });
  addEventListener('keydown', e => { if (e.key === 'n' || e.key === 'N') { if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return; setOn(!on); if (on) init(); } });
  return { init, engine, air, hiss, room, boom, clunk, klaxon, ignite, whoosh, blast, chime, pause, get on() { return on; }, set on(v) { setOn(v); if (v) init(); } };
})();
