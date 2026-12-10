export interface Foto {
  /** Nombre de la foto en public/fotos/, sin ancho ni extensión: «balcon-1». Ver npm run fotos. */
  archivo: string;
  /** Qué se ve en la foto, en español. */
  alt: string;
  /** object-position del encuadre, si al recortar en 4:5 o 1:1 se pierde lo importante. Por defecto, centrado. */
  encuadre?: string;
}

export interface Habitacion {
  id: string;
  nombre: string;
  metros: number;
  capacidad: number;
  /** Precio de ejemplo, en euros. */
  precioNoche: number;
  /** Si tiene visor 3D (Balcón y Mirador); sus medidas, en src/visor/habitaciones/. */
  visor3d?: boolean;
  descripcion: string;
  /** Galería de la habitación, en 4:5. La primera es la que se ve al abrir la pestaña. */
  fotos: Foto[];
}

/**
 * Noches ocupadas, contadas desde hoy (0 = hoy). Ambos extremos incluidos:
 * { desde: 3, hasta: 5 } ocupa las noches de dentro de 3, 4 y 5 días.
 * Así la demo no caduca.
 */
export interface RangoOcupado {
  desde: number;
  hasta: number;
}

/** Ocupación de ejemplo por id de habitación. */
export type Ocupacion = Record<string, RangoOcupado[]>;

export interface Servicio {
  nombre: string;
  texto: string;
  foto: Foto;
}

/** [latitud, longitud] */
export type Coordenadas = [number, number];

export interface Sitio {
  nombre: string;
  coordenadas: Coordenadas;
}

export interface Pregunta {
  pregunta: string;
  respuesta: string;
}
