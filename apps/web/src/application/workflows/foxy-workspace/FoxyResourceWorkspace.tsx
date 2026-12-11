import { useEffect, useId, useRef, useState } from 'react';
import { classroomHomeHref } from '../../navigation/destinations';
import { DocumentEditor } from '../../../../../shared-ui/document-editor';
import { DocumentReader } from '../../../../../shared-ui/document-reader';
import { useResetOnChange } from '../../../../../shared-ui/use-reset-on-change.ts';
import { DocumentDownloads } from '../../../../../shared-ui/document-downloads';
import { resourceBodyWithoutRepeatedTitle } from '../../../../../../src/core/domain/documents/resource-markdown.ts';
import type { DocumentIllustration } from '../../../../../shared-ui/document-pdf';
import {
  formatFoxyModelMarkdown,
  TeacherPlanningReader, teacherPlanningSheet,
  TeacherRubricEditor,
  TeacherLessonTimeBar,
  FoxyCreationPanelFrame,
  foxyCreationTag,
  focusFoxyChat,
} from '../../../features/foxy/index.ts';
import { openDialog } from '../../../../../shared-ui/dialog-focus';
import type { Classroom } from '../../../../../../src/core/contracts/classrooms.ts';
import type { createFoxyWorkspaceRuntime } from '../../../features/foxy/index.ts';
import type { createFoxyWorkspaceActions } from '../../../features/foxy/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { FoxyActivityHandoffPanel } from './FoxyActivityHandoffPanel';
import { FoxyQuizReview } from './FoxyQuizReview';
import { encodeFoxyQuiz, parseFoxyQuiz, readFoxyQuiz } from '../../../../../../src/core/domain/foxy/foxy-quiz.ts';
import { FoxyPublicationManagementPanel, textSharePorts } from '../../../features/foxy/index.ts';
import { ResourceMultiShare, SharedRoomsNote, sharedClassroomIds } from './foxy-resource-multi-share';
import { foxySurface as styles } from '../../../features/foxy/index.ts';

type RuntimeState = ReturnType<ReturnType<typeof createFoxyWorkspaceRuntime>['getState']>;
type Actions = ReturnType<typeof createFoxyWorkspaceActions>;
type Props = {
  resource: NonNullable<RuntimeState['resource']>;
  preparation: NonNullable<RuntimeState['preparation']>;
  history: NonNullable<RuntimeState['history']>;
  confirmation: NonNullable<RuntimeState['confirmation']>;
  management?: RuntimeState['management'];
  creationLabel?: string; /** F3: «Guía de lectura», «Ficha de repaso»… for teacher material in the FoxMind format. */ documentKind?: string;
  illustrations?: readonly DocumentIllustration[];
  panel?: boolean;
  onOpenQuizSources?: () => void;
  availableIllustrations?: readonly DocumentIllustration[];
  initialHandoffMode?: 'ACTIVITY' | 'RUBRIC';
  handoffRuntime?: ReturnType<typeof createFoxyWorkspaceRuntime>;
  handoffState?: RuntimeState['activityHandoff'];
  classrooms: Classroom[];
  ui: ReturnType<Actions['getState']>;
  actions: Actions;
  publicationFileUrl: (id: string, mode: 'preview' | 'download') => string;
};
const button = 'fmr-btn';
export function FoxyResourceWorkspace(props: Props) {
  const { resource, preparation, history, confirmation, classrooms, ui, actions } = props;
  const ref = useRef<HTMLDialogElement>(null);
  const panelHeading = useRef<HTMLHeadingElement>(null);
  const controlsId = useId();
  const [editingOpen, setEditingOpen] = useState(false);
  const [sharingOpen, setSharingOpen] = useState(!!props.initialHandoffMode);
  const [handoffOpen, setHandoffOpen] = useState(!!props.initialHandoffMode);
  const [discardEdit, setDiscardEdit] = useState(false);
  // F3 (D3): al actualizar, el panel de varias aulas se abre con las aulas donde ya está la creación.
  const [updateRooms, setUpdateRooms] = useState<string[] | null>(null);
  const savedMarkdown = resource.resource?.markdown ?? '';
  const purpose =
    props.creationLabel === 'Pensar una rúbrica'
      ? 'RUBRIC'
      : props.creationLabel === 'Planificar una clase'
        ? 'PLAN'
        : undefined;
  const quiz = readFoxyQuiz(savedMarkdown);
  const cancelEdit = () => {
    if (resource.dirty) setDiscardEdit(true);
    else setEditingOpen(false);
  };
  const conflict = !!resource.conflict || resource.errorCode === 'CONFLICT';
  const showEditor = !quiz && (editingOpen || conflict || resource.dirty);
  const resourceId = resource.resource?.id;
  // Same order as the former effects: a new resource closes everything, then a conflict or a handoff reopens.
  useResetOnChange(
    [resourceId],
    () => {
      setEditingOpen(false);
      setSharingOpen(false);
      setHandoffOpen(false);
      setUpdateRooms(null);
    },
    true,
  );
  useResetOnChange(
    [resourceId, conflict],
    () => {
      if (conflict) setEditingOpen(true);
    },
    true,
  );
  useResetOnChange(
    [resourceId, props.initialHandoffMode],
    () => {
      if (props.initialHandoffMode) {
        setSharingOpen(true);
        setHandoffOpen(true);
      }
    },
    true,
  );
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || props.panel) return;
    const doc = dialog.ownerDocument,
      parent = doc.activeElement?.closest('dialog') as HTMLDialogElement | null;
    const close = openDialog(dialog);
    return () => {
      close();
      queueMicrotask(() => {
        if (
          parent?.isConnected &&
          parent.open &&
          (doc.activeElement === doc.body || dialog.contains(doc.activeElement))
        ) {
          parent.querySelector<HTMLElement>('input[type="search"],button')?.focus({ preventScroll: true });
        }
      });
    };
  }, [props.panel]);
  useEffect(() => {
    if (props.panel) queueMicrotask(() => panelHeading.current?.focus({ preventScroll: true }));
  }, [props.panel, resourceId]);
  if (resource.status === 'closed' && !ui.openingResource) return null;
  const draft = resource.draft,
    destination = preparation.destination;
  const markdown = resource.resource?.revision === '0' ? formatFoxyModelMarkdown(savedMarkdown) : savedMarkdown;
  const currentUnit = destination?.units.find(unit => unit.id === preparation.metadata.unitId);
  const inspected = history.inspection,
    pub = inspected?.publication;
  const samePublication = (id: string) => !!pub && id.toLowerCase() === pub.id.toLowerCase();
  const discardedKnown =
    !!pub &&
    (pub.state === 'DISCARDED' ||
      history.items.some(item => samePublication(item.id) && item.state === 'DISCARDED') ||
      (!!preparation.result && samePublication(preparation.result.id) && preparation.result.state === 'DISCARDED') ||
      (props.management?.receipt?.action === 'DISCARD' && samePublication(props.management.receipt.publicationId)));
  const available =
    !!pub && !discardedKnown && !history.staleResource && (pub.state === 'READY' || pub.state === 'PUBLISHED');
  const link = (mode: 'preview' | 'download') => {
    if (!available || !pub || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu.test(pub.id)) return null;
    const url = props.publicationFileUrl(pub.id, mode),
      expected = `/api/v1/foxy-ai/publications/${pub.id}/file?mode=${mode}`;
    return url === expected ? url : null;
  };
  const preview = link('preview');
  const confirmLocked =
    confirmation.busy || !!confirmation.pending || !!props.handoffState?.busy || !!props.handoffState?.pending;
  const managementLocked = !!props.management?.busy || !!props.management?.pending;
  const mutationLocked = confirmLocked || managementLocked;
  const invalid = (value: string, max: number) =>
    !value.trim() || [...value].length > max || /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/u.test(value);
  const invalidTitle = !!draft && invalid(draft.title, 200),
    invalidText = !!draft && invalid(draft.markdown, 50000);
  const receiptId = confirmation.receipt?.publicationId;
  const receiptPublication = receiptId ? (pub?.id.toLowerCase() === receiptId.toLowerCase() ? pub
    : history.items.find(item => item.id.toLowerCase() === receiptId.toLowerCase())) : undefined;
  const published = confirmation.receipt || pub?.state === 'PUBLISHED';
  const hasPublishedVersions = published || history.items.some(item => item.state === 'PUBLISHED');
  const publishedClassroomId = receiptPublication?.classroomId ?? (pub?.state === 'PUBLISHED' ? pub.classroomId : undefined);
  const sharedRoomIds = sharedClassroomIds(classrooms, [publishedClassroomId, ...history.items.filter(item => item.state === 'PUBLISHED').map(item => item.classroomId)]);
  const receiptRoom = publishedClassroomId
    ? classrooms.find(room => room.id.toLowerCase() === publishedClassroomId.toLowerCase())
    : undefined;
  const roomId =
    receiptRoom?.id && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu.test(receiptRoom.id) ? receiptRoom.id : null;
  const libraryHref = roomId
    ? classroomHomeHref(
        confirmation.receipt?.materialId
          ? { kind: 'material', classroomId: roomId, materialId: confirmation.receipt.materialId }
          : { kind: 'classroom', classroomId: roomId, section: 'library' },
      )
    : null;
  const inline = !!props.panel;
  const middle = (
    <>
      {ui.leave ? (
        <section aria-labelledby="foxy-leave-title" className="fmr-foxy-rec-aviso">
          <h3 id="foxy-leave-title">Antes de salir</h3>
          <p>
            {ui.leave.reason === 'unsaved'
              ? 'Tenés cambios sin guardar.'
              : 'La solicitud puede haberse completado. Podés consultar el resultado al volver.'}
          </p>
          {ui.leave.canSave && (
            <button type="button" className={button} onClick={() => void actions.saveAndContinue()}>
              Guardar y continuar
            </button>
          )}
          <button type="button" className={button} onClick={() => void actions.discardAndContinue()}>
            {ui.leave.reason === 'unsaved' ? 'Descartar cambios y continuar' : 'Cerrar vista y continuar'}
          </button>
          <button type="button" className={button} onClick={() => actions.cancelLeave()}>
            Seguir editando
          </button>
        </section>
      ) : null}
      {ui.error && <p role="alert">{ui.error}</p>}
      {resource.status === 'loading' || ui.openingResource ? <p role="status">Cargando recurso…</p> : null}
      {resource.status === 'unavailable' ? (
        <p role="alert">{resource.error ?? 'El recurso no está disponible.'}</p>
      ) : null}
      {resource.resource && draft && (
        <div className={`fmr-foxy-rec ${styles.resourceViewer}`}>
          <section
            aria-label="Lectura del recurso"
            className={inline ? undefined : 'fmr-foxy-rec-lectura'}
            hidden={showEditor || sharingOpen || discardEdit}
          >
            {!inline && (
              <div className="fmr-foxy-rec-titulo-lectura">
                <span className="fmr-foxy-rec-icono">
                  <FoxmindIcon name="book" />
                </span>
                <div>
                  <small>
                    {hasPublishedVersions
                      ? 'Compartida desde una versión guardada'
                      : history.loading
                        ? 'Consultando publicaciones…'
                        : history.error
                          ? 'No pudimos consultar las publicaciones.'
                          : 'Privada hasta que decidas compartirla'}
                  </small>
                  <h3>{resource.resource.title}</h3>
                </div>
              </div>
            )}
            <div className={inline ? undefined : 'fmr-foxy-rec-cuerpo'}>
              {quiz ? (
                <>
                  <FoxyQuizReview
                    quiz={quiz}
                    disabled={mutationLocked || resource.busy || conflict}
                    onEditPrompt={async (index, prompt) => {
                      if (resource.pending) return (await actions.resource.retry()) === 'saved';
                      const updated = {
                        ...quiz,
                        questions: quiz.questions.map((question, i) =>
                          i === index ? { ...question, prompt } : question,
                        ),
                      };
                      actions.resource.updateDraft({
                        title: resource.resource!.title,
                        markdown: encodeFoxyQuiz(parseFoxyQuiz(updated)),
                      });
                      return (await actions.resource.save()) === 'saved';
                    }}
                  />
                  {resource.error && <p role="alert">{resource.error}</p>}
                  {resource.conflict && (
                    <button className="fmr-btn" type="button" onClick={() => actions.resource.resolveConflict('use-server')}>
                      Cargar versión guardada
                    </button>
                  )}
                  {resource.errorCode === 'CONFLICT' && !resource.conflict && (
                    <button className="fmr-btn" type="button" onClick={() => void actions.resource.refreshConflict()}>
                      Consultar versión guardada
                    </button>
                  )}
                </>
              ) : purpose ? (
                <TeacherPlanningReader
                  purpose={purpose}
                  markdown={resourceBodyWithoutRepeatedTitle(resource.resource.title, markdown)}
                />
              ) : (
                <DocumentReader
                  title={resource.resource.title} {...(props.documentKind ? { meta: { kindLabel: props.documentKind } } : {})}
                  markdown={markdown}
                  illustrations={props.illustrations}
                />
              )}
            </div>
            {hasPublishedVersions && <SharedRoomsNote rooms={sharedRoomIds} canUpdate={!!props.handoffRuntime?.multiShare && !quiz}
              disabled={mutationLocked || resource.dirty} onUpdate={() => { setUpdateRooms(sharedRoomIds); setEditingOpen(false); setSharingOpen(true); }} />}
            <p className="fmr-foxy-rec-nota">Revisá los conceptos y fuentes antes de usarlo.</p>
          </section>
          {discardEdit && (
            <section>
              <p>Podés volver al editor y seguir con tu idea.</p>
            </section>
          )}
          <section className="fmr-foxy-rec-editor" hidden={!showEditor || discardEdit}>
            <section
              id={`${controlsId}-edit`}
              className={`${styles.resourceFields} fmr-foxy-campos`}
              aria-label="Editar material"
              hidden={!showEditor}
            >
              <label htmlFor="foxy-resource-name">Título</label>
              <input
                className="fmr-entrada"
                id="foxy-resource-name"
                value={draft.title}
                disabled={confirmLocked}
                aria-invalid={invalidTitle}
                aria-describedby={invalidTitle ? 'foxy-title-help' : undefined}
                onChange={e => actions.resource.updateDraft({ ...draft, title: e.currentTarget.value })}
              />
              {invalidTitle && <small id="foxy-title-help">Escribí un título válido de hasta 200 caracteres.</small>}
              <strong className="fmr-foxy-campos-tit">Contenido</strong>
              {showEditor &&
                (purpose === 'RUBRIC' ? (
                  <TeacherRubricEditor
                    value={draft.markdown}
                    disabled={confirmLocked || resource.busy || !!resource.pending}
                    onChange={markdown => actions.resource.updateDraft({ ...draft, markdown })}
                  />
                ) : (
                  <DocumentEditor
                    id="foxy-resource-text"
                    value={draft.markdown}
                    disabled={confirmLocked || resource.busy || !!resource.pending}
                    invalid={invalidText}
                    descriptionId={invalidText ? 'foxy-text-help' : undefined}
                    onChange={markdown => actions.resource.updateDraft({ ...draft, markdown })}
                  />
                ))}
              {invalidText && <small id="foxy-text-help">Escribí contenido válido de hasta 50000 caracteres.</small>}
              {resource.error && <p role="alert">{resource.error}</p>}
              {resource.conflict && (
                <section aria-label="Conflicto de edición">
                  <p>El recurso cambió en otra sesión. Versión guardada: {resource.conflict.title}</p>
                  <DocumentReader title={resource.conflict.title} markdown={resource.conflict.markdown} />
                  <button
                    type="button"
                    className={button}
                    onClick={() => actions.resource.resolveConflict('keep-local')}
                  >
                    Conservar mis cambios
                  </button>
                  <button
                    type="button"
                    className={button}
                    onClick={() => actions.resource.resolveConflict('use-server')}
                  >
                    Usar versión guardada
                  </button>
                </section>
              )}
              {resource.errorCode === 'CONFLICT' && !resource.conflict && (
                <button type="button" className={button} onClick={() => void actions.resource.refreshConflict()}>
                  Consultar versión guardada
                </button>
              )}
            </section>
          </section>
          <section className="fmr-foxy-rec-compartir" hidden={!sharingOpen || showEditor || discardEdit}>
            {sharingOpen && handoffOpen && props.handoffRuntime && props.handoffState && (
              <FoxyActivityHandoffPanel
                key={resource.resource.id}
                initialMode={
                  props.initialHandoffMode ?? (props.creationLabel === 'Pensar una rúbrica' ? 'RUBRIC' : 'ACTIVITY')
                }
                runtime={props.handoffRuntime}
                state={props.handoffState}
                resource={resource}
                classrooms={classrooms}
                onNavigate={href => {
                  void actions.requestNavigate(href);
                }}
                locked={mutationLocked || preparation.busy || !!preparation.pending}
              />
            )}
            <section
              id={`${controlsId}-share`}
              className={`${styles.resourceFields} fmr-foxy-campos`}
              aria-labelledby="foxy-publish-title"
              hidden={!sharingOpen || handoffOpen}
            >
              <h3 id="foxy-publish-title" className="fmr-solo-lector">Preparar para Biblioteca</h3>
              <p>La preparación es privada y todavía no es visible para estudiantes.</p>
              {props.handoffRuntime?.multiShare && resource.resource && !quiz && <ResourceMultiShare updateRooms={updateRooms}
                classrooms={classrooms} locked={mutationLocked} onShared={() => void actions.history.refreshList()}
                ports={textSharePorts(props.handoffRuntime.multiShare, resource.resource)}
                source={resource.dirty || resource.busy || resource.pending || resource.conflict ? null
                  : { key: `${resource.resource.id}:${resource.resource.revision}`, title: resource.resource.title }} />}
              <label htmlFor="foxy-destination">Aula de destino</label>
              <select
                className="fmr-entrada"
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
                className="fmr-entrada"
                id="foxy-publication-title"
                value={preparation.metadata.title}
                disabled={mutationLocked || !!preparation.pending || preparation.busy}
                onChange={e => actions.preparation.setTitle(e.currentTarget.value)}
              />
              <label htmlFor="foxy-unit">Unidad</label>
              <select
                className="fmr-entrada"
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
                className="fmr-entrada"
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
          </section>
        </div>
      )}
    </>
  );
  const footerEl = resource.resource && draft && (
    <footer className={inline ? 'fmr-foxy-rec-pie' : 'fmr-foxy-rec-pie'}>
      {discardEdit ? (
        <>
          <button className="fmr-btn" type="button" onClick={() => setDiscardEdit(false)}>
            Seguir editando
          </button>
          <button
            type="button"
            className="fmr-btn fmr-foxy-peligro"
            onClick={() => {
              actions.resource.updateDraft({ title: resource.resource!.title, markdown: resource.resource!.markdown });
              setDiscardEdit(false);
              setEditingOpen(false);
            }}
          >
            Descartar
          </button>
        </>
      ) : showEditor ? (
        <>
          <button className="fmr-btn" type="button" disabled={mutationLocked || resource.busy} onClick={cancelEdit}>
            Cancelar
          </button>
          {resource.pending ? (
            <button className="fmr-btn" type="button" disabled={mutationLocked} onClick={() => void actions.resource.retry()}>
              Reintentar guardado
            </button>
          ) : (
            <button
              type="button"
              className="fmr-btn fmr-btn-primario"
              disabled={!resource.dirty || resource.busy || mutationLocked || invalidTitle || invalidText}
              onClick={() => {
                void Promise.resolve(actions.resource.save()).then(result => {
                  if (result === 'saved') setEditingOpen(false);
                });
              }}
            >
              Guardar cambios
            </button>
          )}
        </>
      ) : sharingOpen ? (
        <button className="fmr-btn" type="button" onClick={() => { setSharingOpen(false); setUpdateRooms(null); }}>
          <FoxmindIcon name="arrow-left" />
          Volver a la creación
        </button>
      ) : (
        <>
          {!inline && (
            <button className="fmr-btn" type="button" onClick={() => actions.resource.close()}>
              Cerrar
            </button>
          )}
          {!quiz && (
            <>
              {!inline && (
                <button className="fmr-btn"
                  type="button"
                  onClick={() => {
                    setEditingOpen(true);
                    setSharingOpen(false);
                  }}
                >
                  <FoxmindIcon name="edit" />
                  Editar
                </button>
              )}
              <DocumentDownloads
                title={resource.resource.title}
                markdown={markdown}
                kind={props.documentKind ?? props.creationLabel ?? 'Recurso de enseñanza'}
                sheet={teacherPlanningSheet(purpose, resource.resource.title, resourceBodyWithoutRepeatedTitle(resource.resource.title, markdown))}
                illustrations={props.illustrations} availableIllustrations={props.availableIllustrations}
              />
            </>
          )}
          {props.handoffRuntime && props.handoffState && (
            <button
              type="button"
              className={inline && quiz ? 'fmr-btn fmr-btn-primario' : undefined}
              disabled={quiz ? resource.dirty || resource.busy || !!resource.pending : undefined}
              onClick={() => {
                props.handoffRuntime!.activityHandoff.reset();
                setHandoffOpen(true);
                setSharingOpen(true);
              }}
            >
              {props.creationLabel === 'Pensar una rúbrica'
                ? 'Usar rúbrica en una actividad'
                : 'Preparar en Actividades'}
            </button>
          )}
          {!quiz && (
            <button
              type="button"
              className="fmr-btn fmr-btn-primario"
              onClick={() => {
                setHandoffOpen(false);
                setSharingOpen(true);
              }}
            >
              <FoxmindIcon name="book" />
              Llevar a Biblioteca
            </button>
          )}
        </>
      )}
    </footer>
  );
  if (inline) {
    const tag = foxyCreationTag(props.creationLabel, !!quiz);
    const status = resource.dirty
      ? 'Cambios sin guardar'
      : resource.busy
        ? 'Guardando…'
        : hasPublishedVersions
          ? 'Privado · con versiones compartidas'
          : 'Privado · guardado';
    const heading = discardEdit
      ? '¿Descartás tus cambios?'
      : sharingOpen
        ? handoffOpen
          ? 'Continuar en Actividades'
          : 'Llevar a Biblioteca'
        : (resource.resource?.title ?? 'Tu creación');
    const reading = !showEditor && !sharingOpen && !discardEdit;
    const closePanel = () => {
      if (actions.resource.close()) focusFoxyChat();
    };
    return (
      <FoxyCreationPanelFrame
        tag={tag.text}
        kind={tag.kind}
        status={status}
        onClose={closePanel}
        headerActions={
          props.onOpenQuizSources && (
            <button
              type="button"
              className="fmr-btn fmr-btn-ch"
              aria-haspopup="dialog"
              onClick={props.onOpenQuizSources}
            >
              <FoxmindIcon name="book" />
              Ver apunte
            </button>
          )
        }
        footer={footerEl || undefined}
      >
        <h2 id="foxy-resource-title" ref={panelHeading} tabIndex={-1} className="fmr-foxy-rec-titulo">
          {heading}
        </h2>
        {resource.resource && draft && !quiz && !sharingOpen && !discardEdit && (
          <div role="group" aria-label="Modo de la creación" className="fmr-foxy-rec-modos">
            <button
              type="button"
              aria-pressed={!showEditor}
              disabled={mutationLocked || resource.busy || conflict}
              onClick={() => {
                if (showEditor) cancelEdit();
              }}
            >
              Leer
            </button>
            <button
              type="button"
              aria-pressed={showEditor}
              onClick={() => {
                setEditingOpen(true);
                setSharingOpen(false);
              }}
            >
              Editar
            </button>
          </div>
        )}
        {reading && purpose === 'PLAN' && <TeacherLessonTimeBar markdown={markdown} />}
        {middle}
      </FoxyCreationPanelFrame>
    );
  }
  return (
    <dialog
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-labelledby="foxy-resource-title"
      className={`fmr-dialogo fmr-dialogo-ancho fmr-foxy-rec-dialogo fmr-foxy-rec-raiz ${styles.editor ?? ''}`}
      onCancel={event => {
        event.preventDefault();
        actions.resource.close();
      }}
    >
      <div className="fmr-capa-caja">
      <header>
        <div>
          <h2 id="foxy-resource-title">
            {discardEdit
              ? '¿Descartás tus cambios?'
              : showEditor
                ? 'Editar creación'
                : sharingOpen
                  ? handoffOpen
                    ? 'Continuar en Actividades'
                    : 'Llevar a Biblioteca'
                  : 'Tu creación'}
          </h2>
          <p>
            {discardEdit
              ? 'La versión guardada se conserva.'
              : showEditor
                ? 'Los cambios quedan en tu creación privada.'
                : sharingOpen && !handoffOpen
                  ? 'Elegí el destino. Revisás antes de publicar.'
                  : (props.creationLabel ?? 'Propuesta para revisar')}
          </p>
        </div>
        <button type="button" className="fmr-icono" aria-label="Cerrar diálogo" onClick={() => actions.resource.close()}>
          <FoxmindIcon name="close" />
        </button>
      </header>
      <div className="fmr-capa-cuerpo">{middle}</div>
      {footerEl}
      </div>
    </dialog>
  );
}
