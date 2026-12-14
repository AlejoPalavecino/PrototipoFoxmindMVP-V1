import type { Classroom } from '../../../../../../src/core/contracts/classrooms.ts';
import { classroomHomeHref } from '../../navigation/destinations';
import { FoxyPublicationManagementPanel, foxySurface as styles, textSharePorts } from '../../../features/foxy/index.ts';
import type { createFoxyWorkspaceActions, createFoxyWorkspaceRuntime } from '../../../features/foxy/index.ts';
import { ResourceMultiShare } from './foxy-resource-multi-share';

type RuntimeState = ReturnType<ReturnType<typeof createFoxyWorkspaceRuntime>['getState']>;
type Actions = ReturnType<typeof createFoxyWorkspaceActions>;
type Publication = NonNullable<NonNullable<RuntimeState['history']>['inspection']>['publication'];
type Props = {
  id: string;
  hidden: boolean;
  resource: NonNullable<RuntimeState['resource']>;
  preparation: NonNullable<RuntimeState['preparation']>;
  history: NonNullable<RuntimeState['history']>;
  confirmation: NonNullable<RuntimeState['confirmation']>;
  management?: RuntimeState['management'];
  multiShare?: NonNullable<ReturnType<typeof createFoxyWorkspaceRuntime>['multiShare']>;
  classrooms: Classroom[];
  ui: ReturnType<Actions['getState']>;
  actions: Actions;
  quiz: boolean;
  updateRooms: string[] | null;
  pub: Publication | undefined;
  discardedKnown: boolean;
  published: boolean;
  receiptRoom: Classroom | undefined;
  confirmLocked: boolean;
  mutationLocked: boolean;
  publicationFileUrl: (id: string, mode: 'preview' | 'download') => string;
};
const button = 'fmr-btn';
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu;

/** «Preparar para Biblioteca»: destino, PDF, versiones preparadas y confirmación de la publicación. */
export function FoxyLibraryPreparation(props: Props) {
  const { resource, preparation, history, confirmation, classrooms, ui, actions, quiz, updateRooms, pub, discardedKnown, published, receiptRoom,
    confirmLocked, mutationLocked } = props;
  const destination = preparation.destination;
  const currentUnit = destination?.units.find(unit => unit.id === preparation.metadata.unitId);
  const managementLocked = !!props.management?.busy || !!props.management?.pending;
  const available =
    !!pub && !discardedKnown && !history.staleResource && (pub.state === 'READY' || pub.state === 'PUBLISHED');
  const link = (mode: 'preview' | 'download') => {
    if (!available || !pub || !uuid.test(pub.id)) return null;
    const url = props.publicationFileUrl(pub.id, mode),
      expected = `/api/v1/foxy-ai/publications/${pub.id}/file?mode=${mode}`;
    return url === expected ? url : null;
  };
  const preview = link('preview');
  const roomId = receiptRoom?.id && uuid.test(receiptRoom.id) ? receiptRoom.id : null;
  const libraryHref = roomId
    ? classroomHomeHref(
        confirmation.receipt?.materialId
          ? { kind: 'material', classroomId: roomId, materialId: confirmation.receipt.materialId }
          : { kind: 'classroom', classroomId: roomId, section: 'library' },
      )
    : null;
  return (
    <section
      id={props.id}
      className={`${styles.resourceFields} fmr-foxy-campos`}
      aria-labelledby="foxy-publish-title"
      hidden={props.hidden}
    >
      <h3 id="foxy-publish-title" className="fmr-solo-lector">Preparar para Biblioteca</h3>
      <p>La preparación es privada y todavía no es visible para estudiantes.</p>
      {props.multiShare && resource.resource && !quiz && <ResourceMultiShare updateRooms={updateRooms}
        classrooms={classrooms} locked={mutationLocked} onShared={() => void actions.history.refreshList()}
        ports={textSharePorts(props.multiShare, resource.resource)}
        source={resource.dirty || resource.busy || resource.pending || resource.conflict ? null
          : { key: `${resource.resource.id}:${resource.resource.revision}`, title: resource.resource.title }} />}
      <label htmlFor="foxy-destination">Aula de destino</label>
      <select
        id="foxy-destination"
        value={destination?.id ?? ''}
        disabled={mutationLocked || !!preparation.pending || preparation.busy}
        onChange={e => {
          if (e.currentTarget.value) void actions.preparation.selectDestination(e.currentTarget.value);
        }}
      >
        <option value="">Elegí un aula</option>
        {classrooms.filter(room => room.role === 'teacher' && !room.archived).map(room => <option key={room.id} value={room.id}>{room.name}</option>)}
      </select>
      {ui.loadingDestinationId && <p role="status">Cargando aula…</p>}
      <label htmlFor="foxy-publication-title">Título en Biblioteca</label>
      <input
        id="foxy-publication-title"
        value={preparation.metadata.title}
        disabled={mutationLocked || !!preparation.pending || preparation.busy}
        onChange={e => actions.preparation.setTitle(e.currentTarget.value)}
      />
      <label htmlFor="foxy-unit">Unidad</label>
      <select
        id="foxy-unit"
        value={preparation.metadata.unitId ?? ''}
        disabled={!destination || mutationLocked || !!preparation.pending || preparation.busy}
        onChange={e => actions.preparation.selectUnit(e.currentTarget.value || null)}
      >
        <option value="">Material adicional</option>
        {destination?.units.filter(unit => unit.id).map(unit => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
      </select>
      <label htmlFor="foxy-topic">Tema</label>
      <select
        id="foxy-topic"
        value={preparation.metadata.topicId ?? ''}
        disabled={!currentUnit || mutationLocked || !!preparation.pending || preparation.busy}
        onChange={e => actions.preparation.selectTopic(e.currentTarget.value || null)}
      >
        <option value="">Sin tema</option>
        {currentUnit?.topics.filter(topic => topic.id).map(topic => <option key={topic.id} value={topic.id}>{topic.name}</option>)}
      </select>
      {preparation.error && <p role="alert">{preparation.error}</p>}
      {preparation.pending ? (
        <button
          type="button"
          className={button}
          disabled={mutationLocked}
          onClick={() => void actions.preparation.retry()}
        >
          Reintentar preparación
        </button>
      ) : (
        <button
          type="button"
          className="fmr-btn fmr-btn-primario"
          disabled={!preparation.canPrepare || mutationLocked}
          onClick={() => void actions.preparation.prepare()}
        >
          Preparar PDF
        </button>
      )}

      {history.error && (
        <p role="alert">
          {history.error}{' '}
          <button type="button" className={button} onClick={() => void actions.history.refreshList()}>
            Reintentar historial
          </button>
        </p>
      )}
      {history.items.length > 1 && (
        <details>
          <summary>Versiones preparadas</summary>
          <ul>
            {history.items.map(item => (
              <li key={item.id}>
                <button
                  type="button"
                  className={button}
                  disabled={mutationLocked}
                  onClick={() => void actions.history.select(item.id)}
                >
                  {item.title} · {classrooms.find(room => room.id === item.classroomId)?.name ?? 'Aula'}
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
      {history.nextAfterId && (
        <button type="button" className={button} onClick={() => void actions.history.loadMore()}>
          Ver más preparaciones
        </button>
      )}
      {history.inspectionError && (
        <p role="alert">
          {history.inspectionError}{' '}
          <button type="button" className={button} onClick={() => void actions.history.refreshSelected()}>
            Actualizar
          </button>
        </p>
      )}
      {history.staleResource && <p>Esta preparación corresponde a una versión anterior del recurso.</p>}
      {pub?.state === 'PREPARING' && !discardedKnown && (
        <p role="status">Preparando archivo. Todavía no es visible para estudiantes.</p>
      )}
      {pub?.state === 'FAILED' && !discardedKnown && (
        <p>La preparación falló. El recurso guardado se conserva.</p>
      )}
      {pub?.state === 'READY' && !discardedKnown && !history.staleResource && <p>PDF listo para revisar.</p>}
      {discardedKnown && pub?.state !== 'DISCARDED' && (
        <p role="status">Actualizando el estado de la preparación descartada.</p>
      )}
      {pub && (!discardedKnown || pub.state === 'DISCARDED') && props.management && (
        <FoxyPublicationManagementPanel
          publication={pub}
          management={props.management}
          actions={actions.management}
          locked={
            confirmLocked || resource.busy || !!resource.pending || preparation.busy || !!preparation.pending
          }
        />
      )}
      {preview && (
        <a href={preview} target="_blank" rel="noopener noreferrer">
          Abrir vista previa PDF
        </a>
      )}
      {!discardedKnown && (
        <>
          {confirmation.error && <p role="alert">{confirmation.error}</p>}
          {published ? (
            <div>
              <p role="status">
                Publicado en la Biblioteca
                {receiptRoom
                  ? ` de ${receiptRoom.name}`
                  : confirmation.review?.classroomName
                    ? ` de ${confirmation.review.classroomName}`
                    : ''}
                .
              </p>
              {libraryHref && (
                <a
                  href={libraryHref}
                  onClick={event => {
                    if (
                      !event.metaKey &&
                      !event.ctrlKey &&
                      !event.shiftKey &&
                      !event.altKey &&
                      event.button === 0
                    ) {
                      event.preventDefault();
                      void actions.requestNavigate(libraryHref);
                    }
                  }}
                >
                  Abrir Biblioteca
                </a>
              )}
            </div>
          ) : (
            <>
              {pub?.state === 'READY' && (
                <button
                  type="button"
                  className={button}
                  disabled={!confirmation.canReview || confirmation.reviewing || managementLocked}
                  onClick={() => void actions.confirmation.review()}
                >
                  Revisar publicación
                </button>
              )}
              {confirmation.review && (
                <div className={styles.confirmation}>
                  <h4>Confirmá la publicación</h4>
                  <p>Título en Biblioteca: {confirmation.review.publication.title}</p>
                  <p>
                    Destino: {confirmation.review.classroomName}
                    {confirmation.review.unitName ? ` · ${confirmation.review.unitName}` : ''}
                    {confirmation.review.topicName ? ` · ${confirmation.review.topicName}` : ''}
                  </p>
                  <label>
                    <input
                      type="checkbox"
                      checked={confirmation.reviewed}
                      disabled={confirmLocked}
                      onChange={e => actions.confirmation.setReviewed(e.currentTarget.checked)}
                    />{' '}
                    Revisé el recurso y quiero compartirlo con los estudiantes
                  </label>
                  {confirmation.pending ? (
                    <button
                      type="button"
                      className={button}
                      disabled={managementLocked}
                      onClick={() => void actions.confirmation.retry()}
                    >
                      Reintentar confirmación
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="fmr-btn fmr-btn-primario"
                      disabled={!confirmation.canConfirm || managementLocked}
                      onClick={() => void actions.confirmation.confirm()}
                    >
                      Publicar en Biblioteca
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
