import type { Classroom } from '../../../../../../src/core/contracts/classrooms.ts';
import { classroomHomeHref } from '../../navigation/destinations';
import { FoxyPublicationManagementPanel, FoxySelector, aulasDestino, textSharePorts } from '../../../features/foxy/index.ts';
import type { createFoxyWorkspaceActions, createFoxyWorkspaceRuntime } from '../../../features/foxy/index.ts';
import { Campo, Marca, Nota, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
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
const button = claseBoton();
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
      className="fmr-foxy-campos"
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
      <FoxySelector id="foxy-destination" label="Aula de destino" vacio="Elegí un aula" items={aulasDestino(classrooms)} value={destination?.id}
        disabled={mutationLocked || !!preparation.pending || preparation.busy} onChange={id => { if (id) void actions.preparation.selectDestination(id); }} />
      {ui.loadingDestinationId && <Nota tono="neutro">Cargando aula…</Nota>}
      <Campo
        label="Título en Biblioteca"
        id="foxy-publication-title"
        value={preparation.metadata.title}
        disabled={mutationLocked || !!preparation.pending || preparation.busy}
        onChange={e => actions.preparation.setTitle(e.currentTarget.value)}
      />
      <FoxySelector id="foxy-unit" label="Unidad" vacio="Material adicional" items={destination?.units ?? []} value={preparation.metadata.unitId}
        disabled={!destination || mutationLocked || !!preparation.pending || preparation.busy} onChange={id => actions.preparation.selectUnit(id || null)} />
      <FoxySelector id="foxy-topic" label="Tema" vacio="Sin tema" items={currentUnit?.topics ?? []} value={preparation.metadata.topicId}
        disabled={!currentUnit || mutationLocked || !!preparation.pending || preparation.busy} onChange={id => actions.preparation.selectTopic(id || null)} />
      {preparation.error && <Nota tono="error">{preparation.error}</Nota>}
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
          className={claseBoton({ variante: 'primario' })}
          disabled={!preparation.canPrepare || mutationLocked}
          onClick={() => void actions.preparation.prepare()}
        >
          Preparar PDF
        </button>
      )}

      {history.error && (
        <Nota tono="error" como="div">
          <p>{history.error}</p>
          <button type="button" className={button} onClick={() => void actions.history.refreshList()}>
            Reintentar historial
          </button>
        </Nota>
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
        <Nota tono="error" como="div">
          <p>{history.inspectionError}</p>
          <button type="button" className={button} onClick={() => void actions.history.refreshSelected()}>
            Actualizar
          </button>
        </Nota>
      )}
      {history.staleResource && <Nota tono="aviso">Esta preparación corresponde a una versión anterior del recurso.</Nota>}
      {pub?.state === 'PREPARING' && !discardedKnown && (
        <Nota tono="neutro">Preparando archivo. Todavía no es visible para estudiantes.</Nota>
      )}
      {pub?.state === 'FAILED' && !discardedKnown && (
        <Nota tono="error" rol="status">La preparación falló. El recurso guardado se conserva.</Nota>
      )}
      {pub?.state === 'READY' && !discardedKnown && !history.staleResource && <Nota tono="ok">PDF listo para revisar.</Nota>}
      {discardedKnown && pub?.state !== 'DISCARDED' && (
        <Nota tono="neutro">Actualizando el estado de la preparación descartada.</Nota>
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
        <a className={button} href={preview} target="_blank" rel="noopener noreferrer">
          Abrir vista previa PDF
        </a>
      )}
      {!discardedKnown && (
        <>
          {confirmation.error && <Nota tono="error">{confirmation.error}</Nota>}
          {published ? (
            <div>
              <Nota tono="ok">
                Publicado en la Biblioteca
                {receiptRoom
                  ? ` de ${receiptRoom.name}`
                  : confirmation.review?.classroomName
                    ? ` de ${confirmation.review.classroomName}`
                    : ''}
                .
              </Nota>
              {libraryHref && (
                <a
                  className={button}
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
                <div className="fmr-foxy-confirma">
                  <h4>Confirmá la publicación</h4>
                  <p>Título en Biblioteca: {confirmation.review.publication.title}</p>
                  <p>
                    Destino: {confirmation.review.classroomName}
                    {confirmation.review.unitName ? ` · ${confirmation.review.unitName}` : ''}
                    {confirmation.review.topicName ? ` · ${confirmation.review.topicName}` : ''}
                  </p>
                  <Marca
                      checked={confirmation.reviewed}
                      disabled={confirmLocked}
                      onChange={e => actions.confirmation.setReviewed(e.currentTarget.checked)}
                    >
                    Revisé el recurso y quiero compartirlo con los estudiantes
                  </Marca>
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
                      className={claseBoton({ variante: 'primario' })}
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
