import type { StudyDetail, StudySource } from '../model/study-contracts.ts';

/** Un material que Foxy puede leer. Sin `temas`, sirve para toda la carpeta (los del aula, los adjuntos y el programa). */
export type FuenteEstudio = { id: string; titulo: string; detalle: string; temas?: readonly string[]; ilegible?: boolean };
/** Lo máximo que se lee en un pedido: es el tope de la API. */
export const maximoFuentes = 20;

const tipos: Readonly<Record<string, string>> = { pdf: 'PDF', doc: 'Word', docx: 'Word', ppt: 'PowerPoint', pptx: 'PowerPoint' };
const tipoDe = (nombre: string, extension?: string) => tipos[(extension ?? nombre.split('.').at(-1) ?? '').replace('.', '').toLowerCase()] ?? 'Archivo';
const origen = (fuente: StudySource) => (fuente.kind === 'PLAN' ? 'El programa de la carpeta' : fuente.origin === 'CLASSROOM' ? 'De tu aula' : 'Lo subiste vos');

/** Los materiales de la carpeta y lo adjunto en la conversación, una sola vez cada uno. */
export function fuentesEstudio(detail: Pick<StudyDetail, 'sources'> & { folder: Pick<StudyDetail['folder'], 'materials'> },
  adjuntos: readonly { id: string; name: string }[]): FuenteEstudio[] {
  const deCarpeta = detail.sources.filter(fuente => fuente.available).map((fuente): FuenteEstudio => {
    const temas = detail.folder.materials?.find(material => material.id === fuente.id)?.topicIds;
    const ilegible = fuente.readable === false;
    return { id: fuente.id, titulo: fuente.title, detalle: ilegible ? 'Foxy no puede leer este archivo' : `${tipoDe(fuente.title, fuente.extension)}. ${origen(fuente)}`,
      ...(temas?.length ? { temas } : {}), ...(ilegible ? { ilegible } : {}) };
  });
  return [...adjuntos.filter(adjunto => !deCarpeta.some(fuente => fuente.id === adjunto.id))
    .map(adjunto => ({ id: adjunto.id, titulo: adjunto.name, detalle: `${tipoDe(adjunto.name)}. Adjunto de esta conversación` })), ...deCarpeta];
}

export const esDelTema = (fuente: FuenteEstudio, temas: readonly string[]) => !fuente.temas || fuente.temas.some(tema => temas.includes(tema));

/** Entran los materiales de los temas elegidos, menos los que se sacaron y más los que se sumaron. */
export function fuentesElegidas(fuentes: readonly FuenteEstudio[], temas: readonly string[], cambios: Readonly<Record<string, boolean>>): string[] {
  return fuentes.filter(fuente => !fuente.ilegible && (cambios[fuente.id] ?? esDelTema(fuente, temas))).slice(0, maximoFuentes).map(fuente => fuente.id);
}
/** Las fuentes de un pedido anterior, para volver a prepararlo igual. Las que ya no están se dejan afuera. */
export const cambiosDelPedido = (fuentes: readonly FuenteEstudio[], sourceIds?: readonly string[]): Record<string, boolean> =>
  (sourceIds ? Object.fromEntries(fuentes.map(fuente => [fuente.id, sourceIds.includes(fuente.id)])) : {});
