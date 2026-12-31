/* Todo el contenido del juego: coches, tiempo, situaciones, sucesos, apaños, medallas y textos.
   Para añadir algo basta con meter otro objeto en su lista; las pruebas avisan si falta un campo. */

const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes'];

/* Los seis tramos de un día, en orden. */
const RUTA = {
  ida: ['salida', 'a5', 'madrid'],
  vuelta: ['oficina', 'salirmadrid', 'casa']
};

/* Efectos (en opciones y sucesos):
     min  minutos de carretera (negativo = ganas tiempo)
     sal  adelantas o retrasas la hora de salida; mueve el reloj, no el tiempo al volante
     pac  paciencia     gas  litros (positivo = ahorras)
     eur  euros         cafe  cafés que caen
   riesgo = probabilidad de que salte un suceso en ese tramo.
   Cada tramo tiene cinco situaciones: una por día, barajadas en cada partida.
   Siempre tiene que haber al menos una opción que no cueste dinero. */
const SITUACIONES = {
  salida: [
    { titulo: 'El despertador', texto: 'Suena en la oscuridad. El coche está helado y el parabrisas, con escarcha. La A-5 te espera como cada día.', opciones: [
      { t: 'Salir a las 6:30', d: 'Madrugón y carretera vacía.', e: { sal: -30, min: -3, pac: -9 }, riesgo: 0.15 },
      { t: 'Salir a las 7:00', d: 'Lo de siempre. Ni pronto ni tarde.', e: { pac: -1 }, riesgo: 0.3 },
      { t: 'Salir a las 7:20', d: '«Cinco minutos más», dijiste. Cuatro veces.', e: { sal: 20, min: 3, pac: 7 }, riesgo: 0.45 }
    ] },
    { titulo: 'La luz naranja', texto: 'Se enciende un testigo en el cuadro. Tiene forma de tetera, de submarino o de croqueta. No sabes cuál de las tres es peor.', opciones: [
      { t: 'Darle un golpecito al cuadro', d: 'Mecánica de precisión. A veces se apaga.', e: { pac: -2 }, riesgo: 0.5 },
      { t: 'Mirar el manual', d: 'Está en alemán y falta la página de los testigos.', e: { sal: 10, pac: -4 }, riesgo: 0.15 },
      { t: 'Parar a echarle aceite', d: 'No sabes si era eso, pero te quedas tranquilo.', e: { sal: 8, pac: 3, eur: -9 }, riesgo: 0.1 }
    ] },
    { titulo: 'El vecino en doble fila', texto: 'La furgoneta de tu vecino tapa la salida del garaje. Tiene los intermitentes puestos, que es como decir «vuelvo en un minuto».', opciones: [
      { t: 'Pitar hasta que baje', d: 'Se despierta el bloque entero. Baja en pijama.', e: { sal: 5, pac: -5 }, riesgo: 0.25 },
      { t: 'Subir a llamarle al timbre', d: 'Educado y lento. Te cuenta lo de la comunidad.', e: { sal: 14, pac: 1 }, riesgo: 0.25 },
      { t: 'Salir subiendo el bordillo', d: 'Cabes. Casi seguro que cabes.', e: { pac: -2, gas: -0.5 }, riesgo: 0.6 }
    ] },
    { titulo: 'Churros en la esquina', texto: 'La churrería acaba de levantar el cierre. El olor cruza la avenida, sube por la ventanilla y te mira a los ojos.', opciones: [
      { t: 'Media docena y un café', d: 'Hoy se conduce con los dedos llenos de azúcar.', e: { sal: 14, pac: 11, eur: -5, cafe: 1 }, riesgo: 0.25 },
      { t: 'Una porra al vuelo', d: 'Sin aparcar, por la ventanilla.', e: { sal: 5, pac: 5, eur: -2 }, riesgo: 0.35 },
      { t: 'Pasar de largo', d: 'Disciplina. Tristeza. Una tostada fría en papel de plata.', e: { pac: -4 }, riesgo: 0.2 }
    ] },
    { titulo: 'El compañero de coche', texto: 'Un compañero te escribe a las 6:52: «¿Me recoges? Estoy listo en nada». Vive a cinco minutos. «Nada» puede ser cualquier cosa.', opciones: [
      { t: 'Recogerle', d: 'Paga su parte de la gasolina y habla. Mucho.', e: { sal: 12, pac: -5, eur: 8 }, riesgo: 0.3 },
      { t: 'Quedar en la gasolinera', d: 'Que ande un poco. Llega con dos cafés.', e: { sal: 6, pac: 2, cafe: 1 }, riesgo: 0.35 },
      { t: '«Uy, ya voy por Maqueda»', d: 'Sigues en la cocina. Ahora tienes que darte prisa.', e: { sal: -6, pac: -3 }, riesgo: 0.3 }
    ] }
  ],
  a5: [
    { titulo: 'La fila de luces rojas', texto: 'Dos carriles, un camión y una furgoneta que va a 98. Delante, las luces rojas se estiran hasta donde alcanza la vista.', opciones: [
      { t: 'Apechugar por la derecha', d: 'Música tranquila y paciencia de monje.', e: { min: 6, pac: -2 }, riesgo: 0.25 },
      { t: 'Ir a rebufo del camión', d: 'Ahorras gasolina y te comes cada frenazo.', e: { min: 9, pac: -6, gas: 1.5 }, riesgo: 0.3 },
      { t: 'Tirar por la izquierda', d: 'Adelantar todo lo que se pueda. A veces sale bien.', e: { min: -7, pac: -4, gas: -1.5 }, riesgo: 0.6 }
    ] },
    { titulo: 'El que se pega', texto: 'Un coche gris te hace ráfagas a dos metros del maletero. Vas a 120. Delante de ti hay otros cuarenta coches, pero el problema eres tú.', opciones: [
      { t: 'Apartarte y dejarle pasar', d: 'Le verás dentro de tres kilómetros, en el mismo atasco.', e: { min: 3, pac: -2 }, riesgo: 0.2 },
      { t: 'Seguir igual, ni más ni menos', d: 'Dignidad a 120 por hora.', e: { pac: -7 }, riesgo: 0.4 },
      { t: 'Pasarte al carril de los camiones', d: 'Nadie te mete prisa. Tampoco avanzas.', e: { min: 9, pac: 3, gas: 1 }, riesgo: 0.15 }
    ] },
    { titulo: 'El navegador tiene una idea', texto: '«Ruta alternativa: ahorra cuatro minutos». Te quiere sacar de la autovía, cruzar tres pueblos y volver a entrar.', opciones: [
      { t: 'Hacerle caso', d: 'Tres pueblos, nueve badenes y un paso de ovejas.', e: { min: -4, pac: -4, gas: -1 }, riesgo: 0.65 },
      { t: 'Ignorarlo', d: '«Recalculando». Con retintín.', e: { min: 4, pac: -2 }, riesgo: 0.25 },
      { t: 'Seguir a uno de Talavera', d: 'Lleva una pegatina de San Isidro. Ese sabe.', e: { pac: -3 }, riesgo: 0.4 }
    ] },
    { titulo: 'El área de servicio', texto: 'Llevas media hora y la vejiga ha convocado una reunión urgente. A la derecha, un área de servicio con once autocares aparcados.', opciones: [
      { t: 'Parar y pedir algo', d: 'El baño es solo para clientes. El café, también.', e: { min: 12, pac: 7, eur: -3, cafe: 1 }, riesgo: 0.2 },
      { t: 'Parar solo al baño', d: 'Con cola. El secador de manos no seca.', e: { min: 8, pac: 2 }, riesgo: 0.2 },
      { t: 'Aguantar hasta Madrid', d: 'Has hecho cosas más difíciles. No muchas.', e: { min: -3, pac: -9 }, riesgo: 0.3 }
    ] },
    { titulo: 'La tertulia de la radio', texto: 'Cuatro señores discuten a gritos sobre si en España se cena tarde. Llevan veinte minutos. Ninguno ha dicho nada todavía.', opciones: [
      { t: 'Cambiar a música', d: 'La misma lista desde 2011. Funciona.', e: { min: 3, pac: 3 }, riesgo: 0.4 },
      { t: 'Discutir con ellos', d: 'Tú solo, en voz alta, y ganas. Te pasas una salida.', e: { min: 8, pac: 6, gas: -1 }, riesgo: 0.3 },
      { t: 'Silencio', d: 'Se oye un ruido nuevo en el motor. Mejor no haberlo oído.', e: { min: -2, pac: -5 }, riesgo: 0.25 }
    ] }
  ],
  madrid: [
    { titulo: 'La última milla', texto: 'Madrid ya se ve. Quedan ocho kilómetros que pueden durar ocho minutos o cuarenta.', opciones: [
      { t: 'M-50 y para dentro', d: 'Más kilómetros, menos semáforos.', e: { min: 4, pac: -2, gas: -1.5 }, riesgo: 0.3 },
      { t: 'Por el centro, como siempre', d: 'Obras y un carril cortado por un contenedor.', e: { min: 11, pac: -5 }, riesgo: 0.4 },
      { t: 'Aparcar lejos y andar', d: 'Quince minutos de paseo. Hasta sienta bien.', e: { min: -4, sal: 10, pac: 3 }, riesgo: 0.1 }
    ] },
    { titulo: 'La cremallera', texto: 'Tres carriles se convierten en uno. La norma dice que se pasa de uno en uno. La norma no ha venido nunca por aquí.', opciones: [
      { t: 'Ceder a uno, como toca', d: 'Se cuelan cuatro. El cuarto te saluda.', e: { min: 7, pac: -3 }, riesgo: 0.2 },
      { t: 'No ceder a nadie', d: 'Pegado al de delante y mirando al infinito.', e: { min: 2, pac: -7 }, riesgo: 0.4 },
      { t: 'Apurar hasta el final del carril', d: 'Eres ese. Hoy te toca ser ese.', e: { min: -6, pac: -2 }, riesgo: 0.65 }
    ] },
    { titulo: 'Buscar sitio', texto: 'La calle de la oficina está llena desde 1987. Un señor camina hacia su coche con las llaves en la mano. O eso parece.', opciones: [
      { t: 'Seguir al señor', d: 'Solo iba a por el paraguas.', e: { sal: 12, pac: -6 }, riesgo: 0.3 },
      { t: 'Meterlo en el parking', d: 'La barrera se levanta y la cartera tiembla.', e: { min: -4, pac: 4, eur: -14 }, riesgo: 0.05 },
      { t: 'Hueco pequeño, mucha fe', d: 'Siete maniobras y público en la terraza.', e: { sal: 5, pac: -5 }, riesgo: 0.5 }
    ] },
    { titulo: 'El carril bus', texto: 'Vacío, liso, brillante. A tu izquierda, trescientos coches parados. A tu derecha, el carril bus, que te llama por tu nombre.', opciones: [
      { t: 'Quedarte en tu sitio', d: 'Ves pasar a doce que no se quedan en el suyo.', e: { min: 9, pac: -6 }, riesgo: 0.2 },
      { t: 'Dejar el coche y coger el bus', d: 'Ahora el carril es tuyo. Vas de pie, con un codo ajeno.', e: { min: -3, pac: -1, eur: -4 }, riesgo: 0.15 },
      { t: 'Salir por la vía de servicio', d: 'Quince minutos de polígono y rotondas.', e: { min: 4, pac: -3, gas: -1 }, riesgo: 0.4 }
    ] },
    { titulo: 'La reunión de las nueve', texto: 'El móvil vibra: «Empezamos puntuales, ¿no?». Son los mismos que ayer entraron a las nueve y veinte.', opciones: [
      { t: 'Conectarte desde el arcén', d: 'Paras en un sitio seguro y pones cara de despacho.', e: { min: 9, sal: -12, pac: -5 }, riesgo: 0.1 },
      { t: 'Avisar de que hay tráfico', d: 'Lo llevas escrito como respuesta automática.', e: { min: 4, pac: 1 }, riesgo: 0.3 },
      { t: 'Apurar cada ámbar', d: 'Entras en Madrid como si te persiguieran.', e: { min: -7, pac: -5, gas: -1 }, riesgo: 0.6 }
    ] }
  ],
  oficina: [
    { titulo: 'Las seis en punto', texto: 'La última reunión acaba de terminar y en el móvil ya parpadea el estado del tráfico. Está del color de siempre: rojo.', opciones: [
      { t: 'Escaparte a las 17:30', d: 'Con la excusa del dentista. Llevas ocho muelas este año.', e: { sal: -30, min: -4, pac: -7 }, riesgo: 0.25 },
      { t: 'Salir a las 18:00', d: 'La hora oficial, con todos los demás.', e: { min: 3, pac: -1 }, riesgo: 0.4 },
      { t: 'Quedarte hasta las 19:15', d: 'Sales de noche, sin tráfico y sin deberes.', e: { sal: 75, min: -9, pac: 7 }, riesgo: 0.15 }
    ] },
    { titulo: '«¿Tienes un minuto?»', texto: 'Tu jefe asoma la cabeza cuando ya tienes el abrigo puesto. Nadie en la historia ha tenido un minuto a las 17:58.', opciones: [
      { t: 'Darle el minuto', d: 'Son veinticinco y un documento compartido.', e: { sal: 25, pac: -2 }, riesgo: 0.25 },
      { t: 'Atenderle por el manos libres', d: 'Se corta en cada túnel. Bendito túnel.', e: { min: 3, pac: -6 }, riesgo: 0.35 },
      { t: 'Hacer como que hablas por teléfono', d: 'Con el móvil al revés. No se ha dado cuenta.', e: { sal: -5, pac: -3 }, riesgo: 0.45 }
    ] },
    { titulo: 'Tarta en la cocina', texto: 'Es el cumpleaños de alguien de contabilidad. No sabes quién es, pero la tarta tiene tres chocolates y nadie mira.', opciones: [
      { t: 'Quedarte y cantar', d: 'Desafinas el nombre porque no te lo sabes.', e: { sal: 25, pac: 10 }, riesgo: 0.3 },
      { t: 'Coger un trozo y correr', d: 'Tarta en una servilleta, en el asiento del copiloto.', e: { sal: 6, pac: 5 }, riesgo: 0.4 },
      { t: 'Irte sin mirarla', d: 'Has hecho llorar a tu yo de ocho años.', e: { sal: -5, pac: -5 }, riesgo: 0.2 }
    ] },
    { titulo: '¿Dónde está el coche?', texto: 'Esta mañana aparcaste con prisa. Era una calle con árboles, un contenedor y un bar. Has descrito Madrid.', opciones: [
      { t: 'Recorrer las calles', d: 'Pulsando el mando y escuchando, como un murciélago.', e: { sal: 16, pac: -4 }, riesgo: 0.2 },
      { t: 'Preguntar en el bar', d: 'Lo saben todo. Te cobran un café por la información.', e: { sal: 8, pac: 3, eur: -2, cafe: 1 }, riesgo: 0.2 },
      { t: 'Reconstruir la mañana', d: 'Cierras los ojos en mitad de la acera. Funciona a medias.', e: { sal: 7, pac: -5 }, riesgo: 0.4 }
    ] },
    { titulo: 'La caña rápida', texto: 'Los de siempre bajan al bar. «Una y nos vamos». Nadie se ha ido nunca después de una, pero tú conduces.', opciones: [
      { t: 'Ir y pedir una sin alcohol', d: 'Con tapa de ensaladilla. Merece el atasco.', e: { sal: 35, min: -4, pac: 11, eur: -4 }, riesgo: 0.2 },
      { t: 'Asomarte a saludar', d: 'Diez minutos de abrazos y medio torrezno.', e: { sal: 12, pac: 3 }, riesgo: 0.35 },
      { t: '«Otro día»', d: 'Llevas diciendo «otro día» desde marzo.', e: { pac: -4 }, riesgo: 0.3 }
    ] }
  ],
  salirmadrid: [
    { titulo: 'Tres rutas, tres rojos', texto: 'El navegador te ofrece tres rutas. Las tres están en rojo. Elige tu veneno.', opciones: [
      { t: 'M-50, sin pensarlo', d: 'El rodeo de siempre. Aburrido y casi siempre mejor.', e: { min: 5, pac: -2, gas: -1.5 }, riesgo: 0.3 },
      { t: 'Por dentro, atajando', d: 'Glorietas y un giro a la izquierda imposible.', e: { min: 9, pac: -6 }, riesgo: 0.5 },
      { t: 'Esperar a que afloje', d: 'Media hora en el coche parado, viendo vídeos.', e: { sal: 25, min: -5, pac: 2 }, riesgo: 0.15 }
    ] },
    { titulo: 'El túnel', texto: 'Se corta la radio, se corta el GPS y se corta la conversación. Dentro del túnel hay tres salidas y las tres están ya.', opciones: [
      { t: 'La primera', d: 'Apareces en un barrio precioso que no conocías.', e: { min: 10, pac: -4 }, riesgo: 0.3 },
      { t: 'La segunda', d: 'La has cogido cien veces. Nunca estás seguro.', e: { min: 5, pac: -3 }, riesgo: 0.4 },
      { t: 'Seguir a un taxi', d: 'Los taxistas saben. Este iba a su casa.', e: { min: 1, pac: -4 }, riesgo: 0.55 }
    ] },
    { titulo: 'El limpiacristales del semáforo', texto: 'Antes de que digas que no, ya hay espuma en el parabrisas. El semáforo dura cuarenta segundos y te está sonriendo.', opciones: [
      { t: 'Darle un par de euros', d: 'Queda mejor que en el lavadero.', e: { min: 4, pac: 5, eur: -2 }, riesgo: 0.2 },
      { t: 'Decir que no con el dedo', d: 'Te deja la mitad con espuma. La tuya.', e: { min: 4, pac: -5 }, riesgo: 0.25 },
      { t: 'Darle conversación', d: 'Es del Atleti. Os entendéis en el sufrimiento.', e: { min: 8, pac: 3 }, riesgo: 0.2 }
    ] },
    { titulo: 'Hambre de las siete', texto: 'No has merendado. En la salida hay un sitio de bocadillos con el aparcamiento lleno de camiones, que es la mejor guía gastronómica que existe.', opciones: [
      { t: 'Bocadillo de calamares', d: 'Se te cae uno entre el asiento y el freno de mano.', e: { sal: 18, pac: 11, eur: -8 }, riesgo: 0.2 },
      { t: 'Las galletas de la guantera', d: 'Caducaron con el anterior gobierno.', e: { min: 3, pac: 1 }, riesgo: 0.35 },
      { t: 'Aguantar hasta casa', d: 'Todos los carteles de la A-5 son de comida.', e: { min: 3, pac: -5 }, riesgo: 0.3 }
    ] },
    { titulo: 'La incorporación', texto: 'Cien metros para meterte en una fila de coches que no quieren que te metas. El de atrás ya está pitando.', opciones: [
      { t: 'Intermitente y mirada de pena', d: 'Funciona con uno de cada quince.', e: { min: 7, pac: -3 }, riesgo: 0.25 },
      { t: 'Meter el morro', d: 'El lenguaje universal.', e: { min: 1, pac: -5 }, riesgo: 0.55 },
      { t: 'Colarte detrás de un autobús', d: 'Al autobús no le dice que no nadie.', e: { min: 3, pac: -2 }, riesgo: 0.35 }
    ] }
  ],
  casa: [
    { titulo: 'El sol de frente', texto: 'Se pone por el oeste, justo donde vas tú. El parasol tapa todo menos el sol. La radio repite la misma canción.', opciones: [
      { t: 'Café y seguir', d: 'De gasolinera, en vaso de cartón.', e: { min: 4, pac: 4, eur: -2, cafe: 1 }, riesgo: 0.3 },
      { t: 'Parar a estirar las piernas', d: 'Diez minutos. Llegas más tarde y mejor.', e: { sal: 12, pac: 6 }, riesgo: 0.1 },
      { t: 'Apretar para llegar a la cena', d: 'La cena se enfría y tú te calientas.', e: { min: -7, pac: -7, gas: -1.5 }, riesgo: 0.5 }
    ] },
    { titulo: 'La lista de la compra', texto: 'Mensaje de casa: «Ya que pasas, trae leche, pilas, algo verde y lo del niño». No sabes qué es lo del niño.', opciones: [
      { t: 'Parar en el hipermercado', d: 'Sales con todo, con una freidora y sin lo del niño.', e: { sal: 25, pac: 4, eur: -14 }, riesgo: 0.1 },
      { t: 'La tienda de la gasolinera', d: 'Leche a precio de perfume.', e: { sal: 7, pac: 1, eur: -8 }, riesgo: 0.2 },
      { t: '«No lo he visto, iba conduciendo»', d: 'Verdad a medias. Cena con cara larga.', e: { pac: -7 }, riesgo: 0.3 }
    ] },
    { titulo: 'La llamada de tu madre', texto: 'Manos libres. «¿Has cenado? ¿Vas abrigado? ¿Has llamado a tu tía?». Noventa kilómetros dan para mucho.', opciones: [
      { t: 'Dejar que hable', d: 'Te enteras de tres bodas y una operación de cadera.', e: { min: 5, pac: 5 }, riesgo: 0.25 },
      { t: '«Mamá, que entro en un túnel»', d: 'En la provincia de Toledo. Ella lo sabe.', e: { pac: -4 }, riesgo: 0.3 },
      { t: 'Desviarte a verla', d: 'Sales con croquetas para una semana.', marca: 'madre', e: { sal: 40, pac: 13, gas: -1 }, riesgo: 0.05 }
    ] },
    { titulo: 'Los párpados', texto: 'La raya discontinua empieza a parecerse a una nana. Bajas la ventanilla. Entra el olor de la fábrica de piensos.', opciones: [
      { t: 'Siesta de quince minutos', d: 'En el área de servicio. Te despierta un camionero, preocupado.', e: { sal: 20, pac: 9 }, riesgo: 0.05 },
      { t: 'Cantar a gritos', d: 'Con la ventanilla abierta. Un autobús te aplaude.', e: { min: 3, pac: 1 }, riesgo: 0.4 },
      { t: 'Café doble', d: 'Llegas despierto. A las tres de la mañana, también.', e: { min: 6, pac: 3, eur: -3, cafe: 2 }, riesgo: 0.25 }
    ] },
    { titulo: 'La ermita y el atardecer', texto: 'Hay un momento, pasado Santa Olalla, en que Gredos se pone morado y la carretera se queda sola. Dura cuatro minutos.', opciones: [
      { t: 'Parar a mirarlo', d: 'Haces una foto. Sale un quitamiedos.', e: { sal: 10, pac: 9 }, riesgo: 0.05 },
      { t: 'Mirarlo sin parar', d: 'De reojo, a 110, como todo lo bonito.', e: { min: 4, pac: 3 }, riesgo: 0.3 },
      { t: 'Aprovechar que no hay nadie', d: 'Un hueco así no se desperdicia en paisajes.', e: { min: -7, pac: -4, gas: -1.5 }, riesgo: 0.45 }
    ] }
  ]
};

/* El tiempo y el ambiente de cada día. `e` se suma a todas las opciones de esos tramos.
   `cielo`: despejado, nubes, lluvia o niebla. `dias`: solo puede tocar esos días. */
const CLIMAS = [
  { id: 'normal', peso: 5, titulo: 'Día normal', texto: 'Sin avisos. Lo cual ya es sospechoso.', cielo: 'despejado', e: {} },
  { id: 'nubes', peso: 3, titulo: 'Nublado', texto: 'Ni llueve ni deja de llover. Como tu contrato.', cielo: 'nubes', e: {} },
  { id: 'lluvia', peso: 3, titulo: 'Lluvia todo el día', texto: 'Cuatro gotas y media provincia conduce como si nevara.', cielo: 'lluvia', e: { a5: { min: 3, pac: -1 }, madrid: { min: 4 }, salirmadrid: { min: 4 }, casa: { min: 3, pac: -1 } } },
  { id: 'niebla', peso: 2, titulo: 'Niebla en el Tajo', texto: 'No se ve el capó. Alguien va sin luces, claro.', cielo: 'niebla', e: { salida: { min: 5, pac: -2 }, a5: { min: 4, pac: -1 } } },
  { id: 'helada', peso: 2, titulo: 'Helada', texto: 'Rascas el parabrisas con el carné del videoclub.', cielo: 'despejado', nieve: true, e: { salida: { sal: 6, pac: -2 } } },
  { id: 'huelga', peso: 2, titulo: 'Huelga de metro', texto: 'Todo Madrid ha sacado el coche. Incluso los que no tienen.', cielo: 'nubes', e: { madrid: { min: 8, pac: -1 }, salirmadrid: { min: 6, pac: -1 } } },
  { id: 'partido', peso: 2, titulo: 'Hay partido en Madrid', texto: 'Bufandas por la ventanilla desde las cinco de la tarde.', cielo: 'despejado', e: { oficina: { min: 3 }, salirmadrid: { min: 8, pac: -2 } } },
  { id: 'fiesta', peso: 1, titulo: 'Fiesta local en Madrid', texto: 'Ellos tienen fiesta. Tú no. Al menos no hay nadie.', cielo: 'despejado', e: { a5: { min: -4 }, madrid: { min: -7, pac: 1 }, salirmadrid: { min: -4 } } },
  { id: 'puente', peso: 6, dias: [4], titulo: 'Víspera de puente', texto: 'Medio Madrid sale a la vez, y sale por tu carretera.', cielo: 'despejado', e: { oficina: { min: 4 }, salirmadrid: { min: 12, pac: -3 }, casa: { min: 8, pac: -2 } } }
];

/* Sucesos. tipo: malo, bueno o neutro. `en`: tramos donde puede salir (sin `en`, en todos).
   `dias` y `clima` lo limitan más. `dibujo` es lo que aparece en la carretera.
   Con `opciones` el suceso te pregunta. Una opción con `p` es una apuesta: sale `bien` con esa probabilidad. */
const SUCESOS = [
  { id: 'camion', tipo: 'malo', en: ['a5', 'casa'], dibujo: 'camiones', titulo: 'El camión que no se quita', texto: 'Dos camiones adelantándose el uno al otro durante once kilómetros. A 102 y a 103.', e: { min: 8, pac: -5 } },
  { id: 'obras', tipo: 'malo', en: ['a5', 'casa'], dibujo: 'obras', titulo: 'Obras en el kilómetro 78', texto: 'Un carril cortado, conos hasta el infinito y nadie trabajando.', e: { min: 12, pac: -6 } },
  { id: 'chaparron', tipo: 'malo', en: ['madrid', 'salirmadrid'], clima: ['nubes', 'lluvia'], cielo: 'lluvia', titulo: 'Chaparrón en Madrid', texto: 'Cuatro gotas y la ciudad entera se pone a 20 por hora.', e: { min: 10, pac: -4 } },
  { id: 'bolsa', tipo: 'neutro', en: ['a5', 'casa', 'salida'], dibujo: 'bolsa', titulo: 'Movimiento en el arcén', texto: 'Alguien frena en seco porque hay una bolsa de plástico. La bolsa está bien.', e: { min: 5, pac: -2 } },
  { id: 'rotonda', tipo: 'malo', en: ['salida', 'madrid', 'salirmadrid'], dibujo: 'rotonda', titulo: 'La rotonda de la vergüenza', texto: 'Tres coches parados sin decidirse por la salida. Tú tampoco te decides.', e: { min: 7, pac: -4 } },
  { id: 'accidente', tipo: 'malo', en: ['a5', 'casa'], dibujo: 'guardia', titulo: 'Un golpe en el otro sentido', texto: 'Solo es chapa, pero todo el mundo mira. El atasco de tu sentido es por mirar el del otro.', e: { min: 15, pac: -8 } },
  { id: 'ave', tipo: 'neutro', titulo: 'El AVE que nunca llega', texto: 'En la radio hablan otra vez del AVE a Talavera. Tú sigues en la A-5.', e: { pac: -6 } },
  { id: 'banco', tipo: 'malo', en: ['a5', 'casa', 'salida'], cielo: 'niebla', clima: ['nubes', 'niebla', 'helada'], titulo: 'Banco de niebla', texto: 'No se ve a diez metros. Antiniebla encendida y a rezar.', e: { min: 9, pac: -5 } },
  { id: 'guardia', tipo: 'neutro', en: ['a5', 'casa'], dibujo: 'guardia', titulo: 'Control en el kilómetro 92', texto: 'Un coche verde en el arcén. Todos frenan a la vez, también los que iban bien. Tú también.', e: { min: 4, pac: -3 } },
  { id: 'libre', tipo: 'bueno', en: ['a5', 'casa'], titulo: 'Ni un coche', texto: 'De repente, seis kilómetros de nada por delante. Un regalo.', e: { min: -7, pac: 6 } },
  { id: 'semaforo', tipo: 'bueno', en: ['madrid', 'salirmadrid'], dibujo: 'semaforo', titulo: 'Todos los semáforos en verde', texto: 'Cruzas Madrid encadenando verdes. No pasa nunca. No se lo cuentes a nadie.', e: { min: -7, pac: 6 } },
  { id: 'cafe', tipo: 'bueno', en: ['a5', 'casa', 'salida'], dibujo: 'gasolinera', titulo: 'Café de máquina decente', texto: 'El de la gasolinera del kilómetro 110 está bueno hoy. Milagro.', e: { pac: 6, cafe: 1 } },
  { id: 'audios', tipo: 'neutro', titulo: 'Un audio de once minutos', texto: 'Es sobre su cuñado y una reforma. A velocidad doble sigue siendo largo.', e: { pac: -5 } },
  { id: 'operacion', tipo: 'malo', en: ['oficina', 'salirmadrid', 'casa'], dias: [4], dibujo: 'caravana', titulo: 'Operación salida', texto: 'Es viernes. Medio Madrid va en tu dirección con sombrillas en el techo.', e: { min: 16, pac: -7 } },
  { id: 'atasco', tipo: 'malo', dibujo: 'caravana', titulo: 'Atasco sin motivo', texto: 'Ni obras, ni accidente, ni nada. Simplemente, todos frenan.', e: { min: 11, pac: -6 } },
  { id: 'servicio', tipo: 'bueno', en: ['madrid', 'salirmadrid'], titulo: 'La vía de servicio', texto: 'Te sales, haces ochocientos metros y te saltas media cola. Te sientes un genio.', e: { min: -9, pac: 4 } },
  { id: 'cancion', tipo: 'bueno', titulo: 'Empieza tu canción', texto: 'La ponen justo ahora. La cantas entera, mal.', e: { pac: 8 } },
  { id: 'ciguena', tipo: 'bueno', en: ['salida', 'a5', 'casa'], dibujo: 'ciguena', titulo: 'La cigüeña del poste', texto: 'Ahí sigue, en su nido, con unas vistas que tú no podrías pagar.', e: { pac: 5 } },
  { id: 'gredos', tipo: 'bueno', en: ['salida', 'casa'], clima: ['normal', 'helada', 'partido', 'fiesta'], titulo: 'Gredos nevado', texto: 'Se ve la sierra entera, limpia, como recién puesta. Aflojas un poco.', e: { min: 2, pac: 8 } },
  { id: 'niño', tipo: 'bueno', en: ['a5', 'casa', 'salirmadrid'], dibujo: 'autobus', titulo: 'El niño del autobús', texto: 'Te hace el gesto de la bocina. Pitas. Se vuelve loco. Los otros cuarenta, también.', e: { pac: 7 } },
  { id: 'moneda', tipo: 'bueno', titulo: 'Diez euros en el abrigo', texto: 'Del invierno pasado. Gracias, tú del pasado.', e: { pac: 4, eur: 10 } },
  { id: 'cancelada', tipo: 'bueno', en: ['a5', 'madrid'], titulo: 'Reunión cancelada', texto: '«Lo vemos por correo». Las cinco palabras más bonitas del idioma son cuatro.', e: { pac: 9 } },
  { id: 'bache', tipo: 'malo', en: ['salida', 'madrid', 'salirmadrid'], titulo: 'El bache', texto: 'Lo conoces. Lo esquivas cada día. Hoy no.', e: { pac: -5, eur: -6 } },
  { id: 'paloma', tipo: 'malo', dibujo: 'paloma', titulo: 'Impacto en el parabrisas', texto: 'Una paloma con puntería. Das al limpia. Error: ahora está por todas partes.', e: { min: 2, pac: -5 } },
  { id: 'cita', tipo: 'neutro', en: ['oficina', 'salirmadrid', 'casa'], titulo: 'La ITV', texto: 'Ves la pegatina en el espejo. Caduca esta semana. La próxima cita es en mayo.', e: { pac: -5 } },
  { id: 'capo', tipo: 'malo', en: ['salida', 'a5'], titulo: 'El café, en el pantalón', texto: 'Un frenazo suave. Suficiente. Hoy presentas resultados con una mancha con forma de Portugal.', e: { pac: -7 } },
  { id: 'zumbido', tipo: 'neutro', titulo: 'Un ruidito', texto: 'Algo vibra en el salpicadero. Pones la mano y para. Quitas la mano y vuelve.', e: { pac: -4 } },
  { id: 'patinete', tipo: 'malo', en: ['madrid', 'salirmadrid'], dibujo: 'patinete', titulo: 'Un patinete por la izquierda', texto: 'Y otro por la derecha. Llevan traje los dos.', e: { min: 3, pac: -4 } },
  { id: 'mudanza', tipo: 'malo', en: ['madrid', 'salirmadrid'], dibujo: 'piano', titulo: 'Mudanza en doble fila', texto: 'Un piano baja por la fachada. Es precioso y tarda trece minutos.', e: { min: 13, pac: -3 } },
  { id: 'colchon', tipo: 'malo', en: ['a5', 'casa'], dibujo: 'colchon', titulo: 'Un colchón en el carril', texto: 'Matrimonio, casi nuevo. Dos coches más adelante, una baca vacía y un señor muy serio.', e: { min: 8, pac: -3 } },
  // Los que vuelven: solo salen si antes hiciste algo (`si`)
  { id: 'favor', tipo: 'bueno', si: 'vecino', peso: 7, en: ['salida', 'a5', 'casa'], titulo: 'El vecino devuelve el favor', texto: 'El del capó abierto te para en la gasolinera y te llena medio depósito. «Lo del otro día no se me olvida».', e: { pac: 7, gas: 12 } },
  { id: 'copiloto', tipo: 'bueno', si: 'perro', peso: 7, dibujo: 'autobus', titulo: 'El copiloto saca la cabeza', texto: 'Tu perro nuevo va con las orejas al viento. Un autobús entero le saluda. Él también a ellos.', e: { pac: 10 } },
  { id: 'paso', tipo: 'bueno', si: 'tractor', peso: 7, en: ['salida', 'casa', 'a5'], dibujo: 'tractor', titulo: 'El del tractor te reconoce', texto: 'Se echa a un lado, para a los demás con la mano y te da paso. Como un ministro.', e: { min: -8, pac: 6 } },
  { id: 'rencor', tipo: 'malo', si: 'ascensor', peso: 7, en: ['salida'], titulo: 'El vecino del ascensor', texto: 'El que dejaste tirado ha aparcado pegado a tu puerta. Entras por el maletero. Te mira desde el balcón.', e: { sal: 6, pac: -6 } },
  { id: 'croqueta', tipo: 'bueno', si: 'madre', peso: 7, en: ['madrid', 'oficina', 'a5'], titulo: 'Las croquetas de tu madre', texto: 'Quedaban tres en la guantera, en papel de plata. Aún crujen. Nadie se explica cómo.', e: { pac: 9 } },
  // Los que preguntan
  { id: 'pinchazo', tipo: 'malo', en: ['salida', 'a5', 'casa'], dibujo: 'triangulo', titulo: 'Pinchazo', texto: 'Un golpe seco y el volante tira a la derecha. Estás en el arcén, con el chaleco puesto y una duda.', opciones: [
    { t: 'Cambiar la rueda tú', d: 'Viste un vídeo una vez.', p: 0.6, bien: { texto: 'Veinte minutos y grasa hasta los codos. Te sientes invencible.', e: { min: 18, pac: 2 } }, mal: { texto: 'La rueda de repuesto también está pinchada. Lleva así desde 2015.', e: { min: 38, pac: -10 } } },
    { t: 'Llamar a la grúa', d: 'Para eso pagas el seguro.', e: { min: 28, pac: -4 } },
    { t: 'Espray reparador', d: 'Cuesta dinero y arregla casi todo.', e: { min: 9, pac: -3, eur: -12 } }
  ] },
  { id: 'gasolinera', tipo: 'neutro', en: ['a5', 'casa'], dibujo: 'gasolinera', titulo: 'Gasolina de oferta', texto: 'Una gasolinera sin nadie y con un cartel escrito a mano: a 1,29. La cola llega al carril de deceleración.', opciones: [
    { t: 'Hacer cola y llenar', d: 'Quince litros a precio de otra época.', e: { sal: 12, pac: -2, eur: -19, gas: 15 } },
    { t: 'Echar solo cinco', d: 'Los justos. La cola, la misma.', e: { sal: 9, pac: -1, eur: -6, gas: 5 } },
    { t: 'Seguir', d: 'Mañana ya no estará a ese precio.', e: { pac: -2 } }
  ] },
  { id: 'tractor', tipo: 'malo', en: ['salida', 'casa'], dibujo: 'tractor', titulo: 'Un tractor en la vía de servicio', texto: 'A 25 por hora, con once coches detrás. El conductor te saluda. Te conoce.', opciones: [
    { t: 'Esperar detrás', d: 'Huele a campo. A mucho campo.', marca: 'tractor', e: { min: 10, pac: -4 } },
    { t: 'Adelantar en la recta', d: 'La recta es corta. Tu coche, también.', p: 0.65, bien: { texto: 'Limpio. El del tractor levanta el pulgar.', e: { min: 1, pac: 4 } }, mal: { texto: 'Venía otro tractor. Vuelves a tu sitio, ahora detrás de los dos.', e: { min: 15, pac: -7 } } }
  ] },
  { id: 'autoestop', tipo: 'neutro', en: ['a5', 'casa', 'salirmadrid'], dibujo: 'averia', titulo: 'Un vecino tirado', texto: 'En el área de servicio reconoces a uno del barrio con el capó abierto y cara de martes.', opciones: [
    { t: 'Llevarle', d: 'Hablará del coche. De todos sus coches.', marca: 'vecino', e: { min: 9, pac: 5, eur: 5 } },
    { t: 'Dejarle las pinzas', d: 'Las recuperarás. En otra vida.', marca: 'vecino', e: { min: 5, pac: 2 } },
    { t: 'Mirar al frente', d: 'Te ha visto. Coincidiréis en el ascensor.', marca: 'ascensor', e: { pac: -6 } }
  ] },
  { id: 'ovejas', tipo: 'neutro', en: ['salida', 'casa'], dibujo: 'ovejas', titulo: 'Cañada real', texto: 'Trescientas ovejas cruzan la vía de servicio con toda la razón histórica del mundo.', opciones: [
    { t: 'Apagar el motor y mirar', d: 'Ellas no tienen prisa. Se pega.', e: { min: 11, pac: 8 } },
    { t: 'Dar la vuelta por el pueblo', d: 'Cuatro kilómetros y un badén traicionero.', e: { min: 6, pac: -3, gas: -1 } },
    { t: 'Tocar el claxon', d: 'Al pastor le hace gracia. Al mastín, no tanto.', p: 0.4, bien: { texto: 'Se abren como el mar Rojo. Nadie se lo cree.', e: { min: 1, pac: 5 } }, mal: { texto: 'Se sientan. No sabías que las ovejas se sentaban.', e: { min: 16, pac: -7 } } }
  ] },
  { id: 'radar', tipo: 'malo', en: ['a5', 'casa', 'salirmadrid'], dibujo: 'guardia', titulo: 'Un fogonazo', texto: 'Has visto un destello. Ibas a 120. O a 126. Quizá era el sol.', opciones: [
    { t: 'Olvidarlo', d: 'Si no lo piensas, no existe.', p: 0.55, bien: { texto: 'Era un señor haciendo fotos a una cigüeña.', e: { pac: 4 } }, mal: { texto: 'La carta llega antes que tú a casa.', e: { pac: -6, eur: -25 } } },
    { t: 'Darle vueltas todo el camino', d: 'Repasas la escena como un árbitro.', e: { pac: -6 } }
  ] },
  { id: 'atajo', tipo: 'neutro', en: ['a5', 'salirmadrid', 'casa'], titulo: 'Un atajo de los de antes', texto: 'Tu suegro siempre habla de un camino por detrás del polígono que «sale directo». Ahí está el desvío.', opciones: [
    { t: 'Probarlo', d: 'Tu suegro también decía que lo de internet era una moda.', p: 0.5, bien: { texto: 'Sale directo. Tendrás que darle la razón en Nochebuena.', e: { min: -12, pac: 6 } }, mal: { texto: 'Sale directo a una finca. Un burro te mira con lástima.', e: { min: 14, pac: -8, gas: -1.5 } } },
    { t: 'Seguir por la A-5', d: 'Lo malo conocido.', e: { min: 3, pac: -1 } }
  ] },
  { id: 'multa', tipo: 'malo', en: ['oficina'], titulo: 'Papelito en el parabrisas', texto: 'Desde lejos parece una multa. De cerca puede ser publicidad de «Compro su coche, pago al momento».', opciones: [
    { t: 'Leerlo ya', d: 'Valiente.', p: 0.5, bien: { texto: 'Compran tu coche. Te ofenden con la cifra, pero no es multa.', e: { pac: 5 } }, mal: { texto: 'Es multa. Con descuento por pronto pago, qué detalle.', e: { pac: -5, eur: -20 } } },
    { t: 'Guardarlo en la guantera', d: 'Con los otros. Ya hay familia.', e: { pac: -4 } }
  ] },
  { id: 'loteria', tipo: 'neutro', en: ['a5', 'casa', 'salida'], titulo: 'Lotería en el bar', texto: 'El número acaba en 05, como la autovía. El camarero asegura que lo ha soñado.', opciones: [
    { t: 'Comprar un décimo', d: 'Alguna vez tiene que tocar. Dicen.', p: 0.3, bien: { texto: 'La pedrea. El camarero llora más que tú.', e: { sal: 4, pac: 10, eur: 45 } }, mal: { texto: 'Nada. Pero hoy has conducido siendo millonario un rato.', e: { sal: 4, pac: 1, eur: -10 } } },
    { t: 'No jugar', d: 'Si toca, no vuelvas por aquí.', e: { pac: -2 } }
  ] },
  { id: 'perro', tipo: 'neutro', en: ['salida', 'casa'], dibujo: 'perro', titulo: 'Un perro en el arcén', texto: 'Pequeño, sin collar y con cara de haber salido a por tabaco. Los coches pasan demasiado cerca.', opciones: [
    { t: 'Parar y recogerle', d: 'Pones los intermitentes y el corazón.', marca: 'perro', e: { sal: 16, pac: 12 } },
    { t: 'Avisar al 112', d: 'Se quedan con el kilómetro y mandan a alguien.', e: { min: 3, pac: 2 } }
  ] },
  { id: 'jefe', tipo: 'neutro', en: ['casa', 'salirmadrid'], titulo: 'Llamada de tu jefe', texto: 'Las 19:10. El nombre en la pantalla del coche, a tamaño cine.', opciones: [
    { t: 'Cogerlo', d: '«Es solo una cosita».', e: { min: 4, pac: -7 } },
    { t: 'Dejar que suene', d: 'Mañana dirás que había un túnel.', p: 0.6, bien: { texto: 'Se le había marcado con el bolsillo.', e: { pac: 5 } }, mal: { texto: 'Te escribe. «¿Has visto mi llamada?». Tres veces.', e: { pac: -10 } } }
  ] },
  { id: 'grua', tipo: 'malo', en: ['oficina'], titulo: 'Un hueco donde había un coche', texto: 'Queda una pegatina triangular en el suelo. Se lo ha llevado la grúa, o eso esperas.', opciones: [
    { t: 'Taxi al depósito y pagar', d: 'Rápido y doloroso.', e: { sal: 18, pac: -5, eur: -30 } },
    { t: 'Reclamar en ventanilla', d: 'Falta un papel. Siempre falta un papel.', p: 0.35, bien: { texto: 'La señal estaba tapada por un árbol. Te lo devuelven gratis.', e: { sal: 30, pac: 8 } }, mal: { texto: 'Pagas igual, pero una hora después.', e: { sal: 50, pac: -9, eur: -30 } } }
  ] }
];

/* Encargos: cada día te toca uno. `corto` es lo que se ve en el marcador; la condición vive en motor.js.
   El premio se cobra al llegar a casa. */
const ENCARGOS = [
  { id: 'obra', t: 'La función del cole', d: 'Llega a casa antes de las 19:50. Hace de árbol.', corto: 'antes de 19:50', pac: 10, eur: 0, bien: 'Llegas justo cuando sale el árbol. Lo borda.', mal: 'Te lo cuentan en vídeo. El árbol pregunta por ti.' },
  { id: 'central', t: 'Vienen los de la central', d: 'Ficha antes de las 8:45, con cara de llevar un rato.', corto: 'fichar 8:45', pac: 4, eur: 15, bien: 'Te ven sentado al llegar. Hay un plus.', mal: 'Entraste a la vez que ellos, en el mismo ascensor.' },
  { id: 'ahorro', t: 'Reto: cero euros', d: 'No gastes nada en todo el día. Repostar también cuenta.', corto: 'sin gastar', pac: 9, eur: 0, bien: 'Ni un euro. Se lo cuentas a todo el mundo.', mal: 'Has caído. Mañana dirás que era una inversión.' },
  { id: 'suegros', t: 'Cenan los suegros', d: 'Llega a casa después de las 20:15, por lo que sea.', corto: 'después de 20:15', pac: 12, eur: 0, bien: 'Ya se iban. Qué pena, con las ganas que tenías.', mal: 'Has llegado a los entremeses. Y al álbum de fotos.' },
  { id: 'cata', t: 'Cata de cafés', d: 'Tómate un café en la carretera. Le has prometido un informe a un colega.', corto: 'tomar un café', pac: 8, eur: 5, bien: 'Notas de cartón, retrogusto a máquina. Un siete.', mal: 'Sin café no hay informe. Ni hay nada.' },
  { id: 'calma', t: 'Consejo del médico', d: 'Acaba el día con no más de 15 de paciencia menos que por la mañana.', corto: 'con calma', pac: 8, eur: 0, bien: 'La tensión, de libro. El médico no se lo cree.', mal: 'Te ha subido la tensión hasta el reloj.' },
  { id: 'pan', t: 'Hay que traer pan', d: 'La panadería cierra a las 20:20. Llega antes.', corto: 'antes de 20:20', pac: 7, eur: 0, bien: 'La última barra. Llega a casa sin una punta.', mal: 'Cerrado. Cenáis con pan de molde y silencio.' }
];

/* Apaños: al terminar el día eliges uno de tres y te lo quedas toda la semana. */
const APANOS = [
  { id: 'termo', icono: '☕', t: 'Termo de acero', d: 'Cada café te da 4 de paciencia más.', m: { cafePac: 4 } },
  { id: 'podcast', icono: '🎧', t: 'Pódcast de crímenes', d: 'Tus decisiones te cuestan un 35 % menos de paciencia.', m: { pacOp: 0.65 } },
  { id: 'cojin', icono: '🛋️', t: 'Cojín lumbar', d: 'Empiezas cada mañana con 6 de paciencia más.', m: { diaPac: 6 } },
  { id: 'app', icono: '📱', t: 'Grupo de avisos de tráfico', d: 'Un 30 % menos de sucesos malos. A cambio, 400 mensajes al día.', m: { malos: 0.7 } },
  { id: 'gomas', icono: '🛞', t: 'Neumáticos nuevos', d: 'El mal tiempo y los días raros ya no te afectan.', m: { sinClima: true } },
  { id: 'puntos', icono: '💳', t: 'Tarjeta de puntos', d: 'Repostar te cuesta un 30 % menos.', m: { litro: 0.7 } },
  { id: 'pluma', icono: '🪶', t: 'Pie de pluma', d: 'Gastas un 20 % menos de gasolina.', m: { consumo: 0.8 } },
  { id: 'tupper', icono: '🍱', t: 'Táper de lentejas', d: 'Te ahorras el menú: 9 € más cada día.', m: { diaEur: 9 } },
  { id: 'flexible', icono: '🕘', t: 'Entrada flexible', d: 'Puedes fichar hasta las 9:15.', m: { margen: 15 } },
  { id: 'kit', icono: '🧰', t: 'Maletero bien pensado', d: 'Los sucesos te hacen perder un 40 % menos de tiempo.', m: { minSuc: 0.6 } },
  { id: 'cinta', icono: '📼', t: 'Cinta de gasolinera', d: 'Los sucesos buenos dan el doble de paciencia.', m: { bueno: 2 } },
  { id: 'sancristobal', icono: '📿', t: 'San Cristóbal en el salpicadero', d: 'La primera vez que te quedes sin paciencia, te devuelve 25.', m: { vida: 1 } },
  { id: 'zen', icono: '🧘', t: 'Curso de respiración', d: 'Los sucesos te quitan un 40 % menos de paciencia.', m: { pacSuc: 0.6 } },
  { id: 'atajos', icono: '🗺️', t: 'Mapa de papel', d: 'Ganas 2 minutos en cada tramo.', m: { tramoMin: -2 } },
  { id: 'edredon', icono: '🛏️', t: 'Edredón bueno', d: 'Duermes mejor: 5 de paciencia más cada noche y 2 cada mañana.', m: { noche: 5, diaPac: 2 } },
  { id: 'garrafa', icono: '⛽', t: 'Garrafa en el maletero', d: 'Te da 12 litros ahora mismo y, si te quedas seco, no hace falta grúa.', m: { garrafa: true }, ya: { gas: 12 } },
  { id: 'trebol', icono: '🍀', t: 'Boleto de la suerte', d: 'Tus apuestas salen bien más a menudo.', m: { suerte: 0.2 } },
  { id: 'pasajero', icono: '🙋', t: 'Pasajero fijo', d: 'Te paga 13 € al día y te cuenta su vida: 2 de paciencia menos cada mañana.', m: { diaEur: 13, diaPac: -2 } }
];

/* Coches. `logro` es la medalla que lo desbloquea; sin él, está disponible desde el principio. */
const COCHES = [
  { id: 'utilitario', t: 'El utilitario', d: 'Once años, tres dueños y ninguna sorpresa.', rasgo: 'Equilibrado', color: '#c9452f', deposito: 45, gasolina: 32, eur: 80, m: {} },
  { id: 'diesel', t: 'El diésel de 2004', d: '412.000 kilómetros y un ruido que ya es de la familia.', rasgo: 'Gasta un 25 % menos · pierde 2 de paciencia cada mañana', color: '#7a8fa6', deposito: 55, gasolina: 40, eur: 80, m: { consumo: 0.75, diaPac: -2 } },
  { id: 'furgo', t: 'La furgoneta', d: 'Pone «Reformas» en un lateral. No haces reformas.', rasgo: 'Un 25 % menos de sucesos malos · 1 minuto más por tramo', color: '#e9edf0', deposito: 60, gasolina: 40, eur: 80, m: { malos: 0.75, tramoMin: 1, consumo: 1.1 }, logro: 'semana', pista: 'Termina una semana' },
  { id: 'suv', t: 'El todocamino a plazos', d: 'Quedan 71 cuotas. Los asientos calientan.', rasgo: '4 de paciencia más cada mañana · gasta un 25 % más · menos dinero', color: '#2f3b46', deposito: 60, gasolina: 38, eur: 65, m: { diaPac: 4, consumo: 1.25 }, logro: 'puntual', pista: 'Llega a la hora los cinco días' },
  { id: 'hibrido', t: 'El híbrido de empresa', d: 'No es tuyo. Cada arañazo es una reunión.', rasgo: 'Gasta un 40 % menos · los sucesos molestan un 20 % más', color: '#4b8a7a', deposito: 40, gasolina: 30, eur: 75, m: { consumo: 0.6, pacSuc: 1.2 }, logro: 'maestro', pista: 'Termina con 70 o más de paciencia' }
];

/* Medallas. La condición vive en motor.js, con el mismo id. */
const MEDALLAS = [
  { id: 'semana', icono: '🏁', t: 'Hasta el viernes', d: 'Termina una semana entera.' },
  { id: 'puntual', icono: '⏰', t: 'Reloj suizo', d: 'Llega a la hora los cinco días.' },
  { id: 'maestro', icono: '🧘', t: 'Calma que asusta', d: 'Termina con 70 o más de paciencia.' },
  { id: 'lunes', icono: '🫠', t: 'No es tu día', d: 'Quédate sin paciencia el lunes o el martes.' },
  { id: 'tardon', icono: '🐌', t: 'Hay tráfico, lo de siempre', d: 'Llega tarde cuatro días o más.' },
  { id: 'cafes', icono: '☕', t: 'Sangre de cafetera', d: 'Tómate cinco cafés en una semana.' },
  { id: 'seco', icono: '🪫', t: 'A empujar', d: 'Quédate sin gasolina.' },
  { id: 'rico', icono: '💶', t: 'Hormiguita', d: 'Termina la semana con 70 € o más.' },
  { id: 'pelado', icono: '🕳️', t: 'A fin de mes', d: 'Termina la semana con menos de 5 €.' },
  { id: 'apostador', icono: '🎲', t: 'Hoy sale todo', d: 'Gana dos apuestas en una semana.' },
  { id: 'filo', icono: '🪒', t: 'Por los pelos', d: 'Termina la semana con 10 de paciencia o menos.' },
  { id: 'cena', icono: '🍲', t: 'Cena caliente', d: 'Llega a casa antes de las 19:45 tres días.' },
  { id: 'perro', icono: '🐕', t: 'Copiloto nuevo', d: 'Recoge al perro del arcén.' },
  { id: 'milagro', icono: '📿', t: 'Milagro en la A-5', d: 'Termina la semana después de que te salve San Cristóbal.' },
  { id: 'volante', icono: '🏎️', t: 'Manos de seda', d: 'Conduce ocho tramos con tres frenazos o menos en total.' },
  { id: 'recados', icono: '🧺', t: 'Persona de fiar', d: 'Cumple cuatro encargos en una semana.' },
  { id: 'diaria', icono: '📅', t: 'La semana del día', d: 'Termina la semana del día.' },
  { id: 'veterano', icono: '🛣️', t: 'Abono transporte', d: 'Juega diez semanas.' }
];

/* Rangos por paciencia restante, de mejor a peor. El primero que encaje, manda. */
const RANGOS = [
  { min: 70, nombre: 'Sufrido profesional', texto: 'Lo llevas con una calma que asusta. Podrías escribir un libro sobre la A-5 y aún te sobrarían capítulos.' },
  { min: 45, nombre: 'Veterano del arcén', texto: 'Sabes dónde está cada bache, cada radar y cada obra eterna. Ya no discutes con el navegador.' },
  { min: 20, nombre: 'Alma en pena de la A-5', texto: 'La carretera te ha gastado la paciencia a plazos. Un día de estos te quedas a vivir en el área de servicio.' },
  { min: 1, nombre: 'Al borde del arcén', texto: 'Has llegado al viernes con la mirada de quien ha visto cosas. Sobre todo, la trasera de un camión.' },
  { min: 0, nombre: 'Fundido en el carril derecho', texto: 'Has apagado el motor, te has bajado y has echado a andar. Alguien te ha pitado, claro.' }
];

/* Lo que pasa al llegar a casa, según la hora. `antes` en minutos desde medianoche. */
const NOCHES = [
  { antes: 19 * 60 + 45, pac: 9, texto: 'Llegas a tiempo de cenar caliente y de quedarte dormido con una serie que no es la tuya.' },
  { antes: 20 * 60 + 30, pac: 6, texto: 'La cena está en el microondas, con un plato encima. Todavía queda alguien despierto.' },
  { antes: 21 * 60 + 15, pac: 3, texto: 'Cenas de pie, mirando la nevera abierta. Mañana, otra vez.' },
  { antes: 9999, pac: 1, texto: 'Todos duermen. El gato te mira como a un inquilino.' }
];

/* Pueblos de la A-5, con el kilómetro aproximado desde Madrid. Salen en los carteles y en la barra de ruta. */
const PUEBLOS = [
  { km: 117, n: 'Talavera' }, { km: 104, n: 'Cazalegas' }, { km: 81, n: 'Santa Olalla' }, { km: 74, n: 'Maqueda' },
  { km: 41, n: 'Valmojado' }, { km: 30, n: 'Navalcarnero' }, { km: 18, n: 'Móstoles' }, { km: 13, n: 'Alcorcón' }, { km: 0, n: 'Madrid' }
];

const PORTADA = {
  titulo: 'El follón',
  kicker: 'Un día más en la A-5',
  entradilla: 'Una semana de idas y vueltas entre Talavera y Madrid. Llega a la hora, no te quedes seco y, sobre todo, que te dure la paciencia hasta el viernes.',
  pie: 'Humor reconocible, marcas inventadas y ninguna cifra real de nadie. Todo lo que sale aquí lo has vivido tú o el de al lado.'
};

const REGLAS = [
  '<b>Paciencia.</b> Si llega a cero, se acabó la semana.',
  '<b>Reloj.</b> Hay que fichar a las 9:00. Y cuanto antes llegues a casa, mejor descansas.',
  '<b>Gasolina y dinero.</b> El depósito no llega al viernes. Reposta cuando te convenga: cuesta euros y 8 minutos.',
  '<b>Conducir.</b> En la A-5 llevas tú el volante: toca para cambiar de carril y no te comas a nadie.',
  '<b>Encargos.</b> Cada día tienes uno. Si lo cumples, premio al llegar a casa.',
  '<b>Cansancio.</b> Según avanza la semana, todo cuesta más paciencia.',
  '<b>Apaños.</b> Cada noche eliges uno de tres y te dura toda la semana.'
];
