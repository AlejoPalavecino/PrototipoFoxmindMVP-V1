import { Fragment, type CSSProperties, type ReactNode } from 'react';
import {
  foxMindBlockLabels, foxMindInlineRuns, foxMindReadingMinutes,
  type FoxMindBlock, type FoxMindDocument, type FoxMindDocumentMeta,
} from '../../src/core/domain/documents/foxmind-document.ts';
import styles from './foxmind-document.module.css';

/**
 * Lector del formato FoxMind (F0). Toma la estructura validada y la compone con
 * componentes propios; nunca muestra HTML generado. La referencia visual es
 * design/documentos-foxmind/index.html.
 */

function Inline({ text }: { text: string }) {
  return <>{foxMindInlineRuns(text).map((run, index) => run.style === 'term'
    ? <dfn key={index}>{run.text}</dfn>
    : run.style === 'italic' ? <em key={index}>{run.text}</em> : <Fragment key={index}>{run.text}</Fragment>)}</>;
}

function Paragraphs({ text }: { text: string }) {
  return <>{text.split(/\n{2,}/u).map((part, index) => <p key={index}><Inline text={part}/></p>)}</>;
}

const icons: Readonly<Record<Exclude<FoxMindBlock['type'], 'paragraph' | 'list'>, ReactNode>> = {
  key: <path d="M12 3a6 6 0 0 0-3.5 10.9V17h7v-3.1A6 6 0 0 0 12 3ZM9.5 20.5h5"/>,
  definition: <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Zm0 13a3 3 0 0 1 3-3h11"/>,
  example: <><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 10h8M8 14h5"/></>,
  warning: <path d="M12 4 2.8 19.5h18.4L12 4ZM12 10v4M12 17.2v.1"/>,
  connection: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>,
  check: <path d="M9 11.5 11.5 14 16 9M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z"/>,
  source: <path d="M7 4h10v16l-5-3-5 3V4Z"/>,
};

function Block({ block }: { block: FoxMindBlock }) {
  if (block.type === 'paragraph') return <Paragraphs text={block.text}/>;
  if (block.type === 'list') {
    const List = block.ordered ? 'ol' : 'ul';
    return <List className={styles.list}>{block.items.map((item, index) => <li key={index}><Inline text={item}/></li>)}</List>;
  }
  const label = block.type === 'definition' ? `${foxMindBlockLabels.definition} · ${block.term}` : foxMindBlockLabels[block.type];
  return <aside className={`${styles.block} ${styles[`k-${block.type}`]}`} aria-label={label}>
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{icons[block.type]}</svg>
    <div>
      <p className={styles.label}>{label}</p>
      {block.type === 'check'
        ? <><p><Inline text={block.question}/></p><details><summary>Ver respuesta</summary><Paragraphs text={block.answer}/></details></>
        : <Paragraphs text={block.text}/>}
    </div>
  </aside>;
}

export function FoxMindDocumentReader({ document, meta }: { document: FoxMindDocument; meta: FoxMindDocumentMeta }) {
  const minutes = foxMindReadingMinutes(document);
  const subject = meta.subjectColor && /^#[0-9a-f]{6}$/iu.test(meta.subjectColor) ? meta.subjectColor : undefined;
  const facts: [string, string][] = [];
  if (meta.preparedFor) facts.push(['Preparado para', meta.preparedFor]);
  if (meta.date) facts.push(['Fecha', meta.date]);
  if (meta.level) facts.push(['Nivel', meta.level]);
  facts.push(['Lectura', `${minutes} min`]);
  return <article className={styles.sheet} style={subject ? { '--subject': subject } as CSSProperties : undefined} lang="es">
    <div className={styles.band} aria-hidden="true"/>
    <div className={styles.masthead}>
      <span className={styles.brand}><img src="/foxmind/logo.webp" alt=""/>FoxMind</span>
      <span className={styles.docId}>{meta.kindLabel}{meta.serial ? <span> · {meta.serial}</span> : null}</span>
    </div>
    <header className={styles.head}>
      {meta.trail.length ? <p className={styles.trail}>{meta.trail.map((step, index) => <Fragment key={index}>
        {index ? <span className={styles.sep} aria-hidden="true">›</span> : null}
        <span className={index ? undefined : styles.subject}>{step}</span>
      </Fragment>)}</p> : null}
      <h1><Inline text={document.title}/></h1>
      {document.dek && <p className={styles.dek}><Inline text={document.dek}/></p>}
      <dl className={styles.meta}>{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
    </header>
    {document.objectives.length ? <section className={styles.route} aria-label="Tu ruta">
      <h2>Tu ruta</h2>
      <p>Al terminar vas a poder:</p>
      <ol>{document.objectives.map((objective, index) => <li key={index}><Inline text={objective}/></li>)}</ol>
      {document.checks.length ? <p className={styles.routeNote}>{document.checks.length} preguntas para comprobar al final</p> : null}
    </section> : null}
    <div className={styles.body}>
      <img className={styles.watermark} src="/foxmind/foxmind-trazo-marca.png" alt="" aria-hidden="true"/>
      {document.sections.map((section, index) => <section key={index} className={styles.section}>
        {section.heading && <h2 className={styles.sec}><span className={styles.secNum} aria-hidden="true">{index + 1}</span><Inline text={section.heading}/></h2>}
        {section.notes.length ? <div className={styles.notes}>{section.notes.map((note, at) => <p key={at} className={styles.note}><b>{note.term}</b>{note.text}</p>)}</div> : null}
        <div className={styles.prose}>{section.blocks.map((block, at) => <Block key={at} block={block}/>)}</div>
      </section>)}
      {document.checks.length ? <section className={styles.check} aria-label="Para comprobar">
        <h2 className={styles.sec}>Para comprobar</h2>
        <ol>{document.checks.map((check, index) => <li key={index}><Inline text={check.question}/>
          <details><summary>Ver respuesta</summary><Paragraphs text={check.answer}/></details></li>)}</ol>
      </section> : null}
      {document.sources.length ? <section className={styles.sources} aria-label="Fuentes">
        <h3>Fuentes</h3>
        <ol>{document.sources.map((source, index) => <li key={index}><Inline text={source}/></li>)}</ol>
      </section> : null}
    </div>
    <footer className={styles.foot}><span><img src="/foxmind/logo.webp" alt=""/>{meta.trail.at(-1) ?? document.title}</span><span>FoxMind</span></footer>
  </article>;
}
