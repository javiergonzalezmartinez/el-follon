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

const nunca = () => 1;      // nunca salta un suceso
const siempre = () => 0;    // siempre salta el primero

function jugarSemana(azar, indice = 1) {
  let e = M.nuevaPartida();
  let vueltas = 0;
  while (!e.terminada && vueltas < 200) {
    e = M.elegir(e, indice, azar);
    const r = M.avanzar(e);
    e = r.estado;
    vueltas++;
  }
  return e;
}

test('una semana entera son 30 decisiones y 1200 km', () => {
  const e = jugarSemana(nunca);
  assert.strictEqual(e.terminada, true);
  assert.strictEqual(e.motivo, 'semana');
  assert.strictEqual(e.dia, 5);
  assert.strictEqual(Math.round(e.km), 1200);
  assert.ok(e.minutosTotal > 900 && e.minutosTotal < 1500, 'minutos razonables: ' + e.minutosTotal);
});

test('sin sucesos no hay cafés', () => {
  const e = jugarSemana(nunca);
  assert.strictEqual(e.sucesos.length, 0);
  assert.strictEqual(e.cafes, 0);
});

test('con sucesos siempre, la paciencia se agota pero nunca baja de cero', () => {
  const e = jugarSemana(siempre);
  assert.strictEqual(e.terminada, true);
  assert.strictEqual(e.motivo, 'paciencia');
  assert.ok(e.paciencia >= 0 && e.paciencia <= 100);
  assert.ok(e.sucesos.length > 0);
});

test('el depósito se agota y obliga a repostar', () => {
  const e = jugarSemana(nunca);
  assert.ok(e.registro.some(r => r.titulo === 'Te quedas sin gasolina'), 'debería quedarse sin gasolina');
  assert.ok(e.litros > M.DEPOSITO, 'los litros consumidos superan el depósito inicial');
});

test('llegar tarde suma días y resta paciencia', () => {
  let e = M.nuevaPartida();
  // las tres opciones más lentas de la ida
  for (const i of [2, 1, 1]) {
    e = M.elegir(e, i, nunca);
    e = M.avanzar(e).estado;
  }
  assert.strictEqual(e.diasTarde, 1);
  assert.ok(e.paciencia < 100);
});

test('el informe anual multiplica por 46 semanas', () => {
  const e = jugarSemana(nunca);
  const inf = M.informe(e);
  assert.ok(inf.horasSemana > 15 && inf.horasSemana < 22, 'horas semana: ' + inf.horasSemana);
  assert.ok(Math.abs(inf.horasAnio - inf.horasSemana * 46) < 2, 'horas año coherentes con la semana');
  assert.strictEqual(inf.kmAnio, 55200);
  assert.ok(inf.diasAnio > 30 && inf.diasAnio < 45);
  assert.ok(inf.rango && inf.rango.nombre);
});

test('la hora del marcador avanza con los tramos', () => {
  let e = M.nuevaPartida();
  assert.strictEqual(M.hora(e), '07:00');
  e = M.elegir(e, 1, nunca);
  assert.strictEqual(M.hora(e), '07:33');
});
