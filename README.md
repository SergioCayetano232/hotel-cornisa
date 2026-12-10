# Hotel Cornisa

[![Comprobaciones](https://github.com/SergioCayetano232/hotel-cornisa/actions/workflows/comprobaciones.yml/badge.svg)](https://github.com/SergioCayetano232/hotel-cornisa/actions/workflows/comprobaciones.yml)

Hotel Cornisa es la web de un hotel boutique que me he inventado, en el barrio de los Austrias de Madrid. Tiene reserva por fechas y las tres habitaciones en 3D.

La hice para practicar una web cuidada sin framework, con animación al hacer scroll, 3D con Three.js y un calendario de reservas que funciona de verdad.

Puedes abrirla aquí: [hotel-cornisa.vercel.app](https://hotel-cornisa.vercel.app)

![El visor 3D de la habitación Mirador en modo Maqueta: la habitación vista desde arriba con la cama, las butacas del mirador y el baño, y a la derecha el plano con los puntos de vista](docs/captura.png)

## Cómo probarla

1. En «Habitaciones», elige una y pulsa «Consultar fechas».
2. En el calendario, pulsa el día de llegada y el de salida. Los días tachados están ocupados.
3. Pulsa «Solicitar reserva», rellena nombre, email y teléfono y pulsa «Preparar mensaje».
4. «Enviar por email» abre tu correo con la solicitud ya escrita. La dirección es de ejemplo y no llega a nadie.
5. Vuelve a «Habitaciones», pulsa «Ver en 3D» y pasa de «Maqueta» a «Recorrer». También puedes pulsar un punto del plano.

El hotel es ficticio, los precios y la disponibilidad son de ejemplo, y no se reserva ni se cobra nada.

## Qué hace

- La fachada del hotel sube sobre el cielo al hacer scroll.
- Tres habitaciones, cada una con su galería de fotos, su plano y su precio por noche.
- Un visor 3D por habitación: «Maqueta» para verla desde fuera y «Recorrer» para mirarla por dentro desde cinco puntos de vista.
- Un calendario que reserva por noches, no deja elegir noches ocupadas y calcula el total.
- La solicitud se prepara como un email con todos los datos. No se guarda nada.
- Un mapa del barrio con ocho sitios y los minutos a pie desde el hotel.
- Con «reducir movimiento» no hay animaciones.

La lista completa está en [docs/funciones.md](docs/funciones.md).

## Con qué está hecha

- Vite y TypeScript, sin framework.
- GSAP con ScrollTrigger para la portada.
- Three.js para el visor 3D.
- Leaflet con las teselas de OpenStreetMap para el mapa.
- Fontsource para servir las fuentes desde la propia web.
- wasm-vips para optimizar las fotos.
- Playwright para las pruebas y Vercel para publicarla.

## Decisiones

- **Cada habitación es un archivo de datos.** Sus medidas, muebles, puertas y puntos de vista están en `src/visor/habitaciones/`, y con ellos se construyen el 3D y el plano. Al abrir el visor, una comprobación revisa que cada mueble queda a 10 cm de las paredes y de los demás muebles, que la silla del escritorio tiene 60 cm de paso, que nada invade el paso delante de las puertas ni el giro de la del baño, y que ningún punto de vista cae encima de un mueble. Si algo falla, sale un error en la consola y las pruebas lo detectan.
- **La ocupación va en días contados desde hoy.** `src/datos/ocupacion.json` no guarda fechas, sino rangos como «dentro de 3 a 5 días». Así el calendario siempre tiene días libres y ocupados, entres el día que entres.
- **Se reserva por noches.** Una estancia ocupa desde la noche de llegada hasta la anterior a la salida. El día en que empieza una noche ocupada sirve para salir pero no para llegar, y el calendario lo marca como «Solo salida».
- **Lo pesado se carga solo cuando hace falta.** GSAP llega después del primer pintado, y con «reducir movimiento» no se descarga. Three.js, al pulsar «Ver en 3D». Leaflet, cuando el mapa está a punto de verse.

## Ejecutarla en tu ordenador

1. `npm install`.
2. `npm run dev`.
3. Abre `http://localhost:5173`.

En [docs/instalacion.md](docs/instalacion.md) está el resto: la versión de Node, qué hace cada script y por qué Vite y TypeScript no se actualizan.

## Pruebas

`npm run test:e2e` lanza las pruebas de Playwright sobre la versión compilada: la portada y su animación, las pestañas y la galería, el calendario y el formulario, el mapa y el visor 3D de las tres habitaciones.
Se ejecutan sin red: cualquier petición fuera de `localhost` se corta, y las teselas del mapa se sirven vacías.

GitHub Actions las pasa sola en cada push a `main`, junto con el lint y el build.

## Licencia

MIT. Úsalo, cámbialo y compártelo sin problema.

Las fotos y las tipografías tienen su propia licencia: están en [docs/creditos.md](docs/creditos.md).
