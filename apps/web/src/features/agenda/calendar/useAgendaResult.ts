import { useEffect, useRef, useState } from 'react';
import type { PrivateEvent } from '../../../../../../src/core/domain/agenda/index.ts';
import type { EventEditorOutcome } from '../event-editor/event-draft-types.ts';
import { eventFocusDay } from './event-result.ts';

export function useAgendaResult(view: { month: string; zone: string; select(day: string): void },
  reload: () => Promise<boolean>, close: () => void) {
  const [notice, setNotice] = useState(''), [event, setEvent] = useState<PrivateEvent>();
  const [focusEventId, setFocusEventId] = useState<string>();
  const [focusRequest, setFocusRequest] = useState(0);
  const currentReload = useRef(reload);
  useEffect(() => { currentReload.current = reload; }, [reload]);
  const saved = (outcome: EventEditorOutcome) => {
    close();
    const message = outcome.kind === 'removed' ? 'Evento eliminado.' : outcome.mode === 'created' ? 'Evento creado.' : 'Cambios guardados.';
    setNotice(message); setEvent(outcome.kind === 'saved' ? outcome.event : undefined); setFocusEventId(undefined);
    if (outcome.kind === 'saved' && (outcome.mode === 'created' || outcome.event.repeat.kind === 'NONE')) {
      const day = eventFocusDay(outcome.event, view.zone);
      view.select(day); setFocusEventId(outcome.event.id);
      if (day.slice(0, 7) !== view.month) return;
    }
    // The calendar reports read failures separately. A confirmed write remains a success.
    void currentReload.current();
  };
  /** Guarda y devuelve lo que se confirmó, para mostrarlo en el aviso común del armazón. */
  const savedWithNotice = (outcome: EventEditorOutcome) => {
    saved(outcome);
    return { notice: outcome.kind === 'removed' ? 'Evento eliminado.' : outcome.mode === 'created' ? 'Evento creado.' : 'Cambios guardados.',
      event: outcome.kind === 'saved' ? outcome.event : undefined };
  };
  /** Sin argumento, el último evento guardado; el aviso común pasa el suyo, porque puede tocarse después de otro guardado. */
  const showEvent = (target: PrivateEvent | undefined = event) => {
    if (!target) return;
    view.select(eventFocusDay(target, view.zone)); setFocusEventId(target.id); setFocusRequest(value => value + 1);
  };
  return { notice, event, focusEventId, focusRequest, saved: savedWithNotice, showEvent };
}
