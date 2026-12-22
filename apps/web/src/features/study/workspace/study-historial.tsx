import { PanelHistorial, type ConversacionHistorial, type CreacionHistorial } from '../../../../../shared-ui/rediseno/index.ts';
import type { StudyConversation, StudyDetail } from '../model/study-contracts.ts';
import { studyTopicMap } from '../../../../../../src/core/domain/study/topic-map.ts';
import { iconoHerramientaEstudio } from './study-carpeta';

// Historial de la carpeta con el chat común (corte 11, parte 11g, FX-7): conversaciones y creaciones en un solo panel.
// La carpeta no tiene contextos para filtrar; el tipo sí. Las prácticas y los planes de repaso son creaciones como las otras.

const tipos: Record<string, string> = {
  NOTE: 'Apunte', EXPLANATION: 'Explicación', OUTLINE: 'Esquema', IMAGE: 'Imagen',
  QUIZ: 'Práctica', EXERCISE: 'Ejercicios', MOCK_EXAM: 'Simulacro', REVIEW_PLAN: 'Plan de repaso',
};
const fechaDe = (iso?: string) => { const fecha = iso ? new Date(iso) : undefined; return fecha && !Number.isNaN(fecha.getTime()) ? fecha : undefined; };
const corta = (fecha?: Date) => fecha ? new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short' }).format(fecha) : '';

/** «Hoy», «Ayer» o «Lunes 14 de diciembre»; lo que no guardó su fecha queda en «Antes». */
export function tituloDia(iso: string | undefined, ahora = new Date()) {
  const fecha = fechaDe(iso);
  if (!fecha) return 'Antes';
  const ayer = new Date(ahora); ayer.setDate(ahora.getDate() - 1);
  if (fecha.toDateString() === ahora.toDateString()) return 'Hoy';
  if (fecha.toDateString() === ayer.toDateString()) return 'Ayer';
  const texto = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long', ...(fecha.getFullYear() === ahora.getFullYear() ? {} : { year: 'numeric' }) }).format(fecha);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
/** Lo más nuevo arriba. Lo que no tiene fecha conserva su orden y va al final; si nada la tiene, la lista no lleva días. */
function porFecha<T extends { dia?: string }>(items: { iso?: string; valor: T }[]): T[] {
  if (!items.some(item => fechaDe(item.iso))) return items.map(item => item.valor);
  return [...items].sort((a, b) => (fechaDe(b.iso)?.getTime() ?? 0) - (fechaDe(a.iso)?.getTime() ?? 0)).map(item => ({ ...item.valor, dia: tituloDia(item.iso) }));
}
const fila = (id: string, titulo: string, kind: string, estado: string, iso?: string): { iso?: string; valor: CreacionHistorial } => ({ iso, valor: {
  id, titulo, tipo: tipos[kind] ?? 'Creación', tipoId: kind, contexto: '', contextoId: '', estado, estadoId: estado, aulas: [], fecha: corta(fechaDe(iso)),
  icono: iconoHerramientaEstudio(kind === 'REVIEW_PLAN' ? 'PLAN' : kind),
} });
const estadoPractica = (practice: StudyDetail['practices'][number]) =>
  practice.status === 'FINALIZED' ? 'Finalizada' : Object.keys(practice.answers ?? {}).length ? 'En curso' : 'Sin empezar';

/** Lo más nuevo arriba, como en el resto del Historial. Una práctica corregida dice cómo están hoy sus temas, sin nota (D2). */
export function creacionesCarpeta(detail: Pick<StudyDetail, 'creations' | 'practices' | 'exams'> & { folder?: Pick<StudyDetail['folder'], 'units'> }): CreacionHistorial[] {
  const temas = (detail.folder?.units ?? []).flatMap(unit => unit.topics);
  const estados = new Map(studyTopicMap(temas, detail.practices).topics.map(item => [item.topicId, item.state]));
  const etiqueta = (practice: StudyDetail['practices'][number]): CreacionHistorial['etiqueta'] => {
    const suyos = ((practice.result as { questions?: { topicId?: string }[] } | undefined)?.questions ?? [])
      .map(question => question.topicId && estados.get(question.topicId)).filter(Boolean);
    if (suyos.some(estado => estado === 'STRUGGLING' || estado === 'TO_REVIEW')) return { texto: 'Para repasar', tipo: 'ahora' };
    return suyos.length && suyos.every(estado => estado === 'MASTERED') ? { texto: 'Firme', tipo: 'dado' } : undefined;
  };
  return porFecha([
    ...[...detail.creations].reverse().map(item => fila(item.id, item.title, item.kind, '', item.createdAt)),
    ...[...detail.practices].reverse().map(item => { const base = fila(item.id, item.title ?? 'Práctica personal', item.kind ?? 'QUIZ', estadoPractica(item), item.finalizedAt), marca = etiqueta(item);
      return marca ? { ...base, valor: { ...base.valor, etiqueta: marca } } : base; }),
    ...[...detail.exams].reverse().map(item => fila(item.id, item.title ?? 'Mi repaso', 'REVIEW_PLAN', `${item.sessions?.length ?? 0} sesiones`)),
  ]);
}

export function StudyHistorial({ detail, actual, deshabilitado, onConversacion, onRenombrar, onCreacion, onRepetir, onClose }: {
  detail: Pick<StudyDetail, 'conversations' | 'creations' | 'practices' | 'exams'> & { folder?: Pick<StudyDetail['folder'], 'units'> };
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
  const conversaciones: ConversacionHistorial[] = porFecha<ConversacionHistorial>([...detail.conversations].reverse()
    .map(chat => ({ iso: (chat.messages ?? chat.turns ?? []).findLast(turn => turn.createdAt)?.createdAt,
      valor: { id: chat.id, titulo: chat.title, contexto: 'En esta carpeta', contextoId: '', fecha: '', actual: chat.id === actual } })));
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
