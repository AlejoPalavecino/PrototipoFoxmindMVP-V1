'use client';
import { useEffect, useRef } from 'react';
import type { ActivityQuestion } from '../../../../../../src/core/contracts/activities.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Boton } from '../../../../../shared-ui/rediseno/index.ts';
import { QuestionEditor } from './QuestionEditor.tsx';
import { trueFalseQuestion } from './draft-rules.ts';

const maxQuestions = 30;
const developmentQuestion = (): ActivityQuestion => ({ type: 'DEVELOPMENT', prompt: '', points: '1', scoringRule: null, options: [] });

/**
 * Todas las preguntas a la vista, numeradas, y el botón para sumar otra debajo (actividades.js: pregsHtml de la maqueta).
 * Verdadero o falso es un atajo de selección simple (AT-2). `revisar` lleva el foco a la pregunta que falta completar.
 */
export function QuestionsWorkspace({ disabled, questions, revisar = null, update }: {
  disabled: boolean;
  questions: ActivityQuestion[];
  revisar?: { index: number } | null;
  update: (questions: ActivityQuestion[]) => void;
}) {
  const lista = useRef<HTMLOListElement>(null), nueva = useRef(false);
  const enfocar = (index: number) => lista.current?.querySelectorAll<HTMLElement>('[data-pregunta] textarea')[index]?.focus();
  useEffect(() => { if (revisar) enfocar(revisar.index); }, [revisar]);
  useEffect(() => {
    if (nueva.current) enfocar(questions.length - 1);
    nueva.current = false;
  }, [questions.length]);
  const add = (question: ActivityQuestion) => {
    nueva.current = true;
    update([...questions, question]);
  };
  return (
    <fieldset className="fmr-crear-preguntas" disabled={disabled} aria-label="Preguntas de la actividad">
      {questions.length ? (
        <ol className="fmr-pasos" ref={lista}>
          {questions.map((question, position) => (
            <li key={question.id ?? position} data-pregunta>
              <QuestionEditor question={question} index={position}
                update={value => update(questions.map((old, n) => (n === position ? value : old)))}
                remove={() => update(questions.filter((_, n) => n !== position))} />
            </li>
          ))}
        </ol>
      ) : <p className="fmr-ayuda">Agregá la primera pregunta para empezar.</p>}
      <div className="fmr-crear-sumar">
        <Boton ancho className="fmr-crear-mas" disabled={questions.length >= maxQuestions} onClick={() => add(developmentQuestion())}>
          <FoxmindIcon name="plus" />Agregar pregunta</Boton>
        <Boton ancho className="fmr-crear-mas" disabled={questions.length >= maxQuestions} onClick={() => add(trueFalseQuestion())}>
          <FoxmindIcon name="plus" />Agregar verdadero o falso</Boton>
      </div>
    </fieldset>
  );
}
