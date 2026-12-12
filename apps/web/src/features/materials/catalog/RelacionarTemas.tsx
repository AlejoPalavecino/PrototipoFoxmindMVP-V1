'use client';
import { useState } from 'react';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import type { Material } from '../../../../../../src/core/contracts/materials.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import { Boton, Dialogo, Marca } from '../../../../../shared-ui/rediseno/index.ts';
import type { MaterialsOperations } from '../model/materials-operations.ts';
import { temasParaRelacionar } from './biblioteca.ts';

/** Un error de la API con su código, sin depender de la clase del cliente. */
const codigo = (error: unknown) => (error as { code?: string; status?: number })?.code ?? '';

/**
 * Relacionar un material con otros temas del plan (AU-5, parte 5d.2). Se eligen casillas y «Guardar» deja relacionados
 * exactamente esos temas, con la revisión vigente del aula. El tema de origen no se ofrece.
 */
export function RelacionarTemas({ api, room, material, onClose, onSaved }: {
  api: MaterialsOperations; room: Detail; material: Material; onClose: () => void; onSaved: (cantidad: number) => Promise<void> | void;
}) {
  const [elegidos, setElegidos] = useState<ReadonlySet<string>>(() => new Set(material.relatedTopicIds ?? []));
  const [busqueda, setBusqueda] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const grupos = temasParaRelacionar(room, material.topicId, busqueda);
  const alternar = (id: string) => setElegidos(actuales => {
    const siguientes = new Set(actuales);
    if (!siguientes.delete(id)) siguientes.add(id);
    return siguientes;
  });
  async function guardar() {
    if (ocupado) return;
    setOcupado(true);
    setError('');
    // Sólo los temas que siguen en el plan; uno que se quitó del plan no se vuelve a enviar.
    const vigentes = new Set(room.units.flatMap(unidad => unidad.topics.map(tema => tema.id)));
    const topicIds = [...elegidos].filter(id => vigentes.has(id));
    try {
      await api.change(room.id, room.revision, { action: 'relate', id: material.id, topicIds });
      await onSaved(topicIds.length);
    } catch (problema) {
      setError(codigo(problema) === 'CONFLICT'
        ? 'El aula cambió mientras elegías. Cerrá, revisá la biblioteca actualizada y volvé a intentarlo.'
        : (problema as Error).message || 'No pudimos guardar los temas relacionados.');
      setOcupado(false);
    }
  }
  return <Dialogo titulo="Relacionar con otros temas" sub={material.title} onClose={() => { if (!ocupado) onClose(); }}
    pie={<>
      <Boton variante="plano" disabled={ocupado} onClick={onClose}>Cancelar</Boton>
      <Boton variante="primario" ocupado={ocupado} onClick={() => void guardar()}>Guardar temas</Boton>
    </>}>
    <div className="fmr-bib-rel">
      <p>El material sigue en su lugar y además aparece en los temas que elijas, de cualquier unidad.</p>
      <label className="fmr-bib-buscar">
        <FoxmindIcon name="search" />
        <input className="fmr-entrada" type="search" aria-label="Buscar un tema" placeholder="Buscar un tema" value={busqueda}
          onChange={event => setBusqueda(event.target.value)} />
      </label>
      {grupos.length ? grupos.map(grupo => <fieldset key={grupo.id} className="fmr-bib-rel-grupo">
        <legend>{grupo.nombre}</legend>
        {grupo.temas.map(tema => <Marca key={tema.id} checked={elegidos.has(tema.id)} disabled={ocupado} onChange={() => alternar(tema.id)}>{tema.nombre}</Marca>)}
      </fieldset>) : <p className="fmr-bib-vacio-txt">{busqueda.trim() ? 'Ningún tema coincide con la búsqueda.' : 'El plan no tiene otros temas para relacionar.'}</p>}
      <p className="fmr-bib-rel-cuenta" role="status">{elegidos.size === 1 ? '1 tema elegido' : `${elegidos.size} temas elegidos`}</p>
      {error ? <p className="fmr-bib-aviso" data-tipo="error" role="alert">{error}</p> : null}
    </div>
  </Dialogo>;
}
