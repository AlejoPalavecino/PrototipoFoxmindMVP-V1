import { useState } from 'react';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import type { GenerationSource } from './generation-feedback.ts';
import { ActivityGenerationForm, teacherBriefLimit, type GenerationFormValue } from './ActivityGenerationForm.tsx';
import { selectedActivityTopics } from '../model/activity-scope.ts';
import { claseBoton } from '../../../../../shared-ui/rediseno/index.ts';

export function GenerationSetup({ room, value, update, sources, disabled, generate }: {
 room: Detail; value: GenerationFormValue; update: (value: GenerationFormValue) => void;
 sources: GenerationSource[]; disabled: boolean; generate: (value: GenerationFormValue) => void | Promise<void>;
}) {
 const [error,setError]=useState('');
 return <form className="education-generation-setup fmr-crear-pila" noValidate onSubmit={event=>{
  event.preventDefault();if(disabled)return;
  if(!selectedActivityTopics(room.units,value).length){setError('Elegí al menos un tema o una unidad con temas.');return;}
  if(!value.teacherBrief.trim()||[...value.teacherBrief].length>teacherBriefLimit){setError('Escribí una idea para que Foxy prepare la propuesta (hasta 1.200 caracteres).');return;}
  setError('');void generate(value);
 }}>
 {error?<p role="alert" className="fmr-crear-aviso" data-tipo="error">{error}</p>:null}
 <ActivityGenerationForm room={room} value={value} update={next=>{setError('');update(next);}} sources={sources} disabled={disabled}/>
 <footer className="fmr-crear-pie">
  <p className="education-form-note">Generar utiliza IA y puede consumir cuota. Cambiar estos ajustes no genera contenido.</p>
  <button className={claseBoton({variante:'primario',tamano:'gr'})} disabled={disabled}>Generar propuesta</button>
 </footer>
 </form>;
}
