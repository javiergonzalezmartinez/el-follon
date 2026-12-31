/* Pantallas, controles y textos de la interfaz. */

(function () {
  const $ = s => document.querySelector(s);
  const telon = $('#telon'), carta = $('#carta'), panel = $('#panel');
  const pTit = $('#p-tit'), pSub = $('#p-sub'), pTexto = $('#p-texto'), pOpc = $('#p-opciones');
  const marcador = $('#marcador'), hito = $('#hito'), seguir = $('#seguir'), tostada = $('#tostada');
  let estado = null, esperandoSeguir = false, bloqueado = false;

  Escena.montar($('#viaje'));

  function chip(e) {
    const trozos = [];
    if (e.min) trozos.push(`<i class="${e.min > 0 ? 'malo' : 'bueno'}">${e.min > 0 ? '+' : ''}${e.min} min</i>`);
    if (e.pac) trozos.push(`<i class="${e.pac < 0 ? 'malo' : 'bueno'}">${e.pac > 0 ? '+' : ''}${e.pac} paciencia</i>`);
    if (e.gas) trozos.push(`<i class="${e.gas < 0 ? 'malo' : 'bueno'}">${e.gas > 0 ? '+' : ''}${e.gas} L</i>`);
    if (e.cafe) trozos.push('<i class="neutro">café</i>');
    return trozos.join('');
  }

  function pintarMarcador() {
    const p = Math.round(estado.paciencia), g = Math.max(0, Math.round(estado.gasolina));
    $('#v-pac').textContent = p;
    $('#v-gas').textContent = g + ' L';
    const bp = $('#b-pac'), bg = $('#b-gas');
    bp.style.width = p + '%'; bg.style.width = Math.min(100, (g / 62) * 100) + '%';
    bp.className = p < 25 ? 'bajo' : p < 50 ? 'medio' : '';
    bg.className = g < 12 ? 'bajo' : g < 25 ? 'medio' : '';
    $('#d-pac').classList.toggle('mal', p < 25);
    $('#d-gas').classList.toggle('mal', g < 12);
    $('#v-cuando').textContent = (estado.fase === 'ida' ? 'Ida' : 'Vuelta') + ' · ' + DIAS[Math.min(estado.dia, 4)];
    $('#v-reloj').textContent = Motor.hora(estado);
    marcador.hidden = false;
  }

  function medirSuelo() {
    const y = panel.hidden ? window.innerHeight : panel.getBoundingClientRect().top;
    Escena.ponerEstado({ suelo: Math.round(y) });
  }
  window.addEventListener('resize', medirSuelo);

  function escena() {
    const avance = Math.min(1, (estado.tramo + 0.35) / 3);
    const ultimo = estado.sucesos[estado.sucesos.length - 1];
    const cielo = estado.dia >= 4 && estado.fase === 'vuelta' ? 'noche' : estado.fase === 'ida' ? 'amanecer' : 'atardecer';
    Escena.ponerEstado({
      fase: estado.fase, avance, cielo,
      lluvia: !!(ultimo && ultimo.cielo === 'lluvia' && ultimo.dia === estado.dia),
      niebla: !!(ultimo && ultimo.cielo === 'niebla' && ultimo.dia === estado.dia),
      ritmo: estado.fase === 'ida' ? 0.55 : 0.4
    });
    medirSuelo();
    requestAnimationFrame(medirSuelo);
  }

  function mostrarHito(s) {
    hito.className = 'on ' + (s.tipo === 'malo' ? 'malo' : s.tipo === 'bueno' ? 'bueno' : '');
    hito.innerHTML = `<b>${s.titulo}</b>${s.texto}`;
    hito.hidden = false;
  }

  function ocultarHito() { hito.hidden = true; hito.className = ''; }

  let tostadaTimer = 0;
  function decir(txt) {
    tostada.textContent = txt; tostada.classList.add('on');
    clearTimeout(tostadaTimer);
    tostadaTimer = setTimeout(() => tostada.classList.remove('on'), 2600);
  }

  function mostrarTramo() {
    bloqueado = false;
    ocultarHito(); seguir.hidden = true;
    const tr = Motor.tramoActual(estado);
    panel.hidden = false;
    pTit.textContent = tr.titulo;
    pSub.textContent = DIAS[estado.dia] + ' · ' + (estado.fase === 'ida' ? 'ida' : 'vuelta');
    pTexto.textContent = tr.texto;
    pOpc.innerHTML = '';
    tr.opciones.forEach((op, i) => {
      const b = document.createElement('button');
      b.className = 'op';
      b.innerHTML = `<b>${op.t}</b><span>${op.d}</span><em>${chip(op.e)}${op.riesgo >= 0.5 ? '<i class="malo">arriesgado</i>' : ''}</em>`;
      b.addEventListener('click', () => jugar(i));
      pOpc.appendChild(b);
    });
    pintarMarcador(); escena();
  }

  function jugar(i) {
    if (bloqueado) return;
    bloqueado = true;
    const antes = estado.sucesos.length;
    estado = Motor.elegir(estado, i, Math.random);
    pintarMarcador();
    if (estado.sucesos.length > antes) {
      const s = estado.sucesos[estado.sucesos.length - 1];
      mostrarHito(s); escena();
      esperandoSeguir = true;
      pTexto.textContent = 'Esto es lo que ha pasado en el tramo. Cuando lo hayas leído, sigues.';
      pOpc.innerHTML = '<button class="op fuerte" id="p-cont">Continuar</button>';
      document.getElementById('p-cont').addEventListener('click', avanzarYa);
      return;
    }
    avanzarYa();
  }

  function avanzarYa() {
    seguir.hidden = true; seguir.classList.remove('pulso');
    if (panel.hidden === false) pTexto.textContent = '';
    esperandoSeguir = false;
    const r = Motor.avanzar(estado);
    estado = r.estado;
    if (r.cierre.texto) decir(r.cierre.texto);
    pintarMarcador();
    if (estado.terminada) { terminar(); return; }
    mostrarTramo();
  }

  seguir.addEventListener('click', () => { if (esperandoSeguir) avanzarYa(); });

  document.addEventListener('keydown', ev => {
    if (ev.key === 'Enter' && esperandoSeguir) { avanzarYa(); return; }
    if (/^[1-3]$/.test(ev.key) && !panel.hidden && !bloqueado) {
      const b = pOpc.children[Number(ev.key) - 1]; if (b) b.click();
    }
  });

  /* ---------- informe ---------- */
  function terminar() {
    panel.hidden = true; ocultarHito(); seguir.hidden = true;
    marcador.hidden = true;
    Escena.ponerEstado({ suelo: window.innerHeight });
    const inf = Motor.informe(estado);
    const horas = inf.horasAnio.toLocaleString('es-ES');
    const dias = inf.diasAnio.toLocaleString('es-ES', { maximumFractionDigits: 1 });
    const km = inf.kmAnio.toLocaleString('es-ES');
    const euros = inf.eurosAnio.toLocaleString('es-ES');
    const cafesFmt = inf.cafesAnio.toLocaleString('es-ES');
    const titulo = estado.motivo === 'paciencia'
      ? 'Te has quedado sin paciencia el ' + DIAS[Math.min(estado.dia, 4)]
      : 'Semana terminada';
    const destacados = resumenSucesos();
    carta.innerHTML = `
      <h1><small>Informe de la A-5</small>${horas} horas al año</h1>
      <p class="destacado"><b>${titulo}.</b> Tu semana en la carretera suma <b>${inf.horasSemana} h</b> al volante.
      En un año laborable son <b>${horas} horas</b>: <b>${dias} días completos</b> metido en el coche, o <b>${inf.jornadas} jornadas de trabajo</b> pagadas a tu costa.</p>
      <span class="rango">${inf.rango.nombre}</span>
      <p>${inf.rango.texto}</p>
      <table class="cuentas">
        <tr><td>Kilómetros al año</td><td>${km} km</td></tr>
        <tr><td>Gasolina al año</td><td>${euros} €</td></tr>
        <tr><td>Cafés de gasolinera al año</td><td>${cafesFmt}</td></tr>
        <tr><td>Días que llegas tarde (esta semana)</td><td class="${inf.diasTarde ? 'malo' : 'bueno'}">${inf.diasTarde} de 5</td></tr>
        <tr><td>Paciencia que te queda</td><td class="${inf.paciencia < 25 ? 'malo' : 'bueno'}">${inf.paciencia} / 100</td></tr>
        <tr class="total"><td>Vida en el coche, al año</td><td>${dias} días</td></tr>
      </table>
      ${destacados}
      <p class="nota">Cálculo: ${inf.horasSemana} h por semana × 46 semanas laborables. Los cafés y los litros salen de lo que ha pasado en la partida, no de una media nacional.</p>
      <div class="botones">
        <button class="fuerte" id="otra">Otra semana</button>
        <button class="claro" id="copiar">Copiar el informe</button>
      </div>`;
    telon.classList.add('on');
    $('#otra').addEventListener('click', () => { telon.classList.remove('on'); empezar(); });
    $('#copiar').addEventListener('click', () => copiarInforme(inf, titulo));
    guardarRecord(inf);
  }

  function resumenSucesos() {
    if (!estado.sucesos.length) return '';
    const cuenta = {};
    estado.sucesos.forEach(s => { cuenta[s.titulo] = (cuenta[s.titulo] || 0) + 1; });
    const top = Object.entries(cuenta).sort((a, b) => b[1] - a[1]).slice(0, 4);
    return `<p class="titulo-lista">Lo que te ha pasado</p><ul class="lista">${top.map(([t, n]) => `<li>${t}${n > 1 ? ' <b>×' + n + '</b>' : ''}</li>`).join('')}</ul>`;
  }

  function textoInforme(inf) {
    return `El follón · mi semana en la A-5\n${inf.horasSemana} h esta semana = ${inf.horasAnio} h al año (${inf.diasAnio} días completos)\n${inf.kmAnio} km, ${inf.eurosAnio} € de gasolina, ${inf.cafesAnio} cafés de gasolinera\nDías tarde: ${inf.diasTarde} de 5 · ${inf.rango.nombre}`;
  }

  function copiarInforme(inf) {
    const t = textoInforme(inf);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(() => decir('Informe copiado'), () => decir('No se ha podido copiar'));
    } else { decir('Tu navegador no deja copiar'); }
  }

  function guardarRecord(inf) {
    try {
      const prev = Number(localStorage.getItem('follon.record') || 0);
      if (inf.paciencia > prev) localStorage.setItem('follon.record', String(inf.paciencia));
    } catch (e) { /* sin almacenamiento, da igual */ }
  }

  function leerRecord() {
    try { return Number(localStorage.getItem('follon.record') || 0); } catch (e) { return 0; }
  }

  /* ---------- portada ---------- */
  function portada() {
    const record = leerRecord();
    marcador.hidden = true;
    // Escena de fondo para la portada: carretera y Madrid al fondo
    Escena.ponerEstado({ avance: 0.82, fase: 'ida', cielo: 'amanecer', ritmo: 0.5,
      suelo: Math.round(window.innerHeight * 0.58) });
    carta.innerHTML = `
      <h1><small>${PORTADA.kicker}</small>${PORTADA.titulo}</h1>
      <p>${PORTADA.entradilla}</p>
      <p class="titulo-lista">Cómo va</p>
      <ul class="lista">${REGLAS.map(r => `<li>${r}</li>`).join('')}</ul>
      <p class="nota">${PORTADA.pie}${record ? ' Tu mejor marca: ' + record + ' de paciencia.' : ''}</p>
      <div class="botones"><button class="fuerte" id="empezar">Empezar la semana</button></div>`;
    telon.classList.add('on');
    $('#empezar').addEventListener('click', () => { telon.classList.remove('on'); empezar(); });
  }

  function empezar() {
    estado = Motor.nuevaPartida();
    Escena.ponerEstado({ lluvia: false, niebla: false, cielo: 'amanecer', fase: 'ida', avance: 0.1 });
    mostrarTramo();
  }

  portada();
})();
