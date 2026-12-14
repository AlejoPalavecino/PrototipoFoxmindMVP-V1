import { useState } from 'react';
import { resourceBodyWithoutRepeatedTitle } from '../../src/core/domain/documents/resource-markdown.ts';
import { isFoxMindMarkdown, markdownToFoxMindDocument, type FoxMindDocumentMeta } from '../../src/core/domain/documents/foxmind-document.ts';
import { FoxMindDocumentReader } from './foxmind-document-reader';
import { FoxyMarkdown } from './markdown';
import { claseBoton } from './rediseno/formulario';
import type { DocumentIllustration } from './document-pdf';
import styles from './document-editor.module.css';

export function DocumentReader({ title, markdown, explanation, illustrations, meta }: {
  title?: string;
  markdown: string;
  explanation?: boolean;
  illustrations?: readonly DocumentIllustration[];
  /** Cabecera del formato FoxMind; el tipo por defecto es «Apunte». */
  meta?: Partial<FoxMindDocumentMeta>;
}) {
  const [revealed, setRevealed] = useState(false);
  if (!explanation && isFoxMindMarkdown(markdown)) {
    return <FoxMindDocumentReader document={markdownToFoxMindDocument(title ?? '', markdown)}
      meta={{ kindLabel: 'Apunte', trail: [], ...meta }}/>;
  }
  const body = title ? resourceBodyWithoutRepeatedTitle(title, markdown) : markdown;
  const exercise = explanation
    ? /(?:^|\n)#{1,6}[ \t]+Ponete a prueba[ \t]*\n([\s\S]+?)\n#{1,6}[ \t]+Respuesta[ \t]*\n([\s\S]+?)(?=\n#{1,6}[ \t]+|$)/iu.exec(body)
    : null;
  const afterExercise = exercise ? body.slice(exercise.index + exercise[0].length).trim() : '';
  return <>
    <FoxyMarkdown markdown={exercise ? body.slice(0, exercise.index) : body} editorial/>
    {illustrations?.length ? <div className={styles.illustrations}>
      {illustrations.map(({ url, caption }) => <figure key={url}>
        <img src={url} alt={caption} loading="lazy"/>
        {caption && <figcaption>{caption}</figcaption>}
      </figure>)}
    </div> : null}
    {exercise && <section className={styles.challenge} aria-label="Ponete a prueba">
      <strong>Ponete a prueba</strong>
      <FoxyMarkdown markdown={exercise[1]!.trim()}/>
      <button type="button" className={`fmr-h-primary ${claseBoton({ variante: 'primario' })}`} aria-expanded={revealed} onClick={() => setRevealed(!revealed)}>
        {revealed ? 'Ocultar respuesta' : 'Ver respuesta'}
      </button>
      {revealed && <FoxyMarkdown markdown={exercise[2]!.trim()}/>}
    </section>}
    {afterExercise && <FoxyMarkdown markdown={afterExercise} editorial/>}
  </>;
}
