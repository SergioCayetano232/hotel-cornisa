/*
 * Escena 3D de una habitación (sus medidas, en src/visor/habitaciones/). Este módulo solo se importa de forma
 * dinámica al abrir el visor, así three va en un archivo aparte.
 *
 * Dos modos:
 * - Maqueta: vista desde fuera, sin techo, girando alrededor. Los muros que
 *   quedan entre la cámara y el interior se ocultan (casa de muñecas).
 * - Recorrer: a la altura de los ojos, con techo, desde un punto de vista fijo;
 *   se mira alrededor arrastrando, sin moverse del sitio.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { comprobarDistribucion } from './comprobacion.ts';
import {
  ALTURA_OJOS,
  GROSOR_MURO,
  GROSOR_TABIQUE,
  huecosDe,
  huellaBancoMirador,
  sueloExterior,
  type Balcon,
  type HabitacionVisor,
  type Hueco,
  type Lado,
  type Mirador,
  type Mueble,
  type PuntoDeVista,
  type Puerta,
  type Rect,
  type Terraza,
} from './habitaciones/tipos.ts';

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
  /** Junta entre las losas de piedra de la terraza. */
  juntaPiedra: '#b4a588',
  vidrio: '#cfd8d6',
  /** Vidrio de puertas y ventanas: casi incoloro, para que se vea la luz de fuera. */
  vidrioExterior: '#e4ecef',
  /** Baldosa del suelo del baño: más clara y algo más gris que las paredes, y su junta. */
  baldosa: '#e9e7e2',
  junta: '#c9c5bd',
  /** Cielo detrás de los huecos (solo en Recorrer): de azul claro arriba a crema en el horizonte. */
  cielo: '#b9d3e3',
};

const VIDRIO: THREE.MeshStandardMaterialParameters = { transparent: true, opacity: 0.35, roughness: 0.1 };
/** Más transparente que la mampara: se ve el cielo de fuera. */
const VIDRIO_EXTERIOR: THREE.MeshStandardMaterialParameters = {
  transparent: true,
  opacity: 0.15,
  roughness: 0.05,
  depthWrite: false,
};

/** Parte del alto de la pantalla que ocupa la habitación en la vista inicial. */
const OCUPACION_INICIAL = 0.7;
/** Duración del desplazamiento de la cámara entre vistas, en milisegundos. */
const DURACION = 1000;
/** Capa que solo ve el sol: los muros ocultos en la maqueta siguen dando sombra. */
const CAPA_SOLO_SOMBRA = 1;
/** En la maqueta la cámara no baja de unos 25° sobre el horizonte. */
const ANGULO_MAXIMO_MAQUETA = THREE.MathUtils.degToRad(65);
/** En Recorrer se puede mirar hasta 60° arriba o abajo. */
const INCLINACION_MAXIMA = THREE.MathUtils.degToRad(60);

export type Modo = 'maqueta' | 'recorrer';

export interface EstadoVisor {
  modo: Modo;
  /** Punto de vista de Recorrer, o null en la maqueta. */
  punto: PuntoDeVista | null;
  /** Si la cámara se está desplazando hacia la nueva vista. */
  enMovimiento: boolean;
}

export interface Visor {
  /** Vuelve a la maqueta. */
  maqueta(): void;
  /** Pasa a Recorrer, en el punto indicado o, si no se indica, en el actual o el primero. */
  recorrer(idPunto?: string): void;
  destruir(): void;
}

interface Pose {
  posicion: THREE.Vector3;
  giro: THREE.Quaternion;
  fov: number;
}

/** Dónde está la cámara en planta y hacia dónde mira (grados; 0 = hacia +x, 90 = hacia +z). */
export interface Orientacion {
  x: number;
  z: number;
  angulo: number;
}

export interface OpcionesVisor {
  /** Cambio de modo, de punto o de movimiento. */
  alCambiar(estado: EstadoVisor): void;
  /** En Recorrer, cada vez que se pinta: para el cono del plano. null en la maqueta. */
  alOrientar?(orientacion: Orientacion | null): void;
}

export function crearVisor(
  contenedor: HTMLElement,
  habitacion: HabitacionVisor,
  { alCambiar, alOrientar }: OpcionesVisor,
): Visor {
  const { planta, puntosDeVista, exterior } = habitacion;
  const errores = comprobarDistribucion(habitacion);
  if (errores.length) console.error(`Distribución de la habitación ${habitacion.nombre} con solapes:`, errores);

  const escena = new THREE.Scene();
  escena.background = new THREE.Color(COLOR.crema);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const lienzo = renderer.domElement;
  lienzo.classList.add('visor__canvas');
  lienzo.tabIndex = 0;
  lienzo.setAttribute('role', 'img');
  lienzo.setAttribute('aria-label', `Vista 3D de la habitación ${habitacion.nombre}`);
  contenedor.append(lienzo);

  // Maqueta: desde arriba y en ángulo, desde el lado de la entrada. En vertical se
  // mira más de frente, para que el lado largo de la habitación quede a lo alto.
  // Se gira alrededor del centro de todo lo que se ve: la habitación y lo que sobresale
  const esquinas = esquinasHabitacion(habitacion);
  const limites = new THREE.Box3().setFromPoints(esquinas);
  const centro = new THREE.Vector3((limites.min.x + limites.max.x) / 2, 0.6, (limites.min.z + limites.max.z) / 2);
  const camara = new THREE.PerspectiveCamera(45, 1, 0.05, 100);
  const DIRECCION_HORIZONTAL = new THREE.Vector3(2.5, 10.5, 5).normalize();
  const DIRECCION_VERTICAL = new THREE.Vector3(0.4, 10.5, 3).normalize();

  const controles = new OrbitControls(camara, lienzo);
  controles.target.copy(centro);
  controles.enablePan = false;
  // Lo bastante lejos para no meterse dentro de la habitación
  controles.minDistance = 5;
  controles.maxDistance = 18;
  controles.minPolarAngle = 0;
  controles.maxPolarAngle = ANGULO_MAXIMO_MAQUETA;
  controles.listenToKeyEvents(lienzo);

  // Luz suave con sombras, más el sol que entra por la fachada
  escena.add(new THREE.AmbientLight('#ffffff', 1.1));
  escena.add(new THREE.HemisphereLight('#ffffff', COLOR.madera, 1.2));
  const sol = new THREE.DirectionalLight('#fff6e8', 1.8);
  sol.position.set(planta.ancho / 2 - 2, 9, -4);
  sol.target.position.copy(centro);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  // La sombra cubre todo lo que se ve (con la terraza, más que en las otras habitaciones)
  const radioSombra = Math.max(6, Math.hypot(limites.max.x - limites.min.x, limites.max.z - limites.min.z) / 2 + 1);
  sol.shadow.camera.left = -radioSombra;
  sol.shadow.camera.right = radioSombra;
  sol.shadow.camera.top = radioSombra;
  sol.shadow.camera.bottom = -radioSombra;
  sol.shadow.camera.far = 25;
  sol.shadow.bias = -0.0005;
  sol.shadow.radius = 4;
  sol.shadow.camera.layers.enable(CAPA_SOLO_SOMBRA);
  escena.add(sol, sol.target);

  const { lados, techo } = construirHabitacion(escena, habitacion);
  const mueblesTerraza = exterior.tipo === 'terraza' ? exterior.muebles : [];
  for (const m of [...habitacion.muebles, ...habitacion.sanitarios, ...mueblesTerraza]) escena.add(construirMueble(m));

  const terraza = exterior.tipo === 'terraza' ? sueloExterior(exterior) : null;
  const dentroDe = (r: Rect, x: number, z: number) => x > r.x && x < r.x + r.ancho && z > r.z && z < r.z + r.fondo;
  /** De pie en la terraza (por debajo del techo): desde ahí la fachada se ve entera. */
  const enTerraza = (c: THREE.Vector3) => terraza !== null && dentroDe(terraza, c.x, c.z) && c.y < planta.alto;

  // Casa de muñecas: oculta los muros exteriores que quedan por fuera, del lado de la cámara,
  // salvo si la cámara está en la terraza
  const actualizarMuros = () => {
    for (const l of lados) {
      const oculto = l.fuera(camara.position) && !enTerraza(camara.position);
      l.zocalo.visible = oculto;
      l.completo.traverse((o) => o.layers.set(oculto ? CAPA_SOLO_SOMBRA : 0));
    }
  };

  // Cono del plano: solo en Recorrer y con la cámara dentro de la planta o en la terraza
  const mirada = new THREE.Vector3();
  const orientar = () => {
    if (!alOrientar) return;
    const { x, z } = camara.position;
    const dentro =
      dentroDe({ x: 0, z: 0, ancho: planta.ancho, fondo: planta.fondo }, x, z) || (terraza !== null && dentroDe(terraza, x, z));
    if (modo !== 'recorrer' || !dentro) {
      alOrientar(null);
      return;
    }
    camara.getWorldDirection(mirada);
    alOrientar({ x, z, angulo: THREE.MathUtils.radToDeg(Math.atan2(mirada.z, mirada.x)) });
  };

  const dibujar = () => {
    actualizarMuros();
    orientar();
    renderer.render(escena, camara);
  };

  // Solo se pinta cuando algo cambia (giro, zoom, tamaño, transición), nunca en bucle
  let pendiente = 0;
  const pintar = () => {
    if (pendiente) return;
    pendiente = requestAnimationFrame(() => {
      pendiente = 0;
      dibujar();
    });
  };

  /* ----- Estado ----- */

  let modo: Modo = 'maqueta';
  let punto: PuntoDeVista | null = null;
  let animacion = 0;
  const avisar = () => alCambiar({ modo, punto, enMovimiento: animacion !== 0 });

  const reducirMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const fovPara = (m: Modo) => {
    const vertical = camara.aspect < 1;
    // Dentro, un ángulo más abierto; en la maqueta en vertical, más cerrado para que quepa la planta
    if (m === 'recorrer') return vertical ? 80 : 65;
    return vertical ? 30 : 45;
  };

  // Mientras no se toque la cámara de la maqueta, se reencuadra al cambiar el tamaño
  let tocada = false;
  const alTocar = () => {
    tocada = true;
  };

  const poseMaqueta = (): Pose => {
    const prueba = camara.clone();
    prueba.fov = fovPara('maqueta');
    prueba.updateProjectionMatrix();
    // El 70 % se cuenta sobre el alto de la pantalla, no del lienzo (que va bajo la cabecera)
    const objetivo = Math.min(0.92, (OCUPACION_INICIAL * window.innerHeight) / (contenedor.clientHeight || 1));
    const direccion = prueba.aspect < 1 ? DIRECCION_VERTICAL : DIRECCION_HORIZONTAL;
    encuadrar(prueba, esquinas, centro, direccion, objetivo, controles.minDistance, controles.maxDistance);
    return { posicion: prueba.position.clone(), giro: prueba.quaternion.clone(), fov: prueba.fov };
  };

  const posePunto = (p: PuntoDeVista): Pose => {
    const prueba = camara.clone();
    prueba.position.set(p.posicion.x, ALTURA_OJOS, p.posicion.z);
    prueba.lookAt(p.mira.x, p.mira.y, p.mira.z);
    return { posicion: prueba.position.clone(), giro: prueba.quaternion.clone(), fov: fovPara('recorrer') };
  };

  const aplicar = (pose: Pose) => {
    camara.position.copy(pose.posicion);
    camara.quaternion.copy(pose.giro);
    camara.fov = pose.fov;
    camara.updateProjectionMatrix();
  };

  /** Lleva la cámara a la pose en DURACION ms, o de golpe con «reducir movimiento». */
  const volar = (destino: Pose, alLlegar: () => void) => {
    if (animacion) cancelAnimationFrame(animacion);
    animacion = 0;
    controles.enabled = false;

    if (reducirMovimiento()) {
      aplicar(destino);
      alLlegar();
      avisar();
      pintar();
      return;
    }

    const origen: Pose = { posicion: camara.position.clone(), giro: camara.quaternion.clone(), fov: camara.fov };
    const intermedia: Pose = { posicion: new THREE.Vector3(), giro: new THREE.Quaternion(), fov: origen.fov };
    const inicio = performance.now();
    const paso = (ahora: number) => {
      const t = Math.min(1, (ahora - inicio) / DURACION);
      const k = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; // acelera y frena
      intermedia.posicion.lerpVectors(origen.posicion, destino.posicion, k);
      intermedia.giro.slerpQuaternions(origen.giro, destino.giro, k);
      intermedia.fov = origen.fov + (destino.fov - origen.fov) * k;
      aplicar(intermedia);
      dibujar();
      if (t < 1) {
        animacion = requestAnimationFrame(paso);
      } else {
        animacion = 0;
        alLlegar();
        avisar();
        pintar();
      }
    };
    animacion = requestAnimationFrame(paso);
    avisar();
  };

  const maqueta = () => {
    if (modo === 'maqueta') return;
    modo = 'maqueta';
    punto = null;
    // Sin techo desde el principio, para no salir atravesándolo
    techo.visible = false;
    lienzo.classList.remove('visor__canvas--recorrer');
    volar(poseMaqueta(), () => {
      controles.target.copy(centro);
      controles.enabled = true;
      controles.update();
      tocada = false;
    });
  };

  const recorrer = (idPunto?: string) => {
    const destino =
      puntosDeVista.find((p) => p.id === idPunto) ?? (modo === 'recorrer' && punto ? punto : puntosDeVista[0]);
    if (modo === 'recorrer' && destino === punto) return;
    modo = 'recorrer';
    punto = destino;
    lienzo.classList.add('visor__canvas--recorrer');
    volar(posePunto(destino), () => {
      techo.visible = true;
    });
  };

  /* ----- Mirar alrededor en Recorrer (arrastre y flechas) ----- */

  const giro = new THREE.Euler(0, 0, 0, 'YXZ');
  const mirar = (horizontal: number, vertical: number) => {
    if (modo !== 'recorrer' || animacion) return;
    giro.setFromQuaternion(camara.quaternion, 'YXZ');
    giro.y += horizontal;
    giro.x = THREE.MathUtils.clamp(giro.x + vertical, -INCLINACION_MAXIMA, INCLINACION_MAXIMA);
    giro.z = 0;
    camara.quaternion.setFromEuler(giro);
    pintar();
  };

  let arrastre: { id: number; x: number; y: number } | null = null;
  const alPulsar = (e: PointerEvent) => {
    if (modo !== 'recorrer' || arrastre) return;
    arrastre = { id: e.pointerId, x: e.clientX, y: e.clientY };
    lienzo.setPointerCapture(e.pointerId);
  };
  const alMover = (e: PointerEvent) => {
    if (!arrastre || e.pointerId !== arrastre.id) return;
    // Se arrastra la escena con el dedo: un píxel equivale a lo que abarca un píxel de la vista
    const radianesPorPixel = THREE.MathUtils.degToRad(camara.fov) / (lienzo.clientHeight || 1);
    mirar((e.clientX - arrastre.x) * radianesPorPixel, (e.clientY - arrastre.y) * radianesPorPixel);
    arrastre.x = e.clientX;
    arrastre.y = e.clientY;
  };
  const alSoltar = (e: PointerEvent) => {
    if (arrastre && e.pointerId === arrastre.id) arrastre = null;
  };
  const TECLAS: Record<string, [number, number]> = {
    ArrowLeft: [0.1, 0],
    ArrowRight: [-0.1, 0],
    ArrowUp: [0, 0.1],
    ArrowDown: [0, -0.1],
  };
  const alTeclear = (e: KeyboardEvent) => {
    const cambio = TECLAS[e.key];
    if (modo !== 'recorrer' || !cambio) return;
    e.preventDefault();
    mirar(...cambio);
  };

  lienzo.addEventListener('pointerdown', alPulsar);
  lienzo.addEventListener('pointermove', alMover);
  lienzo.addEventListener('pointerup', alSoltar);
  lienzo.addEventListener('pointercancel', alSoltar);
  lienzo.addEventListener('keydown', alTeclear);

  /* ----- Tamaño ----- */

  const ajustarTamano = () => {
    const { clientWidth: ancho, clientHeight: alto } = contenedor;
    if (!ancho || !alto) return;
    renderer.setSize(ancho, alto);
    camara.aspect = ancho / alto;
    if (!animacion) camara.fov = fovPara(modo);
    camara.updateProjectionMatrix();
    if (modo === 'maqueta' && !tocada && !animacion) {
      aplicar(poseMaqueta());
      controles.update();
    }
    pintar();
  };

  controles.addEventListener('start', alTocar);
  controles.addEventListener('change', pintar);
  const observador = new ResizeObserver(ajustarTamano);
  observador.observe(contenedor);
  ajustarTamano();
  avisar();

  return {
    maqueta,
    recorrer,
    destruir() {
      if (pendiente) cancelAnimationFrame(pendiente);
      if (animacion) cancelAnimationFrame(animacion);
      observador.disconnect();
      controles.removeEventListener('start', alTocar);
      controles.removeEventListener('change', pintar);
      controles.dispose();
      lienzo.removeEventListener('pointerdown', alPulsar);
      lienzo.removeEventListener('pointermove', alMover);
      lienzo.removeEventListener('pointerup', alSoltar);
      lienzo.removeEventListener('pointercancel', alSoltar);
      lienzo.removeEventListener('keydown', alTeclear);

      const materiales = new Set<THREE.Material>();
      escena.traverse((objeto) => {
        if (objeto instanceof THREE.Mesh) {
          objeto.geometry.dispose();
          const m = objeto.material as THREE.Material | THREE.Material[];
          (Array.isArray(m) ? m : [m]).forEach((x) => materiales.add(x));
        }
      });
      materiales.forEach((m) => {
        // La baldosa y el cielo llevan textura propia
        if (m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshBasicMaterial) m.map?.dispose();
        m.dispose();
      });
      cacheMateriales.clear();
      sol.shadow.map?.dispose();
      escena.clear();

      renderer.dispose();
      renderer.forceContextLoss();
      lienzo.remove();
    },
  };
}

/* ---------- Encuadre ---------- */

/** Esquinas de lo que se quiere ver entero: la habitación con sus muros y lo que sobresale de la fachada. */
function esquinasHabitacion({ planta, exterior: e }: HabitacionVisor): THREE.Vector3[] {
  const G = GROSOR_MURO;
  const puntos: THREE.Vector3[] = [];
  for (const x of [-G, planta.ancho + G])
    for (const z of [-G, planta.fondo + G]) for (const y of [0, planta.alto]) puntos.push(new THREE.Vector3(x, y, z));
  const alto = e.tipo === 'mirador' ? e.alto : e.altoBarandilla;
  for (const x of [e.desde, e.hasta]) for (const y of [0, alto]) puntos.push(new THREE.Vector3(x, y, -G - e.fondo));
  return puntos;
}

/**
 * Coloca la cámara en la dirección dada, a la distancia con la que la habitación
 * ocupa la fracción «alto» del lienzo, sin salirse por los lados.
 */
function encuadrar(
  camara: THREE.PerspectiveCamera,
  puntos: THREE.Vector3[],
  centro: THREE.Vector3,
  direccion: THREE.Vector3,
  alto: number,
  minimo: number,
  maximo: number,
): void {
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
  huecos: Hueco[],
  conDintel: boolean,
  alto: number,
): THREE.Group {
  const grupo = new THREE.Group();
  const tramo = (a: number, b: number, y0: number, dy: number) => {
    if (b - a <= 0 || dy <= 0) return;
    grupo.add(
      eje === 'x'
        ? caja(COLOR.crema, a, y0, fijo, b - a, dy, grosor)
        : caja(COLOR.crema, fijo, y0, a, grosor, dy, b - a),
    );
  };
  let cursor = desde;
  for (const h of [...huecos].sort((a, b) => a.desde - b.desde)) {
    tramo(cursor, h.desde, 0, alto);
    if (conDintel) tramo(h.desde, h.hasta, h.alto, alto - h.alto);
    cursor = h.hasta;
  }
  tramo(cursor, hasta, 0, alto);
  return grupo;
}

/** Altura del arranque de muro que queda a la vista cuando un muro se oculta. */
const ZOCALO = 0.12;

/** Un muro exterior: completo, y su arranque bajo para cuando se oculta en la maqueta. */
interface LadoExterior {
  completo: THREE.Group;
  zocalo: THREE.Group;
  /** Si la cámara está por fuera de este muro (y por tanto el muro tapa el interior). */
  fuera: (camara: THREE.Vector3) => boolean;
}

interface Habitacion {
  lados: LadoExterior[];
  /** Lo que solo se ve en Recorrer: el techo y, en el Mirador, el de la caja. */
  techo: THREE.Group;
}

function construirHabitacion(escena: THREE.Scene, h: HabitacionVisor): Habitacion {
  const G = GROSOR_MURO;
  const T = GROSOR_TABIQUE;
  const { planta, bano } = h;
  const { ancho, fondo } = planta;
  const en = (pared: Puerta['pared']) => h.puertas.filter((p) => p.pared === pared);
  const huecos = (pared: Puerta['pared']) => huecosDe(h, pared);

  // Suelo de madera clara y suelo del baño
  escena.add(caja(COLOR.madera, -G, -0.05, -G, ancho + 2 * G, 0.05, fondo + 2 * G));
  escena.add(sueloEmbaldosado(bano, BALDOSA, COLOR.baldosa, COLOR.junta));

  // Muros exteriores, cada uno con sus puertas, para poder ocultarlos en la maqueta
  const lado = (
    crear: (alto: number) => THREE.Group,
    puertasDelLado: Puerta[],
    fuera: LadoExterior['fuera'],
  ): LadoExterior => {
    const completo = crear(planta.alto);
    for (const p of puertasDelLado) completo.add(construirPuerta(h, p));
    const zocalo = crear(ZOCALO);
    zocalo.visible = false;
    escena.add(completo, zocalo);
    return { completo, zocalo, fuera };
  };
  const lados = [
    lado((alto) => muro('z', -G, fondo + G, -G, G, [], true, alto), [], (c) => c.x < -G), // oeste
    lado((alto) => muro('z', -G, fondo + G, ancho, G, [], true, alto), [], (c) => c.x > ancho + G), // este
    lado((alto) => muro('x', 0, ancho, -G, G, huecos('fachada'), true, alto), en('fachada'), (c) => c.z < -G),
    lado((alto) => muro('x', 0, ancho, fondo, G, huecos('entrada'), true, alto), en('entrada'), (c) => c.z > fondo + G),
  ];

  // Tabiques del baño: norte (a lo largo de x) y este (a lo largo de z, con su puerta)
  escena.add(muro('x', bano.x, bano.x + bano.ancho + T, bano.z - T, T, [], true, planta.alto));
  escena.add(muro('z', bano.z, bano.z + bano.fondo, bano.x + bano.ancho, T, en('tabique-bano'), false, planta.alto));
  for (const p of en('tabique-bano')) escena.add(construirPuerta(h, p));

  // Techo: solo en Recorrer. No da sombra, para que el sol siga entrando por la fachada
  const techo = new THREE.Group();
  const losaTecho = caja(COLOR.crema, -G, planta.alto, -G, ancho + 2 * G, 0.05, fondo + 2 * G);
  losaTecho.castShadow = false;
  techo.add(losaTecho);
  // El cielo también solo en Recorrer: en la maqueta el fondo sigue crema
  techo.add(construirCielo(h));
  techo.visible = false;

  const e = h.exterior;
  if (e.tipo === 'balcon') {
    escena.add(construirBalcon(e));
  } else if (e.tipo === 'terraza') {
    escena.add(construirTerraza(e));
  } else {
    const { caja: mirador, techo: techoMirador } = construirMirador(e);
    escena.add(mirador);
    techo.add(techoMirador);
  }
  escena.add(techo);

  return { lados, techo };
}

/** Lado de una baldosa del baño, en metros. */
const BALDOSA = 0.3;
/** Lado de una losa de piedra de la terraza, en metros. */
const LOSA_PIEDRA = 0.6;

/**
 * Suelo de piezas cuadradas con junta, un poco por encima de lo que cubre. En el baño,
 * baldosa clara y algo gris, para que no se confunda con las paredes; en la terraza, piedra.
 */
function sueloEmbaldosado(zona: Rect, lado: number, color: string, junta: string): THREE.Mesh {
  const pixeles = 64;
  const lienzo = document.createElement('canvas');
  lienzo.width = pixeles;
  lienzo.height = pixeles;
  const ctx = lienzo.getContext('2d');
  if (ctx) {
    ctx.fillStyle = junta;
    ctx.fillRect(0, 0, pixeles, pixeles);
    ctx.fillStyle = color;
    ctx.fillRect(1, 1, pixeles - 2, pixeles - 2);
  }
  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.wrapS = THREE.RepeatWrapping;
  textura.wrapT = THREE.RepeatWrapping;
  textura.repeat.set(zona.ancho / lado, zona.fondo / lado);
  textura.anisotropy = 4;

  const suelo = new THREE.Mesh(
    new THREE.PlaneGeometry(zona.ancho, zona.fondo),
    new THREE.MeshStandardMaterial({ map: textura, roughness: 0.6 }),
  );
  suelo.rotation.x = -Math.PI / 2;
  suelo.position.set(zona.x + zona.ancho / 2, 0.003, zona.z + zona.fondo / 2);
  suelo.receiveShadow = true;
  return suelo;
}

/**
 * Cielo suave alrededor de la habitación: una esfera vista por dentro, con un
 * degradado de azul claro arriba a crema en el horizonte y por debajo. Sin luz
 * ni sombras; solo se ve a través de los huecos de la fachada.
 */
function construirCielo({ planta }: HabitacionVisor): THREE.Mesh {
  const lienzo = document.createElement('canvas');
  lienzo.width = 2;
  lienzo.height = 256;
  const ctx = lienzo.getContext('2d');
  if (ctx) {
    // De arriba (polo) a abajo; el horizonte queda a mitad de la textura. El azul
    // baja casi hasta el horizonte, que es lo que se ve por los huecos
    const degradado = ctx.createLinearGradient(0, 0, 0, lienzo.height);
    degradado.addColorStop(0, COLOR.cielo);
    degradado.addColorStop(0.38, COLOR.cielo);
    degradado.addColorStop(0.5, COLOR.crema);
    degradado.addColorStop(1, COLOR.crema);
    ctx.fillStyle = degradado;
    ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  }
  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  const cielo = new THREE.Mesh(
    new THREE.SphereGeometry(40, 32, 16),
    new THREE.MeshBasicMaterial({ map: textura, side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  cielo.position.set(planta.ancho / 2, 0, planta.fondo / 2);
  // Lo primero en pintarse, detrás de todo
  cielo.renderOrder = -1;
  return cielo;
}

/** Hojas de puerta: el balcón y la entrada cerradas; la del baño, entreabierta. */
function construirPuerta({ planta, bano }: HabitacionVisor, p: Puerta): THREE.Group {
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
      grupo.add(caja(COLOR.vidrioExterior, a + 0.05, 0.06, z0 + 0.01, anchoHoja - 0.1, p.alto - 0.12, 0.02, VIDRIO_EXTERIOR));
    } else if (p.pared === 'entrada') {
      grupo.add(caja(COLOR.maderaMedia, a, 0, planta.fondo + GROSOR_MURO / 2 - grosor / 2, anchoHoja, p.alto, grosor));
    } else {
      // Bisagra en la cara del baño, en el extremo que indican las medidas; la hoja gira hacia dentro
      const alNorte = p.bisagra !== 'hasta';
      const bisagra = new THREE.Group();
      bisagra.position.set(bano.x + bano.ancho, 0, alNorte ? p.desde : p.hasta);
      bisagra.add(caja(COLOR.maderaMedia, -grosor, 0, alNorte ? 0 : -anchoHoja, grosor, p.alto, anchoHoja));
      bisagra.rotation.y = (alNorte ? -1 : 1) * THREE.MathUtils.degToRad(p.abierta ?? 0);
      grupo.add(bisagra);
    }
  }
  return grupo;
}

/** Losa exterior delante de la puerta del balcón, con barandilla de forja negra. */
function construirBalcon(balcon: Balcon): THREE.Group {
  const grupo = new THREE.Group();
  const { desde, hasta, fondo, grosorLosa } = balcon;
  grupo.add(caja(COLOR.piedra, desde, -grosorLosa, -GROSOR_MURO - fondo, hasta - desde, grosorLosa, fondo));
  grupo.add(barandilla(balcon));
  return grupo;
}

/** Terraza: losa de piedra con juntas y la misma barandilla del balcón. Sus muebles van aparte. */
function construirTerraza(terraza: Terraza): THREE.Group {
  const grupo = new THREE.Group();
  const suelo = sueloExterior(terraza);
  grupo.add(caja(COLOR.piedra, suelo.x, -terraza.grosorLosa, suelo.z, suelo.ancho, terraza.grosorLosa, suelo.fondo));
  grupo.add(sueloEmbaldosado(suelo, LOSA_PIEDRA, COLOR.piedra, COLOR.juntaPiedra));
  grupo.add(barandilla(terraza));
  return grupo;
}

/** Barandilla de forja negra en el frente y los laterales de una losa exterior. */
function barandilla(losa: Balcon | Terraza): THREE.Group {
  const grupo = new THREE.Group();
  const { desde, hasta, fondo, altoBarandilla, separacionBarrotes } = losa;
  const zFrente = -GROSOR_MURO - fondo;
  const pasamanos = 0.04;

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

/**
 * Mirador: caja acristalada que sobresale de la fachada, con antepecho, marcos
 * blancos finos y un banco a todo el ancho. Su techo va aparte: solo en Recorrer.
 */
function construirMirador(mirador: Mirador): { caja: THREE.Group; techo: THREE.Mesh } {
  const grupo = new THREE.Group();
  const { desde, hasta, fondo, marco: m, antepecho, alto, vidriosFrente, banco } = mirador;
  const zMuro = -GROSOR_MURO;
  const zFrente = zMuro - fondo;
  const ancho = hasta - desde;
  const vidrio = 0.02;

  // Suelo de madera, como el de la habitación, sobre una base blanca
  grupo.add(caja(COLOR.madera, desde, -0.05, zFrente, ancho, 0.05, fondo));
  grupo.add(caja(COLOR.blanco, desde, -0.25, zFrente, ancho, 0.2, fondo));

  // Antepecho macizo: frente y laterales
  grupo.add(caja(COLOR.blanco, desde, 0, zFrente, ancho, antepecho, m));
  grupo.add(caja(COLOR.blanco, desde, 0, zFrente, m, antepecho, fondo));
  grupo.add(caja(COLOR.blanco, hasta - m, 0, zFrente, m, antepecho, fondo));

  // Marcos: travesaño sobre el antepecho y bajo el techo, en el frente y los laterales
  for (const y of [antepecho, alto - m]) {
    grupo.add(caja(COLOR.blanco, desde, y, zFrente, ancho, m, m));
    grupo.add(caja(COLOR.blanco, desde, y, zFrente, m, m, fondo));
    grupo.add(caja(COLOR.blanco, hasta - m, y, zFrente, m, m, fondo));
  }
  // Montantes: esquinas, divisiones del frente y encuentro con la fachada
  const yVidrio = antepecho + m;
  const altoVidrio = alto - m - yVidrio;
  for (let i = 0; i <= vidriosFrente; i++) {
    const x = desde + (i * (ancho - m)) / vidriosFrente;
    grupo.add(caja(COLOR.blanco, x, yVidrio, zFrente, m, altoVidrio, m));
  }
  for (const x of [desde, hasta - m]) grupo.add(caja(COLOR.blanco, x, yVidrio, zMuro - m, m, altoVidrio, m));

  // Vidrios
  grupo.add(
    caja(COLOR.vidrioExterior, desde + m, yVidrio, zFrente + (m - vidrio) / 2, ancho - 2 * m, altoVidrio, vidrio, VIDRIO_EXTERIOR),
  );
  for (const x of [desde, hasta - m]) {
    grupo.add(
      caja(COLOR.vidrioExterior, x + (m - vidrio) / 2, yVidrio, zFrente + m, vidrio, altoVidrio, fondo - 2 * m, VIDRIO_EXTERIOR),
    );
  }

  // Banco de madera con cojín crema, contra el frente
  const b = huellaBancoMirador(mirador);
  const cojin = 0.08;
  grupo.add(caja(COLOR.maderaMedia, b.x, 0, b.z, b.ancho, banco.alto - cojin, b.fondo));
  grupo.add(caja(COLOR.crema, b.x + 0.02, banco.alto - cojin, b.z, b.ancho - 0.04, cojin, b.fondo - 0.02));

  // Techo de la caja: como el de la habitación, sin sombra
  const techo = caja(COLOR.blanco, desde, alto, zFrente, ancho, 0.08, fondo);
  techo.castShadow = false;
  return { caja: grupo, techo };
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
    case 'sofa': {
      // Granate, con dos cojines en el asiento y brazos algo más oscuros
      const brazo = 0.16;
      const respaldo = 0.2;
      const asiento = largo - respaldo;
      const cojin = (ancho - 2 * brazo - 0.02) / 2;
      c(COLOR.granateOscuro, -L, 0.06, -W, largo, 0.26, ancho); // base
      for (const z0 of [-W + brazo, -W + brazo + cojin + 0.02]) c(COLOR.granate, -L + 0.02, 0.32, z0, asiento - 0.02, 0.12, cojin);
      c(COLOR.granate, L - respaldo, 0.32, -W + brazo, respaldo, m.alto - 0.32, ancho - 2 * brazo); // respaldo
      c(COLOR.granateOscuro, -L, 0.06, -W, largo, 0.6 - 0.06, brazo); // brazos
      c(COLOR.granateOscuro, -L, 0.06, W - brazo, largo, 0.6 - 0.06, brazo);
      patas(COLOR.negro, 0.04, 0.06);
      break;
    }
    case 'mesa-baja':
      c(COLOR.maderaOscura, -L, m.alto - 0.04, -W, largo, 0.04, ancho); // tablero
      patas(COLOR.maderaOscura, 0.04, m.alto - 0.04);
      c(COLOR.cremaOscuro, -0.12, m.alto, -0.2, 0.22, 0.03, 0.3); // libros
      break;
    case 'armario': {
      // Frente hacia la habitación (-x local): dos puertas con su junta y tiradores
      c(COLOR.maderaMedia, -L, 0, -W, largo, m.alto, ancho);
      c(COLOR.maderaOscura, -L - 0.005, 0.08, -0.005, 0.01, m.alto - 0.16, 0.01); // junta entre puertas
      for (const z0 of [-0.06, 0.04]) c(COLOR.negro, -L - 0.03, 0.95, z0, 0.03, 0.25, 0.02); // tiradores
      c(COLOR.maderaOscura, -L - 0.005, 0, -W, 0.01, 0.08, ancho); // zócalo
      break;
    }
    case 'tumbona': {
      // Estructura de madera, colchoneta crema y respaldo inclinado en el lado del respaldo
      const respaldo = 0.7;
      const yCama = 0.3;
      patas(COLOR.maderaMedia, 0.05, yCama - 0.04);
      c(COLOR.maderaMedia, -L, yCama - 0.04, -W, largo, 0.04, ancho); // bastidor
      c(COLOR.crema, -L + 0.02, yCama, -W + 0.02, largo - respaldo * 0.7 - 0.02, 0.06, ancho - 0.04); // colchoneta
      const inclinacion = THREE.MathUtils.degToRad(40);
      const respaldoMalla = caja(COLOR.crema, 0, 0, 0, respaldo, 0.06, ancho - 0.04);
      respaldoMalla.rotation.z = inclinacion;
      respaldoMalla.position.set(
        L - (Math.cos(inclinacion) * respaldo) / 2 - 0.02,
        yCama + (Math.sin(inclinacion) * respaldo) / 2,
        0,
      );
      local.add(respaldoMalla);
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
    case 'banera': {
      // Pegada a la pared por el lado largo (+x local): borde, fondo y grifo en un extremo
      const borde = 0.07;
      c(COLOR.blanco, -L, 0, -W, largo, 0.12, ancho); // base y fondo
      c(COLOR.blanco, -L, 0.12, -W, borde, m.alto - 0.12, ancho); // borde exterior
      c(COLOR.blanco, L - borde, 0.12, -W, borde, m.alto - 0.12, ancho); // borde de la pared
      c(COLOR.blanco, -L + borde, 0.12, -W, largo - 2 * borde, m.alto - 0.12, borde); // cabeceras
      c(COLOR.blanco, -L + borde, 0.12, W - borde, largo - 2 * borde, m.alto - 0.12, borde);
      c(COLOR.cremaOscuro, -L + borde, 0.12, -W + borde, largo - 2 * borde, 0.005, ancho - 2 * borde); // fondo
      local.add(cilindro(COLOR.negro, L - 0.04, m.alto, W - 0.2, 0.015, 0.18)); // grifo
      break;
    }
  }

  local.rotation.y = GIRO[lado];
  const grupo = new THREE.Group();
  grupo.name = m.id;
  grupo.add(local);
  grupo.position.set(m.huella.x + m.huella.ancho / 2, 0, m.huella.z + m.huella.fondo / 2);
  return grupo;
}
