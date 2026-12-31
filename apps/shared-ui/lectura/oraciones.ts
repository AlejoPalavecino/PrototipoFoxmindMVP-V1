// «Escuchar» (etapa 3 de la issue #235) lee de a una oración: así el resaltado no depende de eventos que no todos los
// navegadores mandan, y pausar o cambiar la velocidad retoma desde el comienzo de la oración que sonaba.

/** Más largo que esto se corta en una coma o en un espacio: algunas voces no terminan un texto muy largo. */
export const LARGO_MAXIMO = 280;
// El punto de una abreviatura o de una inicial no cierra la oración.
const ABREVIATURA = /(?:^|[\s(«"])(?:sr|sra|srta|dr|dra|prof|lic|ing|arq|art|págs?|cap|núm|fig|vol|ej|aprox)\.\s*$/iu, INICIAL = /(?:^|[\s(«".])\p{Lu}\.\s*$/u;
const FIN = /[.!?…]+[)»"”’]*\s+/gu;
type Tramo = [desde: number, hasta: number];

function cortes(texto: string): Tramo[] {
  if (typeof Intl.Segmenter === 'function')
    return [...new Intl.Segmenter('es', { granularity: 'sentence' }).segment(texto)].map(({ index, segment }) => [index, index + segment.length]);
  const fines = [...texto.matchAll(FIN)].map(hallado => hallado.index + hallado[0].length).filter(fin => fin < texto.length);
  return [...fines, texto.length].map((fin, i) => [i ? fines[i - 1]! : 0, fin]);
}

function acortar(texto: string, [desde, hasta]: Tramo): Tramo[] {
  const tramos: Tramo[] = [];
  while (hasta - desde > LARGO_MAXIMO) {
    const parte = texto.slice(desde, desde + LARGO_MAXIMO), pausa = Math.max(...[', ', '; ', ': '].map(signo => parte.lastIndexOf(signo)));
    const corte = pausa > LARGO_MAXIMO / 3 ? pausa + 1 : parte.lastIndexOf(' ') > 0 ? parte.lastIndexOf(' ') : LARGO_MAXIMO;
    tramos.push([desde, desde + corte]);
    desde += corte;
  }
  return [...tramos, [desde, hasta]];
}

/** Dónde empieza y dónde termina cada oración, sin los espacios de los bordes. Lo que no tiene letras ni números no se lee. */
export function partirOraciones(texto: string): Tramo[] {
  const unidas: Tramo[] = [];
  for (const [desde, hasta] of cortes(texto)) {
    const previa = unidas.at(-1);
    if (previa && [ABREVIATURA, INICIAL].some(punto => punto.test(texto.slice(...previa)))) previa[1] = hasta; else unidas.push([desde, hasta]);
  }
  return unidas.flatMap(tramo => acortar(texto, tramo)).map(([desde, hasta]): Tramo => {
    const parte = texto.slice(desde, hasta);
    return [desde + (parte.length - parte.trimStart().length), hasta - (parte.length - parte.trimEnd().length)];
  }).filter(([desde, hasta]) => /[\p{L}\p{N}]/u.test(texto.slice(desde, hasta)));
}

/** Lo que dice la voz: sin signos de formato ni dibujos. Una raya para completar se nombra, porque en silencio no se entiende. */
export function paraDecir(texto: string): string {
  return texto.replace(/_{2,}/gu, ' espacio en blanco ').replace(/[*#`|•▪◦]+(?!\d)/gu, ' ').replace(/\s+[·→—–]\s+/gu, ', ')
    .replace(/\p{Extended_Pictographic}\uFE0F?/gu, ' ').replace(/\s+/gu, ' ').replace(/ ([,.;:])/gu, '$1').trim();
}
