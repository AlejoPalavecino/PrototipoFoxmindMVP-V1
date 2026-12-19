'use client';
import { useState } from 'react';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Boton, Panel, TildeOpcion } from '../../../../../shared-ui/rediseno/index.ts';
import { selectedActivityTopics, type ActivityScope } from '../model/activity-scope.ts';
import styles from './ActivityAuthoring.module.css';

const sinTildes = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es');
const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Resumen como la maqueta: «3 temas de la unidad 2» o «5 temas de 2 unidades». */
export function scopeSummary(units: Detail['units'], value: ActivityScope) {
  const groups = selectedActivityTopics(units, value), total = groups.reduce((sum, unit) => sum + unit.topics.length, 0);
  if (!total) return 'Ningún tema elegido';
  return `${cuantos(total, 'tema', 'temas')} de ${groups.length === 1 ? groups[0]!.name : `${groups.length} unidades`}`;
}

/** Corte 7 de fidelidad: los temas se ven como fichas y se eligen en un panel lateral, con búsqueda y «Confirmar temas». */
export function ActivityAssignment({ room, value, update, disabled = false }: {
  room: Detail; value: ActivityScope; update: (value: ActivityScope) => void; disabled?: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const groups = selectedActivityTopics(room.units, value);
  const selected = groups.flatMap(unit => unit.topics);
  return <fieldset className={`${styles.scope} parity-compose-scope`} disabled={disabled} aria-label="Alcance de la actividad">
    <div className="fmr-temas-cab">
      <div><h3>¿Qué va a trabajar tu grupo?</h3>
        <p className="parity-compose-summary" role="status">{scopeSummary(room.units, value)}</p></div>
      <Boton tamano="ch" onClick={() => setAbierto(true)}><FoxmindIcon name="list-checks" />{selected.length ? 'Cambiar temas' : 'Elegir temas'}</Boton>
    </div>
    {selected.length > 0 && <ul className="fmr-temas-fichas" aria-label="Temas elegidos">
      {selected.map(topic => <li key={topic.id} className="fmr-etq">{topic.name}</li>)}
    </ul>}
    {abierto && <ElegirTemas room={room} value={value} onClose={() => setAbierto(false)}
      onConfirmar={next => { update(next); setAbierto(false); }} />}
  </fieldset>;
}

/** El panel trabaja sobre una copia: nada cambia hasta «Confirmar temas». Una unidad marcada entera incluye todos sus temas. */
export function ElegirTemas({ room, value, onConfirmar, onClose }: {
  room: Detail; value: ActivityScope; onConfirmar: (value: ActivityScope) => void; onClose: () => void;
}) {
  const [borrador, setBorrador] = useState(value), [buscar, setBuscar] = useState('');
  const toggle = (ids: string[], id: string) => ids.includes(id) ? ids.filter(current => current !== id) : [...ids, id];
  const q = sinTildes(buscar.trim());
  const unidades = room.units.flatMap(unit => {
    const topics = unit.topics.filter(topic => !!topic.id);
    const visibles = q ? topics.filter(topic => sinTildes(topic.name).includes(q)) : topics;
    return unit.id && (visibles.length || (!q && !topics.length)) ? [{ unit, unitId: unit.id, topics, visibles }] : [];
  });
  return <Panel titulo="Elegí los temas" sub="Marcá una unidad entera o temas sueltos." onClose={onClose} pie={<>
    <span className="fmr-temas-cuenta">{scopeSummary(room.units, borrador)}</span>
    <Boton variante="plano" onClick={() => setBorrador({ unitIds: [], topicIds: [] })}>Quitar todos</Boton>
    <Boton variante="primario" onClick={() => onConfirmar(borrador)}><FoxmindIcon name="check" />Confirmar temas</Boton>
  </>}>
    <label className="fmr-temas-buscar"><FoxmindIcon name="search" />
      <input type="search" value={buscar} onChange={event => setBuscar(event.target.value)} placeholder="Buscar un tema" aria-label="Buscar un tema" /></label>
    <div className="fmr-temas-lista">
      {unidades.map(({ unit, unitId, topics, visibles }) => {
        const whole = borrador.unitIds.includes(unitId);
        const marcados = whole ? topics.length : topics.filter(topic => borrador.topicIds.includes(topic.id!)).length;
        return <fieldset key={unitId} className="fmr-temas-unidad">
          <legend><label className="fmr-check"><input type="checkbox" checked={whole} disabled={!topics.length}
            onChange={() => setBorrador({ ...borrador, unitIds: toggle(borrador.unitIds, unitId) })} />
            <strong>{unit.name}</strong></label>
            <span>{!topics.length ? 'Sin temas en el plan' : marcados ? `${marcados} de ${topics.length}` : ''}</span></legend>
          {visibles.map(topic => <label key={topic.id} className="fmr-check parity-compose-option">
            <input type="checkbox" checked={whole || borrador.topicIds.includes(topic.id!)} disabled={whole}
              onChange={() => setBorrador({ ...borrador, topicIds: toggle(borrador.topicIds, topic.id!) })} />{topic.name}
          </label>)}
        </fieldset>;
      })}
      {!unidades.length && <p className="fmr-temas-nada">{q ? 'Ningún tema coincide con la búsqueda.' : 'El aula todavía no tiene temas en el plan.'}</p>}
    </div>
  </Panel>;
}

const activityTypes = [
  { id: 'ASSIGNMENT', label: 'Trabajo práctico', summary: 'Una consigna con respuesta o archivos.', icon: 'file' },
  { id: 'QUESTIONNAIRE', label: 'Cuestionario', summary: 'Preguntas para practicar y repasar.', icon: 'list-checks' },
  { id: 'EVALUATION', label: 'Evaluación', summary: 'Preguntas con puntaje y devolución.', icon: 'clipboard' },
] as const;

export type AuthoringType = (typeof activityTypes)[number]['id'];

export function ActivityTypeChoice({ value, update, disabled }: {
  value: AuthoringType | ''; update: (value: AuthoringType) => void; disabled?: boolean;
}) {
  return <fieldset className={`${styles.typeCard} parity-compose-type`} disabled={disabled}>
    <legend>Tipo de actividad</legend>
    <div className="fmr-tarjetas"><div>
      {activityTypes.map(type => <label key={type.id} className="fmr-opcion parity-compose-choice">
        <input type="radio" name="activity-authoring-type" value={type.id} checked={value === type.id} onChange={() => update(type.id)}/>
        <span className="fmr-opcion-ic" aria-hidden="true"><FoxmindIcon name={type.icon}/></span>
        <span><strong>{type.label}</strong><small>{type.summary}</small></span>
        <TildeOpcion />
      </label>)}
    </div></div>
  </fieldset>;
}
