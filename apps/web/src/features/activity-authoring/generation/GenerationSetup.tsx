import { useState } from 'react';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import type { GenerationSource } from './generation-feedback.ts';
import { ActivityGenerationForm, teacherBriefLimit, type GenerationFormValue } from './ActivityGenerationForm.tsx';
import { selectedActivityTopics } from '../model/activity-scope.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Boton, Nota } from '../../../../../shared-ui/rediseno/index.ts';

export function GenerationSetup({ room, value, update, sources, disabled, generate }: {
  room: Detail; value: GenerationFormValue; update: (value: GenerationFormValue) => void;
  sources: GenerationSource[]; disabled: boolean; generate: (value: GenerationFormValue) => void | Promise<void>;
}) {
  const [error, setError] = useState('');
  return <form className="fmr-crear-pila" noValidate onSubmit={event => {
    event.preventDefault();
    if (disabled) return;
    if (!selectedActivityTopics(room.units, value).length) { setError('Elegí al menos un tema o una unidad con temas.'); return; }
    if (!value.teacherBrief.trim() || [...value.teacherBrief].length > teacherBriefLimit) {
      setError('Escribí una idea para que Foxy prepare la propuesta (hasta 1.200 caracteres).');
      return;
    }
    setError('');
    void generate(value);
  }}>
    <ActivityGenerationForm room={room} value={value} update={next => { setError(''); update(next); }} sources={sources} disabled={disabled} />
    {error ? <Nota tono="error">{error}</Nota> : null}
    <footer className="fmr-crear-pie">
      <p className="fmr-ayuda">Generar usa saldo de IA.</p>
      <Boton type="submit" variante="primario" tamano="gr" disabled={disabled}>
        <img src="/brand/foxy-mark-128.webp" alt="" width={20} height={20} />Generar con Foxy<FoxmindIcon name="arrow-right" /></Boton>
    </footer>
  </form>;
}
