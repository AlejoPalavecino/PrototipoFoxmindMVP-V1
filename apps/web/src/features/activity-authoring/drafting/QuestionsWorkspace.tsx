'use client';
import type { ActivityQuestion } from '../../../../../../src/core/contracts/activities.ts';
import { QuestionEditor } from './QuestionEditor.tsx';
import { trueFalseQuestion } from './draft-rules.ts';
import styles from './ActivityAuthoring.module.css';

const maxQuestions = 30;
const developmentQuestion = (): ActivityQuestion => ({ type: 'DEVELOPMENT', prompt: '', points: '1', scoringRule: null, options: [] });

/** Índice y edición de las preguntas; verdadero o falso es un atajo de selección simple (AT-2). */
export function QuestionsWorkspace({ hidden, disabled, questions, index, select, update }: {
  hidden: boolean;
  disabled: boolean;
  questions: ActivityQuestion[];
  index: number;
  select: (index: number) => void;
  update: (questions: ActivityQuestion[]) => void;
}) {
  const selected = questions[index];
  const add = (question: ActivityQuestion) => {
    select(questions.length);
    update([...questions, question]);
  };
  return (
    <fieldset className={styles.itemWorkspace} hidden={hidden} disabled={disabled} aria-label="Preguntas">
      <nav className={styles.itemIndex} aria-label="Preguntas de la actividad">
        {questions.map((question, position) => (
          <button
            key={question.id ?? position}
            type="button"
            aria-current={index === position ? 'true' : undefined}
            onClick={() => select(position)}
          >
            <span>{position + 1}</span>
            {question.prompt.trim() || 'Pregunta sin consigna'}
          </button>
        ))}
        <button type="button" disabled={questions.length >= maxQuestions} onClick={() => add(developmentQuestion())}>
          Agregar pregunta
        </button>
        <button type="button" disabled={questions.length >= maxQuestions} onClick={() => add(trueFalseQuestion())}>
          Agregar verdadero o falso
        </button>
      </nav>
      {selected ? (
        <QuestionEditor
          key={index}
          question={selected}
          index={index}
          update={value => update(questions.map((old, position) => (position === index ? value : old)))}
          remove={() => {
            update(questions.filter((_, position) => position !== index));
            select(Math.max(0, index - 1));
          }}
        />
      ) : (
        <p>Agregá la primera pregunta para empezar.</p>
      )}
    </fieldset>
  );
}
