/* Todo el contenido del juego: tramos, opciones, sucesos y textos.
   Para añadir un suceso basta con meter otro objeto en SUCESOS. */

const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes'];

/* Un tramo es una decisión. Cada opción lleva sus efectos:
   min = minutos de retraso (negativo = ganas tiempo), pac = paciencia,
   gas = litros, riesgo = probabilidad de que salte un suceso de la lista. */
const TRAMOS = {
  ida: [
    {
      id: 'salida', titulo: 'La salida', sub: 'Talavera, antes de las siete',
      texto: 'El despertador suena en la oscuridad. El coche está helado y el parabrisas, con escarcha. La A-5 te espera como cada día.',
      opciones: [
        { t: 'Salir a las 6:30', d: 'Madrugón. Café en la gasolinera y carretera vacía.', e: { min: -14, pac: -8, gas: 0 }, riesgo: 0.12 },
        { t: 'Salir a las 7:00', d: 'Lo de siempre. Ni muy pronto ni muy tarde.', e: { min: 0, pac: 0, gas: 0 }, riesgo: 0.3 },
        { t: 'Salir a las 7:20', d: 'Cinco minutos más de cama. Se sale cuando se puede.', e: { min: 16, pac: 7, gas: 0 }, riesgo: 0.45 }
      ]
    },
    {
      id: 'a5', titulo: 'La A-5', sub: 'El tramo grande',
      texto: 'Dos carriles, un camión y una furgoneta que va a 98. Delante, la fila de luces rojas se estira hasta donde alcanza la vista.',
      opciones: [
        { t: 'Apechugar por la derecha', d: 'Velocidad legal, música tranquila, paciencia de monje.', e: { min: 6, pac: -3, gas: -1 }, riesgo: 0.25 },
        { t: 'Ir a rebufo del camión', d: 'Ahorras gasolina y te cabreas con cada frenazo.', e: { min: 9, pac: -9, gas: -3 }, riesgo: 0.3 },
        { t: 'Arriesgar por el carril izquierdo', d: 'Adelantar todo lo que se pueda. A veces sale bien.', e: { min: -8, pac: -2, gas: -1 }, riesgo: 0.6 }
      ]
    },
    {
      id: 'madrid', titulo: 'Entrar en Madrid', sub: 'La última milla',
      texto: 'Madrid ya se ve. Quedan ocho kilómetros que pueden durar ocho minutos o cuarenta.',
      opciones: [
        { t: 'M-50 y para dentro', d: 'Más kilómetros, menos semáforos.', e: { min: 4, pac: -2, gas: -2 }, riesgo: 0.3 },
        { t: 'Por el centro, como siempre', d: 'Atascos, obras y un carril cortado por un contenedor.', e: { min: 12, pac: -6, gas: -1 }, riesgo: 0.4 },
        { t: 'Aparcar lejos y andar', d: 'Dejas el coche en la periferia y caminas quince minutos.', e: { min: -6, pac: 4, gas: -1 }, riesgo: 0.1 }
      ]
    }
  ],
  vuelta: [
    {
      id: 'oficina', titulo: 'La salida de la oficina', sub: 'Madrid, 18:00',
      texto: 'Suena el reloj. La última reunión acaba de terminar y en la pantalla del móvil ya parpadea el estado del tráfico.',
      opciones: [
        { t: 'Salir pitando a las 17:30', d: 'Antes de que se forme. Con la excusa del tren.', e: { min: -10, pac: -4, gas: 0 }, riesgo: 0.2 },
        { t: 'Salir a las 18:00', d: 'Hora de salida oficial. Ni te lo planteas de otra forma.', e: { min: 0, pac: 0, gas: 0 }, riesgo: 0.4 },
        { t: 'Quedarte a terminar el informe', d: 'Sales a las 19:30 y vuelves de noche, pero sin deberes.', e: { min: 24, pac: 6, gas: 0 }, riesgo: 0.2 }
      ]
    },
    {
      id: 'salirmadrid', titulo: 'Salir de Madrid', sub: 'La M-30 primero',
      texto: 'El navegador te ofrece tres rutas. Las tres están en rojo. Elige tu veneno.',
      opciones: [
        { t: 'M-50, sin pensarlo', d: 'El rodeo de siempre. Aburrido y casi siempre mejor.', e: { min: 5, pac: -2, gas: -2 }, riesgo: 0.3 },
        { t: 'Por dentro, atajando', d: 'Semáforos, glorietas y un giro a la izquierda imposible.', e: { min: 14, pac: -7, gas: -1 }, riesgo: 0.45 },
        { t: 'Esperar diez minutos en la oficina', d: 'Dejar que se despeje la salida. Café de máquina incluido.', e: { min: -8, pac: -3, gas: 0 }, riesgo: 0.2 }
      ]
    },
    {
      id: 'casa', titulo: 'La vuelta a casa', sub: 'Últimos cien kilómetros',
      texto: 'El sol se pone por el oeste, justo de frente. Los ojos pesan y la radio repite la misma canción.',
      opciones: [
        { t: 'Tirar de café y seguir', d: 'Un café de gasolinera y a la carretera sin parar.', e: { min: 0, pac: 3, gas: -1, cafe: 1 }, riesgo: 0.3 },
        { t: 'Parar a estirar las piernas', d: 'Diez minutos en el área de servicio. Llegas más tarde y mejor.', e: { min: 10, pac: 9, gas: -1 }, riesgo: 0.1 },
        { t: 'Apretar para llegar a la cena', d: 'Sin paradas. La cena se enfría y tú también.', e: { min: -7, pac: -8, gas: -2 }, riesgo: 0.5 }
      ]
    }
  ]
};

/* Sucesos. tipo: malo / bueno / neutro (solo cambia el color del aviso). */
const SUCESOS = [
  { id: 'camion', tipo: 'malo', titulo: 'El camión que no se quita', texto: 'Dos camiones adelantándose el uno al otro durante once kilómetros. A 102 y 103.', min: 8, pac: -5 },
  { id: 'obras', tipo: 'malo', titulo: 'Obras en el kilómetro 78', texto: 'Un carril cortado, conos hasta el infinito y nadie trabajando.', min: 13, pac: -6 },
  { id: 'lluvia', tipo: 'malo', titulo: 'Lluvia en Madrid', texto: 'Cuatro gotas y la ciudad entera se pone a 60 por hora.', min: 10, pac: -4, cielo: 'lluvia' },
  { id: 'arcon', tipo: 'neutro', titulo: 'Movimiento en el arcén', texto: 'Alguien frena en seco porque hay una bolsa de plástico. La bolsa está bien.', min: 5, pac: -2 },
  { id: 'rotonda', tipo: 'malo', titulo: 'La rotonda de la vergüenza', texto: 'Tres coches parados sin decidirse por la salida. Tú tampoco te decides.', min: 7, pac: -4 },
  { id: 'tractor', tipo: 'malo', titulo: 'Un tractor en el 121', texto: 'A 25 por hora, con dos coches detrás y un tercero que se asoma a ver.', min: 9, pac: -5 },
  { id: 'accidente', tipo: 'malo', titulo: 'Un accidente en el otro sentido', texto: 'Todo el mundo mira. El atasco de tu sentido es por mirar el del otro.', min: 17, pac: -9 },
  { id: 'ave', tipo: 'neutro', titulo: 'El AVE que nunca llega', texto: 'En la radio hablan otra vez del AVE a Talavera. Tú sigues en la A-5.', min: 0, pac: -7 },
  { id: 'niebla', tipo: 'malo', titulo: 'Niebla sobre el Tajo', texto: 'No se ve a diez metros. Antiniebla encendida y a rezar.', min: 11, pac: -6, cielo: 'niebla' },
  { id: 'guardia', tipo: 'neutro', titulo: 'Control en el kilómetro 92', texto: 'Un coche verde en el arcén. Todos frenan a 100 de golpe. Tú también.', min: 4, pac: -3 },
  { id: 'libre', tipo: 'bueno', titulo: 'Carril derecho despejado', texto: 'De repente, tres kilómetros de nada por delante. Un regalo.', min: -7, pac: 6 },
  { id: 'semaforo', tipo: 'bueno', titulo: 'Todos los semáforos en verde', texto: 'Entras en Madrid encadenando verdes. No pasa nunca.', min: -6, pac: 5 },
  { id: 'cafe', tipo: 'bueno', titulo: 'Café de máquina decente', texto: 'El de la gasolinera del kilómetro 110 está bueno hoy. Milagro.', min: 0, pac: 7, cafe: 1 },
  { id: 'companero', tipo: 'neutro', titulo: 'Un compañero te cuenta su vida', texto: 'Quince minutos de audios sobre su cuñado y una reforma.', min: 0, pac: -5 },
  { id: 'operacion', tipo: 'malo', titulo: 'Operación salida', texto: 'Es viernes. Medio Madrid sale a la vez. Tú vas en dirección contraria, pero da igual.', min: 18, pac: -8 },
  { id: 'pinchazo', tipo: 'malo', titulo: 'Pinchazo en el arcén', texto: 'Cambias la rueda con el chaleco puesto y los camiones pasando a un metro.', min: 25, pac: -10 },
  { id: 'gasofa', tipo: 'neutro', titulo: 'Gasolinera a 1,69 el litro', texto: 'Paras a repostar y de paso te llevas un café y un donut.', min: 6, pac: 4, gas: 32, cafe: 1 },
  { id: 'atasco_tonto', tipo: 'malo', titulo: 'Atasco sin motivo', texto: 'Ni obras, ni accidente, ni nada. Simplemente, todos frenan.', min: 12, pac: -6 },
  { id: 'via', tipo: 'bueno', titulo: 'El carril de la Vía de Servicio', texto: 'Te metes por la vía de servicio y te saltas media cola.', min: -9, pac: 3 },
  { id: 'radio', tipo: 'bueno', titulo: 'Empieza tu canción', texto: 'La ponen justo cuando arrancas. La cantas entera, mal.', min: 0, pac: 8 }
];

const CAFES = [
  'café de máquina de la oficina', 'café de gasolinera a 1,40', 'café en vaso de cartón',
  'café solo de bar de polígono', 'descafeinado de sobre', 'café con hielo en verano'
];

/* Rangos por paciencia restante, de mejor a peor. El primero que encaje, manda. */
const RANGOS = [
  { min: 70, nombre: 'Sufrido profesional', texto: 'Lo llevas con una calma que asusta. Podrías escribir un libro sobre la A-5 y aún te sobrarían capítulos.' },
  { min: 45, nombre: 'Veterano del arcén', texto: 'Sabes dónde está cada bache, cada radar y cada obra eterna. Ya no discutes con el navegador.' },
  { min: 25, nombre: 'Alma en pena de la A-5', texto: 'La carretera te ha gastado la paciencia a plazos. Un día de estos te quedas a vivir en el área de servicio.' },
  { min: 0, nombre: 'Al borde del arcén', texto: 'Cada mañana es una prueba de resistencia. El coche te conoce mejor que tu familia.' }
];

const PORTADA = {
  titulo: 'El follón',
  kicker: 'Un día más en la A-5',
  entradilla: 'Cada partida es una semana de idas y vueltas entre Talavera y Madrid. Tomas microdecisiones, aguantas lo que salga y al final el juego te dice, con números, cuánta vida llevas perdida en la carretera.',
  pie: 'Humor reconocible, marcas inventadas y ninguna cifra real de nadie. Todo lo que sale aquí lo has vivido tú o el de al lado.'
};

const REGLAS = [
  'Paciencia: si llega a cero, la semana se acaba antes de tiempo.',
  'Gasolina: el depósito aguanta la semana justa. Si te quedas seco, lo pagas en paciencia y minutos.',
  'Reloj: sales a las 7:00 y hay que entrar a las 9:00. Cada minuto de retraso cuenta.',
  'Al final, el informe convierte tu semana en horas al año, kilómetros y cafés de gasolinera.'
];
