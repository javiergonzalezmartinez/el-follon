# El follón

Roguelike de ir a trabajar. Cada partida es una semana de idas y vueltas entre Talavera de la Reina y Madrid por la A-5: treinta decisiones, lo que salga por el camino y, al final, la cuenta de cuánta vida llevas metida en el coche.

![Portada](capturas/portada.jpg)

**Jugar:** https://javiergonzalezmartinez.github.io/el-follon/

También funciona sin servidor: descarga el repositorio y abre `index.html`.

## Cómo va

Hay que fichar a las 9:00 y llegar vivo al viernes. En cada tramo eliges entre tres opciones, y cada tarjeta enseña lo que cuesta de verdad, con tu coche, tus apaños y el tiempo que haga:

- **Paciencia.** Si llega a cero, se acaba la semana. Tus ojos en el retrovisor avisan antes que el número. El cansancio se acumula: el viernes todo cuesta más que el lunes.
- **Reloj.** Llegar tarde quita paciencia, y cada vez más. Volver pronto a casa te hace descansar mejor.
- **Gasolina y cartera.** El depósito no llega al viernes. Repostas cuando quieras, a cambio de euros y ocho minutos; si te quedas seco, viene la grúa.

Entre decisión y decisión salta lo de siempre: el camión que no se quita, las obras del kilómetro 78, el tractor, las ovejas, el AVE que nunca llega. Algunos sucesos te preguntan qué haces, y hay apuestas que salen bien o mal.

En los tramos largos de la A-5 **conduces tú**: tocas para cambiar de carril y cada frenazo cuesta tiempo y paciencia. Se puede saltar o dejar en automático.

Cada día tienes un **encargo** (llegar a la función del cole, no gastar un euro, retrasarte lo justo para no cenar con los suegros) y algunas decisiones vuelven días después: el vecino al que ayudaste, el perro del arcén, las croquetas de tu madre.

![Al volante](capturas/conducir.jpg)

Cada noche eliges un **apaño** de tres (el termo, el pódcast de crímenes, San Cristóbal en el salpicadero) y te lo quedas toda la semana.

![Una decisión](capturas/partida.jpg)

![Un suceso por el camino](capturas/suceso.jpg)

![La noche](capturas/noche.jpg)

![El informe](capturas/informe.jpg)

## Controles

| | Móvil | Ordenador |
|---|---|---|
| Elegir opción | Tocar la tarjeta | Clic o teclas `1`, `2`, `3` |
| Conducir | Tocar para cambiar de carril | Flechas, `A` y `D`, clic o espacio |
| Repostar | Botón junto al título | Clic o tecla `R` |
| Saltar el viaje | Tocar la carretera | Clic en la carretera o Intro |
| Pausa, apaños y sonido | Botón de pausa | Clic o `Esc` |

La partida se guarda sola y se puede seguir otro día. Las medallas, los sucesos vistos y el récord se quedan en el navegador. No se envía nada a ningún sitio.

## Qué hay dentro

- **30 situaciones** distintas, 90 opciones: en una semana no se repite ninguna.
- **47 sucesos** que salen donde y cuando tienen sentido, 12 con decisión y 5 que dependen de lo que hiciste antes.
- **7 encargos**, uno distinto cada día, y **10 tramos al volante** por semana.
- **18 apaños** y **5 coches**, tres por desbloquear.
- **9 tipos de día**: lluvia, niebla, helada, huelga de metro, partido, víspera de puente.
- **18 medallas** y un álbum con los sucesos que has visto.
- **La semana del día**: la misma para todo el mundo, para comparar marcas.
- **Informe anual** con la cuenta de horas, kilómetros, euros y cafés.

## Cómo está hecho

JavaScript sin bibliotecas, sin compilar y sin imágenes: la carretera, los coches, el paisaje y el salpicadero se dibujan con código en un `canvas`. Lo único externo son dos tipos de letra de Google Fonts.

| Archivo | Qué hace |
|---|---|
| `js/datos.js` | Situaciones, sucesos, apaños, coches, medallas y textos. Lo primero que tocar para añadir contenido |
| `js/motor.js` | Las reglas. No toca la pantalla y se puede ejecutar en Node |
| `js/dibujo.js` | La escena: autovía y calles en perspectiva, tráfico, conducción, tiempo e interior del coche |
| `js/sonido.js` | Motor, bocina, lluvia y avisos, también generados con código |
| `js/juego.js` | Pantallas, controles, guardado y el informe |

## Pruebas

```sh
node --test tests/motor.test.js
```

Comprueban que el contenido está completo, que una semana son 30 decisiones distintas y 1.200 km, que el reloj no cuenta nada dos veces, que lo que enseña cada tarjeta es lo que se aplica y que la misma semilla da la misma semana. También comprueban que todos los encargos se pueden cumplir y fallar, y juegan 600 semanas para vigilar la dificultad: pensando se llega casi siempre al viernes; eligiendo al azar, menos de la mitad de las veces.

## Créditos

Humor de bar de polígono. Ninguna empresa, marca ni persona real aparece en el juego; los sucesos son inventados o tan comunes que no son de nadie. Las cifras del informe salen de lo que pasa en la partida, no de una estadística oficial.
