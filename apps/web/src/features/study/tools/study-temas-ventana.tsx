import { useState } from 'react';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { Boton, Segmentado } from '../../../../../shared-ui/rediseno/index.ts';
import { studyTopicStateLabels, type StudyTopicState } from '../../../../../../src/core/domain/study/topic-map.ts';
import type { StudyUnit } from '../model/study-contracts.ts';
import { listaCorta } from './study-ventanas.ts';

export type EstadosTemas = ReadonlyMap<string, StudyTopicState>;
/** Los temas que cuestan o conviene repasar: Foxy los sugiere, nunca los elige sin preguntar (ES-8). */
export const temasFlojos = (unidades: readonly StudyUnit[], estados: EstadosTemas) =>
  unidades.flatMap(unidad => unidad.topics).filter(tema => ['STRUGGLING', 'TO_REVIEW'].includes(estados.get(tema.id) ?? ''));

/** «Unidad 2» y su nombre por separado; un título que ya empieza con «Unidad 2:» no la repite. */
export function rotuloDeUnidad(numero: number, titulo: string) {
  const nombre = titulo.trim().replace(/^unidad\s+(?:n[°º.]?\s*)?(?:\d+|[ivx]+)(?![\p{L}\d])\s*[:.–—-]?\s*/iu, '');
  return { numero: `Unidad ${numero}`, nombre };
}

/** Los temas del plan como un recorrido: una unidad a la vista, con cómo venís en cada tema. */
export function TemasVentana({ unidades, estados, elegidos, uno = false, sugiere = false, name, onCambio }: {
  unidades: readonly StudyUnit[]; estados: EstadosTemas; elegidos: readonly string[]; uno?: boolean; sugiere?: boolean; name: string; onCambio: (temas: string[]) => void;
}) {
  const conTemas = unidades.filter(unidad => unidad.topics.length), todos = conTemas.flatMap(unidad => unidad.topics), flojos = temasFlojos(conTemas, estados);
  const [abierta, setAbierta] = useState(() => {
    const primero = elegidos.length && elegidos.length < todos.length ? elegidos[0] : flojos[0]?.id;
    return Math.max(0, conTemas.findIndex(unidad => unidad.topics.some(tema => tema.id === primero)));
  });
  const unidad = conTemas[abierta] ?? conTemas[0];
  if (!unidad) return <p className="fmr-foxy-vacio">Esta carpeta todavía no tiene temas. Foxy trabaja con tus materiales.</p>;
  const enOrden = (ids: ReadonlySet<string>) => todos.filter(tema => ids.has(tema.id)).map(tema => tema.id);
  const alternar = (id: string) => {
    if (uno) return onCambio(elegidos.includes(id) ? [] : [id]);
    const nuevos = new Set(elegidos);
    if (!nuevos.delete(id)) nuevos.add(id);
    onCambio(enOrden(nuevos));
  };
  const entera = unidad.topics.every(tema => elegidos.includes(tema.id));
  const conUnidad = () => { const nuevos = new Set(elegidos); for (const tema of unidad.topics) { if (entera) nuevos.delete(tema.id); else nuevos.add(tema.id); } onCambio(enOrden(nuevos)); };
  const otros = todos.filter(tema => elegidos.includes(tema.id) && !unidad.topics.some(propio => propio.id === tema.id));
  const yaElegidos = flojos.length === elegidos.length && flojos.every(tema => elegidos.includes(tema.id));
  return <>
    {conTemas.length > 1 && <Segmentado clase="fmr-es-unidades" etiqueta="Unidades del plan" valor={abierta} onElegir={setAbierta} opciones={conTemas.map((item, i) => {
      const { numero, nombre } = rotuloDeUnidad(unidades.indexOf(item) + 1, item.title);
      return { valor: i, contenido: nombre ? <><small>{numero}</small><b>{nombre}</b></> : <b>{numero}</b> };
    })} />}
    <div className="fmr-es-sendero">{unidad.topics.map(tema => {
      const estado = estados.get(tema.id) ?? 'UNPRACTICED';
      return <label key={tema.id} className="fmr-es-parada" data-estado={estado}>
        <input type="checkbox" name={`${name}-temas`} value={tema.id} checked={elegidos.includes(tema.id)} onChange={() => alternar(tema.id)} />
        <i aria-hidden="true"><FoxmindIcon name="check" /></i><span><b>{tema.title}</b><small>{studyTopicStateLabels[estado]}</small></span>
      </label>;
    })}</div>
    {!uno && unidad.topics.length > 1 && <Boton tamano="ch" className="fmr-es-toda" onClick={conUnidad}>{entera ? 'Quitar toda la unidad' : 'Elegir toda la unidad'}</Boton>}
    {otros.length > 0 && <p className="fmr-foxy-ayuda">{`También elegiste, de otra unidad: ${listaCorta(otros.map(tema => tema.title))}.`}</p>}
    {sugiere && flojos.length > 0 && !yaElegidos && <div className="fmr-es-conviene">
      <p><b>Te conviene practicar</b> {listaCorta(flojos.map(tema => tema.title))}.</p>
      <Boton tamano="ch" onClick={() => onCambio(flojos.map(tema => tema.id))}>{flojos.length === 1 ? 'Elegir ese' : flojos.length === 2 ? 'Elegir esos dos' : 'Elegir esos'}</Boton>
    </div>}
  </>;
}
