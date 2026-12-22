import type { FoxyCitation, FoxyTurn } from '../api/foxy-client.ts';
import { Dialogo, Nota } from '../../../../../shared-ui/rediseno/index.ts';
import { citationPreviewHref } from './citation-preview.ts';

function sourceExclusion(reason: string) {
  return ({ FILE_NOT_READY: 'Archivo sin preparar', UNSUPPORTED_FORMAT: 'Formato sin lectura de IA', AI_INPUT_LIMIT: 'Supera el límite individual', EMPTY_CONTENT: 'Sin contenido legible' } as Record<string, string>)[reason] ?? 'No disponible';
}

export function renderFoxySourceReport({ conversationId, turnId, scopeReport, citations, status, onClose }: {
  conversationId: string;
  turnId: string;
  scopeReport?: FoxyTurn['classroomSources'];
  citations: FoxyCitation[];
  status?: 'loading' | 'ready' | 'unavailable';
  onClose: () => void;
}) {
  return <Dialogo titulo="Fuentes de esta respuesta" onClose={onClose}>
    {status === 'loading' && <p role="status">Cargando fuentes…</p>}
    {status === 'unavailable' && <Nota tono="error">No pudimos consultar las fuentes. Volvé a abrir la vista para reintentar.</Nota>}
    {status === 'ready' && citations.length === 0 && !scopeReport?.used.length && <p>Esta creación no tiene un apunte disponible.</p>}
    {scopeReport && <>
      <h3>Usadas</h3>
      {scopeReport.used.length ? <ul>{scopeReport.used.map(item => <li key={item.sourceId}>{item.title}</li>)}</ul> : <p>La respuesta usó los temas del plan.</p>}
      {scopeReport.excluded.length > 0 && <>
        <h3>Excluidas</h3><ul>{scopeReport.excluded.map(item => <li key={item.sourceId}>{item.title} · {sourceExclusion(item.reason)}</li>)}</ul>
      </>}
    </>}
    {citations.map(citation => {
      const href = citationPreviewHref(conversationId, turnId, citation);
      const line = <p key={citation.id}>{citation.sourceTitle ?? 'Fuente'} {citation.documentTitle ?? ''} {citation.page ? `· página ${citation.page}` : ''}
        {href ? <> <a href={href} target="_blank" rel="noopener noreferrer">Ver documento</a></> : citation.availability === 'TEXT_ONLY' ? ' · Texto' : ' · No disponible'}
      </p>;
      if (!citation.excerpt) return line;
      return <div key={citation.id} className="fmr-cita-extracto">{line}
        <blockquote className="fmr-extracto">«{citation.excerpt}»</blockquote>
      </div>;
    })}
    {citations.some(citation => citation.excerpt) && <p className="fmr-extracto-nota">Foxy usó estos fragmentos para armar la respuesta. Si no coinciden con lo que querías, quitá el material de las fuentes y volvé a preguntar.</p>}
  </Dialogo>;
}
