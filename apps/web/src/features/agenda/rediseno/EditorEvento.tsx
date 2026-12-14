import { useEffect, useId, useRef, useState, type RefObject } from 'react';
import type { EventKind, PrivateEvent } from '../../../../../../src/core/domain/agenda/index.ts';
import { Boton, Desplegable, Dialogo, claseBoton, Nota, useConfirmar } from '../../../../../shared-ui/rediseno/index.ts';
import type { AgendaClient } from '../api/api.ts';
import { useEventEditor } from '../event-editor/useEventEditor.ts';
import { eventDraft } from '../event-editor/event-draft.ts';
import { draftSummary } from '../event-editor/event-summary.ts';
import { eventColorLabel } from '../model/event-colors.ts';
import type { DraftIssue, EventEditorOutcome } from '../event-editor/event-draft-types.ts';
import { CamposEvento } from './CamposEvento.tsx';
import { useColoresTipo } from '../../../shared/colores-tipo-agenda.ts';

type Alcance = 'single' | 'series';
type Descarte = 'close' | Alcance;
type Props = {
  api: AgendaClient; event?: PrivateEvent; day: string; zone: string;
  onClose: () => void; onSaved: (outcome: EventEditorOutcome) => void;
  occurrenceDate?: string; initialScope?: Alcance;
  /** El tipo con que nace un evento nuevo (12b): Reunión para el docente, Estudio para el estudiante. */
  tipoNuevo?: EventKind;
};

/**
 * Crear o editar un evento propio (corte 12, parte 12a.2). La lógica es la del editor anterior (`useEventEditor`):
 * escritura idempotente, conflicto de revisión con «Revisar versión guardada», alcance de una fecha o toda la serie.
 * Cerrar con cambios pide confirmar el descarte dentro del mismo diálogo; «Seguir editando» conserva los campos y el foco.
 */
export function EditorEvento({ api, event, day, zone, onClose, onSaved, occurrenceDate, initialScope, tipoNuevo }: Props) {
  const [alcance, setAlcance] = useState<Alcance>(initialScope ?? (occurrenceDate ? 'single' : 'series'));
  const unaFecha = !!event && event.repeat.kind !== 'NONE' && alcance === 'single' ? occurrenceDate : undefined;
  const confirmacion = useConfirmar(), volverAGuardar = useRef(false), formId = useId();
  // Guardar sobre una serie alcanza también sus fechas pasadas: se pregunta con un diálogo propio, no con el del navegador.
  const editor = useEventEditor(api, event, day, zone, onSaved, unaFecha, tipoNuevo, async mensaje => {
    const sigue = await confirmacion.esperar({ titulo: '¿Querés continuar?', mensaje, seguir: 'Seguir editando' });
    volverAGuardar.current = !sigue; // el botón de guardar está bloqueado mientras se pregunta: el foco vuelve cuando se libera
    return sigue;
  });
  const [descarte, setDescarte] = useState<Descarte | null>(null);
  const formulario = useRef<HTMLFormElement>(null), seguir = useRef<HTMLButtonElement>(null), volverA = useRef<HTMLElement | null>(null);
  const coloresTipo = useColoresTipo();

  useFocoEnFalla(formulario, editor.issues, editor.busy);
  useEffect(() => {
    if (editor.busy || !volverAGuardar.current) return;
    volverAGuardar.current = false;
    formulario.current?.ownerDocument.querySelector<HTMLElement>(`button[form="${formId}"]`)?.focus({ preventScroll: true });
  }, [editor.busy, formId]);
  useEffect(() => {
    if (descarte) { seguir.current?.focus({ preventScroll: true }); return; }
    const destino = volverA.current;
    volverA.current = null;
    if (destino?.isConnected) destino.focus({ preventScroll: true });
  }, [descarte]);

  function aplicar(accion: Descarte) {
    if (accion === 'close') onClose();
    else { setAlcance(accion); setDescarte(null); }
  }
  function pedir(accion: Descarte) {
    if (editor.busy) return;
    if (!editor.dirty) return aplicar(accion);
    const activo = formulario.current?.ownerDocument?.activeElement;
    volverA.current = activo && 'focus' in activo ? activo as HTMLElement : null;
    setDescarte(accion);
  }
  const retomar = () => setDescarte(null);
  const cerrar = () => (descarte ? retomar() : pedir('close'));

  const serie = !!event && event.repeat.kind !== 'NONE';
  // Un solo diálogo: con el descarte a la vista, el formulario queda montado y oculto para devolverle el foco al volver.
  return <Dialogo titulo={descarte ? '¿Descartás los cambios?' : event ? 'Editar evento' : 'Crear evento'}
    sub={descarte ? undefined : 'Sólo lo ves vos. No cambia actividades ni fechas de entrega.'} onClose={cerrar} pie={descarte ? <>
      <button ref={seguir} type="button" className={claseBoton()} onClick={retomar}>Seguir editando</button>
      <Boton variante="primario" className="fmr-ag-peligro" onClick={() => aplicar(descarte)}>Descartar cambios</Boton>
    </> : <>
      <Boton disabled={editor.busy} onClick={cerrar}>Cancelar</Boton>
      <Boton type="submit" form={formId} variante="primario" disabled={editor.conflict} ocupado={editor.busy}>
        {editor.busy ? 'Guardando…' : event ? 'Guardar cambios' : 'Crear evento'}</Boton>
    </>}>
    <form id={formId} ref={formulario} className="fmr-ag-form" noValidate hidden={!!descarte}
      onSubmit={envio => { envio.preventDefault(); if (!descarte) void editor.save(); }}>
      {!initialScope && serie && occurrenceDate ? <div className="fmr-campo">
        <label htmlFor={`${formId}-alcance`}>Aplicar a</label>
        <Desplegable id={`${formId}-alcance-lista`} botonId={`${formId}-alcance`} label="Aplicar cambios del evento" value={alcance} disabled={editor.busy}
          options={[{ value: 'single', label: 'Solo este evento' }, { value: 'series', label: 'Toda la serie' }]}
          onChange={value => pedir(value as Alcance)} />
      </div> : !initialScope && serie ? <Nota>Estás editando toda la serie, incluidas sus fechas pasadas.</Nota> : null}
      <fieldset className="fmr-ag-campos" disabled={editor.busy}>
        {editor.error ? <Nota tono="error">{editor.error}</Nota> : null}
        {editor.conflict ? <Boton onClick={() => void editor.review()}>Revisar versión guardada y conservar mis cambios</Boton> : null}
        {editor.stored ? <VersionGuardada event={editor.stored} zone={zone} /> : null}
        <CamposEvento draft={editor.draft} onChange={editor.setDraft} issues={editor.issues} unaFecha={!!unaFecha} coloresTipo={coloresTipo} />
      </fieldset>
    </form>
    {descarte ? <>
      <p>{event ? 'El evento conserva su versión anterior hasta que guardes.' : 'Tu evento todavía no se guardó en la agenda.'}</p>
      <div className="fmr-ag-resumen"><p><strong>{editor.draft.title.trim() || 'Tu nuevo evento'}</strong><small>Tenés cambios sin guardar.</small></p></div>
    </> : null}
    {confirmacion.dialogo}
  </Dialogo>;
}

/** Con un error, el foco va al primer campo que lo tiene, cuando el editor ya no está guardando. */
function useFocoEnFalla(ref: RefObject<HTMLFormElement | null>, issues: readonly DraftIssue[], busy: boolean) {
  useEffect(() => {
    const form = ref.current, primero = issues[0];
    if (!form || !primero || busy) return;
    form.querySelector<HTMLElement>(`[name="${primero.field}"]`)?.focus();
  }, [ref, issues, busy]);
}

function VersionGuardada({ event, zone }: { event: PrivateEvent; zone: string }) {
  return <Nota como="div">
    <p><strong>Versión guardada: {event.title}</strong></p>
    <p>{event.description || 'Sin notas.'}</p>
    <p>{draftSummary(eventDraft(event, '', zone))}</p>
    <p>Color: {eventColorLabel(event.color)}</p>
    <p>Tus campos se conservaron. Revisalos antes de guardar sobre esta versión.</p>
  </Nota>;
}
