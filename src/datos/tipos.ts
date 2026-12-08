export interface Foto {
  /** Ruta prevista de la foto real. Mientras no exista, se muestra un hueco. */
  archivo: string;
  /** Texto corto del hueco: «Foto: …». */
  etiqueta: string;
  alt: string;
}

export interface Habitacion {
  id: string;
  nombre: string;
  metros: number;
  capacidad: number;
  /** Precio de ejemplo, en euros. */
  precioNoche: number;
  descripcion: string;
  fotos: {
    /** Proporción 4:5. */
    principal: Foto;
    /** Proporción 3:2. */
    galeria: Foto[];
  };
}

export interface Servicio {
  nombre: string;
  texto: string;
  foto: Foto;
}

export interface Sitio {
  nombre: string;
  minutosAPie: number;
}

export interface Pregunta {
  pregunta: string;
  respuesta: string;
}
