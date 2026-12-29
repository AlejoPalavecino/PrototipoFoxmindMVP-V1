import { Fragment, type CSSProperties } from 'react';
import {
  foxMindBlockLabels, foxMindInlineRuns, foxMindReadingMinutes,
  type FoxMindBlock, type FoxMindDocument, type FoxMindDocumentMeta,
} from '../../../src/core/domain/documents/foxmind-document.ts';
import { readableSource } from '../../../src/core/domain/documents/resource-markdown.ts';
import { FoxmindIcon } from '../FoxmindIcon';
import type { IconKey } from '../foxmind-assets';

/**
 * Lector del formato FoxMind (F0) con el diseño de la maqueta (.ap, .ap-b y .ap-ruta): la etiqueta de cada bloque va al costado.
 * Toma la estructura validada; nunca muestra HTML generado. Estilos en documentos.css.
 */
function Inline({ text }: { text: string }) {
  return <>{foxMindInlineRuns(text).map((run, index) => run.style === 'term'
    ? <dfn key={index}>{run.text}</dfn>
    : run.style === 'italic' ? <em key={index}>{run.text}</em> : <Fragment key={index}>{run.text}</Fragment>)}</>;
}

function Paragraphs({ text }: { text: string }) {
  return <>{text.split(/\n{2,}/u).map((part, index) => <p key={index}><Inline text={part}/></p>)}</>;
}

const icons: Readonly<Record<Exclude<FoxMindBlock['type'], 'paragraph' | 'list'>, IconKey>> = {
  key: 'lightbulb', definition: 'book', example: 'edit', warning: 'warning', connection: 'link', check: 'check', source: 'file',
};

function Respuesta({ text }: { text: string }) {
  return <details><summary>Ver respuesta</summary><Paragraphs text={text}/></details>;
}

function Block({ block }: { block: FoxMindBlock }) {
  if (block.type === 'paragraph') return <Paragraphs text={block.text}/>;
  if (block.type === 'list') {
    const List = block.ordered ? 'ol' : 'ul';
    return <List className="fmr-ap-lista">{block.items.map((item, index) => <li key={index}><Inline text={item}/></li>)}</List>;
  }
  const label = block.type === 'definition' ? `${foxMindBlockLabels.definition} · ${block.term}` : foxMindBlockLabels[block.type];
  return <aside className={`fmr-ap-bloque fmr-ap-${block.type}`} aria-label={label}>
    <p className="fmr-ap-rotulo"><FoxmindIcon name={icons[block.type]}/><span>{label}</span></p>
    <div>
      {block.type === 'check' ? <><p><Inline text={block.question}/></p><Respuesta text={block.answer}/></> : <Paragraphs text={block.text}/>}
    </div>
  </aside>;
}

export function FoxMindDocumentReader({ document, meta }: { document: FoxMindDocument; meta: FoxMindDocumentMeta }) {
  const subject = meta.subjectColor && /^#[0-9a-f]{6}$/iu.test(meta.subjectColor) ? meta.subjectColor : undefined;
  const facts: [string, string][] = [];
  if (meta.preparedFor) facts.push(['Preparado para', meta.preparedFor]);
  if (meta.date) facts.push(['Fecha', meta.date]);
  if (meta.level) facts.push(['Nivel', meta.level]);
  facts.push(['Lectura', `${foxMindReadingMinutes(document)} min`]);
  return <article className="fmr-ap" style={subject ? { '--fmr-ap-materia': subject } as CSSProperties : undefined} lang="es">
    <header className="fmr-ap-cabeza">
      <p className="fmr-ap-ubicacion">
        <b>{meta.kindLabel}{meta.serial ? ` · ${meta.serial}` : null}</b>
        {meta.trail.map((step, index) => <Fragment key={index}>
          {index ? <FoxmindIcon name="chevron-right"/> : null}<span className={index ? undefined : 'fmr-ap-materia'}>{step}</span>
        </Fragment>)}
      </p>
      <h1><Inline text={document.title}/></h1>
      {document.dek && <p className="fmr-ap-bajada"><Inline text={document.dek}/></p>}
      <dl className="fmr-ap-datos">{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
    </header>
    {document.objectives.length ? <section className="fmr-ap-bloque fmr-ap-ruta" aria-label="Tu ruta">
      <h2 className="fmr-ap-rotulo"><FoxmindIcon name="route"/><span>Tu ruta</span></h2>
      <div>
        <p>Al terminar vas a poder:</p>
        <ul>{document.objectives.map((objective, index) => <li key={index}><Inline text={objective}/></li>)}</ul>
        {document.checks.length ? <p className="fmr-ap-nota-ruta">{document.checks.length} {document.checks.length === 1 ? 'pregunta' : 'preguntas'} para comprobar al final</p> : null}
      </div>
    </section> : null}
    {document.sections.map((section, index) => <section key={index} className="fmr-ap-seccion">
      {section.heading && <h2>{index + 1}. <Inline text={section.heading}/></h2>}
      {section.blocks.map((block, at) => <Block key={at} block={block}/>)}
      {section.notes.length ? <dl className="fmr-ap-margen">{section.notes.map((note, at) => <div key={at}><dt>{note.term}</dt><dd>{note.text}</dd></div>)}</dl> : null}
    </section>)}
    {document.checks.length ? <section className="fmr-ap-bloque fmr-ap-check" aria-label="Para comprobar">
      <h2 className="fmr-ap-rotulo"><FoxmindIcon name="check"/><span>Para comprobar</span></h2>
      <ol>{document.checks.map((check, index) => <li key={index}><Inline text={check.question}/><Respuesta text={check.answer}/></li>)}</ol>
    </section> : null}
    {document.sources.length ? <section className="fmr-ap-bloque fmr-ap-source" aria-label="Fuentes">
      <h2 className="fmr-ap-rotulo"><FoxmindIcon name="file"/><span>Fuentes</span></h2>
      <ol>{document.sources.map((source, index) => <li key={index}><Inline text={readableSource(source)}/></li>)}</ol>
    </section> : null}
  </article>;
}
