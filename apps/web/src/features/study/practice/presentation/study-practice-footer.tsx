import type { StudyPractice } from '../../model/study-contracts.ts';
import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import { Boton } from '../../../../../../shared-ui/rediseno/index.ts';

export function renderStudyPracticeFooter({ finished, state, busy, review, empty, index, practice, closeLabel = 'Volver al chat', unchecked, requiresCheck, canCheck, confirmAnswer, onClose, onNewAttempt, setReview, setConfirmation, setIndex }: {
  finished: boolean;
  state: string;
  busy: boolean;
  review: boolean;
  empty: number;
  index: number;
  practice: StudyPractice;
  closeLabel?: string;
  unchecked: boolean;
  requiresCheck: boolean;
  canCheck: boolean;
  confirmAnswer: () => Promise<void>;
  onClose?: () => void;
  onNewAttempt: () => Promise<void>;
  setReview: (review: boolean) => void;
  setConfirmation: (confirmation: boolean) => void;
  setIndex: (index: number) => void;
}) {
  const ultima = index >= practice.questions.length - 1;
  return (<footer className="fmr-practica-pie">
    <span role="status">{finished ? 'Práctica guardada' : state}</span>
    {finished ? (<>
      <Boton onClick={onClose}>{closeLabel}</Boton>
      <Boton variante="primario" disabled={busy} onClick={() => void onNewAttempt()}><FoxmindIcon name="refresh" />Reintentar</Boton>
    </>) : review ? (<>
      <Boton disabled={busy} onClick={() => setReview(false)}>Volver a preguntas</Boton>
      <Boton variante="primario" disabled={busy || empty > 0 || unchecked} onClick={() => setConfirmation(true)}>Finalizar</Boton>
    </>) : (<>
      {index > 0 && <Boton disabled={busy} onClick={() => setIndex(index - 1)}>Atrás</Boton>}
      {requiresCheck ? <Boton variante="primario" disabled={busy || !canCheck} onClick={() => void confirmAnswer()}>Confirmar respuesta</Boton>
        : <Boton variante="primario" disabled={busy} onClick={() => ultima ? setReview(true) : setIndex(index + 1)}>
          {ultima ? 'Revisar' : 'Siguiente pregunta'}<FoxmindIcon name="arrow-right" />
        </Boton>}
    </>)}
  </footer>);
}
