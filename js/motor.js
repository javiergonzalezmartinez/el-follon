/* Reglas puras del juego. No toca la pantalla: se puede ejecutar en Node.
   Todo el azar sale de la semilla de la partida y del momento de la semana, así que
   la misma semilla con las mismas decisiones da siempre la misma semana. */

const VERSION = 3;
const KM_TRAMO = { ida: [55, 50, 15], vuelta: [0, 25, 95] };
const MIN_TRAMO = { ida: [35, 34, 30], vuelta: [0, 32, 67] }; // 99 minutos por trayecto
const CONSUMO = 0.055;         // litros por kilómetro
const PRECIO_LITRO = 1.62;     // €/litro, inventado
const LITROS_PARADA = 25;      // lo que echas como mucho en una parada
const MIN_PARADA = 8;
const SALIDA_IDA = 7 * 60;
const SALIDA_VUELTA = 18 * 60;
const LIMITE_IDA = 9 * 60;
const KM_SEMANA = 1200;
const CANSANCIO = [1, 2, 2, 3, 4];   // paciencia de más que cuesta cada decisión según el día
const SEMANAS_ANIO = 46;       // semanas laborables, con vacaciones y fiestas

/* ---------- azar con semilla ---------- */
function resumen(txt) {
  let h = 2166136261;
  for (let i = 0; i < txt.length; i++) { h ^= txt.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function dado(txt) {
  let a = resumen(txt);
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
function barajar(lista, rnd) {
  const l = lista.slice();
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}
function porPeso(lista, rnd) {
  let r = rnd() * lista.reduce((s, x) => s + (x.peso || 1), 0);
  for (const x of lista) { r -= x.peso || 1; if (r < 0) return x; }
  return lista[lista.length - 1];
}
const momento = (e, para) => dado([e.semilla, e.dia, e.fase, e.tramo, para].join('|'));

/* ---------- partida ---------- */
function nuevaPartida(op) {
  op = op || {};
  const semilla = String(op.semilla || Math.random().toString(36).slice(2, 10));
  const coche = COCHES.find(c => c.id === op.coche) || COCHES[0];
  const rnd = dado(semilla + '|semana');
  const orden = {};
  for (const id of RUTA.ida.concat(RUTA.vuelta)) orden[id] = barajar([0, 1, 2, 3, 4], rnd);
  const climas = [];
  for (let d = 0; d < 5; d++) {
    // el lunes siempre es normal, y ningún día raro se repite
    const posibles = d === 0 ? [CLIMAS[0]] : CLIMAS.filter(c => (!c.dias || c.dias.includes(d)) && (c.id === 'normal' || !climas.includes(c.id)));
    climas.push(porPeso(posibles, rnd).id);
  }
  const encargos = barajar(ENCARGOS.map(x => x.id), rnd).slice(0, 5);
  const e = {
    version: VERSION, semilla, diaria: op.diaria || null, coche: coche.id,
    orden, climas, dia: 0, fase: 'ida', tramo: 0, reloj: SALIDA_IDA,
    paciencia: 100, gasolina: coche.gasolina, eur: coche.eur,
    minutos: 0, km: 0, litros: 0, cafes: 0, diasTarde: 0, vidas: 0,
    apanos: [], sucesos: [], decisiones: 0, jornadas: [], apuestas: 0, secos: 0, marcas: [],
    encargos, cumplidos: [], frenazos: 0, conducidos: 0, hoy: hoyNuevo(100),
    repostado: false, pendiente: null, noche: null, terminada: false, motivo: null
  };
  return e;
}

function hoyNuevo(paciencia) { return { paciencia, cafes: 0, gasto: 0, conducido: null }; }
function encargoDe(e) { return ENCARGOS.find(x => x.id === e.encargos[Math.min(e.dia, 4)]); }
function copia(e) { return JSON.parse(JSON.stringify(e)); }
function cocheDe(e) { return COCHES.find(c => c.id === e.coche) || COCHES[0]; }
function idTramo(e) { return RUTA[e.fase][e.tramo]; }
function tramoActual(e) { const id = idTramo(e); return SITUACIONES[id][e.orden[id][e.dia]]; }
function climaDe(e) { return CLIMAS.find(c => c.id === e.climas[Math.min(e.dia, 4)]); }
function sucesoPendiente(e) { return e.pendiente ? SUCESOS.find(s => s.id === e.pendiente) : null; }

/* Junta lo que dan el coche y los apaños: los porcentajes se multiplican y el resto se suma. */
function modificadores(e) {
  const m = { pacOp: 1, pacSuc: 1, minSuc: 1, malos: 1, consumo: 1, litro: 1, bueno: 1, cafePac: 0, diaPac: 0, diaEur: 0, margen: 0, tramoMin: 0, noche: 0, suerte: 0, vida: 0, sinClima: false, garrafa: false };
  const producto = ['pacOp', 'pacSuc', 'minSuc', 'malos', 'consumo', 'litro', 'bueno'];
  const fuentes = [cocheDe(e).m].concat(e.apanos.map(id => (APANOS.find(a => a.id === id) || { m: {} }).m));
  for (const f of fuentes) for (const k in f) {
    if (typeof f[k] === 'boolean') m[k] = m[k] || f[k];
    else if (producto.includes(k)) m[k] *= f[k];
    else m[k] += f[k];
  }
  return m;
}

/* Efecto real de una opción del tramo: lo que se enseña es lo que se aplica. */
function efectoOpcion(e, indice) {
  const op = tramoActual(e).opciones[indice], m = modificadores(e);
  const r = { min: 0, sal: 0, pac: 0, gas: 0, eur: 0, cafe: 0, ...op.e };
  const c = m.sinClima ? null : climaDe(e).e[idTramo(e)];
  if (c) for (const k in c) r[k] += c[k];
  if (KM_TRAMO[e.fase][e.tramo]) r.min += m.tramoMin;
  r.pac -= CANSANCIO[e.dia];
  if (r.pac < 0) r.pac *= m.pacOp;
  r.pac = Math.round(r.pac + r.cafe * m.cafePac);
  r.gas = redondear(r.gas - KM_TRAMO[e.fase][e.tramo] * CONSUMO * m.consumo, 1);
  return r;
}
function efectoSuceso(e, ef, tipo) {
  const m = modificadores(e);
  const r = { min: 0, sal: 0, pac: 0, gas: 0, eur: 0, cafe: 0, ...ef };
  if (r.min > 0) r.min = Math.round(r.min * m.minSuc);
  if (r.sal > 0) r.sal = Math.round(r.sal * m.minSuc);
  if (r.pac < 0) r.pac *= m.pacSuc; else if (tipo === 'bueno') r.pac *= m.bueno;
  r.pac = Math.round(r.pac + r.cafe * m.cafePac);
  return r;
}

function aplicar(e, r, conduciendo) {
  e.reloj += r.min + r.sal;
  if (conduciendo) e.minutos += r.min;
  e.paciencia += r.pac;
  e.gasolina = Math.min(cocheDe(e).deposito, e.gasolina + r.gas);
  if (r.gas < 0) e.litros -= r.gas;
  e.eur = Math.max(0, redondear(e.eur + r.eur, 2));
  e.cafes += r.cafe; e.hoy.cafes += r.cafe;
  if (r.eur < 0) e.hoy.gasto -= r.eur;
}

/* Límites, garrafa, grúa y San Cristóbal. Devuelve los avisos que haya que enseñar. */
function ajustar(e) {
  const avisos = [], m = modificadores(e);
  if (e.gasolina < 0) {
    e.secos += 1;
    e.reloj += m.garrafa ? 10 : 25;
    e.minutos += m.garrafa ? 10 : 25;
    e.paciencia -= m.garrafa ? 4 : 14;
    e.gasolina = 12;
    const pago = Math.min(e.eur, m.garrafa ? 0 : 30);
    e.eur = redondear(e.eur - pago, 2);
    avisos.push(m.garrafa
      ? { id: 'seco', titulo: 'Te quedas seco, pero vas preparado', texto: 'Garrafa, embudo y en diez minutos estás en marcha.', r: { min: 10, pac: -4 } }
      : { id: 'seco', titulo: 'Te quedas sin gasolina', texto: 'Arcén, chaleco y grúa. El de la grúa te cuenta que hoy eres el cuarto.', r: { min: 25, pac: -14, eur: -pago } });
  }
  if (e.paciencia <= 0 && m.vida > e.vidas) {
    e.vidas += 1;
    e.paciencia = 25;
    avisos.push({ id: 'santo', titulo: 'San Cristóbal te guiña un ojo', texto: 'Ibas a bajarte del coche y dejarlo ahí. Respiras. Sigues.', r: { pac: 25 } });
  }
  e.paciencia = Math.max(0, Math.min(100, e.paciencia));
  return avisos;
}

function sucesosPosibles(e) {
  const id = idTramo(e), clima = climaDe(e).id, vistos = e.sucesos.map(s => s.id);
  return SUCESOS.filter(s => (!s.en || s.en.includes(id)) && (!s.dias || s.dias.includes(e.dia)) &&
    (!s.clima || s.clima.includes(clima)) && (!s.si || e.marcas.includes(s.si)) && !vistos.includes(s.id));
}

function puedePagar(e, ef) { return !(ef.eur < 0) || e.eur + ef.eur >= 0; }

/* Aplica una opción del tramo. Devuelve {estado, r, suceso, rs, avisos}.
   Si el suceso pregunta, queda en estado.pendiente hasta llamar a `resolver`. */
function elegir(estado, indice, azar) {
  const e = copia(estado);
  const op = !e.terminada && !e.noche && !e.pendiente && tramoActual(e).opciones[indice];
  if (!op) return { estado: e, r: null, suceso: null, rs: null, avisos: [] };
  const r = efectoOpcion(e, indice);
  if (!puedePagar(e, r)) return { estado: e, r: null, suceso: null, rs: null, avisos: [] };
  const rnd = azar || momento(e, 'suceso');

  e.decisiones += 1;
  e.km += KM_TRAMO[e.fase][e.tramo];
  if (op.marca && !e.marcas.includes(op.marca)) e.marcas.push(op.marca);
  aplicar(e, r, true);
  e.reloj += MIN_TRAMO[e.fase][e.tramo];
  e.minutos += MIN_TRAMO[e.fase][e.tramo];

  let suceso = null, rs = null;
  if (rnd() < op.riesgo) {
    const s = porPeso(sucesosPosibles(e), rnd);
    // con avisos de tráfico, algunos sucesos malos ni los ves
    if (s && !(s.tipo === 'malo' && rnd() >= modificadores(e).malos)) {
      suceso = s;
      e.sucesos.push({ id: s.id, dia: e.dia, fase: e.fase, tramo: e.tramo });
      if (s.opciones) e.pendiente = s.id;
      else { rs = efectoSuceso(e, s.e, s.tipo); aplicar(e, rs, true); }
    }
  }
  return { estado: e, r, suceso, rs, avisos: ajustar(e) };
}

/* Responde a un suceso que pregunta. */
function resolver(estado, indice, azar) {
  const e = copia(estado), s = sucesoPendiente(e), op = s && s.opciones[indice];
  if (!op || (op.e && !puedePagar(e, op.e))) return { estado: e, r: null, texto: '', gana: null, avisos: [] };
  let ef = op.e, texto = '', gana = null;
  if (op.p) {
    gana = (azar || momento(e, 'apuesta' + indice))() < op.p + modificadores(e).suerte;
    const lado = gana ? op.bien : op.mal;
    ef = lado.e; texto = lado.texto;
    if (gana) e.apuestas += 1;
  }
  if (op.marca && !e.marcas.includes(op.marca)) e.marcas.push(op.marca);
  const r = efectoSuceso(e, ef, gana ? 'bueno' : s.tipo);
  aplicar(e, r, true);
  e.pendiente = null;
  return { estado: e, r, texto, gana, avisos: ajustar(e) };
}

/* Repostar: se puede una vez por tramo, antes de decidir. */
function parada(e) {
  const precio = PRECIO_LITRO * modificadores(e).litro;
  const litros = Math.floor(Math.min(LITROS_PARADA, cocheDe(e).deposito - e.gasolina, e.eur / precio));
  return { litros, coste: redondear(litros * precio, 2), min: MIN_PARADA, puede: litros >= 3 && !e.repostado && !e.pendiente && !e.noche && !e.terminada };
}
function repostar(estado) {
  const e = copia(estado), p = parada(e);
  if (!p.puede) return e;
  e.gasolina += p.litros;
  e.eur = Math.max(0, redondear(e.eur - p.coste, 2));
  e.hoy.gasto += p.coste;
  e.reloj += p.min;
  e.repostado = true;
  return e;
}

/* Los dos tramos largos se conducen a mano: menos frenazos, más se gana. */
function seConduce(e) { return ['a5', 'casa'].includes(idTramo(e)); }
function conducir(estado, frenazos) {
  const e = copia(estado), clave = e.fase + e.dia;
  if (!seConduce(e) || e.hoy.conducido === clave) return { estado: e, r: null, avisos: [] };
  const [min, pac] = frenazos <= 0 ? [-4, 2] : frenazos === 1 ? [-1, 0] : frenazos === 2 ? [2, -2] : [5, -4];
  const r = { min, sal: 0, pac, gas: 0, eur: 0, cafe: 0 };
  e.hoy.conducido = clave; e.conducidos += 1; e.frenazos += frenazos;
  aplicar(e, r, true);
  return { estado: e, r, avisos: ajustar(e) };
}

const CUMPLIDO = {
  obra: (e, j) => j.casa < 19 * 60 + 50,
  central: (e, j) => j.entrada < 8 * 60 + 45,
  ahorro: e => e.hoy.gasto === 0,
  suegros: (e, j) => j.casa > 20 * 60 + 15,
  cata: e => e.hoy.cafes >= 1,
  calma: e => e.paciencia >= e.hoy.paciencia - 15,
  pan: (e, j) => j.casa < 20 * 60 + 20
};
/* Cierra el encargo del día al llegar a casa */
function cerrarEncargo(e) {
  const x = encargoDe(e), bien = CUMPLIDO[x.id](e, e.jornadas[e.dia]);
  if (bien) { e.cumplidos.push(x.id); e.paciencia = Math.min(100, e.paciencia + x.pac); e.eur = redondear(e.eur + x.eur, 2); }
  return { id: x.id, bien };
}

/* Pasa al siguiente tramo. Al volver a casa deja preparada la noche. */
function avanzar(estado) {
  const e = copia(estado), cierre = { tipo: null, texto: '' };
  if (e.terminada || e.noche || e.pendiente) return { estado: e, cierre };
  if (e.paciencia <= 0) { e.terminada = true; e.motivo = 'paciencia'; return { estado: e, cierre }; }
  e.tramo += 1;
  e.repostado = false;
  if (e.tramo <= 2) return { estado: e, cierre };

  e.tramo = 0;
  if (e.fase === 'ida') {
    const tarde = e.reloj > LIMITE_IDA + modificadores(e).margen;
    e.jornadas.push({ entrada: e.reloj, tarde, casa: null });
    if (tarde) {
      e.diasTarde += 1;
      const pena = 4 + 2 * e.diasTarde;
      e.paciencia -= pena;
      cierre.tipo = 'tarde';
      cierre.texto = 'Fichas a las ' + minutosAHora(e.reloj) + '. Tarde: −' + pena + ' de paciencia.';
      cierre.avisos = ajustar(e);
    } else {
      cierre.tipo = 'bien';
      cierre.texto = 'Fichas a las ' + minutosAHora(e.reloj) + '. A la hora.';
    }
    e.fase = 'vuelta';
    e.reloj = SALIDA_VUELTA;
    if (e.paciencia <= 0) { e.terminada = true; e.motivo = 'paciencia'; }
    return { estado: e, cierre };
  }

  e.jornadas[e.dia].casa = e.reloj;
  const encargo = cerrarEncargo(e);
  if (e.dia === 4) { e.terminada = true; e.motivo = 'semana'; cierre.tipo = 'fin'; cierre.encargo = encargo; return { estado: e, cierre }; }
  const n = NOCHES.find(x => e.reloj < x.antes);
  const descanso = n.pac + modificadores(e).noche;
  e.paciencia = Math.min(100, e.paciencia + descanso);
  const libres = APANOS.filter(a => !e.apanos.includes(a.id)).map(a => a.id);
  e.noche = { encargo, casa: e.reloj, descanso, texto: n.texto, ofertas: barajar(libres, momento(e, 'noche')).slice(0, 3) };
  cierre.tipo = 'noche';
  return { estado: e, cierre };
}

/* Elige apaño y amanece el día siguiente. */
function dormir(estado, idApano) {
  const e = copia(estado);
  if (!e.noche) return e;
  if (e.noche.ofertas.includes(idApano)) {
    e.apanos.push(idApano);
    const ya = APANOS.find(a => a.id === idApano).ya;
    if (ya && ya.gas) e.gasolina = Math.min(cocheDe(e).deposito, e.gasolina + ya.gas);
  }
  const m = modificadores(e);
  e.noche = null;
  e.dia += 1; e.fase = 'ida'; e.tramo = 0; e.reloj = SALIDA_IDA; e.repostado = false;
  e.paciencia = Math.max(1, Math.min(100, e.paciencia + m.diaPac));
  e.eur = redondear(e.eur + m.diaEur, 2);
  e.hoy = hoyNuevo(e.paciencia);
  return e;
}

/* ---------- final ---------- */
function minutosAHora(m) {
  m = Math.round(m);
  return (Math.floor(m / 60) % 24) + ':' + String(m % 60).padStart(2, '0');
}
function hora(e) { return minutosAHora(e.reloj); }
function redondear(n, d) { const f = Math.pow(10, d || 0); return Math.round(n * f) / f; }

function puntos(e) {
  const enHora = e.jornadas.filter(j => !j.tarde).length;
  const cenas = e.jornadas.filter(j => j.casa && j.casa < NOCHES[0].antes).length;
  return Math.round(e.paciencia * 5 + enHora * 50 + cenas * 30 + e.cumplidos.length * 40 + Math.min(100, e.eur) + e.decisiones * 5);
}

/* Convierte la semana jugada en el informe anual. Si se corta, se extrapola por kilómetros. */
function informe(e) {
  const escala = e.km ? KM_SEMANA / e.km : 1;
  const horasSemana = e.minutos / 60 * escala, horasAnio = horasSemana * SEMANAS_ANIO;
  return {
    horasSemana: redondear(horasSemana, 1), horasAnio: Math.round(horasAnio),
    diasAnio: redondear(horasAnio / 24, 1), jornadas: Math.round(horasAnio / 8),
    kmAnio: Math.round(e.km * escala * SEMANAS_ANIO),
    cafesAnio: Math.round(e.cafes * escala * SEMANAS_ANIO),
    eurosAnio: Math.round(e.litros * escala * PRECIO_LITRO * SEMANAS_ANIO),
    diasTarde: e.diasTarde, diasFichados: e.jornadas.length, paciencia: Math.round(e.paciencia), eur: Math.round(e.eur),
    puntos: puntos(e), rango: RANGOS.find(r => e.paciencia >= r.min) || RANGOS[RANGOS.length - 1]
  };
}

const CONDICIONES = {
  semana: e => e.motivo === 'semana',
  puntual: e => e.motivo === 'semana' && e.diasTarde === 0,
  maestro: e => e.motivo === 'semana' && e.paciencia >= 70,
  lunes: e => e.motivo === 'paciencia' && e.dia <= 1,
  tardon: e => e.diasTarde >= 4,
  cafes: e => e.cafes >= 5,
  seco: e => e.secos > 0,
  rico: e => e.motivo === 'semana' && e.eur >= 70,
  pelado: e => e.motivo === 'semana' && e.eur < 5,
  apostador: e => e.apuestas >= 2,
  filo: e => e.motivo === 'semana' && e.paciencia <= 10,
  cena: e => e.jornadas.filter(j => j.casa && j.casa < NOCHES[0].antes).length >= 3,
  perro: e => e.marcas.includes('perro'),
  milagro: e => e.motivo === 'semana' && e.vidas > 0,
  volante: e => e.conducidos >= 8 && e.frenazos <= 3,
  recados: e => e.cumplidos.length >= 4,
  diaria: e => e.motivo === 'semana' && !!e.diaria,
  veterano: (e, semanas) => semanas >= 10
};
/* Medallas que merece esta partida. `semanas` = partidas terminadas contando esta. */
function medallas(e, semanas) { return MEDALLAS.filter(m => CONDICIONES[m.id](e, semanas || 0)).map(m => m.id); }

/* Un cuadradito por trayecto, para compartir sin destripar nada. */
function cuadritos(e) {
  const ida = [], vuelta = [];
  for (let d = 0; d < 5; d++) {
    const j = e.jornadas[d];
    ida.push(!j ? '⬛' : j.tarde ? '🟥' : '🟩');
    vuelta.push(!j || !j.casa ? '⬛' : j.casa < NOCHES[0].antes ? '🟩' : j.casa < NOCHES[2].antes ? '🟨' : '🟥');
  }
  return ida.join('') + '\n' + vuelta.join('');
}

const Motor = {
  VERSION, conducir, seConduce, encargoDe, nuevaPartida, elegir, resolver, repostar, parada, avanzar, dormir, informe, medallas, cuadritos, hora, minutosAHora,
  efectoSuceso, tramoActual, idTramo, climaDe, cocheDe, sucesoPendiente, efectoOpcion, puedePagar, modificadores, sucesosPosibles, LIMITE_IDA, KM_TRAMO
};

if (typeof module !== 'undefined' && module.exports) module.exports = Motor;
