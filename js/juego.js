/* Pantallas, controles y lo que se guarda en el navegador. */

(function () {
  const $ = s => document.querySelector(s);
  const telon = $('#telon'), carta = $('#carta'), panel = $('#panel'), pTit = $('#p-tit'), pTexto = $('#p-texto'), pOpc = $('#p-opciones');
  const marcador = $('#marcador'), ruta = $('#ruta'), tostada = $('#tostada'), bRepostar = $('#repostar'), flotantes = $('#flotantes');
  const ENLACE = 'https://javiergonzalezmartinez.github.io/el-follon/';
  const quieto = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const acoplado = window.matchMedia('(min-width: 900px), (orientation: landscape) and (max-height: 520px)');
  let estado = null, bloqueado = false, saltar = null;

  /* ---------- guardado ---------- */
  function leer(clave, defecto) { try { const v = JSON.parse(localStorage.getItem('follon.' + clave)); return v === null ? defecto : v; } catch (e) { return defecto; } }
  function guardar(clave, v) { try { v === null ? localStorage.removeItem('follon.' + clave) : localStorage.setItem('follon.' + clave, JSON.stringify(v)); } catch (e) { /* sin almacenamiento, da igual */ } }
  const album = Object.assign({ medallas: [], sucesos: [], semanas: 0, record: 0, coche: 'utilitario', diarias: {} }, leer('album', {}));
  function partidaGuardada() {
    const p = leer('partida', null);
    return p && p.version === Motor.VERSION && !p.terminada ? p : null;
  }
  const cocheLibre = c => !c.logro || album.medallas.includes(c.logro);
  function hoy() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  /* ---------- textos ---------- */
  const num = (n, d) => Number(n).toLocaleString('es-ES', { maximumFractionDigits: d || 0, useGrouping: 'always' });
  const minus = t => t[0].toLowerCase() + t.slice(1);
  const signo = (n, d) => (n > 0 ? '+' : '−') + num(Math.abs(n), d);
  function fichas(r) {
    const l = [];
    const f = (v, txt, bueno) => l.push(`<i class="${bueno ? 'bueno' : 'malo'}">${txt}</i>`);
    if (r.sal) f(r.sal, r.sal < 0 ? `sales ${-r.sal} min antes` : `${signo(r.sal)} min`, r.sal < 0);
    if (r.min) f(r.min, signo(r.min) + ' min', r.min < 0);
    if (r.pac) f(r.pac, signo(r.pac) + ' paciencia', r.pac > 0);
    if (r.eur) f(r.eur, signo(r.eur, 2) + ' €', r.eur > 0);
    if (r.gas) l.push(`<i class="${r.gas > 0 ? 'bueno' : 'malo'}">${signo(r.gas, 1)} L</i>`);
    if (r.cafe) l.push(`<i class="neutro">${r.cafe > 1 ? r.cafe + ' cafés' : 'café'}</i>`);
    return l.join('') || '<i class="neutro">sin consecuencias, de momento</i>';
  }

  let tostadaTimer = 0;
  function decir(txt) {
    tostada.textContent = txt; tostada.classList.add('on');
    clearTimeout(tostadaTimer); tostadaTimer = setTimeout(() => tostada.classList.remove('on'), 2800);
  }
  /* Numeritos que suben sobre la carretera */
  function flotar(r, titulo) {
    const l = titulo ? [[titulo, r.pac >= 0 && r.min <= 0]] : [];
    if (r.pac) l.push([signo(r.pac) + ' paciencia', r.pac > 0]);
    if (r.min + r.sal) l.push([signo(r.min + r.sal) + ' min', r.min + r.sal < 0]);
    if (r.eur) l.push([signo(r.eur, 2) + ' €', r.eur > 0]);
    flotantes.innerHTML = l.map(([t, b], i) => `<b class="${b ? 'bueno' : 'malo'}" style="animation-delay:${i * 0.12}s">${t}</b>`).join('');
  }

  /* ---------- marcador y escena ---------- */
  const AVANCE = { ida: [0.03, 0.42, 0.86, 1], vuelta: [0, 0.03, 0.3, 1] };
  function momentoDia() {
    const r = estado.reloj;
    if (estado.fase === 'ida') return r < 6 * 60 + 50 ? 'noche' : r < 8 * 60 + 5 ? 'amanecer' : 'manana';
    return r < 18 * 60 + 35 ? 'tarde' : r < 20 * 60 ? 'atardecer' : 'noche';
  }
  function pintarMarcador() {
    const p = Math.round(estado.paciencia), g = Math.max(0, estado.gasolina), dep = Motor.cocheDe(estado).deposito;
    $('#v-pac').textContent = p; $('#v-gas').textContent = num(g) + ' L'; $('#v-eur').textContent = num(estado.eur) + ' €';
    const bp = $('#b-pac'), bg = $('#b-gas');
    bp.style.width = p + '%'; bg.style.width = Math.min(100, g / dep * 100) + '%';
    bp.className = p < 25 ? 'bajo' : p < 50 ? 'medio' : ''; bg.className = g < 9 ? 'bajo' : g < 16 ? 'medio' : '';
    $('#d-pac').classList.toggle('mal', p < 25); $('#d-gas').classList.toggle('mal', g < 9); $('#d-eur').classList.toggle('mal', estado.eur < 10);
    const limite = Motor.LIMITE_IDA + Motor.modificadores(estado).margen, ida = estado.fase === 'ida';
    $('#d-reloj').classList.toggle('mal', ida && estado.reloj > limite);
    $('#v-cuando').textContent = DIAS[estado.dia]; $('#v-reloj').textContent = Motor.hora(estado);
    $('#v-meta').textContent = ida ? 'fichas a las ' + Motor.minutosAHora(limite) : ['obra', 'suegros', 'pan'].includes(Motor.encargoDe(estado).id) ? Motor.encargoDe(estado).corto : 'camino de casa';
    marcador.hidden = ruta.hidden = false;
  }
  function moverCochecito(a) {
    const x = estado.fase === 'ida' ? a : 1 - a;
    $('#cochecito').style.left = x * 100 + '%'; $('#cochecito').classList.toggle('vuelve', estado.fase !== 'ida');
    $('#hecho').style.left = (estado.fase === 'ida' ? 0 : x * 100) + '%'; $('#hecho').style.right = (estado.fase === 'ida' ? 100 - x * 100 : 0) + '%';
  }
  function medirSuelo() {
    const alto = window.innerHeight, libre = panel.hidden || panel.classList.contains('fuera') || acoplado.matches;
    Escena.ponerEstado({ suelo: libre ? alto : Math.round(alto - panel.offsetHeight), arriba: ruta.hidden ? 0 : ruta.getBoundingClientRect().bottom });
  }
  window.addEventListener('resize', () => { if (!telon.classList.contains('on')) medirSuelo(); });

  function escena(o) {
    const c = Motor.climaDe(estado), coche = Motor.cocheDe(estado);
    Escena.ponerEstado(Object.assign({
      portada: false, fase: estado.fase, avance: AVANCE[estado.fase][estado.tramo], cielo: c.cielo, nieve: !!c.nieve, momento: momentoDia(),
      ritmo: ['salida', 'oficina'].includes(Motor.idTramo(estado)) ? 0 : 0.5, perro: estado.marcas.includes('perro'),
      via: ['a5', 'casa'].includes(Motor.idTramo(estado)) ? 'autovia' : 'calle', suceso: null, color: coche.color,
      paciencia: estado.paciencia, gasolina: estado.gasolina / coche.deposito, hora: Motor.hora(estado),
      apanos: estado.apanos.map(id => APANOS.find(a => a.id === id).icono)
    }, o || {}));
    moverCochecito((o && o.avance) || AVANCE[estado.fase][estado.tramo]);
    medirSuelo();
    Sonido.rodar((o && o.ritmo) || 0.5, ((o && o.cielo) || c.cielo) === 'lluvia');
  }

  /* ---------- panel ---------- */
  function abrirPanel(titulo, texto, clase, extra) {
    panel.hidden = false; panel.className = clase || '';
    pTit.textContent = titulo; pTexto.innerHTML = texto + (extra || '');
    pOpc.innerHTML = ''; $('#p-cuerpo').scrollTop = 0; bRepostar.hidden = true;
  }
  function boton(html, al, clase, apagado) {
    const b = document.createElement('button');
    b.className = 'op ' + (clase || ''); b.innerHTML = html; b.disabled = !!apagado;
    b.addEventListener('click', al); pOpc.appendChild(b); return b;
  }

  function mostrarTramo() {
    bloqueado = false; guardar('partida', estado);
    Escena.parar();
    const tr = Motor.tramoActual(estado), en = Motor.encargoDe(estado), primero = estado.tramo === 0 && estado.fase === 'ida', c = Motor.climaDe(estado), afecta = c.e[Motor.idTramo(estado)] && !Motor.modificadores(estado).sinClima;
    abrirPanel(tr.titulo, tr.texto, '', (c.id !== 'normal' && (afecta || primero) ? `<span class="parte"><b>${c.titulo}.</b> ${c.texto}</span>` : '') + (primero ? `<span class="parte encargo"><b>Encargo: ${minus(en.t)}.</b> ${en.d}</span>` : ''));
    tr.opciones.forEach((op, i) => {
      const r = Object.assign(Motor.efectoOpcion(estado, i), { gas: op.e.gas || 0 }), puede = Motor.puedePagar(estado, r);
      boton(`<b>${op.t}</b><span>${puede ? op.d : 'No te llega el dinero.'}</span><em>${fichas(r)}${op.riesgo >= 0.45 ? '<i class="riesgo">arriesgado</i>' : ''}</em>`, () => jugar(i), '', !puede);
    });
    pintarRepostar(); pintarMarcador(); escena();
  }
  function pintarRepostar() {
    const p = Motor.parada(estado);
    bRepostar.hidden = !p.puede;
    bRepostar.classList.toggle('urge', estado.gasolina < 9);
    bRepostar.innerHTML = `<b>Repostar</b><small>${p.litros} L, ${num(p.coste)} €, ${p.min} min</small>`;
  }
  bRepostar.addEventListener('click', () => {
    if (bloqueado || bRepostar.hidden) return;
    estado = Motor.repostar(estado); Sonido.tocar('repostar'); decir('Depósito a ' + num(estado.gasolina) + ' litros'); mostrarTramo();
  });

  /* Trozo de carretera entre decisión y decisión. Se salta tocando. */
  function viajar(r, luego) {
    let hecho = false;
    const fin = () => { if (hecho) return; hecho = true; saltar = null; flotantes.innerHTML = ''; luego(); };
    if (quieto) { fin(); return; }
    panel.classList.add('fuera'); bRepostar.hidden = true; flotar(r);
    escena(Object.assign({ ritmo: Motor.KM_TRAMO[estado.fase][estado.tramo] ? 1.2 : 0.5, avance: AVANCE[estado.fase][estado.tramo + 1] }, Motor.idTramo(estado) === 'salida' ? { via: 'autovia' } : {}));
    saltar = fin; setTimeout(fin, 1250);
  }

  /* Los tramos largos los conduces tú */
  let aMano = leer('volante', true) && !quieto;
  function alVolante(r, avisosAntes, luego) {
    if (!aMano || !Motor.seConduce(estado) || estado.paciencia <= 0) { viajar(r, () => luego(avisosAntes)); return; }
    const v = $('#volante'), aviso = $('#v-aviso'), dura = 9;
    const primera = !album.conduce;
    panel.classList.add('fuera'); bRepostar.hidden = true; flotar(r);
    ruta.style.setProperty('--viaje', dura + 's');
    escena({ ritmo: 1.1, avance: AVANCE[estado.fase][estado.tramo + 1], suceso: null });
    v.hidden = false; conduciendo = true; Sonido.rodar(1.4, Motor.climaDe(estado).cielo === 'lluvia');
    aviso.innerHTML = '<b>Toca para cambiar de carril</b>' + (primera ? 'Si te comes al de delante, frenazo.' : '');
    setTimeout(() => { flotantes.innerHTML = ''; }, 1300);
    const quitar = setTimeout(() => { aviso.innerHTML = ''; }, primera ? 3600 : 1900);
    const fin = n => {
      clearTimeout(quitar); conduciendo = false; Escena.parar(); v.hidden = true; ruta.style.removeProperty('--viaje'); album.conduce = true; guardar('album', album);
      if (n === null) { flotantes.innerHTML = ''; luego(avisosAntes); return; }
      const x = Motor.conducir(estado, n); estado = x.estado; pintarMarcador();
      Sonido.tocar(n ? 'toque' : 'bueno'); flotar(x.r, n === 0 ? 'Conducción limpia' : n === 1 ? 'Un frenazo' : n + ' frenazos');
      let ya = false; const sigue = () => { if (ya) return; ya = true; saltar = null; flotantes.innerHTML = ''; luego(avisosAntes.concat(x.avisos)); };
      saltar = sigue; setTimeout(sigue, 1400);
    };
    $('#v-saltar').onclick = ev => { ev.stopPropagation(); fin(null); };
    Escena.conducir({ dura, hueco: 12 - estado.dia * 0.8, alAcabar: fin, alFrenar: n => { Sonido.tocar('malo'); aviso.innerHTML = '<b class="malo">' + ['¡Frenazo!', '¡Que te lo comes!', '¡Pero mira!', '¡Otro!'][Math.min(3, n - 1)] + '</b>'; setTimeout(() => { aviso.innerHTML = ''; }, 800); } });
  }
  let conduciendo = false;
  $('#volante').addEventListener('pointerdown', ev => { if (ev.target.id !== 'v-saltar') { Escena.cambiarCarril(); Sonido.tocar('carril'); } });
  $('#viaje').addEventListener('pointerdown', () => { if (saltar) saltar(); });

  function jugar(i) {
    if (bloqueado) return;
    const x = Motor.elegir(estado, i);
    if (!x.r) return;
    bloqueado = true; estado = x.estado; Sonido.tocar('toque'); pintarMarcador();
    alVolante(x.r, x.avisos, previos => {
      if (!x.suceso) { avisos(previos, seguir); return; }
      const s = x.suceso;
      escenaSuceso(s); Sonido.tocar(s.tipo);
      if (!album.sucesos.includes(s.id)) { album.sucesos.push(s.id); guardar('album', album); }
      if (!s.opciones) { tarjeta(s.tipo, s.titulo, s.texto, x.rs, () => avisos(previos, seguir)); return; }
      abrirPanel(s.titulo, s.texto, s.tipo);
      s.opciones.forEach((op, k) => {
        const puede = !op.e || Motor.puedePagar(estado, op.e);
        const pct = op.p ? Math.round(Math.min(1, op.p + Motor.modificadores(estado).suerte) * 100) : 0;
        boton(`<b>${op.t}</b><span>${puede ? op.d : 'No te llega el dinero.'}</span><em>${op.p ? `<i class="riesgo">apuesta: ${pct} % de que salga bien</i>` : fichas(Motor.efectoSuceso(estado, op.e, s.tipo))}</em>`, () => {
          const y = Motor.resolver(estado, k);
          if (!y.r) return;
          estado = y.estado; pintarMarcador(); Sonido.tocar(y.gana === null ? 'toque' : y.gana ? 'bueno' : 'malo');
          const luego = () => avisos(previos.concat(y.avisos), seguir);
          if (y.gana === null) { flotar(y.r); luego(); return; }
          escenaSuceso(s); tarjeta(y.gana ? 'bueno' : 'malo', y.gana ? 'Ha salido bien' : 'Ha salido regular', y.texto, y.r, luego);
        }, '', !puede);
      });
      medirSuelo();
    });
  }
  function escenaSuceso(s) { escena(Object.assign({ suceso: s.dibujo || null, avance: AVANCE[estado.fase][estado.tramo + 1] - 0.02, ritmo: 0.4 }, estado.tramo === 0 && estado.fase === 'ida' && s.id !== 'rotonda' && s.id !== 'bache' && s.id !== 'rencor' ? { via: 'autovia' } : {}, s.cielo ? { cielo: s.cielo } : {})); }
  function tarjeta(tipo, titulo, texto, r, luego) {
    abrirPanel(titulo, texto, tipo, r ? `<em class="saldo">${fichas(r)}</em>` : '');
    boton('Continuar', () => luego(), 'fuerte'); medirSuelo();
  }
  function avisos(lista, luego) {
    if (!lista.length) { luego(); return; }
    const a = lista[0]; Sonido.tocar(a.id === 'santo' ? 'bueno' : 'malo'); pintarMarcador();
    tarjeta(a.id === 'santo' ? 'bueno' : 'malo', a.titulo, a.texto, a.r, () => avisos(lista.slice(1), luego));
  }

  function seguir() {
    const x = Motor.avanzar(estado);
    estado = x.estado;
    if (estado.terminada && estado.motivo === 'semana') { terminar(x.cierre.encargo); return; }
    const despues = () => {
      if (estado.terminada) terminar();
      else if (estado.noche) noche();
      else mostrarTramo();
    };
    if (x.cierre.tipo === 'tarde') {
      pintarMarcador(); Sonido.tocar('malo');
      tarjeta('malo', 'Llegas tarde', x.cierre.texto + (estado.diasTarde > 1 ? ' Cada vez que llegas tarde duele más.' : ' En la entrada alguien mira el reloj por ti.'), null, () => avisos(x.cierre.avisos, despues));
      return;
    }
    if (x.cierre.tipo === 'bien') { decir(x.cierre.texto); Sonido.tocar('bueno'); }
    despues();
  }

  document.addEventListener('keydown', ev => {
    if (telon.classList.contains('on')) return;
    if (conduciendo) {
      const k = ev.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') Escena.cambiarCarril(-1); else if (k === 'arrowright' || k === 'd') Escena.cambiarCarril(0); else if (k === ' ' || k === 'enter') { ev.preventDefault(); if (!ev.repeat) Escena.cambiarCarril(); }
      return;
    }
    if (ev.key === 'Enter' || ev.key === ' ') {
      if (saltar) { ev.preventDefault(); saltar(); return; }
      if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
      const b = pOpc.querySelector('.fuerte'); if (b) { ev.preventDefault(); b.click(); }
    } else if (/^[1-3]$/.test(ev.key) && !panel.hidden && !saltar) { const b = pOpc.children[Number(ev.key) - 1]; if (b) b.click(); }
    else if (ev.key === 'r' || ev.key === 'R') bRepostar.click();
    else if (ev.key === 'Escape' && !ruta.hidden && !saltar) pausa();
  });

  /* ---------- tarjetas grandes ---------- */
  function abrirCarta(html, clase) {
    carta.className = clase || ''; carta.innerHTML = html; carta.scrollTop = 0;
    telon.classList.add('on'); carta.focus({ preventScroll: true });
    // detrás de la tarjeta sigue la carretera
    Escena.ponerEstado({ suelo: acoplado.matches ? window.innerHeight : Math.max(260, window.innerHeight - carta.offsetHeight + 24) });
  }
  function cerrarCarta() { telon.classList.remove('on'); }
  const al = (sel, f) => { const b = $(sel); if (b) b.addEventListener('click', () => { Sonido.arrancar(); Sonido.tocar('toque'); f(b); }); };
  const listaApanos = ids => ids.map(id => APANOS.find(a => a.id === id)).map(a => `<li><i>${a.icono}</i><span><b>${a.t}</b>${a.d}</span></li>`).join('');

  function noche() {
    guardar('partida', estado); panel.hidden = true;
    const n = estado.noche, j = estado.jornadas[estado.dia], m = CLIMAS.find(c => c.id === estado.climas[estado.dia + 1]);
    pintarMarcador(); marcador.hidden = ruta.hidden = true; Sonido.rodar(0);
    Escena.ponerEstado({ momento: 'noche', cielo: 'despejado', ritmo: 0.03, avance: 0.97, suceso: null, arriba: 0, paciencia: estado.paciencia });
    abrirCarta(`
      <h1 id="c-tit"><small>Fin del ${DIAS[estado.dia]}</small>En casa a las ${Motor.minutosAHora(n.casa)}</h1>
      <p>${n.texto}</p>
      <div class="fila"><span><small>Fichaje</small><b class="${j.tarde ? 'malo' : 'bueno'}">${Motor.minutosAHora(j.entrada)}</b></span><span><small>Descanso</small><b class="bueno">+${n.descanso}</b></span><span><small>Paciencia</small><b>${Math.round(estado.paciencia)}</b></span><span><small>Gasolina</small><b>${num(estado.gasolina)} L</b></span></div>
      ${lineaEncargo(n.encargo)}
      <p class="titulo-lista">Elige un apaño para toda la semana</p>
      <div class="apanos">${n.ofertas.map(id => APANOS.find(a => a.id === id)).map(a => `<button data-id="${a.id}"><i>${a.icono}</i><span><b>${a.t}</b>${a.d}</span></button>`).join('')}</div>
      <p class="nota"><b>Mañana, ${DIAS[estado.dia + 1]}:</b> ${minus(m.titulo)}. ${m.texto}</p>`);
    carta.querySelectorAll('.apanos button').forEach(b => b.addEventListener('click', () => {
      Sonido.tocar('bueno'); estado = Motor.dormir(estado, b.dataset.id); cerrarCarta(); mostrarTramo();
    }));
  }

  const lineaEncargo = x => { const e = ENCARGOS.find(q => q.id === x.id); return `<p class="parte ${x.bien ? 'logrado' : 'fallado'}"><b>${x.bien ? 'Encargo cumplido' : 'Encargo fallado'}: ${minus(e.t)}.</b> ${x.bien ? e.bien + ` <b>+${e.pac} paciencia${e.eur ? ' y +' + e.eur + ' €' : ''}</b>` : e.mal}</p>`; };

  function pausa() {
    if (saltar || conduciendo) return;
    Sonido.rodar(0);
    const c = Motor.climaDe(estado), coche = Motor.cocheDe(estado);
    abrirCarta(`
      <h1 id="c-tit"><small>${DIAS[estado.dia]}, ${Motor.hora(estado)}</small>Pausa</h1>
      <p><b>${coche.t}.</b> ${coche.rasgo}.</p><p><b>${c.titulo}.</b> ${c.texto}</p>
      <p><b>Encargo de hoy: ${minus(Motor.encargoDe(estado).t)}.</b> ${Motor.encargoDe(estado).d}</p>
      <p class="titulo-lista">Tus apaños</p>
      ${estado.apanos.length ? `<ul class="puestos">${listaApanos(estado.apanos)}</ul>` : '<p>Todavía ninguno. Esta noche eliges el primero.</p>'}
      <div class="botones"><button class="fuerte" id="b-seguir">Seguir</button><button class="claro" id="b-sonido">${Sonido.activo() ? 'Quitar el sonido' : 'Poner el sonido'}</button><button class="claro ancho" id="b-volante">${aMano ? 'Conducir: a mano' : 'Conducir: automático'}</button><button class="claro ancho" id="b-dejar">Abandonar la semana</button></div>`);
    al('#b-seguir', () => { cerrarCarta(); medirSuelo(); Sonido.rodar(0.5, c.cielo === 'lluvia'); });
    al('#b-sonido', b => { b.textContent = Sonido.cambiar() ? 'Quitar el sonido' : 'Poner el sonido'; });
    al('#b-volante', b => { aMano = !aMano; guardar('volante', aMano); b.textContent = aMano ? 'Conducir: a mano' : 'Conducir: automático'; });
    al('#b-dejar', b => { if (b.dataset.seguro) { guardar('partida', null); portada(); } else { b.dataset.seguro = '1'; b.textContent = 'Pulsa otra vez para abandonar'; } });
  }
  $('#pausa').addEventListener('click', pausa);

  /* ---------- informe ---------- */
  function terminar(encargo) {
    panel.hidden = true; marcador.hidden = ruta.hidden = true; guardar('partida', null); Sonido.rodar(0);
    const inf = Motor.informe(estado), semana = estado.motivo === 'semana';
    album.semanas += 1;
    const nuevas = Motor.medallas(estado, album.semanas).filter(id => !album.medallas.includes(id));
    const coches = COCHES.filter(c => c.logro && nuevas.includes(c.logro));
    const record = inf.puntos > album.record, antes = album.record;
    album.medallas = album.medallas.concat(nuevas); album.record = Math.max(album.record, inf.puntos);
    if (estado.diaria) album.diarias = { [estado.diaria]: Math.max(inf.puntos, album.diarias[estado.diaria] || 0) };
    guardar('album', album);
    Escena.ponerEstado({ momento: semana ? 'atardecer' : 'noche', cielo: 'despejado', ritmo: semana ? 0.3 : 0.02, avance: semana ? 0.97 : 0.5, fase: 'vuelta', suceso: null, arriba: 0, paciencia: estado.paciencia });
    Sonido.tocar(nuevas.length ? 'medalla' : semana ? 'bueno' : 'fin');
    const top = estado.sucesos.map(s => ({ s: SUCESOS.find(x => x.id === s.id), dia: s.dia }));
    abrirCarta(`
      <h1 id="c-tit"><small>${semana ? 'Semana terminada' : 'Sin paciencia el ' + DIAS[estado.dia]}</small>${inf.rango.nombre}</h1>
      <p>${inf.rango.texto}</p>
      <div class="puntos"><b>${num(inf.puntos)}</b><span>puntos${record ? (antes ? '<br><em>Nuevo récord. El anterior: ' + num(antes) + '</em>' : '') : '<br>Tu récord: ' + num(album.record)}</span><pre aria-hidden="true">${Motor.cuadritos(estado)}</pre></div>
      ${encargo ? lineaEncargo(encargo) : ''}
      ${nuevas.length ? `<p class="titulo-lista">${nuevas.length > 1 ? 'Medallas nuevas' : 'Medalla nueva'}</p><ul class="puestos">${nuevas.map(id => MEDALLAS.find(m => m.id === id)).map(m => `<li><i>${m.icono}</i><span><b>${m.t}</b>${m.d}</span></li>`).join('')}</ul>` : ''}
      ${coches.length ? `<p class="destacado"><b>Coche nuevo:</b> ${coches.map(c => c.t.toLowerCase()).join(' y ')}. Lo tienes en la portada.</p>` : ''}
      <p class="titulo-lista">Si todas tus semanas fueran así</p>
      <p class="destacado"><b>${num(inf.horasSemana, 1)} horas</b> al volante por semana son <b>${num(inf.horasAnio)} al año</b>: <b>${num(inf.diasAnio, 1)} días enteros</b> metido en el coche, o ${num(inf.jornadas)} jornadas de trabajo sin cobrar.</p>
      <details><summary>Ver las cuentas y lo que te ha pasado</summary>
      <table class="cuentas">
        <tr><td>Kilómetros al año</td><td>${num(inf.kmAnio)} km</td></tr>
        <tr><td>Gasolina al año</td><td>${num(inf.eurosAnio)} €</td></tr>
        <tr><td>Cafés al año</td><td>${num(inf.cafesAnio)}</td></tr>
        <tr><td>Días que llegas tarde esta semana</td><td class="${inf.diasTarde ? 'malo' : 'bueno'}">${inf.diasTarde} de ${inf.diasFichados}</td></tr>
        <tr><td>Encargos cumplidos</td><td>${estado.cumplidos.length} de ${estado.jornadas.filter(j => j.casa).length}</td></tr>
        <tr><td>Paciencia que te queda</td><td class="${inf.paciencia < 25 ? 'malo' : 'bueno'}">${inf.paciencia} / 100</td></tr>
        <tr><td>Dinero que te queda</td><td>${num(inf.eur)} €</td></tr>
      </table>
      ${top.length ? `<p class="titulo-lista">Lo que te ha pasado</p><ul class="lista">${top.map(x => `<li class="${x.s.tipo === 'malo' ? 'mal' : x.s.tipo === 'bueno' ? 'bien' : ''}">${x.s.titulo}<small>${DIAS[x.dia]}</small></li>`).join('')}</ul>` : ''}
      <p class="nota">Cuenta: tus horas de esta semana por 46 semanas laborables${semana ? '' : ', completando los días que faltaron con el mismo ritmo'}. Sale de tu partida, no de una estadística.</p></details>
      <div class="botones pegado"><button class="fuerte" id="b-otra">Otra semana</button><button class="claro" id="b-compartir">Compartir</button><button class="claro" id="b-portada">Portada</button></div>`);
    al('#b-otra', () => empezar({ coche: estado.coche }));
    al('#b-portada', portada);
    al('#b-compartir', () => compartir(inf));
  }
  function compartir(inf) {
    const t = `El follón · ${estado.diaria ? 'semana del ' + estado.diaria.split('-').reverse().join('/') : 'mi semana en la A-5'}\n${num(inf.puntos)} puntos · ${inf.rango.nombre}\n${Motor.cuadritos(estado)}\n${num(inf.diasAnio, 1)} días al año metido en el coche`;
    const copiar = () => navigator.clipboard && navigator.clipboard.writeText
      ? navigator.clipboard.writeText(t + '\n' + ENLACE).then(() => decir('Copiado. Pégalo donde quieras.'), () => decir('No se ha podido copiar'))
      : decir('Tu navegador no deja copiar');
    if (navigator.share && matchMedia('(pointer: coarse)').matches) navigator.share({ text: t, url: ENLACE }).catch(e => { if (e.name !== 'AbortError') copiar(); });
    else copiar();
  }

  /* ---------- portada y álbum ---------- */
  function fondoPortada() {
    marcador.hidden = ruta.hidden = true; panel.hidden = true; Sonido.rodar(0);
    Escena.ponerEstado({ portada: true, fase: 'ida', avance: 0.7, cielo: 'despejado', momento: 'amanecer', ritmo: 0.6, suceso: null, nieve: false, arriba: 0 });
  }
  function portada() {
    fondoPortada();
    const sigue = partidaGuardada(), dia = hoy(), marca = album.diarias[dia];
    let i = Math.max(0, COCHES.findIndex(c => c.id === album.coche && cocheLibre(c)));
    abrirCarta(`
      <h1 id="c-tit"><small>${PORTADA.kicker}</small>${PORTADA.titulo}</h1>
      <p>${PORTADA.entradilla}</p>
      <div class="garaje"><button id="b-antes" aria-label="Coche anterior">‹</button><div id="coche" aria-live="polite"></div><button id="b-despues" aria-label="Coche siguiente">›</button></div>
      <div class="botones">
        ${sigue ? `<button class="fuerte ancho" id="b-seguir">Seguir el ${DIAS[sigue.dia]}</button>` : ''}
        <button class="${sigue ? 'claro' : 'fuerte ancho'}" id="b-empezar">${sigue ? 'Semana nueva' : 'Empezar la semana'}</button>
        <button class="claro" id="b-diaria">Semana del día${marca ? `<small>tu marca: ${num(marca)}</small>` : '<small>igual para todos</small>'}</button>
        <button class="claro" id="b-album">Álbum<small>${album.medallas.length} de ${MEDALLAS.length} medallas</small></button>
      </div>
      <details><summary>Cómo se juega</summary><ul class="lista">${REGLAS.map(r => `<li>${r}</li>`).join('')}</ul><p class="nota">${PORTADA.pie}</p></details>`, 'portada');
    const pinta = () => {
      const c = COCHES[i], ok = cocheLibre(c);
      $('#coche').innerHTML = `${dibujoCoche(c, ok)}<b>${ok ? c.t : 'Sin desbloquear'}</b><span>${ok ? c.d : c.pista + '.'}</span><em>${c.rasgo}</em>`;
      $('#b-empezar').disabled = !ok;
      if (ok) { album.coche = c.id; guardar('album', album); }
    };
    al('#b-antes', () => { i = (i + COCHES.length - 1) % COCHES.length; pinta(); });
    al('#b-despues', () => { i = (i + 1) % COCHES.length; pinta(); });
    al('#b-seguir', () => { estado = sigue; cerrarCarta(); estado.noche ? noche() : mostrarTramo(); });
    al('#b-empezar', () => empezar({ coche: COCHES[i].id }));
    // la del día se juega siempre con el mismo coche, para que las marcas se puedan comparar
    al('#b-diaria', () => empezar({ coche: 'utilitario', semilla: 'dia-' + dia, diaria: dia }));
    al('#b-album', verAlbum);
    pinta();
  }
  function dibujoCoche(c, ok) {
    const col = ok ? c.color : '#b8c2c9', alto = { furgo: 8, suv: 17 }[c.id] || 21, fin = c.id === 'furgo' ? 14 : 24;
    return `<svg viewBox="0 0 140 62" aria-hidden="true"><ellipse cx="70" cy="56" rx="60" ry="4" fill="#0002"/><path d="M8 48V36q0-5 7-6l15-3 L${fin + 24} ${alto}q2-3 6-3h${c.id === 'furgo' ? 66 : 40}q5 0 8 3l${c.id === 'furgo' ? 2 : 14} ${32 - alto}q8 2 8 7v9q0 4-4 4H12q-4 0-4-4z" fill="${col}" stroke="#12202b" stroke-width="2.5" stroke-linejoin="round"/><path d="M${fin + 13} 28L${fin + 29} ${alto + 3}h16v${25 - alto}zM${fin + 50} ${alto + 3}h${c.id === 'furgo' ? 14 : 21}l${c.id === 'furgo' ? 0 : 10} ${25 - alto}h-${c.id === 'furgo' ? 14 : 31}z" fill="#cfe4ee" stroke="#12202b" stroke-width="1.5"/><g fill="#12202b"><circle cx="34" cy="50" r="9"/><circle cx="106" cy="50" r="9"/></g><g fill="#dbe2e6"><circle cx="34" cy="50" r="4"/><circle cx="106" cy="50" r="4"/></g><rect x="8" y="36" width="7" height="5" rx="2" fill="#ffd45e"/></svg>`;
  }

  function verAlbum() {
    abrirCarta(`
      <h1 id="c-tit"><small>${album.semanas === 1 ? '1 semana jugada' : num(album.semanas) + ' semanas jugadas'} · récord ${num(album.record)}</small>Álbum</h1>
      <p class="titulo-lista">Medallas: ${album.medallas.length} de ${MEDALLAS.length}</p>
      <ul class="medallas">${MEDALLAS.map(m => `<li class="${album.medallas.includes(m.id) ? '' : 'falta'}"><i>${m.icono}</i><b>${m.t}</b><span>${m.d}</span></li>`).join('')}</ul>
      <p class="titulo-lista">Sucesos vistos: ${SUCESOS.filter(s => album.sucesos.includes(s.id)).length} de ${SUCESOS.length}</p>
      <ul class="cromos">${SUCESOS.map(s => album.sucesos.includes(s.id) ? `<li class="${s.tipo}">${s.titulo}</li>` : '<li class="falta">¿?</li>').join('')}</ul>
      <div class="botones pegado"><button class="fuerte" id="b-volver">Volver</button></div>`);
    al('#b-volver', portada);
  }

  function empezar(op) {
    estado = Motor.nuevaPartida(op); cerrarCarta(); mostrarTramo();
  }

  Escena.montar($('#viaje'));
  portada();
})();
