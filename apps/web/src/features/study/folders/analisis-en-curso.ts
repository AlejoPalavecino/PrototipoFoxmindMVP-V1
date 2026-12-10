import { useSyncExternalStore } from 'react';

/**
 * Análisis del programa en segundo plano (11e.2, ES-10). El asistente registra acá el análisis de Foxy de un borrador;
 * si el estudiante vuelve a Mi estudio, la petición sigue y la colección muestra su estado. Vive mientras la página
 * esté abierta: no es una cola del servidor. El servidor guarda el resultado en el borrador igual que antes.
 */
export type EstadoAnalisis = 'analizando' | 'listo' | 'fallo';
const estados = new Map<string, EstadoAnalisis>();
const oyentes = new Set<() => void>();
const alTerminar = new Set<() => void>();
let foto: ReadonlyMap<string, EstadoAnalisis> = new Map();

function avisar() {
  foto = new Map(estados);
  for (const oyente of oyentes) oyente();
}

/** Sigue un análisis: queda «analizando» hasta que la promesa termina, y después «listo» o «fallo». */
export function seguirAnalisis<T>(carpetaId: string, analisis: Promise<T>): Promise<T> {
  estados.set(carpetaId, 'analizando');
  avisar();
  analisis.then(() => estados.set(carpetaId, 'listo'), () => estados.set(carpetaId, 'fallo')).finally(() => {
    avisar();
    for (const oyente of alTerminar) oyente();
  });
  return analisis;
}

/** La colección ya mostró el resultado: se olvida el estado de esa carpeta. */
export function olvidarAnalisis(carpetaId: string) {
  if (estados.delete(carpetaId)) avisar();
}

/** Avisa cada vez que un análisis termina, bien o mal. Devuelve cómo dejar de escuchar. */
export function alTerminarAnalisis(oyente: () => void): () => void {
  alTerminar.add(oyente);
  return () => { alTerminar.delete(oyente); };
}

const suscribir = (oyente: () => void) => { oyentes.add(oyente); return () => { oyentes.delete(oyente); }; };
const leer = () => foto;
export function useAnalisisEnCurso(): ReadonlyMap<string, EstadoAnalisis> {
  return useSyncExternalStore(suscribir, leer, leer);
}
