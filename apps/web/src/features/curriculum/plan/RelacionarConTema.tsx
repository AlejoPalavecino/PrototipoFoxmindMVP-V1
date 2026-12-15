'use client';
import { useState } from 'react';
import type { ActivitySummary } from '../../../../../../src/core/contracts/activities.ts';
import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import type { Topic } from '../../../../../../src/core/contracts/curriculum.ts';
import type { Material } from '../../../../../../src/core/contracts/materials.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import { Boton, Marca, Panel } from '../../../../../shared-ui/rediseno/index.ts';
import { relateTopic } from './relate-api.ts';
import { candidatosRelacion, relacionadosConTema, type ResourcePresentation, type TipoRelacion } from './recorrido.ts';

const codigo = (error: unknown) => (error as { code?: string })?.code ?? '';

/**
 * Relacionar con un tema lo que ya existe en el aula (AU-5, parte 5d.4): materiales de la biblioteca o actividades creadas,
 * de cualquier unidad. «Confirmar» deja relacionados exactamente los elegidos, en una sola operación con la revisión del aula.
 */
export function RelacionarConTema({ api, room, topic, tipo, data, activityTypeLabels, onClose, onSaved }: {
  api: ClassroomClient; room: Detail; topic: Topic & { id: string }; tipo: TipoRelacion;
  data: { materials: Material[]; activities: ActivitySummary[] }; activityTypeLabels: ResourcePresentation['activityTypeLabels'];
  onClose: () => void; onSaved: (cambios: { mas: number; menos: number }) => Promise<void> | void;
}) {
  const materiales = tipo === 'materiales';
  const [iniciales] = useState(() => relacionadosConTema(tipo, data, topic.id));
  const [elegidos, setElegidos] = useState<ReadonlySet<string>>(iniciales);
  const [busqueda, setBusqueda] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const todos = candidatosRelacion(tipo, data, room.units, topic.id, activityTypeLabels);
  const visibles = candidatosRelacion(tipo, data, room.units, topic.id, activityTypeLabels, busqueda);
  const alternar = (id: string) => setElegidos(actuales => {
    const siguientes = new Set(actuales);
    if (!siguientes.delete(id)) siguientes.add(id);
    return siguientes;
  });
  async function confirmar() {
    if (ocupado) return;
    setOcupado(true);
    setError('');
    // Sólo los que siguen en la lista y no nacen en el tema.
    const validos = new Set(todos.filter(item => !item.propio).map(item => item.id));
    const ids = [...elegidos].filter(id => validos.has(id));
    const operation = materiales ? { action: 'relateTopic', topicId: topic.id, materialIds: ids } : { action: 'relateTopic', topicId: topic.id, activityIds: ids };
    try {
      await relateTopic(api, room.id, materiales, { revision: room.revision, operation });
      await onSaved({ mas: ids.filter(id => !iniciales.has(id)).length, menos: [...iniciales].filter(id => !ids.includes(id)).length });
    } catch (problema) {
      setError(codigo(problema) === 'CONFLICT'
        ? 'El aula cambió mientras elegías. Cerrá, revisá el plan actualizado y volvé a intentarlo.'
        : (problema as Error).message || 'No pudimos guardar lo relacionado.');
      setOcupado(false);
    }
  }
  const nombreBusqueda = materiales ? 'Buscar en la biblioteca' : 'Buscar una actividad';
  return <Panel titulo={materiales ? 'Relacionar materiales' : 'Relacionar actividades'} sub={`Con el tema «${topic.name}»`} onClose={() => { if (!ocupado) onClose(); }}
    pie={todos.length ? <>
      <span className="fmr-rel-cuenta" role="status">{elegidos.size ? `${elegidos.size} ${elegidos.size === 1 ? 'relacionado' : 'relacionados'}` : 'Marcá lo que va con este tema'}</span>
      <Boton variante="primario" ocupado={ocupado} onClick={() => void confirmar()}><FoxmindIcon name="check" />Confirmar</Boton>
    </> : <Boton variante="primario" onClick={onClose}>Entendido</Boton>}>
    <div className="fmr-rel">
      {todos.length ? <>
        <label className="fmr-rel-buscar">
          <FoxmindIcon name="search" />
          <input className="fmr-entrada" type="search" aria-label={nombreBusqueda} placeholder={nombreBusqueda} value={busqueda} onChange={event => setBusqueda(event.target.value)} />
        </label>
        {visibles.length ? <div className="fmr-rel-lista">{visibles.map(item => <Marca key={item.id} checked={item.propio || elegidos.has(item.id)} disabled={item.propio || ocupado}
          onChange={() => alternar(item.id)}><span className="fmr-mini-txt"><strong>{item.nombre}</strong><small>{item.propio ? 'Ya es de este tema' : item.detalle}</small></span></Marca>)}</div>
          : <p className="fmr-rel-vacio">Nada coincide con la búsqueda.</p>}
      </> : <div className="fmr-rel-vacio">
        <p><strong>{materiales ? 'La biblioteca todavía no tiene materiales' : 'Esta aula todavía no tiene actividades'}</strong></p>
        <p>{materiales ? 'Con «Subir», en este mismo tema, sumás el primero.' : 'Con «Crear», en este mismo tema, armás la primera.'}</p>
      </div>}
      {error ? <p className="fmr-plan-aviso" data-tipo="error" role="alert">{error}</p> : null}
    </div>
  </Panel>;
}
