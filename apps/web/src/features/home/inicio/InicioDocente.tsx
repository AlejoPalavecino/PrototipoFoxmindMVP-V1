import { useState, type ReactNode } from 'react';
import type { HomeTarget } from '../../../../../../src/core/domain/home/home.ts';
import { EstadoCarga, EstadoError } from '../../../../../shared-ui/rediseno/index.ts';
import type { HomeAgendaReader, HomeClient } from '../api/home-api.ts';
import { useHome } from '../dashboard/use-home.ts';
import { HomeRoomPicker } from '../dashboard/HomeRoomPicker.tsx';
import { bandaDocente, type AccionBanda } from './banda-docente.ts';
import { InicioBanda } from './InicioBanda.tsx';
import { InicioHoy } from './InicioHoy.tsx';
import { PorAcompanar } from './PorAcompanar.tsx';
import { TusAulas } from './TusAulas.tsx';

/**
 * Inicio docente con el rediseño (corte 4, parte 4c.3). Lee el contrato de Inicio con el mismo `useHome` que el
 * Inicio anterior; el semáforo lo compone la pantalla, porque es de otra funcionalidad. El selector que confirma el
 * aula al crear una actividad todavía es el del tema anterior: `dialogo` lo envuelve con ese tema.
 */
export function InicioDocente({ displayName, subjectId, homeClient, agendaClient, ocupado = false, semaforo, estudiantes,
  dialogo = contenido => contenido, onAction, onCreate, onClassrooms, onAgenda }: {
  displayName: string; subjectId?: string; homeClient?: HomeClient; agendaClient?: HomeAgendaReader; ocupado?: boolean;
  semaforo?: ReactNode; estudiantes?: Record<string, number | undefined>; dialogo?: (contenido: ReactNode) => ReactNode;
  onAction: (target: HomeTarget) => void; onCreate: () => void; onClassrooms: () => void; onAgenda: () => void;
}) {
  const home = useHome(homeClient, subjectId);
  const [tab, setTab] = useState<'review' | 'queries'>('review');
  const [creando, setCreando] = useState(false);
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
    if (accion.id === 'corregir' && accion.target) onAction(accion.target);
    else if (accion.id === 'crear-actividad') setCreando(true);
    else if (accion.id === 'crear-aula') onCreate();
    else if (accion.id === 'mis-aulas') onClassrooms();
  }
  return <section className="fmr-inicio" aria-label="Inicio">
    <InicioBanda banda={bandaDocente(data, displayName)} generadoEn={data.generatedAt} onAccion={elegir} />
    {data.participation === 'none' ? null : <div className="fmr-inicio-dos">
      <div className="fmr-inicio-pila">
        {semaforo}
        <PorAcompanar data={data} tab={tab} ocupado={ocupado} onTab={setTab} onAction={onAction} onRetry={nombre => void home.retry(nombre)} />
      </div>
      <div className="fmr-inicio-pila">
        <InicioHoy data={data} agendaClient={agendaClient} ocupado={ocupado} onAction={onAction} onAgenda={onAgenda} onUnauthorized={() => void home.refresh()} />
        <TusAulas data={data} estudiantes={estudiantes} onAction={onAction} onClassrooms={onClassrooms} onRetry={() => void home.retry('classrooms')} />
      </div>
    </div>}
    {creando ? dialogo(<HomeRoomPicker data={data} client={homeClient} title="¿En qué aula querés crear la actividad?"
      onClose={() => setCreando(false)} onClassrooms={onClassrooms}
      onUnauthorized={() => { setCreando(false); void home.refresh(); }}
      onSelect={item => { setCreando(false); onAction({ kind: 'create-activity', classroomId: item.classroom.id }); }} />) : null}
  </section>;
}
