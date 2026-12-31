import { Fragment, isValidElement, type ReactNode } from 'react';
import {
  documentInk, isResourceFence, isResourceSpacing, isResourceTableRule, resourceInlineRuns, resourceTableRow, unfinishedMarkdown, withoutResourceQuote,
} from '../../src/core/domain/documents/resource-markdown.ts';
import styles from './markdown.module.css';

// Deliberately small Markdown vocabulary: React escapes every model-provided string.
// Links and images become labels; no model-controlled navigation or raw HTML.
function inline(value: string): ReactNode[] {
  const partes = value.split(/<br\s*\/?>/iu);
  if (partes.length > 1) return partes.map((parte, i) => <Fragment key={i}>{i > 0 && <br/>}{inline(parte)}</Fragment>);
  return resourceInlineRuns(value.replace(/_{25,}/gu, '_'.repeat(24))).map(({text, style, color}, i) => {
    if (color) {
      const Tag = style === 'bold' ? 'strong' : style === 'italic' ? 'em' : style === 'code' ? 'code' : 'span';
      return <Tag key={i} style={{ color: documentInk[color] }}>{text}</Tag>;
    }
    if (style === 'bold') return <strong key={i}>{text}</strong>;
    if (style === 'italic') return <em key={i}>{text}</em>;
    if (style === 'code') return <code key={i}>{text}</code>;
    return <Fragment key={i}>{text}</Fragment>;
  });
}
/** Una línea con su negrita o su cursiva, sin bloque propio: enunciados, opciones, títulos. */
export function FoxyLinea({ texto }: { texto: string }) { return <>{inline(texto)}</>; }

const divider = /^ {0,3}-{3,}[ \t]*$/u, titulo = /^(#{1,6})\s+(.+)$/u;
const renglon = /^\s*_{12,}\s*$/u;
const item = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/u;
type Item = { texto: string; sangria: number; numero: number | null };

/** Los renglones seguidos de una lista, con sus sublistas según la sangría y la numeración que trae el texto. */
function lista(items: Item[], key: number | string): ReactNode {
  const base = items[0]!.sangria, ordenada = items[0]!.numero !== null, hijos: { propio: Item; dentro: Item[] }[] = [];
  let i = 0;
  for (; i < items.length; i++) {
    const actual = items[i]!;
    if (hijos.length && actual.sangria > base + 1) { hijos.at(-1)!.dentro.push(actual); continue; }
    // «1. a» seguido de «- b» sin sangría es el detalle del punto 1, no otra lista.
    if (ordenada && actual.numero === null) { hijos.at(-1)!.dentro.push(actual); continue; }
    if (!ordenada && actual.numero !== null) break;
    hijos.push({ propio: actual, dentro: [] });
  }
  const puntos = hijos.map(({ propio, dentro }, n) => <li key={n}>{inline(propio.texto)}{dentro.length ? lista(dentro, 'd') : null}</li>);
  const hecha = ordenada ? <ol key={key} start={items[0]!.numero! > 1 ? items[0]!.numero! : undefined}>{puntos}</ol> : <ul key={key}>{puntos}</ul>;
  return i < items.length ? <Fragment key={`${key}+`}>{hecha}{lista(items.slice(i), 'r')}</Fragment> : hecha;
}

function tabla(filas: string[][], conCabecera: boolean, key: number): ReactNode {
  const [cabecera, ...resto] = conCabecera ? filas : [null, ...filas];
  const nombre = cabecera ? `Tabla: ${cabecera.map(celda => celda.replace(/[*_`]/g, '')).join(', ')}` : 'Tabla';
  // Una tabla ancha se desplaza de costado: la caja recibe el foco para poder hacerlo con las flechas.
  return <div key={key} className={styles.tabla} role="region" aria-label={nombre} tabIndex={0}><table>
    {cabecera && <thead><tr>{cabecera.map((celda, i) => <th key={i} scope="col">{inline(celda)}</th>)}</tr></thead>}
    <tbody>{resto.map((fila, f) => <tr key={f}>{fila!.map((celda, i) => <td key={i}>{inline(celda)}</td>)}</tr>)}</tbody>
  </table></div>;
}

export function FoxyMarkdown({ markdown, editorial = false, parcial = false }: {
  markdown: string; editorial?: boolean;
  /** El texto todavía se está escribiendo: la última línea puede tener una marca sin cerrar. */
  parcial?: boolean;
}) {
  const lines = (parcial ? unfinishedMarkdown(markdown) : markdown).replace(/\r\n?/gu, '\n').split('\n'), blocks: ReactNode[] = [];
  const esCita = (line: string) => withoutResourceQuote(line) !== line;
  const corta = (line: string) => !line.trim() || divider.test(line) || titulo.test(line) || item.test(line) || isResourceFence(line) || isResourceSpacing(line) || renglon.test(line)
    || !!resourceTableRow(line) || esCita(line);
  for (let i = 0; i < lines.length;) {
    const line = lines[i]!, start = i;
    if (!line.trim() || isResourceFence(line)) { i++; continue; }
    if (isResourceSpacing(line)) { blocks.push(<div key={i} className={styles.espacio} aria-hidden="true"/>); i++; continue; }
    if (renglon.test(line)) { blocks.push(<div key={i} className={styles.renglon} aria-hidden="true"/>); i++; continue; }
    if (divider.test(line)) {
      if (!editorial) blocks.push(<hr key={i}/>);
      i++;
      continue;
    }
    const heading = titulo.exec(line);
    if (heading) { blocks.push(heading[1]!.length <= 2 ? <h3 key={i}>{inline(heading[2]!)}</h3> : <h4 key={i}>{inline(heading[2]!)}</h4>); i++; continue; }
    if (esCita(line)) {
      const cita: string[] = [];
      while (i < lines.length && esCita(lines[i]!)) cita.push(withoutResourceQuote(lines[i++]!));
      blocks.push(<blockquote key={start}><FoxyMarkdown markdown={cita.join('\n')}/></blockquote>); continue;
    }
    if (resourceTableRow(line)) {
      const filas: string[][] = [], conCabecera = isResourceTableRule(lines[i + 1] ?? '');
      for (; i < lines.length && resourceTableRow(lines[i]!); i++) if (!isResourceTableRule(lines[i]!)) filas.push(resourceTableRow(lines[i]!)!);
      if (filas.length) blocks.push(tabla(filas, conCabecera, start));
      continue;
    }
    if (item.test(line)) {
      const items: Item[] = [];
      for (; i < lines.length; i++) {
        const hallado = item.exec(lines[i]!);
        if (hallado) {
          items.push({ texto: hallado[3]!, sangria: hallado[1]!.replaceAll('\t', '    ').length, numero: /^\d/u.test(hallado[2]!) ? Number.parseInt(hallado[2]!, 10) : null });
          continue;
        }
        // Un renglón vacío no corta la lista si después sigue; un renglón con sangría continúa el punto anterior.
        if (!lines[i]!.trim() && item.test(lines[i + 1] ?? '')) continue;
        if (lines[i]!.trim() && /^\s{2,}/u.test(lines[i]!) && !corta(lines[i]!)) { items.at(-1)!.texto += '\n' + lines[i]!.trim(); continue; }
        break;
      }
      blocks.push(lista(items, start)); continue;
    }
    const paragraph: string[] = [lines[i++]!];
    while (i < lines.length && !corta(lines[i]!)) paragraph.push(lines[i++]!);
    blocks.push(<p key={start}>{inline(paragraph.join('\n'))}</p>);
  }
  // Una raya al final no separa nada.
  const ultimo = blocks.at(-1);
  if (isValidElement(ultimo) && ultimo.type === 'hr') blocks.pop();
  if (!editorial) return <div className={`${styles.markdown} fmr-md`} data-leer="">{blocks}</div>;
  const headingTag = blocks.some(block => block && typeof block === 'object' && 'type' in block && block.type === 'h3')
    ? 'h3' : 'h4';
  const sections: ReactNode[][] = [[]];
  blocks.forEach(block => {
    if (block && typeof block === 'object' && 'type' in block && block.type === headingTag) sections.push([]);
    sections.at(-1)!.push(block);
  });
  return <div className={`${styles.markdown} ${styles.editorial}`} data-leer="">
    {sections[0]}
    {sections.slice(1).map((section, index) => <section key={index}>{section}</section>)}
  </div>;
}
