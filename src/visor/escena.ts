/*
 * Escena 3D de la habitación Balcón. Este módulo solo se importa de forma
 * dinámica al abrir el visor, así three va en un archivo aparte.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  GROSOR_MURO,
  GROSOR_TABIQUE,
  balcon,
  bano,
  comprobarDistribucion,
  muebles,
  planta,
  puertas,
  sanitarios,
  type Lado,
  type Mueble,
  type Puerta,
} from './habitacion.ts';

/** Colores de DESIGN.md, más las maderas, el blanco de la ropa de cama y el vidrio. */
const COLOR = {
  crema: '#f3ebdd',
  cremaOscuro: '#e6d9c3',
  granate: '#7a1f2b',
  granateOscuro: '#5e1620',
  negro: '#141110',
  blanco: '#fbf8f2',
  madera: '#d9bf97',
  maderaMedia: '#a47a50',
  maderaOscura: '#5b3e2a',
  piedra: '#cdbfa6',
  vidrio: '#cfd8d6',
};

const VIDRIO: THREE.MeshStandardMaterialParameters = { transparent: true, opacity: 0.35, roughness: 0.1 };

/** Parte del alto de la pantalla que ocupa la habitación en la vista inicial. */
const OCUPACION_INICIAL = 0.7;

export interface Visor {
  destruir(): void;
}

export function crearVisor(contenedor: HTMLElement): Visor {
  const errores = comprobarDistribucion();
  if (errores.length) console.error('Distribución de la habitación con solapes:', errores);

  const escena = new THREE.Scene();
  escena.background = new THREE.Color(COLOR.crema);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.classList.add('visor__canvas');
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute('aria-label', 'Vista 3D de la habitación Balcón, desde arriba');
  contenedor.append(renderer.domElement);

  // Cámara desde arriba y en ángulo, desde el lado de la entrada, alta para que
  // los muros no tapen el interior. En vertical se mira más de frente, para que
  // el lado largo de la habitación quede a lo alto de la pantalla.
  const centro = new THREE.Vector3(planta.ancho / 2, 0.6, planta.fondo / 2);
  const camara = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  const DIRECCION_HORIZONTAL = new THREE.Vector3(2.5, 10.5, 5).normalize();
  const DIRECCION_VERTICAL = new THREE.Vector3(0.4, 10.5, 3).normalize();

  const controles = new OrbitControls(camara, renderer.domElement);
  controles.target.copy(centro);
  controles.enablePan = false;
  controles.minDistance = 3.5;
  controles.maxDistance = 18;
  // Nunca por debajo del suelo: la cámara se queda siempre por encima del horizonte
  controles.minPolarAngle = 0;
  controles.maxPolarAngle = Math.PI / 2 - 0.15;
  controles.listenToKeyEvents(renderer.domElement);

  // Luz suave con sombras, más el sol que entra por el balcón
  escena.add(new THREE.AmbientLight('#ffffff', 1.1));
  escena.add(new THREE.HemisphereLight('#ffffff', COLOR.madera, 1.2));
  const sol = new THREE.DirectionalLight('#fff6e8', 1.8);
  sol.position.set(planta.ancho / 2 - 2, 9, -4);
  sol.target.position.copy(centro);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.camera.left = -6;
  sol.shadow.camera.right = 6;
  sol.shadow.camera.top = 6;
  sol.shadow.camera.bottom = -6;
  sol.shadow.camera.far = 25;
  sol.shadow.bias = -0.0005;
  sol.shadow.radius = 4;
  escena.add(sol, sol.target);

  construirHabitacion(escena);
  for (const m of [...muebles, ...sanitarios]) escena.add(construirMueble(m));

  // Solo se pinta cuando algo cambia (giro, zoom, tamaño), nunca en bucle
  let pendiente = 0;
  const pintar = () => {
    if (pendiente) return;
    pendiente = requestAnimationFrame(() => {
      pendiente = 0;
      renderer.render(escena, camara);
    });
  };

  // Mientras no se toque la cámara, se reencuadra al cambiar el tamaño
  let tocada = false;
  const alTocar = () => {
    tocada = true;
  };

  const ajustarTamano = () => {
    const { clientWidth: ancho, clientHeight: alto } = contenedor;
    if (!ancho || !alto) return;
    renderer.setSize(ancho, alto);
    camara.aspect = ancho / alto;
    // En vertical, un campo de visión más estrecho deforma menos y la planta cabe más grande
    camara.fov = camara.aspect < 1 ? 30 : 45;
    camara.updateProjectionMatrix();
    if (!tocada) {
      // El 70 % se cuenta sobre el alto de la pantalla, no del lienzo (que va bajo la cabecera)
      const objetivo = Math.min(0.92, (OCUPACION_INICIAL * window.innerHeight) / alto);
      const direccion = camara.aspect < 1 ? DIRECCION_VERTICAL : DIRECCION_HORIZONTAL;
      encuadrar(camara, centro, direccion, objetivo, controles.minDistance, controles.maxDistance);
      controles.update();
    }
    pintar();
  };

  controles.addEventListener('start', alTocar);
  controles.addEventListener('change', pintar);
  const observador = new ResizeObserver(ajustarTamano);
  observador.observe(contenedor);
  ajustarTamano();

  return {
    destruir() {
      if (pendiente) cancelAnimationFrame(pendiente);
      observador.disconnect();
      controles.removeEventListener('start', alTocar);
      controles.removeEventListener('change', pintar);
      controles.dispose();

      const materiales = new Set<THREE.Material>();
      escena.traverse((objeto) => {
        if (objeto instanceof THREE.Mesh) {
          objeto.geometry.dispose();
          const m = objeto.material as THREE.Material | THREE.Material[];
          (Array.isArray(m) ? m : [m]).forEach((x) => materiales.add(x));
        }
      });
      materiales.forEach((m) => m.dispose());
      cacheMateriales.clear();
      sol.shadow.map?.dispose();
      escena.clear();

      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

/* ---------- Encuadre ---------- */

/** Esquinas de lo que se quiere ver entero: la habitación con sus muros y el balcón. */
function esquinasHabitacion(): THREE.Vector3[] {
  const G = GROSOR_MURO;
  const puntos: THREE.Vector3[] = [];
  for (const x of [-G, planta.ancho + G])
    for (const z of [-G, planta.fondo + G]) for (const y of [0, planta.alto]) puntos.push(new THREE.Vector3(x, y, z));
  for (const x of [balcon.desde, balcon.hasta])
    for (const y of [0, balcon.altoBarandilla]) puntos.push(new THREE.Vector3(x, y, -G - balcon.fondo));
  return puntos;
}

/**
 * Coloca la cámara en la dirección dada, a la distancia con la que la habitación
 * ocupa la fracción «alto» del lienzo, sin salirse por los lados.
 */
function encuadrar(
  camara: THREE.PerspectiveCamera,
  centro: THREE.Vector3,
  direccion: THREE.Vector3,
  alto: number,
  minimo: number,
  maximo: number,
): void {
  const puntos = esquinasHabitacion();
  const p = new THREE.Vector3();
  const medir = (distancia: number) => {
    camara.position.copy(centro).addScaledVector(direccion, distancia);
    camara.lookAt(centro);
    camara.updateMatrixWorld();
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const q of puntos) {
      p.copy(q).project(camara);
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    }
    // Fracción del lienzo ocupada (el espacio de la proyección va de -1 a 1)
    return Math.max((maxY - minY) / 2 / alto, (maxX - minX) / 2 / 0.97);
  };
  // Cuanto más lejos, más pequeña: búsqueda binaria de la distancia justa
  let cerca = minimo;
  let lejos = maximo;
  for (let i = 0; i < 30; i++) {
    const mitad = (cerca + lejos) / 2;
    if (medir(mitad) > 1) cerca = mitad;
    else lejos = mitad;
  }
  medir(lejos);
}

/* ---------- Piezas ---------- */

/** Un material por color, compartido por todas las piezas; se vacía al destruir el visor. */
const cacheMateriales = new Map<string, THREE.MeshStandardMaterial>();

function material(color: string, extra: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  const clave = color + JSON.stringify(extra);
  let m = cacheMateriales.get(clave);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
    cacheMateriales.set(clave, m);
  }
  return m;
}

function conSombras<T extends THREE.Mesh>(malla: T): T {
  malla.castShadow = true;
  malla.receiveShadow = true;
  return malla;
}

/** Caja a partir de su esquina mínima (x0, y0, z0) y sus medidas. */
function caja(
  color: string,
  x0: number,
  y0: number,
  z0: number,
  ancho: number,
  alto: number,
  fondo: number,
  extra?: THREE.MeshStandardMaterialParameters,
): THREE.Mesh {
  const malla = conSombras(new THREE.Mesh(new THREE.BoxGeometry(ancho, alto, fondo), material(color, extra)));
  malla.position.set(x0 + ancho / 2, y0 + alto / 2, z0 + fondo / 2);
  if (extra?.transparent) malla.castShadow = false;
  return malla;
}

/** Cilindro vertical con la base en (x, y0, z). */
function cilindro(color: string, x: number, y0: number, z: number, radio: number, alto: number): THREE.Mesh {
  const malla = conSombras(new THREE.Mesh(new THREE.CylinderGeometry(radio, radio, alto, 24), material(color)));
  malla.position.set(x, y0 + alto / 2, z);
  return malla;
}

/* ---------- Habitación ---------- */

/**
 * Muro recto con huecos de puerta. eje 'x': corre a lo largo de x; 'z': a lo largo de z.
 * El dintel se omite en el tabique del baño para que el hueco se lea desde arriba.
 */
function muro(
  eje: 'x' | 'z',
  desde: number,
  hasta: number,
  /** Coordenada mínima en el otro eje y grosor. */
  fijo: number,
  grosor: number,
  huecos: Puerta[],
  conDintel = true,
): THREE.Group {
  const grupo = new THREE.Group();
  const tramo = (a: number, b: number, y0: number, alto: number) => {
    if (b - a <= 0) return;
    grupo.add(
      eje === 'x'
        ? caja(COLOR.crema, a, y0, fijo, b - a, alto, grosor)
        : caja(COLOR.crema, fijo, y0, a, grosor, alto, b - a),
    );
  };
  let cursor = desde;
  for (const h of [...huecos].sort((a, b) => a.desde - b.desde)) {
    tramo(cursor, h.desde, 0, planta.alto);
    if (conDintel) tramo(h.desde, h.hasta, h.alto, planta.alto - h.alto);
    cursor = h.hasta;
  }
  tramo(cursor, hasta, 0, planta.alto);
  return grupo;
}

function construirHabitacion(escena: THREE.Scene): void {
  const G = GROSOR_MURO;
  const T = GROSOR_TABIQUE;
  const { ancho, fondo } = planta;
  const en = (pared: Puerta['pared']) => puertas.filter((p) => p.pared === pared);

  // Suelo de madera clara y suelo del baño
  escena.add(caja(COLOR.madera, -G, -0.05, -G, ancho + 2 * G, 0.05, fondo + 2 * G));
  escena.add(caja(COLOR.cremaOscuro, bano.x, 0, bano.z, bano.ancho, 0.005, bano.fondo));

  // Muros exteriores (sin techo)
  escena.add(muro('z', -G, fondo + G, -G, G, [])); // oeste
  escena.add(muro('z', -G, fondo + G, ancho, G, [])); // este
  escena.add(muro('x', 0, ancho, -G, G, en('fachada')));
  escena.add(muro('x', 0, ancho, fondo, G, en('entrada')));

  // Tabiques del baño: norte (a lo largo de x) y este (a lo largo de z, con su puerta)
  escena.add(muro('x', bano.x, bano.x + bano.ancho + T, bano.z - T, T, []));
  escena.add(muro('z', bano.z, bano.z + bano.fondo, bano.x + bano.ancho, T, en('tabique-bano'), false));

  for (const p of puertas) escena.add(construirPuerta(p));
  escena.add(construirBalcon());
}

/** Hojas de puerta: el balcón y la entrada cerradas; la del baño, entreabierta. */
function construirPuerta(p: Puerta): THREE.Group {
  const grupo = new THREE.Group();
  const anchoHoja = (p.hasta - p.desde) / p.hojas;
  const grosor = 0.04;

  for (let i = 0; i < p.hojas; i++) {
    const a = p.desde + i * anchoHoja;
    if (p.pared === 'fachada') {
      // Puerta de balcón: vidrio con marco negro
      const z0 = -GROSOR_MURO / 2 - grosor / 2;
      grupo.add(caja(COLOR.negro, a, 0, z0, anchoHoja, 0.06, grosor));
      grupo.add(caja(COLOR.negro, a, p.alto - 0.06, z0, anchoHoja, 0.06, grosor));
      grupo.add(caja(COLOR.negro, a, 0, z0, 0.05, p.alto, grosor));
      grupo.add(caja(COLOR.negro, a + anchoHoja - 0.05, 0, z0, 0.05, p.alto, grosor));
      grupo.add(caja(COLOR.vidrio, a + 0.05, 0.06, z0 + 0.01, anchoHoja - 0.1, p.alto - 0.12, 0.02, VIDRIO));
    } else if (p.pared === 'entrada') {
      grupo.add(caja(COLOR.maderaMedia, a, 0, planta.fondo + GROSOR_MURO / 2 - grosor / 2, anchoHoja, p.alto, grosor));
    } else {
      // Bisagra en el extremo sur del hueco, en la cara del baño; la hoja gira hacia dentro
      const bisagra = new THREE.Group();
      bisagra.position.set(bano.x + bano.ancho, 0, p.hasta);
      bisagra.add(caja(COLOR.maderaMedia, -grosor, 0, -anchoHoja, grosor, p.alto, anchoHoja));
      bisagra.rotation.y = THREE.MathUtils.degToRad(p.abierta ?? 0);
      grupo.add(bisagra);
    }
  }
  return grupo;
}

/** Losa exterior delante de la puerta del balcón, con barandilla de forja negra. */
function construirBalcon(): THREE.Group {
  const grupo = new THREE.Group();
  const { desde, hasta, fondo, grosorLosa, altoBarandilla, separacionBarrotes } = balcon;
  const zMuro = -GROSOR_MURO;
  const zFrente = zMuro - fondo;
  const pasamanos = 0.04;

  grupo.add(caja(COLOR.piedra, desde, -grosorLosa, zFrente, hasta - desde, grosorLosa, fondo));

  // Pasamanos y travesaño bajo: frente y laterales
  for (const y of [altoBarandilla - pasamanos, 0.08]) {
    const g = y > 0.5 ? pasamanos : 0.02;
    grupo.add(caja(COLOR.negro, desde, y, zFrente, hasta - desde, g, g));
    grupo.add(caja(COLOR.negro, desde, y, zFrente, g, g, fondo));
    grupo.add(caja(COLOR.negro, hasta - g, y, zFrente, g, g, fondo));
  }

  // Barrotes finos, sin superar la separación máxima
  const alto = altoBarandilla - pasamanos;
  const radio = 0.008;
  const geometria = new THREE.CylinderGeometry(radio, radio, alto, 8);
  const barrote = (x: number, z: number) => {
    const malla = conSombras(new THREE.Mesh(geometria, material(COLOR.negro)));
    malla.position.set(x, alto / 2, z);
    grupo.add(malla);
  };
  const tramo = (largo: number, poner: (t: number) => void) => {
    const n = Math.ceil(largo / separacionBarrotes);
    for (let i = 0; i <= n; i++) poner(i / n);
  };
  const m = 0.02;
  tramo(hasta - desde - 2 * m, (t) => barrote(desde + m + t * (hasta - desde - 2 * m), zFrente + m));
  tramo(fondo - m, (t) => {
    if (t === 0) return; // la esquina ya la pone el frente
    const z = zFrente + m + t * (fondo - m);
    barrote(desde + m, z);
    barrote(hasta - m, z);
  });
  return grupo;
}

/* ---------- Muebles ---------- */

/**
 * Cada mueble se dibuja en coordenadas locales (largo en x, ancho en z, centrado,
 * con el respaldo en +x) y luego se gira y se coloca sobre su huella.
 */
const GIRO: Record<Lado, number> = { 'x+': 0, 'x-': Math.PI, 'z+': -Math.PI / 2, 'z-': Math.PI / 2 };

function construirMueble(m: Mueble): THREE.Group {
  const lado = m.respaldo ?? 'x+';
  const girado = lado === 'z+' || lado === 'z-';
  const largo = girado ? m.huella.fondo : m.huella.ancho;
  const ancho = girado ? m.huella.ancho : m.huella.fondo;

  const local = new THREE.Group();
  const L = largo / 2;
  const W = ancho / 2;
  const c = (
    color: string,
    x0: number,
    y0: number,
    z0: number,
    dx: number,
    dy: number,
    dz: number,
    extra?: THREE.MeshStandardMaterialParameters,
  ) => local.add(caja(color, x0, y0, z0, dx, dy, dz, extra));
  const patas = (color: string, grosor: number, alto: number) => {
    for (const [px, pz] of [
      [-L, -W],
      [L - grosor, -W],
      [-L, W - grosor],
      [L - grosor, W - grosor],
    ]) {
      c(color, px, 0, pz, grosor, alto, grosor);
    }
  };

  switch (m.tipo) {
    case 'cama': {
      const cabecero = 0.08;
      const cuerpo = largo - cabecero;
      c(COLOR.maderaOscura, -L, 0, -W, cuerpo, 0.3, ancho); // somier
      c(COLOR.blanco, -L + 0.03, 0.3, -W + 0.03, cuerpo - 0.06, 0.2, ancho - 0.06); // colchón
      c(COLOR.crema, -L + 0.02, 0.32, -W + 0.02, cuerpo * 0.72, 0.2, ancho - 0.04); // colcha
      c(COLOR.granate, -L + 0.12, 0.52, -W + 0.02, 0.4, 0.04, ancho - 0.04); // manta doblada a los pies
      c(COLOR.blanco, L - cabecero - 0.45, 0.5, -W + 0.1, 0.35, 0.12, W - 0.15); // almohadas
      c(COLOR.blanco, L - cabecero - 0.45, 0.5, 0.05, 0.35, 0.12, W - 0.15);
      c(COLOR.maderaOscura, L - cabecero, 0, -W, cabecero, m.alto, ancho); // cabecero
      break;
    }
    case 'banco':
      patas(COLOR.maderaMedia, 0.05, m.alto - 0.06);
      c(COLOR.maderaMedia, -L, m.alto - 0.06, -W, largo, 0.06, ancho);
      break;
    case 'butaca': {
      const brazo = 0.12;
      const respaldo = 0.15;
      c(COLOR.granate, -L, 0, -W, largo - respaldo, 0.42, ancho); // asiento
      c(COLOR.granate, L - respaldo, 0, -W, respaldo, m.alto, ancho); // respaldo
      c(COLOR.granateOscuro, -L, 0, -W, largo - respaldo, 0.6, brazo); // brazos
      c(COLOR.granateOscuro, -L, 0, W - brazo, largo - respaldo, 0.6, brazo);
      break;
    }
    case 'mesita': {
      const radio = Math.min(largo, ancho) / 2;
      local.add(cilindro(COLOR.negro, 0, m.alto - 0.04, 0, radio, 0.04));
      local.add(cilindro(COLOR.negro, 0, 0.03, 0, 0.04, m.alto - 0.07));
      local.add(cilindro(COLOR.negro, 0, 0, 0, radio * 0.6, 0.03));
      break;
    }
    case 'escritorio':
      c(COLOR.negro, -L, m.alto - 0.04, -W, largo, 0.04, ancho); // tablero
      patas(COLOR.negro, 0.04, m.alto - 0.04);
      c(COLOR.cremaOscuro, L - 0.33, m.alto, -W + 0.1, 0.25, 0.04, 0.35); // libros
      break;
    case 'silla':
      patas(COLOR.negro, 0.03, 0.43);
      c(COLOR.cremaOscuro, -L, 0.43, -W, largo, 0.04, ancho); // asiento
      c(COLOR.negro, L - 0.04, 0.47, -W, 0.04, m.alto - 0.47, ancho); // respaldo
      break;
    case 'lavabo':
      c(COLOR.blanco, L - 0.2, 0, -0.1, 0.2, m.alto - 0.12, 0.2); // pie
      c(COLOR.blanco, -L, m.alto - 0.12, -W, largo, 0.12, ancho); // encimera
      local.add(cilindro(COLOR.cremaOscuro, -0.03, m.alto, 0, 0.17, 0.005)); // seno
      local.add(cilindro(COLOR.negro, L - 0.06, m.alto, 0, 0.015, 0.15)); // grifo
      break;
    case 'inodoro': {
      const cisterna = 0.18;
      c(COLOR.blanco, L - cisterna, 0.4, -W, cisterna, m.alto - 0.4, ancho); // cisterna
      c(COLOR.blanco, -L + 0.2, 0, -0.13, largo - 0.2 - cisterna + 0.02, 0.38, 0.26); // base
      local.add(cilindro(COLOR.blanco, -L + W, 0, 0, W, 0.4)); // taza
      local.add(cilindro(COLOR.cremaOscuro, -L + W, 0.4, 0, W - 0.02, 0.02)); // tapa
      break;
    }
    case 'ducha':
      c(COLOR.blanco, -L, 0, -W, largo, 0.05, ancho); // plato
      local.add(cilindro(COLOR.negro, 0, 0.05, 0, 0.04, 0.003)); // desagüe
      c(COLOR.vidrio, -L, 0.05, -W, 0.01, m.alto - 0.05, ancho / 2, VIDRIO); // mampara fija
      c(COLOR.negro, -L, m.alto, -W, 0.02, 0.02, ancho / 2); // perfil
      break;
  }

  local.rotation.y = GIRO[lado];
  const grupo = new THREE.Group();
  grupo.name = m.id;
  grupo.add(local);
  grupo.position.set(m.huella.x + m.huella.ancho / 2, 0, m.huella.z + m.huella.fondo / 2);
  return grupo;
}
