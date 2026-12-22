import { useEffect, useId, useRef, useState } from 'react';
import { DocumentEditor } from '../../../../../shared-ui/document-editor';
import { DocumentReader } from '../../../../../shared-ui/document-reader';
import { useResetOnChange } from '../../../../../shared-ui/use-reset-on-change.ts';
import { resourceBodyWithoutRepeatedTitle } from '../../../../../../src/core/domain/documents/resource-markdown.ts';
import type { DocumentIllustration } from '../../../../../shared-ui/document-pdf';
import {
  formatFoxyModelMarkdown,
  TeacherPlanningReader,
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
import { FoxyLibraryPreparation } from './FoxyLibraryPreparation';
import { FoxyResourceFooter } from './FoxyResourceFooter';
import { encodeFoxyQuiz, parseFoxyQuiz, readFoxyQuiz } from '../../../../../../src/core/domain/foxy/foxy-quiz.ts';
import { SharedRoomsNote, sharedClassroomIds } from './foxy-resource-multi-share';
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
  initialHandoffMode?: 'ACTIVITY' | 'RUBRIC' | 'LIBRARY';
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
  const [handoffOpen, setHandoffOpen] = useState(!!props.initialHandoffMode && props.initialHandoffMode !== 'LIBRARY');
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
        setHandoffOpen(props.initialHandoffMode !== 'LIBRARY');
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
  const draft = resource.draft;
  const markdown = resource.resource?.revision === '0' ? formatFoxyModelMarkdown(savedMarkdown) : savedMarkdown;
  const inspected = history.inspection,
    pub = inspected?.publication;
  const samePublication = (id: string) => !!pub && id.toLowerCase() === pub.id.toLowerCase();
  const discardedKnown =
    !!pub &&
    (pub.state === 'DISCARDED' ||
      history.items.some(item => samePublication(item.id) && item.state === 'DISCARDED') ||
      (!!preparation.result && samePublication(preparation.result.id) && preparation.result.state === 'DISCARDED') ||
      (props.management?.receipt?.action === 'DISCARD' && samePublication(props.management.receipt.publicationId)));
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
                  props.initialHandoffMode && props.initialHandoffMode !== 'LIBRARY' ? props.initialHandoffMode
                    : props.creationLabel === 'Pensar una rúbrica' ? 'RUBRIC' : 'ACTIVITY'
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
            <FoxyLibraryPreparation id={`${controlsId}-share`} hidden={!sharingOpen || handoffOpen} resource={resource} preparation={preparation}
              history={history} confirmation={confirmation} management={props.management} multiShare={props.handoffRuntime?.multiShare}
              classrooms={classrooms} ui={ui} actions={actions} quiz={!!quiz} updateRooms={updateRooms} pub={pub} discardedKnown={discardedKnown}
              published={!!published} receiptRoom={receiptRoom} confirmLocked={confirmLocked} mutationLocked={mutationLocked}
              publicationFileUrl={props.publicationFileUrl} />
          </section>
        </div>
      )}
    </>
  );
  const footerEl = resource.resource && draft && (
    <FoxyResourceFooter mode={discardEdit ? 'discard' : showEditor ? 'edit' : sharingOpen ? 'sharing' : 'reading'} resource={resource}
      saved={resource.resource} markdown={markdown} actions={actions} inline={inline} quiz={!!quiz} purpose={purpose}
      mutationLocked={mutationLocked} invalid={invalidTitle || invalidText} creationLabel={props.creationLabel} documentKind={props.documentKind}
      illustrations={props.illustrations} availableIllustrations={props.availableIllustrations}
      onKeepEditing={() => setDiscardEdit(false)} onDiscarded={() => { setDiscardEdit(false); setEditingOpen(false); }}
      onCancel={cancelEdit} onSaved={() => setEditingOpen(false)} onBack={() => { setSharingOpen(false); setUpdateRooms(null); }}
      onEdit={() => { setEditingOpen(true); setSharingOpen(false); }}
      onHandoff={props.handoffRuntime && props.handoffState ? () => {
        props.handoffRuntime!.activityHandoff.reset();
        setHandoffOpen(true);
        setSharingOpen(true);
      } : undefined}
      onLibrary={() => { setHandoffOpen(false); setSharingOpen(true); }} />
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
      <div className="fmr-capa-caja"><header>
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
      {footerEl}</div>
    </dialog>
  );
}
