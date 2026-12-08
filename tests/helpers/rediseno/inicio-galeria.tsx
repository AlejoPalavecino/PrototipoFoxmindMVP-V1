// Página de prueba de las piezas del Inicio docente (corte 4, parte 4c.1). tests/helpers/rediseno/harness.mjs la copia
// como /inicio. Sin red ni sesión: el contrato de Inicio es ficticio. ?estado=primera, ?estado=error y ?estado=dia.
import { useState } from 'react';
import { useRouter } from 'next/router';
import { bandaDocente, InicioBanda, PorAcompanar, TusAulas } from '../../../apps/web/src/features/home/inicio/index.ts';

const ZONA = 'America/Argentina/Buenos_Aires', AHORA = '2026-12-05T13:30:00.000Z';
const portadas = ['math', 'literature', 'biology', 'science'];
const aula = (i: number) => ({ id: `a${i}`, name: i === 1 ? 'Prácticas del Lenguaje con un nombre bastante largo' : `Matemática ${i}`, division: `${i + 3}.° A`,
  subject: 'Materia', role: 'teacher' as const, coverKey: portadas[i % 4], archived: false, timeZone: ZONA });
const listo = <T,>(items: T[], extra = {}) => ({ status: 'ready' as const, items, totalItems: items.length, nextCursor: null, ...extra });
const caida = { status: 'error' as const, code: 'SERVICE_UNAVAILABLE' as const, retryable: true as const };
const nada = { status: 'not-applicable' as const };
const entrega = (id: string, i: number, alumno: string, actividad = `act-${i}`) => ({ id, title: i ? 'Ensayo sobre «El Eternauta»' : 'TP 3: Ecuaciones con paréntesis', classroom: aula(i),
  activityType: 'ASSIGNMENT' as const, needsReview: 1, readyToPublish: id === 'e2' ? 1 : 0, oldestSubmittedAt: '2026-12-02T14:00:00.000Z', studentName: alumno, attemptNumber: 1,
  target: { kind: 'submissions' as const, classroomId: `a${i}`, activityId: actividad, attemptId: `int-${id}`, filter: 'unpublished' as const } });

function datos(estado: string) {
  const review = estado === 'error' ? caida : estado === 'dia' ? listo([]) : listo([entrega('e1', 0, 'Tomás Ejemplo'), entrega('e2', 0, 'Valentina Rodríguez Etcheverry'), entrega('e3', 1, 'Lucas Paz')], { totals: { attempts: 3, needsReview: 3, readyToPublish: 1 } });
  return { version: 1 as const, subjectId: 'galeria', generatedAt: AHORA, timeZone: ZONA, participation: estado === 'primera' ? 'none' as const : 'teach' as const,
    memberships: { study: 0, teach: estado === 'primera' ? 0 : 4, archived: 0 }, setup: { drafts: 0, invitations: 0 },
    modules: { pending: nada, drafts: nada, submitted: nada, feedback: nada, materials: listo([]), study: nada, review,
      agenda: listo([{ id: 'c', title: 'Clase con 3.° A', target: { kind: 'private-event' as const, eventId: 'c', occurrenceId: 'c', date: '2026-12-05' }, source: 'PRIVATE_EVENT' as const,
        startAt: '2026-12-05T18:00:00.000Z', date: '2026-12-05', timeZone: ZONA, allDay: false, classroom: null, category: 'CLASS' as const }]),
      queries: estado === 'error' ? caida : listo([{ id: 'q1', title: '¿Entra la regla de tres en la prueba?', classroom: aula(0), updatedAt: '2026-12-05T12:00:00.000Z', authorName: 'Tomás Ejemplo',
        target: { kind: 'wall' as const, classroomId: 'a0', postId: 'p1' } }]),
      classrooms: estado === 'error' ? caida : estado === 'primera' ? listo([]) : listo([0, 1, 2, 3].map(i => ({ id: `a${i}`, title: `Aula ${i}`, classroom: aula(i),
        target: { kind: 'classroom' as const, classroomId: `a${i}`, section: 'plan' as const }, planProgress: i === 2 ? undefined : { taught: 3 + i, total: 12 } }))) } };
}

export default function InicioGaleria() {
  const estado = String(useRouter().query.estado ?? '');
  const [tab, setTab] = useState<'review' | 'queries'>('review');
  const [registro, setRegistro] = useState('nada');
  const data = datos(estado);
  return <div className="fmr"><main className="fmr-inicio">
    <p data-qa="registro" className="fmr-solo-lector">{registro}</p>
    <InicioBanda banda={bandaDocente(data, 'Lucía Demo')} generadoEn={AHORA} onAccion={accion => setRegistro(`accion:${accion.id}`)} />
    {estado === 'primera' ? null : <div className="fmr-inicio-dos">
      <div className="fmr-inicio-pila"><PorAcompanar data={data} tab={tab} onTab={setTab} onAction={target => setRegistro(`abrir:${target.kind}`)} onRetry={nombre => setRegistro(`reintentar:${nombre}`)} /></div>
      <div className="fmr-inicio-pila"><TusAulas data={data} estudiantes={{ a0: 28 }} onAction={target => setRegistro(`abrir:${target.kind}`)} onClassrooms={() => setRegistro('catalogo')} onRetry={() => setRegistro('reintentar:classrooms')} /></div>
    </div>}
  </main></div>;
}
