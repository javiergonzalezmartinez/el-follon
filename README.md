# El follón

Roguelike del commute. Cada partida es una semana de idas y vueltas entre Talavera de la Reina y Madrid por la A-5: treinta microdecisiones, lo que salga por el camino y, al final, la cuenta de cuánta vida llevas metida en el coche.

![Portada](capturas/portada.jpg)

**Jugar:** https://javiergonzalezmartinez.github.io/el-follon/

También funciona sin servidor: descarga el repositorio y abre `index.html`.

## Cómo va

Sales a las 7:00 y hay que entrar a las 9:00. En cada tramo eliges entre tres opciones y cada una mueve tres cosas:

- **Paciencia.** Si llega a cero, la semana se corta antes de tiempo.
- **Gasolina.** El depósito aguanta la semana justa; si te quedas seco, lo pagas en paciencia y minutos.
- **Reloj.** Cada minuto de más es un minuto menos de margen.

Entre decisión y decisión salta lo de siempre: el camión que no se quita, las obras del kilómetro 78, la rotonda de la vergüenza, un control en el arcén, la lluvia en Madrid, el AVE que nunca llega.

Al terminar la semana el juego convierte lo jugado en un informe anual: horas al volante, kilómetros, gasolina, cafés de gasolinera y días completos de tu vida que se quedan en la A-5.

![Una decisión](capturas/partida.jpg)

![Un suceso por el camino](capturas/suceso.jpg)

![El informe](capturas/informe.jpg)

## Controles

| | Móvil | Ordenador |
|---|---|---|
| Elegir opción | Tocar la tarjeta | Clic o teclas `1`, `2`, `3` |
| Seguir tras un suceso | Botón «Continuar» | Intro |
| Empezar de nuevo | «Otra semana» al final | Igual |

La mejor marca de paciencia se guarda en el navegador. No se envía nada a ningún sitio.

## Qué hay dentro

- **Cinco días**, ida y vuelta, seis tramos al día: 30 decisiones por partida.
- **20 sucesos** con guiños de comarca y de la M-50.
- **Tres recursos** que se pelean entre ellos: prisa, gasolina y paciencia.
- **Cuatro rangos** al final, del «sufrido profesional» al «al borde del arcén».
- **Informe anual** con la cuenta de horas, kilómetros, euros y cafés.

## Cómo está hecho

JavaScript sin bibliotecas, sin compilar y sin imágenes: la carretera, los coches, el paisaje y el salpicadero se dibujan con código en un `canvas`. Lo único externo son dos tipos de letra de Google Fonts.

| Archivo | Qué hace |
|---|---|
| `js/datos.js` | Tramos, opciones, sucesos y textos. Lo primero que tocar para añadir contenido |
| `js/motor.js` | Las reglas. No toca la pantalla y se puede ejecutar en Node |
| `js/dibujo.js` | La escena: parabrisas, carretera, tráfico, lluvia y niebla |
| `js/juego.js` | Pantallas, controles y el informe |

## Pruebas

```sh
node --test tests/motor.test.js
```

Comprueban que una semana entera son 30 decisiones y 1.200 km, que la paciencia nunca baja de cero, que el depósito obliga a repostar y que el informe multiplica bien por las 46 semanas laborables.

## Créditos

Humor de bar de polígono. Ninguna empresa, marca ni persona real aparece en el juego; los sucesos son inventados o tan comunes que no son de nadie. Las cifras del informe salen de lo que pasa en la partida, no de una estadística oficial.
