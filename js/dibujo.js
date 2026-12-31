/* La escena: parabrisas, carretera y paisaje. Todo dibujado con código, sin imágenes.
   La carretera se pinta hasta `suelo` (el borde del panel), no hasta el final de la pantalla. */

const Escena = (function () {
  let cv, ctx, W = 0, H = 0, dpr = 1, raf = 0, ultimo = 0;
  let estado = { cielo: 'amanecer', lluvia: false, niebla: false, avance: 0.1, ritmo: 0.4, fase: 'ida', dia: 0, suelo: 0 };
  let coches = [], dashes = 0, t = 0, gotas = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const lerp = (a, b, k) => a + (b - a) * k;

  function medir() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function montar(canvas) {
    cv = canvas; ctx = cv.getContext('2d');
    medir();
    window.addEventListener('resize', medir);
    for (let i = 0; i < 8; i++) coches.push(nuevoCoche(rnd(0.08, 1)));
    if (!raf) { ultimo = performance.now(); raf = requestAnimationFrame(bucle); }
  }

  function nuevoCoche(d) {
    return {
      d: d === undefined ? 1.05 : d,
      vel: rnd(0.05, 0.15),
      carril: Math.random() < 0.55 ? -1 : 1,
      tipo: Math.random() < 0.3 ? 'camion' : 'coche',
      color: ['#c9452f', '#e9edf0', '#4b6b8a', '#2f3b46', '#f0b429', '#8a5a3b', '#7a8fa6'][Math.floor(rnd(0, 7))]
    };
  }

  function ponerEstado(s) { Object.assign(estado, s || {}); }

  /* Que dos coches del mismo carril no se pinten uno encima de otro */
  function sitioLibre(c) {
    return coches.every(o => o === c || o.carril !== c.carril || Math.abs(o.d - c.d) > 0.16);
  }

  function bucle(ts) {
    const dt = Math.min((ts - ultimo) / 1000, 0.05); ultimo = ts; t += dt;
    const v = 0.12 + estado.ritmo * 0.5;
    dashes += dt * (0.3 + v);
    for (const c of coches) {
      c.d -= dt * (c.vel + v * 0.5) * 0.4;
      if (c.d < 0.27) {
        Object.assign(c, nuevoCoche(1.08 + Math.random() * 0.12));
        let intentos = 0;
        while (!sitioLibre(c) && intentos++ < 8) c.d += 0.07;
      }
    }
    if (estado.lluvia && Math.random() < 0.8) gotas.push({ x: rnd(0, 1), y: rnd(-0.05, 0.3), l: rnd(7, 18), v: rnd(0.8, 1.3) });
    gotas = gotas.filter(g => { g.y += dt * g.v; return g.y < 1.05; }).slice(-80);
    pintar();
    raf = requestAnimationFrame(bucle);
  }

  /* geometría de la escena */
  function geo() {
    const suelo = estado.suelo && estado.suelo > 220 ? estado.suelo : H;
    const horizonte = Math.max(120, suelo * 0.44);
    return { suelo, horizonte, cx: W * 0.5 };
  }

  function cielo(suelo, horizonte) {
    const g = ctx.createLinearGradient(0, 0, 0, horizonte);
    if (estado.cielo === 'noche') { g.addColorStop(0, '#0a1420'); g.addColorStop(0.65, '#1b2b3f'); g.addColorStop(1, '#3a4f66'); }
    else if (estado.cielo === 'atardecer') { g.addColorStop(0, '#2a2a4a'); g.addColorStop(0.4, '#7d4660'); g.addColorStop(0.75, '#dd8551'); g.addColorStop(1, '#f5c37c'); }
    else { g.addColorStop(0, '#1d4468'); g.addColorStop(0.42, '#5c8cb2'); g.addColorStop(0.76, '#e9b96f'); g.addColorStop(1, '#f8dda6'); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, horizonte + 2);
  }

  function astro(horizonte) {
    const esNoche = estado.cielo === 'noche';
    const x = W * (estado.cielo === 'atardecer' ? 0.2 : 0.74);
    const y = horizonte * (estado.cielo === 'atardecer' ? 0.74 : 0.44);
    const r = Math.min(W, horizonte) * 0.085;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.4);
    g.addColorStop(0, esNoche ? '#f7f3dc88' : '#fff4cd99');
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 3.4, 0, 7); ctx.fill();
    ctx.fillStyle = esNoche ? '#f7f3dc' : '#fff8de';
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }

  function colinas(horizonte) {
    const amp = Math.max(10, horizonte * 0.16);
    ctx.fillStyle = estado.cielo === 'noche' ? '#132234' : estado.cielo === 'atardecer' ? '#3c3448' : '#3b5a63';
    ctx.beginPath(); ctx.moveTo(0, horizonte + 4);
    for (let x = 0; x <= W; x += 6) {
      const y = horizonte - 6 - Math.sin((x + t * 8) * 0.011) * amp - Math.sin((x + t * 8) * 0.027) * amp * 0.4;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, horizonte + 4); ctx.closePath(); ctx.fill();
  }

  function ciudad(horizonte, alfa) {
    const base = horizonte + 2, w = W / 13;
    ctx.globalAlpha = alfa;
    ctx.fillStyle = estado.cielo === 'noche' ? '#0b1826' : '#24333f';
    for (let i = 0; i < 13; i++) {
      const h = (0.4 + Math.sin(i * 1.9) * 0.32 + 0.25) * horizonte * 0.5;
      ctx.fillRect(i * w + 1, base - h, w - 2, h + 4);
    }
    ctx.fillStyle = estado.cielo === 'noche' ? '#f0b429aa' : '#f0b42955';
    for (let i = 0; i < 13; i++) {
      const h = (0.4 + Math.sin(i * 1.9) * 0.32 + 0.25) * horizonte * 0.5;
      for (let y = base - h + 5; y < base - 4; y += 8) {
        for (let x = i * w + 4; x < i * w + w - 4; x += 6) {
          if ((x * 7 + y * 3) % 29 < 9) ctx.fillRect(x, y, 2.5, 3.5);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  function terreno(horizonte, suelo) {
    const g = ctx.createLinearGradient(0, horizonte, 0, suelo);
    g.addColorStop(0, estado.cielo === 'noche' ? '#1a2a2c' : '#5c6b4a');
    g.addColorStop(1, estado.cielo === 'noche' ? '#0f1a1e' : '#3f4a33');
    ctx.fillStyle = g; ctx.fillRect(0, horizonte, W, suelo - horizonte);
  }

  function carretera(horizonte, suelo, cx) {
    const hw0 = W * 0.028, hw1 = W * 0.95;
    // asfalto
    const g = ctx.createLinearGradient(0, horizonte, 0, suelo);
    g.addColorStop(0, '#3b4650'); g.addColorStop(1, '#242d36');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(cx - hw0, horizonte); ctx.lineTo(cx + hw0, horizonte);
    ctx.lineTo(cx + hw1, suelo); ctx.lineTo(cx - hw1, suelo); ctx.closePath(); ctx.fill();
    // arcenes
    ctx.fillStyle = '#4a4f42';
    ctx.beginPath(); ctx.moveTo(cx - hw0, horizonte); ctx.lineTo(cx - hw0 * 0.55, horizonte);
    ctx.lineTo(cx - hw1 * 0.82, suelo); ctx.lineTo(cx - hw1, suelo); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + hw0, horizonte); ctx.lineTo(cx + hw0 * 0.55, horizonte);
    ctx.lineTo(cx + hw1 * 0.82, suelo); ctx.lineTo(cx + hw1, suelo); ctx.closePath(); ctx.fill();
    // lineas continuas
    ctx.strokeStyle = '#eef2f5dd';
    for (const s of [-1, 1]) {
      ctx.lineWidth = Math.max(1.5, W * 0.005);
      ctx.beginPath(); ctx.moveTo(cx + s * hw0 * 0.9, horizonte); ctx.lineTo(cx + s * hw1 * 0.86, suelo); ctx.stroke();
    }
    // discontinuas
    ctx.strokeStyle = '#f6f8f9ee';
    for (let i = 0; i < 14; i++) {
      const p = (dashes * 0.55 + i / 14) % 1;
      const p2 = Math.min(1, p + 0.028 + p * 0.02);
      const y1 = horizonte + (suelo - horizonte) * p * p;
      const y2 = horizonte + (suelo - horizonte) * p2 * p2;
      ctx.lineWidth = Math.max(1, W * 0.007 * p);
      ctx.beginPath(); ctx.moveTo(cx, y1); ctx.lineTo(cx, y2); ctx.stroke();
    }
  }

  function quitamiedos(horizonte, suelo, cx) {
    const hw0 = W * 0.028, hw1 = W * 0.95;
    for (const s of [-1, 1]) {
      // barra
      ctx.strokeStyle = '#9aa4abcc'; ctx.lineWidth = Math.max(1, W * 0.004);
      ctx.beginPath();
      ctx.moveTo(cx + s * hw0 * 1.12, horizonte);
      ctx.lineTo(cx + s * hw1 * 0.9, suelo);
      ctx.stroke();
      // postes
      for (const p of [0.22, 0.36, 0.5, 0.66, 0.84]) {
        const y = horizonte + (suelo - horizonte) * p * p;
        const x = cx + s * (hw0 * 1.12 + (hw1 * 0.9 - hw0 * 1.12) * p * p);
        ctx.fillStyle = '#7d878e';
        ctx.fillRect(x - Math.max(1, W * 0.002), y - Math.max(3, 16 * p * p), Math.max(1.5, W * 0.004), Math.max(3, 16 * p * p));
      }
    }
  }

  function rrect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function pintarCoche(c, horizonte, suelo, cx) {
    const p = Math.max(0.001, Math.min(0.76, 1 - c.d));
    const y = horizonte + (suelo - horizonte) * p * p;
    const esc = 0.10 + p * p * 2.1;
    const esCamion = c.tipo === 'camion';
    const w = (esCamion ? 66 : 46) * esc, h = (esCamion ? 58 : 30) * esc;
    const x = cx + c.carril * (W * 0.012 + W * 0.22 * p * p) - w / 2;
    ctx.fillStyle = '#00000033';
    ctx.beginPath(); ctx.ellipse(x + w / 2, y, w * 0.5, h * 0.12, 0, 0, 7); ctx.fill();
    ctx.fillStyle = c.color;
    rrect(x, y - h, w, h, Math.max(2, w * 0.13)); ctx.fill();
    ctx.fillStyle = '#0d1a24cc';
    rrect(x + w * 0.15, y - h * 0.94, w * 0.7, h * 0.4, Math.max(1.5, w * 0.07)); ctx.fill();
    ctx.fillStyle = '#ff4a38';
    const lw = Math.max(1.6, w * 0.15), lh = Math.max(1.4, h * 0.1);
    ctx.fillRect(x + w * 0.07, y - h * 0.2, lw, lh);
    ctx.fillRect(x + w * 0.78, y - h * 0.2, lw, lh);
    if (esCamion) { ctx.fillStyle = '#ffffff22'; ctx.fillRect(x + w * 0.08, y - h * 0.46, w * 0.84, Math.max(1, h * 0.05)); }
  }

  function senal(horizonte, suelo, cx) {
    // poste de kilómetro a la derecha
    const p = 0.62, y = horizonte + (suelo - horizonte) * p * p;
    const esc = 0.10 + p * p * 2.1;
    const x = cx + W * 0.30;
    const h = 46 * esc, w = 30 * esc;
    ctx.fillStyle = '#8d949a'; ctx.fillRect(x, y - h, Math.max(1.5, 2.4 * esc), h);
    ctx.fillStyle = '#2f6b4f'; rrect(x - w / 2, y - h - w * 0.9, w, w * 0.9, 2 * esc); ctx.fill();
    ctx.fillStyle = '#e9eef0';
    ctx.font = `800 ${Math.max(4, 9 * esc)}px Nunito Sans, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('A-5', x, y - h - w * 0.42);
  }

  function capo(suelo) {
    const alto = Math.min(suelo * 0.22, 170), y = suelo - alto;
    const g = ctx.createLinearGradient(0, y, 0, suelo);
    g.addColorStop(0, estado.cielo === 'noche' ? '#22313f' : '#33465a');
    g.addColorStop(1, '#121a22');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-W * 0.12, suelo); ctx.lineTo(W * 0.1, y + alto * 0.42);
    ctx.quadraticCurveTo(W * 0.5, y + alto * 0.1, W * 0.9, y + alto * 0.42);
    ctx.lineTo(W * 1.12, suelo); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8fa4b5'; ctx.globalAlpha = 0.35; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(W * 0.1, y + alto * 0.42);
    ctx.quadraticCurveTo(W * 0.5, y + alto * 0.1, W * 0.9, y + alto * 0.42); ctx.stroke();
    ctx.globalAlpha = 1;
    // limpiaparabrisas
    ctx.strokeStyle = '#0a1016'; ctx.lineWidth = Math.max(3, W * 0.011); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(W * 0.18, suelo - 2); ctx.lineTo(W * 0.35, y + alto * 0.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W * 0.64, y + alto * 0.5); ctx.lineTo(W * 0.82, suelo - 2); ctx.stroke();
  }

  function lluvia(suelo) {
    ctx.strokeStyle = '#d7e8f4aa'; ctx.lineWidth = 1.3;
    for (const p of gotas) {
      const x = p.x * W, y = p.y * suelo;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + p.l); ctx.stroke();
    }
    ctx.fillStyle = '#0b1a2633'; ctx.fillRect(0, 0, W, suelo);
  }

  function niebla(suelo, horizonte) {
    const g = ctx.createLinearGradient(0, horizonte * 0.6, 0, suelo);
    g.addColorStop(0, '#dfe6e933'); g.addColorStop(1, '#eef2f4bb');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, suelo);
  }

  function pintar() {
    const { suelo, horizonte, cx } = geo();
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#16202e'; ctx.fillRect(0, 0, W, H);
    cielo(suelo, horizonte);
    astro(horizonte);
    const a = estado.fase === 'ida' ? estado.avance : 1 - estado.avance;
    if (a > 0.5) ciudad(horizonte, Math.min(0.9, (a - 0.5) / 0.28));
    colinas(horizonte);
    terreno(horizonte, suelo);
    carretera(horizonte, suelo, cx);
    quitamiedos(horizonte, suelo, cx);
    senal(horizonte, suelo, cx);
    coches.slice().sort((x, y) => y.d - x.d).forEach(c => pintarCoche(c, horizonte, suelo, cx));
    capo(suelo);
    if (estado.niebla) niebla(suelo, horizonte);
    if (estado.lluvia) lluvia(suelo);
    const v = ctx.createRadialGradient(cx, suelo * 0.5, Math.min(W, suelo) * 0.3, cx, suelo * 0.5, Math.max(W, suelo) * 0.85);
    v.addColorStop(0, 'transparent'); v.addColorStop(1, '#00000066');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, suelo);
  }

  return { montar, ponerEstado };
})();
