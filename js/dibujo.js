/* La escena: carretera, paisaje, tiempo e interior del coche. Todo dibujado con código, sin imágenes.
   Cada cosa tiene una distancia `z` (1 = pegada al parabrisas). Su escala en pantalla es 1/z.
   La unidad horizontal es el ancho de un carril: el tuyo está centrado en x = 0 y el de adelantar, en x = -1. */

const Escena = (function () {
  let cv, ctx, W = 0, H = 0, ultimo = 0, t = 0, viaje = 0, curva = 0, suelo = 0, tapado = false;
  let ritmo = 0.6, yo = 0, carril = 0, juego = null, golpe = 0, limpia = 0, aguja = 0, U = 0, hor = 0, cx = 0;
  const estado = {
    cielo: 'despejado', momento: 'amanecer', nieve: false, avance: 0, ritmo: 0.6, fase: 'ida', suelo: 0,
    paciencia: 100, gasolina: 0.6, hora: '7:00', color: '#c9452f', suceso: null, apanos: [], via: 'autovia', perro: false
  };
  const LEJOS = 70;
  let coches = [], lado = [], gotas = [], especiales = [];
  const quieto = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const rnd = (a, b) => a + Math.random() * (b - a);
  const elige = l => l[Math.floor(Math.random() * l.length)];
  const lerp = (a, b, k) => a + (b - a) * k;
  const topar = (v, a, b) => Math.max(a, Math.min(b, v));
  const COLORES = ['#c9452f', '#e9edf0', '#4b6b8a', '#39464f', '#d9a02b', '#8a5a3b', '#8fa0ae', '#5c7f5a'];

  /* Paletas por momento del día: cielo de arriba abajo, sierra lejana, sierra cercana, campo, asfalto */
  const PALETAS = {
    amanecer: { cielo: ['#24456f', '#6d86a8', '#eeb27a', '#ffe0a8'], lejos: '#8b86a0', cerca: '#5f6b7c', campo: ['#a39a5e', '#6f7340'], asfalto: ['#6a6c70', '#363c43'], arbol: '#3f5535', luz: 0.35 },
    manana: { cielo: ['#3f7fb8', '#7fb2d8', '#cfe4ee', '#f4efdc'], lejos: '#93a8ba', cerca: '#6f8791', campo: ['#c2b36b', '#8d8c4a'], asfalto: ['#7d8287', '#454c53'], arbol: '#4c6a3c', luz: 0 },
    tarde: { cielo: ['#4877a8', '#94b4cc', '#f0d3a0', '#fbe6b6'], lejos: '#a094a4', cerca: '#7b7a80', campo: ['#c9ab5c', '#8f8143'], asfalto: ['#7e7d7e', '#474a50'], arbol: '#4f6438', luz: 0 },
    atardecer: { cielo: ['#2c2a52', '#8a4a6c', '#ea8450', '#ffc67a'], lejos: '#6d4d72', cerca: '#4b3b58', campo: ['#8d6a45', '#54482f'], asfalto: ['#6a5a5e', '#322f3a'], arbol: '#33402d', luz: 0.6 },
    noche: { cielo: ['#070d1a', '#101d33', '#22344f', '#3a4c66'], lejos: '#1a2840', cerca: '#121d2f', campo: ['#1d2a2c', '#101a1d'], asfalto: ['#2c343d', '#171c23'], arbol: '#121f1a', luz: 1 }
  };
  const GRIS = ['#76828c', '#98a3aa', '#b9c0c2', '#ccd0ce'];

  function hex(c) { return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); }
  function mezcla(a, b, k) { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], k)).toString(16).padStart(2, '0')).join(''); }
  let pal = PALETAS.amanecer, clavePal = '';
  function paleta() {
    const clave = estado.momento + estado.cielo;
    if (clave === clavePal) return;
    clavePal = clave;
    const p = PALETAS[estado.momento];
    const k = estado.cielo === 'despejado' ? 0 : estado.cielo === 'niebla' ? 0.85 : 0.65;
    const osc = estado.momento === 'noche' ? 0.2 : estado.momento === 'atardecer' ? 0.55 : 1;
    pal = { ...p, cielo: p.cielo.map((c, i) => mezcla(c, mezcla('#10151d', GRIS[i], osc), k)), lejos: mezcla(p.lejos, '#7f8a92', k * 0.5 * osc), cerca: mezcla(p.cerca, '#66727a', k * 0.5 * osc), campo: p.campo.map(c => mezcla(c, '#4e5a4c', k * 0.4)), luz: Math.max(p.luz, k * 0.6) };
  }

  function medir() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function montar(canvas) {
    cv = canvas; ctx = cv.getContext('2d');
    medir(); suelo = H;
    if (window.ResizeObserver) new ResizeObserver(() => { medir(); pintar(); }).observe(cv);
    else window.addEventListener('resize', medir);
    for (let i = 0; i < 12; i++) coches.push(nuevoCoche(i));
    for (let z = 2; z < LEJOS; z += 2.2) lado.push(nuevoLado(z));
    ultimo = performance.now();
    requestAnimationFrame(bucle);
  }

  /* Del 0 al 3 van por tu carril, del 4 al 7 adelantan y el resto viene de frente */
  function nuevoCoche(i) {
    const carril = i < 4 ? 0 : i < 8 ? -1 : -3 - (i % 2);
    const camion = carril === 0 ? Math.random() < 0.3 : Math.random() < 0.14;
    return { i, x: carril, z: i < 4 ? 8 + i * 8 : rnd(4, LEJOS), v: carril === -1 ? rnd(1.5, 5) : 0, camion, furgo: !camion && Math.random() < 0.25, color: camion ? elige(['#e6e1d3', '#c9452f', '#3f6d8f', '#e9edf0']) : elige(COLORES), de: carril < -2 };
  }

  /* Qué hay a los lados según por dónde vas: campo, polígono o ciudad */
  function urbano() { const a = estado.fase === 'ida' ? estado.avance : 1 - estado.avance; return a; }
  function nuevoLado(z) {
    const a = urbano(), s = Math.random() < 0.5 ? -1 : 1, r = Math.random();
    let tipo;
    if (a > 0.8) tipo = r < 0.55 ? 'edificio' : r < 0.8 ? 'farola' : 'arbol';
    else if (a > 0.6) tipo = r < 0.3 ? 'nave' : r < 0.5 ? 'farola' : r < 0.75 ? 'edificio' : 'arbol';
    else if (a < 0.06) tipo = r < 0.35 ? 'casa' : r < 0.55 ? 'farola' : 'olivo';
    else tipo = r < 0.42 ? 'encina' : r < 0.72 ? 'olivo' : r < 0.8 ? 'poste' : r < 0.86 ? 'casa' : r < 0.9 ? 'silo' : r < 0.94 ? 'molino' : 'paca';
    const cerca = tipo === 'farola' ? 1.5 : tipo === 'poste' ? 3.4 : tipo === 'edificio' || tipo === 'nave' ? rnd(3.4, 6) : rnd(2.4, 11);
    return { z, x: s > 0 ? cerca : -5.2 - cerca, tipo, k: Math.random(), s };
  }

  function ponerEstado(s) {
    const antes = urbano();
    Object.assign(estado, s || {});
    // en un salto grande (otro día, otro sentido) se cambia el paisaje de golpe; si no, se va renovando solo
    if (Math.abs(urbano() - antes) > 0.5) lado = lado.map(o => nuevoLado(o.z));
    if (s && 'suceso' in s) crearEspecial(s.suceso);
  }

  function crearEspecial(tipo) {
    especiales = [];
    const poner = (o) => especiales.push({ z: 34, meta: 5, ...o });
    if (tipo === 'camiones') { poner({ d: 'camion', x: 0, meta: 5.2, color: '#c9452f' }); poner({ d: 'camion', x: -1, meta: 5.7, color: '#e6e1d3' }); }
    if (tipo === 'tractor') poner({ d: 'tractor', x: 0, meta: 4.6 });
    if (tipo === 'guardia') { poner({ d: 'guardia', x: 0.95, meta: 5 }); }
    if (tipo === 'bolsa') poner({ d: 'bolsa', x: 0.5, meta: 4 });
    if (tipo === 'colchon') poner({ d: 'colchon', x: 0, meta: 4.4 });
    if (tipo === 'perro') poner({ d: 'perro', x: 0.8, meta: 3.4 });
    if (tipo === 'patinete') { poner({ d: 'patinete', x: -0.55, meta: 4 }); poner({ d: 'patinete', x: 0.62, meta: 4.8, k: 1 }); }
    if (tipo === 'ciguena') poner({ d: 'ciguena', x: 1.55, meta: 4.6 });
    if (tipo === 'semaforo') poner({ d: 'semaforo', x: 0.9, meta: 4.4 });
    if (tipo === 'autobus') poner({ d: 'autobus', x: -0.05, meta: 4.4 });
    if (tipo === 'piano') poner({ d: 'piano', x: 0.35, meta: 4.2 });
    if (tipo === 'paloma') poner({ d: 'paloma', x: 0, meta: 1.3 });
    if (tipo === 'averia') poner({ d: 'averia', x: 0.95, meta: 4.2 });
    if (tipo === 'triangulo') poner({ d: 'triangulo', x: 0.72, meta: 3.4 });
    if (tipo === 'gasolinera') poner({ d: 'gasolinera', x: 2.35, meta: 5.4 });
    if (tipo === 'rotonda') poner({ d: 'rotonda', x: -0.2, meta: 6.4 });
    if (tipo === 'ovejas') for (let i = 0; i < 16; i++) poner({ d: 'oveja', x: rnd(-1.6, 1.5), meta: 4.4 + rnd(0, 3.6), z: 30 + i, k: i, pasea: i ? rnd(0.05, 0.14) : 0.09 });
    if (tipo === 'obras') { for (let i = 0; i < 9; i++) poner({ d: 'cono', x: lerp(-1.45, -0.5, Math.min(1, i / 4)), meta: 4 + i * 1.5 }); poner({ d: 'valla', x: -1, meta: 9 }); }
    if (tipo === 'caravana') for (let i = 0; i < 8; i++) poner({ d: 'coche', x: i % 2 ? -1 : 0, meta: 4.6 + Math.floor(i / 2) * 3 + (i % 2) * 0.8, color: COLORES[i], furgo: i === 3, baca: i % 3 === 0 });
    especiales.forEach((o, i) => { if (o.d !== 'oveja') o.z = o.meta + 26 + i * 0.2; });
  }

  /* ---------- conducir ---------- */
  /* Empieza un tramo a mano. `o`: {dura, hueco (separación entre obstáculos), alFrenar(n), alAcabar(n)} */
  function conducir(o) {
    juego = { ...o, t: 0, frenazos: 0, lista: [], sig: 34, ult: 0 }; carril = 0; especiales = [];
  }
  function cambiarCarril(a) { if (juego) carril = a === undefined ? (carril ? 0 : -1) : a; }
  function parar() { juego = null; carril = 0; }
  function moverJuego(dt, v) {
    const j = juego; j.t += dt;
    j.sig -= dt * v * 0.8;
    if (j.sig <= 0 && j.t < j.dura - 1.6) {
      // casi siempre en el carril en el que vas, para que no valga quedarse quieto
      const x = Math.random() < 0.72 ? carril : -1 - carril, r = Math.random();
      // al cambiar de carril hace falta más sitio para pasar entre los dos
      const extra = x !== j.ult ? 6 : 0; j.ult = x;
      j.lista.push({ x, z: 44 + extra, camion: r < 0.24, furgo: r > 0.8, d: r > 0.62 && r < 0.72 ? 'colchon' : '', color: elige(COLORES), visto: false });
      j.sig = j.hueco * rnd(0.9, 1.25) + extra;
    }
    for (const c of j.lista) {
      c.z -= dt * v * 0.8;
      if (!c.visto && c.z < 1.9) {
        c.visto = true;
        if (Math.abs(c.x - yo) < 0.55) { j.frenazos++; golpe = 0.7; c.z = 2.1; c.huye = true; if (j.alFrenar) j.alFrenar(j.frenazos); }
      }
      if (c.huye) c.z += dt * (v * 0.8 + 26);
    }
    j.lista = j.lista.filter(c => c.z > 0.9 && c.z < 60);
    if (j.t > j.dura) { const n = j.frenazos, f = j.alAcabar; parar(); f(n); }
  }

  function bucle(ts) {
    const dt = Math.min((ts - ultimo) / 1000, 0.05); ultimo = ts;
    if (!document.hidden) {
      const paso = quieto ? 0 : dt;
      t += paso;
      const meta = estado.suelo > 200 ? estado.suelo : H;
      suelo = quieto ? meta : lerp(suelo, meta, Math.min(1, dt * 9));
      mover(paso);
      if (quieto) for (const o of especiales) o.z = o.meta;
      pintar();
    }
    requestAnimationFrame(bucle);
  }

  function mover(dt) {
    const lento = estado.suceso && especiales.length > 0;
    golpe = Math.max(0, golpe - dt);
    ritmo = lerp(ritmo, golpe > 0 ? 0.35 : juego ? 1.15 : lento ? 0.16 : estado.ritmo, Math.min(1, dt * (golpe > 0 ? 9 : 2.6)));
    yo = lerp(yo, carril, Math.min(1, dt * 11));
    const v = ritmo * 26;
    viaje += dt * v;
    if (juego) moverJuego(dt, v);
    curva = Math.sin(viaje * 0.011) * 0.55 + Math.sin(viaje * 0.0043 + 2) * 0.45;
    aguja = lerp(aguja, ritmo, Math.min(1, dt * 3));
    limpia += dt * (estado.cielo === 'lluvia' ? 3.4 : 0);
    for (const c of coches) {
      if (c.de) { c.z -= dt * (v + 14); if (c.z < 0.9) { Object.assign(c, nuevoCoche(c.i)); c.z = LEJOS + rnd(0, 25); } continue; }
      if (c.x === 0) { c.z += Math.sin(t * 0.35 + c.i * 2) * dt * 0.9 + (ritmo > 1 ? -dt * 2 : 0); c.z = topar(c.z, 6 + c.i * 8, 10.5 + c.i * 8); continue; }
      c.z += dt * c.v;
      const delante = coches.find(o => o !== c && o.x === -1 && o.z > c.z && o.z - c.z < 5);
      if (delante) c.z = Math.min(c.z, delante.z - 4.9);
      if (c.z > LEJOS) { Object.assign(c, nuevoCoche(c.i)); c.z = rnd(-14, 0); }
    }
    for (const o of lado) { o.z -= dt * v; if (o.z < 0.7) Object.assign(o, nuevoLado(o.z + LEJOS)); }
    for (const o of especiales) { o.z = lerp(o.z, o.meta, Math.min(1, dt * 2.4)); if (o.pasea) { o.x += dt * o.pasea; if (o.x > 2) o.x = -2; } }
    if (estado.cielo === 'lluvia') while (gotas.length < 90) gotas.push({ x: rnd(-0.1, 1.2), y: rnd(-0.6, 0.9), l: rnd(8, 20), v: rnd(1.1, 1.9) });
    else gotas.length = 0;
    for (const g of gotas) { g.y += dt * g.v; g.x -= dt * 0.16; if (g.y > 1) { g.y = rnd(-0.3, 0); g.x = rnd(-0.1, 1.2); } }
  }

  /* ---------- proyección ---------- */
  function geo() {
    const arriba = estado.arriba || 0;
    hor = arriba + (suelo - arriba) * (suelo < 420 ? 0.36 : 0.42); cx = W * 0.5 + (golpe > 0 ? Math.sin(t * 70) * golpe * 7 : 0);
    U = Math.min(W * 0.74, (suelo - hor) * 2);
  }
  const Y = z => hor + (suelo - hor) * 1.06 / z;
  const X = (x, z) => cx + (x - yo) * U / z + (via() ? 0 : curva * W * 0.2 * Math.pow(1 - 1 / z, 3));
  const via = () => estado.via === 'calle';
  const Zs = [1, 1.15, 1.35, 1.6, 2, 2.5, 3.2, 4.2, 5.6, 7.5, 10, 14, 20, 30, 46, 70];

  function banda(x0, x1, color) {
    ctx.fillStyle = color; ctx.beginPath();
    Zs.forEach((z, i) => ctx[i ? 'lineTo' : 'moveTo'](X(x0, z), Y(z)));
    for (let i = Zs.length - 1; i >= 0; i--) ctx.lineTo(X(x1, Zs[i]), Y(Zs[i]));
    ctx.closePath(); ctx.fill();
  }
  function trozo(x0, x1, z0, z1, color) {
    z0 = Math.max(1, z0); if (z1 <= z0) return;
    ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(X(x0, z0), Y(z0)); ctx.lineTo(X(x1, z0), Y(z0)); ctx.lineTo(X(x1, z1), Y(z1)); ctx.lineTo(X(x0, z1), Y(z1));
    ctx.closePath(); ctx.fill();
  }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))) : ctx.rect(x, y, w, h); }
  function caja(x, y, w, h, r, color) { ctx.fillStyle = color; rr(x, y, w, h, r); ctx.fill(); }
  function elipse(x, y, a, b, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, 7); ctx.fill(); }
  function halo(x, y, r, color, alfa) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const c = hex(color).join(',');
    g.addColorStop(0, `rgba(${c},${alfa})`); g.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  /* ---------- fondo ---------- */
  function cielo() {
    const g = ctx.createLinearGradient(0, 0, 0, hor);
    [0, 0.42, 0.8, 1].forEach((p, i) => g.addColorStop(p, pal.cielo[i]));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, hor + 2);
    if (estado.momento === 'noche' && estado.cielo === 'despejado') {
      for (let i = 0; i < 70; i++) {
        const x = ((i * 7919) % 1000) / 1000 * W, y = ((i * 6101) % 1000) / 1000 * hor * 0.85;
        ctx.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(t * 0.8 + i)); ctx.fillStyle = '#fff'; ctx.fillRect(x, y, i % 7 ? 1.2 : 2, i % 7 ? 1.2 : 2);
      }
      ctx.globalAlpha = 1;
    }
    if (estado.cielo === 'despejado') {
      const r = topar(W * 0.05, 15, 34), px = curva * -W * 0.05;
      if (estado.momento === 'noche') { halo(W * 0.76 + px, hor * 0.5, r * 4, '#dfe6f2', 0.3); elipse(W * 0.76 + px, hor * 0.5, r * 0.8, r * 0.8, '#f1efe0'); elipse(W * 0.76 + px + r * 0.32, hor * 0.5 - r * 0.12, r * 0.68, r * 0.68, pal.cielo[1]); }
      else {
        // por la mañana sale por el este (Madrid) y por la tarde se pone por el oeste (Talavera): siempre de cara
        const bajo = estado.momento === 'amanecer' || estado.momento === 'atardecer';
        const y = hor * (bajo ? 0.86 : 0.55), x = W * 0.64 + px;
        halo(x, y, r * 7, bajo ? '#ffd9a0' : '#fff6da', bajo ? 0.75 : 0.5); elipse(x, y, r, r, bajo ? '#fff0c4' : '#fffdf0');
      }
    }
    nubes();
  }
  function nubes() {
    const n = estado.cielo === 'despejado' ? 3 : 7;
    ctx.fillStyle = estado.momento === 'noche' ? '#2a3a52' : estado.momento === 'atardecer' ? '#e79a86' : estado.cielo === 'despejado' ? '#fff6e6' : '#dfe3e4';
    ctx.globalAlpha = estado.cielo === 'despejado' ? 0.5 : 0.42;
    for (let i = 0; i < n; i++) {
      const w = W * (0.2 + (i * 37 % 10) / 50), x = ((i * 0.29 + t * 0.004 * (1 + i % 3)) % 1.4 - 0.2) * W, y = hor * (0.3 + (i * 53 % 10) / 24), h = w * 0.11;
      rr(x, y, w, h, h); ctx.fill(); rr(x + w * 0.2, y - h * 0.75, w * 0.45, h * 1.4, h); ctx.fill(); rr(x + w * 0.46, y - h * 0.4, w * 0.3, h, h); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function sierras() {
    const alto = hor * 0.2, px = -curva * W * 0.12;
    const cresta = (k, x) => Math.abs(Math.sin(x * 0.9 + k)) * 0.5 + Math.abs(Math.sin(x * 2.3 + k * 2)) * 0.3 + Math.abs(Math.sin(x * 5.1 + k)) * 0.14;
    const u = Math.max(W, 420) / 4.2;
    for (const [k, col, h, mueve] of [[1.3, pal.lejos, 1, 0.5], [4.1, pal.cerca, 0.52, 1]]) {
      const y = x => hor - alto * h * (0.25 + cresta(k, (x - px * mueve) / u + 5));
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, hor + 3);
      for (let x = 0; x <= W + 5; x += 5) ctx.lineTo(x, y(x));
      ctx.lineTo(W, hor + 3); ctx.closePath(); ctx.fill();
      if (h === 1 && urbano() < 0.75) {
        // Gredos: nieve en lo alto
        const corte = hor - alto * (estado.nieve ? 0.62 : 0.86);
        ctx.save(); ctx.clip(); ctx.fillStyle = estado.momento === 'noche' ? '#4a5a74' : estado.momento === 'atardecer' ? '#e8b3ad' : '#f4f3f0';
        ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.moveTo(0, 0);
        for (let x = 0; x <= W + 8; x += 8) ctx.lineTo(x, corte + Math.sin(x * 0.21) * 4 + Math.sin(x * 0.083) * 5);
        ctx.lineTo(W, 0); ctx.closePath(); ctx.fill(); ctx.restore(); ctx.globalAlpha = 1;
      }
    }
  }

  /* Al fondo, Madrid (cuatro torres y edificios) o Talavera (basílica, torre y puente) */
  function destino() {
    const ida = estado.fase === 'ida', a = estado.avance;
    const cercania = topar((a - 0.4) / 0.6, 0, 1);
    if (cercania <= 0) return;
    const osc = estado.momento === 'noche' || estado.momento === 'atardecer';
    const col = mezcla(pal.cerca, estado.momento === 'noche' ? '#0a111d' : '#2f3b4a', 0.55), luz = osc || estado.momento === 'amanecer' ? '#ffd27a' : '#dfe9ee';
    ctx.globalAlpha = 0.35 + 0.65 * cercania;
    const esc = hor * (0.16 + 0.26 * cercania), px = curva * W * 0.2;
    const bloque = (x, w, h, tapa) => {
      const X0 = cx + px + x * esc, Hh = h * esc, Ww = w * esc;
      ctx.fillStyle = col; ctx.fillRect(X0, hor - Hh, Ww, Hh + 2);
      if (tapa) tapa(X0, hor - Hh, Ww);
      ctx.fillStyle = luz; const p = Math.max(4, esc * 0.075);
      for (let y = hor - Hh + p * 0.6, f = 0; y < hor - p; y += p, f++) for (let i = 0; i < Math.floor(Ww / p); i++) if ((i * 7 + f * 5 + Math.round(x * 10)) % 6 < (osc ? 3 : 1)) ctx.fillRect(X0 + p * 0.3 + i * p, y, p * 0.4, p * 0.45);
    };
    if (ida) {
      for (let i = -9; i < 9; i++) bloque(i * 0.33 + 0.02, 0.29, 0.22 + ((i * i * 7 + 90 + i) % 9) / 28);
      bloque(0.5, 0.17, 1.02, (x, y, w) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y + 1); ctx.lineTo(x + w * 0.5, y - w * 0.5); ctx.lineTo(x + w, y + 1); ctx.fill(); });
      bloque(0.76, 0.15, 1.08); bloque(1.0, 0.18, 0.98, (x, y, w) => { ctx.fillStyle = col; ctx.fillRect(x + w * 0.1, y - w * 0.3, w * 0.12, w * 0.3); ctx.fillRect(x + w * 0.78, y - w * 0.3, w * 0.12, w * 0.3); });
      bloque(1.27, 0.15, 1.0, (x, y, w) => { elipse(x + w / 2, y, w / 2, w * 0.35, col); });
    } else {
      for (let i = -7; i < 8; i++) bloque(i * 0.36, 0.32, 0.14 + ((i * i * 5 + 40 + i) % 7) / 42);
      bloque(-0.72, 0.34, 0.36, (x, y, w) => { elipse(x + w / 2, y, w * 0.42, w * 0.46, col); ctx.fillRect(x + w * 0.46, y - w * 0.75, w * 0.08, w * 0.4); });
      bloque(0.42, 0.13, 0.68, (x, y, w) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - w * 0.1, y + 1); ctx.lineTo(x + w * 0.5, y - w * 1.2); ctx.lineTo(x + w * 1.1, y + 1); ctx.fill(); });
      // el puente de los tirantes
      const bx = cx + px + 1.45 * esc, bh = esc * 0.85; ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, esc * 0.012);
      ctx.beginPath(); for (let i = 1; i < 9; i++) { ctx.moveTo(bx, hor - bh * (1 - i * 0.03)); ctx.lineTo(bx - i * esc * 0.1, hor - esc * 0.06); } ctx.stroke();
      ctx.lineWidth = Math.max(2, esc * 0.05); ctx.beginPath(); ctx.moveTo(bx + esc * 0.1, hor); ctx.lineTo(bx, hor - bh); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function terreno() {
    const g = ctx.createLinearGradient(0, hor, 0, suelo);
    g.addColorStop(0, pal.campo[0]); g.addColorStop(1, pal.campo[1]);
    ctx.fillStyle = g; ctx.fillRect(0, hor, W, H - hor);
    // franjas que pasan: dan la sensación de velocidad
    const f = viaje % 12;
    ctx.fillStyle = '#00000012';
    for (let z = LEJOS; z > -12; z -= 12) { const a = Math.max(1, z - f), b = Math.max(1, z - f + 6); if (b > a) ctx.fillRect(0, Y(b), W, Y(a) - Y(b)); }
  }

  /* Calle de Talavera (casas bajas con azulejo) o de Madrid (bloques con balcones y toldos) */
  function calle() {
    const as = ctx.createLinearGradient(0, hor, 0, suelo);
    as.addColorStop(0, pal.asfalto[0]); as.addColorStop(1, pal.asfalto[1]);
    const acera = mezcla('#c8c2b6', '#141c28', estado.momento === 'noche' ? 0.68 : estado.momento === 'atardecer' ? 0.35 : 0.05);
    banda(-6, 6, acera); banda(-1.95, 1.55, as);
    banda(-2.02, -1.95, mezcla(acera, '#000000', 0.3)); banda(1.55, 1.62, mezcla(acera, '#000000', 0.3));
    const f = viaje % 5;
    for (let z = 65; z > -5; z -= 5) trozo(-0.525, -0.475, z - f, z - f + 2, '#f3f3ec');
    // paso de peatones
    const p = 48 - (viaje % 48);
    if (p > 0.2) for (let i = 0; i < 7; i++) trozo(-1.75 + i * 0.47, -1.5 + i * 0.47, p, p + 1.6, '#f3f3ec');
    if (estado.cielo === 'lluvia') { ctx.globalAlpha = 0.16; banda(-1.6, 1.2, pal.cielo[3]); ctx.globalAlpha = 1; }
    const largo = 5, g = viaje % largo, n = Math.floor(viaje / largo);
    for (let i = 13; i >= 0; i--) for (const s of [-1, 1]) fachada(s, i * largo - g, largo, (i + n) * 2 + (s > 0 ? 1 : 0));
    for (let i = 13; i >= 0; i--) for (const s of [-1, 1]) mobiliario(s, i * largo - g + 2.5, (i + n) * 2 + (s > 0 ? 1 : 0));
  }
  function fachada(s, z0, largo, id) {
    const z1 = z0 + largo, a = Math.max(1.02, z0); if (z1 <= a) return;
    const madrid = urbano() > 0.5, k = (id * 7919 % 97) / 97, x = s > 0 ? 2.5 : -2.9;
    const osc = c => mezcla(mezcla(c, '#0c1420', estado.momento === 'noche' ? 0.68 : estado.momento === 'atardecer' ? 0.32 : 0), pal.cielo[3], topar(z0 / 130, 0, 0.45));
    const pisos = madrid ? 4 + Math.floor(k * 3) : 2 + Math.floor(k * 2), alto = 0.55 + pisos * 0.52;
    const muro = osc((madrid ? ['#b96f4f', '#d2b48c', '#c98d6b', '#cfc4b2', '#a9684c'] : ['#f4efe3', '#efe0c0', '#f4efe3', '#d9a784', '#e9e2d2'])[Math.floor(k * 5)]);
    const pared = (za, zb, h0, h1, c) => {
      za = Math.max(1.02, za); if (zb <= za) return;
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(X(x, za), Y(za) - U / za * h0); ctx.lineTo(X(x, zb), Y(zb) - U / zb * h0); ctx.lineTo(X(x, zb), Y(zb) - U / zb * h1); ctx.lineTo(X(x, za), Y(za) - U / za * h1); ctx.fill();
    };
    // frente que se ve al fondo cuando el de delante es más bajo
    const sf = U / a; ctx.fillStyle = mezcla(muro, '#101820', 0.18); if (z0 > 1.02) ctx.fillRect(s > 0 ? X(x, a) : X(x, a) - sf * 3, Y(a) - sf * alto, sf * 3, sf * alto);
    pared(z0, z1, 0, alto, muro); pared(z0, z1, alto, alto + 0.07, osc(madrid ? '#7d6a5c' : '#b5623f'));
    const noche = pal.luz > 0.5;
    if (madrid) pared(z0, z1, 0, 0.5, osc(['#3f4a52', '#6b4a38', '#2f5d50'][id % 3]));
    else { pared(z0, z1, 0, 0.2, osc('#2f62a0')); pared(z0, z1, 0.2, 0.23, osc('#e3b23c')); } // zócalo de azulejo
    if (z0 > 42) return;
    for (let i = 0; i < 3; i++) {
      const w0 = z0 + 0.5 + i * 1.5, w1 = w0 + 0.8;
      // bajos: puerta o escaparate con toldo
      if (madrid || i === 1) pared(w0, w1 + 0.2, 0, 0.4, noche && id % 3 ? '#ffd88a' : osc('#33424d'));
      if (madrid && i !== id % 3) pared(w0 - 0.15, w1 + 0.35, 0.4, 0.5, osc(['#c23b22', '#2f7a55', '#d9a02b', '#1c5fae'][(id + i) % 4]));
      for (let f = 0; f < pisos; f++) {
        const h = 0.66 + f * 0.52, luz = noche && (id * 3 + i * 5 + f * 7) % 5 < 2;
        pared(w0, w1, h, h + 0.32, luz ? '#ffd27a' : osc('#455663'));
        if ((id + i + f) % 3 === 0) pared(w0 - 0.08, w1 + 0.08, h + 0.2, h + 0.36, osc(madrid ? '#2f7a55' : '#8a5a3b'));
        pared(w0 - 0.12, w1 + 0.12, h - 0.03, h + 0.09, osc('#2c353c'));
      }
    }
  }
  function mobiliario(s, z, id) {
    if (z < 1.25) return;
    const u = U / z, x = X(s > 0 ? 1.8 : -2.2, z), y = Y(z), osc = c => mezcla(c, '#0c1420', estado.momento === 'noche' ? 0.6 : 0);
    if (id % 3 === 0) pintarLado({ tipo: 'farola', x: s > 0 ? 1.8 : -2.2, z, k: 0.5, s });
    else if (id % 3 === 1) { ctx.fillStyle = osc('#5a4632'); ctx.fillRect(x - u * 0.03, y - u * 0.7, u * 0.06, u * 0.7); elipse(x, y - u * 0.95, u * 0.33, u * 0.36, pal.arbol); elipse(x - u * 0.1, y - u * 1.08, u * 0.17, u * 0.15, mezcla(pal.arbol, pal.cielo[2], 0.18)); }
    else if (id % 4 === 0) { caja(x - u * 0.2, y - u * 0.36, u * 0.4, u * 0.34, u * 0.03, osc(id % 8 ? '#3f7a4a' : '#d9a02b')); ctx.fillStyle = osc('#2c353c'); ctx.fillRect(x - u * 0.22, y - u * 0.4, u * 0.44, u * 0.06); }
    // aparcados a los dos lados
    if (z > 1.6) for (const d of [0, 2.5]) if ((id + d) % 7 > 0.6) vehiculo({ x: s > 0 ? 1.2 : -1.62, z: z + 0.3 - d + 1.2, color: COLORES[(id * 3 + d * 2) % 8], furgo: id % 5 === 0, quieto: true });
  }

  function carretera() {
    if (via()) { calle(); return; }
    // calzada contraria, mediana y la nuestra
    const as = ctx.createLinearGradient(0, hor, 0, suelo);
    as.addColorStop(0, pal.asfalto[0]); as.addColorStop(1, pal.asfalto[1]);
    banda(-5.2, -2.6, as);
    banda(-2.6, -1.75, mezcla(pal.campo[1], '#6b5a3a', 0.35));
    banda(-1.75, 1.1, as);
    banda(-1.52, -1.47, '#f3f3ec'); banda(0.5, 0.55, '#f3f3ec');
    banda(-2.8, -2.75, '#d9dad4'); banda(-5.0, -4.95, '#d9dad4');
    const f = viaje % 6;
    for (let z = 66; z > -6; z -= 6) { trozo(-0.525, -0.475, z - f, z - f + 2.4, '#f3f3ec'); trozo(-3.9, -3.85, z - f, z - f + 2.4, '#d9dad4'); }
    // brillo del asfalto mojado o del sol de cara
    if (estado.cielo === 'lluvia') { ctx.globalAlpha = 0.16; banda(-1.45, 0.5, pal.cielo[3]); ctx.globalAlpha = 1; }
    barrera(-1.68); barrera(1.18); adelfas();
  }
  function barrera(x) {
    const f = viaje % 3;
    for (let z = 45; z > -3; z -= 3) {
      const q = z - f; if (q < 1.05) continue;
      const s = U / q; ctx.fillStyle = '#737b80'; ctx.fillRect(X(x, q) - s * 0.012, Y(q) - s * 0.19, Math.max(1, s * 0.025), s * 0.19);
    }
    for (const [h0, h1, c] of [[0.2, 0.11, '#aeb5b8'], [0.165, 0.145, '#7f888d']]) {
      ctx.fillStyle = estado.momento === 'noche' ? mezcla(c, '#1a222c', 0.55) : c; ctx.beginPath();
      Zs.forEach((z, i) => ctx[i ? 'lineTo' : 'moveTo'](X(x, z), Y(z) - U / z * h0));
      for (let i = Zs.length - 1; i >= 0; i--) ctx.lineTo(X(x, Zs[i]), Y(Zs[i]) - U / Zs[i] * h1);
      ctx.closePath(); ctx.fill();
    }
  }
  function adelfas() {
    const f = viaje % 2.6, n = Math.floor(viaje / 2.6);
    for (let i = 20; i > 0; i--) {
      const z = i * 2.6 - f; if (z < 1.3) continue;
      const s = U / z, id = i + n, x = X(-2.15, z), y = Y(z), h = s * (0.26 + (id * 7 % 5) * 0.03);
      elipse(x, y - h * 0.45, s * 0.3, h * 0.6, pal.arbol);
      if (z < 16) for (let k = 0; k < 6; k++) elipse(x + Math.sin(id * 3 + k * 2.1) * s * 0.21, y - h * (0.35 + ((k * 5 + id) % 6) * 0.1), s * 0.024, s * 0.024, id % 3 ? '#e58fa6' : '#f6efe6');
    }
  }

  /* ---------- lo que hay a los lados ---------- */
  function pintarLado(o) {
    const s = U / o.z, x = X(o.x, o.z), y = Y(o.z), k = o.k, noche = pal.luz > 0.5;
    if (x < -s * 3 || x > W + s * 3) return;
    const osc = c => mezcla(c, '#0c1420', estado.momento === 'noche' ? 0.72 : estado.momento === 'atardecer' ? 0.35 : 0);
    if (o.tipo === 'encina' || o.tipo === 'arbol') {
      const h = s * (0.75 + k * 0.45); elipse(x, y, s * 0.42, s * 0.05, '#00000026');
      ctx.fillStyle = osc('#5a4632'); ctx.fillRect(x - s * 0.04, y - h * 0.45, s * 0.08, h * 0.45);
      elipse(x, y - h * 0.68, s * 0.44, h * 0.34, pal.arbol); elipse(x - s * 0.18, y - h * 0.6, s * 0.28, h * 0.24, pal.arbol);
      elipse(x - s * 0.1, y - h * 0.79, s * 0.24, h * 0.15, mezcla(pal.arbol, pal.cielo[2], 0.18));
    } else if (o.tipo === 'olivo') {
      const h = s * 0.5; elipse(x, y, s * 0.26, s * 0.035, '#00000022');
      ctx.fillStyle = osc('#6b5a45'); ctx.fillRect(x - s * 0.03, y - h * 0.5, s * 0.06, h * 0.5);
      elipse(x, y - h * 0.7, s * 0.26, h * 0.33, mezcla(pal.arbol, osc('#a9b190'), 0.42)); elipse(x + s * 0.08, y - h * 0.82, s * 0.14, h * 0.17, mezcla(pal.arbol, osc('#c5cbae'), 0.55));
    } else if (o.tipo === 'poste') {
      ctx.fillStyle = osc('#6d5a47'); ctx.fillRect(x - s * 0.02, y - s * 1.7, s * 0.045, s * 1.7); ctx.fillRect(x - s * 0.2, y - s * 1.6, s * 0.4, s * 0.04);
    } else if (o.tipo === 'farola') {
      const d = o.s > 0 ? -1 : 1; ctx.fillStyle = osc('#7e878d'); ctx.fillRect(x - s * 0.015, y - s * 1.75, s * 0.035, s * 1.75);
      ctx.fillRect(d > 0 ? x : x - s * 0.35, y - s * 1.75, s * 0.35, s * 0.03); caja(x + d * s * 0.35 - s * 0.07, y - s * 1.76, s * 0.14, s * 0.045, 2, noche ? '#ffe3a1' : '#a9b2b8');
      if (noche && o.z > 1.5) halo(x + d * s * 0.35, y - s * 1.7, s * 0.55, '#ffd27a', 0.4);
    } else if (o.tipo === 'casa') {
      const w = s * (0.9 + k * 0.4), h = s * 0.5; ctx.fillStyle = osc('#f1ebdc'); ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.fillStyle = osc('#3f6fa3'); ctx.fillRect(x - w / 2, y - h * 0.2, w, h * 0.2); // zócalo azul manchego
      ctx.fillStyle = osc('#b5623f'); ctx.beginPath(); ctx.moveTo(x - w * 0.56, y - h); ctx.lineTo(x - w * 0.38, y - h * 1.45); ctx.lineTo(x + w * 0.38, y - h * 1.45); ctx.lineTo(x + w * 0.56, y - h); ctx.fill();
      ctx.fillStyle = noche ? '#ffd27a' : '#4d5a63'; ctx.fillRect(x - w * 0.3, y - h * 0.75, w * 0.14, h * 0.32); ctx.fillRect(x + w * 0.16, y - h * 0.75, w * 0.14, h * 0.32);
      ctx.fillStyle = osc('#6d4a32'); ctx.fillRect(x - w * 0.07, y - h * 0.6, w * 0.14, h * 0.6);
    } else if (o.tipo === 'silo') {
      ctx.fillStyle = osc('#c9ccc8'); for (let i = 0; i < 3; i++) { ctx.fillRect(x + i * s * 0.32, y - s * 1.2, s * 0.29, s * 1.2); elipse(x + i * s * 0.32 + s * 0.145, y - s * 1.2, s * 0.145, s * 0.1, osc('#b4b8b6')); ctx.fillStyle = osc('#c9ccc8'); }
    } else if (o.tipo === 'molino') {
      const h = s * 0.85, c = osc('#f4f0e4'); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - s * 0.24, y); ctx.lineTo(x - s * 0.18, y - h); ctx.lineTo(x + s * 0.18, y - h); ctx.lineTo(x + s * 0.24, y); ctx.fill();
      ctx.fillStyle = osc('#454f57'); ctx.beginPath(); ctx.moveTo(x - s * 0.21, y - h); ctx.lineTo(x, y - h * 1.3); ctx.lineTo(x + s * 0.21, y - h); ctx.fill();
      ctx.save(); ctx.translate(x, y - h * 1.02); ctx.rotate(t * 0.4 + k * 6); ctx.strokeStyle = osc('#6d5a47'); ctx.lineWidth = Math.max(1, s * 0.03);
      for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.62); ctx.stroke(); ctx.fillStyle = osc('#e8dfca'); ctx.fillRect(s * 0.01, -s * 0.6, s * 0.12, s * 0.42); } ctx.restore();
    } else if (o.tipo === 'paca') {
      for (let i = 0; i < 2; i++) { elipse(x + i * s * 0.4, y - s * 0.17, s * 0.18, s * 0.18, osc('#d3b05a')); elipse(x + i * s * 0.4, y - s * 0.17, s * 0.1, s * 0.1, osc('#b8954a')); }
    } else if (o.tipo === 'nave') {
      const w = s * 2, h = s * 0.8; ctx.fillStyle = osc(k < 0.5 ? '#b9c1c4' : '#a8b7ae'); ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.fillStyle = osc(['#c9452f', '#2f6b8f', '#d9a02b'][Math.floor(k * 3)]); ctx.fillRect(x - w / 2, y - h, w, h * 0.22);
      ctx.fillStyle = osc('#6a747a'); ctx.fillRect(x - w * 0.3, y - h * 0.55, w * 0.22, h * 0.55); ctx.fillRect(x + w * 0.08, y - h * 0.55, w * 0.22, h * 0.55);
      if (s > 34) { ctx.fillStyle = '#fff'; ctx.font = `800 ${h * 0.15}px "Baloo 2", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(['MUEBLES PACO', 'TODO A CIEN', 'AZULEJOS GIL', 'PINTURAS SOL'][Math.floor(k * 4)], x, y - h * 0.88); }
    } else if (o.tipo === 'edificio') {
      const w = s * 1.4, h = s * (1.6 + k * 1.6); ctx.fillStyle = osc(['#b96f4f', '#c9b596', '#a98570', '#d2c8b8'][Math.floor(k * 4)]); ctx.fillRect(x - w / 2, y - h, w, h);
      const fil = Math.round(h / (s * 0.34)), a = w / 5;
      for (let f = 0; f < fil; f++) for (let i = 0; i < 4; i++) {
        const luz = noche && (i * 5 + f * 3 + Math.floor(k * 20)) % 5 < 2;
        ctx.fillStyle = luz ? '#ffd27a' : osc('#4f5e69'); ctx.fillRect(x - w / 2 + a * 0.45 + i * a * 1.1, y - h + s * 0.1 + f * s * 0.34, a * 0.72, s * 0.17);
        // toldos verdes, como debe ser
        if ((i + f * 2 + Math.floor(k * 9)) % 4 === 0) { ctx.fillStyle = osc('#2f7a55'); ctx.fillRect(x - w / 2 + a * 0.38 + i * a * 1.1, y - h + s * 0.08 + f * s * 0.34, a * 0.86, s * 0.08); }
      }
    }
  }

  function kmActual() { return estado.fase === 'ida' ? Math.round(117 * (1 - estado.avance)) : Math.round(117 * estado.avance); }

  /* Carteles azules de autovía con el siguiente pueblo y su distancia */
  const zCartel = () => 95 - (viaje % 95), zMojon = () => 40 - (viaje % 40);
  function cartel() {
    const z = zCartel();
    if (z > 1.1 && z < 60) {
      const s = U / z, x = X(1.75, z), y = Y(z), w = s * 1.5, h = s * 0.72, alto = s * 1.1;
      const km = kmActual(), ida = estado.fase === 'ida';
      const sig = ida ? PUEBLOS.filter(p => p.km < km) : PUEBLOS.filter(p => p.km > km).reverse();
      const fin = ida ? PUEBLOS[PUEBLOS.length - 1] : PUEBLOS[0], filas = sig.length > 1 ? [sig[0], fin] : [fin];
      ctx.fillStyle = '#8b9398'; ctx.fillRect(x - w * 0.32, y - alto, s * 0.05, alto); ctx.fillRect(x + w * 0.28, y - alto, s * 0.05, alto);
      caja(x - w / 2, y - alto - h * 0.55, w, h, s * 0.05, '#f4f6f4'); caja(x - w / 2 + s * 0.025, y - alto - h * 0.55 + s * 0.025, w - s * 0.05, h - s * 0.05, s * 0.04, estado.momento === 'noche' ? '#1d4f8c' : '#1c5fae');
      if (s > 20) {
        ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle';
        filas.forEach((p, i) => {
          const yy = y - alto - h * 0.05 + (filas.length > 1 ? (i - 0.5) * h * 0.4 : 0);
          ctx.font = `700 ${s * 0.17}px "Nunito Sans", sans-serif`; ctx.textAlign = 'left'; ctx.fillText(p.n, x - w * 0.44, yy, w * 0.62);
          ctx.textAlign = 'right'; ctx.fillText(Math.max(1, Math.abs(km - p.km)), x + w * 0.44, yy);
        });
      }
    }
  }
  function mojon() {
    const z2 = zMojon();
    if (z2 > 1.1) {
      const s = U / z2, x = X(1.4, z2), y = Y(z2);
      ctx.fillStyle = '#8b9398'; ctx.fillRect(x - s * 0.015, y - s * 0.3, s * 0.03, s * 0.3); caja(x - s * 0.15, y - s * 0.62, s * 0.3, s * 0.36, s * 0.03, '#1c5fae');
      if (s > 40) { ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 ${s * 0.1}px "Nunito Sans", sans-serif`; ctx.fillText('A-5', x, y - s * 0.53); ctx.font = `800 ${s * 0.15}px "Nunito Sans", sans-serif`; ctx.fillText(kmActual(), x, y - s * 0.38); }
    }
  }

  /* ---------- vehículos ---------- */
  function vehiculo(c) {
    if (c.z < 1.12 || c.z > LEJOS) return;
    const s = U / c.z, x = X(c.x, c.z), y = Y(c.z), luces = pal.luz > 0.25;
    const w = s * (c.camion ? 0.74 : c.furgo ? 0.64 : 0.6), h = s * (c.camion ? 0.98 : c.furgo ? 0.62 : 0.44);
    const base = estado.momento === 'noche' ? mezcla(c.color, '#0c1420', 0.6) : estado.momento === 'atardecer' ? mezcla(c.color, '#3a2438', 0.3) : c.color;
    elipse(x, y, w * 0.56, s * 0.05, '#00000045');
    ctx.fillStyle = '#15191e'; ctx.fillRect(x - w * 0.44, y - s * 0.12, w * 0.17, s * 0.13); ctx.fillRect(x + w * 0.27, y - s * 0.12, w * 0.17, s * 0.13);
    const y0 = y - s * 0.06;
    if (c.camion) {
      caja(x - w / 2, y0 - h, w, h * 0.92, s * 0.02, base);
      if (c.de) caja(x - w * 0.42, y0 - h * 0.66, w * 0.84, h * 0.28, s * 0.03, '#22303b');
      else {
        ctx.fillStyle = '#00000022'; ctx.fillRect(x - s * 0.006, y0 - h * 0.97, s * 0.012, h * 0.84);
        ctx.fillStyle = '#ffffff30'; ctx.fillRect(x - w * 0.44, y0 - h * 0.62, w * 0.88, h * 0.09);
        ctx.fillStyle = '#2a3036'; ctx.fillRect(x - w / 2, y0 - h * 0.12, w, h * 0.1);
        ctx.fillStyle = '#e8b32e'; ctx.fillRect(x - w * 0.18, y0 - h * 0.1, w * 0.36, h * 0.045);
      }
    } else {
      // techo y luna, y debajo la carrocería
      const cab = c.furgo ? 0.82 : 0.68;
      ctx.fillStyle = base; ctx.beginPath(); ctx.moveTo(x - w * 0.47, y0 - h * 0.5); ctx.lineTo(x - w * cab / 2, y0 - h * 0.96); ctx.quadraticCurveTo(x, y0 - h * 1.05, x + w * cab / 2, y0 - h * 0.96); ctx.lineTo(x + w * 0.47, y0 - h * 0.5); ctx.fill();
      ctx.fillStyle = estado.momento === 'noche' ? '#16222e' : '#2b3c4a'; ctx.beginPath(); ctx.moveTo(x - w * 0.4, y0 - h * 0.52); ctx.lineTo(x - w * cab * 0.43, y0 - h * 0.88); ctx.lineTo(x + w * cab * 0.43, y0 - h * 0.88); ctx.lineTo(x + w * 0.4, y0 - h * 0.52); ctx.fill();
      ctx.fillStyle = '#ffffff22'; ctx.beginPath(); ctx.moveTo(x - w * 0.26, y0 - h * 0.52); ctx.lineTo(x - w * 0.14, y0 - h * 0.88); ctx.lineTo(x - w * 0.02, y0 - h * 0.88); ctx.lineTo(x - w * 0.12, y0 - h * 0.52); ctx.fill();
      caja(x - w / 2, y0 - h * 0.56, w, h * 0.5, s * 0.05, base);
      ctx.fillStyle = '#0000002b'; ctx.fillRect(x - w * 0.47, y0 - h * 0.16, w * 0.94, h * 0.1);
      if (!c.de && s > 24) { ctx.fillStyle = '#f2f2ec'; ctx.fillRect(x - w * 0.15, y0 - h * 0.29, w * 0.3, h * 0.11); ctx.fillStyle = '#2459a8'; ctx.fillRect(x - w * 0.15, y0 - h * 0.29, w * 0.035, h * 0.11); }
      if (c.baca) { caja(x - w * 0.32, y0 - h * 1.3, w * 0.5, h * 0.3, s * 0.02, '#8a5a3b'); caja(x + w * 0.05, y0 - h * 1.24, w * 0.28, h * 0.24, s * 0.02, '#3f8f8a'); }
    }
    // luces
    const ly = y0 - h * (c.camion ? 0.15 : 0.42), lx = w * 0.4, lw = w * 0.12, lh = Math.max(1.4, s * 0.055);
    const freno = !c.de && !c.quieto && (estado.suceso || (Math.sin(t * 0.9 + (c.i || c.x) * 3) > 0.55));
    for (const d of [-1, 1]) {
      caja(x + d * lx - lw / 2, ly, lw, lh, s * 0.015, c.de ? '#fff3cf' : freno ? '#ff3b26' : '#b3271a');
      if ((luces && !c.quieto) || freno) halo(x + d * lx, ly + lh / 2, s * (c.de ? 0.42 : freno ? 0.26 : 0.15), c.de ? '#fff0c0' : '#ff3b26', c.de ? 0.55 : 0.5);
    }
  }

  function especial(o) {
    if (o.z < 1.2 || o.d === 'paloma') return;
    if (o.d === 'autobus') {
      const s = U / o.z, x = X(o.x, o.z), y = Y(o.z), w = s * 0.86, h = s * 1.12;
      elipse(x, y, w * 0.56, s * 0.05, '#00000045'); ctx.fillStyle = '#15191e'; ctx.fillRect(x - w * 0.42, y - s * 0.12, w * 0.16, s * 0.12); ctx.fillRect(x + w * 0.26, y - s * 0.12, w * 0.16, s * 0.12);
      caja(x - w / 2, y - h, w, h * 0.94, s * 0.07, '#2f8f6b'); caja(x - w * 0.42, y - h * 0.9, w * 0.84, h * 0.4, s * 0.04, '#cfe4ee'); caja(x - w / 2, y - h * 0.38, w, h * 0.08, 1, '#f0b429');
      [-0.27, 0, 0.27].forEach((d, i) => { const by = y - h * 0.58 + Math.abs(Math.sin(t * 7 + i * 2)) * -s * 0.04; elipse(x + d * w, by, s * 0.075, s * 0.08, ['#e0a884', '#8a5a3b', '#f0c4a0'][i]); elipse(x + d * w, by - s * 0.045, s * 0.078, s * 0.045, ['#4a2f20', '#1a1512', '#d9a02b'][i]); elipse(x + d * w, by + s * 0.035, s * 0.025, s * 0.02, '#7a2a20'); ctx.strokeStyle = ['#e0a884', '#8a5a3b', '#f0c4a0'][i]; ctx.lineWidth = Math.max(1.5, s * 0.03); ctx.beginPath(); ctx.moveTo(x + d * w + s * 0.08, by + s * 0.09); ctx.lineTo(x + d * w + s * 0.11, by - s * 0.05 - Math.abs(Math.sin(t * 9 + i)) * s * 0.06); ctx.stroke(); });
      for (const d of [-1, 1]) caja(x + d * w * 0.4 - s * 0.04, y - h * 0.24, s * 0.08, s * 0.08, 2, '#ff3b26'); return;
    }
    if (o.d === 'piano') {
      const s = U / o.z, x = X(o.x, o.z), y = Y(o.z), b = s * (1.25 + Math.sin(t * 0.9) * 0.12), a = Math.sin(t * 1.1) * 0.07;
      vehiculo({ x: 0.95, z: o.z + 0.4, color: '#e9edf0', camion: true, quieto: true });
      ctx.strokeStyle = '#39434b'; ctx.lineWidth = Math.max(1, s * 0.015); ctx.save(); ctx.translate(x, y - b); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, -s * 2.4); ctx.lineTo(0, -s * 0.55); ctx.lineTo(-s * 0.3, -s * 0.3); ctx.moveTo(0, -s * 0.55); ctx.lineTo(s * 0.3, -s * 0.3); ctx.stroke();
      caja(-s * 0.36, -s * 0.32, s * 0.72, s * 0.52, s * 0.03, '#2a1a14'); ctx.fillStyle = '#f7f3e8'; ctx.fillRect(-s * 0.33, -s * 0.06, s * 0.66, s * 0.08); ctx.fillStyle = '#14100e'; for (let i = 0; i < 12; i++) if (i % 7 !== 2 && i % 7 !== 6) ctx.fillRect(-s * 0.31 + i * s * 0.053, -s * 0.06, s * 0.025, s * 0.045); ctx.fillStyle = '#d9a02b'; ctx.fillRect(-s * 0.1, -s * 0.24, s * 0.2, s * 0.03); ctx.restore(); return;
    }
    if (o.d === 'gasolinera') {
      const s = U / o.z, x = X(o.x, o.z), y = Y(o.z); ctx.fillStyle = '#e9edf0'; for (const d of [-0.7, 0.75]) ctx.fillRect(x + d * s, y - s * 1.05, s * 0.07, s * 1.05);
      caja(x - s * 0.95, y - s * 1.35, s * 2, s * 0.32, s * 0.03, '#d23a2a'); ctx.fillStyle = '#fff'; ctx.fillRect(x - s * 0.95, y - s * 1.1, s * 2, s * 0.05); ctx.font = `800 ${s * 0.2}px "Baloo 2", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('GASÓLEO GIL', x + s * 0.03, y - s * 1.2);
      for (const d of [-0.28, 0.3]) { caja(x + d * s, y - s * 0.55, s * 0.26, s * 0.55, s * 0.03, '#f0b429'); ctx.fillStyle = '#22303b'; ctx.fillRect(x + d * s + s * 0.05, y - s * 0.48, s * 0.16, s * 0.13); }
      halo(x, y - s * 0.95, s * 0.9, '#fff3cf', 0.35); return;
    }
    if (o.d === 'rotonda') {
      const s = U / o.z, x = X(o.x, o.z), y = Y(o.z); elipse(x, y, s * 1.5, s * 0.2, '#e9e4d6'); elipse(x, y - s * 0.05, s * 1.42, s * 0.19, '#5d8a4a');
      // la tinaja de cerámica que preside toda rotonda de Talavera
      ctx.fillStyle = '#f7f3e8'; ctx.beginPath(); ctx.moveTo(x - s * 0.12, y - s * 0.08); ctx.bezierCurveTo(x - s * 0.5, y - s * 0.45, x - s * 0.36, y - s * 0.85, x - s * 0.15, y - s * 0.92); ctx.lineTo(x + s * 0.15, y - s * 0.92); ctx.bezierCurveTo(x + s * 0.36, y - s * 0.85, x + s * 0.5, y - s * 0.45, x + s * 0.12, y - s * 0.08); ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = '#2459a8'; ctx.fillRect(x - s, y - s * 0.78, s * 2, s * 0.06); ctx.fillRect(x - s, y - s * 0.3, s * 2, s * 0.06); ctx.fillStyle = '#e3b23c'; ctx.fillRect(x - s, y - s * 0.7, s * 2, s * 0.03); for (let i = -2; i < 3; i++) elipse(x + i * s * 0.17, y - s * 0.49, s * 0.055, s * 0.08, i % 2 ? '#e3b23c' : '#2459a8'); ctx.restore();
      [0, 1, 2].forEach(i => { const a = t * 0.35 + i * 2.1; vehiculo({ x: o.x + Math.cos(a) * 1.75, z: o.z - 0.25 - (Math.sin(a) + 1) * 0.3, color: COLORES[i * 2], i }); }); return;
    }
    if (o.d === 'coche' || o.d === 'camion') { vehiculo({ ...o, camion: o.d === 'camion' }); return; }
    const s = U / o.z, x = X(o.x, o.z), y = Y(o.z), n = estado.momento === 'noche' ? 0.45 : 0, c = q => mezcla(q, '#0c1420', n);
    elipse(x, y, s * 0.2, s * 0.025, '#00000035');
    if (o.d === 'triangulo') {
      ctx.strokeStyle = '#e2402f'; ctx.lineWidth = s * 0.07; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x - s * 0.2, y - s * 0.05); ctx.lineTo(x + s * 0.2, y - s * 0.05); ctx.lineTo(x, y - s * 0.4); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
    } else if (o.d === 'averia') {
      vehiculo({ x: o.x, z: o.z, color: '#4b6b8a', i: 1 }); for (let i = 0; i < 5; i++) { const q = (t * 0.4 + i / 5) % 1; elipse(x + Math.sin(i * 2 + t) * s * 0.1, y - s * (0.5 + q * 0.8), s * (0.07 + q * 0.14), s * (0.07 + q * 0.12), `rgba(235,238,240,${0.6 * (1 - q)})`); }
      const bx = x - s * 0.48; elipse(bx, y - s * 0.66, s * 0.075, s * 0.085, '#c98f6b'); caja(bx - s * 0.1, y - s * 0.57, s * 0.2, s * 0.3, s * 0.04, '#e8e23a'); ctx.fillStyle = '#c8ccd0'; ctx.fillRect(bx - s * 0.1, y - s * 0.45, s * 0.2, s * 0.035); ctx.fillStyle = '#2c3a4a'; ctx.fillRect(bx - s * 0.075, y - s * 0.28, s * 0.06, s * 0.28); ctx.fillRect(bx + s * 0.015, y - s * 0.28, s * 0.06, s * 0.28);
    } else if (o.d === 'cono') {
      ctx.fillStyle = '#c93f1d'; ctx.fillRect(x - s * 0.09, y - s * 0.03, s * 0.18, s * 0.03);
      ctx.fillStyle = '#f0622d'; ctx.beginPath(); ctx.moveTo(x - s * 0.065, y - s * 0.02); ctx.lineTo(x - s * 0.015, y - s * 0.28); ctx.lineTo(x + s * 0.015, y - s * 0.28); ctx.lineTo(x + s * 0.065, y - s * 0.02); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(x - s * 0.043, y - s * 0.16, s * 0.086, s * 0.055);
    } else if (o.d === 'valla') {
      for (const d of [-0.4, 0.4]) { ctx.fillStyle = '#7f888d'; ctx.fillRect(x + d * s, y - s * 0.6, s * 0.04, s * 0.6); }
      caja(x - s * 0.5, y - s * 0.72, s, s * 0.32, s * 0.03, '#f0b429');
      ctx.fillStyle = '#12202b'; for (let i = 0; i < 3; i++) { const q = x - s * 0.33 + i * s * 0.3; ctx.globalAlpha = (Math.floor(t * 3) % 3) === i ? 1 : 0.3; ctx.beginPath(); ctx.moveTo(q, y - s * 0.66); ctx.lineTo(q + s * 0.13, y - s * 0.56); ctx.lineTo(q, y - s * 0.46); ctx.fill(); } ctx.globalAlpha = 1;
    } else if (o.d === 'guardia') {
      vehiculo({ x: o.x, z: o.z, color: '#2f6b4a', furgo: true });
      const on = Math.floor(t * 5) % 2, h = y - s * 0.7; caja(x - s * 0.18, h, s * 0.36, s * 0.06, 2, '#17406f');
      halo(x + (on ? -1 : 1) * s * 0.12, h + s * 0.03, s * 0.5, '#4aa3ff', 0.75);
    } else if (o.d === 'tractor') {
      ctx.fillStyle = '#7d5a2c'; for (const d of [-1, 1]) { caja(x + d * s * 0.33 - s * 0.1, y - s * 0.46, s * 0.2, s * 0.48, s * 0.05, '#1c2126'); for (let i = 0; i < 5; i++) { ctx.fillStyle = '#39414a'; ctx.fillRect(x + d * s * 0.33 - s * 0.09, y - s * 0.42 + ((i * 0.09 + viaje * 0.1) % 0.44) * s, s * 0.18, s * 0.025); } }
      caja(x - s * 0.23, y - s * 0.52, s * 0.46, s * 0.36, s * 0.03, c('#c23b22')); caja(x - s * 0.24, y - s * 1.02, s * 0.48, s * 0.08, s * 0.03, c('#c23b22'));
      ctx.fillStyle = '#a9c4d2aa'; ctx.fillRect(x - s * 0.2, y - s * 0.94, s * 0.4, s * 0.42); elipse(x, y - s * 0.74, s * 0.09, s * 0.1, c('#b98560')); caja(x - s * 0.13, y - s * 0.87, s * 0.26, s * 0.07, s * 0.03, c('#d9c48a')); caja(x - s * 0.13, y - s * 0.65, s * 0.26, s * 0.14, s * 0.04, c('#3f6fa3'));
      const a = Math.sin(t * 6) * 0.05; elipse(x + s * 0.24, y - s * (0.8 + a), s * 0.04, s * 0.04, c('#b98560')); halo(x - s * 0.18, y - s * 1.08, s * 0.35, '#ffa826', Math.sin(t * 7) > 0 ? 0.8 : 0.15);
    } else if (o.d === 'oveja') {
      const b = Math.abs(Math.sin(t * 5 + o.k)) * s * 0.012; ctx.fillStyle = '#3b332c'; for (const d of [-0.09, -0.04, 0.05, 0.1]) ctx.fillRect(x + d * s, y - s * 0.1, s * 0.022, s * 0.1);
      elipse(x, y - s * 0.17 - b, s * 0.16, s * 0.1, c('#efe8d8')); elipse(x - s * 0.06, y - s * 0.22 - b, s * 0.08, s * 0.06, c('#fbf6ea')); elipse(x + s * 0.17, y - s * 0.2 - b, s * 0.05, s * 0.045, o.k % 5 ? '#4a4038' : '#1f1b18');
    } else if (o.d === 'perro') {
      const p = c('#c28a4e'); caja(x - s * 0.12, y - s * 0.18, s * 0.22, s * 0.11, s * 0.05, p); ctx.fillStyle = p; for (const d of [-0.1, -0.05, 0.03, 0.07]) ctx.fillRect(x + d * s, y - s * 0.09, s * 0.025, s * 0.09);
      elipse(x + s * 0.12, y - s * 0.22, s * 0.06, s * 0.055, p); elipse(x + s * 0.08, y - s * 0.24, s * 0.025, s * 0.05, '#7a5230'); elipse(x + s * 0.17, y - s * 0.21, s * 0.015, s * 0.013, '#1a1512'); elipse(x + s * 0.13, y - s * 0.235, s * 0.009, s * 0.009, '#1a1512');
      ctx.save(); ctx.translate(x - s * 0.11, y - s * 0.16); ctx.rotate(-0.7 + Math.sin(t * 12) * 0.35); caja(-s * 0.1, -s * 0.015, s * 0.1, s * 0.03, s * 0.015, p); ctx.restore();
    } else if (o.d === 'bolsa') {
      const b = Math.abs(Math.sin(t * 2.2)) * s * 0.18; ctx.save(); ctx.translate(x + Math.sin(t) * s * 0.12, y - s * 0.12 - b); ctx.rotate(Math.sin(t * 1.7) * 0.4); caja(-s * 0.08, -s * 0.08, s * 0.16, s * 0.17, s * 0.04, '#f6f6f2'); ctx.strokeStyle = '#f6f6f2'; ctx.lineWidth = Math.max(1, s * 0.015); ctx.beginPath(); ctx.arc(-s * 0.035, -s * 0.09, s * 0.03, 3.1, 6.3); ctx.arc(s * 0.035, -s * 0.09, s * 0.03, 3.1, 6.3); ctx.stroke(); ctx.fillStyle = '#c9452f'; ctx.fillRect(-s * 0.05, -s * 0.02, s * 0.1, s * 0.04); ctx.restore();
    } else if (o.d === 'colchon') {
      ctx.save(); ctx.translate(x, y - s * 0.1); ctx.rotate(-0.08); caja(-s * 0.42, -s * 0.13, s * 0.84, s * 0.2, s * 0.05, c('#dfe7ee')); ctx.strokeStyle = '#9fb6c9'; ctx.lineWidth = Math.max(1, s * 0.01); for (let i = -3; i < 4; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.12, -s * 0.12); ctx.lineTo(i * s * 0.12, s * 0.06); ctx.stroke(); } ctx.restore();
    } else if (o.d === 'patinete') {
      ctx.fillStyle = '#2a3036'; caja(x - s * 0.05, y - s * 0.07, s * 0.1, s * 0.05, 2, '#2a3036'); ctx.fillRect(x - s * 0.01, y - s * 0.44, s * 0.02, s * 0.4);
      caja(x - s * 0.1, y - s * 0.72, s * 0.2, s * 0.34, s * 0.05, c(o.k ? '#4b5a6b' : '#27313d')); ctx.fillStyle = c('#1d242c'); ctx.fillRect(x - s * 0.07, y - s * 0.4, s * 0.055, s * 0.34); ctx.fillRect(x + s * 0.015, y - s * 0.4, s * 0.055, s * 0.34); elipse(x, y - s * 0.81, s * 0.075, s * 0.085, '#e9edf0'); halo(x, y - s * 0.1, s * 0.12, '#ff3b26', 0.7);
    } else if (o.d === 'ciguena') {
      ctx.fillStyle = c('#7e878d'); ctx.fillRect(x - s * 0.025, y - s * 1.35, s * 0.05, s * 1.35); caja(x - s * 0.2, y - s * 1.45, s * 0.4, s * 0.13, s * 0.05, c('#7a5f3d'));
      const cy = y - s * 1.66, m = Math.sin(t * 1.4) * 0.12; elipse(x, cy, s * 0.15, s * 0.08, '#fbf8ee'); elipse(x - s * 0.13, cy + s * 0.01, s * 0.07, s * 0.045, '#1d2024'); ctx.fillStyle = '#d8502f'; ctx.fillRect(x, cy + s * 0.06, s * 0.012, s * 0.14);
      ctx.save(); ctx.translate(x + s * 0.12, cy - s * 0.03); ctx.rotate(m); ctx.fillStyle = '#fbf8ee'; ctx.fillRect(-s * 0.015, -s * 0.15, s * 0.035, s * 0.16); elipse(s * 0.005, -s * 0.17, s * 0.04, s * 0.035, '#fbf8ee'); ctx.fillStyle = '#d8502f'; ctx.beginPath(); ctx.moveTo(s * 0.03, -s * 0.185); ctx.lineTo(s * 0.17, -s * 0.15); ctx.lineTo(s * 0.03, -s * 0.155); ctx.fill(); ctx.restore();
    } else if (o.d === 'semaforo') {
      ctx.fillStyle = c('#4d565c'); ctx.fillRect(x - s * 0.02, y - s * 1.1, s * 0.04, s * 1.1); caja(x - s * 0.1, y - s * 1.55, s * 0.2, s * 0.5, s * 0.03, '#1d242a'); elipse(x, y - s * 1.46, s * 0.055, s * 0.055, '#4a1d18'); elipse(x, y - s * 1.3, s * 0.055, s * 0.055, '#4d3a14'); elipse(x, y - s * 1.14, s * 0.055, s * 0.055, '#3fe08a'); halo(x, y - s * 1.14, s * 0.4, '#3fe08a', 0.6);
    }
  }

  /* ---------- tiempo ---------- */
  function bruma() {
    const k = estado.cielo === 'niebla' ? 1 : estado.cielo === 'lluvia' ? 0.45 : 0.22;
    const c = hex(pal.cielo[3]).join(','), y1 = hor + (suelo - hor) * (0.2 + k * 0.55);
    const g = ctx.createLinearGradient(0, hor - hor * 0.35 * k, 0, y1);
    g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(0.42, `rgba(${c},${0.95 * k})`); g.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = g; ctx.fillRect(0, hor - hor * 0.35 * k, W, y1);
    if (estado.cielo === 'niebla') { ctx.fillStyle = `rgba(${c},0.28)`; ctx.fillRect(0, 0, W, suelo); }
  }
  function faros() {
    if (pal.luz < 0.55) return;
    const g = ctx.createRadialGradient(cx, suelo, 0, cx, suelo, (suelo - hor) * 1.05);
    g.addColorStop(0, 'rgba(255,236,186,.34)'); g.addColorStop(1, 'rgba(255,236,186,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(X(-1.5, 1), suelo); ctx.lineTo(X(-1, 7), Y(7)); ctx.lineTo(X(1, 7), Y(7)); ctx.lineTo(X(1.1, 1), suelo); ctx.fill();
  }
  function lluvia() {
    if (estado.cielo !== 'lluvia') return;
    ctx.strokeStyle = '#e2eef7'; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.2; ctx.beginPath();
    for (const g of gotas) { const x = g.x * W, y = g.y * suelo; ctx.moveTo(x, y); ctx.lineTo(x - g.l * 0.25, y + g.l); }
    ctx.stroke(); ctx.globalAlpha = 0.45; ctx.fillStyle = '#e2eef7';
    // gotas en el cristal
    for (let i = 0; i < 46; i++) { const x = ((i * 7331) % 997) / 997 * W, y = ((i * 4243) % 991) / 991 * suelo * 0.8; const r = 1 + (i % 4) * 0.7; ctx.beginPath(); ctx.ellipse(x, y + ((t * 7 * (i % 3)) % 14), r, r * 1.35, 0, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
  }

  /* ---------- interior del coche ---------- */
  function interior() {
    const alto = topar((suelo - (estado.arriba || 0)) * 0.22, 44, 150), y = suelo - alto, an = Math.min(W, 620), x0 = cx - an / 2;
    // limpiaparabrisas
    const giro = estado.cielo === 'lluvia' ? (Math.sin(limpia) * 0.5 + 0.5) : 0;
    ctx.strokeStyle = '#11161b'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(3, an * 0.009);
    for (const px of [0.2, 0.56]) { const a = -0.12 - giro * 1.75, l = an * 0.33; ctx.beginPath(); ctx.moveTo(x0 + an * px, y + alto * 0.24); ctx.lineTo(x0 + an * px + Math.cos(a) * l, y + alto * 0.24 + Math.sin(a) * l); ctx.stroke(); }
    // capó y salpicadero
    ctx.fillStyle = mezcla(estado.color, '#0c1420', 0.35 + pal.luz * 0.35); ctx.beginPath(); ctx.moveTo(-W * 0.05, y + alto * 0.5); ctx.quadraticCurveTo(cx, y - alto * 0.24, W * 1.05, y + alto * 0.5); ctx.fill();
    ctx.fillStyle = '#ffffff1c'; ctx.beginPath(); ctx.moveTo(W * 0.12, y + alto * 0.22); ctx.quadraticCurveTo(cx, y - alto * 0.15, W * 0.88, y + alto * 0.22); ctx.quadraticCurveTo(cx, y - alto * 0.07, W * 0.12, y + alto * 0.22); ctx.fill();
    const g = ctx.createLinearGradient(0, y + alto * 0.2, 0, suelo); g.addColorStop(0, '#2b333c'); g.addColorStop(1, '#12171d');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, y + alto * 0.42); ctx.quadraticCurveTo(cx, y + alto * 0.14, W, y + alto * 0.42); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
    ctx.strokeStyle = '#4b5865'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, y + alto * 0.42); ctx.quadraticCurveTo(cx, y + alto * 0.14, W, y + alto * 0.42); ctx.stroke();
    // cuadro de mandos: velocidad y gasolina
    const vx = x0 + an * 0.27, vy = y + alto * 0.74, r = alto * 0.28;
    caja(vx - r * 2.7, vy - r * 1.35, r * 5.4, r * 2.5, r, '#0d1217');
    reloj(vx - r * 1.25, vy, r, topar(aguja * 0.72, 0, 1), '#f0b429'); reloj(vx + r * 1.25, vy, r, estado.gasolina, estado.gasolina < 0.25 ? '#ff5a45' : '#7fd1a8');
    // volante
    ctx.save(); ctx.translate(vx, suelo + alto * 0.42); ctx.rotate((carril - yo) * 1.1 + curva * 0.18 + (quieto ? 0 : Math.sin(t * 1.3) * 0.015));
    ctx.strokeStyle = '#090c10'; ctx.lineWidth = alto * 0.15; ctx.beginPath(); ctx.arc(0, 0, alto * 0.98, Math.PI, 0); ctx.stroke();
    ctx.strokeStyle = '#2f3943'; ctx.lineWidth = alto * 0.025; ctx.beginPath(); ctx.arc(0, 0, alto * 1.02, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    for (const a of [Math.PI * 1.2, Math.PI * 1.8]) { ctx.save(); ctx.rotate(a); caja(alto * 0.86, -alto * 0.13, alto * 0.25, alto * 0.26, alto * 0.1, '#c98f6b'); ctx.fillStyle = '#a87350'; for (const q of [-0.05, 0.02]) ctx.fillRect(alto * 0.89, q * alto, alto * 0.2, alto * 0.01); ctx.restore(); }
    ctx.restore();
    // radio con la hora
    const rx = x0 + an * 0.66, ry = y + alto * 0.52, rw = an * 0.23, rh = alto * 0.32;
    caja(rx, ry, rw, rh, 5, '#090d11'); ctx.fillStyle = '#ffb648'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 ${rh * 0.68}px "Baloo 2", monospace`; ctx.fillText(estado.hora, rx + rw / 2, ry + rh * 0.56);
    ctx.fillStyle = '#ffb648'; for (let i = 0; i < 9; i++) { const h = rh * (0.15 + 0.3 * Math.abs(Math.sin(t * (2 + i * 0.4) + i))); ctx.globalAlpha = 0.5; ctx.fillRect(rx + rw * 0.12 + i * rw * 0.088, ry + rh * 1.62 - h, rw * 0.05, h); } ctx.globalAlpha = 1;
    // los apaños que llevas, en el salpicadero
    ctx.font = `${topar(alto * 0.2, 14, 26)}px sans-serif`; ctx.textBaseline = 'alphabetic';
    estado.apanos.slice(0, 4).forEach((ic, i) => ctx.fillText(ic, x0 + an * (0.6 + i * 0.105), y + alto * (0.36 + i * 0.022)));
    retrovisor(an);
  }
  function reloj(x, y, r, v, color) {
    elipse(x, y, r, r, '#1b232b'); ctx.strokeStyle = '#5b6874'; ctx.lineWidth = Math.max(1, r * 0.06);
    for (let i = 0; i <= 8; i++) { const a = Math.PI * (0.8 + i * 0.175); ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.76, y + Math.sin(a) * r * 0.76); ctx.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92); ctx.stroke(); }
    const a = Math.PI * (0.8 + topar(v, 0, 1) * 1.4); ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.5, r * 0.1); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78); ctx.stroke(); elipse(x, y, r * 0.13, r * 0.13, color);
  }

  /* El retrovisor enseña tus ojos: es el medidor de paciencia más sincero del juego */
  function retrovisor(an) {
    const arriba = estado.arriba || 0, w = topar(Math.min(an * 0.36, (suelo - arriba) * 0.5), 84, 190), h = w * 0.3, x = cx + an * 0.13, y = arriba + h * 0.62 - (suelo < 420 ? 8 : 0), p = topar(estado.paciencia / 100, 0, 1);
    ctx.fillStyle = '#0d1217'; ctx.fillRect(x - 3, arriba, 6, y - arriba); caja(x - w / 2 - 4, y - h / 2 - 4, w + 8, h + 8, h * 0.36, '#10161c');
    ctx.save(); rr(x - w / 2, y - h / 2, w, h, h * 0.3); ctx.clip();
    const piel = mezcla(mezcla('#e0a884', '#e0634a', topar((0.55 - p) * 1.3, 0, 0.6)), '#26303f', pal.luz * 0.35);
    ctx.fillStyle = piel; ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.fillStyle = '#3a2a22'; ctx.fillRect(x - w / 2, y - h / 2, w, h * 0.09);
    const parpadeo = (t % 4.3) < 0.13 ? 0.1 : 1;
    for (const d of [-1, 1]) {
      const ex = x + d * w * 0.19, ey = y + h * 0.07, ea = w * 0.085, eb = h * lerp(0.13, 0.2, p) * parpadeo;
      if (p < 0.7) elipse(ex, ey + h * 0.2, ea * 0.95, h * 0.1, `rgba(90,50,80,${(0.7 - p) * 0.55})`);
      elipse(ex, ey, ea, eb, '#fbf8f2');
      if (p < 0.35) { ctx.strokeStyle = '#d8604e'; ctx.lineWidth = 0.8; for (const q of [-0.7, 0.75]) { ctx.beginPath(); ctx.moveTo(ex + ea * q, ey); ctx.lineTo(ex + ea * q * 0.4, ey + eb * 0.3); ctx.stroke(); } }
      const mx = curva * ea * 0.35; if (parpadeo === 1) { elipse(ex + mx, ey, eb * 0.75, eb * 0.85, '#4d3420'); elipse(ex + mx, ey, eb * 0.36, eb * 0.42, '#0e0a08'); elipse(ex + mx + eb * 0.25, ey - eb * 0.3, eb * 0.16, eb * 0.16, '#fff'); }
      // las cejas bajan hacia el centro con el enfado
      const enfado = Math.max(-0.05, 0.62 - p) * h * 0.42, cy = ey - h * lerp(0.23, 0.33, p); ctx.strokeStyle = '#35251c'; ctx.lineWidth = h * 0.085; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ex + d * ea * 1.1, cy - enfado * 0.35); ctx.quadraticCurveTo(ex, cy - h * 0.05, ex - d * ea * 1.05, cy + enfado); ctx.stroke();
    }
    ctx.strokeStyle = '#00000030'; ctx.lineWidth = h * 0.03; ctx.beginPath(); ctx.moveTo(x - w * 0.035, y + h * 0.1); ctx.quadraticCurveTo(x - w * 0.05, y + h * 0.4, x - w * 0.045, y + h * 0.6); ctx.stroke();
    if (estado.perro) {
      // el copiloto nuevo, asomado por detrás
      const dx = x - w * 0.42, dy = y + h * 0.12 + Math.sin(t * 5) * h * 0.02; elipse(dx, dy, w * 0.1, h * 0.36, '#c28a4e'); elipse(dx - w * 0.075, dy - h * 0.12, w * 0.035, h * 0.24, '#7a5230'); elipse(dx + w * 0.075, dy - h * 0.12, w * 0.035, h * 0.24, '#7a5230');
      for (const d of [-1, 1]) elipse(dx + d * w * 0.035, dy - h * 0.08, w * 0.013, h * 0.05, '#1a1512'); elipse(dx, dy + h * 0.1, w * 0.022, h * 0.05, '#1a1512'); elipse(dx, dy + h * 0.25, w * 0.02, h * 0.08, '#e5788a');
    }
    if (p < 0.3) { const q = (t * 0.35) % 1; elipse(x + w * 0.34, y - h * 0.3 + q * h * 0.7, h * 0.045, h * 0.075, '#bfe3f5'); }
    ctx.fillStyle = '#ffffff20'; ctx.beginPath(); ctx.moveTo(x - w * 0.42, y + h / 2); ctx.lineTo(x - w * 0.28, y - h / 2); ctx.lineTo(x - w * 0.16, y - h / 2); ctx.lineTo(x - w * 0.3, y + h / 2); ctx.fill(); ctx.restore();
    // el pino ambientador, que ya no huele a nada
    ctx.save(); ctx.translate(x, y + h / 2 + 2); ctx.rotate(-curva * 0.22 + Math.sin(t * 2.1) * 0.05); const k = w * 0.1; ctx.strokeStyle = '#e9e4d6'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, k); ctx.stroke(); ctx.fillStyle = '#2f8a5b'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(0, k + i * k * 0.5); ctx.lineTo(k * (0.5 + i * 0.16), k * 2 + i * k * 0.5); ctx.lineTo(-k * (0.5 + i * 0.16), k * 2 + i * k * 0.5); ctx.fill(); } ctx.fillStyle = '#6d4a32'; ctx.fillRect(-k * 0.12, k * 3, k * 0.24, k * 0.3); ctx.restore();
  }

  function pintar() {
    if (!W || !H || tapado) return;
    paleta(); geo();
    cielo(); sierras(); destino(); terreno(); carretera();
    const cosas = via() ? [] : lado.map(o => [o.z, () => pintarLado(o)]).concat([[zCartel(), cartel], [zMojon(), mojon]]);
    // con un suceso en la carretera, los coches normales de este lado dejan sitio
    const libre = especiales.length && especiales.some(o => Math.abs(o.x) < 1.2 && o.x > -1.5);
    if (juego) for (const c of juego.lista) cosas.push([c.z, () => c.d ? especial(c) : vehiculo(c)]);
    for (const c of coches) if (!(juego && !c.de) && !(via() && (c.de || c.z < 5)) && !(libre && !c.de && c.z < 22)) cosas.push([c.z, () => vehiculo(c)]);
    for (const o of especiales) cosas.push([o.z, () => especial(o)]);
    cosas.sort((a, b) => b[0] - a[0]);
    const cerca = cosas.findIndex(c => c[0] < 12);
    cosas.forEach((c, i) => { if (i === cerca) bruma(); c[1](); });
    if (cerca < 0) bruma();
    faros(); lluvia();
    if (especiales.some(o => o.d === 'paloma')) {
      const px = W * 0.4, py = lerp(estado.arriba || 0, suelo, 0.45), r = topar(suelo * 0.045, 10, 26);
      for (let i = 0; i < 11; i++) { const a = i * 0.571 * Math.PI, d = r * (0.8 + (i * 7 % 5) * 0.28); elipse(px + Math.cos(a) * d, py + Math.sin(a) * d * 0.8, r * (0.16 + (i % 3) * 0.12), r * (0.16 + (i % 3) * 0.1), '#f6f4ea'); }
      elipse(px, py, r, r * 0.8, '#f6f4ea'); elipse(px + r * 0.15, py - r * 0.05, r * 0.42, r * 0.3, '#6f7355'); caja(px - r * 0.12, py, r * 0.3, r * 2.6 + Math.sin(t) * 3, r * 0.15, '#f6f4ea'); caja(px + r * 0.4, py, r * 0.2, r * 1.7, r * 0.1, '#f6f4ea');
    }
    if (estado.portada) return;
    interior();
  }

  return { montar, ponerEstado, conducir, cambiarCarril, parar, tapar: v => { tapado = v; } };
})();
