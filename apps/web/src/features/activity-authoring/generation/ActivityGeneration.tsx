'use client';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useResetOnChange } from '../../../../../shared-ui/use-reset-on-change.ts';
import type { ActivityProposal } from '../../../../../../src/core/domain/activities/activity-generation.ts';
import type { ActivityGenerationOperations } from '../model/authoring-operations.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import type { ClassroomCreationContext } from '../../../../../../src/core/contracts/academic-context.ts';
import { Boton, Dialogo, Marca, Nota } from '../../../../../shared-ui/rediseno/index.ts';
import { defaultGenerationCounts, defaultGenerationForm, type GenerationFormValue } from './ActivityGenerationForm.tsx';
import { GenerationSetup } from './GenerationSetup.tsx';
import { AiProgress, FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { ActivityGenerationProposal } from './ActivityGenerationProposal.tsx';
import {
  generationError,
  generationStates,
  generationWarnings,
  generationSourceTitle,
  type GenerationView,
} from './generation-feedback.ts';
import { CabeceraCrear } from '../drafting/CabeceraCrear.tsx';
import { parseEvaluationRubric } from '../../../../../../src/core/domain/grading/evaluation-rubric.ts';
import { useActivityGeneration } from './use-activity-generation.ts';

export function ActivityGeneration({
  api,
  room,
  onApplied,
  onClose,
  creationContext,
  initialRequest,
  onAMano,
}: {
  api: ActivityGenerationOperations;
  room: Detail;
  onApplied: (id: string, signal: AbortSignal) => Promise<void>;
  onClose: () => void;
  creationContext?: ClassroomCreationContext | null;
  initialRequest?: GenerationFormValue;
  /** Pasar a «Crear a mano» antes de pedir nada. */
  onAMano?: () => void;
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
  const settingsHeading = useRef<HTMLElement>(null);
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
  const leidas = review ? new Set((review.proposal.evidence ?? []).flatMap(item => item.references.map(ref => ref.sourceId))).size : 0;
  const revisable = view && ['READY', 'FAILED', 'STALE'].includes(view.state) && editable;
  const pedirOtra = () => { openSettings(); setRegenerating(true); };
  // Con la propuesta abierta y al día, su estado ya se ve en la franja: la tarjeta sólo aparece si hay algo más que resolver.
  const conEstado = view && !active && (view.state !== 'READY' || review?.id !== view.id || Boolean(view.error) || regenerating);
  return (
    <section className="fmr-crear" aria-label="Generar actividad con IA">
      <CabeceraCrear titulo={sending || active ? 'Foxy está armando la actividad' : review ? 'Revisá la propuesta' : 'Crear con Foxy'}
        sub={sending || active ? 'Vas a poder revisar y editar todo antes de compartirla.' : review ? 'Cambiá lo que quieras. Al usarla se guarda como borrador privado.'
          : 'Contale qué necesitás. Vas a revisar todo antes de publicar.'}
        volver="Volver a Actividades" disabled={generation.busy} pasos={['Pedido a Foxy', 'Contenido', 'Corrección y entrega']} paso={review || sending || active ? 1 : 0}
        onVolver={() => (changed ? setLeaving(true) : onClose())}
        otro={!review && !view && !sending && !changed && onAMano ? { pregunta: '¿Ya la tenés armada?', accion: 'Crear a mano', onElegir: onAMano } : undefined} />
      {configError ? <Nota tono="error">{configError}</Nota> : null}
      {generation.error ? <Nota tono="error">{generation.error}</Nota> : null}
      {sending || active ? (
        <AiProgress state={active ? (view.state as 'QUEUED' | 'RUNNING') : 'SENDING'} task="activity" />
      ) : null}
      {!settingsOpen && !active && !sending && !review ? (
        <div className="fmr-crear-acciones"><Boton tamano="ch" onClick={openSettings}>Abrir el pedido</Boton></div>
      ) : null}
      {conEstado ? (
        <section className="fmr-crear-tarjeta" aria-label="Estado de generación">
          <h2 className="fmr-crear-sec">{generationStates[view.state] ?? view.state}</h2>
          {view.error ? <Nota tono="error">{generationError(view.error) ?? 'No se pudo completar esta generación.'}</Nota> : null}
          {view.state === 'STALE' ? <Nota>El programa o alguna fuente cambió. Revisá las fuentes y pedí una propuesta nueva.</Nota> : null}
          <div className="fmr-crear-acciones">
            {view.missingInformation?.length ? <Boton tamano="ch" aria-haspopup="dialog" onClick={() => setPanel('missing')}>Qué información falta</Boton> : null}
            {view.sourceReport?.length ? <Boton tamano="ch" aria-haspopup="dialog" onClick={() => setPanel('sources')}>Lectura de las fuentes</Boton> : null}
            {view.state === 'APPLIED' && view.appliedActivityId
              ? <Boton tamano="ch" disabled={generation.busy} onClick={() => void generation.openApplied(view.appliedActivityId!)}>Abrir borrador creado</Boton> : null}
            {view.state === 'READY' && view.proposal && review?.id !== view.id
              ? <Boton tamano="ch" disabled={generation.busy} onClick={() => accept(view)}>Revisar esta propuesta</Boton> : null}
            {revisable && !regenerating ? <Boton tamano="ch" disabled={generation.busy} onClick={pedirOtra}><FoxmindIcon name="refresh" />Pedir otra versión</Boton> : null}
          </div>
          {regenerating ? (
            <Nota como="div">
              <p>Foxy arma otra propuesta con el pedido de abajo y usa saldo de IA. La anterior y tus cambios siguen disponibles hasta que elijas reemplazarlos.</p>
              {uncertain ? <Marca checked={charge} onChange={event => setCharge(event.target.checked)}>
                Entiendo que el intento anterior puede haber consumido cuota y esta generación puede generar otro cargo.</Marca> : null}
              <Boton variante="primario" tamano="ch" disabled={generation.busy || (uncertain && !charge)} onClick={() => { if (prepare(form, view)) setRegenerating(false); }}>
                Generar otra versión</Boton>
              <Boton tamano="ch" onClick={() => { setRegenerating(false); if (review) setSettingsOpen(false); }}>Cancelar</Boton>
            </Nota>
          ) : null}
        </section>
      ) : null}
      {replacement ? (
        <Nota como="div" rol="alert">
          <p>Hay cambios tuyos sin usar. ¿Los reemplazás por esta propuesta? La anterior queda en «Generaciones recientes».</p>
          <Boton tamano="ch" onClick={() => {
            if (replacement.proposal) setReview({ id: replacement.id, proposal: structuredClone(replacement.proposal) });
            setDirty(false);
            setReplacement(null);
          }}>Reemplazar mis cambios</Boton>
          <Boton tamano="ch" onClick={() => setReplacement(null)}>Conservar mis cambios</Boton>
        </Nota>
      ) : null}
      <section hidden={!settingsOpen || !!active || sending} aria-label="Pedido a Foxy" ref={settingsHeading} tabIndex={-1}>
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
      {review ? (
        <>
          <div className="fmr-foxy-propuesta">
            <img src="/brand/foxy-mark-128.webp" alt="" width={34} height={34} />
            <p>
              <strong>Propuesta de Foxy</strong>
              {leidas ? ` · leyó ${leidas} ${leidas === 1 ? 'material' : 'materiales'}` : ''}. Es un punto de partida:
              cambiá lo que quieras.
            </p>
            {revisable && !conEstado ? <span className="fmr-crear-acciones">
              {view.sourceReport?.length ? <Boton tamano="ch" variante="plano" aria-haspopup="dialog" onClick={() => setPanel('sources')}>Lectura de las fuentes</Boton> : null}
              <Boton tamano="ch" disabled={generation.busy} onClick={pedirOtra}><FoxmindIcon name="refresh" />Pedir otra versión</Boton></span> : null}
          </div>
          {settingsEdited ? <Nota>El pedido cambió. Generá otra versión para usarlo.</Nota> : null}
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
          {invalidRubric ? <Nota tono="error">Revisá los criterios y comprobá que sus pesos sumen 100 %.</Nota> : null}
        </>
      ) : null}
      <footer className="fmr-crear-pie">
        <span className="fmr-crear-acciones">
          <Boton variante="plano" tamano="ch" aria-haspopup="dialog" onClick={() => setPanel('history')}>Generaciones recientes</Boton>
          <Boton variante="plano" tamano="ch" disabled={generation.busy} onClick={() => void generation.refresh()}>Actualizar materiales</Boton>
        </span>
        {review ? <>
          <p className="fmr-crear-estado" role="status">{dirty ? 'Cambios sin guardar.' : 'Propuesta lista para revisar.'}</p>
          <Boton variante="primario" tamano="gr" title="El borrador se abre en el mismo editor que usás para crear una actividad a mano."
            disabled={generation.busy || !editable || settingsEdited || invalidRubric || view?.id !== review.id || view.state !== 'READY'}
            onClick={() => void generation.apply(review.id, review.proposal)}>Usar como borrador<FoxmindIcon name="arrow-right" /></Boton>
        </> : null}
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
                  <Boton tamano="ch" disabled={generation.busy}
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
                  </Boton>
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
        <Dialogo titulo="Qué información falta" onClose={() => setPanel(null)}>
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
              <Boton variante="plano" onClick={onClose}>Descartar cambios</Boton>
              <Boton variante="primario" onClick={() => setLeaving(false)}>Seguir editando</Boton>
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
