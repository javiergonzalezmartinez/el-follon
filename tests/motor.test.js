const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const ctx = vm.createContext({ module: { exports: {} }, console, Math });
for (const f of ['js/datos.js', 'js/motor.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), ctx, { filename: f });
}
const M = ctx.module.exports;
const D = vm.runInContext('({SITUACIONES,SUCESOS,CLIMAS,APANOS,COCHES,MEDALLAS,RUTA,CONDICIONES,CUMPLIDO,ENCARGOS,MIN_TRAMO,KM_TRAMO})', ctx);

const nunca = () => 0.999;   // nunca salta un suceso
const siempre = () => 0;     // siempre salta el primero
const tranquila = { climas: Array(5).fill('normal') };

/* Juega una semana. `decide(e)` da la opción; `responde(e, s)`, la de los sucesos que preguntan. */
function jugar(e, decide, o = {}) {
  let vueltas = 0;
  while (!e.terminada) {
    assert.ok(vueltas++ < 100, 'la partida no termina');
    if (o.antes) e = o.antes(e);
    let i = decide(e);
    if (!M.puedePagar(e, M.efectoOpcion(e, i))) i = M.tramoActual(e).opciones.findIndex((_, k) => M.puedePagar(e, M.efectoOpcion(e, k)));
    e = M.elegir(e, i, o.azar).estado;
    if (e.pendiente) {
      const s = M.sucesoPendiente(e);
      let k = o.responde ? o.responde(e, s) : 0;
      if (s.opciones[k].e && !M.puedePagar(e, s.opciones[k].e)) k = s.opciones.findIndex(x => !x.e || M.puedePagar(e, x.e));
      e = M.resolver(e, k, o.azar).estado;
    }
    assert.ok(e.paciencia >= 0 && e.paciencia <= 100 && e.eur >= 0 && e.gasolina >= 0);
    e = M.avanzar(e).estado;
    if (e.noche) e = M.dormir(e, e.noche.ofertas[0]);
  }
  return e;
}
const nueva = o => ({ ...M.nuevaPartida({ semilla: 'prueba', ...o }), ...tranquila });
const repostaSiHaceFalta = e => e.gasolina < 12 ? M.repostar(e) : e;

test('el contenido está completo y bien formado', () => {
  for (const id of [...D.RUTA.ida, ...D.RUTA.vuelta]) {
    assert.strictEqual(D.SITUACIONES[id].length, 5, id);
    for (const s of D.SITUACIONES[id]) {
      assert.strictEqual(s.opciones.length, 3, s.titulo);
      assert.ok(s.opciones.some(o => !(o.e.eur < 0)), 'sin opción gratis: ' + s.titulo);
      for (const o of s.opciones) assert.ok(o.t && o.d && o.e && o.riesgo >= 0 && o.riesgo <= 1, s.titulo);
    }
  }
  for (const l of [D.SUCESOS, D.CLIMAS, D.APANOS, D.COCHES, D.MEDALLAS]) {
    assert.strictEqual(new Set(l.map(x => x.id)).size, l.length, 'ids repetidos');
  }
  for (const s of D.SUCESOS) {
    assert.ok(s.e || s.opciones, s.id);
    if (s.opciones) assert.ok(s.opciones.some(o => o.p || !(o.e.eur < 0)), 'sin salida gratis: ' + s.id);
    for (const c of s.clima || []) assert.ok(D.CLIMAS.some(x => x.id === c), s.id + ' ' + c);
  }
  for (const m of D.MEDALLAS) assert.strictEqual(typeof D.CONDICIONES[m.id], 'function', m.id);
  for (const c of D.COCHES) if (c.logro) assert.ok(D.MEDALLAS.some(m => m.id === c.logro), c.id);
  const claves = Object.keys(M.modificadores(nueva()));
  for (const x of [...D.APANOS, ...D.COCHES]) for (const k in x.m) assert.ok(claves.includes(k), x.id + ' ' + k);
});

test('una semana entera son 30 decisiones distintas y 1200 km', () => {
  const vistas = new Set();
  const e = jugar(nueva(), x => { vistas.add(M.tramoActual(x).titulo); return 1; }, { azar: nunca, antes: x => ({ ...repostaSiHaceFalta(x), paciencia: 80 }) });
  assert.strictEqual(e.motivo, 'semana');
  assert.strictEqual(e.decisiones, 30);
  assert.strictEqual(vistas.size, 30);
  assert.strictEqual(e.km, 1200);
  assert.strictEqual(e.jornadas.length, 5);
});

test('el reloj cuenta cada minuto una sola vez', () => {
  let e = nueva(), suma = 0;
  for (let k = 0; k < 3; k++) {
    const r = M.elegir(e, 0, nunca);
    suma += r.r.min + r.r.sal + D.MIN_TRAMO.ida[k];
    assert.strictEqual(r.estado.reloj, 420 + suma);
    e = M.avanzar(r.estado).estado;
  }
  assert.strictEqual(e.jornadas[0].entrada, 420 + suma);
  assert.strictEqual(M.hora(e), '18:00');
});

test('salir antes mueve el reloj pero no suma tiempo al volante', () => {
  const e = { ...nueva() };
  e.orden.salida = [0, 1, 2, 3, 4];
  const r = M.elegir(e, 0, nunca).estado;
  assert.strictEqual(r.reloj, 420 - 30 - 3 + 35);
  assert.strictEqual(r.minutos, 32);
});

test('lo que enseña la opción es lo que se aplica, con cualquier apaño', () => {
  for (const a of D.APANOS) {
    const e = { ...nueva(), apanos: [a.id], paciencia: 50, gasolina: 20 };
    const r = M.efectoOpcion(e, 0), x = M.elegir(e, 0, nunca).estado;
    assert.strictEqual(x.paciencia, 50 + r.pac, a.id);
    assert.ok(Math.abs(x.gasolina - 20 - r.gas) < 1e-9, a.id);
  }
});

test('ir a rebufo ahorra gasolina', () => {
  const e = nueva();
  e.orden.a5 = [0, 1, 2, 3, 4]; e.tramo = 1;
  assert.ok(M.efectoOpcion(e, 1).gas > M.efectoOpcion(e, 0).gas);
});

test('repostar cobra, tarda, no pasa del depósito y va una vez por tramo', () => {
  let e = { ...nueva(), gasolina: 40, eur: 100 };
  const p = M.parada(e), r = M.repostar(e);
  assert.strictEqual(p.litros, 5);
  assert.strictEqual(r.gasolina, 45);
  assert.ok(Math.abs(r.eur - (100 - p.coste)) < 1e-9);
  assert.strictEqual(r.reloj, e.reloj + 8);
  assert.deepStrictEqual(M.repostar({ ...r, gasolina: 10 }).gasolina, 10);
  assert.strictEqual(M.parada({ ...nueva(), eur: 2, gasolina: 5 }).puede, false);
});

test('sin gasolina viene la grúa', () => {
  const r = M.elegir({ ...nueva(), gasolina: 1 }, 1, nunca);
  assert.strictEqual(r.avisos[0].id, 'seco');
  assert.strictEqual(r.estado.gasolina, 12);
  assert.strictEqual(r.estado.eur, 50);
});

test('San Cristóbal salva una vez y solo una', () => {
  const e = { ...nueva(), apanos: ['sancristobal'], paciencia: 1, gasolina: 1 };
  const r = M.elegir(e, 1, nunca).estado;
  assert.strictEqual(r.paciencia, 25);
  assert.strictEqual(M.elegir({ ...r, tramo: 1, paciencia: 1, gasolina: 1 }, 1, nunca).estado.paciencia, 0);
});

test('sin paciencia se acaba la semana y el informe sigue siendo coherente', () => {
  const e = jugar(nueva(), () => 1, { azar: siempre, antes: x => ({ ...x, paciencia: Math.min(x.paciencia, 12) }) });
  assert.strictEqual(e.motivo, 'paciencia');
  const inf = M.informe(e);
  assert.strictEqual(inf.kmAnio, 55200);
  assert.ok(inf.horasSemana > 14 && inf.horasSemana < 30, String(inf.horasSemana));
});

test('un suceso solo sale donde toca y no se repite', () => {
  for (let n = 0; n < 60; n++) {
    const e = jugar(M.nuevaPartida({ semilla: 'c' + n }), () => 2, { antes: x => ({ ...repostaSiHaceFalta(x), paciencia: 90 }) });
    const ids = e.sucesos.map(s => s.id);
    assert.strictEqual(new Set(ids).size, ids.length);
    for (const s of e.sucesos) {
      const d = D.SUCESOS.find(x => x.id === s.id);
      if (d.en) assert.ok(d.en.includes(D.RUTA[s.fase][s.tramo]), s.id);
      if (d.dias) assert.ok(d.dias.includes(s.dia), s.id);
    }
  }
});

test('la misma semilla da la misma semana', () => {
  const a = jugar(M.nuevaPartida({ semilla: '2026-12-31' }), e => e.tramo, {});
  const b = jugar(M.nuevaPartida({ semilla: '2026-12-31' }), e => e.tramo, {});
  assert.deepStrictEqual(a, b);
  assert.notDeepStrictEqual(M.nuevaPartida({ semilla: 'x' }).orden, M.nuevaPartida({ semilla: 'y' }).orden);
});

test('conducir premia ir limpio, castiga los frenazos y cuenta una vez por trayecto', () => {
  const e = { ...nueva(), tramo: 1, paciencia: 50 };
  const bien = M.conducir(e, 0), mal = M.conducir(e, 5);
  assert.ok(bien.estado.reloj < e.reloj && bien.estado.paciencia > 50);
  assert.ok(mal.estado.reloj > e.reloj && mal.estado.paciencia < 50);
  assert.strictEqual(M.conducir(bien.estado, 0).r, null);
  assert.strictEqual(M.conducir({ ...e, tramo: 0 }, 0).r, null);
});

test('hay un encargo distinto cada día y todos se pueden cumplir y fallar', () => {
  const vistos = {};
  for (const x of D.ENCARGOS) { assert.strictEqual(typeof D.CUMPLIDO[x.id], 'function'); vistos[x.id] = { bien: 0, mal: 0 }; }
  for (let n = 0; n < 200; n++) {
    let e = M.nuevaPartida({ semilla: 'e' + n });
    assert.strictEqual(new Set(e.encargos).size, 5);
    e = jugar(e, x => (n + x.dia + x.tramo) % 3, { antes: x => ({ ...repostaSiHaceFalta(x), paciencia: Math.max(40, x.paciencia) }) });
    e.encargos.slice(0, e.jornadas.filter(j => j.casa).length).forEach(id => vistos[id][e.cumplidos.includes(id) ? 'bien' : 'mal']++);
  }
  for (const id in vistos) assert.ok(vistos[id].bien > 0 && vistos[id].mal > 0, id + ' ' + JSON.stringify(vistos[id]));
});

test('los sucesos que vuelven solo salen si antes hiciste algo', () => {
  const e = nueva();
  assert.ok(!M.sucesosPosibles(e).some(s => s.si));
  assert.ok(M.sucesosPosibles({ ...e, marcas: ['vecino'] }).some(s => s.id === 'favor'));
  const marcas = [...Object.values(D.SITUACIONES).flat(), ...D.SUCESOS].flatMap(s => s.opciones || []).map(o => o.marca);
  for (const s of D.SUCESOS) if (s.si) assert.ok(marcas.includes(s.si), s.id);
});

test('la dificultad: pensar compensa, y nadie lo tiene regalado', () => {
  const N = 300;
  const valor = (e, r) => r.pac + r.eur * 0.12 + r.gas * 0.3 - Math.max(0, e.reloj + r.min + r.sal - (e.fase === 'ida' ? 420 + [35, 69, 99][e.tramo] - 35 + 15 : 1080 + 60)) * 0.25;
  const listo = e => [0, 1, 2].map(i => { const r = M.efectoOpcion(e, i); return [M.puedePagar(e, r) ? valor(e, r) - M.tramoActual(e).opciones[i].riesgo * 6 : -99, i]; }).sort((a, b) => b[0] - a[0])[0][1];
  const azarosa = n => { let k = n * 7919; return () => (k = (k * 31 + 17) % 10007) % 3; };
  const tasa = f => { let ok = 0, pac = 0; for (let n = 0; n < N; n++) { const e = f(n); if (e.motivo === 'semana') { ok++; pac += e.paciencia; } } return { ok: ok / N, pac: pac / (ok || 1) }; };
  const cuidadoso = tasa(n => jugar(M.nuevaPartida({ semilla: 'd' + n }), listo, { antes: repostaSiHaceFalta }));
  const alAzar = tasa(n => jugar(M.nuevaPartida({ semilla: 'd' + n }), azarosa(n + 1), {}));
  console.log('cuidadoso', cuidadoso, 'al azar', alAzar);
  assert.ok(cuidadoso.ok > 0.8, 'cuidadoso ' + cuidadoso.ok);
  assert.ok(alAzar.ok > 0.1 && alAzar.ok < 0.6, 'al azar ' + alAzar.ok);
  assert.ok(cuidadoso.pac < 80, 'demasiado fácil: ' + cuidadoso.pac);
});
