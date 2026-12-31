/* Reglas puras del juego. No toca la pantalla: se puede ejecutar en Node. */

const KM_TRAMO = { ida: [55, 55, 10], vuelta: [10, 55, 55] };
const CONSUMO = 0.05;          // litros por kilómetro
const PRECIO_LITRO = 1.62;     // €/litro, media inventada de la comarca
const SALIDA_IDA = 7 * 60;     // 7:00
const LIMITE_IDA = 120;        // minutos para entrar a las 9:00
const BASE_TRAMO = 33;         // minutos base de cada tramo (100 por trayecto)
const DEPOSITO = 62;
const SEMANAS_ANIO = 46;       // semanas laborables, con vacaciones y fiestas

function nuevaPartida() {
  return {
    dia: 0, fase: 'ida', tramo: 0,
    paciencia: 100, gasolina: DEPOSITO,
    minutosTramo: 0, minutosIda: 0, minutosTotal: 0,
    km: 0, litros: 0, cafes: 0, diasTarde: 0,
    sucesos: [], registro: [],
    terminada: false, motivo: null
  };
}

function copia(e) { return JSON.parse(JSON.stringify(e)); }

function tramoActual(e) { return TRAMOS[e.fase][e.tramo]; }

function hora(e) {
  const base = e.fase === 'ida' ? SALIDA_IDA : 18 * 60;
  const m = base + e.minutosTramo + BASE_TRAMO * e.tramo;
  const h = Math.floor(m / 60) % 24, mm = m % 60;
  return String(h).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}

function anotar(e, tipo, titulo, texto) {
  e.registro.push({ tipo, titulo, texto, dia: e.dia, fase: e.fase });
}

/* Aplica una opción del tramo actual y devuelve el estado nuevo. */
function elegir(estado, indice, azar) {
  const rnd = azar || Math.random;
  const e = copia(estado);
  const op = tramoActual(e).opciones[indice];
  if (!op) return e;

  const km = KM_TRAMO[e.fase][e.tramo];
  const gasto = km * CONSUMO;
  e.km += km;
  e.gasolina -= gasto;
  e.litros += gasto;

  e.minutosTramo += BASE_TRAMO + op.e.min;
  e.paciencia += op.e.pac;
  e.gasolina += op.e.gas || 0;
  e.cafes += op.e.cafe || 0;

  anotar(e, 'opcion', op.t, '');

  // Suceso aleatorio del tramo
  if (rnd() < op.riesgo) {
    const s = SUCESOS[Math.floor(rnd() * SUCESOS.length) % SUCESOS.length];
    e.minutosTramo += s.min || 0;
    e.paciencia += s.pac || 0;
    e.gasolina += s.gas || 0;
    e.cafes += s.cafe || 0;
    e.sucesos.push({ dia: e.dia, fase: e.fase, id: s.id, titulo: s.titulo, texto: s.texto, tipo: s.tipo, cielo: s.cielo || null });
    anotar(e, s.tipo, s.titulo, s.texto);
  }

  // Sin gasolina: a empujar y a repostar
  if (e.gasolina < 0) {
    e.paciencia -= 15;
    e.minutosTramo += 20;
    const repostado = 40;
    e.gasolina += repostado;
    e.litros += repostado;
    anotar(e, 'malo', 'Te quedas sin gasolina', 'Grúa, dos litros de un vecino y una gasolinera a 40 litros. La paciencia se va en el intento.');
  }

  e.paciencia = Math.max(0, Math.min(100, e.paciencia));
  return e;
}

/* Pasa al siguiente tramo, fase o día. Devuelve {estado, cierre} donde cierre
   describe lo que ha terminado (tramo, trayecto o día) para la pantalla. */
function avanzar(estado) {
  const e = copia(estado);
  const cierre = { tipo: null, texto: null };
  e.tramo += 1;

  if (e.tramo > 2) {
    e.tramo = 0;
    if (e.fase === 'ida') {
      e.minutosIda = e.minutosTramo;
      if (e.minutosIda > LIMITE_IDA) {
        e.diasTarde += 1;
        e.paciencia = Math.max(0, e.paciencia - 6);
        cierre.tipo = 'tarde';
        cierre.texto = 'Entras a las ' + minutosAHora(SALIDA_IDA + e.minutosIda) + '. Tarde otra vez.';
      } else {
        cierre.tipo = 'bien';
        cierre.texto = 'Entras a las ' + minutosAHora(SALIDA_IDA + e.minutosIda) + '. Aún hay tiempo para un café.';
      }
      e.fase = 'vuelta';
      e.minutosTramo = 0;
    } else {
      e.minutosTotal += e.minutosIda + e.minutosTramo;
      e.fase = 'ida';
      e.minutosTramo = 0;
      e.minutosIda = 0;
      e.dia += 1;
      if (!cierre.tipo) { cierre.tipo = 'dia'; cierre.texto = 'Día terminado.'; }
      if (e.dia > DIAS.length - 1) { e.terminada = true; e.motivo = 'semana'; }
    }
  }

  if (e.paciencia <= 0 && !e.terminada) { e.terminada = true; e.motivo = 'paciencia'; }
  return { estado: e, cierre };
}

function minutosAHora(m) {
  const h = Math.floor(m / 60) % 24, mm = Math.round(m % 60);
  return String(h).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}

function redondear(n, d) { const f = Math.pow(10, d || 0); return Math.round(n * f) / f; }

/* Convierte la semana jugada en el informe anual. */
function informe(e) {
  // Si la semana se corta por falta de paciencia, se extrapola con los días jugados
  const diasHechos = Math.max(1, Math.min(5, e.dia + (e.fase === 'vuelta' ? 0.5 : 0)));
  const escala = e.motivo === 'paciencia' ? 5 / diasHechos : 1;
  const horasSemana = (e.minutosTotal / 60) * escala;
  const horasAnio = horasSemana * SEMANAS_ANIO;
  const diasAnio = horasAnio / 24;
  const kmAnio = e.km * escala * SEMANAS_ANIO;
  const cafesAnio = e.cafes * escala * SEMANAS_ANIO;
  const eurosAnio = e.litros * escala * PRECIO_LITRO * SEMANAS_ANIO;
  const rango = RANGOS.find(r => e.paciencia >= r.min) || RANGOS[RANGOS.length - 1];
  return {
    horasSemana: redondear(horasSemana, 1),
    horasAnio: redondear(horasAnio, 0),
    diasAnio: redondear(diasAnio, 1),
    kmSemana: Math.round(e.km * escala),
    kmAnio: Math.round(kmAnio),
    cafesSemana: Math.round(e.cafes * escala),
    cafesAnio: Math.round(cafesAnio),
    eurosAnio: Math.round(eurosAnio),
    diasTarde: e.diasTarde,
    paciencia: Math.round(e.paciencia),
    rango,
    // Una jornada laboral de 8 horas para traducir las horas a días de trabajo
    jornadas: redondear(horasAnio / 8, 0)
  };
}

/* Lo que usa la pantalla. En el navegador queda como global; en Node se exporta abajo. */
const Motor = { nuevaPartida, elegir, avanzar, informe, hora, tramoActual, minutosAHora, DEPOSITO, SEMANAS_ANIO, LIMITE_IDA };

if (typeof module !== 'undefined' && module.exports) {
  module.exports = Motor;
}
