import type { Classroom } from '../model/classroom-port.ts';
import type { FoxyVisualPublicationState, FoxyVisualPublicationActions } from './foxy-visual-publication-controller';
import { FoxyMultiSharePanel } from '../publication/foxy-multi-share-panel.tsx';
import { visualSharePorts } from '../publication/foxy-multi-share.ts';
import { Campo, Marca, Nota, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxySelector, aulasDestino } from '../publication/foxy-selector.tsx';

type Props = {
  state: FoxyVisualPublicationState;
  actions: FoxyVisualPublicationActions;
  classrooms: Classroom[];
  publicationFileUrl(id: string, mode: 'preview' | 'download'): string;
  /** F3 (D3): los pedidos para compartir la misma versión en varias aulas. */
  multiShare?: Parameters<typeof visualSharePorts>[0];
};

export function FoxyVisualPublicationPanel({ state, actions, classrooms, publicationFileUrl, multiShare }: Props) {
  const pub = state.publication,
    inspection = state.inspection;
  const ready = pub?.state === 'READY' && inspection?.publication.id === pub.id;
  const snapshot = ready ? inspection?.editorialSnapshot : undefined;
  const expected = pub ? `/api/v1/foxy-ai/publications/${pub.id}/file?mode=preview` : '';
  const preview = pub ? publicationFileUrl(pub.id, 'preview') : '';
  const locked = state.busy || !!state.pending;
  return (
    <section className="fmr-foxy-campos" aria-label="Publicar recurso visual">
      <h3>Preparar para Biblioteca</h3>
      <p>La preparación es privada hasta que confirmes su publicación.</p>
      {multiShare && state.assetId && <details className="fmr-foxy-multi-abrir">
        <summary>Compartir en varias aulas a la vez</summary>
        <FoxyMultiSharePanel classrooms={classrooms} locked={locked}
          source={{ key: `${state.assetId}:${state.assetRevision}:${state.editorialRevision}`, title: state.title }}
          ports={visualSharePorts(multiShare, { id: state.assetId, revision: state.assetRevision, editorialRevision: state.editorialRevision })} />
      </details>}
      {state.notice && <Nota tono="ok">{state.notice}</Nota>}
      {!!state.preparations?.length && (
        <details>
          <summary>Versiones preparadas</summary>
          <ul>
            {state.preparations
              .filter(item => item.state !== 'DISCARDED')
              .map(item => (
                <li key={item.id}>
                  <button className={claseBoton()} type="button" disabled={locked} onClick={() => void actions.selectPreparation(item.id)}>
                    {item.title} · {classrooms.find(room => room.id === item.classroomId)?.name ?? 'Aula'}
                    {(item.editorialRevision ?? '0') !== state.editorialRevision ? ' · Versión anterior' : ''}
                    {item.state === 'PUBLISHED' ? ' · Publicada' : ''}
                  </button>
                </li>
              ))}
          </ul>
        </details>
      )}
      {state.nextAfterId && (
        <button className={claseBoton()} type="button" disabled={locked || state.loadingHistory} onClick={() => void actions.loadMore()}>
          Ver más preparaciones
        </button>
      )}
      <FoxySelector id="foxy-visual-destino" label="Aula de destino" vacio="Elegí un aula" items={aulasDestino(classrooms)} value={state.classroomId}
        disabled={locked} onChange={id => actions.setClassroomId(id)} />
      <FoxySelector id="foxy-visual-unidad" label="Unidad" vacio="Material adicional" items={state.destination?.units ?? []} value={state.unitId}
        disabled={locked || !state.destination} onChange={id => actions.selectUnit(id || null)} />
      <FoxySelector id="foxy-visual-tema" label="Tema" vacio="Sin tema" items={state.destination?.units.find(unit => unit.id === state.unitId)?.topics ?? []} value={state.topicId}
        disabled={locked || !state.destination || !state.unitId} onChange={id => actions.selectTopic(id || null)} />
      <Campo id="foxy-visual-titulo" label="Título en Biblioteca" value={state.title} disabled={locked} onChange={event => actions.setTitle(event.currentTarget.value)} />
      {state.pending ? (
        <button className={claseBoton()} type="button" disabled={state.busy} onClick={() => actions.retry()}>
          Reintentar solicitud
        </button>
      ) : (
        <button className={claseBoton({ variante: 'primario' })}
          type="button"
          disabled={
            state.busy || !state.destination || !state.classroomId || !state.title.trim() || !state.assetRevision
          }
          onClick={() => actions.prepare()}
        >
          {pub && (pub.editorialRevision ?? '0') !== state.editorialRevision
            ? 'Preparar edición actual'
            : 'Preparar recurso'}
        </button>
      )}
      {state.error && <Nota tono="error">{state.error}</Nota>}
      {pub?.state === 'PREPARING' && <Nota tono="neutro">Preparando recurso…</Nota>}
      {pub?.state === 'FAILED' && <Nota tono="error" rol="status">No pudimos preparar el recurso.</Nota>}
      {pub && !state.receipt && (
        <button className={claseBoton()} type="button" disabled={locked} onClick={() => actions.refresh()}>
          Actualizar preparación
        </button>
      )}
      {ready && preview === expected && (
        <a className={claseBoton()} href={preview} target="_blank" rel="noopener noreferrer">
          Abrir vista previa
        </a>
      )}
      {ready && !state.receipt && (
        <div className="fmr-foxy-confirma">
          <h4>Revisión y publicación</h4>
          {snapshot ? (
            <section aria-label="Copia que se publicará">
              <h5>Título en Biblioteca: {snapshot.title}</h5>
              {snapshot.description === null ? (
                <p>
                  Esta preparación anterior no incluye texto editorial. Se publicarán el archivo visual y su título.
                </p>
              ) : (
                <p className="fmr-foxy-vis-texto">
                  {snapshot.description || 'Esta versión no tiene texto adicional.'}
                </p>
              )}
            </section>
          ) : (
            <Nota tono="error">
              No pudimos consultar el contenido de esta copia. Actualizá la preparación antes de confirmar.
            </Nota>
          )}
          {state.reviewReady && (
            <p>
              {state.destination?.name} /{' '}
              {state.destination?.units.find(unit => unit.id === state.unitId)?.name ?? 'Material adicional'}
              {state.topicId
                ? ` / ${state.destination?.units.find(unit => unit.id === state.unitId)?.topics.find(topic => topic.id === state.topicId)?.name ?? ''}`
                : ''}
            </p>
          )}
          <button className={claseBoton()} type="button" disabled={locked} onClick={() => actions.review()}>
            Revisar publicación
          </button>
          <Marca
              checked={state.reviewed}
              disabled={locked || !state.reviewReady || !snapshot}
              onChange={event => actions.setReviewed(event.currentTarget.checked)}
            >
            Revisé el recurso y quiero compartirlo con los estudiantes
          </Marca>
          <button
            type="button"
            className={claseBoton({ variante: 'primario' })}
            disabled={locked || !state.reviewReady || !state.reviewed || !snapshot}
            onClick={() => actions.confirm()}
          >
            Publicar en Biblioteca
          </button>
        </div>
      )}
      {(state.receipt || pub?.state === 'PUBLISHED') && <Nota tono="ok">Publicado en la Biblioteca.</Nota>}
    </section>
  );
}
