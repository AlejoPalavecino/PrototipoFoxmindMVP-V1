// Página de prueba de las piezas del Inicio docente (corte 4, partes 4c.1 y 4c.2). tests/helpers/rediseno/harness.mjs la copia
// como /inicio. Sin red ni sesión: el contrato de Inicio es ficticio. ?estado=primera, ?estado=error y ?estado=dia.
import { useState } from 'react';
import { useRouter } from 'next/router';
import { useMemo } from 'react';
import { bandaDocente, InicioBanda, InicioHoy, PorAcompanar, TusAulas } from '../../../apps/web/src/features/home/inicio/index.ts';
import { SemaforoDocente } from '../../../apps/web/src/features/teacher-support/SemaforoDocente.tsx';
import { Dialogo } from '../../../apps/shared-ui/rediseno/index.ts';

const ZONA = 'America/Argentina/Buenos_Aires', AHORA = '2026-12-04T13:30:00.000Z';
const portadas = ['math', 'literature', 'biology', 'science'];
const aula = (i: number) => ({ id: `a${i}`, name: i === 1 ? 'Prácticas del Lenguaje con un nombre bastante largo' : `Matemática ${i}`, division: `${i + 3}.° A`,
  subject: 'Materia', role: 'teacher' as const, coverKey: portadas[i % 4], archived: false, timeZone: ZONA });
const listo = <T,>(items: T[], extra = {}) => ({ status: 'ready' as const, items, totalItems: items.length, nextCursor: null, ...extra });
const caida = { status: 'error' as const, code: 'SERVICE_UNAVAILABLE' as const, retryable: true as const };
const nada = { status: 'not-applicable' as const };
const entrega = (id: string, i: number, alumno: string, actividad = `act-${i}`) => ({ id, title: i ? 'Ensayo sobre «El Eternauta»' : 'TP 3: Ecuaciones con paréntesis', classroom: aula(i),
  activityType: 'ASSIGNMENT' as const, needsReview: 1, readyToPublish: id === 'e2' ? 1 : 0, oldestSubmittedAt: '2026-12-02T14:00:00.000Z', studentName: alumno, attemptNumber: 1,
  target: { kind: 'submissions' as const, classroomId: `a${i}`, activityId: actividad, attemptId: `int-${id}`, filter: 'unpublished' as const } });

const alumnos = [['Tomás', 'Ejemplo', 'high'], ['Valentina', 'Rodríguez Etcheverry', 'medium'], ['Lucas', 'Paz', 'medium'], ['Sofía', 'Luna', 'low']] as const;
function seguimiento(falla: boolean) {
  return { record: async () => { throw new Error('sin ficha en la galería'); }, evidence: async () => { throw new Error('sin evidencia'); },
    list: async (filtro: string | null) => {
      if (falla) throw Object.assign(new Error('caída'), { status: 503 });
      const items = alumnos.filter((_, i) => !filtro || i % 2 === 0).map(([firstName, lastName, priority], i) => ({ classroomId: 'a0', classroomName: 'Matemática 0', timeZone: ZONA,
        studentId: `e${i}`, firstName, lastName, priority, pending: priority === 'low' ? [] : [{ activityId: 't', title: 'TP 3', deadlineAt: '2026-11-20T12:00:00.000Z' }] }));
      return { classrooms: [0, 1].map(i => ({ id: `a${i}`, name: aula(i).name, division: aula(i).division, coverKey: 'math' })), counts: filtro ? { high: 1, medium: 1, low: 0 } : { high: 3, medium: 7, low: 29 },
        items, total: filtro ? 2 : 39, page: 1, pageSize: 10 };
    } };
}
const ocurrencia = (id: string, titulo: string, desde: string, hasta: string, color: string) => ({ kind: 'PRIVATE_EVENT', occurrenceId: `${id}:2026-12-04`, occurrenceDate: '2026-12-04',
  startDate: '2026-12-04', endDateExclusive: '2026-12-05', startAt: desde, endAt: hasta, event: { id, title: titulo, category: 'CLASS', color, schedule: { kind: 'TIMED', timeZone: ZONA } } });
const agendaDe = (falla: boolean) => ({ list: async () => {
  if (falla) throw new Error('offline');
  return { items: [ocurrencia('c1', 'Clase con 3.° A', '2026-12-04T11:00:00.000Z', '2026-12-04T12:20:00.000Z', 'BLUE'), ocurrencia('c2', 'Reunión de área con el equipo de Prácticas del Lenguaje', '2026-12-04T14:00:00.000Z', '2026-12-04T14:40:00.000Z', 'PURPLE')], nextCursor: null };
} });

function datos(estado: string) {
  const review = estado === 'error' ? caida : estado === 'dia' ? listo([]) : listo([entrega('e1', 0, 'Tomás Ejemplo'), entrega('e2', 0, 'Valentina Rodríguez Etcheverry'), entrega('e3', 1, 'Lucas Paz')], { totals: { attempts: 3, needsReview: 3, readyToPublish: 1 } });
  return { version: 1 as const, subjectId: 'galeria', generatedAt: AHORA, timeZone: ZONA, participation: estado === 'primera' ? 'none' as const : 'teach' as const,
    memberships: { study: 0, teach: estado === 'primera' ? 0 : 4, archived: 0 }, setup: { drafts: 0, invitations: 0 },
    modules: { pending: nada, drafts: nada, submitted: nada, feedback: nada, materials: listo([]), study: nada, review,
      agenda: listo([{ id: 'c', title: 'Clase con 3.° A', target: { kind: 'private-event' as const, eventId: 'c', occurrenceId: 'c', date: '2026-12-04' }, source: 'PRIVATE_EVENT' as const,
        startAt: '2026-12-04T18:00:00.000Z', date: '2026-12-04', timeZone: ZONA, allDay: false, classroom: null, category: 'CLASS' as const }]),
      queries: estado === 'error' ? caida : listo([{ id: 'q1', title: '¿Entra la regla de tres en la prueba?', classroom: aula(0), updatedAt: '2026-12-04T12:00:00.000Z', authorName: 'Tomás Ejemplo',
        target: { kind: 'wall' as const, classroomId: 'a0', postId: 'p1' } }]),
      classrooms: estado === 'error' ? caida : estado === 'primera' ? listo([]) : listo([0, 1, 2, 3].map(i => ({ id: `a${i}`, title: `Aula ${i}`, classroom: aula(i),
        target: { kind: 'classroom' as const, classroomId: `a${i}`, section: 'plan' as const }, planProgress: i === 2 ? undefined : { taught: 3 + i, total: 12 } }))) } };
}

export default function InicioGaleria() {
  const estado = String(useRouter().query.estado ?? '');
  const [tab, setTab] = useState<'review' | 'queries'>('review');
  const [registro, setRegistro] = useState('nada');
  const [ordenes, setOrdenes] = useState({ review: 'asc' as 'asc' | 'desc', queries: 'desc' as 'asc' | 'desc' });
  const data = datos(estado);
  const support = useMemo(() => seguimiento(estado === 'error'), [estado]), agenda = useMemo(() => agendaDe(estado === 'error'), [estado]);
  return <div className="fmr"><main className="fmr-inicio">
    <p data-qa="registro" className="fmr-solo-lector">{registro}</p>
    <InicioBanda banda={bandaDocente(data, 'Lucía Demo')} generadoEn={AHORA} onAccion={accion => setRegistro(`accion:${accion.id}`)} />
    {estado === 'primera' ? null : <div className="fmr-inicio-dos">
      <div className="fmr-inicio-pila"><SemaforoDocente client={support} renderFicha={(alumno, cerrar) => <Dialogo titulo={`${alumno.firstName} ${alumno.lastName}`} sub={alumno.division} onClose={cerrar}><p>Ficha de prueba.</p></Dialogo>} />
        <PorAcompanar data={data} tab={tab} ordenes={ordenes} onOrden={(modulo, orden) => { setOrdenes(antes => ({ ...antes, [modulo]: orden })); setRegistro(`orden:${modulo}:${orden}`); }} onTab={setTab} onAction={target => setRegistro(`abrir:${target.kind}`)} onRetry={nombre => setRegistro(`reintentar:${nombre}`)} /></div>
      <div className="fmr-inicio-pila"><InicioHoy data={data} agendaClient={agenda} onAction={target => setRegistro(`abrir:${target.kind}`)} onAgenda={() => setRegistro('agenda')} onUnauthorized={() => setRegistro('sesion')} />
        <TusAulas data={data} estudiantes={{ a0: 28 }} onAction={target => setRegistro(`abrir:${target.kind}`)} onClassrooms={() => setRegistro('catalogo')} onRetry={() => setRegistro('reintentar:classrooms')} /></div>
    </div>}
  </main></div>;
}
