# Qué hace Hotel Cornisa

## La portada

- El titular sobre un cielo azul, con la cornisa del hotel asomando abajo.
- Al hacer scroll, la portada se queda fija y la fachada sube sobre el cielo hasta llenar la pantalla. El cielo sube más despacio y el titular se desvanece.
- GSAP se descarga después del primer pintado. Mientras llega, el CSS ya pinta el estado inicial, así que no hay salto.
- «Consultar fechas» lleva directamente a la reserva.

## Las habitaciones

- Tres habitaciones en pestañas: Balcón, Mirador y Azotea. Se cambia de pestaña con el ratón o con las flechas del teclado.
- Cada una tiene su galería de fotos, con «Anterior», «Siguiente» y un contador. Al llegar a la última vuelve a la primera.
- Superficie, capacidad, precio por noche y una descripción corta.
- Un plano pequeño de la habitación, con sus medidas.
- «Consultar fechas» lleva a la reserva con esa habitación ya elegida.

## El visor 3D

- «Ver en 3D» abre la habitación a pantalla completa. Three.js solo se descarga en ese momento.
- En «Maqueta» se ve desde fuera y sin techo. Se gira arrastrando y se acerca con la rueda del ratón o pellizcando.
- En «Recorrer» se mira desde dentro, desde cinco puntos de vista por habitación. Se mira alrededor arrastrando o con las flechas del teclado.
- La cámara tarda un segundo en ir de un punto a otro.
- Al lado está el plano con los puntos de vista. Pulsar uno lleva la cámara allí, y un cono marca hacia dónde mira. En el móvil, el plano va en un desplegable.
- La línea de estado dice desde dónde se está mirando.
- «Reservar esta habitación» cierra el visor y lleva al calendario con esa habitación elegida.
- Un aviso recuerda que es una recreación aproximada a partir de las medidas.
- Escape o «Cerrar» lo cierran, y el foco vuelve al botón que lo abrió. Mientras está abierto, el foco no sale del visor.
- Si el navegador no tiene WebGL, se ve un mensaje en lugar del 3D, y el plano sigue disponible.
- Cada habitación se comprueba al abrir el visor: holguras entre muebles y paredes, el paso de la silla del escritorio, el paso delante de las puertas, el giro de la puerta del baño y que ningún punto de vista caiga encima de un mueble.

## La reserva

- Se elige la habitación y el número de huéspedes, hasta la capacidad de cada una.
- El calendario enseña dos meses en escritorio y uno en el móvil, desde el mes actual hasta once meses después.
- Se reserva por noches. Los días pasados y los ocupados no se pueden elegir, ni una estancia que cruce noches ocupadas.
- El día en que empieza una noche ocupada se marca como «Solo salida»: sirve para salir, no para llegar.
- Hoy se marca con un punto. Una leyenda explica los días ocupados, los de solo salida, la llegada y la salida y la estancia.
- Un texto dice en cada paso qué falta o por qué un día no vale.
- El calendario se maneja con el teclado: flechas, Inicio, Fin y Re Pág y Av Pág para cambiar de mes.
- Si se cambia de habitación y las fechas elegidas no están libres en la nueva, se borran y se avisa.
- El resumen muestra la habitación, las fechas, las noches, los huéspedes, el precio por noche y el total.
- «Solicitar reserva» pide nombre, email y teléfono. Los errores salen junto a cada campo y en un resumen que se anuncia, y cada campo se vuelve a revisar al corregirlo.
- «Preparar mensaje» enseña el email completo, y «Enviar por email» lo abre en el programa de correo con el asunto y el texto ya escritos.
- Los datos solo sirven para preparar el mensaje: no se guardan en ningún sitio.
- Un aviso fijo dice que los precios y la disponibilidad son de ejemplo y que no se reserva ni se cobra nada.

## El resto de la página

- Presentación del hotel con dos fotos.
- Servicios: desayuno, terraza, biblioteca y recepción. En el móvil, en lista, con la foto pequeña a la izquierda.
- Un mapa del barrio con el hotel y ocho sitios cercanos, ordenados por los minutos a pie. Los minutos se calculan con la distancia en línea recta, alargada un 30 % por las calles, a paso tranquilo.
- Al pasar por un sitio de la lista se resalta su marcador, y al revés. Pulsar un sitio centra el mapa en él.
- Leaflet solo se descarga cuando el mapa está a punto de verse. La rueda del ratón no hace zoom en el mapa, para no atrapar el scroll.
- Preguntas frecuentes en un acordeón.
- En el móvil, la navegación va en un menú que se cierra también con Escape.
- Una página 404 propia, con las mismas fuentes, que no se indexa.

## Accesibilidad y movimiento

- Las pestañas, la galería, el calendario, el mapa y el visor se manejan con el teclado, con el foco siempre visible.
- Un enlace para saltar al contenido.
- Con «reducir movimiento», la portada se queda quieta y GSAP no se descarga, la cámara del visor salta de un punto a otro y el mapa no anima el zoom.
- Los cambios de la galería, del calendario y del visor se anuncian al lector de pantalla.

## Fotos, fuentes y compartir

- Las fotos van en WebP, en dos o tres anchos, con `srcset`, medidas fijas y carga diferida. Las de la portada no se difieren, y la fachada se pide con prioridad alta.
- Las fuentes (Bodoni Moda, Jost y Pinyon Script) se sirven desde la propia web, sin pedir nada a Google.
- Al compartir el enlace sale una imagen de la portada a 1200 × 630.

## Pruebas

- Pruebas de extremo a extremo con Playwright: las fotos, la portada y su animación con y sin «reducir movimiento», las pestañas, la galería, el acordeón, el menú del móvil, el calendario (días ocupados, solo salida, noches, total y teclado), el formulario y el email, el mapa y el visor 3D de las tres habitaciones.
- Se ejecutan sin red y comprueban que la página no pide nada fuera.
- GitHub Actions las pasa en cada push y en cada pull request a `main`.
