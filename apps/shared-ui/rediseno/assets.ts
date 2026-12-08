// Escenas clay de Foxy del rediseño, copiadas sin cambios de design/foxmind-rediseno/assets/img/.
// Cada una declara su tamaño para reservar el lugar antes de cargar.
export type RediseñoFoxyKey = 'celu' | 'exito' | 'libros' | 'pensando' | 'pizarron' | 'puf' | 'sillon' | 'warm';
export type RediseñoAsset = { src: string; width: number; height: number };

export const rediseñoFoxy: Record<RediseñoFoxyKey, RediseñoAsset> = {
  celu: { src: '/rediseno/foxy-celu.webp', width: 464, height: 560 },
  exito: { src: '/rediseno/foxy-exito.webp', width: 560, height: 560 },
  libros: { src: '/rediseno/foxy-libros.webp', width: 411, height: 560 },
  pensando: { src: '/rediseno/foxy-pensando.webp', width: 400, height: 560 },
  pizarron: { src: '/rediseno/foxy-pizarron.webp', width: 560, height: 468 },
  puf: { src: '/rediseno/foxy-puf.webp', width: 560, height: 553 },
  sillon: { src: '/rediseno/foxy-sillon.webp', width: 475, height: 560 },
  warm: { src: '/rediseno/foxy-warm.webp', width: 560, height: 560 },
};

// Escenas de fondo de las bandas de bienvenida, copiadas sin cambios de la maqueta.
export const rediseñoEscenas = {
  inicioDocente: { src: '/rediseno/inicio-docente-1200.webp', width: 1179, height: 500 },
  inicioEstudiante: { src: '/rediseno/inicio-estudiante-1200.webp', width: 1179, height: 500 },
} satisfies Record<string, RediseñoAsset>;

// Clase que activa la capa del rediseño. La pantalla migrada la pone en su raíz.
export const rediseñoScope = 'fmr';
