'use client';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useResetOnChange } from '../../../../../shared-ui/use-reset-on-change.ts';
import type { ActivityProposal } from '../../../../../../src/core/domain/activities/activity-generation.ts';
import type { ActivityGenerationOperations } from '../model/authoring-operations.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import type { ClassroomCreationContext } from '../../../../../../src/core/contracts/academic-context.ts';
import { claseBoton, Dialogo, rediseñoFoxy } from '../../../../../shared-ui/rediseno/index.ts';
import { defaultGenerationCounts, defaultGenerationForm, type GenerationFormValue } from './ActivityGenerationForm.tsx';
import { GenerationSetup } from './GenerationSetup.tsx';
import { AiProgress, FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { ActivityGenerationProposal } from './ActivityGenerationProposal.tsx';
import {
  generationErrors,
  generationStates,
  generationWarnings,
  generationSourceTitle,
  type GenerationView,
} from './generation-feedback.ts';
import styles from '../drafting/ActivityAuthoring.module.css';
import { parseEvaluationRubric } from '../../../../../../src/core/domain/grading/evaluation-rubric.ts';
import { useActivityGeneration } from './use-activity-generation.ts';

export function ActivityGeneration({
  api,
  room,
  onApplied,
  onClose,
  creationContext,
  initialRequest,
}: {
  api: ActivityGenerationOperations;
  room: Detail;
  onApplied: (id: string, signal: AbortSignal) => Promise<void>;
  onClose: () => void;
  creationContext?: ClassroomCreationContext | null;
  initialRequest?: GenerationFormValue;
}) {
  const generation = useActivityGeneration(api, room, onApplied);
  const [form, setForm] = useState(
      () => initialRequest ?? { ...defaultGenerationForm(), topicIds: creationContext?.topicIds ?? [] },
    ),
    [review, setReview] = useState<{ id: string; proposal: ActivityProposal } | null>(null);
  const [dirty, setDirty] = useState(false),
    [replacement, setReplacement] = useState<GenerationView | null>(null);
  const [charge, setCharge] = useState(false),
    [regenerating, setRegenerating] = useState(false);
  const [sending, setSending] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [settingsEdited, setSettingsEdited] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(!initialRequest);
  const [panel, setPanel] = useState<'history' | 'sources' | 'missing' | null>(null);
  const settingsHeading = useRef<HTMLHeadingElement>(null);
  const focusSettings = useRef(false);
  const [configError, setConfigError] = useState('');
  const changed = dirty || settingsEdited;
  function prepare(value: typeof form, predecessor?: GenerationView) {
    const check = value.teacherBrief.trim() && (value.unitIds.length > 0 || value.topicIds.length > 0);
    if (!check) {
      setSettingsOpen(true);
      setConfigError('Elegí el alcance y escribí tu idea antes de generar.');
      return;
    }
    setConfigError('');
    setSettingsOpen(false);
    setSending(true);
    return generation
      .generate(value, predecessor, charge)
      .then(accepted => {
        if (accepted) setSettingsEdited(false);
        else setSettingsOpen(true);
      })
      .finally(() => setSending(false));
  }
  const initialStarted = useRef(false);
  const prepareInitial = useEffectEvent((request: typeof form) => {
    void prepare(request);
  });
  useEffect(() => {
    let cancelled = false;
    if (initialRequest)
      queueMicrotask(() => {
        if (cancelled || initialStarted.current) return;
        initialStarted.current = true;
        prepareInitial(initialRequest);
      });
    return () => {
      cancelled = true;
    };
  }, [initialRequest]);
  const view = generation.view,
    active = view && ['QUEUED', 'RUNNING'].includes(view.state);
  useEffect(() => {
    if (settingsOpen && focusSettings.current) {
      focusSettings.current = false;
      settingsHeading.current?.focus();
    }
  }, [settingsOpen]);
  function openSettings() {
    if (settingsOpen) settingsHeading.current?.focus();
    else {
      focusSettings.current = true;
      setSettingsOpen(true);
    }
  }
  const uncertain = view?.error === 'PROVIDER_OUTCOME_UNKNOWN';
  useResetOnChange([view?.id], () => setCharge(false));
  useEffect(() => {
    if (!review && view?.state === 'READY' && view.proposal)
      setReview({ id: view.id, proposal: structuredClone(view.proposal) });
  }, [review, view]);
  function accept(next: GenerationView) {
    if (dirty) {
      setReplacement(next);
      return;
    }
    if (next.proposal) {
      setReview({ id: next.id, proposal: structuredClone(next.proposal) });
      setDirty(false);
    }
  }
  const handedOff = useRef<string | null>(null);
  const applyProposal = useEffectEvent((...args: Parameters<typeof generation.apply>) => {
    void generation.apply(...args);
  });
  const busy = generation.busy;
  useEffect(() => {
    if (
      !initialRequest ||
      busy ||
      !initialStarted.current ||
      view?.state !== 'READY' ||
      !view.proposal ||
      handedOff.current !== null
    )
      return;
    try {
      parseEvaluationRubric(view.proposal.evaluationRubric);
    } catch {
      return;
    }
    handedOff.current = view.id;
    // Applying creates a private draft only. Review and publication remain in the shared editor.
    applyProposal(view.id, view.proposal);
  }, [initialRequest, view, busy]);
  const editable = room.role === 'teacher' && !room.archived;
  let invalidRubric = false;
  try {
    parseEvaluationRubric(review?.proposal.evaluationRubric ?? []);
  } catch {
    invalidRubric = true;
  }
  const step = review ? 1 : 0;
  const leidas = review ? new Set((review.proposal.evidence ?? []).flatMap(item => item.references.map(ref => ref.sourceId))).size : 0;
  return (
    <section className={`fmr-crear fmr-foxy ${styles.editor} ${styles.generation}`} aria-label="Generar actividad con IA">
      <button
        className="fmr-crear-volver"
        aria-label="Cerrar editor"
        type="button"
        disabled={generation.busy}
        onClick={() => (changed ? setLeaving(true) : onClose())}
      >
        <FoxmindIcon name="arrow-left" />
        <span aria-hidden="true">Actividades</span>
      </button>
      <header className="fmr-crear-cab">
        <div>
          <h1>{sending || active ? 'Foxy está preparando tu propuesta' : review ? 'Revisá la propuesta' : 'Crear con Foxy'}</h1>
          <p>
            {review
              ? 'Cambiá lo que quieras. Al usarla se abre el editor, con la corrección y la entrega.'
              : `Para ${room.name}. Contale qué necesitás: vas a revisar todo antes de publicar.`}
          </p>
        </div>
        <ol className="fmr-tramo" aria-label="Etapas de edición">
          {['Pedido a Foxy', 'Revisá la propuesta'].map((label, index) => (
            <li
              key={label}
              data-estado={index < step ? 'hecho' : index === step ? 'ahora' : undefined}
              aria-current={index === step ? 'step' : undefined}
            >
              <div className="fmr-tramo-paso">
                <b>{index < step ? <FoxmindIcon name="check" /> : index + 1}</b>
                <span>{label}</span>
              </div>
            </li>
          ))}
        </ol>
      </header>
      <h2 className="fmr-solo-lector">{review ? 'Armá el contenido' : 'Foxy está preparando tu propuesta'}</h2>
      {configError ? <p className="fmr-crear-aviso" data-tipo="error" role="alert">{configError}</p> : null}
      {generation.error ? <p className="fmr-crear-aviso" data-tipo="error" role="alert">{generation.error}</p> : null}
      {sending || active ? (
        <div className="fmr-crear-tarjeta fmr-foxy-carga">
          <img src={rediseñoFoxy.pensando.src} alt="" width={80} height={112} />
          <AiProgress state={active ? (view.state as 'QUEUED' | 'RUNNING') : 'SENDING'} task="activity" />
        </div>
      ) : null}
      {!settingsOpen && !active && !sending ? (
        <div className="fmr-foxy-acciones">
          <button type="button" className={claseBoton({ tamano: 'ch' })} onClick={openSettings}>
            {review ? 'Editar alcance e idea' : 'Abrir alcance e idea'}
          </button>
        </div>
      ) : null}
      <section
        className="education-generation-settings fmr-crear-pila"
        hidden={!settingsOpen || !!active || sending}
        aria-labelledby="activity-generation-settings-heading"
      >
        <h3 className="fmr-crear-sec" id="activity-generation-settings-heading" ref={settingsHeading} tabIndex={-1}>
          Alcance e idea
        </h3>
        <GenerationSetup
          room={room}
          value={form}
          update={value => {
            setForm(value);
            setSettingsEdited(true);
          }}
          sources={generation.sources}
          disabled={generation.busy || Boolean(active) || uncertain || !editable}
          generate={async value => {
            if (editable) await prepare(value);
          }}
        />
      </section>
      {view && !active ? (
        <section className="fmr-crear-tarjeta fmr-foxy-estado" aria-label="Estado de generación">
          <h4 className="fmr-crear-sub">{generationStates[view.state] ?? view.state}</h4>
          {view.error ? (
            <p className="fmr-crear-aviso" data-tipo="error">{generationErrors[view.error] ?? 'No se pudo completar esta generación.'}</p>
          ) : null}
          {view.state === 'STALE' ? (
            <p className="fmr-crear-aviso">El programa o alguna fuente cambió. Revisa las fuentes y solicita una propuesta nueva.</p>
          ) : null}
          <div className="fmr-foxy-acciones">
            {view.missingInformation?.length ? (
              <button type="button" className={claseBoton({ tamano: 'ch' })} aria-haspopup="dialog" onClick={() => setPanel('missing')}>
                Detalle de la información faltante
              </button>
            ) : null}
            {view.sourceReport?.length ? (
              <button type="button" className={claseBoton({ tamano: 'ch' })} aria-haspopup="dialog" onClick={() => setPanel('sources')}>
                Lectura de las fuentes
              </button>
            ) : null}
            {view.state === 'APPLIED' && view.appliedActivityId ? (
              <button className={claseBoton({ tamano: 'ch' })} disabled={generation.busy} onClick={() => void generation.openApplied(view.appliedActivityId!)}>
                Abrir borrador creado
              </button>
            ) : null}
            {view.state === 'READY' && view.proposal && review?.id !== view.id ? (
              <button className={claseBoton({ tamano: 'ch' })} disabled={generation.busy} onClick={() => accept(view)}>
                Revisar esta propuesta
              </button>
            ) : null}
            {['READY', 'FAILED', 'STALE'].includes(view.state) && editable ? (
              <button
                className={claseBoton({ tamano: 'ch' })}
                disabled={generation.busy}
                onClick={() => {
                  openSettings();
                  setRegenerating(true);
                }}
              >
                <FoxmindIcon name="refresh" />
                Preparar regeneración completa
              </button>
            ) : null}
          </div>
          {regenerating ? (
            <div className="fmr-crear-aviso">
              <p>
                Se creará otra propuesta con los parámetros y fuentes del formulario. La anterior y tus ediciones siguen
                disponibles hasta que elijas reemplazarlas.
              </p>
              {view.error === 'PROVIDER_OUTCOME_UNKNOWN' ? (
                <label className="fmr-h-check">
                  <input type="checkbox" checked={charge} onChange={e => setCharge(e.target.checked)} />
                  Entiendo que el intento anterior puede haber consumido cuota y esta generación puede generar otro
                  cargo.
                </label>
              ) : null}
              <div className="fmr-foxy-acciones">
                <button
                  className={claseBoton({ variante: 'primario', tamano: 'ch' })}
                  disabled={generation.busy || (view.error === 'PROVIDER_OUTCOME_UNKNOWN' && !charge)}
                  onClick={() => {
                    const next = prepare(form, view);
                    if (next) setRegenerating(false);
                  }}
                >
                  Confirmar nueva generación
                </button>
                <button className={claseBoton({ tamano: 'ch' })} onClick={() => setRegenerating(false)}>Cancelar regeneración</button>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}
      {replacement ? (
        <div className="fmr-crear-aviso" role="alert">
          <p>
            Hay ediciones locales. ¿Reemplazarlas por esta propuesta guardada? La versión del servidor anterior
            permanece en Generaciones recientes.
          </p>
          <div className="fmr-foxy-acciones">
            <button
              className={claseBoton({ tamano: 'ch' })}
              onClick={() => {
                if (replacement.proposal)
                  setReview({ id: replacement.id, proposal: structuredClone(replacement.proposal) });
                setDirty(false);
                setReplacement(null);
              }}
            >
              Reemplazar ediciones
            </button>
            <button className={claseBoton({ tamano: 'ch' })} onClick={() => setReplacement(null)}>Conservar ediciones</button>
          </div>
        </div>
      ) : null}
      {review ? (
        <>
          <div className="fmr-crear-tarjeta fmr-foxy-propuesta">
            <img src="/brand/foxy-mark-128.webp" alt="" width={34} height={34} />
            <p>
              <strong>Propuesta de Foxy</strong>
              {leidas ? ` · leyó ${leidas} ${leidas === 1 ? 'material' : 'materiales'}` : ''}. Es un punto de partida:
              cambiá lo que quieras.
            </p>
          </div>
          {settingsEdited ? (
            <p className="fmr-crear-aviso">El alcance, la idea o la configuración cambiaron. Generá otra propuesta para usarlos.</p>
          ) : null}
          <p className="fmr-crear-estado" role="status">{dirty ? 'Propuesta editada sin aplicar.' : `Propuesta lista · ${review.proposal.title}`}</p>
          <ActivityGenerationProposal
            key={review.id}
            proposal={review.proposal}
            sources={generation.sources}
            disabled={generation.busy || !editable}
            update={proposal => {
              setReview({ ...review, proposal });
              setDirty(true);
            }}
          />
          {invalidRubric ? <p className="fmr-crear-aviso" data-tipo="error" role="alert">Revisá los criterios y comprobá que sus pesos sumen 100 %.</p> : null}
        </>
      ) : null}
      <footer className="fmr-crear-pie">
        <span className="fmr-foxy-acciones">
          <button type="button" className={claseBoton({ variante: 'plano', tamano: 'ch' })} aria-haspopup="dialog" onClick={() => setPanel('history')}>
            Generaciones recientes
          </button>
          <button type="button" className={claseBoton({ variante: 'plano', tamano: 'ch' })} disabled={generation.busy} onClick={() => void generation.refresh()}>
            Actualizar fuentes y generaciones
          </button>
        </span>
        {review ? (
          <button
            type="button"
            className={claseBoton({ variante: 'primario', tamano: 'gr' })}
            title="El borrador se abre en el mismo editor que usás para crear una actividad a mano."
            disabled={
              generation.busy ||
              !editable ||
              settingsEdited ||
              invalidRubric ||
              view?.id !== review.id ||
              view.state !== 'READY'
            }
            onClick={() => void generation.apply(review.id, review.proposal)}
          >
            Usar propuesta revisada como borrador
            <FoxmindIcon name="arrow-right" />
          </button>
        ) : null}
      </footer>
      {panel === 'history' ? (
        <Dialogo titulo="Generaciones recientes" onClose={() => setPanel(null)}>
          {!generation.jobs.length ? (
            <p>No hay generaciones recientes.</p>
          ) : (
            <ul className="fmr-foxy-lista">
              {generation.jobs.map(job => (
                <li key={job.id}>
                  {generationStates[job.state] ?? job.state}
                  {job.createdAt ? ` · ${new Date(job.createdAt).toLocaleString('es')}` : ''}
                  <button
                    type="button"
                    className={claseBoton({ tamano: 'ch' })}
                    disabled={generation.busy}
                    onClick={() => {
                      setForm({
                        ...defaultGenerationForm(),
                        type: job.type,
                        topicIds: job.topicIds,
                        teacherBrief: job.teacherBrief ?? '',
                        counts: defaultGenerationCounts(job.type),
                      });
                      setSettingsEdited(false);
                      setSettingsOpen(false);
                      setPanel(null);
                      void generation.open(job.id);
                    }}
                  >
                    Recuperar generación
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Dialogo>
      ) : null}
      {panel === 'sources' && view?.sourceReport?.length ? (
        <Dialogo titulo="Lectura de las fuentes" onClose={() => setPanel(null)}>
          <ul className="fmr-foxy-lista">
            {view.sourceReport.map(source => (
              <li key={source.sourceId}>
                {generationSourceTitle(source.sourceId, generation.sources)} ·{' '}
                {source.status === 'READ' ? 'Lectura completada' : 'Revisar fuente'}
                {source.pageCount !== null
                  ? ` · ${source.pageCount} ${source.pageCount === 1 ? 'página' : 'páginas'}`
                  : ''}
                {source.warnings.map(warning => (
                  <p key={warning}>{generationWarnings[warning] ?? warning}</p>
                ))}
              </li>
            ))}
          </ul>
        </Dialogo>
      ) : null}
      {panel === 'missing' && view?.missingInformation?.length ? (
        <Dialogo titulo="Detalle de la información faltante" onClose={() => setPanel(null)}>
          <ul className="fmr-foxy-lista">
            {view.missingInformation.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </Dialogo>
      ) : null}
      {leaving ? (
        <Dialogo
          titulo="Salir de la propuesta"
          onClose={() => setLeaving(false)}
          pie={
            <>
              <button type="button" className={claseBoton({})} onClick={onClose}>
                Descartar cambios
              </button>
              <button type="button" className={claseBoton({ variante: 'primario' })} onClick={() => setLeaving(false)}>
                Seguir editando
              </button>
            </>
          }
        >
          <p>
            Podés recuperar la propuesta original en Generaciones recientes. Si salís, se descartan los cambios que
            todavía no aplicaste al borrador.
          </p>
        </Dialogo>
      ) : null}
    </section>
  );
}
