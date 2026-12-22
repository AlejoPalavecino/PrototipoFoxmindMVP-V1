'use client';
import { useId, useState, type ReactNode } from 'react';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import { ActivityAssignment, ActivityTypeChoice } from '../drafting/activity-Assignment.tsx';
import { FuentesElegibles } from '../drafting/FuentesElegibles.tsx';
import { Boton, Marca } from '../../../../../shared-ui/rediseno/index.ts';
import { generationWarnings, type GenerationSource } from './generation-feedback.ts';
import { teacherBriefLimit, defaultGenerationCounts, type GenerationFormValue } from './generation-form.ts';

export { teacherBriefLimit, defaultGenerationCounts, defaultGenerationForm, type GenerationFormValue } from './generation-form.ts';

const ideas = ['Problemas con situaciones cotidianas', 'Detectar y corregir errores', 'Explicar con sus palabras'];
const dificultades = [['BASIC', 'Inicial'], ['INTERMEDIATE', 'Intermedia'], ['ADVANCED', 'Avanzada']] as const;
const duraciones = [['20', '20 minutos'], ['40', '40 minutos'], ['80', 'Un módulo · 80 min'], ['otra', 'Otra duración']] as const;
const motivos: Record<string, string> = { UNSUPPORTED_FORMAT: 'Foxy no lo puede leer', AI_INPUT_LIMIT: 'Supera el límite de lectura' };
const cantidades = {
  ASSIGNMENT: [['assignment', 'Consignas', 1, 20]],
  PREGUNTAS: [['development', 'Desarrollo', 0, 30], ['singleChoice', 'Una respuesta correcta', 0, 30], ['multipleChoice', 'Varias respuestas correctas', 0, 30]],
} as const;

/** Opciones cortas en fila, una sola elegida (.elige de la maqueta). */
function Pildoras({ titulo, opciones, valor, onElegir, children }: {
  titulo: string; opciones: readonly (readonly [string, string])[]; valor: string; onElegir: (valor: string) => void; children?: ReactNode;
}) {
  const nombre = useId();
  return <fieldset className="fmr-pildoras">
    <legend>{titulo}</legend>
    <div>{opciones.map(([value, label]) => <label key={value}><input type="radio" name={nombre} value={value} checked={value === valor} onChange={() => onElegir(value)} />{label}</label>)}</div>
    {children}
  </fieldset>;
}

/** «Pedido a Foxy»: todo lo que Foxy necesita saber, a la vista y en el orden en que se piensa (actividades.js: pedido). */
export function ActivityGenerationForm({ room, value, update, sources, disabled }: {
  room: Detail; value: GenerationFormValue; update: (value: GenerationFormValue) => void; sources: GenerationSource[]; disabled: boolean;
}) {
  const patch = (change: Partial<GenerationFormValue>) => update({ ...value, ...change });
  const [otra, setOtra] = useState(() => !duraciones.some(([minutos]) => minutos === String(value.durationMinutes)));
  const docx = sources.some(source => value.sourceIds.includes(source.sourceId) && source.extension === 'docx');
  const practico = value.type === 'ASSIGNMENT', preguntas = value.counts.development + value.counts.singleChoice + value.counts.multipleChoice;
  return <fieldset disabled={disabled} className="fmr-crear-pila" aria-label="Pedido a Foxy">
    <ActivityTypeChoice value={value.type} disabled={disabled} update={type => patch({ type, counts: defaultGenerationCounts(type) })} />
    <ActivityAssignment room={room} value={value} update={patch} disabled={disabled} />
    <section className="fmr-crear-tarjeta" aria-labelledby="pedido-materiales">
      <div><h2 className="fmr-crear-sec" id="pedido-materiales">Materiales de la biblioteca</h2>
        <p className="fmr-ayuda">Foxy los lee para armar la actividad. Hasta 6 archivos y 20 MB en total.</p></div>
      <FuentesElegibles vacio="No hay materiales para leer en la biblioteca de esta aula. Podés contarle a Foxy qué trabajaron en clase." maximo={6} units={room.units}
        elegidas={value.sourceIds} onCambiar={sourceIds => patch({ sourceIds })} fuentes={sources.map(source => ({
          id: source.sourceId, titulo: `${source.title}.${source.extension}`, unitId: source.unitId,
          ...(source.available ? {} : { motivo: motivos[source.reason ?? ''] ?? 'Archivo no aprobado' }),
        }))} />
      {docx ? <Marca checked={value.acknowledgedWarnings.includes('DOCX_IMAGES_OMITTED')}
        onChange={event => patch({ acknowledgedWarnings: event.target.checked ? ['DOCX_IMAGES_OMITTED'] : [] })}>Entiendo: {generationWarnings.DOCX_IMAGES_OMITTED}</Marca> : null}
    </section>
    <section className="fmr-crear-tarjeta">
      <div className="fmr-campo">
        <label className="fmr-crear-sec" htmlFor="pedido-idea">Instrucciones para Foxy</label>
        <p className="fmr-ayuda" id="pedido-idea-ayuda">Contale qué querés que trabajen o cualquier indicación para armar la actividad. Sólo la ves vos.</p>
        <textarea id="pedido-idea" className="fmr-entrada" rows={4} maxLength={teacherBriefLimit} aria-describedby="pedido-idea-ayuda pedido-idea-largo"
          placeholder="Ej.: que planteen ecuaciones a partir de situaciones de compras, y que justifiquen cada paso."
          value={value.teacherBrief} onChange={event => patch({ teacherBrief: event.target.value })} />
        <small className="fmr-ayuda fmr-crear-largo" id="pedido-idea-largo">{[...value.teacherBrief].length}/{teacherBriefLimit}</small>
      </div>
      <div className="fmr-crear-acciones" role="group" aria-label="Ideas para empezar"><span className="fmr-ayuda">Ideas para empezar:</span>
        {ideas.map(idea => <Boton key={idea} tamano="ch" onClick={() => patch({ teacherBrief: `${value.teacherBrief.trim()} ${idea}.`.trim().slice(0, teacherBriefLimit) })}>{idea}</Boton>)}</div>
    </section>
    <section className="fmr-crear-tarjeta fmr-crear-mitades">
      <Pildoras titulo="Dificultad" opciones={dificultades} valor={value.difficulty} onElegir={difficulty => patch({ difficulty: difficulty as GenerationFormValue['difficulty'] })} />
      <Pildoras titulo="Duración estimada" opciones={duraciones} valor={otra ? 'otra' : String(value.durationMinutes)}
        onElegir={minutos => { setOtra(minutos === 'otra'); if (minutos !== 'otra') patch({ durationMinutes: Number(minutos) }); }}>
        {otra ? <label className="fmr-con-sufijo fmr-crear-numero"><span className="fmr-solo-lector">Duración en minutos</span>
          <input className="fmr-entrada" type="number" min={5} max={240} required
          value={value.durationMinutes || ''} onChange={event => patch({ durationMinutes: Number(event.target.value) })} /><span aria-hidden="true">min</span></label> : null}
      </Pildoras>
    </section>
    <section className="fmr-crear-tarjeta" aria-labelledby="pedido-cantidad">
      <div><h2 className="fmr-crear-sec" id="pedido-cantidad">{practico ? 'Cuántas consignas' : 'Cuántas preguntas'}</h2>
        <p className="fmr-ayuda" role="status">{practico ? 'De 1 a 20.' : `${preguntas} de 30 preguntas en total.`}</p></div>
      <div className="fmr-crear-numeros">{(practico ? cantidades.ASSIGNMENT : cantidades.PREGUNTAS).map(([key, label, min, max]) => <div className="fmr-campo" key={key}>
        <label htmlFor={`pedido-${key}`}>{label}</label>
        <input id={`pedido-${key}`} className="fmr-entrada" type="number" min={min} max={max} required value={value.counts[key]}
          onChange={event => patch({ counts: { ...value.counts, [key]: Number(event.target.value) } })} /></div>)}</div>
    </section>
    <section className="fmr-crear-tarjeta" aria-labelledby="pedido-detalles">
      <h2 className="fmr-crear-sec" id="pedido-detalles">Sobre tu grupo <span className="fmr-opc">· opcional</span></h2>
      <div className="fmr-campo"><label htmlFor="pedido-objetivo">Objetivo de aprendizaje</label>
        <textarea id="pedido-objetivo" className="fmr-entrada" maxLength={1000} rows={2} placeholder="Qué van a poder hacer al terminar" value={value.objective}
          onChange={event => patch({ objective: event.target.value })} /></div>
      <div className="fmr-campo"><label htmlFor="pedido-nivel">Nivel del grupo</label>
        <input id="pedido-nivel" className="fmr-entrada" maxLength={200} placeholder="Ej.: recién empiezan con el tema" value={value.groupLevel} onChange={event => patch({ groupLevel: event.target.value })} /></div>
      <div className="fmr-campo"><label htmlFor="pedido-contexto">Qué trabajaron en clase</label>
        <textarea id="pedido-contexto" className="fmr-entrada" maxLength={5000} rows={3} placeholder="Conceptos, ejemplos y lo que esperás que practiquen." value={value.context}
          onChange={event => patch({ context: event.target.value })} /></div>
    </section>
  </fieldset>;
}
