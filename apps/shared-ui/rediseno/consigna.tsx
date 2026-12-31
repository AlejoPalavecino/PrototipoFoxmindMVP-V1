import { readableText } from '../../../src/core/domain/documents/resource-markdown.ts';

type Consigna = { titulo: string; cuerpo: string };

/** «1. Título\ntexto», separadas por un renglón: así guarda la actividad varias consignas. Null si el texto no viene numerado. */
export function leerConsignasGuardadas(texto: string): { intro: string; items: Consigna[] } | null {
  const partes = texto.trim().split(/\n{2,}(?=\d+\. )/u), intro = /^\d+\. /u.test(partes[0] ?? '') ? '' : partes.shift() ?? '';
  if (partes.length < 2 || partes.some((parte, i) => !parte.startsWith(`${i + 1}. `))) return null;
  return { intro, items: partes.map(parte => {
    const [primera = '', ...resto] = parte.replace(/^\d+\. /u, '').split('\n'), cuerpo = resto.join('\n').trim();
    return cuerpo ? { titulo: primera.trim(), cuerpo } : { titulo: '', cuerpo: primera.trim() };
  }) };
}

/** La consigna de una actividad para leer: numerada si trae varias, corrida si es un solo texto. Nunca muestra símbolos de formato. */
export function ConsignaLegible({ texto, clase = '' }: { texto: string; clase?: string }) {
  const limpio = readableText(texto), leida = leerConsignasGuardadas(limpio), clases = `${clase} fmr-multilinea`.trim();
  if (!leida) return <p className={clases} data-leer="">{limpio}</p>;
  return <div className={`fmr-consignas ${clase}`.trim()} data-leer="">
    {leida.intro && <p className="fmr-multilinea">{leida.intro}</p>}
    <ol>{leida.items.map(({ titulo, cuerpo }, i) => <li key={i}>{titulo && <strong>{titulo}</strong>}<p className="fmr-multilinea">{cuerpo}</p></li>)}</ol>
  </div>;
}
