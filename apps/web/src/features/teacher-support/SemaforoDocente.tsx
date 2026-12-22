import { useEffect, useState, type ReactNode } from 'react';
import type { TeacherSupportEntry, TeacherSupportList } from '../../../../../src/core/contracts/teacher-support.ts';
import { Avatar, Desplegable, EstadoCarga, EstadoError, claseBoton } from '../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../shared-ui/FoxmindIcon.tsx';
import { priorities, priorityLabels, supportReason } from './SupportPriority.tsx';
import { supportAccessEnded, type TeacherSupportReader } from './model.ts';
import { plural } from '../../../../shared-ui/rediseno/texto.ts';

type Elegido = TeacherSupportEntry & { division?: string };
const MUESTRA = 3;

/**
 * Semáforo de acompañamiento del Inicio docente (corte 4, parte 4c.2), con el diseño nuevo. Tres niveles por inscripción, como fija la especificación: una
 * inscripción sin evidencia suficiente se consulta en Estudiantes, no acá. El filtro de aula cambia totales y lista.
 * La ficha la dibuja quien monta el semáforo (`renderFicha`), con cerrar y volver a leer cuando se retiró el acceso.
 */
export function SemaforoDocente({ client, renderFicha }: {
  client: TeacherSupportReader;
  renderFicha?: (alumno: Elegido, cerrar: () => void, revalidar: () => void) => ReactNode;
}) {
  const [aula, setAula] = useState<string | null>(null);
  const [pagina, setPagina] = useState(1);
  const [revision, setRevision] = useState(0);
  const [foto, setFoto] = useState<TeacherSupportList | null>(null);
  const [aulas, setAulas] = useState<TeacherSupportList['classrooms']>([]);
  // La carga se deduce: hay lectura para el pedido actual o no. El efecto sólo cambia estado cuando responde la red.
  const clave = `${aula ?? ''}|${pagina}|${revision}`;
  const [lectura, setLectura] = useState<{ clave: string; estado: 'listo' | 'error' | 'retirado' } | null>(null);
  const estado = lectura?.clave === clave ? lectura.estado : 'cargando';
  const [abierto, setAbierto] = useState(false);
  const [elegido, setElegido] = useState<Elegido | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void client.list(aula, pagina, controller.signal).then(resultado => {
      if (controller.signal.aborted) return;
      setAulas(resultado.classrooms);
      setFoto(anterior => {
        if (pagina === 1 || !anterior) return resultado;
        const vistos = new Set(anterior.items.map(item => `${item.classroomId}:${item.studentId}`));
        return { ...resultado, items: [...anterior.items, ...resultado.items.filter(item => !vistos.has(`${item.classroomId}:${item.studentId}`))] };
      });
      setLectura({ clave, estado: 'listo' });
    }).catch(error => {
      if (controller.signal.aborted) return;
      if (supportAccessEnded(error)) { setFoto(null); setAulas([]); setLectura({ clave, estado: 'retirado' }); } else setLectura({ clave, estado: 'error' });
    });
    return () => controller.abort();
  }, [client, aula, pagina, clave]);

  function elegirAula(valor: string) {
    const siguiente = valor || null;
    if (siguiente === aula) return;
    setFoto(null); setPagina(1); setAbierto(false); setAula(siguiente);
  }
  function revalidar() { setFoto(null); setAula(null); setPagina(1); setAbierto(false); setRevision(valor => valor + 1); }

  const filas = foto?.items.filter(item => item.priority !== 'insufficient') ?? [];
  const visibles = abierto ? filas : filas.slice(0, MUESTRA);
  const total = foto?.total ?? 0, hayMas = !!foto && foto.page * foto.pageSize < total;
  const niveles = priorities.map(nivel => ({ nivel, cantidad: foto?.counts[nivel] ?? 0, label: priorityLabels[nivel] }));
  return <section className="fmr-tarjeta fmr-inicio-tarjeta" aria-labelledby="inicio-semaforo-titulo" aria-busy={estado === 'cargando' || undefined}>
    <header className="fmr-inicio-cabeza">
      <div><h2 id="inicio-semaforo-titulo">Semáforo de acompañamiento</h2>
        {foto ? <p className="fmr-inicio-sub">{plural(total, 'inscripción con prioridad', 'inscripciones con prioridad')}, según entregas recientes</p> : null}</div>
      {estado !== 'retirado' ? <Desplegable compacto icono={<FoxmindIcon name="filter" />} id="inicio-semaforo-aula" label="Filtrar por aula" value={aula ?? ''} onChange={elegirAula}
        options={[{ value: '', label: 'Todas mis aulas', sub: plural(aulas.length, 'aula activa', 'aulas activas') },
          ...aulas.map(item => ({ value: item.id, label: item.name, sub: item.division }))]} /> : null}
    </header>
    {foto && total > 0 ? <>
      <div className="fmr-inicio-sem-barra" role="img" aria-label={niveles.map(({ cantidad, label }) => `${cantidad} con prioridad ${label.toLowerCase()}`).join(', ')}>
        {niveles.map(({ nivel, cantidad }) => cantidad ? <i key={nivel} className={`fmr-inicio-sem-seg fmr-inicio-sem-${nivel}`} style={{ flexGrow: cantidad }} /> : null)}
      </div>
      <ul className="fmr-inicio-sem-leyenda">
        {niveles.map(({ nivel, cantidad, label }) => <li key={nivel}><i className={`fmr-inicio-sem-${nivel}`} aria-hidden="true" /><b>{cantidad}</b> {label}</li>)}
      </ul>
    </> : null}
    {estado === 'retirado' ? <EstadoError titulo="Este seguimiento ya no está disponible."><button type="button" className="fmr-enlace" onClick={revalidar}>Actualizar</button></EstadoError>
      : estado === 'error' ? <EstadoError titulo="No pudimos cargar el seguimiento." onReintentar={() => setRevision(valor => valor + 1)} />
        : !foto ? <EstadoCarga texto="Cargando el seguimiento…" />
          : !visibles.length ? <p className="fmr-inicio-pozo">Todavía no hay estudiantes con prioridad asignada para esta selección.</p>
            : <>
              <h3 className="fmr-inicio-sem-tit">Para mirar primero</h3>
              <ul id="inicio-semaforo-lista" className="fmr-inicio-lista">{visibles.map(alumno => {
                const nombre = `${alumno.firstName} ${alumno.lastName}`;
                return <li key={`${alumno.classroomId}:${alumno.studentId}`} className="fmr-inicio-renglon">
                  <Avatar nombres={[alumno.firstName, alumno.lastName]} />
                  <span className="fmr-inicio-crece"><strong>{nombre}</strong><small>{supportReason(alumno)} · {alumno.classroomName}</small></span>
                  <span className={`fmr-inicio-etiqueta fmr-inicio-sem-${alumno.priority}`}>Prioridad {priorityLabels[alumno.priority as keyof typeof priorityLabels].toLowerCase()}</span>
                  <button type="button" className="fmr-inicio-abrir" aria-label={`Ver ficha de ${nombre} en ${alumno.classroomName}`}
                    onClick={() => setElegido({ ...alumno, division: aulas.find(item => item.id === alumno.classroomId)?.division })}><FoxmindIcon name="chevron-right" /></button>
                </li>;
              })}</ul>
              {total > MUESTRA ? <footer className="fmr-inicio-pie">
                <span>{visibles.length} de {plural(total, 'inscripción', 'inscripciones')}</span>
                <button type="button" className="fmr-enlace" aria-expanded={abierto} aria-controls="inicio-semaforo-lista"
                  onClick={() => setAbierto(valor => !valor)}>{abierto ? 'Mostrar menos' : 'Ver todos'}</button>
                {abierto && hayMas ? <button type="button" className={claseBoton({ tamano: 'ch' })} disabled={estado === 'cargando'}
                  onClick={() => setPagina(valor => valor + 1)}>Cargar más</button> : null}
              </footer> : null}
            </>}
    {elegido && renderFicha ? renderFicha(elegido, () => setElegido(null), revalidar) : null}
  </section>;
}
