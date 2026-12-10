import { PanelHistorial, type ConversacionHistorial, type CreacionHistorial } from '../../../../../shared-ui/rediseno/index.ts';
import type { StudyConversation, StudyDetail } from '../model/study-contracts.ts';
import { iconoHerramientaEstudio } from './study-carpeta';

// Historial de la carpeta con el chat común (corte 11, parte 11g, FX-7): conversaciones y creaciones en un solo panel.
// La carpeta no tiene contextos para filtrar; el tipo sí. Las prácticas y los planes de repaso son creaciones como las otras.

const tipos: Record<string, string> = {
  NOTE: 'Apunte', EXPLANATION: 'Explicación', OUTLINE: 'Esquema', IMAGE: 'Imagen',
  QUIZ: 'Práctica', EXERCISE: 'Ejercicios', MOCK_EXAM: 'Simulacro', REVIEW_PLAN: 'Plan de repaso',
};
const dia = (iso?: string) => {
  const fecha = iso ? new Date(iso) : undefined;
  return !fecha || Number.isNaN(fecha.getTime()) ? '' : new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short' }).format(fecha);
};
const fila = (id: string, titulo: string, kind: string, estado: string, fecha = ''): CreacionHistorial => ({
  id, titulo, tipo: tipos[kind] ?? 'Creación', tipoId: kind, contexto: '', contextoId: '', estado, estadoId: estado, aulas: [], fecha,
  icono: iconoHerramientaEstudio(kind === 'REVIEW_PLAN' ? 'PLAN' : kind),
});
const estadoPractica = (practice: StudyDetail['practices'][number]) =>
  practice.status === 'FINALIZED' ? 'Finalizada' : Object.keys(practice.answers ?? {}).length ? 'En curso' : 'Sin empezar';

/** Lo más nuevo arriba, como en el resto del Historial. */
export function creacionesCarpeta(detail: Pick<StudyDetail, 'creations' | 'practices' | 'exams'>): CreacionHistorial[] {
  return [
    ...[...detail.creations].reverse().map(item => fila(item.id, item.title, item.kind, '', dia(item.createdAt))),
    ...[...detail.practices].reverse().map(item => fila(item.id, item.title ?? 'Práctica personal', item.kind ?? 'QUIZ', estadoPractica(item), dia(item.finalizedAt))),
    ...[...detail.exams].reverse().map(item => fila(item.id, item.title ?? 'Mi repaso', 'REVIEW_PLAN', `${item.sessions?.length ?? 0} sesiones`)),
  ];
}

export function StudyHistorial({ detail, actual, deshabilitado, onConversacion, onRenombrar, onCreacion, onRepetir, onClose }: {
  detail: Pick<StudyDetail, 'conversations' | 'creations' | 'practices' | 'exams'>;
  actual?: string;
  deshabilitado?: boolean;
  onConversacion: (id: string) => void;
  onRenombrar: (chat: StudyConversation) => void;
  /** Abre una creación, una práctica o un plan, según su tipo. */
  onCreacion: (id: string, kind: string) => void;
  onRepetir?: (id: string, kind: string, title: string) => void;
  onClose: () => void;
}) {
  const creaciones = creacionesCarpeta(detail);
  const tiposUsados = [...new Set(creaciones.map(item => item.tipoId))].map(value => ({ value, label: tipos[value] ?? value }));
  const conversaciones: ConversacionHistorial[] = [...detail.conversations].reverse()
    .map(chat => ({ id: chat.id, titulo: chat.title, contexto: 'En esta carpeta', contextoId: '', fecha: '', actual: chat.id === actual }));
  const buscar = (id: string) => creaciones.find(item => item.id === id);
  return <PanelHistorial
    sub="Lo que estudiaste en esta carpeta y tus creaciones."
    conversaciones={conversaciones}
    creaciones={creaciones}
    tipos={tiposUsados}
    deshabilitado={deshabilitado}
    accionesConversacion={item => {
      const chat = detail.conversations.find(conversation => conversation.id === item.id);
      return chat ? [{ id: 'renombrar', label: 'Renombrar', onSelect: () => onRenombrar(chat) }] : [];
    }}
    onAbrirConversacion={id => { onConversacion(id); onClose(); }}
    onAbrirCreacion={id => {
      const item = buscar(id);
      if (!item) return;
      onClose();
      onCreacion(id, item.tipoId);
    }}
    onRepetir={onRepetir ? id => { const item = buscar(id); if (item) { onClose(); onRepetir(id, item.tipoId, item.titulo); } } : undefined}
    onClose={onClose}
    pie={<p className="fmr-hist-vacio">Este espacio es privado: tus conversaciones con Foxy no se comparten.</p>}
  />;
}
