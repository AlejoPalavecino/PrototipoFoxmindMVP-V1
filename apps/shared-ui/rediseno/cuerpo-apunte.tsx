import type { ReactNode } from 'react';
import { foxMindBlockLabels, isFoxMindMarkdown, markdownToFoxMindDocument, type FoxMindBlock } from '../../../src/core/domain/documents/foxmind-document.ts';
import { readableSource } from '../../../src/core/domain/documents/resource-markdown.ts';
import { FoxmindIcon } from '../FoxmindIcon';
import type { IconKey } from '../foxmind-assets';
import { FoxyMarkdown } from '../markdown';
import { seccionesMarkdown } from '../secciones-markdown.ts';

// Cuerpo de un apunte dentro de la tarjeta de resultado (.ap-* de design/foxmind-rediseno/css/flujos.css).
// Lo usan Foxy docente y Mi estudio. Lee el mismo Markdown guardado: no cambia lo que se pide ni lo que se guarda.

type TipoBloque = Exclude<FoxMindBlock['type'], 'paragraph' | 'list'>;
const iconos: Readonly<Record<TipoBloque | 'ruta', IconKey>> = {
  key: 'lightbulb', definition: 'book', example: 'pencil', warning: 'warning', connection: 'link', check: 'check', source: 'file-text', ruta: 'route',
};

function Ficha({ tipo, rotulo, children }: { tipo?: TipoBloque | 'ruta'; rotulo: string; children: ReactNode }) {
  return <section className="fmr-apunte-bloque" data-bloque={tipo}>
    <h4>{tipo && <FoxmindIcon name={iconos[tipo]} />}{rotulo}</h4><div>{children}</div>
  </section>;
}

function Bloque({ bloque }: { bloque: FoxMindBlock }) {
  if (bloque.type === 'paragraph') return <FoxyMarkdown markdown={bloque.text} />;
  if (bloque.type === 'list') return <FoxyMarkdown markdown={bloque.items.map((item, i) => `${bloque.ordered ? `${i + 1}.` : '-'} ${item}`).join('\n')} />;
  if (bloque.type === 'check') return <Ficha tipo="check" rotulo={foxMindBlockLabels.check}>
    <FoxyMarkdown markdown={bloque.question} /><details><summary>Ver respuesta</summary><FoxyMarkdown markdown={bloque.answer} /></details>
  </Ficha>;
  return <Ficha tipo={bloque.type} rotulo={foxMindBlockLabels[bloque.type]}>
    <FoxyMarkdown markdown={bloque.type === 'definition' ? `**${bloque.term}.** ${bloque.text}` : bloque.text} />
  </Ficha>;
}

/** Apunte, material, resumen, repaso o explicación en bloques; un texto sin títulos se lee corrido. */
export function CuerpoApunte({ markdown }: { markdown: string }) {
  if (isFoxMindMarkdown(markdown)) {
    const apunte = markdownToFoxMindDocument('', markdown);
    return <div className="fmr-apunte">
      {apunte.dek && <div className="fmr-apunte-bajada"><FoxyMarkdown markdown={apunte.dek} /></div>}
      {apunte.objectives.length > 0 && <Ficha tipo="ruta" rotulo="Tu ruta"><FoxyMarkdown markdown={apunte.objectives.map(item => `- ${item}`).join('\n')} /></Ficha>}
      {apunte.sections.map((seccion, i) => <section key={i} className="fmr-apunte-seccion">
        {seccion.heading && <h4>{seccion.heading}</h4>}
        {seccion.blocks.map((bloque, j) => <Bloque key={j} bloque={bloque} />)}
        {seccion.notes.map((nota, j) => <FoxyMarkdown key={`n${j}`} markdown={`**${nota.term}:** ${nota.text}`} />)}
      </section>)}
      {apunte.checks.map((check, i) => <Bloque key={`c${i}`} bloque={{ type: 'check', ...check }} />)}
      {apunte.sources.length > 0 && <Ficha tipo="source" rotulo="Fuentes"><FoxyMarkdown markdown={apunte.sources.map(item => `- ${readableSource(item)}`).join('\n')} /></Ficha>}
    </div>;
  }
  const partes = seccionesMarkdown(markdown);
  if (!partes.some(parte => parte.heading)) return <FoxyMarkdown markdown={markdown} />;
  return <div className="fmr-apunte">
    {partes.map((parte, i) => parte.heading ? <Ficha key={i} rotulo={parte.heading}>{parte.body && <FoxyMarkdown markdown={parte.body} />}</Ficha>
      : parte.body ? <FoxyMarkdown key={i} markdown={parte.body} /> : null)}
  </div>;
}
