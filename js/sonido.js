/* Sonido hecho con código: motor, bocina, avisos y lluvia. Empieza al primer toque y se puede apagar. */
const Sonido = (function () {
  let ac = null, salida = null, motor = null, agua = null, activo = true;
  try { activo = localStorage.getItem('follon.sonido') !== 'no'; } catch (e) { /* sin almacenamiento */ }

  function arrancar() {
    if (!activo) return;
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    salida = ac.createGain(); salida.gain.value = 0.5; salida.connect(ac.destination);
    const n = ac.sampleRate * 2, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    let u = 0; for (let i = 0; i < n; i++) { u = (u + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = u * 3.2; }
    const ruido = (tipo, frec) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; s.loop = true; f.type = tipo; f.frequency.value = frec; g.gain.value = 0; s.connect(f).connect(g).connect(salida); s.start(); return { f, g }; };
    motor = ruido('lowpass', 150); agua = ruido('highpass', 1300);
  }
  function nota(frec, cuando, dura, tipo, vol) {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + cuando;
    o.type = tipo; o.frequency.value = frec; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    o.connect(g).connect(salida); o.start(t); o.stop(t + dura + 0.02);
  }
  const TOQUES = {
    toque: () => nota(420, 0, 0.07, 'triangle', 0.16),
    carril: () => nota(180, 0, 0.09, 'sine', 0.12),
    bueno: () => [523, 659, 784].forEach((f, i) => nota(f, i * 0.08, 0.22, 'triangle', 0.17)),
    malo: () => { for (const c of [0, 0.19]) for (const f of [349, 440]) nota(f, c, 0.16, 'sawtooth', 0.07); },
    neutro: () => { nota(392, 0, 0.14, 'triangle', 0.14); nota(330, 0.11, 0.2, 'triangle', 0.14); },
    medalla: () => [523, 659, 784, 1047, 1319].forEach((f, i) => nota(f, i * 0.09, 0.35, 'triangle', 0.15)),
    fin: () => [392, 349, 311, 262].forEach((f, i) => nota(f, i * 0.22, 0.4, 'triangle', 0.16)),
    repostar: () => { for (let i = 0; i < 7; i++) nota(240 + i * 34, i * 0.07, 0.09, 'sine', 0.13); }
  };
  function tocar(q) { if (activo && ac && TOQUES[q]) TOQUES[q](); }
  /* fuerza: 0 parado, 1 en marcha, más de 1 acelerando */
  function rodar(fuerza, llueve) {
    if (!ac) return;
    const t = ac.currentTime;
    motor.g.gain.setTargetAtTime(0.5 * Math.min(1, fuerza), t, 0.3); motor.f.frequency.setTargetAtTime(90 + fuerza * 130, t, 0.3);
    agua.g.gain.setTargetAtTime(llueve && fuerza ? 0.5 : 0, t, 0.4);
  }
  function cambiar() {
    activo = !activo;
    try { localStorage.setItem('follon.sonido', activo ? 'si' : 'no'); } catch (e) { /* da igual */ }
    if (!activo && ac) ac.suspend(); else arrancar();
    return activo;
  }
  document.addEventListener('visibilitychange', () => { if (ac && activo) document.hidden ? ac.suspend() : ac.resume(); });
  return { arrancar, tocar, rodar, cambiar, activo: () => activo };
})();
