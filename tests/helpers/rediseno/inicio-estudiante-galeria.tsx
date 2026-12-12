// Página de prueba de las piezas del Inicio del estudiante (corte 4, parte 4d.1). tests/helpers/rediseno/harness.mjs la copia
// como /inicio-estudiante. Sin red ni sesión: el contrato de Inicio es ficticio. ?estado=primera, ?estado=error y ?estado=dia.
import { useState } from 'react';
import { useRouter } from 'next/router';
import { bandaEstudiante, DevolucionesNuevas, InicioBanda, LoQueTenesAbierto, SeguiDondeDejaste } from '../../../apps/web/src/features/home/inicio/index.ts';

const ZONA = 'America/Argentina/Buenos_Aires', AHORA = '2026-12-04T13:30:00.000Z';
const aula = (i: number) => ({ id: `a${i}`, name: i === 1 ? 'Prácticas del Lenguaje con un nombre bastante largo' : `Matemática ${i}`, division: `${i + 3}.° A`,
  subject: 'Materia', role: 'student' as const, coverKey: 'math', archived: false, timeZone: ZONA });
const listo = <T,>(items: T[]) => ({ status: 'ready' as const, items, totalItems: items.length, nextCursor: null });
const caida = { status: 'error' as const, code: 'SERVICE_UNAVAILABLE' as const, retryable: true as const };
const nada = { status: 'not-applicable' as const };
const pendiente = (id: string, i: number, titulo: string, tipo: 'ASSIGNMENT' | 'QUESTIONNAIRE', extra: object) => ({ id, title: titulo, classroom: aula(i), activityType: tipo,
  state: 'first-submission' as const, attemptId: null, deadlineAt: '2026-12-05T02:59:00.000Z', reception: 'open' as const, late: false,
  target: { kind: 'activity' as const, classroomId: `a${i}`, activityId: id }, ...extra });

function datos(estado: string) {
  const primera = estado === 'primera';
  const pending = estado === 'error' ? caida : estado === 'dia' || primera ? listo([]) : listo([
    pendiente('p1', 0, 'TP 3: Ecuaciones con paréntesis', 'ASSIGNMENT', { attemptId: 'b1' }),
    pendiente('p2', 1, 'Cuestionario sobre «El Eternauta» con un título que ocupa dos renglones', 'QUESTIONNAIRE', { deadlineAt: '2026-12-09T15:00:00.000Z', questionProgress: { answered: 3, total: 8 } }),
    pendiente('p3', 0, 'Evaluación de fracciones', 'QUESTIONNAIRE', { deadlineAt: null, questionProgress: { answered: 0, total: 6 } }),
    pendiente('p4', 0, 'TP 2: Proporcionalidad', 'ASSIGNMENT', { deadlineAt: '2026-12-01T15:00:00.000Z', late: true })]);
  return { version: 1 as const, subjectId: 'galeria', generatedAt: AHORA, timeZone: ZONA, participation: primera ? 'none' as const : 'study' as const,
    memberships: { study: primera ? 0 : 2, teach: 0, archived: 0 }, setup: { drafts: 0, invitations: 0 },
    modules: { review: nada, queries: nada, drafts: nada, submitted: nada, materials: listo([]), agenda: listo([]), classrooms: listo([]), pending,
      feedback: estado === 'error' ? caida : estado === 'dia' ? listo([{ id: 'f1', title: 'TP 1: Números enteros', classroom: aula(0), activityType: 'ASSIGNMENT' as const, attemptNumber: 1,
        finalGrade: '8.5', publishedAt: AHORA, changedAt: AHORA, availability: 'available' as const, overallFeedback: 'Muy bien.',
        target: { kind: 'grade' as const, classroomId: 'a0', activityId: 't1', attemptId: 'i1', gradeId: 'g1' } }]) : listo([]),
      study: estado === 'error' ? caida : primera ? listo([]) : listo([{ id: 's1', title: 'Ecuaciones', subject: 'Matemática', bannerKey: 'math',
        target: { kind: 'study-folder' as const, folderId: 's1' }, lastPractice: { finalizedAt: '2026-12-03T20:00:00.000Z', questions: 5 },
        suggestedTopic: { id: 't1', title: 'Denominadores', state: 'TO_REVIEW' as const } }]) } };
}

export default function InicioEstudianteGaleria() {
  const estado = String(useRouter().query.estado ?? '');
  const [registro, setRegistro] = useState('nada');
  const data = datos(estado);
  const abrir = (target: { kind: string }) => setRegistro(`abrir:${target.kind}${'mode' in target ? `:${String(target.mode)}` : ''}`);
  return <div className="fmr"><main className="fmr-inicio">
    <p data-qa="registro" className="fmr-solo-lector">{registro}</p>
    <InicioBanda banda={bandaEstudiante(data, 'Valentina Demo')} generadoEn={AHORA} onAccion={accion => setRegistro(`accion:${accion.id}`)} />
    {estado === 'primera' ? null : <div className="fmr-inicio-dos">
      <div className="fmr-inicio-pila">
        <LoQueTenesAbierto data={data} onAction={abrir} onList={() => setRegistro('listado')} onRetry={() => setRegistro('reintentar:pending')} />
        <DevolucionesNuevas data={data} onAction={abrir} onRetry={() => setRegistro('reintentar:feedback')} />
      </div>
      <div className="fmr-inicio-pila"><SeguiDondeDejaste data={data} onAction={abrir} onRetry={() => setRegistro('reintentar:study')} /></div>
    </div>}
  </main></div>;
}
