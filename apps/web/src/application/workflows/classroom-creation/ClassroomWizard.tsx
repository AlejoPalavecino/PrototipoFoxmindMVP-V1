'use client';
import { preload } from 'react-dom';
import { extractionMessage } from '../../../features/curriculum/index.ts';
import {
  ClassroomProcessing,
  type ClassroomProcessStage,
  WizardGeneral,
  ClassroomWizardCover,
  WizardReview,
  createClassroomCreationOperations,
  createClassroomDraftPersistence,
  useClassroomPlanFile,
  classroomGeneralProblem,
  classroomPlanFileProblem,
  classroomPlanProblem,
} from '../../../features/classrooms/index.ts';
import { useEffect, useRef, useState, useMemo } from 'react';
import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import type { Draft, Payload } from '../../../../../../src/core/contracts/classrooms.ts';
import { WizardPlan, WizardPlanSource } from '../../../features/curriculum/index.ts';
import { WizardSuggestions } from '../../../features/curriculum/index.ts';
import { usePlanExtraction } from '../../../features/curriculum/index.ts';
import { classroomZones } from '../../../features/curriculum/index.ts';
import { AiProgress, FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { claseBoton, Dialogo, RielAsistente, Nota } from '../../../../../shared-ui/rediseno/index.ts';

const steps = [
  {
    label: 'Tu aula',
    detail: 'Nombre, grupo y portada',
    heading: 'Dale identidad a tu aula',
    description: 'Un nombre, un grupo y una portada que los represente.',
  },
  {
    label: 'El programa',
    detail: 'Tu material como punto de partida',
    heading: 'Todo empieza con una buena base',
    description: 'Sumá tu programa y elegí cómo organizarlo.',
  },
  {
    label: 'El recorrido',
    detail: 'Unidades y temas a tu manera',
    heading: 'Un recorrido que invita a aprender',
    description: 'Ajustá la propuesta para que tenga tu forma de enseñar.',
  },
  {
    label: 'Todo listo',
    detail: 'Una última mirada antes de crear',
    heading: 'Tu aula está a un paso',
    description: 'Revisá los detalles. Todavía podés cambiar lo que necesites.',
  },
];
export function Wizard({
  api,
  draft,
  onExit,
  onPublished,
}: {
  api: ClassroomClient;
  draft: Draft;
  onExit: () => void;
  onPublished: (id: string, code: string | null) => void;
}) {
  const [payload, setPayload] = useState<Payload>(() => ({
    ...draft.payload,
    coverKey: draft.payload.coverKey ?? 'literature',
    academicYear: draft.payload.academicYear ?? new Date().getFullYear(),
    timezone: draft.payload.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
  }));
  const [changingZone, setChangingZone] = useState(false);
  // El paso actual y el más lejano al que llegó el docente: el riel deja ir a cualquiera de ellos (5h).
  const [{ paso: step, alcanzado }, setNavegacion] = useState<{ paso: number; alcanzado: number }>(() => ({ paso: draft.payload.wizardStep ?? 0, alcanzado: draft.payload.wizardStep ?? 0 }));
  const setStep = (paso: number) => setNavegacion(actual => ({ paso, alcanzado: Math.max(actual.alcanzado, paso) }));
  const [status, setStatus] = useState('Borrador guardado'),
    [error, setError] = useState('');
  const zones = useMemo(() => classroomZones(payload.timezone ?? 'UTC'), [payload.timezone]);
  const [publishing, setPublishing] = useState(false);
  const [removedUnits, setRemovedUnits] = useState<Payload['units']>();
  const [method, setMethod] = useState<'ai' | 'manual' | null>(draft.payload.wizardMethod ?? null);
  const [analyze, setAnalyze] = useState(false),
    [navigating, setNavigating] = useState(false);
  const [processDismissed, setProcessDismissed] = useState(false);
  const actionLock = useRef(false),
    heading = useRef<HTMLHeadingElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const latest = useRef(payload);
  const mounted = useRef(true);
  const operations = useMemo(() => createClassroomCreationOperations(api), [api]);
  const persistence = useRef(
    createClassroomDraftPersistence(operations, draft, () => latest.current, {
      status: value => {
        if (mounted.current) setStatus(value);
      },
      error: failure => {
        if (mounted.current) setError(failure.message);
      },
    }),
  );
  persistence.current.useOperations(operations);
  const save = persistence.current.save;
  const fileOperations = useMemo(
    () => ({
      upload: (file: File) => api.upload(draft.id, file),
      status: (id: string, signal?: AbortSignal) => api.fileStatus(id, signal),
    }),
    [api, draft.id],
  );
  const planFile = useClassroomPlanFile(fileOperations, payload.planFileId, actionLock, mounted, {
    selected: id => setPayload(previous => ({ ...previous, planFileId: id })),
    start: () => {
      setProcessDismissed(false);
      setAnalyze(false);
    },
    error: setError,
  });
  const { file, uploading, uploadName, uploadFailure } = planFile;
  const upload = async (chosen: File | undefined) => {
    if (!blocked) await planFile.upload(chosen);
  };

  latest.current = payload;
  useEffect(() => {
    preload('/foxmind/classroom-world.webp', { as: 'image' });
    preload('/foxmind/foxy.webp', { as: 'image' });
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const extraction = usePlanExtraction({
    api,
    draftId: draft.id,
    readyFileId:
      analyze && method === 'ai' && !uploading && file?.ready && file.id === payload.planFileId ? file.id : undefined,
    save,
    getDraft: () => ({ ...draft, payload: latest.current, revision: persistence.current.revision() }),
    serialize: persistence.current.serialize,
    onApplied: result => {
      latest.current = result.draft.payload;
      persistence.current.accept(result.draft);
      setPayload(result.draft.payload);
      setRemovedUnits(undefined);
      setStatus('Borrador guardado');
    },
  });
  const blocked = uploading || publishing || navigating || extraction.busy;
  useEffect(() => {
    heading.current?.focus();
  }, [step]);
  useEffect(() => {
    if (persistence.current.isSaved(payload)) return;
    setStatus('Cambios sin guardar');
    const timer = setTimeout(() => {
      void save().catch(() => {});
    }, 650);
    return () => clearTimeout(timer);
  }, [payload, save]);
  useEffect(() => {
    const prevent = (event: BeforeUnloadEvent) => {
      if (uploading || status !== 'Borrador guardado') {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', prevent);
    return () => window.removeEventListener('beforeunload', prevent);
  }, [status, uploading]);
  const update = (key: keyof Payload, value: unknown) => setPayload(previous => ({ ...previous, [key]: value }));
  const validateGeneral = () => classroomGeneralProblem(payload);
  const validateFile = () => classroomPlanFileProblem(payload, file);
  const validatePlan = () =>
    classroomPlanProblem(payload, method === 'ai' && analyze && extraction.view?.state !== 'APPLIED');
  async function next() {
    if (blocked || actionLock.current) return;
    setError('');
    const message =
      step === 0
        ? validateGeneral()
        : step === 1
          ? validateFile() || (!method ? 'Elegí analizar con IA o cargar el plan de forma manual.' : '')
          : step === 2
            ? validateFile() || validatePlan()
            : '';
    if (message) {
      setError(message);
      return;
    }
    actionLock.current = true;
    setNavigating(true);
    try {
      if (step === 0 || step === 2) {
        const normalized = {
          ...latest.current,
          name: latest.current.name?.trim(),
          subject: latest.current.subject?.trim(),
          division: latest.current.division?.trim(),
          units: latest.current.units?.map(unit => ({
            name: unit.name.trim(),
            topics: unit.topics.map(topic => ({ name: topic.name.trim() })),
          })),
        };
        latest.current = normalized;
        setPayload(normalized);
      }
      const progressing = { ...latest.current, wizardStep: (step + 1) as 0 | 1 | 2 | 3, wizardMethod: method };
      if (step === 1 && method === 'manual' && !progressing.units?.length)
        progressing.units = [{ name: '', topics: [{ name: '' }] }];
      latest.current = progressing;
      setPayload(progressing);
      await save();
      if (step === 1) {
        setProcessDismissed(false);
        setAnalyze(method === 'ai');
      }
      setStep(step + 1);
      if (step === 2) setRemovedUnits(undefined);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      actionLock.current = false;
      setNavigating(false);
    }
  }
  async function publish() {
    if (blocked || actionLock.current || step !== 3) return;
    const message = validateGeneral() || validateFile() || validatePlan();
    if (message) {
      setError(message);
      return;
    }
    actionLock.current = true;
    setPublishing(true);
    setError('');
    try {
      await save();
      const result = await persistence.current.publish();
      onPublished(result.id, result.code);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      actionLock.current = false;
      setPublishing(false);
    }
  }
  const saveAndExit = () => {
    if (blocked || actionLock.current) return;
    actionLock.current = true;
    setNavigating(true);
    void save()
      .then(onExit)
      .catch(e => setError(e.message))
      .finally(() => {
        actionLock.current = false;
        setNavigating(false);
      });
  };
  const updateUnits = (units: NonNullable<Payload['units']>) => {
    setRemovedUnits(undefined);
    update('units', units);
  };
  const planOptions = {
    file,
    uploading,
    disabled: blocked,
    inputRef: fileInputRef,
    units: payload.units,
    onUnits: updateUnits,
    onRemoveUnits: (units: NonNullable<Payload['units']>) => {
      updateUnits(units);
      setRemovedUnits(payload.units);
    },
    onUndoRemove: removedUnits ? () => updateUnits(removedUnits) : undefined,
    onRemoveFile: () => {
      planFile.remove();
      setAnalyze(false);
      update('planFileId', undefined);
    },
    fileUrl: (id: string) => api.fileUrl(id),
    onFile: upload,
    onError: setError,
    onRefresh: async () => {
      if (!blocked) await planFile.refresh();
    },
  };
  const fileRejected = Boolean(
    file && (file.rejectionCode || file.validation === 'REJECTED' || ['REJECTED', 'ERROR'].includes(file.scan)),
  );
  const filePending = Boolean(file && !file.ready && !fileRejected);
  const analysisPending =
    analyze &&
    method === 'ai' &&
    ((!extraction.view && !extraction.message) || ['QUEUED', 'RUNNING'].includes(extraction.view?.state ?? ''));
  const analysisFailed = analyze && method === 'ai' && (extraction.messageError || extraction.view?.state === 'FAILED');
  const processStage: ClassroomProcessStage | null = uploading
    ? uploadName
      ? 'upload'
      : 'validation'
    : uploadFailure || fileRejected
      ? 'upload-error'
      : filePending
        ? 'validation'
        : analysisFailed
          ? 'analysis-error'
          : analysisPending
            ? extraction.view?.state === 'RUNNING'
              ? 'running'
              : extraction.view?.state === 'QUEUED'
                ? 'queued'
                : 'sending'
            : null;
  const backToProgram = () => {
    setProcessDismissed(true);
    setStep(1);
    const moved = { ...latest.current, wizardStep: 1 as const, wizardMethod: method };
    latest.current = moved;
    setPayload(moved);
  };
  if (processStage && !processDismissed)
    return (
      <ClassroomProcessing
        key="processing"
        stage={processStage}
        consultationFailed={Boolean(analysisPending && extraction.messageError)}
        message={
          analysisPending && extraction.messageError
            ? 'No pudimos consultar el estado del análisis. Podés volver a consultarlo sin iniciar otra generación.'
            : processStage === 'analysis-error'
              ? extraction.message || extractionMessage(extraction.view?.error)
              : uploadFailure || error || 'El archivo no está aprobado. Elegí otro archivo para continuar.'
        }
        retrying={extraction.busy}
        onBack={backToProgram}
        retryLabel={
          processStage === 'upload-error'
            ? 'Consultar estado'
            : analysisPending
              ? 'Consultar análisis'
              : 'Volver a intentar'
        }
        onRetry={
          processStage === 'upload-error' && filePending
            ? () => {
                void planOptions.onRefresh();
              }
            : processStage === 'analysis-error'
              ? analysisPending
                ? () => {
                    void extraction.refresh();
                  }
                : extraction.view?.retryable
                  ? () => {
                      void extraction.retry();
                    }
                  : undefined
              : undefined
        }
        onManual={
          processStage === 'analysis-error'
            ? () => {
                extraction.cancel();
                setAnalyze(false);
                setMethod('manual');
                setProcessDismissed(true);
                setStep(2);
                setError('');
                const manual = { ...latest.current, wizardMethod: 'manual' as const, wizardStep: 2 as const };
                latest.current = manual;
                setPayload(manual);
              }
            : undefined
        }
      />
    );
  const goTo = (target: number) => {
    if (!blocked) {
      setError('');
      setStep(target);
      const moved = { ...latest.current, wizardStep: target as 0 | 1 | 2 | 3, wizardMethod: method };
      latest.current = moved;
      setPayload(moved);
    }
  };
  // Saltar hacia adelante por el riel exige que los pasos intermedios sigan siendo válidos (AU-3).
  const puedeIr = (destino: number) =>
    destino <= step ||
    (!validateGeneral() &&
      (destino < 2 || (!validateFile() && Boolean(method))) &&
      (destino < 3 || !validatePlan()));
  const action =
    step === 3
      ? 'Crear mi aula'
      : step === 1
        ? method === 'ai'
          ? 'Preparar con Foxy'
          : method === 'manual'
            ? 'Armar mi recorrido'
            : 'Continuar'
        : 'Continuar';
  const continueManually = () => {
    extraction.cancel();
    setMethod('manual');
    update('wizardMethod', 'manual');
    setAnalyze(false);
    setError('');
  };
  return (
    <Dialogo key="wizard" titulo="Crear un aula" clase="fmr-asist" cerrarAfuera={false} onClose={saveAndExit}>
      <form
        className="fmr-asist-form"
        data-wizard-step={step}
        aria-busy={blocked}
        onSubmit={event => {
          event.preventDefault();
          if (!blocked) void (step === 3 ? publish() : next());
        }}
      >
        <RielAsistente pasos={steps} paso={step} alcanzado={alcanzado} bloqueado={blocked} puedeIr={puedeIr} onIr={goTo}
          portada={payload.coverKey} nombre={payload.name} grupo={payload.division} />
        <section className="fmr-asist-cuerpo">
          <header>
            <span className="fmr-asist-n">Paso {step + 1} de 4</span>
            <h3 ref={heading} tabIndex={-1}>
              {steps[step].heading}
            </h3>
            <p>{steps[step].description}</p>
          </header>
          <div className="fmr-asist-area">
            {error ? <Nota tono="error">{error}</Nota> : null}
            <div key={step} className="class-step-content fmr-asist-contenido">
              <fieldset disabled={blocked}>
                {step === 0 ? (
                  <>
                    <WizardGeneral
                      payload={payload}
                      zones={zones}
                      onUpdate={update}
                      changingZone={changingZone}
                      onToggleZone={() => setChangingZone(value => !value)}
                    />
                    <ClassroomWizardCover payload={payload} onUpdate={update} />
                  </>
                ) : step === 1 ? (
                  <>
                    <WizardPlanSource {...planOptions} />
                    {processDismissed && processStage ? (
                      <div className="class-process-background fmr-asist-fondo" role="status">
                        <p>
                          {analysisPending
                            ? 'El análisis puede continuar en el servidor. No hace falta volver a enviarlo.'
                            : filePending || uploading
                              ? 'Tu programa se está procesando. No hace falta volver a subirlo.'
                              : 'Podés consultar el resultado del procesamiento.'}
                        </p>
                        <button type="button" onClick={() => setProcessDismissed(false)}>
                          Ver estado
                        </button>
                      </div>
                    ) : null}
                    <fieldset className="class-methods fmr-asist-metodos" disabled={!file?.ready || file.id !== payload.planFileId}>
                      <legend>¿Cómo querés preparar el recorrido?</legend>
                      <p>Elegí el punto de partida. Vas a poder editar todo después.</p>
                      <label className="class-method fmr-asist-metodo">
                        <input
                          type="radio"
                          name="plan-method"
                          value="ai"
                          checked={method === 'ai'}
                          onChange={() => {
                            setMethod('ai');
                            update('wizardMethod', 'ai');
                            setAnalyze(false);
                          }}
                        />
                        <span className="method-icon fmr-asist-metodo-icono">
                          <FoxmindIcon name="spark" />
                        </span>
                        <span>
                          <b>Prepararlo con Foxy</b>
                          <small>Una propuesta de unidades y temas a partir de tu programa.</small>
                        </span>
                      </label>
                      <label className="class-method fmr-asist-metodo">
                        <input
                          type="radio"
                          name="plan-method"
                          value="manual"
                          checked={method === 'manual'}
                          onChange={() => {
                            setMethod('manual');
                            update('wizardMethod', 'manual');
                            setAnalyze(false);
                          }}
                        />
                        <span className="method-icon fmr-asist-metodo-icono">
                          <FoxmindIcon name="edit" />
                        </span>
                        <span>
                          <b>Armarlo a mano</b>
                          <small>Organizá las unidades y los temas con tu propia mirada.</small>
                        </span>
                      </label>
                    </fieldset>
                    {!file?.ready ? (
                      <p className="class-file-hint fmr-asist-pista">Primero cargá el programa para elegir cómo seguir.</p>
                    ) : null}
                  </>
                ) : step === 2 ? (
                  <>
                    {!file?.ready ? (
                      <Nota>Estamos verificando el programa. Si necesitás reemplazarlo, volvé a El programa.</Nota>
                    ) : null}
                    {method === 'ai' && !analyze && !payload.units?.length ? (
                      <div className="fmr-asist-foxy">
                        <FoxmindIcon name="spark" /><p>Foxy lee el programa y propone unidades y temas. Después los revisás uno por uno.</p>
                        <button type="button" className={claseBoton({ variante: 'primario' })} disabled={blocked || !file?.ready || file.id !== payload.planFileId}
                          onClick={() => setAnalyze(true)}>Preparar con Foxy</button>
                      </div>
                    ) : null}
                    {method === 'ai' && analyze && !extraction.view && !extraction.message ? (
                      <AiProgress state="SENDING" task="plan" />
                    ) : null}
                    {method === 'ai' && analyze ? (
                      <>
                        <WizardSuggestions
                          extraction={{ ...extraction, cancel: continueManually }}
                          hasUnits={Boolean(payload.units?.length)}
                          review
                        />
                        {!extraction.view ? (
                          <button type="button" className={`${claseBoton({ variante: 'plano' })} fmr-asist-manual`} disabled={blocked} onClick={continueManually}>
                            Continuar manualmente
                          </button>
                        ) : null}
                      </>
                    ) : null}
                    {method !== 'ai' ||
                    (!analyze && Boolean(payload.units?.length)) ||
                    extraction.view?.state === 'APPLIED' ? (
                      <>
                        <div className="class-plan-note fmr-asist-nota">
                          <FoxmindIcon name={method === 'ai' ? 'spark' : 'edit'} />
                          <p>
                            <b>{method === 'ai' ? 'Foxy acercó una primera idea.' : 'El recorrido lleva tu mirada.'}</b>{' '}
                            Revisá cada unidad y sus temas antes de continuar.
                          </p>
                        </div>
                        <WizardPlan {...planOptions} />
                      </>
                    ) : null}
                  </>
                ) : (
                  <WizardReview payload={payload} file={file} edit={goTo} />
                )}
              </fieldset>
            </div>

            <p
              className="fmr-asist-guardado"
              data-save-state={
                status === 'No se pudo guardar'
                  ? 'error'
                  : status === 'Borrador guardado' && !uploading && !publishing
                    ? 'saved'
                    : 'pending'
              }
              role="status"
              aria-live="polite"
            >
              {publishing ? (
                <>
                  <span className="fmr-asist-giro" aria-hidden="true" />
                  Creando tu aula…
                </>
              ) : uploading ? (
                <>
                  <span className="fmr-asist-giro" aria-hidden="true" />
                  {uploadName ? `Subiendo y validando «${uploadName}»…` : 'Consultando el estado del plan…'}
                </>
              ) : (
                status
              )}
            </p>
          </div>
          <footer>
            <button type="button" className={claseBoton({ variante: 'plano' })} disabled={blocked} onClick={saveAndExit}>
              <FoxmindIcon name="folder" />
              Guardar y salir
            </button>
            <div className="fmr-asist-acciones">
              {step > 0 ? (
                <button type="button" className={claseBoton({})} disabled={blocked} onClick={() => goTo(step - 1)}>
                  <FoxmindIcon name="arrow-left" />
                  Atrás
                </button>
              ) : null}
              <button
                type="submit"
                className={claseBoton({ variante: 'primario' })}
                disabled={
                  blocked ||
                  (step > 1 && (!file?.ready || file.id !== payload.planFileId)) ||
                  (step === 1 && (!file?.ready || file.id !== payload.planFileId || !method))
                }
              >
                {publishing ? 'Creando aula…' : navigating ? 'Guardando…' : action}
                <FoxmindIcon name={step === 3 ? 'check' : step === 1 && method === 'ai' ? 'spark' : 'arrow-right'} />
              </button>
            </div>
          </footer>
        </section>
      </form>
    </Dialogo>
  );
}
