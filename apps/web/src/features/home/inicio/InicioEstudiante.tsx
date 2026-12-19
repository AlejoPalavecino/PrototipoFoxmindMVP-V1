import type { HomeResponse, HomeTarget } from '../../../../../../src/core/domain/home/home.ts';
import { EstadoCarga, EstadoError } from '../../../../../shared-ui/rediseno/index.ts';
import type { HomeAgendaReader, HomeClient } from '../api/home-api.ts';
import { useHome } from '../dashboard/use-home.ts';
import type { AccionBanda } from './banda-docente.ts';
import { bandaEstudiante } from './banda-estudiante.ts';
import { DevolucionesNuevas } from './DevolucionesNuevas.tsx';
import { InicioBanda } from './InicioBanda.tsx';
import { InicioHoy } from './InicioHoy.tsx';
import { LoQueTenesAbierto } from './LoQueTenesAbierto.tsx';
import { SeguiDondeDejaste } from './SeguiDondeDejaste.tsx';
import { TusAulas } from './TusAulas.tsx';

/** El aula del estudiante cuyas actividades abre «Ver actividades del aula», como en el Inicio anterior. */
function aulaPropia(data: HomeResponse) {
  const page = data.modules.classrooms;
  return page.status === 'ready' ? page.items.find(item => !item.classroom.archived && item.classroom.role === 'student')?.classroom.id : undefined;
}

/**
 * Inicio del estudiante con el rediseño (corte 4, parte 4d.2). Lee el contrato de Inicio con el mismo `useHome` que
 * el Inicio docente y comparte con él la mini agenda («Hoy») y la muestra de aulas. Entrar con código, las
 * invitaciones y las actividades de un aula siguen yendo a Mis aulas.
 */
export function InicioEstudiante({ displayName, subjectId, homeClient, agendaClient, ocupado = false,
  onAction, onJoin, onClassrooms, onAgenda, onOpenActivities }: {
  displayName: string; subjectId?: string; homeClient?: HomeClient; agendaClient?: HomeAgendaReader; ocupado?: boolean;
  onAction: (target: HomeTarget) => void; onJoin: () => void; onClassrooms: () => void; onAgenda: () => void; onOpenActivities: (classroomId: string) => void;
}) {
  const home = useHome(homeClient, subjectId);
  const data = home.data, pila = displayName.trim().split(/\s+/)[0] ?? '';

  if (home.loading) return <section className="fmr-inicio" aria-label="Inicio" aria-busy="true">
    <h1 className="fmr-inicio-saludo">Hola, {pila}</h1>
    <EstadoCarga texto="Estamos preparando tus próximos pasos…" filas={3} />
  </section>;
  if (!data) return <section className="fmr-inicio" aria-label="Inicio">
    <h1 className="fmr-inicio-saludo">Tu inicio</h1>
    <EstadoError titulo="No pudimos cargar tu inicio." onReintentar={() => void home.refresh()}>Podés volver a intentarlo.</EstadoError>
  </section>;

  function elegir(accion: Pick<AccionBanda, 'id' | 'target'>) {
    if (accion.id === 'seguir' && accion.target) onAction(accion.target);
    else if (accion.id === 'unirse') onJoin();
    else if (accion.id === 'invitaciones' || accion.id === 'mis-aulas') onClassrooms();
  }
  const estudio = <SeguiDondeDejaste data={data} onAction={onAction} onRetry={() => void home.retry('study')} />;
  const sinAulas = data.participation === 'none';
  const conCarpetas = data.modules.study.status === 'ready' && data.modules.study.items.length > 0;
  return <section className="fmr-inicio" aria-label="Inicio">
    <InicioBanda banda={bandaEstudiante(data, displayName)} generadoEn={data.generatedAt} onAccion={elegir} />
    {sinAulas ? conCarpetas ? estudio : null : <div className="fmr-inicio-dos">
      <div className="fmr-inicio-pila">
        {/* Como la maqueta: primero lo que el docente ya corrigió, después lo abierto y al final Mi estudio. */}
        <DevolucionesNuevas data={data} onAction={onAction} onRetry={() => void home.retry('feedback')} />
        <LoQueTenesAbierto data={data} ocupado={ocupado} onAction={onAction} onRetry={() => void home.retry('pending')}
          onList={() => { const aula = aulaPropia(data); if (aula) onOpenActivities(aula); else onClassrooms(); }} />
        {estudio}
      </div>
      <div className="fmr-inicio-pila">
        <InicioHoy data={data} agendaClient={agendaClient} ocupado={ocupado} onAction={onAction} onAgenda={onAgenda} onUnauthorized={() => void home.refresh()} />
        <TusAulas data={data} onAction={onAction} onClassrooms={onClassrooms} onRetry={() => void home.retry('classrooms')} />
      </div>
    </div>}
  </section>;
}
